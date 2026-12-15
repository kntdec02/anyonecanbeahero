---
id: two-tier-memory-model
type: architecture
status: accepted
updated: 2026-12-15
tags: [architecture, icm, diary, cache]
---

# Two-Tier Memory Model (L1 Cache vs L2 Brain)

## Problem
Stateless AI sessions suffer from amnesia across chats, but dumping entire target codebases into a single RAG repo duplicates source code and forces the AI to re-learn fundamentals every session ("professional driver reading a driving manual before every trip").

## Decision
Split memory across two distinct layers with clear boundaries:

1. **L2 Global Brain (`anyonecanbeahero`)**
   - **Thought OS (`BOOT.md`):** Universal reasoning, planning, and verification discipline.
   - **Procedural Skills (`skills/`):** Reusable `SKILL.md` workflows loaded on demand.
   - **Episodic Memory (`diary/`):** Append-only chronological timeline (`TIMELINE.md` + `sessions/`).
   - **Semantic Memory (`knowledge/` + `graphify-out/`):** Distilled evergreen notes, ADRs, and post-mortems connected via `[[wikilinks]]` and Graphify communities.

2. **L1 Project Navigation Cache (`projects/<slug>/` or target `.ai-cache/`)**
   - Stores **only** a lightweight structural map (`MAP.md`, ~100–250 lines: entry points, module boundaries, invariants, commands) and a focused project timeline (`DIARY.md`).
   - **Never** stores duplicated raw source files from the target repository.

## Why DIARY and ObsiGraICM Both Exist
- **DIARY** answers *"When did X happen, what did we try, and what is still unfinished?"* (time-ordered).
- **ObsiGraICM** answers *"How do concepts relate and what is our current best rule/pattern?"* (concept-ordered).
- The [[skills/distill-diary/SKILL|Distill Diary]] skill bridges them by promoting recurring lessons from `diary/sessions/` into `knowledge/`.

## Related
- [[knowledge/MOCs/home|Home MOC]]
- [[diary/sessions/2026-12-15_brain-genesis|Brain Genesis Session]]
