---
name: boot-and-orient
description: Mandatory startup sequence for any AI session entering anyonecanbeahero. Establishes timeline, active project cache, and relevant ObsiGraICM context before acting.
---

# Skill: Boot and Orient

## When to Use
- At the start of every new conversation or agent run.
- Whenever switching to a different project/repository mid-session.

## Steps
1. **Load Brain OS & Router:**
   - Read `BOOT.md` (cognitive rules) and `INDEX.md` (master routing map).
   - If using Brain Gateway Actions, call `bootBrain` in one step (returns `BOOT.md`, `INDEX.md`, and recent `diary/TIMELINE.md`).
2. **Establish Episodic Timeline:**
   - Read the top 10–15 rows of `diary/TIMELINE.md`.
   - Open the latest 1–2 `diary/sessions/*.md` files only if their `open_loops` intersect the user's request.
3. **Check L1 Project Cache (if working on a repo):**
   - Check `INDEX.md` -> *Active Project Caches* for `projects/<slug>/MAP.md` and `projects/<slug>/DIARY.md` (or `.ai-cache/MAP.md` inside the target repo).
   - If none exists yet and the task requires deep codebase navigation, propose or run `skills/cache-project/SKILL.md`.
4. **Pull Only Triggered Knowledge & Skills:**
   - Open `knowledge/MOCs/home.md` or `graphify-out/GRAPH_REPORT.md` (if present) to find linked architecture notes/postmortems.
   - Load only the `skills/*/SKILL.md` needed for the task.
5. **Confirm Orientation Briefly:**
   - Ground your next step in observed timeline/cache facts—never guess unverified state.
