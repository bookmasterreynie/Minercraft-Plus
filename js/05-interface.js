"use strict";

/* =========================================================================
   15. GUI IMAGERY — hotbar, hearts, hunger, XP, buttons, item icons
   ========================================================================= */
function pxCanvas(w,h,fn){ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; fn(g); return c; }
function artCanvas(rows, pal){ return pxCanvas(rows[0].length, rows.length, g=>{ rows.forEach((r,y)=>{ for(let x=0;x<r.length;x++){ const c=pal[r[x]]; if(c){ g.fillStyle=c; g.fillRect(x,y,1,1); } } }); }); }
const GUI = {};
function buildGuiImages(){
  GUI.hotbar = pxCanvas(182,22,g=>{ g.fillStyle='rgba(18,18,18,0.62)'; g.fillRect(0,0,182,22);
    for(let i=0;i<9;i++){ const x=1+i*20; g.fillStyle='rgba(116,116,116,0.95)'; g.fillRect(x,1,20,1); g.fillRect(x,20,20,1); g.fillRect(x,1,1,20); g.fillRect(x+19,1,1,20);
      g.fillStyle='rgba(60,60,60,0.55)'; g.fillRect(x+1,2,18,18); g.fillStyle='rgba(150,150,150,0.35)'; g.fillRect(x+1,2,18,1); g.fillRect(x+1,2,1,18); }
    g.fillStyle='#000'; g.fillRect(0,0,182,1); g.fillRect(0,21,182,1); g.fillRect(0,0,1,22); g.fillRect(181,0,1,22); }).toDataURL();
  GUI.hotsel = pxCanvas(24,24,g=>{ g.fillStyle='#000'; g.fillRect(0,0,24,24); g.clearRect(3,3,18,18); g.fillStyle='#fff'; g.fillRect(1,1,22,2); g.fillRect(1,21,22,2); g.fillRect(1,1,2,22); g.fillRect(21,1,2,22);
    g.fillStyle='#a8a8a8'; g.fillRect(3,3,18,1); g.fillRect(3,20,18,1); g.fillRect(3,3,1,18); g.fillRect(20,3,1,18); g.clearRect(0,0,1,1); g.clearRect(23,0,1,1); g.clearRect(0,23,1,1); g.clearRect(23,23,1,1); }).toDataURL();
  const heart=['.oo...oo.','oRRo.oRRo','oRWRoRRRo','oRRRRRRRo','oRRRRRRRo','.oRRRRRo.','..oRRRo..','...oRo...','....o....'];
  const half=(rows)=>rows.map(r=>r.split('').map((c,x)=> (x>4 && (c==='R'||c==='W')) ? 'E':c).join(''));
  const empty=(rows)=>rows.map(r=>r.replace(/[RW]/g,'E'));
  const hp={o:'#1a0a0a',R:'#e01818',W:'#ff9a9a',E:'#3a1010'};
  GUI.heart=artCanvas(heart,hp).toDataURL(); GUI.heartHalf=artCanvas(half(heart),hp).toDataURL(); GUI.heartEmpty=artCanvas(empty(heart),hp).toDataURL();
  GUI.heartHurt=artCanvas(empty(heart),{o:'#ffffff',E:'#3a1010'}).toDataURL();
  const meat=['....ooo..','...oMMMo.','..oMmMMMo','..oMmmMMo','.ooMmmMo.','oWoooMo..','oWWo.oo..','.oWWo....','..oo.....'];
  const fp={o:'#2a160a',M:'#c87838',m:'#8a4a20',W:'#f0e8dc',E:'#3a2414'};
  GUI.food=artCanvas(meat,fp).toDataURL();
  GUI.foodHalf=artCanvas(meat.map(r=>r.split('').map((c,x)=>(x<4&&(c==='M'||c==='m'||c==='W'))?'E':c).join('')),fp).toDataURL();
  GUI.foodEmpty=artCanvas(meat.map(r=>r.replace(/[MmW]/g,'E')),fp).toDataURL();
  GUI.bubble=artCanvas(['...ooo...','..oBBBo..','.oBWBBBo.','.oBWBBBo.','.oBBBBBo.','..oBBBo..','...ooo...','.........','.........'],{o:'#103080',B:'#3870e0',W:'#e0f0ff'}).toDataURL();
  GUI.xpbg=pxCanvas(182,5,g=>{ g.fillStyle='#000'; g.fillRect(0,0,182,5); g.fillStyle='#3a3a3a'; g.fillRect(1,1,180,3); for(let x=1;x<181;x+=18){ g.fillStyle='#000'; g.fillRect(x,1,1,3);} }).toDataURL();
  GUI.xpfill=pxCanvas(182,5,g=>{ g.fillStyle='#000'; g.fillRect(0,0,182,5); g.fillStyle='#7ee82a'; g.fillRect(1,1,180,3); g.fillStyle='#b8ff60'; g.fillRect(1,1,180,1); g.fillStyle='#4a9a10'; g.fillRect(1,3,180,1); }).toDataURL();
  const btn=(hover)=>pxCanvas(200,20,g=>{ const r=mulberry32(5); for(let y=0;y<20;y++) for(let x=0;x<200;x++){ const v=(hover?118:111)+(r()-0.5)*14; g.fillStyle=hover?`rgb(${v*0.82|0},${v*0.9|0},${v*1.22|0})`:`rgb(${v|0},${v|0},${v|0})`; g.fillRect(x,y,1,1); }
    g.fillStyle=hover?'#bcc8ff':'#a8a8a8'; g.fillRect(0,0,200,1); g.fillRect(0,0,1,19);
    g.fillStyle=hover?'#3a4880':'#555'; g.fillRect(0,18,200,2); g.fillRect(199,1,1,19); }).toDataURL();
  GUI.btn=btn(false); GUI.btnH=btn(true);
  GUI.arrow=artCanvas(['..........G.....','..........GG....','..........GGG...','GGGGGGGGGGGGGG..','GGGGGGGGGGGGGGG.','GGGGGGGGGGGGGG..','..........GGG...','..........GG....','..........G.....'],{G:'#8b8b8b'}).toDataURL();
  GUI.arrowFill=artCanvas(['..........W.....','..........WW....','..........WWW...','WWWWWWWWWWWWWW..','WWWWWWWWWWWWWWW.','WWWWWWWWWWWWWW..','..........WWW...','..........WW....','..........W.....'],{W:'#ffffff'}).toDataURL();
  const flame=['......G.......','.....GG.......','.....GGG......','....GGGG...G..','...GGGGGG.GG..','...GGGGGGGGG..','..GGGGGGGGGGG.','..GGGGGGGGGGG.','.GGGGGGGGGGGG.','.GGGGGGGGGGGGG','.GGGGGGGGGGGGG','..GGGGGGGGGGG.','...GGGGGGGGG..','.....GGGGG....'];
  GUI.flame=artCanvas(flame,{G:'#8b8b8b'}).toDataURL();
  GUI.flameLit=pxCanvas(14,14,g=>{ flame.forEach((r,y)=>{ for(let x=0;x<14;x++) if(r[x]==='G'){ g.fillStyle= y<5?'#ffe060':(y<10?'#ff9a20':'#e04010'); g.fillRect(x,y,1,1);} }); }).toDataURL();
  const ghost={ o:'#6a6a6a' };
  GUI.ghost = {
    helmet:artCanvas(['................','................','....oooooooo....','...o........o...','...o........o...','...o..oooo..o...','...o.o....o.o...','...ooo....ooo...','................'],ghost).toDataURL(),
    chest:artCanvas(['................','..ooo......ooo..','..o..oooooo..o..','..o..........o..','..ooo......ooo..','....o......o....','....o......o....','....o......o....','....o......o....','....oooooooo....'],ghost).toDataURL(),
    legs:artCanvas(['................','....oooooooo....','....o......o....','....o..oo..o....','....o..oo..o....','....o..oo..o....','....o..oo..o....','....oooooooo....'],ghost).toDataURL(),
    boots:artCanvas(['................','................','................','...ooo....ooo...','...o.o....o.o...','..oo.o....o.oo..','..o..o....o..o..','..oooo....oooo..'],ghost).toDataURL(),
    shield:artCanvas(['................','...oooooooooo...','...o........o...','...o........o...','...o........o...','...o........o...','....o......o....','.....o....o.....','......oooo......'],ghost).toDataURL(),
  };
  GUI.trash=artCanvas(['................','....oooooooo....','...o........o...','..oooooooooooo..','...o.o.o.o.o....','...o.o.o.o.o....','...o.o.o.o.o....','...o.o.o.o.o....','....oooooooo....'],{o:'#5a1a1a'}).toDataURL();
  // original character for the inventory preview (not any existing game's mascot)
  GUI.dollCanvas = artCanvas([
    '....HHHHHHHH....','...HHHHHHHHHH...','...HSSSSSSSSH...','...HSESSSSESH...','...HSSSSSSSSH...','...HSSMMMMSSH...','....SSSSSSSS....','......SSSS......',
    '..JJJJJJJJJJJJ..','.JJJJJJYYJJJJJJ.','.JJJJJJYYJJJJJJ.','.SJJJJJJJJJJJJS.','.SJJJJJJJJJJJJS.','.SJJJJJJJJJJJJS.','.SSJJJJJJJJJJSS.','....LLLLLLLL....',
    '....LLLLLLLL....','....LLL..LLL....','....LLL..LLL....','....LLL..LLL....','....LLL..LLL....','....LLL..LLL....','....BBB..BBB....','...BBBB..BBBB...'],
    {H:'#3a2414',S:'#e0a878',E:'#2a3a8a',M:'#a05a40',J:'#c0392b',Y:'#f1c40f',L:'#4a4a52',B:'#2a1a10'});
  GUI.doll=GUI.dollCanvas.toDataURL();
  const css=document.createElement('style');
  css.textContent=`.btn{background-image:url(${GUI.btn})} .btn:hover:not([disabled]){background-image:url(${GUI.btnH})} .slider .knob{background-image:url(${GUI.btn})}
    #hotbar{background-image:url(${GUI.hotbar})} #hotsel{background-image:url(${GUI.hotsel})} #xpbar{background-image:url(${GUI.xpbg})} #xpfill{background-image:url(${GUI.xpfill})}
    .dirtbg,#loading{background-image:linear-gradient(rgba(0,0,0,.62),rgba(0,0,0,.62)),url(${TILE_CANVAS.dirt.toDataURL()})}
    #logo .front{background-image:linear-gradient(rgba(255,255,255,.12),rgba(0,0,0,.1)),url(${TILE_CANVAS.stone.toDataURL()})}`;
  document.head.appendChild(css);
}
// Item icons: isometric cubes for blocks, flat sprites otherwise (32x32 data URLs)
const ICONS = {};
function shadeCanvas(src, f){ return pxCanvas(16,16,g=>{ g.drawImage(src,0,0); const d=g.getImageData(0,0,16,16); for(let i=0;i<d.data.length;i+=4){ d.data[i]*=f; d.data[i+1]*=f; d.data[i+2]*=f; } g.putImageData(d,0,0); }); }
function tileCanvasOf(id, face){ const t=FACE_TILE[id*6+face]; const name=Object.keys(TEX).find(n=>TEX[n]===t); return TILE_CANVAS[name]; }
const TEX_NAME = {};
// Icons are drawn at the size they are shown: 16 GUI units x the GUI scale x the device pixel ratio
// (k device pixels per texel), so flat sprites are exact integer nearest-neighbour blow-ups and block
// icons are crisp isometric cubes built texel by texel (no resampled, smeared textures).
function iconK(){const g=parseFloat(document.body.style.getPropertyValue('--g'))||2;return clamp(Math.round(g*(window.devicePixelRatio||1)),2,8);}
const _iconPix=new Map();function tilePixels(c){let d=_iconPix.get(c);if(!d){d=c.getContext('2d').getImageData(0,0,16,16).data;_iconPix.set(c,d);}return d;}
// project a point of the unit cube into icon units (a 32-unit square): top vertex at (16,2)
const isoP=(x,y,z)=>[16+14*x-14*z,2+7*x+7*z+14*(1-y)];
function isoBoxesCanvas(boxes,tileOf,k){
 const S=16*k,sc=S/32;return pxCanvas(S,S,g=>{
  const quad=(pts,col)=>{g.fillStyle=col;g.strokeStyle=col;g.beginPath();g.moveTo(pts[0][0]*sc,pts[0][1]*sc);for(let i=1;i<4;i++)g.lineTo(pts[i][0]*sc,pts[i][1]*sc);g.closePath();g.fill();g.lineWidth=.7;g.stroke();};
  const face=(tile,shade,rect,corner)=>{if(!tile)return;const d=tilePixels(tile),[u0,v0,u1,v1]=rect;
   for(let v=Math.floor(v0*16);v<Math.ceil(v1*16);v++)for(let u=Math.floor(u0*16);u<Math.ceil(u1*16);u++){const o=(v*16+u)*4;if(d[o+3]<128)continue;
    const a=Math.max(u/16,u0),b=Math.min((u+1)/16,u1),c=Math.max(v/16,v0),e=Math.min((v+1)/16,v1);if(b<=a||e<=c)continue;
    quad([corner(a,c),corner(b,c),corner(b,e),corner(a,e)],`rgb(${d[o]*shade|0},${d[o+1]*shade|0},${d[o+2]*shade|0})`);}};
  for(const [x0,y0,z0,x1,y1,z1] of boxes){
   face(tileOf(2),1,[x0,z0,x1,z1],(u,v)=>isoP(u,y1,v));                           // top: texel (x,z)
   face(tileOf(4),.8,[x0,1-y1,x1,1-y0],(u,v)=>isoP(u,1-v,z1));                     // left/front (+z): texel (x, 1-y)
   face(tileOf(0),.62,[1-z1,1-y1,1-z0,1-y0],(u,v)=>isoP(x1,1-v,1-u));}            // right (+x): texel (1-z, 1-y)
 });}
