"use strict";

/* =========================================================================
   4. WORLD-GEN BOOTSTRAP (workers + main-thread copy for queries)
   ========================================================================= */
const WORLDGEN = window.MinerCraftWorldgen;
if(!WORLDGEN) throw new Error('World generation module failed to load');
const makeGenMain = WORLDGEN.makeGen;
// The Nether has its own generator version (worlds that never visited it get the new Nether).
function genVer(){return world.dimension==='outerend'?(world.realmGen||1):world.dimension==='nether'?(world.netherGen||world.genVersion||2):world.dimension==='end'?(world.endGen||1):world.dimension==='tesseract'?(((world.tesseractPhase||0)%4)+1):(world.genVersion||2);}
let gen = null;          // main-thread generator (height/biome queries + fallback)
let workers = [];
let workerBusy = [];
let terrainReadyTimeout = 0;
let terrainWorkerDiagnostics = {state:'idle',dimension:'overworld',version:0,ready:0,total:0,lastError:''};
function failTerrainWorkers(epoch, reason){
  if(epoch!==(world.meshEpoch||0))return;
  if(terrainReadyTimeout){clearTimeout(terrainReadyTimeout);terrainReadyTimeout=0;}
  const detail=String(reason||'unknown worker failure').replace(/[\r\n]+/g,' ').slice(0,360);
  terrainWorkerDiagnostics={...terrainWorkerDiagnostics,state:'fallback',lastError:detail};
  console.error('Minercraft terrain worker failed:',{reason,dimension:terrainWorkerDiagnostics.dimension,version:terrainWorkerDiagnostics.version});
  workers.forEach(worker=>{try{worker.terminate();}catch(_){}});
  workers=[];workerBusy=[];
  for(const c of world.chunks.values())if(!c.data)c.requested=false;
  toast(`Terrain worker unavailable (${detail}); continuing with local generation`);
}
function startWorkers(seed){
  const epoch=world.meshEpoch||0;
  if(terrainReadyTimeout){clearTimeout(terrainReadyTimeout);terrainReadyTimeout=0;}
  workers.forEach(w=>{try{w.terminate();}catch(_){}}); workers=[]; workerBusy=[];
  const dimension=world.dimension||'overworld',version=genVer();
  gen = makeGenMain(seed, B,version,dimension,world.features||{});
  // Realm chunks have layered landmark caches and tall floating structures. A
  // single dedicated worker avoids multiplying those caches on low-memory devices.
  const n=dimension==='outerend'?1:clamp((navigator.hardwareConcurrency||4)-1,1,2);
  terrainWorkerDiagnostics={state:'starting',dimension,version,ready:0,total:n,lastError:''};
  try{
    const workerURL = new URL('./js/worldgen.js', location.href);
    if(workerURL.origin!==location.origin)throw new Error('Terrain worker must be same-origin: '+workerURL.href);
    for(let i=0;i<n;i++){
      const w = new Worker(workerURL.href,{name:`minercraft-terrain-${dimension}-${i}`});
      w.onmessage = (e)=>{
        if(epoch!==(world.meshEpoch||0))return;
        const data=e.data||{};
        if(data.type==='ready'){
          terrainWorkerDiagnostics.ready++;
          if(terrainWorkerDiagnostics.ready>=terrainWorkerDiagnostics.total){
            terrainWorkerDiagnostics.state='ready';
            if(terrainReadyTimeout){clearTimeout(terrainReadyTimeout);terrainReadyTimeout=0;}
          }
          return;
        }
        if(data.type==='worker-error'){
          const detail=`${data.phase||'worker'}: ${data.message||'unknown error'}${data.cx!==null&&data.cx!==undefined?` at chunk ${data.cx},${data.cz}`:''}${data.stack?` | ${data.stack}`:''}`;
          failTerrainWorkers(epoch,detail);return;
        }
        if(data.type!=='chunk')return;
        workerBusy[i]=Math.max(0,(workerBusy[i]||0)-1);
        onChunkData(data.cx,data.cz,data.data);
      };
      w.onerror = (event)=>{
        event.preventDefault?.();
        const detail=`${event.message||'script/load error'}${event.filename?` at ${event.filename}:${event.lineno||0}:${event.colno||0}`:''}`;
        failTerrainWorkers(epoch,detail);
      };
      w.onmessageerror = ()=>failTerrainWorkers(epoch,'worker message could not be decoded');
      workers.push(w); workerBusy.push(0);
      w.postMessage({type:'init', seed, B,version,dimension,features:world.features||{}});
    }
    // A worker that never sends its ready handshake is just as unusable as one
    // that throws. Fall back rather than leaving chunks permanently requested.
    terrainReadyTimeout=setTimeout(()=>{
      if(epoch===(world.meshEpoch||0)&&terrainWorkerDiagnostics.ready<terrainWorkerDiagnostics.total)
        failTerrainWorkers(epoch,`initialization timed out (${terrainWorkerDiagnostics.ready}/${terrainWorkerDiagnostics.total} ready; ${dimension} generator ${version})`);
    },15000);
  }catch(err){
    failTerrainWorkers(epoch,`${err?.message||err}${err?.stack?` | ${err.stack}`:''}`);
  }
}


/* =========================================================================
   5. WORLD STORAGE — chunks, block get/set, edits
   ========================================================================= */
