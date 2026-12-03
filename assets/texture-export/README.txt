Minercraft full visual asset export
===================================

atlas-source/ contains every current atlas tile as an individual PNG, the full atlas PNG, and the version-specific texture-slots.json.
Use the existing Python build command against atlas-source/ (after extracting this ZIP into assets/texture-export/) to rebuild atlas overrides.

standalone/ contains named non-atlas tile canvases and canvases used by THREE.CanvasTexture.
data-textures/ contains initialized THREE.DataTexture CPU pixel arrays converted to PNG. Empty render targets are intentionally omitted.
ui/ contains the GUI art cache, all prewarmed block/item inventory icons, extra data-URI DOM images, GUI canvases, and the app's static icon PNGs.
manifest.json lists file paths, image sizes, texture categories, source script locations, and omissions.

Important: standalone/ and data-textures/ are exported as editable source/reference artwork. The current runtime PNG override loader only applies named atlas-source tiles. Standalone runtime replacement requires a separate mapping/integration step.

For best coverage, export after the title screen appears. Open a world and trigger any lazy world-specific features you want to capture (paintings, signs, banners, multiplayer avatars, etc.), then export again.
