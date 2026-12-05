# Tia User Auth — FE02 Keycloak/BFF frontend cutover

## Scope

The existing **Tia** React 19/Vite/JSX mobile UI now uses the verified Go BFF
User session. It does **not** create a synthetic Dev Session or show its old phone
form. Keycloak owns phone input and SMS OTP. Onboarding, chat, history, letters,
profile, privacy and existing Hash Routing are preserved without API migrations.
This is a local/synthetic-only integration, **not** approval for real mental
health users or production release.

The old `src/features/devsession` folder and old `scripts/e2e-*.mjs` Dev Session
fixtures are retained for historical isolated tests; they are not imported by
the mounted `src/App.jsx`. Do not interpret legacy synthetic E2E tests as proof
of real SMS authentication.

## Browser contract

- User browser origin: `http://app.localhost:8080`; Keycloak browser origin:
  `http://auth.localhost:8180`. The User SPA and `/auth/user/*` plus
  `/api/v1/*` must share the **exact** browser origin. No browser JWT, OAuth
  code exchange, direct Keycloak API request, or token storage.
- `GET /auth/user/session`: `200` returns the opaque session principal, expiry
  and a session-bound CSRF token. `401` is anonymous/revoked, `503` is
  unavailable (never treated as an invitation to create a Dev Session).
- After a valid session, `GET /api/v1/me` must have the **same** User UUID.
  Only then does `App.jsx` become authenticated and load profile/onboarding.
- Mutations send `X-CSRF-Token` from in-memory `browserAuthState.js`; the
  BFF HttpOnly session cookie is managed by the browser, not JavaScript.
  A `401` clears the identity + user-scoped stores. A 503 displays Retry.
- `GET /auth/user/login?return_to=...` is a **top-level browser navigation**
  to the Go BFF, which handles PKCE, state and Keycloak callback itself.
- The app uses Hash Routing (`#/chat`) while the BFF rejects fragments. A
  safe, allowlisted route such as `chat` becomes `/?next=chat` in the sealed
  backend login transaction. At return, `next` is validated again, removed
  from the query and applied only after profile/onboarding validation.
  Invalid/duplicate/unrecognized `next` values never grant navigation.
- First login starts the existing **hamrah-v2** onboarding at the backend-
  owned cursor; subsequent login resumes or enters a requested main route.
  Saving display name, onboarding answers, profile and conversations continues
  via the same `/api/v1/me*` and product contracts. No answer data is stored
  in web storage. No duplicate first-login account mapping in JavaScript.
  Note: current Go progress implementation returns `hamrah-v2` even though an
  older OpenAPI snapshot still lists `hamrah-v1`; verify runtime contract and
  do not silently renumber or downgrade the existing 26-step frontend flow.
- `POST /auth/user/logout/sso` sends a CSRF header, revokes the Theia session,
  returns a server-controlled logout URL validated against the **exact**
  `VITE_KEYCLOAK_ORIGIN`, and requires top-level navigation to complete the
  Keycloak browser logout. It is not equivalent to `logout-all` on other devices.
  If the handoff fails, the UI must show a recoverable error, not a false
  confirmation of global logout.
  The frontend validates the configured origin before sending the revocation
  request. A missing/invalid origin fails with `AUTH_CONFIGURATION_INVALID`
  without clearing the BFF session on the server.

## Run with the correct local origin

### Release build origin

The tracked `.env.production` supplies `https://auth.theia.chat` for the public
app. It takes precedence over an ignored `.env.local`, which Vite also loads
during production builds. Exported variables take precedence over both files;
staging must set its exact HTTPS Keycloak origin before building. All builds
reject missing, malformed, HTTP and localhost auth origins before bundling.
Local `npm run dev` continues to use `.env.development` / `.env.local`.

`deploy.sh` explicitly builds with `DEPLOY_KEYCLOAK_ORIGIN` (default
`https://auth.theia.chat`); `Dockerfile.Production` exposes the same public default
as a build argument. Changing a container's environment after the build does
not update the browser bundle. Preserve the exact-origin logout/link validation:
accepting arbitrary response origins would hide a deployment mistake.

Run `npm run test:browser:logout` to build the production bundle and exercise the
logout handoff/return without refresh at 360/390/430px and desktop. It also checks
that an untrusted logout origin is rejected. All HTTP responses are synthetic;
this is not live BFF/Keycloak acceptance.

### Local setup

**Prerequisite:** Backend AUTH-05 through AUTH-08 must be built and configured,
Keycloak `theia-users` must use the SMS-only flow and mapper, SQL Server
migrations through **0031** must be applied, and User login activation checked
with the backend's documented script. Do not bypass the verified-SMS gates.

