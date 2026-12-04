"use strict";

/* =========================================================================
   66. ENGINE & ACCESSIBILITY — chunk edits and world backups live in
       IndexedDB (BIGSTORE: a write-behind cache in front of an object store,
       preloaded at boot, so `store.get/set` stay synchronous; old localStorage
       keys move over on first run and free the ~5 MB browser quota), the
       /bench flight recorder, the atlas budget (tile slots are reused when a
       tile is redrawn; /atlas reports usage), subtitles for sounds, a
       colourblind-safe palette and a reduce-motion option (Options →
       Accessibility…), and /greedy to compare meshers.
   ========================================================================= */
const BIGSTORE={db:null,cache:new Map(),ready:false,ok:false,pending:new Map(),flushT:null,moved:0,bytes:0};
const bigKey=k=>/^bc\.(?:w[^.]+\.)?(?:(?:n\.|e\.|g\.)?c\.-?\d+,-?\d+|backup)$/.test(k);
{const ls={get:store.get,set:store.set,del:store.del,keys:store.keys};
 store.get=k=>BIGSTORE.ok&&bigKey(k)?(BIGSTORE.cache.has(k)?BIGSTORE.cache.get(k):null):ls.get(k);
 store.set=(k,v)=>{if(BIGSTORE.ok&&bigKey(k)){BIGSTORE.cache.set(k,v);BIGSTORE.pending.set(k,v);bigFlushSoon();return true;}return ls.set(k,v);};
 store.del=k=>{if(BIGSTORE.ok&&bigKey(k)){BIGSTORE.cache.delete(k);BIGSTORE.pending.set(k,null);bigFlushSoon();return;}return ls.del(k);};
 store.keys=()=>{const a=ls.keys();if(!BIGSTORE.ok)return a;for(const k of BIGSTORE.cache.keys())a.push(k);return a;};
 BIGSTORE.ls=ls;}
function bigFlushSoon(){if(!BIGSTORE.flushT)BIGSTORE.flushT=setTimeout(bigFlush,400);}
function bigFlush(){clearTimeout(BIGSTORE.flushT);BIGSTORE.flushT=null;if(!BIGSTORE.db||!BIGSTORE.pending.size)return;
 const batch=BIGSTORE.pending;BIGSTORE.pending=new Map();
 try{const tx=BIGSTORE.db.transaction('kv','readwrite'),os=tx.objectStore('kv');for(const [k,v] of batch){if(v===null)os.delete(k);else os.put(v,k);}
  tx.onerror=()=>{for(const [k,v] of batch)if(!BIGSTORE.pending.has(k))BIGSTORE.pending.set(k,v);console.warn('IndexedDB write failed',tx.error);};}
 catch(err){console.warn('IndexedDB flush',err);for(const [k,v] of batch)if(!BIGSTORE.pending.has(k))BIGSTORE.pending.set(k,v);}}
function bigOpen(){
 const done=()=>{BIGSTORE.ready=true;};
 let req;try{req=indexedDB.open('minercraft',1);}catch(err){done();return;}
 const t=setTimeout(()=>{if(!BIGSTORE.ready){console.warn('IndexedDB did not open in time; using localStorage');done();}},4000);
 req.onupgradeneeded=()=>{req.result.createObjectStore('kv');};
 req.onerror=()=>{clearTimeout(t);done();};
 req.onsuccess=()=>{const db=req.result;const cur=db.transaction('kv').objectStore('kv').openCursor();
  cur.onsuccess=()=>{const c=cur.result;if(c){BIGSTORE.cache.set(c.key,c.value);c.continue();return;}
   clearTimeout(t);BIGSTORE.db=db;BIGSTORE.ok=true;
   // move chunk edits and backups out of localStorage (once)
   try{for(const k of BIGSTORE.ls.keys())if(bigKey(k)){const v=BIGSTORE.ls.get(k);if(v!==null){BIGSTORE.cache.set(k,v);BIGSTORE.pending.set(k,v);BIGSTORE.moved++;}}
    if(BIGSTORE.moved){const tx=db.transaction('kv','readwrite'),os=tx.objectStore('kv');for(const [k,v] of BIGSTORE.pending)os.put(v,k);const keys=[...BIGSTORE.pending.keys()];BIGSTORE.pending.clear();
     tx.oncomplete=()=>{for(const k of keys)BIGSTORE.ls.del(k);console.info('Moved '+keys.length+' saved chunks to IndexedDB');};}}catch(err){console.warn('migration',err);}
   done();};
  cur.onerror=()=>{clearTimeout(t);done();};};
}
if(typeof indexedDB!=='undefined')bigOpen();else BIGSTORE.ready=true;
// worlds wait for the store to be ready, then flush right after every save
{const _bgm=beginGame;beginGame=function(seed,meta,mode){if(!BIGSTORE.ready){const args=arguments;setTimeout(()=>beginGame(...args),40);return;}return _bgm.apply(this,arguments);};}
{const _sw=saveWorld;saveWorld=function(){const r=_sw.apply(this,arguments);if(BIGSTORE.pending.size)bigFlush();return r;};}
addEventListener('pagehide',()=>{try{bigFlush();}catch(err){}});
/* ---- /bench: a fixed flight that records frame times ---- */
const BENCH={on:false,t:0,dur:20,frames:[],cpu:[],calls:[],tris:[],last:0,start:null,save:null,ui:null};
function benchStart(sec=20){
 if(BENCH.on||gameState!=='playing')return false;const p=player;
 BENCH.save={pos:p.pos.clone(),yaw:p.yaw,pitch:p.pitch,fly:p.flying,mode:p.mode,cam:cameraMode,hud:$('hud').style.opacity};
 Object.assign(BENCH,{on:true,t:0,dur:clamp(sec,5,120),frames:[],cpu:[],calls:[],tris:[],last:performance.now(),start:p.pos.clone(),meshMs:[]});
 cameraMode=0;p.flying=true;keys.clear();chatLine('Benchmark: flying a fixed '+BENCH.dur+' s loop. Any key stops it.');return true;}
function benchFrame(){
 if(!BENCH.on)return;const now=performance.now(),dt=(now-BENCH.last)/1000;BENCH.last=now;if(BENCH.t>0){BENCH.frames.push(dt*1000);BENCH.cpu.push(prof.lastFrame);BENCH.calls.push(stats.drawCalls);BENCH.tris.push(stats.tris);BENCH.meshMs.push(meshStats.last);}
 BENCH.t+=Math.min(dt,.1);const k=BENCH.t/BENCH.dur;if(k>=1){benchEnd(true);return;}
 const a=k*Math.PI*2,R=56,s=BENCH.start,p=player;p.pos.set(s.x+Math.sin(a)*R-0,Math.max(s.y,SEA)+24+Math.sin(a*2)*8,s.z+Math.cos(a)*R-R);p.vel.set(0,0,0);
 p.yaw=a+Math.PI/2;p.pitch=-.32+Math.sin(a*3)*.12;p.flying=true;
}
function pct(a,q){if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(q*s.length))];}
function benchEnd(done){
 if(!BENCH.on)return;BENCH.on=false;const S=BENCH.save,p=player;p.pos.copy(S.pos);p.yaw=S.yaw;p.pitch=S.pitch;p.flying=S.fly;p.vel.set(0,0,0);cameraMode=S.cam;
 if(!done){chatLine('Benchmark cancelled.');return;}
 const f=BENCH.frames,avg=f.reduce((a,b)=>a+b,0)/Math.max(1,f.length),mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);
 const r={when:new Date().toLocaleString(),fps:1000/avg,avg,p50:pct(f,.5),p95:pct(f,.95),p99:pct(f,.99),worst:Math.max(0,...f),cpu:mean(BENCH.cpu),calls:mean(BENCH.calls),tris:mean(BENCH.tris),mesh:mean(BENCH.meshMs),
  set:`${CONFIG.shaders} · rd ${CONFIG.renderDistance} · ${CONFIG.greedyMesh!==false?'greedy':'plain'} mesh · ${CONFIG.meshingWorkers?'workers':'sync'} · ${innerWidth}×${innerHeight} @${renderer.getPixelRatio().toFixed(2)}`};
 let prev=null;try{prev=JSON.parse(BIGSTORE.ls.get('bc.bench')||'null');}catch(e){}try{BIGSTORE.ls.set('bc.bench',JSON.stringify(r));}catch(e){}
 const d=(a,b,lowGood=true)=>prev?` (${b>=a?'+':''}${(b-a).toFixed(1)}${(lowGood?b<=a:b>=a)?' ✓':''})`:'';
 const lines=[`Benchmark ${BENCH.dur}s · ${r.set}`,`${r.fps.toFixed(1)} fps${d(prev?.fps||0,r.fps,false)} · frame avg ${r.avg.toFixed(1)} ms · p50 ${r.p50.toFixed(1)} · p95 ${r.p95.toFixed(1)}${d(prev?.p95||0,r.p95)} · p99 ${r.p99.toFixed(1)} · worst ${r.worst.toFixed(0)}`,
  `CPU ${r.cpu.toFixed(1)} ms · ${r.calls.toFixed(0)} draws · ${(r.tris/1000).toFixed(0)}k tris${d((prev?.tris||0)/1000,r.tris/1000)} · mesh ${r.mesh.toFixed(1)} ms/chunk`];
 if(prev)lines.push('Previous: '+prev.set+' · '+prev.fps.toFixed(1)+' fps · p95 '+prev.p95.toFixed(1)+' ms ('+prev.when+')');
 for(const l of lines)chatLine(l);console.info(lines.join('\n'));toast(r.fps.toFixed(1)+' fps · p95 '+r.p95.toFixed(1)+' ms (details in chat)');
}
addEventListener('keydown',e=>{if(BENCH.on&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation();benchEnd(false);}},true);
{const _up=updatePlayer;updatePlayer=function(dt){if(BENCH.on){benchFrame();return;}return _up(dt);};}
/* ---- atlas budget ---- */
function atlasReport(){const used=tileCount,cap=16*ATLAS_ROWS;return {used,cap,free:cap-used,pct:Math.round(used/cap*100)};}
/* ---- subtitles ---- */
const SUBS={el:null,rows:new Map()};
function subtitle(text,x,y,z){
 if(!CONFIG.subtitles||!text||gameState==='title')return;
 if(!SUBS.el)SUBS.el=el('div',null,{position:'fixed',right:g(6),bottom:g(60),display:'flex',flexDirection:'column',alignItems:'flex-end',gap:g(1),pointerEvents:'none',zIndex:15,fontSize:g(9)},document.body);
 let dir='';if(Number.isFinite(x)){const dx=x-player.pos.x,dz=z-player.pos.z,yaw=player.yaw,rt=Math.cos(yaw)*dx-Math.sin(yaw)*dz,fw=-Math.sin(yaw)*dx-Math.cos(yaw)*dz;if(Math.hypot(dx,dz)>1.5)dir=Math.abs(rt)<Math.abs(fw)*.4?(fw>0?'':'▼ '):rt>0?'▶':'◀';}
 const key=text;let r=SUBS.rows.get(key);
 if(!r){if(SUBS.rows.size>=6){const [k0,r0]=SUBS.rows.entries().next().value;r0.el.remove();SUBS.rows.delete(k0);}r={el:el('div','sh',{background:'rgba(0,0,0,.6)',padding:`${g(1)} ${g(4)}`,color:'#fff',whiteSpace:'nowrap'},SUBS.el),t:0};SUBS.rows.set(key,r);}
 r.t=performance.now();r.el.style.opacity='1';r.el.textContent=(dir==='◀'?'◀ ':'')+text+(dir==='▶'?' ▶':dir==='▼ '?' ▼':'');
}
setInterval(()=>{const now=performance.now();for(const [k,r] of SUBS.rows){const a=(now-r.t)/1000;if(a>3.2){r.el.remove();SUBS.rows.delete(k);}else if(a>2.2)r.el.style.opacity=String(1-(a-2.2));}},150);
{const S=sfx,wrap=(name,fn)=>{const o=S[name];if(typeof o!=='function')return;S[name]=function(...a){try{const t=fn(...a);if(t)subtitle(...(Array.isArray(t)?t:[t]));}catch(err){}return o.apply(S,a);};};
 const blockName=id=>(BLOCKS[id]?.label||'Block');
 wrap('blockBreak',id=>blockName(id)+' broken');wrap('blockPlace',id=>blockName(id)+' placed');wrap('hurt',c=>'You are hurt'+(c&&c!=='mob'?' ('+String(c).replaceAll('_',' ')+')':''));
 wrap('explode',()=>'Explosion');wrap('splash',()=>'Splash');wrap('fuse',()=>'Fuse hisses');wrap('thunder',()=>'Thunder');wrap('eat',()=>'Eating');wrap('burp',()=>'Burp');
 wrap('xp',()=>'Experience orb');wrap('toolBreak',()=>'Tool breaks');wrap('shoot',()=>'Shot fired');wrap('pop',()=>'Pop');wrap('swim',()=>'Swimming');
 const _mob=S.mob;S.mob=function(kind,hurt=false,pos=null){if(!OCEAN_KINDS.includes(kind)&&pos&&player.pos.distanceToSquared(pos)<256)subtitle((MOB_DEFS[kind]?kind.replaceAll('_',' '):'Creature')+(hurt?' hurts':' sounds'),pos.x,pos.y,pos.z);return _mob.apply(S,arguments);};}
{const _fs=fireSound;fireSound=function(x,y,z,kind){subtitle(kind==='strike'?'Flint and steel':'Fire crackles',x,y,z);return _fs.apply(this,arguments);};}
/* ---- colourblind-safe palette (Okabe-Ito: blue / orange / vermillion instead of green / yellow / red) ---- */
el('style',null,null,document.head,'body.cvd #cfLayer .hb>i{background:#56b4e9}body.cvd #cfLayer .hb>b{background:#e69f00}body.cvd .dn.head{color:#e69f00}body.cvd .dn.kill{color:#cc79a7}'+
 'body.cvd #hurtov{background:radial-gradient(ellipse at center,transparent 55%,rgba(213,94,0,.5))}body.rm #nukeFlash{opacity:0!important}');
{const _ss=setSlotEl;setSlotEl=function(elx,st){_ss(elx,st);if(!CONFIG.colorblind)return;const bar=elx.querySelector('.durability');if(!bar||bar.style.display==='none')return;const max=st&&ITEMS[st.id]?.durability;if(!max)return;const f=clamp((st.d??max)/max,0,1);
 bar.style.background=f<.2?'#d55e00':f<.5?'#e69f00':'#56b4e9';bar.style.outline=f<.2?`${g(.5)} dashed #fff`:'';};}
{const _ua=typeof updateAnvilGui==='function'?updateAnvilGui:null;if(_ua)updateAnvilGui=function(){_ua();if(!CONFIG.colorblind)return;const c=$('gui').querySelector('.anvil-cost');if(c&&c.style.color)c.style.color=c.style.color.includes('58')||c.style.color==='rgb(58, 138, 42)'?'#0072b2':'#d55e00';};}
/* ---- reduce motion: no camera shake, landing dip, hit punch, screen flashes or view bob ---- */
{const _uc=updateCamera;updateCamera=function(dt){if(CONFIG.reduceMotion){boomFx.trauma=0;if(typeof CF==='object'){CF.land=0;CF.punch=0;}}const bob=CONFIG.bob;if(CONFIG.reduceMotion)CONFIG.bob=false;try{_uc(dt);}finally{CONFIG.bob=bob;}if(CONFIG.reduceMotion&&U.uBoom)U.uBoom.value.w*=.25;};}
function applyAccess(){document.body.classList.toggle('cvd',!!CONFIG.colorblind);document.body.classList.toggle('rm',!!CONFIG.reduceMotion);if(hudEls.slots.length)onInventoryChange();}
/* ---- Options → Accessibility… ---- */
{const opt=$('options'),done=$('bOptDone'),b=el('button','btn',{marginTop:g(2)},null,'Accessibility & Performance…');b.id='bAccess';opt.insertBefore(b,done);
 const scr=el('div','screen dim hidden',null,$('ui'));scr.id='access';scr.innerHTML='<div class="sh title-h" style="margin-bottom:calc(var(--g)*6)">Accessibility &amp; Performance</div><div id="accessRows"></div><div class="lbl" id="accessInfo" style="text-align:center;max-width:calc(var(--g)*240);font-size:calc(var(--g)*8);line-height:1.4"></div><button class="btn" id="bAccessDone" style="margin-top:calc(var(--g)*6)">Done</button>';
 const rows=[['subtitles','Subtitles'],['colorblind','Colourblind palette'],['reduceMotion','Reduce motion'],['greedyMesh','Greedy meshing',true]];
 function render(){const host=$('accessRows');host.innerHTML='';for(const [k,label,defOn] of rows){const on=defOn?CONFIG[k]!==false:!!CONFIG[k];const bt=el('button','btn',null,host,label+': '+(on?'ON':'OFF'));
   bt.onclick=()=>{clickSound();CONFIG[k]=!on;saveSettings();applyAccess();if(k==='greedyMesh')applyGraphicsSettings();render();};}
  const a=atlasReport();let bytes=0;for(const v of BIGSTORE.cache.values())bytes+=v?.length||0;
  $('accessInfo').textContent=`Storage: ${BIGSTORE.ok?'IndexedDB':'localStorage'} · ${BIGSTORE.cache.size} saved chunks/backups (${fmtBytes(bytes*2)}) · Texture atlas ${a.used}/${a.cap} tiles · Type /bench in chat to measure frame times`;}
 b.onclick=()=>{clickSound();render();for(const s of document.querySelectorAll('.screen'))s.classList.add('hidden');scr.classList.remove('hidden');};
 $('bAccessDone').onclick=()=>{clickSound();scr.classList.add('hidden');showScreen('options');};
 {const _ss=showScreen;showScreen=function(id){scr.classList.add('hidden');return _ss(id);};}
 document.addEventListener('keydown',e=>{if(e.code==='Escape'&&!scr.classList.contains('hidden')){e.stopImmediatePropagation();$('bAccessDone').onclick();}},true);}
applyAccess();
/* ---- commands ---- */
{const _cmd=command;command=function(line){const args=line.trim().split(/\s+/),cmd=(args[0]||'').toLowerCase();
 if(cmd==='/bench'){if(!benchStart(+args[1]||20))chatLine('Close menus and stand in the world to run /bench');return true;}
 if(cmd==='/greedy'){const v=args[1];if(v==='on'||v==='off'){CONFIG.greedyMesh=v==='on';saveSettings();applyGraphicsSettings();}chatLine('Greedy meshing: '+(CONFIG.greedyMesh!==false?'on':'off')+' (re-meshing)');return true;}
 if(cmd==='/atlas'){const a=atlasReport();chatLine(`Texture atlas: ${a.used} of ${a.cap} tiles used (${a.pct}%), ${a.free} free`);return true;}
 if(cmd==='/storage'){let n=0,bytes=0;for(const v of BIGSTORE.cache.values()){n++;bytes+=v?.length||0;}chatLine(`${BIGSTORE.ok?'IndexedDB':'localStorage only'}: ${n} chunk edit lists/backups, ${fmtBytes(bytes*2)}${BIGSTORE.moved?' · moved '+BIGSTORE.moved+' from localStorage':''}`);return true;}
 return _cmd(line);};}
{const _cmd=command;command=function(line){const args=line.trim().split(/\s+/),cmd=(args[0]||'').toLowerCase(),want=(args[1]||'').toLowerCase();
 if(cmd==='/locate'&&['temple','shipwreck','buried_treasure','treasure'].includes(want)){const t=want==='treasure'?'buried_treasure':want,s=gen?.nearestStructure?.(player.pos.x,player.pos.z,t);
  chatLine(s?`Nearest ${t.replace('_',' ')}: ${s.x}, ${s.y}, ${s.z} (${Math.round(Math.hypot(s.x-player.pos.x,s.z-player.pos.z))} blocks away)`:(world.dimension||'overworld')!=='overworld'?'Ocean structures are in the Overworld.':'Ocean structures need a world made with generator 14 (new worlds).');return true;}
 return _cmd(line);};}
// key hints follow rebound keys
{const _kh=keyHintsNow;keyHintsNow=function(){const H=_kh();if(touchUI.on||!CONFIG.keymap||!Object.keys(CONFIG.keymap).length)return H;
 const map={Space:'jump',Shift:'sneak',E:'inventory',Q:'drop',F:'offhand',T:'chat',V:'camera',M:'map',J:'roadmap',L:'achievements',P:'photo',R:'reload'};
 return H.map(([k,a])=>[String(k).split(' / ').map(p=>map[p]?keyName(boundKey(map[p])):p).join(' / '),a]);};}
COMMANDS.push(['/locate','<temple|shipwreck|treasure>','Find the nearest ocean structure'],['/bench','[seconds]','Fly a fixed loop and report frame times'],['/greedy','[on|off]','Greedy meshing (compare with /bench)'],['/atlas','','Texture atlas usage'],['/storage','','Where saved chunks are kept and how much space they use'],['/gamemode','spectator','Fly through everything, untouchable (not in hardcore)']);

/* =========================================================================
   67. CATACLYSMS — two summonable sky events (host commands, any game mode).
       /singularity [seconds|stop]: a black hole forms high in the sky. It is
       drawn by a post pass (cxLensPass, after renderScene, before the hand):
       the finished frame is copied to a texture and a full-screen shader
       traces bent light rays (Schwarzschild null geodesics, a = -1.5·h²·r/|r|⁵
       in units of the horizon radius) through a Doppler-beamed accretion disk,
       a photon ring, precessing jets and a darkening, star-filled patch of
       sky. A half-resolution depth pre-pass (MeshDepthMaterial override)
       keeps anything in front of the hole unbent. It pulls the player, mobs
       and items in (mobs ride the section 59 `fling` tumble), and on the host
       eats the ground into a crater (world.setBlock, so guests stay in sync);
       eaten blocks fly up as textured debris and spiral into the disk. It
       ends by evaporating in a flash and a last shockwave.
       /tornado [1-5] [seconds|stop]: an EF1-EF5 tornado touches down under a
       rotating wall cloud and wanders. The funnel, debris whirl and wall
       cloud are one ray-marched volume (TOR_FRAG, built like the nuke cloud:
       in SP_LATE, soft against the scene depth on Ultra). A Rankine vortex
       with inflow and updraft lifts and flings the player, mobs and items;
       the host strips trees, roofs and grass along the path by strength.
       Rain, lightning and a green-grey sky come with it; it ropes out at the
       end. State is host-authoritative: 'wx' messages carry the events
       (2 Hz) and ripped blocks (5 Hz) to guests; nothing is saved.
   ========================================================================= */
const CX={evs:[],deb:[],next:1,netT:0,dT:0,dq:[],had:false,lens:null,au:null,dm:null,lastDim:null,subT:0};
const CX_DEB_MAX=900;
const cxDim=()=>world.dimension||'overworld';
const cxHost=()=>!net?.role||net.role!=='client';
const cxSm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const cxPlay=()=>['playing','inventory','chat'].includes(gameState);
const cxRM=()=>CONFIG.reduceMotion?.3:1;
const _cxV=new THREE.Vector3(),_cxV3=new THREE.Vector3(),_cxF=new THREE.Vector3(),_cxW=new THREE.Vector3(),_cxA=new THREE.Vector2(),_cxV2=new THREE.Vector2(),_cxZero=new THREE.Vector2(0,0),_cxC=new THREE.Color();
const _cxM=new THREE.Matrix4(),_cxQ=new THREE.Quaternion(),_cxQ2=new THREE.Quaternion(),_cxE=new THREE.Euler(),_cxS=new THREE.Vector3(),_cxP=new THREE.Vector3(),_cxZ=new THREE.Vector3(0,0,1);

/* ---------- shared GLSL noise ---------- */
const CX_NOISE=`
 float h3(vec3 p){ p=fract(p*0.3183099+vec3(0.71,0.113,0.419)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
 float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
 float fbm(vec3 p){ return vn(p)*0.55+vn(p*2.03+7.1)*0.28+vn(p*4.11+3.7)*0.17; }
`;

/* ---------- the singularity's lens pass ---------- */
const LENS_VERT=`varying vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }`;
const LENS_FRAG=`#include <packing>
 uniform sampler2D uScene,uDepth; uniform mat4 uInvProj,uCamWorld,uViewProj;
 uniform vec3 uCam,uBH,uN,uT1,uT2,uFwd,uSkyCol,uSunD,uMoonD;
 uniform float uRs,uNear,uFar,uTime,uRIn,uROut,uRM,uSteps,uSpace,uSpaceR,uWave,uWaveR,uJet,uHeat,uSeed;
 varying vec2 vUv;
 ${CX_NOISE}
 vec3 rayDir(vec2 uv){ vec4 c=uInvProj*vec4(uv*2.0-1.0,1.0,1.0); c/=c.w; return normalize((uCamWorld*vec4(c.xyz,0.0)).xyz); }
 float depthAt(vec2 uv){ return unpackRGBAToDepth(texture2D(uDepth,uv)); }
 float sDist(vec2 uv,vec3 rd){ float d=depthAt(uv); if(d>0.9999) return 1e9; return -perspectiveDepthToViewZ(d,uNear,uFar)/max(dot(rd,uFwd),1e-3); }
 // disk colour from temperature: ember red -> orange -> gold-white -> blue-white
 vec3 hot(float k){
  vec3 c=mix(vec3(0.42,0.05,0.01),vec3(1.0,0.36,0.06),smoothstep(0.05,0.45,k));
  c=mix(c,vec3(1.0,0.76,0.46),smoothstep(0.4,0.9,k));
  return mix(c,vec3(0.9,0.93,1.0),smoothstep(0.95,1.7,k)); }
 float swirl(vec2 pc,float r,float a){
  float ca=cos(a),sa=sin(a); vec2 q=vec2(pc.x*ca-pc.y*sa,pc.x*sa+pc.y*ca)/r; float lr=log(r);
  return fbm(vec3(q*2.4,lr*4.6+uSeed))*0.62+vn(vec3(q*7.5,lr*17.0+uSeed))*0.38; }
 vec4 disk(vec3 c,float r,vec3 dir){
  vec2 pc=vec2(dot(c,uT1),dot(c,uT2));
  // Keplerian shear, kept bounded with two cross-faded time phases
  float om=5.5/pow(r,1.5),P=16.0,t1=fract(uTime/P),t2=fract(uTime/P+0.5),w=1.0-abs(2.0*t1-1.0);
  float tex=swirl(pc,r,-om*t1*P+floor(uTime/P)*2.3)*w+swirl(pc,r,-om*t2*P+floor(uTime/P+0.5)*2.3+1.1)*(1.0-w);
  float streak=0.55+0.45*sin(log(r)*38.0+tex*7.0);
  tex=clamp(tex*1.3*mix(1.0,streak,0.55),0.0,1.5);
  float x0=uRIn, temp=pow(r/x0,-0.75)*pow(max(1.0-sqrt(x0/r),0.0),0.25)*2.7;
  // relativistic beaming: the side turning toward you is brighter and bluer, plus gravitational redshift
  vec3 tg=normalize(cross(uN,c)); float beta=clamp(sqrt(0.5/max(r-1.0,0.5)),0.0,0.6);
  float g=sqrt(1.0-beta*beta)/(1.0-beta*dot(tg,-dir)), D=g*sqrt(max(1.0-1.0/r,0.05));
  vec3 col=hot(temp*D*1.05)*temp*pow(D,3.0)*(0.25+tex)*uHeat;
  float a=smoothstep(x0,x0*1.12,r)*smoothstep(uROut,uROut*0.55,r)*clamp(0.3+tex*0.95,0.0,1.0);
  return vec4(col,clamp(a*1.35,0.0,1.0)); }
 vec3 stars(vec3 d){
  vec3 p=d*170.0, i=floor(p), f=fract(p)-0.5; float h=h3(i*1.31+7.0); if(h<0.982) return vec3(0.0);
  vec3 o=vec3(h3(i+1.7),h3(i+3.1),h3(i+5.9))-0.5; float s=smoothstep(0.2,0.0,length(f-o*0.55))*(h-0.982)/0.018;
  return mix(vec3(1.0,0.82,0.62),vec3(0.72,0.82,1.0),h3(i+9.0))*s*1.8; }
 float jet(vec3 ro,vec3 rd,float sgn,float sd,out float tj){
  vec3 u=uN*sgn; float L=uRs*38.0; vec3 w0=ro-uBH; float b=dot(rd,u),d=dot(rd,w0),e=dot(u,w0),den=1.0-b*b;
  float l=clamp(den>1e-4?(e-b*d)/den:0.0,uRs*1.3,L); vec3 pa=uBH+u*l; float t=max(dot(pa-ro,rd),0.0); tj=t;
  float dist=length(ro+rd*t-pa), wd=uRs*(0.32+0.055*l/uRs), k=l/L;
  float knots=0.6+0.4*sin(l/uRs*0.85-uTime*7.0)*sin(l/uRs*0.31-uTime*2.3+sgn);
  return exp(-pow(dist/wd,2.0))*pow(1.0-k,1.4)*smoothstep(uRs*1.3,uRs*4.0,l)*knots*min(2.5,uRs/wd)*step(t,sd); }
 void main(){
  vec3 ro=uCam, rd=rayDir(vUv);
  vec3 oc=uBH-ro; float dBH=length(oc), tC=dot(oc,rd);
  vec3 perp=uBH-(ro+rd*max(tC,0.0)); float bw=length(perp), b=bw/uRs;
  float sd=sDist(vUv,rd);
  if(sd<dBH-uROut*uRs*0.5) discard;                     // in front of the hole: leave it alone
  float ahead=smoothstep(-0.1*dBH,0.15*dBH,tC), ang=acos(clamp(dot(rd,oc/dBH),-1.0,1.0));
  vec3 dir=rd, emit=vec3(0.0); float T=1.0, ring=0.0; bool cap=false;
  if(b<uRM&&ahead>0.0){
   vec3 p=(ro-uBH)/uRs, v=rd; float RM=uRM;
   if(dot(p,p)>RM*RM) p+=v*(tC/uRs-sqrt(max(RM*RM-b*b,0.0)));
   vec3 hv=cross(p,v); float h2=dot(hv,hv), yP=dot(p,uN);
   for(int i=0;i<200;i++){
    if(float(i)>=uSteps) break;
    float r=length(p);
    if(r<1.0){ cap=true; break; }
    if(r>RM+0.05&&dot(p,v)>0.0) break;
    float dt=clamp(0.085*r,0.02,1.6);
    v+=-1.5*h2*p/(r*r*r*r*r)*dt; vec3 pn=p+v*dt;
    ring+=exp(-pow((r-1.5)*9.0,2.0))*dt*step(1.2,r);
    float yN=dot(pn,uN);
    if(yP*yN<=0.0&&yP!=yN){ vec3 c=mix(p,pn,yP/(yP-yN)); float rr=length(c);
     if(rr>uRIn&&rr<uROut){ vec4 dc=disk(c,rr,normalize(v)); emit+=T*dc.a*dc.rgb; T*=1.0-dc.a; if(T<0.02) break; } }
    yP=yN; p=pn;
   }
   vec3 dO=normalize(v);
   if(!cap){ float be=length(cross(p,dO)), ao=(2.0/max(be,1.0))*(1.0-sqrt(max(0.0,1.0-be*be/(RM*RM)))); vec3 q=-(p-dO*dot(p,dO)); dir=normalize(dO+normalize(q+1e-5)*ao); }
  } else if(bw>1e-3) dir=normalize(rd+perp/bw*(2.0/max(b,1.0))*ahead);   // weak lensing everywhere else
  // a gravitational-wave ripple running out from the hole as it forms
  if(uWave>0.001&&bw>1e-3){ float x=bw-uWaveR; dir=normalize(dir+perp/bw*uWave*exp(-x*x/30.0)*sin(x*0.9)*0.05*ahead); }
  // things just behind the hole bend less than the far sky
  float f=sd>1e8?1.0:clamp((sd-dBH)/sd,0.0,1.0);
  vec3 de=normalize(mix(rd,dir,f)), bg=vec3(0.0);
  if(!cap){
   vec4 cc=uViewProj*vec4(uCam+de*600.0,1.0); vec2 uv2=cc.xy/max(cc.w,1e-4)*0.5+0.5, uc=clamp(uv2,0.001,0.999);
   float inS=cc.w>0.0?smoothstep(0.0,0.025,min(min(uv2.x,uv2.y),min(1.0-uv2.x,1.0-uv2.y))):0.0;
   bg=mix(uSkyCol*0.55,texture2D(uScene,uc).rgb,inS);
   float sky=mix(1.0,depthAt(uc)>0.9999?1.0:0.0,inS);
   // the flat sun and moon sprites would be blown up into big white discs where the light is bent: paint them over with sky
   float bent=smoothstep(0.003,0.03,length(de-rd)), lum=acos(clamp(dot(de,uSunD),-1.0,1.0)), lmo=acos(clamp(dot(de,uMoonD),-1.0,1.0));
   bg=mix(bg,uSkyCol*0.8,bent*sky*max(1.0-smoothstep(0.2,0.3,lum),1.0-smoothstep(0.15,0.24,lmo)));
   float spc=clamp(uSpace*exp(-pow(ang/uSpaceR,2.0))*sky,0.0,0.94);    // space shows through around it
   bg=mix(bg,vec3(0.006,0.004,0.013)+stars(de),spc);
  }
  // photon ring, a soft warm halo and the jets
  float tj; vec3 E=emit+ring*vec3(1.0,0.83,0.58)*0.6*uHeat*(cap?0.25:1.0);
  float gb=max(b-2.6,0.0); E+=vec3(1.0,0.48,0.16)*uHeat*0.09/(1.0+gb*gb*0.03)*ahead*(cap?0.2:1.0);
  float j1=jet(ro,rd,1.0,sd,tj); if(cap&&tj>dBH) j1=0.0;
  float j2=jet(ro,rd,-1.0,sd,tj); if(cap&&tj>dBH) j2=0.0;
  E+=(j1+j2)*uJet*mix(vec3(0.42,0.52,1.0),vec3(0.85,0.9,1.0),0.35);
  E=1.0-exp(-E*1.4);
  gl_FragColor=vec4(min(T*bg+E,vec3(1.0)),1.0);
 }`;