const ckey = (cx,cz)=> ((cx+32768)*65536 + (cz+32768));
class Chunk{
  constructor(cx,cz){ this.cx=cx; this.cz=cz; this.data=null; this.mesh=null; this.water=null; this.dirty=false; this.requested=false; this.emitters=new Set();this.spawners=new Set(); this.meshed=false; }
}
const world = {
  seed: 0, chunks: new Map(), edits: new Map(), dirtyEdits: new Set(),
  get(cx,cz){ return this.chunks.get(ckey(cx,cz)); },
  getBlock(x,y,z){
    if(y<0) return this.dimension==='end'||this.dimension==='outerend'?0:B.bedrock; if(y>=CH) return 0;   // the End has no floor: below the islands is the void
    const c=this.chunks.get(ckey(x>>4,z>>4)); if(!c||!c.data) return -1;
    return c.data[(x&15)+((z&15)<<4)+(y<<8)];
  },
  setBlock(x,y,z,id, record=true){
    if(y<0||y>=CH) return;
    const cx=x>>4, cz=z>>4, c=this.chunks.get(ckey(cx,cz)); if(!c||!c.data) return;
    const li=(x&15)+((z&15)<<4)+(y<<8);
    const old=c.data[li]; if(old===id) return;
    c.data[li]=id;
    if(c.redstoneCells){if(isRedstoneBlock(id))c.redstoneCells.add(li);else c.redstoneCells.delete(li);}
    if((old===B.obsidian||old===B.portal)&&id!==old)invalidatePortal(x,y,z);
    if(old===B.star_glass&&id!==old&&typeof invalidateEndPortals==='function')invalidateEndPortals(x,y,z);
    if(old===B.nether_wart_block&&id!==old){world.plantAges.delete(posKey(x,y,z));if(c.plantAges)delete c.plantAges[li];}if(id===B.nether_wart_block&&old!==id){world.plantAges.set(posKey(x,y,z),0);if(!c.plantAges)c.plantAges={};c.plantAges[li]=0;}
    if(id===B.spawner)c.spawners.add(li);else c.spawners.delete(li);
    wakeFluids(x,y,z);wakeRedstone(x,y,z);
    if(BLOCKS[id].light) c.emitters.add(li); else c.emitters.delete(li);
    if(record){ const k=ckey(cx,cz); let m=this.edits.get(k); if(!m){m=new Map();this.edits.set(k,m);} m.set(li,id); this.dirtyEdits.add(k); }
    // re-mesh this chunk and any neighbour whose padded volume (lighting reach) includes the block
    const lx=x&15, lz=z&15, reach = (BLOCKS[id].light||BLOCKS[old].light) ? 14 : 4;
    for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){
      if(dx===-1 && lx>=reach) continue; if(dx===1 && lx<16-reach) continue;
      if(dz===-1 && lz>=reach) continue; if(dz===1 && lz<16-reach) continue;
      const n=this.chunks.get(ckey(cx+dx,cz+dz)); if(n&&n.data){ n.dirty=true; n.urgent=true;n.rev=(n.rev||0)+1; }
    }
  },
};
// Desert wells (generators 2+) leave their 3x3 pool on open ground, so the water ran out.
// Generation is frozen, so the rim is added here on load (before saved edits apply).
function sealDesertWell(d){
 if((world.dimension||'overworld')!=='overworld'||(world.genVersion||2)<2)return;
 const I=(x,y,z)=>x+(z<<4)+(y<<8),S=B.sandstone;
 for(let y=2;y<CH-6;y++){
  if(d[I(7,y,7)]!==B.water||d[I(7,y-1,7)]!==S||d[I(5,y,5)]!==S||d[I(9,y+3,9)]!==S||d[I(7,y+4,7)]!==S)continue;
  for(let z=5;z<=9;z++)for(let x=5;x<=9;x++)if((x===5||x===9||z===5||z===9)&&d[I(x,y,z)]!==S)d[I(x,y,z)]=S;
  return;
 }
}
function onChunkData(cx,cz,data){
  const c = world.get(cx,cz); if(!c) return;     // unloaded while generating
  if(!(data instanceof Uint16Array)) data=Uint16Array.from(data);   // generators 1-3 emit bytes; chunks hold 16-bit ids
  sealDesertWell(data);
  applyBlastsToData(cx,cz,data);   // nuclear craters (section 57) come before the saved edits
  c.data = data;
  const ed = loadChunkEdits(cx,cz);
  if(ed) for(const [li,id] of ed) if(BLOCKS[id]) data[li]=id;
  for(let i=0;i<data.length;i++){ const id=data[i]; if(id && BLOCKS[id].light) c.emitters.add(i);if(id===B.spawner)c.spawners.add(i); }
  c.plantAges={};for(const [key,age] of world.plantAges){const [x,y,z]=key.split(',').map(Number);if(x>>4===cx&&z>>4===cz)c.plantAges[(x&15)+((z&15)<<4)+(y<<8)]=age;}
  seedFluidChunk(c);seedRedstoneChunk(c);seedVillageMobs(c);scanChunkSpecials(c);
  c.dirty = true;
  for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){ const n=world.get(cx+dx,cz+dz); if(n&&n.data){n.dirty=true;n.rev=(n.rev||0)+1;} }
}

/* =========================================================================
   6. CHUNK MESHER — face culling, per-vertex ambient occlusion, BFS sky +
      block light on a padded 24x24x130 volume, cutout + water passes.
   ========================================================================= */
