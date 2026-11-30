# Backend tracing refactor report

Implemented on `develop`, restricted to backend instrumentation, JSON/schema
production and supporting documentation/example. `index.html`, AI behavior,
provider retry policy, memory semantics, SQL and durable accounting are unchanged.

## Removed and consolidated

- Removed client `Structured`/`Embed` and HTTP-adapter wrapper spans. A provider
  invocation owns one `provider.*` node; its exact wire request/response,
  transport timing/status, validation diagnostics and usage stay together.
  Metadata-only OpenTelemetry HTTP spans still represent physical HTTP work.
- Removed the generic preparation wrapper and repeated admission/finalization
  adapter/forwarding nodes. Their meaningful work remains in admission,
  validation, response finalization, context/retrieval and role operations.
- Coalesced consumer/implementation duplicates for retrieval, persistent reads
  and turn-based state reads. Standalone/background calls still create a node.
- Removed the memory Save forwarding span; the transaction remains `memory.Commit`.
  Replaced an unserializable function snapshot with `has_extension` metadata.
- Converted embedding cache-transition spans to timestamped artifacts, and
  omitted empty terminal stream chunks. Cache outcomes, reasons and chronology
  remain visible without representing instantaneous observations as work.
- Replaced file/package-derived operation names with work-oriented names.
- Added ordered, lossless payload references for exact large repeated JSON
  values/subtrees. This happens during backend serialization; all runtime
  graph bindings, ledger recording, credential omission and worker reload use
  expanded values. No viewer-side node suppression implements this change.

## Preserved and improved

Consumer waits and detached embedding computations remain separate: cancellation,
shared in-flight reuse and compute completion have different lifetimes/outcomes.
Provider attempts, actual HTTP dispatches, cache hits/joins, raw/decoded results,
stream chunks, unknown usage, errors and retries remain distinguishable. Usage
is counted only on provider attempts; durable quota/usage and attempt journals
are untouched. All original ledger entries are retained.

Meaningful transformations and decisions remain explicit: context/history,
retrieval scans/ranking/selection, brief rendering, Conversation, Understanding,
independent proposal resolution, structural validation and durable commits.
Added background load/commit/finish and index-source/publication spans where
previously whole worker attempts obscured these operations. Added explicit
observed data bindings at context, prompt and finalization transfers, provider
policy ledger decisions, NFC changes and Conversation rejection reasons.

New timing fields separate backend response readiness from the observed envelope
and detached processing. Node self-time subtracts the union of direct-child
intervals clipped to the parent. Detached markers and timestamps expose overlapping
lifetimes without claiming CPU parallelism or inventing a scheduler DAG.

## Contract and deliverables

- `local_ai_trace.v2.schema.json`: explicit new contract; unchanged v1 schema is
  retained and both versions are accepted by the backend validator/loader.
- [Claude handoff](trace-v2-claude-handoff.md): self-contained import/expansion,
  hierarchy, nodes, dependencies, timing, cache, jobs, usage, ledger and prompt
  interpretation, including unavailable evidence and historical compatibility.
- [Representative JSON](inspector-examples/semantic_trace_v2.json): hand-authored
  synthetic example of concurrent reads, an embedding miss/shared computation,
  streaming response, finalization and a later Understanding job with a cache hit.
  Payloads are abbreviated; this is not a captured execution or a live evaluation.
- Workspace `theia-trace-architecture.patch`: backend source, schemas and documents,
  including new files, relative to the backend repository.

## Validation and limits

`go build ./...` succeeds using a writable temporary Go build cache.
`gofmt` and `git diff --check` were applied. No tests, live AI calls, evaluations,
SQL migrations or browser checks were run, as requested. No commits or pushes.

The existing Inspector needs Claude's v2 importer before it can faithfully show
new reference-bearing files. Historical v1 files are still readable by the
backend. This is a deliberate version boundary, not an assertion that the old
HTML understands the new encoding. Runtime/schema/graph behavior has not been
verified with tests. Timings are instrumented backend observations, not browser
receipt or CPU accounting; background timing includes detached query computation
and excludes unobserved queue waiting from active work.
