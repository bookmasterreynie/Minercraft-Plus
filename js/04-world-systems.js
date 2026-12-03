"use strict";

/* =========================================================================
   11. SAVE / LOAD — world meta + per-chunk edit lists in localStorage
   ========================================================================= */
const SAVE_KEY='bc.world', CHUNK_PREFIX='bc.c.', SETTINGS_KEY='bc.settings';
const store = {
  get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  set(k,v){ try{ localStorage.setItem(k,v); return true; }catch(e){ return false; } },
  del(k){ try{ localStorage.removeItem(k); }catch(e){} },
  keys(){ try{ return Object.keys(localStorage); }catch(e){ return []; } },
};
world.persist = false;world.genVersion=18;world.netherGen=16;world.endGen=2; world.containers = new Map(); world.name='World';
function loadChunkEdits(cx,cz){
  const k=ckey(cx,cz); if(world.edits.has(k)) return world.edits.get(k);
  if(!world.persist) return null;
  const raw=store.get(chunkPrefix()+cx+','+cz); if(!raw) return null;
  const m=new Map();
  for(const part of raw.split(',')){ if(!part) continue; const [a,b]=part.split('.'); m.set(parseInt(a,36), parseInt(b,36)); }
  world.edits.set(k,m); return m;
}
/* ---- multiple worlds: slot '' keeps the original single-world keys so old saves load unchanged ---- */
const WORLDS_KEY='bc.worlds', LAST_SLOT_KEY='bc.lastSlot';
let worldSlot='';
const slotBase=(slot=worldSlot)=>slot?'bc.w'+slot+'.':'bc.';
function saveKey(slot=worldSlot){ return slotBase(slot)+'world'; }
const DIMENSIONS=['overworld','nether','end','groundzero','outerend','tesseract'];
function chunkPrefixFor(dim,slot=worldSlot){ const phase=((world.tesseractPhase||0)%4+4)%4;return slotBase(slot)+(dim==='nether'?'n.c.':dim==='end'?'e.c.':dim==='groundzero'?'g.c.':dim==='outerend'?'o.c.':dim==='tesseract'?(phase===0?'t.c.':'t'+phase+'.c.'):'c.'); }
function isSlotChunkKey(k,slot=worldSlot){ const b=slotBase(slot); if(!k.startsWith(b)) return false; return /^(?:(?:n|e|g|o|t(?:[1-3])?)\.)?c\.-?\d+,-?\d+$/.test(k.slice(b.length)); }
function slotKeys(slot){ const b=slotBase(slot); return store.keys().filter(k=>k===saveKey(slot)||k===b+'backup'||isSlotChunkKey(k,slot)); }
function readMeta(slot=worldSlot){ try{ const r=store.get(saveKey(slot)); return r?migrateMeta(JSON.parse(r)):null; }catch(e){ return null; } }
function wipeSave(slot=worldSlot){ for(const k of slotKeys(slot)) store.del(k); }
function worldList(){
  let list=null; try{ list=JSON.parse(store.get(WORLDS_KEY)||'null'); }catch(e){}
  if(!Array.isArray(list)){ list=[]; const m=readMeta(''); if(m) list.push({id:'',name:m.name||'World',mode:m.mode,seed:m.seed,played:Date.now()}); store.set(WORLDS_KEY,JSON.stringify(list)); }
  return list.filter(w=>w&&typeof w.id==='string'&&store.get(saveKey(w.id))!==null);
}
function saveWorldList(list){ store.set(WORLDS_KEY,JSON.stringify(list)); }
function touchWorldEntry(){ const list=worldList(); let e=list.find(w=>w.id===worldSlot); if(!e){ e={id:worldSlot}; list.push(e); } Object.assign(e,{name:world.name,mode:player.mode,hardcore:!!world.hardcore,seed:world.seed,played:Date.now(),online:world.mp?.on?world.mp.vis:null}); saveWorldList(list); store.set(LAST_SLOT_KEY,worldSlot); }
function newSlotId(){ let id; do{ id=Date.now().toString(36)+((Math.random()*1296)|0).toString(36); }while(store.get(saveKey(id))!==null); return id; }
function slotBytes(slot){ let n=0; for(const k of slotKeys(slot)) n+=(store.get(k)||'').length*2+k.length*2; return n; }
function deleteWorldSlot(slot){ wipeSave(slot); saveWorldList(worldList().filter(w=>w.id!==slot)); if(store.get(LAST_SLOT_KEY)===slot) store.del(LAST_SLOT_KEY); }
let saveFailed=false;
function saveWorld(){
  if(!world.persist) return false;
  let ok=true;
  for(const k of world.dirtyEdits){
    const m=world.edits.get(k); if(!m) continue;
    const cx=Math.floor(k/65536)-32768, cz=(k%65536)-32768;
    let out=''; for(const [li,id] of m) out+=li.toString(36)+'.'+id.toString(36)+',';
    if(!store.set(chunkPrefix()+cx+','+cz, out)) ok=false;
  }
  if(ok) world.dirtyEdits.clear();
  const containers=[]; for(const [k,c] of world.containers) containers.push([k,{t:c.type,s:c.slots.map(st=>packStack(st)),b:c.burn||0,bm:c.burnMax||0,c:c.cook||0,p:!!c.powered,o:c.owner||undefined,x:c.xp||undefined}]);
  const meta = { v:27, minecarts:world.minecartRecords||[], notePitches:world.notePitches||{}, features:world.features||{atomicAge:true,deepDark:true,redstone:true}, sculkWarnings:world.sculkWarnings||0, rules:world.rules||{doDaylightCycle:true,doMobSpawning:true,keepInventory:false}, realm:world.realm||normRealm(), realmGen:world.realmGen||1, decor:world.decor||{}, ocean:world.ocean||{}, blasts:world.blasts||[], bombs:atomicBombsSave(), rads:+(player.rads||0).toFixed(2), atomic:atomicSave(), graves:world.graves||[], waypoints:world.waypoints||{}, villages:world.villages||{}, netherGen:world.netherGen||world.genVersion, endGen:world.endGen||1, dayLock:!!world.dayLock, endPortals:world.endPortals||[], endBoss:world.endBoss||{defeated:false}, pendingItems:[...craftGrid2,...craftGrid3,cursor].filter(Boolean).map(packStack), portalLinks:world.portalLinks||[],offhand:packStack(offhand[0]),pistons:[...pistonSticky],plantAges:[...world.plantAges], stats:worldStats,deathCause:world.deathCause||'', dimension:world.dimension||'overworld',dimensions:world.dimensionStates||{},tesseractPhase:world.tesseractPhase||0,tesseractClock:world.tesseractClock||0, effects:player.effects||{}, advancements:[...advancements], tnt:primedTNT.map(e=>[e.pos.x,e.pos.y,e.pos.z,e.fuse]), days:dayCount,weather:{type:weather.type,remaining:weather.remaining}, generator:world.genVersion||2, mp:world.mp||undefined, signs:[...signTexts], armor:armorSlots.map(packStack), xpOrbs:xpOrbs.map(e=>[e.value,e.pos.x,e.pos.y,e.pos.z]), mobs:saveMobs(), mobChunks:[...mobChunks], name:world.name, seed:world.seed, mode:player.mode, hardcore:!!world.hardcore, time:dayTime, spawn:world.spawn,
    p:{ x:+player.pos.x.toFixed(4), y:+player.pos.y.toFixed(4), z:+player.pos.z.toFixed(4), yaw:+player.yaw.toFixed(3), pitch:+player.pitch.toFixed(3),
        fire:player.fire||0, hp:player.health, food:player.food, sat:player.sat, xp:player.xp, fly:player.flying },
    inv: inv.slots.map(st=>packStack(st)), sel:inv.sel, containers,
    items: itemEntities.slice(-200).map(e=>[e.id,e.count,+e.pos.x.toFixed(2),+e.pos.y.toFixed(2),+e.pos.z.toFixed(2),Math.round(e.age),e.d??null,e.en||null]) };
  world.saveSnapshot=meta;
  if(!store.set(saveKey(), JSON.stringify(meta))) ok=false;
  if(ok) touchWorldEntry();
  if(!ok && !saveFailed){ saveFailed=true; toast('Could not save: browser storage is full or blocked'); }
  if(ok)saveFailed=false;return ok;
}
function loadSettings(){ try{ const s=JSON.parse(store.get(SETTINGS_KEY)||'{}'); Object.assign(CONFIG,s); if(!(s.settingsV>=2)){ if(!(s.renderDistance>6)) CONFIG.renderDistance=12; CONFIG.settingsV=2; } }catch(e){} }   // v2: the old 6-chunk default became 12
function saveSettings(){ store.set(SETTINGS_KEY, JSON.stringify(CONFIG)); }
Object.assign(CONFIG, { volume:0.8, bob:true, clouds:true, guiScale:'auto', showFps:false });
loadSettings();

