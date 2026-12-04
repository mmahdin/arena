/** Built production bundle with synthetic HTTP fixtures; no real user or Keycloak session. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';

const output = '/tmp/theia-logout-browser';
await mkdir(output, { recursive: true });
await build({ logLevel: 'warn' });
const server = await preview({ preview: { host: '127.0.0.1', port: 5186, strictPort: false, open: false } });
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
const authOrigin = server.config.env.VITE_KEYCLOAK_ORIGIN;
let browser;
try {
  browser = await chromium.launch({ headless: true,
    ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
  for (const [width, invalidHandoff] of [[360, false], [390, false], [430, false], [1280, false], [390, true]]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'fa-IR',
      reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      let revoked = false;
      let logoutCalls = 0;
      let keycloakNavigations = 0;
      await page.route(/\/(auth\/user|api\/v1)\//, async route => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        let body;
        if (path === '/auth/user/session') {
          if (revoked) return route.fulfill({ status: 401, json: { code: 'SESSION_REVOKED' } });
          body = fakeSession();
        } else if (path === '/auth/user/methods') body = { methods: ['sms'] };
        else if (path === '/api/v1/me') body = { userId: TEST_USER_ID, displayName: 'آزمایش',
          conversationStyle: 'balanced', onboardingCompletedAt: '2026-12-03T00:00:00Z' };
        else if (path === '/api/v1/me/letters') body = { items: [], unreadCount: 0 };
        else if (path === '/api/v1/me/payments') body = { ownerId: TEST_USER_ID, offer: null, items: [] };
        else if (path === '/api/v1/me/ai/controls') body = { allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: false } };
        else if (['/api/v1/me/bookmarks', '/api/v1/me/mood-checkins'].includes(path)) body = { items: [] };
        else if (path === '/auth/user/logout/sso') {
          assert.equal(request.method(), 'POST');
          assert.equal(request.headers()['x-csrf-token'], fakeSession().csrfToken);
          logoutCalls++;
          revoked = true;
          body = {
            logoutUrl: `${invalidHandoff ? 'https://untrusted.example' : authOrigin}/realms/theia-users/protocol/openid-connect/logout?client_id=synthetic&post_logout_redirect_uri=${encodeURIComponent(base + '/')}`,
            theiaSessionsRevoked: 'current', keycloakSSOStatus: 'browser_action_required',
          };
        } else throw new Error(`Unexpected fixture request: ${request.method()} ${path}`);
        await route.fulfill({ json: body });
      });
      await page.route('https://untrusted.example/**', () => { throw new Error('Untrusted logout navigation'); });
      await page.route(`${authOrigin}/realms/theia-users/protocol/openid-connect/logout?*`, async route => {
        assert.ok(route.request().isNavigationRequest());
        assert.equal(route.request().frame(), page.mainFrame());
        assert.equal(new URL(route.request().url()).searchParams.get('post_logout_redirect_uri'), `${base}/`);
        keycloakNavigations++;
        // Simulate the Keycloak browser handoff completing and returning to the app.
        await route.fulfill({ status: 302, headers: { Location: `${base}/` }, body: '' });
      });
      await page.goto(`${base}/#/menu`);
      await page.getByRole('button', { name: 'خروج از حساب', exact: true }).click();
      if (invalidHandoff) {
        await page.getByRole('alert').filter({ hasText: 'خروج کامل نشد' }).waitFor();
        assert.equal(keycloakNavigations, 0);
        assert.equal(await page.locator('.drawer-screen').count(), 0);
      } else {
        await page.getByRole('button', { name: 'ادامه با شماره موبایل', exact: true }).waitFor({ state: 'visible' });
        await page.waitForFunction(() => !document.querySelector('.user-login-screen[aria-busy="true"]'));
        assert.equal(keycloakNavigations, 1);
        assert.equal(new URL(page.url()).hash, '');
        assert.equal(await page.getByRole('alert').count(), 0);
      }
      assert.equal(logoutCalls, 1);
      assert.deepEqual(errors, []);
      await page.screenshot({ path: `${output}/${width}-${invalidHandoff ? 'untrusted' : 'success'}.png` });
      console.log(`PASS ${width}px: ${invalidHandoff ? 'untrusted handoff rejected; private UI cleared' : 'CSRF logout, Keycloak navigation and login return without refresh'}`);
    } finally { await context.close(); }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
