---
id: audit-evidence-levels
type: lesson
updated: 2026-12-17
tags: [verification, gateway, audit]
---

# Gateway audit evidence levels

- Connector read/write proves connector access, not gateway credentials.
- Mocked GitHub tests prove tested handler behavior, not deployment.
- A public health response proves endpoint reachability/version, not authenticated access.
- Authenticated reads prove gateway-to-repository access; isolated writes and retrieval prove persistence. Use a designated test target, never disposable entries in the production append-only diary.
- Actions integration requires successful invocation from the actual configured client.
- Report the strongest observed evidence and the precise outstanding step. See [[BOOT]] and [[knowledge/architecture/two-tier-memory-model]].
