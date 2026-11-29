# Theia — Execution Explorer

## Vision

I use the Execution Explorer to understand and debug Theia's AI runtime. When I open a trace, I want to understand the story of a user message: what happened, when it happened, what information was used, what the system produced, and what changed as a result.

The existing `index.html` already has a very good design and useful debugging capabilities. I want a substantially richer experience that preserves that level of quality without becoming crowded or difficult to navigate. The supplied HTML is a baseline and source of inspiration, not a restriction on your creativity.

The following describes the experience I want, not how it should be implemented. You have full creative freedom over the interface, visual language, layout, interactions, and implementation.

## 1. One coherent execution graph

I want a single graph that tells the complete story of a turn, from the original user message to the final response and any associated background work. I should not have to switch to a separate Jobs Graph to understand what happened.

I want to understand the real execution hierarchy, sequential and concurrent operations, dependencies, and transfers of information. I should be able to explore internal operations, background jobs, embedding computation and reuse, and retries when they are relevant, without seeing every detail at once. The graph should reflect the trace that I opened, not an assumed fixed pipeline.

## 2. Time as part of the graph itself

I want the execution graph itself to have a horizontal time axis. Each operation should have a meaningful position and interval on that axis, corresponding to when it actually ran. I want to recognize parallel execution, duration, delays, and the difference between the completion of the user-facing response and the end of any background work.

This is not a request for a separate timeline, waterfall, or Gantt view. I want to see the graph, its relationships, and execution timing together in the same experience. The vertical dimension is available for organizing the graph, not for representing time. Timing must remain truthful as I explore the graph.

## 3. Memory and database interactions

I want to see a recognizable database entity within the graph, with its different memory sections accessible individually. I want to understand which operations interacted with which sections and inspect the actual information involved in each interaction.

The main memory sections are Messages, User Profile, Sessions, Topics, and Memory Items. Operational state, such as risk, consent, and protocols, is distinct from semantic memory.

I want to be able to answer questions such as:

- What information was already present in memory, as far as the trace records it?
- What did an operation read from the database, and what did it actually use?
- Which records were retrieval candidates, which were selected, and which reached the working context?
- What memory changes did the model propose, which did the backend accept or reject, and what was actually committed?
- What changed between the recorded before and after states?

I should be able to explore the actual text, records, evidence, and relationships through the memory entity, the relevant operations, or their connections. Reading from storage, consuming context, proposing a change, and committing a change are different events and should not be confused. A partial set of observed records is not a full database snapshot.

## 4. Human-readable operation details

When I select any operation, I want to immediately understand what it did. Raw JSON is useful for deep debugging, but it should not be the primary way I read an execution.

The most important information to me is the actual input and output: messages, system prompts, other prompt content, retrieved memory, working context, knowledge, generated responses, proposed changes, and database results. I want to read the exact recorded text, in its proper context and order, without searching through JSON. I want to distinguish what was sent to a model from templates or intermediate representations, and what the model returned from what the backend ultimately accepted.

Execution duration, status, model and provider, token usage, cost where available, and actual error messages are important for debugging. The details should make sense for the particular operation; not every operation is an LLM call. I still need access to the full underlying technical data, including raw JSON and recorded provenance, when I want to investigate more deeply. Long texts should remain fully readable and copyable, including Persian and English content.

## 5. Knowledge and its use

I want Knowledge to be a recognizable, explorable part of the graph alongside Memory. I want to understand the knowledge available to the system and see what was selected for the particular turn and what actually reached the model.

Knowledge cards describe and guide the selection of resources; they are not necessarily the resource texts themselves. I want to browse both the cards and their associated resource content where recorded, and follow the relationship between the available cards, JEV's decisions, resolved resources, and the knowledge supplied to Unified. I also want to distinguish selected knowledge from static instructions, and understand any recorded selection or degradation information.

## 6. Experience and design quality

I want a professional, polished, graph-centered tool that feels coherent rather than a collection of disconnected dashboards. The initial experience should communicate the big picture clearly. I should be able to reveal progressively more detail through interaction, including long texts, internal operations, memory records, and knowledge resources, without overwhelming the main view.

The interface should remain easy to navigate even when traces contain many operations and relationships. Preserve the useful capabilities of the existing Explorer and the ability to investigate deeply. Creativity is encouraged: rethink the presentation wherever it produces a better experience. The exact visual and interaction design is yours to decide.

## Data fidelity and scope

The supplied JSON is a reference fixture, not a fixed execution sequence or a complete description of every trace. It contains synthetic data and illustrative extensions that may be absent from traces emitted by the current backend. All displayed information must be grounded in the uploaded trace. Missing content, unknown timing, unrecorded outcomes, and incomplete work should remain distinguishable from confirmed facts. Do not invent dependencies, memory changes, knowledge usage, or other missing evidence.

The Explorer must work offline as a single standalone `index.html` that can open a local JSON trace. No backend access or changes are part of this task. The only deliverable is the working HTML file; no tests, additional fixtures, documentation, or implementation report are requested.