function flatIcon(c,k){return pxCanvas(16*k,16*k,g=>{g.imageSmoothingEnabled=false;g.drawImage(c,0,0,16*k,16*k);});}
function iconURL(id){
  const k=iconK(),key=k+':'+id;
  if(ICONS[key]) return ICONS[key];
  let url;const T=f=>TILE_CANVAS[TEX_NAME[FACE_TILE[id*6+f]]];
  if(!BLOCKS[id]){ const it=ITEMS[id]; url = flatIcon(TILE_CANVAS['item_'+it.icon],k).toDataURL(); }
  else {
    const b=BLOCKS[id];
    if(b.plant || b.model==='torch' || b.model==='flat' || b.liquid){
      url = flatIcon(b.liquid ? TILE_CANVAS[b.tex.all] : T(0),k).toDataURL();
    } else if(b.model==='door'||b.model==='door_open'){
      url = pxCanvas(16*k,16*k,g=>{g.imageSmoothingEnabled=false;g.drawImage(TILE_CANVAS.door_top,4*k,0,8*k,8*k);g.drawImage(TILE_CANVAS.door_bottom,4*k,8*k,8*k,8*k);}).toDataURL();
    } else if(b.model==='ladder'){
      url = flatIcon(TILE_CANVAS.ladder,k).toDataURL();
    } else if(b.model==='pane'){
      url = flatIcon(T(0)||TILE_CANVAS.glass,k).toDataURL();
    } else if(SHAPE_CACHE[id]){
      url = isoShapeIcon(id,k).toDataURL();
    } else {
      const fr=b.facing!==undefined?FACING_FACE[b.facing]:4;
      url = isoBoxesCanvas(FULL_SHAPE,f=>f===4?T(fr):T(f),k).toDataURL();
    }
  }
  return ICONS[key]=url;
}

/* =========================================================================
   16. HUD — hotbar, hearts, hunger, XP, F3, overlays
   ========================================================================= */
