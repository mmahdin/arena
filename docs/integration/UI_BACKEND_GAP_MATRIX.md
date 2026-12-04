## Compact sign-in privacy acceptance — 2026-12-04

At the owner's request, sign-in now shows one initially unchecked checkbox:
«سیاست حریم خصوصی تیا را خواندم و می‌پذیرم.» The policy title links to
`/privacy.html` in a separate tab; reading it does not select the checkbox.
The longer inline data-use explanation is removed. Acceptance remains local
to the mounted sign-in screen and gates both SMS and Google BFF handoffs;
no server-side consent event or new endpoint is introduced.

> **2026-12-03 engagement integration:** finalized assistant feedback, optional dislike
> reasons and server-selected response comparisons now use the actual backend
> through the existing BFF/SSE conversation store. Deploy migration 0069 first.
> See [MODEL_EXPERIMENTATION.md](MODEL_EXPERIMENTATION.md) and its validation report.

## پرداخت زرین‌پال

«طرح‌ها و پرداخت‌ها» در منوی اصلی اپ، بالای «تنظیمات»، طرح‌های منتشرشده در بک‌آفیس مستقل، سهمیهٔ فعال و تاریخچهٔ تراکنش را از `/api/v1/me/payments` نشان می‌دهد. کاربر می‌تواند طرح رایگان را دریافت کند یا طرح پولی را با زرین‌پال بخرد. پس از تأیید خرید، سهمیهٔ همان نسخهٔ طرح فعال می‌شود. در صورت قطع بازگشت، «بررسی وضعیت» تراکنش را پیگیری می‌کند. پیام جدید، هنگام فعال بودن سیاست سهمیه در بک‌آفیس، به سهمیهٔ معتبر نیاز دارد.

## Mood trend over time — 2026-12-03

«روند حالِ من» in the drawer menu (`#/mood-trend`) shows how the recorded mood
changed over the last 14 local calendar days. It reads the existing owner-scoped
`GET /api/v1/me/mood-checkins` through the same `createMoodStore` Home records
into, so no new endpoint, query parameter or aggregate was added; opening the
route calls `load()` and the identity/reset lifecycle is unchanged. The server
already returns up to 366 entries, so no range parameter is needed for this
window.

A day with no check-in is rendered as a gap, never as level 0 and never
interpolated: the five-step scale is an ordinal self-report, so the screen shows
counts and each day's own Persian mood title and deliberately computes no
average, score or streak. Every plotted value is also listed as text under the
chart, so nothing depends on the chart alone. A failed read offers retry; when a
read fails while entries are already loaded, the screen keeps them and says the
newest check-ins may be missing. Home is unchanged.

## Home mood tracker — 2026-12-02

Home's former atom/orbit illustration is replaced by the reference mood sprout
and seed slider, inline at the centre of Home. Slider movement is a preview.
After release and a 1.5-second pause, the latest selection sends a `PUT` with
today's local date, `level`, and a `clientCheckInId` reused on retry. The first
return to Home after sending a new Chat message reveals the slider and allows
selecting the last recorded level again. The backend keeps each selection as
its own row with `recorded_at` (earlier
rows of the day marked `replaced`). `DELETE` remains available in the API/store only.

## Daily mood check-in — 2026-12-02

The onboarding mood step moved to Home as an optional daily check-in (originally
a status pill + sheet; superseded by the tracker above). Connected to new owner-scoped backend routes:
`GET /api/v1/me/mood-checkins` (latest 366, newest first),
`PUT /api/v1/me/mood-checkins/{date}` `{level: 0..4}` and idempotent
`DELETE /api/v1/me/mood-checkins/{date}`. `date` is the browser's local calendar
day and must be within one day of the server's UTC date. The backend never
overwrites or hard-deletes: changes are preserved as `replaced`, clears as
soft deletions (WP-02), so history and trends can be built later. The
onboarding cursor keeps `mood` as a hidden tombstone; `onboardingAnswers` no
longer includes mood.

Settings reads and saves `moodInChatEnabled` with
`GET|PUT /api/v1/me/privacy-preferences`. When the setting is on, the backend
can include their latest active check-in within 24 elapsed hours of recording.
The setting defaults to on and applies to subsequent chat context reads. The
turn request still sends `clientTurnId` and `message`.

## Foreground session continuity fix — 2026-11-21

Resume/focus checks revalidate the existing User BFF session/profile in the
background while its known expiry is still in the future. The same user's
screen stays mounted, preserving composer drafts, focus, selection, scroll and
local panels; route-dependent bookmark/message effects do not reload. Initial
bootstrap, expiry, revocation and unavailable verification still block private
UI. Changed principals clear old owner data before loading the new profile.
No backend contract or endpoint changed.

## Onboarding chat context amendment — 2026-11-11

