# Two-Tier Memory Model (L1 Cache vs L2 Brain)

## Decision — repository-local episodic memory (2026-12-16)

- **L2 Brain:** universal thought OS, procedural skills, distilled semantic notes and the Brain's own local diary. No raw target code or external repository session mirrors.
- **L1 target repository:** `.ai-cache/MAP.md` and `.ai-cache/MAP.meta.json` provide navigation and source provenance. `.ai-cache/diary/index.json` and `0001.md`, `0002.md`, … are the canonical episodic record. Each page has up to 20 entries. Stable IDs deduplicate retries; changed payloads conflict, corrections use new IDs.
- **Provenance:** exact repository, commit SHA, verified evidence paths, fingerprint of tracked paths/modes/blob or submodule SHAs excluding `.ai-cache/`, and map content digest. Freshness does not establish semantic truth.
- **Writes:** branch-head snapshot, atomic Git tree/commit, non-forced ref update. Never silently overwrite concurrent work. Restrict external access to an exact allowlist and memory paths.
- **Privacy:** the Brain is public; do not log secrets, personal data or confidential project details. Promote only reusable, shareable knowledge.

## Rationale
Episodic history belongs with the system it describes; the Brain retains transferable knowledge rather than duplicated project history. This avoids identity collisions and stale mirrors while preserving the professional driver boundary.

## Related
- [[skills/distill-diary/SKILL|Distill Diary]]
- [[knowledge/MOCs/home|Home MOC]]
- [[.ai-cache/diary/0001|Brain architecture diary]]