/* =========================================================================
   12. SURVIVAL — health, hunger, air, XP, damage
   ========================================================================= */
Object.assign(player, { food:20, sat:5, exh:0, xp:0, regenT:0, starveT:0, drownT:0, cactusT:0, eatT:0, chewT:0 });
function xpForLevel(l){ return l<16 ? 2*l+7 : (l<31 ? 5*l-38 : 9*l-158); }
function xpLevel(total){ let l=0; while(total>=xpForLevel(l)){ total-=xpForLevel(l); l++; } return [l, total/xpForLevel(l)]; }
function damage(n, cause){
  if(player.mode==='creative' || player.mode==='spectator' || gameState==='dead' || n<=0) return;
  if(cause==='fire'&&player.effects?.fire_resistance>0)return;
  n=absorbDamage(n,cause);
  player.health = Math.max(0, player.health-n); player.hurtTime=0.4;
  if(typeof sfx==='object') sfx.hurt(cause);
  if(player.health<=0) die(cause);
}
function die(cause){
  world.deathCause=cause;
  if(guiOpen)closeGuiSilently();
  if(riding)riding=null;
  if(player.mode==='survival'){ for(let i=0;i<36;i++){ const st=inv.slots[i]; if(st){ spawnItem(st.id, st.count, player.pos.x, player.pos.y+1, player.pos.z, true,st); inv.slots[i]=null; } } onInventoryChange(); }
  if(player.mode==='survival'&&offhand[0]){const st=offhand[0];spawnItem(st.id,st.count,player.pos.x,player.pos.y+1,player.pos.z,true,st);offhand[0]=null;}
  if(player.mode==='survival')for(let i=0;i<4;i++){const st=armorSlots[i];if(st){spawnItem(st.id,1,player.pos.x,player.pos.y+1,player.pos.z,true,st);armorSlots[i]=null;}}
  onInventoryChange();deathMessage.textContent=deathText(cause);
  setState('dead');
  $('deathScore').textContent = 'Score: '+player.xp;saveWorld();
  document.exitPointerLock && document.exitPointerLock();
}
function respawn(resume=true){
  world.deathCause='';
  if(world.dimension!=='overworld'&&world.persist){ player.health=20; player.food=20; player.sat=5; player.air=300; player.xp=0; player.fire=0; player.effects={}; player.hurtTime=0; player.exh=0;
    if(switchDimension('overworld',null,'home')){ if(!resume) world.quitAfterLoad=true; return true; } }
  const s=world.spawn||[0.5,80,0.5];
  player.pos.set(s[0], s[1], s[2]); player.vel.set(0,0,0); player.fallStart=null;
  player.health=20; player.food=20; player.sat=5; player.air=300; player.xp=0;player.fire=0;player.effects={};player.hurtTime=0;player.exh=0;spawnPending=true;respawnPending=true;
  if(resume){setState('playing');requestLock();}return saveWorld();
}
events.onJump = ()=>{ player.exh += player.sprinting?0.2:0.05; if(typeof sfx==='object') sfx.jump(); };
events.onLand = (dist)=>{ if(typeof sfx==='object') sfx.land(dist); if(dist>3.5) damage(Math.floor(dist-3),'fall'); };
function updateSurvival(dt){
  const p=player;
  p.hurtTime=Math.max(0,p.hurtTime-dt);
  if(CONFIG.difficulty==='peaceful'){p.food=20;p.health=Math.min(20,p.health+dt*.5);}
  if(p.mode==='creative'){ p.health=20; p.food=20; p.air=300; return; }
  if(p.sprinting && p.onGround) p.exh += Math.hypot(p.vel.x,p.vel.z)*dt*0.1;
  if(p.exh>=4){ p.exh-=4; if(p.sat>0) p.sat=Math.max(0,p.sat-1); else p.food=Math.max(0,p.food-1); }
  if(p.food>=18 && p.health<20){ p.regenT+=dt; if(p.regenT>=4){ p.regenT=0; p.health=Math.min(20,p.health+1); p.exh+=6; } } else p.regenT=0;
  if(p.food<=6) p.sprinting=false;
  if(p.food===0){ p.starveT+=dt; if(p.starveT>=4){ p.starveT=0; if(p.health>10) damage(1,'starve'); } }
  if(p.eyeInWater){ p.air-=dt*20; if(p.air<=0){ p.air=0; p.drownT+=dt; if(p.drownT>=1){ p.drownT=0; damage(2,'drown'); } } }
  else p.air=Math.min(300, p.air+dt*100);
  // cactus contact
  let touching=false; const x0=Math.floor(p.pos.x-PW-0.05), x1=Math.floor(p.pos.x+PW+0.05), z0=Math.floor(p.pos.z-PW-0.05), z1=Math.floor(p.pos.z+PW+0.05);
  for(let y=Math.floor(p.pos.y-0.05);y<=Math.floor(p.pos.y+PH);y++) for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++) if(world.getBlock(x,y,z)===B.cactus) touching=true;
  if(touching){ p.cactusT+=dt; if(p.cactusT>=0.5){ p.cactusT=0; damage(1,'cactus'); } } else p.cactusT=0.5;
  // eating
  const held=inv.held(), food = held && ITEMS[held.id] && ITEMS[held.id].food;
  if(mouse.right && food && p.food<20){
    p.eatT+=dt; p.chewT-=dt; if(p.chewT<=0){ p.chewT=0.22; if(typeof sfx==='object') sfx.eat(); }
    if(p.eatT>=1.6){ p.eatT=0; p.food=Math.min(20,p.food+food); p.sat=Math.min(p.food,p.sat+food*1.2); inv.consumeHeld(1); if(typeof sfx==='object') sfx.burp(); }
  } else p.eatT=0;
}

