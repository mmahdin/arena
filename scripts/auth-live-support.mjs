/** Shared, secret-free assertions for opt-in live User BFF browser checks. */
import assert from 'node:assert/strict';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Refuse accidentally running a synthetic-login check against public traffic. */
export function localAuthOrigin(raw, host, defaultPort) {
  const url = new URL(raw || `http://${host}:${defaultPort}`);
  if (url.protocol !== 'http:' || url.hostname !== host || !url.port ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`Live auth check requires an exact local ${host} HTTP origin`);
  }
  return url.origin;
}

export function assertUserIdentity(session, profile) {
  assert.equal(session?.authenticated, true, 'BFF session must be authenticated');
  assert.equal(session?.principalType, 'user');
  assert.match(session?.principalId || '', UUID);
  assert.equal(typeof session?.csrfToken, 'string');
  assert.ok(session.csrfToken.length > 0, 'session must supply in-memory CSRF');
  assert.ok(Date.parse(session?.expiresAt) > Date.now(), 'BFF session must not be expired');
  assert.equal(profile?.userId, session.principalId, 'Profile and BFF user must match');
  assert.equal(typeof profile?.displayName, 'string');
  assert.ok(Object.hasOwn(profile, 'onboardingCompletedAt'));
  return { userId: profile.userId, onboardingComplete: Boolean(profile.onboardingCompletedAt) };
}

export function assertBrowserCookieMetadata(cookies, expectedHost = 'app.localhost') {
  const userCookies = cookies.filter(cookie =>
    ['theia_user_session_local', '__Host-theia_user_session'].includes(cookie.name));
  assert.equal(userCookies.length, 1, 'expected exactly one Theia browser session cookie');
  const cookie = userCookies[0];
  assert.equal(cookie.httpOnly, true, 'browser JS must not read Theia session cookie');
  assert.equal(cookie.path, '/');
  assert.equal(cookie.sameSite, 'Lax');
  assert.equal(cookie.domain, expectedHost, 'session cookie must be host-only');
  if (cookie.name.startsWith('__Host-')) assert.equal(cookie.secure, true);
  return true;
}

export function isKeycloakLogoutRequest(rawUrl, origin) {
  try {
    const url = new URL(rawUrl);
    return url.origin === origin &&
      url.pathname === '/realms/theia-users/protocol/openid-connect/logout';
  } catch { return false; }
}
