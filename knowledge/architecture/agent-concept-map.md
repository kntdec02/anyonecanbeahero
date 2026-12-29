---
id: agent-concept-map
type: concept
updated: 2026-12-29
tags: [architecture, memory, retrieval, workflow]
---

# How the second brain works

A fresh agent should be able to answer three questions. What happened? What can I rely on now? What should I do next?

**Second brain** describes the goal of preserving useful knowledge outside any one conversation. **Cognitive architecture for language agents** describes how memory, decisions and actions work together. A repository provides the persistent part. The running agent supplies reasoning and tool use.

## Follow one task through the system

Suppose a new chat receives “Continue the failed build.”

| Question | Concept | In this workspace |
| --- | --- | --- |
| Where do I start? | Bootstrapping | A short instruction points to [BOOT.md](../../BOOT.md) and [INDEX.md](../../INDEX.md). Access requires an authorized connector or local checkout. |
| Which project and files? | Information architecture and navigation | Resolve the exact repository and revision. Check the project map and its provenance. |
| What happened? | Episodic memory | Find the last relevant diary entry and its evidence. |
| What is still true? | Verification and semantic memory | Compare the recorded cause with current logs and source. Look up reusable lessons in the linked notes called ObsiGraICM. |
| How do I reproduce it? | Procedural memory | Select a relevant skill or runbook. |
| What does the model need now? | Context engineering | Select the current error, relevant steps and constraints for working memory. |
| What action comes next? | Workflow and orchestration | Follow the test procedure. Choose who runs it and when to retry, stop or seek review. |
| What survives the session? | Persistence and consolidation | Record the outcome and next step locally. Promote a reusable lesson only when evidence supports it. |

## Distinctions that matter

- **Navigation** gives paths. **Retrieval** selects evidence. **Retrieval-augmented generation (RAG)** uses retrieved material to produce a response. A vector index is one possible retrieval tool.
- **Knowledge base** describes a collection. **Graph** describes relationships among items. Linked Markdown supports navigation without requiring a graph database.
- **History** records events. **State** describes where work stands now. **Handoff** selects what the next agent needs to resume. A later fix can change state while leaving the earlier failure in history.
- **Workflow** describes the steps. **Orchestration** selects and coordinates their execution. **Adaptive orchestration** can change roles and handoffs based on feedback. It is optional.
- **ICM** can mean Interpretable Context Methodology, a way to organize stages and context in files. The original expansion in the local name ObsiGraICM is unconfirmed.
- **Evaluation** tests whether the design helps. Give a fresh agent the same assignment with and without the aid. Check correctness, evidence, cost and repeated work.

## Where information belongs

[Two-tier memory model](two-tier-memory-model.md) separates scope from memory type. The project owns its evidence, diary and navigation map. The shared Brain owns transferable lessons, general procedures and its own diary. A map can become stale. Verify the source before relying on it.

## Further reading

- [Cognitive Architectures for Language Agents](https://arxiv.org/abs/2309.02427)
- [Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401)
- [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021)
- [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)

[[knowledge/MOCs/home]] · [[skills/distill-diary/SKILL]]
