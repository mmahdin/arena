> **ARCHIVED — before AUTH-09:** The `/api/v1/dev/*` routes and Dev Session have been removed. Do not follow legacy authentication instructions below. For current setup, see `AUTH09_DEV_SESSION_RETIREMENT.md`.

# Tia User Auth — Frontend Patch 1 (BFF foundation)

## Scope and status

Patch 1 adds the User BFF browser client, transport-level CSRF support, a
separate generation-fenced session store, and same-origin proxy routes. It does
**not** switch App.jsx or its login screen to Keycloak. The existing local Dev
Session UI remains active until Patch 2. No frontend visual, onboarding, chat,
profile, persistence, or backend schema changes are included.

Backend prerequisite: AUTH-05 through AUTH-08 must be applied, built and
verified with Keycloak + SQL Server. User login remains disabled unless the
backend SMS verification gates are deliberately enabled. Do not use this UI
with real patient data or consider it released for clinical use.

## Browser architecture

Browser origin (local target): `http://app.localhost:8080`.

- `GET /auth/user/login?return_to=...` is **top-level navigation**, never fetch.
- Keycloak owns the Persian phone/OTP screens and OIDC callback completion.
- `GET /auth/user/session`: `200` returns `principalType=user`, `principalId`,
  `expiresAt`, and session-bound `csrfToken`; `401` is anonymous, `503` is
  unavailable, not logged out. No OAuth token is available to JavaScript.
- `src/core/api/browserAuthState.js` retains the CSRF token in module memory,
  never React state, localStorage, sessionStorage, a URL or logging.
- `src/core/api/http.js` sends `X-CSRF-Token` for POST/PUT/PATCH/DELETE **only
  in BFF mode**. Missing token fails closed before the request. A late 401
  from an older request cannot clear a newer BFF session.
- `POST /auth/user/logout/sso` returns a server-controlled Keycloak URL; the
  SPA must verify its origin (`VITE_KEYCLOAK_ORIGIN`) then use top-level
  navigation. `POST /auth/user/logout-all` only revokes Theia app sessions
  across devices; it cannot terminate every remote Keycloak SSO session.
- `GET /api/v1/me` and existing onboarding/conversation APIs remain unchanged.

The Hash router uses `#/chat`, which cannot appear in the backend's sealed
`return_to`: fragments are rejected. `userLoginHref('chat')` instead yields
`return_to=/?next=chat`. Patch 2 will read and validate `next` using the actual
app route whitelist, restore the deep link, and defer to backend onboarding
progress when the profile is incomplete. No unsafe external return path is
accepted by this foundation helper.

## Deployment routing requirements

All User frontend assets, `/auth/user/*`, and owner-scoped `/api/v1/*` must be
served through the **same exact browser origin**. The edge proxies only the
API/Auth paths to the Go service, preserving Host and trusted proxy scheme.
The Nginx template now proxies `/auth/user/` and disables access logs for OIDC
callback URLs that contain short-lived authorization codes.

For the existing legacy-only local flow, Vite still serves `127.0.0.1:5173`
with API proxy to `127.0.0.1:8080`. Vite also has an `/auth/user` proxy, but
**Vite's default origin is not the BFF's configured `app.localhost:8080`**.
Do not claim successful OIDC/HttpOnly-cookie testing by opening the default
Vite URL. For live Auth testing at Patch 2, use a local edge/reverse proxy at
`app.localhost:8080`, running Go on a distinct internal port and proxying
Vite assets plus `/auth/user/*` and `/api/v1/*` to Go. Alternatively configure
an exact origin/port supported by both Go BFF and Keycloak callback settings.
The local Keycloak origin is `http://auth.localhost:8180`.

Configure the **public, non-secret** `VITE_KEYCLOAK_ORIGIN` in Vite for the
logout URL allowlist. It must be the exact Keycloak browser origin in that
environment. Production/staging require HTTPS, an allowlisted public callback
origin and correct secure cookie/reverse-proxy settings. Never put client
secrets or credentials into VITE_* variables.

## Next patch (cutover)

1. Replace `src/features/devsession` imports in App.jsx with a User Auth
   adapter that combines `createUserAuthStore`, the existing profile API,
   onboarding and existing owner-scoped data stores.
2. Keep the existing App.jsx `onInvalidate` cascade on identity changes,
   expiry and logout, including pending turns and in-memory chat drafts.
3. Replace DevLogin with a minimal mobile-first Tia sign-in CTA; the Keycloak
   theme owns phone and OTP entry. Do not add React SMS forms.
4. Restore allowlisted `?next=` deep links without overriding them with Home,
   and route incomplete users via server-backed onboarding progress.
5. Keep Dev Session code intact on backend until full local E2E acceptance,
   then switch it off with `ALLOW_DEV_LOGIN=false` and remove frontend usage.

## Verification

```sh
node --test scripts/auth-foundation.test.mjs
npm test
npm run check:foundation
npm run build
```

`npm run test:e2e:session` is a **legacy Dev Session** acceptance test, not a
real Keycloak test. Real browser acceptance of first/returning login, CSRF,
refresh, expiration, onboarding, chat, SSO logout and logout-all belongs to
Patch 2 after the Go/Keycloak/SQL Server stack is available. Do not claim
those flows passed until actually executed against the running services.
