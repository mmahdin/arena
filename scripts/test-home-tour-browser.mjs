/**
 * Synthetic HTTP fixtures: browser regression for the Home tour («راهنمای تیا»),
 * not live BFF acceptance. Proves the tour starts once per account on the real
 * Home, can be skipped / replayed, never runs behind the drawer, stays inside
 * the screen on small and large viewports, and performs no write request.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID, TEST_USER_ID_2 } from './test-auth-fixture.mjs';
import { MENU_FEATURES, TOUR_LABELS, TOUR_STEPS } from '../src/features/home-tour/steps.js';

const output = '/tmp/theia-home-tour-browser';
await mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5191, strictPort: false, open: false } });
let browser;

const KEY = (userId) => `hamrah:home-tour:v1:${encodeURIComponent(userId)}`;
const timestamp = '2026-11-30T12:00:00Z';

/** Fixture backend; every request is recorded so writes can be asserted absent. */
async function install(page, state) {
  await page.route(/\/(auth\/user|api\/v1)\//, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    state.requests.push(`${request.method()} ${path}`);
    let body;
    if (path === '/auth/user/session') body = fakeSession(state.userId);
    else if (path === '/auth/user/methods') body = { methods: ['sms'] };
    else if (path === '/api/v1/me') body = { userId: state.userId, displayName: 'آوا', conversationStyle: 'balanced', onboardingCompletedAt: timestamp };
    else if (path === '/api/v1/me/onboarding-progress') body = { flowVersion: 'hamrah-v2', furthestStep: 25 };
    else if (path === '/api/v1/me/letters') body = { items: [], unreadCount: 0 };
    else if (path === '/api/v1/me/ai/controls') body = { allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: false } };
    else if (path === '/api/v1/me/bookmarks' || path === '/api/v1/conversations') body = { items: [] };
    else if (path === '/api/v1/me/mood-checkins' && request.method() === 'GET') body = { items: [] };
    else if (path === '/api/v1/me/payments') { await route.fulfill({ status: 404, json: { code: 'NOT_FOUND' } }); return; }
    else { state.unexpected.push(`${request.method()} ${path}`); await route.fulfill({ status: 500, json: { code: 'UNEXPECTED' } }); return; }
    await route.fulfill({ json: body });
  });
}

const newState = (userId = TEST_USER_ID) => ({ userId, requests: [], unexpected: [] });
const writes = (state) => state.requests.filter((entry) => !entry.startsWith('GET '));

async function visit(browser, base, { width = 390, height = 844, theme = 'dark', reducedMotion = 'no-preference', state = newState() } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'fa-IR', reducedMotion });
  await context.addInitScript((value) => { if (!localStorage.getItem('theia-theme')) localStorage.setItem('theia-theme', value); }, theme);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text()); });
  await install(page, state);
  return { context, page, state, errors, base };
}

const tour = (page) => page.locator('.ht');
const title = (page) => page.locator('.ht-title');
const primary = (page) => page.locator('.ht-button--primary');

async function waitTour(page) {
  await tour(page).waitFor({ timeout: 10000 });
  await page.waitForFunction(() => document.querySelector('.ht')?.dataset.ready === 'true');
  await page.waitForTimeout(900);
}
async function noTour(page, wait = 1800) {
  await page.waitForTimeout(wait);
  assert.equal(await tour(page).count(), 0, 'tour must not be showing');
}
async function next(page, label = TOUR_LABELS.next) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.waitForTimeout(250);
}

const rectOf = (page, selector) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom };
}, selector);
const overlaps = (a, b) => a && b && a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y;

