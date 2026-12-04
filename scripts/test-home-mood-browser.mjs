/** Synthetic HTTP fixtures: browser regression for Home's mood tracker, not live BFF acceptance. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';

const output = '/tmp/theia-home-mood-browser';
await mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5189, strictPort: false, open: false } });
let browser;

const pad = (value) => String(value).padStart(2, '0');
const localDate = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

try {
  await server.listen();
  browser = await chromium.launch({ headless: true,
    ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  const cases = [
    { width: 360, height: 640, theme: 'light' },
    { width: 390, height: 844, theme: 'dark', reducedMotion: 'reduce' },
    { width: 430, height: 932, theme: 'light' },
    { width: 1280, height: 800, theme: 'dark' },
  ];
  for (const { width, height, theme, reducedMotion = 'no-preference' } of cases) {
    const label = `${width}-${theme}`;
    const context = await browser.newContext({ viewport: { width, height }, locale: 'fa-IR', reducedMotion });
    await context.addInitScript(([value, tourKey]) => {
      localStorage.setItem('theia-theme', value);
      // This regression is about the mood tracker; the Home tour has its own test.
      localStorage.setItem(tourKey, '{"version":1}');
    }, [theme, `hamrah:home-tour:v1:${TEST_USER_ID}`]);
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const timestamp = '2026-11-30T12:00:00Z';
      // Every distinct PUT is kept (as the backend keeps each change with its own timestamp).
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const history = [{ date: localDate(yesterday), level: 1, recordedAt: yesterday.toISOString() }];
      const puts = [];
      await page.route(/\/(auth\/user|api\/v1)\//, async (route) => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        let body;
        if (path === '/auth/user/session') body = fakeSession();
        else if (path === '/auth/user/methods') body = { methods: ['sms'] };
        else if (path === '/api/v1/me') body = { userId: TEST_USER_ID, displayName: 'آوا', conversationStyle: 'balanced', onboardingCompletedAt: timestamp };
        else if (path === '/api/v1/me/onboarding-progress') body = { flowVersion: 'hamrah-v2', furthestStep: 25 };
        else if (path === '/api/v1/conversations' && request.method() === 'POST') {
          await route.fulfill({ status: 503, json: { code: 'AI_CORE_UNAVAILABLE' } });
          return;
        }
        else if (path === '/api/v1/me/payments') { await route.fulfill({ status: 404, json: { code: 'NOT_FOUND' } }); return; }
        else if (path === '/api/v1/me/letters') body = { items: [], unreadCount: 0 };
        else if (path === '/api/v1/me/ai/controls') body = { allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: false } };
        else if (path === '/api/v1/me/bookmarks' || path === '/api/v1/conversations') body = { items: [] };
        else if (path === '/api/v1/me/mood-checkins') {
          const active = new Map();
          for (const entry of history) active.set(entry.date, entry);
          body = { items: [...active.values()].sort((a, b) => (a.date < b.date ? 1 : -1)) };
        } else if (path.startsWith('/api/v1/me/mood-checkins/') && request.method() === 'PUT') {
          assert.ok(request.headers()['x-csrf-token']);
          const date = path.split('/').pop();
          const { level, clientCheckInId } = request.postDataJSON();
          assert.match(clientCheckInId, /^[0-9a-f-]{36}$/);
          const entry = { date, level, recordedAt: new Date().toISOString() };
          history.push(entry);
          puts.push({ ...entry, clientCheckInId });
          body = entry;
        } else throw new Error(`Unexpected fixture request: ${request.method()} ${path}`);
        await route.fulfill({ json: body });
      });

      await page.goto(`${base}/#/home`);
      const tracker = page.locator('.home-screen .home-mood.is-settled');
      await tracker.waitFor({ timeout: 10000 });
      await page.evaluate(() => document.fonts.ready);
      // The old atom/orbit illustration is gone, the conversation entry remains.
      assert.equal(await page.locator('.home-conversation-art, .home-conversation-orbit, .home-mood-pill').count(), 0);
      await page.getByRole('button', { name: 'شروع گفت‌وگوی تازه' }).waitFor();
      assert.equal(await page.locator('.home-screen h1, .home-screen h2, .home-screen h3').count(), 0);

      const slider = page.getByRole('slider', { name: 'حال من' });
      const sproutTrigger = tracker.getByRole('button', { name: 'تغییر حال' });
      const startChat = page.getByRole('button', { name: 'شروع گفت‌وگوی تازه' });
      const backToHome = page.getByRole('button', { name: 'بازگشت', exact: true });
      // The last known mood (an earlier day) is shown without saving anything.
      assert.equal(await slider.isEnabled(), true);
      assert.equal(await slider.inputValue(), '1');
      assert.equal(await page.locator('.ms').getAttribute('data-level'), '1');
      await page.waitForTimeout(1100);
      await page.screenshot({ path: `${output}/home-${label}-level1.png` });

      // A paused drag previews rain without saving until after release.
      const box = await slider.boundingBox();
      await page.mouse.move(box.x + 18, box.y + 24);
      await page.mouse.down();
      await page.waitForFunction(() => document.querySelector('.ms')?.dataset.level === '0');
      await page.waitForTimeout(1650);
      assert.equal(puts.length, 0);
      await page.screenshot({ path: `${output}/home-${label}-level0.png` });
      await page.mouse.up();
      assert.equal(puts.length, 0);
      await expectPuts(page, puts, 1);
      assert.deepEqual(puts.map((entry) => entry.level), [0]);
      assert.equal(puts[0].date, localDate());
      await slider.waitFor({ state: 'hidden' });
      assert.equal(await sproutTrigger.getAttribute('aria-expanded'), 'false');
      await page.reload();
      await tracker.waitFor();
      await slider.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('.ms').getAttribute('data-level'), '0');

      // Multiple keyboard previews become a single settled level.
      await sproutTrigger.press('Enter');
      assert.equal(await sproutTrigger.getAttribute('aria-expanded'), 'true');
      for (let i = 0; i < 4; i++) await slider.press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('.ms')?.dataset.level === '4');
      await expectPuts(page, puts, 2);
      await slider.waitFor({ state: 'hidden' });
      assert.deepEqual(puts.map((entry) => entry.level), [0, 4]);
      await page.waitForTimeout(1100);
      await page.screenshot({ path: `${output}/home-${label}-level4.png` });

      // Closing the flower discards the preview.
      await sproutTrigger.click();
      await slider.press('ArrowLeft');
      await sproutTrigger.click();
      await slider.waitFor({ state: 'hidden' });
      assert.equal(await tracker.getAttribute('data-mood'), '4');
      assert.equal(puts.length, 2);

      // A pointer release starts the same debounce period.
      await sproutTrigger.click();
      await slider.click({ position: { x: 18, y: 24 } });
      assert.equal(puts.length, 2);
      await expectPuts(page, puts, 3);
      await slider.waitFor({ state: 'hidden' });
      assert.deepEqual(puts.map((entry) => entry.level), [0, 4, 0]);
      assert.ok(puts.every((entry) => entry.date === localDate()), 'several changes on the same day');

      // Leaving Home discards the draft and visiting Chat alone does not reopen it.
      await sproutTrigger.click();
      await slider.press('ArrowRight');
      await startChat.click();
      await page.locator('.chat-screen').waitFor();
      await backToHome.click();
      await tracker.waitFor();
      await slider.waitFor({ state: 'hidden' });
      await page.waitForTimeout(1650);
      assert.equal(puts.length, 3);

      // A failed send still offers a fresh, optional check-in with the same level.
      await startChat.click();
      await page.getByRole('textbox', { name: 'متن پیام' }).fill('سلام تیا');
      await page.getByRole('button', { name: 'فرستادن پیام' }).click();
      await page.getByRole('button', { name: 'تلاش دوباره', exact: true }).waitFor();
      await backToHome.click();
      await slider.waitFor();
      assert.equal(await slider.inputValue(), '0');
      await page.waitForTimeout(1650);
      assert.equal(puts.length, 3);
      await slider.press('Enter');
      await expectPuts(page, puts, 4);
      assert.equal(puts[3].level, 0);
      assert.notEqual(puts[3].clientCheckInId, puts[2].clientCheckInId);
      await slider.waitFor({ state: 'hidden' });

      // Under the drawer, Home's tracker is visible but inert.
      await page.evaluate(() => { location.hash = '/menu'; });
      await page.locator('.drawer-screen .home-mood').waitFor();
      assert.equal(await page.locator('.drawer-screen .home-mood-slider').isDisabled(), true);
      assert.deepEqual(errors, []);
      console.log(`ok ${label}: ${puts.length} saves, screenshots in ${output}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await server.close();
}

async function expectPuts(page, puts, count) {
  const deadline = Date.now() + 4000;
  while (puts.length < count && Date.now() < deadline) await page.waitForTimeout(50);
  assert.equal(puts.length, count);
}