function cxLensInit(){
 if(CX.lens)return CX.lens;
 const L={size:new THREE.Vector2(-1,-1),dmat:new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking})};
 const v3=()=>({value:new THREE.Vector3()}),f=v=>({value:v});
 L.U={uScene:f(null),uDepth:f(null),uInvProj:f(new THREE.Matrix4()),uCamWorld:f(new THREE.Matrix4()),uViewProj:f(new THREE.Matrix4()),uCam:v3(),uBH:v3(),uN:v3(),uT1:v3(),uT2:v3(),uFwd:v3(),uSunD:v3(),uMoonD:v3(),uSkyCol:f(new THREE.Color()),
  uRs:f(1),uNear:f(.1),uFar:f(1000),uTime:f(0),uRIn:f(3),uROut:f(11.5),uRM:f(22),uSteps:f(120),uSpace:f(0),uSpaceR:f(.5),uWave:f(0),uWaveR:f(0),uJet:f(1),uHeat:f(1),uSeed:f(0)};
 L.mat=new THREE.ShaderMaterial({uniforms:L.U,vertexShader:LENS_VERT,fragmentShader:LENS_FRAG,depthTest:false,depthWrite:false});
 L.scene=new THREE.Scene();L.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),L.mat);q.frustumCulled=false;L.scene.add(q);
 return CX.lens=L;
}
function cxLensSize(L){
 renderer.getDrawingBufferSize(_cxV2);const w=Math.max(1,_cxV2.x|0),h=Math.max(1,_cxV2.y|0);if(w===L.size.x&&h===L.size.y)return;L.size.set(w,h);
 L.tex?.dispose();L.tex=new THREE.DataTexture(null,w,h,THREE.RGBFormat);L.tex.minFilter=L.tex.magFilter=THREE.LinearFilter;L.tex.generateMipmaps=false;L.tex.needsUpdate=true;
 L.rt?.dispose();L.rt=new THREE.WebGLRenderTarget(Math.max(1,w>>1),Math.max(1,h>>1),{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});
 L.U.uScene.value=L.tex;L.U.uDepth.value=L.rt.texture;
}
function cxLensPass(){
 if(gameState==='title'||gameState==='loading')return;
 const ev=CX.evs.find(e=>e.k==='bh'&&e.dim===cxDim()&&(e.rsNow>.04||e.age<8));if(!ev)return;
 const cam=camera,rs=Math.max(ev.rsNow,.04);cam.getWorldDirection(_cxF);_cxV.set(ev.x,ev.y,ev.z);
 const to=_cxV3.copy(_cxV).sub(cam.position),dist=Math.max(.1,to.length()),ang=Math.acos(clamp(to.dot(_cxF)/dist,-1,1));
 const reach=Math.max(Math.atan2(rs*40,dist),ev.age<8?1.2:.6),half=Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov)/2)*Math.hypot(1,cam.aspect));
 if(ang-reach>half)return;   // none of it on screen
 const L=cxLensInit();cxLensSize(L);
 renderer.setRenderTarget(null);renderer.copyFramebufferToTexture(_cxZero,L.tex);
 // depth of everything that isn't sky, at half resolution
 const hid=[];for(const o of scene.children){if(!o.visible)continue;const m=o.material;
  if(o.isPoints||o.isLine||o===sky?.group||sky?.clouds?.includes(o)||SP_LATE.includes(o)||(m&&!Array.isArray(m)&&m.transparent&&!m.depthWrite)){o.visible=false;hid.push(o);}}
 const ov=scene.overrideMaterial,bg=scene.background,lm=cam.layers.mask,ca=renderer.getClearAlpha(),ac=renderer.autoClear;renderer.getClearColor(_cxC);
 scene.overrideMaterial=L.dmat;scene.background=null;cam.layers.enableAll();
 renderer.setRenderTarget(L.rt);renderer.setClearColor(0xffffff,1);renderer.autoClear=true;
 try{renderer.render(scene,cam);}finally{scene.overrideMaterial=ov;scene.background=bg;cam.layers.mask=lm;for(const o of hid)o.visible=true;renderer.setClearColor(_cxC,ca);renderer.setRenderTarget(null);}
 const U2=L.U,a=ev.age,end=ev.dur;
 U2.uInvProj.value.copy(cam.projectionMatrixInverse);U2.uCamWorld.value.copy(cam.matrixWorld);U2.uViewProj.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 U2.uCam.value.copy(cam.position);U2.uBH.value.copy(_cxV);U2.uFwd.value.copy(_cxF);U2.uN.value.copy(ev.n);U2.uT1.value.copy(ev.t1);U2.uT2.value.copy(ev.t2);
 U2.uSkyCol.value.copy(U.uFogColor.value);
 const sd=(m,o)=>m?.visible!==false&&m?(m.getWorldPosition(o),o.sub(cam.position).normalize()):o.set(0,-1,0);sd(sky?.sun,U2.uSunD.value);sd(sky?.moon,U2.uMoonD.value);
 if(sky?.domeU?.uSun&&shadersOn())U2.uSunD.value.copy(sky.domeU.uSun.value).normalize();   // the shader pack draws its own sun disk
U2.uRs.value=rs;U2.uNear.value=cam.near;U2.uFar.value=cam.far;U2.uTime.value=a;U2.uSeed.value=(ev.seed%997)/41;
 U2.uSteps.value=shadersOn()&&CONFIG.shaders==='ultra'?150:110;
 const form=bhForm(ev);U2.uSpace.value=form*.9;U2.uSpaceR.value=Math.max(.32,Math.min(1.1,Math.atan2(rs*34,dist)));
 U2.uWave.value=a<9?Math.exp(-a/2.6)*(1-Math.exp(-a*3)):0;U2.uWaveR.value=a*48;
 U2.uHeat.value=cxSm(1,9,a)*(1+1.6*cxSm(end-7,end-1.2,a));U2.uJet.value=cxSm(5,12,a)*(1-cxSm(end-6,end-2,a))*.9;
 renderer.autoClear=false;renderer.render(L.scene,L.cam);renderer.autoClear=ac;
}
{const _rs=renderScene;renderScene=function(){_rs();if(CX.evs.length)try{cxLensPass();}catch(err){if(!CX.lensWarn){CX.lensWarn=true;console.warn('singularity lens',err);}}};}

/* ---------- the singularity: life, pull and appetite ---------- */
function bhForm(ev){const a=ev.age,e=ev.dur;return cxSm(0,9,a)*(1-cxSm(e-7,e-1.2,a));}
function bhAxes(ev){   // the disk stands steeply (55-75 degrees) and precesses slowly, so its look keeps changing
 const az=ev.az+ev.age*.05,t=ev.tilt;ev.n=ev.n||new THREE.Vector3();ev.t1=ev.t1||new THREE.Vector3();ev.t2=ev.t2||new THREE.Vector3();
 ev.n.set(Math.sin(t)*Math.cos(az),Math.cos(t),Math.sin(t)*Math.sin(az)).normalize();
 ev.t1.set(1,0,0).sub(_cxV3.copy(ev.n).multiplyScalar(ev.n.x)).normalize();ev.t2.crossVectors(ev.n,ev.t1);
}
// target velocity toward the hole, spiralling with the disk; returns r/pull-radius (>=1 = outside)
function bhField(ev,x,y,z,Rp,out){
 const dx=ev.x-x,dy=ev.y-y,dz=ev.z-z,r=Math.hypot(dx,dy,dz)||1e-3,u=r/Rp;if(u>=1){out.set(0,0,0);return u;}
 const v=Math.min(44,2.6*Math.pow(u,-1.6))*cxSm(1,.72,u),n=ev.n;
 const tx=n.z*dy-n.y*dz,ty=n.x*dz-n.z*dx,tz=n.y*dx-n.x*dy,tl=Math.hypot(tx,ty,tz)||1,sw=.45*cxSm(.9,.3,u);
 out.set(dx/r*v+tx/tl*v*sw,dy/r*v+ty/tl*v*sw,dz/r*v+tz/tl*v*sw);return u;
}
function cxEdible(id){const b=BLOCKS[id];return !!b&&id>0&&b.hardness>=0&&!b.container&&!b.liquid&&!b.fluid&&!b.aquatic&&id!==B.portal&&b.model!=='portal';}
function cxGrab(e,w,lf,dt,spin=1){   // drag a mob along a velocity field, tumbling (section 59's fling)
 const d=MOB_DEFS[e.kind];if(d.flying){e.pos.addScaledVector(w,dt*.5);return;}
 let f=e.fling;if(!f)f=e.fling={t:0,vx:e.vel.x,vz:e.vel.z,bounces:2,sx:(Math.random()-.5)*6*spin,sy:(Math.random()-.5)*5*spin,sz:(Math.random()-.5)*6*spin,rx:0,ry:0,rz:0};
 f.t=Math.min(f.t,.05);f.bounces=2;const k=Math.min(1,dt*3);f.vx+=(w.x-f.vx)*k;f.vz+=(w.z-f.vz)*k;
 if(lf>0){e.vel.y+=28*lf*dt+(w.y-e.vel.y)*Math.min(1,dt*2.5)*lf;e.onGround=false;}
}
function bhTick(ev,dt,host,here){
 bhAxes(ev);const form=bhForm(ev),grow=1+.35*Math.min(1,ev.eaten/6000);ev.rsNow=ev.rs*form*grow;
 if(!here)return;
 const rs=ev.rsNow,Rp=ev.rs*grow*26*(.35+.65*form);
 // formation: light falls inward from every side
 if(ev.age<9&&Math.random()<dt*60){boomInit();const [dx,dy,dz]=_bxDir(0),r=18+Math.random()*30,s=8+Math.random()*10;
  boomPart({x:ev.x+dx*r,y:ev.y+dy*r,z:ev.z+dz*r,vx:-dx*s,vy:-dy*s,vz:-dz*s,kind:Math.random()<.4?5:2,heat:1,cool:.25,size:.18+Math.random()*.25,life:r/s,drag:0});}
 // the disk lights the ground beneath it
 const w=1.5*form*(1+cxSm(ev.dur-7,ev.dur-1.2,ev.age));if(w>U.uBoom.value.w)U.uBoom.value.set(ev.x,ev.y-2,ev.z,w);
 if(form>.02){
  // you
  if(cxPlay()&&player.mode!=='spectator'&&gameState!=='dead'){const p=player.pos,u=bhField(ev,p.x,p.y+.9,p.z,Rp,_cxW);ev.closest=Math.min(ev.closest,u*Rp);
   if(u<1){const r=u*Rp,cr=player.mode==='creative',k=cr?(player.flying?.3:1)*cxSm(rs*5,rs*9,r):1,lf=cxSm(.62,.32,u);
    player.kbx=_cxW.x*k;player.kbz=_cxW.z*k;
    if(lf>0&&!player.flying){player.vel.y+=28*lf*dt+(_cxW.y*k-player.vel.y)*Math.min(1,dt*2.5)*lf;player.onGround=false;}
    boomFx.trauma=Math.max(boomFx.trauma,(1-u)*(1-u)*1.1*cxRM());
    if(!cr&&r<rs*7){ev.hurtT=(ev.hurtT||0)-dt;if(ev.hurtT<=0){ev.hurtT=.5;damage(r<rs*4?4:2,'singularity');}}
    if(r<rs*2.3&&world.dimension!=='tesseract'&&!ev.tesseractTaken){if(switchDimension('tesseract',null,'tesseract')){ev.tesseractTaken=true;toast('The singularity folds space. You have entered the Tesseract.');}}}}
  // over water it can't eat, it draws the sea up in spray (drawn by everyone)
  ev.sprayA=(ev.sprayA||0)+dt*24*form;while(ev.sprayA>=1){ev.sprayA--;const a=Math.random()*6.283,r=Rp*.55*Math.sqrt(Math.random()),x=Math.floor(ev.x+Math.cos(a)*r),z=Math.floor(ev.z+Math.sin(a)*r);
   let y=Math.min(CH-1,Math.floor(ev.y-rs*2.5));while(y>0&&world.getBlock(x,y,z)===0)y--;if(y<=0||BLOCKS[world.getBlock(x,y,z)]?.fluid!=='water')continue;
   bhField(ev,x+.5,y+1,z+.5,Rp,_cxW);boomInit();boomPart({x:x+.5,y:y+1,z:z+.5,vx:_cxW.x*.5,vy:4+Math.random()*5+_cxW.y*.4,vz:_cxW.z*.5,kind:1,tint:1,size:.8,grow:2.5+Math.random()*2,growK:1.2,life:1.8+Math.random()*1.5,drag:.6,rise:2,op:.45});}
  // items (everyone moves them; the host decides what it swallows)
  for(let i=itemEntities.length-1;i>=0;i--){const it=itemEntities[i];if(it.fly)continue;const u=bhField(ev,it.pos.x,it.pos.y,it.pos.z,Rp,_cxW);if(u>=1)continue;
   if(u*Rp<rs*2.4){if(host)removeItem(it);continue;}
   const k=Math.min(1,dt*2),lf=cxSm(.62,.3,u);it.vel.x+=(_cxW.x-it.vel.x)*k;it.vel.z+=(_cxW.z-it.vel.z)*k;if(lf>0){it.vel.y+=24*lf*dt+(_cxW.y-it.vel.y)*k*lf;it.onGround=false;}}
  if(host){
   for(let i=entities.length-1;i>=0;i--){const e=entities[i],d=MOB_DEFS[e.kind];if(e.dead||!d||d.boss||e===riding||e.rider)continue;
    const u=bhField(ev,e.pos.x,e.pos.y+d.h*.5,e.pos.z,Rp,_cxW);if(u>=1)continue;
    if(u*Rp<rs*2.4){removeMob(e);continue;}
    cxGrab(e,_cxW,cxSm(.62,.32,u),dt);}
   // the ground: columns under it are eaten from the top down, nearest first
   if(form>.3){ev.eatA+=dt*(10+34*cxSm(8,60,ev.age))*form;const re=Rp*.62;
    while(ev.eatA>=1){ev.eatA--;const a=Math.random()*6.283,r=re*Math.pow(Math.random(),.7),x=Math.floor(ev.x+Math.cos(a)*r),z=Math.floor(ev.z+Math.sin(a)*r);
     if(world.getBlock(x,64,z)<0)continue;let y=Math.min(CH-1,Math.floor(ev.y-rs*2.5));while(y>0&&world.getBlock(x,y,z)===0)y--;if(y<=0)continue;
     if(Math.hypot(x+.5-ev.x,y+.5-ev.y,z+.5-ev.z)>Rp*.85)continue;
     const n=1+(Math.random()<.5)+(Math.random()<.25);
     for(let k=0;k<n;k++,y--){const id=world.getBlock(x,y,z);if(!cxEdible(id))break;world.setBlock(x,y,z,0);ev.eaten++;cxDebrisFrom(x,y,z,id,ev,true);}}}
  }
 }
 if(!ev.flashed&&ev.age>=ev.dur-1.2){ev.flashed=true;bhBurst(ev,host);}
 cxSub(ev,'Singularity hums');
}
function bhBurst(ev,host){   // it evaporates: a white flash, a shock ring and one last shove outward
 boomInit();const P=boomPart,x=ev.x,y=ev.y,z=ev.z;
 P({x,y,z,kind:3,size:150,life:.55,op:1});P({x,y,z,kind:4,size:2,grow:240,growK:3,life:1.8,drag:0});P({x,y,z,kind:4,size:1,grow:130,growK:5,life:1.1,drag:0});
 for(let i=0;i<280;i++){const [dx,dy,dz]=_bxDir(0),v=30+Math.random()*70;P({x,y,z,vx:dx*v,vy:dy*v,vz:dz*v,kind:Math.random()<.5?5:2,heat:1,cool:.4,size:.3+Math.random()*.5,life:1.5+Math.random()*2,drag:.8});}
 const dist=camera.position.distanceTo(_cxV.set(x,y,z));sfx.explode(dist,14);boomFx.flashes.push({x,y,z,age:0,s:6});
 boomFx.trauma=Math.min(1.6,boomFx.trauma+Math.max(0,1-dist/260)*1.4*cxRM());
 if(cxPlay()&&player.mode!=='spectator'){const p=player.pos,dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)||1,k=Math.max(0,1-d/120);player.kbx=dx/d*k*24;player.kbz=dz/d*k*24;player.vel.y=Math.max(player.vel.y,k*8);}
 if(host)for(const e of entities){if(e.dead)continue;const dx=e.pos.x-x,dz=e.pos.z-z,d=Math.hypot(dx,dz)||1,k=Math.max(0,1-d/120);if(k>.1)flingMob(e,{impact:k,nx:dx/d,nz:dz/d},6);}
 cxSweep(false,dist);subtitle('Singularity collapses',x,y,z);
}

/* ---------- tornadoes ---------- */
const TOR_EF=[null,{r0:2.2,v:20,sp:5.6,lim:.6},{r0:3.2,v:27,sp:5,lim:1},{r0:4.4,v:34,sp:4.6,lim:2.2},{r0:5.8,v:42,sp:4.1,lim:2.6},{r0:7.6,v:52,sp:3.6,lim:3.5}];
const TOR_FRAG=`uniform vec3 uBase,uSunDir,uSunRad,uFogColor,uCamFwd; uniform vec3 uAmb[6]; uniform vec2 uLean,uScreen,uNearFar;
 uniform float uTime,uH,uR0,uRTop,uWall,uReach,uRope,uDeb,uWet,uSeed,uHdr,uExposure,uSky,uSoft,uFade,uSteps,uFar,uFlash;
 uniform sampler2D uSceneDep; uniform vec3 uBMin,uBMax; uniform mat4 projectionMatrix; varying vec3 vW;
 ${CX_NOISE}
 float linZ(float d){ float z=d*2.0-1.0; return 2.0*uNearFar.x*uNearFar.y/(uNearFar.y+uNearFar.x-z*(uNearFar.y-uNearFar.x)); }
 // the funnel's axis: leaning with the storm's motion, snaking more as it ropes out (mirrored by torAxis in JS)
 vec2 axisAt(float h){ float hn=clamp(h/uH,0.0,1.0), amp=(1.0+uRope*5.0)*sin(hn*3.14159);
  return uLean*pow(hn,1.5)+vec2(sin(h*0.06+uTime*0.7+uSeed),cos(h*0.045-uTime*0.55+uSeed*1.3))*amp; }
 float rFun(float hn){ return mix(uR0,uRTop,pow(hn,2.4))*mix(1.0,0.32,uRope); }
 // noise turning rigidly about the axis at om rad/s (so it never shears apart) and rising at up blocks/s; helical with height
 vec3 spin(vec2 d2,float h,float om,float up){ float a=-om*uTime+h*0.07, c=cos(a), s=sin(a); return vec3(d2.x*c-d2.y*s,h-up*uTime,d2.x*s+d2.y*c); }
 float fbm2(vec3 p){ return vn(p)*0.65+vn(p*2.07+5.3)*0.35; }
 // shape only (no noise): used for the light toward the sun and to skip empty space
 void shape(vec3 p,out float df,out float dd,out float dw,out vec2 d2o,out vec2 w2o,out float rfo,out float rdo,out float lowo){
  vec3 q=p-uBase; float h=q.y, hn=clamp(h/uH,0.0,1.0);
  vec2 d2=q.xz-axisAt(h); float d=length(d2), rf=rFun(hn), th=uH*(1.0-uReach);
  df=(d<rf*1.6+2.0&&h>-1.0&&h<uH+3.0)?smoothstep(rf*1.2,rf*0.5,d)*smoothstep(th-1.0,th+4.0,h)*smoothstep(-0.5,0.8,h):0.0;
  float rd=uR0*2.2+max(h,0.0)*0.55+3.0;
  dd=(uDeb>0.01&&h<26.0&&d<rd+2.0)?smoothstep(rd,rd*0.35,d)*exp(-max(h,0.0)/7.0)*smoothstep(-1.0,0.5,h)*uDeb*(1.0-0.6*smoothstep(rf*1.4,rf*0.6,d)):0.0;
  vec2 w2=q.xz-axisAt(uH); float dl=length(w2), low=uH+2.0-9.0*smoothstep(uWall,0.0,dl)*(1.0-uRope*0.6);
  dw=(dl<uWall*1.8&&h>uH-12.0)?smoothstep(uWall*1.8,uWall*0.9,dl)*smoothstep(uH+18.0,uH+12.0,h)*smoothstep(low-5.5,low+7.0,h):0.0;
  d2o=d2; w2o=w2; rfo=rf; rdo=rd; lowo=low; }
 void dens(vec3 p,out float df,out float dd,out float dw){
  vec2 d2,w2; float rf,rd,low; shape(p,df,dd,dw,d2,w2,rf,rd,low); float h=p.y-uBase.y;
  if(df>0.0){                                                     // condensation funnel: striated, rotating fast
   float n=fbm(spin(d2,h,2.4,7.0)*vec3(0.34,0.15,0.34)+uSeed);
   float e=length(d2)-rf*(0.8+0.55*(n-0.5)), th=uH*(1.0-uReach);
   df=smoothstep(rf*0.35,-rf*0.15,e)*smoothstep(th-1.0,th+4.0,h)*(0.5+0.75*n)*smoothstep(-0.5,0.8,h); }
  if(dd>0.0){ float n=fbm2(spin(d2,h,1.5,4.0)*vec3(0.22,0.13,0.22)+uSeed*1.7); dd*=smoothstep(0.3,0.75,n)*1.5; }   // debris and dust whirl
  if(dw>0.0){                                                     // the lowered, rotating wall cloud
   float n=fbm2(spin(w2,h,0.35,0.6)*vec3(0.07,0.12,0.07)+uSeed*2.3);
   dw=smoothstep(low-1.5,low+3.0,h+(n-0.5)*8.0)*smoothstep(uH+18.0,uH+12.0,h)*smoothstep(uWall*1.8,uWall*0.9,length(w2))*(0.3+0.95*n); }
 }
 float bound(vec3 p){ vec3 q=p-uBase; float h=q.y, d=length(q.xz-axisAt(h));
  float b1=d-(rFun(clamp(h/uH,0.0,1.0))*1.6+3.0), b2=max(d-(uR0*2.2+max(h,0.0)*0.55+6.0),h-28.0), b3=max(length(q.xz-axisAt(uH))-uWall*1.8,(uH-13.0)-h);
  return min(b1,min(b2,b3)); }
 void main(){
  vec3 ro=cameraPosition, rd=normalize(vW-ro);
  vec3 inv=1.0/rd, t0=(uBMin-ro)*inv, t1=(uBMax-ro)*inv, tmn=min(t0,t1), tmx=max(t0,t1);
  float tn=max(max(tmn.x,tmn.y),max(tmn.z,0.0)), tf=min(min(tmx.x,tmx.y),tmx.z); if(tf<=tn) discard;
  if(uSoft>0.5){ float zs=linZ(texture2D(uSceneDep,gl_FragCoord.xy/uScreen).r); tf=min(tf,zs/max(dot(rd,uCamFwd),1e-3)); if(tf<=tn) discard; }
  float T=1.0, tz=-1.0; vec3 C=vec3(0.0); float st=max(0.55,(tf-tn)/uSteps), t=tn+h3(vec3(gl_FragCoord.xy,uTime))*st;
  vec3 L=normalize(uSunDir+vec3(0.0,0.15,0.0));
  for(int i=0;i<80;i++){
   if(float(i)>=uSteps*1.4||t>tf||T<0.03) break;
   vec3 p=ro+rd*t; float bd=bound(p);
   if(bd>1.5){ t+=max(bd*0.8,st); continue; }
   float df,dd,dw; dens(p,df,dd,dw); float den=df*1.5+dd+dw;
   if(den>0.002){
    float a1,a2,a3,b1,b2,b3,x1,x2,x3; vec2 y1,y2; shape(p+L*3.0,a1,a2,a3,y1,y2,x1,x2,x3); shape(p+L*9.0,b1,b2,b3,y1,y2,x1,x2,x3);
    float sunT=exp(-((a1*1.5+a2+a3)+(b1*1.5+b2+b3)*0.7)*1.3);
    float hn=clamp((p.y-uBase.y)/uH,0.0,1.0);
    vec3 dust=mix(vec3(0.37,0.30,0.23),vec3(0.78,0.83,0.88),uWet);
    vec3 alb=(df*1.5*mix(vec3(0.38,0.39,0.41),vec3(0.62,0.64,0.65),hn)+dd*dust+dw*vec3(0.2,0.23,0.23))/den;
    float fwd=1.0+1.6*pow(max(dot(rd,L),0.0),6.0)*(1.0-sunT*0.5);   // a silver lining when you look toward the sun
    float occ=mix(1.0,clamp((p.y-uBase.y-uH+4.0)/20.0,0.22,1.0),dw/den);   // the storm's own mass darkens its underside
    vec3 lit=(uHdr>0.5?(uSunRad*sunT*0.3+uAmb[2]*0.8+uAmb[3]*0.25):vec3(max(uSky,0.12))*(0.42+0.58*sunT))*occ+uFlash*vec3(0.75,0.8,1.0)*(uHdr>0.5?2.5:0.9);
    float a=1.0-exp(-den*st*0.55);
    C+=T*a*alb*lit*fwd; T*=1.0-a; if(tz<0.0&&T<0.9) tz=t;
   }
   t+=st;
  }
  float alpha=(1.0-T)*uFade; if(alpha<0.004) discard;
  vec4 zc=projectionMatrix*viewMatrix*vec4(ro+rd*(tz<0.0?min(t,tf):tz),1.0); gl_FragDepthEXT=clamp(zc.z/zc.w*0.5+0.5,0.0,1.0);
  vec3 c=C*uFade; float fogK=smoothstep(uFar*0.55,uFar*1.5,length(vW-cameraPosition))*0.6;
  if(uHdr>0.5) c=pow(max(c*uExposure,0.0),vec3(1.0/2.2));
  gl_FragColor=vec4(mix(c,uFogColor*alpha,fogK),alpha);
 }`;
