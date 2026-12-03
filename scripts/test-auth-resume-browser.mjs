/** Isolated browser regression with synthetic HTTP fixtures, not live BFF acceptance. */
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 5179, open: false } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}),
  });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  for (const width of [360, 390, 430, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 }, locale: 'fa-IR',
      reducedMotion: width === 390 ? 'reduce' : 'no-preference',
    });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const reads = new Map();
      let probe = null;
      let revoked = false;
      const conversationId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
      const timestamp = '2026-11-21T12:00:00Z';
      await page.route(/\/(auth\/user|api\/v1)\//, async route => {
        const path = new URL(route.request().url()).pathname;
        reads.set(path, (reads.get(path) || 0) + 1);
        let body;
        if (path === '/auth/user/session') {
          const current = probe;
          if (current) { current.started(); await current.pending; }
          if (revoked) return route.fulfill({ status: 401, json: { code: 'SESSION_REVOKED' } });
          body = fakeSession();
        } else if (path === '/auth/user/methods') {
          body = { methods: ['sms'] };
        } else if (path === '/api/v1/me') {
          body = { userId: TEST_USER_ID, displayName: 'آزمایش', conversationStyle: 'balanced',
            onboardingCompletedAt: timestamp };
        } else if (path === '/api/v1/me/letters') body = { items: [], unreadCount: 0 };
        else if (path === '/api/v1/me/ai/controls') body = { allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: false } };
        else if (path === '/api/v1/me/bookmarks' || path === '/api/v1/me/mood-checkins') {
          body = { items: [] };
        } else if (path === '/api/v1/conversations') {
          body = { items: [{ id: conversationId, title: 'گفت‌وگوی آزمایشی',
            createdAt: timestamp, updatedAt: timestamp }] };
        } else if (path === `/api/v1/conversations/${conversationId}/messages`) {
          body = { items: Array.from({ length: 32 }, (_, index) => ({
            id: `dddddddd-dddd-4ddd-8ddd-${String(index).padStart(12, '0')}`,
            role: index % 2 ? 'assistant' : 'user',
            content: 'این یک پیام ساختگی برای بررسی حفظ جای اسکرول و وضعیت صفحه است. '.repeat(4),
            createdAt: timestamp,
          })) };
        } else {
          throw new Error(`Unexpected fixture request: ${path}`);
        }
        await route.fulfill({ json: body });
      });
      await page.goto(`${base}/#/chat`);
      const input = page.getByRole('textbox', { name: 'متن پیام' });
      await input.waitFor();
      await page.waitForFunction(() => document.querySelectorAll('[data-message-id]').length === 32);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => {
        const node = document.querySelector('.messages-scroll');
        return node.scrollHeight - node.clientHeight - node.scrollTop < 2;
      });
      await input.fill('این متن هنوز فرستاده نشده');
      await input.focus();
      await page.evaluate(() => {
        const input = document.querySelector('textarea');
        input.setSelectionRange(3, 7);
        document.querySelector('.messages-scroll').scrollTop = 80;
        window.resumeNodes = ['main', '.chat-screen', '.messages-scroll', 'textarea']
          .map(selector => [selector, document.querySelector(selector)]);
        const originalNow = Date.now;
        let offset = 0;
        window.probeResume = () => {
          offset += 3000; // Advance past App's focus/visibility co-fire throttle.
          Date.now = () => originalNow() + offset;
          window.dispatchEvent(new Event('focus'));
          document.dispatchEvent(new Event('visibilitychange'));
          window.dispatchEvent(new Event('pageshow'));
        };
      });
      const bookmarksBefore = reads.get('/api/v1/me/bookmarks');
      const messagesBefore = reads.get(`/api/v1/conversations/${conversationId}/messages`);
      const assertView = async () => {
        assert.equal(await page.locator('.user-login-screen').count(), 0);
        assert.equal(await input.inputValue(), 'این متن هنوز فرستاده نشده');
        assert.equal(new URL(page.url()).hash, '#/chat');
        assert.ok(await page.evaluate(() => window.resumeNodes.every(([selector, node]) =>
          node.isConnected && document.querySelector(selector) === node)), 'screen nodes stay mounted');
        assert.equal(await page.locator('.messages-scroll').evaluate(node => node.scrollTop), 80);
        assert.deepEqual(await input.evaluate(node => [node.selectionStart, node.selectionEnd]), [3, 7]);
        assert.equal(await input.evaluate(node => document.activeElement === node), true);
      };
      for (let check = 0; check < 2; check++) {
        let release, started;
        const pending = new Promise(resolve => { release = resolve; });
        const seen = new Promise(resolve => { started = resolve; });
        probe = { pending, started };
        await page.evaluate(() => window.probeResume());
        await seen;
        const refreshed = page.waitForResponse(response => response.url().endsWith('/api/v1/me'));
        try { await assertView(); } finally { release(); probe = null; }
        await refreshed;
        await assertView();
      }
      assert.equal(reads.get('/api/v1/me/bookmarks'), bookmarksBefore, 'no bookmark reload on resume');
      assert.equal(reads.get(`/api/v1/conversations/${conversationId}/messages`), messagesBefore);
      // Shift+Space must keep the same screen and composer; OS language switching
      // itself is outside a headless browser and remains a manual desktop check.
      await page.keyboard.press('Shift+Space');
      assert.ok(await page.evaluate(() => window.resumeNodes.every(([, node]) => node.isConnected)));
      revoked = true;
      await page.evaluate(() => window.probeResume());
      await page.locator('.user-login-screen').waitFor();
      assert.equal(await page.locator('.chat-screen').count(), 0);
      assert.deepEqual(errors, []);
      process.stdout.write(`PASS: ${width}px resume preserves nodes/draft/focus/selection/scroll; 401 clears chat.\n`);
    } finally { await context.close(); }
  }
} finally {
  await browser?.close();
  await server.close();
}
