---
id: editable-geometry
type: architecture
updated: 2026-12-30
tags: [geometry, modeling, agents, mcp]
---

# Editable parts and evaluated geometry

An agent can describe a mechanical prop with named part records. A deterministic builder generates the triangles. A second representation makes sense when the editor must operate on arbitrary faces or edges. Blender uses compact mesh data and a connectivity-aware BMesh for different operations.

## Design rules

- Preserve units, axes, stable part IDs and reference points. Generate geometry from these records. A triangle index can change when tessellation changes.
- For a first prop, use profile extrusion, repetition, simple edge treatment and attachment rules. Limit the allowed profile shapes to what the triangulator handles correctly.
- Validate each proposed change against the current revision. Build the candidate separately and keep the last valid model if it fails. Offer inspection, a bounded edit, preview, undo and export.
- Keep the editable recipe with the exported geometry. A delivery mesh usually cannot recover the construction rules.

## Test a change

Choose a dimension with dependents. Check that the support retains its base position, each dependent still meets its anchor and unrelated pieces keep their coordinates and materials. Reopen the exported scene in another tool and compare units and bounds. A closed surface check for individual shells does not establish that the assembly is one printable solid.

A protocol test verifies tool invocation. An agent benchmark measures independent design decisions. Device testing measures responsiveness. Report these separately. See [[knowledge/architecture/audit-evidence-levels]] and [[knowledge/architecture/chatgpt-mcp-gateway]].

## Round-trip checks for editable avatars

Keep the character's persistent shape separate from transient expression tracks. Set a nonzero identity weight, export a disposable instance and load the file in a fresh process. Trigger a blink, measure the intended target and verify the identity channel during playback. An expression name alone does not establish a working animation. Compare the stored weight, the runtime value and an independent measurement of the deformed mesh. For a linear width morph with aligned extrema, a weight of 0.42 between 180 and 198 mm gives 187.56 mm.

For procedural parts, test a fixed root and a moving tip. Count triangles after conversion. Check repeated guide curves and scalp clearance separately. Passing a geometry budget cannot establish visual quality or frame time. See [[knowledge/architecture/audit-evidence-levels]] and the [VRM expression specification](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/expressions.md).

## References

- [Blender mesh data](https://developer.blender.org/docs/features/objects/mesh/mesh/) and [BMesh](https://docs.blender.org/api/current/bmesh.html)
- [Blender modifiers](https://docs.blender.org/manual/en/latest/modeling/modifiers/introduction.html)
- [Godot runtime file handling](https://docs.godotengine.org/en/stable/tutorials/io/runtime_file_loading_and_saving.html)
- [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
