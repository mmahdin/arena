# Theia — Execution Explorer Redesign

## Goal and Scope

Enhance `apps/api/internal/modules/ai/trace/explorer/index.html` while preserving the high quality of its current design. As a developer, I want to understand the actual flow of message processing by looking at the graph, follow how operations interact with memory and knowledge, and read the exact input and output text of each step without searching through JSON.

The implementation should be based on the current backend source code and its actual traces, not the previous architecture. The current version (`ai_runtime.v5`, `wctx.v4`, `unified_turn.v3`) uses Retrieval and Working Context, knowledge selection by JEV, Unified responses and proposals, backend validation, and atomic persistence of the result. The analytical jobs Memory Writer, Memory Intelligence, Background Intelligence, and Reflection have been removed; background Embedding operations and the operational scheduler remain.

### Expected Experience

When I open a trace, I initially want to see only an overview of message processing, rather than every internal call, text payload, and piece of metadata. The graph should tell me which stages ran, which ran concurrently, where data came from, and which stage produced the result. I should then be able to click any stage or data entity to investigate it in greater depth. The goal is not merely to display Success/Error status or operation duration; I want to follow the actual data flow from the original message to the final response and resulting memory changes.

The current reference example, `unified_knowledge_turn.json`, contains 43 nodes covering message admission, context reading and Retrieval, Embedding, Working Context assembly, JEV, Unified, validation, proposal resolution, and Finalization. This example illustrates the system's behavior; it does not define a fixed layout for every trace. First compare the repository's `index.html` with the separately provided HTML file, as the two files are not byte-for-byte identical. Preserve the design I have approved and apply the changes to the appropriate version in the repository.

## 1. Unified Execution Graph

- Remove the separate `Jobs graph` view. All operations associated with a turn, including background execution and relevant Embeddings, should appear in the same main graph in their logical positions. Preserve job details, queue status, retries, and Embedding reuse, making them expandable when needed.
- Clearly visualize the actual execution flow, sequential and concurrent operations, and data transfers between nodes. Do not confuse parent-child relationships (`parent_id` and `execution`) with actual dependencies or data transfers. Distinguish `instrumented_binding` from non-causal `exact_json_value_match` relationships.
- Preserve node hierarchy, expand/collapse, selection, search, zoom, pan, and the ability to focus on problematic execution paths. Build the graph from recorded nodes rather than a fixed, assumed pipeline.

### Expected Behavior

In the initial view, high-level stages should be readable, with internal calls such as database queries, provider calls, Embedding cache operations, and retries collapsed under their corresponding stages. Expanding a node should reveal its actual child operations within the same graph, not in a separate graph or page. If multiple consumers share an Embedding, show the actual computation only once and make the relationships between that computation and its consumers traceable. Apply the same visualization model to historical traces containing analytical jobs; this does not mean restoring those jobs to the runtime.

Data-flow edges, execution hierarchy, and memory/knowledge relationships should be visually distinguishable. Selecting a node should highlight its relevant paths and dim unrelated ones. An option to display all relationships should remain available for deeper investigation. Do not create dependency edges merely because two nodes are close together or because of their start-time order.

## 2. Time-aware Execution Graph

The graph itself must incorporate a timeline, rather than providing a separate Gantt chart or timeline view.

- The horizontal axis should represent actual elapsed time since the trace started. A node's horizontal position should be determined by `started_at`, and its time span by `ended_at` and `duration_ns`. For very short operations, preserve label readability without distorting their actual time spans.
- Use the vertical axis for logical branch layout and to avoid visual overlaps. Overlapping time spans should reveal concurrent execution, while graph edges and relationships remain visible.
- Synchronize the time axis with zoom and pan, and make start time, end time, and duration visible. Distinguish the completion of the user-facing response (`response_ended_at`) from the end of the entire trace and background work. Correctly identify incomplete and skipped operations, as well as operations without an end time. Do not sum parent and child durations or concurrent operation durations.

### Exact Timeline Behavior

I expect a horizontal time ruler (for example, 0 ms, 500 ms, 1 s, and so on) on the same graph canvas. Each node occupies its actual interval on this axis, while graph edges remain visible between nodes. The vertical axis does not represent time; it only separates branches and groups of operations.

For example, if Retrieval runs from 100 to 800 milliseconds and another operation runs from 200 to 400 milliseconds, both should occupy their overlapping portion of the time axis. If Unified runs from 900 to 2,500 milliseconds, its position and span should reflect those exact values. Nodes must not be arranged at equal intervals or solely according to tree depth. Short operations may have a more readable label or card adjacent to their actual interval, but the visual width of the card must not be mistaken for the actual execution duration.

