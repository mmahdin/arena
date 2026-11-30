# Claude handoff: backend Trace JSON v2

This is the complete consumer contract for redesigning the standalone offline
Inspector. The backend now emits `schema: "local_ai_trace.v2"`. No HTML was
changed. The existing viewer needs a v2 importer; do not display reference
placeholders as missing data. Continue supporting historical v1 files.

The authoritative schema is `local_ai_trace.v2.schema.json`, delivered in this
patch under `apps/api/internal/modules/ai/trace/`. The adjacent v1 schema remains
unchanged. You do not need the Go implementation to implement this contract.
The example `inspector-examples/semantic_trace_v2.json` is hand authored with
synthetic, abbreviated payloads; it is a contract illustration, not a recorded
run or evaluation result. Production captures retain the full available payloads.

## Import and lossless payload expansion

1. Parse JSON, inspect `schema`, and preserve the original file for raw viewing.
2. For v2, expand `payload_refs` **in array order**, on a working copy, before
   rendering payloads, interpreting the ledger, resolving graph edges, indexing
   prompt components, searching content, or checking artifact hashes.
3. Index `nodes` by `id`. Each reference has this exact shape:

   ```json
   {
     "path": "/nodes/5/input/request/Input",
     "source": {"node_id": "n000003", "path": "/input/text"}
   }
   ```

   `path` is an RFC 6901 pointer from the **document** root to a null placeholder.
   `source.path` is an RFC 6901 pointer from the specified **node** root to its
   already expanded value. Replace the null destination with a deep copy of that
   value. Distinguish an absent target from a target whose legitimate value is
   null. Do not splice strings, execute content, or fetch external files.
4. Destinations occur only inside node `input`, `output`, artifact `value`, ledger
   `original`/`result`/`details`, or job `payload`. Sources are always inside node
   `input`, `output`, or artifact `value`. Pointer escapes are `~1` for `/` and
   `~0` for `~`; decode `~1` before `~0`. Arrays use zero-based indices.
5. Reject duplicate destinations, non-null placeholders, unresolved pointers,
   and sources with still-unexpanded reference destinations inside them or on
   their ancestor path. These constraints prevent cycles and forward reference
   dependencies. Show a useful import error instead of interpreting null as an
   omission or silently dropping the record.
6. Keep the reference index if useful for a “stored once / reused here” affordance.
   It is **storage reuse**, not evidence of execution order or data causality.
   A reference can point into an ancestor's eventual output; node array order is
   registration order, not publication order of every nested payload.

The exporter compares exact canonical JSON values of at least 256 serialized
bytes. It can replace whole values or repeated subtrees, including long strings.
Small repeats may remain inline. Values differing by a transformation remain
separate. Wire JSON/SSE strings and decoded objects are different representations
and remain independently available. All ledger records retain their own sequence,
identity, stage, action, reason, limits and timestamp. Nothing is replaced merely
because it looks similar. Literal null without an entry in `payload_refs` retains
its normal meaning. No magic object keys are reserved inside user payloads.

## Document fields

| Field | Meaning |
| --- | --- |
| `schema` | `local_ai_trace.v2`; older files use `local_ai_trace.v1`. |
| `trace_id` | Local document UUID, not an OpenTelemetry/W3C trace ID. |
| `kind` | `turn` or standalone `job`. |
| `turn_id` | Optional durable turn UUID. Absent for user-level standalone jobs. |
| `job_id`, `attempt` | Standalone-job envelope identity, when applicable. |
| `started_at` | Envelope's first observation. |
| `ended_at` | Latest observed root/independent operation completion. May move later as workers append. |
| `status` | Foreground/root outcome: `running`, `success`, `error`, `cancelled`. A worker failure does not rewrite a successful turn's response status. |
| `response_complete` | Foreground invocation ended, including an error; does not mean success or client receipt. |
| `response_started_at`, `response_ended_at` | Most recently completed foreground invocation's boundaries. On a reopened in-progress invocation they may be absent. |
| `complete` | Current checkpoint has ended response/root, no running nodes, and no known pending/running/unknown queue state. Future scheduled work can reopen it. |
| `background_status` | Optional `pending`, `running`, `complete`, `unknown`. `complete` means terminal queue state, not every job succeeded. Inspect `jobs` for failed/cancelled work. |
| `nodes`, `edges` | Observed processing scopes and graph evidence. |
| `jobs` | Last successful committed queue snapshot, not attempt history. |
| `ledger` | Ordered decision/change/persistence ledger. May be absent if empty. |
| `totals` | Attempt-level usage/count aggregates, never a sum of role outputs. |
| `timing` | Explicit wall-time summaries described below. |
| `diagnostics` | Capture gaps/errors; a missing response pipeline is explicitly identified. |
| `payload_refs` | Optional ordered lossless storage substitutions. |