const PADW = 4, VX = CS+PADW*2, VXZ = VX*VX, VY = CH+2, VOL = VXZ*VY;
let LIQ_OX=0,LIQ_OZ=0;   // world offset of the chunk being meshed, for liquid UVs
const ATLAS_ROWS = 64;   // atlas is 16 columns x 64 rows of 16px tiles (shared with mesh workers)
const vol = new Uint16Array(VOL), opq = new Uint8Array(VOL), aoq = new Uint8Array(VOL);
const skyL = new Uint8Array(VOL), blkL = new Uint8Array(VOL);
const bfsQ = new Int32Array(VOL*2);
const vi = (x,y,z)=> (x+PADW) + (z+PADW)*VX + (y+1)*VXZ;
// Per-block lookup tables for the inner loop
const T_OPAQUE = new Uint8Array(BLOCK_COUNT), T_AO = new Uint8Array(BLOCK_COUNT), T_DRAW = new Uint8Array(BLOCK_COUNT), T_LIQ = new Uint8Array(BLOCK_COUNT), T_PLANT = new Uint8Array(BLOCK_COUNT), T_TORCH=new Uint8Array(BLOCK_COUNT), T_CULLSELF=new Uint8Array(BLOCK_COUNT), T_LIGHTDIM=new Uint8Array(BLOCK_COUNT), T_FLAT=new Uint8Array(BLOCK_COUNT), T_CUT=new Uint8Array(BLOCK_COUNT);
const FACE_TILE = new Int16Array(BLOCK_COUNT*6);
// self-lit blocks: their faces ignore the light around them (aLight.x carries +4, decoded in VERT as vEmis)
const T_EMIS = new Uint8Array(BLOCK_COUNT), EMISSIVE_NAMES=['glowstone','portal','sea_lantern','shroomlight','ochre_froglight','verdant_froglight','pearlescent_froglight','crying_obsidian','magma_block','radioactive_sludge','glowcap_cap','realm_pedestal_lit'];
function buildBlockTables(){
  for(let id=0;id<BLOCK_COUNT;id++){ const b=BLOCKS[id]; if(!b) continue;
    T_OPAQUE[id]=b.opaque?1:0; T_AO[id]=(b.opaque||b.cutout&&b.ao)?1:0; T_DRAW[id]=id?1:0; T_LIQ[id]=b.liquid||b.aquatic?1:0; T_PLANT[id]=b.plant?1:0; T_TORCH[id]=b.model==='torch'?1:0; T_CULLSELF[id]=b.cullSelf?1:0;   // aquatic plants (kelp, seagrass, coral fans) count as water for water faces
    T_LIGHTDIM[id] = b.opaque ? 15 : (b.liquid||b.aquatic ? 1 : (b.cutout && id!==B.glass ? 1 : 0));   // water dims light by 1 per block, so ocean floors aren't pitch black
    const t=b.tex||{}; const side=TEX[t.side||t.all], top=TEX[t.top||t.all], bot=TEX[t.bottom||t.all], front=TEX[t.front||t.side||t.all];
    // face order: +x, -x, +y, -y, +z, -z
    FACE_TILE[id*6+0]=side; FACE_TILE[id*6+1]=side; FACE_TILE[id*6+2]=top; FACE_TILE[id*6+3]=bot; FACE_TILE[id*6+4]=side; FACE_TILE[id*6+5]=side;
    FACE_TILE[id*6+(b.facing!==undefined ? FACING_FACE[b.facing] : 4)] = front;
    T_FLAT[id] = b.model==='flat'?1:0;
    T_EMIS[id] = EMISSIVE_NAMES.includes(b.name)?1:0;
    T_CUT[id] = ((b.cutout&&!b.opaque) || b.plant || b.model==='torch' || b.model==='wall_torch' || b.model==='flat') ? 1 : 0;
  }
}
// Face definitions: corners CCW from outside (BL, BR, TR, TL) and directional shade
const FACES = [
  { n:[1,0,0],  c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]], shade:0.6 },
  { n:[-1,0,0], c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]], shade:0.6 },
  { n:[0,1,0],  c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]], shade:1.0 },
  { n:[0,-1,0], c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]], shade:0.5 },
  { n:[0,0,1],  c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]], shade:0.8 },
  { n:[0,0,-1], c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]], shade:0.8 },
];
const STRIDE = [1, VXZ, VX];   // x, y, z
const FACE_N_OFF = new Int32Array(6), FACE_V_OFF = new Int32Array(6*4*2);
FACES.forEach((f,fi)=>{
  const na = f.n[0]?0:(f.n[1]?1:2);
  FACE_N_OFF[fi] = f.n[0]*STRIDE[0] + f.n[1]*STRIDE[1] + f.n[2]*STRIDE[2];
  const ta = [0,1,2].filter(a=>a!==na);
  f.c.forEach((corner,vi2)=>{
    FACE_V_OFF[(fi*4+vi2)*2+0] = (corner[ta[0]]?1:-1)*STRIDE[ta[0]];
    FACE_V_OFF[(fi*4+vi2)*2+1] = (corner[ta[1]]?1:-1)*STRIDE[ta[1]];
  });
});
const UVS = [[0,0],[1,0],[1,1],[0,1]];
const AO_CURVE = [0.42, 0.62, 0.8, 1.0];

class MeshBuf{
  constructor(n){ this.cap=n; this.pos=new Float32Array(n*3); this.uv=new Float32Array(n*2); this.rep=new Float32Array(n*2).fill(-1); this.lt=new Float32Array(n*3);this.tint=new Float32Array(n*3); this.idx=new Uint32Array(n*1.5); this.v=0; this.i=0; }
  reset(){ this.v=0; this.i=0; }
  grow(){ const n=this.cap*2; const p=new Float32Array(n*3); p.set(this.pos); this.pos=p; const u=new Float32Array(n*2); u.set(this.uv); this.uv=u; const rp=new Float32Array(n*2).fill(-1); rp.set(this.rep); this.rep=rp; const l=new Float32Array(n*3); l.set(this.lt); this.lt=l;const tint=new Float32Array(n*3);tint.set(this.tint);this.tint=tint; const ix=new Uint32Array(n*1.5); ix.set(this.idx); this.idx=ix; this.cap=n; }
}
const bufSolid = new MeshBuf(65536), bufWater = new MeshBuf(16384), bufCut = new MeshBuf(16384);   // opaque | liquid | alpha-tested