Expanding or collapsing branches, selecting nodes, and zooming or panning must not change the underlying time mapping; the ruler and time intervals should move together. If timing information was not recorded, display the node as having unknown timing rather than inventing a time. This feature is part of the Execution Graph itself; a separate Timeline or Waterfall tab is not a substitute.

## 3. Memory & Database Visualization

Display a distinct, database-shaped visual entity within the same graph space, with the actual memory sections individually accessible and clickable:

| Section | Actual Content |
| --- | --- |
| Messages | Original user and assistant messages, roles, order, and provenance |
| User Profile | Personal information, preferences, goals, relationships, interests, and strengths |
| Sessions | Summary, focus, active topics, pending question, and session state |
| Topics | Topic, objective, status, observations, Formulation, Hypotheses, Information Gaps, and references to Memory Items |
| Memory Items | `fact`, `experience`, and `pattern` memories, text, evidence, sensitivity, status, and versions |

If Risk, Consent, Protocol, or other operational states are displayed, distinguish them from semantic memory. Do not present retired structures as active memory sections.

- Use distinct Read and Write arrows to show which nodes interact with which sections. Selecting a node should highlight relevant sections and connections. Clicking a memory section or an arrow should allow me to inspect the actual records and text transferred.
- Distinguish before and after states, data read from storage, Retrieval candidates, selected records, data included in Working Context, and memories that were created, updated, or rejected. Reading data from the database is not the same as consuming it from Context.
- Separately display Unified proposals, changes accepted or rejected by the backend, changes prepared for persistence, and changes actually committed. `transaction_pending` alone is not evidence of successful persistence. Do not show rollbacks or failures as successful writes.
- Use the outputs of `context_reader.Read` / `ForTurn`, `persistent.Load`, `retrieval.repository.Scan`, `retrieval.Retrieve`, `assembler.Layers`, `unified.Infer`, `orchestrator.resolveProposals`, and `finalizer.Complete` / `lifecycle.Complete`, together with relevant artifacts. Derive exact names and paths from the actual trace contract and producer.

### Design and Interaction

Place the Memory Database within the same graph space as a recognizable visual block (for example, a database shape with several internal sections). This entity is a data source, not an execution node with start and end times, and must not be assigned a fabricated execution duration on the time axis. Its sections should be individually expandable and selectable. Counts of observed records or recorded Read/Write operations can help users understand the data quickly, but must not be presented as the total number of records in the database.

For example, if Retrieval reads several Memory Items, clicking the Read connection should allow me to inspect those exact records, including original text, IDs, and provenance. Distinguish candidates from records ultimately included in Context. If Unified proposes a new Memory Item, clicking the proposal should reveal its exact text and evidence, with navigation to the validation result and actual persistence outcome. Read arrows should point from the data section to the consumer, while Write arrows should point from the persistence operation to the data section. Do not present a model proposal as a confirmed write.

When I click Memory Items or Topics, I want to see the captured content of that section as organized, expandable records, rather than a large JSON blob. Relevant details such as status, version, evidence, relationships between Topics and Memory Items, and before/after text changes should be expandable when recorded. I should also be able to navigate back to the reader and writer nodes from the same panel. If only read records or a limited snapshot were captured, clearly state that scope. Any additional data capture must respect memory access and sensitivity policies and must not introduce broad, unnecessary database reads into the runtime.

## 4. Human-readable Node Inspector

When I click a node, I should first understand what it did and exactly what data it received or produced. The presentation should be adapted to the node's responsibility, rather than relying solely on a generic JSON tree.

- At the top of the panel, show the operation name, status, execution duration, and, for LLM operations, the provider/model, input and output tokens, cost, and actual error message when applicable. Distinguish actual usage from estimates, and do not treat unknown usage as zero.
- Organize primary information into independent accordion sections: textual inputs, System Prompt and other Prompt Blocks, user and assistant messages with roles and ordering, retrieved memories, Working Context, knowledge used, textual or structured outputs, proposed memory changes, and database operation results. Show only sections relevant to the selected node.
- Present JEV according to the actual System One contract: State, Selection Guidance, cards, Question/Instructions, responses, and normalized result. For Unified, clearly present System Blocks, Context, the final response, and individual proposals.
- Display the full, exact recorded text without summarizing, rewriting, or irreversibly truncating it. Provide copying, full-text expansion, and navigation to each item's source. Render both Persian and English text correctly.
- Use `rendered_prompt`, `prompt_composition`, `input`, `output`, `artifacts`, and `provider_usage`. Accurately resolve prompt references and UTF-8 byte ranges. Do not confuse the final prompt with a template or Context before trimming.
- Preserve all JSON, raw provider data, metadata, diagnostics, and existing technical capabilities, but place them in a `Technical Details / Raw JSON` section so that human debugging does not require reading them first.

