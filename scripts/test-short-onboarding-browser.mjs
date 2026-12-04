/** Synthetic HTTP regression for the shortened onboarding; no live account or LLM. */
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';
import { ONBOARDING_CURSOR_ROUTES } from '../src/data.js';

const server = await createServer({ server: { host: '127.0.0.1', port: 5188, strictPort: false } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  const cases = [
    { start: 0, width: 360, theme: 'light', skip: true },
    { start: 0, width: 430, theme: 'dark', skip: false },
    ...Array.from({ length: 14 }, (_, i) => ({ start: i + 7, width: 390, theme: i % 2 ? 'dark' : 'light' })),
  ];
  for (const scenario of cases) {
    const context = await browser.newContext({ viewport: { width: scenario.width, height: 844 }, reducedMotion: 'reduce' });
    try {
      await context.addInitScript(theme => localStorage.setItem('theia-theme', theme), scenario.theme);
      const page = await context.newPage();
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      let cursor = scenario.start, complete = false, submitted, displayName = scenario.start ? 'آوا' : '';
      const advances = [];
      let failResumeOnce = scenario.start === 7;
      const profile = () => ({ userId: TEST_USER_ID, displayName, conversationStyle: 'balanced', onboardingCompletedAt: complete ? '2026-12-03T12:00:00Z' : null });
      await page.route(/\/(auth\/user|api\/v1)\//, async route => {
        const req = route.request(), path = new URL(req.url()).pathname;
        let body;
        if (path === '/auth/user/session') body = fakeSession();
        else if (path === '/auth/user/methods') body = { methods: ['sms'] };
        else if (path === '/api/v1/me') body = profile();
        else if (path === '/api/v1/me/ai/controls') body = { allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: false } };
        else if (path === '/api/v1/me/onboarding-progress') {
          if (req.method() === 'PUT') {
            const next = req.postDataJSON().furthestStep;
            assert.equal(next, cursor + 1, 'server ordinals must advance sequentially');
            if (next === 13 && failResumeOnce) {
              failResumeOnce = false;
              return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } });
            }
            cursor = next; advances.push(next);
          }
          body = { flowVersion: 'hamrah-v2', furthestStep: cursor };
        } else if (path === '/api/v1/me/onboarding-name') {
          assert.equal(complete, false); displayName = req.postDataJSON().displayName; body = profile();
        } else if (path === '/api/v1/me/profile') {
          submitted = req.postDataJSON(); complete = true; body = profile();
        } else if (path === '/api/v1/me/onboarding-greeting') body = { text: 'سلام آوا، از کجا دوست داری شروع کنیم؟' };
        else if (['/api/v1/me/bookmarks', '/api/v1/me/letters', '/api/v1/me/mood-checkins', '/api/v1/conversations'].includes(path)) body = { items: [] };
        else throw new Error(`Unexpected request: ${req.method()} ${path}`);
        await route.fulfill({ json: body });
      });
      const at = async route => {
        await page.waitForFunction(value => location.hash === `#/${value}`, route);
        await page.locator('main .app-screen').waitFor();
      };
      const next = async () => page.locator('main .app-screen .primary-button').click();
      await page.goto(`${base}/#/${ONBOARDING_CURSOR_ROUTES[scenario.start]}`);
      if (scenario.start === 7) {
        await page.getByRole('button', { name: 'تلاش دوباره', exact: true }).click();
      }
      if (scenario.start === 0) {
        await at('welcome'); await next();
        await at('simple-intro'); await next();
        await at('name'); await page.locator('#name').fill('آوا'); await next();
        await at('age');
        if (!scenario.skip) {
          await page.locator('.age-wheel').press('ArrowUp');
          await page.locator('.age-option.is-active').filter({ hasText: '۲۵–۲۹' }).waitFor();
        }
        await page.locator(scenario.skip ? '.skip-button' : '.primary-button').click();
        await at('therapist');
        if (scenario.skip) await page.locator('.skip-button').click();
        else await page.locator('.choice-button').first().click();
      }
      await at('approach');
      assert.equal(cursor, 21);
      assert.equal(complete, false);
      await page.locator('.back-button').click(); await at('therapist');
      await page.locator('.skip-button').click(); await at('approach');
      await next();
      await at('referral'); await page.locator('.choice-button').first().click();
      await at('ready'); assert.equal(complete, false);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await next(); await page.locator('.chat-screen').waitFor();
      assert.equal(complete, true);
      assert.deepEqual(Object.keys(submitted.onboardingAnswers), scenario.start === 0 && !scenario.skip ? ['age'] : []);
      assert.deepEqual(advances, Array.from({length: 25 - scenario.start}, (_, i) => scenario.start + i + 1));
      await page.reload(); await page.locator('.chat-screen').waitFor();
      assert.deepEqual(errors, []);
      console.log(`PASS cursor=${scenario.start} ${scenario.width}px ${scenario.theme}: resume, Back, sequential progress, final payload, Chat, completed reload`);
    } finally { await context.close(); }
  }
} finally { await browser?.close(); await server.close(); }
