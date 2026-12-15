# Brain Gateway v2

Stateless, zero-dependency GitHub-backed memory API; Node 22+, Cloudflare Workers or Vercel. The Brain is public; keep confidential data out of it.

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
Run `npm test`. On Cloudflare configure the secrets and allowlist and run `npx wrangler deploy`. On Vercel configure equivalent environment variables and deploy `gateway/`. Import v2 OpenAPI schema and replace the placeholder server URL. v1 clients must update payloads; no fallback to global diaries.
