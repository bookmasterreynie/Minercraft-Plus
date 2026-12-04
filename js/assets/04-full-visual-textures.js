"use strict";

/*
 * Full visual-export runtime loader.
 *
 * assets/texture-export/ is the direct output of the in-game visual exporter.
 * The loader applies its atlas, non-atlas tile canvases, tracked CanvasTextures,
 * initialized DataTextures, GUI images, and inventory icon cache entries.
 * Existing procedural assets remain the fallback whenever an export entry is
 * missing, incompatible, or cannot be decoded.
 */
const FULL_VISUAL_EXPORT_ROOT = "assets/texture-export/";

function fullVisualAssetURL(relativePath) {
  if (typeof relativePath !== "string" || !relativePath || relativePath.startsWith("/")) {
    throw new Error("Invalid visual asset path");
  }
  const parts = relativePath.split("/");
  if (parts.some(part => !part || part === "." || part === "..")) {
    throw new Error("Unsafe visual asset path");
  }
  if (!["atlas-source", "standalone", "data-textures", "ui"].includes(parts[0])) {
    throw new Error("Visual asset path is outside the export folders");
  }
  const root = new URL(FULL_VISUAL_EXPORT_ROOT, document.baseURI);
  const url = new URL(relativePath, root);
  if (url.origin !== location.origin || !url.pathname.startsWith(root.pathname)) {
    throw new Error("Visual assets must be loaded from the game's own export folder");
  }
  return url.href;
}

async function fetchFullVisualExportManifest() {
  const url = new URL("manifest.json", new URL(FULL_VISUAL_EXPORT_ROOT, document.baseURI));
  const response = await fetch(url.href, { cache: "no-cache" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load visual-export manifest (${response.status})`);
  const manifest = await response.json();
  if (manifest?.format !== "minercraft-full-visual-asset-export" || !Array.isArray(manifest.entries)) {
    throw new Error("The visual-export manifest is not a supported Minercraft export");
  }
  return manifest;
}

function loadFullVisualImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load visual asset: ${url}`));
    image.src = url;
    if (typeof image.decode === "function") {
      image.decode().then(() => resolve(image), () => {
        // Some browsers reject decode() for an image that still completes its
        // load event. The load/error listeners above remain authoritative.
      });
    }
  });
}

function copyFullVisualImageToCanvas(image, canvas, expectedWidth, expectedHeight) {
  if (!canvas || typeof canvas.getContext !== "function") return false;
  const width = Number(expectedWidth) || Number(canvas.width);
  const height = Number(expectedHeight) || Number(canvas.height);
  if (image.width !== width || image.height !== height || canvas.width !== width || canvas.height !== height) return false;
  const context = canvas.getContext("2d");
  if (!context) return false;
  context.clearRect(0, 0, width, height);
  context.imageSmoothingEnabled = false;
  context.drawImage(image, 0, 0);
  return true;
}

async function loadFullExportTileTextures(manifest) {
  const entries = manifest.entries.filter(entry => entry?.type === "named-tile");
  const atlasEntries = entries.filter(entry => entry.includedInAtlas === true);
  const standaloneEntries = entries.filter(entry => entry.includedInAtlas === false);
  let atlasApplied = 0;
  let standaloneApplied = 0;
  let skipped = 0;

  const atlasEntry = manifest.entries.find(entry => entry?.type === "atlas" && entry.path === "atlas-source/texture-atlas.png");
  if (atlasEntry && atlasEntries.length) {
    const image = await loadFullVisualImage(fullVisualAssetURL(atlasEntry.path));
    const layout = manifest.gameLayout || {};
    const tileSize = Number(layout.tileSize);
    const columns = Number(layout.atlasColumns);
    const rows = Number(layout.atlasRows);
    if (tileSize !== 16 || columns !== 16 || rows !== ATLAS_ROWS || image.width !== columns * tileSize || image.height !== rows * tileSize) {
      throw new Error("Full texture-export atlas does not match this game's 16x64 layout");
    }

    const appliedIndexes = new Set();
    for (const entry of atlasEntries) {
      const name = typeof entry.name === "string" ? entry.name : "";
      const index = Number(entry.atlasIndex);
      if (!name || !Number.isInteger(index) || index < 0 || index >= columns * rows || TEX[name] !== index || appliedIndexes.has(index)) {
        skipped++;
        continue;
      }
      const tileCanvas = TILE_CANVAS[name];
      if (!tileCanvas || tileCanvas.width !== tileSize || tileCanvas.height !== tileSize) {
        skipped++;
        continue;
      }
      const x = (index % columns) * tileSize;
      const y = Math.floor(index / columns) * tileSize;
      const tileContext = tileCanvas.getContext("2d");
      if (!tileContext) {
        skipped++;
        continue;
      }
      tileContext.clearRect(0, 0, tileSize, tileSize);
      tileContext.imageSmoothingEnabled = false;
      tileContext.drawImage(image, x, y, tileSize, tileSize, 0, 0, tileSize, tileSize);
      atlasCtx.clearRect(x, y, tileSize, tileSize);
      atlasCtx.drawImage(tileCanvas, x, y);
      appliedIndexes.add(index);
      atlasApplied++;
    }
  }

  const results = await Promise.allSettled(standaloneEntries.map(async entry => {
    const name = typeof entry.name === "string" ? entry.name : "";
    const canvas = name ? TILE_CANVAS[name] : null;
    if (!canvas || !entry.path) return false;
    const image = await loadFullVisualImage(fullVisualAssetURL(entry.path));
    return copyFullVisualImageToCanvas(image, canvas, Number(entry.width), Number(entry.height));
  }));
  for (const result of results) {
    if (result.status === "fulfilled" && result.value) standaloneApplied++;
    else skipped++;
  }

  if (atlasApplied || standaloneApplied || skipped) {
    console.info(`Minercraft: loaded ${atlasApplied} exported atlas tiles and ${standaloneApplied} standalone tile textures${skipped ? `; skipped ${skipped}` : ""}.`);
  }
  return { atlasApplied, standaloneApplied, skipped };
}

