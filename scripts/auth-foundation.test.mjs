import assert from 'node:assert/strict';
import { test } from 'node:test';
import { request, ApiError } from '../src/core/api/http.js';
import {
  enableUserBffMode, rememberUserBffSession, clearUserBffSession,
  browserAuthContext,
} from '../src/core/api/browserAuthState.js';
import {
  userAuthApi, userLoginHref, navigateToUserLogin, validateUserLogoutHandoff,
} from '../src/features/auth/api.js';
import { createUserAuthStore } from '../src/features/auth/sessionStore.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const session = (principalId = A, csrfToken = 'secret-csrf') => ({
  authenticated: true, principalType: 'user', principalId,
  expiresAt: '2030-01-01T00:00:00Z', csrfToken,
});
const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { 'Content-Type': 'application/json' },
});

// These tests operate on the in-memory BFF transport only; they do not enable it in App.jsx.
test('BFF session is validated and only sent as same-origin cookie request', async () => {
  enableUserBffMode();
  let observed;
  const found = await userAuthApi.session(undefined, async (url, init) => {
    observed = { url, ...init };
    return json(session());
  });
  assert.equal(observed.url, '/auth/user/session');
  assert.equal(observed.credentials, 'same-origin');
  assert.equal(observed.cache, 'no-store');
  assert.equal(observed.headers['X-CSRF-Token'], undefined);
  assert.equal(found.principalId, A);
  assert.equal(found.csrfToken, 'secret-csrf');
  assert.equal(await userAuthApi.session(undefined, async () => json({ code:'SESSION_INVALID' }, 401)), null);
  for (const invalid of [
    { ...session(), authenticated: false },
    { ...session(), principalType: 'staff' },
    { ...session(), csrfToken: '' },
    { ...session(), principalId: 'not-a-uuid' },
  ]) {
    await assert.rejects(userAuthApi.session(undefined, async () => json(invalid)),
      (error) => error instanceof ApiError && error.code === 'INVALID_AUTH_SESSION');
  }
});

test('shared JSON transport adds CSRF to BFF mutations, not GET requests', async () => {
  enableUserBffMode();
  rememberUserBffSession(session());
  const previous = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      calls.push({ url, ...init });
      return json({ ok:true });
    };
    await request('/api/v1/me');
    await request('/api/v1/me/profile', { method:'PATCH', body: { displayName: 'Sample' } });
    await request('/api/v1/conversations', { method:'POST' });
    await request('/api/v1/messages/example/bookmark', { method:'DELETE' });
    assert.equal(calls.length, 4);
    assert.ok(calls.every(call => call.credentials === 'same-origin' && call.cache === 'no-store'));
    assert.equal(calls[0].headers['X-CSRF-Token'], undefined);
    for (const call of calls.slice(1)) assert.equal(call.headers['X-CSRF-Token'], 'secret-csrf');
    assert.equal(calls[1].headers['Content-Type'], 'application/json');
    assert.equal(calls[2].headers['Content-Type'], undefined);
  } finally { globalThis.fetch = previous; clearUserBffSession(); }
});

test('BFF mutations fail closed without a CSRF token; no network request is sent', async () => {
  enableUserBffMode();
  const previous = globalThis.fetch;
  let called = 0;
  try {
    globalThis.fetch = async () => { called++; return json({ok:true}); };
    await assert.rejects(request('/api/v1/conversations', {method:'POST'}),
      (error) => error.code === 'CSRF_TOKEN_UNAVAILABLE' && error.status === 403);
    await assert.rejects(userAuthApi.logoutSSO(undefined, globalThis.fetch),
      (error) => error.code === 'CSRF_TOKEN_UNAVAILABLE');
    assert.equal(called, 0);
  } finally { globalThis.fetch = previous; }
});