const hudEls = { slots:[] };
function buildHud(){
  const hb=$('hotbar');
  for(let i=0;i<9;i++){ const d=document.createElement('div'); d.className='hslot'; d.style.left=`calc(var(--g)*${3+i*20})`; d.innerHTML='<img class="icon" alt=""><span class="count"></span>'; hb.appendChild(d); hudEls.slots.push(d); }
  const hand=el('div','slot',{right:'calc(50% + var(--g)*96)',bottom:g(2),width:g(20),height:g(20),display:'none'},$('hud'));hand.id='offhandHud';hand.title='Offhand · F swaps with the selected slot';hudEls.offhand=el('div','in',{left:g(1),top:g(1)},hand,'<img class="icon" alt="Offhand"><span class="count"></span>');
  for(let i=0;i<10;i++){ $('hearts').appendChild(new Image()); $('food').appendChild(new Image()); $('bubbles').appendChild(new Image()); }
}
function setSlotEl(el, st){
  const img=el.querySelector('img'), cnt=el.querySelector('.count');
  let bar=el.querySelector('.durability');
  const max=st&&ITEMS[st.id]?.durability;
  if(max&&(st.d??max)<max){if(!bar){bar=document.createElement('i');bar.className='durability';Object.assign(bar.style,{position:'absolute',left:g(1),bottom:g(1),height:g(1),background:'#64db37',boxShadow:'0 1px 0 #111'});el.appendChild(bar);}const f=clamp(st.d/max,0,1);bar.style.width=g(14*f);bar.style.background=f<.2?'#e94028':f<.5?'#e5be35':'#64db37';bar.style.display='block';}else if(bar)bar.style.display='none';
  if(st){ const u=iconURL(st.id); if(img.dataset.u!==u){ img.src=u; img.dataset.u=u; } img.style.visibility='visible'; cnt.textContent = st.count>1? st.count : ''; }
  else { img.style.visibility='hidden'; cnt.textContent=''; }
}
let nameTimer=0, lastSel=-1, lastHeldId=-1;
function onInventoryChange(){
  for(let i=0;i<9;i++) setSlotEl(hudEls.slots[i], inv.slots[i]);
  if(hudEls.offhand){setSlotEl(hudEls.offhand,offhand[0]);hudEls.offhand.parentElement.style.display=offhand[0]?'block':'none';}
  $('hotsel').style.left=`calc(var(--g)*${-1+inv.sel*20})`;
  const hid=inv.heldId();const hd=ITEMS[hid];if(hd?.durability)$('itemName').textContent=itemLabel(hid)+' · '+(inv.held().d??hd.durability)+' / '+hd.durability;
  if(inv.sel!==lastSel || hid!==lastHeldId){ lastSel=inv.sel; lastHeldId=hid; if(hid){ $('itemName').textContent=itemLabel(hid)+(hd?.durability?' · '+(inv.held().d??hd.durability)+' / '+hd.durability:''); $('itemName').style.opacity=1; nameTimer=2; } else $('itemName').style.opacity=0; }
  if(guiOpen){if(recipeBookOpen&&['inventory','table'].includes(guiOpen))buildGui();else renderGui();}
}
let hudCache='';
function setStyle(el,prop,v){ const k='_s_'+prop; if(el[k]!==v){ el[k]=v; el.style[prop]=v; } }
function updateHud(dt){
  setStyle(attackBar,'width',g(Math.round(16*(1-combat.cooldown/.6))));
  nameTimer-=dt; if(nameTimer<0) $('itemName').style.opacity=0;
  const p=player, surv=p.mode==='survival';
  const [lvl,frac]=xpLevel(p.xp);
  const key=[surv,p.health,p.food,Math.ceil(p.air/30),lvl,frac.toFixed(2),p.hurtTime>0.3].join();
  if(key!==hudCache){
    hudCache=key;
    $('stats').style.visibility = surv?'visible':'hidden';
    const H=$('hearts').children, F=$('food').children, A=$('bubbles').children;
    for(let i=0;i<10;i++){
      const hv=p.health-i*2; H[i].src = hv>=2?GUI.heart:(hv>0?GUI.heartHalf:(p.hurtTime>0.3?GUI.heartHurt:GUI.heartEmpty));
      const fv=p.food-i*2; F[i].src = fv>=2?GUI.food:(fv===1?GUI.foodHalf:GUI.foodEmpty);
      const bub=Math.ceil(p.air/30); A[i].src=GUI.bubble; A[i].style.visibility = (p.air<300 && i<bub)?'visible':'hidden';
    }
    $('xpfill').style.width=(frac*100)+'%';
    $('xplevel').textContent = lvl>0? lvl : '';
  }
  // low health wobble
  if(surv && p.health<=4){ const H=$('hearts').children; for(let i=0;i<10;i++) H[i].style.transform=`translateY(${(Math.random()*2-1)|0}px)`; }
  setStyle($('hurtov'),'opacity',p.hurtTime>0 ? '1' : '0');
  setStyle($('waterov'),'display',p.eyeInWater&&!shadersOn()?'block':'none');
  setStyle($('clickplay'),'display',(gameState==='playing' && !locked && !noLock)?'block':'none');
}
let debugOn=false, dbgT=0;
const FACING_NAMES=['north (Towards negative Z)','west (Towards negative X)','south (Towards positive Z)','east (Towards positive X)'];
function updateDebug(dt){
  if(!debugOn && !CONFIG.showFps){ return; }
  dbgT-=dt; if(dbgT>0) return; dbgT=0.15;
  const p=player.pos, bx=Math.floor(p.x), by=Math.floor(p.y), bz=Math.floor(p.z);
  if(!debugOn){ $('dbgL').innerHTML=`<span>${fps.toFixed(0)} fps</span>`; $('dbgR').innerHTML=''; return; }
  let meshed=0, loaded=0; for(const c of world.chunks.values()){ if(c.data) loaded++; if(c.meshed) meshed++; }
  const yawDeg=((-player.yaw*180/Math.PI)%360+540)%360-180;
  const f=((Math.round(player.yaw/(Math.PI/2))%4)+4)%4;
  const t=target? `${target.x}, ${target.y}, ${target.z}\n${BLOCKS[target.id].label}` : '';
  const L=[`Minercraft 1.0 (three.js r128)`, `${fps.toFixed(0)} fps  C: ${stats.drawCalls} draws  T: ${(stats.tris/1000).toFixed(0)}k tris`,
    `Chunks: ${meshed} meshed / ${loaded} loaded / ${world.chunks.size} tracked  R: ${CONFIG.renderDistance}`,
    `Mesh: ${meshStats.last.toFixed(1)} ms (avg ${meshStats.avg.toFixed(1)})  CPU avg: ${prof.frame.toFixed(1)} ms (chunks ${prof.chunks.toFixed(1)}, render ${prof.render.toFixed(1)})`, '',
    `Simulation: ${entityClock.ms.toFixed(2)} ms; fluids ${fluidClock.ms.toFixed(2)}, random ${farmClock.ms.toFixed(2)}, redstone ${redstoneClock.ms.toFixed(2)}`,
    `XYZ: ${p.x.toFixed(3)} / ${p.y.toFixed(3)} / ${p.z.toFixed(3)}`, `Block: ${bx} ${by} ${bz}`,
    `Chunk: ${bx&15} ${by} ${bz&15} in ${bx>>4} ${bz>>4}`, `Facing: ${FACING_NAMES[f]} (${yawDeg.toFixed(1)} / ${(-player.pitch*180/Math.PI).toFixed(1)})`,
    `Biome: ${gen.BIOME_NAMES[gen.biomeAt(bx,bz)]}`, `Day ${Math.floor(dayCount)}, time ${Math.floor(dayTime*24000)}`,
    `Mode: ${player.mode}${player.flying?' (flying)':''}`];
  const R=[`JS heap: ${performance.memory? (performance.memory.usedJSHeapSize/1048576).toFixed(0)+' MB':'n/a'}`, `Display: ${innerWidth}x${innerHeight}`, `Workers: ${workers.length} terrain / ${meshWorkers.length} mesh${meshWorkerError?" (fallback)":""}`, '', t ? 'Targeted Block:\n'+t : ''];
  $('dbgL').innerHTML=L.map(s=>s?`<span>${s}</span>`:'<br>').join('');
  $('dbgR').innerHTML=R.map(s=>s?`<span>${s}</span>`:'<br>').join('');
}
let toastT=null;
function toast(msg){ const t=$('toast'); t.textContent=msg; t.style.opacity=1; clearTimeout(toastT); toastT=setTimeout(()=>t.style.opacity=0, 3000); }

/* =========================================================================
   17. CONTAINER GUI — inventory, crafting table, furnace, chest, creative
   ========================================================================= */
const offhand=[null];
let guiOpen=null, guiData=null, cursor=null, guiSlots=[], creativeTab=0, creativeScroll=0, creativeSearch='';
const craftGrid2=new Array(4).fill(null), craftGrid3=new Array(9).fill(null), craftOut=[null], armorSlots=new Array(4).fill(null);
const CREATIVE_TABS = [
  {name:'Building Blocks', icon:B.bricks, items:[B.stone,B.cobblestone,B.stone_bricks,B.bricks,B.sandstone,B.planks,B.spruce_planks,B.birch_planks,B.cherry_planks,B.log,B.spruce_log,B.birch_log,B.cherry_log,B.glass,B.wool,B.bookshelf,B.glowstone,B.snow,B.ice]},
  {name:'Natural Blocks', icon:B.grass, items:[B.grass,B.grass_taiga,B.grass_snow,B.dirt,B.sand,B.gravel,B.bedrock,B.coal_ore,B.iron_ore,B.gold_ore,B.redstone_ore,B.diamond_ore,B.leaves,B.spruce_leaves,B.birch_leaves,B.cherry_leaves,B.cactus,B.tall_grass,B.dandelion,B.poppy,B.dead_bush,B.pink_petals,B.water]},
  {name:'Functional Blocks', icon:B.crafting_table, items:[B.crafting_table,B.furnace,B.chest,B.torch,B.glowstone,B.bookshelf]},
  {name:'Tools & Items', icon:B.iron_pickaxe, items:[...Array.from({length:20},(_,i)=>300+i),B.stick,B.coal,B.iron_ingot,B.gold_ingot,B.diamond,B.redstone,B.apple,B.bread]},
  {name:'Search Items', icon:null, search:true},
  {name:'Inventory', icon:B.chest, inventory:true},
];
const allCreativeItems = ()=>{ const s=new Set(); CREATIVE_TABS.forEach(t=>(t.items||[]).forEach(i=>s.add(i))); return [...s]; };