A file is a checkpoint, not a final immutable report. A running node after process
interruption is unfinished/unknown, not a zero-duration completed operation.
Absent queue data does not prove no background work exists. The offline viewer
must use user-selected files; no backend connection, watcher, or directory polling.

## Nodes and the operation vocabulary

Every node has `id`, `operation`, `sequence`, `started_at`, `duration_ns`, `status`,
`input`, `output`, `artifacts`, `provider_usage`, `estimates`. `parent_id`,
`ended_at`, `reason`, `error`, `embedding`, `execution_mode`, `self_duration_ns`
are optional. Node identity is `(trace_id, id)`, never operation name.

`sequence` is registration order under the recorder lock. Ledger `sequence` is a
separate observation order. Neither implies a synchronous chain. Timestamps and
explicit data bindings supply additional evidence. Registration can follow an
operation's initial clock read, so do not demand timestamp ordering by sequence.

Statuses are `running`, `success`, `error`, `cancelled`, `skipped`. Terminal nodes
have `ended_at`; running nodes have no completed self-time. `skipped` means work
was deliberately not performed, with a reason. Unknown operations must remain
visible: treat the vocabulary as extensible, not an allowlist for display.

| Operation(s) | Meaning and retained payloads |
| --- | --- |
| `orchestrator.ProcessTurn` | Foreground request through response persistence/readiness; replay/duplicate invocations can appear below the original envelope root. |
| `gateway.Admit` | Normalize/validate/admit or identify duplicate/queued turn. Owns admission persistence observations. |
| `turn.Read`, `turn.Fail` | Retrieve durable turn or perform failed-turn bookkeeping. |
| `context.Read`, `history.Read`, `evidence.Read` | Load authorized state, messages or evidence. A turn-to-conversation lookup and its state read share one `context.Read`. |
| `persistent.Load` | Authorized persistent Profile/memory selection. Consumer and implementation share one node. |
| `retrieval.Retrieve` | Hybrid retrieval, query preparation, policy checks and degraded outcomes. Consumer and implementation share one node. |
| `retrieval.repository.Scan` | Repository candidate scan; candidates are artifacts, output is the scan's existing result. |
| `retrieval.rank` | Vector/contextual ranks, fusion, selection, score/budget/filter evidence. |
| `context.Build` | Build base working context, whole-message history selection and budgets. |
| `context.Layers` | Merge and bound active state, persistent and retrieved context. |
| `conversation.Stream` | Render/use bounded context, stream plain text and validate final reply. Output includes text, aggregate usage and TTFT/completion timestamps when available. |
| `brief.Render` | Actual readable-context transformation, including budget decisions. |
| `provider.Stream`, `provider.Structured`, `provider.Embed` | Exactly one provider invocation/attempt. Retry/fallback/repair invocations are separate sibling nodes. Each owns request, response, wire artifacts, usage and errors. |
| `finalizer.Complete` | Durable response/state/job finalization; transaction-pending artifacts are not proof of commit. |
| `state.Validate`, `state.Reconcile` | Structural state validation/reconciliation. Remain distinct from persistence. |
| `understanding.RunOnce` | One claimed durable Understanding/consolidation attempt, separate from response. |
| `understanding.Load` | Load state and completed message range for a background attempt. |
| `understanding.Infer` | Bounded model input, envelope decoding, raw and independently pruned decoded results. |
| `understanding.Resolve` | Resolve IDs/versions, prepare and validate independent state/memory proposals. |
| `understanding.Commit` | Atomically commit accepted state, notes, watermark and queued work. |
| `understanding.Finish` | Check and close a covered/empty job without a model call. |
| `memory.Read`, `memory.Apply`, `memory.Correct`, `memory.Commit` | Read/prepare/change/commit memory; preserve validation, ownership, consent, versions and ledger outcomes. |
| `embedding.RunOnce` | One claimed durable embedding-index attempt. |
| `index.ReadSource`, `index.Publish` | Read and validate source revision, then recheck and publish its vector/index data. |
| `job.Complete`, `job.Fail` | Queue terminal/retry transition. |
| `embedding.Embed`, `embedding.compute` | Consumer wait/cache decision versus independently owned shared computation; details below. |
| `turn.Unobserved` | Explicit skipped placeholder when only a worker was observed. Never render an invented user-response latency. |