1. Start Keycloak on `http://auth.localhost:8180` with its local mock SMS or
   configured provider and use its normal activation/verification procedure.
2. Configure the **Go backend** to listen on `127.0.0.1:18080` (not :8080,
   which is reserved for the User browser origin here). Use the actual backend
   listener configuration; don't blindly paste an unknown env key. For the
   local smoke run, its auth feature gates should be set after Keycloak checks:

   ```dotenv
   APP_ENV=local
   AUTH_BFF_ENABLED=true
   AUTH_USER_LOGIN_ENABLED=true
   AUTH_USER_SMS_FLOW_VERIFIED=true
   ALLOW_DEV_LOGIN=false
   ```

   Match exact User callback/public origin `http://app.localhost:8080` in Go
   and the Keycloak client. Configure trusted loopback proxy handling in Go.
3. Install the frontend dependencies with `npm ci` (requires access to the
   declared npm packages). The tracked, public `.env.development` supplies
   `VITE_KEYCLOAK_ORIGIN=http://auth.localhost:8180` for local development;
   `.env.local` or an exported value can override it. Production builds do not
   load this development file and still require the exact public HTTPS origin.
   In terminal 1:

   ```sh
   THEIA_DEV_API_TARGET=http://127.0.0.1:18080 \
   VITE_KEYCLOAK_ORIGIN=http://auth.localhost:8180 npm run dev
   ```

   In terminal 2, from the same frontend root:

   ```sh
   THEIA_DEV_API_TARGET=http://127.0.0.1:18080 npm run dev:auth-edge
   ```

4. **Open `http://app.localhost:8080` in the browser, not Vite :5173.**
   The local edge accepts only `app.localhost:8080`, proxies `/auth/user/*`
   and `/api/v1/*` to Go, and all other app resources/HMR to Vite. It strips
   browser cookies and CSRF from static/HMR requests to Vite and rejects
   `/api/v1/dev/*` and Staff Auth routes. It binds to loopback only and is
   **not** a production proxy.
5. For production-like deployment, serve the built SPA + `/auth/user/*`
   and `/api/v1/*` from the same HTTPS User origin via the existing
   `docker/nginx.conf.template`; use secure __Host- cookies and configure
   the exact public Keycloak origin. No wildcard CORS or shared Staff origin.

If Go cannot be moved to :18080 or Keycloak does not accept the exact local
callback, fix those underlying configuration issues before browser E2E.
Opening Vite :5173 directly is **not** a valid BFF/cookie smoke test.

## E2E acceptance checklist (requires live Go, Keycloak, SQL Server)

- [ ] New SMS-confirmed user -> valid BFF session -> same internal User UUID
  in `/auth/user/session` and `/api/v1/me` -> original onboarding starts.
- [ ] Refresh while onboarding -> backend cursor resumes, no duplicate User.
- [ ] Final Ready saves approved answers and opens Chat without a new Dev
  identity. Returning login retains profile and chat history.
- [ ] Visiting `/#/history` while anonymous -> Keycloak login -> the same
  main route, unless backend requires unfinished onboarding.
- [ ] Visiting `/?next=chat`, duplicate `next`, `next=name` or external URL
  never bypasses onboarding/route constraints or produces open redirects.
- [ ] Refresh on Chat, Settings and History preserves the selected route.
  Updating profile in Settings does **not** redirect to Home.
- [ ] Protected POST/PATCH/DELETE includes the current CSRF header; 403
  missing/wrong CSRF fails closed; no token is persisted in browser storage.
- [ ] Mid-session 401/back-channel logout clears conversation/profile stores,
  does not show old user content, and presents a safe sign-in screen.
- [ ] SQL/Keycloak unavailability is not represented as a successful logout;
  Retry is available, and no Dev Session fallback is called.
- [ ] Tia logout revokes current app session and navigates to Keycloak's
  logout URL; returning does not silently re-expose protected content.
- [ ] Mobile widths 360/390/430px, keyboard/screen reader, RTL and reduced
  motion retain the existing design. No OTP input was added in React.

## Verification available without a live backend

```sh
node --test scripts/auth-foundation.test.mjs scripts/auth-cutover.test.mjs scripts/auth-edge.test.mjs
npm test
npm run check:foundation
npm run build
```

`npm run test:e2e:session` is a **legacy synthetic login** test; it does not
prove that the real Keycloak SMS flow works. No real SMS, Keycloak or SQL Server
integration is inferred from Node tests or the frontend build alone.