function fillVolume(ch){
  const cx=ch.cx, cz=ch.cz;
  const nb = []; for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){ const n=world.get(cx+dx,cz+dz); nb.push(n&&n.data?n.data:null); }
  for(let z=-PADW;z<CS+PADW;z++) for(let x=-PADW;x<CS+PADW;x++){
    const sx = x<0?0:(x>15?2:1), sz = z<0?0:(z>15?2:1);
    const src = nb[sz*3+sx]; const lx=x&15, lz=z&15;
    let vIdx = (x+PADW)+(z+PADW)*VX;
    vol[vIdx] = B.bedrock;                    // y = -1
    vIdx += VXZ;
    const base = lx + (lz<<4);
    if(src) for(let y=0;y<CH;y++,vIdx+=VXZ) vol[vIdx]=src[base+(y<<8)];
    else for(let y=0;y<CH;y++,vIdx+=VXZ) vol[vIdx]=B.stone;
    vol[vIdx]=0;                              // y = 128
  }
  // opacity masks; the outer ring is walled off so BFS never leaves the array
  for(let i=0;i<VOL;i++){ const id=vol[i]; opq[i]=T_OPAQUE[id]; aoq[i]=T_AO[id]; }
  for(let y=0;y<VY;y++) for(let k=0;k<VX;k++){
    opq[k+y*VXZ]=1; opq[k+(VX-1)*VX+y*VXZ]=1; opq[k*VX+y*VXZ]=1; opq[k*VX+VX-1+y*VXZ]=1;
  }
  for(let k=0;k<VXZ;k++){ opq[k]=1; }
}

function computeLight(ch){
  // --- sky light: straight down from the top, dimmed by leaves/water, then BFS
  let qt=0, topMax=0;
  for(let z=1;z<VX-1;z++) for(let x=1;x<VX-1;x++){
    let lvl=15, i=x+z*VX+(VY-1)*VXZ, foundY=VY-1, wet=0;
    for(let y=VY-1;y>=1;y--, i-=VXZ){
      const id=vol[i];
      if(id){ const dim=T_LIGHTDIM[id]; if(dim>0){ if(lvl===15) foundY=y; if(!(T_LIQ[id]&&!T_OPAQUE[id]&&(++wet&1))) lvl = lvl>dim? lvl-dim : 0; } }   // water: sunlight fades by 1 every 2 blocks of depth
      skyL[i]=opq[i]?0:lvl;
    }
    skyL[x+z*VX]=0;
    if(foundY>topMax) topMax=foundY;
  }
  for(let z=0;z<VX;z++) for(let y=0;y<VY;y++){ skyL[z*VX+y*VXZ]=0; skyL[z*VX+VX-1+y*VXZ]=0; skyL[z+y*VXZ]=0; skyL[z+(VX-1)*VX+y*VXZ]=0; }
  const yLim = Math.min(VY-1, topMax+1);
  for(let y=1;y<=yLim;y++) for(let z=1;z<VX-1;z++){ let i=1+z*VX+y*VXZ; for(let x=1;x<VX-1;x++,i++){ if(skyL[i]>1) bfsQ[qt++]=i; } }
  bfs(skyL, qt);
  // --- block light from emitters (3x3 chunks); emitters outside the volume are
  //     injected at the nearest boundary cell with distance falloff
  blkL.fill(0); qt=0;
  for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){
    const n=world.get(ch.cx+dx,ch.cz+dz); if(!n||!n.emitters.size) continue;
    for(const li of n.emitters){
      const ex=(li&15)+dx*16, ez=((li>>4)&15)+dz*16, ey=li>>8, lvl=BLOCKS[n.data[li]].light;
      const cxp=clamp(ex,-PADW+1,CS+PADW-2), czp=clamp(ez,-PADW+1,CS+PADW-2);
      const l = lvl - Math.abs(ex-cxp) - Math.abs(ez-czp); if(l<=1) continue;
      const i=vi(cxp,ey,czp); if(opq[i] && !(cxp===ex&&czp===ez)) continue;
      if(blkL[i]<l){ blkL[i]=l; bfsQ[qt++]=i; }
    }
  }
  if(qt) bfs(blkL, qt);
}
function bfs(L, qt){
  let qh=0;
  while(qh<qt){
    const i=bfsQ[qh++]; const l=L[i]-1; if(l<=0) continue;
    let n;
    n=i+1;   if(!opq[n] && L[n]<l){ L[n]=l; bfsQ[qt++]=n; }
    n=i-1;   if(!opq[n] && L[n]<l){ L[n]=l; bfsQ[qt++]=n; }
    n=i+VX;  if(!opq[n] && L[n]<l){ L[n]=l; bfsQ[qt++]=n; }
    n=i-VX;  if(!opq[n] && L[n]<l){ L[n]=l; bfsQ[qt++]=n; }
    n=i+VXZ; if(!opq[n] && L[n]<l){ L[n]=l; bfsQ[qt++]=n; }
    n=i-VXZ; if(!opq[n] && L[n]<l){ L[n]=l; bfsQ[qt++]=n; }
    if(qt > bfsQ.length-8) break;
  }
}

