## Chat streaming cutover

The active Chat uses the existing authenticated `POST /api/v1/conversations/{id}/turns/stream` SSE endpoint. The JSON-only chat notes below are historical. Provisional deltas never enter the stored message list or bookmark actions; only a completed terminal result and canonical history reconcile a turn. Retry first checks owner-scoped status, explicitly requeues failed/cancelled turns and reuses the same UUID and exact text. Never auto-fallback to another POST after a lost response. Preserve BFF session/CSRF fencing and existing RTL layout. See `docs/integration/CHAT_STREAMING.md`.

> AUTH-09: All active user authentication is Keycloak SMS + Go User BFF. No synthetic identity endpoints or fallback exist.

## Tia FE03 live authentication acceptance and mobile resume checks (2026-11-21)

Tia User BFF authentication is active in the UI. Foreground/bfcache return now
revalidates the User BFF session and its expiry; never assume an older cookie
is still valid. While the known session is unexpired, resume checks must keep
the same screen mounted: do not switch to the login/loading view or reset
drafts, focus, selection, scroll or open panels for the same user. Keep expiry
timers armed during background checks, deduplicate concurrent resume events,
and fail closed on expiry, revocation or verification failure. Clear the old
owner before loading a changed account's profile. The isolated
`npm run test:browser:auth-resume` uses synthetic HTTP fixtures; it is not live
authentication acceptance. For real integration use `npm run test:e2e:auth-bff` with a
manual hosted Keycloak SMS login, only in a local synthetic environment.
See `docs/integration/AUTH_BFF_LIVE_ACCEPTANCE_FE03.md`.

## Tia User BFF authentication cutover (2026-11-21)

The live `src/App.jsx` now uses Keycloak SMS via the Go User BFF with no synthetic
session fallback in deployed code. Preserve the existing mobile Persian UI, hash routes,
onboarding cursor, chat and profile contracts. Read
`docs/integration/AUTH_BFF_FRONTEND_CUTOVER.md` before modifying auth. Older Dev
Session instructions below are historical and superseded for the live app.

## Approved onboarding and data-use decisions (2026-11-19)

The user explicitly requested using relevant onboarding information throughout chat.
Send only explicit allowlisted `onboardingAnswers` on final Ready, with accurate
server-storage/AI-processing copy. Product policy: these answers are not used to train
models. Ordinary profile edits omit answers to preserve them. Gender, faith and
neurodivergence questions are removed; therapy history is optional and skippable.
The onboarding privacy page and Settings sharing toggle are removed. The voice picker
is removed; browser read-aloud in Chat remains a separate accessibility action.
The check-in introduction stays, but scheduling and user controls must be complete
before launch.

## UX refinement product boundary (2026-11-04)
The active product now has two primary experiences: **Chat** and **Letters**. Home's reflection card and diary-writing UI were removed by user request; do not reintroduce journaling/reflection prompts into Letters or Home without a new product decision. Legacy `#/day` and `#/insight` resolve to Letters. Opening Chat from Home must preserve/resume conversation context and must not auto-create a new conversation. Letters are frontend-only until an approved backend adapter is wired; sample content must remain explicitly illustrative, and personalized letters require server-owned conversation provenance. See `docs/integration/LETTERS_FRONTEND_BOUNDARY.md` and `docs/integration/UX_REFINEMENT_2026_11.md`. Existing reflection API/store modules and backend data remain untouched.

## Onboarding route and cursor compatibility
The visible onboarding flow has 21 screens. `privacy`, `identity`, `faith`, `neurodivergent`, and `voice` are hidden tombstones in `ONBOARDING_CURSOR_ROUTES` to preserve the existing `hamrah-v2` server cursor ordinals (26 positions). `ACTIVE_ONBOARDING_ROUTES` defines the visible journey. Advance hidden ordinals sequentially through the existing API; never renumber saved progress. `testimonials`, `research`, and `experts` remain separate legacy routes for completed profiles; Research remains available from the About menu.

## HAMRAH-INTEGRATION-05 — Tia onboarding
The current journey has 21 visible pre-Chat screens and 26 stable server cursor positions. The visible sequence is defined in `FLOW`; `ONBOARDING_CURSOR_ROUTES` preserves removed positions for safe resume. **Never renumber the persisted cursor without a backend migration.** Saving `displayName`, `conversationStyle`, and the allowlisted onboarding answers happens on final `ready`. See `docs/integration/ONBOARDING_V2.md`.

---

## HAMRAH-INTEGRATION-03 — Connected Chat and History
- This incremental frontend patch **requires HAMRAH-INTEGRATION-02 v2** (fictional phone login). Never apply the rejected seeded-user Task 02 patch.
- Chat and History use the existing backend contract; no new API, MSSQL migration, schema or provider feature was added.
- `src/features/conversation/api.js` is the sole conversations transport and `store.js` scopes messages/turns by the current `/me` user UUID. It clears on tester switch/logout/401 and fences stale asynchronous responses.
- `src/screens/Main.jsx` now renders **server** message content, real history, delete-confirmation and explicit failed-turn Retry; no canned AI response, generated insight or fake saved-message action.
- After 409/503/network errors retry **the same** `clientTurnId` and text. Use `GET /messages` after success to reconcile stored message pairs. A lost response from the initial conversation **creation** can still leave an empty orphan: create itself is not idempotent, record as a future backend improvement.
- Run `npm test`, `npm run check:foundation`, `npm run build`, and opt-in `npm run test:e2e:chat` with real local Go/MSSQL Mock AI. Only `npm test` and structure can be claimed as passed in this sandbox.

---

# AGENTS — Tia (تیا) frontend, new designer-source edition