function openGui(kind, data){
  guiOpen=kind; guiData=data||null; creativeScroll=0;
  setState('inventory');
  if(document.pointerLockElement) document.exitPointerLock();
  buildGui(); $('gui').classList.remove('hidden');
  if(typeof sfx==='object' && kind!=='inventory' && kind!=='creative') sfx.ui(kind);
}
function openInventory(table){ if(table) openGui('table'); else openGui(player.mode==='creative'?'creative':'inventory'); }
function openContainerAt(t){
  const b=BLOCKS[t.id];
  if(b.container){const c=getContainer(t.x,t.y,t.z,b.container);openGui(c.type,c);}
}
function closeGui(){
  if(!guiOpen) return;
  const grid = guiOpen==='table'?craftGrid3:craftGrid2;
  for(let i=0;i<grid.length;i++) if(grid[i]){ const l=inv.add(grid[i].id, grid[i].count,grid[i]); if(l>0) throwItem(grid[i].id,l,grid[i]); grid[i]=null; }
  if(cursor){ const l=inv.add(cursor.id,cursor.count,cursor); if(l>0) throwItem(cursor.id,l,cursor); cursor=null; }
  guiOpen=null; guiData=null; $('gui').classList.add('hidden'); $('gui').innerHTML=''; $('tooltip').classList.add('hidden'); $('cursorItem').classList.add('hidden');
  onInventoryChange();
  setState('playing'); requestLock();
}
const g=(n)=>`calc(var(--g)*${n})`;
function el(tag, cls, css, parent, html){ const e=document.createElement(tag); if(cls) e.className=cls; if(css) Object.assign(e.style,css); if(html!==undefined) e.innerHTML=html; if(parent) parent.appendChild(e); return e; }
function addSlot(panel, x, y, ref, big, ghost){
  const s=el('div','slot'+(big?' big':''),{left:g(x-1),top:g(y-1)},panel);
  const inner=el('div','in',null,s,'<img class="icon" alt=""><span class="count"></span>');
  if(ghost){ const gi=el('img','ghost',null,s); gi.src=ghost; }
  s._ref=ref; guiSlots.push({el:inner, ref, slot:s}); return s;
}
function addInvSlots(panel, x, y){
  for(let r=0;r<3;r++) for(let c=0;c<9;c++) addSlot(panel, x+c*18, y+r*18, {arr:inv.slots, i:9+r*9+c, kind:'normal', group:'main'});
  for(let c=0;c<9;c++) addSlot(panel, x+c*18, y+58, {arr:inv.slots, i:c, kind:'normal', group:'hotbar'});
}
function label(panel, x, y, text){ return el('div','t',{left:g(x),top:g(y-2)},panel,text); }
function buildGui(){
  const host=$('gui'); host.innerHTML=''; guiSlots=[];
  const wrap=el('div',null,{position:'relative', left: (recipeBookOpen && (guiOpen==='inventory'||guiOpen==='table')) ? g(76) : 0},host);
  let panel;
  if(guiOpen==='enchant'){panel=el('div','panel',{width:g(260),height:g(250)},wrap);buildEnchantGui(panel);
  }else if(guiOpen==='brewing'){panel=el('div','panel',{width:g(176),height:g(166)},wrap);label(panel,58,7,'Brewing Stand');for(let i=0;i<3;i++)addSlot(panel,36+i*36,45,{arr:guiData.slots,i,kind:'brew_bottle'});addSlot(panel,80,18,{arr:guiData.slots,i:3,kind:'brew_ingredient'});addSlot(panel,8,18,{arr:guiData.slots,i:4,kind:'brew_fuel'});const progress=label(panel,8,68,'Blaze fuel · 20 seconds per brew');progress.classList.add('brew-progress');progress.style.fontSize=g(9);addInvSlots(panel,8,84);
  }else if(guiOpen==='trade'){panel=el('div','panel',{width:g(280),height:g(230)},wrap);buildTradeGui(panel,guiData);
  }else if(guiOpen==='journal'){panel=el('div','panel',{width:g(292),height:g(214)},wrap);buildJournal(panel);
  }else if(guiOpen==='sign'){
    panel=el('div','panel',{width:g(176),height:g(90)},wrap);label(panel,12,10,'Edit Sign (16 characters)');
    const input=el('input','field',{position:'absolute',left:g(10),top:g(30),width:g(154)},panel);input.maxLength=16;input.value=signTexts.get(posKey(guiData.x,guiData.y,guiData.z))||'';input.setAttribute('aria-label','Sign text');input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();done.onclick();}};
    const done=el('button','btn',{position:'absolute',left:g(38),top:g(59),width:g(100)},panel,'Done');done.onclick=()=>{setSignText(guiData.x,guiData.y,guiData.z,input.value);closeGui();};setTimeout(()=>input.focus(),0);
  }else if(guiOpen==='inventory'){
    panel=el('div','panel',{width:g(176),height:g(166)},wrap);
    const names=['helmet','chest','legs','boots'];
    for(let i=0;i<4;i++) addSlot(panel,8,8+i*18,{arr:armorSlots,i,kind:'armor'},false,GUI.ghost[names[i]]);
    const box=el('div','dark',{left:g(25),top:g(7),width:g(51),height:g(72)},panel);
    const dc=dollCanvas(); if(dc) box.appendChild(dc); else { const d=el('img','armor-preview',{position:'absolute',left:g(9),top:g(6),width:g(32),height:g(48)},box); d.src=armorPreview(); }
    label(panel,97,7,'Crafting');
    for(let i=0;i<4;i++) addSlot(panel,98+(i%2)*18,18+(i>>1)*18,{arr:craftGrid2,i,kind:'normal',group:'craft'});
    const ar=el('img',null,{position:'absolute',left:g(134),top:g(32),width:g(16),height:g(9)},panel); ar.src=GUI.arrow;
    addSlot(panel,154,28,{arr:craftOut,i:0,kind:'result',grid:craftGrid2,n:2});
    addInvSlots(panel,8,84);
    addSlot(panel,77,62,{arr:offhand,i:0,kind:'offhand'},false,GUI.ghost.shield);
    addRecipeButton(panel,104,61); if(recipeBookOpen) buildRecipeBook(wrap,166);
  } else if(guiOpen==='table'){
    panel=el('div','panel',{width:g(176),height:g(166)},wrap);
    label(panel,28,6,'Crafting');
    for(let i=0;i<9;i++) addSlot(panel,30+(i%3)*18,17+((i/3)|0)*18,{arr:craftGrid3,i,kind:'normal',group:'craft'});
    const ar=el('img',null,{position:'absolute',left:g(90),top:g(35),width:g(22),height:g(13)},panel); ar.src=GUI.arrow;
    addSlot(panel,120,31,{arr:craftOut,i:0,kind:'result',grid:craftGrid3,n:3},true);
    label(panel,8,72,'Inventory'); addInvSlots(panel,8,84);
    addRecipeButton(panel,8,37); if(recipeBookOpen) buildRecipeBook(wrap,166);
  } else if(guiOpen==='furnace'){
    panel=el('div','panel',{width:g(176),height:g(166)},wrap);
    label(panel,72,6,'Furnace');
    addSlot(panel,56,17,{arr:guiData.slots,i:0,kind:'normal',group:'furnace'});
    addSlot(panel,56,53,{arr:guiData.slots,i:1,kind:'fuel',group:'furnace'});
    addSlot(panel,112,31,{arr:guiData.slots,i:2,kind:'output',group:'furnace'},true);
    const fl=el('div',null,{position:'absolute',left:g(57),top:g(37),width:g(14),height:g(14)},panel);
    el('img',null,{position:'absolute',inset:0,width:'100%',height:'100%'},fl).src=GUI.flame;
    const lit=el('div','flameLit',{position:'absolute',left:0,bottom:0,width:'100%',height:'0%',overflow:'hidden'},fl);
    el('img',null,{position:'absolute',left:0,bottom:0,width:g(14),height:g(14)},lit).src=GUI.flameLit;
    const ar=el('div',null,{position:'absolute',left:g(80),top:g(35),width:g(24),height:g(16)},panel);
    el('img',null,{position:'absolute',inset:0,width:'100%',height:'100%'},ar).src=GUI.arrow;
    const af=el('div','arrowFill',{position:'absolute',left:0,top:0,height:'100%',width:'0%',overflow:'hidden'},ar);
    el('img',null,{position:'absolute',left:0,top:0,width:g(24),height:g(16)},af).src=GUI.arrowFill;
    label(panel,8,72,'Inventory'); addInvSlots(panel,8,84);
  }else if(guiOpen==='enrichment'){panel=el('div','panel',{width:g(176),height:g(166)},wrap);buildEnrichGui(panel);
  }else if(guiOpen==='hopper'){panel=el('div','panel',{width:g(176),height:g(133)},wrap);label(panel,8,8,'Hopper');for(let i=0;i<5;i++)addSlot(panel,44+i*18,25,{arr:guiData.slots,i,kind:'normal',group:'chest'});addInvSlots(panel,8,51);
  }else if(guiOpen==='repair'){panel=el('div','panel',{width:g(240),height:g(190)},wrap);buildRepairGui(panel);
  }else if(guiOpen==='map'){panel=el('div','panel',{width:g(300),height:g(214)},wrap);buildMapGui(panel);
  }else if(guiOpen==='grave'){panel=el('div','panel',{width:g(176),height:g(204)},wrap);buildGraveGui(panel);
  } else if(guiOpen==='chest'||guiOpen==='dispenser'){
    panel=el('div','panel',{width:g(176),height:g(168)},wrap);
    label(panel,8,6,guiOpen==='dispenser'?'Dispenser Chest':'Chest');
    for(let i=0;i<27;i++) addSlot(panel,8+(i%9)*18,18+((i/9)|0)*18,{arr:guiData.slots,i,kind:'normal',group:'chest'});
    label(panel,8,74,'Inventory'); addInvSlots(panel,8,86);
  } else if(guiOpen==='creative'){
    buildCreative(wrap); renderGui(); return;
  }
  renderGui();
}
function buildCreative(wrap){
  const tab=CREATIVE_TABS[creativeTab];
  // top tabs (first five), bottom tab (inventory)
  const tabsTop=el('div','tabs',{left:0,top:g(-28)},wrap), tabsBot=el('div','tabs bottom',{left:g(166),top:g(134)},wrap);
  CREATIVE_TABS.forEach((t,i)=>{
    const host = i===5?tabsBot:tabsTop;
    const tb=el('div','tab'+(i===creativeTab?' on':''),i===4?{marginLeft:g(166-4*29-28+1)}:null,host);
    const im=el('img',null,null,tb); im.src = t.icon!==null? iconURL(t.icon) : searchIcon();
    tb.onmousedown=(e)=>{ e.stopPropagation(); creativeTab=i; creativeScroll=0; buildGui(); if(typeof sfx==='object') sfx.click(); };
    tb.onmousemove=(e)=>showTip(e,t.name);
    tb.onmouseleave=()=>$('tooltip').classList.add('hidden');
  });
  const panel=el('div','panel',{width:g(195),height:g(136)},wrap);
  wrap.insertBefore(panel, tabsBot);
  label(panel,8,6,tab.name);
  if(tab.inventory){
    const names=['helmet','chest','legs','boots'];
    for(let i=0;i<4;i++) addSlot(panel,54+(i>>1)*54,6+(i%2)*18+0,{arr:armorSlots,i,kind:'armor'},false,GUI.ghost[names[i]]);
    addSlot(panel,126,24,{arr:offhand,i:0,kind:'offhand'},false,GUI.ghost.shield);
    const box=el('div','dark',{left:g(72),top:g(5),width:g(34),height:g(43)},panel);
    const dc=dollCanvas(); if(dc) box.appendChild(dc); else { const d=el('img',null,{position:'absolute',left:g(5),top:g(2),width:g(24),height:g(36)},box); d.className='armor-preview';d.src=armorPreview(); }
    for(let r=0;r<3;r++) for(let c=0;c<9;c++) addSlot(panel,9+c*18,54+r*18,{arr:inv.slots,i:9+r*9+c,kind:'normal',group:'main'});
  } else {
    let items = tab.search ? allCreativeItems().filter(id=>itemLabel(id).toLowerCase().includes(creativeSearch.toLowerCase())) : tab.items;
    const rows=Math.ceil(items.length/9), maxScroll=Math.max(0,rows-5);
    creativeScroll=clamp(creativeScroll,0,maxScroll);
    for(let k=0;k<45;k++){ const idx=creativeScroll*9+k; const id=items[idx];
      addSlot(panel,9+(k%9)*18,18+((k/9)|0)*18,{kind:'palette', id: id||0}); }
    const sc=el('div','scroll',{left:g(174),top:g(17),height:g(92)},panel);
    const th=el('div','thumb',{top:g(maxScroll? creativeScroll/maxScroll*75 : 0)},sc);
    if(!maxScroll) th.style.filter='brightness(.75)';
    panel.onwheel=(e)=>{ creativeScroll=clamp(creativeScroll+(e.deltaY>0?1:-1),0,maxScroll); buildGui(); };
    th.onmousedown=(e)=>{ e.stopPropagation(); const r=sc.getBoundingClientRect(); const mv=(ev)=>{ const f=clamp((ev.clientY-r.top)/r.height,0,1); const ns=Math.round(f*maxScroll); if(ns!==creativeScroll){ creativeScroll=ns; buildGui(); } }; const up=()=>{ removeEventListener('mousemove',mv); removeEventListener('mouseup',up); }; addEventListener('mousemove',mv); addEventListener('mouseup',up); };
    if(tab.search){
      const inp=el('input','search',{left:g(82),top:g(4),width:g(89)},panel); inp.value=creativeSearch; inp.placeholder='Search...';
      inp.oninput=()=>{ creativeSearch=inp.value; creativeScroll=0; buildGui(); const ni=$('gui').querySelector('.search'); if(ni){ ni.focus(); ni.setSelectionRange(ni.value.length,ni.value.length);} };
      inp.onmousedown=(e)=>e.stopPropagation();
      setTimeout(()=>inp.focus(),0);
    }
  }
  for(let c=0;c<9;c++) addSlot(panel,9+c*18,112,{arr:inv.slots,i:c,kind:'normal',group:'hotbar'});
  const tr=addSlot(panel,173,112,{kind:'trash'}); const ti=el('img','ghost',null,tr); ti.src=GUI.trash;
}
let _searchIcon=null;
function searchIcon(){ return _searchIcon || (_searchIcon = artCanvas(['................','....oooo........','...oWWWWo.......','..oWBBBBWo......','..oWBBBBWo......','..oWBBBBWo......','..oWBBBBWo......','...oWWWWo.......','....ooooHo......','........oHo.....','.........oHo....','..........oHo...','...........oo...'],{o:'#202020',W:'#e0e0e0',B:'#58a8e8',H:'#8a5a2a'}).toDataURL()); }