Historical synthetic Unified replays can still contain `unified.Infer`,
`unified.ValidateReply`, `orchestrator.resolveOutput`, and
`orchestrator.resolveProposals`. They are observed historical/replay stages,
not extra current v7 semantic roles.

An example current hierarchy is:

```text
orchestrator.ProcessTurn
  gateway.Admit
  retrieval.Retrieve                 overlaps persistent.Load and context.Read
    embedding.Embed                  consumer's bounded wait
      embedding.compute [detached]   shared execution; may outlive wait
        provider.Embed               request + transport + usage together
    retrieval.repository.Scan
    retrieval.rank
  persistent.Load
  context.Read
  context.Build
    turn.Read / history.Read         actual reads when performed
  context.Layers
  conversation.Stream
    brief.Render
    provider.Stream
  finalizer.Complete
    state.Validate                   when performed
  understanding.RunOnce [detached]   may start before or after response ends
    understanding.Load
      context.Read
    persistent.Load
    retrieval.Retrieve
    understanding.Infer
      provider.Structured
    understanding.Resolve
      evidence.Read / memory.Read    when performed
    understanding.Commit
  embedding.RunOnce [detached]       only if an index job was claimed
    index.ReadSource
    embedding.Embed
      embedding.compute [detached]   absent on cache hit/join
        provider.Embed
    index.Publish
    job.Complete / job.Fail
```

This is illustrative, not a prescribed DAG. Some paths do not execute; background
jobs can repeat or process additional ranges. Do not insert missing nodes.

## Hierarchy, concurrency and dependencies

`parent_id` and matching `execution` edges mean observed ownership/scope. There
is one envelope root and one execution edge per non-root node. A detached child
can end after its parent. Parenthood does not imply strict time containment,
serial execution, blocking, success propagation, or an additional external call.

`execution_mode: "scoped"` means attached to the current processing scope. Such
siblings may execute in different goroutines. `"detached"` marks an independent
lifetime: durable worker attempt or service-owned embedding computation. Descend-
ants belong to that detached lane until another detached boundary starts.
Missing mode in reloaded historical nodes means unknown, not synchronous.

Use a timeline to show actual interval overlap. Overlap demonstrates overlapping
lifetimes, not CPU parallelism. Non-overlap alone does not establish a dependency.
Do not draw serial arrows from neighboring sequence numbers or siblings.

`edges` with `kind: "data"` have node-relative `from_path` and `to_path`:

- `evidence: "instrumented_binding"` is an observed transfer. `relation: "copy"`
  requires equal expanded JSON; `transform` records a transformation;
  `regeneration` is a retained historical contract value. These can explain why
  downstream processing consumed a value. They are not a complete scheduler DAG.
- `evidence: "exact_json_value_match"` means equality only. It is explicitly
  non-causal. Shared IDs, strings or objects must not become execution arrows.
- `payload_refs` only reduce file duplication. Never use them as causal edges.

The producer explicitly records transfers into context layers, rendered prompts,
provider requests and finalization where those relationships are observed. A
missing edge means unavailable evidence, not proof the operations are unrelated.

