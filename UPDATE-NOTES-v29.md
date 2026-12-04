# Minercraft v29 — Life, Rails, Food & Art

This update builds on the v28 Deep Dark / Redstone / command baseline. It preserves the existing texture export collection and keeps new items in the available item ID range; it does not change stable block IDs or the existing generator version.

## New content and fixes

- Added 30 original food items, each with a procedural 16×16 texture, survival food value, recipe, and a 3D dropped-item visual. Added a **Food & Feasts** creative inventory category.
- Added ten additional potions: Haste, Leaping, Slow Falling, Water Breathing, Luck, Moonwalk, Confetti, Levitation, Heavy Gravity, and Echoes. Added brewing recipes and gameplay effects; Luck improves mob drops.
- Repaired Ghoststep so it can phase through one- or two-block-thick ordinary walls when there is safe landing space. Bedrock and portal blocks remain impassable.
- Added 14 enchanted-book choices: six conventional enchantments and eight original chaotic enchantments. Enchanted books can be created at an enchanting table and applied to compatible equipment.
- Added rideable minecarts, normal/powered/detector/activator rails, rail placement support, detector output, and saved cart state. Rail block IDs 1400–1403 were already reserved in v28 and remain unchanged.
- Added Mooshroom and Axolotl mobs with custom models, skins, spawn eggs, habitat spawns, and interactions.
- Improved villager trading and enchanting interfaces; explicitly sized and positioned the recipe-book side panel so it can render beside inventory/table screens.
- Improved enchanting-table, brewing-stand, mushroom, TNT, vine, arrow, and fire artwork; added animated fire atlas updates. Existing 3D block shapes for the enchanting table, brewing stand, and attached vines are retained.
- Added note-block pitch cycling and synthesized tones, including redstone rising-edge activation.
- Added seven original paintings using the existing multi-size painting system.
- Strongholds remain enabled in generator 18; deterministic placement, locate support, underground rooms, and portal-room frame generation are now covered by the new regression test.
- Improved the bow's first-person draw visual with a visible nocked arrow and replaced the projectile's rectangular default shape with a shaft, metal point, and fletching.

## Verification

- Existing quality regression, texture-pipeline regression, full exporter smoke test, and full visual-runtime smoke test pass.
- New `tests/life-rails-food-art-regression.cjs` checks 30 foods, ten potions, 14 enchantments, rails/minecarts, mob additions, UI and artwork hooks, Ghoststep repair, and deterministic generator-18 strongholds.
- Syntax checks pass for the game scripts.
- A hands-on browser gameplay session was not completed in this environment; please verify the new features in a fresh test world.

## Notes / scope

- Food dropped models use a small set of distinct 3D silhouettes with per-item textures, not 30 individually sculpted high-poly models.
- Minecart movement is a lightweight arcade rail-following implementation; it does not yet model every Java Edition minecart edge case.
- Strongholds generate only in newly generated chunks. Existing explored terrain is not rewritten.
- GitHub Pages must receive the complete project replacement to publish the new script and cache version.
