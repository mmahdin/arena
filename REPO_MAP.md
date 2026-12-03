# Repo map — Hamrah designer source

| Source | Actual behavior in the uploaded ZIP | Future integration owner |
| --- | --- | --- |
| `src/main.jsx` | React StrictMode bootstrap, locally loaded Persian fonts, CSS | Do not break |
| `src/App.jsx` | Hash `#/route` router, local name/answers/messages, toast, reset | Add session bootstrap + adapter orchestration carefully |
| `src/screens/Onboarding.jsx` | Welcome/Reviews/Research/Experts/Name/Privacy/Questions/Age/Voice/Approach/Ready | Keep 25-step visual design; gate unsupported intake, map name/approach to profile |
| `src/screens/Main.jsx` | Home/Survey/Day/History/Menu/Chat/Insight; fixed delayed chat reply | Replace mock send, history and user actions incrementally |
| `src/components/UI.jsx` | Original buttons, icons, illustrations, lettering, artwork | Reuse existing primitives |
| `src/data.js` | `FLOW`, question/voice/approach options, reviews and sample messages | DEMO data, not verified facts or server truth |
| `src/styles.css` | Responsive mobile shell, theme/color tokens, visual treatment | Source of truth for visual system |
| `public/assets/` | 9 floral/portrait PNG/JPG assets | Preserve intact; names/persona credentials need copy review |
| `vite.config.js` | React/Vite dev/preview config, localhost API proxy (handoff addition) | Do not expose local API to LAN |
| `contracts/openapi/` | Task07-derived backend contract snapshot | Sync from actual server before wire-up |
| `docs/integration/` | Exact UI/API gaps and integration behavior | Consult before new endpoint work |
| `.agents/skills/` | 7 locally scoped coding-agent workflows | Read by matching feature |
| `scripts/check-foundation.mjs` | No-dependencies static audit | Not a substitute for browser/backend tests |
| `docs/design/original-source-sha256.json` | SHA-256 manifest of original UI source assets | Verify no unintended loss |

## Source screens and routes
Onboarding order: `welcome → testimonials → research → experts → name → simple-intro → privacy → deeper-intro → therapist → age → concerns → focus → feelings → neurodivergent → faith → know-intro → interests → relationships → strengths → barriers → almost-intro → voice → approach → ready → home`.

Secondary routes: `survey`, `day`, `history`, `menu`, `chat`, `insight`. Hash router uses no login guard yet; history and insights contain hardcoded examples; outgoing replies are hardcoded in a `setTimeout` in `Main.jsx`.

## Tia User BFF authentication (FE01 + FE02, live UI cutover)

- `src/features/auth/UserLogin.jsx` uses one mobile CTA; Keycloak owns phone and SMS OTP UI.
- `src/features/auth/sessionStore.js` checks the BFF session and matching `/api/v1/me` owner before publishing authenticated state; generation/Abort fences remain.
- `src/features/auth/returnRoute.js` preserves allowlisted hash destinations through `/?next=...` and consumes the query; backend onboarding cursor remains authoritative.
- `src/core/api/browserAuthState.js` keeps CSRF in memory; `src/core/api/http.js` requires it on unsafe product requests. No browser tokens or direct Keycloak OAuth code processing.
- `src/screens/Main.jsx` offers SSO logout but no synthetic tester switch.
- `scripts/auth-dev-edge.mjs` serves a loopback **app.localhost:8080** origin, proxies Go and Vite separately, and withholds cookies/CSRF from Vite; production continues using `docker/nginx.conf.template`.
- See `docs/integration/AUTH_BFF_FRONTEND_CUTOVER.md` for exact setup, validation and limitations. Internal/synthetic-only, not a clinical release.

## Tia FE03 authentication integration gate

- `src/features/auth/sessionStore.js` and `src/App.jsx`: expiry timer and
- `scripts/e2e-auth-bff.mjs`: opt-in headed mobile-viewport Playwright
  validation against real local Keycloak, Go BFF and SQL-backed identity.
- `scripts/auth-live-support.mjs`: bounded origin and secret-free cookie,
  identity and realm checks for the live runner.
- `docs/integration/AUTH_BFF_LIVE_ACCEPTANCE_FE03.md`: runbook and matrix.

## Marketing landing (2026-12-03)

- `landing.html`: marketing HTML, metadata and readable pre-JavaScript fallback.
- `src/landing/main.jsx`, `Landing.jsx`: independent React marketing entry and composition.
- `src/landing/components`, `content`, `lib`: supplied design's scroll scenes, Persian copy and animation helpers.
- `src/landing/design.css`: reference styles with a plain CSS reset; `integration.css`: eNAMAD/footer and viewport adaptations.
- `src/landing/main.js`, `landing.css`: existing privacy page assets, retained separately.
- No changes to the authenticated SPA entry, hash routes, BFF or backend contracts.
