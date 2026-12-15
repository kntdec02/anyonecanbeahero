---
name: cache-project
description: Build or refresh a lightweight L1 Navigation Cache (MAP.md + DIARY.md) for a target repository without duplicating raw source code into the Brain.
---

# Skill: Cache Project (L1 Navigation Cache)

## When to Use
- Onboarding a new worked-on repository that you expect to revisit across sessions.
- Refreshing `MAP.md` after major architectural refactors in a target repository.

## Rules (Professional Driver Boundary)
- **NEVER** copy full source files, dependencies, or generic language tutorials into `projects/<slug>/`.
- Keep `MAP.md` under ~250 lines: **entry points, module boundaries, invariants, build/test commands, and Graphify hubs only**.

## Steps
1. **Generate Locally (Preferred):**
   - Run:
     ```bash
     node scripts/cache_repo.mjs --repo "D:/path/to/target-repo" --name "<slug>"
     ```
   - Add `--with-graphify` if `graphifyy` is installed to embed top structural clusters, or `--local-cache` to also mirror `.ai-cache/MAP.md` inside a repo you own.
2. **Or Create/Update via ChatGPT Actions:**
   - Read the target repo via your GitHub/code Plugin -> inspect only directory tree, `package.json`/`pyproject.toml`, and key entry points.
   - Call `upsertProjectCache` with a concise `MAP.md` following `projects/_template/MAP.md`.
3. **Register in `INDEX.md`:**
   - Ensure `projects/<slug>/MAP.md` is listed under *Active Project Caches* (automatic when running `node scripts/sync_brain.mjs`).
