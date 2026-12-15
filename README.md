# anyonecanbeahero

Portable cognitive OS, ObsiGraICM semantic memory and skills for ChatGPT and coding agents. Read [BOOT.md](BOOT.md) and [INDEX.md](INDEX.md) first.

## Memory architecture v2

Each worked-on repository is the sole home of its episodic history and navigation cache:

    .ai-cache/
      MAP.md
      MAP.meta.json
      diary/
        index.json
        0001.md
        0002.md

Every diary page has at most 20 logs, stable IDs deduplicate retries, and page/index updates are committed together. No project diary mirrors or raw code dumps in the Brain. The Brain contains its own diary plus distilled knowledge, skills and templates. Source fingerprints exclude `.ai-cache/` so a diary commit does not stale its cache. Evidence paths and commit SHAs are verified; semantic claims still require inspection.

## Setup

- Node 22+: `node scripts/sync_brain.mjs --check` and `cd gateway && npm test`.
- Local map: `node scripts/cache_repo.mjs --repo /path/to/target` (review before committing; `--replace` is explicit).
- Deploy [gateway](gateway/README.md) with `GATEWAY_API_KEY`, narrowly scoped `GITHUB_TOKEN`, and `BRAIN_ALLOWED_REPOS=owner/repo,owner/other-repo`. Brain itself is allowed by default.
- Import [v2 Actions schema](integrations/chatgpt-actions/brain-gateway.openapi.yaml), then copy [initial instructions](prompts/chatgpt-initial-prompt.md) into your Custom GPT or ChatGPT settings.
- Legacy history: Brain Genesis has been moved to its own local diary. For other old sessions see [migration instructions](scripts/migrate-diary.md); never delete originals before verifying target writes.

This repository is public. Do not commit secrets, personal data or confidential project material. Choose private target repos for confidential diaries. Open the Brain in Obsidian for semantic links; project histories stay in their own repositories.
