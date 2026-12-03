# Generated texture atlas

This folder is intentionally empty in a fresh checkout. After editing
atlas-backed PNG tiles under `assets/texture-export/atlas-source/`, run:

```powershell
py tools\texture-pipeline\minercraft_texture_pipeline.py build --source assets\texture-export\atlas-source --out assets\generated
```

It writes:

- `texture-atlas.png` — a sparse 256x1024 atlas patch using the game's current
  texture slot positions.
- `texture-manifest.json` — texture names and slot indexes validated by the
  runtime PNG override loader.

The runtime loader only hot-swaps named atlas tiles. Standalone canvas and
DataTexture assets are currently exported for editing/reference, but need a
separate runtime mapping before the game can replace them from PNG files.
Without a valid manifest, Minercraft uses its original procedural textures.