/* =========================================================================
   13. CRAFTING & SMELTING
   ========================================================================= */
const PLANKS=[B.planks,B.spruce_planks,B.cherry_planks,B.birch_planks];
const RECIPES=[];
function shaped(pattern,key,out,count=1){ RECIPES.push({pattern,key,out,count}); }
function shapeless(items,out,count=1){ RECIPES.push({shapeless:items,out,count}); }
shapeless([B.log],B.planks,4); shapeless([B.spruce_log],B.spruce_planks,4); shapeless([B.cherry_log],B.cherry_planks,4); shapeless([B.birch_log],B.birch_planks,4);
shaped(['P','P'],{P:PLANKS},B.stick,4);
shaped(['PP','PP'],{P:PLANKS},B.crafting_table);
shaped(['C','S'],{C:[B.coal],S:[B.stick]},B.torch,4);
shaped(['SS','SS'],{S:[B.sand]},B.sandstone);
shaped(['SS','SS'],{S:[B.stone]},B.stone_bricks,4);
shaped(['CCC','C C','CCC'],{C:[B.cobblestone]},B.furnace);
shaped(['PPP','P P','PPP'],{P:PLANKS},B.chest);
shaped(['PPP','LLL','PPP'],{P:PLANKS,L:[B.log,B.spruce_log,B.birch_log,B.cherry_log]},B.bookshelf);
shaped(['GG','GG'],{G:[B.glowstone_dust]},B.glowstone);
shaped(['BB','BB'],{B:[B.brick]},B.bricks);
shaped(['SS','SS'],{S:[B.string]},B.wool);
shaped(['SS','SS'],{S:[B.snow]},B.ice);
shaped([' SF','S F',' SF'],{S:[B.stick],F:[B.string]},B.bow);
shaped(['F','S','P'],{F:[B.flint],S:[B.stick],P:[B.feather]},B.arrow,4);
TOOL_MATS.forEach(([m],mi)=>{
  const X = m==='wooden'?PLANKS : m==='stone'?[B.cobblestone] : m==='iron'?[B.iron_ingot] : m==='golden'?[B.gold_ingot] : [B.diamond];
  const k={X, S:[B.stick]}, id=(kind)=>300+mi*5+TOOL_KINDS.findIndex(t=>t[0]===kind);
  shaped(['XXX',' S ',' S '],k,id('pickaxe'));
  shaped(['XX','XS',' S'],k,id('axe'));
  shaped(['X','S','S'],k,id('shovel'));
  shaped(['X','X','S'],k,id('sword'));
  shaped(['XX',' S',' S'],k,id('hoe'));
});
for(const [mi,[m,ingredient]] of ARMOR_MATS.entries()){
 const key={X:[ingredient]};[['XXX','X X'],['X X','XXX','XXX'],['XXX','X X','X X'],['X X','X X']].forEach((pattern,i)=>shaped(pattern,key,330+mi*4+i));
}
shapeless([B.iron_ingot],B.iron_nugget,9);shapeless([B.gold_ingot],B.gold_nugget,9);
shaped(['NNN','NNN','NNN'],{N:[B.iron_nugget]},B.iron_ingot);shaped(['NNN','NNN','NNN'],{N:[B.gold_nugget]},B.gold_ingot);
shaped(['WWW'],{W:[B.wheat]},B.bread);shaped(['WWW','WWW','WWW'],{W:[B.wheat]},B.hay_bale);
shapeless([B.hay_bale],B.wheat,9);shapeless([B.bone],B.bone_meal,3);shaped(['SSS'],{S:[B.sugar_cane]},B.paper,3);
const SMELT = {}; SMELT[B.potato]=B.baked_potato; SMELT[B.raw_pork]=B.cooked_pork; SMELT[B.raw_beef]=B.cooked_beef; SMELT[B.raw_chicken]=B.cooked_chicken; SMELT[B.sand]=B.glass; SMELT[B.cobblestone]=B.stone; SMELT[B.iron_ore]=B.iron_ingot; SMELT[B.gold_ore]=B.gold_ingot;
for(const l of [B.log,B.spruce_log,B.birch_log,B.cherry_log]) SMELT[l]=B.coal;
SMELT[B.mud]=B.brick; SMELT[B.netherrack]=B.brick;   // mud and netherrack fire into bricks
const SMELT_XP={[B.iron_ore]:.7,[B.gold_ore]:1,[B.raw_copper]:.7,[B.copper_ore]:.7};
const FUEL = {}; FUEL[B.coal]=80; FUEL[B.stick]=5; FUEL[B.crafting_table]=15; FUEL[B.chest]=15; FUEL[B.bookshelf]=15;
for(const p of PLANKS) FUEL[p]=15; for(const l of [B.log,B.spruce_log,B.birch_log,B.cherry_log]) FUEL[l]=15;
for(let k=0;k<5;k++) FUEL[300+k]=10;

