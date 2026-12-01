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
