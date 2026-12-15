---
name: distill-diary
description: Promote recurring insights, architectural decisions, and bug post-mortems from episodic DIARY logs or raw/ notes into evergreen ObsiGraICM knowledge.
---

# Skill: Distill Diary into ObsiGraICM

## When to Use
- When a session uncovers a reusable architectural decision (ADR), a non-obvious bug post-mortem, or a repeated lesson across multiple diary entries.
- When processing uncompiled captures in `raw/`.

## Steps
1. **Select Candidates:**
   - Scan recent `diary/sessions/*.md` (*Candidate Knowledge Promotions* / *Errors*) and `raw/` files.
2. **Check Existing Graph First:**
   - Read `knowledge/MOCs/home.md` (and `graphify-out/GRAPH_REPORT.md` if present) to avoid creating duplicate notes—prefer updating an existing evergreen note.
3. **Create or Update Evergreen Note:**
   - Architectural decisions -> `knowledge/architecture/<slug>.md` (from `templates/adr.md`).
   - Bug lessons -> `knowledge/postmortems/<slug>.md` (from `knowledge/postmortems/_template.md`).
   - Keep notes concise, evergreen, and free of raw target-repo code dumps.
4. **Link Bidirectionally (Obsidian Graph):**
   - Link the new note from `knowledge/MOCs/home.md` (or a sub-MOC) and backlink the originating `[[diary/sessions/...]]` entry.
5. **Rebuild Index & Graph:**
   - Locally or via CI, run `node scripts/sync_brain.mjs --graphify` to validate `[[wikilinks]]` and refresh `graphify-out/`.
