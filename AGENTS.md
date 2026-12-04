## Home tour «راهنمای تیا» (2026-12-04)

The owner requested a first-visit, interactive tour of the real Home screen.
Code: `src/features/home-tour/` (`HomeTour.jsx`, `home-tour.css` with `ht-` names,
`steps.js` copy, `layout.js` placement maths, `tourState.js` device memory). It is
independent of registration onboarding and its server cursor; do not touch either.
Rules: it renders inside the visible Home section only (never the drawer's
`underlay` copy); the real Home is made `inert` while it runs; every demo is a local
copy (detached `MoodSprout` + slider, flying `MiniEnvelope`, preview drawer) and
never calls the mood, conversation, letter, profile or privacy stores or the
network. Letters and notifications are not enabled by it. The optional Home push
invitation waits until the tour closes (skip or completion). It is recorded as seen
per `/me` user id in `hamrah:home-tour:v1:<id>` the moment it is first shown (so a
refresh never restarts it), cleared on permanent account deletion, and replayed only
from the drawer item «راهنمای تیا». If storage cannot persist, it does not auto-start.
Persian copy is approved text: change it only on request. Tests:
`node --test scripts/home-tour.test.mjs`, `npm run test:browser:home-tour`.
Browser tests that open Home as a new account must pre-set the seen key (see
`test-home-mood-browser.mjs`). See `docs/design/HOME_TOUR_2026_12.md`.

## Early optional notification invitation (2026-12-03)

The owner requests a standard notification permission invitation early in use.
After authentication/onboarding, Home may prepare and offer device push when
letter reception is enabled and the backend/browser support it. This supersedes
LETTER-11's settings-only mounting restriction for the Home invitation. Native
permission/subscription must still start directly from an explicit enable click.
Keep Later, close and Escape available; no invitation during login/onboarding,
when denied/unsupported/unavailable, or for an existing registration. A device-wide
local dismissal flag contains no identity or credentials and prevents repeat
nagging; manual settings remain available. Never auto-enrol or fake enabled state.

## Letter reception rollout to all accounts (2026-12-03)

The owner requests a one-time default-on rollout to all non-deleted existing
accounts, including prior opt-outs, through backend migration 0078. Subsequent
user opt-outs remain authoritative. This supersedes LETTER-11's historical
preservation rule for that rollout. Keep reading the server control value;
never force checked=true in the frontend or fabricate a push subscription.
Device notifications still need explicit browser permission and a real
session-bound registration. Keep the public disclosure accurate.

## Login contact display; account linking removed (2026-12-03)

The owner removed Google account linking entirely. SMS and Google remain
independent login/registration methods. No Settings linking control, BFF linking
route or linking handoff exists. Disable Keycloak's idp_link required action on
realm activation; preserve existing identities and federated associations.
Settings Profile displays the current session's verified login phone or Google
email read-only. Signed ID-token-only metadata is AES-GCM sealed in the User
session (migration 0070), never used for identity resolution or AI context.
Existing sessions remain valid and need fresh login to populate this metadata.
This supersedes earlier instructions to offer explicit Google linking.

## LETTER-11 — Quiet letter preferences (2026-12-03)

The owner requests new letter reception defaults on and a less prominent UI.
The inbox shows only letters, with a quiet settings gear in the header; the
existing native BottomSheet holds the reception switch and device push controls.
Do not mount PushControl until the user opens settings. The backend remains
source of truth: migration 0067 defaults new AI state on, existing stored
choices and prior missing/off rows remain unchanged. Do not guess on the
frontend or auto-request notification permission. Keep the onboarding and
privacy disclosure accurate; the default is not an explicit consent event.

## Permanent account deletion (2026-12-03)

The owner requires a permanent-delete action in Settings. It confirms the
irreversible operation and calls the existing BFF/CSRF-protected DELETE /me.
204 clears this owner's browser data and returns to login; 202 also closes
access but accurately states cleanup is pending. Managed backup replacement is
asynchronous. Dependency errors remain retryable and never claim completion.
Use `npm run test:browser:account-erasure` for synthetic confirmation/cancel,
CSRF, duplicate clicks, pending/error/retry and owner-specific cleanup checks.

## Approved landing replacement (2026-12-03)