function pushQuad(buf, fi, x,y,z, tile, i, isWater, yTop,corners=null,lava=false){
  if(buf.v+4 > buf.cap) buf.grow();
  const f=FACES[fi], cOff=i+FACE_N_OFF[fi], shade=f.shade;
  const tu=(tile&15)/16, tv=(tile>>4)/ATLAS_ROWS, e=1/2048;
  let v=buf.v; const ao=[0,0,0,0];
  for(let k=0;k<4;k++){
    const cn=f.c[k]; const s1=FACE_V_OFF[(fi*4+k)*2], s2=FACE_V_OFF[(fi*4+k)*2+1];
    let a, sky=skyL[cOff], bl=blkL[cOff], cnt=1;
    if(isWater||CONFIG.smoothLighting===false){ a=3; }
    else {
      const o1=aoq[cOff+s1], o2=aoq[cOff+s2], o3=aoq[cOff+s1+s2];
      a = (o1&&o2) ? 0 : 3-(o1+o2+o3);
      if(!opq[cOff+s1]){ sky+=skyL[cOff+s1]; bl+=blkL[cOff+s1]; cnt++; }
      if(!opq[cOff+s2]){ sky+=skyL[cOff+s2]; bl+=blkL[cOff+s2]; cnt++; }
      if(!(o1&&o2) && !opq[cOff+s1+s2]){ sky+=skyL[cOff+s1+s2]; bl+=blkL[cOff+s1+s2]; cnt++; }
    }
    ao[k]=a;
    const py = cn[1]&&corners?corners[cn[0]+cn[2]*2]:(cn[1] && yTop<1) ? yTop : cn[1];
    buf.pos[v*3]=x+cn[0]; buf.pos[v*3+1]=y+py; buf.pos[v*3+2]=z+cn[2];
    if(isWater){
      // world-aligned UVs for the tiling animated water texture
      const wx=x+LIQ_OX, wz=z+LIQ_OZ;   // world-aligned (wrapped every 1024 blocks for float precision), so large lava/water patterns span chunks
      const ax = fi<2 ? [wz+cn[2], y+py] : (fi<4 ? [wx+cn[0], wz+cn[2]] : [wx+cn[0], y+py]);
      buf.uv[v*2]=ax[0]; buf.uv[v*2+1]=ax[1];
    } else {
      const uv=UVS[k];
      buf.uv[v*2]=tu + (uv[0]? 1/16-e : e); buf.uv[v*2+1]=tv + (uv[1]? e*.5 : 1/ATLAS_ROWS-e*.5);
    }
    buf.rep[v*2]=-1; buf.rep[v*2+1]=-1;
    buf.lt[v*3]=shade*AO_CURVE[a]+(lava===true?2:lava||0); buf.lt[v*3+1]=sky/(cnt*15); buf.lt[v*3+2]=bl/(cnt*15);
    const tint=(currentTintAll||fi===2)?currentTint:WHITE_TINT;buf.tint[v*3]=tint[0];buf.tint[v*3+1]=tint[1];buf.tint[v*3+2]=tint[2];
    v++;
  }
  const b=buf.v, I=buf.idx; let ii=buf.i;
  if(ao[0]+ao[2] < ao[1]+ao[3]){ I[ii++]=b+1; I[ii++]=b+2; I[ii++]=b+3; I[ii++]=b+1; I[ii++]=b+3; I[ii++]=b; }
  else { I[ii++]=b; I[ii++]=b+1; I[ii++]=b+2; I[ii++]=b; I[ii++]=b+2; I[ii++]=b+3; }
  buf.v=v+0; buf.i=ii; buf.v=b+4;
}
function pushRawQuad(buf, pts, uvs, l){
  if(buf.v+4 > buf.cap) buf.grow();
  const b=buf.v;
  for(let k=0;k<4;k++){ const v=b+k; buf.pos[v*3]=pts[k][0]; buf.pos[v*3+1]=pts[k][1]; buf.pos[v*3+2]=pts[k][2]; buf.uv[v*2]=uvs[k][0]; buf.uv[v*2+1]=uvs[k][1]; buf.rep[v*2]=-1; buf.rep[v*2+1]=-1; buf.lt[v*3]=l[0]; buf.lt[v*3+1]=l[1]; buf.lt[v*3+2]=l[2];buf.tint[v*3]=currentTint[0];buf.tint[v*3+1]=currentTint[1];buf.tint[v*3+2]=currentTint[2]; }
  const I=buf.idx; let ii=buf.i; I[ii++]=b; I[ii++]=b+1; I[ii++]=b+2; I[ii++]=b; I[ii++]=b+2; I[ii++]=b+3; buf.i=ii; buf.v=b+4;
}
function tileUV(tile, u0,v0,u1,v1){ // pixel rect inside a tile -> 4 uv corners (BL,BR,TR,TL); v measured from the tile top
  const tu=(tile&15)/16, tv=(tile>>4)/ATLAS_ROWS, s=1/256, t=1/(16*ATLAS_ROWS);
  return [[tu+u0*s, tv+v1*t],[tu+u1*s, tv+v1*t],[tu+u1*s, tv+v0*t],[tu+u0*s, tv+v0*t]];
}
function pushPlant(buf, x,y,z, tile, i,height=1){
  const l=[0.9, skyL[i]/15, blkL[i]/15], a=0.15, b=0.85;
  const uv = tileUV(tile,0,0,16,16);
  const q1=[[x+a,y,z+a],[x+b,y,z+b],[x+b,y+height,z+b],[x+a,y+height,z+a]], q2=[[x+a,y,z+b],[x+b,y,z+a],[x+b,y+height,z+a],[x+a,y+height,z+b]];
  pushRawQuad(buf,q1,uv,l); pushRawQuad(buf,[q1[1],q1[0],q1[3],q1[2]],uv,l);
  pushRawQuad(buf,q2,uv,l); pushRawQuad(buf,[q2[1],q2[0],q2[3],q2[2]],uv,l);
}
function pushTorch(buf, x,y,z, tile, i){
  const l=[1, skyL[i]/15, 1], a=7/16, b=9/16, h=10/16;
  const side=tileUV(tile,7,6,9,16), top=tileUV(tile,7,6,9,8);
  pushRawQuad(buf,[[x+b,y,z+b],[x+b,y,z+a],[x+b,y+h,z+a],[x+b,y+h,z+b]],side,l);
  pushRawQuad(buf,[[x+a,y,z+a],[x+a,y,z+b],[x+a,y+h,z+b],[x+a,y+h,z+a]],side,l);
  pushRawQuad(buf,[[x+a,y,z+b],[x+b,y,z+b],[x+b,y+h,z+b],[x+a,y+h,z+b]],side,l);
  pushRawQuad(buf,[[x+b,y,z+a],[x+a,y,z+a],[x+a,y+h,z+a],[x+b,y+h,z+a]],side,l);
  pushRawQuad(buf,[[x+a,y+h,z+b],[x+b,y+h,z+b],[x+b,y+h,z+a],[x+a,y+h,z+a]],top,l);
}
// Wall torch: the same 2x2-pixel stick as a floor torch, foot against the wall and
// leaning out from it. dir points away from the wall; (s, up, dir) is right-handed so
// the faces keep the floor torch's winding.
function pushWallTorch(buf, x,y,z, tile, i, facing){
  const d=SHAPE_DIR[facing], dx=d[0], dz=d[1], sx=dz, sz=-dx, l=[1, skyL[i]/15, 1], h=10/16;
  const side=tileUV(tile,7,6,9,16), top=tileUV(tile,7,6,9,8);
  const P=(lx,ly,lz)=>{ const lean=ly/h*0.27-0.34, u=lx-0.5, w=lz-0.5+lean; return [x+0.5+sx*u+dx*w, y+0.2+ly, z+0.5+sz*u+dz*w]; };
  const a=7/16, b=9/16;
  pushRawQuad(buf,[P(b,0,b),P(b,0,a),P(b,h,a),P(b,h,b)],side,l);
  pushRawQuad(buf,[P(a,0,a),P(a,0,b),P(a,h,b),P(a,h,a)],side,l);
  pushRawQuad(buf,[P(a,0,b),P(b,0,b),P(b,h,b),P(a,h,b)],side,l);
  pushRawQuad(buf,[P(b,0,a),P(a,0,a),P(a,h,a),P(b,h,a)],side,l);
  pushRawQuad(buf,[P(a,h,b),P(b,h,b),P(b,h,a),P(a,h,a)],top,l);
}

