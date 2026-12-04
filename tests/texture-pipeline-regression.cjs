'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const loaderSource = fs.readFileSync(path.join(root, 'js/assets/03-external-textures.js'), 'utf8');
const textureExporter = fs.readFileSync(path.join(root, 'js/devtools/texture-export.js'), 'utf8');

async function main() {
  let mode = 'missing';
  let draws = 0;
  let clears = 0;
  let requestedManifest = '';
  let imageSource = '';
  const tileContext = {
    clearRect() { clears++; },
    drawImage() { draws++; },
  };
  const tileCanvas = { getContext: () => tileContext };
  const warnings = [];

  class FakeImage {
    constructor() { this.width = 256; this.height = 1024; }
    async decode() { return undefined; }
    set src(value) { imageSource = value; }
  }

  const context = {
    ATLAS_ROWS: 64,
    TEX: { grass_top: 0, stone: 1 },
    TILE_CANVAS: { grass_top: tileCanvas, stone: tileCanvas },
    atlasCtx: {
      clearRect() { clears++; },
      drawImage() { draws++; },
    },
    document: { baseURI: 'https://minercraft.test/fork/' },
    location: { origin: 'https://minercraft.test' },
    Image: FakeImage,
    URL,
    fetch: async (url) => {
      requestedManifest = url;
      if (mode === 'missing') return { status: 404, ok: false };
      return {
        status: 200,
        ok: true,
        json: async () => ({
          tileSize: 16,
          columns: 16,
          rows: 64,
          atlas: 'texture-atlas.png',
          tiles: [
            { name: 'grass_top', index: 0 },
            { name: 'stone', index: 1 },
            { name: 'grass_top', index: 0 }, // duplicate is ignored
            { name: 'unknown', index: 2 }, // stale name/slot is ignored
          ],
        }),
      };
    },
    console: {
      info() {},
      warn(...args) { warnings.push(args); },
    },
  };

  vm.createContext(context);
  vm.runInContext(loaderSource, context, { filename: '03-external-textures.js' });

  assert.equal(await context.loadExternalTextureOverrides(), 0, 'missing optional manifest should use procedural fallback');
  assert.equal(requestedManifest, 'assets/generated/texture-manifest.json');

  mode = 'present';
  assert.equal(await context.loadExternalTextureOverrides(), 2, 'only the two valid, current slots should be applied');
  assert.equal(imageSource, 'https://minercraft.test/fork/assets/generated/texture-atlas.png', 'atlas path should resolve relative to the manifest and project base');
  assert.equal(draws, 4, 'each accepted tile should update both its tile canvas and the shared atlas');
  assert.equal(clears, 4, 'each accepted tile should clear both destinations before drawing');
  assert.equal(warnings.length, 3, 'duplicate, stale, and aggregate skipped-entry warnings should be reported');

  
// The standalone asset registry must record canvas and data textures while
// deduplicating the same source canvas referenced by multiple materials.
const registrySource = fs.readFileSync(path.join(root, 'js/devtools/canvas-texture-registry.js'), 'utf8');
class FakeCanvasTexture { constructor(image) { this.image = image; } }
class FakeDataTexture { constructor(data, width, height, format) { this.image = { data, width, height }; this.format = format; } }
const registryContext = {
  window: { THREE: { CanvasTexture: FakeCanvasTexture, DataTexture: FakeDataTexture } },
  console: { warn() {}, debug() {} },
  WeakRef,
};
vm.createContext(registryContext);
vm.runInContext(registrySource, registryContext, { filename: 'canvas-texture-registry.js' });
const registryCanvas = { width: 16, height: 16, getContext() { return {}; } };
new registryContext.window.THREE.CanvasTexture(registryCanvas);
new registryContext.window.THREE.CanvasTexture(registryCanvas);
new registryContext.window.THREE.DataTexture(new Uint8Array([10, 20, 30, 40]), 2, 2, 1024);
const trackedAssets = registryContext.window.__minercraftAssetRegistry.list();
assert.equal(trackedAssets.filter(item => item.type === 'canvas').length, 1, 'a canvas source should only be registered once');
assert.equal(trackedAssets.filter(item => item.type === 'data-texture').length, 1, 'data textures should be tracked');
assert.equal(trackedAssets[0].value, registryCanvas, 'registry should retain the canvas source through its weak reference');

assert(/exportMinercraftTextureSource = async function/.test(textureExporter), 'full asset exporter must be asynchronous');
assert(/TILE_CANVAS\)/.test(textureExporter) && /standalone\/tiles/.test(textureExporter), 'exporter must include named non-atlas tile canvases');
assert(/__minercraftAssetRegistry/.test(textureExporter) && /CanvasTexture/.test(textureExporter), 'exporter must include tracked canvas-backed GPU textures');
assert(/dataTextureToCanvas/.test(textureExporter) && /data-textures\//.test(textureExporter), 'exporter must convert initialized data textures');
assert(/prewarmStaticArt/.test(textureExporter) && /MOB_SPECS/.test(textureExporter) && /artCanvasFor/.test(textureExporter), 'exporter must prewarm finite lazy painting and mob-skin artwork');
assert(/zipStore/.test(textureExporter) && /minercraft-full-texture-export\.zip/.test(textureExporter), 'exporter must deliver a single ZIP archive');
assert(/extract-export/.test(fs.readFileSync(path.join(root, 'tools/texture-pipeline/minercraft_texture_pipeline.py'), 'utf8')), 'Python helper must unpack the full export ZIP');

// Exercise the complete runtime loader with a small representative export:
// atlas tile, standalone mob tile, skinned CanvasTexture, DataTexture, GUI and
// inventory images, and the GUI canvas. This catches wiring regressions that
// static source assertions cannot detect.
const fullLoaderSource = fs.readFileSync(path.join(root, 'js/assets/04-full-visual-textures.js'), 'utf8');
let fullManifest;
const drawStats = { tile: 0, atlas: 0, mobTile: 0, skin: 0, guiDoll: 0 };
function runtimeCanvas(width, height, key) {
  const ctx = {
    clearRect() {},
    drawImage() { if (key) drawStats[key]++; },
    getImageData() {
      const data = new Uint8ClampedArray(width * height * 4);
      for (let i = 0; i < width * height; i++) {
        data[i * 4] = [11, 22, 33, 44][i % 4];
        data[i * 4 + 1] = data[i * 4];
        data[i * 4 + 2] = data[i * 4];
        data[i * 4 + 3] = 255;
      }
      return { data, width, height };
    },
  };
  return { width, height, getContext: () => ctx };
}
class RuntimeFakeImage {
  constructor() { this.width = 16; this.height = 16; }
  async decode() { return undefined; }
  set src(value) {
    this._src = value;
    if (value.endsWith('texture-atlas.png')) { this.width = 256; this.height = 1024; }
    else if (value.endsWith('wave-map.png') || value.endsWith('gui-dollCanvas.png')) { this.width = 2; this.height = 2; }
    queueMicrotask(() => this.onload?.());
  }
}
const fullTile = runtimeCanvas(16, 16, 'tile');
const fullMobTile = runtimeCanvas(16, 16, 'mobTile');
const standaloneCanvas = runtimeCanvas(16, 16, 'skin');
const guiDollCanvas = runtimeCanvas(2, 2, 'guiDoll');
const standaloneTexture = { needsUpdate: false };
const originalWavePixels = new Uint8Array(4);
const waveTexture = { image: { width: 2, height: 2, data: originalWavePixels }, needsUpdate: false };
const fullAtlasCtx = { clearRect() {}, drawImage() { drawStats.atlas++; } };
const fullContext = {
  ATLAS_ROWS: 64,
  TEX: { stone: 5 },
  TILE_CANVAS: { stone: fullTile, mob_ghost: fullMobTile },
  atlasCtx: fullAtlasCtx,
  window: { __minercraftAssetRegistry: { list: () => [
    { type: 'canvas', source: 'mob.js:1', name: 'mob-skin-16x16', width: 16, height: 16, value: standaloneCanvas, textures: [standaloneTexture] },
    { type: 'data-texture', source: 'wave.js:1', name: 'wave-map-2x2', width: 2, height: 2, value: waveTexture },
  ] } },
  GUI: { btn: 'data:image/png;base64,old', ghost: { helmet: 'data:image/png;base64,old' }, dollCanvas: guiDollCanvas },
  ICONS: {},
  document: {
    baseURI: 'https://minercraft.test/fork/index.html',
    head: { appendChild() {} },
    createElement(tag) {
      if (tag === 'canvas') return runtimeCanvas(2, 2);
      return { dataset: {}, textContent: '' };
    },
  },
  location: { origin: 'https://minercraft.test' },
  URL,
  Image: RuntimeFakeImage,
  Uint8Array,
  Float32Array,
  Uint16Array,
  ArrayBuffer,
  fetch: async () => ({ status: 200, ok: true, json: async () => fullManifest }),
  console: { info() {}, warn() {} },
};
fullManifest = {
  format: 'minercraft-full-visual-asset-export',
  gameLayout: { tileSize: 16, atlasColumns: 16, atlasRows: 64 },
  entries: [
    { type: 'atlas', path: 'atlas-source/texture-atlas.png' },
    { type: 'named-tile', name: 'stone', includedInAtlas: true, atlasIndex: 5 },
    { type: 'named-tile', name: 'mob_ghost', includedInAtlas: false, path: 'standalone/tiles/entities/mob_ghost.png', width: 16, height: 16 },
    { type: 'canvas-texture', source: 'mob.js:1', name: 'mob-skin-16x16', path: 'standalone/canvas-textures/entities/mob-skin-16x16.png', width: 16, height: 16 },
    { type: 'data-texture', source: 'wave.js:1', name: 'wave-map-2x2', path: 'data-textures/environment/wave-map.png', width: 2, height: 2 },
    { type: 'embedded-ui-image', source: 'GUI.gui-btn', path: 'ui/embedded-images/btn.png' },
    { type: 'embedded-ui-image', source: 'GUI.gui-ghost-helmet', path: 'ui/embedded-images/helmet.png' },
    { type: 'embedded-ui-image', source: 'ICONS.2:1', path: 'ui/embedded-images/icon.png' },
    { type: 'gui-canvas', source: 'GUI.gui-dollCanvas', path: 'ui/gui-canvases/gui-dollCanvas.png', width: 2, height: 2 },
  ],
};
vm.createContext(fullContext);
vm.runInContext(fullLoaderSource, fullContext, { filename: '04-full-visual-textures.js' });
const loadedManifest = await fullContext.fetchFullVisualExportManifest();
assert.equal(loadedManifest.format, 'minercraft-full-visual-asset-export');
assert.throws(() => fullContext.fullVisualAssetURL('../outside.png'), /Unsafe visual asset path/);
const tileLoad = await fullContext.loadFullExportTileTextures(loadedManifest);
assert.deepEqual(JSON.parse(JSON.stringify(tileLoad)), { atlasApplied: 1, standaloneApplied: 1, skipped: 0 });
assert.equal(drawStats.atlas, 1, 'exported atlas tile should be written to the shared atlas canvas');
assert.equal(drawStats.mobTile, 1, 'standalone mob tile should be written to its own canvas');
const standaloneLoad = await fullContext.loadFullExportStandaloneTextures(loadedManifest);
assert.deepEqual(JSON.parse(JSON.stringify(standaloneLoad)), { canvasTextures: 1, dataTextures: 1, uiImages: 4, skipped: 0 });
assert.equal(standaloneTexture.needsUpdate, true, 'replaced mob skin CanvasTexture should be marked for GPU upload');
assert.deepEqual(Array.from(waveTexture.image.data), [11, 22, 33, 44], 'DataTexture pixels should be restored from the exported PNG');
assert.equal(waveTexture.image.data, originalWavePixels, 'live DataTexture updates must preserve the original typed-array reference');
assert.match(fullContext.GUI.btn, /assets\/texture-export\/ui\/embedded-images\/btn.png$/);
assert.match(fullContext.GUI.ghost.helmet, /assets\/texture-export\/ui\/embedded-images\/helmet.png$/);
assert.match(fullContext.ICONS['2:1'], /assets\/texture-export\/ui\/embedded-images\/icon.png$/);
assert.equal(drawStats.skin, 1, 'skinned model canvas should be updated from its PNG');
assert.equal(drawStats.guiDoll, 1, 'exported GUI canvas should be applied');

console.log('PASS: atlas + standalone mob tiles, skinned CanvasTextures, DataTextures, GUI/item images, path safety, and fallback texture pipeline.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
