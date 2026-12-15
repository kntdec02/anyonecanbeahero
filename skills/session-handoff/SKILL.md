---
name: session-handoff
description: Close out a session by writing an episodic DIARY log, updating TIMELINE.md, updating project DIARY.md, and flagging knowledge promotions.
---

# Skill: Session Handoff (Episodic DIARY)

## When to Use
- Whenever a meaningful task finishes, hits a blocker, or wraps up for the day.

## Steps
1. **Summarize Facts Only:**
   - Gather: `date` (`YYYY-MM-DD`), `slug` (kebab-case), `project`, `outcome` (`Done`, `In Progress`, `Blocked`), `decisions`, and `open_loops`.
   - Cite only files, commands, and results actually observed in this session.
2. **Write the Session Entry:**
   - Create `diary/sessions/YYYY-MM-DD_<slug>.md` using `templates/session-log.md`.
   - Include `[[wikilinks]]` to any `knowledge/` notes or `projects/<slug>/MAP` touched.
3. **Update Timelines:**
   - Prepend a row to `diary/TIMELINE.md` (via `logDiary` Action, `node scripts/sync_brain.mjs`, or GitHub commit).
   - If the work belonged to a cached project, also append a row to `projects/<slug>/DIARY.md`.
4. **Fallback When Read-Only:**
   - If write Actions are unavailable in the current chat, output a fenced `SESSION_HANDOFF` block matching `templates/session-log.md` so the user can save and run `node scripts/sync_brain.mjs`.
