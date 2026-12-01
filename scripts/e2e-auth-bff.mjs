#!/usr/bin/env node
/**
 * Opt-in LIVE Tia browser test. No route mocks, intercepted auth responses,
 * synthetic Dev Session, credential collection or automatic SMS retrieval.
 * Requires local Go+SQL Server, Keycloak SMS flow, Vite and the local auth edge.
 * A tester completes Keycloak phone/OTP manually in a real headed Chromium.
 */
import assert from 'node:assert/strict';
import { ACTIVE_ONBOARDING_ROUTES } from '../src/features/profile/navigation.js';
import { finishFullOnboarding } from './e2e-onboarding-helpers.mjs';
import {
  localAuthOrigin, assertUserIdentity, assertBrowserCookieMetadata, isKeycloakLogoutRequest,
} from './auth-live-support.mjs';

const ui = localAuthOrigin(process.env.THEIA_E2E_USER_ORIGIN, 'app.localhost', '8080');
const idp = localAuthOrigin(process.env.THEIA_E2E_KEYCLOAK_ORIGIN, 'auth.localhost', '8180');
const fullOnboarding = process.env.THEIA_E2E_COMPLETE_ONBOARDING === '1';
const skipLogout = process.env.THEIA_E2E_SKIP_LOGOUT === '1';
const sendSyntheticChat = process.env.THEIA_E2E_SEND_CHAT === '1';
const secondLogin = process.env.THEIA_E2E_SECOND_LOGIN === '1';
if (secondLogin && skipLogout) throw new Error('Second login requires the logout check');
const manualLoginTimeout = 300_000;
let phase = 'preflight';

async function preflight() {
  const probes = [
    [ui, 200],
    [`${ui}/auth/user/session`, 401], // Node has no browser session cookie.
    [`${ui}/api/v1/dev/identity-session`, 421], // Local auth edge blocks Dev Session.
    [`${idp}/realms/theia-users/.well-known/openid-configuration`, 200],
  ];
  for (const [url, expected] of probes) {
    let response;
    try { response = await fetch(url, { signal: AbortSignal.timeout(7000), redirect: 'manual' }); }
    catch { throw new Error('Local Go/Keycloak/Vite/edge is not reachable'); }
    assert.equal(response.status, expected, 'Local auth gate configuration mismatch');
    if (url.endsWith('/auth/user/session')) {
      assert.match(response.headers.get('cache-control') || '', /no-store/i);
    }
  }
}

async function getIdentity(page) {
  // Token/CSRF bytes stay inside the page's execution context, not Node logs.
  const pair = await page.evaluate(async () => {
    const sessionResponse = await fetch('/auth/user/session', { credentials: 'same-origin', cache: 'no-store' });
    const profileResponse = await fetch('/api/v1/me', { credentials: 'same-origin', cache: 'no-store' });
    return { sessionStatus: sessionResponse.status, profileStatus: profileResponse.status,
      session: sessionResponse.ok ? await sessionResponse.json() : null,
      profile: profileResponse.ok ? await profileResponse.json() : null };
  });
  assert.equal(pair.sessionStatus, 200);
  assert.equal(pair.profileStatus, 200);
  return assertUserIdentity(pair.session, pair.profile);
}

async function checkNoCsrfMutation(page) {
  // An intentionally invalid, non-mutating step prevents accidental progress
  // even if a defective middleware failed to reject missing CSRF.
  const status = await page.evaluate(async () => {
    const response = await fetch('/api/v1/me/onboarding-progress', {
      method: 'PUT', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ furthestStep: -1 }),
    });
    return response.status;
  });
  assert.equal(status, 403, 'missing CSRF must be denied before the handler');
}

async function checkNoSecretsInStorage(page) {
  const suspiciousKeys = await page.evaluate(() => {
    const names = [...Object.keys(localStorage), ...Object.keys(sessionStorage)];
    return names.filter(k => /(^|[-_])(csrf|oauth|jwt|access.?token|refresh.?token|id.?token)([-_]|$)/i.test(k)).length;
  });
  assert.equal(suspiciousKeys, 0, 'no auth token keys in web storage');
}