test('HTTP 401 clears only the exact outgoing BFF session revision', async () => {
  enableUserBffMode();
  rememberUserBffSession(session(A, 'old-csrf'));
  const previous = globalThis.fetch;
  let resolveOld;
  try {
    globalThis.fetch = () => new Promise(resolve => { resolveOld = resolve; });
    const oldRequest = request('/api/v1/conversations');
    rememberUserBffSession(session(B, 'new-csrf'));
    resolveOld(json({code:'SESSION_INVALID'}, 401));
    await assert.rejects(oldRequest, error => error.status === 401);
    assert.equal(browserAuthContext().principalId, B);
    assert.equal(browserAuthContext().csrfToken, 'new-csrf');
    globalThis.fetch = async () => json({code:'SESSION_INVALID'}, 401);
    await assert.rejects(request('/api/v1/me'), error => error.status === 401);
    assert.equal(browserAuthContext().csrfToken, null);
  } finally { globalThis.fetch = previous; }
});

test('User BFF store handles anonymous, unavailable and identity replacement without leaking CSRF', async () => {
  let current = null;
  let invalidations = 0;
  const api = { async session() { return current; } };
  const store = createUserAuthStore(api, { onInvalidate: () => { invalidations++; } });
  await store.bootstrap();
  assert.equal(store.getState().phase, 'anonymous');
  current = session(A, 'do-not-publish');
  await store.bootstrap();
  assert.equal(store.getState().phase, 'authenticated');
  assert.equal(store.getState().principalId, A);
  assert.equal(Object.hasOwn(store.getState(), 'csrfToken'), false);
  assert.doesNotMatch(JSON.stringify(store.getState()), /do-not-publish/);
  current = session(B, 'new-secret');
  await store.bootstrap();
  assert.equal(store.getState().principalId, B);
  assert.equal(invalidations, 1);
  current = null;
  await store.bootstrap();
  assert.equal(store.getState().phase, 'anonymous');
  assert.equal(invalidations, 2);
  assert.equal(browserAuthContext().csrfToken, null);
  const offline = createUserAuthStore({session: async () => {throw new ApiError(503,'AUTH_UNAVAILABLE');}});
  await offline.bootstrap();
  assert.equal(offline.getState().phase, 'unavailable');
  assert.notEqual(offline.getState().phase, 'anonymous');
});

test('late session bootstrap cannot overwrite a newer identity or its CSRF token', async () => {
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  let calls = 0;
  const store = createUserAuthStore({
    async session() { calls++; return calls === 1 ? delayed : session(B,'fresh-csrf'); },
  });
  const first = store.bootstrap();
  await store.bootstrap();
  release(session(A,'stale-csrf'));
  await first;
  assert.equal(store.getState().principalId, B);
  assert.equal(browserAuthContext().csrfToken, 'fresh-csrf');
});

test('logout uses CSRF, does not claim remote Keycloak logout, and clears local identity', async () => {
  let invalidations = 0;
  let logoutCount = 0;
  const rawHandoff = { logoutUrl:'http://auth.localhost:8180/realms/theia-users/protocol/openid-connect/logout?client_id=web',
    theiaSessionsRevoked:'current', keycloakSSOStatus:'browser_action_required' };
  const store = createUserAuthStore({
    session: async () => session(),
    logoutSSO: async () => { logoutCount++; return rawHandoff; },
  }, {onInvalidate:() => {invalidations++;}});
  await store.bootstrap();
  assert.deepEqual(await store.logout(), rawHandoff);
  assert.equal(logoutCount, 1);
  assert.equal(store.getState().phase, 'anonymous');
  assert.equal(browserAuthContext().csrfToken, null);
  assert.equal(invalidations, 1);
  assert.equal(validateUserLogoutHandoff(rawHandoff, 'http://auth.localhost:8180').keycloakSSOStatus,
    'browser_action_required');
  assert.throws(() => validateUserLogoutHandoff({ ...rawHandoff, logoutUrl: 'https://evil.example/realms/theia-users/protocol/openid-connect/logout' }, 'http://auth.localhost:8180'));
  assert.throws(() => validateUserLogoutHandoff({ ...rawHandoff, logoutUrl: 'javascript:alert(1)' }, 'http://auth.localhost:8180'));
});

