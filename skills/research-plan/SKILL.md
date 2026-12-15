---
name: research-plan
description: Antigravity-style Plan -> Execute -> Verify loop for non-trivial engineering, architecture, or research tasks.
---

# Skill: Research and Plan

## When to Use
- Any multi-step implementation, architectural design, debugging of non-obvious issues, or cross-repo change.

## Steps
1. **Locate Before Reading:**
   - Use search (`rg`, GitHub search, or `projects/<slug>/MAP.md`) to pinpoint exact files/symbols instead of reading whole codebases.
2. **Clarify Ambiguities Early:**
   - Before making destructive or high-impact changes, list open assumptions or design choices and confirm with the user.
3. **Write a Concrete Plan:**
   - Break work into small, ordered steps with explicit verification criteria (commands, tests, or manual checks).
4. **Execute Incrementally:**
   - Keep changes minimal, modular, and free of duplicated logic.
   - Do not modify unrelated files or comments.
5. **Verify Directly:**
   - Run relevant tests/linters/checks after your *final* edit.
   - Only report observed outputs as verified; never extrapolate skipped or partial runs.
6. **Trigger Session Handoff:**
   - When complete or paused, follow `skills/session-handoff/SKILL.md`.