async function signOut(page, completed) {
  if (completed) {
    await page.evaluate(() => { window.location.hash = '/home'; });
    await page.locator('.home-screen').waitFor();
    await page.locator('.home-menu-button').click();
    await page.getByRole('button', { name: 'خروج از حساب' }).click();
    return;
  }
  // Incomplete onboarding does not have a menu. Exercise the documented BFF
  // SSO action with its session-bound CSRF, still entirely inside Chromium.
  const status = await page.evaluate(async (trustedOrigin) => {
    const s = await (await fetch('/auth/user/session', { credentials: 'same-origin', cache: 'no-store' })).json();
    const response = await fetch('/auth/user/logout/sso', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'X-CSRF-Token': s.csrfToken, Accept: 'application/json' },
    });
    if (response.ok) {
      const handoff = await response.json();
      // Only the backend constructs this URL. Do not print it or send to Node.
      const url = new URL(handoff.logoutUrl);
      if (url.origin !== trustedOrigin ||
          url.pathname !== '/realms/theia-users/protocol/openid-connect/logout') {
        throw new Error('Unexpected Keycloak logout destination');
      }
      window.location.assign(url.href);
    }
    return response.status;
  }, idp);
  assert.equal(status, 200, 'incomplete-onboarding SSO logout handoff must succeed');
}

