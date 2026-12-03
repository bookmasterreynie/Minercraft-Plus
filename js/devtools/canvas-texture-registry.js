"use strict";

/*
 * Development-only registry for textures backed by browser canvases and
 * THREE.DataTexture objects. It records weak references so dynamic game
 * artwork can be exported without permanently retaining every old canvas.
 */
(() => {
  if (!window.THREE) {
    console.warn("Minercraft asset registry: THREE.js was not loaded; standalone texture tracking is disabled.");
    return;
  }
  if (window.__minercraftAssetRegistry) return;

  const records = [];
  const canvasRecords = new WeakMap();
  const dataTextureRecords = new WeakMap();
  const sourceCounts = new Map();
  let nextId = 1;

  const LABELS = {
    "02-rendering-streaming.js:181": ["environment", "water-distortion"],
    "06-simulation-entities.js:330": ["environment", "sun-glow"],
    "06-simulation-entities.js:331": ["environment", "moon-glow"],
    "06-simulation-entities.js:351": ["environment", "end-sky-layer"],
    "06-simulation-entities.js:864": ["entities", "skinned-model-atlas"],
    "06-simulation-entities.js:1792": ["world", "sign-art"],
    "06-simulation-entities.js:1921": ["environment", "weather-sprite"],
    "06-simulation-entities.js:1933": ["environment", "moon-phase"],
    "08-feature-expansions.js:510": ["effects", "impact-mark"],
    "08-feature-expansions.js:515": ["effects", "flash-effect"],
    "08-feature-expansions.js:1876": ["effects", "blood-splatter"],
    "08-feature-expansions.js:2721": ["decorations", "painting-art"],
    "08-feature-expansions.js:2735": ["decorations", "banner-art"],
    "10-boot-multiplayer.js:189": ["ui", "multiplayer-name-tag"],
    "06-simulation-entities.js:1918": ["technical", "weather-roof-map"],
    "07-world-content.js:211": ["environment", "wave-classification-map"],
  };

  function weak(value) {
    return typeof WeakRef === "function" ? { ref: new WeakRef(value) } : { strong: value };
  }

  function dereference(record) {
    return record.ref ? record.ref.deref() : record.strong;
  }

  function projectFrame(stack) {
    const lines = String(stack || "").split("\n");
    for (const line of lines) {
      const match = line.match(/(?:\/|\\)([\w.-]+\.js):(\d+):\d+/);
      if (match && match[1] !== "canvas-texture-registry.js" && match[1] !== "texture-export.js") {
        return { file: match[1], line: Number(match[2]), raw: line.trim() };
      }
    }
    return { file: "unknown.js", line: 0, raw: "" };
  }

  function describe(frame, kind, width, height) {
    const key = `${frame.file}:${frame.line}`;
    const known = LABELS[key];
    let category = known?.[0] || "other";
    let base = known?.[1] || `${frame.file.replace(/\.js$/, "")}-line-${frame.line || "unknown"}`;

    if (!known) {
      if (/06-simulation-entities\.js/.test(frame.file) && frame.line >= 800 && frame.line < 1200) category = "entities";
      else if (/06-simulation-entities\.js/.test(frame.file) && frame.line >= 1750 && frame.line < 1850) category = "world";
      else if (/06-simulation-entities\.js/.test(frame.file) && frame.line >= 1880 && frame.line < 2000) category = "environment";
      else if (/08-feature-expansions\.js/.test(frame.file) && frame.line >= 480 && frame.line < 540) category = "effects";
      else if (/08-feature-expansions\.js/.test(frame.file) && frame.line >= 1850 && frame.line < 1900) category = "effects";
      else if (/08-feature-expansions\.js/.test(frame.file) && frame.line >= 2700 && frame.line < 2760) category = "decorations";
      else if (/10-boot-multiplayer\.js/.test(frame.file)) category = "ui";
      else if (/02-rendering-streaming\.js/.test(frame.file)) category = "environment";
    }

    const ordinal = (sourceCounts.get(key) || 0) + 1;
    sourceCounts.set(key, ordinal);
    const suffix = ordinal > 1 ? `-${String(ordinal).padStart(2, "0")}` : "";
    const dimension = width > 0 && height > 0 ? `-${width}x${height}` : "";
    return {
      category,
      name: `${base}${suffix}${dimension}`,
      source: key,
      sourceFrame: frame.raw,
      ordinal,
      kind,
    };
  }

  function registerCanvas(source, metadata = {}) {
    if (!source || (typeof source !== "object" && typeof source !== "function")) return null;
    const existing = canvasRecords.get(source);
    if (existing) {
      if (metadata.name) existing.name = metadata.name;
      if (metadata.category) existing.category = metadata.category;
      if (metadata.texture && !existing.textures.some(item => dereference(item) === metadata.texture)) {
        existing.textures.push(weak(metadata.texture));
      }
      return existing.id;
    }

    const width = Number(source.width) || 0;
    const height = Number(source.height) || 0;
    const frame = metadata.sourceFrame ? { raw: metadata.sourceFrame, file: "manual.js", line: 0 } : projectFrame(metadata.stack || new Error().stack);
    const description = describe(frame, "canvas", width, height);
    const record = {
      id: nextId++, type: "canvas", ...weak(source), ...description,
      category: metadata.category || description.category,
      name: metadata.name || description.name,
      width, height, textures: metadata.texture ? [weak(metadata.texture)] : [],
    };
    canvasRecords.set(source, record);
    records.push(record);
    return record.id;
  }

  function registerDataTexture(texture, stack) {
    if (!texture || (typeof texture !== "object" && typeof texture !== "function")) return null;
    const existing = dataTextureRecords.get(texture);
    if (existing) return existing.id;

    const image = texture.image || {};
    const width = Number(image.width) || 0;
    const height = Number(image.height) || 0;
    const frame = projectFrame(stack || new Error().stack);
    const description = describe(frame, "data-texture", width, height);
    const record = {
      id: nextId++, type: "data-texture", ...weak(texture), ...description,
      width, height, format: texture.format,
    };
    dataTextureRecords.set(texture, record);
    records.push(record);
    return record.id;
  }

  function wrapConstructor(name, register) {
    const original = window.THREE[name];
    if (typeof original !== "function" || original.__minercraftTracked) return;
    const wrapped = new Proxy(original, {
      construct(target, args, newTarget) {
        const instance = Reflect.construct(target, args, newTarget);
        try { register(instance, args, new Error().stack); }
        catch (error) { console.debug(`Minercraft asset registry skipped ${name}`, error); }
        return instance;
      },
    });
    Object.defineProperty(wrapped, "__minercraftTracked", { value: true });
    window.THREE[name] = wrapped;
  }

  wrapConstructor("CanvasTexture", (texture, args, stack) => registerCanvas(args[0] || texture.image, { stack, texture }));
  wrapConstructor("DataTexture", (texture, _args, stack) => registerDataTexture(texture, stack));

  window.__minercraftAssetRegistry = {
    version: 1,
    registerCanvas,
    list() {
      const live = [];
      for (const record of records) {
        const value = dereference(record);
        if (value) live.push({
          ...record,
          value,
          textures: (record.textures || []).map(dereference).filter(Boolean),
        });
      }
      return live;
    },
  };
})();