Final Ready now sends explicit allowlisted questionnaire selections as
`onboardingAnswers` with name/style. Backend migration 0016 stores them on the
session-owned profile, and `supportive-v5` uses them on every new chat turn, including
after reload. Draft answers remain ephemeral; prior discarded answers cannot be
recovered. Gender has three options: زن، مرد، تمایل ندارم بگم. Privacy/Ready disclose
server storage and AI processing. This supersedes earlier ephemeral-only intake
notes below; it adds no inferred traits, clinical assessment or public release.

## Current implementation status — UX refinement (2026-11-04) supersedes older product-shape notes
- **Connected:** fictional phone-based Dev Session; full illustrated onboarding cursor; real Chat create/send/retry, message history, History list/open/continue/rename/delete, and saved messages through the existing Go/MSSQL contract.
- **Conversation continuity:** opening Chat from Home no longer creates a conversation. The current in-memory thread is preserved; after reload the frontend restores the latest server-owned thread via existing `GET /conversations` + `GET /messages`. New Conversation is explicit and separate.
- **Letters:** Home envelope opens a frontend-only letter experience. Personalized letters are **unavailable** until a future approved adapter is wired; the UI shows an explicitly labeled illustrative sample plus loading/empty/error states. No letter endpoint, persistence, or personal inference is implemented. See [Letters frontend boundary](LETTERS_FRONTEND_BOUNDARY.md).
- **Reflection/diary removed from active product:** Home reflection card and diary-writing UI are removed. Legacy `#/day` and `#/insight` hashes resolve to Letters. Existing reflection API/store modules and backend data are left untouched; they are no longer wired into App.
- **Still design-only/gated:** personalized letters, survey scoring, clinical intake persistence, voice/TTS, regeneration/report, provider-quality claims, account deletion and metrics.
- **Missing backend contract for future review:** pagination (list/messages cap 100), idempotent conversation creation on a lost response, personalized-letter generation/provenance, and advanced message actions. Do not add these without separate scope and testing.
- Backend OpenAPI is the runtime schema source; frontend snapshot is a reference. This refinement adds no endpoint, schema, migration, or API contract change.

---

# Actual Hamrah UI vs current Backend: gap matrix

This matrix is based on **the uploaded JSX source**, not an imagined frontend. UI source is authoritative for visual/product intent; backend OpenAPI determines supported server behavior. See `BACKEND_CONTRACT.md`.

| Existing UI (file/route) | Current UI action/data | Backend capability today | Next action and scope decision |
|---|---|---|---|
| `App.jsx` / all routes | Hash routing, no session guard; default fictional name; transient answers/messages | server-signed dev sessions and profile exist | add test-user gate, bootstrap `/me`, guard connected routes, preserve UI shell |
| `Onboarding.jsx` / `welcome` | Start illustrated multi-step flow | no user account signup; dev users available | add internal selector matching UI visual design, not production login |
| `testimonials` | 6,000+ reviews and named reviews | none | preserve card layout; unverified marketing evidence cannot be shown as facts |
| `research`, `experts` | 14 articles, universities, named doctors/credentials | none | preserve compositions/art; remove or gate assertions pending substantiation/legal review |
| `name` | default name in App state, input | `PATCH /me/profile` displayName | load actual tester profile; save validated value |
| `privacy` | locally toggled `shareAnonymized`, says data stored on phone/delete account | chat stored on server MSSQL; no account-delete/consent API | remove false privacy claims, default opt-in off/gate until real policy exists |
| `therapist`, `age`, `concerns`, `focus`, `feelings`, `neurodivergent`, `faith`, `interests`, `relationships`, `strengths`, `barriers` | local answers only, some health/religion data | no approved fields or safe collection pipeline | keep design references; short connected onboarding or approved extension with privacy review |
| `voice` | swipeable voice deck, active card + dots, explicit no-playback note | no audio/voice service | keep visual selection only; do not suggest TTS/model voice or fake playback |
| `approach` | minimal open chat preview: one shared prompt, five concise replies, swipe/arrow/dot/keyboard picker | five persistent style values | preserve options/mapping; preview is illustrative and never sends a turn; see `docs/design/APPROACH_REDESIGN_2026_11.md` |
| `checkins` | reminder introduction hidden from onboarding | reminders pending | preserve the cursor position and resume at `referral` |
| `ready`, `home` | greeting, envelope opens Letters, single Chat CTA resumes current thread | `/me` + conversations; no personalized letters | keep sample/unavailable letter states honest; future letter adapter required |
| `survey` | readable context + primary question, native radio options, local response, automatic navigation | no assessment or clinical scoring | demo/design only pending explicit clinical/safety/scope review |
| `day` | legacy hash redirects to Letters; diary UI removed | reflection API exists but is not wired | do not restore diary entry point without product approval; preserve existing data/backend |
| `history` | real conversation list, active marker, rename/delete, saved messages, quiet new action | `GET /conversations`, `GET /messages`, PATCH/DELETE | continue using existing contract; no weekly progress inference |
| `chat` | real messages, conversation sheet, explicit new thread, resume latest after reload, bounded composer | `POST /conversations` with `initialMessage`; `/turns/stream` SSE; GET turn status and `/messages` | protect retry UUID/text, pending-turn switch confirmation, no auto-create on Home entry |
| `chat` empty state | warm empty state; no predefined reflection prompts | none | do not reintroduce diary/reflection starters without approval |
| message actions: copy | clipboard API | frontend-only | keep, accessible/error feedback |
| message actions: read aloud | Web Speech synthesis when available | no backend voice | optional browser-only feature with truthful UX; no model-generated speech promise |
| message actions: save | real bookmark toggle/list through existing API | bookmarks exist in current frontend contract | keep server-confirmed state; no fake saved result |
| message actions: regenerate/report | removed from active UI | no regenerate/report endpoints | reintroduce only after approved backend contract |
| `insight` | legacy hash redirects to Letters | no insight or feedback endpoint | no AI inference claims; sample is explicitly illustrative |
| menu: logout | local React reset | `DELETE /dev/session` | revoke server session, clear UI scoped state and outstanding requests |
| menu: preferences | navigates to approach | `PATCH /me/profile` | connected profile setting with explicit mapping |
| menu: support/emergency | link-copy and placeholder UI | no safety service | don't promise live dispatch or fabricated helpline |

