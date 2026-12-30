---
id: runtime-evidence
type: lesson
updated: 2026-12-30
tags: [verification, testing, dependencies]
---

# Checking whether a feature can run locally

A feature can work locally after a connected setup and still fail on a fresh offline start. Define the starting conditions and one observable result before ranking implementation options.

## What each check establishes

| Evidence | Supported conclusion | Remaining question |
| --- | --- | --- |
| A feature name or menu item | The interface describes the feature. | Can this build reach it? |
| A configuration record resolves to a handler | The build declares how to launch it. | Is the handler invoked with valid state? |
| A matching resource is present in the shipped package | The expected bytes exist. | Can the runtime resolve and load them? |
| The client enters a new state | A transition occurred. | Does input produce the intended result? |
| A repeatable run from the specified starting state | The tested feature works under those conditions. | Which other modes and starting states still need their own tests? |

## Choose a comparison that can separate causes

List the resources and services that each candidate needs. Two failures that share a prerequisite leave that prerequisite as a common explanation. Prefer a comparison that exercises the same loader with a known local resource and a different dependency set. Confirm that the comparison itself can reach the loader.

Check how often known resources appear in an index before relying on a negative lookup. A partial index can establish presence while leaving absence unresolved. Verify important gaps against a direct listing or a matching package inventory.

See [[knowledge/architecture/audit-evidence-levels]] and [[knowledge/architecture/agent-judgment]].
