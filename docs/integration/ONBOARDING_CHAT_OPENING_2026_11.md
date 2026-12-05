# Onboarding opener and chat Markdown — 2026-11-30

After final Ready successfully saves the profile, Chat requests
`POST /api/v1/me/onboarding-greeting`, without a body, using the existing User BFF
session/CSRF transport. The backend reads that user's saved explicit profile and
uses the configured Conversation tier with its usual safety/persona blocks plus
`onboarding-opening-v1`. The opener targets one or two brief Persian sentences;
generation is capped at 160 output tokens and the response at 1,000 characters.

The previous client-authored mood acknowledgement/questionnaire recap is removed.
Loading blocks duplicate requests and temporarily disables sending. Failure shows
a retry action; the person may also write their own first message. No canned
reply is substituted. Account changes/logout abort and discard the old response;
opening another chat also fences late responses.

As with the former onboarding welcome, the opener is transient store memory. It
does not create a conversation or a fake user turn, and is not a saved message or
part of the model's later chat history. The first actual user send retains the
existing create/turn/reconcile flow. A retry can generate different text. Reload
does not regenerate the welcome. Backend deployment must precede this frontend;
there is no database migration. The reference OpenAPI snapshot includes this new
endpoint; other historical snapshot differences remain unchanged.

The age wheel now starts visually at **۱۸–۲۴**, while preserving an actual prior
selection. This remains a preview until interaction; merely seeing a default does
not store an asserted age, and Skip still omits it.

Chat renders CommonMark using `react-markdown` for received, sent and pending
messages and the generated opener. Both `*text*` and `**text**` look bold in chat;
single stars retain Markdown's semantic emphasis element. Lists, headings,
paragraphs, quotes and code are supported. Escaped stars and code stay literal.
Raw HTML is ignored; images render only their alternative text; active links are
limited to HTTP(S), open separately, and do not trigger message tools. Source
message content remains unchanged for persistence, copy and read-aloud.

Validation commands:

```sh
npm test
npm run build
npm run check:foundation
BROWSER_BIN=/path/to/chromium npm run test:browser:onboarding-chat
```

The browser regression uses synthetic HTTP fixtures, not a real BFF or provider.
It checks 360/390/430/1280px, reduced motion at 390px, default age and keyboard
selection, post-save opener failure/retry, no fabricated user turn, Markdown and
horizontal overflow. Screenshots go to `/tmp/theia-onboarding-chat-browser`.
Real provider quality/latency and hosted Keycloak acceptance are not established.

The historical test of `createOnboardingGreeting` was removed with that canned
generator; replacement tests exercise model-response loading, retries, account
isolation and late-response fencing. Existing onboarding answer allowlist tests
remain. `check:foundation` currently reports nine missing legacy designer images
already absent from the starting Git tree; this change does not restore them.
