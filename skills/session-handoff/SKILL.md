---
name: session-handoff
description: Append one idempotent repository-local session entry and distill reusable knowledge.
---

# Session Handoff

1. Use exact active `owner/repository`; capture factual goal, outcome, observations, decisions, errors, open loops and sources. Avoid confidential data.
2. Call `logDiary` with stable date and slug. The gateway atomically updates page and index; the 21st entry starts the next page. Verify commit and page. Never mirror elsewhere.
3. If blocked, return a fenced `SESSION_HANDOFF` based on `templates/session-log.md` with exact repo and stable ID. Report blockers; do not claim the log was saved.
4. Distill only reusable, shareable insights into `knowledge/` with links. Refresh the local map when needed using provenance and expected SHA.
