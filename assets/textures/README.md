# Texture source folders

The complete visual-asset exporter is documented in
`tools/texture-pipeline/README.md`.

Run Minercraft, wait for the title screen, and enter this in Firefox DevTools
Console:

```js
await exportMinercraftTextureSource()
```

The exporter creates a visible **Download texture ZIP** link in the bottom-right
of the game. Click it to save `minercraft-full-texture-export.zip`. It includes the complete
current atlas, non-atlas tiles, live canvas/data textures, lazily generated
character/painting/effect art, the GUI art cache, all registered block/item
inventory icons, and app icons. World-specific assets must be created in-game
before export. Extract it into the project with:

```powershell
py tools\texture-pipeline\minercraft_texture_pipeline.py extract-export --archive minercraft-full-texture-export.zip --out assets\texture-export
```

Edit atlas-backed PNGs under `assets/texture-export/atlas-source/` and run the
Python `build` command to make a compact override pack. The runtime also loads
compatible non-atlas tiles, mob/player CanvasTextures, initialized DataTextures,
GUI images, and cached item icons directly from the extracted export at startup.
If a texture is missing or incompatible, the game's procedural/runtime fallback
remains active.
