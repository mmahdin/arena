# Tia (تیا) — Persian mental-health frontend

> **FE03 Auth acceptance:** local isolated checks: `npm run test:auth`; opt-in
> Real Keycloak/Go/SQL browser check: `npm run test:e2e:auth-bff` (manual SMS
> entry required). See `docs/integration/AUTH_BFF_LIVE_ACCEPTANCE_FE03.md`.

> **Current authentication:** Tia's user frontend uses Keycloak SMS login through the
> Go BFF, not the legacy synthetic phone login described in older sections below.
> Start with [AUTH_BFF_FRONTEND_CUTOVER.md](docs/integration/AUTH_BFF_FRONTEND_CUTOVER.md)
> for the canonical same-origin local setup and prerequisites.

React 19 + Vite frontend for Tia. The app is Persian-first and RTL, with a connected onboarding and chat experience. Local runs are restricted to synthetic tester accounts and data.

## Run locally
```bash
npm ci
npm run dev
```
For authenticated local use, configure Go on `127.0.0.1:18080` and Keycloak on
`http://auth.localhost:8180`, then run Vite and the local auth edge in separate terminals:

```bash
THEIA_DEV_API_TARGET=http://127.0.0.1:18080 VITE_KEYCLOAK_ORIGIN=http://auth.localhost:8180 npm run dev
THEIA_DEV_API_TARGET=http://127.0.0.1:18080 npm run dev:auth-edge
```

Open `http://app.localhost:8080`. See the cutover guide above for backend,
Keycloak and migration prerequisites; opening Vite directly is not a valid BFF session setup.

## Current onboarding
The UI has 21 visible onboarding screens while preserving 26 server cursor positions for safe resume. The privacy page, conversation-sharing toggle and voice picker have been removed. Gender, religion and neurodivergence questions are not collected; therapy history is optional. The check-in introduction remains, but reminder scheduling and controls must be completed before launch.

Explicit allowlisted answers are stored at final Ready and relevant information is sent to the configured AI service for conversation personalization. Product policy: these answers are not used to train models.

See `AGENTS.md`, `PRODUCT_CONSTITUTION.md` and `docs/integration/ONBOARDING_V2.md` before making changes.

### AUTH-09: only real User BFF authentication

Use `http://app.localhost:8080` through the local auth edge, with Keycloak SMS verification.
The UI uses `/auth/user/session`, `/auth/user/login`, `/auth/user/logout/sso` and
server-owned user profile APIs; there is no synthetic identity login, preview
API or Dev Session fallback. Run `npm run test:e2e:auth-bff` for live acceptance.