function torAxis(ev,P,h,out){const hn=clamp(h/ev.H,0,1),amp=(1+P.rope*5)*Math.sin(hn*Math.PI),sd=ev.sd,a=ev.age,lp=Math.pow(hn,1.5);
 return out.set(ev.lx*lp+Math.sin(h*.06+a*.7+sd)*amp,ev.lz*lp+Math.cos(h*.045-a*.55+sd*1.3)*amp);}
function torParams(ev){const a=ev.age,d=ev.dur;return {reach:cxSm(0,7,a)*(1-cxSm(d-4.5,d-.3,a)),rope:cxSm(d-15,d-4,a),k:cxSm(4,8,a)*(1-cxSm(d-8,d-2.5,a)),deb:cxSm(3.5,8,a)*(1-cxSm(d-9,d-3,a))};}
// Rankine vortex with low-level inflow and a core updraft; returns the distance from the axis (1e9 = outside)
function torField(ev,P,x,y,z,out){
 const h=y-ev.by;if(h<-3||h>ev.H+5)return 1e9;torAxis(ev,P,h,_cxA);
 const rx=x-(ev.x+_cxA.x),rz=z-(ev.z+_cxA.y),d=Math.hypot(rx,rz)||1e-3,E=TOR_EF[ev.ef],rc=(E.r0+1.5)*(1-.5*P.rope),re=rc*4.2+6;if(d>re)return 1e9;
 const vt=E.v*P.k*(d<rc?d/rc:Math.pow(rc/d,.8))*cxSm(re,re*.7,d),vr=-vt*(h<12?.45:.15),up=E.v*.55*P.k*Math.exp(-((d/(rc*1.5))**2));
 out.set(-rz/d*vt+rx/d*vr,up,rx/d*vt+rz/d*vr);return d;
}
function torAct(id,ef,x,y,z){   // what a tornado of this strength does to the block on top: rip it out, scour it, or nothing
 const b=BLOCKS[id];if(!b||id===0||b.hardness<0||b.container||b.liquid||b.fluid||b.aquatic||id===B.portal||b.model==='portal')return null;
 if(id===B.grass)return ef>=4&&y>=gen.heightAt(x,z)-1&&Math.random()<.35?'rip':ef>=2?'scour':null;
 if(b.tool==='shovel'&&b.solid)return ef>=4&&y>=gen.heightAt(x,z)-1&&Math.random()<.35?'rip':null;
 if(b.tool==='pickaxe')return ef>=5&&b.hardness<=3?'rip':null;
 return b.hardness<=TOR_EF[ef].lim?'rip':null;
}
function torMakeBox(ev){
 const U2={uBase:{value:new THREE.Vector3()},uLean:{value:new THREE.Vector2()},uTime:{value:0},uH:{value:50},uR0:{value:4},uRTop:{value:16},uWall:{value:40},uReach:{value:0},uRope:{value:0},uDeb:{value:0},uWet:{value:0},uSeed:{value:ev.sd},
  uHdr:{value:0},uExposure:U.uExposure,uSunDir:sky.domeU.uSun,uSunRad:U.uSunRad,uAmb:U.uAmb,uSky:U.uSky,uFogColor:U.uFogColor,uSoft:SP_SOFT,uSceneDep:U.uSceneDep,uScreen:U.uScreen,uNearFar:U.uNearFar,
  uCamFwd:{value:new THREE.Vector3()},uFade:{value:1},uSteps:{value:56},uFar:{value:300},uFlash:{value:0},uBMin:{value:new THREE.Vector3()},uBMax:{value:new THREE.Vector3()}};
 const box=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.ShaderMaterial({uniforms:U2,vertexShader:NUKE_VERT,fragmentShader:TOR_FRAG,transparent:true,depthWrite:false,side:THREE.FrontSide,depthTest:true,extensions:{fragDepth:true},
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation}));
 box.frustumCulled=false;box.renderOrder=6;scene.add(box);SP_LATE.push(box);ev.box=box;ev.U=U2;
}
function torTick(ev,dt,host,here){
 const P=torParams(ev),E=TOR_EF[ev.ef];
 if(host){   // wander, and swing back if it strays too far from the host
  ev.hd+=(Math.sin(ev.age*.11+ev.seed)*.22+Math.sin(ev.age*.29+ev.seed*1.7)*.12)*dt;
  const dx=player.pos.x-ev.x,dz=player.pos.z-ev.z;if(Math.hypot(dx,dz)>150){let df=Math.atan2(dz,dx)-ev.hd;df=Math.atan2(Math.sin(df),Math.cos(df));ev.hd+=df*dt*.5;}
  const sp=E.sp*(1-.5*P.rope);ev.vx=Math.cos(ev.hd)*sp;ev.vz=Math.sin(ev.hd)*sp;
 }
 ev.x+=ev.vx*dt;ev.z+=ev.vz*dt;if(ev.tx!==undefined){const k=Math.min(1,dt*1.5);ev.x+=(ev.tx-ev.x)*k;ev.z+=(ev.tz-ev.z)*k;ev.tx+=ev.vx*dt;ev.tz+=ev.vz*dt;}
 const k2=Math.min(1,dt*.8);ev.lx+=(ev.vx*2.2-ev.lx)*k2;ev.lz+=(ev.vz*2.2-ev.lz)*k2;
 // base on the ground (or on the water: then it's a waterspout)
 const fx=Math.floor(ev.x),fz=Math.floor(ev.z);let gy=surfaceAt(ev.x,ev.z)+1,wet=false;if(world.getBlock(fx,64,fz)>=0){while(gy<CH-1&&BLOCKS[world.getBlock(fx,gy,fz)]?.fluid==='water'){gy++;wet=true;}}
 ev.by=ev.by==null?gy:ev.by+(gy-ev.by)*Math.min(1,dt*1.5);ev.wet=(ev.wet||0)+((wet?1:0)-(ev.wet||0))*Math.min(1,dt);ev.H=clamp(116-ev.by,32,58);
 if(!here){if(ev.box)ev.box.visible=false;return;}
 if(!ev.box)torMakeBox(ev);
 const U2=ev.U,hdr=shadersOn(),wall=24+ev.ef*5;ev.box.visible=true;
 U2.uBase.value.set(ev.x,ev.by,ev.z);U2.uLean.value.set(ev.lx,ev.lz);U2.uTime.value=ev.age;U2.uH.value=ev.H;U2.uR0.value=E.r0;U2.uRTop.value=E.r0*2.2+9;U2.uWall.value=wall;
 U2.uReach.value=P.reach;U2.uRope.value=P.rope;U2.uDeb.value=P.deb;U2.uWet.value=ev.wet;U2.uHdr.value=hdr?1:0;U2.uFlash.value=Math.min(.7,weather.flash*2.2);U2.uFar.value=CONFIG.renderDistance*16;
 U2.uSteps.value=hdr&&spTier?.()?.refl?56:44;U2.uFade.value=cxSm(0,2.5,ev.age)*(1-cxSm(ev.dur-2,ev.dur+.8,ev.age));camera.getWorldDirection(U2.uCamFwd.value);
 const W=wall*1.8+8+Math.hypot(ev.lx,ev.lz),bm=U2.uBMin.value.set(ev.x-W,ev.by-4,ev.z-W),bx=U2.uBMax.value.set(ev.x+W,ev.by+ev.H+24,ev.z+W);
 ev.box.scale.set(bx.x-bm.x,bx.y-bm.y,bx.z-bm.z);ev.box.position.set((bm.x+bx.x)/2,(bm.y+bx.y)/2,(bm.z+bx.z)/2);
 const cp=camera.position,inside=cp.x>bm.x&&cp.x<bx.x&&cp.y>bm.y&&cp.y<bx.y&&cp.z>bm.z&&cp.z<bx.z;ev.box.material.side=inside?THREE.BackSide:THREE.FrontSide;
 // dust and spray kicked up at the base, and torn grass
 if(P.deb>.1){boomInit();ev.dustA=(ev.dustA||0)+dt*30*P.deb*(.6+ev.ef*.15);while(ev.dustA>=1){ev.dustA--;const a=Math.random()*6.283,r=E.r0*(1+Math.random()*2.2),s=E.v*.4;
  boomPart({x:ev.x+Math.cos(a)*r,y:ev.by+Math.random()*2,z:ev.z+Math.sin(a)*r,vx:-Math.sin(a)*s+ev.vx,vy:3+Math.random()*7,vz:Math.cos(a)*s+ev.vz,kind:1,tint:ev.wet>.5?1:0,size:1.2,grow:3+Math.random()*3,growK:1,life:1.6+Math.random()*1.8,drag:1.1,rise:.8,op:.5});}}
 // lightning in the storm around it
 ev.boltT=(ev.boltT??3)-dt;if(ev.boltT<=0&&P.k>.3&&cxDim()==='overworld'){ev.boltT=4+Math.random()*7;lightning(ev.x+(Math.random()-.5)*90,ev.z+(Math.random()-.5)*90);}
 if(P.k>.05){
  if(cxPlay()&&player.mode!=='spectator'&&!(player.mode==='creative'&&player.flying)&&gameState!=='dead')torPlayer(ev,P,dt,E);
  for(const it of itemEntities){if(it.fly)continue;const d=torField(ev,P,it.pos.x,it.pos.y,it.pos.z,_cxW);if(d>1e8)continue;const k=Math.min(1,dt*2),lf=Math.min(1,_cxW.y/(E.v*.25));
   it.vel.x+=(_cxW.x-it.vel.x)*k;it.vel.z+=(_cxW.z-it.vel.z)*k;if(lf>.05&&it.pos.y-ev.by<ev.H*.5){it.vel.y+=24*lf*dt+(_cxW.y-it.vel.y)*k*lf;it.onGround=false;}}
  if(host){torMobs(ev,P,dt,E);torRip(ev,P,dt,E);}
 }
 cxSub(ev,'Tornado roars');
}
function torPlayer(ev,P,dt,E){
 const p=player.pos,d=torField(ev,P,p.x,p.y+.9,p.z,_cxW);if(d>1e8){ev.pRel=0;return;}
 const h=p.y-ev.by,rc=E.r0+1.5;ev.chase=(ev.chase||0)+(d<22?dt:0);if(ev.chase>10)awardAdvancement('Storm Chaser',B.leaves);
 if(ev.age<(ev.pCool||0)){return;}
 player.kbx=_cxW.x;player.kbz=_cxW.z;
 const lf=Math.min(1,_cxW.y/(E.v*.25));if(!ev.pRel)ev.pRel=12+Math.random()*Math.min(30,ev.H*.6);
 if(lf>.05&&!player.flying){player.vel.y+=28*lf*dt+(_cxW.y-player.vel.y)*Math.min(1,dt*2)*lf;player.onGround=false;}
 if(h>ev.pRel){   // thrown clear of the funnel
  const ax=torAxis(ev,P,h,_cxA),rx=p.x-(ev.x+ax.x),rz=p.z-(ev.z+ax.y),l=Math.hypot(rx,rz)||1;player.kbx=rx/l*22+_cxW.x*.4;player.kbz=rz/l*22+_cxW.z*.4;player.vel.y=Math.max(player.vel.y,4);ev.pCool=ev.age+3;ev.pRel=0;}
 boomFx.trauma=Math.max(boomFx.trauma,Math.max(0,1-d/(rc*4))*.9*cxRM());
 if(d<rc*1.4){ev.hurtT=(ev.hurtT||0)-dt;if(ev.hurtT<=0){ev.hurtT=.7;damage(ev.ef>=4?2:1,'tornado');}}
}
function torMobs(ev,P,dt,E){
 const rc=E.r0+1.5;
 for(const e of entities){const d0=MOB_DEFS[e.kind];if(e.dead||!d0||d0.boss||e===riding||e.rider)continue;
  const d=torField(ev,P,e.pos.x,e.pos.y+d0.h*.5,e.pos.z,_cxW);if(d>1e8)continue;
  if(e.torCool>ev.age)continue;const h=e.pos.y-ev.by;if(!e.torRel)e.torRel=10+Math.random()*Math.min(32,ev.H*.65);
  if(h>e.torRel){const ax=torAxis(ev,P,h,_cxA),rx=e.pos.x-(ev.x+ax.x),rz=e.pos.z-(ev.z+ax.y),l=Math.hypot(rx,rz)||1;
   flingMob(e,{impact:1,nx:rx/l,nz:rz/l},4);e.torCool=ev.age+4;e.torRel=0;continue;}
  cxGrab(e,_cxW,Math.min(1,_cxW.y/(E.v*.25)),dt,1.6);
  if(d<rc*1.4){e.torHurt=(e.torHurt||0)-dt;if(e.torHurt<=0){e.torHurt=.8;e.hurt=0;hurtMob(e,ev.ef>=4?2:1);}}}
}
function torRip(ev,P,dt,E){
 if(P.k<.6||ev.wet>.5)return;const rd=(E.r0+1.5)*1.6+1.5;ev.ripA=(ev.ripA||0)+dt*(8+ev.ef*7)*P.k;
 while(ev.ripA>=1){ev.ripA--;const a=Math.random()*6.283,r=rd*Math.sqrt(Math.random()),x=Math.floor(ev.x+Math.cos(a)*r),z=Math.floor(ev.z+Math.sin(a)*r);
  if(world.getBlock(x,64,z)<0)continue;let y=Math.min(CH-1,Math.floor(ev.by+34));while(y>0&&world.getBlock(x,y,z)===0)y--;if(y<ev.by-7)continue;
  const n=1+(Math.random()<.6)+(Math.random()<.4)+(Math.random()<.3);
  for(let k=0;k<n;k++,y--){const id=world.getBlock(x,y,z),act=torAct(id,ev.ef,x,y,z);if(!act)break;if(act==='scour'){world.setBlock(x,y,z,B.dirt);cxChips(x,y+1,z,id,3);break;}world.setBlock(x,y,z,0);cxDebrisFrom(x,y,z,id,ev,true);}}
}

/* ---------- flying debris: real blocks, instanced, textured from the atlas ---------- */
const DEB_VERT=`attribute vec4 aTile; attribute vec2 aMisc; varying vec2 vUv,vO; varying float vH,vF,vShade;
 void main(){ vUv=clamp(uv,0.004,0.996); vO=abs(normal.y)>0.5?aTile.xy:aTile.zw; vShade=normal.y>0.5?1.0:normal.y<-0.5?0.5:abs(normal.x)>0.5?0.8:0.65; vH=aMisc.y;
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0); vF=length(mv.xyz); gl_Position=projectionMatrix*mv; }`;
const DEB_FRAG=`uniform sampler2D uMap; uniform float uSky; uniform vec3 uFogColor; uniform vec2 uFog,uTile; varying vec2 vUv,vO; varying float vH,vF,vShade;
 void main(){ vec4 c=texture2D(uMap,vO+vec2(vUv.x,1.0-vUv.y)*uTile); if(c.a<0.5) discard;
  vec3 col=c.rgb*vShade*max(uSky,0.16); col=mix(col,vec3(1.0,0.55,0.18)*1.4,vH*0.75)+vec3(1.0,0.45,0.12)*vH*0.5;
  gl_FragColor=vec4(mix(col,uFogColor,smoothstep(uFog.x,uFog.y,vF)),1.0); }`;
function cxDebInit(){
 const geo=new THREE.BoxGeometry(1,1,1),aT=new THREE.InstancedBufferAttribute(new Float32Array(CX_DEB_MAX*4),4),aM=new THREE.InstancedBufferAttribute(new Float32Array(CX_DEB_MAX*2),2);
 aT.setUsage(THREE.DynamicDrawUsage);aM.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('aTile',aT);geo.setAttribute('aMisc',aM);
 const mat=new THREE.ShaderMaterial({uniforms:{uMap:U.uMap,uSky:U.uSky,uFogColor:U.uFogColor,uFog:U.uFog,uTile:{value:new THREE.Vector2(1/16,1/ATLAS_ROWS)}},vertexShader:DEB_VERT,fragmentShader:DEB_FRAG});
 const m=new THREE.InstancedMesh(geo,mat,CX_DEB_MAX);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;m.renderOrder=3;scene.add(m);CX.dm=m;
}
function cxChips(x,y,z,id,n){const tile=particleTile(id);for(let k=0;k<n;k++)emitParticle(x+Math.random(),y+Math.random(),z+Math.random(),(Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*5,tile);}
function cxDebrisFrom(x,y,z,id,ev,send){
 if(send&&net?.role==='host')CX.dq.push([x,y,z,id,ev.id]);
 const b=BLOCKS[id];if(!b)return;
 if(T_PLANT[id]||!b.solid||CX.deb.length>=CX_DEB_MAX||camera.position.distanceToSquared(_cxV.set(x,y,z))>200*200){cxChips(x,y,z,id,4);return;}
 const t=ev.k==='tor',s=Math.random()<.35?.45+Math.random()*.25:.8+Math.random()*.2;
 CX.deb.push({x:x+.5,y:y+.5,z:z+.5,vx:(Math.random()-.5)*3,vy:(t?4:2)+Math.random()*4,vz:(Math.random()-.5)*3,rx:Math.random()*6,ry:Math.random()*6,rz:Math.random()*6,
  sx:(Math.random()-.5)*(t?14:7),sy:(Math.random()-.5)*(t?10:5),sz:(Math.random()-.5)*(t?14:7),s,id,top:FACE_TILE[id*6+2],side:FACE_TILE[id*6],ev,mode:ev.k,age:0,heat:0,st:0,
  rel:t?8+Math.random()*Math.min(40,(ev.H||50)*.8):0});
 cxChips(x,y,z,id,2);
}
function cxDebTick(dt){
 const D=CX.deb;
 for(let i=D.length-1;i>=0;i--){const d=D[i],ev=d.ev;d.age+=dt;let kill=d.age>35;
  if(d.mode!=='fall'&&(!CX.evs.includes(ev)||ev.dim!==cxDim()))d.mode='fall';
  if(d.mode==='bh'){
   const rs=Math.max(ev.rsNow,.05),rx=d.x-ev.x,ry=d.y-ev.y,rz=d.z-ev.z,r=Math.hypot(rx,ry,rz)||1e-3,n=ev.n;
   const vin=6+260/(r+6),tx=n.y*rz-n.z*ry,ty=n.z*rx-n.x*rz,tz=n.x*ry-n.y*rx,tl=Math.hypot(tx,ty,tz)||1,sw=.95*cxSm(48,8,r),pl=(rx*n.x+ry*n.y+rz*n.z)/r*.7*cxSm(30,6,r);
   const wx=-rx/r*vin+tx/tl*vin*sw-n.x*vin*pl,wy=-ry/r*vin+ty/tl*vin*sw-n.y*vin*pl,wz=-rz/r*vin+tz/tl*vin*sw-n.z*vin*pl,k=Math.min(1,dt*1.6);
   d.vx+=(wx-d.vx)*k;d.vy+=(wy-d.vy)*k;d.vz+=(wz-d.vz)*k;d.heat=cxSm(rs*9,rs*3.5,r);d.st=cxSm(rs*8,rs*3.2,r);d.r=r;
   if(r<rs*3.1)kill=true;   // no spark here: the lens would magnify it into big flashing circles
  }else if(d.mode==='tor'){
   const P=torParams(ev),h=d.y-ev.by,E=TOR_EF[ev.ef];
   if(torField(ev,P,d.x,d.y,d.z,_cxW)>1e8||h>d.rel||P.k<.2){d.mode='fall';const ax=torAxis(ev,P,h,_cxA),ox=d.x-(ev.x+ax.x),oz=d.z-(ev.z+ax.y),l=Math.hypot(ox,oz)||1,s=10+Math.random()*14;d.vx+=ox/l*s;d.vz+=oz/l*s;}
   else{const k=Math.min(1,dt*2.2);d.vx+=(_cxW.x-d.vx)*k;d.vz+=(_cxW.z-d.vz)*k;d.vy+=(Math.max(_cxW.y,E.v*.18)-d.vy)*k;}
  }else{   // falling back to earth: it shatters where it lands
   d.vy-=24*dt;const dr=Math.exp(-dt*.25);d.vx*=dr;d.vz*=dr;d.heat=Math.max(0,d.heat-dt*.6);d.st=Math.max(0,d.st-dt*2);
   const id=world.getBlock(Math.floor(d.x+d.vx*dt),Math.floor(d.y+d.vy*dt-.3),Math.floor(d.z+d.vz*dt));
   if(id>0&&BLOCKS[id]?.solid||d.y<-10){kill=true;if(id>0){cxChips(Math.floor(d.x),Math.floor(d.y),Math.floor(d.z),d.id,6);if(Math.random()<.35&&camera.position.distanceToSquared(_cxV.set(d.x,d.y,d.z))<40*40)sfx.blockBreak?.(d.id);}}
  }
  d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.rx+=d.sx*dt;d.ry+=d.sy*dt;d.rz+=d.sz*dt;
  if(kill){D[i]=D[D.length-1];D.pop();}
 }
 if(!CX.dm){if(!D.length)return;cxDebInit();}
 const m=CX.dm,n=Math.min(D.length,CX_DEB_MAX),aT=m.geometry.attributes.aTile,aM=m.geometry.attributes.aMisc,ta=aT.array,ma=aM.array,TR=ATLAS_ROWS;
 for(let i=0;i<n;i++){const d=D[i];_cxE.set(d.rx,d.ry,d.rz);_cxQ.setFromEuler(_cxE);_cxS.setScalar(d.s);
  if(d.st>0&&d.mode==='bh'){   // spaghettified: stretched toward the hole and thinned
   _cxV.set(d.ev.x-d.x,d.ev.y-d.y,d.ev.z-d.z).normalize();_cxQ2.setFromUnitVectors(_cxZ,_cxV);_cxQ.slerp(_cxQ2,d.st);_cxS.set(d.s*(1-.6*d.st),d.s*(1-.6*d.st),d.s*(1+3.5*d.st));}
  m.setMatrixAt(i,_cxM.compose(_cxP.set(d.x,d.y,d.z),_cxQ,_cxS));
  ta[i*4]=(d.top&15)/16;ta[i*4+1]=(d.top>>4)/TR;ta[i*4+2]=(d.side&15)/16;ta[i*4+3]=(d.side>>4)/TR;ma[i*2]=1;ma[i*2+1]=d.heat;}
 m.count=n;m.instanceMatrix.needsUpdate=true;aT.needsUpdate=true;aM.needsUpdate=true;m.visible=n>0;
}

/* ---------- sound ---------- */
function cxAudio(){
 const R=sfx.rig();if(!R)return null;if(CX.au&&CX.au.ctx===R.ctx)return CX.au;
 const {ctx,master,noiseBuf}=R,out=ctx.createGain();out.connect(master);
 const osc=(type,f)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;o.start();return o;};
 const noise=r=>{const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;s.playbackRate.value=r;s.start();return s;};
 const filt=(type,f,q)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;};
 const gain=v=>{const g=ctx.createGain();g.gain.value=v;return g;};
 // the singularity: a beating sub drone, a roar that opens up as you near it, and a high shimmer
 const bh=gain(0);bh.connect(out);const og=gain(.55);osc('sine',36).connect(og);osc('sine',38.7).connect(og);const o3=gain(.12);osc('triangle',72.4).connect(o3);o3.connect(og);og.connect(bh);
 const lp=filt('lowpass',160,4),rg=gain(.5);noise(.5).connect(lp);lp.connect(rg);rg.connect(bh);
 const bp=filt('bandpass',2600,6),sg=gain(0);noise(.7).connect(bp);bp.connect(sg);sg.connect(bh);
 // tornadoes: a surging freight-train roar, a sub rumble and a wandering whistle
 const tor=gain(0);tor.connect(out);const tl=filt('lowpass',420,.7),tg=gain(.8),lg=gain(.35);osc('sine',.31).connect(lg);lg.connect(tg.gain);noise(.55).connect(tl);tl.connect(tg);tg.connect(tor);
 const tl2=filt('lowpass',90,.7),tg2=gain(1.1);noise(.45).connect(tl2);tl2.connect(tg2);tg2.connect(tor);
 const tb=filt('bandpass',780,3),wg=gain(.16),lg2=gain(180);osc('sine',.13).connect(lg2);lg2.connect(tb.frequency);noise(.6).connect(tb);tb.connect(wg);wg.connect(tor);
 return CX.au={ctx,bh,lp,sg,tor,tl};
}
function cxAudioTick(){
 const A=CX.au&&CX.au.ctx===sfx.rig?.()?.ctx?CX.au:CX.evs.length?cxAudio():null;if(!A)return;
 let gb=0,nb=0,gt=0,nt=0;const cp=camera.position,live=gameState!=='title';
 if(live)for(const ev of CX.evs){if(ev.dim!==cxDim())continue;
  if(ev.k==='bh'){const d=cp.distanceTo(_cxV.set(ev.x,ev.y,ev.z)),f=bhForm(ev),k=Math.pow(Math.max(0,1-d/480),1.5)*Math.max(f,ev.age<9?ev.age/9:0);gb=Math.max(gb,k);nb=Math.max(nb,f*Math.max(0,1-d/(ev.rs*40)));}
  else{const P=torParams(ev),d=Math.hypot(cp.x-ev.x,cp.z-ev.z),k=Math.pow(Math.max(0,1-d/300),1.6)*Math.max(P.k,P.reach*.5);gt=Math.max(gt,k);nt=Math.max(nt,P.k*Math.max(0,1-d/60));}}
 const t=A.ctx.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.25);
 s(A.bh.gain,gb*.9);s(A.lp.frequency,140+900*nb*nb);s(A.sg.gain,nb*.35);s(A.tor.gain,gt*.85);s(A.tl.frequency,300+700*nt);
}
function cxSweep(up,dist){   // the rising whine as it forms, the falling one as it dies
 const R=sfx.rig();if(!R)return;const {ctx,master}=R,t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
 o.type='sawtooth';f.type='lowpass';f.frequency.value=700;o.frequency.setValueAtTime(up?26:260,t);o.frequency.exponentialRampToValueAtTime(up?230:22,t+(up?8:4));
 const v=.3/(1+dist*.01);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(up?7:.2));g.gain.linearRampToValueAtTime(0,t+(up?8.5:4.5));o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+9);
}
function cxSub(ev,text){const now=performance.now();if(now<(ev.subN||0))return;ev.subN=now+3000;const x=ev.x,y=ev.k==='bh'?ev.y:ev.by,z=ev.z;if(Math.hypot(camera.position.x-x,camera.position.z-z)<(ev.k==='bh'?400:260))subtitle(text,x,y,z);}

/* ---------- the sky darkens around them ---------- */
{const _uw=updateWeather;updateWeather=function(dt){_uw(dt);if(!CX.evs.length)return;
 let dark=0,storm=0;const cp=camera.position;
 for(const ev of CX.evs){if(ev.dim!==cxDim())continue;if(ev.k==='bh')dark=Math.max(dark,bhForm(ev)*clamp(1.3-cp.distanceTo(_cxV.set(ev.x,ev.y,ev.z))/500,0,1));
  else{const P=torParams(ev);storm=Math.max(storm,Math.max(P.k,P.reach*.6)*clamp(1.4-Math.hypot(cp.x-ev.x,cp.z-ev.z)/320,0,1));}}
 if(dark>0){U.uSky.value*=1-dark*.4;sky.domeU.uTop.value.lerp(_cxC.setRGB(.035,.02,.07),dark*.65);sky.domeU.uHor.value.lerp(_cxC.setRGB(.16,.07,.12),dark*.6);
  if(!player.eyeInWater)U.uFogColor.value.lerp(_cxC.setRGB(.11,.07,.13),dark*.6);sky.cloudU.uCol.value.multiplyScalar(1-dark*.5);}
 if(storm>0){U.uSky.value*=1-storm*.25;sky.domeU.uTop.value.lerp(_cxC.setRGB(.2,.25,.23),storm*.55);sky.domeU.uHor.value.lerp(_cxC.setRGB(.3,.35,.31),storm*.5);
  if(!player.eyeInWater)U.uFogColor.value.lerp(_cxC.setRGB(.24,.28,.26),storm*.5);}
};}

