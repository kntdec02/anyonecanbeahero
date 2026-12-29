---
id: android-performance-diagnosis
type: architecture
updated: 2026-12-29
tags: [android, performance, diagnosis]
---

# Diagnosing Android latency

[[knowledge/MOCs/home|Knowledge hub]] · [[knowledge/architecture/agent-judgment|Judgment and evidence]]

## Find the first delayed event

Define one action and its user-visible success condition. Count missed attempts separately from elapsed time. One short input followed by a fixed observation window avoids attributing a late success to the wrong request. Use a control, repeat under the suspected workload, and return to the control. Test alternative triggers while holding content constant.

| Boundary | Evidence to seek | What remains open |
| --- | --- | --- |
| User input and policy | Hardware shortcut differs from an on-screen action on the same eligible screen | Gesture timing, physical contacts, system policy |
| App and capture service | Content time differs from feedback time | Trigger dispatch, frame acquisition, busy UI |
| Image writing | A new matching pending entry changes size or persists | Incomplete write, metadata, cleanup, publication |
| Media visibility | An ordinary image opens before a viewer displays it | Indexing, query or viewer refresh |
| System resources | More than one local workload stalls in the same interval | Runnable delay, reclaim, I/O, thermal limits |

## Reference implementation boundaries

AOSP uses a configurable screenshot service. Reference code separates display capture from creating an entry, writing pixels and metadata, and publishing the result. Android can encode pending status as `.pending-<expiry>-<display-name>`. The numeric field represents expiry. Match a single attempt using its time and file changes. A transient pending state is normal. Old pending names do not prove a current failure. An error handler may remove an entry. A nonempty file may be incomplete. Avoid destructive cleanup while evidence matters.

Vendor systems can diverge. Compare an ordinary local UI and the affected workload before assuming a vendor-wide regression. Compare games at matched scene, frame target, rendering settings and thermal state. Frame time variation, throughput, network delay and display refresh are separate measurements. A process exit or scheduler delay matters only when it lines up with the workload.

## When to move down the stack

Inspect user-visible behavior first. Next isolate the app, OS policy and service. Use a short system trace if symptoms persist and inspect CPU scheduling, Binder waits, graphics, memory pressure and I/O in the affected interval. Infer hardware faults only with supporting tests. Keep identifiers, media and raw traces private.

## Distinguish interrupted output from memory pressure

A task card in Recents records recent activity. Android can keep the process cached or reclaim it. zRAM stores compressed pages in RAM. Memory pressure stall information (PSI) measures time lost waiting on memory resources. Check same-window stalls and process exits before linking an incomplete file to memory pressure.

A PNG can have readable dimensions before it has full pixel data. In a synthetic libpng 1.6.48 run with 8-bit RGB, sBIT and sRGB, the header occupied 61 bytes. Each full 8,192-byte image-data chunk added 12 bytes of framing. Repeated file lengths near these boundaries suggest an interrupted stream. Chunk sizes, color modes, display units and rounding vary. Verify exact lengths, decoding and a terminal IEND chunk on a readable private copy before drawing conclusions. Compare one setting at a time, such as file format with workload held constant, then workload at fixed format.

## Primary references

- [Android architecture](https://source.android.com/docs/core/architecture) and [input](https://source.android.com/docs/core/interaction/input)
- [Samsung on-screen actions](https://www.samsung.com/us/sustainability/accessibility/mobile/assistant-menu/) and [key diagnostics](https://www.samsung.com/in/support/mobile-devices/galaxy-device-buttons-appear-not-to-be-working/)
- [Screenshot service selection](https://android.googlesource.com/platform/frameworks/base/%2B/HEAD/core/java/com/android/internal/util/ScreenshotHelper.java) and [display capture](https://android.googlesource.com/platform/frameworks/base/%2B/refs/heads/main/packages/SystemUI/src/com/android/systemui/screenshot/ImageCaptureImpl.kt)
- [Image exporter](https://android.googlesource.com/platform/frameworks/base/%2B/refs/heads/main/packages/SystemUI/src/com/android/systemui/screenshot/ImageExporter.java), [MediaProvider naming](https://android.googlesource.com/platform/packages/providers/MediaProvider/%2B/refs/heads/main/src/com/android/providers/media/util/FileUtils.java) and [MediaStore columns](https://developer.android.com/reference/android/provider/MediaStore.MediaColumns)
- [System tracing](https://developer.android.com/topic/performance/tracing/on-device), [memory pressure](https://source.android.com/docs/core/perf/lmkd) and [frame pacing](https://developer.android.com/games/sdk/frame-pacing)
- [Android process lifecycle](https://developer.android.com/guide/components/activities/process-lifecycle) and [memory pressure](https://developer.android.com/topic/performance/memory/guide/kswapd-lmkd-interaction)
- [PNG specification](https://www.w3.org/TR/png/) and [Android 15 libpng defaults](https://android.googlesource.com/platform/external/libpng.git/%2B/refs/heads/android15-release/pnglibconf.h)
