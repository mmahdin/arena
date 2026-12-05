# Model experimentation integration — validation 2026-12-03

Implemented in both `develop` working trees, preserving the uncommitted backend
experimentation and approved frontend design supplied at the start. No commits,
pushes, deployments, shared-database changes or live provider calls were made.

## Delivered behavior

- Active App/Chat now uses real SSE/JSON APIs for the approved engagement UI.
  Normal turns stream; only backend-selected pairs render comparison cards, in
  received order. Tabs/swipes do not submit preferences. No model metadata is shown.
- Feedback is backend-owned for all finalized assistant messages. Optimistic,
  serialized/coalesced writes handle reasons, changes, removal, stale history,
  duplicate intents, owner switches and lost acknowledgements. Existing animations,
  prompt, reason copy and styling remain. Errors use the existing toast.
- Explicit selection waits for a resolved receipt and verified canonical history
  before confirmation/collapse. Duplicate/late choices recover the server result.
  Sending without choosing makes only a new turn request; canonical history also
  reconciles when that next generation fails. No skip control, expiry or new polling.
- History projects feedback plus user replay IDs/statuses in one query. Refresh,
  revisit and interrupted SSE recover persistent state without browser chat storage.
- Additive migration 0063 persists optional stable dislike reasons. The same
  revision table, owner locks, actual-successful-attempt attribution, audited Staff
  inspection and experiment results expose reasons; removed revisions do not count.
  0062 and all earlier migrations are unchanged.
- Assignment, sampling, execution budgets/failover, pairwise validity, canonical
  finalization, Understanding/Memory, deletion participants and Trace retention use
  the existing implementation. Integration adds no parallel experimentation system.

## Executed checks

| Check | Result |
| --- | --- |
| Frontend production build | PASSED |
| Frontend foundation | PASSED, 43/43 |
| New frontend engagement behavior/transport tests | PASSED, 22/22 |
| All Node test files run directly | 221 passed, 2 failed due sandbox listeners |
| `npm test` | 31 file suites passed, 2 failed due sandbox listeners |
| Backend focused packages with race detector | PASSED: experimentation, conversation, AI HTTP/SSE and composition |
| Backend structure/dialect | PASSED, 45 required paths |
| Backend OpenAPI route alignment | PASSED, 95 method/route pairs |
| Changed schemas / FeedbackInput conditional invariants | PASSED with Draft 2020-12 jsonschema; full OpenAPI linter not installed |
| Frontend live E2E runner syntax | PASSED (`node --check`) |
| Existing CSS compared with saved starting tree | PASSED, all 12 unchanged |
| Historical original-designer manifest | FAILED, 35/52; same result on saved starting tree |
| `git diff --check` | PASSED in both repositories |
| SQL Server migration/integration acceptance | BLOCKED; all SQL-backed scenarios in 11 opt-in tests skip without isolated DSN |
| Chrome visual/mobile/desktop/theme runtime acceptance | BLOCKED by sandbox socket/process restrictions |
| Real BFF/SQL/provider browser E2E | NOT RUN; requires isolated environment, sessions and configured models |

The full backend `go test ./...` was attempted. Four packages fail because the
sandbox prohibits test HTTP listeners (Admin Keycloak, LLM HTTP, Trace HTTP and
OIDC). Two unrelated Admin assertions also fail: `TestOPS01AUserRegistryHTTP`
expects the retired extra detail field; `TestOPS02BAccountApplication` expects
six storage calls rather than four. Both assertions were independently reproduced
against the exact saved starting working tree. Other reported packages passed.

The two frontend failures are `auth-edge.test.mjs` and the real loopback test in
`chat-streaming.test.mjs` (`listen EPERM`). All 22 new engagement tests pass without
listeners, using the actual store and API/SSE adapter with synthetic transport.
Build success and unchanged CSS do not establish browser/animation acceptance.

## Blocking environment condition

Docker inspection was allowed. Starting a new loopback-only disposable SQL Server
container was rejected by automatic approval review because workspace review
credits were exhausted. The container was not started. No existing database was
used as a substitute. Chrome launch also fails with socket operation not permitted;
HTTP listeners are denied. These conditions must be resolved to run the remaining
checks. Do not treat skipped SQL tests or syntax-only E2E validation as acceptance.

## Reproduction and remaining gates

Backend from `apps/api`, using a separately provisioned disposable loopback SQL
Server 2022 and the existing harness (creates/drops random test databases only):

```sh
THEIA_DISPOSABLE_EXPERIMENT_SQL_ACK=YES_DISPOSABLE_ONLY \
go test -race ./internal/modules/experimentation/adapters/mssql -run TestSQL -count=1 -v -timeout 240s
```

Supply `THEIA_DISPOSABLE_EXPERIMENT_SQL_DSN` privately. Tests upgrade real 0062 to
0063 and reapply checksums; new coverage checks reasons/revisions/idempotency,
owner denial, history recovery and actual-model reason analytics. Existing SQL
coverage checks balanced enrollment, Memory transcript, failovers/shared budget,
concurrent choices, continuation, retention and deletion. They were not executed
against SQL Server during this task.

Frontend: `npm test`, `npm run check:foundation`, `npm run build`,
`npm run test:browser:engagement` (isolated synthetic design smoke), then
`npm run test:e2e:experimentation` for real local BFF/Go/SQL/provider acceptance.
See frontend `docs/integration/MODEL_EXPERIMENTATION.md` for real User/Staff session,
model-group and disposable-environment setup. The runner does not mock product
APIs; it covers ordinary/assigned streaming, reasons/removal/refresh, both choices,
pending refresh/pause, automatic continuation, duplicate/conflict, lost terminal
and actual-model metrics at mobile/desktop in both themes. Real device gestures,
mid-generation network loss, logout/login acceptance and full motion comparison
remain manual/runtime gates. Existing SQL tests cover canonical Memory semantics.

Deploy schema/backend before frontend after those gates pass. Initial conversation
creation remains non-idempotent, as documented before this task. History remains
capped at 100 messages. No public release or production-ready certification is
claimed while the above checks remain blocked.
