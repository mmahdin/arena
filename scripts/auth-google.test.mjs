import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { userAuthApi, userLoginHref, navigateToUserLogin } from '../src/features/auth/api.js';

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

test('Google is an optional Keycloak method in the existing UI, never a browser OAuth SDK', () => {
  const login = readFileSync(new URL('../src/features/auth/UserLogin.jsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(login, /methods.includes\('google'\)/);
  assert.match(login, /login\('sms'\)/);
  assert.match(login, /login\('google'\)/);
  assert.doesNotMatch(app, /googleLink|onLinkGoogle/);
  assert.equal(userAuthApi.linkGoogle, undefined);
  assert.doesNotMatch(login, /accounts\.google\.com|gapi|google\.accounts/);
});
