"use strict";

/*
 * Full visual-asset export for Minercraft.
 * Run from Firefox DevTools Console after the title screen appears:
 *   await exportMinercraftTextureSource()
 *
 * The result is one ZIP containing:
 *   - atlas-source/: every named atlas tile + the source atlas + slot map
 *   - standalone/tiles/: named tile canvases that are intentionally not in TEX
 *   - standalone/: canvases currently used by THREE.CanvasTexture
 *   - data-textures/: readable PNG conversions of initialized THREE.DataTexture data
 *   - ui/: GUI cache art, all block/item icons, DOM data-URI images, and app icons
 *   - manifest.json: inventory, dimensions, source locations and coverage notes
 *
 * ZIP entries use the STORE method. PNG data is already compressed, so a
 * second compression pass would add CPU time without useful size savings.
 */
(() => {
  const encoder = new TextEncoder();
  const MAX_IMAGE_PIXELS = 64 * 1024 * 1024;

  function safeName(value) {
    return String(value || "unnamed")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "unnamed";
  }

  function uniquePath(path, used) {
    if (!used.has(path)) {
      used.add(path);
      return path;
    }
    const dot = path.lastIndexOf(".");
    const base = dot > path.lastIndexOf("/") ? path.slice(0, dot) : path;
    const ext = base === path ? "" : path.slice(dot);
    let index = 2;
    let candidate = `${base}-${String(index).padStart(2, "0")}${ext}`;
    while (used.has(candidate)) {
      index++;
      candidate = `${base}-${String(index).padStart(2, "0")}${ext}`;
    }
    used.add(candidate);
    return candidate;
  }

  function tileCategory(name) {
    if (/^item_/.test(name)) return "items";
    if (/^mob_/.test(name) || /^(xp_orb|arrow|fireball|egg)$/.test(name)) return "entities";
    if (/^destroy_/.test(name) || /^(smoke|spark|particle)_?/.test(name)) return "particles";
    return "blocks";
  }

  function canvasLike(value) {
    return !!value && Number.isFinite(Number(value.width)) && Number.isFinite(Number(value.height)) &&
      Number(value.width) > 0 && Number(value.height) > 0 &&
      (typeof value.getContext === "function" || typeof value.convertToBlob === "function");
  }

  async function canvasPngBytes(source) {
    if (!source || !Number.isFinite(Number(source.width)) || !Number.isFinite(Number(source.height))) {
      throw new Error("Texture source has no readable dimensions");
    }
    const width = Number(source.width) | 0;
    const height = Number(source.height) | 0;
    if (width < 1 || height < 1 || width * height > MAX_IMAGE_PIXELS) {
      throw new Error(`Unsafe or empty image dimensions: ${width}x${height}`);
    }

    let blob;
    if (typeof source.convertToBlob === "function") {
      blob = await source.convertToBlob({ type: "image/png" });
    } else if (typeof source.toBlob === "function") {
      blob = await new Promise((resolve, reject) => {
        try {
          source.toBlob(value => value ? resolve(value) : reject(new Error("Canvas PNG export returned no data")), "image/png");
        } catch (error) { reject(error); }
      });
    } else {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: false });
      if (!context) throw new Error("Could not create a 2D canvas context");
      context.drawImage(source, 0, 0, width, height);
      blob = await new Promise((resolve, reject) => {
        canvas.toBlob(value => value ? resolve(value) : reject(new Error("Could not rasterize texture source")), "image/png");
      });
    }
    if (!blob) throw new Error("Texture could not be converted to PNG");
    return new Uint8Array(await blob.arrayBuffer());
  }

  function dataTextureToCanvas(texture) {
    const image = texture?.image;
    const width = Number(image?.width) | 0;
    const height = Number(image?.height) | 0;
    const data = image?.data;
    if (!width || !height || width * height > MAX_IMAGE_PIXELS || !ArrayBuffer.isView(data)) return null;

    const pixels = width * height;
    const channels = data.length / pixels;
    if (!Number.isInteger(channels) || channels < 1 || channels > 4) return null;

    const floatLike = data instanceof Float32Array || data instanceof Float64Array;
    let scale = 1;
    if (floatLike) {
      let max = 0;
      for (let i = 0; i < data.length; i++) max = Math.max(max, Number(data[i]) || 0);
      if (max <= 1.00001) scale = 255;
    } else if (data instanceof Uint16Array) {
      scale = 255 / 65535;
    }

    const rgba = new Uint8ClampedArray(pixels * 4);
    const component = value => Math.max(0, Math.min(255, Math.round((Number(value) || 0) * scale)));
    for (let i = 0; i < pixels; i++) {
      const src = i * channels;
      const dst = i * 4;
      if (channels === 1) {
        const v = component(data[src]);
        rgba[dst] = rgba[dst + 1] = rgba[dst + 2] = v;
        rgba[dst + 3] = 255;
      } else if (channels === 2) {
        const v = component(data[src]);
        rgba[dst] = rgba[dst + 1] = rgba[dst + 2] = v;
        rgba[dst + 3] = component(data[src + 1]);
      } else {
        rgba[dst] = component(data[src]);
        rgba[dst + 1] = component(data[src + 1]);
        rgba[dst + 2] = component(data[src + 2]);
        rgba[dst + 3] = channels === 4 ? component(data[src + 3]) : 255;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.putImageData(new ImageData(rgba, width, height), 0, 0);
    return canvas;
  }

  function fnv1a(text) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function decodeDataUri(uri) {
    const comma = String(uri).indexOf(",");
    if (!String(uri).startsWith("data:image/") || comma < 0) throw new Error("Unsupported image data URI");
    const header = String(uri).slice(5, comma);
    const mime = header.split(";")[0].toLowerCase();
    const payload = String(uri).slice(comma + 1);
    let bytes;
    if (/;base64(?:;|$)/i.test(header)) {
      const binary = atob(payload.replace(/\s/g, ""));
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    } else {
      bytes = encoder.encode(decodeURIComponent(payload));
    }
    return { mime, bytes };
  }

  function imageExtension(mime) {
    return ({
      "image/png": ".png", "image/jpeg": ".jpg", "image/jpg": ".jpg",
      "image/webp": ".webp", "image/gif": ".gif", "image/svg+xml": ".svg",
      "image/avif": ".avif", "image/bmp": ".bmp",
    })[mime] || ".img";
  }

  const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function zipStore(files) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const file of files) {
      const name = encoder.encode(file.path.replace(/\\/g, "/"));
      const data = file.bytes instanceof Uint8Array ? file.bytes : new Uint8Array(file.bytes);
      const checksum = crc32(data);
      const local = new Uint8Array(30 + name.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 filenames
      lv.setUint16(8, 0, true); // STORE; PNG files are already compressed
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x0021, true); // fixed DOS date: 1980-01-01
      lv.setUint32(14, checksum, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      local.set(name, 30);
      localParts.push(local, data);

      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x0021, true);
      cv.setUint32(16, checksum, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      central.set(name, 46);
      centralParts.push(central);
      offset += local.length + data.length;
    }

    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    return new Blob([...localParts, ...centralParts, end], { type: "application/zip" });
  }

  // Do not auto-click a hidden download link after asynchronous export work.
  // Firefox (and other browsers) may block that because the transient user
  // activation from the Console command has expired. Instead, leave a visible
  // link in the page so the user can click it directly.
  function downloadBlob(blob, filename, summary = {}) {
    const url = URL.createObjectURL(blob);
    const previous = document.getElementById?.("minercraft-texture-export-panel");
    if (previous) {
      const previousUrl = previous.dataset?.downloadUrl;
      previous.remove();
      if (previousUrl) URL.revokeObjectURL(previousUrl);
    }

    const panel = document.createElement("div");
    panel.id = "minercraft-texture-export-panel";
    panel.dataset.downloadUrl = url;
    Object.assign(panel.style, {
      position: "fixed", right: "18px", bottom: "18px", zIndex: "2147483647",
      width: "min(390px, calc(100vw - 36px))", boxSizing: "border-box",
      padding: "16px", border: "1px solid #64748b", borderRadius: "12px",
      background: "#111827", color: "#f8fafc", boxShadow: "0 12px 40px rgba(0,0,0,.45)",
      font: "14px/1.45 system-ui, sans-serif", pointerEvents: "auto"
    });

    const heading = document.createElement("div");
    heading.textContent = "Texture export is ready";
    Object.assign(heading.style, { fontWeight: "700", fontSize: "16px", marginBottom: "6px" });

    const details = document.createElement("div");
    const sizeMb = (blob.size / (1024 * 1024)).toFixed(2);
    const fileCount = Number.isFinite(summary.totalFiles) ? summary.totalFiles : "multiple";
    details.textContent = `${filename} · ${sizeMb} MB · ${fileCount} files. Click below to save it.`;
    Object.assign(details.style, { color: "#cbd5e1", marginBottom: "12px", overflowWrap: "anywhere" });

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.textContent = "Download texture ZIP";
    Object.assign(link.style, {
      display: "inline-block", padding: "10px 14px", borderRadius: "8px",
      background: "#2563eb", color: "#ffffff", textDecoration: "none", fontWeight: "700"
    });

    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Dismiss";
    Object.assign(close.style, {
      marginLeft: "10px", padding: "10px 12px", borderRadius: "8px",
      border: "1px solid #64748b", background: "transparent", color: "#f8fafc",
      cursor: "pointer"
    });
    close.addEventListener?.("click", () => {
      panel.remove();
      URL.revokeObjectURL(url);
    }, { once: true });

    panel.appendChild(heading);
    panel.appendChild(details);
    panel.appendChild(link);
    panel.appendChild(close);
    document.body.appendChild(panel);
    window.__minercraftTextureExportLast = { filename, size: blob.size, url, panel, link };
    return { filename, size: blob.size, url };
  }

  function prewarmStaticArt() {
    const warmed = { paintings: 0, mobSkins: 0, banners: 0, firstPersonArm: false, endSky: false, impactEffects: false, bloodEffect: false, inventoryIcons: 0, iconFailures: 0 };

    // Paintings are a finite set of static game artworks, generated lazily by
    // the decoration system. Build them now so the exporter sees each canvas.
    try {
      if (typeof ARTS !== "undefined" && typeof artCanvasFor === "function") {
        for (let i = 0; i < ARTS.length; i++) {
          artCanvasFor(i);
          warmed.paintings++;
        }
      }
    } catch (error) {
      console.warn("Minercraft exporter: could not prebuild every painting", error);
    }

    // Entity model skins are also lazy. Reuse the game's cache keys so these
    // canvases become useful cached assets rather than duplicate throwaways.
    try {
      if (typeof MOB_SPECS !== "undefined" && typeof buildSkin === "function" && typeof skinCache !== "undefined") {
        for (const [kind, spec] of Object.entries(MOB_SPECS)) {
          const key = `mob:${kind}`;
          if (!skinCache[key]) buildSkin(key, spec);
          warmed.mobSkins++;
        }
      }
      if (typeof playerSpec === "function" && typeof buildSkin === "function" && typeof skinCache !== "undefined") {
        if (!skinCache.player) buildSkin("player", playerSpec());
      }
    } catch (error) {
      console.warn("Minercraft exporter: could not prebuild every entity skin", error);
    }

    // Build the first-person arm skin and the finite End sky artwork without
    // switching dimensions. The newly added End scene layer stays hidden.
    try {
      if (typeof buildArm === "function" && typeof skinCache !== "undefined" && !skinCache.fp_arm) {
        buildArm();
        warmed.firstPersonArm = true;
      }
      if (typeof buildEndSky === "function" && typeof sky !== "undefined" && !sky.endFx) {
        buildEndSky();
        sky.endFx.visible = false;
        if (sky.endMotes?.pts) sky.endMotes.pts.visible = false;
        warmed.endSky = true;
      }
    } catch (error) {
      console.warn("Minercraft exporter: could not prebuild all dimension/character artwork", error);
    }

    // Static effect textures are created lazily on first use. Their scene
    // meshes are initialized with zero instances and remain visually empty.
    try {
      if (typeof fxInit === "function") {
        const before = typeof FX !== "undefined" && !!FX.mesh;
        fxInit();
        warmed.impactEffects = !before;
      }
      if (typeof cfInitBlood === "function") {
        const before = typeof CF !== "undefined" && !!CF.splatMesh;
        cfInitBlood();
        warmed.bloodEffect = !before;
      }
    } catch (error) {
      console.warn("Minercraft exporter: could not prebuild all effect textures", error);
    }

    // One unpatterned base for each dye is a useful editable starting point.
    try {
      if (typeof DYES !== "undefined" && typeof bannerCanvas === "function") {
        for (const key of Object.keys(DYES)) {
          if (/^\d+$/.test(key)) {
            bannerCanvas(Number(key), []);
            warmed.banners++;
          }
        }
      }
    } catch (error) {
      console.warn("Minercraft exporter: could not prebuild banner bases", error);
    }

    // Generate every block/item inventory icon, not only icons currently
    // visible in the selected hotbar slot or an open inventory screen.
    try {
      if (typeof iconURL === "function" && typeof ICONS !== "undefined") {
        const ids = new Set();
        if (typeof BLOCKS !== "undefined") {
          for (const id of Object.keys(BLOCKS)) {
            if (Number.isFinite(Number(id)) && BLOCKS[id]) ids.add(Number(id));
          }
        }
        if (typeof ITEMS !== "undefined") {
          for (const id of Object.keys(ITEMS)) {
            if (Number.isFinite(Number(id)) && ITEMS[id]) ids.add(Number(id));
          }
        }
        for (const id of ids) {
          try {
            iconURL(id);
            warmed.inventoryIcons++;
          } catch (error) {
            warmed.iconFailures++;
            console.debug(`Minercraft exporter: could not prebuild inventory icon ${id}`, error);
          }
        }
      }
    } catch (error) {
      console.warn("Minercraft exporter: inventory icon prewarming was unavailable", error);
    }
    return warmed;
  }

  async function addStaticAppIcons(files, used, entries, omitted) {
    const icons = [
      "assets/icons/icon-192.png",
      "assets/icons/icon-512.png",
      "assets/icons/apple-touch-icon.png",
    ];
    for (const path of icons) {
      try {
        const response = await fetch(path, { cache: "no-cache" });
        if (!response.ok) continue;
        const bytes = new Uint8Array(await response.arrayBuffer());
        const filePath = uniquePath(`ui/app-icons/${path.split("/").pop()}`, used);
        files.push({ path: filePath, bytes });
        entries.push({ path: filePath, type: "static-image", category: "ui", source: path, bytes: bytes.length });
      } catch (error) {
        omitted.push({ source: path, reason: String(error?.message || error) });
      }
    }
  }

  window.exportMinercraftTextureSource = async function exportMinercraftTextureSource() {
    if (typeof atlasCanvas === "undefined" || typeof TEX === "undefined" || typeof TILE_CANVAS === "undefined") {
      throw new Error("Minercraft textures are not initialized yet. Wait until the title screen appears.");
    }

    console.info("Minercraft: preparing all registered texture artwork for export…");
    const warmed = prewarmStaticArt();
    const files = [];
    const usedPaths = new Set();
    const entries = [];
    const omitted = [];
    const tileSources = new Set();
    const slots = {};
    const tileCounts = { total: 0, atlas: 0, standalone: 0, byCategory: {} };

    const addBytes = (path, bytes, metadata) => {
      const finalPath = uniquePath(path, usedPaths);
      files.push({ path: finalPath, bytes });
      entries.push({ path: finalPath, ...metadata, bytes: bytes.length });
      return finalPath;
    };

    // The full original atlas and exact slot map are retained for the existing
    // Python atlas rebuild pipeline.
    try {
      addBytes("atlas-source/texture-atlas.png", await canvasPngBytes(atlasCanvas), {
        type: "atlas", category: "atlas", name: "texture-atlas",
        width: atlasCanvas.width, height: atlasCanvas.height,
      });
    } catch (error) {
      omitted.push({ source: "atlasCanvas", reason: String(error?.message || error) });
    }

    const tileNames = Object.keys(TILE_CANVAS).sort();
    for (const name of tileNames) {
      const canvas = TILE_CANVAS[name];
      if (!canvasLike(canvas)) {
        omitted.push({ source: `TILE_CANVAS.${name}`, reason: "Canvas is empty or not exportable" });
        continue;
      }
      tileSources.add(canvas);
      const atlasIndex = Number.isInteger(TEX[name]) ? TEX[name] : null;
      const category = tileCategory(name);
      const inAtlas = atlasIndex !== null && atlasIndex >= 0 && atlasIndex < 16 * ATLAS_ROWS;
      const basePath = inAtlas ? `atlas-source/${category}/${safeName(name)}.png` : `standalone/tiles/${category}/${safeName(name)}.png`;
      try {
        const bytes = await canvasPngBytes(canvas);
        const filePath = addBytes(basePath, bytes, {
          type: "named-tile", category, name, width: canvas.width, height: canvas.height,
          atlasIndex: inAtlas ? atlasIndex : null, includedInAtlas: inAtlas,
          source: "TILE_CANVAS",
        });
        tileCounts.total++;
        if (inAtlas) {
          tileCounts.atlas++;
          slots[name] = atlasIndex;
        } else {
          tileCounts.standalone++;
        }
        tileCounts.byCategory[category] = (tileCounts.byCategory[category] || 0) + 1;
      } catch (error) {
        omitted.push({ source: `TILE_CANVAS.${name}`, reason: String(error?.message || error) });
      }
    }

    const slotMap = {
      format: "minercraft-texture-slots",
      version: 1,
      tileSize: 16,
      columns: 16,
      rows: ATLAS_ROWS,
      width: atlasCanvas.width,
      height: atlasCanvas.height,
      tiles: slots,
    };
    addBytes("atlas-source/texture-slots.json", encoder.encode(JSON.stringify(slotMap, null, 2) + "\n"), {
      type: "slot-map", category: "atlas", name: "texture-slots",
    });

    // Include all currently-live canvases passed to THREE.CanvasTexture,
    // including lazily created entity skins, paintings, effects and world art.
    const registry = window.__minercraftAssetRegistry;
    const tracked = registry?.list?.() || [];
    const dataTextureRecords = [];
    let standaloneCanvasCount = 0;
    for (const record of tracked) {
      if (record.type === "data-texture") {
        dataTextureRecords.push(record);
        continue;
      }
      if (record.type !== "canvas") continue;
      const source = record.value;
      if (!source || source === atlasCanvas || tileSources.has(source)) continue;
      try {
        const bytes = await canvasPngBytes(source);
        const category = safeName(record.category || "other");
        const name = safeName(record.name || `canvas-texture-${record.id}`);
        const filePath = addBytes(`standalone/canvas-textures/${category}/${name}.png`, bytes, {
          type: "canvas-texture", category, name,
          width: source.width, height: source.height,
          source: record.source || "THREE.CanvasTexture",
          sourceFrame: record.sourceFrame || null,
        });
        standaloneCanvasCount++;
      } catch (error) {
        omitted.push({ source: record.source || `CanvasTexture#${record.id}`, reason: String(error?.message || error) });
      }
    }

    // Convert initialized THREE.DataTexture byte arrays to editable grayscale
    // or RGB(A) PNGs. Empty render-target textures are listed as omitted.
    let dataTextureCount = 0;
    for (const record of dataTextureRecords) {
      const texture = record.value;
      const canvas = dataTextureToCanvas(texture);
      if (!canvas) {
        omitted.push({ source: record.source || `DataTexture#${record.id}`, reason: "No initialized CPU pixel data (likely a render target)" });
        continue;
      }
      try {
        const bytes = await canvasPngBytes(canvas);
        const category = safeName(record.category || "technical");
        const name = safeName(record.name || `data-texture-${record.id}`);
        addBytes(`data-textures/${category}/${name}.png`, bytes, {
          type: "data-texture", category, name,
          width: canvas.width, height: canvas.height,
          source: record.source || "THREE.DataTexture",
          sourceFrame: record.sourceFrame || null,
          format: texture.format,
        });
        dataTextureCount++;
      } catch (error) {
        omitted.push({ source: record.source || `DataTexture#${record.id}`, reason: String(error?.message || error) });
      }
    }

    // GUI artwork is commonly kept as cached data-URI strings instead of
    // separate image elements. Export the entire cache, including hidden menu
    // art and nested armor-preview images, so the current UI state is irrelevant.
    const seenDataImages = new Set();
    let uiImageCount = 0;
    let guiCanvasCount = 0;
    const addDataUri = async (source, hint, sourceLabel) => {
      if (typeof source !== "string" || !source.startsWith("data:image/") || seenDataImages.has(source)) return;
      seenDataImages.add(source);
      try {
        const decoded = decodeDataUri(source);
        const name = `${safeName(hint)}-${fnv1a(source)}`;
        const filePath = addBytes(`ui/embedded-images/${name}${imageExtension(decoded.mime)}`, decoded.bytes, {
          type: "embedded-ui-image", category: "ui", name, mime: decoded.mime, source: sourceLabel,
        });
        uiImageCount++;
        return filePath;
      } catch (error) {
        omitted.push({ source: sourceLabel, reason: String(error?.message || error) });
      }
    };
    const addGuiAssets = async (value, prefix, seenObjects = new WeakSet()) => {
      if (typeof value === "string") {
        await addDataUri(value, prefix, `GUI.${prefix}`);
        return;
      }
      if (!value || typeof value !== "object") return;
      if (seenObjects.has(value)) return;
      seenObjects.add(value);
      if (canvasLike(value)) {
        try {
          const bytes = await canvasPngBytes(value);
          const name = safeName(prefix);
          addBytes(`ui/gui-canvases/${name}.png`, bytes, {
            type: "gui-canvas", category: "ui", name,
            width: value.width, height: value.height, source: `GUI.${prefix}`,
          });
          guiCanvasCount++;
        } catch (error) {
          omitted.push({ source: `GUI.${prefix}`, reason: String(error?.message || error) });
        }
        return;
      }
      if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i++) await addGuiAssets(value[i], `${prefix}-${i}`, seenObjects);
        return;
      }
      for (const [key, child] of Object.entries(value)) {
        await addGuiAssets(child, `${prefix}-${key}`, seenObjects);
      }
    };
    if (typeof GUI !== "undefined") await addGuiAssets(GUI, "gui");

    // iconURL() is prewarmed above; ICONS is the cache of data-URI images for
    // every current block and item ID, including things not displayed on screen.
    if (typeof ICONS !== "undefined" && ICONS && typeof ICONS === "object") {
      for (const [key, source] of Object.entries(ICONS)) {
        const [scale, id] = key.split(":");
        await addDataUri(source, `item-${safeName(id || key)}-scale-${safeName(scale)}`, `ICONS.${key}`);
      }
    }

    // Keep a final DOM scan for dynamically-created data-URI images outside
    // GUI/ICONS (for example, player-specific UI art created in a world).
    for (const image of document.querySelectorAll("img[src^='data:image/']")) {
      const source = image.currentSrc || image.src;
      const hint = safeName(image.id || image.className?.toString?.().split(/\s+/)[0] || "generated-ui-image");
      await addDataUri(source, `${hint}-${fnv1a(source || "")}`, `HTMLImageElement#${image.id || hint}`);
    }

    await addStaticAppIcons(files, usedPaths, entries, omitted);

    const manifest = {
      format: "minercraft-full-visual-asset-export",
      version: 2,
      exportedAt: new Date().toISOString(),
      gameLayout: { tileSize: 16, atlasColumns: 16, atlasRows: ATLAS_ROWS, atlasWidth: atlasCanvas.width, atlasHeight: atlasCanvas.height },
      counts: {
        namedTiles: tileCounts.total,
        atlasTiles: tileCounts.atlas,
        nonAtlasNamedTiles: tileCounts.standalone,
        standaloneCanvasTextures: standaloneCanvasCount,
        dataTextures: dataTextureCount,
        embeddedUiImages: uiImageCount,
        guiCanvases: guiCanvasCount,
        prewarmedInventoryIcons: warmed.inventoryIcons,
        inventoryIconFailures: warmed.iconFailures,
        tileCategories: tileCounts.byCategory,
        totalFiles: files.length + 2,
        omitted: omitted.length,
      },
      prewarmed: warmed,
      entries,
      omitted,
      coverage: [
        "All named TILE_CANVAS assets that exist after game startup are exported, including mob_* tile canvases that are not assigned atlas slots.",
        "All live THREE.CanvasTexture sources tracked since the registry loaded are exported, with duplicates of atlas/TILE_CANVAS canvases removed.",
        "Finite painting artwork, all MOB_SPECS skins, player/first-person skins, End sky art, base banner variants, and static impact/blood effect textures are generated before export where safe.",
        "Initialized THREE.DataTexture pixel arrays are converted to PNG. Empty GPU render targets and WebGL framebuffer contents are not source-art assets and are not exported.",
        "The GUI art cache, all prewarmed block/item inventory icon images, additional data-URI DOM images, GUI canvases, and the three app icon PNGs are included.",
        "World-specific text/signs, multiplayer name tags, randomized one-off effects, and banner pattern combinations are included only when they have been generated and still exist at export time."
      ],
      atlasBuild: {
        sourceDirectory: "atlas-source",
        command: "py tools/texture-pipeline/minercraft_texture_pipeline.py build --source assets/texture-export/atlas-source --out assets/generated",
        note: "When this export is extracted to assets/texture-export/, the runtime loader applies its atlas, standalone tiles, tracked CanvasTextures, initialized DataTextures, and GUI/item images. The optional assets/generated atlas patch is applied afterward and takes precedence."
      }
    };

    const readme = [
      "Minercraft full visual asset export",
      "===================================",
      "",
      "atlas-source/ contains every current atlas tile as an individual PNG, the full atlas PNG, and the version-specific texture-slots.json.",
      "Use the existing Python build command against atlas-source/ (after extracting this ZIP into assets/texture-export/) to rebuild atlas overrides.",
      "",
      "standalone/ contains named non-atlas tile canvases and canvases used by THREE.CanvasTexture.",
      "data-textures/ contains initialized THREE.DataTexture CPU pixel arrays converted to PNG. Empty render targets are intentionally omitted.",
      "ui/ contains the GUI art cache, all prewarmed block/item inventory icons, extra data-URI DOM images, GUI canvases, and the app's static icon PNGs.",
      "manifest.json lists file paths, image sizes, texture categories, source script locations, and omissions.",
      "",
      "Runtime: when extracted to assets/texture-export/, compatible atlas tiles, standalone tile canvases, tracked CanvasTextures, initialized DataTextures, GUI images, and inventory icons are loaded automatically at startup. Missing or mismatched entries retain the procedural fallback.",
      "For individual atlas-source tile edits, run the Python build command to create a compact assets/generated patch; that patch takes precedence over the full-export atlas.",
      "",
      "For best coverage, export after the title screen appears. Open a world and trigger any lazy world-specific features you want to capture (paintings, signs, banners, multiplayer avatars, etc.), then export again."
    ].join("\n");

    addBytes("README.txt", encoder.encode(readme + "\n"), { type: "readme", category: "documentation", name: "README" });
    addBytes("manifest.json", encoder.encode(JSON.stringify(manifest, null, 2) + "\n"), { type: "manifest", category: "documentation", name: "manifest" });

    const zip = zipStore(files);
    const download = downloadBlob(zip, "minercraft-full-texture-export.zip", manifest.counts);
    const result = {
      ...manifest.counts,
      zipBytes: zip.size,
      downloadFilename: download.filename,
      downloadReady: true,
      prewarmed: warmed
    };
    console.info("Minercraft: full texture export completed. Click the blue 'Download texture ZIP' link shown at the bottom-right of the game.", result);
    if (omitted.length) console.warn(`Minercraft: ${omitted.length} asset(s) were skipped; see omitted[] in manifest.json.`);
    return result;
  };

  window.exportMinercraftAllTextures = window.exportMinercraftTextureSource;
})();
