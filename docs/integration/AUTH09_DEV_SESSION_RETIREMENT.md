# AUTH-09 — Retired synthetic identity flow (User frontend)

The User frontend now uses only the real Go User BFF, never legacy Dev Session.
`src/features/devsession`, `scripts/dev-session.test.mjs`, and the old browser
scripts requiring fictitious phone logins were deleted. The API transport always
uses `credentials: same-origin`; unsafe methods require the in-memory
`X-CSRF-Token` provided by `/auth/user/session`.

Current acceptance: `npm test`, `npm run test:auth`, `npm run build`, and the
opt-in `npm run test:e2e:auth-bff` with a running Keycloak/Go/SQL/edge stack.
The isolated `test:e2e:approach` remains a UI-only design fixture without
identity, cookies, or backend calls.

The accompanying backend AUTH-09 patch permanently removes `/api/v1/dev/*`,
the signing/guard code, and the old session/phone SQL tables via migration 0032.
Historical docs describe superseded development approaches; never use their
old endpoints or test-user flows. Live user and Staff BFF origins stay separate.
