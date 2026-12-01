import { ApiError, problemFromResponse } from '../../core/api/http.js';
import { browserAuthContext } from '../../core/api/browserAuthState.js';

const USER_AUTH_ROOT = '/auth/user';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ROUTE = /^[a-z][a-z0-9-]{0,63}$/;

/** Hash routes do not survive OIDC redirects. Seal only an allowlisted route hint. */
export function userLoginHref(nextRoute = null) {
  if (nextRoute !== null && !ROUTE.test(nextRoute)) throw new Error('Invalid return route');
  const returnTo = nextRoute === null ? '/' : `/?next=${encodeURIComponent(nextRoute)}`;
  return `${USER_AUTH_ROOT}/login?return_to=${encodeURIComponent(returnTo)}`;
}

export function navigateToUserLogin(nextRoute = null, location = globalThis.location) {
  if (!location?.assign) throw new Error('Browser navigation is unavailable');
  location.assign(userLoginHref(nextRoute));
}

function validateSession(value) {
  if (!value || value.authenticated !== true || value.principalType !== 'user'
    || !UUID.test(value.principalId) || typeof value.csrfToken !== 'string'
    || !value.csrfToken || value.csrfToken.length > 4096
    || typeof value.expiresAt !== 'string' || !Number.isFinite(Date.parse(value.expiresAt))) {
    throw new ApiError(0, 'INVALID_AUTH_SESSION');
  }
  // Never expose csrfToken through a UI-facing session store.
  return {
    principalType: 'user', principalId: value.principalId,
    expiresAt: value.expiresAt, csrfToken: value.csrfToken,
  };
}

async function authFetch(path, { method = 'GET', signal, fetchImpl = globalThis.fetch } = {}) {
  if (!['/auth/user/session', '/auth/user/logout/sso', '/auth/user/logout-all'].includes(path)) {
    throw new Error('Invalid User auth path');
  }
  const unsafe = method === 'POST';
  const auth = browserAuthContext();
  if (unsafe && (!auth.csrfToken)) {
    throw new ApiError(403, 'CSRF_TOKEN_UNAVAILABLE');
  }
  let response;
  try {
    response = await fetchImpl(path, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
      headers: {
        Accept: 'application/json',
        ...(unsafe ? { 'X-CSRF-Token': auth.csrfToken } : {}),
      },
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR');
  }
  if (response.status === 401 && path.endsWith('/session')) return null;
  if (!response.ok) throw await problemFromResponse(response);
  try {
    return await response.json();
  } catch {
    throw new ApiError(0, 'INVALID_RESPONSE');
  }
}

/** The Keycloak logout URL is returned by Go, not composed in the SPA. */
export function validateUserLogoutHandoff(result, trustedOrigin, expectedScope = null) {
  if (!result || !['current', 'all'].includes(result.theiaSessionsRevoked)
    || (expectedScope !== null && result.theiaSessionsRevoked !== expectedScope)
    || result.keycloakSSOStatus !== 'browser_action_required'
    || typeof result.logoutUrl !== 'string') {
    throw new ApiError(0, 'INVALID_LOGOUT_RESPONSE');
  }
  let target;
  let trusted;
  try {
    target = new URL(result.logoutUrl);
    trusted = new URL(trustedOrigin);
  } catch { throw new ApiError(0, 'INVALID_LOGOUT_RESPONSE'); }
  const secure = target.protocol === 'https:' || (
    target.protocol === 'http:' && target.hostname === 'auth.localhost'
  );
  if (!secure || !['https:', 'http:'].includes(trusted.protocol)
    || target.origin !== trusted.origin || target.username || target.password
    || !target.pathname.endsWith('/realms/theia-users/protocol/openid-connect/logout')) {
    throw new ApiError(0, 'INVALID_LOGOUT_RESPONSE');
  }
  return { ...result, logoutUrl: target.href };
}

function configuredLogoutOrigin(value) {
  let origin;
  try { origin = new URL(value); } catch { throw new ApiError(0, 'AUTH_CONFIGURATION_INVALID'); }
  const secure = origin.protocol === 'https:' || (
    origin.protocol === 'http:' && origin.hostname === 'auth.localhost'
  );
  if (!secure || origin.username || origin.password || origin.pathname !== '/'
    || origin.search || origin.hash) throw new ApiError(0, 'AUTH_CONFIGURATION_INVALID');
  return origin.origin;
}

async function logout(path, scope, signal, fetchImpl, trustedOrigin) {
  if (!browserAuthContext().csrfToken) throw new ApiError(403, 'CSRF_TOKEN_UNAVAILABLE');
  // Validate configuration before Go revokes the session and clears its cookie.
  // Discovering a missing origin after that mutation strands the Keycloak SSO session.
  const origin = configuredLogoutOrigin(trustedOrigin);
  const handoff = await authFetch(path, { method: 'POST', signal, fetchImpl });
  return validateUserLogoutHandoff(handoff, origin, scope);
}

export const userAuthApi = {
  async session(signal, fetchImpl) {
    const result = await authFetch(`${USER_AUTH_ROOT}/session`, { signal, fetchImpl });
    return result === null ? null : validateSession(result);
  },
  async logoutSSO(signal, fetchImpl, trustedOrigin = import.meta.env?.VITE_KEYCLOAK_ORIGIN) {
    return logout(`${USER_AUTH_ROOT}/logout/sso`, 'current', signal, fetchImpl, trustedOrigin);
  },
  async logoutAll(signal, fetchImpl, trustedOrigin = import.meta.env?.VITE_KEYCLOAK_ORIGIN) {
    return logout(`${USER_AUTH_ROOT}/logout-all`, 'all', signal, fetchImpl, trustedOrigin);
  },
  loginHref: userLoginHref,
};
