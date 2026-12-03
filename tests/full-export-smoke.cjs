'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'js/devtools/texture-export.js'), 'utf8');
const pngBytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
const dataUri = `data:image/png;base64,${Buffer.from(pngBytes).toString('base64')}`;
const iconDataUri = (id) => `data:image/png;base64,${Buffer.from([...pngBytes, id]).toString('base64')}`;
function canvas(width, height) {
  return {
    width, height,
    getContext() { return {}; },
    toBlob(callback) { callback(new Blob([pngBytes], { type: 'image/png' })); },
  };
}

async function main() {
  let downloadedBlob = null;
  let exportPanel = null;
  const iconCache = {};
  function node(tag) {
    return {
      tagName: tag.toUpperCase(), style: {}, dataset: {}, children: [],
      appendChild(child) { this.children.push(child); return child; },
      addEventListener(name, fn) { this[`on${name}`] = fn; },
      remove() { this.removed = true; },
      click() { this.clicked = true; },
      textContent: '',
    };
  }
  const document = {
    baseURI: 'http://localhost:8000/',
    body: { appendChild(child) { exportPanel = child; } },
    getElementById() { return null; },
    createElement(tag) {
      if (tag === 'canvas') {
        const output = canvas(1, 1);
        output.getContext = () => ({ putImageData() {} });
        return output;
      }
      return node(tag);
    },
    querySelectorAll() { return []; },
  };
  const context = {
    window: { __minercraftAssetRegistry: { list: () => [
      { type: 'canvas', id: 1, value: canvas(32, 32), category: 'environment', name: 'water-distortion-32x32', source: '02-rendering-streaming.js:181' },
      { type: 'data-texture', id: 2, value: { image: { data: new Uint8Array([0, 80, 160, 255]), width: 2, height: 2 }, format: 1024 }, category: 'environment', name: 'wave-classification-map', source: '07-world-content.js:211' },
    ] } },
    document,
    atlasCanvas: canvas(256, 1024),
    TILE_CANVAS: {
      grass_top: canvas(16, 16),
      item_diamond: canvas(16, 16),
      mob_zombie: canvas(16, 16),
    },
    GUI: { heart: dataUri, ghost: { helmet: dataUri }, dollCanvas: canvas(8, 8) },
    ICONS: iconCache,
    BLOCKS: [null, { id: 1 }],
    ITEMS: { 2: { id: 2 } },
    iconURL: (id) => { const uri = iconDataUri(id); iconCache[`2:${id}`] = uri; return uri; },
    TEX: { grass_top: 0, item_diamond: 1 },
    ATLAS_ROWS: 64,
    Blob,
    TextEncoder,
    atob,
    DataView,
    Uint8Array,
    Uint32Array,
    WeakRef,
    ImageData: class FakeImageData { constructor(data, width, height) { this.data = data; this.width = width; this.height = height; } },
    URL: {
      createObjectURL(blob) { downloadedBlob = blob; return 'blob:test'; },
      revokeObjectURL() {},
    },
    fetch: async () => ({ ok: false, status: 404 }),
    setTimeout() {},
    console: { info() {}, warn() {}, error() {} },
  };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'texture-export.js' });
  const result = await context.window.exportMinercraftTextureSource();
  if (!downloadedBlob) throw new Error('Exporter did not create a ZIP blob');
  if (!exportPanel) throw new Error('Exporter did not show a visible download panel');
  const links = exportPanel.children.filter(child => child.tagName === 'A');
  if (links.length !== 1 || links[0].download !== 'minercraft-full-texture-export.zip') {
    throw new Error('Exporter did not expose a clickable ZIP download link');
  }
  if (!result.downloadReady || result.downloadFilename !== 'minercraft-full-texture-export.zip') {
    throw new Error('Exporter did not report a ready download');
  }
  fs.writeFileSync(path.join(__dirname, 'full-export-smoke.zip'), Buffer.from(await downloadedBlob.arrayBuffer()));
  if (result.namedTiles !== 3 || result.atlasTiles !== 2 || result.nonAtlasNamedTiles !== 1 || result.standaloneCanvasTextures !== 1 || result.dataTextures !== 1 || result.guiCanvases !== 1 || result.prewarmedInventoryIcons !== 2 || result.embeddedUiImages !== 3) {
    throw new Error(`Unexpected exporter counts: ${JSON.stringify(result)}`);
  }
  console.log(`PASS: full exporter generated a ZIP (${downloadedBlob.size} bytes) and exposed a visible download link; ${result.namedTiles} named tiles, ${result.standaloneCanvasTextures} standalone canvas texture, ${result.dataTextures} data texture, GUI cache art, and prewarmed inventory icons.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
