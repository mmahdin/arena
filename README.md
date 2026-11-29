# Theia Execution Explorer

## Goal

Build a new `index.html` from scratch: an elegant, minimal, deeply useful visual explorer for a single Theia AI execution trace. I want to understand how a user message becomes a reply, what the system knew, what it retrieved and used, and what it learned or changed afterwards.

The first view should feel simple and immediately understandable. Detailed information should be easy to reach without overwhelming the main view. The design and implementation are entirely up to you; do not reproduce an existing interface or add complexity for its own sake.

## What I want to see

- **Execution graph:** Start with the original user message and follow the actual processing flow to the final assistant reply. Show the meaningful modules as nodes, their relationships, timing, duration and parallel execution. Time should be understandable within the graph itself, not through an elaborate separate timeline. Keep related embedding work in context rather than creating separate job graphs.
- **Database & Memory:** A unified visual representation of the memory categories. Make it possible to inspect the actual captured records and understand which module read, retrieved, included, proposed, created, updated, rejected or committed each item. Distinguish retrieved context from context actually sent to a model and from model-reported use.
- **Knowledge Bundle:** A distinct visual component for the knowledge cards offered to JEV, their recorded scores, selected and unselected cards, and the actual selected resource content passed to Unified.
- **Node details:** Inspect each meaningful module's inputs, outputs, prompts, messages, memory items, proposals and results in a structured, human-readable way. Include available execution duration, model, token usage, cost and errors. Do not make raw JSON the primary interface.

## Current backend, in brief

The active contracts are `ai_runtime.v5`, `wctx.v4`, `unified_turn.v3`. The pipeline durably admits the original message, retrieves relevant context and loads persistent knowledge and conversation state, builds Working Context, runs JEV to select psychological knowledge, then runs Unified to generate a reply and optional independent proposals. The backend validates these proposals, resolves dependencies and atomically commits accepted changes and the assistant message. Embedding jobs update search indexes; they are not independent generative memory-writing agents.

There are five canonical personal-knowledge categories:

| Category | Meaning |
| --- | --- |
| Messages | Original user and assistant messages, ordering and provenance |
| User Profile | Name, preferences, general personal knowledge, goals and evidence |
| Sessions | Rolling summary, active topic references, focus/mode, pending question and conversation state |
| Topics | Observations, goals, formulation, tentative hypotheses, information gaps and memory references |
| Memory Items | Facts, experiences and patterns, with evidence, revisions, sensitivity and topic associations |

Risk, consent, protocols, permissions, follow-ups and embedding/indexing status are operational state, not extra personal-memory types. Retrieval uses hybrid semantic/lexical search and ranks sources including messages, sessions, topics, memory items and protocols. `source` identifies the source category: for example, a message may have a retrieval `kind` of `experience` but is still a Message, not a stored Memory Item. Profile and persistent context may be loaded separately from retrieval.

## Reading the supplied trace data

The input is one local JSON file with schema `local_ai_trace.v1`. The files included here are independent synthetic traces from the backend's own example fixtures, not a custom data format. `sample-trace.json` is a full current-architecture turn with retrieval, memory rejection/commit and queued embeddings. `sample-jev-trace.json` is a small additional example of the provider-level JEV scoring format; it is not part of the full turn and should not be merged with it. The full example uses a synthetic selector and has no real per-card scores.

The following are useful data locations, not a prescribed UI structure:

| Data | Where to find it |
| --- | --- |
| Execution | `nodes[]`: `id`, `operation`, optional `parent_id`, `sequence`, `started_at`, `ended_at`, `duration_ns`, `status`, `input`, `output`, `artifacts`, `provider_usage`, `estimates` |
| Relationships | `edges[]`: `from`, `to`, `kind`; data edges may have JSON pointers (`from_path`, `to_path`), `evidence` and `relation`. Execution edges describe nesting, not necessarily causal or serial dependencies. |
| Original message / reply | `orchestrator.ProcessTurn.input.request.text`; final committed reply in `finalizer.Complete.output.text` and the root output when present |
| Memory reads | `context_reader.ForTurn` / `context_reader.Read` outputs under `result0`; `lifecycle.Recent.output.inspectResult0`; `persistent.Load` / `retrieval.Persistent` outputs; `memory_repository.Snapshot` where recorded |
| Retrieval | `retrieval.Retrieve.output.items`; `retrieval.repository.Scan` candidate artifacts; `retrieval.rank` ranking, score and selection artifacts; retrieval query artifacts on the service node |
| Context sent | `assembler.Layers`, `assembler.final`, `unified.Infer.input.Context`: `turn`, `recent`, `persistent`, `session`, `active_topics`, `focus_topic`, `retrieved`, etc. Optional fields may be absent. |
| Knowledge cards | `jev.Select.input.cards[]` (ID, category, name, description, content ID, prerequisites, etc.); `jev.Select.output.selected_resource_ids` and `resources[]` (selected content); `unified.Infer.input.knowledge` |
| JEV scores | Provider node artifact `systemone_response` (`kind: decision_response`): `value.answers["resource:" + card.id].noul`. Scores range from 0 to 1; `topic_continues` is a separate answer. The current adapter selects up to four resources with scores strictly above 0.5, highest first. `normalized_selection` and JEV output record actual selections. |
| Prompts | `rendered_prompt`, `prompt_composition`, and captured provider requests. Prompt composition indexes exact rendered parts by role, source references and UTF-8 byte ranges; resolve its `rendered` pointer to the captured string. |
| Unified output | `unified.Infer.output.Turn`: `reply` (text, conversation, `used_context_ids`, dependencies) and `state_proposals[]` (ID, kind, value, dependencies). Kinds include `session_intent`, `topic_intent`, `profile_update`, `memory_operations`, `preferences`, `risk_read`, `protocol_intent`. |
| Validation and storage | `orchestrator.resolveProposals.output` and `state_resolution` artifact; `committer.ValidateDelta`; `finalizer.Complete.input.prepared` and output; `lifecycle.Complete` transaction artifacts. A proposed or accepted operation is not proof of persistence; check final transaction success. |
| Jobs and metrics | `jobs[]` contains correlated embedding jobs, payload source IDs/kinds/versions and status; `response_ended_at` separates reply completion from background work. `totals` and per-node usage report provider calls, tokens and available costs without double-counting nested calls. |

A trace is a captured execution, not a complete database dump. Missing, truncated, omitted, redacted or unavailable content must remain distinguishable from empty content. Scores, costs, writes and causal relationships must not be invented. Some traces have no selected cards, some have missing measurements, and some are incomplete or degraded. Match operations by their actual names and record IDs rather than fixed node numbers from the examples. Do not expose credentials or send trace contents elsewhere.

## Deliverable

Only a new, usable `index.html` that loads one trace JSON locally. No backend changes, extra application infrastructure, separate test suite or design documentation are needed. Do not spend effort recreating the old explorer. Use your own creativity to make this a genuinely excellent, clean and useful debugging experience.