function updateCraft(){
  const grid = guiOpen==='table'?craftGrid3:craftGrid2, n = guiOpen==='table'?3:2;
  const r = (guiOpen==='inventory'||guiOpen==='table') ? matchRecipe(grid,n) : null;
  craftOut[0] = r ? (r.upgrade?upgradeResult(r,grid):r.en?{id:r.out,count:r.count,en:{...r.en}}:{id:r.out, count:r.count}) : null;
}
function renderGui(){
  if(!guiOpen) return;
  updateCraft();
  for(const s of guiSlots){
    let st=null;
    if(s.ref.kind==='palette') st = s.ref.id ? {id:s.ref.id, count:1} : null;
    else if(s.ref.arr) st=s.ref.arr[s.ref.i];
    setSlotEl(s.el, st);
  }
  for(const d of $('gui').querySelectorAll('.armor-preview'))d.src=armorPreview();
  requestAnimationFrame(renderDoll);
  if(guiOpen==='furnace' && guiData){
    const fl=$('gui').querySelector('.flameLit'), af=$('gui').querySelector('.arrowFill');
    if(fl) fl.style.height = (guiData.burnMax? guiData.burn/guiData.burnMax*100 : 0)+'%';
    if(af) af.style.width = (guiData.cook/10*100)+'%';
  }
  if(guiOpen==='enrichment'&&guiData)updateEnrichGui();
  if(guiOpen==='brewing'&&guiData){const e=$('gui').querySelector('.brew-progress');if(e)e.textContent='Fuel: '+(guiData.burn||0)+' batches · '+Math.floor(guiData.cook||0)+' / 20 seconds';}
  const ci=$('cursorItem');
  if(cursor){ ci.classList.remove('hidden'); ci.innerHTML=`<img class="icon" src="${iconURL(cursor.id)}"><span class="count">${cursor.count>1?cursor.count:''}</span>`; }
  else ci.classList.add('hidden');
}
function canAccept(ref, id){
  if(ref.kind==='offhand')return true;
  if(ref.kind==='brew_bottle')return !!ITEMS[id]?.bottle;
  if(ref.kind==='brew_ingredient')return Object.values(BREW).some(r=>r.ingredient===id);
  if(ref.kind==='brew_fuel')return id===B.blaze_powder;
  if(ref.kind==='enrich_feed')return id===B.yellowcake;
  if(ref.kind==='enrich_power')return !!ENRICH_POWER[id];
  if(ref.kind==='armor')return ITEMS[id]?.armor===ref.i;
  if(ref.kind==='result' || ref.kind==='output' || ref.kind==='palette') return false;
  if(ref.kind==='fuel') return !!FUEL[id];
  return true;
}
function mergeInto(stack, refs){ // merge then fill empties; returns leftover count
  for(let pass=0;pass<2 && stack.count>0;pass++) for(const r of refs){
    const cur=r.arr[r.i];
    if(pass===0 && cur && stacksMatch(cur,stack) && cur.count<maxStack(stack.id)){ const n=Math.min(stack.count, maxStack(stack.id)-cur.count); cur.count+=n; stack.count-=n; }
    if(pass===1 && !cur && canAccept(r,stack.id)){ r.arr[r.i]=makeStack(stack.id,stack.count,stack); stack.count=0; }
    if(stack.count<=0) break;
  }
  return stack.count;
}
const invRefs=(from,to)=>{ const a=[]; for(let i=from;i<to;i++) a.push({arr:inv.slots,i,kind:'normal'}); return a; };
function quickMove(ref){
  const st=ref.arr[ref.i]; if(!st) return;
  let targets;
  const g2=ref.group;if(st.id===B.shield&&!offhand[0]){offhand[0]=st;ref.arr[ref.i]=null;return;}
  const armor=ITEMS[st.id]?.armor;if(armor!==undefined&&!armorSlots[armor]&&ref.arr!==armorSlots){armorSlots[armor]=st;ref.arr[ref.i]=null;return;}
  if(g2==='hotbar' || g2==='main'){
    if(['chest','hopper','dispenser','grave'].includes(guiOpen)) targets=guiData.slots.map((_,i)=>({arr:guiData.slots,i,kind:'normal'}));
    else if(guiOpen==='brewing'){const indices=ITEMS[st.id]?.bottle?[0,1,2]:st.id===B.blaze_powder?[4]:Object.values(BREW).some(r=>r.ingredient===st.id)?[3]:[];targets=indices.length?indices.map(i=>({arr:guiData.slots,i,kind:i<3?'brew_bottle':i===3?'brew_ingredient':'brew_fuel'})):null;}
    else if(guiOpen==='enrichment'){ targets = st.id===B.yellowcake ? [{arr:guiData.slots,i:0,kind:'enrich_feed'}] : ENRICH_POWER[st.id] ? [{arr:guiData.slots,i:1,kind:'enrich_power'}] : null; }
    else if(guiOpen==='furnace'){ targets = SMELT[st.id]!==undefined ? [{arr:guiData.slots,i:0,kind:'normal'}] : (FUEL[st.id]?[{arr:guiData.slots,i:1,kind:'fuel'}]:null); }
    if(!targets) targets = g2==='hotbar' ? invRefs(9,36) : invRefs(0,9);
  } else targets = [...invRefs(0,9), ...invRefs(9,36)];
  const left=mergeInto({...st}, targets);
  ref.arr[ref.i] = left>0 ? makeStack(st.id,left,st) : null;
}
function takeResult(ref, shift){
  const out=craftOut[0]; if(!out) return;
  const consume=()=>{ for(let i=0;i<ref.grid.length;i++){ const s=ref.grid[i]; if(s){ s.count--; if(s.count<=0) ref.grid[i]=null; } } };
  if(shift){
    for(let k=0;k<64;k++){ const o=craftOut[0]; if(!o) break;
      if(inventoryCapacity(o.id)<o.count)break;
      const left=mergeInto({...o},[...invRefs(9,36),...invRefs(0,9)].reverse());
      if(left>0) break; consume(); updateCraft(); }
  } else {
    if(cursor && (cursor.id!==out.id || cursor.count+out.count>maxStack(out.id))) return;
    if(cursor) cursor.count+=out.count; else cursor={...out};
    consume();
  }
  worldStats.crafted++;
  if(typeof sfx==='object') sfx.click();
}
function furnaceXP(){ const c=guiData; if((guiOpen!=='furnace'&&guiOpen!=='enrichment')||!c||!(c.xp>=1)) return; const n=Math.floor(c.xp); c.xp-=n; spawnXP(n,player.pos.x,player.pos.y+1,player.pos.z); }
function clickSlot(ref, btn, shift){
  if(ref.kind==='palette'){
    if(cursor){ cursor=null; }
    else if(ref.id){ if(shift){ mergeInto({id:ref.id,count:maxStack(ref.id)}, invRefs(0,36)); } else cursor={id:ref.id, count: btn===2?1:maxStack(ref.id)}; }
    return;
  }
  if(ref.kind==='trash'){ if(cursor) cursor=null; else if(shift) for(let i=0;i<36;i++) inv.slots[i]=null; return; }
  if(ref.kind==='result'){ takeResult(ref, shift); return; }
  const st=ref.arr[ref.i];
  if(shift){ if(guiOpen==='creative' && ref.group==='hotbar'){ ref.arr[ref.i]=null; return; } if(ref.kind==='output')furnaceXP(); quickMove(ref); return; }
  if(ref.kind==='output'){
    if(!st) return;
    furnaceXP();
    if(!cursor){ cursor=st; ref.arr[ref.i]=null; }
    else if(cursor.id===st.id){ const n=Math.min(st.count, maxStack(st.id)-cursor.count); cursor.count+=n; st.count-=n; if(st.count<=0) ref.arr[ref.i]=null; }
    return;
  }
  if(btn===0){
    if(!cursor){ if(st){ cursor=st; ref.arr[ref.i]=null; } }
    else if(!st){ if(canAccept(ref,cursor.id)){ ref.arr[ref.i]=cursor; cursor=null; } }
    else if(stacksMatch(st,cursor)){ const n=Math.min(cursor.count, maxStack(st.id)-st.count); st.count+=n; cursor.count-=n; if(cursor.count<=0) cursor=null; }
    else if(canAccept(ref,cursor.id)){ ref.arr[ref.i]=cursor; cursor=st; }
  } else if(btn===2){
    if(!cursor){ if(st){ const h=Math.ceil(st.count/2); cursor=makeStack(st.id,h,st); st.count-=h; if(st.count<=0) ref.arr[ref.i]=null; } }
    else {
      if(!st && canAccept(ref,cursor.id)){ ref.arr[ref.i]=makeStack(cursor.id,1,cursor); cursor.count--; }
      else if(st && stacksMatch(st,cursor) && st.count<maxStack(st.id)){ st.count++; cursor.count--; }
      if(cursor.count<=0) cursor=null;
    }
  }
}
function showTip(e, text, sub){
  const t=$('tooltip'); t.innerHTML=text+(sub?`<small>${sub}</small>`:''); t.classList.remove('hidden');
  t.style.left=(e.clientX+14)+'px'; t.style.top=(e.clientY-26)+'px';
}
function guiStackAt(slotEl){ const r=slotEl._ref; if(r.kind==='palette') return r.id?{id:r.id,count:1}:null; if(r.kind==='result') return craftOut[0]; return r.arr? r.arr[r.i] : null; }
$('gui').addEventListener('mousedown',(e)=>{
  if(cursor && !e.target.closest('.panel') && !e.target.closest('.tab')){   // clicked outside the window: throw the held stack
    e.preventDefault(); const n = e.button===2 ? 1 : cursor.count; throwItem(cursor.id, n,cursor); cursor.count-=n; if(cursor.count<=0) cursor=null; renderGui(); return; }
  const s=e.target.closest('.slot'); if(!s) return;
  e.preventDefault(); clickSlot(s._ref, e.button, e.shiftKey); renderGui(); onInventoryChange();
});
let hoverSlot=null;
$('gui').addEventListener('mousemove',(e)=>{
  const ci=$('cursorItem'); ci.style.left=e.clientX+'px'; ci.style.top=e.clientY+'px';
  doll.mx=e.clientX; doll.my=e.clientY; if(doll.canvas?.isConnected) renderDoll();
  const s=e.target.closest('.slot'); hoverSlot=s;
  const st = s && guiStackAt(s);
  if(st && !cursor){ const d=itemDef(st.id); let sub=''; if(d && d.tool) sub = `${d.tool[0].toUpperCase()+d.tool.slice(1)}, tier ${d.tier}`; else if(d && d.food) sub=`Restores ${d.food/2} hunger`; if(d?.durability)sub+=(sub?' · ':'')+'Durability: '+(st.d??d.durability)+' / '+d.durability;if(d?.desc)sub+=(sub?'<br>':'')+`<span style="color:#9fb7c9">${typeof d.desc==='function'?d.desc(st):d.desc}</span>`;if(st.en)for(const [k,lv] of Object.entries(st.en))if(ENCHANTMENTS[k])sub+=`<br><span style="color:#b48cff">${ENCHANTMENTS[k].label} ${['','I','II','III','IV','V'][lv]||lv}</span>`;showTip(e, itemLabel(st.id), sub); }
  else if(!e.target.closest('.tab')) $('tooltip').classList.add('hidden');
});
$('gui').addEventListener('contextmenu',(e)=>e.preventDefault());