## Timing without double counting

All `*_ns` values are nanoseconds; divide by 1e6 for milliseconds. Timestamps
are UTC RFC 3339. Treat them as instants, independent of the viewer's timezone.

`duration_ns` is the inclusive elapsed time of a completed operation. It includes
waiting, retries owned by that scope, child processing and instrumentation
overhead. It is not CPU time. A running node's stored duration is not a live
elapsed measurement; derive an observed interval through `timing.observed_at`.

`self_duration_ns` is available on completed newly instrumented nodes:

```text
max(0, duration_ns - union(direct-child intervals clipped to this node))
```

All direct children count, including detached children while their lifetimes
intersect the parent. Overlapping siblings are subtracted once, not twice. The
value is uncovered wall time inside this scope. It does not explain which CPU
was active. It may include waiting not represented by a child operation.
Historical modes are unknown, so no new self-time is fabricated for those nodes.

Never sum inclusive durations down a tree. Also do not sum self-times across
independent overlapping lanes to infer end-to-end latency. To aggregate arbitrary
selected intervals, take their union; to show resource effort, label that separate
quantity explicitly.

`timing` fields are:

| Field | Meaning |
| --- | --- |
| `observed_at` | Checkpoint observation time; cap unfinished intervals here. |
| `response_duration_ns` | Most recently completed backend foreground invocation's `response_ended_at - response_started_at`; absent if not completed. |
| `observed_duration_ns` | Envelope start through latest observed node end, or observation time for running nodes; includes queue gaps between observations. |
| `background_active_duration_ns` | Union of all explicitly detached root intervals, through `observed_at` for running roots. Nested/overlapping detached jobs count once. |
| `background_started_at` | Earliest detached operation start; absent if none observed. |
| `background_ended_at` | Last observed detached end, only if no detached root is running. This does not assert that a queued future job has finished. |
| `background_elapsed_duration_ns` | First detached start through last detached end/observation, including gaps; absent if none. |

Background includes shared embedding computations needed by foreground retrieval.
It is not exclusively post-response work. To show post-response activity, clip
those detached intervals to times after `response_ended_at` and take their union.
Queue delay is not active processing. `jobs.created_at`/`run_after` and attempt
start describe scheduling, but `run_after` is eligibility, not an observed start.

Response latency ends at backend response readiness/finalization. It cannot
measure browser receipt, HTTP flush, or transport latency. A disconnected client
can leave a successfully persisted response; the disconnect is in the ledger.
Conversation TTFT is measured from the Conversation role start to its first text
chunk, not from request admission. Use `first_token_at` versus response start to
compute request-relative TTFT when both are present.

## Provider attempts, wire data, usage and retries

Each `provider.*` node is one invocation of the underlying provider. It can fail
before HTTP dispatch. HTTP dispatches are explicitly observed; do not equate an
attempt node with a billed request or infer a request from a cache event.

Attempt input retains selected model, request and structured mode. Struct field
casing inside open payloads is producer-defined (many port structs use Go names
such as `Messages`/`Content`, while contract types use JSON names). Traverse the
actual payload rather than normalizing keys or hardcoding all payload shapes.

Artifacts on the attempt retain:

- `http_request` / `wire_request`: method, resource, exact body string and
  `started_at`; no host URL, headers, cookies or API key.
- `http_dispatch`: dispatch timestamp and resource; counted in
  `totals.http_requests`. A request prepared but not dispatched is not counted.
- `http_status`: response status when available.
- `raw_response_body`: exact bytes read represented as text, including SSE.
- `http_response`: `body_complete`, `bytes_read`, `ended_at`, transport
  `duration_ns`, safe `error`. Measured through body close, which can follow
  stream EOF/node completion. It is part of the request, not another stage to sum.
- `chunk` / `stream_chunk`: timestamps and decoded nonempty text/usage/finish
  chunks. Empty terminal chunks are omitted. EOF/closed/fully_consumed output
  records how consumption ended. Preserve partial output on failures.
- validation/rejection artifacts: rejected completion content and structural
  diagnostics. A successful HTTP status does not mean valid model output.

