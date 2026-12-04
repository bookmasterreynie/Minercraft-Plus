# Minercraft project structure

This project is still a static website: there is no compile step, package manager,
or runtime dependency beyond the existing Three.js CDN script. The refactor
separates source files so each part is easier to find and edit without changing
the runtime architecture.

## Where to make changes

| Task | File or folder |
| --- | --- |
| Page structure / HUD / menus | `index.html` |
| Visual layout, colors, spacing, responsive UI | `styles/main.css` |
| Core settings, helpers, block and item registries | `js/00-foundation.js` |
| Procedural block texture atlas | `js/assets/01-procedural-textures.js` |
| Hand-drawn item icons and art helpers | `js/assets/02-item-art.js` |
| Terrain generation and terrain worker | `js/worldgen.js` |
| World/chunk storage and core meshing | `js/01-world-core.js` |
| Renderer, materials, scene and streaming | `js/02-rendering-streaming.js` |
| Player controls, movement and interaction | `js/03-player-interaction.js` |
| Saves, persistence and world systems | `js/04-world-systems.js` |
| Menus, HUD and GUI | `js/05-interface.js` |
| Simulation, mobs, entities, audio and game loop | `js/06-simulation-entities.js` |
| World content and builders | `js/07-world-content.js` |
| Larger feature expansions | `js/08-feature-expansions.js` |
| Engine improvements and accessibility | `js/09-engine-accessibility.js` |
| Startup and multiplayer | `js/10-boot-multiplayer.js` |
| Canvas/DataTexture tracking, full visual exporter, and runtime full-export loader | `js/devtools/canvas-texture-registry.js`, `js/devtools/texture-export.js`, `js/assets/04-full-visual-textures.js` |
| Install icons and sound files | `assets/icons/`, `assets/sounds/` |

## Script loading contract

`index.html` loads every local JavaScript file with `defer`, in dependency order.
The `canvas-texture-registry.js` developer utility must load immediately after
Three.js and before the game scripts so it can observe CanvasTexture and
DataTexture construction. The exporter itself loads last, after every builder
has been declared. Keep that order intact. These are classic scripts, not ES modules: top-level
`const`, `let`, and function declarations share the page's global lexical
environment. Later files also wrap or extend functions from earlier files.
That shared-scope design is why simply adding `type="module"` or `async` would
break references and initialization order. A later script's top-level `const` /
`let` is not initialized while an earlier script is executing, and a function
from a later script cannot be wrapped until that script has loaded. In particular,
multiplayer message-handler extensions are collected at the bottom of
`js/10-boot-multiplayer.js`, after the base host/client handlers are declared.
Keep new cross-file wrappers there (or in a later, explicitly ordered script),
not at top level in an earlier feature file. This also applies to multiplayer-only
functions such as `attackPlayer`: calls inside event handlers are fine, but an
earlier file must not try to wrap the function while it is still undefined. Keep
its spectator-mode guard in the base implementation in `10-boot-multiplayer.js`.

When adding a feature that needs code loaded before startup, create a new
numbered file under `js/` and insert its `defer` tag before
`js/10-boot-multiplayer.js`. Update the expected script list in
`tests/quality-regression.cjs` at the same time. Keep declarations unique across
all loaded files; the regression test parses the combined scripts to catch
collisions. For a narrowly related change, extending its existing file may be
simpler than adding another script.

## Asset editing

- UI styling belongs in `styles/main.css`; the HTML should mostly contain
  semantic structure, IDs used by the game, and a small amount of necessary
  inline layout for values that are generated dynamically.
- Existing block textures are drawn procedurally at 16×16 in
  `js/assets/01-procedural-textures.js` and packed into the runtime atlas.
- Item sprites are drawn with the small art helpers in
  `js/assets/02-item-art.js`. Reuse `artTile` for new item art so outlines and
  scaling stay consistent with the current style.
- App icons live in `assets/icons/`. Optional sound files and their filename
  manifest live in `assets/sounds/`; the game retains synthesized Web Audio as
  a fallback when a sound file is missing or cannot load.
- To export the currently available visual assets, wait for the title screen
  and run `await exportMinercraftTextureSource()` in the browser console. The
  exporter includes atlas tiles, non-atlas tile canvases, live canvas/data
  textures, lazily generated character/painting/effect art, the GUI cache, and
  prewarmed block/item inventory icons. World-generated art must be created
  in-game before export; inspect the archive's `manifest.json` for omissions.
  See `tools/texture-pipeline/README.md` for extraction instructions.
- Put new standalone images, audio, or other fetched files under `assets/` and
  use paths relative to the site root. Remember GitHub Pages and local hosting
  are case-sensitive.

## World generation

`js/worldgen.js` is deliberately separate and self-contained. When loaded by
the page it exposes `window.MinerCraftWorldgen`; the same source is loaded by
terrain Web Workers, where it handles `init` and `gen` messages. It must not
refer to `document`, DOM elements, the renderer, or other page-only state. Put
new worker-safe utility functions in this file and expose page-callable helpers
through `MinerCraftWorldgen`.

## Save and content compatibility

