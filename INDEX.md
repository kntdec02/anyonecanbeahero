# INDEX.md — Brain routing table

Load only relevant files after [[BOOT]].

| Layer | Location |
| --- | --- |
| Thought OS | [[BOOT]] |
| Repository-local episodic memory | Active repository `.ai-cache/diary/index.json` and numbered pages (Brain's own pointer: [[diary/TIMELINE]]) |
| Semantic hub | [[knowledge/MOCs/home]] |
| L1 navigation cache | Active repository `.ai-cache/MAP.md` and `.ai-cache/MAP.meta.json`; [[projects/_template/MAP|map template]] |
| Raw captures | `raw/` (immutable) |
| Graphify | `graphify-out/` if built |

## Skills
- [[skills/boot-and-orient/SKILL|Boot and Orient]]
- [[skills/research-plan/SKILL|Research and Plan]]
- [[skills/session-handoff/SKILL|Session Handoff]]
- [[skills/distill-diary/SKILL|Distill Diary]]
- [[skills/cache-project/SKILL|Cache Project]]

## Architecture
- [[knowledge/architecture/two-tier-memory-model|Two-tier memory model]]

Project identity is always the exact GitHub `owner/repository`, never a guessed slug. The gateway allowlist is configuration, not a central diary or map mirror.