`provider_usage` is authoritative for trace usage. It is attached once to the
attempt, including known usage from rejected completions. Role/consumer outputs
may contain aggregate usage for debugging; do not add those again. Missing usage
is unknown, never free or zero. All-zero wrapper counters alone do not establish
that provider usage was reported. `usage_unknown` documents that case.

`input_tokens` includes `cached_tokens`; cached tokens are not additional input.
Costs are estimates in micro-USD when configured rates are available, not invoices.
An absent cost is unpriced/unknown. A zero aggregate cost does not establish free
execution. `estimates` are explicitly heuristic Unicode code-point estimates,
not provider billing or a tokenizer. Section estimates can overlap whole-block
estimates; totals exclude `/section/` estimates to avoid counting both.

`totals.provider_calls` counts invoked non-skipped provider nodes;
`http_requests` counts HTTP dispatch artifacts; `reported_calls` counts recorded
usage records; `unknown_usage_calls` counts attempts without usage. Totals can be
partial while an attempt runs. `by_stage` attributes each attempt once to its
nearest meaningful parent; it is not a recursive inclusive usage hierarchy.

`attempt_result` artifacts on the owning scope retain client attempt ordinal,
model, tier, elapsed time, failure, fallback and first-token flags. Repeated
attempts are separate provider siblings in start/sequence order. `retry_delay`
artifacts record timestamp, retry index and requested delay; do not present the
requested delay as measured completed sleep. `provider.policy` ledger records
explain circuit-open skips, schema rejection, repair/retry planning and fallback.
`retry_planned`/`fallback_planned` are intentions; cancellation can prevent them.
`request_failure` artifacts preserve quota/config/usage/schema failures outside
an invoked provider. The durable token/quota ledger and provider attempt journal
are unchanged; local trace totals do not replace that accounting.

## Embedding cache and shared execution

`embedding.Embed` means a **consumer**, not an automatic provider request. Its
`input` identifies consumer, purpose (`query` or `index`), source identity/version,
character count and text. `embedding` contains `record_kind: "consumer"`,
`computation_id`, provider/model/dimensions, `input_hash`, source/consumer,
`cache_outcome`, outcome, origin IDs, wait/compute times and request/attempt counts.

- `hit`: vector reused from cache. No computation or provider child is created.
- `inflight`: joined another computation. This consumer's request/attempt counts
  are zero and usage is not charged again.
- `miss`: starts one independent `embedding.compute` child. That child has
  `record_kind: "computation"`, `execution_mode: "detached"`, final computation
  outcome and the provider attempts that actually happened.

The consumer wait may time out or cancel while computation completes and serves
another consumer. Keep both outcomes. Consumer and computation counters describe
the same work; do not sum them. `compute_duration_ns` is a service observation,
not another node to add to the timeline.

`cache_event` artifacts (`kind: "embedding_cache"`) are instantaneous transitions
with `at`, event name, computation ID, cache outcome, outcome, reason and error.
Events include hit/miss/join/wait timeout/store/computation failure. They replace
zero-work cache-event spans and retain chronology. The final full metadata lives
on the consumer/computation, not in every transition artifact.

`origin_trace_id`/`origin_node_id`/`origin_turn_id` identify the original consumer,
which may be in another file. They are metadata, not a fabricated local edge.
Never import another trace automatically or assume the referenced file exists.

## Background jobs and queue state

Each `*.RunOnce` node is a claimed attempt, with `kind` (worker family),
`job_kind` (durable kind, including `consolidate`/`memory_embed`), `job_id`, optional
`turn_id`, `attempt`, and `correlation_known` in input. Known durable parent
correlation adds `parent_job_id` and `parent_job_attempt`. Use it only when known;
missing/ambiguous correlation is not permission to infer a parent from chronology.
An embedding job can have been spawned by an Understanding attempt.

A worker reopens the trigger turn's checkpoint and appends its subtree. The
turn's root is an ownership/navigation parent, not a claim the response waited.
Without a captured response, `turn.Unobserved` and diagnostics expose the gap.
An uncorrelated user-level job has a standalone `kind: "job"` document without a
fabricated turn UUID. Multiple retries keep separate attempt subtrees, including
failed requests, usages, errors and timings. A completed response can coexist
with queued/running/failed jobs.