// Redstone wire drawn from its links, like Minecraft: a dot when alone, a straight run through a
// single link, a blob where it turns or branches, and a strip up the wall where it climbs to wire one
// block higher (the wire above links down the same way). Brightness follows the power level.
const WIRE_DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
function wireLink(n){return n>=195&&n<=210||n===B.lever||n===B.lever_on||n===B.button||n===B.button_on||n===B.redstone_torch||n===B.redstone_torch_off||n===B.pressure_plate||n===B.pressure_plate_on||(B.redstone_block!==undefined&&n===B.redstone_block);}
function pushWire(buf,x,y,z,id,i){
  const p=id-195,tile=TEX[p?'wire_on':'wire_off'],l=[1,skyL[i]/15,blkL[i]/15],h=y+0.03,k=p?0.55+0.45*p/15:1;currentTint=[k,k,k];
  const open=!T_OPAQUE[vol[i+VXZ]],c=[0,0,0,0],climb=[0,0,0,0];
  for(let d=0;d<4;d++){const dx=WIRE_DIRS[d][0],dz=WIRE_DIRS[d][1],o=dx+dz*VX,n=vol[i+o];
    if(wireLink(n)){c[d]=1;continue;}
    if(n>=221&&n<=228){const s=SHAPE_DIR[(n-221)&3];if(s[0]===dx&&s[1]===dz||s[0]===-dx&&s[1]===-dz)c[d]=1;continue;}
    const nu=vol[i+o+VXZ];if(open&&nu>=195&&nu<=210&&T_OPAQUE[n]){c[d]=1;climb[d]=1;continue;}
    if(!T_OPAQUE[n]){const nd=vol[i+o-VXZ];if(nd>=195&&nd<=210)c[d]=1;}}
  const nx=c[0]+c[1],nz=c[2]+c[3];if(nx+nz===1){if(nx)c[0]=c[1]=1;else c[2]=c[3]=1;}
  const Q=(x0,z0,x1,z1)=>pushRawQuad(buf,[[x+x0/16,h,z+z1/16],[x+x1/16,h,z+z1/16],[x+x1/16,h,z+z0/16],[x+x0/16,h,z+z0/16]],tileUV(tile,x0,z0,x1,z1),l);
  if(!(c[0]||c[1]||c[2]||c[3])){Q(5,5.5,11,10.5);Q(5.5,5,10.5,5.5);Q(5.5,10.5,10.5,11);}
  else{const straight=(c[0]&&c[1]&&!c[2]&&!c[3])||(c[2]&&c[3]&&!c[0]&&!c[1]),a=straight?6.5:5.5,b=16-a;
    if(straight&&c[0]){Q(0,6.5,16,9.5);}else if(straight){Q(6.5,0,9.5,16);}
    else{Q(a,a,b,b);if(c[0])Q(b,6.5,16,9.5);if(c[1])Q(0,6.5,a,9.5);if(c[2])Q(6.5,b,9.5,16);if(c[3])Q(6.5,0,9.5,a);}}
  for(let d=0;d<4;d++){if(!climb[d])continue;const dx=WIRE_DIRS[d][0],dz=WIRE_DIRS[d][1],uv=tileUV(tile,6.5,0,9.5,16);let q;
    if(dx){const X=x+0.5+dx*0.47;q=[[X,y,z+6.5/16],[X,y,z+9.5/16],[X,y+1,z+9.5/16],[X,y+1,z+6.5/16]];}
    else{const Z=z+0.5+dz*0.47;q=[[x+6.5/16,y,Z],[x+9.5/16,y,Z],[x+9.5/16,y+1,Z],[x+6.5/16,y+1,Z]];}
    pushRawQuad(buf,q,uv,l);pushRawQuad(buf,[q[1],q[0],q[3],q[2]],uv,l);}
}

