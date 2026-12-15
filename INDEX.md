---
id: master-index
type: router
updated: 2026-12-15
tags: [icm, index, router]
---

# INDEX.md — Brain Routing Table

> **Progressive Disclosure Rule:** Read this map first, then open *only* the files needed for the active task.

## 1. Core Layers
| Path | Layer | Purpose |
| :--- | :--- | :--- |
| [[BOOT]] | Thought OS | Mandatory boot protocol, cognitive loop, honesty rules |
| [[diary/TIMELINE]] | Episodic Memory | Reverse-chronological master timeline across all sessions |
| [[knowledge/MOCs/home]] | Semantic Hub | Root Obsidian Map of Content linking concepts & ADRs |
| `projects/<slug>/` | L1 Project Cache | Lightweight `MAP.md` + `DIARY.md` per worked-on repo (no raw code!) |
| `raw/` | ICM Raw Layer | Unprocessed captures/notes before distillation into `knowledge/` |
| `graphify-out/` | Graphify Layer | Auto-generated structural graph & `GRAPH_REPORT.md` (when built) |

## 2. Skills Index (Load on Trigger)
| Skill | File | When to Load |
| :--- | :--- | :--- |
| **Boot & Orient** | [[skills/boot-and-orient/SKILL\|boot-and-orient]] | Start of any new session or when switching projects |
| **Research & Plan** | [[skills/research-plan/SKILL\|research-plan]] | Non-trivial tasks requiring exploration, design, or multi-step changes |
| **Session Handoff** | [[skills/session-handoff/SKILL\|session-handoff]] | End of any meaningful session—writes `diary/` & updates `TIMELINE.md` |
| **Distill Diary** | [[skills/distill-diary/SKILL\|distill-diary]] | Promoting recurring diary lessons/decisions into `knowledge/` + Graphify |
| **Cache Project** | [[skills/cache-project/SKILL\|cache-project]] | Initializing or refreshing an L1 navigation cache (`MAP.md`) for a target repo |

## 3. Knowledge Hubs (ObsiGraICM)
- [[knowledge/MOCs/home|Home MOC]] — Top-level concept index
- [[knowledge/architecture/two-tier-memory-model|Two-Tier Memory Model (L1 Cache vs L2 Brain)]] — Core ADR explaining why we separate episodic DIARY, semantic ObsiGraICM, and L1 target-repo caches

## 4. Active Project Caches (`L1`)
- [[projects/_template/MAP|_template]] — Template for onboarding a new target repository
<!-- SYNC:PROJECTS_START -->
- *No active project caches yet — run `node scripts/cache_repo.mjs` to add one.*
<!-- SYNC:PROJECTS_END -->
