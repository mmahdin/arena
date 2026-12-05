import { browserAuthContext, clearUserBffSessionIfRevision } from './browserAuthState.js';

/** Same-origin transport errors. The server owns identity and its HttpOnly cookie. */
export class ApiError extends Error {
  constructor(status, code = 'HTTP_ERROR', requestId = null) {
    super(status === 0 ? 'NETWORK_ERROR' : code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

/** Read only safe Problem Details fields; never forward server prose to the UI. */
export async function problemFromResponse(response) {
  const problem = await response.json().catch(() => null);
  const code = typeof problem?.code === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(problem.code)
    ? problem.code : 'HTTP_ERROR';
  const requestId = typeof problem?.requestId === 'string'
    && /^[a-zA-Z0-9_-]{1,100}$/.test(problem.requestId) ? problem.requestId : null;
  return new ApiError(response.status, code, requestId);
}

// Both JSON and SSE must use this same authenticated request boundary.
export async function openResponse(path, { method = 'GET', body, signal, accept = 'application/json' } = {}) {
  if (!/^\/api\/v1\/[a-z0-9/-]+$/i.test(path) && !/^\/api\/v1\/me\/letters\?cursor=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(path)) throw new Error('Invalid API path');
  const verb = method.toUpperCase();
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(verb);
  const auth = browserAuthContext();
  // BFF mutation protection is active as soon as the Tia session store starts.
  if (unsafe && !auth.csrfToken) {
    throw new ApiError(403, 'CSRF_TOKEN_UNAVAILABLE');
  }
  const headers = { Accept: accept };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (unsafe) headers['X-CSRF-Token'] = auth.csrfToken;
  let response;
  try {
    response = await fetch(path, {
      method: verb,
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR');
  }
  if (response.status === 401) {
    clearUserBffSessionIfRevision(auth.revision);
  }
  if (!response.ok) throw await problemFromResponse(response);
  return response;
}

export async function request(path, options) {
  const response = await openResponse(path, options);
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    throw new ApiError(0, 'INVALID_RESPONSE');
  }
}

export function isUnauthorized(error) {
  return error instanceof ApiError && error.status === 401;
}
