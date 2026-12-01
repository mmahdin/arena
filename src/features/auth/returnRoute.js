import { MAIN_ROUTES, VALID_ROUTES } from '../profile/navigation.js';

// Only app destinations can be restored after login. Onboarding is decided by
// the server cursor, never by an untrusted URL/query/hash.
const POST_LOGIN_ROUTES = new Set([...MAIN_ROUTES, 'privacy', 'research', 'experts']);

export function safePostLoginRoute(value) {
  if (typeof value !== 'string' || !POST_LOGIN_ROUTES.has(value) || !VALID_ROUTES.has(value)) return null;
  return ['day', 'insight'].includes(value) ? 'letter' : value;
}

/** Read an optional sealed `/?next=...` return hint, rejecting duplicates. */
export function routeFromReturnQuery(search) {
  const params = new URLSearchParams(search || '');
  const routes = params.getAll('next');
  return routes.length === 1 ? safePostLoginRoute(routes[0]) : null;
}

/** Remove the consumed hint without touching the SPA hash or unrelated params. */
export function removeReturnQuery(location = globalThis.location, history = globalThis.history) {
  if (!location || !history?.replaceState) return;
  const params = new URLSearchParams(location.search);
  if (!params.has('next')) return;
  params.delete('next');
  const search = params.toString();
  history.replaceState(history.state, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash || ''}`);
}

/** The current hash is used only when it points to a real post-login screen. */
export function routeFromHashForLogin(hash) {
  const match = /^#\/([a-z][a-z0-9-]{0,63})$/.exec(hash || '');
  return match ? safePostLoginRoute(match[1]) : null;
}

export function intendedPostLoginRoute(location = globalThis.location) {
  if (!location) return null;
  return routeFromReturnQuery(location.search) || routeFromHashForLogin(location.hash);
}

/** Decide a landing route only on a new identity or completed onboarding. */
export function landingRoute({ requested = null, current = null, firstResolution = false, afterOnboarding = false }) {
  if (!firstResolution && !afterOnboarding) return null;
  return safePostLoginRoute(requested) || (afterOnboarding ? 'chat' : safePostLoginRoute(current) || 'home');
}
