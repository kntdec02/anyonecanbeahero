---
id: event-memory
type: concept
updated: 2026-12-30
tags: [simulation, memory, evaluation]
---

# Which event does an agent remember?

Separate the original change from the latest observation. Consider a warehouse where custody of a parcel changed on Monday. A clerk checked it again on Thursday. If the software stores both dates in one field, a later history can claim that custody changed on Thursday.

Keep a stable event ID for each change. Store the last inspection separately. A history entry that explains a decision should reference the event used at decision time, so later updates cannot change the explanation.

## Two tests

1. Check attribution. Replay the log through each decision. Verify that its source event exists, precedes it, involves the same entities and actually records the cited change. Include a later inspection that leaves custody unchanged, then a transfer that changes it again.
2. Check influence. Hold the current state and random inputs fixed. Vary only the remembered fact in a case where the decision rule should respond. Compare the evaluated options and the action. A correct historical reference alone demonstrates attribution. The second test checks whether the agent used the memory.

Record the seed and model version for any failure. When the observer is intended to be passive, run the same case with different viewing schedules and compare the simulated events.

Related reading includes [[knowledge/architecture/agent-concept-map]] and [[knowledge/architecture/retrieval-evaluation]].
