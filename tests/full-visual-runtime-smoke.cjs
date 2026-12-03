'use strict';

// Run with: node tests/full-visual-runtime-smoke.cjs
// Simulates the browser loading every entry in the checked-in full export.
// PNG decoding is stubbed, but dimensions, source matching, target wiring,
// category counts, and all referenced files are validated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const exportRoot = path.join(root, 'assets/texture-export');
const manifest = JSON.parse(fs.readFileSync(path.join(exportRoot, 'manifest.json'), 'utf8'));
const loaderSource = fs.readFileSync(path.join(root, 'js/assets/04-full-visual-textures.js'), 'utf8');
const exists = (relative) => fs.existsSync(path.join(exportRoot, relative));

assert.equal(manifest.format, 'minercraft-full-visual-asset-export');
assert.equal(manifest.counts.omitted, 0);
for (const entry of manifest.entries) {
  if (entry.path) assert(exists(entry.path), `missing exported asset: ${entry.path}`);
}

const entriesByPath = new Map(manifest.entries.filter(entry => entry.path).map(entry => [entry.path, entry]));
const drawCounts = { atlasTiles: 0, standaloneTiles: 0, canvasTextures: 0, guiCanvas: 0 };
function makeCanvas(width, height, drawBucket = null) {
  const context = {
    imageSmoothingEnabled: false,
    clearRect() {},
    drawImage() { if (drawBucket) drawCounts[drawBucket]++; },
    getImageData(_x, _y, w, h) {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        data[i * 4] = (i * 7 + 11) & 255;
        data[i * 4 + 1] = (i * 5 + 23) & 255;
        data[i * 4 + 2] = (i * 3 + 37) & 255;
        data[i * 4 + 3] = 255;
      }
      return { data, width: w, height: h };
    },
  };
  return { width, height, getContext: () => context };
}

class FakeImage {
  constructor() { this.width = 0; this.height = 0; }
  async decode() { return undefined; }
  set src(url) {
    const pathname = new URL(url).pathname;
    const marker = '/assets/texture-export/';
    const index = pathname.indexOf(marker);
    assert(index >= 0, `runtime attempted to load an image outside the export folder: ${url}`);
    const relative = decodeURIComponent(pathname.slice(index + marker.length));
    const entry = entriesByPath.get(relative);
    assert(entry, `runtime requested an unlisted image: ${relative}`);
    this.width = Number(entry.width) || 0;
    this.height = Number(entry.height) || 0;
  }
}

const namedTiles = manifest.entries.filter(entry => entry.type === 'named-tile');
const atlasTiles = namedTiles.filter(entry => entry.includedInAtlas === true);
const standaloneTiles = namedTiles.filter(entry => entry.includedInAtlas === false);
const canvasEntries = manifest.entries.filter(entry => entry.type === 'canvas-texture');
const dataEntries = manifest.entries.filter(entry => entry.type === 'data-texture');
const uiEntries = manifest.entries.filter(entry => entry.type === 'embedded-ui-image');
const guiCanvasEntries = manifest.entries.filter(entry => entry.type === 'gui-canvas');

const tileCanvases = {};
const textureSlots = {};
for (const entry of namedTiles) {
  tileCanvases[entry.name] = makeCanvas(entry.width, entry.height,
    entry.includedInAtlas ? null : 'standaloneTiles');
  if (entry.includedInAtlas) textureSlots[entry.name] = Number(entry.atlasIndex);
}
const trackedCanvases = canvasEntries.map(entry => {
  const texture = { needsUpdate: false };
  const canvas = makeCanvas(entry.width, entry.height, 'canvasTextures');
  const ordinal = Number(entry.name.match(/-(\d{2,})-\d+x\d+$/)?.[1] || 1);
  return {
    record: { type: 'canvas', source: entry.source, name: entry.name, ordinal,
      width: entry.width, height: entry.height, value: canvas, textures: [texture] },
    texture,
  };
});
const trackedDataTextures = dataEntries.map(entry => {
  const channels = entry.format === 1023 ? 4 : 1;
  const pixels = new Uint8Array(entry.width * entry.height * channels);
  const texture = { image: { data: pixels, width: entry.width, height: entry.height }, needsUpdate: false };
  const ordinal = Number(entry.name.match(/-(\d{2,})-\d+x\d+$/)?.[1] || 1);
  return { record: { type: 'data-texture', source: entry.source, name: entry.name, ordinal,
    width: entry.width, height: entry.height, value: texture }, texture };
});

