/**
 * Tia only uses the real, issuer-bound User BFF session.
 * CSRF is stored in memory, never in React state, persistent storage or URLs.
 */
let context = { principalId: null, csrfToken: null, revision: 0 };

export function enableUserBffMode() {
  context = { principalId: null, csrfToken: null, revision: context.revision + 1 };
}

export function rememberUserBffSession(session) {
  if (session?.principalType !== 'user' || !session.principalId || !session.csrfToken) {
    throw new Error('Invalid BFF session');
  }
  context = { principalId: session.principalId, csrfToken: session.csrfToken,
    revision: context.revision + 1 };
}

export function clearUserBffSession() {
  context = { principalId: null, csrfToken: null, revision: context.revision + 1 };
}

/** A late 401 from an older request must not revoke a newer BFF session. */
export function clearUserBffSessionIfRevision(revision) {
  if (context.revision === revision) clearUserBffSession();
}

/** Transport-internal snapshot; never log, persist, or publish its csrfToken. */
export function browserAuthContext() {
  return context;
}