// ---- greedy meshing (CONFIG.greedyMesh). Faces of full opaque cubes are merged where that leaves the per-vertex
// AO and light exactly as they were: faces with one value at all four corners merge into rectangles, faces whose
// values only change across one direction merge into strips along the other (the bilinear gradient is then the
// same). Faces that vary both ways stay single quads. Merged quads keep the tile origin in `uv` and repeat the
// tile once per block through aRep (the shader takes fract()).
const G_KEY=new Float64Array(6*CS*CS*CH),G_MODE=new Uint8Array(6*CS*CS*CH),_gc=[0,0,0,0];
let G_USED=false;
function cornerData(fi,i){   // packs ao + 4*sky12 + 1024*block12 for each corner into _gc; returns 1 uniform, 2 constant along u, 3 constant along v, 0 neither
  const cOff=i+FACE_N_OFF[fi];
  for(let k=0;k<4;k++){
    const s1=FACE_V_OFF[(fi*4+k)*2], s2=FACE_V_OFF[(fi*4+k)*2+1];let a,sky=skyL[cOff],bl=blkL[cOff],cnt=1;
    if(CONFIG.smoothLighting===false)a=3;
    else{const o1=aoq[cOff+s1],o2=aoq[cOff+s2],o3=aoq[cOff+s1+s2];a=(o1&&o2)?0:3-(o1+o2+o3);
      if(!opq[cOff+s1]){sky+=skyL[cOff+s1];bl+=blkL[cOff+s1];cnt++;}
      if(!opq[cOff+s2]){sky+=skyL[cOff+s2];bl+=blkL[cOff+s2];cnt++;}
      if(!(o1&&o2)&&!opq[cOff+s1+s2]){sky+=skyL[cOff+s1+s2];bl+=blkL[cOff+s1+s2];cnt++;}}
    _gc[k]=a+4*Math.round(sky*12/cnt)+1024*Math.round(bl*12/cnt);
  }
  const c=_gc;if(c[0]===c[1]&&c[1]===c[2]&&c[2]===c[3])return 1;if(c[0]===c[1]&&c[3]===c[2])return 2;if(c[1]===c[2]&&c[0]===c[3])return 3;return 0;
}
function greedyPut(f,x,y,z,tile,ti,mode){
  G_USED=true;const gi=f*32768+x+(z<<4)+(y<<8),c=_gc,pair=mode===1?c[0]:mode===2?c[0]+262144*c[3]:c[0]+262144*c[1];
  G_KEY[gi]=1+tile+1024*(ti+32*pair);G_MODE[gi]=mode;
}
function greedyEmit(buf){
  if(!G_USED)return;
  for(let f=0;f<6;f++){
    const F=FACES[f],n=F.n[0]?0:F.n[1]?1:2,a1=n===0?1:0,a2=n===2?1:2,dims=[CS,CH,CS],D1=dims[a1],D2=dims[a2],DN=dims[n],base=f*32768;
    const c=F.c,uAx=c[0][0]!==c[1][0]?0:c[0][1]!==c[1][1]?1:2,vAx=c[1][0]!==c[2][0]?0:c[1][1]!==c[2][1]?1:2;
    const idx=(p)=>base+p[0]+(p[2]<<4)+(p[1]<<8),p=[0,0,0],q=[0,0,0];
    for(let s=0;s<DN;s++){p[n]=s;q[n]=s;
      for(let j=0;j<D2;j++)for(let i=0;i<D1;i++){p[a1]=i;p[a2]=j;const gi=idx(p),k=G_KEY[gi];if(!k)continue;const mode=G_MODE[gi];
        const along1=mode===1||(mode===2?uAx===a1:vAx===a1),along2=mode===1||(mode===2?uAx===a2:vAx===a2);
        let w=1;q[a2]=j;if(along1)while(i+w<D1){q[a1]=i+w;const g2=idx(q);if(G_KEY[g2]!==k||G_MODE[g2]!==mode)break;w++;}
        let h=1;if(along2)grow:while(j+h<D2){q[a2]=j+h;for(let t=0;t<w;t++){q[a1]=i+t;const g2=idx(q);if(G_KEY[g2]!==k||G_MODE[g2]!==mode)break grow;}h++;}
        for(let jj=0;jj<h;jj++)for(let ii=0;ii<w;ii++){q[a1]=i+ii;q[a2]=j+jj;G_KEY[idx(q)]=0;}
        let K=k-1;const tile=K%1024;K=Math.floor(K/1024);const ti=K%32;K=Math.floor(K/32);const cA=K%262144,cB=Math.floor(K/262144);
        const tint=ti?(BIOME_TINT[ti-1]||WHITE_TINT):WHITE_TINT,sz=[1,1,1];sz[a1]=w;sz[a2]=h;
        if(buf.v+4>buf.cap)buf.grow();const b=buf.v,tu=(tile&15)/16,tv=(tile>>4)/ATLAS_ROWS;
        for(let v=0;v<4;v++){const cn=c[v],o=b+v,cv=mode===1?cA:mode===2?(v<2?cA:cB):(v===0||v===3?cA:cB);
          buf.pos[o*3]=p[0]+cn[0]*sz[0];buf.pos[o*3+1]=p[1]+cn[1]*sz[1];buf.pos[o*3+2]=p[2]+cn[2]*sz[2];
          buf.uv[o*2]=tu;buf.uv[o*2+1]=tv;buf.rep[o*2]=UVS[v][0]*sz[uAx];buf.rep[o*2+1]=(1-UVS[v][1])*sz[vAx];
          buf.lt[o*3]=F.shade*AO_CURVE[cv%4];buf.lt[o*3+1]=(Math.floor(cv/4)%256)/180;buf.lt[o*3+2]=Math.floor(cv/1024)/180;buf.tint[o*3]=tint[0];buf.tint[o*3+1]=tint[1];buf.tint[o*3+2]=tint[2];}
        const I=buf.idx;let ii=buf.i;I[ii++]=b;I[ii++]=b+1;I[ii++]=b+2;I[ii++]=b;I[ii++]=b+2;I[ii++]=b+3;buf.i=ii;buf.v=b+4;
      }}
  }
  G_USED=false;
}
let meshStats = { last:0, avg:0 };
function meshChunkSync(ch){
  const t0=performance.now();LIQ_OX=(((ch.cx*16)%1024)+1024)%1024;LIQ_OZ=(((ch.cz*16)%1024)+1024)%1024;if(G_USED){G_KEY.fill(0);G_USED=false;}   // a mesh that threw part-way left greedy keys behind
  if(!ch.biomes){ch.biomes=new Uint8Array(256);for(let z=0;z<16;z++)for(let x=0;x<16;x++)ch.biomes[x+z*16]=gen.biomeAt(ch.cx*16+x,ch.cz*16+z);}
  fillVolume(ch); computeLight(ch);
  if(!ch.blockLight)ch.blockLight=new Uint8Array(CS*CS*CH);
  for(let y=0;y<CH;y++)for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const i=vi(x,y,z);ch.blockLight[x+(z<<4)+(y<<8)]=blkL[i]|(skyL[i]<<4);}   // low nibble block light, high nibble sky light (lightAt samples both)
  bufSolid.reset(); bufWater.reset(); bufCut.reset();
  let minY=CH, maxY=0;
  for(let y=0;y<CH;y++){
    for(let z=0;z<CS;z++){
      let i=vi(0,y,z);
      for(let x=0;x<CS;x++,i++){
        const id=vol[i]; if(!id) continue;const sb=T_CUT[id]?bufCut:bufSolid;currentTintAll=LEAVES.has(id)||[180,182,184,B.tall_grass,B.vine].includes(id);currentTint=(currentTintAll||[B.grass,B.grass_taiga].includes(id))?(BIOME_TINT[ch.biomes[x+z*16]]||WHITE_TINT):WHITE_TINT;
        if(y<minY) minY=y; if(y>maxY) maxY=y;
        if(SHAPE_CACHE[id]){pushShape(sb,x,y,z,id,i,ch.cx*16+x,ch.cz*16+z);continue;}
        if(T_PLANT[id]){ pushPlant(sb,x,y,z,FACE_TILE[id*6],i,id===B.nether_wart_block?.2+(ch.plantAges?.[x+(z<<4)+(y<<8)]||0)*.15:BLOCKS[id].plantHeight||1); continue; }
        if(T_TORCH[id]){ pushTorch(sb,x,y,z,FACE_TILE[id*6],i); continue; }
        if(id>=195&&id<=210){ pushWire(sb,x,y,z,id,i); continue; }
        if(T_FLAT[id]){ const l=[1, skyL[i]/15, blkL[i]/15], uv=tileUV(FACE_TILE[id*6],0,0,16,16), h=y+0.03;
          pushRawQuad(sb,[[x,h,z+1],[x+1,h,z+1],[x+1,h,z],[x,h,z]],uv,l); continue; }
        const liq=T_LIQ[id];
        if(liq){
          const above=vol[i+VXZ], yTop = T_LIQ[above]?1:0.875;liquidCorners(i,BLOCKS[id].fluid);
          for(let f=0;f<6;f++){ const nid=vol[i+FACE_N_OFF[f]];
            if(T_LIQ[nid] || T_OPAQUE[nid]) continue;
            if(f===3 && nid!==0 && !T_PLANT[nid]) continue;
            pushQuad(bufWater,f,x,y,z,0,i,true,yTop,_liquidCorners,BLOCKS[id].fluid==='lava'); }
          continue;
        }
        const cs=T_CULLSELF[id],greedy=CONFIG.greedyMesh!==false&&!CONFIG.mipmaps&&sb===bufSolid&&BLOCKS[id].model!=='farmland';
        for(let f=0;f<6;f++){
          const nid=vol[i+FACE_N_OFF[f]];
          if(T_OPAQUE[nid]) continue;
          if(nid===id && cs) continue;
          if(greedy&&!T_EMIS[id]){const mode=cornerData(f,i);if(mode){greedyPut(f,x,y,z,FACE_TILE[id*6+f],(currentTintAll||f===2)&&currentTint!==WHITE_TINT?ch.biomes[x+z*16]+1:0,mode);continue;}}
          pushQuad(sb,f,x,y,z,FACE_TILE[id*6+f],i,false,BLOCKS[id].model==='farmland'?.9375:1,null,T_EMIS[id]?4:0);
        }
      }
    }
  }
  greedyEmit(bufSolid);
  ch.solidGeo = buildGeometry(bufSolid, ch.solidGeo);
  ch.waterGeo = buildGeometry(bufWater, ch.waterGeo);
  ch.cutGeo = buildGeometry(bufCut, ch.cutGeo);
  const r = Math.sqrt(128 + ((maxY-minY+1)/2)**2), cy=(minY+maxY+1)/2;
  for(const g of [ch.solidGeo, ch.waterGeo, ch.cutGeo]) if(g){ g.boundingSphere = new THREE.Sphere(new THREE.Vector3(8,cy,8), r); }
  attachMeshes(ch);
  ch.dirty=false; ch.urgent=false; ch.meshed=true;
  const dt=performance.now()-t0; meshStats.last=dt; meshStats.avg=meshStats.avg*0.95+dt*0.05;
}
function buildGeometry(buf, old){
  if(old) old.dispose();
  if(buf.v===0) return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(buf.pos.slice(0,buf.v*3),3));
  g.setAttribute('uv', new THREE.BufferAttribute(buf.uv.slice(0,buf.v*2),2)); g.setAttribute('aRep', new THREE.BufferAttribute(buf.rep.slice(0,buf.v*2),2));
  g.setAttribute('aLight', new THREE.BufferAttribute(buf.lt.slice(0,buf.v*3),3));g.setAttribute('aTint',new THREE.BufferAttribute(buf.tint.slice(0,buf.v*3),3));
  const idx = buf.v>65535 ? buf.idx.slice(0,buf.i) : Uint16Array.from(buf.idx.subarray(0,buf.i));
  g.setIndex(new THREE.BufferAttribute(idx,1));
  return g;
}