function prewarmFullExportTextureSources() {
  // Keep this sequence aligned with the exporter's prewarmStaticArt(). The
  // registry's legacy filenames use source-call ordinals, so deterministic
  // creation order lets older exports map to the correct runtime canvases.
  try {
    if (typeof ARTS !== "undefined" && typeof artCanvasFor === "function") {
      for (let i = 0; i < ARTS.length; i++) artCanvasFor(i);
    }
  } catch (error) {
    console.warn("Minercraft: some painting textures could not be prewarmed", error);
  }

  try {
    if (typeof MOB_SPECS !== "undefined" && typeof buildSkin === "function" && typeof skinCache !== "undefined") {
      for (const [kind, spec] of Object.entries(MOB_SPECS)) {
        const key = `mob:${kind}`;
        if (!skinCache[key]) buildSkin(key, spec);
      }
    }
    if (typeof playerSpec === "function" && typeof buildSkin === "function" && typeof skinCache !== "undefined" && !skinCache.player) {
      buildSkin("player", playerSpec());
    }
  } catch (error) {
    console.warn("Minercraft: some entity skin textures could not be prewarmed", error);
  }

  try {
    if (typeof buildArm === "function" && typeof skinCache !== "undefined" && !skinCache.fp_arm) buildArm();
    if (typeof buildEndSky === "function" && typeof sky !== "undefined" && !sky.endFx) {
      buildEndSky();
      if (sky.endFx) sky.endFx.visible = false;
      if (sky.endMotes?.pts) sky.endMotes.pts.visible = false;
    }
  } catch (error) {
    console.warn("Minercraft: some character or End-sky textures could not be prewarmed", error);
  }

  try {
    if (typeof fxInit === "function") fxInit();
    if (typeof cfInitBlood === "function") cfInitBlood();
  } catch (error) {
    console.warn("Minercraft: some effect textures could not be prewarmed", error);
  }

  try {
    if (typeof DYES !== "undefined" && typeof bannerCanvas === "function") {
      for (const key of Object.keys(DYES)) if (/^\d+$/.test(key)) bannerCanvas(Number(key), []);
    }
  } catch (error) {
    console.warn("Minercraft: some banner textures could not be prewarmed", error);
  }
}

function matchFullExportTrackedAsset(entry, records, type) {
  const candidates = records.filter(record => record.type === type && record.source === entry.source &&
    Number(record.width) === Number(entry.width) && Number(record.height) === Number(entry.height));
  if (!candidates.length) return null;
  const exact = candidates.find(record => record.name === entry.name);
  if (exact) return exact;

  // Names encode the registry's per-source ordinal. Use that ordinal directly
  // rather than counting only same-sized candidates: a source can emit skins
  // with different dimensions between two repeated calls.
  const ordinalMatch = String(entry.name || "").match(/-(\d{2,})-\d+x\d+$/);
  const ordinal = ordinalMatch ? Number(ordinalMatch[1]) : 1;
  return candidates.find(record => Number(record.ordinal) === ordinal) || null;
}

function fullExportDataPixels(image, texture) {
  const width = Number(texture.image?.width) | 0;
  const height = Number(texture.image?.height) | 0;
  if (!width || !height || image.width !== width || image.height !== height) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0);
  const rgba = context.getImageData(0, 0, width, height).data;
  const original = texture.image.data;
  if (!ArrayBuffer.isView(original)) return null;
  const channels = original.length / (width * height);
  if (!Number.isInteger(channels) || channels < 1 || channels > 4) return null;
  const values = new Array(width * height * channels);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const src = pixel * 4;
    const dst = pixel * channels;
    if (channels === 1) values[dst] = rgba[src];
    else if (channels === 2) { values[dst] = rgba[src]; values[dst + 1] = rgba[src + 3]; }
    else {
      values[dst] = rgba[src];
      values[dst + 1] = rgba[src + 1];
      values[dst + 2] = rgba[src + 2];
      if (channels === 4) values[dst + 3] = rgba[src + 3];
    }
  }
  const Constructor = original.constructor;
  const output = new Constructor(values.length);
  const isFloat = original instanceof Float32Array || original instanceof Float64Array;
  const is16Bit = original instanceof Uint16Array;
  for (let i = 0; i < values.length; i++) output[i] = isFloat ? values[i] / 255 : is16Bit ? values[i] * 257 : values[i];
  return output;
}

