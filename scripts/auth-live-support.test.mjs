import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  localAuthOrigin, assertUserIdentity, assertBrowserCookieMetadata, isKeycloakLogoutRequest,
} from './auth-live-support.mjs';

const ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const session = { authenticated: true, principalType: 'user', principalId: ID,
  csrfToken: 'not-for-logs', expiresAt: '2030-01-01T00:00:00Z' };
const profile = { userId: ID, displayName: 'تیا', onboardingCompletedAt: null };

test('live test runner refuses public, other-role or non-root origins', () => {
  assert.equal(localAuthOrigin(undefined, 'app.localhost', '8080'), 'http://app.localhost:8080');
  for (const unsafe of [
    'https://app.localhost:8080', 'http://example.com:8080',
    'http://admin.localhost:8080', 'http://app.localhost:8080/api/v1',
    'http://app.localhost:8080/?token=secret',
    'http://user:pass@app.localhost:8080', 'http://auth.localhost:8180',
  ]) assert.throws(() => localAuthOrigin(unsafe, 'app.localhost', '8080'));
});

test('live identity verification enforces UUID, account ownership and nonexpired session', () => {
  assert.deepEqual(assertUserIdentity(session, profile), {userId:ID,onboardingComplete:false});
  assert.throws(() => assertUserIdentity(session, {...profile,userId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'}));
  assert.throws(() => assertUserIdentity({...session,principalType:'staff'}, profile));
  assert.throws(() => assertUserIdentity({...session,csrfToken:''}, profile));
  assert.throws(() => assertUserIdentity({...session,expiresAt:'2020-01-01T00:00:00Z'}, profile));
});

test('live cookie checks assert host-only, HttpOnly and SameSite', () => {
  const cookie = {name:'theia_user_session_local', domain:'app.localhost', path:'/',
    sameSite:'Lax', httpOnly:true, secure:false};
  assert.equal(assertBrowserCookieMetadata([cookie]),true);
  assert.throws(() => assertBrowserCookieMetadata([{...cookie, httpOnly:false}]));
  assert.throws(() => assertBrowserCookieMetadata([{...cookie, domain:'.localhost'}]));
  assert.throws(() => assertBrowserCookieMetadata([{...cookie, sameSite:'None'}]));
  assert.throws(() => assertBrowserCookieMetadata([{...cookie, name:'__Host-theia_user_session'}]));
});

test('live logout assertions are realm- and origin-specific', () => {
  assert.equal(isKeycloakLogoutRequest(
    'http://auth.localhost:8180/realms/theia-users/protocol/openid-connect/logout?x=1',
    'http://auth.localhost:8180'), true);
  for (const raw of ['http://evil.test/realms/theia-users/protocol/openid-connect/logout',
    'http://auth.localhost:8180/realms/theia-staff/protocol/openid-connect/logout',
    'http://auth.localhost:8180/realms/theia-users/protocol/openid-connect/token']) {
    assert.equal(isKeycloakLogoutRequest(raw,'http://auth.localhost:8180'),false);
  }
});
