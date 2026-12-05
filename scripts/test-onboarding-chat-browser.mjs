/** Synthetic HTTP fixtures: browser regression, not live BFF/LLM acceptance. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';

const output = '/tmp/theia-onboarding-chat-browser';
await mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5187, strictPort: false, open: false } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true,
    ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  for (const width of [360, 390, 430, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'fa-IR',
      reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const timestamp = '2026-11-30T12:00:00Z';
      const conversationId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
      const entry = { id: conversationId, title: 'شروع یک گفت‌وگو', createdAt: timestamp, updatedAt: timestamp };
      let complete = false; let greetingCalls = 0; let creates = 0; let turns = 0;
      let clientTurnId, turnState;
      const turnId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
      const userMessageId = 'dddddddd-dddd-4ddd-8ddd-000000000001';
      const assistantMessageId = 'dddddddd-dddd-4ddd-8ddd-000000000002';
      const message = 'سلام *تیا*\nخط دوم\n\nخط چهارم';
      const reply = 'این **مهمه** و *برجسته* است.\nخط بعد\n\n- مورد اول\n- مورد دوم\n\n[منبع](https://example.com)\n\n```js\nconst hello = "متن فارسی";\n```\n\n<script>window.injected=true</script>';
      const turnResult = () => ({ turnId, userMessageId, status: turnState, degraded: false,
        ...(turnState === 'completed' ? { assistantMessageId, text: reply } : {}) });
      const event = (name, value) => `event: ${name}\ndata: ${JSON.stringify(value)}\n\n`;
      await page.route(/\/(auth\/user|api\/v1)\//, async route => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        let body;
        if (path === '/auth/user/session') body = fakeSession();
        else if (path === '/auth/user/methods') body = {methods:['sms']};
        else if (path === '/api/v1/me') body = { userId: TEST_USER_ID, displayName: 'آوا',
          conversationStyle: 'balanced', onboardingCompletedAt: complete ? timestamp : null };
        else if (path === '/api/v1/me/onboarding-progress') body = { flowVersion: 'hamrah-v2', furthestStep: 25 };
        else if (path === '/api/v1/me/profile') {
          complete = true;
          body = { userId: TEST_USER_ID, displayName: 'آوا', conversationStyle: 'balanced', onboardingCompletedAt: timestamp };
        } else if (path === '/api/v1/me/onboarding-greeting') {
          assert.equal(request.method(), 'POST');
          assert.equal(request.postData(), null);
          assert.equal(complete, true);
          greetingCalls++;
          if (greetingCalls === 1) return route.fulfill({ status: 503, json: { code: 'AI_CORE_UNAVAILABLE' } });
          body = { text: 'سلام **آوا**! از کجا دوست داری شروع کنیم؟' };
        } else if (path === '/api/v1/me/letters') body = { items: [], unreadCount: 0 };
        else if (path === '/api/v1/me/ai/controls') body = { allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: false } };
        else if (path === '/api/v1/me/bookmarks' || path === '/api/v1/me/mood-checkins') body = { items: [] };
        else if (path === '/api/v1/conversations') {
          if (request.method() === 'POST') {
            assert.equal(request.postData(), null);
            creates++; body = {...entry, title:'گفت‌وگوی جدید'};
          }
          else body = { items: creates ? [entry] : [] };
        } else if (path === `/api/v1/conversations/${conversationId}/turns/stream`) {
          turns++;
          assert.equal(request.headers().accept, 'text/event-stream');
          assert.ok(request.headers()['x-csrf-token']);
          const payload = request.postDataJSON();
          assert.equal(payload.message, message);
          if (turns === 1) {
            clientTurnId = payload.clientTurnId;
            turnState = 'failed';
            return route.fulfill({ contentType: 'text/event-stream',
              body: event('delta', {text: 'این بخش از پاسخ آماده شده.'}) + event('error', {code: 'TURN_TIMEOUT', turnId}) });
          }
          assert.equal(payload.clientTurnId, clientTurnId);
          assert.equal(turnState, 'queued');
          turnState = 'completed';
          return route.fulfill({ contentType: 'text/event-stream',
            body: event('delta', {text: reply.slice(0, 18)}) + event('delta', {text: reply.slice(18)}) + event('done', turnResult()) });
        } else if (clientTurnId && path === `/api/v1/conversations/${conversationId}/turns/${clientTurnId}`) {
          assert.equal(request.method(), 'GET');
          body = turnResult();
        } else if (clientTurnId && path === `/api/v1/conversations/${conversationId}/turns/${clientTurnId}/retry`) {
          assert.equal(request.method(), 'POST');
          assert.equal(request.postData(), null);
          assert.ok(request.headers()['x-csrf-token']);
          assert.equal(turnState, 'failed');
          turnState = 'queued';
          return route.fulfill({ status: 202, json: turnResult() });
        } else if (path === `/api/v1/conversations/${conversationId}/messages`) body = { items: turnState === 'completed' ? [
          { id: userMessageId, role: 'user', content: message, createdAt: timestamp },
          { id: assistantMessageId, role: 'assistant', createdAt: timestamp, content: reply },
        ] : [] };
        else throw new Error(`Unexpected fixture request: ${request.method()} ${path}`);
        await route.fulfill({ json: body });
      });
      await page.goto(`${base}/#/ready`);
      await page.locator('.ready-screen').waitFor();
      await page.evaluate(() => { location.hash = '/age'; });
      await page.locator('.age-option.is-active').filter({ hasText: '۱۸–۲۴' }).waitFor({ timeout: 10000 }).catch(async error => {
        console.log('Age failure:', page.url(), await page.locator('body').innerText(), errors);
        await page.screenshot({ path: `${output}/failure-${width}.png` });
        throw error;
      });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${output}/age-${width}.png` });
      await page.locator('.age-wheel').press('ArrowUp');
      await page.locator('.age-option.is-active').filter({ hasText: '۲۵–۲۹' }).waitFor();
      await page.evaluate(() => { location.hash = '/ready'; });
      await page.locator('.ready-screen').waitFor();
      await page.evaluate(() => { location.hash = '/age'; });
      await page.locator('.age-option.is-active').filter({ hasText: '۲۵–۲۹' }).waitFor();
      await page.evaluate(() => { location.hash = '/ready'; });
      await page.locator('.ready-screen .primary-button').click();
      await page.locator('.chat-screen .connected-notice').filter({ hasText: 'پیام شروع آماده نشد' }).waitFor();
      assert.equal(await page.locator('.onboarding-welcome').count(), 0);
      await page.getByRole('button', { name: 'تلاش دوباره', exact: true }).click();
      await page.locator('.onboarding-welcome strong').filter({ hasText: 'آوا' }).waitFor();
      assert.equal(greetingCalls, 2);
      assert.equal(creates, 0);
      assert.equal(turns, 0);
      await page.screenshot({ path: `${output}/opening-${width}.png` });
      const input = page.getByRole('textbox', { name: 'متن پیام' });
      assert.equal(await input.getAttribute('enterkeyhint'), 'enter');
      await input.fill('سلام *تیا*');
      const singleLineHeight = await input.evaluate(node => node.offsetHeight);
      await input.press('Enter');
      await input.pressSequentially('خط دوم');
      await input.press('Shift+Enter');
      await input.press('Enter');
      await input.pressSequentially('خط چهارم');
      assert.equal(await input.inputValue(), message);
      await page.waitForFunction(height => document.querySelector('.composer textarea').offsetHeight > height, singleLineHeight);
      assert.equal(creates, 0);
      assert.equal(turns, 0);
      await page.screenshot({ path: `${output}/multiline-${width}.png` });
      await page.getByRole('button', { name: 'فرستادن پیام' }).click();
      const incomplete = page.locator('[data-incomplete-reply="true"]');
      await incomplete.getByRole('status').filter({ hasText: 'این پاسخ ناقصه' }).waitFor();
      assert.equal(await incomplete.locator('.message-text').innerText(), 'این بخش از پاسخ آماده شده.');
      assert.equal(await incomplete.locator('button').count(), 0);
      await page.getByRole('alert').filter({ hasText: 'تولید پاسخ بیش از حد طول کشید' }).waitFor();
      await page.screenshot({ path: `${output}/timeout-${width}.png` });
      await page.getByRole('button', { name: 'تلاش دوباره', exact: true }).click();
      await page.locator('.message-assistant strong').filter({ hasText: 'مهمه' }).waitFor();
      await page.locator('.chat-title').filter({ hasText: entry.title }).waitFor();
      // A metadata result arriving after the completed reply updates the title
      // through quiet GETs, without navigation, refresh or another turn.
      entry.title = 'عنوان دیرهنگام';
      await page.locator('.chat-title').filter({ hasText: 'عنوان دیرهنگام' }).waitFor();
      assert.equal(creates, 1);
      assert.equal(turns, 2);
      assert.equal(await page.locator('[data-incomplete-reply="true"]').count(), 0);
      assert.equal(await page.locator('.message-user').count(), 1);
      assert.equal(await page.locator('.message-assistant li').count(), 2);
      assert.equal(await page.locator('.message-user em').textContent(), 'تیا');
      assert.equal(await page.locator('.message-user em').evaluate(node => getComputedStyle(node).fontWeight), '700');
      assert.equal(await page.locator('.message-assistant a').getAttribute('target'), '_blank');
      assert.equal(await page.evaluate(() => window.injected), undefined);
      assert.equal(await page.locator('.message-text script').count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: `${output}/markdown-${width}.png` });
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}px: age default, opening retry, multiline composer, failed turn retry, late title without refresh, Markdown, RTL, overflow`);
    } finally { await context.close(); }
  }
} finally {
  await browser?.close();
  await server.close();
}
