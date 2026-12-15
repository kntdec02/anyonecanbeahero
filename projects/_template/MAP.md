---
id: project-template-map
type: project-cache
project: _template
repo_url: https://github.com/OWNER/REPO
source_commit: ""
updated: 2026-12-15
tags: [project-cache, l1-map]
---

# L1 Navigation Cache: `<project-name>`

> **Rule:** Keep this file under ~250 lines. Store **entry points, module boundaries, invariants, and commands**—NEVER duplicate raw source code.

## 1. Identity & Commands
- **Repository:** `<repo_url>`
- **Stack:** `<languages / frameworks>`
- **Run / Test / Build:** `<exact verified commands>`

## 2. Structural Map (Where Things Live)
| Area / Module | Entry Path | Responsibility |
| :--- | :--- | :--- |
| `<core>` | `<src/...>` | `<what it owns>` |

## 3. Architectural Invariants & Gotchas
- `<Invariant or non-obvious constraint>`

## 4. Graphify Summary (Optional)
- If `graphify` was run on the target repo, paste the top community hubs / bridge nodes here (or link `.ai-cache/GRAPH_REPORT.md`).

## 5. Related Brain Notes
- Local diary: `.ai-cache/diary/index.json`
- [[knowledge/MOCs/home|Home MOC]]
