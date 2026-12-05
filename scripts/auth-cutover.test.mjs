import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { ApiError } from '../src/core/api/http.js';
import { browserAuthContext, clearUserBffSession } from '../src/core/api/browserAuthState.js';
import { createUserAuthStore } from '../src/features/auth/sessionStore.js';
import {
  intendedPostLoginRoute, removeReturnQuery, routeFromHashForLogin, landingRoute,
  routeFromReturnQuery, safePostLoginRoute,
} from '../src/features/auth/returnRoute.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const makeSession = (principalId = A, csrfToken = 'private-csrf') => ({
  principalType: 'user', principalId, expiresAt: '2030-01-01T00:00:00Z', csrfToken,
});
const makeProfile = (userId = A, onboardingCompletedAt = null) => ({
  userId, displayName: '', conversationStyle: 'balanced', onboardingCompletedAt,
});

test('only allowlisted app paths survive the OIDC ?next= handoff', () => {
  assert.equal(routeFromReturnQuery('?next=chat'), 'chat');
  assert.equal(routeFromReturnQuery('?next=history'), 'history');
  assert.equal(routeFromReturnQuery('?next=day'), 'letter');
  assert.equal(routeFromReturnQuery('?next=chat&next=settings'), null);
  for (const value of ['welcome', 'name', 'ready', '/chat', '//evil.test', '../chat', 'unknown',
    'chat%2Fother', 'https://evil.test', 'chat#malicious']) {
    assert.equal(safePostLoginRoute(value), null, value);
    assert.equal(routeFromReturnQuery(`?next=${encodeURIComponent(value)}`), null, value);
  }
  assert.equal(routeFromHashForLogin('#/chat'), 'chat');
  assert.equal(routeFromHashForLogin('#/name'), null);
  assert.equal(routeFromHashForLogin('#//evil.test'), null);
  assert.equal(intendedPostLoginRoute({ search: '?next=letter', hash: '#/chat' }), 'letter');
  assert.equal(intendedPostLoginRoute({ search: '', hash: '#/chat' }), 'chat');
});

test('first authenticated route and post-onboarding destination do not reset later screen changes', () => {
  assert.equal(landingRoute({ current:'welcome', firstResolution:true }), 'home');
  assert.equal(landingRoute({ requested:'history', current:'welcome', firstResolution:true }), 'history');
  assert.equal(landingRoute({ current:'settings', firstResolution:true }), 'settings');
  assert.equal(landingRoute({ current:'ready', afterOnboarding:true }), 'chat');
  assert.equal(landingRoute({ current:'ready', requested:'history', afterOnboarding:true }), 'history');
  assert.equal(landingRoute({ current:'settings' }), null, 'editing a saved profile must not navigate');
});

test('consumed ?next query is removed without losing other query or hash', () => {
  const destinations = [];
  const history = { state: { harmless: true }, replaceState: (...args) => destinations.push(args) };
  removeReturnQuery({ pathname: '/', search: '?next=chat&theme=light', hash: '#/settings' }, history);
  assert.deepEqual(destinations, [[history.state, '', '/?theme=light#/settings']]);
  removeReturnQuery({ pathname: '/', search: '?theme=light', hash: '#/settings' }, history);
  assert.equal(destinations.length, 1);
});

test('BFF session resolves the matching profile before authenticating UI', async () => {
  const calls = [];
  const store = createUserAuthStore({ session: async () => { calls.push('session'); return makeSession(); } }, {
    profileApi: { me: async () => { calls.push('profile'); return makeProfile(); } },
  });
  await store.bootstrap();
  assert.deepEqual(calls, ['session', 'profile']);
  assert.equal(store.getState().phase, 'authenticated');
  assert.equal(store.getState().profile.userId, A);
  assert.equal(browserAuthContext().csrfToken, 'private-csrf');
  assert.doesNotMatch(JSON.stringify(store.getState()), /private-csrf/);
  clearUserBffSession();
});

test('401 while loading the profile invalidates a signed BFF session', async () => {
  const store = createUserAuthStore({ session: async () => makeSession() }, {
    profileApi: { me: async () => { throw new ApiError(401, 'SESSION_REVOKED'); } },
  });
  await store.bootstrap();
  assert.equal(store.getState().phase, 'anonymous');
  assert.equal(store.getState().profile, null);
  assert.equal(browserAuthContext().csrfToken, null);
});