The owner supplied `/home/mahdi/Documents/everything/ramona/vision/ramona social worker`
as the replacement marketing design. `landing.html` now mounts the imported
JSX scroll scenes in `src/landing/Landing.jsx`, with `design.css` preserving the
reference and `integration.css` holding adaptation fixes. Keep the existing
Vite/JavaScript stack, app authentication and app screens. The landing has no
product API calls. Retain the existing eNAMAD credentials and verification link,
the privacy link, and the shared appearance helpers (including favicon updates).
`src/landing/main.js` + `landing.css` serve the separate privacy page;
`src/landing/main.jsx` serves the new landing. See `docs/design/LANDING_IMPORT_2026_12.md`.

## Remove final interstitial (2026-12-03)

The owner also removed `almost-intro`. Keep ordinal 20 as a hidden tombstone.
Therapist now advances directly to approach (21); Back returns to therapist.
There are 8 visible onboarding screens; old cursors 7–20 resume at approach.

## Shortened onboarding (2026-12-03)

The owner removed `deeper-intro` and `know-intro` plus all eight questions in
those sections. The active flow now has **8** screens before Home:
welcome, simple-intro, name, age, therapist, approach, referral,
ready. Age and therapy history remain skippable. Keep all 26 `hamrah-v2` cursor
positions as tombstones; never renumber saved progress. Retired positions 7–20
resume at `approach` (21). Only age and optional therapist answers are sent
on Ready. Historical answers remain stored but excluded from AI context;
legacy submissions are validated then stripped by the backend. This supersedes
older onboarding counts/answer lists below. Synthetic browser checks:
`npm run test:browser:onboarding-short` and `npm run test:browser:onboarding-chat`.

## LETTER-10 — Optional letter push (2026-12-03)

The owner now requests explicit device notification opt-in in the existing inbox.
Use the authenticated same-origin LETTER-10 API and payload-free Web Push worker;
no automatic permission request, letter content in notifications, private cache,
or replacement of unrelated service workers. This supersedes the earlier no-push
clause. Requires migration 0066 and configured backend VAPID keys.

## LETTER-06 — Product integration (2026-12-03)

The Letters inbox uses server-owned read state, total unread count and cursor pages.
Use the independent `personalized_letters` AI-control consent key (default off)
and existing BFF/CSRF boundary. The reader offers optional feedback and confirmed
soft-delete. Do not send letter text as part of a user message: pass typed
`letterId` and preserve it for retries; parse the old marker only when displaying
historical messages. Keep existing reader layout and theme, no generation button
or push notification. Requires backend LETTER-06 / migration 0064.

## Mood trend over time (2026-12-03)

At the owner's request the recorded mood is now readable as a trend. It lives on
its own route, `#/mood-trend` («روند حالِ من» in the drawer menu), not on Home:
Home stays the minimal sprout + slider + «بیا حرف بزنیم» composition. The screen
covers the last 14 local calendar days and reads the existing owner-scoped
`GET /api/v1/me/mood-checkins` through the same `createMoodStore` Home records
into; no new endpoint or aggregate. A day without a check-in is a gap, never
level 0 and never interpolated. Because the five-step scale is an ordinal
self-report, the screen shows counts and each day's own Persian mood title and
computes no average, score or streak. Every plotted value is also listed as text,
so nothing depends on reading the chart. Files: `src/features/mood/MoodTrend.jsx`,
`trend.js`, `mood-trend.css` (`mt-` namespaced); the header reuses the shared
`.settings-header` rule. See `docs/integration/UI_BACKEND_GAP_MATRIX.md`.

## Home light-mode contrast (2026-12-02)

At the owner's request, the light Home screen now has more contrast. The
`MoodSprout` light palette is more saturated, with soft leaf and stone edges, a
shaded cloud and a warm sun core. Menu, letter and «بیا حرف بزنیم» use a deeper warm
surface (`--home-surface`) with a hairline edge and a soft lift. Envelope,
history sheets and caption sit closer to ink. These are light-only overrides,
so dark mode, the layout and the animations are unchanged. Do not revert to the
paler `--theme-card` treatment.

## Home mood caption and chat without the light mark (2026-12-02)

At the owner's request the Home mood slider was redesigned (level-tinted seed
thumb, lit cool-to-warm track, dot stops). While expanded, it shows the current
title from `MOOD_CAPTIONS` above the slider. When collapsed, the last recorded
mood is accessible through the sprout button. Chat no longer shows the animated
`TheiaLightMark` beside Tia's onboarding greeting or in the empty new-conversation
state; do not add it back.

## Google authentication amendment (2026-12-02)

