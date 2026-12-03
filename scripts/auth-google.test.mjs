import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { userAuthApi, userLoginHref, navigateToUserLogin } from '../src/features/auth/api.js';
import { enableUserBffMode, rememberUserBffSession, clearUserBffSession } from '../src/core/api/browserAuthState.js';

const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

test('method selection keeps return path and appearance on the same BFF navigation', () => {
  const href = new URL(userLoginHref('chat', 'dark', 'google'), 'https://app.example');
  assert.equal(href.pathname, '/auth/user/login');
  assert.equal(href.searchParams.get('return_to'), '/?next=chat');
  assert.equal(href.searchParams.get('theme'), 'dark');
  assert.equal(href.searchParams.get('method'), 'google');
  assert.throws(() => userLoginHref('chat', 'light', 'google&redirect_uri=evil'));
  let destination;
  navigateToUserLogin('home', { assign: value => { destination = value; } }, 'light', 'sms');
  assert.equal(new URL(destination, 'https://app.example').searchParams.get('method'), 'sms');
});

test('login methods are server capabilities and reject malformed responses', async () => {
  let request;
  const methods = await userAuthApi.methods(undefined, async (path, init) => { request = {path, ...init}; return json({methods: ['sms', 'google']}); });
  assert.deepEqual(methods, ['sms', 'google']);
  assert.equal(request.path, '/auth/user/methods');
  assert.equal(request.credentials, 'same-origin');
  for (const value of [{methods: []}, {methods: ['google']}, {methods: ['sms', 'github']}, {methods: ['sms', 'sms']}]) {
    await assert.rejects(userAuthApi.methods(undefined, async () => json(value)), error => error.code === 'INVALID_AUTH_METHODS');
  }
});

test('linking requires BFF CSRF and validates the server-owned Keycloak handoff', async () => {
  enableUserBffMode();
  clearUserBffSession();
  let calls = 0;
  const good = 'https://auth.example/realms/theia-users/protocol/openid-connect/auth?kc_action=idp_link%3Agoogle&state=synthetic';
  const fetcher = async (_path, init) => { calls++; assert.equal(init.method, 'POST'); assert.equal(init.headers['X-CSRF-Token'], 'synthetic-csrf'); return json({authorizationUrl: good}); };
  await assert.rejects(userAuthApi.linkGoogle(undefined, fetcher, 'https://auth.example'), error => error.code === 'CSRF_TOKEN_UNAVAILABLE');
  assert.equal(calls, 0);
  rememberUserBffSession({principalType:'user',principalId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',expiresAt:'2030-01-01T00:00:00Z',csrfToken:'synthetic-csrf'});
  const target = await userAuthApi.linkGoogle(undefined, fetcher, 'https://auth.example');
  assert.equal(new URL(target).origin, 'https://auth.example');
  assert.equal(new URL(target).searchParams.get('theia_theme'), 'light');
  for (const bad of [good.replace('auth.example', 'evil.example'), good.replace('theia-users', 'theia-staff'), good.replace('idp_link%3Agoogle', 'UPDATE_PASSWORD'), 'javascript:alert(1)']) {
    await assert.rejects(userAuthApi.linkGoogle(undefined, async () => json({authorizationUrl:bad}), 'https://auth.example'), error => error.code === 'INVALID_AUTH_HANDOFF');
  }
  clearUserBffSession();
});

test('Google is an optional Keycloak method in the existing UI, never a browser OAuth SDK', () => {
  const login = readFileSync(new URL('../src/features/auth/UserLogin.jsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(login, /methods.includes\('google'\)/);
  assert.match(login, /login\('sms'\)/);
  assert.match(login, /login\('google'\)/);
  assert.match(app, /googleLinkController.current\?\.abort\(\)/);
  assert.doesNotMatch(login, /accounts\.google\.com|gapi|google\.accounts/);
});