function matchRecipe(grid, n){
  let x0=n,y0=n,x1=-1,y1=-1; const ids=[];
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const s=grid[y*n+x]; if(s){ ids.push(s.id); x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y); } }
  if(!ids.length) return null;
  const w=x1-x0+1, h=y1-y0+1;
  for(const r of RECIPES){
    if(r.shapeless){
      if(ids.length!==r.shapeless.length) continue;
      const need=[...r.shapeless]; let ok=true; for(const id of ids){ const i=need.indexOf(id); if(i<0){ok=false;break;} need.splice(i,1); }
      if(ok) return r; continue;
    }
    const ph=r.pattern.length, pw=Math.max(...r.pattern.map(s=>s.length));
    if(ph!==h || pw!==w) continue;
    for(const mirror of [false,true]){
      let ok=true;
      for(let y=0;y<h && ok;y++) for(let x=0;x<w && ok;x++){
        const ch=(r.pattern[y][mirror? w-1-x : x]||' '); const s=grid[(y+y0)*n+(x+x0)];
        if(ch===' '){ if(s) ok=false; } else if(!s || !r.key[ch].includes(s.id)) ok=false;
      }
      if(ok) return r;
    }
  }
  return null;
}

/* =========================================================================
   14. CONTAINERS — furnace & chest state per block position
   ========================================================================= */
