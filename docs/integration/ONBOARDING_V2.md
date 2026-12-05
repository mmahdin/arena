## Current journey — 2026-12-03

`almost-intro` was also removed by the owner; ordinal 20 remains a hidden
tombstone, including for direct links and saved progress.

The approved shortened flow is `welcome → simple-intro → name → age → therapist
→ approach → referral → ready → Chat`. There are 8 visible
onboarding screens. `deeper-intro`, `know-intro`, concerns, focus, feelings,
relationships, interests, strengths, barriers and recharge are removed from
the UI and final answer allowlist. Age and therapist remain optional. All 26
server ordinals and flow version `hamrah-v2` remain stable; positions 7–20
advance sequentially to 21 before resuming. Back from `approach` returns
to therapist. Retired deep links never render removed questions.

Backend compatibility: legacy answer fields remain accepted with existing
validation, then are discarded from explicit submissions and model views.
Omitting `onboardingAnswers` still preserves historical database values.
No database migration or historical purge is required. Deploy backend filtering
before or alongside the frontend to stop use of old answers in AI context.
The older detailed flow below is historical where it conflicts with this update.

# Tia onboarding v2 — 20 visible screens, 26 stable cursor positions

`src/data.js` now separates the user-visible `FLOW` from `ONBOARDING_CURSOR_ROUTES`.
The latter preserves the existing `hamrah-v2` server cursor ordinals. Hidden screens
(`privacy`, `identity`, `faith`, `neurodivergent`, `voice`, `checkins`) remain as
tombstones in that internal cursor list; they are not valid user-facing routes. When
an existing account resumes on one of those positions, the frontend advances the
cursor sequentially to the next visible screen. No backend migration or cursor
renumbering is required.

The visible sequence contains 20 screens and ends with Ready → Chat:

`welcome → simple-intro → name → age → therapist → deeper-intro → mood → concerns → focus → feelings → know-intro → relationships → interests → strengths → barriers → recharge → almost-intro → approach → referral → ready`

- The onboarding privacy page and the Settings conversation-sharing toggle are removed.
  The old preference endpoint was only storing a UI preference; it did not share chat
  content. The frontend no longer calls it.
- The identity, faith and neurodivergence questions are removed because they are not
  needed for the current experience. A separate communication-accommodation question is deferred until the backend exposes a dedicated field and the AI prompt uses it; the Approach screen currently captures the user’s general conversational style.
- Therapy history remains optional and can be skipped. It is included only when the
  user explicitly selects an answer.
- The voice picker and its unused onboarding voice catalogue are removed. Browser
  read-aloud in Chat is a separate accessibility feature and is not a generated Tia voice.
- The check-in introduction is hidden until reminders are implemented. Accounts
  saved at `checkins` resume at `referral`.
- On final Ready, the frontend submits only allowlisted, explicitly selected answers:
  age, therapy history, mood snapshot, concerns, focus, desired feelings, relationships,
  interests, strengths, barriers, and restorative activities. No identity, faith,
  neurodivergence, voice, referral, notification, or privacy-preference fields are sent.
- The Ready copy states that selected answers used for conversation personalization are stored for the account and
  supplied to the configured AI service. Product
  policy: these answers are not used to train models.
- The first chat greeting remains ephemeral and uses the current-session name, mood,
  and at most one concern/goal. Persistent AI context comes from the explicit allowlisted
  `onboardingAnswers` submitted on final Ready.

Run `npm test`, `npm run check:foundation`, and `npm run build`. Connected E2E tests
require the local Go API, MSSQL, Vite, and synthetic accounts.

## Shortened-flow validation — 2026-12-03

- PASS: final Vite build; onboarding/profile/auth-resume unit test files.
- PASS: `test:browser:onboarding-short`: 16 synthetic scenarios, two new-user
  flows (optional answers skipped/selected) and every resume cursor from 7–20;
  Back navigation, sequential ordinal writes, final payload, Chat, completed
  reload, light/dark themes, 360/390/430 widths and reduced motion. Cursor 7 also
  covers a failed advance at ordinal 13 and explicit retry.
- Fixed the retry bug found by that case: a failed first cursor resolution
  must not count as a successful resume and preserve the fallback welcome URL.
- PASS: `test:browser:onboarding-chat`: 360/390/430/1280 widths, greeting retry,
  multiline composer, failed-turn retry, late title, Markdown and overflow.
- Follow-up fixes: all 197 frontend unit tests now pass. The theme assertion
  follows the extracted ThemeSwitch component, while still checking its accessible
  switch semantics and Settings wiring.
- Foundation now passes 43/43 checks. Nine original image assets were retired by
  the approved 2026-11-30 visual refresh; normal checks explicitly recognize that
  list and verify no live references remain, plus current logo assets. The frozen
  SHA-256 manifest and strict `--verify-original` behavior are preserved.
  Two stale expert-photo references on the legacy Experts page now use the
  existing dark Theia logo instead of requesting missing photos.
- Auth-resume browser fixture now provides login methods and mood-checkin reads.
  All four widths (360/390/430/1280) pass, including retained screen nodes, draft,
  focus, selection, scroll and revocation clearing Chat.
- Full backend `go test ./...` now passes. Admin registry test expects the current
  six-field lifecycle response after removal of the internal-account flag. Admin
  account rejection tests compare storage calls before/after each rejected action
  rather than an obsolete hardcoded count. Private UsageExecution fields have
  `json:"-"` tags so they cannot accidentally serialize.
- Final Vite build, backend structure/contract checks and diff whitespace checks
  pass. SQL Server integration remains opt-in/skipped; these results do not claim
  live database, Keycloak or LLM acceptance.


Account settings now expose permanent account deletion (2026-12-03). The action
uses the BFF-resolved identity and CSRF-protected `DELETE /api/v1/me`, with no
user ID/body. Confirmation briefly explains that all account data is permanently
deleted and cannot be restored. Backup implementation details and next-login
explanations are omitted from this UI at the owner's request. 204 removes online account data;
202 means access is closed and durable cleanup retries. On either success, auth,
onboarding/chat/letter/mood stores and this owner's local letter receipts clear;
other owners' receipts and appearance preferences remain. Failed requests stay
retryable and do not claim deletion. Runtime requires the dedicated server-only
Keycloak erasure credential; never expose or store it in the frontend.
