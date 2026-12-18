---
id: chatgpt-mcp-gateway
type: architecture
updated: 2026-12-18
tags: [mcp, oauth, gateway, integration]
---

# ChatGPT MCP and REST gateway

## Decision
Keep the existing authenticated REST memory API and its repository-local security and write invariants. Add a Cloudflare Worker-only MCP adapter at /mcp that calls the same in-process core. ChatGPT custom apps use MCP; a REST endpoint with a static bearer key is not an MCP server. Use the same Worker, separate credentials, the Cloudflare OAuth provider and MCP SDK. The old REST key remains server-side; it is not sent to ChatGPT as an OAuth token.

The OAuth login is single-owner and restricted to documented ChatGPT callbacks, S256 PKCE, explicit consent and an independent high-entropy sign-in secret stored as a Worker secret. The OAuth KV namespace holds auth state, not Brain notes. Grants expire after seven days; each access token expires in one hour. Key changes invalidate existing tool access. No secrets belong in the repository.

## Verification boundary
Worker runtime tests use simulated GitHub and temporary KV, not production. Live REST boot, diary retrieval and isolated knowledge write were observed from the user's PowerShell and the temporary note was removed. The new MCP deployment and app discovery/authorization/tool calls still require live verification. Do not infer automatic boot on every chat from successful app registration: verify actual tool availability and invocation in a new chat.

## Operations
See [gateway deployment instructions](../../gateway/README.md). Test local OAuth and existing REST contracts before deploying, then check unauthorized MCP access and connect from ChatGPT. See [[knowledge/architecture/audit-evidence-levels]] and [[knowledge/architecture/two-tier-memory-model]].