// with the shader pack on, it also starves the sun and the sky light
function cxDark(){let dark=0;const cp=camera.position;for(const ev of CX.evs)if(ev.k==='bh'&&ev.dim===cxDim())dark=Math.max(dark,bhForm(ev)*clamp(1.3-cp.distanceTo(_cxV.set(ev.x,ev.y,ev.z))/500,0,1));return dark;}
{const _su=spUltraUniforms;spUltraUniforms=function(info){_su(info);if(!CX.evs.length)return;const d=cxDark();if(d<=0)return;U.uSunRad.value.multiplyScalar(1-d*.65);for(const a of U.uAmb.value)a.multiplyScalar(1-d*.45);};}

/* ---------- frame, lifecycle and multiplayer ---------- */
function cxEnd(ev){
 if(ev.box){scene.remove(ev.box);const i=SP_LATE.indexOf(ev.box);if(i>=0)SP_LATE.splice(i,1);ev.box.material.dispose();ev.box.geometry.dispose();ev.box=null;}
 for(const d of CX.deb)if(d.ev===ev)d.mode='fall';
 if(ev.k==='bh'&&ev.closest<35&&player.health>0&&ev.dim===cxDim())awardAdvancement('Event Horizon',B.obsidian);
}
function cxClear(){for(const ev of CX.evs)cxEnd(ev);CX.evs.length=0;CX.deb.length=0;CX.dq.length=0;if(CX.dm)CX.dm.count=0;if(CX.au){const t=CX.au.ctx.currentTime;CX.au.bh.gain.setTargetAtTime(0,t,.1);CX.au.tor.gain.setTargetAtTime(0,t,.1);}}
function cxFrame(dt){
 if(CX.lastDim!==cxDim()){CX.lastDim=cxDim();CX.deb.length=0;}
 if(!CX.evs.length&&!CX.deb.length&&!CX.had){if(CX.au)cxAudioTick();return;}
 const host=cxHost(),dim=cxDim();
 for(let i=CX.evs.length-1;i>=0;i--){const ev=CX.evs[i];ev.age+=dt;
  if(ev.k==='bh')bhTick(ev,dt,host,dim===ev.dim);else torTick(ev,dt,host,dim===ev.dim);
  if(host&&ev.age>=ev.dur+(ev.k==='bh'?.3:1)){cxEnd(ev);CX.evs.splice(i,1);}}
 cxDebTick(dt);cxAudioTick();
 if(net?.role==='host'){CX.dT-=dt;if(CX.dT<=0&&CX.dq.length){CX.dT=.2;netBroadcast({t:'wx',d:CX.dq.splice(0,80)});}
  CX.netT-=dt;if(CX.netT<=0&&(CX.evs.length||CX.had)){CX.netT=.5;netBroadcast({t:'wx',e:cxRows()});CX.had=CX.evs.length>0;}}
 else{CX.dq.length=0;CX.had=false;}
}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);try{cxFrame(dt);}catch(err){if(!CX.warned){CX.warned=true;console.warn('cataclysm',err);}}};}
if(typeof toTitle==='function'){const _tt=toTitle;toTitle=function(...a){cxClear();return _tt(...a);};}
const cxR2=v=>Math.round(v*100)/100;
function cxRows(){return CX.evs.map(e=>e.k==='bh'?['bh',e.id,cxR2(e.x),cxR2(e.y),cxR2(e.z),cxR2(e.age),cxR2(e.dur),e.rs,cxR2(e.az),cxR2(e.tilt),e.eaten,e.dim,e.seed]:['tor',e.id,cxR2(e.x),cxR2(e.z),cxR2(e.vx),cxR2(e.vz),cxR2(e.age),cxR2(e.dur),e.ef,e.seed,cxR2(e.hd),e.dim]);}
function cxNewBH(x,y,z,dur,o={}){
 const seed=o.seed??((Math.random()*1e6)|0),R=mulberry32(seed);
 const ev={k:'bh',id:o.id??CX.next++,x,y,z,age:o.age||0,dur,rs:o.rs||3.4,seed,az:o.az??R()*6.283,tilt:o.tilt??.95+R()*.35,eaten:o.eaten||0,dim:o.dim||cxDim(),eatA:0,closest:1e9,flashed:(o.age||0)>=dur-1.2,rsNow:0};
 bhAxes(ev);CX.evs.push(ev);if(ev.age<3)cxSweep(true,camera.position.distanceTo(_cxV.set(x,y,z)));return ev;
}
function cxNewTor(x,z,ef,dur,hd,o={}){
 const seed=o.seed??((Math.random()*1e6)|0),E=TOR_EF[ef];
 const ev={k:'tor',id:o.id??CX.next++,x,z,ef,dur,hd,seed,sd:(seed%1000)/37,age:o.age||0,vx:Math.cos(hd)*E.sp,vz:Math.sin(hd)*E.sp,lx:0,lz:0,by:null,H:50,dim:o.dim||cxDim()};
 CX.evs.push(ev);return ev;
}
function cxClientMsg(m){
 const fin=a=>a.every(Number.isFinite);
 if(Array.isArray(m.e)){const seen=new Set();
  for(const r of m.e){if(!Array.isArray(r))continue;const id=r[1];if(!Number.isFinite(id))continue;
   if(r[0]==='bh'&&r.length>=13&&fin(r.slice(2,11))&&typeof r[11]==='string'){seen.add(id);let ev=CX.evs.find(e=>e.id===id);
    if(!ev)ev=cxNewBH(r[2],r[3],r[4],clamp(r[6],1,1000),{id,age:r[5],rs:clamp(r[7],.5,8),az:r[8],tilt:clamp(r[9],0,1),eaten:r[10],dim:r[11],seed:r[12]|0});
    else{if(Math.abs(ev.age-r[5])>.6)ev.age=r[5];ev.dur=clamp(r[6],1,1000);ev.eaten=r[10];ev.x=r[2];ev.y=r[3];ev.z=r[4];}}
   else if(r[0]==='tor'&&r.length>=12&&fin(r.slice(2,11))&&r[8]>=1&&r[8]<=5&&typeof r[11]==='string'){seen.add(id);let ev=CX.evs.find(e=>e.id===id);
    if(!ev)ev=cxNewTor(r[2],r[3],r[8]|0,clamp(r[7],1,1000),r[10],{id,age:r[6],seed:r[9]|0,dim:r[11]});
    else{if(Math.abs(ev.age-r[6])>.6)ev.age=r[6];ev.dur=clamp(r[7],1,1000);ev.tx=r[2];ev.tz=r[3];}ev.vx=r[4];ev.vz=r[5];ev.hd=r[10];}}
  for(let i=CX.evs.length-1;i>=0;i--)if(!seen.has(CX.evs[i].id)){cxEnd(CX.evs[i]);CX.evs.splice(i,1);}}
 if(Array.isArray(m.d))for(const r of m.d.slice(0,120)){if(!Array.isArray(r)||r.length<5||!fin(r))continue;const ev=CX.evs.find(e=>e.id===r[4]);if(ev&&ev.dim===cxDim()&&BLOCKS[r[3]])cxDebrisFrom(r[0],r[1],r[2],r[3],ev,false);}
}

/* ---------- commands, death messages, advancements ---------- */
function cxLookPoint(min,def){   // where you're looking, kept at least `min` blocks away
 camera.getWorldDirection(_cxF);let hx=_cxF.x,hz=_cxF.z;const hl=Math.hypot(hx,hz)||1;hx/=hl;hz/=hl;
 const t=raycastBlockFar(240),p=player.pos;let x=t?t.x+.5:p.x+hx*def,z=t?t.z+.5:p.z+hz*def;
 const d=Math.hypot(x-p.x,z-p.z);if(d<min){x=p.x+hx*min;z=p.z+hz*min;}return [x,z];
}
function cxCmdBH(a){
 if(CX.evs.some(e=>e.k==='bh'&&e.age<e.dur-1.2)){chatLine('A singularity is already here. /singularity stop makes it collapse.');return true;}
 const dur=clamp(Math.round(+a[0]||150),30,900),[x,z]=cxLookPoint(60,85),y=clamp(surfaceAt(x,z)+46,60,cxDim()==='nether'?100:CH-14);
 cxNewBH(x,y,z,dur);chatLine(`A singularity is forming at ${Math.round(x)}, ${Math.round(y)}, ${Math.round(z)} for ${dur} s. Keep your distance.`);subtitle('Singularity forming',x,y,z);return true;
}
function cxCmdTor(a){
 if(cxDim()!=='overworld'){chatLine('Tornadoes need open sky: summon one in the Overworld.');return true;}
 if(CX.evs.filter(e=>e.k==='tor'&&e.age<e.dur-15).length>=3){chatLine('Three tornadoes is enough. /tornado stop makes them rope out.');return true;}
 let ef=4,i=0;const m=/^(?:ef)?([1-5])$/i.exec(a[0]||'');if(m){ef=+m[1];i=1;}const dur=clamp(Math.round(+a[i]||120),30,900);
 const [x,z]=cxLookPoint(70,90),p=player.pos,hd=Math.atan2(p.z-z,p.x-x)+(Math.random()-.5)*1.2;
 cxNewTor(x,z,ef,dur,hd);if(weather.type!=='thunder'||weather.remaining<dur+30)setWeather('thunder',dur+30);
 chatLine(`An EF${ef} tornado is touching down ${Math.round(Math.hypot(x-p.x,z-p.z))} blocks away. Take shelter!`);subtitle('Tornado siren',x,surfaceAt(x,z),z);return true;
}
{const _cmd=command;command=function(line){
 const args=line.trim().split(/\s+/),cmd=(args[0]||'').toLowerCase();
 if(cmd==='/singularity'||cmd==='/tornado'){const tor=cmd==='/tornado';
  if(net?.role==='client'){chatLine('Only the host can summon '+(tor?'a tornado.':'a singularity.'));return true;}
  if(['stop','end','clear'].includes((args[1]||'').toLowerCase())){let n=0;
   for(const ev of CX.evs)if(ev.k===(tor?'tor':'bh')){const left=tor?15:7;if(ev.age<ev.dur-left){ev.dur=Math.max(ev.age+left,tor?0:9);n++;}}
   chatLine(n?(tor?'The tornado is roping out.':'The singularity is collapsing.'):'There is nothing to stop.');return true;}
  return tor?cxCmdTor(args.slice(1)):cxCmdBH(args.slice(1));}
 if(cmd==='/help'){const r=_cmd(line);chatLine('Cataclysms: /singularity [seconds|stop] · /tornado [1-5] [seconds|stop]');return r;}
 return _cmd(line);};}
COMMANDS.push(['/singularity','[seconds|stop]','Summon a black hole in the sky where you look (host)'],['/tornado','[1-5] [seconds|stop]','Summon an EF1-EF5 tornado where you look (host)']);
{const _dt=deathText;deathText=function(c){return c==='singularity'?'You crossed the event horizon.':c==='tornado'?'The tornado tore you apart.':_dt(c);};}
ADV_EXTRA.push(['Event Horizon','obsidian','Get within 35 blocks of a singularity and live to see it collapse'],['Storm Chaser','leaves','Stay within 22 blocks of a tornado for ten seconds']);

/* =========================================================================
   69. ENDERMEN & ENDER PEARLS
   Tall, neutral wanderers: they turn hostile when you look at their head or
   hit them, then teleport close and strike hard. They pick up and put down
   soft blocks, flee water and rain by teleporting, spawn rarely at night in
   the Overworld and often in the End, and drop ender pearls (throw one to
   teleport; pearl + blaze powder makes an eye of ender). Host-simulated like
   every mob; guests see the model and its anger.
   ========================================================================= */
defItem(1039,'ender_pearl',{label:'Ender Pearl',stack:16});
defItem(1040,'spawn_enderman',{label:'Spawn Enderman',icon:'egg',spawn:'enderman'});
MOB_DEFS.enderman={hp:40,w:.3,h:2.9,speed:1.3,color:[22,18,26],hostile:true,loot:[['ender_pearl',1]]};
const ENDER_EYE=[230,90,255];
MOB_SPECS.enderman={parts:[
 {id:'legL',pivot:[-2,30,0],box:[-1,-30,-1,2,30,2],c:[20,16,24],limb:{phase:0,amp:.45}},
 {id:'legR',pivot:[2,30,0],box:[-1,-30,-1,2,30,2],c:[20,16,24],limb:{phase:Math.PI,amp:.45}},
 {id:'body',pivot:[0,30,0],box:[-4,0,-2,8,12,4],c:[24,20,28]},
 {id:'armL',pivot:[-5,41,0],box:[-1,-30,-1,2,30,2],c:[20,16,24],limb:{phase:Math.PI,amp:.18}},
 {id:'armR',pivot:[5,41,0],box:[-1,-30,-1,2,30,2],c:[20,16,24],limb:{phase:0,amp:.18}},
 {id:'head',pivot:[0,42,0],box:[-4,0,-4,8,8,8],c:[26,22,30],f:{front:(P,w,h)=>{rectP(P,0,4,3,1,ENDER_EYE);rectP(P,5,4,3,1,ENDER_EYE);P(1,4,[255,220,255]);P(6,4,[255,220,255]);}}},
 {id:'jaw',parent:'head',pivot:[0,0,0],box:[-4,-2,-4,8,2,8],c:[22,18,26]},
]};
const ENDER={spawnT:0,carryMat:null,soft:null};
function enderSoft(id){if(!ENDER.soft)ENDER.soft=new Set([B.grass,B.dirt,B.sand,B.gravel,B.mycelium,B.clay,B.pumpkin,B.melon,B.red_mushroom,B.brown_mushroom,B.dandelion,B.poppy,B.cactus,B.tnt,B.grass_taiga,B.red_sand].filter(Boolean));return ENDER.soft.has(id);}
function enderPuff(x,y,z){for(let i=0;i<14;i++)emitParticle(x+(Math.random()-.5)*.8,y+Math.random()*2.6,z+(Math.random()-.5)*.8,(Math.random()-.5)*1.5,(Math.random()-.3)*1.5,(Math.random()-.5)*1.5,TEX.portal??TEX.smoke,.1,.8+Math.random()*.6);}
// teleport to a dry, open, solid-floored spot within r of (cx,cz); returns true on success
function enderTeleport(e,cx,cy,cz,r,minD=0){for(let k=0;k<20;k++){const x=Math.floor(cx+(Math.random()-.5)*2*r),z=Math.floor(cz+(Math.random()-.5)*2*r);if(Math.hypot(x+.5-cx,z+.5-cz)<minD)continue;
  for(let y=Math.min(CH-4,Math.floor(cy)+8);y>Math.max(1,Math.floor(cy)-10);y--){const f=world.getBlock(x,y-1,z);if(f<0)break;
   if(BLOCKS[f]?.solid&&!BLOCKS[f].liquid&&[0,1,2].every(dy=>world.getBlock(x,y+dy,z)===0)){enderPuff(e.pos.x,e.pos.y,e.pos.z);e.pos.set(x+.5,y,z+.5);e.prev.copy(e.pos);e.vel.set(0,0,0);enderPuff(x+.5,y,z+.5);sfx.mob?.('enderman',false,e.pos);return true;}}}return false;}
function playerStaresAt(e){const cam=camera.position,hx=e.pos.x,hy=e.pos.y+2.55,hz=e.pos.z,dx=hx-cam.x,dy=hy-cam.y,dz=hz-cam.z,l=Math.hypot(dx,dy,dz);if(l>64||l<.5)return false;
 camera.getWorldDirection(_rd);return (_rd.x*dx+_rd.y*dy+_rd.z*dz)/l>1-.02/Math.max(1,l*.12)&&clearSight(cam.x,cam.y,cam.z,hx,hy,hz);}
const ENDER_KINDS=new Set(['enderman']);   // the Outer Realm adds its stalkers (71c)
const ENDER_AI={enderman(e,dt,T,dist2){const d=MOB_DEFS[e.kind],p=e.pos;e.tpT=(e.tpT??2)-dt;
 // water and rain hurt: teleport away
 const wet=isWater(world.getBlock(Math.floor(p.x),Math.floor(p.y+.5),Math.floor(p.z)))||weather.type!=='clear'&&weather.strength>.4&&skyVisible(p.x,p.y+3,p.z);
 if(wet){e.wetT=(e.wetT||0)+dt;if(e.wetT>1){e.wetT=0;hurtMob(e,1);enderTeleport(e,p.x,p.y,p.z,16);}return;}
 if(T.pos===player.pos&&T.mode!=='creative'&&!(e.angryT>0)&&entityClock.tick%2===0&&playerStaresAt(e)){e.angryT=30;e.stareT=.9;sfx.mob?.(e.kind,true,e.pos);}
 if(e.stareT>0){e.stareT-=dt;e.vel.x=e.vel.z=0;e.yaw=Math.atan2(T.pos.x-p.x,T.pos.z-p.z);return;}   // freezes and shakes a moment before it comes for you
 if(e.angryT>0&&T.active&&T.mode!=='creative'){const seen=sight(e,T,d);
  if(dist2>36&&e.tpT<=0){e.tpT=2.5+Math.random()*3;enderTeleport(e,T.pos.x,T.pos.y,T.pos.z,5,2.5);return;}
  chase(e,T,3.4);if(melee(e,T,dist2,6)!==false&&e.attackT===1)e.attackT=1.25;if(!seen&&e.tpT<=0&&dist2<64*64){e.tpT=3;enderTeleport(e,T.pos.x,T.pos.y,T.pos.z,6,2.5);}return;}
 // calm: wander, now and then pick up or put down a soft block, and teleport about
 e.aiT=(e.aiT||0)-dt;if(e.aiT<=0){e.aiT=2+Math.random()*3;e.yaw+=(Math.random()-.5)*2.5;e.moving=Math.random()<.6;}
 const sp=e.moving?d.speed*.6:0;e.vel.x=Math.sin(e.yaw)*sp;e.vel.z=Math.cos(e.yaw)*sp;
 if(Math.random()<dt*.012)enderTeleport(e,p.x,p.y,p.z,20);
 if(net.role!=='client'&&Math.random()<dt*.05){const x=Math.floor(p.x+Math.sin(e.yaw)*1.4),z=Math.floor(p.z+Math.cos(e.yaw)*1.4),y=Math.floor(p.y);
  if(!e.carry){for(const yy of [y-1,y]){const id=world.getBlock(x,yy,z);if(id>0&&enderSoft(id)&&world.getBlock(x,yy+1,z)===0){world.setBlock(x,yy,z,0);e.carry=id===B.grass||id===B.grass_taiga?B.grass:id;break;}}}
  else if(Math.random()<.4){for(const yy of [y,y+1]){if(world.getBlock(x,yy,z)===0&&BLOCKS[world.getBlock(x,yy-1,z)]?.solid){world.setBlock(x,yy,z,e.carry);e.carry=0;break;}}}}
}};
{const _th=tickHostile;tickHostile=function(e,dt,dist){const ai=ENDER_AI[e.kind];if(!ai)return _th(e,dt,dist);
 const T=hostileTarget(e.pos);e.attackT=Math.max(0,(e.attackT||0)-dt);e.angryT=Math.max(0,(e.angryT||0)-dt);ai(e,dt,T,e.pos.distanceToSquared(T.pos));applyKnock(e,dt);};}
// hit one and it's angry (and may blink away first)
{const _hm=hurtMob;hurtMob=function(e,n,...a){const r=_hm(e,n,...a);if(ENDER_KINDS.has(e?.kind)&&!e.dead&&net.role!=='client'){e.angryT=30;if(Math.random()<.35)enderTeleport(e,e.pos.x,e.pos.y,e.pos.z,8);}return r;};}
// pose: arms forward while carrying; the head shakes and the jaw drops when angry; the carried block in its hands
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);for(const e of entities){if(!ENDER_KINDS.has(e.kind)||e.dead)continue;const n=e.model.nodes,ang=e.angryT>0||e.stareT>0;
  if(e.carry){n.armL.rotation.x=n.armR.rotation.x=-.55;}
  n.jaw.position.y=ang?-.12:0;if(ang)n.head.rotation.z=Math.sin(performance.now()*.06)*.06;else n.head.rotation.z=0;
  if((e.carry||0)!==(e.carryShown||0)){if(e.carryMesh){e.model.g.remove(e.carryMesh);e.carryMesh=null;}if(e.carry&&BLOCKS[e.carry]){if(!ENDER.carryMat)ENDER.carryMat=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,alphaTest:.5});
    const m=new THREE.Mesh(heldMeshFor(e.carry).mesh.geometry,ENDER.carryMat);m.scale.setScalar(.5);m.position.set(0,1.62,.42);e.model.g.add(m);e.carryMesh=m;}e.carryShown=e.carry||0;}
  if(e.carryMesh)e.carryMesh.material.color.copy(e.model.mat.color);}};}
// spawning: rare at night in the Overworld (dark spots only), common in the End on end stone
{const _ths=tickHostileSpawns;tickHostileSpawns=function(dt){_ths(dt);if(net.role==='client'||CONFIG.difficulty==='peaceful')return;
 ENDER.spawnT-=dt;if(ENDER.spawnT>0)return;const dim=world.dimension||'overworld';ENDER.spawnT=dim==='end'?2:5;
 const n=entities.filter(e=>e.kind==='enderman').length;if(entities.length>=ENTITY_LIMIT-2)return;const pp=netSpawnCenter();
 if(dim==='end'){if(n<8&&Math.random()<.55)spawnNear('enderman',pp,18,44,1);}
 else if(dim==='overworld'&&isNightTime()&&n<3&&Math.random()<.12){for(let k=0;k<6;k++){const a=Math.random()*6.283,r=24+Math.random()*24,x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r),c=world.get(x>>4,z>>4);if(!c?.meshed)continue;
   const y=gen.heightAt(x,z)+1;if(y<2||y>=CH-4||[0,1,2].some(dy=>world.getBlock(x,y+dy,z)!==0)||!isSolidAt(x,y-1,z)||!hostileSpawnDark(x,y,z))continue;spawnMob('enderman',x+.5,y,z+.5);break;}}};}
// ender pearls: throw to teleport where it lands (2 damage on landing, like a hard fall)
function throwPearl(){camera.getWorldDirection(_rd);const e=spawnArrow(camera.position.x+_rd.x*.4,camera.position.y+_rd.y*.4,camera.position.z+_rd.z*.4,_rd.x*16,_rd.y*16+1.5,_rd.z*16,'pearl');if(!e)return false;
 if(!ENDER.pearlMat){const t=new THREE.CanvasTexture(TILE_CANVAS.item_ender_pearl);t.magFilter=t.minFilter=THREE.NearestFilter;ENDER.pearlMat=new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.5});}
 e.mesh.geometry=new THREE.PlaneGeometry(.3,.3);e.mesh.material=ENDER.pearlMat;if(player.mode!=='creative')inv.consumeHeld();sfx.shoot?.();return true;}
function pearlImpact(e){const p=e.pos;let x=p.x-e.vel.x*.02,y=p.y,z=p.z-e.vel.z*.02;for(let k=0;k<4&&isSolidAt(Math.floor(x),Math.floor(y),Math.floor(z));k++)y+=1;
 enderPuff(player.pos.x,player.pos.y,player.pos.z);player.pos.set(x,y,z);player.vel.set(0,0,0);player.fallStart=null;enderPuff(x,y,z);if(player.mode==='survival')damage(2,'fall');}
{const _li=livingInteract;livingInteract=function(){if(inv.heldId()===B.ender_pearl)return throwPearl();return _li();};}
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);for(const pr of projectiles)if(pr.owner==='pearl'&&pr.mesh)pr.mesh.quaternion.copy(camera.quaternion);};}
function buildEndermanTextures(){
 artTile('item_ender_pearl',T=>{T.ell(8,8.5,5,5,(x,y,dx,dy)=>{const r=dx*dx+dy*dy;return r<.18?[18,60,52]:dx<-.3&&dy<-.3?[150,250,220]:r>.7?[20,96,80]:[42,150,124];});T.S(6,6,[230,255,245]);T.S(9,10,[16,50,44]);T.S(10,9,[16,50,44]);});
 artTile('item_egg_enderman',T=>IC.egg(T,[22,18,26],[200,80,240],mulberry32(hashStr('enderman'))));ITEMS[B.spawn_enderman].icon='egg_enderman';
 shapeless([B.ender_pearl,B.blaze_powder],B.eye_of_ender);
 CREATIVE_TABS[3].items.push(B.ender_pearl,B.spawn_enderman);
}
/* =========================================================================
   70. POTION EXPANSION
   Ten original potions, brewed from an Awkward Potion like the classics,
   each with its own colour, icon, duration and a gameplay-changing effect:
   Topsy-Turvy (gravity flips), Blinking (Space in mid-air blinks you ahead),
   Springheel (you bounce instead of taking fall damage), Ghoststep (walk
   through thin walls), Lodestone (pulls items and XP to you), Chronoshell
   (a bubble that slows mobs and missiles around you), Skyhop (double jump
   and slow fall), Ember Trail (you leave fire and can't burn), Stoneskin
   (60% less damage, slower) and Echo Sight (see mobs through walls).
   The brewing stand gains a Brewing Guide panel listing every recipe.
   Effects are on the drinking player; Chronoshell and Ember Trail act on the
   world only on the host (guests' mobs and fire are the host's).
   ========================================================================= */
const POTX=[   // id, name, label, effect, seconds, colour, ingredient, what it does
 [1041,'topsy_potion','Potion of Topsy-Turvy','topsy',15,[255,140,40],'amethyst_shard','Gravity flips: you fall up and walk on ceilings. Space pushes off. Mind the ending!'],
 [1042,'blink_potion','Potion of Blinking','blink',45,[80,230,210],'ender_pearl','Press Space in mid-air to blink 8 blocks where you look.'],
 [1043,'springheel_potion','Potion of Springheel','springheel',60,[140,235,70],'slime_ball','Landing bounces you back up instead of hurting. Sneak to stop.'],
 [1044,'ghoststep_potion','Potion of Ghoststep','ghoststep',20,[205,215,240],'ink_sac','Walk into a wall up to 2 blocks thick to pass through it.'],
 [1045,'lodestone_potion','Potion of Lodestone','lodestone',90,[215,60,70],'iron_ingot','Dropped items and XP within 12 blocks fly to you.'],
 [1046,'chronoshell_potion','Potion of Chronoshell','chronoshell',20,[240,220,120],'clock','A bubble of slow time: nearby mobs and missiles crawl.'],
 [1047,'skyhop_potion','Potion of Skyhop','skyhop',60,[150,200,255],'feather','Jump again in mid-air, and drift down softly.'],
 [1048,'embertrail_potion','Potion of Ember Trail','embertrail',30,[255,90,20],'fire_charge','Fire springs up where you walk; flames can\'t hurt you.'],
 [1049,'stoneskin_potion','Potion of Stoneskin','stoneskin',60,[128,116,104],'obsidian','Take 60% less damage, but move slower.'],
 [1050,'echosight_potion','Potion of Echo Sight','echosight',45,[180,120,255],'glow_berries','See every creature nearby through walls.']];
