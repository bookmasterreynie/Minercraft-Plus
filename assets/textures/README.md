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

Edit atlas-backed PNGs under `assets/texture-export/atlas-source/`. The
`standalone/`, `data-textures/`, and `ui/` folders provide additional extracted
artwork; those categories are not automatically hot-swapped by the current
runtime atlas override loader.
