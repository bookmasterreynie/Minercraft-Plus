'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const scriptPaths = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)]
  .map(match => match[1]).filter(p => p.startsWith('js/') && p !== 'js/worldgen.js');
const pageSource = scriptPaths.map(read).join('\n');
const registryContext = {};
vm.createContext(registryContext);
const registryStart = pageSource.indexOf('const B = {};');
const registryEnd = pageSource.indexOf('const isBlockId =');
assert(registryStart >= 0 && registryEnd > registryStart, 'could not locate the game block/item registry');
vm.runInContext(pageSource.slice(registryStart, registryEnd) +
  '\nglobalThis.__workerTestRegistry={B,BLOCKS,ITEMS};', registryContext);
const B = structuredClone(registryContext.__workerTestRegistry.B);

// Execute worldgen.js as it runs in a dedicated Worker: no page globals such as
// clamp(), document, or window are provided. This reproduces the original v29
// failure, where stronghold generation reached for a main-thread-only helper.
const messages = [];
const self = {
  importScripts() {},
  postMessage(message) { messages.push(message); },
};
const workerContext = {
  self,
  console,
  Math,
  Number,
  Date,
  Array,
  Map,
  Set,
  Uint8Array,
  Uint16Array,
  Int16Array,
  Int32Array,
  Float32Array,
  performance: { now: () => 0 },
};
workerContext.globalThis = workerContext;
vm.createContext(workerContext);
vm.runInContext(read('js/worldgen.js'), workerContext, { filename: 'js/worldgen.js' });

self.onmessage({ data: { type: 'init', seed: 12345, B, version: 18, dimension: 'overworld', features: {} } });
assert(messages.some(m => m.type === 'ready'), 'terrain worker did not acknowledge successful initialization');
self.onmessage({ data: { type: 'gen', cx: 0, cz: 0 } });
const chunk = messages.find(m => m.type === 'chunk');
assert(chunk, 'terrain worker did not return a generated chunk');
assert(chunk.data instanceof Uint16Array, 'terrain worker returned a non-Uint16Array chunk');
assert.equal(chunk.data.length, 16 * 16 * 128, 'terrain worker returned the wrong chunk dimensions');
assert(!messages.some(m => m.type === 'worker-error'), 'terrain worker emitted an error');

const source = read('js/01-world-core.js');
assert(source.includes("if(data.type==='worker-error')"), 'main thread does not handle worker-reported errors');
assert(source.includes('failTerrainWorkers(epoch'), 'main thread does not have a worker-failure fallback');
console.log('PASS: isolated terrain worker initializes, generates a 32,768-cell chunk, and reports worker errors to the fallback handler.');

// The v32 realm overhaul is a different generator path from the Overworld.
// Exercise it through the same isolated Worker handler so realm-only reference
// errors cannot hide behind the main-thread fallback.
const realmMessages=[];
const realmSelf={importScripts(){},postMessage(message){realmMessages.push(message);}};
const realmWorkerContext={self:realmSelf,console,Math,Number,Date,Array,Map,Set,Uint8Array,Uint16Array,Int16Array,Int32Array,Float32Array,performance:{now:()=>0}};
realmWorkerContext.globalThis=realmWorkerContext;
vm.createContext(realmWorkerContext);
vm.runInContext(read('js/worldgen.js'),realmWorkerContext,{filename:'js/worldgen.js#outerend'});
realmSelf.onmessage({data:{type:'init',seed:12345,B,version:2,dimension:'outerend',features:{}}});
assert(realmMessages.some(m=>m.type==='ready'),'Outer Realm terrain worker failed to initialize');
const realmApi=realmSelf.MinerCraftWorldgen;
const realmGen=realmApi.makeGen(12345,B,2,'outerend',{});
assert.equal(realmGen.realmGen,2,'Outer Realm v2 generator was not selected');
assert.equal(realmGen.statues.length,4,'Outer Realm must provide four statue model anchors');
assert.deepEqual({...realmGen.arrival},{x:.5,y:62,z:57.5},'Outer Realm arrival terrace changed');
assert.deepEqual({...realmGen.arena},{x:0,y:86,z:0,r:23},'sky-island arena position changed');
function realmBlock(x,y,z){const d=realmGen.genChunk(x>>4,z>>4);return d[(x&15)+((z&15)<<4)+(y<<8)];}
assert(realmBlock(0,86,0)>0,'sky-island arena deck is missing');
assert(realmBlock(0,61,57)>0,'arrival bridge/terrace is missing');
assert(realmBlock(0,60,68)>0,'realm gateway footing is missing');
assert.equal(realmBlock(0,61,68),0,'realm gateway opening must remain clear');
for(let cz=-6;cz<=6;cz++)for(let cx=-6;cx<=6;cx++){
  realmSelf.onmessage({data:{type:'gen',cx,cz}});
  const last=realmMessages[realmMessages.length-1];
  assert.equal(last.type,'chunk',`Outer Realm worker failed at ${cx},${cz}: ${last.message||last.type}`);
  assert(last.data instanceof Uint16Array&&last.data.length===32768,'Outer Realm worker returned a malformed chunk');
}
assert(!realmMessages.some(m=>m.type==='worker-error'),'Outer Realm worker emitted a generation error');
assert(/dimension==='outerend'\?1:clamp/.test(source),'Outer Realm worker count is not bounded to one');
assert(/initialization timed out/.test(source),'terrain worker startup handshake has no timeout');
console.log('PASS: isolated Outer Realm worker initializes and generates 169 chunks; sky-island, bridge, arrival, gateway and statue anchors are present.');
