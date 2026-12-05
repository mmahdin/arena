# Letters backend integration — incremental patch

- `src/features/letters/api.js`: `GET/POST /api/v1/me/letters` and `DELETE /api/v1/me/letters/{id}`; same-origin cookie, no browser persistence.
- `App.jsx` wires `createLetterStore(letterApi)`; identity changes and 401 responses clear letters.
- User must explicitly click **با رضایت من، نامه‌ای بنویس** on personal tab. API `POST` includes `{ consent: true }` and runs only on button activation.
- Reader shows saved letters and an archive. A letter is deletable without deleting the conversation; source conversation deletion cascades to its letters.
- Current backend generates from the latest conversation containing >=3 user messages, one letter per source conversation. The generator needs `LLM_PROVIDER=openai-compatible`; mock mode returns an honest unavailable error. UI keeps sample separate.
- The diary/reflection UI stays removed; existing reflection API/data is retained.
- Before deployment apply migration `0015_personalized_letters.sql` through the regular backend migration runner. Do not touch applied migration checksums.
- Limit: no real-user/clinical rollout approval. No external database+LLM end-to-end test was possible in the offline patching environment.


## Early device-notification invitation

After authenticated onboarding, Home may show an optional Persian notification
offer when server-owned letter reception is enabled, the device supports Web
Push, and the backend capability is available. The enable button reuses the
settings subscription action and calls PushManager.subscribe directly within
the user gesture; no native permission request or enrollment happens on load.
Later, close and Escape dismiss it. A device-wide `theia-letter-push-intro-v1`
localStorage flag (no account ID, token or endpoint) suppresses repeat offers;
if storage is unavailable, dismissal lasts for the document. Clearing site data
can show the offer again. Settings remains the explicit path to enable or revoke.
Denied/unsupported devices and existing registrations are not prompted. Consent
off, incomplete onboarding, non-Home routes and unavailable backend also suppress
it. Successful enable requires real browser permission plus backend registration;
registration failures do not show success. Users can opt out afterward without
auto-enrollment on reload. On iOS, Web Push requires a supported installed web app.

Synthetic browser acceptance (no external Push/LLM calls):
`BROWSER_BIN=/usr/bin/google-chrome-stable pnpm test:browser:letter-push-intro`.
The script mocks browser permission and the push service. It verifies the real UI
and same-origin/CSRF flow, not actual delivery through FCM/APNs. Use the existing
LETTER-10 live-delivery procedure for that separate acceptance gate.
