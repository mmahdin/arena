# Theia Inspector — Trace v2 compatibility update

## Task for Claude

Update the **existing `index.html` in place** so it supports the new semantic Trace v2 format. This is a targeted compatibility and usability update, **not a redesign or rewrite**. The current HTML is the visual and interaction baseline. Preserve its layout, visual identity, tabs, graph, navigation, controls, styling and existing functionality wherever possible. Reuse its existing rendering and interaction logic; change only what is needed for Trace v2 compatibility and accurate presentation. Do not replace the page with a new implementation, introduce a framework, or change the file-upload workflow. Keep the standalone offline viewer.

Read `docs/trace-v2-claude-handoff.md` first for the data semantics, and use `schemas/local_ai_trace.v2.schema.json` as the formal contract. Paths in the original backend documentation refer to the backend repository; the corresponding files are included here under `schemas/` and `docs/inspector-examples/`.

- Implement v2 import, including ordered, lossless `payload_refs` expansion exactly as documented; preserve the original raw file for inspection. Keep v1 compatibility.
- Adapt the existing execution graph to the semantic nodes, hierarchy, observed edges and overlapping lifetimes; do not reconstruct removed wrapper spans or invent dependencies. Keep unknown operations visible.
- Display response readiness latency separately from background/envelope timing, using the documented timing fields. Distinguish backend readiness from actual client receipt.
- Preserve accurate provider-attempt and HTTP-dispatch accounting, usage, shared embedding/cache behavior, background jobs, retries, ledger decisions, diagnostics and persistence results. Do not double-count nested durations or provider usage.
- Where long prompts or Persian/English messages are currently squeezed into narrow JSON columns, improve their readability within the existing interface. Retain access to raw JSON and detailed data.
- Do not change any schema, example, or documentation. **Only edit `index.html`. Do not run any tests.** Use static inspection and provide a concise summary of the changes and any limitations.

## Included files

- `index.html`: original Inspector copied unchanged from the supplied backend.
- `schemas/local_ai_trace.v2.schema.json`: new trace contract.
- `schemas/local_ai_trace.v1.schema.json`: historical trace contract.
- `docs/trace-v2-claude-handoff.md`: original backend consumer handoff, including payload references, timing, jobs, ledger and provider usage. Its title/text refers to redesign; for this task, use it for **data semantics only**. The in-place update constraint above takes precedence.
- `docs/trace-v2-refactor-report.md`: original backend change report.
- `docs/inspector-examples/semantic_trace_v2.json`: repository's representative synthetic v2 example (not a recorded live execution).
- `docs/inspector-examples/two_role_turn.json`: repository's v1 two-role example.
- `docs/inspector-examples/two_role_understanding_retry.json`: repository's v1 example with an Understanding retry.

No backend source or separately uploaded real user traces are included. The eight source files are copied without changes. This package does not claim that the current viewer already supports v2 or that the backend/Inspector has passed runtime tests.
