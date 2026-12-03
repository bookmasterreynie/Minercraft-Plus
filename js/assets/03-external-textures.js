"use strict";

/*
 * External PNG texture-pack loader.
 *
 * The game still uses its original 16x64 atlas and stable TEX indexes. Python
 * packs edited PNG source tiles into a sparse atlas patch plus a manifest.
 * This loader applies only entries whose texture names and indexes still match
 * the running game, keeping procedural artwork as the fallback.
 */
async function loadExternalTextureOverrides() {
  const manifestPath = "assets/generated/texture-manifest.json";
  const response = await fetch(manifestPath, { cache: "no-cache" });

  // A missing manifest is the normal default state for a fresh checkout.
  if (response.status === 404) return 0;
  if (!response.ok) {
    throw new Error(`Could not load ${manifestPath} (${response.status})`);
  }

  const manifest = await response.json();
  const tileSize = Number(manifest.tileSize);
  const columns = Number(manifest.columns);
  const rows = Number(manifest.rows);
  if (tileSize !== 16 || columns !== 16 || rows !== ATLAS_ROWS) {
    throw new Error(`Texture pack layout mismatch: expected 16x${ATLAS_ROWS} tiles of 16px`);
  }
  if (!Array.isArray(manifest.tiles)) {
    throw new Error("Texture manifest is missing its tiles array");
  }
  if (manifest.tiles.length === 0) return 0;

  const atlasURL = new URL(
    manifest.atlas || "assets/generated/texture-atlas.png",
    new URL(manifestPath, document.baseURI)
  );
  if (atlasURL.origin !== location.origin) {
    throw new Error("Texture atlas must be served from the same origin as the game");
  }

  const atlasImage = new Image();
  const imageReady = new Promise((resolve, reject) => {
    atlasImage.onload = resolve;
    atlasImage.onerror = () => reject(new Error("Could not load the generated texture atlas PNG"));
  });
  atlasImage.src = atlasURL.href;
  if (typeof atlasImage.decode === "function") {
    try {
      await atlasImage.decode();
    } catch {
      await imageReady;
    }
  } else {
    await imageReady;
  }

  const expectedWidth = columns * tileSize;
  const expectedHeight = rows * tileSize;
  if (atlasImage.width !== expectedWidth || atlasImage.height !== expectedHeight) {
    throw new Error(
      `Generated texture atlas is ${atlasImage.width}x${atlasImage.height}; expected ${expectedWidth}x${expectedHeight}`
    );
  }

  const seenNames = new Set();
  const seenIndexes = new Set();
  let applied = 0;
  let skipped = 0;

  for (const entry of manifest.tiles) {
    const name = typeof entry?.name === "string" ? entry.name : "";
    const index = Number(entry?.index);
    if (!name || !Number.isInteger(index) || index < 0 || index >= columns * rows) {
      skipped++;
      console.warn("Minercraft: skipped malformed texture manifest entry", entry);
      continue;
    }
    if (seenNames.has(name) || seenIndexes.has(index)) {
      skipped++;
      console.warn("Minercraft: skipped duplicate texture manifest entry", entry);
      continue;
    }
    seenNames.add(name);
    seenIndexes.add(index);

    // A future code version may reassign a texture slot. Never put an old
    // texture into another block's slot; leave its procedural art untouched.
    if (TEX[name] !== index || !TILE_CANVAS[name]) {
      skipped++;
      console.warn(`Minercraft: skipped stale texture override '${name}' (slot ${index})`);
      continue;
    }

    const sx = (index % columns) * tileSize;
    const sy = Math.floor(index / columns) * tileSize;
    const tileCanvas = TILE_CANVAS[name];
    const tileContext = tileCanvas.getContext("2d");
    tileContext.clearRect(0, 0, tileSize, tileSize);
    tileContext.drawImage(atlasImage, sx, sy, tileSize, tileSize, 0, 0, tileSize, tileSize);

    atlasCtx.clearRect(sx, sy, tileSize, tileSize);
    atlasCtx.drawImage(tileCanvas, sx, sy);
    applied++;
  }

  if (applied) {
    console.info(`Minercraft: loaded ${applied} external PNG texture override(s).`);
  }
  if (skipped) {
    console.warn(`Minercraft: skipped ${skipped} invalid or outdated texture override(s).`);
  }
  return applied;
}
