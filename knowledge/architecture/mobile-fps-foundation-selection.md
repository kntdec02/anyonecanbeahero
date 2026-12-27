---
id: mobile-fps-foundation-selection
type: architecture
updated: 2026-12-27
tags: [game-development, mobile, fps, architecture, open-source, vertical-slice]
---

# Selecting an open-source mobile FPS foundation

## Reusable decision framework

Evaluate an existing playable foundation before assembling independent plugins. Separate the engine, simulation, presentation/input, game rules, bots, maps, and asset licenses. For a mobile FPS vertical slice, first prove offline play, predictable movement and aiming, weapon feedback, simple team-round rules, frame pacing, and device support. Extend to multiplayer only after the offline loop is verified.

## Candidate evidence observed 2026-12-27

- [IONFALL](https://github.com/Lunavael-Studios/IONFALL): MIT-licensed Godot project with explicit sim/net/modes/bots/presentation separation, data-driven balance, GUT tests and CI workflow. The GitHub release API returned v0.9.8 (2026-12-12) with ARM64 APK (159,811,578 bytes). Its documented Android minimum is 10; project uses Godot 4.7.2 Mobile renderer. Third-party content has separate asset manifests. Published release and source structure observed; runtime/build/device performance not tested. Strong candidate for a new original game, not yet a confirmed production foundation.
- [AssaultCube](https://github.com/assaultcube/AC): lightweight classic arcade-tactical FPS with bots, team survivor/deathmatch and map editing. Official [acmobile branch](https://github.com/assaultcube/AC/tree/acmobile) verified at a2fa75e0297d449a45ea0ed8eed7583512d25f43 (2021-12-22) with source/android directory. Official Android download is currently unavailable; modern build compatibility not proven. Source is zlib-like, but the full game package and individual media have separate [licensing terms](https://assault.cubers.net/docs/license.html). Use only appropriately licensed code and independent assets; not upstream servers with altered clients.
- [OpenArena Android modernization](https://github.com/PlayFDroid/openarena-android): GPLv2 game/engine and separately licensed Android wrapper. GitHub release API returned v0.8.8.45 (2026-11-02), 36,152,873-byte APK; game data is downloaded separately. Strong native-port comparison point; arena mechanics need significant retuning.
- [Kenney Starter Kit FPS](https://github.com/KenneyNL/Starter-Kit-FPS): lightweight Godot starter, MIT code and CC0 content, controller, weapons and enemies; advanced bots, mobile controls and match rules are separate work.
- [Jeh3no weapon system](https://github.com/Jeh3no/Godot-simple-FPS-weapon-system): MIT modular resource-based weapons, recoil, reload and switching. Useful reference rather than a second competing weapon runtime.
- [TrenchBroom](https://github.com/TrenchBroom/TrenchBroom) + [FuncGodot](https://github.com/func-godot/func_godot_plugin): brush-based original level construction and import into Godot 4; FuncGodot is not a BSP compiler and does not automatically implement runtime visibility optimization.

## Verification gate

Run independently on the target Android device before committing to a base. Measure cold launch, crash/stability, input response, frame-time consistency, memory, thermals, offline bot play, battery and final package size. Compare a single original graybox map and equivalent gameplay settings, rather than comparing unrelated polished maps. License audit each dependency and asset. Record pinned commits and actual build/test/device results in the selected target repository.

See [[knowledge/architecture/audit-evidence-levels]] and [[knowledge/MOCs/home]].