## Approved appearance update (2026-11-30)
The user explicitly approved replacing the previous fixed dark Home/Chat/History/Settings treatment with a shared landing/app appearance. Light is the default; dark mode is optional and user-controlled in Settings. Use the landing palette, keep both modes consistent across every route, and persist the preference under `theia-theme` (migrating `theia-landing-theme` when present). This approved appearance decision supersedes earlier notes that require Home/Chat to remain dark or onboarding and main-app screens to keep different fixed surfaces. Preserve layout, typography, illustrations, routes and interactions while changing only theme treatment.


**Main rule: the attached `ai-therapist-frontend(1).zip` is the authoritative product UI design.** Preserve the actual React/JSX screens, `src/styles.css`, route flow and original illustrations. Do NOT import or rebuild the earlier Rahrah/Wellbeing frontend, and do not silently turn the project into TypeScript, Tailwind or React Router.

## Read in this order
1. `MVP_SCOPE.md` (what is ready for the currently approved *internal* build).
2. `PRODUCT_CONSTITUTION.md` (identity, sensitive claims, data limits).
3. `TECHNICAL_CONSTITUTION.md` (actual JSX/CSS/Vite architecture and rules).
4. `FRONTEND_DESIGN_SPEC.md` and `docs/design/SOURCE_PRESERVATION_AUDIT.md` (frozen new visual baseline).
5. `REPO_MAP.md` (routes/screens/source ownership).
6. `docs/integration/UI_BACKEND_GAP_MATRIX.md`, `docs/integration/BACKEND_CONTRACT.md`, then `docs/roadmap/BACKEND_FRONTEND_INTEGRATION_PLAN.md`.
7. Appropriate `.agents/skills/<name>/SKILL.md` and its linked references before modifying that area.
8. `VALIDATION_REPORT.md` and `NEXT_AGENT_TASKS.md`.

## Product decision hierarchy
- **Source of truth for look, brand, interaction layout, and intended user journey:** this *new* designer JSX source, under the Persian brand **تیا**.
- **Source of truth for what the currently validated backend actually supports:** current backend `contracts/openapi/openapi.yaml` and Go/MSSQL implementation; the frontend OpenAPI snapshot is only a reference copy.
- **Current testing restrictions:** internal / local / synthetic data only; don't imply the UI is clinically safe or publicly released. When a designed flow asks for something the backend does not support, **log a product/backend gap**, preserve the design, do not fake connected behavior or invent endpoints.
- **Unsupported claims are not product facts:** testimonials, 6000 ratings, 14 research articles/university associations, named clinicians, 'saved on phone' and 'delete account' copy are unverified or contradict the local prototype. Do not display as real to any real user; correct or gate before connecting testers while preserving layout.

## Present implementation (do not assume more)
- React 19 + **JavaScript/JSX**, Vite 6, lucide-react and custom CSS; no React Router, Tailwind or typed API client.
- `src/App.jsx`: `#/route` hash navigation and temporary local synthetic session via backend cookie. Chat/history still unconnected and must not display fake AI replies.
- `src/screens/Onboarding.jsx`: 21 visible onboarding screens backed by a 26-position stable server cursor. Selected allowlisted answers are submitted on final Ready for conversation personalization; no gender, faith, neurodivergence, voice, referral or privacy-preference fields are submitted.
- `src/screens/Main.jsx`: Home, health-related survey, a static day card, static History, menu, mock chat and static AI Insight. Chat's `setTimeout` reply is a demo, not AI.
- `src/data.js`: onboarding questions, approach choices, sample conversation and unverified review copy; the onboarding voice catalogue was removed.
- CSS/fontrendering and `public/assets/**` are design artifacts; preserve.

## Implementation rules
1. Freeze the source (manifest + screenshots on real device when available). Add API/state logic in `src/core/api/*.js` and feature folders as needed, then wire screens one at a time. Do not mass-replace JSX/class names.
2. Browser always calls relative same-origin `/api/v1/*` through localhost Vite proxy, `credentials:'include'`. No direct LLM/MSSQL access, cookies or secrets in JS, URL, localStorage/sessionStorage or logs.
3. Hamrah v2 uses a **phone-shaped internal tester identifier** (`09xxxxxxxxx`), never a dropdown of seeded testers. Signed HttpOnly revocable session lives on backend. On tester switching/logout, clear all tester-scoped React data and reject stale pending responses.
4. The connected profile supports displayName, conversationStyle, onboardingCompletedAt and the explicitly allowlisted onboardingAnswers contract. Keep the allowlist narrow, validate each selected value, and never add a sensitive field without a concrete personalization purpose.
5. Chat uses **POST SSE** (see streaming cutover above). New turn has `clientTurnId` UUID, same UUID **and exact text** on retry. No fabricated reply when the request fails. GET turn status/messages/list and server 401/404/409/429/503 govern UI behavior.
6. Timed sessions, surveys/insight, generated voice, bookmarks, regeneration and analytics are not implied by the onboarding. The onboarding voice picker and privacy-sharing toggle are removed. Browser read-aloud is a separate client-side accessibility feature. Check-in scheduling must be implemented before launch.
7. Update `docs/integration/UI_BACKEND_GAP_MATRIX.md` whenever a screen is connected. Verify visual regression at 360/390/430px, desktop, keyboard and reduced motion.
8. `npm run check:foundation`, `npm run check:source-baseline` (only before intentional source changes), `npm test`, `npm run build` and connected Playwright should be reported individually as PASSED / FAILED / BLOCKED / NOT RUN. Do not equate source audit to runtime verification.
9. Do not run schema or deployment changes on production/shared databases. Only synthetic local tests; backend currently MSSQL 2022. No public access/auth or real patient data.

## HAMRAH-INTEGRATION-02 v2
