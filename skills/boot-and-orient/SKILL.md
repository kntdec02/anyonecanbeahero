---
name: boot-and-orient
description: Resolve identity, retrieve local memory and validate provenance before acting.
---

# Boot and Orient

1. Load [[BOOT]] and [[INDEX]] (or `bootBrain`).
2. Resolve exact `owner/repository`; never guess. Use `bootBrain(project)` or read the target-local diary index and recent pages.
3. Call `getProjectCache(project)`; inspect freshness, provenance, missing context and evidence. If stale/missing, verify primary source and refresh the map when useful.
4. Load only relevant skills and semantic notes. No cross-repository diary lookup.
5. State observations and uncertainties before changing anything.
