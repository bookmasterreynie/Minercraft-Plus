# Minercraft v30 — Bow, Art, and Terrain Worker Fixes

## Fixed: terrain worker startup

- Made `js/worldgen.js` self-contained by defining its own bounded `clamp` helper instead of relying on a main-thread global.
- Kept the worker's explicit `ready` handshake and structured `worker-error` messages.
- Added `tests/terrain-worker-regression.cjs`, which runs world generation in an isolated worker-like VM with no `window`, `document`, or page-level helpers, then initializes and generates a full 16×16×128 chunk.
- Updated the quality regression's worker handshake assertion to expect the `ready` message followed by the generated `chunk` message.

## Bow draw animation

- Rebuilt the held bow as a multi-segment bow rig with visible limbs, string, nocked arrow, arrowhead, and fletching.
- The rig now updates before the held-item scene renders.
- Draw animation follows the current right-mouse charge state, shows the arrow immediately while charging, and uses a more visible string pull and limb flex.
- Replaced the fired arrow's stretched prism with a shaft, pointed metal head, collar, and crossed fletching planes.

## Food and enchanted-book artwork

- Added dedicated 96×96, per-item illustrated inventory icons for all 30 foods.
- Added leather-bound enchanted-book icons with distinct embossed symbols and high-resolution front-cover textures for all 14 enchantments.
- Kept the original 16×16 atlas art and atlas UV layout intact for compatibility with the block renderer and existing texture overrides.
- Improved dropped food models with distinct silhouettes, garnish/detail geometry, and per-food material palettes; upgraded enchanted books with layered pages, covers, spine, gold corners, and clasp.

## Cache

- Bumped the service-worker cache key to `minercraft-v30` so the browser replaces older cached scripts and assets.

## Verification

The following checks pass:

- `node tests/quality-regression.cjs`
- `node tests/texture-pipeline-regression.cjs`
- `node tests/full-export-smoke.cjs`
- `node tests/full-visual-runtime-smoke.cjs`
- `node tests/life-rails-food-art-regression.cjs`
- `node tests/terrain-worker-regression.cjs`
- `node --check` for every JavaScript source and test file

The full export still contains 1,792 files, and the runtime smoke test verifies all 772 atlas tiles, 52 standalone tiles, 105 canvas textures, 2 data textures, and 854 GUI/item images load with zero skips.

A hands-on browser playtest was not available in this environment; the bow animation and visual changes should still be checked in the deployed browser build.