for(const [id,name,label,effect,dur,col,,desc] of POTX)defItem(id,name,{label,icon:name,effect,dur,stack:1,bottle:true,desc:()=>desc});
for(const [,,,effect,,col] of POTX)POTION_COL[effect]='rgb('+col.join(',')+')';
const PFX={bubble:null,blinkT:0,airJumps:0,trailT:0,wasGround:true,phaseT:0,lastVy:0,echo:false};
// ---- drinking: per-potion duration and a one-line explanation the first few times
{const _dp=drinkPotion;drinkPotion=function(id){const it=ITEMS[id];const r=_dp(id);if(r&&it?.dur){player.effects[it.effect]=it.dur;const n=(PFX.told=PFX.told||{});if((n[it.effect]=(n[it.effect]||0)+1)<=2)toast(it.label.replace('Potion of ','')+': '+it.desc());}return r;};}
// ---- player-side effects, around the movement step
{const _up=updatePlayer;updatePlayer=function(dt){const p=player,E=p.effects||{},air=!p.onGround&&!p.flying&&!p.inWater&&!p.swimming;
 const flip=E.topsy>0&&!p.flying&&!p.inWater&&p.mode!=='spectator';
 if(flip){p.vel.y+=56*dt;p.fallStart=null;}                                     // net gravity points up
 if(E.springheel>0||E.skyhop>0)PFX.lastVy=p.vel.y;
 if(E.skyhop>0&&air&&!p.sneaking&&p.vel.y<-4){p.vel.y=-4;p.fallStart=p.pos.y;}  // soft drift down
 if(E.springheel>0&&!p.sneaking)p.fallStart=p.pos.y;                             // bouncing never hurts
 const y0=p.pos.y;const r=_up(dt);
 if(flip){p.vel.y=Math.min(p.vel.y,18);if(p.pos.y>CH+24){p.pos.y=CH+24;p.vel.y=0;}
  const ceil=isSolidAt(Math.floor(p.pos.x),Math.floor(p.pos.y+PH+.06),Math.floor(p.pos.z));if(ceil&&p.vel.y>=0){p.vel.y=0;if(keys.has('Space'))p.vel.y=-8;}}
 if(PFX.flip&&!flip&&!p.onGround){p.effects.skyhop=Math.max(p.effects.skyhop||0,6);}PFX.flip=flip;   // the world turns right way up: a few seconds of soft fall
 if(E.springheel>0&&!p.sneaking&&p.onGround&&PFX.lastVy<-7){p.vel.y=Math.min(17,-PFX.lastVy*.82);p.onGround=false;sfx.pop?.();}
 if(p.onGround)PFX.airJumps=0;
 // ghoststep: pushing into a wall up to 2 thick steps you through it
 if(E.ghoststep>0&&p.onGround&&keys.has('KeyW')&&Math.hypot(p.vel.x,p.vel.z)<.6){PFX.phaseT+=dt;if(PFX.phaseT>.3){PFX.phaseT=0;const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),ax=Math.abs(fx)>Math.abs(fz)?Math.sign(fx):0,az=ax?0:Math.sign(fz);
   const bx=Math.floor(p.pos.x),by=Math.floor(p.pos.y),bz=Math.floor(p.pos.z);
   for(let k=2;k<=3;k++){const x=bx+ax*k,z=bz+az*k,w=world.getBlock(bx+ax,by,bz+az);if(w===B.bedrock)break;if(world.getBlock(x,by,z)===0&&world.getBlock(x,by+1,z)===0&&isSolidAt(x,by-1,z)){for(let i=0;i<10;i++)emitParticle(p.pos.x,p.pos.y+1,p.pos.z,(Math.random()-.5),Math.random(),(Math.random()-.5),TEX.smoke,.1,.6);p.pos.set(x+.5,by,z+.5);sfx.pop?.();break;}}}}else PFX.phaseT=0;
 // ember trail: fire where you walked (host only), and a little cinder spray
 if(E.embertrail>0&&p.onGround&&net.role!=='client'){PFX.trailT-=dt;if(PFX.trailT<=0&&Math.hypot(p.vel.x,p.vel.z)>1){PFX.trailT=.22;const bx=Math.floor(p.pos.x-p.vel.x*.12),by=Math.floor(p.pos.y),bz=Math.floor(p.pos.z-p.vel.z*.12);if(world.getBlock(bx,by,bz)===0&&isSolidAt(bx,by-1,bz))igniteAt(bx,by,bz);}}
 // lodestone: draw items and XP in
 if(E.lodestone>0){for(const it of itemEntities){const d=it.pos.distanceTo(p.pos);if(d<12&&d>.6){const k=Math.min(1,dt*3);it.vel.x+=((p.pos.x-it.pos.x)/d*7-it.vel.x)*k;it.vel.z+=((p.pos.z-it.pos.z)/d*7-it.vel.z)*k;it.vel.y+=((p.pos.y+.8-it.pos.y)/d*7-it.vel.y)*k;it.delay=0;}}
  for(const o of xpOrbs){const d=o.pos.distanceTo(p.pos);if(d<12&&d>.4){o.vel.addScaledVector(_hv.set(p.pos.x-o.pos.x,p.pos.y+.8-o.pos.y,p.pos.z-o.pos.z).normalize(),dt*30);}}}
 return r;};}
// Space in mid-air: Skyhop jumps again (once per airtime), Blinking teleports along your view
document.addEventListener('keydown',e=>{if(e.code!=='Space'||e.repeat||gameState!=='playing')return;const p=player,E=p.effects||{};if(p.onGround||p.flying||p.inWater||p.swimming)return;
 if(E.skyhop>0&&PFX.airJumps<1){PFX.airJumps++;p.vel.y=8.6;p.fallStart=p.pos.y;for(let i=0;i<8;i++)emitParticle(p.pos.x,p.pos.y,p.pos.z,(Math.random()-.5)*2,-1,(Math.random()-.5)*2,TEX.smoke,.2,.5);return;}
 if(E.blink>0&&performance.now()-PFX.blinkT>900){PFX.blinkT=performance.now();camera.getWorldDirection(_rd);const s=p.pos.clone();let best=null;
  for(let t=1;t<=8;t+=.5){const x=s.x+_rd.x*t,y=s.y+_rd.y*t,z=s.z+_rd.z*t;const bx=Math.floor(x),by=Math.floor(y),bz=Math.floor(z);if(isSolidAt(bx,by,bz)||isSolidAt(bx,by+1,bz))break;best=[x,y,z];}
  if(best){for(let i=0;i<12;i++)emitParticle(s.x,s.y+1,s.z,(Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2,TEX.portal??TEX.smoke,.1,.6);p.pos.set(...best);p.vel.set(0,Math.max(p.vel.y,0),0);p.fallStart=p.pos.y;sfx.pop?.();}}},true);
// stoneskin and ember trail on incoming damage
{const _dmg=damage;damage=function(n,cause){const E=player.effects||{};if(cause==='fire'&&E.embertrail>0)return;if(E.stoneskin>0&&cause!=='void'&&cause!=='starve'&&cause!=='drown')n*=.4;return _dmg(n,cause);};}
// chronoshell: mobs and missiles within 9 blocks run at quarter speed (host simulates mobs)
const chronoNear=v=>player.effects?.chronoshell>0&&v.distanceToSquared(player.pos)<81;
{const _mp=mobPhysics;mobPhysics=function(e,dt){return _mp(e,chronoNear(e.pos)?dt*.25:dt);};}
{const _th=tickHostile;tickHostile=function(e,dt,dist){return _th(e,chronoNear(e.pos)?dt*.25:dt,dist);};}
{const _tp=tickProjectiles;tickProjectiles=function(dt){for(const pr of projectiles){const inn=chronoNear(pr.pos);if(inn&&!pr.slowed){pr.vel.multiplyScalar(.3);pr.slowed=true;}else if(!inn&&pr.slowed){pr.vel.multiplyScalar(1/.3);pr.slowed=false;}}return _tp(dt);};}
// visuals: the time bubble, and creatures drawn through walls with Echo Sight
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);const E=player.effects||{};
 if(E.chronoshell>0){if(!PFX.bubble){PFX.bubble=new THREE.Mesh(new THREE.SphereGeometry(9,32,16),new THREE.ShaderMaterial({uniforms:{uTime:U.uTime},transparent:true,depthWrite:false,side:THREE.DoubleSide,
   vertexShader:'varying vec3 vN,vV;void main(){vec4 w=modelMatrix*vec4(position,1.0);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:'uniform float uTime;varying vec3 vN,vV;void main(){float f=pow(1.0-abs(dot(vN,vV)),3.0);float r=0.5+0.5*sin(uTime*2.0+vN.y*12.0);gl_FragColor=vec4(vec3(1.0,0.86,0.45)*(0.6+0.4*r),f*0.55+0.03);}'}));scene.add(PFX.bubble);}
  PFX.bubble.visible=true;PFX.bubble.position.copy(player.pos);PFX.bubble.position.y+=1;}else if(PFX.bubble)PFX.bubble.visible=false;
 const echo=E.echosight>0;for(const e of entities){const m=e.model;if(!m)continue;const on=echo&&e.pos.distanceToSquared(player.pos)<48*48;if(!!m.echo!==on){m.echo=on;for(const part of m.parts){part.material.depthTest=!on;part.renderOrder=on?20:0;}}}
};}
// HUD icons for every potion effect
{const _tm=tickMagic;tickMagic=function(dt){_tm(dt);if(entityClock.tick%20!==0)return;const imgs=effectHud.querySelectorAll('img'),keys2=Object.keys(player.effects||{});
 imgs.forEach((im,i)=>{const it=Object.values(ITEMS).find(d=>d.effect===keys2[i]&&d.bottle);if(it)im.src=iconURL(it.id);});};}
// icons and recipes
function buildPotionTextures(){
 for(const [id,name,,,,col] of POTX)artTile('item_'+name,T=>{const c=col,lt=c.map(v=>Math.min(255,v+70)),dk=c.map(v=>v*.6);
  T.rows(['.....kk.....','....kKKk....','.....gg.....','.....gg.....','....gccg....','...gcccwg...','..gcccccwg..','..gccccccg..','..gdcccccg..','..gddccccg..','...gddddg...','....gggg....'],{k:[110,76,40],K:[160,116,64],g:[196,220,232],c,w:lt,d:dk},2,2);});
 const brew=(input,ingredient,out)=>{if(B[ingredient]!==undefined)BREW[input+':'+B[ingredient]]={ingredient:B[ingredient],out};};
 for(const [id,name,,,,,ing] of POTX)brew(B.awkward_potion,ing,id);
 CREATIVE_TABS[3].items.push(...POTX.map(p=>p[0]));
}
// the Brewing Guide: every brewing recipe beside the stand
{const _bg=buildGui;buildGui=function(){_bg();if(guiOpen!=='brewing')return;const panel=$('gui').querySelector('.panel');if(!panel)return;
 const book=el('div','panel',{position:'absolute',left:g(182),top:0,width:g(140),height:g(178)},panel.parentElement||panel);label(book,10,7,'Brewing Guide');
 const rows=Object.values(BREW).filter(r=>r.out!==B.awkward_potion);label(book,10,19,'Water + Nether Wart = Awkward').style.fontSize=g(7);
 rows.forEach((r,i)=>{const x=5+(i%2)*67,y=31+((i/2)|0)*14.5,row=el('div',null,{position:'absolute',left:g(x),top:g(y),width:g(66),height:g(13),display:'flex',alignItems:'center',gap:g(2),fontSize:g(6.5),color:'#303030',whiteSpace:'nowrap',overflow:'hidden'},book);
  row.innerHTML=`<img src="${iconURL(r.ingredient)}" style="width:${g(11)};height:${g(11)}">→<img src="${iconURL(r.out)}" style="width:${g(11)};height:${g(11)}"><span>${itemLabel(r.out).replace('Potion of ','')}</span>`;
  row.onmousemove=ev=>{ev.stopPropagation();showTip(ev,itemLabel(r.out),itemLabel(r.ingredient)+' into an Awkward Potion'+(ITEMS[r.out]?.desc?' · '+ITEMS[r.out].desc():''));};});};}
/* =========================================================================
   71. THE OUTER REALM
   When the Starwing falls, a gateway arch rises on the End's ring, away from the exit portal (the host
   builds it with world.setBlock, so it syncs; its record is world.realm.gate, saved in meta v22 and sent
   to guests as 'rl' / 'realm'). Walking into the arch's opening travels to the 'outerend' dimension
   (makeRealmGen in js/worldgen.js): a floating continent of four huge biomes round the Heart Arena. The
   realm's own return gate stands just behind the arrival point. realmSkyFrame (called from updateSky)
   blends sky colour, fog and drifting motes by the biome under the player.
   ========================================================================= */
function normRealm(r){r=r&&typeof r==='object'&&!Array.isArray(r)?r:{};const g=r.gate,d=r.dragon||{};
 return {gate:g&&[g.x,g.y,g.z].every(Number.isInteger)?{x:g.x,y:g.y,z:g.z}:null,dragon:{defeated:!!d.defeated,active:!!d.active,hp:Number.isFinite(d.hp)?Math.max(0,d.hp):0},reward:!!r.reward,visited:!!r.visited,
  pity:Array.isArray(r.pity)&&r.pity.length===4?r.pity.map(v=>Math.max(0,Math.min(15,v|0))):[0,0,0,0]};}
const REALM_MAP=['#dcd9a5','#c4a6e6','#2a8c84','#4a3e40','#e6eef6'];   // hub, then the four biomes
const REALM_NAMES=['Prism Barrens','Glowcap Jungle','Ashen Rift','Rimeglass Expanse'];
// per biome (hub last): sky horizon and zenith, fog start and end as fractions of the view distance, mote colour and drift
const REALM_SKY=[
 {hor:[.34,.22,.44],top:[.07,.03,.13],fog:[.18,.9],mote:[.95,.78,1],vy:.25,size:.13},
 {hor:[.05,.25,.25],top:[.01,.05,.07],fog:[.1,.75],mote:[.45,1,.86],vy:.12,size:.15},
 {hor:[.3,.11,.07],top:[.07,.02,.03],fog:[.06,.68],mote:[1,.5,.22],vy:.7,size:.11},
 {hor:[.46,.56,.64],top:[.09,.13,.22],fog:[.12,.8],mote:[1,1,1],vy:-.9,size:.14},
 {hor:[.16,.2,.28],top:[.04,.035,.1],fog:[.3,.95],mote:[.66,1,.94],vy:.35,size:.15}];
const REALM={key:'',group:null,cool:0,mustLeave:false,returning:false,time:0,b:4,atmo:null,motes:null,cells:null};
function realmGateCells(){return REALM.cells||(REALM.cells=(WORLDGEN.realmGatewayCellsV2||WORLDGEN.realmGatewayCells).call(WORLDGEN,B));}
// the arch's opening: a vertical star-field (the End portal shader turned on its side and shifted violet)
const realmGateMat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime},side:THREE.DoubleSide,vertexShader:endPortalMat.vertexShader,
 fragmentShader:endPortalMat.fragmentShader.replace('max(abs(V.y),0.12)','max(abs(V.z),0.12)').replace('V.xz/vy','V.xy/vy').replace(/vW\.xz/g,'vW.xy').replace('gl_FragColor=vec4(col,1.0);','gl_FragColor=vec4(col*vec3(1.15,.8,1.3)+vec3(.03,.0,.06)*(0.6+0.4*sin(uTime*1.3+vW.y)),1.0);')});
function realmGateSpot(){return (world.dimension||'overworld')==='end'?world.realm?.gate:world.dimension==='outerend'&&gen?.gate?gen.gate:null;}
function realmGateMeshes(){
 const g=realmGateSpot(),key=g?(world.dimension+':'+g.x+','+g.y+','+g.z):'';if(key===REALM.key)return;REALM.key=key;
 if(!REALM.group){REALM.group=new THREE.Group();scene.add(REALM.group);}
 while(REALM.group.children.length){const m=REALM.group.children.pop();m.geometry.dispose();}
 if(!g)return;const m=new THREE.Mesh(new THREE.PlaneGeometry(5,7),realmGateMat);m.position.set(g.x+.5,g.y+4.5,g.z+.5);REALM.group.add(m);
}
// Pick and build the End gateway: on the ring, due north of the exit portal, facing the island centre
function realmPlaceGate(){
 if(net.role==='client'||world.dimension!=='end'||!world.endBoss?.defeated||world.realm.gate||!gen?.heightAt)return;
 let site=null;
 for(let z=-48;z<=-16&&!site;z++){let ok=true,top=0;for(let dz=-2;dz<=2&&ok;dz++)for(let dx=-4;dx<=4;dx++){const h=gen.heightAt(dx,z+dz);if(!h&&dx===0&&dz===0)ok=false;top=Math.max(top,h);}
  if(ok&&top>30)site={x:0,z,y:top};}
 if(!site)site={x:0,z:-40,y:Math.max(50,gen.heightAt(0,0))};
 for(const [dx,dz] of [[-5,-3],[5,-3],[-5,3],[5,3]])if(!world.get(Math.floor((site.x+dx)/16),Math.floor((site.z+dz)/16)))return;   // wait for the chunks
 portalState.editing=true;
 for(let dz=-2;dz<=2;dz++)for(let dx=-4;dx<=4;dx++){for(let y=site.y-1;y>site.y-7;y--){const id=world.getBlock(site.x+dx,y,site.z+dz);if(id>0&&BLOCKS[id]?.solid)break;world.setBlock(site.x+dx,y,site.z+dz,B.end_stone);}
  for(let y=site.y+1;y<=site.y+11;y++)if(world.getBlock(site.x+dx,y,site.z+dz)>0)world.setBlock(site.x+dx,y,site.z+dz,0);}
 for(const [dx,dy,dz,id] of realmGateCells())if(world.getBlock(site.x+dx,site.y+dy,site.z+dz)!==id)world.setBlock(site.x+dx,site.y+dy,site.z+dz,id);
 portalState.editing=false;
 world.realm.gate={x:site.x,y:site.y,z:site.z};REALM.key='';sfx.explode();
 toast('A gateway has risen on the rim of the island. Something lies beyond…');if(net.role==='host')netBroadcast({t:'realm',r:world.realm});saveWorld();
}
function realmTravel(dt){
 REALM.cool=Math.max(0,REALM.cool-dt);const g=realmGateSpot();if(!g||gameState!=='playing'){REALM.time=0;return;}
 const p=player.pos,inside=Math.abs(p.x-(g.x+.5))<2.4&&p.y>g.y+.6&&p.y<g.y+8&&Math.abs(p.z-(g.z+.5))<.6;
 if(!inside){REALM.mustLeave=false;REALM.time=0;return;}
 if(REALM.mustLeave||REALM.cool>0)return;REALM.time+=dt;
 if(REALM.time<(player.mode==='creative'?.1:.6))return;REALM.time=0;REALM.mustLeave=true;REALM.cool=3;
 if(net.role==='client'){toast('Only the host can lead everyone through the gateway');return;}
 if(world.dimension==='end'){toast('Crossing into the Outer Realm…');switchDimension('outerend',null,'realm');}
 else{toast('Returning to the End…');REALM.returning=true;if(!switchDimension('end',null,'realm'))REALM.returning=false;}
}
function settleRealmSpawn(){const a=gen.arrival||{x:.5,y:61,z:34.5};player.pos.set(a.x,a.y+.001,a.z);player.vel.set(0,0,0);player.yaw=0;player.pitch=0;player.fallStart=null;spawnPending=false;REALM.mustLeave=true;REALM.cool=2;
 if(!world.realm.visited){world.realm.visited=true;setTimeout(()=>toast('The Outer Realm. Four lands surround the Heart Arena; each keeps a heart.'),800);}
 awardAdvancement('Beyond the Rim',B.realm_pedestal);}
{const _se=settleEndSpawn;settleEndSpawn=function(){const g=world.realm?.gate;
  if(REALM.returning&&g){REALM.returning=false;player.pos.set(g.x+.5,g.y+1.001,g.z+3.5);player.vel.set(0,0,0);player.yaw=Math.PI;player.pitch=0;player.fallStart=null;spawnPending=false;REALM.mustLeave=true;REALM.cool=2;return;}
  REALM.returning=false;return _se();};}
{const _te=tickEndPortals;tickEndPortals=function(dt){_te(dt);if(world.dimension==='end'&&world.endBoss?.defeated&&!world.realm.gate){REALM.placeT=(REALM.placeT||0)-dt;if(REALM.placeT<=0){REALM.placeT=1;realmPlaceGate();}}
  realmGateMeshes();realmTravel(dt);};}
// the realm's sky: the End dome re-tinted per biome, thicker biome fog, and a cloud of motes (petals of light,
// spores, embers or snow) that follows the camera
function realmSkyFrame(dt,camPos){
 if(sky.endFx)sky.endFx.visible=false;if(sky.endMotes)sky.endMotes.pts.visible=false;
 const x=Math.floor(camPos.x),z=Math.floor(camPos.z),b0=gen?.biomeAt?gen.biomeAt(x,z):-1,b=b0<0?4:b0,S=REALM_SKY[b];
 const A=REALM.atmo||(REALM.atmo={hor:[...REALM_SKY[4].hor],top:[...REALM_SKY[4].top],fog:[...REALM_SKY[4].fog],mote:[...REALM_SKY[4].mote]}),k=Math.min(1,dt*.8);
 for(const key of ['hor','top','fog','mote'])for(let i=0;i<A[key].length;i++)A[key][i]+=(S[key][i]-A[key][i])*k;
 sky.domeU.uTop.value.setRGB(...A.top);sky.domeU.uHor.value.setRGB(...A.hor);U.uFogColor.value.setRGB(...A.hor);
 const R=CONFIG.renderDistance*16;if(!player.eyeInWater)U.uFog.value.set(R*A.fog[0],R*A.fog[1]);
 U.uSkyTint.value.setRGB(.8+A.hor[0]*.5,.8+A.hor[1]*.5,.85+A.hor[2]*.4);
 if(REALM.b!==b){const was=REALM.b;REALM.b=b;if(b<4&&was!==b&&gameState==='playing')toast(REALM_NAMES[b]);}
 if(!REALM.motes){const M=260,pos=new Float32Array(M*3),seed=[];for(let i=0;i<M;i++)seed.push([Math.random()*48,Math.random()*30,Math.random()*48,.5+Math.random()]);
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffffff,size:.14,sizeAttenuation:true,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);REALM.motes={pts,seed,t:0};}
 const m=REALM.motes;m.t+=dt;m.pts.visible=CONFIG.reduceMotion!==true;m.pts.material.color.setRGB(...A.mote);m.pts.material.size=S.size;m.pts.material.blending=b===3?THREE.NormalBlending:THREE.AdditiveBlending;
 const a=m.pts.geometry.attributes.position,w=(v,c,span)=>((v-c)%span+span*1.5)%span-span/2;
 for(let i=0;i<m.seed.length;i++){const s=m.seed[i];a.setXYZ(i,camPos.x+w(s[0]+Math.sin(m.t*.3+i)*1.2+(b===3?m.t*1.5:0),camPos.x,48),camPos.y+w(s[1]+m.t*S.vy*s[3],camPos.y,30),camPos.z+w(s[2]+Math.cos(m.t*.25+i)*1.2,camPos.z,48));}
 a.needsUpdate=true;
}
{const _us=updateSky;updateSky=function(dt,camPos){_us(dt,camPos);if(world.dimension!=='outerend'&&REALM.motes)REALM.motes.pts.visible=false;};}
ADV_EXTRA.push(['Beyond the Rim','realm_pedestal','Step through the gateway into the Outer Realm']);

/* ---- 71b. Realm creatures: one useful animal and one hunter per biome ----
   Prism Barrens: the prismoth (a crystal moth; brush it bare-handed for prism dust) and the shardling
   (a crystal crawler that spits shards). Glowcap Jungle: the mossback (feed it glowcap sprouts to tame,
   saddle and ride it) and the sporeling (a puffball that bursts into choking spores). Ashen Rift: the
   cinder beetle (drops ember chitin, a fuel that burns four times longer than coal) and the ashwraith (a
   flying wraith that throws fire). Rimeglass Expanse: the frostkit (tame it with raw fish; it follows and
   fights for you) and the rimewalker (an ice golem whose blows chill you). Passive AI hangs off
   petAndGuardianAI, hostile AI off tickHostile (REALM_AI), spawning off tickHostileSpawns (host only). */
defItem(1051,'prism_dust',{label:'Prism Dust'});
defItem(1052,'ember_chitin',{label:'Ember Chitin'});
defItem(1053,'realm_compass',{label:'Realm Compass',stack:1});
const REALM_MOBS=['prismoth','mossback','cinder_beetle','frostkit','shardling','sporeling','ashwraith','rimewalker'];
REALM_MOBS.forEach((k,i)=>defItem(1059+i,'spawn_'+k,{label:'Spawn '+k.replaceAll('_',' '),icon:'egg',spawn:k}));
Object.assign(MOB_DEFS,{
 prismoth:{hp:8,w:.4,h:.8,speed:1.5,color:[200,170,240],flying:true,hover:true,loot:[['prism_dust',2]],realm:0},
 mossback:{hp:40,w:.85,h:1.7,speed:1,color:[60,110,80],food:'glowcap_sprout',loot:[['leather',3]],realm:1},
 cinder_beetle:{hp:14,w:.55,h:.7,speed:.9,color:[60,40,36],fireImmune:true,food:'emberbloom',loot:[['ember_chitin',2]],realm:2},
 frostkit:{hp:14,w:.32,h:.75,speed:1.9,color:[220,236,250],food:'raw_fish',loot:[],realm:3},
 shardling:{hp:18,w:.5,h:1,speed:1.9,color:[180,120,230],hostile:true,loot:[['prism_dust',1]],realm:0},
 sporeling:{hp:16,w:.45,h:1.2,speed:1.5,color:[40,170,160],hostile:true,loot:[['glowcap_sprout',2]],realm:1},
 ashwraith:{hp:24,w:.45,h:2,speed:1.6,color:[40,32,34],hostile:true,flying:true,hover:true,fireImmune:true,loot:[['ember_chitin',1],['blaze_powder',1]],realm:2},
 rimewalker:{hp:50,w:.7,h:2.6,speed:1.1,color:[170,210,236],hostile:true,loot:[['blue_ice',2],['packed_ice',2]],realm:3}});