User login offers enabled methods from `/auth/user/methods`; Google and SMS both
navigate through the existing BFF and Keycloak. Settings uses the CSRF-protected
native Keycloak linking handoff. No browser Google SDK, OAuth secrets or parallel
session system. Preserve onboarding/profile ownership and the shared theme. See
`docs/integration/AUTH_GOOGLE.md`. No production deployment is authorized.

## Home mood tracker replaces the Home illustration (2026-12-02)

At the owner's request the old animated atom/orbit Home illustration
(`TheiaHomeArt`) was removed completely. Its place at the centre of Home, directly
above «بیا حرف بزنیم», is now the interactive mood tracker from the attached
`theia-mood-reference`: `src/components/illustrations/MoodSprout.jsx` (+
`mood-sprout.css`, `ms-` namespaced so it never collides with the onboarding `.sp`
story sprout) and its seed slider (left = struggling, right = good, even in RTL;
`flip={false}`). Level 0 shows rain and drooping leaves; higher levels move toward
sunlight and a healthier plant. Moving the slider previews the mood. The
latest selection saves after a 1.5-second pause, once any drag is released.
After saving, the slider collapses and can be reopened by touching the sprout.
Dismissing or leaving before the save discards the preview. The first return to
Home after sending a new Chat message reveals the slider, even if sending fails.
Selecting the same level again during that follow-up is a separate check-in.
Each check-in has its own `recorded_at` and retry ID. Earlier rows of the day
are preserved as `replaced`.
Under the drawer the tracker is inert. `MoodSelector.jsx`, the status pill and the check-in
sheet are gone. Browser regression: `npm run test:browser:home-mood` (synthetic
fixtures; set `BROWSER_BIN` if Playwright's bundled Chromium is missing).

## Daily mood check-in on Home (2026-12-02, superseded UI)

The owner moved the onboarding mood step («این روزها حالت چطوره؟») to Home as an
optional daily check-in. `mood` is now a hidden cursor tombstone (ordinal 8;
19 visible onboarding screens, 26 cursor positions) and is no longer sent in
`onboardingAnswers`. (The status pill + sheet UI described originally was replaced
by the central Home mood tracker above.) It must never block or precede starting a conversation. Entries are
server-owned per local calendar day (`src/features/mood/*`, backend
`/api/v1/me/mood-checkins`), identity-scoped like letters and reset on
logout/user switch. Settings offers an account-owned, on-by-default control
for using the latest active mood check-in within 24 elapsed hours in Chat.
Settings reads and saves `moodInChatEnabled` through the authenticated
`/api/v1/me/privacy-preferences` route. The chat request keeps sending
`clientTurnId` and `message`; the backend selects the mood independently. See
`docs/integration/UI_BACKEND_GAP_MATRIX.md`.

## Chat streaming cutover

The active Chat uses the existing authenticated `POST /api/v1/conversations/{id}/turns/stream` SSE endpoint. The JSON-only chat notes below are historical. Timed-out deltas may remain visible in memory with an incomplete label and clear on retry or navigation. Provisional deltas never enter the stored message list or bookmark actions; only a completed terminal result and canonical history reconcile a turn. Retry first checks owner-scoped status, explicitly requeues failed/cancelled turns and reuses the same UUID and exact text. Never auto-fallback to another POST after a lost response. Preserve BFF session/CSRF fencing and existing RTL layout. See `docs/integration/CHAT_STREAMING.md`.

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


**Main rule: use the current designer JSX/CSS and approved product decisions as Tia's design authority.** The attached `ai-therapist-frontend(1).zip` is the original baseline. Extend the existing JavaScript/JSX screens, custom CSS, hash routes and illustration roles.

## Design workflow for frontend changes

- For any user-facing change to the app or landing page, including new feature states and UI copy, read the [design baseline skill](.agents/skills/wellbeing-frontend-design-baseline/SKILL.md) and [design contract](FRONTEND_DESIGN_SPEC.md).
- For changes to layout, controls, gestures, direction, or motion, also use the [Persian mobile and RTL skill](.agents/skills/wellbeing-frontend-mobile-rtl/SKILL.md). For sensitive questions, AI or health claims, consent, or data-use copy, also use the [safety UX skill](.agents/skills/wellbeing-frontend-safety-ux/SKILL.md).
- Extend the closest live screen and reuse its components and theme tokens. Apply the accessibility guidance to the affected UI, including both themes and the applicable interaction states. Keep external design recommendations subordinate to the approved Tia design and current product behavior.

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
