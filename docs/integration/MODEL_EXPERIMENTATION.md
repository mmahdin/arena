> After merging remote develop on 2026-12-03, the undeployed backend feature
> migrations are 0068 (experimentation) and 0069 (reasons), following the remote's
> applied migrations through 0067. Earlier validation reports/patches are historical.

# Conversation feedback and response comparison integration

The active `App.jsx` now supplies the approved engagement components from the
existing conversation store. This supersedes the design-only production boundary
in `CHAT_ENGAGEMENT_UI.md`. The isolated demo remains outside production build
inputs. There is no client sampling rule or simulated production response.

## Required backend

Deploy the matching backend with migrations through **0069_message_feedback_reasons**
before this frontend. The authoritative contract is the backend's
`contracts/openapi/openapi.yaml`. No authentication change is included: all
operations use the existing same-origin User BFF, CSRF, revision fencing and
private/no-store transport.

- `GET /conversations/{id}/messages` still returns `{items:[...]}` in canonical
  order. Assistant items include `feedback:{messageId,value,reason}`. User items
  include `clientTurnId` and `turnStatus`, allowing recovery without storing
  conversation text or turn IDs in browser storage.
- `GET|PUT|DELETE /messages/{messageId}/feedback` persists `like|dislike|null`.
  PUT is `{value,reason:null|"unhelpful"|"tone"|"long"|"misread"}`; omitted/null
  reason clears it. A reason is legal only with dislike. The UI's `up|down`
  values and optional single-item reasons array are mapped only at the API boundary.
- `POST /conversations/{id}/turns/stream` retains normal delta/done/error streaming.
  `comparison_ready` is terminal and contains two options in backend display order.
  It is never treated as a completed assistant message.
- `GET|PUT /turns/{clientTurnId}/comparison` recovers or selects
  a pair. PUT sends `{optionId}`. No tab, swipe, exposure or animation callback
  submits a preference. `onResolved` only completes the existing visual transition.

All paths above have the `/api/v1` prefix. Public display uses only neutral option
text and opaque IDs. No model, assignment, provider or experiment labels are rendered.

## State and recovery

Feedback writes update the controls immediately and serialize per message. The
latest intent supersedes intermediate intents, while dislike itself starts saving
before an optional reason. Identical queued intents coalesce. Failed writes roll
back to the last confirmed state and use the existing toast; tap again to retry.
A lost acknowledgement reads saved feedback once. History reads cannot overwrite
feedback changed while those reads were in flight. Account reset aborts requests
and discards all owner state; a later login hydrates it again from the backend.

Opening/resuming a conversation reads history once. Only an awaiting-selection
tail causes a comparison GET. Running/queued/failed/cancelled tails restore the
exact UUID/text for existing explicit retry; opening a thread never starts a
model request. Lost SSE completion uses the existing status check and recovers
pending options or canonical history, without automatic POST replay.

An explicit choice is disabled while being submitted. Only a successful resolved
receipt plus canonical history starts the existing confirmation/collapse animation.
The canonical assistant ID/text replaces the comparison when that animation ends.
A lost acknowledgement or 409 reads the backend result; automatic resolutions use
the settled transition and cannot become explicit preferences. Leaving during an
animation is safe because subsequent history reads contain the committed response.

Sending a new message with a pending pair makes only the normal new-turn request.
The backend resolves the previous pair. The first delta triggers one canonical
history read; terminal/error recovery also reconciles that response. No selection
PUT is sent, and a failed subsequent generation cannot leave the old pair falsely
pending in the UI. There is no skip button, countdown, selection expiry or added
polling. The existing bounded title refresh behavior is unchanged.

Individual feedback/comparison HTTP operations have a 15-second network timeout;
this never limits how long users can leave comparisons unresolved.

## Design preservation

All existing CSS, Persian success/prompt/reason copy, cue policy, tab/swipe logic,
expansion, haptics and animation durations are retained. The changes add busy
semantics and prevent duplicate selection; an acknowledgement after a swipe
returns to the backend-confirmed card for its original confirmation animation.
Only finalized assistant messages have feedback. The existing toast reports
request failure without replacing the approved controls or layout.

## Verification

- `npm test`: includes `scripts/chat-engagement.test.mjs` (22 new behavior tests).
- `npm run check:foundation` and `npm run build`.
- `BROWSER_BIN=/usr/bin/google-chrome npm run test:browser:engagement`: existing
  isolated design-demo smoke checks; this is synthetic UI evidence only.
- `npm run test:e2e:experimentation`: real local BFF/Go/SQL/provider browser runner.
  Requires an already running **disposable local** environment, migrations through
  0069, a completed synthetic User profile, a Staff admin session and no active
  experiment. It creates test conversations and immutable experiments, completes
  its experiments during cleanup, and retains synthetic records for inspection.
  It does not configure/deploy a server or create authentication bypasses.

Provide these environment variables without committing session files:

```sh
THEIA_E2E_DISPOSABLE_ACK=YES_DISPOSABLE_ONLY
THEIA_E2E_USER_ORIGIN=http://app.localhost:8080
THEIA_E2E_STAFF_ORIGIN=http://admin.localhost:8080
THEIA_E2E_USER_STATE=/tmp/user-storage-state.json
THEIA_E2E_STAFF_STATE=/tmp/staff-storage-state.json
THEIA_E2E_EXPERIMENT_GROUPS=/tmp/experiment-groups.json
BROWSER_BIN=/usr/bin/google-chrome
```

Export the real authenticated browser contexts as Playwright storageState files
using the existing local BFF login workflow. The groups file is the two `groups`
entries from the backend experiment creation contract, using distinct actual
Conversation models, sufficient capacities, existing credentials/pricing and
valid runtime budgets. The runner uses configured providers and can incur model
usage; credentials remain on the backend. It exercises ordinary inactive/assigned
streaming, feedback/reason refresh/removal, both option choices, tab/pager neutrality,
refresh, pause while pending, automatic continuation, duplicate/conflicting
selection, a lost real terminal event, actual-model analytics and four combinations
of mobile/desktop with light/dark themes. It does not mock product APIs.

The actual execution record and remaining gates are in
`docs/quality/model-experimentation-integration.md`.