test('first-login onboarding and subsequent profile updates preserve the same identity', async () => {
  let updated = makeProfile();
  const calls = [];
  const store = createUserAuthStore({ session: async () => makeSession() }, {
    profileApi: {
      me: async () => updated,
      profile: async (name, style, signal, answers) => {
        calls.push({ name, style, answers, aborted: signal.aborted });
        updated = { ...updated, displayName: name, conversationStyle: style,
          onboardingCompletedAt: '2026-11-21T00:00:00Z' };
        return updated;
      },
    },
  });
  await store.bootstrap();
  assert.equal(store.getState().profile.onboardingCompletedAt, null);
  assert.equal(await store.saveProfile('سارا', 'balanced', { selfReport: 'yes' }), true);
  assert.equal(store.getState().profile.onboardingCompletedAt, '2026-11-21T00:00:00Z');
  assert.deepEqual(calls[0], { name: 'سارا', style: 'balanced', answers: { selfReport: 'yes' }, aborted: false });
  assert.equal(await store.saveProfile('سارا', 'listening'), true);
  assert.equal(calls[1].answers, undefined, 'ordinary edits never resend onboarding answers');
  await store.bootstrap();
  assert.equal(store.getState().principalId, A);
  assert.equal(store.getState().profile.conversationStyle, 'listening');
  clearUserBffSession();
});

test('wrong profile owner fails closed rather than exposing another user data', async () => {
  let invalidations = 0;
  const store = createUserAuthStore({ session: async () => makeSession() }, {
    profileApi: { me: async () => makeProfile(B) },
    onInvalidate: () => invalidations++,
  });
  await store.bootstrap();
  assert.equal(store.getState().phase, 'error');
  assert.equal(store.getState().profile, null);
  assert.equal(browserAuthContext().csrfToken, null);
  assert.equal(invalidations, 0);
});

test('401, 503 and logout never leave stale protected state', async () => {
  let current = makeSession();
  let invalidations = 0;
  const store = createUserAuthStore({
    session: async () => current,
    logoutSSO: async () => ({ logoutUrl: 'https://auth.example.test/realms/theia-users/protocol/openid-connect/logout',
      theiaSessionsRevoked: 'current', keycloakSSOStatus: 'browser_action_required' }),
  }, { profileApi: { me: async () => makeProfile() }, onInvalidate: () => invalidations++ });
  await store.bootstrap();
  current = null;
  await store.bootstrap();
  assert.equal(store.getState().phase, 'anonymous');
  assert.equal(invalidations, 1);
  assert.equal(browserAuthContext().csrfToken, null);
  current = makeSession();
  await store.bootstrap();
  const handoff = await store.logout();
  assert.equal(handoff.theiaSessionsRevoked, 'current');
  assert.equal(store.getState().phase, 'anonymous');
  assert.equal(invalidations, 2);
  assert.equal(browserAuthContext().csrfToken, null);
  const offline = createUserAuthStore({ session: async () => { throw new ApiError(503, 'AUTH_UNAVAILABLE'); } });
  await offline.bootstrap();
  assert.equal(offline.getState().phase, 'unavailable');
});

test('a late profile response cannot resurrect an older identity', async () => {
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  let attempt = 0;
  const store = createUserAuthStore({ session: async () => (++attempt === 1 ? makeSession(A, 'old') : makeSession(B, 'fresh')) }, {
    profileApi: { me: async () => attempt === 1 ? delayed : makeProfile(B) },
  });
  const first = store.bootstrap();
  // Yield so the first bootstrap starts its profile request.
  await Promise.resolve();
  await store.bootstrap();
  release(makeProfile(A));
  await first;
  assert.equal(store.getState().principalId, B);
  assert.equal(store.getState().profile.userId, B);
  assert.equal(browserAuthContext().csrfToken, 'fresh');
  clearUserBffSession();
});

test('runtime never imports legacy identity modules or phone selectors', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/screens/Main.jsx', import.meta.url), 'utf8');
  assert.match(app, /createUserAuthStore/);
  assert.match(app, /userProfileApi/);
  assert.match(app, /navigateToUserLogin/);
  assert.doesNotMatch(app, /features\/devsession|DevLogin|devSessionApi|store\.login|store\.leave/);
  assert.doesNotMatch(main, /onSwitchTester|تعویض کاربر آزمایشی|عوض کردن حساب/);
  const login = readFileSync(new URL('../src/features/auth/UserLogin.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(login, /<form\b|onSubmit/);
  for (const input of login.match(/<input\b[^>]*>/g) ?? []) {
    assert.match(input, /\btype="checkbox"/, 'only consent checkboxes belong in the app; Keycloak owns credential inputs');
  }
});