const posKey=(x,y,z)=>x+','+y+','+z;
function getContainer(x,y,z, type){
  const k=posKey(x,y,z); let c=world.containers.get(k);
  if(!c){ c = type==='grave'?{type,slots:new Array(41).fill(null),owner:'',xp:0}:type==='hopper'?{type,slots:new Array(5).fill(null)}:type==='brewing'?{type,slots:new Array(5).fill(null),burn:0,burnMax:20,cook:0}:type==='furnace' ? {type, slots:[null,null,null], burn:0, burnMax:0, cook:0} : type==='enrichment' ? {type, slots:[null,null,null,null], burn:0, burnMax:0, cook:0} : {type, slots:new Array(27).fill(null)}; world.containers.set(k,c);
    const ch=world.get(x>>4,z>>4),li=(x&15)+((z&15)<<4)+(y<<8);
    if(type==='chest'&&(world.genVersion>=2||world.dimension==='nether'&&world.netherGen>=10)&&ch?.data&&world.getBlock(x,y,z)>=B.chest&&world.getBlock(x,y,z)<B.chest+4&&!world.edits.get(ckey(x>>4,z>>4))?.has(li)){
      const special=chestLoot(x,y,z);if(special)c.slots=special;
      const R=mulberry32(world.seed^Math.imul(x,73856093)^Math.imul(z,19349663)^y),loot=[[B.bread,3],[B.iron_ingot,3],[B.coal,6],[B.torch,8],[B.seeds,5],[B.apple,2],[B.gold_ingot,2],[B.carrot,3],[B.potato,3]];
      if(!special)for(let i=0;i<5;i++){const [id,count]=loot[(R()*loot.length)|0];c.slots[i*5%27]=makeStack(id,1+((R()*count)|0));}
    }
  }
  c.x=x; c.y=y; c.z=z; return c;
}
function dropContainer(x,y,z){
  const k=posKey(x,y,z), c=world.containers.get(k); if(!c) return;
  for(const st of c.slots) if(st) spawnItem(st.id, st.count, x+0.5, y+0.5, z+0.5,false,st);
  world.containers.delete(k);
}
let furnaceTick=0;
function updateFurnaces(dt){
  furnaceTick+=dt; if(furnaceTick<0.1) return; const step=furnaceTick; furnaceTick=0;
  for(const c of world.containers.values()){
    if(c.type!=='furnace') continue;
    if(world.getBlock(c.x,c.y,c.z)<0) continue;          // chunk not loaded
    const [inS, fuelS, outS] = c.slots;
    const res = inS ? SMELT[inS.id] : undefined;
    const canOut = res!==undefined && (!outS || (outS.id===res && outS.count<maxStack(res)));
    const wasLit = c.burn>0;
    if(c.burn>0) c.burn-=step;
    if(c.burn<=0 && canOut && fuelS && FUEL[fuelS.id]){ c.burnMax=c.burn=FUEL[fuelS.id]; fuelS.count--; if(fuelS.count<=0) c.slots[1]=null; }
    if(c.burn>0 && canOut){ c.cook+=step; if(c.cook>=10){ c.cook=0; c.xp=(c.xp||0)+(SMELT_XP[inS.id]??.15); if(outS) outS.count++; else c.slots[2]={id:res,count:1}; inS.count--; if(inS.count<=0) c.slots[0]=null; } }
    else c.cook=Math.max(0,c.cook-step*2);
    if(c.burn<0) c.burn=0;
    const lit=c.burn>0;
    if(lit!==wasLit){ const id=world.getBlock(c.x,c.y,c.z); const b=BLOCKS[id]; if(b && b.container==='furnace') world.setBlock(c.x,c.y,c.z, (lit?B.furnace_lit:B.furnace)+b.facing); }
    if(guiOpen && guiData===c) renderGui();
  }
  tickEnrichment(step);
}