RIDE_SEAT.mossback=1.45;
// ---- models ----
const RM={lil:[196,160,236],lil2:[150,110,200],crys:[236,214,255],moss:[58,104,70],moss2:[44,84,58],glow:[90,240,220],chit:[46,32,30],ember:[255,120,40],snow:[232,240,250],ice:[170,210,236],ice2:[120,170,210]};
const rmSpots=(c,n=6,s=1)=>(P,w,h,R)=>{for(let i=0;i<w*h/n;i++){const x=R()*w|0,y=R()*h|0;rectP(P,x,y,s,s,c);}};
const rmFacets=(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=((x+y*2)%5===0)||((x*2-y+20)%7===0);P(x,y,f?RM.crys:vary(((x>>1)+(y>>1))&1?RM.lil:[214,180,246],R,12));}};
const rmEyes=(c,y=1,gap=2)=>(P,w)=>{const x0=Math.floor(w/2)-gap;rectP(P,x0-1,y,2,1,c);rectP(P,w-x0-1,y,2,1,c);};
Object.assign(MOB_SPECS,{
 prismoth:{scale:1.5,parts:[
  {id:'body',pivot:[0,9,0],box:[-1.5,-1.5,-4,3,3,7],c:[110,80,150],f:{top:(P,w,h)=>{for(let y=0;y<h;y+=2)rectP(P,0,y,w,1,[160,120,210]);}}},
  {id:'head',parent:'body',pivot:[0,.5,3],box:[-1.5,-1.5,0,3,3,2.5],c:[90,64,128],f:{front:(P,w)=>{P(0,1,[220,250,255]);P(w-1,1,[220,250,255]);}}},
  {id:'antL',parent:'head',pivot:[-1,1.5,2],rot:[-.6,0,-.3],box:[-.25,0,-.25,.5,4,.5],c:RM.crys},
  {id:'antR',parent:'head',pivot:[1,1.5,2],rot:[-.6,0,.3],box:[-.25,0,-.25,.5,4,.5],c:RM.crys},
  {id:'wingR',parent:'body',pivot:[1.5,1,1],box:[0,-.2,-5,9,.4,8],c:RM.lil,f:{top:rmFacets,bottom:rmFacets},limb:{axis:'z',amp:.7,idle:true}},
  {id:'wingL',parent:'body',pivot:[-1.5,1,1],box:[-9,-.2,-5,9,.4,8],c:RM.lil,f:{top:rmFacets,bottom:rmFacets},limb:{axis:'z',amp:-.7,idle:true}},
  {id:'hindR',parent:'body',pivot:[1.5,.5,-2],box:[0,-.2,-5,6,.4,5],c:RM.lil2,f:{top:rmFacets},limb:{axis:'z',amp:.6,phase:.5,idle:true}},
  {id:'hindL',parent:'body',pivot:[-1.5,.5,-2],box:[-6,-.2,-5,6,.4,5],c:RM.lil2,f:{top:rmFacets},limb:{axis:'z',amp:-.6,phase:.5,idle:true}}]},
 shardling:{scale:1.25,parts:[
  {id:'body',pivot:[0,6,0],box:[-4,-2,-5,8,5,10],c:RM.lil2,f:{all:rmFacets}},
  {id:'head',parent:'body',pivot:[0,0,5],box:[-3,-2,0,6,4,3],c:[120,80,170],f:{front:(P,w)=>{rectP(P,1,1,w-2,1,[255,90,220]);P(2,1,[255,230,250]);}}},
  {id:'sp1',parent:'body',pivot:[0,3,-2],rot:[-.3,0,.2],box:[-1,0,-1,2,7,2],c:RM.crys},
  {id:'sp2',parent:'body',pivot:[-2,3,1],rot:[.2,0,.5],box:[-.75,0,-.75,1.5,5,1.5],c:[220,190,250]},
  {id:'sp3',parent:'body',pivot:[2,3,2],rot:[.3,0,-.45],box:[-.75,0,-.75,1.5,6,1.5],c:RM.crys},
  {id:'sp4',parent:'body',pivot:[0,3,3],rot:[.6,0,0],box:[-.5,0,-.5,1,4,1],c:[250,220,255]},
  {id:'legFL',pivot:[-3,5,3],rot:[0,0,.6],box:[-1,-5,-1,2,5,2],c:[110,70,150],limb:{phase:0,amp:.5}},
  {id:'legFR',pivot:[3,5,3],rot:[0,0,-.6],box:[-1,-5,-1,2,5,2],c:[110,70,150],limb:{phase:Math.PI,amp:.5}},
  {id:'legBL',pivot:[-3,5,-3],rot:[0,0,.6],box:[-1,-5,-1,2,5,2],c:[110,70,150],limb:{phase:Math.PI,amp:.5}},
  {id:'legBR',pivot:[3,5,-3],rot:[0,0,-.6],box:[-1,-5,-1,2,5,2],c:[110,70,150],limb:{phase:0,amp:.5}}]},
 mossback:{scale:1.15,parts:[
  {id:'body',pivot:[0,14,0],box:[-8,-6,-11,16,12,22],c:RM.moss,f:{top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(R()<.5?RM.moss:RM.moss2,R,16));rmSpots(RM.glow,40)(P,w,h,R);},side:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y<h*.45?RM.moss:[92,74,58],R,14));}}},
  {id:'shell',parent:'body',box:[-7,6,-9,14,3,18],c:RM.moss2,f:{top:rmSpots(RM.glow,14,2)}},
  {id:'cap1',parent:'body',pivot:[-3,9,-3],box:[-2.5,1.5,-2.5,5,2,5],c:[40,190,190],f:{top:rmSpots([200,255,236],6)}},
  {id:'stem1',parent:'body',pivot:[-3,9,-3],box:[-.75,0,-.75,1.5,1.8,1.5],c:[200,220,210]},
  {id:'cap2',parent:'body',pivot:[3,9,4],box:[-2,1,-2,4,1.6,4],c:[50,210,200],f:{top:rmSpots([200,255,236],6)}},
  {id:'stem2',parent:'body',pivot:[3,9,4],box:[-.5,0,-.5,1,1.2,1],c:[200,220,210]},
  {id:'head',pivot:[0,15,11],box:[-4.5,-5,0,9,9,7],c:[96,78,60],f:{front:(P,w,h)=>{rectP(P,1,3,2,1,[20,20,20]);rectP(P,w-3,3,2,1,[20,20,20]);rectP(P,2,h-3,w-4,2,[70,56,44]);},top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(RM.moss,R,16));}}},
  {id:'tuskL',parent:'head',pivot:[-3.5,-4,6],rot:[-.5,0,0],box:[-.75,0,0,1.5,1.5,4],c:[236,230,200]},
  {id:'tuskR',parent:'head',pivot:[3.5,-4,6],rot:[-.5,0,0],box:[-.75,0,0,1.5,1.5,4],c:[236,230,200]},
  {id:'legFL',pivot:[-5.5,9,7],box:[-2,-9,-2,4,9,4],c:[80,64,50],limb:{phase:0,amp:.45}},
  {id:'legFR',pivot:[5.5,9,7],box:[-2,-9,-2,4,9,4],c:[80,64,50],limb:{phase:Math.PI,amp:.45}},
  {id:'legBL',pivot:[-5.5,9,-7],box:[-2,-9,-2,4,9,4],c:[80,64,50],limb:{phase:Math.PI,amp:.45}},
  {id:'legBR',pivot:[5.5,9,-7],box:[-2,-9,-2,4,9,4],c:[80,64,50],limb:{phase:0,amp:.45}},
  {id:'saddle',parent:'body',box:[-5,6.2,-3,10,1,7],c:[110,64,34],hidden:true}]},
 sporeling:{parts:[
  {id:'body',pivot:[0,4,0],box:[-5,0,-5,10,10,10],c:[40,150,140],f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary([40,150,140],R,18));rmSpots([170,255,230],7)(P,w,h,R);}}},
  {id:'head',parent:'body',pivot:[0,10,0],box:[-6,0,-6,12,3,12],c:[30,120,120],f:{top:rmSpots([200,255,240],8,2)}},
  {id:'face',parent:'body',box:[-3,3,5,6,3,.4],c:[20,60,60],f:{front:(P,w)=>{P(1,1,[220,255,120]);P(w-2,1,[220,255,120]);rectP(P,2,2,w-4,1,[10,30,30]);}}},
  {id:'legL',pivot:[-2.5,4,0],box:[-1.5,-4,-1.5,3,4,3],c:[200,220,210],limb:{phase:0,amp:.6}},
  {id:'legR',pivot:[2.5,4,0],box:[-1.5,-4,-1.5,3,4,3],c:[200,220,210],limb:{phase:Math.PI,amp:.6}}]},
 cinder_beetle:{parts:[
  {id:'body',pivot:[0,4,-1],box:[-5,-1,-6,10,6,12],c:RM.chit,f:{top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const crack=Math.abs(Math.sin(x*1.1+y*.5)+Math.sin(y*1.4-x*.3))<.18||x===Math.floor(w/2);P(x,y,crack?RM.ember:vary(RM.chit,R,10));}},side:rmSpots(RM.ember,12)}},
  {id:'head',pivot:[0,4,5],box:[-3,-2,0,6,4,3],c:[36,26,24],f:{front:(P,w)=>{P(1,1,[255,200,80]);P(w-2,1,[255,200,80]);}}},
  {id:'manL',parent:'head',pivot:[-2,-1,3],rot:[0,.4,0],box:[-.5,-.5,0,1,1,3],c:[80,60,50]},
  {id:'manR',parent:'head',pivot:[2,-1,3],rot:[0,-.4,0],box:[-.5,-.5,0,1,1,3],c:[80,60,50]},
  ...[[-1,3,0],[1,3,Math.PI],[-1,0,Math.PI],[1,0,0],[-1,-3,0],[1,-3,Math.PI]].map(([s,z,ph],i)=>({id:'leg'+i,pivot:[s*5,3,z],rot:[0,0,s*-.9],box:[-.5,-4,-.5,1,4,1],c:[30,22,20],limb:{phase:ph,amp:.5}}))]},
 ashwraith:{parts:[
  {id:'body',pivot:[0,8,0],box:[-5,0,-3,10,14,6],c:[44,36,38],f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y>h-3?[64,52,50]:[44,36,38],R,12));for(let i=0;i<w*h/10;i++)P(R()*w|0,R()*h|0,[255,110,40]);}}},
  {id:'tail',parent:'body',pivot:[0,0,0],box:[-3.5,-7,-2,7,7,4],c:[34,28,30],f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,(y>h-2&&(x%2))?[0,0,0]:vary([34,28,30],R,10),(y>h-2&&(x%2))?0:1);}},limb:{amp:.25,idle:true}},
  {id:'head',pivot:[0,22,0],box:[-4,0,-4,8,8,8],c:[30,24,26],f:{front:(P,w,h)=>{rectP(P,1,1,w-2,h-2,[8,6,8]);rectP(P,2,3,1,1,[255,140,40]);rectP(P,w-3,3,1,1,[255,140,40]);}}},
  {id:'armL',pivot:[-6,20,0],box:[-1.5,-12,-1.5,3,12,3],c:[40,32,34],limb:{amp:.3,idle:true}},
  {id:'armR',pivot:[6,20,0],box:[-1.5,-12,-1.5,3,12,3],c:[40,32,34],limb:{amp:.3,phase:Math.PI,idle:true}},
  {id:'clawL',parent:'armL',box:[-1,-14,-1,2,2,2],c:[255,120,50]},
  {id:'clawR',parent:'armR',box:[-1,-14,-1,2,2,2],c:[255,120,50]}]},
 frostkit:{parts:[
  {id:'body',pivot:[0,7,0],box:[-3,-2.5,-5,6,5,10],c:RM.snow,f:{top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(x===Math.floor(w/2)?[190,214,236]:RM.snow,R,8));}}},
  {id:'head',pivot:[0,9,5],box:[-3,-3,0,6,5,4],c:[240,246,252],f:{front:(P,w)=>{P(1,1,[60,120,200]);P(w-2,1,[60,120,200]);}}},
  {id:'snout',parent:'head',box:[-1.5,-3,4,3,2,2],c:[220,232,244],f:{front:(P,w)=>P(Math.floor(w/2),0,[30,30,40])}},
  {id:'earL',parent:'head',box:[-3,2,1,2,3,1],c:[200,224,244]},
  {id:'earR',parent:'head',box:[1,2,1,2,3,1],c:[200,224,244]},
  {id:'tail',pivot:[0,8,-5],rot:[.9,0,0],box:[-2,-2,-8,4,4,8],c:[236,244,252],f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y<2?[150,200,240]:[236,244,252],R,8));}},limb:{axis:'y',amp:.35,idle:true}},
  {id:'legFL',pivot:[-1.8,4.5,3.5],box:[-1,-4.5,-1,2,4.5,2],c:[200,220,240],limb:{phase:0,amp:.6}},
  {id:'legFR',pivot:[1.8,4.5,3.5],box:[-1,-4.5,-1,2,4.5,2],c:[200,220,240],limb:{phase:Math.PI,amp:.6}},
  {id:'legBL',pivot:[-1.8,4.5,-3.5],box:[-1,-4.5,-1,2,4.5,2],c:[200,220,240],limb:{phase:Math.PI,amp:.6}},
  {id:'legBR',pivot:[1.8,4.5,-3.5],box:[-1,-4.5,-1,2,4.5,2],c:[200,220,240],limb:{phase:0,amp:.6}}]},
 rimewalker:{parts:[
  {id:'legL',pivot:[-4,14,0],box:[-2.5,-14,-2.5,5,14,5],c:RM.ice2,limb:{phase:0,amp:.4}},
  {id:'legR',pivot:[4,14,0],box:[-2.5,-14,-2.5,5,14,5],c:RM.ice2,limb:{phase:Math.PI,amp:.4}},
  {id:'body',pivot:[0,14,0],box:[-9,0,-5,18,15,10],c:RM.ice,f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=(x+y)%9===0||(x-y+30)%11===0;P(x,y,f?[236,250,255]:vary(RM.ice,R,10));}}}},
  {id:'sh1',parent:'body',pivot:[-7,15,0],rot:[0,0,.5],box:[-1,0,-1,2,7,2],c:[220,246,255]},
  {id:'sh2',parent:'body',pivot:[7,15,0],rot:[0,0,-.5],box:[-1,0,-1,2,6,2],c:[220,246,255]},
  {id:'sh3',parent:'body',pivot:[0,15,-3],rot:[-.4,0,0],box:[-1,0,-1,2,5,2],c:[200,236,255]},
  {id:'head',pivot:[0,29,1],box:[-3.5,0,-3.5,7,6,7],c:[150,196,226],f:{front:(P,w)=>rectP(P,1,2,w-2,1,[90,200,255])}},
  {id:'armL',pivot:[-10.5,27,0],box:[-2.5,-20,-2.5,5,20,5],c:RM.ice2,limb:{phase:Math.PI,amp:.35}},
  {id:'armR',pivot:[10.5,27,0],box:[-2.5,-20,-2.5,5,20,5],c:RM.ice2,limb:{phase:0,amp:.35}}]}});
// ---- AI ----
function realmOwnerFollow(e,dt,speed){
 if(e.sitting)return 0;const op=ownerPos(e);if(!op)return speed*.3;
 let target=null,best=100;for(const m of entities)if(!m.dead&&MOB_DEFS[m.kind].hostile&&!MOB_DEFS[m.kind].boss){const d=e.pos.distanceToSquared(m.pos);if(d<best&&m.pos.distanceToSquared(op)<256){best=d;target=m;}}
 if(target){e.defendT=Math.max(0,(e.defendT||0)-dt);if(best<3&&e.defendT<=0){e.defendT=1;e.yaw=Math.atan2(target.pos.x-e.pos.x,target.pos.z-e.pos.z);hurtMob(target,5);return 0;}return navYaw(e,target.pos.x,target.pos.y,target.pos.z)?MOB_DEFS[e.kind].speed*1.5:0;}
 return e.pos.distanceToSquared(op)>9?(navYaw(e,op.x,op.y,op.z)?MOB_DEFS[e.kind].speed*1.4:0):0;}
{const _pg=petAndGuardianAI;petAndGuardianAI=function(e,dt,speed){
 if(e.kind==='prismoth'){const g=(gen?.heightAt?gen.heightAt(Math.floor(e.pos.x),Math.floor(e.pos.z)):0)||Math.floor(e.pos.y)-3;e.bob=(e.bob||Math.random()*9)+dt;
  e.vel.y=clamp((g+3.5+Math.sin(e.bob*.7)*1.5-e.pos.y)*1.2,-2,2);e.dustT=Math.max(0,(e.dustT||0)-dt);if(entityClock.tick%8===0&&Math.random()<.4)emitParticle(e.pos.x,e.pos.y+.4,e.pos.z,0,-.4,0,TEX.amethyst_block??TEX.smoke,.05,.8);return e.panic?speed:speed*1.2;}
 if(e.kind==='frostkit'&&e.tamed)return realmOwnerFollow(e,dt,speed);
 if(e.kind==='cinder_beetle'&&entityClock.tick%14===0&&Math.random()<.3)emitParticle(e.pos.x,e.pos.y+.6,e.pos.z,0,.6,0,TEX.lava_still??TEX.smoke,.1,.6);
 return _pg(e,dt,speed);};}
const REALM_AI={
 shardling(e,dt,T,dist){const d=MOB_DEFS.shardling;if(!sight(e,T,d)){wander(e,dt,d.speed*.4);return;}
  if(dist>36){chase(e,T,d.speed);if(e.sees&&e.attackT<=0&&dist<400){e.attackT=2.2;const p=e.pos,pp=T.pos,dx=pp.x-p.x,dy=pp.y+1-(p.y+.7),dz=pp.z-p.z,l=Math.hypot(dx,dy,dz)||1;for(const s of [-.08,0,.08]){const c=Math.cos(s),sn=Math.sin(s);spawnArrow(p.x,p.y+.7,p.z,(dx*c-dz*sn)/l*16,(dy/l+l/500)*16,(dx*sn+dz*c)/l*16,'hostile');}sfx.mob('shardling',false,p);}}
  else{chase(e,T,dist<4?0:d.speed);melee(e,T,dist,4);}},
 sporeling(e,dt,T,dist){const d=MOB_DEFS.sporeling;if(!sight(e,T,d)&&!(e.fuse>0)){wander(e,dt,d.speed*.4);return;}
  if(dist<6.25||e.fuse>0){e.fuse=Math.max(0,(e.fuse||0)+(dist<12?dt:-dt*2));e.vel.x=e.vel.z=0;e.model.inner.scale.setScalar(1+e.fuse*.25);
   if(e.fuse>=1.2){const p=e.pos;for(let i=0;i<40;i++)emitParticle(p.x,p.y+.8,p.z,(Math.random()-.5)*6,Math.random()*3,(Math.random()-.5)*6,TEX.glowcap_cap??TEX.smoke,.2,1.5+Math.random());
    if(player.pos.distanceToSquared(p)<16){player.effects.spores=Math.max(player.effects.spores||0,8);mobDamage(4,'sporeling',p);}
    for(const m of entities)if(m!==e&&!m.dead&&m.pos.distanceToSquared(p)<9)hurtMob(m,3);sfx.explode?.(Math.sqrt(dist),.4);e.hp=0;e.dead=.001;removeMob(e);}}
  else chase(e,T,d.speed);},
 ashwraith(e,dt,T,dist){const d=MOB_DEFS.ashwraith,p=e.pos,pp=T.pos;const live=sight(e,T,d,32);const g=(gen?.heightAt?gen.heightAt(Math.floor(p.x),Math.floor(p.z)):0)||Math.floor(p.y)-4;
  e.bob=(e.bob||Math.random()*9)+dt;
  if(!live){wander(e,dt,d.speed*.5);e.vel.y=clamp((g+6+Math.sin(e.bob)*2-p.y),-2,2);return;}
  e.yaw=Math.atan2(pp.x-p.x,pp.z-p.z);e.dive=Math.max(0,(e.dive||0)-dt);
  if(e.dive>0){const l=Math.sqrt(dist)||1;e.vel.set((pp.x-p.x)/l*9,(pp.y+.8-p.y)/l*9,(pp.z-p.z)/l*9);melee(e,T,dist,5,1.8);return;}
  const want=dist<64?-1:dist>196?1:0;e.vel.x=Math.sin(e.yaw)*d.speed*2*want;e.vel.z=Math.cos(e.yaw)*d.speed*2*want;e.vel.y=clamp((Math.max(g+5,pp.y+4)+Math.sin(e.bob)*1.5-p.y),-3,3);
  if(e.sees&&e.attackT<=0){if(Math.random()<.3){e.dive=1.2;e.attackT=3;}else{e.attackT=2.6;const dx=pp.x-p.x,dy=pp.y+1-p.y,dz=pp.z-p.z,l=Math.hypot(dx,dy,dz)||1;spawnFireball(p.x,p.y+1.6,p.z,dx/l*13,dy/l*13,dz/l*13);}}},
 rimewalker(e,dt,T,dist){const d=MOB_DEFS.rimewalker;if(!sight(e,T,d)){wander(e,dt,d.speed*.4);return;}chase(e,T,d.speed);
  if(melee(e,T,dist,7,3.2)){e.attackT=1.8;if(T.pos===player.pos){player.effects.chill=Math.max(player.effects.chill||0,6);player.kbx=(player.kbx||0)+Math.sin(e.yaw)*7;player.kbz=(player.kbz||0)+Math.cos(e.yaw)*7;player.vel.y=Math.max(player.vel.y,6);}
   for(let i=0;i<12;i++)emitParticle(T.pos.x,T.pos.y+1,T.pos.z,(Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3,TEX.blue_ice??TEX.smoke,.6,.8);}
  if(entityClock.tick%10===0)emitParticle(e.pos.x+(Math.random()-.5),e.pos.y+Math.random()*2.5,e.pos.z+(Math.random()-.5),0,-.3,0,TEX.snow??TEX.smoke,.1,1);}};
{const _th=tickHostile;tickHostile=function(e,dt,dist){const f=REALM_AI[e.kind];if(!f)return _th(e,dt,dist);const T=hostileTarget(e.pos);e.attackT=Math.max(0,(e.attackT||0)-dt);f(e,dt,T,e.pos.distanceToSquared(T.pos));};}
// interactions: brush a prismoth, tame/saddle/ride a mossback, tame and sit a frostkit
const REALM_USE={
 prismoth(a,m){if(a.held)return false;if(m.dustT>0){a.toast('This prismoth has no dust left. Come back later.');return true;}m.dustT=90;m.persistent=true;spawnItem(B.prism_dust,1+((Math.random()*2)|0),m.pos.x,m.pos.y+.3,m.pos.z);sfx.pop();return true;},
 mossback(a,m){
  if(!m.tamed){if(a.held!==B.glowcap_sprout){a.toast('The mossback sniffs at you. It likes glowcap sprouts.');return true;}a.consume();m.tameCount=(m.tameCount||0)+1;sfx.pop();if(m.tameCount>=3){m.tamed=true;m.persistent=true;m.owner=a.name;a.toast('The mossback trusts you. Saddle it to ride.');awardAdvancement('Gentle Giant',B.glowcap_sprout);}else a.toast('The mossback munches happily');return true;}
  if(a.held===B.saddle&&!m.saddled){m.saddled=true;a.consume();a.toast('Saddle equipped');return true;}
  if(m.saddled)return mountMob(a,m,'WASD to ride, Space to jump, Shift to dismount');return false;},
 frostkit(a,m){
  if(!m.tamed){if(a.held!==B.raw_fish)return false;a.consume();if(Math.random()<.4){m.tamed=true;m.owner=a.name;m.persistent=true;m.hp=MOB_DEFS.frostkit.hp;a.toast('The frostkit is now your companion');awardAdvancement('Snow Friend',B.raw_fish);}else a.toast('The frostkit sniffs the fish… try again');return true;}
  if((m.owner||'')!==a.name){a.toast('This frostkit follows '+(m.owner||'someone else'));return true;}
  if(ITEMS[a.held]?.food){m.hp=Math.min(MOB_DEFS.frostkit.hp,m.hp+4);a.consume();return true;}
  m.sitting=!m.sitting;a.toast(m.sitting?'Frostkit is sitting':'Frostkit is following');return true;}};
{const _mu=mobUse;mobUse=function(a,mob){if(mob&&!mob.dead&&REALM_USE[mob.kind]&&REALM_USE[mob.kind](a,mob))return true;return _mu(a,mob);};}
// saddles show on mossbacks
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);for(const e of entities)if(e.kind==='mossback'&&e.model.nodes.saddle)e.model.nodes.saddle.visible=!!e.saddled;};}
// ---- spawning: by the biome under each attempt, away from the arena ----
const REALM_SPAWN={t:0};
function realmSpawnTick(dt){
 REALM_SPAWN.t-=dt;if(REALM_SPAWN.t>0)return;REALM_SPAWN.t=1.5;
 const pp=netSpawnCenter?.()||player.pos;let pas=0,hos=0;for(const e of entities){const d=MOB_DEFS[e.kind];if(d.realm===undefined)continue;if(d.hostile)hos++;else pas++;}
 const hostile=CONFIG.difficulty!=='peaceful'&&hos<4&&Math.random()<.45,passive=pas<8&&Math.random()<.55;if(!hostile&&!passive)return;
 const a=Math.random()*Math.PI*2,r=22+Math.random()*30,x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r);if(Math.hypot(x,z)<70)return;
 const b=gen.biomeAt(x,z);if(b<0)return;const c=world.get(x>>4,z>>4);if(!c?.meshed)return;const y=gen.heightAt(x,z)+1;
 if(world.getBlock(x,y,z)!==0&&!BLOCKS[world.getBlock(x,y,z)]?.plant||world.getBlock(x,y+1,z)!==0||!isSolidAt(x,y-1,z))return;
 const kinds=hostile?[['shardling'],['sporeling'],['ashwraith'],['rimewalker']][b]:[['prismoth'],['mossback'],['cinder_beetle'],['frostkit']][b],k=kinds[0];
 const n=hostile?1:(k==='mossback'?1:1+((Math.random()*2)|0));for(let i=0;i<n;i++)spawnMob(k,x+.5+(i?(Math.random()-.5)*2:0),y+(k==='prismoth'||k==='ashwraith'?3:0),z+.5+(i?(Math.random()-.5)*2:0));
}
{const _ths=tickHostileSpawns;tickHostileSpawns=function(dt){_ths(dt);if(world.dimension==='outerend'&&net.role!=='client'&&gen?.biomeAt)realmSpawnTick(dt);};}
// spores choke (damage over time); chill slows (see updatePlayer's speed)
{const _tm=tickMagic;tickMagic=function(dt){_tm(dt);const E=player.effects||{};if(E.spores>0){REALM_SPAWN.sp=(REALM_SPAWN.sp||0)+dt;if(REALM_SPAWN.sp>1.5){REALM_SPAWN.sp=0;damage(1,'sporeling');}if(entityClock.tick%6===0)emitParticle(player.pos.x+(Math.random()-.5),player.pos.y+1.4,player.pos.z+(Math.random()-.5),0,.3,0,TEX.glowcap_cap??TEX.smoke,.05,.6);}};}
// the realm compass: in the realm it points to the Heart Arena and names the land you stand in
{const _ta=tickAutomation;tickAutomation=function(dt){_ta(dt);if(inv.heldId()!==B.realm_compass||gameState!=='playing')return;compassHud.style.display='block';
 if(world.dimension!=='outerend'){compassHud.textContent='The needle spins: it only finds its way in the Outer Realm';return;}
 const dx=.5-player.pos.x,dz=.5-player.pos.z,i=(Math.round(Math.atan2(dx,-dz)/(Math.PI/4))+8)%8,b=gen.biomeAt(Math.floor(player.pos.x),Math.floor(player.pos.z));
 compassHud.textContent='Heart Arena: '+['N','NE','E','SE','S','SW','W','NW'][i]+' · '+Math.round(Math.hypot(dx,dz))+' blocks'+(b>=0?' · '+REALM_NAMES[b]:'');};}
FUEL[B.ember_chitin]=320;
ADV_EXTRA.push(['Gentle Giant','glowcap_sprout','Tame a mossback in the Glowcap Jungle'],['Snow Friend','raw_fish','Tame a frostkit in the Rimeglass Expanse']);
function buildRealmCreatureTextures(){
 artTile('item_prism_dust',T=>IC.pile(T,[[214,170,250],[236,214,255],[170,120,230],[250,240,255]]));
 artTile('item_ember_chitin',T=>{T.ell(8,8.5,5.5,4.5,(x,y,dx,dy)=>{const crack=Math.abs(dx*3+dy)<.25||Math.abs(dx+dy*2-.4)<.18;return crack?[255,130,40]:dx<-.3&&dy<-.3?[90,64,58]:dx+dy>.7?[30,20,18]:[56,40,36];});T.S(6,6,[255,200,120]);});
 artTile('item_realm_compass',T=>{T.ell(8,8,5.5,5.5,(x,y,dx,dy)=>dx*dx+dy*dy>.72?[80,60,110]:[30,22,40]);T.line(8,8,8,4,[236,180,255],1);T.line(8,8,8,12,[120,230,220],1);T.S(8,8,[255,255,255]);for(const [x,y,c] of [[8,3,[200,150,240]],[13,8,[40,170,160]],[8,13,[255,120,50]],[3,8,[200,230,250]]])T.S(x,y,c);});
 const EGG={prismoth:[[196,160,236],[255,240,255]],mossback:[[58,104,70],[90,240,220]],cinder_beetle:[[46,32,30],[255,120,40]],frostkit:[[232,240,250],[60,120,200]],shardling:[[150,110,200],[255,90,220]],sporeling:[[40,150,140],[200,255,240]],ashwraith:[[40,32,34],[255,140,40]],rimewalker:[[170,210,236],[90,200,255]]};
 for(const k of REALM_MOBS){artTile('item_egg_'+k,T=>IC.egg(T,EGG[k][0],EGG[k][1],mulberry32(hashStr(k))));ITEMS[B['spawn_'+k]].icon='egg_'+k;}
 shaped([' d ','dpd',' d '],{d:B.prism_dust,p:B.ender_pearl},B.realm_compass);
 CREATIVE_TABS[3].items.push(B.prism_dust,B.ember_chitin,B.realm_compass,...REALM_MOBS.map(k=>B['spawn_'+k]));
 CREATIVE_TABS[1].items.push(B.prismstone,B.glowcap_turf,B.glowcap_cap,B.cinder_slate,B.rimeglass,B.prism_shard,B.glowcap_sprout,B.emberbloom,B.frostfern);
}

/* ---- 71c. Stalkers: the realm's endermen, one per biome, and the hearts they carry ----
   Each stalker runs the enderman AI (ENDER_AI, ENDER_KINDS) with its biome's touch: prism stalkers
   loose shard volleys when they lose sight of you, glowcap stalkers leave spores, ashen stalkers set you
   alight and rime stalkers chill you. Killing one may drop its biome's heart: 12%, rising 6% with every
   kill that didn't (per biome, world.realm.pity). Hearts go on the arena's pedestals (71d). */
const STALKERS=['prism_stalker','glow_stalker','ash_stalker','rime_stalker'],HEARTS=['prism_heart','glowcap_heart','ashen_heart','rime_heart'];
const HEART_LABELS=['Prism Heart','Glowcap Heart','Ashen Heart','Rime Heart'];
HEARTS.forEach((h,i)=>defItem(1054+i,h,{label:HEART_LABELS[i],stack:16,heart:i}));
STALKERS.forEach((k,i)=>defItem(1067+i,'spawn_'+k,{label:'Spawn '+['Prism','Glowcap','Ashen','Rime'][i]+' Stalker',icon:'egg',spawn:k}));
const STALK_COL=[{skin:[60,40,84],eye:[255,120,240],acc:[236,214,255]},{skin:[18,48,48],eye:[120,255,220],acc:[60,220,210]},{skin:[30,22,22],eye:[255,140,40],acc:[255,96,30]},{skin:[70,96,120],eye:[150,230,255],acc:[220,246,255]}];
STALKERS.forEach((k,i)=>{ENDER_KINDS.add(k);const C=STALK_COL[i],dk=C.skin.map(v=>v*.8);
 MOB_DEFS[k]={hp:55,w:.3,h:3,speed:1.35,color:C.skin,hostile:true,realm:i,stalker:i,loot:[['ender_pearl',1]]};
 const deco=[
  [{id:'shL',parent:'body',pivot:[-4,12,0],rot:[0,0,.6],box:[-.75,0,-.75,1.5,5,1.5],c:C.acc},{id:'shR',parent:'body',pivot:[4,12,0],rot:[0,0,-.6],box:[-.75,0,-.75,1.5,4,1.5],c:C.acc},{id:'crown',parent:'head',pivot:[0,8,0],rot:[.2,0,0],box:[-1,0,-1,2,4,2],c:C.acc}],
  [{id:'cap',parent:'head',pivot:[0,8,0],box:[-5,0,-5,10,2,10],c:C.acc,f:{top:rmSpots([200,255,240],6,2)}},{id:'capT',parent:'head',pivot:[0,10,0],box:[-3,0,-3,6,1.5,6],c:[40,190,180]},{id:'shroom',parent:'body',pivot:[3,10,2],box:[-1.5,0,-1.5,3,1.2,3],c:C.acc}],
  [{id:'horns',parent:'head',pivot:[0,8,0],box:[-4,0,-1,1,3,1],c:[60,40,36]},{id:'horn2',parent:'head',pivot:[0,8,0],box:[3,0,-1,1,3,1],c:[60,40,36]},{id:'coal',parent:'body',box:[-2,4,2,4,4,.6],c:C.acc}],
  [{id:'ic1',parent:'head',pivot:[-3,0,3],box:[-.5,-3,-.5,1,3,1],c:C.acc},{id:'ic2',parent:'head',pivot:[2,0,3],box:[-.5,-2,-.5,1,2,1],c:C.acc},{id:'frost',parent:'body',pivot:[0,12,0],box:[-4.5,0,-2.5,9,1.5,5],c:C.acc}]][i];
 const glow=(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(C.skin,R,10));for(let n=0;n<w*h/16;n++)P(R()*w|0,R()*h|0,C.acc);};
 MOB_SPECS[k]={scale:1.05,parts:MOB_SPECS.enderman.parts.map(p=>p.id==='head'?{...p,c:C.skin,f:{front:(P,w,h)=>{rectP(P,0,4,3,1,C.eye);rectP(P,5,4,3,1,C.eye);P(1,4,[255,255,255]);P(6,4,[255,255,255]);}}}:{...p,c:p.id==='jaw'?dk:C.skin,f:p.id==='body'?{all:glow}:p.f}).concat(deco)};
 ENDER_AI[k]=function(e,dt,T,d2){const atk=e.attackT;ENDER_AI.enderman(e,dt,T,d2);
  const me=T.pos===player.pos&&T.mode!=='creative';
  if(e.attackT>atk+.5&&me){   // just landed a blow
   if(i===1){player.effects.spores=Math.max(player.effects.spores||0,5);}
   else if(i===2){player.fire=Math.max(player.fire||0,4);}
   else if(i===3){player.effects.chill=Math.max(player.effects.chill||0,5);}}
  if(i===0&&e.angryT>0&&!e.sees&&d2<30*30&&(e.volleyT=(e.volleyT??3)-dt)<=0){e.volleyT=4;const p=e.pos,pp=T.pos,dx=pp.x-p.x,dy=pp.y+1-(p.y+2.4),dz=pp.z-p.z,l=Math.hypot(dx,dy,dz)||1;for(const s of [-.12,0,.12]){const c=Math.cos(s),sn=Math.sin(s);spawnArrow(p.x,p.y+2.4,p.z,(dx*c-dz*sn)/l*18,(dy/l+l/600)*18,(dx*sn+dz*c)/l*18,'hostile');}}
  if(entityClock.tick%7===0&&Math.random()<.5)emitParticle(e.pos.x+(Math.random()-.5)*.6,e.pos.y+1+Math.random()*2,e.pos.z+(Math.random()-.5)*.6,0,i===3?-.4:.4,0,[TEX.amethyst_block,TEX.glowcap_cap,TEX.lava_still,TEX.snow][i]??TEX.smoke,.05,.7);};});
