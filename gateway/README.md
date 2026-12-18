# Brain Gateway v2

Stateless GitHub-backed REST memory API plus an optional Cloudflare MCP/OAuth adapter; Node 22.19+ for the gateway tests. REST is also available on Vercel. The Brain is public; keep confidential data out of it.

## Configuration
- `GATEWAY_API_KEY`: random bearer secret.
- `GITHUB_TOKEN`: fine-grained token with Contents read/write for the Brain and only explicitly authorized targets.
- `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`: optional Brain override (defaults to kntdec02/anyonecanbeahero/main).
- `BRAIN_ALLOWED_REPOS`: comma-separated exact owner/repo list. Deny all others; external projects use default branch.

## Routes
- `GET /boot?project=owner/repo`: Brain OS and active repo diary, no other project history.
- `GET /tree`, `GET /note`: Brain by default; external `project` accesses only `.ai-cache/`.
- `POST /diary`: explicit project, stable date/slug, title/outcome/goal/what_happened; optional decisions, errors, open_loops, context_loaded, promotions. Atomic append/index; changed duplicate ID returns 409.
- `GET /cache?project=owner/repo`: map, map SHA, provenance, local diary, freshness and missing context.
- `POST /cache`: project, map_content, source_commit, evidence_paths, expected_sha (null on create).
- `POST /knowledge`: Brain-only path, content, expected_sha; raw captures immutable.
- `GET /health`: public health only.

Writes use non-forced Git ref updates. Conflicts surface (diary append retries up to three attempts). A stale map is not verified context. Keep tokens out of repository files and logs.

## Deployment
Run `npm ci` and `npm test`. On Cloudflare configure the secrets and allowlist and run `npx wrangler deploy`. On Vercel configure equivalent environment variables and deploy `gateway/`. Import v2 OpenAPI schema and replace the placeholder server URL. v1 clients must update payloads; no fallback to global diaries.

## Connect ChatGPT using MCP (Cloudflare only)

This adds the MCP adapter to the existing Worker, not a new gateway or Brain. The existing GitHub and REST secrets stay unchanged. These commands assume the current deployment and GitHub permissions already work.

### 1. Prepare in PowerShell

From the local repository's gateway folder:

```powershell
git pull origin main
node --version
npm ci
npm test
```

Use Node 22.19+ (or a newer supported release). Stop if tests fail; expect 7 passing tests. They simulate GitHub and OAuth KV locally, so they do not prove live operation.

### 2. One-time OAuth KV and sign-in key

Use a local Wrangler config to keep account-specific resource IDs out of Git. For the first setup only:

```powershell
Copy-Item wrangler.toml wrangler.local.toml
npx wrangler@4.176.0 kv namespace create OAUTH_KV --binding OAUTH_KV --update-config --config wrangler.local.toml
```

The CLI must report a namespace bound as OAUTH_KV. If prompted to update the config, approve it. Verify the local config contains that binding. Reuse it for subsequent deployments, do not recreate the namespace. If an existing local config is present, preserve its binding and merge tracked changes rather than overwriting it.

Generate a separate high-entropy sign-in key and store it in your password manager. Do not send it in a chat or save it in source:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
npx wrangler@4.176.0 secret put MCP_OWNER_KEY --config wrangler.local.toml
```

Enter the generated key when Wrangler prompts for the secret. Do not enter GITHUB_TOKEN or GATEWAY_API_KEY. The sign-in key is only for the Brain OAuth page; the app receives short-lived scoped OAuth tokens.

### 3. Deploy the same Worker

```powershell
npx wrangler@4.176.0 deploy --config wrangler.local.toml --keep-vars
```

Expect the existing Worker URL and a new version ID. Verify a public /health returns ok, unauthorized /boot returns 401, /mcp returns 401 with a resource_metadata challenge. The existing bearer-authenticated REST /boot should continue working.

### 4. Connect ChatGPT

In ChatGPT open Settings → Apps → Advanced settings / Developer mode (if offered) → Create app. Set Name to Brain OS, the MCP server URL to `https://anyonecanbeahero-brain-gateway.kntdec02.workers.dev/mcp`, and Authentication to OAuth. Leave optional client ID/secret empty for discovery/registration. Review permissions and continue. On the Worker-hosted Brain sign-in page, enter the separate MCP_OWNER_KEY and approve only a connection you initiated. Check that all seven tools are discovered.

In a new chat, select the Brain app if needed, call bootBrain, read a known note, and exercise a separately authorized isolated knowledge write/read with cleanup. Record the exact live results and distinguish this from app availability or automatic boot claims. The authorization grant lasts seven days; reconnect after expiry. If the app cannot discover or connect, capture the redacted error, not any token.

OAuth is intentionally limited to ChatGPT callbacks and the configured Worker origin. Other clients require a deliberate authorization configuration change. The new MCP routes are unavailable until OAUTH_KV and MCP_OWNER_KEY are configured; REST continues unchanged.