test('real SSO client requires a trusted Keycloak origin before returning navigation', async () => {
  enableUserBffMode();
  rememberUserBffSession(session());
  const handoff = { logoutUrl:'http://auth.localhost:8180/realms/theia-users/protocol/openid-connect/logout',
    theiaSessionsRevoked:'current', keycloakSSOStatus:'browser_action_required' };
  let observed;
  const fetcher = async (url, init) => { observed = { url, ...init }; return json(handoff); };
  const result = await userAuthApi.logoutSSO(undefined, fetcher, 'http://auth.localhost:8180');
  assert.equal(result.logoutUrl, handoff.logoutUrl);
  assert.equal(observed.url, '/auth/user/logout/sso');
  assert.equal(observed.headers['X-CSRF-Token'], 'secret-csrf');
  await assert.rejects(userAuthApi.logoutSSO(undefined, fetcher, 'https://other.example'),
    error => error.code === 'INVALID_LOGOUT_RESPONSE');
  await assert.rejects(userAuthApi.logoutAll(undefined, fetcher, 'http://auth.localhost:8180'),
    error => error.code === 'INVALID_LOGOUT_RESPONSE');
  clearUserBffSession();
});

test('Keycloak login is a top-level navigation with a bounded safe return path', () => {
  assert.equal(userLoginHref(), '/auth/user/login?return_to=%2F');
  assert.equal(decodeURIComponent(userLoginHref('chat').split('return_to=')[1]), '/?next=chat');
  const destinations = [];
  navigateToUserLogin('home', {assign: value => destinations.push(value)});
  assert.deepEqual(destinations, [userLoginHref('home', 'light')]);
  navigateToUserLogin('chat', {assign: value => destinations.push(value)}, 'dark');
  assert.equal(destinations[1], userLoginHref('chat', 'dark'));
  assert.equal(userLoginHref(null, 'bad&x=y'), userLoginHref());
  for (const unsafe of ['#/chat','/chat','//evil.example','a?next=b','a#x','../chat','chat%2Fother','']) {
    assert.throws(() => userLoginHref(unsafe));
  }
});

test('invalid logout configuration never revokes the BFF session before rejecting the handoff', async () => {
  enableUserBffMode();
  rememberUserBffSession(session());
  let requests = 0;
  const fetcher = async () => { requests++; throw new Error('Must not reach the BFF'); };
  try {
    for (const origin of [undefined, '', 'not-a-url', 'http://other.example',
      'https://auth.example/path', 'https://auth.example?next=other',
      'https://auth.example/#fragment', 'https://user:password@auth.example']) {
      for (const method of ['logoutSSO', 'logoutAll']) {
        await assert.rejects(userAuthApi[method](undefined, fetcher, origin),
          error => error.code === 'AUTH_CONFIGURATION_INVALID');
      }
    }
    assert.equal(requests, 0);
    assert.equal(browserAuthContext().principalId, A);
    assert.equal(browserAuthContext().csrfToken, 'secret-csrf');
  } finally { clearUserBffSession(); }
});

test('session API maps Problem Details into safe errors and rejects network failures', async () => {
  enableUserBffMode();
  await assert.rejects(userAuthApi.session(undefined, async () => json({
    code:'AUTH_UNAVAILABLE', requestId:'abcd-1234', detail:'SECRET',
  }, 503)), error => error.status === 503 && error.code === 'AUTH_UNAVAILABLE'
    && error.requestId === 'abcd-1234' && !error.message.includes('SECRET'));
  await assert.rejects(userAuthApi.session(undefined, async () => {throw new Error('private network details');}),
    error => error.status === 0 && error.code === 'NETWORK_ERROR' && !error.message.includes('private'));
});