### Practical Inspector Structure

The default Inspector should be human-readable. At the top, display status and an execution summary, followed by expandable sections with clear titles and item counts where appropriate. For example, the following groups are suitable for an LLM node (only when relevant):

- **Prompts & Messages:** System Prompt, System Blocks, messages with their actual roles and ordering, instructions, Context text, and the final provider request. Each prompt or message should be individually expandable. If data was recorded in another node, link to that source.
- **Memory & Knowledge Inputs:** Recent messages, memories, Topics, Profile, and Knowledge resources that actually entered this stage, each with full text and traceable provenance.
- **Output:** Start with the main response or result in a readable form. For structured outputs, provide separate meaningful sections such as Reply, `session_intent`, `topic_intent`, `profile_update`, and `memory_operations`. Do not equate raw model output with decoded/normalized output or the result accepted by the backend.
- **Execution & Errors:** Status, start/end times, duration, model, input/output and cached tokens when recorded, cost, retries/fallbacks, and error text. If an error occurs, its message should be visible without opening Raw JSON.
- **Technical Details / Raw JSON:** Complete inputs and outputs, schema, provider data, artifacts, and other available technical details, with copying and full-content viewing. This is not a replacement for the human-readable view.

For Retrieval nodes, focus the structure on the query, candidates, recorded ranking/scores, final selection, and retrieved text. For database nodes, prioritize the operation type, data read or written, records, and actual result. For non-LLM operations, do not display irrelevant model and token information. Mark missing information as "Not recorded" rather than providing fabricated values.

If I want to inspect every prompt, I should be able to read or copy the actual transmitted text in order, preserving whitespace and line breaks. For long texts, a short preview with full expansion is appropriate; automatic summarization is not a substitute for the actual content. Preserve existing support for Prompt Composition references and JSON paths.

## 5. Knowledge Base & Cards

Alongside Memory, provide a separate, clickable Knowledge entity. In the current backend, Knowledge is a versioned bundle of files (`knowledge/bundle.yaml` and `knowledge/cards.yaml`), not necessarily a SQL database.

- Display both knowledge cards and the full content of their associated resources. `KnowledgeCard` contains ID, Category, Name, Description, Purpose, UseWhen, Limitations, Prerequisites, and ContentID. `KnowledgeResource` contains ID, ContentID, and Content. Organize resources by category and their actual Card → Resource relationships.
- Show which cards were available to JEV (`jev.Select` → `/input/cards`), JEV's initial decision, which resources were selected after resolution and budget constraints (`selected_resource_ids` and `resources`), and which texts actually reached Unified (`/input/knowledge` and System Blocks in `rendered_prompt`). Distinguish static knowledge and general instructions from selected resources. Show degraded status and its reason when available; do not fabricate selection scores or reasons.
- I should be able to click each card to inspect its description, and click each resource to read its full actual text. Make the Knowledge → JEV → Unified path and its relationship to the final prompt traceable. Preserve the recorded bundle identity and version/hash for each trace.
- Current traces record all cards and the text of selected resources, but do not necessarily contain the text of unselected resources. To display the entire knowledge base, add the required versioned information to the trace if necessary. Do not infer the content of unselected resources from a different bundle version.

### Knowledge Browser Design Within the Explorer

Knowledge Base and Knowledge Cards are distinct concepts. A card describes a resource and guides its selection; it is not necessarily the resource's actual content. I want to see both: an organized view of cards grouped by their actual categories, and access to the resource content associated with each card. Clicking a card should expand its descriptive fields, with a clear interaction to open the full text of the corresponding Resource.

For each turn, distinguish three states: the cards presented to JEV, the resources selected by JEV/the Resolver for that turn, and the content that actually reached Unified. For selected items, make the Card → Decision → Resource → Final Prompt chain traceable. If JEV made no selection or became degraded, display that state clearly. If a specific reason for selecting a card is not present in the trace, do not infer one from the card's Description or Purpose.