## Primary blockers / decision log

UX refinement update (2026-11-04): Home's reflection card and active diary-writing UI were removed by product request. The envelope now opens Letters, a backend-ready frontend experience with an explicitly labeled sample and honest unavailable/loading/empty/error states. Chat entry preserves conversation continuity and exposes New Conversation through a quiet conversation sheet. Existing reflection backend/API modules are untouched and existing user data is not deleted. See [Letters frontend boundary](LETTERS_FRONTEND_BOUNDARY.md) and [UX refinement notes](UX_REFINEMENT_2026_11.md).

Historical Task08 update (2026-11-02): Home's reflection card previously opened `day`, connected to owner-scoped `GET/PUT/DELETE /me/daily-reflections/{date}` and `GET /me/daily-reflections`. Explicitly authored entries persist in MSSQL; drafts stay in React memory. That frontend entry point is now retired, but the backend capability and data remain. See [Task08](TASK08_DAILY_REFLECTIONS.md).

1. **Live core integration blocker (frontend):** no fetch/API client/session guard/real Chat/History implementation, despite the polished UI.
2. **Privacy/product blocker:** if the entire long intake is required in the connected flow, it needs field-level necessity, consent, minimization and storage rules and possibly backend migrations. This is *not* a reason to redesign the screen.
3. **Capability choices:** voice, personalized insights/letters, assessments, message regeneration/bookmarks/feedback have UI design but no backend specification. New backend endpoints only after explicit prioritization and approval.
4. **Claim accuracy blocker:** review/statistics, research/affiliations, clinician credentials, phone-storage/delete-account assurances must be verified or replaced before public/real use.
5. **Data consistency blocker:** all current demo messages and `History` content are local hardcoded assets; connected mode must never show them as another tester's saved data.
# 2026-11-30: generated onboarding opener and Markdown

Final Ready now loads a short LLM-generated opener from the authenticated
`POST /api/v1/me/onboarding-greeting` API after profile save. It replaces the
client-authored welcome, has loading/error/retry states, and remains transient.
Chat supports Markdown; the age wheel starts at ۱۸–۲۴. See
[implementation and validation](ONBOARDING_CHAT_OPENING_2026_11.md).

## 2026-12-02: two-stage automatic conversation titles

The backend titles only the first one, then first two durably stored user messages,
independently of chat replies. SQL caps attempts at two and protects manual titles
and newer results. Creation no longer waits for a model; failed naming retains
the previous title. Quiet, bounded list polling updates Chat/History after late
results, with account/rename/delete fences. The current frontend omits deprecated
`initialMessage`. See [the title contract](BACKEND_CONTRACT.md).

## Chat streaming (da04804)

Active Chat receives real provisional SSE deltas, reconciles completed turns against server-owned message IDs, and retries the same turn after status/requeue. The user-wide recovery API is no longer used by Chat retry; backend FIFO and lease checks remain authoritative. Existing generated opener, titles, Markdown rendering and theme are unchanged. See [CHAT_STREAMING.md](CHAT_STREAMING.md).


Login contact recovery (2026-12-04): Settings replaces the repeated logout hint
with unavailable/loading/error states and a deduplicated 10-second session retry.
Network failures preserve the profile draft; expiry/revocation clears access;
owner switches reload the matching profile before exposing new metadata. See
[validation and remaining rollout](../quality/login-contact-recovery-2026-12-04.md).