/* =========================================================================
   18. MENUS — title, new world, options, pause, death, loading
   ========================================================================= */
const SPLASHES=['Infinite blocks!','100% procedural!','Now with caves!','Punch a tree!','Blossoms!','Made of cubes!','Also try sleeping!','Synthesized!','Diggy diggy!','Watch for cacti!','Greedy for blocks!','Voxels!'];
let menuReturn='title', newMode='survival';
function showScreen(id){ for(const s of ['title','worlds','newworld','options','pause','death','loading','multiplayer','mphost','mpconnect','worldtools','controls','features']) $(s).classList.toggle('hidden', s!==id); }
function onStateChange(s){
  $('hud').classList.toggle('hidden', !(s==='playing'||s==='inventory'||s==='paused'||s==='dead'||s==='chat'));
  if(s==='title'){ showScreen('title'); refreshTitle(); }
  else if(s==='paused') showScreen('pause');
  else if(s==='dead') showScreen('death');
  else if(s==='loading') showScreen('loading');
  else showScreen(null);
  if(s!=='inventory' && guiOpen){ guiOpen=null; $('gui').classList.add('hidden'); }
}
function refreshTitle(){
  const meta=readMeta();
  $('bContinue').disabled=!meta; $('bContinue').textContent = meta ? `Continue: ${meta.name||'World'}` : 'Continue';
  $('splash').textContent=SPLASHES[(Math.random()*SPLASHES.length)|0];
}
function seedFromString(s){ s=(s||'').trim(); if(!s) return (Math.random()*2147483647)|0; if(/^-?\d+$/.test(s)) return parseInt(s)|0; return hashStr(s)|0; }
let selectedWorld=null, deleteArmed=null;
function openWorldList(){ showScreen('worlds'); deleteArmed=null; renderWorldList(); }
function fmtBytes(n){ return n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'; }
function renderWorldList(){
  const list=worldList().sort((a,b)=>(b.played||0)-(a.played||0)), box=$('worldListBox'); box.innerHTML='';
  if(selectedWorld===null||!list.some(w=>w.id===selectedWorld)) selectedWorld=list[0]?.id??null;
  let total=0; for(const k of store.keys()) total+=((store.get(k)||'').length+k.length)*2;
  $('worldsUsage').textContent=`${list.length} world${list.length===1?'':'s'} · storage ${fmtBytes(total)} / ~5 MB`;
  if(!list.length){ const e=el('div','sh',{padding:g(8),color:'#aaa',textAlign:'center'},box,'No worlds yet. Create one!'); void e; }
  for(const w of list){
    const row=el('div',null,{padding:`${g(3)} ${g(5)}`,marginBottom:g(2),cursor:'pointer',border:`${g(1)} solid ${w.id===selectedWorld?'#fff':'transparent'}`,background:w.id===selectedWorld?'rgba(255,255,255,.12)':'transparent'},box);
    const name=el('div','sh',{color:'#fff'},row); name.textContent=w.name||'World';
    const info=el('div',null,{color:'#a0a0a0',fontSize:g(9),marginTop:g(2)},row);
    info.textContent=`${w.hardcore?(w.mode==='spectator'?'Hardcore · game over':'Hardcore'):w.mode==='creative'?'Creative':w.mode==='spectator'?'Spectator':'Survival'}${w.online?' · Online ('+(w.online==='public'?'public':'friends')+')':''} · seed ${w.seed} · ${w.played?timeAgo(w.played):''} · ${fmtBytes(slotBytes(w.id))}`;
    row.onclick=()=>{ selectedWorld=w.id; deleteArmed=null; renderWorldList(); clickSound(); };
    row.ondblclick=()=>playWorld(w.id);
  }
  $('bPlayW').disabled=$('bDelW').disabled=$('bRenameW').disabled=selectedWorld===null;
  $('bDelW').textContent=deleteArmed===selectedWorld&&selectedWorld!==null?'Confirm delete':'Delete';
}
function playWorld(slot){ const m=readMeta(slot); if(!m){ toast('That world could not be read'); return; } clickSound(); worldSlot=slot; beginGame(m.seed,m,m.mode); }
$('bNew').onclick=()=>{ openWorldList(); clickSound(); };
$('bCancelW').onclick=()=>{ showScreen('title'); refreshTitle(); clickSound(); };
$('bPlayW').onclick=()=>{ if(selectedWorld!==null) playWorld(selectedWorld); };
$('bNewW').onclick=()=>{ showScreen('newworld'); $('fSeed').value=''; $('fName').value='New World'; $('overwriteHint').textContent=''; clickSound(); };
$('bDelW').onclick=()=>{ if(selectedWorld===null) return; clickSound(); if(deleteArmed!==selectedWorld){ deleteArmed=selectedWorld; renderWorldList(); return; }
  const slot=selectedWorld; deleteWorldSlot(slot); deleteArmed=null; selectedWorld=null;
  if(slot===worldSlot){ worldSlot=worldList()[0]?.id??''; world.edits.clear(); world.dirtyEdits.clear(); setupTitleWorld(readMeta()); }
  renderWorldList(); toast('World deleted'); };
$('bRenameW').onclick=()=>{ if(selectedWorld===null) return; const list=worldList(), w=list.find(v=>v.id===selectedWorld); const name=prompt('World name',w?.name||'World'); if(!name||!name.trim()) return;
  w.name=name.trim().slice(0,32); saveWorldList(list); const m=readMeta(selectedWorld); if(m){ m.name=w.name; store.set(saveKey(selectedWorld),JSON.stringify(m)); } renderWorldList(); };
$('bImpW').onclick=()=>{ importAsNew=true; importInput.click(); };
let importAsNew=false;
$('bCancelNew').onclick=()=>{ openWorldList(); clickSound(); };
$('bMode').onclick=()=>{ newMode = newMode==='survival'?'creative':'survival'; $('bMode').textContent='Mode: '+(newMode==='survival'?'Survival':'Creative');
  $('modeHint').textContent = newMode==='survival' ? 'Search for resources, craft, gain levels, health and hunger' : 'Unlimited resources, free flying and destroy blocks instantly'; clickSound(); };
$('bCreate').onclick=()=>{ clickSound(); worldSlot=newSlotId(); world.edits.clear(); world.dirtyEdits.clear(); world.containers.clear();
  world.name = $('fName').value.trim()||'New World';
  beginGame(seedFromString($('fSeed').value), null, newMode); };
$('bContinue').onclick=()=>{ const m=readMeta(); if(!m) return; clickSound(); beginGame(m.seed, m, m.mode); };
// the title screen continues the world played most recently
{ const last=store.get(LAST_SLOT_KEY), list=worldList(); worldSlot = last!==null&&list.some(w=>w.id===last) ? last : (list.sort((a,b)=>(b.played||0)-(a.played||0))[0]?.id ?? ''); }
$('bOptT').onclick=()=>{ menuReturn='title'; openOptions(); clickSound(); };
$('bOptP').onclick=()=>{ menuReturn='pause'; openOptions(); clickSound(); };
function soundLabel(){ const t=`Sounds: ${sfx.usePack?'Pack':'Synth'}`; $('bSoundT').textContent=t; $('bSoundP').textContent=t; }
$('bSoundT').onclick=$('bSoundP').onclick=()=>{ sfx.usePack=!sfx.usePack; CONFIG.soundPack=sfx.usePack; saveSettings(); soundLabel(); clickSound(); };
$('bResume').onclick=()=>{ clickSound(); setState('playing'); requestLock(); };
$('bQuit').onclick=()=>{clickSound();if(world.persist&&!saveWorld()){toast('Save failed. Export World before quitting to keep your progress.');return;}toTitle();};
$('bRespawn').onclick=()=>{ clickSound(); respawn(); };
$('bDeathTitle').onclick=()=>{clickSound();const saved=respawn(false);if(world.quitAfterLoad)return;if(world.persist&&!saved){setState('paused');toast('Save failed. Export World before quitting to keep your progress.');return;}toTitle();};
$('bOptDone').onclick=()=>{ clickSound(); saveSettings(); showScreen(menuReturn); if(menuReturn==='title') refreshTitle(); };
function clickSound(){ if(typeof sfx==='object') sfx.click(); }

function makeSlider(id, labelFn, min, max, step, get, set){
  const e=$(id); e.innerHTML=`<span></span><div class="knob"></div><input type="range" min="${min}" max="${max}" step="${step}">`;
  const inp=e.querySelector('input'), sp=e.querySelector('span'), kn=e.querySelector('.knob');
  const upd=()=>{ sp.textContent=labelFn(get()); kn.style.left=`calc(${(get()-min)/(max-min)} * (100% - var(--g)*8))`; };
  inp.value=get(); inp.oninput=()=>{ set(+inp.value); upd(); }; upd();
}
function toggleBtn(id, labelFn, toggle){ const e=$(id); const upd=()=>e.textContent=labelFn(); e.onclick=()=>{ toggle(); upd(); clickSound(); }; upd(); }
function openOptions(){
  showScreen('options');
  toggleBtn('tLeaves',()=> 'Leaves: '+(CONFIG.fancyLeaves?'Fancy':'Fast'),()=>{CONFIG.fancyLeaves=!CONFIG.fancyLeaves;applyGraphicsSettings();});
  toggleBtn('tSmooth',()=> 'Smooth light: '+(CONFIG.smoothLighting?'ON':'OFF'),()=>{CONFIG.smoothLighting=!CONFIG.smoothLighting;applyGraphicsSettings();});
  toggleBtn('tMipmaps',()=> 'Mipmaps: '+(CONFIG.mipmaps?'ON':'OFF'),()=>{CONFIG.mipmaps=!CONFIG.mipmaps;applyGraphicsSettings();});
  toggleBtn('tMeshWorkers',()=> 'Mesh workers: '+(CONFIG.meshingWorkers?'ON':'OFF'),()=>{CONFIG.meshingWorkers=!CONFIG.meshingWorkers;applyGraphicsSettings();});
  makeSlider('sMaxFps',v=>'Max FPS: '+(v||'Unlimited'),0,144,12,()=>CONFIG.maxFps,v=>CONFIG.maxFps=v);
  toggleBtn('tShaders',()=>'Shaders: '+({off:'Off',fancy:'Fancy',ultra:'Ultra'})[CONFIG.shaders||'off'],()=>{const o=['off','fancy','ultra'];CONFIG.shaders=o[(o.indexOf(CONFIG.shaders||'off')+1)%3];saveSettings();});
  toggleBtn('tDifficulty',()=> 'Difficulty: '+CONFIG.difficulty,()=>{const a=['peaceful','easy','normal','hard'];CONFIG.difficulty=a[(a.indexOf(CONFIG.difficulty)+1)%4];if(CONFIG.difficulty==='peaceful')for(const e of [...entities])if(MOB_DEFS[e.kind].hostile)removeMob(e);});
  makeSlider('sRender', v=>`Render: ${v} chunks`, 2, 24, 1, ()=>CONFIG.renderDistance, v=>{ CONFIG.renderDistance=v; lastCenter=null; });
  makeSlider('sFov', v=>`FOV: ${v===70?'Normal':v}`, 50, 110, 1, ()=>CONFIG.fov, v=>{ CONFIG.fov=v; camera.fov=v; camera.updateProjectionMatrix(); });
  makeSlider('sSens', v=>`Mouse: ${Math.round(v*100)}%`, 0.1, 3, 0.05, ()=>CONFIG.sensitivity, v=>CONFIG.sensitivity=v);
  makeSlider('sVol', v=>`Volume: ${Math.round(v*100)}%`, 0, 1, 0.05, ()=>CONFIG.volume, v=>{ CONFIG.volume=v; if(typeof sfx==='object') sfx.setVolume(v); });
  toggleBtn('tBob', ()=>`Bobbing: ${CONFIG.bob?'ON':'OFF'}`, ()=>CONFIG.bob=!CONFIG.bob);
  toggleBtn('tClouds', ()=>`Clouds: ${CONFIG.clouds?'Fancy':'OFF'}`, ()=>CONFIG.clouds=!CONFIG.clouds);
  toggleBtn('tGui', ()=>`GUI Scale: ${CONFIG.guiScale==='auto'?'Auto':CONFIG.guiScale}`, ()=>{ const o=['auto',1,2,3,4]; CONFIG.guiScale=o[(o.indexOf(CONFIG.guiScale)+1)%o.length]; applyGuiScale(); });
  toggleBtn('tRes',()=>'Resolution: '+(CONFIG.resScale==='native'?'Native':Math.round((CONFIG.resScale||1)*100)+'%'),()=>{const o=[1,.75,.5,'native'];CONFIG.resScale=o[(o.indexOf(CONFIG.resScale??1)+1)%o.length];applyResolution();});
  toggleBtn('tCam',()=>'Camera: '+['First person','Third (back)','Third (front)'][cameraMode],()=>{cameraMode=(cameraMode+1)%3;});
  toggleBtn('tFps', ()=>`Show FPS: ${CONFIG.showFps?'ON':'OFF'}`, ()=>{ CONFIG.showFps=!CONFIG.showFps; $('debug').classList.toggle('hidden', !(debugOn||CONFIG.showFps)); });
}
function applyGuiScale(){
  let s=CONFIG.guiScale;
  if(s==='auto'){ s = Math.max(1, Math.min(4, Math.floor(Math.min(innerWidth/320, innerHeight/240)))); }
  else s = Math.min(s, Math.max(1, Math.floor(Math.min(innerWidth/320, innerHeight/240))));
  document.body.style.setProperty('--g', s+'px');
  try{if(hudEls.slots.length)onInventoryChange();}catch(e){}   // icons are drawn for the current scale: refresh them
}
addEventListener('resize', applyGuiScale);

function toTitle(){
  closeGuiSilently();sfx.rain(0);if(weather.points)weather.points.visible=false; world.persist=false;
  const m=readMeta();
  setupTitleWorld(m);
  setState('title');
}
function closeGuiSilently(){ if(guiOpen){ const grid=guiOpen==='table'?craftGrid3:craftGrid2; for(let i=0;i<grid.length;i++) if(grid[i]){ const left=inv.add(grid[i].id,grid[i].count,grid[i]);if(left)throwItem(grid[i].id,left,grid[i]); grid[i]=null; } if(cursor){const left=inv.add(cursor.id,cursor.count,cursor);if(left)throwItem(cursor.id,left,cursor);cursor=null;} guiOpen=null; $('gui').classList.add('hidden'); } }

/* ---- title panorama: the saved world (or a showcase seed) slowly turning ---- */
let titleCam = { x:0, y:90, z:0, yaw:0 };
function setupTitleWorld(meta){
  if(world.loadedSlot!==worldSlot){ world.edits.clear(); world.dirtyEdits.clear(); world.seed=NaN; world.loadedSlot=worldSlot; }
  const seed = meta ? meta.seed : 20261018;
  world.dimension=meta?.dimension||'overworld';world.dimensionStates=meta?.dimensions||{};
  world.dimension=meta?.dimension||'overworld';
  world.genVersion=meta?.generator||18;world.netherGen=meta?.netherGen||(meta?Math.min(world.genVersion,16):16);world.endGen=meta?.endGen===1||meta?.endGen===2?meta.endGen:(meta?1:2);world.realmGen=2;world.realm=normRealm(meta?.realm);world.tesseractPhase=(meta?.tesseractPhase|0)%4;world.tesseractClock=meta?.tesseractClock||0;world.features=Object.assign({atomicAge:true,deepDark:true,redstone:true,animals:true},meta?.features||{atomicAge:CONFIG.featureAtomicAge!==false,deepDark:CONFIG.featureDeepDark!==false,redstone:CONFIG.featureRedstone!==false});world.sculkWarnings=meta?.sculkWarnings||0;world.rules=Object.assign({doDaylightCycle:true,doMobSpawning:true,keepInventory:false},meta?.rules||{});world.notePitches=Object.assign(world.notePitches||{},meta?.notePitches||{});world.minecartRecords=Array.isArray(meta?.minecarts)?meta.minecarts:[];
  world.persist = !!meta;            // read saved edits so the panorama shows your builds
  if(world.seed!==seed || !workers.length||world.builtGenVersion!==genVer()||world.builtDimension!==(world.dimension||'overworld')){ world.edits.clear(); world.dirtyEdits.clear(); startWorld(seed, null, false); }
  if(meta){ titleCam.x=meta.p.x; titleCam.z=meta.p.z; titleCam.y=Math.max(meta.p.y+6, SEA+12); }
  else { const [sx,sz]=findSpawn(); titleCam.x=sx; titleCam.z=sz; titleCam.y=gen.heightAt(Math.floor(sx),Math.floor(sz))+14; }
}
function titleUpdate(dt){
  titleCam.yaw += dt*0.035;
  updateChunks(titleCam.x, titleCam.z, 6);
  camera.position.set(titleCam.x, titleCam.y, titleCam.z);
  camera.rotation.set(-0.12, titleCam.yaw, 0, 'YXZ');
  if(Math.abs(camera.fov-CONFIG.fov)>0.01){ camera.fov=CONFIG.fov; camera.updateProjectionMatrix(); }
}

/* ---- starting / continuing a world ---- */
function beginGame(seed, meta, mode){
  world.dimension=meta?.dimension||'overworld';world.dimensionStates=meta?.dimensions||{};
  world.saveSnapshot=null;world.deathCause=meta?.deathCause||'';world.showIntro=!meta;world.portalLinks=meta?.portalLinks||[];portalState.arrival=null;portalState.time=0;portalState.mustLeave=true;portalState.lastPos=null;
  respawnPending=false;resetMobs();clearSigns();resetRedstone();
  if(world.builtDimension!==world.dimension){world.edits.clear();world.dirtyEdits.clear();}
  if(world.loadedSlot!==worldSlot){world.edits.clear();world.dirtyEdits.clear();world.seed=NaN;world.loadedSlot=worldSlot;}
  world.genVersion=meta?.generator||18;world.netherGen=meta?.netherGen||(meta?Math.min(world.genVersion,16):16);world.endGen=meta?.endGen===1||meta?.endGen===2?meta.endGen:(meta?1:2);world.realmGen=2;world.realm=normRealm(meta?.realm);world.tesseractPhase=(meta?.tesseractPhase|0)%4;world.tesseractClock=meta?.tesseractClock||0;world.features=Object.assign({atomicAge:true,deepDark:true,redstone:true,animals:true},meta?.features||{atomicAge:CONFIG.featureAtomicAge!==false,deepDark:CONFIG.featureDeepDark!==false,redstone:CONFIG.featureRedstone!==false});world.sculkWarnings=meta?.sculkWarnings||0;world.rules=Object.assign({doDaylightCycle:true,doMobSpawning:true,keepInventory:false},meta?.rules||{});world.notePitches=Object.assign(world.notePitches||{},meta?.notePitches||{});world.minecartRecords=Array.isArray(meta?.minecarts)?meta.minecarts:[];
  world.mp=meta?.mp&&typeof meta.mp==='object'?meta.mp:null;
  world.persist = true;
  if(!meta){ world.edits.clear(); world.containers.clear(); }
  startWorld(seed, meta ? meta.p : null, world.seed===seed && !!meta);
  player.mode = mode || 'survival';Object.assign(player,{air:300,exh:0,regenT:0,starveT:0,drownT:0,cactusT:0,eatT:0,chewT:0,fireT:0});
  inv.slots.fill(null); armorSlots.fill(null); inv.sel=0; craftGrid2.fill(null); craftGrid3.fill(null); cursor=null;
  if(meta){
    world.name=meta.name||'World'; world.spawn=meta.spawn; dayTime=meta.time||0.3; world.dayLock=!!meta.dayLock;
    Object.assign(player,{fire:meta.p.fire||0,health:meta.p.hp??20, food:meta.p.food??20, sat:meta.p.sat??5, xp:meta.p.xp||0, flying:!!meta.p.fly && mode==='creative'});
    (meta.inv||[]).slice(0,36).forEach((s,i)=>{ inv.slots[i]=unpackStack(s); });
    (meta.armor||[]).forEach((s,i)=>{if(i<4)armorSlots[i]=unpackStack(s);});
    for(const o of meta.xpOrbs||[])spawnXP(o[0],o[1],o[2],o[3]); inv.sel=meta.sel||0;
    world.containers.clear();
    clearItems(); for(const it of (meta.items||[])){ const e=spawnItem(it[0],it[1],it[2],it[3],it[4],false,{d:it[6]??undefined,en:it[7]||undefined}); if(e){ e.vel.set(0,0,0); e.age=it[5]||0; e.delay=0; } }
    for(const packed of meta.pendingItems||[]){const st=unpackStack(packed);if(st){const left=inv.add(st.id,st.count,st);if(left)spawnItem(st.id,left,player.pos.x,player.pos.y+1,player.pos.z,false,st);}}
    for(const [k,c] of (meta.containers||[])){ const [x,y,z]=k.split(',').map(Number); const o={type:c.t, slots:c.s.map(unpackStack), burn:c.b, burnMax:c.bm, cook:c.c,powered:!!c.p, x,y,z}; if(c.t==='grave'){o.owner=typeof c.o==='string'?c.o:'';o.xp=Number.isFinite(c.x)?c.x:0;} if(c.t==='console'&&typeof c.o==='string')o.owner=c.o; world.containers.set(k,o); }
  } else {
    if(world.notePitches)for(const k of Object.keys(world.notePitches))delete world.notePitches[k];world.minecartRecords=[];
    dayTime=0.27; world.dayLock=false; Object.assign(player,{health:20,food:20,sat:5,xp:0,flying:false,air:300,fire:0});
    world.spawn=null;
  }
  for(const [key,text] of meta?.signs||[])signTexts.set(key,text);
  for(const k in worldStats)worldStats[k]=0;for(const k in worldStats)if(Number.isFinite(meta?.stats?.[k])&&meta.stats[k]>=0)worldStats[k]=meta.stats[k];
  offhand[0]=unpackStack(meta?.offhand);pistonSticky.clear();for(const key of meta?.pistons||[])pistonSticky.add(key);world.plantAges=new Map(meta?.plantAges||[]);
  player.effects={...(meta?.effects||{})};
  advancements.clear();for(const a of meta?.advancements||[])advancements.add(a);
  world.endPortals=Array.isArray(meta?.endPortals)?meta.endPortals.filter(p=>p&&[p.x,p.y,p.z].every(Number.isInteger)):[];world.endBoss=meta?.endBoss||{defeated:false};rebuildEndPortals();
  atomicLoad(meta);
  dayCount=meta?.days||0;setWeather(meta?.weather?.type||'clear',meta?.weather?.remaining||300);
  for(const e of meta?.tnt||[])primeTNT(e[0],e[1],e[2],e[3],true);
  restoreMobs(meta);
  for(const c of world.chunks.values())if(c.data){seedRedstoneChunk(c);c.plantAges={};}
  for(const [key,age] of world.plantAges){const [x,y,z]=key.split(',').map(Number),c=world.get(x>>4,z>>4);if(c?.data){c.plantAges[(x&15)+((z&15)<<4)+(y<<8)]=age;c.dirty=true;c.rev=(c.rev||0)+1;}}
  onInventoryChange();
  loadingStart=performance.now();
  setState('loading');
}
let loadingStart=0;
function checkLoading(){
  const pcx=Math.floor(player.pos.x)>>4, pcz=Math.floor(player.pos.z)>>4;
  let need=0, done=0; const r=Math.min(2,CONFIG.renderDistance);
  for(let dz=-r;dz<=r;dz++) for(let dx=-r;dx<=r;dx++){ if(dx*dx+dz*dz>(r+.5)*(r+.5))continue;need++; const c=world.get(pcx+dx,pcz+dz); if(c&&c.meshed) done++; }
  $('loadingBar').style.width=(done/need*100)+'%';
  $('loadingText').textContent = done<need ? `Loading terrain ${Math.round(done/need*100)}%` : 'Building terrain';
  if(done>=need && !spawnPending){
    if(!world.spawn) world.spawn=[player.pos.x, player.pos.y, player.pos.z];
    if(player.health<=0){deathMessage.textContent=deathText(world.deathCause);$('deathScore').textContent='Score: '+player.xp;}
    if(world.quitAfterLoad){ world.quitAfterLoad=false; saveWorld(); toTitle(); return; }
    setState(player.health<=0?'dead':'playing');if(player.health>0)requestLock();saveWorld();if(world.showIntro){world.showIntro=false;toast(touchUI.on?'The pause button (top right) opens the menu · the chest opens your inventory':'E: inventory · J: guide · Esc: menu · Options → Controls lists every key');}
  }
}

/* ---- keyboard: menus, inventory, F3 ---- */
document.addEventListener('keydown',(e)=>{
  if(e.target && e.target.tagName==='INPUT' && e.code!=='Escape') return;
  if(e.code==='F3'){ e.preventDefault(); debugOn=!debugOn; $('debug').classList.toggle('hidden', !(debugOn||CONFIG.showFps)); return; }
  if(e.code==='F1'){ e.preventDefault(); const off=$('hud').style.opacity!=='0'; $('hud').style.opacity = off?'0':'1'; document.body.classList.toggle('hudoff',off); return; }
  if(gameState==='inventory'){
    if(e.code==='KeyE' || e.code==='Escape'){ e.preventDefault(); closeGui(); return; }
    if(e.code==='KeyQ' && hoverSlot && hoverSlot._ref.arr && !cursor){ const r=hoverSlot._ref, st=r.arr[r.i]; if(st&&r.kind!=='result'){ const n=e.ctrlKey?st.count:1; throwItem(st.id,n,st); st.count-=n; if(st.count<=0) r.arr[r.i]=null; renderGui(); onInventoryChange(); } return; }
    if(/^Digit[1-9]$/.test(e.code) && hoverSlot && hoverSlot._ref.arr){ const r=hoverSlot._ref, n=+e.code.slice(5)-1; if(r.kind==='normal'||r.kind==='fuel'){ const a=r.arr[r.i]; r.arr[r.i]=inv.slots[n]; inv.slots[n]=a; renderGui(); onInventoryChange(); } }
    return;
  }
  if(gameState==='playing'){
    if(e.code==='KeyE'){ e.preventDefault(); openInventory(false); return; }
    if(e.code==='Escape'){ if(e.repeat||escGrace()) return; setState('paused'); saveWorld(); return; }
    if(/^Digit[1-9]$/.test(e.code)){ inv.sel=+e.code.slice(5)-1; onInventoryChange(); }
    if(e.code==='KeyQ' && inv.held()){ const h=inv.held(), n=e.ctrlKey?h.count:1; throwItem(h.id, n,h); inv.consumeHeld(n); swing(); }
    return;
  }
  if(gameState==='paused' && e.code==='Escape'){ if(!$('options').classList.contains('hidden')){ $('bOptDone').onclick(); return; } if(!$('worldtools').classList.contains('hidden')){ showScreen('pause'); return; } $('bResume').onclick(); }
});
addEventListener('wheel',(e)=>{ if(gameState!=='playing') return; inv.sel=(inv.sel+(e.deltaY>0?1:-1)+9)%9; onInventoryChange(); },{passive:true});
addEventListener('beforeunload', ()=>{ if(gameState!=='title') saveWorld(); });
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && gameState!=='title' && gameState!=='loading') saveWorld(); });