For example, in the current sample, `jev.Select` has `cards` in its input and `selected_resource_ids` and `resources` in its output. `unified.Infer` has `knowledge` in its input and rendered prompt artifacts. These points allow comparison of selected knowledge with the content actually transmitted. For resources whose content was not recorded, display only available metadata until the necessary versioned instrumentation is available. Knowledge resources should not create a new copy of their content in every node; use resolvable references to recorded data instead.

## 6. Design Quality & Progressive Disclosure

Do not compromise the existing design. Preserve and enhance its theme, typography, node visual language, and interaction quality. New features must be professional, cohesive, and uncluttered.

Provide three levels of disclosure: an overview of the graph and its entities; practical details accessible through selection and expansion; and complete technical information available on demand. Long texts, cards, and secondary connections should be collapsed by default. Selecting a node, memory section, or knowledge item should highlight only relevant paths. The layout of the database and Knowledge entities must not interfere with the graph's time axis. Avoid crossing lines and displaying unnecessary information simultaneously.

### User Experience Details

The graph must remain the central experience of the Explorer. The Inspector and Memory/Knowledge browsers should open when needed without obstructing the entire graph. Use accordions for long sections and compact, expandable cards for repeated records. Important information such as errors and execution duration must not be hidden behind several layers. When the number of nodes or connections increases, rely on search, branch collapse, and selection-focused navigation instead of excessively shrinking fonts or permanently displaying every edge.

I leave the exact layout style and visual components to your judgment. My criteria are preservation of the existing design quality, readability, responsiveness of interactions, and overall coherence. The redesigned interface must not become a dashboard composed of multiple disconnected pages and tabs.

## Trace and Delivery Requirements

- The Explorer must remain a standalone, offline HTML viewer driven by JSON files, with no direct database connection, network access, API calls, or backend dependency at viewing time. The primary references are `local_ai_trace.v1.schema.json`, `trace/inspector.go`, and the instructions in `trace/AGENTS.md`.
- Use existing recorded data first. If there is insufficient data for database interactions, before/after state, commit status, or full Knowledge content, add the necessary instrumentation at the actual operation site in a minimal, compatible manner. Mark missing data as "Not recorded." Do not present an incomplete trace or a collection of read records as a complete database snapshot. Do not introduce behavioral changes to the AI Core, additional LLM calls, or restore removed jobs.
- If the contract changes, keep the schema and synthetic fixtures aligned and preserve compatibility with historical traces. Do not add real private files or confidential information to the repository.
- Validate the implementation against `docs/ai-core/inspector-examples/unified_knowledge_turn.json`, `jev_unified_turn.json`, `jev_systemone.json`, Embedding examples, error/retry examples, and incomplete traces. Add new fixtures for Read/Write, rollback, and knowledge selection if needed. Update and run relevant Go tests and `node scripts/tests/ai_explorer_unified_browser.mjs`, and verify actual browser interactions.

## Acceptance Criteria

After implementation, the following scenarios must be achievable using actual traces or synthetic fixtures:

1. Open a turn, see its main execution path and concurrent operations on the same time axis, and expand or collapse sub-branches without needing a separate Jobs Graph.
2. Select a Retrieval node, see which database sections were read and inspect the text of candidate/selected records, and follow their inclusion in Context when supporting evidence is available.
3. Select a Unified or JEV node and read every recorded message and prompt, the response, timing, usage, and any error without opening JSON; then open the complete JSON for that node if desired.
4. Follow a proposed memory change from Unified through its validation and commit outcome. A rejected proposal or failed transaction must not be presented as persisted data.
5. Browse Knowledge cards, read available resource content, and compare JEV's selection with the knowledge actually used in the final prompt.
6. Open a large, historical, or incomplete trace. Missing information must be explicit, the graph must remain readable, and existing interactions such as selection, search, zoom/pan, copying, and source navigation must continue to work correctly.

At the end, report the HTML changes, required instrumentation, tests performed, and any remaining trace-data limitations. A mockup or design proposal alone is not sufficient; the deliverable must be a working Explorer suitable for actual traces.

**Code references to start with:** `apps/api/internal/modules/ai/trace/`, `application/orchestrator/unified.go`, `application/knowledge/selector.go`, `application/unified/service.go`, `contract/knowledge.go`, `contract/knowledge_memory.go`, `contract/unified.go`, `adapters/mssql/` (all under `apps/api/internal/modules/ai/`), `knowledge/`, `docs/ai-core/unified-memory-centric.md`, and `docs/ai-core/inspector-graph.md`.