function setFullExportGuiPath(source, assetURL) {
  if (!source.startsWith("GUI.")) return false;
  const key = source.slice(4);
  if (key.startsWith("gui-ghost-")) {
    const part = key.slice("gui-ghost-".length);
    if (!GUI.ghost || !(part in GUI.ghost)) return false;
    GUI.ghost[part] = assetURL;
    return true;
  }
  if (key.startsWith("gui-")) {
    const property = key.slice(4);
    if (!(property in GUI)) return false;
    GUI[property] = assetURL;
    return true;
  }
  return false;
}

function refreshFullExportGuiCss() {
  if (typeof GUI === "undefined" || !GUI.btn) return;
  const style = document.createElement("style");
  style.dataset.minercraftExportUi = "true";
  style.textContent = `.btn{background-image:url("${GUI.btn}")} .btn:hover:not([disabled]){background-image:url("${GUI.btnH}")} .slider .knob{background-image:url("${GUI.btn}")}\n` +
    `#hotbar{background-image:url("${GUI.hotbar}")} #hotsel{background-image:url("${GUI.hotsel}")} #xpbar{background-image:url("${GUI.xpbg}")} #xpfill{background-image:url("${GUI.xpfill}")}`;
  document.head.appendChild(style);
}

async function loadFullExportStandaloneTextures(manifest) {
  if (!manifest) return { canvasTextures: 0, dataTextures: 0, uiImages: 0, skipped: 0 };
  const registry = window.__minercraftAssetRegistry;
  const records = registry?.list?.() || [];
  const canvasEntries = manifest.entries.filter(entry => entry?.type === "canvas-texture");
  const dataEntries = manifest.entries.filter(entry => entry?.type === "data-texture");
  const uiEntries = manifest.entries.filter(entry => entry?.type === "embedded-ui-image");
  const guiCanvasEntries = manifest.entries.filter(entry => entry?.type === "gui-canvas");
  let canvasTextures = 0;
  let dataTextures = 0;
  let uiImages = 0;
  let skipped = 0;

  const canvasResults = await Promise.allSettled(canvasEntries.map(async entry => {
    const record = matchFullExportTrackedAsset(entry, records, "canvas");
    if (!record?.value) return false;
    const image = await loadFullVisualImage(fullVisualAssetURL(entry.path));
    if (!copyFullVisualImageToCanvas(image, record.value, Number(entry.width), Number(entry.height))) return false;
    for (const texture of record.textures || []) texture.needsUpdate = true;
    return true;
  }));
  for (const result of canvasResults) {
    if (result.status === "fulfilled" && result.value) canvasTextures++;
    else skipped++;
  }

  const dataResults = await Promise.allSettled(dataEntries.map(async entry => {
    const record = matchFullExportTrackedAsset(entry, records, "data-texture");
    const texture = record?.value;
    if (!texture?.image) return false;
    const image = await loadFullVisualImage(fullVisualAssetURL(entry.path));
    const data = fullExportDataPixels(image, texture);
    if (!data) return false;
    // Keep the original typed-array object: some live systems (notably the
    // weather roof map) retain a separate reference and update it every tick.
    texture.image.data.set(data);
    texture.needsUpdate = true;
    return true;
  }));
  for (const result of dataResults) {
    if (result.status === "fulfilled" && result.value) dataTextures++;
    else skipped++;
  }

  for (const entry of uiEntries) {
    try {
      const url = fullVisualAssetURL(entry.path);
      const source = String(entry.source || "");
      const iconMatch = source.match(/^ICONS\.(\d+):(\d+)$/);
      if (iconMatch && typeof ICONS !== "undefined") {
        ICONS[`${iconMatch[1]}:${iconMatch[2]}`] = url;
        uiImages++;
      } else if (setFullExportGuiPath(source, url)) {
        uiImages++;
      }
    } catch (error) {
      skipped++;
    }
  }

  const guiCanvasResults = await Promise.allSettled(guiCanvasEntries.map(async entry => {
    const source = String(entry.source || "");
    if (source !== "GUI.gui-dollCanvas" || !GUI.dollCanvas) return false;
    const image = await loadFullVisualImage(fullVisualAssetURL(entry.path));
    return copyFullVisualImageToCanvas(image, GUI.dollCanvas, Number(entry.width), Number(entry.height));
  }));
  for (const result of guiCanvasResults) {
    if (result.status === "fulfilled" && result.value) uiImages++;
    else skipped++;
  }

  refreshFullExportGuiCss();
  console.info(`Minercraft: loaded ${canvasTextures} standalone canvas textures, ${dataTextures} data textures, and ${uiImages} GUI/item images${skipped ? `; ${skipped} entries were unavailable or incompatible` : ""}.`);
  return { canvasTextures, dataTextures, uiImages, skipped };
}
