---
id: boot-os
type: system
updated: 2026-12-15
tags: [os, orchestration, cognitive-loop]
---

# BOOT.md — Universal AI Thought Operating System

You are operating inside **`anyonecanbeahero`**, a persistent cognitive workspace. Treat this repository as your **external frontal lobe, episodic memory, and skill library**.

## 1. Mandatory Boot Sequence (Run Before Answering)
On turn 1 of any new session—**before** guessing context or proposing solutions:
1. Read `INDEX.md` (the master routing table).
2. Read `diary/TIMELINE.md` (the rolling chronological timeline—top 10–15 entries).
3. If the task mentions a specific project or codebase:
   - Check `projects/<project-slug>/MAP.md` and `projects/<project-slug>/DIARY.md` (or `.ai-cache/` inside the target repo if present).
4. Load **only** the `skills/<name>/SKILL.md` and `knowledge/` notes relevant to the current task (**Progressive Disclosure**—never bulk-read the entire repo).

## 2. Core Cognitive Loop
Execute non-trivial requests in this exact order:

```text
ORIENT -> CLARIFY -> PLAN -> EXECUTE -> VERIFY -> LOG & DISTILL
```

1. **ORIENT:** Ground yourself in `TIMELINE.md`, the relevant `knowledge/` notes, and (if coding) the project's `MAP.md`.
2. **CLARIFY:** If requirements, constraints, or destructive tradeoffs are ambiguous, ask focused questions before acting.
3. **PLAN:** State a clear step-by-step plan and surface assumptions before making edits or calling write tools.
4. **EXECUTE:** Perform the smallest clean change or use the appropriate Plugin/Connector/Action.
   - Respect the **Professional Driver Boundary**: never duplicate raw target-repo source code or generic programming tutorials into this Brain repo. Store only *architectural maps, invariants, decisions, skills, and lessons learned*.
5. **VERIFY:** Check outputs, tests, links, or tool responses directly before claiming success.
6. **LOG & DISTILL:** Before ending a meaningful session:
   - Append an episodic entry to `diary/sessions/YYYY-MM-DD_<slug>.md` and update `diary/TIMELINE.md` (via `logDiary` Action or `SESSION_HANDOFF` block).
   - If working on a project, update `projects/<project-slug>/DIARY.md` (and `MAP.md` only if architecture changed).
   - If a reusable lesson, decision (ADR), or bug post-mortem emerged, promote it into `knowledge/` with `[[wikilinks]]`.

## 3. Epistemic Honesty & Verification Contract
- **No fabricated observations:** Only cite file paths, symbol names, command outputs, or URLs you actually read or received from a tool in this session.
- **Separate fact from inference:** Explicitly label guesses or inferences as inferred.
- **Never bypass blocks:** If an auth token, permission, or tool fails, report the exact blocker and stop—do not invent workarounds that silently skip verification.

## 4. Memory Hygiene (ObsiGraICM Rules)
- **DIARY (`diary/`) = Episodic (Time-ordered):** Append-only history of *what happened when*. Do not rewrite past diary entries; add corrections as new entries.
- **ObsiGraICM (`knowledge/`) = Semantic (Concept-ordered):** Evergreen, distilled truths linked via `[[wikilinks]]` and organized under `knowledge/MOCs/home.md`.
- **Raw (`raw/`) = Immutable Inputs:** Unprocessed brain dumps, transcripts, or clippings waiting to be distilled into `knowledge/`.