// realm soil the stalkers will carry about
{const _es=enderSoft;enderSoft=function(id){return _es(id)||id===B.glowcap_turf||id===B.snow||id===B.prism_shard||id===B.frostfern||id===B.emberbloom||id===B.glowcap_sprout;};}
// hearts: drop on the host when a stalker dies
{const _hm=hurtMob;hurtMob=function(e,n,...a){const was=e&&!e.dead&&e.hp>0;const r=_hm(e,n,...a);const d=MOB_DEFS[e?.kind];
 if(was&&d?.stalker!==undefined&&e.hp<=0&&net.role!=='client'){const b=d.stalker,R=world.realm,pity=(R.pity||(R.pity=[0,0,0,0]));
  if(Math.random()<.12+.06*pity[b]){pity[b]=0;spawnItem(B[HEARTS[b]],1,e.pos.x,e.pos.y+1,e.pos.z);for(let k=0;k<20;k++)emitParticle(e.pos.x,e.pos.y+1.5,e.pos.z,(Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3,TEX['item_'+HEARTS[b]]??TEX.smoke,.4,1.2);
   const msg='The stalker drops a '+HEART_LABELS[b]+'! Set it on its pedestal in the Heart Arena.';toast(msg);if(net.role==='host')netBroadcast({t:'chat',s:1,m:msg});}
  else pity[b]=Math.min(15,pity[b]+1);}
 return r;};}
// stalkers roam their own biome: up to 3 near the players, in the open as well as the dark
{const _rs=realmSpawnTick;realmSpawnTick=function(dt){_rs(dt);REALM_SPAWN.st=(REALM_SPAWN.st||0)-dt;if(REALM_SPAWN.st>0||CONFIG.difficulty==='peaceful')return;REALM_SPAWN.st=4;
 if(entities.filter(e=>MOB_DEFS[e.kind].stalker!==undefined).length>=3||entities.length>=ENTITY_LIMIT-2||Math.random()>.5)return;
 const pp=netSpawnCenter(),a=Math.random()*Math.PI*2,r=24+Math.random()*28,x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r);if(Math.hypot(x,z)<70)return;
 const b=gen.biomeAt(x,z);if(b<0||!world.get(x>>4,z>>4)?.meshed)return;const y=gen.heightAt(x,z)+1;
 if([0,1,2].some(dy=>{const id=world.getBlock(x,y+dy,z);return id!==0&&!BLOCKS[id]?.plant;})||!isSolidAt(x,y-1,z))return;spawnMob(STALKERS[b],x+.5,y,z+.5);};}
ADV_EXTRA.push(['Heart of the Realm','prism_heart','Take a heart from one of the Outer Realm\'s stalkers']);
function buildStalkerTextures(){
 const HC=[[[236,170,255],[150,80,210],[255,240,255]],[[80,240,220],[20,120,120],[220,255,250]],[[255,120,40],[150,40,20],[255,230,150]],[[170,230,255],[80,140,200],[250,255,255]]];
 HEARTS.forEach((h,i)=>{const [c,lo,hi]=HC[i];artTile('item_'+h,T=>{T.rows(['.aa...aa.','abba.abba','abbbabbba','abbbbbbca','.abbbbca.','..abbca..','...aba...','....a....'],{a:T.shade(lo,.6),b:c,c:lo},3,4);T.S(5,6,hi);T.S(6,5,hi);
  if(i===0){T.S(8,8,hi);T.S(10,7,hi);}else if(i===1){T.S(9,7,[255,255,255]);T.S(7,9,hi);}else if(i===2){T.S(8,9,[255,240,180]);T.S(10,8,[255,200,80]);}else{T.S(9,6,[255,255,255]);T.S(7,10,hi);}});});
 STALKERS.forEach((k,i)=>{artTile('item_egg_'+k,T=>IC.egg(T,STALK_COL[i].skin,STALK_COL[i].eye,mulberry32(hashStr(k))));ITEMS[B['spawn_'+k]].icon='egg_'+k;});
 CREATIVE_TABS[3].items.push(...HEARTS.map(h=>B[h]),...STALKERS.map(k=>B['spawn_'+k]));
}

/* ---- 71d. The Heart Arena ritual and the Elder Dragon ----
   Right-click a heart pedestal with its biome's heart (the statue behind it shows which) to kindle it
   (world.setBlock, so guests can do it too). When all four burn, the host starts the summoning: beams
   rise from the pedestals for six seconds, the pedestals go dark and the Elder Dragon bursts out above
   the arena. Three phases: I circles and breathes void bolts and dives; II (below 2/3) also rains
   shards round its foes and calls stalkers and hunters to its side; III (below 1/3) lands, stomps
   shockwaves across the arena floor and charges. Its health is saved in world.realm.dragon, so it
   returns where it left off; guests get its health in 'realm' messages and its bolts as 'rfx'. */
MOB_DEFS.elder_dragon={hp:600,w:3,h:3.6,speed:12,color:[40,24,60],hostile:true,flying:true,fireImmune:true,boss:true,loot:[]};
defItem(1071,'spawn_elder_dragon',{label:'Spawn Elder Dragon',icon:'egg',spawn:'elder_dragon'});
const ED={ink:[34,22,52],ink2:[52,34,78],bone:[226,218,196],bone2:[176,166,146],core:[255,236,255],horn:[[236,170,255],[80,240,220],[255,120,40],[170,230,255]],mem:[70,40,110],mem2:[110,60,150]};
const edScales=(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary((x+(y&1))%3===0?ED.ink2:ED.ink,R,10));};
const edMem=(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/h;P(x,y,vary([ED.mem[0]+(ED.mem2[0]-ED.mem[0])*t,ED.mem[1]+(ED.mem2[1]-ED.mem[1])*t,ED.mem[2]+(ED.mem2[2]-ED.mem[2])*t],R,8));}for(let x=2;x<w;x+=5)rectP(P,x,0,1,h,ED.bone2);rectP(P,0,h-1,w,1,[200,120,255]);};
const edWing=(s,n,big)=>{const m=s<0,box=(x0,y0,z0,w,h,d)=>m?[-x0-w,y0,z0,w,h,d]:[x0,y0,z0,w,h,d],k=big?1:.6,sx=v=>v*s;
 return [{id:'w'+n,pivot:[sx(6),big?14:12,big?5:-4],box:box(0,-1,-1,14*k,2,2),c:ED.bone2,limb:{axis:'z',amp:(big?.55:.45)*-s,idle:true,phase:big?0:.8}},
  {id:'wm'+n,parent:'w'+n,box:box(0,-.25,-16*k,14*k,.5,15*k),c:ED.mem,f:{top:edMem,bottom:edMem}},
  {id:'wf'+n,parent:'w'+n,pivot:[sx(14*k),0,0],rot:[0,-.25*s,0],box:box(0,-.75,-.75,13*k,1.5,1.5),c:ED.bone2},
  {id:'wn'+n,parent:'wf'+n,box:box(0,-.2,-14*k,13*k,.4,13*k),c:ED.mem2,f:{top:edMem,bottom:edMem}},
  {id:'wc'+n,parent:'wf'+n,pivot:[sx(13*k),0,0],box:box(0,-.5,-.5,2,1,1),c:ED.bone}];};
MOB_SPECS.elder_dragon={scale:3.4,parts:[
 {id:'body',pivot:[0,10,0],box:[-6,-5,-10,12,10,20],c:ED.ink,f:{all:edScales,bottom:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y%3===0?ED.bone2:ED.bone,R,8));}}},
 {id:'core',parent:'body',box:[-2.5,-5.6,-3,5,1,6],c:ED.core},
 {id:'pl1',parent:'body',box:[-4,5,-8,8,1.5,5],c:ED.bone},{id:'pl2',parent:'body',box:[-4.5,5,-2,9,1.5,5],c:ED.bone},{id:'pl3',parent:'body',box:[-4,5,4,8,1.5,5],c:ED.bone},
 {id:'sp1',parent:'body',pivot:[0,6.5,-6],rot:[-.5,0,0],box:[-.75,0,-.75,1.5,4,1.5],c:ED.horn[0]},{id:'sp2',parent:'body',pivot:[0,6.5,0],rot:[-.5,0,0],box:[-.75,0,-.75,1.5,5,1.5],c:ED.horn[1]},{id:'sp3',parent:'body',pivot:[0,6.5,6],rot:[-.5,0,0],box:[-.75,0,-.75,1.5,4,1.5],c:ED.horn[2]},
 {id:'neck1',pivot:[0,12,10],box:[-3.5,-3.5,0,7,7,6],c:ED.ink2,f:{all:edScales}},
 {id:'neck2',parent:'neck1',pivot:[0,1,6],box:[-3,-3,0,6,6,6],c:ED.ink,f:{all:edScales}},
 {id:'neck3',parent:'neck2',pivot:[0,1,6],box:[-2.5,-2.5,0,5,5,5],c:ED.ink2,f:{all:edScales}},
 {id:'head',parent:'neck3',pivot:[0,1,5],box:[-4,-3,0,8,6,8],c:ED.bone,f:{side:(P,w,h)=>{rectP(P,1,1,2,1,[255,60,200]);P(1,1,[255,230,250]);},top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(x===Math.floor(w/2)?ED.bone2:ED.bone,R,8));}}},
 {id:'snout',parent:'head',box:[-3,-3,8,6,3.5,6],c:ED.bone,f:{front:(P,w)=>{P(1,0,[30,20,30]);P(w-2,0,[30,20,30]);}}},
 {id:'jaw',parent:'head',pivot:[0,-3,2],box:[-3,-2,0,6,2,11],c:ED.bone2,f:{top:(P,w,h)=>{for(let y=1;y<h;y+=2){P(0,y,[255,255,250]);P(w-1,y,[255,255,250]);}}}},
 {id:'hA',parent:'head',pivot:[-3,3,1],rot:[-.9,0,-.4],box:[-.75,0,-.75,1.5,6,1.5],c:ED.horn[0]},
 {id:'hB',parent:'head',pivot:[3,3,1],rot:[-.9,0,.4],box:[-.75,0,-.75,1.5,6,1.5],c:ED.horn[1]},
 {id:'hC',parent:'head',pivot:[-3.5,1,0],rot:[-1.2,0,-1],box:[-.6,0,-.6,1.2,5,1.2],c:ED.horn[2]},
 {id:'hD',parent:'head',pivot:[3.5,1,0],rot:[-1.2,0,1],box:[-.6,0,-.6,1.2,5,1.2],c:ED.horn[3]},
 ...edWing(1,'R',true),...edWing(-1,'L',true),...edWing(1,'R2',false),...edWing(-1,'L2',false),
 {id:'tail1',pivot:[0,9,-10],box:[-3,-3,-7,6,6,7],c:ED.ink,f:{all:edScales}},
 {id:'tail2',parent:'tail1',pivot:[0,0,-7],box:[-2.5,-2.5,-7,5,5,7],c:ED.ink2,f:{all:edScales}},
 {id:'tail3',parent:'tail2',pivot:[0,0,-7],box:[-2,-2,-7,4,4,7],c:ED.ink,f:{all:edScales}},
 {id:'tail4',parent:'tail3',pivot:[0,0,-7],box:[-1.5,-1.5,-6,3,3,6],c:ED.ink2},
 {id:'tail5',parent:'tail4',pivot:[0,0,-6],box:[-1,-1,-6,2,2,6],c:ED.ink},
 {id:'blade',parent:'tail5',pivot:[0,0,-6],box:[-4,-.5,-5,8,1,5],c:ED.horn[0],f:{top:(P,w,h)=>{rectP(P,0,0,w,h,ED.horn[0]);for(let x=0;x<w;x+=2)P(x,h-1,ED.core);}}},
 {id:'legFL',pivot:[-5,6,6],box:[-1.5,-8,-1.5,3,8,3],c:ED.ink2,limb:{phase:0,amp:.3}},{id:'legFR',pivot:[5,6,6],box:[-1.5,-8,-1.5,3,8,3],c:ED.ink2,limb:{phase:Math.PI,amp:.3}},
 {id:'legBL',pivot:[-5,6,-6],box:[-2,-8,-2,4,8,4],c:ED.ink,limb:{phase:Math.PI,amp:.3}},{id:'legBR',pivot:[5,6,-6],box:[-2,-8,-2,4,8,4],c:ED.ink,limb:{phase:0,amp:.3}}]};
const RITUAL={t:0,beams:null,on:false,bolts:[],rings:[],netT:0,minT:0,boltMat:null,boltGeo:null};
function realmPedestals(){return world.dimension==='outerend'&&gen?.pedestals?gen.pedestals:[];}
// kindling a pedestal
{const _tp=tryPlace;tryPlace=function(repeat=false){
 if(!repeat&&target&&!player.sneaking&&world.dimension==='outerend'&&(target.id===B.realm_pedestal||target.id===B.realm_pedestal_lit)){
  const ped=realmPedestals().find(p=>p.x===target.x&&p.y===target.y&&p.z===target.z);if(!ped)return _tp(repeat);
  if(target.id===B.realm_pedestal_lit){toast('This pedestal already burns with the '+HEART_LABELS[ped.b]+'.');return true;}
  const held=ITEMS[inv.heldId()];if(held?.heart===undefined){toast('The pedestal before the '+REALM_NAMES[ped.b]+' statue waits for a '+HEART_LABELS[ped.b]+'.');return true;}
  if(held.heart!==ped.b){toast('That heart belongs to another pedestal. This one waits for a '+HEART_LABELS[ped.b]+'.');return true;}
  if(realmDragon()){toast('The Elder Dragon is already here!');return true;}
  if(player.mode!=='creative')inv.consumeHeld();world.setBlock(ped.x,ped.y,ped.z,B.realm_pedestal_lit);swing();sfx.explode?.(6,.3);
  for(let i=0;i<30;i++)emitParticle(ped.x+.5,ped.y+1,ped.z+.5,(Math.random()-.5)*2,Math.random()*4,(Math.random()-.5)*2,TEX['item_'+HEARTS[ped.b]]??TEX.smoke,.3,1.4);
  const lit=realmPedestals().filter(p=>p===ped||world.getBlock(p.x,p.y,p.z)===B.realm_pedestal_lit).length;
  toast(lit<4?`The ${HEART_LABELS[ped.b]} kindles (${lit}/4).`:'All four hearts burn. The arena trembles…');awardAdvancement('Heart of the Realm',B[HEARTS[ped.b]]);return true;}
 return _tp(repeat);};}
function realmDragon(){return entities.find(e=>e.kind==='elder_dragon'&&!e.dead);}
function realmTargets(){const out=[];if(_hostTarget.active&&player.mode==='survival'&&player.health>0)out.push(_hostTarget);_hostTarget.mode=player.mode;_hostTarget.active=['playing','inventory','chat'].includes(gameState);
 if(net.role==='host')for(const peer of net.peers.values())if(peer.name&&peer.v&&!(peer.flags&8)&&peer.mode!=='creative')out.push(peer.target);return out;}
// the summoning, the dragon's return and the guests' boss bar
function realmArenaTick(dt){
 if(world.dimension!=='outerend'||!gen?.pedestals)return;const peds=gen.pedestals,host=net.role!=='client';
 if(RITUAL.on){RITUAL.t+=dt;realmBeams(RITUAL.t);if(RITUAL.t>=6){RITUAL.on=false;realmBeams(-1);if(host){for(const p of peds)world.setBlock(p.x,p.y,p.z,B.realm_pedestal);elderSpawn(MOB_DEFS.elder_dragon.hp,true);}}
  if(Math.random()<dt*3)sfx.explode?.(20,.2);return;}
 if(!host){const e=realmDragon();if(e){e.hp=world.realm.dragon.hp||e.hp;elderBar(e);}return;}
 const dr=realmDragon();
 if(!dr&&peds.every(p=>world.getBlock(p.x,p.y,p.z)===B.realm_pedestal_lit)){RITUAL.on=true;RITUAL.t=0;toast('The hearts flare. Something vast stirs beneath the arena…');if(net.role==='host')netBroadcast({t:'rfx',k:'ritual'});return;}
 if(!dr&&world.realm.dragon.active&&world.realm.dragon.hp>0&&Math.hypot(player.pos.x,player.pos.z)<120&&gameState==='playing')elderSpawn(world.realm.dragon.hp,false);
 if(dr){world.realm.dragon.hp=Math.max(0,dr.hp);RITUAL.netT-=dt;if(RITUAL.netT<=0&&net.role==='host'){RITUAL.netT=.5;netBroadcast({t:'realm',r:world.realm});}}
}
function realmBeams(t){
 if(t<0){if(RITUAL.beams){scene.remove(RITUAL.beams);RITUAL.beams.geometry.dispose();RITUAL.beams=null;}return;}
 if(!RITUAL.beams){const g=new THREE.BufferGeometry(),pos=[],col=[];for(const p of gen.pedestals){pos.push(p.x+.5,p.y+1,p.z+.5,.5,114,.5);const c=ED.horn[p.b].map(v=>v/255);col.push(...c,...c);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  RITUAL.beams=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));RITUAL.beams.frustumCulled=false;scene.add(RITUAL.beams);}
 RITUAL.beams.material.opacity=.4+.6*Math.abs(Math.sin(t*6));
 for(const p of gen.pedestals)if(Math.random()<.5){const k=Math.random();emitParticle(p.x+.5+(.5-p.x-.5)*k,p.y+1+(114-p.y)*k,p.z+.5+(.5-p.z-.5)*k,0,0,0,TEX['item_'+HEARTS[p.b]]??TEX.smoke,0,.5);}
}
function elderSpawn(hp,fresh){
 for(let i=entities.length-1;i>=0&&entities.length>=ENTITY_LIMIT;i--){const m=entities[i];if(!m.persistent&&!m.tamed&&riding!==m)removeMob(m);}
 const e=spawnMob('elder_dragon',.5,fresh?87:92,.5,{persistent:true});if(!e)return null;e.hp=hp;e.phase=hp>400?1:hp>200?2:3;e.ang=0;e.state='circle';e.stT=0;e.breathT=3;e.diveT=10;e.rainT=5;e.stompT=4;e.chargeT=8;e.contactT=0;
 world.realm.dragon.hp=hp;world.realm.dragon.active=true;if(fresh){e.vel.set(0,14,0);toast('THE ELDER DRAGON HAS AWAKENED');sfx.explode?.(10,1);for(let i=0;i<60;i++)emitParticle(.5,90,.5,(Math.random()-.5)*10,Math.random()*10,(Math.random()-.5)*10,TEX.obsidian??TEX.smoke,.6,2);}
 return e;}
function elderBar(e){bossBarFor(e,'THE ELDER DRAGON','DEVOURER OF THE FOUR · PHASE '+['I','II','III'][(e.phase||1)-1],MOB_DEFS.elder_dragon.hp,true);}
// void bolts: glowing projectiles in the colour of a biome; host bolts hurt, guest copies are cosmetic
function elderBolt(x,y,z,vx,vy,vz,b,real=true,fall=false){
 if(!RITUAL.boltGeo){RITUAL.boltGeo=new THREE.BoxGeometry(.45,.45,.45);}const m=new THREE.Mesh(RITUAL.boltGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(...ED.horn[b].map(v=>v/255)),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
 m.position.set(x,y,z);scene.add(m);RITUAL.bolts.push({m,v:new THREE.Vector3(vx,vy,vz),b,real,age:0,fall});
 if(real&&net.role==='host')netBroadcast({t:'rfx',k:'bolt',a:[r2(x),r2(y),r2(z),r2(vx),r2(vy),r2(vz),b,fall?1:0]});}
function elderBoltsTick(dt){
 for(let i=RITUAL.bolts.length-1;i>=0;i--){const o=RITUAL.bolts[i],p=o.m.position;o.age+=dt;o.v.y-=(o.fall?20:2)*dt;p.addScaledVector(o.v,dt);o.m.rotation.x+=dt*5;o.m.rotation.y+=dt*4;
  if(Math.random()<.6)emitParticle(p.x,p.y,p.z,0,0,0,TEX['item_'+HEARTS[o.b]]??TEX.smoke,0,.4);
  let hit=o.age>6;const id=world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));if(id>0&&BLOCKS[id]?.solid)hit=true;
  if(o.real&&!hit)for(const T of realmTargets())if(T.pos.distanceToSquared(_tmpV3.set(p.x,p.y-1,p.z))<(o.fall?2.2:1.4)){hit=true;break;}
  if(hit){if(o.real)for(const T of realmTargets()){const d2=T.pos.distanceToSquared(_tmpV3.set(p.x,p.y-1,p.z));if(d2<(o.fall?6:3)){T.hurt(o.fall?7:6,'elder_dragon',p);if(T===_hostTarget){if(o.b===1)player.effects.spores=Math.max(player.effects.spores||0,4);else if(o.b===2)player.fire=Math.max(player.fire||0,3);else if(o.b===3)player.effects.chill=Math.max(player.effects.chill||0,4);}}}
   for(let k=0;k<14;k++)emitParticle(p.x,p.y,p.z,(Math.random()-.5)*5,Math.random()*4,(Math.random()-.5)*5,TEX['item_'+HEARTS[o.b]]??TEX.smoke,.5,.9);
   scene.remove(o.m);o.m.material.dispose();RITUAL.bolts.splice(i,1);}}
 for(let i=RITUAL.rings.length-1;i>=0;i--){const r=RITUAL.rings[i];r.age+=dt;const R=2+r.age*16;r.m.scale.set(R,R,1);r.m.material.opacity=Math.max(0,.9-r.age/1.4);
  if(r.real)for(const T of realmTargets()){if(r.hit.has(T))continue;const d=Math.hypot(T.pos.x-r.x,T.pos.z-r.z);if(Math.abs(d-R)<1.3&&Math.abs(T.pos.y-r.y)<1.6){r.hit.add(T);T.hurt(8,'elder_dragon',{x:r.x,y:r.y,z:r.z});if(T===_hostTarget){const l=d||1;player.kbx=(player.kbx||0)+(T.pos.x-r.x)/l*10;player.kbz=(player.kbz||0)+(T.pos.z-r.z)/l*10;player.vel.y=Math.max(player.vel.y,7);}}}
  if(r.age>1.4){scene.remove(r.m);r.m.geometry.dispose();RITUAL.rings.splice(i,1);}}
}
const _tmpV3=new THREE.Vector3();
function elderRing(x,y,z,real=true){const m=new THREE.Mesh(new THREE.RingGeometry(.85,1,48),new THREE.MeshBasicMaterial({color:0xd8a0ff,transparent:true,opacity:.9,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.set(x,y+.15,z);scene.add(m);RITUAL.rings.push({m,x,y,z,age:0,real,hit:new Set()});sfx.explode?.(Math.hypot(player.pos.x-x,player.pos.z-z),.6);
 if(real&&net.role==='host')netBroadcast({t:'rfx',k:'ring',a:[r2(x),r2(y),r2(z)]});}
// the fight (host)
function elderTick(e,dt){
 const p=e.pos,hpF=e.hp/MOB_DEFS.elder_dragon.hp,targets=realmTargets();let T=null,bd=1e9;for(const t of targets){const d=p.distanceToSquared(t.pos);if(d<bd){bd=d;T=t;}}
 const newPhase=hpF>2/3?1:hpF>1/3?2:3;if(newPhase!==e.phase){e.phase=newPhase;toast(newPhase===2?'The Elder Dragon screams: the realm answers its call!':'The Elder Dragon crashes down into the arena!');sfx.explode?.(8,.8);if(newPhase===3){e.state='land';}e.minT=0;}
 elderBar(e);e.stT+=dt;e.contactT=Math.max(0,e.contactT-dt);e.breath=Math.max(0,(e.breath||0)-dt);
 const fly=(tx,ty,tz,sp)=>{const dx=tx-p.x,dy=ty-p.y,dz=tz-p.z,l=Math.hypot(dx,dy,dz)||1,k=Math.min(1,dt*3);e.vel.x+=(dx/l*sp-e.vel.x)*k;e.vel.y+=(dy/l*sp-e.vel.y)*k;e.vel.z+=(dz/l*sp-e.vel.z)*k;if(Math.hypot(e.vel.x,e.vel.z)>.5)e.yaw=Math.atan2(e.vel.x,e.vel.z);return l;};
 const breath=(n,spread)=>{if(!T)return;e.breath=1;const hx=p.x+Math.sin(e.yaw)*5,hy=p.y+3,hz=p.z+Math.cos(e.yaw)*5;for(let i=0;i<n;i++)setTimeout(()=>{if(e.dead||!T)return;const dx=T.pos.x-hx+(Math.random()-.5)*spread,dy=T.pos.y+1-hy,dz=T.pos.z-hz+(Math.random()-.5)*spread,l=Math.hypot(dx,dy,dz)||1;elderBolt(hx,hy,hz,dx/l*20,dy/l*20+l*.05,dz/l*20,(Math.random()*4)|0);},i*140);};
 if(e.phase<3||e.state==='land'){
  if(e.state==='dive'&&T){const l=fly(T.pos.x,T.pos.y+1,T.pos.z,24);if(l<4&&e.contactT<=0){e.contactT=1;T.hurt(10,'elder_dragon',p);e.state='climb';e.stT=0;}if(e.stT>3){e.state='climb';e.stT=0;}}
  else if(e.state==='climb'){fly(p.x+Math.sin(e.yaw)*10,125,p.z+Math.cos(e.yaw)*10,16);if(e.stT>1.5){e.state='circle';e.stT=0;}}
  else if(e.state==='land'){const l=fly(.5,87.5,.5,14);if(l<2||p.y<88){e.state='ground';e.stT=0;p.y=87;e.vel.set(0,0,0);elderRing(p.x,86,p.z);}}
  else{e.ang+=dt*(e.phase===1?.32:.42);const R=e.phase===1?34:40;fly(Math.cos(e.ang)*R,116+Math.sin(e.stT*.7)*5,Math.sin(e.ang)*R,e.phase===1?13:17);
   e.breathT-=dt;if(e.breathT<=0&&T&&bd<60*60){e.breathT=e.phase===1?3.5:4;breath(e.phase===1?5:7,e.phase===1?2:3);}
   e.diveT-=dt;if(e.diveT<=0&&T){e.diveT=e.phase===1?11:9;e.state='dive';e.stT=0;}
   if(e.phase===2){e.rainT-=dt;if(e.rainT<=0){e.rainT=5;for(const t of targets)for(let i=0;i<5;i++){const x=t.pos.x+(Math.random()-.5)*10,z=t.pos.z+(Math.random()-.5)*10;elderBolt(x,t.pos.y+22+Math.random()*6,z,0,-4,0,(Math.random()*4)|0,true,true);}}
    e.minT-=dt;if(e.minT<=0){e.minT=30;const near=entities.filter(m=>MOB_DEFS[m.kind].realm!==undefined&&MOB_DEFS[m.kind].hostile&&m.pos.distanceToSquared(p)<80*80).length;
     if(near<4)for(let i=0;i<3;i++){const a=Math.random()*6.28,x=Math.cos(a)*14,z=Math.sin(a)*14,b=(Math.random()*4)|0;const m=spawnMob(Math.random()<.5?STALKERS[b]:['shardling','sporeling','ashwraith','rimewalker'][b],x+.5,87,z+.5);if(m){m.angryT=30;enderPuff?.(x+.5,87,z+.5);}}}}}
  p.addScaledVector(e.vel,dt);if(p.y<88&&e.state!=='land'&&e.state!=='ground')p.y=88;return;}
 // phase III, on the ground
 if(e.state!=='ground'&&e.state!=='charge'){e.state='ground';}
 const gy=87;if(!T){e.vel.x*=.9;e.vel.z*=.9;}
 else if(e.state==='charge'){const dx=T.pos.x-p.x,dz=T.pos.z-p.z,l=Math.hypot(dx,dz)||1;e.vel.x=e.cv[0];e.vel.z=e.cv[1];if(l<4&&e.contactT<=0){e.contactT=1;T.hurt(12,'elder_dragon',p);}if(e.stT>1.6){e.state='ground';e.stT=0;}}
 else{const dx=T.pos.x-p.x,dz=T.pos.z-p.z,l=Math.hypot(dx,dz)||1;e.yaw=Math.atan2(dx,dz);const sp=l>5?4.5:0;e.vel.x=dx/l*sp;e.vel.z=dz/l*sp;
  if(l<4.5&&e.contactT<=0){e.contactT=1.3;e.breath=.6;T.hurt(9,'elder_dragon',p);}
  e.stompT-=dt;if(e.stompT<=0&&l<18){e.stompT=4.5;elderRing(p.x,gy,p.z);}
  e.chargeT-=dt;if(e.chargeT<=0&&l>6){e.chargeT=8;e.state='charge';e.stT=0;e.cv=[dx/l*15,dz/l*15];}
  e.breathT-=dt;if(e.breathT<=0&&l<24){e.breathT=3;breath(6,4);}}
 p.x+=e.vel.x*dt;p.z+=e.vel.z*dt;if(Math.hypot(p.x,p.z)>21){const a=Math.atan2(p.z,p.x);p.x=Math.cos(a)*21;p.z=Math.sin(a)*21;if(e.state==='charge'){e.state='ground';e.stT=0;}}
 p.y+=(gy-p.y)*Math.min(1,dt*6);e.walk+=Math.hypot(e.vel.x,e.vel.z)*dt*1.2;
}
{const _tb=tickBoss;tickBoss=function(e,dt){if(e.kind!=='elder_dragon')return _tb(e,dt);if(world.dimension!=='outerend'){removeMob(e);return;}if(net.role==='client')return;elderTick(e,dt);};}
{const _te=tickEndPortals;tickEndPortals=function(dt){_te(dt);realmArenaTick(dt);if(RITUAL.bolts.length||RITUAL.rings.length)elderBoltsTick(dt);};}
// the body language: wings beat, the neck seeks its prey, the tail sweeps, the jaw opens to breathe
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);for(const e of entities){if(e.kind!=='elder_dragon')continue;const n=e.model.nodes,t=performance.now()/1000,gr=e.state==='ground'||e.state==='charge';
  for(const k of ['neck1','neck2','neck3'])n[k].rotation.y=Math.sin(t*1.3+k.length)*.12;n.neck1.rotation.x=gr?.35:-.1;n.head.rotation.x=gr?-.3:.15;
  n.jaw.rotation.x=e.breath>0||e.dead?.55:.08+Math.sin(t*2)*.04;
  for(let i=1;i<=5;i++)n['tail'+i].rotation.y=Math.sin(t*2.2-i*.6)*.18;n.tail1.rotation.x=gr?.1:-.08;
  const fold=gr?1:0;for(const [w,s] of [['wR',-1],['wL',1],['wR2',-1],['wL2',1]]){n[w].rotation.y=s*fold*.9;n['wf'+w.slice(1)].rotation.y=(w.includes('R')?-.25:.25)+s*fold*1.4;}
  }};}
