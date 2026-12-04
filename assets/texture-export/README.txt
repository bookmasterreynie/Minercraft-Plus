Minercraft full visual asset export
===================================

atlas-source/ contains every current atlas tile as an individual PNG, the full atlas PNG, and the version-specific texture-slots.json.
Use the existing Python build command against atlas-source/ (after extracting this ZIP into assets/texture-export/) to rebuild atlas overrides.

standalone/ contains named non-atlas tile canvases and canvases used by THREE.CanvasTexture.
data-textures/ contains initialized THREE.DataTexture CPU pixel arrays converted to PNG. Empty render targets are intentionally omitted.
ui/ contains the GUI art cache, all prewarmed block/item inventory icons, extra data-URI DOM images, GUI canvases, and the app's static icon PNGs.
manifest.json lists file paths, image sizes, texture categories, source script locations, and omissions.

Runtime: when this folder is present at assets/texture-export/, the game loads compatible atlas tiles, standalone tile canvases, tracked CanvasTextures, initialized DataTextures, GUI images, and inventory icons automatically at startup. Missing or mismatched entries retain the procedural fallback.
For individual atlas-source tile edits, run the Python build command to create a compact assets/generated patch; that patch takes precedence over the full-export atlas.

For best coverage, export after the title screen appears. Open a world and trigger any lazy world-specific features you want to capture (paintings, signs, banners, multiplayer avatars, etc.), then export again.
