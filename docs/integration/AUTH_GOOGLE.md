# Google and SMS login

The SPA reads `/auth/user/methods` and offers enabled SMS/Google sign-in through
the existing BFF navigation. Keycloak owns authentication; no browser OAuth SDK,
credentials or token persistence are added.

Google account linking has been removed from Settings, the transport and BFF.
Google and SMS remain independent sign-in methods. Existing identities remain
unchanged; no merging, unlinking or account conversion is performed.

Settings Profile displays `loginContact` read-only, labelled «شماره موبایل» for
`loginMethod=sms` or «ایمیل» for `google`. Values come only from the verified
current User BFF session and stay in owner-scoped memory. Both signed and browser
boundaries validate the method/value; contact never selects an account. Missing
metadata shows a non-blocking unavailable message and a bounded retry. Retry
refreshes only the current authenticated session, preserves profile edits on
network/server errors, deduplicates clicks, and discards late results after
logout or owner changes. It never guesses contact from a suffix. Logout,
expiry, 401 and owner switches clear it. Long emails wrap in both themes and RTL.

Backend migration 0076 and the updated Keycloak provider must precede rollout.
See the backend Auth README and `docs/operations/google-sign-in.md`.
Verify with `npm test`, `npm run test:browser:login-contact`, and the account
erasure/auth-resume browser regression checks.

Validation on 2026-12-03: 209 frontend unit tests and 43 foundation checks pass.
Built-app browser tests cover SMS/Google read-only contact, long email wrapping,
legacy/revoked sessions and the absence of linking at 320/360/390/430/1280 px in
both themes. Account erasure and auth-resume browser regressions also pass.
Production was not changed or deployed, per the owner's explicit instruction.


Recovery regression and rollout evidence: [2026-12-04 validation](../quality/login-contact-recovery-2026-12-04.md).
A retry cannot manufacture missing metadata on an old BFF session: the updated
Keycloak provider and mapper must be installed before a new login can populate it.