const GUI = { ghost: {} };
const ICONS = {};
for (const entry of uiEntries) {
  const source = String(entry.source || '');
  if (source.startsWith('GUI.gui-ghost-')) GUI.ghost[source.slice('GUI.gui-ghost-'.length)] = 'data:image/png;base64,old';
  else if (source.startsWith('GUI.gui-')) GUI[source.slice('GUI.gui-'.length)] = 'data:image/png;base64,old';
}
const guiCanvas = guiCanvasEntries[0];
GUI.dollCanvas = makeCanvas(guiCanvas.width, guiCanvas.height, 'guiCanvas');

const context = {
  ATLAS_ROWS: manifest.gameLayout.atlasRows,
  TEX: textureSlots,
  TILE_CANVAS: tileCanvases,
  atlasCtx: { clearRect() {}, drawImage() { drawCounts.atlasTiles++; } },
  window: { __minercraftAssetRegistry: { list: () => [
    ...trackedCanvases.map(item => item.record),
    ...trackedDataTextures.map(item => item.record),
  ] } },
  GUI,
  ICONS,
  document: {
    baseURI: 'http://localhost:8000/',
    head: { appendChild() {} },
    createElement(tag) {
      if (tag === 'canvas') return makeCanvas(1, 1);
      return { dataset: {}, textContent: '' };
    },
  },
  location: { origin: 'http://localhost:8000' },
  URL,
  Image: FakeImage,
  Uint8Array,
  Float32Array,
  Uint16Array,
  ArrayBuffer,
  fetch: async () => ({ status: 200, ok: true, json: async () => manifest }),
  console: { info() {}, warn(...args) { throw new Error(`unexpected runtime warning: ${args.join(' ')}`); } },
};

async function main() {
  vm.createContext(context);
  vm.runInContext(loaderSource, context, { filename: '04-full-visual-textures.js' });
  const loadedManifest = await context.fetchFullVisualExportManifest();
  const tileResult = await context.loadFullExportTileTextures(loadedManifest);
  const standaloneResult = await context.loadFullExportStandaloneTextures(loadedManifest);

  assert.deepEqual(JSON.parse(JSON.stringify(tileResult)), {
    atlasApplied: atlasTiles.length,
    standaloneApplied: standaloneTiles.length,
    skipped: 0,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(standaloneResult)), {
    canvasTextures: canvasEntries.length,
    dataTextures: dataEntries.length,
    uiImages: uiEntries.length + guiCanvasEntries.length,
    skipped: 0,
  });
  assert.equal(drawCounts.atlasTiles, atlasTiles.length, 'all atlas slots should be copied');
  assert.equal(drawCounts.standaloneTiles, standaloneTiles.length, 'all standalone tile canvases should be copied');
  assert.equal(drawCounts.canvasTextures, canvasEntries.length, 'all tracked canvas-backed textures should be copied');
  assert.equal(drawCounts.guiCanvas, guiCanvasEntries.length, 'GUI canvas should be updated');
  assert(trackedCanvases.every(item => item.texture.needsUpdate), 'every replaced CanvasTexture should be marked for GPU upload');
  assert(trackedDataTextures.every(item => item.texture.needsUpdate), 'every imported DataTexture should be marked for GPU upload');
  assert.equal(Object.keys(ICONS).length, uiEntries.filter(entry => /^ICONS\./.test(entry.source)).length,
    'every exported inventory icon cache entry should be installed');
  assert.match(GUI.btn, /assets\/texture-export\/ui\/embedded-images\//);
  assert.match(GUI.ghost.helmet, /assets\/texture-export\/ui\/embedded-images\//);

  console.log(`PASS: full ${manifest.counts.totalFiles}-file export is complete; ${tileResult.atlasApplied} atlas tiles, ${tileResult.standaloneApplied} standalone tiles, ${standaloneResult.canvasTextures} canvas textures, ${standaloneResult.dataTextures} data textures, and ${standaloneResult.uiImages} GUI/item images loaded with zero skips.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
