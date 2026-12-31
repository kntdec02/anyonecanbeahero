---
id: runtime-evidence
type: lesson
updated: 2027-01-01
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

## Verify each link between catalogs

A precompilation list tells you which methods a build can prepare. It cannot tell you which branch calls a method, or whether a user can reach it. Agreement between text and binary copies checks the reader and the packaged values. Both copies can share the same source.

When counting usable configurations, report how many rows pass each lookup. Separate missing IDs, blank references, unresolved names and defined resources. Keep repeated group keys, count identical duplicates and flag conflicting destinations. Match by stable IDs where possible. A name that matches only after normalization is a candidate until another source confirms the relationship.

## Trace a visible symptom to its source

A short message can be shared by several features. Look up the complete wording in the observed language and keep every matching key, including repeated translations under different IDs. Check which panel owns the adjacent controls and which step was last observed. For nested controls, assign a label to its nearest owner so it cannot count as evidence for an outer control too.

A single matching key still leaves its callers unknown. When the wording or layout is missing, record the observed stopping point and leave the cause open. Keep untested later steps separate from failures.

## Check visible motion against the scene

Use two independent fixed features at similar depth to estimate common camera translation. Compare raw image motion with the motion left after subtracting that shift. Test camera motion alone and a camera that follows a moving subject exactly. Include a return to the starting point and retain peak displacement. Stop interpretation when the references diverge, the view changes or the subject cannot be followed. Even agreement cannot identify a hidden command or prove why a subject paused.

For sampled video, keep requested time and decoded presentation time separately. A completed seek can leave a previous frame visible. Check the presentation callback against the requested interval before measuring pixels and verify the whole path against a separate recording with known positions.

## Separate a direct call from a working feature

In an event-driven app, map at least three kinds of connection separately. A caller can invoke a method, a component can hold a reference to another component, and a framework can schedule work after a state change. A manager may only enable a component. Its callbacks can then run without any direct call from the manager. A visible call can also sit behind a condition that no ordinary input satisfies.

Follow deferred work into the generated continuation. Record who admitted the action, who can stop it, which identity survives the delay and who decides what happens next. A reused object can begin a new life. A new object can inherit a slot. Record the session, slot and lifetime separately before attributing a delayed result.

When building a functional hierarchy, assign one primary location per type and preserve the other relationships as links. Count compiler helpers separately from user-facing systems. Check a new traversal against known call sites and per-method coverage, then label that comparison as static agreement. Use [[knowledge/architecture/audit-evidence-levels]] to distinguish that result from an observed run.

## Check how timers interact with frames

A periodic callback may run a second test against the frame number. Count the callbacks that pass both checks. For example, if a callback runs every six frames and accepts only multiples of five, one in five calls can do work. If both intervals are five frames, the starting frame can make every call pass or every call fail.

A cooldown that schedules its next deadline from the actual firing frame accumulates delays whenever the frame arrives late. Replay the same inputs with several steady frame rates and with uneven frame spacing. Measure the visible effect, the state change and the cleanup separately. Compare those predictions with a device trace before attributing a symptom to the timer.

## Check which state transitions are reachable

Compare what a producer can write with what a consumer requires. Two flags may be mutually exclusive. If an exit requires both at once, enumerate the normal outputs, then supply the otherwise impossible pair as a control. Start the next test before entry and follow the state through a fresh miss, an empty input and a delayed callback. Record which values were retained, which actions were requested and which effects followed.

Test the same event on both sides of a transition. A value written during one callback may be replaced before the next consumer reads it. Record the value at the point of use and keep synthetic schedules separate from observed timing.

## Measure progress independently of planning

A periodic review can hide a stall if each review restarts the timeout for the same unfinished task. Preserve the timestamp of the last measurable improvement across equivalent requests. Count cumulative progress so that a slow, steady advance is visible. Distinguish waiting for a response, deliberate pauses and a failed attempt. Test with a frozen output, slow progress and a rejected request. Vary the review interval across the timeout boundary. A retry request still needs a separate check for successful recovery.

A separate lifetime limit can also cut short a healthy task. First wait for a known operation to succeed so that asynchronous startup cannot distort the clock. Then compare a short task, a steadily advancing task that crosses the old deadline, and a task that stalls just beyond it. Record both time since issue and time since the last measured gain. Test the hard limit with deliberately slow progress and interrupt a long task to make sure it still yields. On resumption, replay the old completion against the same destination and check that the new task continues.

## Run successful work past the capacity limit

A table can fill up even when every request succeeds. When the same records track temporary cooldowns and persistent failure counts, send more distinct successful requests than the table can hold. Space them far enough apart for earlier cooldowns to expire. Follow with a new request of a different kind to detect interference between features.

Repeat with a burst that should fill every slot. Check just before and at the first expiry. Keep one real failure across a later success, and keep one completed action waiting for its release acknowledgment. Reclaiming a temporary record must preserve the retry budget and leave the action owner in control until release. Compare the same inputs before and after, then check actual execution separately from the decision.

## Compare behavior across CPU architectures

Record the same logical fields in a fixed byte order on both builds. Include each decision time, its operation identity and an explicit value for no action. Raw structs may contain padding and local addresses. Check the calling convention separately from the decision trace, then alter one expected decision and verify that the checker locates it.

To isolate delayed callbacks, give the same actor the same task twice. Replay the first task’s results during each stage of the second task. Confirm that new results still work and that removing the operation identity check breaks the test. Emulator agreement covers supplied events only. A separate observation must establish how the real producer identifies their origin.

## Check which information influenced a decision

Run paired scenarios with identical observations and random seeds. Change only a fact the decision maker cannot observe. Expect the same actions until a new observation distinguishes the scenarios. Then expose that difference in only one run and verify that the response is allowed to change. Include an alternative where an old observation expires without replacement. For actions that require physical readiness, compare the commanded state with independently observed feedback before authorizing the next step.

See [[knowledge/architecture/audit-evidence-levels]] and [[knowledge/architecture/agent-judgment]].
