# anyonecanbeahero

> *any one can be a hero* — including any stateless AI chat session, once plugged into a living brain.

`anyonecanbeahero` is a portable, model-agnostic **AI Brain & Orchestration Repository** built for **ChatGPT Plus** (via Custom GPT Initial Prompt + Actions + Plugins/Connectors) and local coding agents (Antigravity, Claude Code, Codex, Gemini CLI).

It unifies:
- **Thought OS (`BOOT.md` + `AGENTS.md`):** State-first booting, progressive disclosure, `Orient -> Plan -> Execute -> Verify -> Log` discipline, and strict epistemic honesty.
- **ObsiGraICM (`knowledge/` + `INDEX.md` + `graphify-out/`):** Plain-Markdown Obsidian vault (`[[wikilinks]]`, MOCs), ICM layered context (`raw/` vs compiled `knowledge/`), and Graphify structural knowledge graphs—eliminating blind RAG.
- **DIARY (`diary/`):** Append-only chronological episodic memory (`diary/TIMELINE.md` + `diary/sessions/`) so every new AI session starts with an accurate timeline.
- **L1 Project Cache (`projects/`):** Lightweight structural maps (`MAP.md`) + per-project timelines (`DIARY.md`) for worked-on repos—without duplicating raw source code into the brain.
- **Skills (`skills/`):** Modular `SKILL.md` playbooks loaded on demand.
- **Actions Motor Cortex (`gateway/` + `integrations/chatgpt-actions/`):** Stateless HTTPS gateway + OpenAPI 3.1 schemas so ChatGPT Plus can both **read** and **commit** back to this repository.

## Quick Start

1. **Validate & sync locally (Node.js 20+):**
   ```bash
   node scripts/sync_brain.mjs
   ```
2. **Optional — Build a Graphify structural graph:**
   ```bash
   uv tool install graphifyy   # or: pipx install graphifyy
   node scripts/sync_brain.mjs --graphify
   ```
3. **Cache a worked-on repository (without copying its code):**
   ```bash
   node scripts/cache_repo.mjs --repo "D:/path/to/target-repo" --name "my-app"
   ```
4. **Connect ChatGPT Plus:**
   - Deploy `gateway/` (Cloudflare Worker or Vercel Serverless Function) with a Fine-grained GitHub PAT scoped to this repo (`kntdec02/anyonecanbeahero`).
   - Create a **Custom GPT** using [prompts/chatgpt-initial-prompt.md](prompts/chatgpt-initial-prompt.md) as **Instructions** and [integrations/chatgpt-actions/brain-gateway.openapi.yaml](integrations/chatgpt-actions/brain-gateway.openapi.yaml) as **Actions** (or use `github-direct.openapi.yaml` for zero-hosting direct GitHub API calls).
   - Enable any external **Plugins / Connectors** you want ChatGPT to use as hands in other realms.
5. **Open in Obsidian:** Open this folder as an Obsidian Vault to browse the live knowledge graph, backlinks, and timeline.
