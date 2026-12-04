/* Developer checks: node tests/quality-regression.cjs. No player build step.
 * These supplement the Chromium player-control evidence in the HTML changelog.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.join(__dirname,'..');
const htmlSource=fs.readFileSync(path.join(root,'index.html'),'utf8');
const declaredScripts=[...htmlSource.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]);
const expectedScripts=[
 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','js/devtools/canvas-texture-registry.js',
 'js/00-foundation.js','js/assets/01-procedural-textures.js','js/assets/02-item-art.js','js/worldgen.js',
 'js/01-world-core.js','js/02-rendering-streaming.js','js/03-player-interaction.js','js/04-world-systems.js',
 'js/05-interface.js','js/06-simulation-entities.js','js/07-world-content.js','js/08-feature-expansions.js',
 'js/09-engine-accessibility.js','js/13-life-rails-food-and-art.js','js/assets/03-external-textures.js','js/assets/04-full-visual-textures.js','js/10-boot-multiplayer.js','js/11-world-improvements.js','js/12-deepdark-redstone-commands.js','js/14-last-horizon.js','js/15-elder-dragon-overhaul.js','js/16-v33-reliability-fixes.js','js/devtools/texture-export.js'
];
assert.deepEqual(declaredScripts,expectedScripts,'entrypoint script order changed');
assert(fs.existsSync(path.join(root,'js/16-v33-reliability-fixes.js')),'v33 runtime reliability patch is missing');
assert(/const CACHE = 'minercraft-v33'/.test(fs.readFileSync(path.join(root,'sw.js'),'utf8')),'service worker cache was not bumped for v33');
const stylesheets=[...htmlSource.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map(m=>m[1]);
assert.deepEqual(stylesheets,['styles/main.css'],'entrypoint stylesheet reference changed');
assert(fs.existsSync(path.join(root,'styles/main.css')),'main stylesheet is missing');
const gameFiles=expectedScripts.filter(p=>p.startsWith('js/')&&p!=='js/worldgen.js');
const source=gameFiles.map(p=>fs.readFileSync(path.join(root,p),'utf8')).join('\n');
const generation=fs.readFileSync(path.join(root,'js/worldgen.js'),'utf8');
const featureSource=fs.readFileSync(path.join(root,'js/08-feature-expansions.js'),'utf8');
const accessibilitySource=fs.readFileSync(path.join(root,'js/09-engine-accessibility.js'),'utf8');
const entitiesSource=fs.readFileSync(path.join(root,'js/06-simulation-entities.js'),'utf8');
const worldCoreSource=fs.readFileSync(path.join(root,'js/01-world-core.js'),'utf8');
const multiplayerSource=fs.readFileSync(path.join(root,'js/10-boot-multiplayer.js'),'utf8');
// Mesh workers must read their shared mesher implementation from the external
// world-core module; external script elements have empty .textContent.
assert(!/document\.scripts\[document\.scripts\.length-1\]\.textContent/.test(entitiesSource),'mesh workers must not read code from the last script element');
assert(/function getMeshWorkerPrefix\(\)[\s\S]{0,900}fetch\(sourceURL\)/.test(entitiesSource),'mesh worker source must be fetched from the world-core module');
const mesherStart=worldCoreSource.indexOf('const PADW ='),mesherEnd=worldCoreSource.indexOf('let meshStats =');
assert(mesherStart>=0&&mesherEnd>mesherStart,'world-core must retain the mesher worker source boundaries');
assert(worldCoreSource.slice(mesherStart,mesherEnd).includes('function buildBlockTables'),'worker source prefix must include buildBlockTables');
assert(/async function startMeshingWorkers\(/.test(entitiesSource),'mesher worker initialization must await its external source');
assert(/if\(startToken!==meshWorkerStartToken\|\|!CONFIG\.meshingWorkers\)return/.test(entitiesSource),'stale asynchronous worker initialization must be cancelled');
assert(/let ctx=null,[^;]*audioUnlocked=false/.test(entitiesSource)&&/if\(!audioUnlocked\) return null/.test(entitiesSource),'audio context creation must wait for a user gesture');
assert(/master\.channelCount\s*=\s*2;\s*master\.channelCountMode\s*=\s*'explicit'/.test(entitiesSource),'shared audio mix must keep a stable stereo channel layout');
const textureLoader=fs.readFileSync(path.join(root,'js/assets/03-external-textures.js'),'utf8');
const fullVisualLoader=fs.readFileSync(path.join(root,'js/assets/04-full-visual-textures.js'),'utf8');
const textureExporter=fs.readFileSync(path.join(root,'js/devtools/texture-export.js'),'utf8');
assert(/async function loadExternalTextureOverrides\(/.test(textureLoader),'external texture loader is missing');
assert(/TEX\[name\] !== index/.test(textureLoader),'external texture loader must validate stable texture slots');
assert(/if \(response\.status === 404\) return 0/.test(textureLoader),'missing optional texture pack must leave procedural textures active');
assert(/await loadExternalTextureOverrides\(\)/.test(multiplayerSource),'game startup must await optional external texture overrides');
assert(/fetchFullVisualExportManifest/.test(fullVisualLoader)&&/loadFullExportTileTextures/.test(fullVisualLoader),'full export atlas and standalone tile loader is missing');
assert(/loadFullExportStandaloneTextures/.test(fullVisualLoader)&&/prewarmFullExportTextureSources/.test(fullVisualLoader),'standalone CanvasTexture and lazy-asset loader is missing');
assert(/data-texture/.test(fullVisualLoader)&&/ICONS/.test(fullVisualLoader)&&/GUI/.test(fullVisualLoader),'full export loader must apply data textures, cached item icons, and GUI images');
assert(multiplayerSource.indexOf('prewarmFullExportTextureSources()') < multiplayerSource.indexOf('await loadFullExportStandaloneTextures(fullVisualManifest)'),'lazy standalone textures must be generated before exported images are applied');
assert(multiplayerSource.indexOf('await loadExternalTextureOverrides()') < multiplayerSource.indexOf('buildBlockTables(); makeMaterials()'),'PNG overrides must be applied before GPU materials and block tables are built');
assert(/exportMinercraftTextureSource/.test(textureExporter),'developer atlas and slot-map exporter is missing');
assert(fs.existsSync(path.join(root,'tools/texture-pipeline/minercraft_texture_pipeline.py')),'Python texture pipeline is missing');
assert(fs.existsSync(path.join(root,'tools/texture-pipeline/README.md')),'texture pipeline guide is missing');
assert(/muffle\.channelCount\s*=\s*2;\s*muffle\.channelCountMode\s*=\s*'explicit'/.test(entitiesSource),'master BiquadFilterNode must use a stable stereo channel layout');
// Cross-file message handler wrappers must not run before their base handlers exist.
assert(!/const _[hc]=net(?:Host|Client)OnMsg/.test(featureSource),'feature extensions must not wrap multiplayer handlers before the multiplayer file loads');
assert(!/const _ap=attackPlayer/.test(featureSource),'feature extensions must not wrap attackPlayer before the multiplayer file loads');
assert(!/const _mb=updateModeButton/.test(featureSource),'feature extensions must not wrap updateModeButton before the multiplayer file loads');
assert(/function updateModeButton\(\)[\s\S]{0,350}const _mb=updateModeButton/.test(multiplayerSource),'updateModeButton override must follow its base declaration in the multiplayer file');
assert(/function attackPlayer\(\)\s*\{[\s\S]{0,180}player\.mode==='spectator'/.test(multiplayerSource),'attackPlayer must preserve the spectator-mode guard in its base implementation');
assert(!/const _snap=netSnapshot/.test(featureSource),'decor snapshot extension must be deferred until netSnapshot exists');
assert(!/const _[hc]=net(?:Host|Client)OnMsg/.test(accessibilitySource),'accessibility extensions must not wrap multiplayer handlers before the multiplayer file loads');
const wrapperAt=multiplayerSource.indexOf('/*\n * Cross-feature multiplayer extensions.');
assert(wrapperAt>multiplayerSource.indexOf('function netHostOnMsg(')&&wrapperAt>multiplayerSource.indexOf('function netClientOnMsg('),'multiplayer extensions must follow their base handlers');
for(const token of ['atomicHostMsg','atomicClientMsg','netSnapshot','decorApply','cxClientMsg'])assert(multiplayerSource.slice(wrapperAt).includes(token),`deferred multiplayer extension missing: ${token}`);
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const SEA_LEVEL=62;
const LEGACY={"registry":"ddb4ac45a5812df58b39f4145395f0fdb73c782a40fd0ebdeca3c15238ef5b3c","hashes":[[1,12345,"overworld",0,0,"2c3bacc6a551e06a0e77bfb9082d1043ff843b2b09eedeb8d0996925e1987b0e"],[1,12345,"overworld",-1,2,"022e5fa067eca2e6c6d49938f4e4decb7d544ff97184865e6a13b042c4968aa2"],[1,12345,"overworld",15,-31,"18a1bb8a7c8da90e53370083710eb51b9f899490e02d9a7e04677f8ce89a393d"],[1,12345,"overworld",100,100,"91f8f8756f029554044f08ebdc523139584505e153b52bdeb2b816101e23d4da"],[1,12345,"nether",0,0,"64c7e75fef608125a0534ff39aa881d0dc77463d1fe38157cf57343630a01b2b"],[1,12345,"nether",-1,2,"6b1219efeb0424d17c2e2c1c3176c1ce6f1cbb4ae7d4df71f30fb2a988282a5b"],[1,12345,"nether",15,-31,"dcb75d77d2be4bb6fd6442493eb203c2d642607055b5050ebd3ea74dc22e024e"],[1,12345,"nether",100,100,"3606423f0994dafaac792f8b6fc8cb85acd650aa817150b7b080d942d59805eb"],[1,42,"overworld",0,0,"e85b8f534dc517fd3abc6bb86760b77829b804ef7483a798ceda9e875ef1e5e7"],[1,42,"overworld",-1,2,"ae6078b987d635fd2703d56690128939a689b9302e89c1fc6c02e5fb3f673115"],[1,42,"overworld",15,-31,"ed8ef6d809ac1bfa30e0e24b86c7d18eb748d9cc523cacdc41486ef21d3f6af0"],[1,42,"overworld",100,100,"f975a926f983cc33059d8c875df3eaafe5f1f4245abed839e442fa546a102085"],[1,42,"nether",0,0,"bf929c6691b67ce98da9317dddc80479ccfbdc6fb9a98d9a1a5cd5a4dde141a1"],[1,42,"nether",-1,2,"00205d5ff0bad125a0f52ac121a845701f8b89fbbabb5a4d9197b471e2c40cfc"],[1,42,"nether",15,-31,"a027e43aa6fd23416dffc2bf0f73455f70d3038b90cf8731dc50899dfee37e23"],[1,42,"nether",100,100,"5991392a97888288d3fffeec0bf65be1fcffe1e48393d89b657f8ade6073cc0e"],[1,-98765,"overworld",0,0,"3224695584596f2ea90572ce1e23c25fed7e8c5fcc17227c70f17a3a82e99ceb"],[1,-98765,"overworld",-1,2,"d60b41f12d236447760dc7007f21c97d48ecd8f3ee6be1042a0ffd6f13546e32"],[1,-98765,"overworld",15,-31,"eeda594ce9d5f22bd9930dc4e7cb86ebaea2573020c4f2e0428663d517659256"],[1,-98765,"overworld",100,100,"502206ba2eca2b5836085a74d5ef8b76a0dbad72d222f8383678914296251455"],[1,-98765,"nether",0,0,"706017ae2bffda081ba3039677a2c7ffad98723152d1ec483234237294937f44"],[1,-98765,"nether",-1,2,"5950c4510226016a258ff9e2a45165c2f245ea014536f183f52dea8498d7319c"],[1,-98765,"nether",15,-31,"05f316f4a421b9a71206ba22a05fee3c276eb4ff3568c613d12fd2f02508d3c0"],[1,-98765,"nether",100,100,"a0a0cc5b45cc0b33543b308f8e79110f52efe6e4b0df54a9417490bca69bbee3"],[2,12345,"overworld",0,0,"763896d3f00250a133cd12bcef77f14f07b586b401d26f285e33cbe11010518d"],[2,12345,"overworld",-1,2,"e78fb4956b849d3c2355592a7796323e63caf7258109bbc25db5cc5f7b9ff513"],[2,12345,"overworld",15,-31,"9f3801aa68e7013b40fd25e8e580451db3dd4555c42db85a120338923d97084f"],[2,12345,"overworld",100,100,"052924b0309b6895873cccc925a2f063138858c216ea01646528a03ea06cee49"],[2,12345,"nether",0,0,"64c7e75fef608125a0534ff39aa881d0dc77463d1fe38157cf57343630a01b2b"],[2,12345,"nether",-1,2,"6b1219efeb0424d17c2e2c1c3176c1ce6f1cbb4ae7d4df71f30fb2a988282a5b"],[2,12345,"nether",15,-31,"dcb75d77d2be4bb6fd6442493eb203c2d642607055b5050ebd3ea74dc22e024e"],[2,12345,"nether",100,100,"3606423f0994dafaac792f8b6fc8cb85acd650aa817150b7b080d942d59805eb"],[2,42,"overworld",0,0,"e944fba1dfd7b178d7087bedab192396195ad04589ef1cad63e6241a0902f611"],[2,42,"overworld",-1,2,"df89345b71222785f3dab2cf8fb2c07f065d4689aad7cf1fafc7a8c852eeb0df"],[2,42,"overworld",15,-31,"b65ad714aa330cd797eb47e763c386a72530f4565378519eb50b614927378d95"],[2,42,"overworld",100,100,"11fcb2b0f7b8e37a7291c4957000ce81cde98ded134199367b10fea008020f27"],[2,42,"nether",0,0,"bf929c6691b67ce98da9317dddc80479ccfbdc6fb9a98d9a1a5cd5a4dde141a1"],[2,42,"nether",-1,2,"00205d5ff0bad125a0f52ac121a845701f8b89fbbabb5a4d9197b471e2c40cfc"],[2,42,"nether",15,-31,"a027e43aa6fd23416dffc2bf0f73455f70d3038b90cf8731dc50899dfee37e23"],[2,42,"nether",100,100,"5991392a97888288d3fffeec0bf65be1fcffe1e48393d89b657f8ade6073cc0e"],[2,-98765,"overworld",0,0,"a2b798cba5e624c20d13a79f7325a8a5848b39376dde3f33afddcbaba338821b"],[2,-98765,"overworld",-1,2,"bce0d9ddd9e9c216dfb6717c291b8465a7924c77ec2ee3e6bb058f9777791729"],[2,-98765,"overworld",15,-31,"d61c98f9f6ee8af2249de72997e48c13cdd53bbd12b7fc86de5ff3b66c853f45"],[2,-98765,"overworld",100,100,"0e9facaa3a836f7e9e38f550fdbd71ad99c37ab68ff1a088af45cc8089146218"],[2,-98765,"nether",0,0,"706017ae2bffda081ba3039677a2c7ffad98723152d1ec483234237294937f44"],[2,-98765,"nether",-1,2,"5950c4510226016a258ff9e2a45165c2f245ea014536f183f52dea8498d7319c"],[2,-98765,"nether",15,-31,"05f316f4a421b9a71206ba22a05fee3c276eb4ff3568c613d12fd2f02508d3c0"],[2,-98765,"nether",100,100,"a0a0cc5b45cc0b33543b308f8e79110f52efe6e4b0df54a9417490bca69bbee3"]]};
for(const match of htmlSource.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!/type=|src=/.test(match[1]))new vm.Script(match[2]);
for(const file of gameFiles)new vm.Script(fs.readFileSync(path.join(root,file),'utf8'),{filename:file});
new vm.Script(source,{filename:'combined-game-scripts.js'});
new vm.Script(generation,{filename:'js/worldgen.js'});
assert(!/id="soundpack"/.test(htmlSource),'sound pack must stay in assets/sounds/, not embedded in index.html');
assert(!/id="worldgen-src"/.test(htmlSource),'world generation must stay in js/worldgen.js');
{const dir=path.join(root,'assets','sounds'),keys=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).sounds.slice().sort(),h=crypto.createHash('sha256');
 for(const k of keys)h.update(Buffer.concat([Buffer.from(k+'\0'),fs.readFileSync(path.join(dir,k+'.ogg'))]));
 assert.equal(keys.length,127,'sound manifest count changed');
 assert.equal(h.digest('hex'),'b8d2be862b3e28825e727e7876e7671f7162a58bbf6df7f91cbf42f83f5feff5','sound pack files changed');}
const context={};vm.createContext(context);
vm.runInContext(source.slice(source.indexOf('const B = {};'),source.indexOf('const isBlockId ='))+';globalThis.registry={B,BLOCKS,ITEMS};',context);
const {B,BLOCKS,ITEMS}=context.registry;
// Ids 0-255 are the original blocks (unchanged), 256-511 belong to items only, and
// new blocks append from 512. The extension hashes pin the first 401 new ids; later
// blocks may only be appended after them.
const legacy=BLOCKS.slice(0,256);assert.equal(legacy.length,256);assert(legacy.every((b,i)=>b&&b.id===i));
assert.equal(digest(JSON.stringify(legacy.map(b=>[b.id,b.name]))),LEGACY.registry,'saved block IDs/names changed');
for(let i=256;i<512;i++)assert(!BLOCKS[i],'block ids 256-511 are reserved for items');
assert(BLOCKS.length<=1404,'block registry exceeded its reserved range');for(let i=512;i<1024;i++)assert(BLOCKS[i]&&BLOCKS[i].id===i,'extended block ids 512-1023 must be contiguous');for(const id of [1400,1401,1402,1403])assert(BLOCKS[id]&&BLOCKS[id].id===id,'reserved rail block ID is missing or changed');for(let i=1024;i<1400;i++)assert(!BLOCKS[i],'reserved high item range must not be used by blocks');
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,909).map(b=>[b.id,b.name]))),'f245d780f7538ab90f3f79e6525d6564e5399178ea04a32f79943ea23f672805','extended block IDs/names changed');
// Uranium update appended 909-912 (ores, raw block, enrichment table).
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,913).map(b=>[b.id,b.name]))),'0b585e8c976fd2357e46b634a0dcbab7fa928e2c98aedd8fdbdc89c75beb548a','uranium block IDs/names changed');
// The Nether Update appended 913-950 (nylium, fungi, vines, gold ore, debris, bastion stone, netherite, shapes).
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,951).map(b=>[b.id,b.name]))),'e0f1d3313282580f03fbbf768c5e21a974da6699e55d38b8abf1dbdd6d5705ca','Nether Update block IDs/names changed');
// Gravestones appended 951-954 (one directional block).
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,955).map(b=>[b.id,b.name]))),'c440a903bb5562eaf3079ac51c52f583f0f62e15398a0fefa80ecdfd56eac3ba','gravestone block IDs/names changed');
// The Atomic Age appended 955-984 (armory, silo and test-site blocks, the bomb, blast scars, the Fission Gate).
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,985).map(b=>[b.id,b.name]))),'85f22a4d78a39c7cec7649c19f02f024f604f0aaf174cf9e648b1e5c167b62af','Atomic Age block IDs/names changed');
// Fire appended 985.
// Workshop blocks (986-989: anvil, campfire, lectern, bell) and the Ocean Update (990-1001) appended after it.
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,1002).map(b=>[b.id,b.name]))),'a3afdbe904de5e098c502f20bd88aa0854578878bed78d328c3ec3c1ae78e6fa','workshop/ocean block IDs/names changed');
// The Outer Realm (1002-1012): biome ground and flora, glowcap caps, rimeglass and the heart pedestals.
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,1013).map(b=>[b.id,b.name]))),'f4df6cddb652d02ac70b0f1ade2ae7a68a288d8c91750e550bba842869e7afcd','Outer Realm block IDs/names changed');
assert.equal(digest(JSON.stringify(BLOCKS.slice(512,986).map(b=>[b.id,b.name]))),'10cb8d79105bb50214acdf16499379886733a8834a8d3b2eea72963e39b86d38','fire block ID/name changed');
// Items live in 256-511 and, since that range filled up, in 1024-2047 (above every block id).
for(const id of Object.keys(ITEMS).map(Number))assert((id>=256&&id<512||id>=1024&&id<2048)&&!BLOCKS[id],'item ids live in 256-511 or 1024-2047');
// Items defined outside section 2 (boats, spawn eggs) must not reuse a section-2 item id.
{const reg=source.slice(source.indexOf('const B = {};'),source.indexOf('const isBlockId =')),rest=source.replace(reg,''),later=[...rest.matchAll(/defItem\((\d+),/g)].map(m=>+m[1]);
 const eggs=JSON.parse(rest.match(/const SPAWN_EGGS=(\[[^\]]*\])/)[1].replace(/'/g,'"')).map((_,i)=>400+i);
 for(const id of [...later,...eggs])assert(!ITEMS[id]&&!BLOCKS[id],'item id '+id+' is defined twice');
 assert.equal(new Set(later).size,later.length,'duplicate late item ids');}
vm.runInThisContext(generation,{filename:'js/worldgen.js'});
const make=globalThis.MinerCraftWorldgen.makeGen;
// Exercise the worker branch with the exact same source used by the page.
{
 const replies=[];
 const workerContext={Uint8Array,Uint16Array,importScripts(){},postMessage(message){replies.push(message);}};
 vm.createContext(workerContext);vm.runInContext(generation,workerContext);
 assert.equal(typeof workerContext.onmessage,'function','worldgen worker message handler missing');
 workerContext.onmessage({data:{type:'init',seed:42,B,version:3,dimension:'overworld'}});
 assert(replies.some(message=>message.type==='ready'),'worldgen worker did not acknowledge initialization');
 workerContext.onmessage({data:{type:'gen',cx:0,cz:0}});
 const chunkReply=replies.find(message=>message.type==='chunk');
 assert(chunkReply,'worldgen worker did not reply to a chunk request');
 assert.equal(chunkReply.data.length,32768);
 assert(!replies.some(message=>message.type==='worker-error'),'worldgen worker reported an error');
}
// Generators 3-7 shipped too, so their chunks are pinned like 1 and 2.
const SHIPPED=[[3,42,"overworld",0,0,"24e17454845ff84a70d3aa7618f01695c92f1c1fe4f4e6b403c5b57a104a7bd0"],[3,42,"overworld",-1,2,"5623be49c8e9fba17fcd348286824e78a45375b70cba7b4767f9fc2b8563082f"],[3,42,"overworld",15,-31,"2f4af8810ce00fd906b1911c26e69cef3a60a72f9f120bfa5bb0d19e1ee856bd"],[3,42,"overworld",100,100,"3b151d80a8d85c18049a2400a8547312e1d94dfe3d566f2ebe630898390cafa7"],[3,42,"nether",0,0,"e58f5906f4cf6b0522123044e444a12ec60d5ed2579405d957a9c333f418bf63"],[3,42,"nether",-1,2,"4bdc386a85c46910ccf7f89acddb00e2d236c61ddbca6472ccfbefc90b7001f1"],[3,42,"nether",15,-31,"844715a027bc49c1fee53af19740414cdad3ef08199512cf8146ebaee597b3fa"],[3,42,"nether",100,100,"2fbe84782b41fb12b15ffb722f1d850702c81988b2444d0b11d77e1968b56b92"],[3,12345,"overworld",0,0,"ed5e700e63eb276ab90f461d5fa0f1d75b58c30f00d2ebbef6b71e62903f68b9"],[3,12345,"overworld",-1,2,"2a824f11ba233895013c1fa371c65f41bd0c98d7921d922ed0215478968e1ab1"],[3,12345,"overworld",15,-31,"c2a1bc6ec9d6562a447044351da751fbd55c22661924d6339968931b295af95a"],[3,12345,"overworld",100,100,"d520315f10a958e7d6883e193407f1bfd2636c206d343b0a0998b61e6b25779a"],[3,12345,"nether",0,0,"a9ee6c4fb19c15bdd066661031a41b056249b684bce47a56a0a0be3a1e0d8e0e"],[3,12345,"nether",-1,2,"e62471909c6118168d21f46d7b150d3bd5d902112761c109d29c43e2080575c4"],[3,12345,"nether",15,-31,"8896efbb145ca7787717257e2990801085f319a4a136e8718cc559747237f249"],[3,12345,"nether",100,100,"ea5ea9ad1762819ed9fccca7c6d9786512870d65e337d700a3c74a2a35a70dba"],[3,-98765,"overworld",0,0,"632df24c2e171b1bf1dfb729bbcffac958a1f39149ea62235149c35a992d4d62"],[3,-98765,"overworld",-1,2,"60634c3be16fdb647601fe9416d26710b266e26ad9c1eb359a1bace75eb67ea1"],[3,-98765,"overworld",15,-31,"fb8f4e52c2b1c447f3dc312b1925f8207b5c2e39ab5b121660db9d72b0166026"],[3,-98765,"overworld",100,100,"0128fc019d4399668571bf356d3975d96463ae19e66094d0fa74088609c71c58"],[3,-98765,"nether",0,0,"ae2e8c33b633e28b7a550a4e41fb5094559c357946c8b7536ae185ff66f365aa"],[3,-98765,"nether",-1,2,"c70fbee40ff63da10b8abdbbc1ec83985d03b19d77999da37eaa6f25be09545b"],[3,-98765,"nether",15,-31,"5de3027e29eee2aa28ac8df7a41308ceb1ea4483fa42505e6b78e93403027141"],[3,-98765,"nether",100,100,"a79660ecf465e7bd142349a5ed602d66c74dcc670bd44c269ada8f06ac82e602"],[4,42,"overworld",0,0,"b6f65147d7f335dd4afd34c1eff8a5272df51c30114046651d445a4a59b341c1"],[4,42,"overworld",-1,2,"a8da151fa88e8ed1bd638c3477ce43b1efe37c7fa6c91718724de59626389642"],[4,42,"overworld",15,-31,"606c0ab0c2108662c7c861ab258a2188ff5e12c816fcc543350d62cb33bd2530"],[4,42,"overworld",100,100,"cde5650f03ff7b514aae2bb574465e808c97149bbfc818b1b6197e3fcc9b22b0"],[4,42,"nether",0,0,"4dacfd22a4aa0a6a093e477d96c2fc43fdb5a91a3e29b8619acc5e056bc3859d"],[4,42,"nether",-1,2,"4f61c7b0920b7272ad8a1f5eacebfa35e88d64c4dcac10ed5d9835db3491acb9"],[4,42,"nether",15,-31,"909b78cc3609af755b1da73a7cb7ea9f84bd3e53d0e70123be2824f5d23d41b6"],[4,42,"nether",100,100,"49c8baf8b16b50ba4d70258a9e618425e3786d5eea3bb1517d23594616a68fd2"],[4,12345,"overworld",0,0,"72d1314fd1e57907a74ab70ecafbd975300a9fea354bb53456a04f154d9efd0e"],[4,12345,"overworld",-1,2,"0f08d22f927c74ac7bfbc7219b6512c7973335584cb14df9a36ee77dddd708b8"],[4,12345,"overworld",15,-31,"b45da11b49ab2b83d4e3314d5bf0f35e2e7da9f9c4cddcdd2866f16c58f35d5c"],[4,12345,"overworld",100,100,"0f39de89da91b003e3fdf8a56d1a20bd29be4e9949c10b8f57d1843047922bba"],[4,12345,"nether",0,0,"8aa8473fb7b6f6e23cc1f9b3413def5bfc8bd6c7857f5e182858b8bd168a0867"],[4,12345,"nether",-1,2,"b09a31abde9a5f38c06a2d922c2e7ac0cbe501962990bfa0e551f937870f7241"],[4,12345,"nether",15,-31,"ecf24bb8f269df981fa0747edf21a95f0d430e9dba74698b0470e484963f21bb"],[4,12345,"nether",100,100,"0e4852308135eb9167e544c9c4ab484990676f2b823f554ef0edc5b7ee2377e0"],[4,-98765,"overworld",0,0,"d625218af3fc71a626aa72e3e775061b2f33aa98c89bc6ca22b5abb5c09f36b3"],[4,-98765,"overworld",-1,2,"3e64556bae46066e9d28e258d7374516503929482edf3a705367717ca4442a22"],[4,-98765,"overworld",15,-31,"a600c858617063e17753ce73cb32e845054e544e1ba3beaeb5aaf0f99e6d115a"],[4,-98765,"overworld",100,100,"78b610ccb3143c0523910dd57eab5c59689a65f8e81feb8509927f8841bd61ef"],[4,-98765,"nether",0,0,"096578496318c71f099e06bef4112cf8309eaf0f3f64a47538d98692e326d56d"],[4,-98765,"nether",-1,2,"e887c6290dec080f1c8a22b0d105ced0f7af0d27cf2478084bc3d75a356727c8"],[4,-98765,"nether",15,-31,"8e0153660e90319f404ce10fb39307affd7d6cde95dd117e5ff1ed6a9fbec10a"],[4,-98765,"nether",100,100,"ce8e0d9bb780d74bc1025af253a26f95a41f21777bee8e328a1e0244f8f609cf"],[5,42,"overworld",0,0,"b6f65147d7f335dd4afd34c1eff8a5272df51c30114046651d445a4a59b341c1"],[5,42,"overworld",-1,2,"a8da151fa88e8ed1bd638c3477ce43b1efe37c7fa6c91718724de59626389642"],[5,42,"overworld",15,-31,"ffa79dd0d5e4e3f63b0cb2f5c45215199dcb6baee32bc7463b9e0e56cffff208"],[5,42,"overworld",100,100,"cde5650f03ff7b514aae2bb574465e808c97149bbfc818b1b6197e3fcc9b22b0"],[5,42,"nether",0,0,"4dacfd22a4aa0a6a093e477d96c2fc43fdb5a91a3e29b8619acc5e056bc3859d"],[5,42,"nether",-1,2,"4f61c7b0920b7272ad8a1f5eacebfa35e88d64c4dcac10ed5d9835db3491acb9"],[5,42,"nether",15,-31,"909b78cc3609af755b1da73a7cb7ea9f84bd3e53d0e70123be2824f5d23d41b6"],[5,42,"nether",100,100,"49c8baf8b16b50ba4d70258a9e618425e3786d5eea3bb1517d23594616a68fd2"],[5,12345,"overworld",0,0,"72d1314fd1e57907a74ab70ecafbd975300a9fea354bb53456a04f154d9efd0e"],[5,12345,"overworld",-1,2,"0f08d22f927c74ac7bfbc7219b6512c7973335584cb14df9a36ee77dddd708b8"],[5,12345,"overworld",15,-31,"b45da11b49ab2b83d4e3314d5bf0f35e2e7da9f9c4cddcdd2866f16c58f35d5c"],[5,12345,"overworld",100,100,"0f39de89da91b003e3fdf8a56d1a20bd29be4e9949c10b8f57d1843047922bba"],[5,12345,"nether",0,0,"8aa8473fb7b6f6e23cc1f9b3413def5bfc8bd6c7857f5e182858b8bd168a0867"],[5,12345,"nether",-1,2,"b09a31abde9a5f38c06a2d922c2e7ac0cbe501962990bfa0e551f937870f7241"],[5,12345,"nether",15,-31,"ecf24bb8f269df981fa0747edf21a95f0d430e9dba74698b0470e484963f21bb"],[5,12345,"nether",100,100,"0e4852308135eb9167e544c9c4ab484990676f2b823f554ef0edc5b7ee2377e0"],[5,-98765,"overworld",0,0,"25137cab731428f42becd05080b78bd9e5f3541125465655e861803ad89a894a"],[5,-98765,"overworld",-1,2,"e75943b1d5056c81756de800b3aa9b996e32bc7200f4512753dc777f62ac615d"],[5,-98765,"overworld",15,-31,"a600c858617063e17753ce73cb32e845054e544e1ba3beaeb5aaf0f99e6d115a"],[5,-98765,"overworld",100,100,"78b610ccb3143c0523910dd57eab5c59689a65f8e81feb8509927f8841bd61ef"],[5,-98765,"nether",0,0,"096578496318c71f099e06bef4112cf8309eaf0f3f64a47538d98692e326d56d"],[5,-98765,"nether",-1,2,"e887c6290dec080f1c8a22b0d105ced0f7af0d27cf2478084bc3d75a356727c8"],[5,-98765,"nether",15,-31,"8e0153660e90319f404ce10fb39307affd7d6cde95dd117e5ff1ed6a9fbec10a"],[5,-98765,"nether",100,100,"ce8e0d9bb780d74bc1025af253a26f95a41f21777bee8e328a1e0244f8f609cf"],[6,42,"overworld",0,0,"b6f65147d7f335dd4afd34c1eff8a5272df51c30114046651d445a4a59b341c1"],[6,42,"overworld",-1,2,"a8da151fa88e8ed1bd638c3477ce43b1efe37c7fa6c91718724de59626389642"],[6,42,"overworld",15,-31,"3a84ef056850c50e853b4ed5ea7c24bb75db005f035a6e57851b911c5b9d1781"],[6,42,"overworld",100,100,"cde5650f03ff7b514aae2bb574465e808c97149bbfc818b1b6197e3fcc9b22b0"],[6,42,"nether",0,0,"4dacfd22a4aa0a6a093e477d96c2fc43fdb5a91a3e29b8619acc5e056bc3859d"],[6,42,"nether",-1,2,"4f61c7b0920b7272ad8a1f5eacebfa35e88d64c4dcac10ed5d9835db3491acb9"],[6,42,"nether",15,-31,"909b78cc3609af755b1da73a7cb7ea9f84bd3e53d0e70123be2824f5d23d41b6"],[6,42,"nether",100,100,"49c8baf8b16b50ba4d70258a9e618425e3786d5eea3bb1517d23594616a68fd2"],[6,12345,"overworld",0,0,"72d1314fd1e57907a74ab70ecafbd975300a9fea354bb53456a04f154d9efd0e"],[6,12345,"overworld",-1,2,"0f08d22f927c74ac7bfbc7219b6512c7973335584cb14df9a36ee77dddd708b8"],[6,12345,"overworld",15,-31,"b45da11b49ab2b83d4e3314d5bf0f35e2e7da9f9c4cddcdd2866f16c58f35d5c"],[6,12345,"overworld",100,100,"0f39de89da91b003e3fdf8a56d1a20bd29be4e9949c10b8f57d1843047922bba"],[6,12345,"nether",0,0,"8aa8473fb7b6f6e23cc1f9b3413def5bfc8bd6c7857f5e182858b8bd168a0867"],[6,12345,"nether",-1,2,"b09a31abde9a5f38c06a2d922c2e7ac0cbe501962990bfa0e551f937870f7241"],[6,12345,"nether",15,-31,"ecf24bb8f269df981fa0747edf21a95f0d430e9dba74698b0470e484963f21bb"],[6,12345,"nether",100,100,"0e4852308135eb9167e544c9c4ab484990676f2b823f554ef0edc5b7ee2377e0"],[6,-98765,"overworld",0,0,"25137cab731428f42becd05080b78bd9e5f3541125465655e861803ad89a894a"],[6,-98765,"overworld",-1,2,"e75943b1d5056c81756de800b3aa9b996e32bc7200f4512753dc777f62ac615d"],[6,-98765,"overworld",15,-31,"a600c858617063e17753ce73cb32e845054e544e1ba3beaeb5aaf0f99e6d115a"],[6,-98765,"overworld",100,100,"78b610ccb3143c0523910dd57eab5c59689a65f8e81feb8509927f8841bd61ef"],[6,-98765,"nether",0,0,"096578496318c71f099e06bef4112cf8309eaf0f3f64a47538d98692e326d56d"],[6,-98765,"nether",-1,2,"e887c6290dec080f1c8a22b0d105ced0f7af0d27cf2478084bc3d75a356727c8"],[6,-98765,"nether",15,-31,"8e0153660e90319f404ce10fb39307affd7d6cde95dd117e5ff1ed6a9fbec10a"],[6,-98765,"nether",100,100,"ce8e0d9bb780d74bc1025af253a26f95a41f21777bee8e328a1e0244f8f609cf"],[7,42,"overworld",0,0,"b6f65147d7f335dd4afd34c1eff8a5272df51c30114046651d445a4a59b341c1"],[7,42,"overworld",-1,2,"a8da151fa88e8ed1bd638c3477ce43b1efe37c7fa6c91718724de59626389642"],[7,42,"overworld",15,-31,"309d70bf5fdc062fa5b1626230f07c6597e22922a96b382869b0f1e2d26f585b"],[7,42,"overworld",100,100,"cde5650f03ff7b514aae2bb574465e808c97149bbfc818b1b6197e3fcc9b22b0"],[7,42,"nether",0,0,"4dacfd22a4aa0a6a093e477d96c2fc43fdb5a91a3e29b8619acc5e056bc3859d"],[7,42,"nether",-1,2,"4f61c7b0920b7272ad8a1f5eacebfa35e88d64c4dcac10ed5d9835db3491acb9"],[7,42,"nether",15,-31,"909b78cc3609af755b1da73a7cb7ea9f84bd3e53d0e70123be2824f5d23d41b6"],[7,42,"nether",100,100,"49c8baf8b16b50ba4d70258a9e618425e3786d5eea3bb1517d23594616a68fd2"],[7,12345,"overworld",0,0,"72d1314fd1e57907a74ab70ecafbd975300a9fea354bb53456a04f154d9efd0e"],[7,12345,"overworld",-1,2,"0f08d22f927c74ac7bfbc7219b6512c7973335584cb14df9a36ee77dddd708b8"],[7,12345,"overworld",15,-31,"b45da11b49ab2b83d4e3314d5bf0f35e2e7da9f9c4cddcdd2866f16c58f35d5c"],[7,12345,"overworld",100,100,"0f39de89da91b003e3fdf8a56d1a20bd29be4e9949c10b8f57d1843047922bba"],[7,12345,"nether",0,0,"8aa8473fb7b6f6e23cc1f9b3413def5bfc8bd6c7857f5e182858b8bd168a0867"],[7,12345,"nether",-1,2,"b09a31abde9a5f38c06a2d922c2e7ac0cbe501962990bfa0e551f937870f7241"],[7,12345,"nether",15,-31,"ecf24bb8f269df981fa0747edf21a95f0d430e9dba74698b0470e484963f21bb"],[7,12345,"nether",100,100,"0e4852308135eb9167e544c9c4ab484990676f2b823f554ef0edc5b7ee2377e0"],[7,-98765,"overworld",0,0,"25137cab731428f42becd05080b78bd9e5f3541125465655e861803ad89a894a"],[7,-98765,"overworld",-1,2,"e75943b1d5056c81756de800b3aa9b996e32bc7200f4512753dc777f62ac615d"],[7,-98765,"overworld",15,-31,"a600c858617063e17753ce73cb32e845054e544e1ba3beaeb5aaf0f99e6d115a"],[7,-98765,"overworld",100,100,"78b610ccb3143c0523910dd57eab5c59689a65f8e81feb8509927f8841bd61ef"],[7,-98765,"nether",0,0,"096578496318c71f099e06bef4112cf8309eaf0f3f64a47538d98692e326d56d"],[7,-98765,"nether",-1,2,"e887c6290dec080f1c8a22b0d105ced0f7af0d27cf2478084bc3d75a356727c8"],[7,-98765,"nether",15,-31,"8e0153660e90319f404ce10fb39307affd7d6cde95dd117e5ff1ed6a9fbec10a"],[7,-98765,"nether",100,100,"ce8e0d9bb780d74bc1025af253a26f95a41f21777bee8e328a1e0244f8f609cf"]];
LEGACY.hashes.push(...SHIPPED);
// Generator 8 shipped as the default before uranium (generator 9), so it is pinned too.
LEGACY.hashes.push([8,42,"overworld",0,0,"b6f65147d7f335dd4afd34c1eff8a5272df51c30114046651d445a4a59b341c1"],[8,42,"overworld",-1,2,"a8da151fa88e8ed1bd638c3477ce43b1efe37c7fa6c91718724de59626389642"],[8,42,"overworld",15,-31,"7c0918333efcaf756930d42a505d5e5c6c1bbc53cf9b6bb80f1f38d3b697b7a2"],[8,12345,"overworld",100,100,"0f39de89da91b003e3fdf8a56d1a20bd29be4e9949c10b8f57d1843047922bba"],[8,-98765,"overworld",-7,3,"ab85371f9c4eefcb99c9a28c563e2ba45c52f401a559b68e34752287756f376b"]);
// Generator 9 shipped as the default before the Nether Update (generator 10), so it is pinned too.
LEGACY.hashes.push([9,42,"overworld",0,0,"e6929bff97b706532b165fbee6bbcae0d8194dfe25cef5575d2ea563fc8f527a"],[9,42,"overworld",15,-31,"0c91801bcc59fa267a289b7f966785d10bc658e2f346d3b7fbbafba7079186e9"],[9,12345,"overworld",100,100,"eb89145efbb715b55ac174ade69d02189fd1f6b144d40eede0def53fad6dc1c2"],[9,-98765,"overworld",-7,3,"09f252387cbb958f6f31b6f3ce16f3816318fe4f43500e6127683915aa393af0"],[9,42,"nether",0,0,"4dacfd22a4aa0a6a093e477d96c2fc43fdb5a91a3e29b8619acc5e056bc3859d"],[9,12345,"nether",-1,2,"b09a31abde9a5f38c06a2d922c2e7ac0cbe501962990bfa0e551f937870f7241"]);
// Generator 10 shipped as the default before the Atomic Age (generator 11), so it is pinned too.
LEGACY.hashes.push([10,42,"overworld",0,0,"e6929bff97b706532b165fbee6bbcae0d8194dfe25cef5575d2ea563fc8f527a"],[10,42,"overworld",15,-31,"0c91801bcc59fa267a289b7f966785d10bc658e2f346d3b7fbbafba7079186e9"],[10,12345,"overworld",100,100,"eb89145efbb715b55ac174ade69d02189fd1f6b144d40eede0def53fad6dc1c2"],[10,-98765,"overworld",-7,3,"09f252387cbb958f6f31b6f3ce16f3816318fe4f43500e6127683915aa393af0"],[10,42,"overworld",8,-3,"40074768e8b82f41ac08b42dc67fd8612a5c9c38f2d7d9484d0f5a7ac9e81c85"],[10,42,"nether",0,0,"f8336abecbd4c0a117588bd73228e871e56c1eb2807edeafa6253731849e7a79"],[10,12345,"nether",-1,2,"b0b182c115c3d7684b0032ec29a3bb512dc371600de00cfdf87977152dea812a"]);
// Generator 11 shipped as the default before generator 12 (new tree shapes, rarer badlands and savanna,
// fewer cave mouths, uranium exposed on cave walls), so it is pinned too.
LEGACY.hashes.push([11,42,"overworld",0,0,"e6929bff97b706532b165fbee6bbcae0d8194dfe25cef5575d2ea563fc8f527a"],[11,42,"overworld",15,-31,"0c91801bcc59fa267a289b7f966785d10bc658e2f346d3b7fbbafba7079186e9"],[11,12345,"overworld",100,100,"eb89145efbb715b55ac174ade69d02189fd1f6b144d40eede0def53fad6dc1c2"],[11,42,"overworld",-1,2,"5f43ea6405577d243c329d11435db6d82f7b0cebbd0ddfb2891189961878e498"]);
// Generator 12 shipped as the default before generator 13 (the bigger silo Juggernaut hall), so it is pinned too.
LEGACY.hashes.push([12,42,"overworld",0,0,"79af567b49af17b61e70bbf669e802305910db2c73c0b7e6ad7039e0b32ac8b8"],[12,42,"overworld",15,-31,"cc805581937122020aa5784a8b018eb96f988de1490d6af6c11403394f9e2795"],[12,12345,"overworld",100,100,"eb89145efbb715b55ac174ade69d02189fd1f6b144d40eede0def53fad6dc1c2"],[12,42,"overworld",-1,2,"5f43ea6405577d243c329d11435db6d82f7b0cebbd0ddfb2891189961878e498"],[12,42,"overworld",-17,-9,"dde96da7aea66f1799f021717aa38aed873f53c468d557820922147a129414d6"],[12,42,"overworld",-16,-9,"72fb9f5d249246073db9de2aaedd090c4cb818ba39edac89b448e8c4310faa8a"],[12,42,"overworld",-16,-10,"b13fa790884073ffa1bd752e0727623211d0160894de358b65c8dd772869d0fd"]);
// Generator 13 shipped as the default before the Ocean Update (generator 14), so it is pinned too.
LEGACY.hashes.push([13,42,"overworld",0,0,"79af567b49af17b61e70bbf669e802305910db2c73c0b7e6ad7039e0b32ac8b8"],[13,42,"overworld",15,-31,"cc805581937122020aa5784a8b018eb96f988de1490d6af6c11403394f9e2795"],[13,12345,"overworld",100,100,"eb89145efbb715b55ac174ade69d02189fd1f6b144d40eede0def53fad6dc1c2"],[13,42,"overworld",-1,2,"5f43ea6405577d243c329d11435db6d82f7b0cebbd0ddfb2891189961878e498"],[13,42,"overworld",-17,-9,"49d43542ae1098de9cfad417fb1ce62f0b1b3b585bee1a263214c514d572dbfc"],[13,42,"overworld",-16,-9,"af8fe9e73d077af52399f62c2e0f19601e3d638e04c76f1738d10321ffb9b76c"]);
for(const [version,seed,dimension,x,z,expected] of LEGACY.hashes)assert.equal(digest(make(seed,B,version,dimension).genChunk(x,z)),expected,`legacy ${version}/${seed}/${dimension}/${x},${z}`);
for(const seed of [42,12345,-98765]){
 const a=make(seed,B,3),b=make(seed,B,3);let underground=0;
 for(const [x,z] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[-2,3]]){
  const data=a.genChunk(x,z);assert.equal(digest(data),digest(b.genChunk(x,z)),'generation depends on request order');
  assert.equal(data.length,32768);
  for(let zz=0;zz<16;zz++)for(let xx=0;xx<16;xx++)for(let y=8;y<a.heightAt(x*16+xx,z*16+zz)-5;y++)if(data[xx+(zz<<4)+(y<<8)]===0)underground++;
 }
 assert(underground>100,'connected caves disappeared');
 const nether=make(seed,B,3,'nether');let wart=0,quartz=0,groundGlow=0;
 for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++){
  const data=nether.genChunk(x,z);for(let i=0;i<data.length;i++){if(data[i]===B.nether_wart_block)wart++;if(data[i]===B.nether_quartz_ore)quartz++;if(data[i]===B.glowstone&&(i>>8)<60)groundGlow++;}
 }
 assert(wart>0&&quartz>0&&groundGlow>0,'Nether survival resources missing');
}
// Generator 4 (Caves & Cliffs): deterministic 16-bit chunks, big caverns, deepslate and cave resources.
for(const seed of [42,-98765]){
 const a=make(seed,B,4),b=make(seed,B,4),v3=make(seed,B,3);let air4=0,air3=0;const seen=new Set();
 for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++){
  const data=a.genChunk(x,z),old=v3.genChunk(x,z);assert(data instanceof Uint16Array&&data.length===32768);
  if(x===0||z===0)assert.equal(digest(data),digest(b.genChunk(x,z)),'generator 4 depends on request order');
  for(let zz=0;zz<16;zz++)for(let xx=0;xx<16;xx++)for(let y=8;y<a.heightAt(x*16+xx,z*16+zz)-10;y++){const i=xx+(zz<<4)+(y<<8);if(data[i]===0)air4++;if(old[i]===0)air3++;}
  for(const id of data)seen.add(id);
 }
 assert(air4>air3*3,'big caves missing from generator 4');
 for(const name of ['deepslate','deepslate_iron_ore','deepslate_diamond_ore','tuff','granite','iron_ore','coal_ore'])assert(seen.has(B[name]),name+' missing from generator 4');
}
// Generator 5: generator 4 plus cave openings from the surface and wide river valleys.
{
 let open4=0,open5=0,river=0;
 for(const seed of [42,12345]){const g4=make(seed,B,4),g5=make(seed,B,5),again=make(seed,B,5);
  for(let cz=-12;cz<12;cz+=2)for(let cx=-12;cx<12;cx+=2){const a=g4.genChunk(cx,cz),b=g5.genChunk(cx,cz);
   if(cx===0)assert.equal(digest(b),digest(again.genChunk(cx,cz)),'generator 5 depends on request order');
   for(let z=0;z<16;z++)for(let x=0;x<16;x++){const i=x+(z<<4),hole=(g,d)=>{const h=g.heightAt(cx*16+x,cz*16+z);return h>SEA_LEVEL+3&&[0,1,2,6].every(k=>d[i+((h-k)<<8)]===0);};
    if(hole(g4,a))open4++;if(hole(g5,b))open5++;}}
  for(let x=-600;x<600;x++)if(g5.biomeAt(x,40)===7&&g5.heightAt(x,40)<SEA_LEVEL)river++;
 }
 if(process.env.DEBUG_GEN)console.log({open4,open5,river});assert(open5>open4*4&&open5>40,'cave openings missing from generator 5');assert(river>20,'generator 5 rivers missing');
}
// Generator 6: bigger cave mouths lined with coal near the surface.
{
 let open5=0,open6=0,coal5=0,coal6=0;
 for(const seed of [42,12345]){const g5=make(seed,B,5),g6=make(seed,B,6);
  for(let cz=-10;cz<10;cz+=2)for(let cx=-10;cx<10;cx+=2){const a=g5.genChunk(cx,cz),b=g6.genChunk(cx,cz);
   for(let z=0;z<16;z++)for(let x=0;x<16;x++){const i=x+(z<<4),h=g5.heightAt(cx*16+x,cz*16+z);if(h<=SEA_LEVEL+3)continue;
    if([0,1,2,6].every(k=>a[i+((h-k)<<8)]===0))open5++;if([0,1,2,6].every(k=>b[i+((h-k)<<8)]===0))open6++;
    for(let y=h-12;y<=h;y++){const j=i+(y<<8),nearAir=d=>[1,-1,16,-16,256,-256].some(o=>d[j+o]===0);if(a[j]===B.coal_ore&&nearAir(a))coal5++;if(b[j]===B.coal_ore&&nearAir(b))coal6++;}}}
 }
 if(process.env.DEBUG_GEN)console.log({open5,open6,coal5,coal6});
 assert(open6>open5*1.5&&coal6>coal5*2,'generator 6 cave mouths or their coal missing');
}
// Generator 7: villages (planned per 384-block cell, order-independent) and cave mouths
// without open trenches.
{
 const seed=42,a=make(seed,B,7),b=make(seed,B,7);let v=null;
 for(let gz=-3;gz<3&&!v;gz++)for(let gx=-3;gx<3&&!v;gx++)v=a.villageAt(gx,gz);
 assert(v&&v.S.length>8,'generator 7 villages missing');
 const cx=v.cx>>4,cz=v.cz>>4,chunks=[[cx,cz],[cx+2,cz-1],[cx-2,cz+1]];let beds=0,crops=0;
 for(const [x,z] of chunks.slice().reverse())b.genChunk(x,z);       // warm the other generator in a different order
 for(const [x,z] of chunks){const d=a.genChunk(x,z);assert.equal(digest(d),digest(b.genChunk(x,z)),'village chunks depend on request order');
  for(const id of d){if(id>=B.bed&&id<B.bed+8)beds++;if(id>=B.wheat_crop_0&&id<=B.potato_crop_7)crops++;}}
 for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){const d=a.genChunk(cx+x,cz+z);for(const id of d){if(id>=B.bed&&id<B.bed+8)beds++;if(id>=B.wheat_crop_0&&id<=B.potato_crop_7)crops++;}}
 assert(beds>0||crops>0,'village buildings missing near the village centre');
 let slots6=0,slots7=0;const g6=make(12345,B,6),g7=make(12345,B,7);
 for(let cz2=-8;cz2<8;cz2++)for(let cx2=-8;cx2<8;cx2++){for(const [g,k] of [[g6,6],[g7,7]]){const d=g.genChunk(cx2,cz2);const top=(x,z)=>{let y=127;while(y>0&&d[x+(z<<4)+(y<<8)]===0)y--;return y;};
  for(let z=0;z<16;z++)for(let x=3;x<13;x++){const y=top(x,z),h=g.heightAt(cx2*16+x,cz2*16+z);if(h>=64&&h-y>=3&&top(x-3,z)>=y+3&&top(x+3,z)>=y+3&&top(x,Math.max(0,z-3))<y+3){if(k===6)slots6++;else slots7++;}}}}
 if(process.env.DEBUG_GEN)console.log({slots6,slots7,beds,crops});
 assert(slots7<slots6,'generator 7 should cut fewer open slots than generator 6');
}
// Generator 8: about 40% less coal lining cave mouths than generator 7.
{let c7=0,c8=0;const g7=make(12345,B,7),g8=make(12345,B,8);
 for(let cz=-8;cz<8;cz++)for(let cx=-8;cx<8;cx++){const a=g7.genChunk(cx,cz),b=g8.genChunk(cx,cz);for(let i=0;i<a.length;i++){if(a[i]===B.coal_ore)c7++;if(b[i]===B.coal_ore)c8++;}}
 if(process.env.DEBUG_GEN)console.log({c7,c8});assert(c8<c7,'generator 8 should have less cave-mouth coal');}
// Generator 9: generator 8 plus uranium veins, a little rarer than iron, and nothing else.
{let iron=0,ur=0,other=0;const g8=make(12345,B,8),g9=make(12345,B,9);
 for(let cz=-5;cz<5;cz++)for(let cx=-5;cx<5;cx++){const a=g8.genChunk(cx,cz),b=g9.genChunk(cx,cz);for(let i=0;i<a.length;i++){
  if(b[i]===B.iron_ore||b[i]===B.deepslate_iron_ore)iron++;if(b[i]===B.uranium_ore||b[i]===B.deepslate_uranium_ore)ur++;
  else if(a[i]!==b[i])other++;}}
 if(process.env.DEBUG_GEN)console.log({iron,ur,other});assert(other===0,'generator 9 changed more than uranium');assert(ur>iron*.6&&ur<iron,'uranium should be a little rarer than iron');}
// Generator 10: the overworld is generator 9 plus ruined portals and nothing else; the Nether has
// five biomes, order-independent fortresses and bastions, and its survival resources.
{let changed=0,portal=0;const g9=make(42,B,9),g10=make(42,B,10),rp=new Set([B.obsidian,B.crying_obsidian,B.netherrack,B.magma_block,B.gold_block,B.chest,B.chest+1,B.chest+2,B.chest+3,0]);
 const s=g10.nearestStructure(0,0,'ruined_portal');assert(s,'generator 10 ruined portals missing');
 for(let cz=(s.z>>4)-1;cz<=(s.z>>4)+1;cz++)for(let cx=(s.x>>4)-1;cx<=(s.x>>4)+1;cx++){const a=g9.genChunk(cx,cz),b=g10.genChunk(cx,cz);for(let i=0;i<a.length;i++)if(a[i]!==b[i]){changed++;if(rp.has(b[i]))portal++;}}
 for(let cz=-3;cz<3;cz++)for(let cx=-3;cx<3;cx++){const x=cx*16+8,z=cz*16+8;if(Math.abs(x-s.x)<40&&Math.abs(z-s.z)<40)continue;assert.equal(digest(g9.genChunk(cx,cz)),digest(g10.genChunk(cx,cz)),'generator 10 changed overworld terrain away from ruined portals');}
 assert(portal>10&&portal===changed,'generator 10 overworld should only add ruined portals');}
{const n=make(42,B,10,'nether'),again=make(42,B,10,'nether'),seen=new Set(),biomes=new Set();
 for(let z=-2000;z<2000;z+=40)for(let x=-2000;x<2000;x+=40)biomes.add(n.biomeAt(x,z));assert.equal(biomes.size,5,'generator 10 Nether biomes missing');
 const f=n.nearestStructure(0,0,'fortress'),b=n.nearestStructure(0,0,'bastion');assert(f&&b,'fortress or bastion missing');
 for(const s of [f,b]){const cs=[[s.x>>4,s.z>>4],[(s.x>>4)+1,s.z>>4],[s.x>>4,(s.z>>4)-1]];for(const [x,z] of cs.slice().reverse())again.genChunk(x+3,z+3);
  for(const [x,z] of cs){const d=n.genChunk(x,z);assert(d instanceof Uint16Array&&d.length===32768);assert.equal(digest(d),digest(again.genChunk(x,z)),'generator 10 Nether depends on request order');for(const id of d)seen.add(id);}}
 for(let z=-4;z<4;z++)for(let x=-4;x<4;x++)for(const id of n.genChunk(x,z))seen.add(id);
 for(let z=-5;z<=5;z++)for(let x=-5;x<=5;x++)for(const id of n.genChunk((f.x>>4)+x,(f.z>>4)+z))if(id===B.spawner)seen.add(id);
 for(const name of ['nether_bricks','spawner','polished_blackstone_bricks','gold_block','nether_quartz_ore','nether_gold_ore','glowstone','lava','crimson_nylium','warped_nylium','soul_soil','crimson_stem','shroomlight','ancient_debris'])assert(seen.has(B[name]),name+' missing from generator 10 Nether');
 assert.equal(n.structureAt(f.x,f.y+1,f.z),'fortress');assert.equal(n.structureAt(b.x,b.y+1,b.z),'bastion');}
// Generator 11: generator 10 plus ICBM silos and nothing else; Ground Zero is deterministic and has its arena.
{const g10=make(42,B,10),g11=make(42,B,11),again=make(42,B,11),s=g11.nearestStructure(0,0,'silo');assert(s,'generator 11 silos missing');
 const sx=s.x>>4,sz=s.z>>4;let pad=0,hatch=0,consoles=0;
 for(let cz=sz-1;cz<=sz+1;cz++)for(let cx=sx-1;cx<=sx+1;cx++){const d=g11.genChunk(cx,cz);for(const id of d){if(id===B.launch_pad)pad++;if(id===B.silo_hatch)hatch++;if(id>=B.launch_console&&id<B.launch_console+4)consoles++;}}
 for(const [cx,cz] of [[sx+1,sz],[sx,sz-1]].reverse())again.genChunk(cx+2,cz+2);for(const [cx,cz] of [[sx+1,sz],[sx,sz-1]])assert.equal(digest(g11.genChunk(cx,cz)),digest(again.genChunk(cx,cz)),'generator 11 silos depend on request order');
 assert(pad===1&&hatch===49&&consoles===1,'silo pieces missing');
 for(let cz=-3;cz<3;cz++)for(let cx=-3;cx<3;cx++){const x=cx*16+8,z=cz*16+8;if(Math.abs(x-s.x)<40&&Math.abs(z-s.z)<40)continue;assert.equal(digest(g10.genChunk(cx,cz)),digest(g11.genChunk(cx,cz)),'generator 11 changed terrain away from silos');}
 const z=make(42,B,11,'groundzero'),z2=make(42,B,11,'groundzero'),seen=new Set();for(const [cx,cz] of [[0,0],[-1,-1],[1,0],[0,9],[-1,9]]){const d=z.genChunk(cx,cz);assert(d instanceof Uint16Array);assert.equal(digest(d),digest(z2.genChunk(cx,cz)),'Ground Zero depends on request order');for(const id of d)seen.add(id);}
 for(const name of ['reinforced_concrete','hazard_block','lead_block','fission_gate','verdant_froglight','cracked_concrete'])assert(seen.has(B[name]),name+' missing from Ground Zero');}
// Generator 13: generator 12 plus the bigger silo control room; same pieces, more room, nothing else changes.
{const g12=make(42,B,12),g13=make(42,B,13),s=g13.nearestStructure(0,0,'silo'),p=g13.siloAt(s.x,s.z);assert(p&&p.big,'generator 13 silo plan missing');
 const sx=Math.floor(s.x/16),sz=Math.floor(s.z/16);let pad=0,hatch=0,consoles=0;
 for(let cz=sz-1;cz<=sz+1;cz++)for(let cx=sx-1;cx<=sx+2;cx++){const d=g13.genChunk(cx,cz);for(const id of d){if(id===B.launch_pad)pad++;if(id===B.silo_hatch)hatch++;if(id>=B.launch_console&&id<B.launch_console+4)consoles++;}}
 assert(pad===1&&hatch===49&&consoles===1,'generator 13 silo pieces missing');
 const blk=(x,y,z)=>g13.genChunk(x>>4,z>>4)[(x&15)+((z&15)<<4)+(y<<8)];let air=0;for(let x=p.x+6;x<=p.x+25;x++)for(let z=p.z-14;z<=p.z+6;z++)if(blk(x,p.ctrl,z)===0&&blk(x,p.ctrl+1,z)===0)air++;
 assert(air>300,'generator 13 Juggernaut hall too small: '+air);assert(blk(p.x+14,p.ctrl,p.z-5)===0&&blk(p.x+14,p.ctrl+1,p.z-5)===0,'Juggernaut spawn blocked');
 for(let cz=-3;cz<3;cz++)for(let cx=-3;cx<3;cx++)assert.equal(digest(g12.genChunk(cx,cz)),digest(g13.genChunk(cx,cz)),'generator 13 changed terrain away from silos');}
// Generator 14 (the Ocean Update): kelp, seagrass and reefs on ocean floors, order-independent shipwrecks with
// buried treasure and temples; away from them it only adds ocean plants and coral (and village bells/lecterns/anvils).
{const OCEAN=new Set(['kelp','seagrass','azure_coral_block','rose_coral_block','amber_coral_block','violet_coral_block','azure_coral','rose_coral','amber_coral','violet_coral'].map(n=>B[n]));
 const g13=make(12345,B,13),g14=make(12345,B,14),again=make(12345,B,14),seen=new Set();let other=0,plants=0;
 const w=g14.nearestStructure(0,0,'shipwreck'),tp=g14.nearestStructure(0,0,'temple'),tr=g14.nearestStructure(0,0,'buried_treasure');assert(w&&tp&&tr,'generator 14 structures missing');
 for(const s of [w,tp]){const cs=[[s.x>>4,s.z>>4],[(s.x>>4)+1,s.z>>4],[s.x>>4,(s.z>>4)-1]];for(const [x,z] of cs.slice().reverse())again.genChunk(x+2,z-2);
  for(const [x,z] of cs){const d=g14.genChunk(x,z);assert.equal(digest(d),digest(again.genChunk(x,z)),'generator 14 structures depend on request order');for(const id of d)seen.add(id);}}
 const tc=g14.genChunk(tr.x>>4,tr.z>>4);assert(tc[(tr.x&15)+((tr.z&15)<<4)+(tr.y<<8)]===B.chest,'buried treasure chest missing');assert.equal(g14.structureAt(tr.x,tr.y,tr.z),'buried_treasure');
 assert.equal(g14.structureAt(tp.x,tp.y+2,tp.z),'temple');assert.equal(g14.structureAt(w.x,w.y+1,w.z),'shipwreck');
 for(const name of ['prismarine_bricks','dark_prismarine','sea_lantern','gold_block','wet_sponge','spruce_planks'])assert(seen.has(B[name]),name+' missing from generator 14 structures');
 const near=(x,z)=>[w,tp].some(s=>Math.abs(x-s.x)<48&&Math.abs(z-s.z)<48)||Math.hypot(x-tr.x,z-tr.z)<24;
 for(let cz=-10;cz<10;cz+=2)for(let cx=-10;cx<10;cx+=2){if(near(cx*16+8,cz*16+8))continue;const a=g13.genChunk(cx,cz),b=g14.genChunk(cx,cz);
  for(let i=0;i<a.length;i++)if(a[i]!==b[i]){if(OCEAN.has(b[i]))plants++;else if(![B.bell,B.lectern,B.anvil].includes(b[i]))other++;}}
 if(process.env.DEBUG_GEN)console.log({plants,other});assert(plants>500,'generator 14 ocean life missing');assert(other<200,'generator 14 changed more than ocean life away from its structures: '+other);}
// Generator 16 adds the large keep/sky-bridge Overworld landmarks and three new Nether complexes.
{
 const g16=make(42,B,16),types=['mountain_keep','sky_bridge'];
 for(const type of types){const st=g16.nearestStructure(0,0,type);assert(st,`generator 16 ${type} plan missing`);assert.equal(g16.structureAt(st.x,st.y+1,st.z),type,`generator 16 ${type} structure lookup missing`);}
 const n16=make(42,B,16,'nether');
 for(const type of ['nether_watchtower','soul_forge','piglin_prison']){const st=n16.nearestStructure(0,0,type);assert(st,`Nether generator 16 ${type} plan missing`);assert.equal(n16.structureAt(st.x,st.y+1,st.z),type,`Nether generator 16 ${type} structure lookup missing`);}
 assert(/nether_watchtower:\[\['piglin_brute'/.test(source)&&/soul_forge:\[\['blaze'/.test(source)&&/piglin_prison:\[\['piglin_brute'/.test(source),'new Nether structures need matching spawn tables');
}
// Generator 17 adds deterministic Ancient Cities only when the Deep Dark option is enabled.
{
 const v17=make(42,B,17,'overworld',{deepDark:true,atomicAge:true}),off=make(42,B,17,'overworld',{deepDark:false,atomicAge:true});
 const city=v17.nearestStructure(0,0,'ancient_city');assert(city,'generator 17 Ancient City plan missing');
 assert.equal(v17.structureAt(city.x,city.y+1,city.z),'ancient_city','Ancient City structure lookup missing');
 const d=v17.genChunk(city.x>>4,city.z>>4),again=make(42,B,17,'overworld',{deepDark:true,atomicAge:true});
 assert.equal(digest(d),digest(again.genChunk(city.x>>4,city.z>>4)),'Ancient City generation must be deterministic');
 assert.equal(off.nearestStructure(0,0,'ancient_city'),null,'Deep Dark OFF must disable Ancient City discovery');
 assert.equal(JSON.stringify(off.nearestStructure(0,0,'silo')),JSON.stringify(v17.nearestStructure(0,0,'silo')),'Deep Dark OFF must not change silo coordinates');
 assert.equal(make(42,B,17,'overworld',{atomicAge:false}).nearestStructure(0,0,'silo'),null,'Atomic Age OFF must disable silo discovery');
}
// Deep Dark, feature selector, commands, and redstone runtime wiring.
{
 const deep=fs.readFileSync(path.join(root,'js/12-deepdark-redstone-commands.js'),'utf8');
 const foundation=fs.readFileSync(path.join(root,'js/00-foundation.js'),'utf8');
 assert(htmlSource.includes('id="bFeatures"')&&htmlSource.includes('id="features"'),'main-menu feature selector is missing');
 for(const id of ['tFeatureAtomic','tFeatureDeepDark','tFeatureRedstone'])assert(htmlSource.includes(`id="${id}"`),`feature toggle ${id} missing`);
 for(const name of ['sculk','sculk_sensor','sculk_shrieker','sculk_catalyst','reinforced_deepslate','ancient_city_bricks','comparator','observer','dropper','daylight_detector','tripwire_hook'])assert(Number.isInteger(B[name]),`block ${name} missing`);
 assert(BLOCKS.length<=1404&&[1400,1401,1402,1403].every(id=>BLOCKS[id]&&BLOCKS[id].id===id),'sparse rail IDs must remain in their reserved block range');
 assert(/MOB_DEFS\.warden=/.test(deep)&&/MOB_SPECS\.warden=/.test(deep),'Warden definition/model is missing');
 assert(/function emitVibration\(/.test(deep)&&/world\.sculkWarnings>=4/.test(deep)&&/tryWarden\(/.test(deep),'sculk sensors/shriekers must awaken a Warden');
 for(const cmd of ['/setblock','/fill','/clone','/clear','/summon','/effect','/xp','/gamerule','/locate','/teleport','/setworldspawn','/execute','/say','/particle','/enchant','/damage','/playsound','/title'])assert(deep.includes(`['${cmd}'`)||deep.includes(`cmd==='${cmd}'`)||deep.includes(`cmd==='/experience'`),`command ${cmd} missing`);
 assert(/powerAt=function[\s\S]*B\.daylight_detector[\s\S]*B\.comparator[\s\S]*B\.observer/.test(deep),'expanded redstone power sources/devices missing');
 assert(/id===B\.dropper[\s\S]*spawnItem\(st\.id,1/.test(deep),'dropper must dispense one item on a rising edge');
 assert(/observerUntil\.set/.test(deep)&&/deviceOutput\.set\(k,\{power:15,until:entityClock\.tick\+4\}\)/.test(deep),'observer block-change pulse missing');
 assert(/rules\[key\]=value==='true'/.test(deep)&&/keepInventory/.test(deep),'world rule mutation missing');
}
// Texture-independent feature regressions: script order, unique disc IDs, bed state persistence, and Ender water behavior.
{
 const improvements=fs.readFileSync(path.join(root,'js/11-world-improvements.js'),'utf8');
 for(const id of [1072,1073,1074,1075])assert(improvements.includes(`${id}:{name:`),`music disc ${id} missing`);
 assert(!improvements.includes('1071:{name:'),'music disc ID collides with Elder Dragon spawn item');
 assert(/shapeless\(\[B\.diamond,B\.glowstone_dust,B\.paper\],1072\)/.test(improvements),'music discs need survival recipes');
 assert(/e\.tpT=\(e\.tpT\?\?2\)-dt/.test(improvements),'Enderman water response must advance teleport cooldown');
 assert(/if\(inWater\|\|rain\)[\s\S]*hurtMob\(e,2\)/.test(improvements),'Endermen should take damage in water/rain');
 assert(/gen\.tesseractGates[\s\S]*setTesseractPhase\(gate\.phase,true\)/.test(improvements),'Tesseract time gates must physically switch time phases');
 assert(/r<rs\*2\.3&&world\.dimension!=='tesseract'[\s\S]*switchDimension\('tesseract'/.test(accessibilitySource),'Singularity must transport the player into the Tesseract');
 assert(/tesseractPhase[\s\S]*\[8,18,-17,3\]/.test(fs.readFileSync(path.join(root,'js/03-player-interaction.js'),'utf8')),'Tesseract time slices must alter gravity');
 assert(/bedPoseAt[\s\S]*return \{x:hx\+\.5[\s\S]*whole:true/.test(fs.readFileSync(path.join(root,'js/07-world-content.js'),'utf8')),'villager bed pose must resolve a complete two-block bed');
 assert(/world\.setBlock=function[\s\S]*wakeVillager\(e,true\)/.test(improvements),'breaking either bed half must wake sleepers immediately');
 assert(/e\.model\.g\.rotation\.set\(-Math\.PI\/2/.test(fs.readFileSync(path.join(root,'js/07-world-content.js'),'utf8')),'sleeping villagers need a horizontal lying-down pose');
 assert(/e\._collar\.visible=!!e\.tamed/.test(improvements)&&/n\.leg0\.rotation\.x=-\.58/.test(improvements),'tamed wolves need visible collars and a sitting pose');
 assert(/DRAGON_INTRO=8\.8/.test(improvements)&&/TorusGeometry/.test(improvements),'Elder Dragon needs a dimensional-rift entrance');
 assert(/J\.parts\.push/.test(improvements)&&/core_housing/.test(improvements),'Juggernaut model needs reinforced visual details');
 assert(/MUSIC_TRACKS\s*=/.test(improvements)&&/function scheduleJukebox/.test(improvements)&&/MUSIC_TRACKS\[heldId\]/.test(improvements),'jukebox discs need playback and insertion handling');
 assert(/sleeping:!!e\.sleeping,campGuard:e\.campGuard/.test(entitiesSource),'sleeping villagers and prison guards must persist in saves');
 const foundation=fs.readFileSync(path.join(root,'js/00-foundation.js'),'utf8');
 assert(/defBlock\(1,'grass',\{label:'Grass Block'/.test(foundation)&&/defBlock\(37,'grass_taiga',\{label:'Taiga Grass Block'/.test(foundation),'duplicate grass labels must be distinguishable');
 assert(/p\.endVoidT>=1\.05&&gameState!=='dead'[\s\S]{0,40}die\('void'\)/.test(fs.readFileSync(path.join(root,'js/03-player-interaction.js'),'utf8')),'End void must kill after a sustained fall');
}
// Legacy metadata must retain generator and equipment, including offhand enchants.
vm.runInContext(source.slice(source.indexOf('function migrateMeta('),source.indexOf('function mobRecord('))+';globalThis.migrate=migrateMeta;',context);
const equipment=[315,1,123,{fortune:2}],old={v:12,generator:2,inv:[equipment],offhand:[384,1,200,null],p:{x:1,y:70,z:2}};
const migrated=context.migrate(old);assert.equal(migrated.v,27);assert.equal(JSON.stringify([migrated.realm,migrated.realmGen]),'[{},1]','v22 adds the Outer Realm record');assert.equal(migrated.endGen,2,'unvisited End gets generator 2');assert.equal(context.migrate({v:20,generator:14,endBoss:{defeated:true},p:{}}).endGen,1,'a fought-over End keeps generator 1');assert.equal(context.migrate({v:20,generator:14,dimension:'end',p:{}}).endGen,1);assert.equal(JSON.stringify([migrated.decor,migrated.hardcore]),'[{},false]');assert.equal(JSON.stringify([migrated.blasts,migrated.bombs,migrated.rads]),'[[],[],0]');assert.equal(JSON.stringify([migrated.graves,migrated.waypoints,migrated.villages]),'[[],{},{}]');assert.equal(migrated.netherGen,16);assert.equal(context.migrate({v:16,generator:4,dimensions:{nether:{}},p:{}}).netherGen,16);assert.equal(migrated.dayLock,false);assert.equal(migrated.generator,18);assert.deepEqual(migrated.inv[0],equipment);assert.equal(migrated.offhand[2],200);
assert.equal(context.migrate({v:15,generator:8,p:{}}).generator,18);assert.equal(context.migrate({v:15,generator:9,p:{}}).generator,18);
assert.equal(context.migrate({v:1,p:{}}).generator,18);assert.equal(context.migrate({v:12,p:{}}).generator,18);
// The End: generator 1 stays byte-identical for Ends already built; generator 2 (the Shattered Halo) keeps the progression hooks.
{const END1=[[0,0,"4064d8e39d74feacbc7abf0fd770ccd8b2e5df2d8459e6dd85c7bed844d702fe"],[-2,1,"dfcbc66759a25c54ac045f6b179d635542e3b9ccbd9e0e16fdc47acf122b5b74"],[6,0,"7c927d13a56c9a9eb05c346304bd9dd9c22428b3d648c76f94e90cdffa5462b9"],[2,-3,"33677b5a67084162b090dbcce80071e787029de0cb0644394ff21b1821264613"],[15,4,"c35020473aed1b4642cd726cad727b63fff2824ad68cedd7ffb73c7cbd890479"]];
 for(const [x,z,h] of END1)assert.equal(digest(make(12345,B,1,'end').genChunk(x,z)),h,`End generator 1 chunk ${x},${z}`);
 const e2=make(12345,B,2,'end'),at=(x,y,z)=>e2.genChunk(Math.floor(x/16),Math.floor(z/16))[(x&15)+((z&15)<<4)+(y<<8)];
 assert.equal(e2.pillars.length,8);for(const p of e2.pillars){assert.equal(at(p.x,p.top+1,p.z),B.star_glass,'crystal on spire');assert.notEqual(at(p.x,p.top,p.z),0,'spire top under the crystal');}
 assert(e2.heightAt(0,0)>=55,'central dais for the exit portal');assert.equal(at(100,48,0),B.obsidian,'arrival platform');
 assert.equal(digest(e2.genChunk(3,-2)),digest(make(12345,B,2,'end').genChunk(3,-2)),'End generator 2 is deterministic');}
// The Outer Realm (realm generator 1): four biomes round the hub, the arena's statues and pedestals, the return gate.
{const r=make(12345,B,1,'outerend'),at=(x,y,z)=>r.genChunk(Math.floor(x/16),Math.floor(z/16))[(x&15)+((z&15)<<4)+(y<<8)];
 assert.equal(r.statues.length,4);for(const p of r.pedestals)assert.equal(at(p.x,p.y,p.z),B.realm_pedestal,'heart pedestal');
 assert.equal(at(r.gate.x,r.gate.y+1,r.gate.z),0,'return gate opening');assert.equal(at(r.gate.x+3,r.gate.y+1,r.gate.z),B.obsidian,'return gate frame');
 assert(r.heightAt(Math.floor(r.arrival.x),Math.floor(r.arrival.z))===r.arrival.y-1,'arrival floor');
 const seen=new Set();for(let i=0;i<400;i++){const a=i/400*Math.PI*2,x=Math.round(Math.cos(a)*300),z=Math.round(Math.sin(a)*300);seen.add(r.biomeAt(x,z));}assert.equal(seen.size,4,'all four realm biomes');
 assert.equal(digest(r.genChunk(5,-3)),digest(make(12345,B,1,'outerend').genChunk(5,-3)),'realm generator is deterministic');
 // realm generator 1 has shipped: these chunks must stay byte-identical
 for(const [x,z,h] of [[0,0,"9b87898e1d51dc47ae43d009b99313dbff5270630799fed891d5d9ee7108dadc"],[2,-1,"c80f8a2cd65d519c61f9aebf8d680ea6ac4c78207a127d619062dbee103ba8bf"],[-1,3,"21972b2ff89dcb5356fed8b7544400b4c1accdc0ad5b0445c3a1564650603f8a"],[8,0,"3cd1d889dd4d61888f0768d8e02a68ddd51f96c5c00509cc1b696d162e8ff7b1"],[0,9,"dd870442b7f5e276fad5dd3ccfcba99f83b5d9404e8af1045666db0dfa1a5463"],[-9,1,"fab219e81f1358a1a5f2af30281f1d513266f43b9a37a0d81e232372a95ecb28"],[1,-8,"418dc5a1b2146fb65e22669117e9f3ee07b221f8f9705d827aa1a0ba2c8610d0"],[20,20,"11d9be2eaae697ffb93bd6209e078f7470312f1794c91b81bdececaf489e9a96"]])
  assert.equal(digest(make(12345,B,1,'outerend').genChunk(x,z)),h,`realm generator 1 chunk ${x},${z}`);}
// Outer Realm generator 2: raised floating arena, sculpted-model statue mounts, reachable landing terrace and upgraded gateway.
{
 const r=make(12345,B,2,'outerend'),again=make(12345,B,2,'outerend'),at=(x,y,z)=>r.genChunk(Math.floor(x/16),Math.floor(z/16))[(x&15)+((z&15)<<4)+(y<<8)];
 assert.equal(r.realmGen,2,'new Outer Realm worlds must select generator 2');
 assert.equal(r.statues.length,4);assert(r.statues.every(s=>s.y===87),'the four guardian statues must be mounted at the sky-island surface');
 assert.equal(r.heightAt(0,0),86,'Elder Dragon arena must be elevated');assert.notEqual(at(0,86,0),0,'sky-island arena top is missing');
 assert.equal(r.arrival.y,r.heightAt(Math.floor(r.arrival.x),Math.floor(r.arrival.z))+1,'arrival must land on the lower stair-bridge');
 assert.equal(at(0,61,57),B.end_stone_bricks,'lower stair-bridge must connect to the landing terrace');
 assert.equal(at(r.gate.x,r.gate.y+1,r.gate.z),0,'new return portal aperture must remain open');
 assert.notEqual(at(r.gate.x+5,r.gate.y+1,r.gate.z),0,'new return portal frame must be built');
 assert.notEqual(at(0,60,68),0,'return portal landing terrace must exist');
 assert.equal(digest(r.genChunk(0,0)),digest(again.genChunk(0,0)),'realm generator 2 central sky island must be deterministic');
 assert.equal(digest(r.genChunk(0,3)),digest(again.genChunk(0,3)),'realm generator 2 arrival bridge must be deterministic');
 // Former block statues are removed; four detailed 3D statues are rendered by the new scene overlay.
 for(const old of make(12345,B,1,'outerend').statues)assert.equal(at(old.x,67,old.z),0,'legacy block-built statue body must be removed');
 const overhaul=fs.readFileSync(path.join(root,'js/15-elder-dragon-overhaul.js'),'utf8');
 assert(/function buildRealmStatue\(info\)/.test(overhaul)&&/mountRealmStatues/.test(overhaul),'guardian statues must be real 3D scene models');
 assert(/poemTrigger:'end-exit-portal'/.test(overhaul),'Last Horizon must be triggered by leaving through the End exit portal');
 assert(/const baseTickEndPortals=tickEndPortals[\s\S]*exitPortalTriggered=true/.test(overhaul),'End exit portal must mark the poem trigger before dimension transition');
 assert(overhaul.includes('const dragonMembrane=')&&overhaul.includes("id:'dorsalCrest")&&overhaul.includes("id:'neckGorget"),'Elder Dragon needs upgraded scales, membranes and silhouette details');
}
// Gun-wielding mobs spawn naturally only for a player holding a gun plus ammo it can fire (or a loaded magazine).
{const PISTOL=1,P_AMMO=2,R_AMMO=3,SNIPER=4,HEAVY=5,DU=6;
 vm.runInContext(`globalThis.GUNS={${PISTOL}:{ammo:[${P_AMMO}]},${SNIPER}:{ammo:[${HEAVY},${DU}]}};`+source.slice(source.indexOf('function armedWith('),source.indexOf('// unarmed patrols that wandered in'))+';globalThis.armedWith=armedWith;',context);
 const S=(id,count=1,en=null)=>({id,count,en}),armed=context.armedWith;
 assert.equal(armed([]),false);assert.equal(armed([S(PISTOL),null]),false,'gun without ammo');assert.equal(armed([S(P_AMMO,32)]),false,'ammo without gun');
 assert.equal(armed([S(PISTOL),S(P_AMMO,8)]),true);assert.equal(armed([S(PISTOL),S(R_AMMO,8)]),false,'wrong ammo');
 assert.equal(armed([S(PISTOL,1,{mag:3})]),true,'loaded magazine');assert.equal(armed([S(SNIPER),null,S(DU,2)]),true,'alternate ammo');
 assert(!/THREAT_DAYS|THREAT_DEF/.test(source),'day/armour threat paths should be gone');}
// Frame detection/destruction with optional corners, both orientations and a build marker.
const cells=new Map(),key=(x,y,z)=>`${x},${y},${z}`;
const world={getBlock:(x,y,z)=>cells.get(key(x,y,z))||0,setBlock:(x,y,z,id)=>cells.set(key(x,y,z),id)};
Object.assign(context,{world,CH:128,PW:.3,FLUID_DIR:[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]],posKey:key,sfx:{fuse(){}},toast(){}});
vm.runInContext(source.slice(source.indexOf('const portalState='),source.indexOf('let fireballGeometry='))+';globalThis.portals={lightPortal,findPortal,invalidatePortal};',context);
for(const axis of [0,1]){
 cells.clear();const x=-12,y=35,z=8;world.setBlock(20,35,20,B.bricks);
 for(let h=0;h<5;h++)for(let w=0;w<4;w++)if(h===0||h===4||w===0||w===3)world.setBlock(x+(axis===0?w:0),y+h,z+(axis===1?w:0),(h===0||h===4)&&(w===0||w===3)?B.cobblestone:B.obsidian);
 assert(context.portals.lightPortal(x,y,z));let inside=0;for(const id of cells.values())if(id===B.portal)inside++;assert.equal(inside,6);
 assert.equal(context.portals.findPortal(x+(axis===0?1:0),y+1,z+(axis===1?1:0)).axis,axis);
 world.setBlock(x,y+2,z,0);context.portals.invalidatePortal(x,y+2,z);
 assert(![...cells.values()].includes(B.portal));assert.equal(world.getBlock(20,35,20),B.bricks,'frame maintenance changed a neighbouring build');
}
console.log(`PASS: syntax, texture-atlas export/override pipeline, soundpack, 256 stable IDs + ${BLOCKS.length-512} appended, ${LEGACY.hashes.length} legacy chunks, v3-v14 determinism/resources/villages/uranium/Nether Update/silos/Ground Zero/Ocean Update, migration and both portal frames.`);
