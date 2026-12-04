# Minercraft Plus — v28 Deep Dark, Redstone, and Commands Update

## Main-menu feature selector

The title screen now has a Feature Select panel. The toggles are saved with local settings and are applied when a new world is created:

- Fallout / Atomic Age
- Deep Dark & Warden
- Expanded Redstone

A world stores its own feature flags, so changing the menu defaults does not silently switch features in an existing save. Existing saved worlds are migrated to generator 17 for newly generated chunks; chunks that have already been generated are not rewritten.

## Deep Dark and Warden

- Generator 17 adds deterministic underground Ancient City structures when Deep Dark is enabled.
- Sculk sensors receive nearby player movement and block-change vibrations and emit a temporary redstone pulse.
- Sculk shriekers accumulate warnings; after four warnings they attempt to awaken a Warden.
- The Warden is a high-health, slow hostile mob with melee and sonic attacks.
- Sculk catalysts can spread nearby sculk after a mob dies.

This is an original approximation of the Deep Dark gameplay loop, not a complete Java Edition simulation. Vibration occlusion, every vanilla event type, and all Warden sensory rules are not replicated.

## Redstone additions

The update adds these blocks to the existing redstone network:

- Comparator: reads rear signal strength and container fullness, with side-signal comparison.
- Observer: emits a short pulse when the block directly in front of it changes.
- Dropper: dispenses one inventory item on a rising redstone edge.
- Daylight detector: outputs a day/night-based signal, reduced by rain and thunder.
- Sculk sensor and shrieker: provide timed signal pulses.
- Tripwire hook: currently acts as a proximity trigger for the local player.

The existing wire, lever, button, pressure plate, repeater, torch, lamp, piston, dispenser, hopper, TNT, and redstone-block systems remain in place. The expanded system is a functional subset, not full one-to-one parity with Java 1.21.1. In particular, tripwire-hook support does not yet include a placeable tripwire wire block, and the update does not add every later-version component such as the copper bulb and crafter. The current block-ID registry is capped at 1,024 because of the project's separate item-ID namespace; extending it requires a deliberate registry/save-format migration rather than assigning overlapping IDs.

## Commands

The original commands remain available. Added/expanded commands include:

- `/setblock`, `/fill`, `/clone`, `/clear`
- `/summon`, `/effect`, `/xp` and `/experience`
- `/gamerule` for `doDaylightCycle`, `doMobSpawning`, and `keepInventory` (query a rule by omitting its value)
- `/locate <structure>` and `/locate biome <biome>`
- `/teleport`, `/setworldspawn`, `/execute as @s|at @s run ...`
- `/say`, `/me`, `/particle`, `/enchant`, `/damage`, `/playsound`, `/title`

Bulk block commands are limited to 4,096 blocks and validate loaded source/destination areas before changing the world. `execute` only supports the local player selector `@s`; command syntax and selector behavior are not a complete Java 1.21.1 command dispatcher.

## Vehicle request

No flyable F-16 fighter simulation is included. A future vehicle addition would need to be a clearly fictional, noncombat arcade aircraft rather than a realistic fighter simulation.

## Verification

- All JavaScript files pass `node --check`.
- `tests/quality-regression.cjs` passes, including new checks for generator 17, Deep Dark feature gating, Warden wiring, commands, and redstone registration.
- `tests/texture-pipeline-regression.cjs` passes.
- `tests/full-export-smoke.cjs` passes.
- `tests/full-visual-runtime-smoke.cjs` passes: all 1,792 exported assets are loaded with zero skipped entries.

A hands-on browser playtest was not completed for this build; these are automated regression and runtime-smoke checks.
