---
name: cache-project
description: Create and verify a lightweight navigation cache in its own repository.
---

# Cache Project

Use exact `owner/repository` and observed commit. Read necessary entry points, manifests and module boundaries. Keep map below 250 lines; no raw code.

- Gateway: `getProjectCache` returns `map_sha` and provenance. Supply `project`, `map_content`, `source_commit`, `evidence_paths`, and `expected_sha` (null for create) to `upsertProjectCache`. The gateway compares the source fingerprint and verifies evidence paths. Conflict means re-read; do not force.
- Local: `node scripts/cache_repo.mjs --repo /path/to/target` creates a map and metadata based on tracked HEAD. It will not overwrite a map unless `--replace` is supplied. Review before committing. Record only verified commands/invariants.
- Freshness is a structural check, not semantic proof. No central mirror or diary initialization.
