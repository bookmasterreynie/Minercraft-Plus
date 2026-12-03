# Minercraft full visual-asset exporter and PNG atlas pipeline

Minercraft keeps its existing **16×64 atlas of 16×16 tiles** for efficient
rendering. The full exporter captures more than the atlas: non-atlas tile
canvases, live `THREE.CanvasTexture` sources, initialized `THREE.DataTexture`
pixel arrays, generated GUI artwork, cached block/item inventory icons, and
static app icons. There is no JavaScript build step or runtime package dependency.

This is a comprehensive snapshot of artwork available in the running game,
not a guarantee that every possible runtime state exists at once. The manifest
records skipped assets. One-off effects, world-generated signs, multiplayer
name tags, custom banner patterns, and other player-generated art are included
only after the game has created them and while their source is still available.

## 1. Export all currently available artwork

1. Start Minercraft over HTTP and wait for the title screen.
2. Press `F12` in Firefox and open **Console**.
3. Run:

   ```js
   await exportMinercraftTextureSource()
   ```

4. Wait for the **Texture export is ready** panel to appear in the bottom-right of the game.
5. Click **Download texture ZIP** in that panel. The exporter deliberately uses a visible link instead of an automatic background download because Firefox may block downloads started after asynchronous work.
6. Save `minercraft-full-texture-export.zip` (usually in your Downloads folder).

The exporter prepares finite lazy artwork before it takes the snapshot:
all painting designs, registered mob model skins, player and first-person
skins, End sky artwork, static impact/blood effect textures, and unpatterned
banner bases. It also calls the game's `iconURL()` for every registered block
and item ID, exports the full `GUI` art cache, collects the current contents
of `TILE_CANVAS`, tracked canvas-backed Three.js textures, initialized data
textures, any extra data-URI images currently in the document, and the app icons.
The export result printed in the Console includes counts for each category
and the number of icons that failed to prewarm.

For the broadest snapshot, create a world and trigger any *world-specific*
artwork you want included (for example, signs, banners, End-dimension sky
artwork, multiplayer name tags, or effects) before running the exporter.
Those dynamic or player-generated assets only exist after the relevant feature
has created them. Run the exporter again after visiting/triggering them.

## 2. Extract the ZIP into the project

Install the Python image dependency:

```powershell
py -m pip install -r tools\texture-pipeline\requirements.txt
```

Extract the browser ZIP into a folder inside the project:

```powershell
py tools\texture-pipeline\minercraft_texture_pipeline.py extract-export --archive minercraft-full-texture-export.zip --out assets\texture-export
```

The result is organized by asset type:

```text
assets/texture-export/
├── atlas-source/
│   ├── texture-atlas.png
│   ├── texture-slots.json
│   ├── blocks/
│   ├── items/
│   └── particles/
├── standalone/
│   ├── tiles/
│   │   └── entities/       # Includes mob_* tile canvases not in the atlas
│   └── canvas-textures/
│       ├── entities/
│       ├── environment/
│       ├── effects/
│       ├── decorations/
│       └── ui/
├── data-textures/
├── ui/
│   ├── embedded-images/
│   ├── gui-canvases/
│   └── app-icons/
├── manifest.json
└── README.txt
```

`manifest.json` lists every exported path, size, category, and source script
location, and it records assets that could not be exported.

## 3. Edit and rebuild the atlas-backed textures

The `atlas-source/` folder contains every tile currently assigned to a stable
`TEX` atlas slot. Edit its PNGs in Aseprite, LibreSprite, GIMP, Paint.NET, or
another image editor. Keep atlas tiles at **16×16 pixels**, preserve alpha,
and keep filenames unchanged.

Build a sparse override atlas:

```powershell
py tools\texture-pipeline\minercraft_texture_pipeline.py build --source assets\texture-export\atlas-source --out assets\generated
```

The command creates:

- `assets/generated/texture-atlas.png` — a sparse 256×1024 PNG atlas patch.
- `assets/generated/texture-manifest.json` — texture names and stable atlas slots.

Refresh/restart the game. The existing runtime loader applies matching atlas
PNG replacements before GPU materials and block lookup tables are created.
Missing textures keep their procedural fallback.

To resize accidentally mis-sized atlas tiles with nearest-neighbour scaling:

```powershell
py tools\texture-pipeline\minercraft_texture_pipeline.py build --source assets\texture-export\atlas-source --out assets\generated --resize-nearest
```

## 4. What can be edited/replaced today?

- `atlas-source/`: loaded automatically from `texture-atlas.png` at startup.
  The runtime validates each exported name and slot against the current `TEX`
  registry before copying a tile into the live atlas. The individual PNG tiles
  remain the editable source files; run the `build` command after editing them
  to create a compact `assets/generated/` patch.
- `standalone/tiles/`: non-atlas named tiles (including the `mob_*` tiles) are
  loaded automatically into their matching `TILE_CANVAS` sources.
- `standalone/canvas-textures/`: mob/player skins, paintings, sky art, weather
  sprites, banners, and effect canvases are prewarmed and replaced at startup.
  The loader matches their source callsite, dimensions, and export registry name.
- `data-textures/`: initialized CPU-backed Three.js data textures are decoded
  back into the original channel layout and uploaded before the first frame.
- `ui/`: exported GUI data images replace the corresponding GUI lookups, all
  cached inventory icons replace their `ICONS` cache entries, and the exported
  GUI doll canvas is copied into its live canvas. App icons are referenced by
  the page and web-app manifest.

All exported folders are optional. A missing, stale, or mismatched asset keeps
its procedural/runtime fallback. If `assets/generated/texture-manifest.json`
exists, that compact atlas patch is applied after the full export and therefore
wins over the base exported atlas.

The exporter intentionally skips empty GPU render targets and WebGL
framebuffer contents: those are runtime rendering buffers rather than source
art. Data textures with initialized CPU-side pixel data are converted to PNG.
The Python extraction command preserves PNG, JPEG, WebP, GIF, SVG, AVIF, and
BMP images found in the export archive.

## 5. Notes

- PNGs are source assets; the browser still uploads one atlas for atlas-backed
  rendering instead of hundreds of individual block textures.
- `texture-slots.json` is specific to this game version. Re-export after
  changing the texture builders or updating upstream code.
- The ZIP uses stored entries because PNG files are already compressed; this
  avoids another CPU-heavy compression pass in the browser.
- `assets/generated/` is build output. Keep `atlas-source/` PNGs and the slot
  map under version control if you want reproducible texture packs.