try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;

  /* ---- 1. First visit: full walkthrough, no writes, remembered per account ---- */
  {
    const { context, page, state, errors } = await visit(browser, base);
    await page.goto(`${base}/#/home`);
    await waitTour(page);
    assert.equal(await page.locator('.ht[role="dialog"][aria-modal="true"]').count(), 1);
    assert.equal(await title(page).textContent(), TOUR_STEPS[0].title);
    assert.ok(await page.evaluate((key) => localStorage.getItem(key), KEY(TEST_USER_ID)), 'recorded as soon as it is shown');
    // The real Home behind the tour is unreachable.
    assert.equal(await page.evaluate(() => document.querySelector('.home-start-conversation').closest('[inert]') !== null), true);
    await page.screenshot({ path: `${output}/dark-390-1-welcome.png` });

    await next(page, TOUR_LABELS.start);
    assert.equal(await title(page).textContent(), TOUR_STEPS[1].title);
    await page.waitForTimeout(700);
    const demo = page.getByRole('slider', { name: 'حال من' });
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('input[type=range]')].filter((el) => !el.closest('[inert]')).length), 1, 'only the demo slider is reachable');
    await page.waitForFunction(() => document.querySelector('.ht .ms')?.dataset.level === '0', null, { timeout: 8000 });
    await page.screenshot({ path: `${output}/dark-390-2-mood-rain.png` });
    await page.waitForFunction(() => document.querySelector('.ht .ms')?.dataset.level === '4', null, { timeout: 8000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${output}/dark-390-2-mood-sun.png` });
    const demoSlider = page.locator('.ht .home-mood-slider');
    await demoSlider.focus();
    await demoSlider.press('Home');
    await page.waitForFunction(() => document.querySelector('.ht .ms')?.dataset.level === '0');
    await page.waitForTimeout(1800); // longer than the real tracker's 1.5 s save debounce
    assert.deepEqual(writes(state), [], 'the mood demo never saves');

    await next(page);
    assert.equal(await title(page).textContent(), TOUR_STEPS[2].title);
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `${output}/dark-390-3-conversation.png` });
    // Tapping the lit button only replays the demo; it does not open Chat.
    const button = await rectOf(page, '.home-start-conversation');
    await page.mouse.click(button.x + button.w / 2, button.y + button.h / 2);
    await page.waitForTimeout(300);
    assert.match(page.url(), /#\/home$/);

    await next(page);
    assert.equal(await title(page).textContent(), TOUR_STEPS[3].title);
    await page.waitForTimeout(2600);
    await page.screenshot({ path: `${output}/dark-390-4-letters.png` });
    const letter = await rectOf(page, '.home-letter-link');
    await page.mouse.click(letter.x + letter.w / 2, letter.y + letter.h / 2);
    await page.waitForTimeout(400);
    assert.match(page.url(), /#\/home$/);

    await next(page);
    assert.equal(await title(page).textContent(), TOUR_STEPS[4].title);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${output}/dark-390-5-history.png` });

    await next(page);
    assert.equal(await title(page).textContent(), TOUR_STEPS[5].title);
    await page.waitForTimeout(1400);
    for (const item of MENU_FEATURES) assert.ok(await page.locator('.ht-drawer-label', { hasText: item.label }).count());
    assert.ok(await page.locator('.ht-drawer-label', { hasText: TOUR_LABELS.replay }).count());
    await page.screenshot({ path: `${output}/dark-390-6-menu.png` });
    await page.locator('.ht-drawer-row', { hasText: MENU_FEATURES[2].label }).click();
    await page.waitForTimeout(700);
    assert.equal(await page.locator('.ht-drawer-row.is-open').textContent().then((t) => t.includes(MENU_FEATURES[2].body)), true);
    assert.match(page.url(), /#\/home$/, 'menu rows in the tour do not navigate');
    await page.screenshot({ path: `${output}/dark-390-6-menu-settings.png` });

    await next(page);
    assert.equal(await title(page).textContent(), TOUR_STEPS[6].title);
    assert.equal(await page.getByRole('button', { name: TOUR_LABELS.skip }).count(), 0, 'no skip on the last step');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${output}/dark-390-7-done.png` });
    await next(page, TOUR_LABELS.finish);
    await page.waitForFunction(() => !document.querySelector('.ht'));
    assert.equal(await page.evaluate(() => document.querySelector('[inert]:not(.home-mood-controls)') === null), true, 'Home is interactive again');
    assert.equal(await page.locator('.home-screen .ht, [data-ht-lit], [data-ht-hide]').count(), 0, 'nothing left behind');
    await page.screenshot({ path: `${output}/dark-390-8-after.png` });

    // Refresh and revisit never restart it.
    await page.reload();
    await page.locator('.home-mood.is-settled').waitFor();
    await noTour(page, 2200);
    await page.goto(`${base}/#/menu`);
    await page.waitForTimeout(300);
    await page.goto(`${base}/#/home`);
    await noTour(page, 1800);
    assert.deepEqual(writes(state), [], 'no write request during the whole first visit');
    assert.deepEqual(state.unexpected, []);
    assert.deepEqual(errors, []);

    /* ---- 2. Another account in the same browser gets its own first visit ---- */
    state.userId = TEST_USER_ID_2;
    await page.reload();
    await waitTour(page);
    assert.equal(await title(page).textContent(), TOUR_STEPS[0].title);
    assert.ok(await page.evaluate((key) => localStorage.getItem(key), KEY(TEST_USER_ID)), 'first account record untouched');
    assert.ok(await page.evaluate((key) => localStorage.getItem(key), KEY(TEST_USER_ID_2)));
    // Escape exits at any point, and is remembered.
    await next(page, TOUR_LABELS.start);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.ht'));
    await page.reload();
    await page.locator('.home-mood.is-settled').waitFor();
    await noTour(page, 2000);

    /* ---- 3. Replay from the menu; the drawer's background Home never starts it ---- */
    await page.getByRole('button', { name: 'بازکردن منو' }).click();
    await page.locator('.drawer-panel').waitFor();
    await noTour(page, 1500);
    const replayItem = page.locator('.drawer-nav button', { hasText: TOUR_LABELS.replay });
    assert.equal(await replayItem.count(), 1);
    await replayItem.click();
    await waitTour(page);
    assert.match(page.url(), /#\/home$/);
    assert.equal(await title(page).textContent(), TOUR_STEPS[0].title);
    await page.getByRole('button', { name: TOUR_LABELS.skip }).click();
    await page.waitForFunction(() => !document.querySelector('.ht'));
    await noTour(page, 1200);
    assert.deepEqual(writes(state), []);
    await context.close();
  }

  /* ---- 4. A brand-new account opening the menu first never sees it over the drawer ---- */
  {
    const { context, page } = await visit(browser, base, { state: newState(TEST_USER_ID_2 + '-fresh'.slice(0, 0)) });
    await context.clearCookies();
    await page.goto(`${base}/#/menu`);
    await page.locator('.drawer-panel').waitFor();
    await noTour(page, 2000);
    await context.close();
  }

  /* ---- 5. Geometry on phones and desktop, light and dark, reduced motion ---- */
  const cases = [
    { width: 360, height: 640, theme: 'light' },
    { width: 390, height: 844, theme: 'light' },
    { width: 430, height: 932, theme: 'dark', reducedMotion: 'reduce' },
    { width: 1280, height: 800, theme: 'dark' },
    { width: 1280, height: 800, theme: 'light' },
  ];
  for (const config of cases) {
    const label = `${config.theme}-${config.width}x${config.height}${config.reducedMotion ? '-reduced' : ''}`;
    const { context, page, state, errors } = await visit(browser, base, config);
    await page.goto(`${base}/#/home`);
    await waitTour(page);
    if (config.reducedMotion) {
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.ht-scrim')).animationName), 'none');
    }
    const shell = await rectOf(page, '.ht');
    for (let index = 0; index < TOUR_STEPS.length; index += 1) {
      const step = TOUR_STEPS[index];
      assert.equal(await title(page).textContent(), step.title);
      await page.waitForTimeout(config.reducedMotion ? 200 : 2300);
      const card = await rectOf(page, '.ht-card');
      assert.ok(card.y >= 0 && card.b <= shell.b + 0.5 && card.x >= shell.x && card.r <= shell.r + 0.5, `${label} ${step.id}: card inside screen`);
      if (step.target) {
        const target = await rectOf(page, step.target);
        assert.ok(!overlaps(card, target), `${label} ${step.id}: card does not cover the lit element`);
        assert.equal(await page.evaluate((sel) => document.querySelector(sel).hasAttribute('data-ht-lit'), step.target), true);
      }
      if (step.id === 'mood') {
        const slider = await rectOf(page, '.ht .home-mood-slider');
        const sprout = await rectOf(page, '.ht .home-mood-sprout');
        assert.ok(slider && sprout && !overlaps(card, slider) && !overlaps(card, sprout), `${label}: mood demo clear of the card`);
        assert.ok(slider.y >= 0 && sprout.y >= 0, `${label}: mood demo on screen`);
      }
      if (step.id === 'menu') {
        const last = await rectOf(page, '.ht-drawer-replay');
        assert.ok(last.b <= card.y + 1, `${label}: menu rows stay above the card`);
      }
      if (step.id === 'letters') {
        const envelope = await rectOf(page, '.ht-letter-envelope');
        assert.ok(!overlaps(card, envelope), `${label}: envelope clear of the card`);
      }
      await page.screenshot({ path: `${output}/${label}-${index + 1}-${step.id}.png` });
      if (index < TOUR_STEPS.length - 1) await next(page, index === 0 ? TOUR_LABELS.start : TOUR_LABELS.next);
    }
    await next(page, TOUR_LABELS.finish);
    await page.waitForFunction(() => !document.querySelector('.ht'));
    assert.deepEqual(writes(state), [], `${label}: no writes`);
    assert.deepEqual(errors, [], `${label}: no page errors`);
    await context.close();
  }

  console.log('Home tour browser checks passed. Screenshots:', output);
} finally {
  await browser?.close();
  await server.close();
}
