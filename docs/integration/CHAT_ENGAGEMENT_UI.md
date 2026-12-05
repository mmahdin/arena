> Production integration is now wired through `App.jsx` and the existing conversation
> API/store. See [MODEL_EXPERIMENTATION.md](MODEL_EXPERIMENTATION.md) for the current
> contract, recovery and test instructions. The design and isolated demo below remain.

# Combined chat engagement UI (design-only)

Feedback: Agent 1 (`agetn1.zip`), including completion ring/lift, first/every fifth full «چطور بود؟» cue, like burst, dislike ripple and optional single reason with automatic panel collapse. Response choice: Agent 2 (`agent2.zip`), including its native swipe pager, tabs, unread dot, peek, expandable long responses and confirmation/collapse. Both use the existing Main.jsx Chat, markdown renderer and appearance tokens. The feedback controls stay visible on older finalized messages; no controls are attached to streaming or unchosen alternatives.

## Preview

Run `node scripts/demo-engagement.mjs` after `npm ci`. Open the URL printed in the terminal. The demo mounts MainScreen directly with synthetic state; it has no auth, real backend calls, model credentials or production writes. `THEME=dark`, `WIDTH=390`, `NO_OPEN=1`, `BROWSER_BIN=/path/to/chrome`, and `PORT=5191` are optional. The toolbar supports normal, short, long and mixed scenarios, leaving/returning, theme switching and an event inspector. State is in memory (page reload resets the demo). `node scripts/test-engagement-demo.mjs` runs synthetic browser smoke checks using an installed Chrome/Chromium; no browser downloads required.

## Production integration boundary

The existing Chat host accepts optional `engagement` props. App.jsx supplies these props using the backend-owned conversation store; the isolated demo supplies synthetic props. No authentication or transport changes have been made.

- `feedbackById`: per finalized assistant message, `{value: 'up' | 'down' | null, reasons: string[]}`.
- `onFeedbackChange(messageId, next)`: explicit feedback intent. The adapter owns persistence, authorization, error recovery and reconciliation. Selecting a reason saves it and closes the panel. Reasons are represented as an array for the adapter, with one key selected in the UI. Optional stable keys: `unhelpful`, `tone`, `long`, `misread`. Changing or removing a rating clears reasons. Backend migration 0069 persists these stable reasons and the existing analytics projects them.
- `comparison`: optional pending `{id, alternatives: [{id, content}, {id, content}], resolving?}` in received order, for the current conversation only. No model identifiers.
- `comparisonIntro`: true only when the comparison newly arrives.
- `onSelect(comparisonId, alternativeId)`: explicit preference; host sets `resolving` only after successful acceptance, with `{alternativeId, mode: 'chosen'}`.
- `onResolved(comparisonId)`: visual animation completed; host swaps the comparison for the canonical finalized message. Must be idempotent and not itself submit a second preference.
- There is no standalone skip button. The existing `onSendMessage` lets backend admission resolve a pending comparison (no implicit vote); selection and feedback are separate. Pending comparisons should be recovered from the server on revisit. Nothing in this UI adds a timeout or requires polling.

The dev-only demo entry is excluded from production build inputs. The production adapter now supplies engagement props; synthetic demo state remains isolated.