Block IDs are stored in world saves. Never reorder, rename, or reuse an
existing block ID; append new IDs in the allowed range and keep the registry
rules in `CLAUDE.md` intact. Item IDs also have reserved ranges. Terrain
algorithms are versioned and deterministic: preserve existing generator
outputs for existing generator versions, and add a new version when a terrain
change should affect new worlds. Changes to generation do not retroactively
rewrite chunks already saved in existing worlds.

## Gameplay update (world generator 16 / save metadata v24)

The `js/11-world-improvements.js` runtime extension adds water-sensitive Endermen,
four temporal Tesseract slices, persistent prison-camp sentries, original
procedural jukebox discs, tamed-wolf collars and sit poses, an Elder Dragon
arrival sequence, and an expanded Juggernaut model. The Singularity routes the
player into the Tesseract dimension; its four W-slices have distinct palettes,
structures, chronogates, and gravity behavior. The Tesseract phase is persisted
with the world metadata and its chunk keys are phase-specific.

World generator version 16 adds large Overworld structures (mountain keeps,
sky bridges, prison camps, watchtowers, ruined towers, and shrines) and Nether
structures (bastions, huts, watchtowers, soul forges, piglin prisons, and
fortresses). As with all versioned terrain generation, previously generated
chunks are preserved; explore new terrain or create a new world to encounter
the expanded structures. Music discs use appended item IDs 1072–1075; the
existing block and item IDs are not renumbered.

## Local development and checks

Serve the directory over HTTP (rather than opening `index.html` as a `file://`
URL), for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. The project has no build step. Run the
regression suite after changing scripts, content IDs, sounds, or worldgen:

```sh
node tests/quality-regression.cjs
node tests/texture-pipeline-regression.cjs
node tests/full-export-smoke.cjs
```

The suites check script order and syntax, stable IDs, asset integrity, pinned
deterministic terrain outputs, the PNG texture loader/build pipeline, and the
full browser ZIP export (including non-atlas canvas and data textures). Update it intentionally when adding a
script or extending the block/item registries. When static runtime files change,
update the cache name in `sw.js` so offline users do not combine stale files
with a newer entrypoint.


### Meshing workers

The mesh worker is assembled from the mesher section in `js/01-world-core.js`. Because the application uses external script files, that source is fetched directly; do not read `document.scripts[…].textContent` (it is empty for external scripts). The synchronous mesher remains the fallback while the worker source loads or if workers are unavailable.


## Editable PNG texture workflow

The renderer continues to use the original 16-column by 64-row atlas of
16x16-pixel tiles. `js/assets/01-procedural-textures.js` and the later texture
builders remain the authoritative fallback art and stable texture-slot
registry. `js/assets/04-full-visual-textures.js` loads the extracted
`assets/texture-export/` collection: it validates and applies the exported atlas,
loads non-atlas tile canvases, prewarms and replaces tracked CanvasTextures,
restores initialized DataTextures, and updates GUI/item image caches. The
optional `js/assets/03-external-textures.js` generated atlas patch is applied
after the full export so compact user edits take precedence.

To export editable source artwork, start the game, wait for the title screen,
and run `await exportMinercraftTextureSource()` in the browser console. When
export completes, click the visible **Download texture ZIP** link in the
bottom-right panel. A visible click is used because browsers may block a
programmatic download triggered after asynchronous work. The ZIP contains:

- every named `TILE_CANVAS` image, including non-atlas `mob_*` canvases;
- every currently live canvas source used by `THREE.CanvasTexture` (including
  the finite painting set and mob/player model skins prewarmed by the exporter);
- initialized CPU-backed `THREE.DataTexture` maps converted to PNG;
- embedded UI data images currently present in the page and app icon PNGs;
- a JSON inventory with dimensions, categories, source script locations, and
  omissions.

Unpack it with `extract-export` as described in
`tools/texture-pipeline/README.md`. Edit atlas-backed images under
`atlas-source/` and run the existing Python build command to create
`assets/generated/texture-atlas.png` and `texture-manifest.json`. The full-export runtime loader applies compatible atlas tiles, standalone
entity tiles, tracked canvas-backed textures (including mob/player skins),
initialized DataTextures, GUI images, and item-icon cache entries at startup.
If an entry is absent or has incompatible dimensions, the procedural asset
remains active. To edit atlas-backed PNGs, run the Python build command to
produce a compact `assets/generated/` patch; it is applied after the full export
and therefore takes precedence. Standalone canvas, DataTexture, GUI, and icon
PNGs are loaded directly from `assets/texture-export/` on the next page load.
The Python tool uses Pillow only at development time; the browser runtime has
no new package dependency.


## v33 runtime reliability additions

`js/16-v33-reliability-fixes.js` repairs the gameplay HUD structure/visibility, calls the Fourfold Realm scenery mount from the render path, and gates The Last Horizon on the actual End-to-Overworld exit-portal transition. `js/01-world-core.js` reports worker readiness/failures with dimension and generator metadata and uses a single terrain worker for Outer Realm generation to reduce cache duplication.

## v33 transition and runtime diagnostics

Dimension transitions that supply a saved player coordinate bypass the regular spawn-settling callback. The End-to-Outer-Realm route therefore uses the v2 generator's landing terrace coordinate directly, and the Outer-Realm return route uses the saved End-side gateway position. `window.MINERCRAFT_V33.diagnostics()` reports HUD slot count/visibility, realm generator and statue mount state, the Last Horizon exit flags, and terrain worker state/error details for field diagnosis.