// guests: copies of the host's bolts, rings and summoning
function realmClientFx(m){if(m.k==='bolt'&&Array.isArray(m.a)){const a=m.a.map(Number);if(a.every(Number.isFinite))elderBolt(a[0],a[1],a[2],a[3],a[4],a[5],clamp(a[6]|0,0,3),false,!!a[7]);}
 else if(m.k==='ring'&&Array.isArray(m.a)){const a=m.a.map(Number);if(a.every(Number.isFinite))elderRing(a[0],a[1],a[2],false);}
 else if(m.k==='ritual'){RITUAL.on=true;RITUAL.t=0;toast('The hearts flare. Something vast stirs beneath the arena…');}}
function onElderDefeated(e){
 const R=world.realm;R.dragon={defeated:true,active:false,hp:0};bossBarHide();RITUAL.bolts.forEach(o=>{scene.remove(o.m);});RITUAL.bolts.length=0;
 for(let i=0;i<20;i++)spawnXP(60,e.pos.x+(Math.random()-.5)*5,e.pos.y+1,e.pos.z+(Math.random()-.5)*5);
 for(let i=0;i<80;i++)emitParticle(e.pos.x,e.pos.y+2,e.pos.z,(Math.random()-.5)*12,Math.random()*12,(Math.random()-.5)*12,TEX['item_'+HEARTS[i%4]]??TEX.smoke,.4,2.5);
 sfx.explode?.(5,1.2);awardAdvancement('The Elder Falls',B.realm_pedestal_lit);
 toast('The Elder Dragon falls! The Heart Arena grows still.');realmReward(e);if(net.role==='host')netBroadcast({t:'realm',r:world.realm});saveWorld();
}
function realmReward(e){}
{const _hm=hurtMob;hurtMob=function(e,n,...a){const was=e&&!e.dead&&e.hp>0&&e.kind==='elder_dragon';const r=_hm(e,n,...a);if(was&&e.hp<=0&&net.role!=='client')onElderDefeated(e);return r;};}
ADV_EXTRA.push(['The Elder Falls','realm_pedestal_lit','Defeat the Elder Dragon in the Heart Arena']);
function buildElderTextures(){artTile('item_egg_elder_dragon',T=>IC.egg(T,ED.ink,[236,170,255],mulberry32(hashStr('elder_dragon'))));ITEMS[B.spawn_elder_dragon].icon='egg_elder_dragon';CREATIVE_TABS[3].items.push(B.spawn_elder_dragon);}

/* ---- 71e. The Starweave Mantle: the Elder Dragon's prize, woven once per world ----
   A chestplate (defense 9, never wears out) that lets a survival player fly: double-tap Jump to take off
   or land. Flight runs on starlight (45 s, shown under the hotbar), drains faster when sprinting and
   refills on the ground. The wearer takes no fall damage. Only the first Elder Dragon killed in a world
   drops it (world.realm.reward); later kills give experience and a heart's worth of prism dust. */
defItem(1058,'starweave_mantle',{label:'Starweave Mantle',armor:1,defense:9,durability:1,unbreakable:true,stack:1,armorMat:'starweave'});
ARMOR_TINT.starweave=0x6a3cc8;
const MANTLE={light:45,max:45,lastJump:0,jumpWas:false,kd:0,hud:null,fill:null};
function mantleWorn(){return armorSlots[1]?.id===B.starweave_mantle;}
{const _up=updatePlayer;updatePlayer=function(dt){
 const p=player,on=mantleWorn()&&p.mode==='survival';
 if(on&&!riding&&gameState==='playing'){const j=keys.has('Space');
  if(j&&!MANTLE.jumpWas&&performance.now()-MANTLE.kd>250)mantleTap(performance.now());   // the touch Jump button (keyboard taps arrive as keydown)
  MANTLE.jumpWas=j;}
 else if(p.mode==='survival'&&p.flying&&!on)p.flying=false;   // took it off mid-air
 const r=_up(dt);
 if(on){if(p.flying){MANTLE.light=Math.max(0,MANTLE.light-dt*(p.sprinting?2:1));p.fallStart=null;if(MANTLE.light<=0){p.flying=false;toast('Your starlight is spent');}
   if(p.onGround)p.flying=false;if(Math.random()<dt*14)emitParticle(p.pos.x+(Math.random()-.5)*.6,p.pos.y+.6,p.pos.z+(Math.random()-.5)*.6,0,-.6,0,TEX.item_prism_dust??TEX.smoke,.05,.7);}
  else if(p.onGround)MANTLE.light=Math.min(MANTLE.max,MANTLE.light+dt*4);}
 mantleHud(on);return r;};}
function mantleTap(t){const p=player;if(!mantleWorn()||p.mode!=='survival'||riding||gameState!=='playing')return;
 if(t-MANTLE.lastJump<320){if(p.flying)p.flying=false;else if(MANTLE.light>3){p.flying=true;p.vel.y=4;awardAdvancement('Woven of Stars',B.starweave_mantle);}MANTLE.lastJump=0;}else MANTLE.lastJump=t;}
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat){MANTLE.kd=performance.now();mantleTap(MANTLE.kd);}});
function mantleHud(on){
 if(!MANTLE.hud){MANTLE.hud=el('div',null,{position:'fixed',left:'50%',bottom:g(44),transform:'translateX(-50%)',width:g(80),height:g(3),background:'rgba(20,10,40,.7)',border:`${g(.5)} solid #000`,display:'none',pointerEvents:'none',zIndex:6},document.body);
  MANTLE.fill=el('div',null,{height:'100%',width:'100%',background:'linear-gradient(90deg,#8a5cff,#f0c8ff)'},MANTLE.hud);}
 const show=on&&gameState==='playing'&&(player.flying||MANTLE.light<MANTLE.max);setStyle(MANTLE.hud,'display',show?'block':'none');if(show)setStyle(MANTLE.fill,'width',(MANTLE.light/MANTLE.max*100).toFixed(1)+'%');}
{const _dmg=damage;damage=function(n,cause){if(cause==='fall'&&mantleWorn())return;return _dmg(n,cause);};}
realmReward=function(e){const R=world.realm,x=e.pos.x,y=Math.max(e.pos.y,62)+1,z=e.pos.z;
 if(!R.reward){R.reward=true;spawnItem(B.starweave_mantle,1,x,y,z,true,{d:1});const msg='The Starweave Mantle drifts down from the Elder Dragon. Wear it and double-tap Jump to fly.';toast(msg);if(net.role==='host')netBroadcast({t:'chat',s:1,m:msg});}
 else{spawnItem(B.prism_dust,8,x,y,z);toast('The mantle was woven long ago; the dragon leaves only dust.');}};
ADV_EXTRA.push(['Woven of Stars','starweave_mantle','Fly on the Starweave Mantle']);
function buildMantleTextures(){
 artTile('item_starweave_mantle',T=>{T.rows(['.aaa..aaa.','abbbaabbba','abcbbbbcba','abbbbbbbba','.abbdbbba.','.abbbbbba.','.abbbdbba.','.abbbbbba.','.abdbbbba.','..aaaaaa..'],{a:[34,18,60],b:[100,60,190],c:[240,200,255],d:[255,250,255]},3,3);T.S(5,7,[255,236,255]);T.S(10,10,[200,170,255]);});
 ITEMS[B.starweave_mantle].icon='starweave_mantle';CREATIVE_TABS[3].items.push(B.starweave_mantle);}

/* =========================================================================
   68. TEXTURE REFRESH
   Redraws the weakest legacy sprites and block tiles in the newer art style
   (artTile outlines, top-left light, bottom-right shade). Runs after every
   other texture builder and before the atlas is uploaded, so tiles keep
   their atlas slots. Sprites drawn before artTile existed get a dark outline
   tinted by the pixel it borders, which matches the hand-drawn newer items.
   ========================================================================= */
function retouchSprite(name){
  const src=TILE_CANVAS[name];if(!src)return;const S=src.getContext('2d').getImageData(0,0,16,16).data;
  makeTile(name,(P)=>{const A=(x,y)=>x>=0&&y>=0&&x<16&&y<16&&S[(y*16+x)*4+3]>0,at=(x,y)=>{const o=(y*16+x)*4;return [S[o],S[o+1],S[o+2]];};
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    if(A(x,y)){let c=at(x,y);const f=!A(x-1,y)||!A(x,y-1)?1.1:!A(x+1,y)||!A(x,y+1)?.86:1;P(x,y,[c[0]*f,c[1]*f,c[2]*f]);continue;}
    let n=null;for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]])if(A(x+dx,y+dy)){n=at(x+dx,y+dy);break;}
    if(n)P(x,y,[n[0]*.22+12,n[1]*.22+10,n[2]*.22+10]);else P(x,y,[0,0,0],0);}});
}
function buildTextureRefresh(){
  const shadeRow=(c,y,y0,y1)=>{const t=(y-y0)/Math.max(1,y1-y0);return [c[0]*(1.12-.3*t),c[1]*(1.12-.3*t),c[2]*(1.12-.3*t)];};
  // --- bread: a scored loaf instead of a striped diagonal
  artTile('item_bread',T=>{T.ell(8,9,6.6,3.9,(x,y,dx,dy)=>{const c=dy>.45?[150,88,34]:dy<-.35?[228,168,82]:[202,134,54];return T.shade(c,1+(T.R()-.5)*.08);});
    for(const x of [5,8,11]){T.S(x,6,[246,212,140]);T.S(x+1,7,[246,212,140]);T.S(x-1,7,[176,110,44]);}});
  // --- meat: steak shape with fat rim and marbling; mutton keeps a bone stub
  const meat=(raw,lean,fat,bone)=>T=>{T.ell(8.6,8.2,6.2,4.4,(x,y,dx,dy)=>{const d=dx*dx+dy*dy;if(d>.66)return T.shade(fat,dy>.3?.86:1);const m=Math.sin(x*1.3+y*.7)*Math.sin(y*1.1-x*.4)>.55;return T.shade(m?lean:raw,1-.16*dy+(T.R()-.5)*.08);});
    if(bone){T.rect(1,10,3,2,bone);T.S(1,9,bone);T.S(2,12,T.shade(bone,.85));}};
  artTile('item_raw_beef',meat([182,44,40],[226,96,90],[238,214,198]));
  artTile('item_cooked_beef',meat([116,64,36],[146,92,54],[172,122,78]));
  artTile('item_raw_pork',meat([232,138,136],[248,176,170],[252,222,214]));
  artTile('item_cooked_pork',meat([186,110,62],[214,146,94],[232,188,132]));
  artTile('item_raw_mutton',meat([200,72,66],[232,120,110],[240,224,212],[236,230,214]));
  artTile('item_cooked_mutton',meat([142,82,48],[172,112,70],[204,156,108],[226,214,190]));
  artTile('item_rotten_flesh',meat([116,136,70],[150,96,72],[88,104,52]));
  // --- nuggets: a little cluster of lumps
  for(const [name,c] of [['iron_nugget',[214,220,226]],['gold_nugget',[244,200,58]]])artTile('item_'+name,T=>{for(const [x,y,r] of [[6,7,2.6],[10,9,2.2],[7,11,2]])T.ell(x,y,r,r*.85,(px,py,dx,dy)=>dx+dy<-.6?T.shade(c,1.15):dx+dy>.6?T.shade(c,.72):c);});
  // --- armour: proper silhouettes, shaded top to bottom, trim on the metal sets
  const ARM={helmet:['....######....','..##########..','.############.','.############.','.####....####.','.###......###.','.###......###.'],
    chestplate:['.####....####.','######..######','##############','##############','.############.','..##########..','..##########..','..##########..','..##########..','..##########..','..##########..'],
    leggings:['..##########..','..##########..','..##########..','..#####.####..','..####..####..','..####..####..','..####..####..','..####..####..','..####..####..','..####..####..','..####..####..'],
    boots:['.####....####.','.####....####.','.####....####.','.####....####.','#####....#####','#####....#####']};
  const AY={helmet:3,chestplate:2,leggings:2,boots:6};
  const AMAT={leather:[150,90,54],iron:[204,210,216],golden:[238,192,58],diamond:[78,210,200],netherite:[78,70,76]};
  for(const m in AMAT)for(const kind in ARM){if(!TILE_CANVAS['item_'+m+'_'+kind])continue;const c=AMAT[m],rows=ARM[kind],y0=AY[kind];
    artTile('item_'+m+'_'+kind,T=>{rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]==='#'){let col=shadeRow(c,j,0,rows.length-1);if(m!=='leather'&&(j===0||(kind==='chestplate'&&i>=5&&i<=8&&j<2)))col=T.shade(c,1.25);
      if(m==='leather'&&(i+j*3)%7===0)col=T.shade(col,.9);T.S(1+i,y0+j,T.shade(col,1+(T.R()-.5)*.06));}});
      if(kind==='chestplate'&&m!=='leather')for(let j=4;j<10;j++)T.S(7,y0+j,T.shade(c,.8));});}
  // --- every other legacy sprite without an outline gets one
  const skip=new Set(['painting','item_frame','banner','treasure_map','armor_stand']);
  for(const it of Object.values(ITEMS)){if(!it||!it.icon||skip.has(it.icon))continue;const name='item_'+it.icon,c=TILE_CANVAS[name];if(!c||c._refreshed)continue;
    const D=c.getContext('2d').getImageData(0,0,16,16).data,A=(x,y)=>x>=0&&y>=0&&x<16&&y<16&&D[(y*16+x)*4+3]>0;let edge=0,dark=0,op=0,border=0;
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(!A(x,y))continue;op++;if(x===0||y===0||x===15||y===15)border++;if(!A(x+1,y)||!A(x-1,y)||!A(x,y+1)||!A(x,y-1)){edge++;const o=(y*16+x)*4;if(D[o]+D[o+1]+D[o+2]<200)dark++;}}
    if(op&&op<200&&border<4&&dark/edge<.5){retouchSprite(name);TILE_CANVAS[name]._refreshed=1;}}
  // --- blocks: polished pillar tops no longer read as concentric squares
  const ptop=(a,ring)=>(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const m=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)),C=v=>[a[0]+v,a[1]+v,a[2]+v];
    P(x,y,m>7?C(-22):x===0||y===0?C(10):m>6?C(8):ring&&m>3.6&&m<4.6?vary(C(-9),R,6):vary(a,R,9));}};
  for(const [name,col] of [['basalt_top',[82,82,88]],['basalt_bottom',[82,82,88]],['quartz_pillar_top',[236,230,223]],['quartz_pillar_bottom',[236,230,223]],['purpur_pillar_top',[171,129,171]],['purpur_pillar_bottom',[171,129,171]],['bone_block_top',[226,222,200]],['bone_block_bottom',[226,222,200]]])if(TEX[name]!==undefined)makeTile(name,ptop(col,true));
  // deepslate tops: the same dense grain as its sides, slightly lighter, no rings
  for(const name of ['deepslate_top','deepslate_bottom'])if(TEX[name]!==undefined)makeTile(name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const g=Math.sin(x*1.7+y*.9)*Math.sin(y*1.3-x*.6);P(x,y,vary(g>.45?[74,74,80]:g<-.5?[100,100,106]:[88,88,94],R,10));}});
  // pumpkin and melon tops: ribs running out from a stem
  for(const [name,c,stem] of [['pumpkin_top',[198,118,24],[104,84,40]],['carved_pumpkin_top',[198,118,24],[104,84,40]],['jack_o_lantern_top',[198,118,24],[104,84,40]],['melon_top',[120,150,36],[96,112,40]]])if(TEX[name]!==undefined)makeTile(name,(P,R)=>{
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){const dx=x-7.5,dy=y-7.5,a=Math.atan2(dy,dx),rib=Math.cos(a*8)>.72,edge=Math.max(Math.abs(dx),Math.abs(dy))>7;P(x,y,vary(edge?[c[0]*.78,c[1]*.78,c[2]*.78]:rib?[c[0]*.84,c[1]*.84,c[2]*.84]:c,R,10));}
    for(const [x,y] of [[7,7],[8,7],[7,8],[8,8],[8,6],[9,6]])P(x,y,vary(stem,R,12));});
  // ---- tools and weapons: hand-drawn heads and blades with a two-tone wooden handle, per material
  const TM={wooden:[[150,108,60],[196,148,88],[100,70,36]],stone:[[132,132,132],[176,176,176],[86,86,90]],iron:[[214,214,218],[250,250,252],[150,150,158]],
   golden:[[238,196,56],[255,240,140],[184,128,20]],diamond:[[70,224,210],[176,255,246],[24,140,132]],netherite:[[80,70,76],[124,112,118],[46,40,44]]};
  const HANDLE={h:[96,68,38],H:[154,112,62]};
  const handle=(T,x0,y0,x1,y1)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let k=0;k<=n;k++){const x=Math.round(x0+(x1-x0)*k/n),y=Math.round(y0+(y1-y0)*k/n);T.S(x,y,HANDLE.H);T.S(x+1,y,HANDLE.h);}};
  const HEAD={
   pickaxe:{at:[2,1],h:[1,13,8,6],g:['.LLLLLLL....','LmmmmmmmLL..','.DDDDDmmmmD.','......DDmmD.','........DmmD','........DmmD','.........DmD','.........DD.']},
   axe:{at:[3,1],h:[1,13,11,3],g:['.LLLL......','LmmmmL.....','LmmmmmL..DD','LmmmmmmD.D.','.LmmmmD....','..DmmD.....','...DD......']},
   shovel:{at:[8,0],h:[1,13,9,5],g:['....LL.','...LmmL','..LmmmD','.LmmmmD','LmmmmD.','LmmmD..','.DDD...']},
   hoe:{at:[5,1],h:[1,13,10,4],g:['.LLLLLL..','LmmmmmmmD','.DD...DmD','.......DD']}};
  for(const m in TM){const [mc,ml,md]=TM[m],pal={m:mc,L:ml,D:md};
   for(const k in HEAD){const name='item_'+m+'_'+k;if(!TILE_CANVAS[name])continue;const H=HEAD[k];
    artTile(name,T=>{handle(T,...H.h);H.g.forEach((r,y)=>{for(let x=0;x<r.length;x++)if(pal[r[x]])T.S(H.at[0]+x,H.at[1]+y,T.shade(pal[r[x]],1+(T.R()-.5)*.05));});});}
   const sw='item_'+m+'_sword';if(TILE_CANVAS[sw])artTile(sw,T=>{   // blade with a lit edge and a dark spine, crossguard, wrapped grip, pommel
    for(let k=0;k<9;k++){const x=5+k,y=10-k;T.S(x,y,mc);T.S(x+1,y,ml);T.S(x,y-1,ml);T.S(x+1,y+1,md);}T.S(14,1,ml);T.S(13,1,ml);
    for(const [x,y] of [[2,9],[3,10],[4,11],[5,12],[6,13],[3,9]])T.S(x,y,m==='wooden'?[84,60,32]:md);T.S(4,10,m==='wooden'?[84,60,32]:md);
    for(const [x,y,c] of [[3,12,HANDLE.H],[2,13,HANDLE.h],[4,11,HANDLE.H]])T.S(x,y,c);T.S(1,14,ml);T.S(2,14,md);});}
  // ingots, gems, coal, stick, apple
  const ingot=(name,c,l,d)=>{if(TILE_CANVAS[name])artTile(name,T=>T.rows(['....LLLLLLL.','...LLLLLLLLm','..mmmmmmmmmD','.mmmmmmmmmDD','mmmmmmmmmDD.','DDDDDDDDDD..'],{L:l,m:c,D:d},2,5));};
  ingot('item_iron_ingot',[206,208,212],[244,246,248],[140,142,150]);ingot('item_gold_ingot',[236,190,48],[255,236,128],[176,120,16]);ingot('item_copper_ingot',[214,128,82],[246,176,128],[150,80,48]);
  if(TILE_CANVAS.item_diamond)artTile('item_diamond',T=>T.rows(['...LLLLL...','..LwLLLmL..','.LLLmmmmmD.','LmmmmmmmmmD','.DmmmmmmmD.','..DmmmmmD..','...DmmmD...','....DmD....','.....D.....'],{L:[160,250,240],w:[255,255,255],m:[60,214,200],D:[24,130,126]},2,3));
  if(TILE_CANVAS.item_emerald)artTile('item_emerald',T=>T.rows(['...LLL...','..LwLmL..','.LLmmmmD.','.LmmmmmD.','.LmmmmmD.','.LmmmmmD.','.DmmmmDD.','..DmmDD..','...DDD...'],{L:[150,250,170],w:[240,255,240],m:[52,200,96],D:[20,120,52]},3,3));
  if(TILE_CANVAS.item_coal)artTile('item_coal',T=>T.rows(['....aab...','..aabbbba.','.abbcbbbba','abbbbbcbba','abcbbbbbba','.abbbbbba.','..aabbba..','....aa....'],{a:[28,28,32],b:[54,54,60],c:[120,120,132]},3,4));
  if(TILE_CANVAS.item_stick)artTile('item_stick',T=>{for(let k=0;k<11;k++){T.S(3+k,13-k,[150,108,58]);T.S(4+k,13-k,[104,72,38]);}T.S(8,8,[188,140,80]);T.S(11,5,[188,140,80]);});
  if(TILE_CANVAS.item_apple)artTile('item_apple',T=>{T.ell(8,9.5,5.4,4.9,(x,y,dx,dy)=>dx<-.35&&dy<-.35?[255,140,130]:dx+dy>.75?[140,16,20]:dy>.45?[170,22,26]:[214,36,40]);T.S(6,7,[255,220,210]);T.rows(['..b','.b.','b..'],{b:[96,62,30]},7,2);T.rows(['gg.','ggg','.g.'],{g:[80,168,52]},9,2);});
  // ---- Nether tiles (wrapped Voronoi cells so they tile seamlessly)
  const cells=(R,n)=>{const S=[];for(let i=0;i<n;i++)S.push([R()*16,R()*16,R()]);return (x,y)=>{let d1=1e9,d2=1e9,bi=0;for(let i=0;i<S.length;i++){let dx=Math.abs(x+.5-S[i][0]),dy=Math.abs(y+.5-S[i][1]);dx=Math.min(dx,16-dx);dy=Math.min(dy,16-dy);const d=Math.hypot(dx,dy);if(d<d1){d2=d1;d1=d;bi=i;}else if(d<d2)d2=d;}return {e:d2-d1,v:S[bi][2],d:d1};};};
  const netherrack=(P,R)=>{const C=cells(R,11);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=C(x,y);P(x,y,c.e<.7?vary([62,20,24],R,8):vary(c.v<.33?[150,58,56]:c.v<.66?[118,42,42]:[96,32,34],R,12));}};
  if(TEX.netherrack!==undefined)makeTile('netherrack',netherrack);
  if(TEX.nether_quartz_ore!==undefined)makeTile('nether_quartz_ore',(P,R)=>{netherrack(P,R);for(let n=0;n<5;n++){const cx=1+((R()*13)|0),cy=1+((R()*13)|0);for(const [dx,dy,c] of [[0,0,[236,228,214]],[1,0,[212,200,186]],[0,1,[248,244,236]],[1,1,[190,176,162]],[2,1,[226,216,204]],[1,2,[200,188,176]]])if(R()<.85)P(cx+dx,cy+dy,c);}});
  if(TEX.magma_block!==undefined)makeTile('magma_block',(P,R)=>{const C=cells(R,9);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=C(x,y);P(x,y,c.e<.55?[255,190,60]:c.e<1.1?[226,96,24]:vary(c.v<.5?[92,34,26]:[72,26,22],R,10));}});
  if(TEX.soul_sand!==undefined)makeTile('soul_sand',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.12?[104,82,66]:r<.24?[64,48,40]:vary([84,64,52],R,10));}
    for(const [fx,fy] of [[3,4],[10,9]]){P(fx,fy,[40,28,24]);P(fx+3,fy,[40,28,24]);P(fx+1,fy+3,[44,32,26]);P(fx+2,fy+3,[44,32,26]);P(fx+1,fy+2,[52,38,30]);}});   // faint faces in the sand
  if(TEX.soul_soil!==undefined)makeTile('soul_soil',(P,R)=>{const C=cells(R,12);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=C(x,y);P(x,y,c.e<.6?[46,34,28]:vary(c.v<.5?[84,64,50]:[72,54,44],R,10));}});
  if(TEX.basalt_side!==undefined)makeTile('basalt_side',(P,R)=>{const g=[];for(let x=0;x<16;x++)g.push(R());for(let y=0;y<16;y++)for(let x=0;x<16;x++){const groove=g[x]<.18||x===0,crack=R()<.04;P(x,y,groove?[44,44,50]:crack?[54,54,60]:vary(x%5===2?[92,92,100]:[74,74,82],R,8));}});
  // sand: visible grains; sandstone side: the layered top band and bottom lip
  makeTile('sand',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.12?[232,222,180]:r<.24?[196,182,132]:r<.3?[184,170,122]:vary([220,208,164],R,8));}});
  makeTile('sandstone_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const band=y<3?[226,214,166]:y===3?[196,180,128]:y>=13?(y===13?[200,184,132]:[214,200,150]):[216,203,152];P(x,y,vary(band,R,8));}
    for(let n=0;n<10;n++){const x=(R()*14)|0,y=5+((R()*7)|0);P(x,y,[204,190,138]);P(x+1,y,[204,190,138]);}});
}