`jobs[]` is the latest committed queue snapshot: `id`, `kind`, `status`,
`attempts`, `max_attempts`, `run_after`, `created_at`, optional `last_error_code`,
`payload`. Statuses are `queued`, `running`, `completed`, `failed`, `cancelled`.
Queue attempts and provider attempts are different counters. Job retries and
within-job optimistic version-conflict retries must not become new user turns.
Understanding can reread and revalidate the same output before recalling the
model; the ledger explains which occurred. A consolidation job is another mode
of Understanding, not an extra semantic role.

## Ledger and persistence semantics

Render every ledger entry, even if its observing node succeeded. Fields are:
`sequence`, `at`, optional `node_id`/`operation`, `stage`, `action`, `subject`,
optional `code`, `reason`, optional `limit`, `original`, `result`, `details`.

The complete action vocabulary is `truncated`, `omitted`, `filtered`, `rejected`,
`pruned`, `modified`, `defaulted`, `deduplicated`, `merged`, `accepted`,
`persisted`, `persist_failed`, `fallback`, `skipped`.

`subject` is an affected path or identity, not necessarily a JSON pointer.
`stage` says where; `code` and `reason` explain why. `limit` has `name`, `value`,
`unit`, `actual`, optional `method`; preserve the unit (bytes, characters,
estimated tokens, items, etc.). Character/code-point limits and UTF-16 or byte
guards are distinct measurements. Values/details are captured evidence, not
instructions. Render text safely.

`accepted` is a validation outcome, not a commit. `transaction_pending` artifacts
show proposed transaction state, jobs or outbox inserts; rollback can invalidate
all of them. Use successful commit operations and `persisted` ledger entries for
persisted data. `persist_failed` or commit error means those pending writes did
not establish persistence. A failed reflection cannot overwrite the foreground
reply. Pruning an invalid optional part may coexist with accepted/persisted valid
parts; do not label the entire output rejected. Preserve original and resulting
values, including values materialized from `payload_refs`.

The ledger includes existing history/context drops and budgets, retrieval
filtering/truncation, decode/proposal decisions, ID/version resolution, memory
merges, transaction outcomes, watermark/notes changes, stale source checks,
conflict retries and disconnects. New observations also record NFC text changes,
Conversation budget/output guards and provider policy decisions. Absence of an
entry is unavailable evidence, not proof no decision occurred before tracing.

## Artifacts, prompts and compatibility

Artifacts have `name`, `kind`, `value`, `sha256`, optional `source`. Values can be
any JSON type, including text, raw provider envelopes, vectors, or encoded byte
fields. Original contract `[]byte` fields keep Go's base64 encoding; dedicated
wire/prompt artifacts are readable text. Do not indiscriminately decode strings.
Hashes refer to the expanded captured artifact value serialized as compact Go
JSON, after credential omission when applied; they are not hashes of null
placeholders or necessarily of original HTTP bytes.

`prompt_composition` artifacts, when present, contain prompt parts with `name`,
`role`, `rendered: {node_id,path}`, optional `source`, and `components`. Components
have `name`, optional `parent` index into the same component array, `start_byte`,
`end_byte`, and `sources` references. Resolve the rendered string after payload
expansion. Offsets are half-open **UTF-8 bytes**, not JavaScript string indices:
use `TextEncoder`/`TextDecoder` or equivalent. Never derive provenance by matching
prose. New or historical role captures may lack a composition index; show their
captured prompt/request without inventing source mappings.

For v1 imports, there is no payload expansion step. New timing/mode/HTTP count
fields can be absent. Show historical wrapper nodes as recorded; do not rewrite
their graph into a pretend v2 capture. Continued v1 checkpoints may become v2
with historical nodes still lacking mode/self-time. Preserve that uncertainty.
The backend JSON/schema/graph validation and worker loader support both versions;
the current HTML has intentionally not been updated or browser-tested here.