async function main() {
  await preflight();
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { throw new Error('Playwright not installed: run npm ci'); }
  const browser = await chromium.launch({
    headless: false, // phone/OTP are entered by the human tester in Keycloak.
    ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}),
  });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fa-IR' });
    const page = await context.newPage();
    // Observe only metadata, not cookies, token bytes, prompts or uploaded data.
    const apiMutations = [];
    const unauthorizedClientHeaders = [];
    page.on('request', request => {
      let url;
      try { url = new URL(request.url()); } catch { return; }
      if (url.origin !== ui || !url.pathname.startsWith('/api/v1/')) return;
      if (request.headers()['authorization']) unauthorizedClientHeaders.push('authorization');
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method()) &&
        !(request.method() === 'PUT' && url.pathname === '/api/v1/me/onboarding-progress' &&
          request.postData() === '{"furthestStep":-1}')) {
        apiMutations.push({ path: url.pathname, hasCsrf: Boolean(request.headers()['x-csrf-token']) });
      }
    });

    phase = 'anonymous browser';
    // A normal deep-link login should restore History when onboarding is done.
    // Fresh synthetic users may optionally complete the 26-screen onboarding.
    await page.goto(fullOnboarding ? ui : `${ui}/#/history`);
    await page.getByRole('button', { name: 'ادامه با شماره موبایل' }).waitFor();
    phase = 'Keycloak SMS login';
    await page.getByRole('button', { name: 'ادامه با شماره موبایل' }).click();
    await page.waitForURL(url => url.origin === idp && url.pathname.startsWith('/realms/theia-users/'),
      { timeout: 20_000 });
    process.stdout.write('Complete the Keycloak SMS login in the opened browser (local test account only).\n');
    await page.waitForURL(url => url.origin === ui && url.pathname === '/',
      { timeout: manualLoginTimeout });

    phase = 'BFF identity & privacy';
    const identity = await getIdentity(page);
    await checkNoSecretsInStorage(page);
    assertBrowserCookieMetadata(await context.cookies(ui));
    assert.equal(unauthorizedClientHeaders.length, 0, 'no browser bearer headers');
    await checkNoCsrfMutation(page);

    phase = 'onboarding or restored deep-link';
    let completed = identity.onboardingComplete;
    if (completed) {
      if (!fullOnboarding) {
        await page.waitForFunction(() => window.location.hash === '#/history');
        await page.locator('.history-screen').waitFor();
      }
      // Reload must keep cookie identity, profile, and the current route.
      const rememberedHash = await page.evaluate(() => window.location.hash);
      await page.reload();
      await page.waitForFunction(hash => location.hash === hash, rememberedHash);
      const after = await getIdentity(page);
      assert.equal(after.userId, identity.userId);
    } else {
      await page.waitForFunction(allowed => allowed.includes(location.hash.slice(2)), ACTIVE_ONBOARDING_ROUTES);
      const currentRoute = await page.evaluate(() => location.hash);
      // A guessed protected hash must not skip the server-owned onboarding cursor.
      await page.evaluate(() => { location.hash = '/chat'; });
      await page.waitForFunction(() => location.hash !== '#/chat');
      assert.equal(await page.evaluate(() => location.hash), currentRoute);
      if (fullOnboarding) {
        // This helper traverses the existing *real* UI and submits only local
        // fictional answers. It does not mock Go or Keycloak.
        await finishFullOnboarding(page, 'کاربر آزمایشی تیا');
        const after = await getIdentity(page);
        assert.equal(after.userId, identity.userId);
        assert.equal(after.onboardingComplete, true);
        completed = true;
      }
    }

    assert.equal(unauthorizedClientHeaders.length, 0, 'no browser bearer auth sent to product API');
    assert.ok(apiMutations.every(item => item.hasCsrf), 'UI mutations require session-bound CSRF');
    if (fullOnboarding && !identity.onboardingComplete) {
      assert.ok(apiMutations.some(item => item.path.startsWith('/api/v1/me/')),
        'full onboarding must persist its steps with protected API writes');
    }

    if (completed) {
      phase = 'protected conversations';
      const list = await page.evaluate(async () => {
        const result = await fetch('/api/v1/conversations', { credentials: 'same-origin' });
        const body = result.ok ? await result.json() : null;
        return { status: result.status, isList: Array.isArray(body?.items) };
      });
      assert.deepEqual(list, { status: 200, isList: true });
      if (sendSyntheticChat) {
        phase = 'synthetic chat send';
        await page.evaluate(() => { location.hash = '/chat'; });
        await page.locator('.chat-screen').waitFor();
        await page.getByRole('textbox', { name: 'متن پیام' }).fill('سلام، این فقط یک پیام تستی تیا است.');
        await page.getByRole('button', { name: 'فرستادن پیام' }).click();
        await page.locator('.message-assistant').last().waitFor({ timeout: 60_000 });
        assert.ok(await page.locator('.message-user').count() >= 1);
      }
    }

    if (!skipLogout) {
      phase = 'SSO logout';
      // Detect navigation without copying/saving the sensitive id_token_hint URL.
      const logoutRequest = page.waitForRequest(request => isKeycloakLogoutRequest(request.url(), idp),
        { timeout: 20_000 });
      await signOut(page, completed);
      await logoutRequest;
      // Keycloak may require a confirmation click and may not redirect after
      // confirmation. The application session itself must already be revoked.
      await page.goto(ui);
      const revoked = await page.evaluate(async () => (await fetch('/auth/user/session', {
        credentials: 'same-origin', cache: 'no-store',
      })).status);
      assert.equal(revoked, 401, 'the revoked Theia session must be unusable');
      await page.getByRole('button', { name: 'ادامه با شماره موبایل' }).waitFor();
      process.stdout.write('App session revoked. Verify Keycloak browser logout confirmation separately if shown.\n');
    }
    await context.close();
    if (secondLogin) {
      phase = 'returning-user identity';
      // A fresh browser context has no prior Keycloak/Theia cookies. The tester
      // signs in with the SAME synthetic phone to verify the persisted UUID.
      const again = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fa-IR' });
      try {
        const revisit = await again.newPage();
        await revisit.goto(`${ui}/#/history`);
        await revisit.getByRole('button', { name: 'ادامه با شماره موبایل' }).click();
        await revisit.waitForURL(url => url.origin === idp && url.pathname.startsWith('/realms/theia-users/'),
          { timeout: 20_000 });
        process.stdout.write('Sign in again with the SAME local test phone in the new browser context.\n');
        await revisit.waitForURL(url => url.origin === ui && url.pathname === '/',
          { timeout: manualLoginTimeout });
        const returning = await getIdentity(revisit);
        assert.equal(returning.userId, identity.userId, 'same Keycloak identity must map to same Theia user');
        assert.equal(returning.onboardingComplete, completed, 'returning user retains onboarding state');
      } finally { await again.close(); }
    }
    process.stdout.write('PASS: live Tia browser → Keycloak SMS → Go BFF/SQL identity, CSRF, routes and logout gate.\n');
  } finally {
    await browser.close();
  }
}

try {
  await main();
} catch (error) {
  // Do not print a Playwright URL/trace: OIDC URLs can contain one-time secrets.
  process.stderr.write(`BLOCKED/FAILED: ${phase} (${error?.name || 'Error'}). Check local service and browser logs privately.\n`);
  process.exitCode = 2;
}
