"use strict";

/* =========================================================================
   19. GAME STATE, SPAWN & MAIN LOOP
   ========================================================================= */
let spawnPending = false,respawnPending=false;
let dayTime = 0.27, dayCount = 0;
function setState(s){ gameState=s;if(s!=='playing'&&document.pointerLockElement)document.exitPointerLock(); if(s!=='playing') { keys.clear(); mouse.left=false; mouse.right=false; } if(typeof onStateChange==='function') onStateChange(s); }
function findSpawn(){
  for(let r=0;r<600;r+=8) for(let a=0;a<12;a++){
    const x=Math.round(Math.cos(a/12*Math.PI*2)*r), z=Math.round(Math.sin(a/12*Math.PI*2)*r);
    const h=gen.heightAt(x,z), b=gen.biomeAt(x,z); if(h>SEA+1 && h<SEA+24 && (b===0||b===4)) return [x+0.5,z+0.5];
  }
  return [0.5,0.5];
}
function settleSpawn(){
  if(world.keepArrival){world.keepArrival=false;player.vel.set(0,0,0);spawnPending=false;return;}
  if(portalState.arrival){settlePortalArrival();return;}
  if(respawnPending){
    const s=world.spawn||[player.pos.x,player.pos.y,player.pos.z];
    for(let r=0;r<=4;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)for(const dy of [0,-1,1,-2,2]){
      const x=Math.floor(s[0])+dx,z=Math.floor(s[2])+dz,y=Math.floor(s[1])+dy;
      if(world.getBlock(x,y,z)===0&&world.getBlock(x,y+1,z)===0&&BLOCKS[world.getBlock(x,y-1,z)]?.solid){player.pos.set(x+.5,y+.001,z+.5);player.vel.set(0,0,0);respawnPending=false;spawnPending=false;return;}
    }
    respawnPending=false;
  }
  if(world.dimension==='nether'){settleNetherSpawn();return;}
  if(world.dimension==='end'){settleEndSpawn();return;}
  if(world.dimension==='groundzero'){settleZeroSpawn();return;}
  if(world.dimension==='outerend'){settleRealmSpawn();return;}
  if(world.dimension==='tesseract'){player.pos.set(.5,61,.5);player.vel.set(0,0,0);spawnPending=false;return;}
  const x=Math.floor(player.pos.x), z=Math.floor(player.pos.z);
  for(let y=CH-1;y>0;y--){ const id=world.getBlock(x,y,z); if(id>0 && (BLOCKS[id].solid || BLOCKS[id].liquid)){ player.pos.y=y+1; break; } }
  player.vel.set(0,0,0); spawnPending=false;
}
function startWorld(seed, state, keepChunks){
  if(!keepChunks || world.seed!==seed||world.builtGenVersion!==genVer()||world.builtDimension!==(world.dimension||'overworld')){
    for(const c of world.chunks.values()) disposeChunk(c);
    world.meshEpoch=(world.meshEpoch||0)+1;world.chunks.clear();clearFluidQueue();resetRedstone(); lastCenter=null; pendingLocal.length=0;
    world.seed=seed;world.builtDimension=world.dimension||'overworld';world.builtGenVersion=genVer(); startWorkers(seed);
  }
  if(typeof clearItems==='function') clearItems();
  resetMobs();
  if(state){ player.pos.set(state.x,state.y,state.z); player.yaw=state.yaw||0; player.pitch=state.pitch||0; spawnPending=false; }
  else { const [sx,sz]=findSpawn(); player.pos.set(sx, gen.heightAt(Math.floor(sx),Math.floor(sz))+2, sz); spawnPending=true; }
  player.vel.set(0,0,0); player.fallStart=null; player.sprinting=false;
}

let lastT=performance.now(), fps=60, fpsAcc=0, fpsFrames=0, autosaveT=0;
const stats = { drawCalls:0, tris:0 };
function frame(){
  requestAnimationFrame(frame);
  const now=performance.now();if(CONFIG.maxFps>0&&now-lastT<1000/CONFIG.maxFps-.4)return; const elapsed=(now-lastT)/1000;let dt=Math.min(elapsed,.1);lastT=now;
  fpsAcc+=elapsed; fpsFrames++; if(fpsAcc>=0.5){ fps=fpsFrames/fpsAcc; fpsAcc=0; fpsFrames=0; }
  if(!(gameState==='photo'&&photo.freeze))U.uTime.value += dt;   // photo mode freezes waves, clouds and rain
  if(gameState==='title'){ titleUpdate(dt); if(typeof updateSky==='function') updateSky(dt*0.15, camera.position); }
  else {
    const active = ['playing','inventory','chat'].includes(gameState), live = active || (!!net.role && (gameState==='paused'||gameState==='dead'||gameState==='photo'));
    const tc=performance.now();
    updateChunks(player.pos.x, player.pos.z, gameState==='loading'?14:4);
    prof.chunks = prof.chunks*0.9 + (performance.now()-tc)*0.1;
    if(spawnPending){ const c=world.get(Math.floor(player.pos.x)>>4,Math.floor(player.pos.z)>>4); if(c&&c.data) settleSpawn(); }
    if(gameState==='loading') checkLoading();
    if(active && (gameState==='playing'||gameState==='inventory')) updatePlayer(dt);
    updateCamera(dt);
    if(live){
      if(active){ updateInteraction(dt); updateSurvival(dt); } updateParticles(dt); updateFurnaces(dt); updateItems(dt); updateEntities(dt);
      if(typeof updateSky==='function') updateSky(dt, camera.position);
      updateWeather(dt);
      if(typeof updateHeld==='function') updateHeld(dt);
      autosaveT+=dt; if(autosaveT>15){ autosaveT=0; saveWorld(); }
    }
    updateHud(dt); updateDebug(dt);
    if(net.role) netFrame(dt);
  }
  const R=CONFIG.renderDistance*16;
  if(world.dimension!=='nether'&&world.dimension!=='groundzero'&&world.dimension!=='outerend'&&(!player.eyeInWater || gameState==='title')) U.uFog.value.set(R*0.7, R*0.97);
  const tr=performance.now();
  renderScene();
  if(photo.capture)photoCapture();   // read the canvas in the same task it was drawn
  stats.drawCalls=renderer.info.render.calls; stats.tris=renderer.info.render.triangles;
  if(typeof renderHeld==='function' && gameState!=='title' && gameState!=='loading') renderHeld();
  prof.render = prof.render*0.9 + (performance.now()-tr)*0.1;
  prof.lastFrame=performance.now()-now;prof.frame=prof.frame*.9+prof.lastFrame*.1;
}
const prof = { chunks:0, render:0, frame:0,lastFrame:0 };

/* =========================================================================
   21. SOUND — Web Audio synthesis, plus optional user sound pack folder
       (the pack is read from the player's own disk and cached in IndexedDB;
       it is never bundled with the page)
   ========================================================================= */
const sfx = (()=>{
  let ctx=null, master=null, noiseBuf=null, muffle=null, audioUnlocked=false;
  const pack = { raw:new Map(), decoded:new Map(), pending:new Map(), count:0 };
  let usePack = true;
  function ensure(){
    if(ctx) return ctx;
    if(!audioUnlocked) return null;
    try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; }
    master = ctx.createGain(); master.gain.value = CONFIG.volume;
    // Keep the shared mix stereo even when mono synthesized effects and stereo
    // sound-pack clips start/stop. Without a fixed channel layout, the following
    // BiquadFilterNode can see its input channel count change during playback.
    master.channelCount = 2; master.channelCountMode = 'explicit';
    muffle = ctx.createBiquadFilter(); muffle.type='lowpass'; muffle.frequency.value=22000;
    muffle.channelCount = 2; muffle.channelCountMode = 'explicit';
    master.connect(muffle); muffle.connect(ctx.destination);   // ducked after a close blast
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    return ctx;
  }
  let held=false;   // the pause menu freezes every sound mid-play (AudioContext suspended) until you resume
  function unlockAudio(){audioUnlocked=true;const audio=ensure();if(audio&&audio.state==='suspended'&&!held)audio.resume().catch(()=>{});}
  addEventListener('pointerdown', unlockAudio, true);
  addEventListener('keydown', unlockAudio, true);
  addEventListener('touchend', unlockAudio, true);   // iOS unlocks audio on touchend

  // ---- synthesis building blocks
  function env(g, t, a, d, peak){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); }
  function noise(t, dur, type, freq, q, vol, a=0.004, rate=1){
    const s=ctx.createBufferSource(); s.buffer=noiseBuf; s.playbackRate.value=rate;
    const f=ctx.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q;
    const g=ctx.createGain(); env(g,t,a,dur,vol);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()*0.5); s.stop(t+a+dur+0.05);
  }
  function tone(t, dur, type, f0, f1, vol, a=0.004){
    const o=ctx.createOscillator(); o.type=type; o.frequency.setValueAtTime(f0,t); if(f1) o.frequency.exponentialRampToValueAtTime(f1,t+dur);
    const g=ctx.createGain(); env(g,t,a,dur,vol); o.connect(g); g.connect(master); o.start(t); o.stop(t+a+dur+0.05);
  }
  // material voice: "kind" = break | place | hit | step
  const SCALE = { break:1, place:0.8, hit:0.45, step:0.5 };
  function material(group, kind, pitch){
    const t=ctx.currentTime, v=SCALE[kind], len = kind==='break'?1:(kind==='place'?0.7:(kind==='hit'?0.5:0.6));
    const p=pitch;
    switch(group){
      case 'stone': noise(t,0.07*len,'bandpass',1700*p,0.9,0.5*v); noise(t+0.01,0.05*len,'bandpass',700*p,1.4,0.35*v); if(kind==='break') noise(t+0.03,0.09,'bandpass',1100*p,1,0.3); break;
      case 'grass': noise(t,0.11*len,'lowpass',1100*p,0.7,0.45*v,0.012); noise(t+0.03,0.08*len,'bandpass',2400*p,1,0.12*v); break;
      case 'gravel': for(let k=0;k<(kind==='break'?4:2);k++) noise(t+k*0.022,0.05,'bandpass',(500+Math.random()*500)*p,2,0.42*v); break;
      case 'sand': noise(t,0.12*len,'highpass',2600*p,0.6,0.3*v,0.02); noise(t,0.08*len,'bandpass',1200*p,0.8,0.14*v); break;
      case 'wood': noise(t,0.06*len,'bandpass',420*p,1.8,0.55*v); tone(t,0.09*len,'triangle',190*p,120*p,0.32*v); if(kind==='break') noise(t+0.04,0.1,'bandpass',260*p,2,0.3); break;
      case 'glass':
        if(kind==='break'){ for(let k=0;k<6;k++) tone(t+k*0.018,0.18+Math.random()*0.15,'sine',(2200+Math.random()*2600)*p,null,0.08); noise(t,0.18,'highpass',3500,0.7,0.25); }
        else { tone(t,0.07,'sine',2600*p,2400*p,0.12*v); noise(t,0.04,'highpass',3000,0.7,0.12*v); } break;
      case 'snow': noise(t,0.12*len,'lowpass',1500*p,0.5,0.4*v,0.02); break;
      case 'cloth': noise(t,0.12*len,'lowpass',600*p,0.6,0.45*v,0.015); break;
      default: noise(t,0.06,'bandpass',1000*p,1,0.4*v);
    }
  }
  // pitch differs per block type inside a material group (e.g. ores vs stone)
  function blockPitch(id){ const h=hashStr('p'+id); return 0.88 + (h%25)/100; }
  const rnd=(a)=> 1 + (Math.random()*2-1)*a;

  // ---- sound pack
  function packKeys(prefix){ const out=[]; for(const k of pack.raw.keys()) if(k.startsWith(prefix) && /^\d*$/.test(k.slice(prefix.length))) out.push(k); return out; }
  function decode(key){
    if(pack.decoded.has(key)) return pack.decoded.get(key);
    if(!pack.pending.has(key) && pack.raw.has(key) && ensure()){
      // pack.raw maps key -> URL of the .ogg file; fetched and decoded on first use
      const p = fetch(pack.raw.get(key)).then(r=>{ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(buf=>ctx.decodeAudioData(buf)).then(b=>{ pack.decoded.set(key,b); }).catch(()=>{ pack.raw.delete(key); pack.count=pack.raw.size; });
      pack.pending.set(key,p);
    }
    return null;
  }
  function playPack(prefix, vol, rate){
    if(!usePack || !pack.count || !ensure()) return false;
    const keys=packKeys(prefix); if(!keys.length) return false;
    const key=keys[(Math.random()*keys.length)|0];
    const buf=decode(key);
    if(!buf){ keys.forEach(decode); return false; }   // first use: decode, synth this time
    const s=ctx.createBufferSource(); s.buffer=buf; s.playbackRate.value=rate;
    const g=ctx.createGain(); g.gain.value=vol; s.connect(g); g.connect(master); s.start();
    return true;
  }
  // Sound pack: "Enhanced Audio" by frawzy, stored as .ogg files under assets/sounds/ and
  // listed in assets/sounds/manifest.json. Loaded in the background so the page starts fast;
  // until a sound is ready (or if the files can't be fetched, e.g. opened via file://)
  // the synthesized fallback plays instead.
  let packWanted=false;
  function preloadPack(){ packWanted=true; for(const k of pack.raw.keys()) decode(k); }
  fetch('assets/sounds/manifest.json').then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).then(m=>{
    for(const k of m.sounds) pack.raw.set(k, 'assets/sounds/'+k+'.ogg');
    pack.count=pack.raw.size; updateStatus();
    if(packWanted) preloadPack();
  }).catch(()=>{ pack.count=0; updateStatus(); });
  function updateStatus(){ const t=$('soundStatusT'); if(t) t.textContent = (pack.count && usePack) ? 'Sounds: Enhanced Audio by frawzy' : 'Synthesized sounds'; }
  updateStatus();
  addEventListener('pointerdown', preloadPack, {once:true});
  // ---- public API
  const G = (id)=> (BLOCKS[id] && BLOCKS[id].sound) || 'stone';
  const ok = ()=> ensure() && ctx.state==='running';
  let caveT = 40+Math.random()*60, swimT=0,rainGain=null;
  return {
    rig(){ return ensure()&&ctx.state==='running'?{ctx,master,noiseBuf,env}:null; },
    hold(on){ held=!!on; if(!ctx) return; try{ if(held&&ctx.state==='running') ctx.suspend(); else if(!held&&ctx.state==='suspended') ctx.resume(); }catch(e){} },   // building blocks for section 57's weapon and siren voices
    get packCount(){ return pack.count; }, get decodedCount(){ return pack.decoded.size; }, get usePack(){ return usePack; }, set usePack(v){ usePack=v; updateStatus(); },
    setVolume(v){ if(master) master.gain.value=v; },
    blockBreak(id){ if(!ok()) return; const g=G(id), p=blockPitch(id)*rnd(0.06);
      if(g==='glass' && playPack('random/glass',0.9,p)) return;
      if(!playPack('dig/'+g, 1.0, p*0.85)) material(g,'break',p); },
    blockPlace(id){ if(!ok()) return; const g=G(id), p=blockPitch(id)*rnd(0.05); if(!playPack('dig/'+(g==='glass'?'stone':g), 0.9, p*0.8)) material(g,'place',p); },
    blockHit(id){ if(!ok()) return; const g=G(id), p=blockPitch(id)*rnd(0.05); if(!playPack('step/'+g, 0.25, p*0.55)) material(g,'hit',p*0.9); },
    step(id){ if(!ok() || id<=0) return; const g=G(id), p=blockPitch(id)*rnd(0.08); if(!playPack('step/'+g, 0.3, p)) material(g,'step',p); },
    jump(){ if(!ok()) return; const id=world.getBlock(Math.floor(player.pos.x),Math.floor(player.pos.y-0.2),Math.floor(player.pos.z)); if(id>0){ const g=G(id); if(!playPack('step/'+g,0.25,blockPitch(id))) material(g,'step',blockPitch(id)*1.1); } },
    land(dist){ if(!ok()) return; const id=world.getBlock(Math.floor(player.pos.x),Math.floor(player.pos.y-0.2),Math.floor(player.pos.z));
      if(dist>3.5 && player.mode==='survival'){ if(!playPack(dist>7?'damage/fallbig':'damage/fallsmall',0.9,1)) { noise(ctx.currentTime,0.18,'lowpass',260,1,0.9); } }
      else if(dist>1.2 && id>0){ const g=G(id); if(!playPack('step/'+g,0.4,blockPitch(id)*0.8)) material(g,'step',blockPitch(id)*0.8); } },
    hurt(){ if(!ok()) return; if(playPack('damage/hit',0.9,rnd(0.05))) return; const t=ctx.currentTime;
      tone(t,0.16,'sawtooth',300,140,0.25); noise(t,0.1,'bandpass',800,2,0.2); },
    splash(){ if(!ok()) return; if(playPack('liquid/splash',0.7,rnd(0.1))) return; const t=ctx.currentTime; noise(t,0.45,'lowpass',1400,0.7,0.6,0.01,0.7); noise(t+0.05,0.3,'bandpass',600,1,0.3); },
    swim(){ if(!ok()) return; if(playPack('liquid/swim',0.25,rnd(0.1))) return; noise(ctx.currentTime,0.25,'lowpass',700,0.8,0.18,0.05,0.6); },
    eat(){ if(!ok()) return; if(playPack('random/eat',0.5,rnd(0.15))) return; const t=ctx.currentTime; for(let k=0;k<3;k++) noise(t+k*0.03,0.03,'bandpass',1600+Math.random()*900,3,0.3); },
    burp(){ if(!ok()) return; if(playPack('random/burp',0.5,rnd(0.1))) return; const t=ctx.currentTime; tone(t,0.25,'sawtooth',110,80,0.18,0.02); },
    pop(){ if(!ok()) return; if(playPack('random/pop',0.2,rnd(0.3)*1.2)) return; tone(ctx.currentTime,0.08,'sine',520*rnd(0.2),980,0.12); },
    click(){ if(!ok()) return; if(playPack('random/click',0.4,1)) return; const t=ctx.currentTime; tone(t,0.03,'square',1500,900,0.12); },
    rain(strength){if(!ok())return;if(!rainGain){const source=ctx.createBufferSource();source.buffer=noiseBuf;source.loop=true;const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1900;rainGain=ctx.createGain();rainGain.gain.value=0;source.connect(filter);filter.connect(rainGain);rainGain.connect(master);source.start();}rainGain.gain.setTargetAtTime(strength*.12,ctx.currentTime,.4);},
    thunder(){if(!ok())return;if(!playPack('ambient/weather/thunder',.8,1)){noise(ctx.currentTime,2.3,'lowpass',260,.7,.7,.04);tone(ctx.currentTime,1.5,'sine',63,25,.3,.08);}},
    toolBreak(){if(!ok())return;if(!playPack('random/break',.6,1))material('wood','break',1.5);},
    xp(){if(!ok())return;if(!playPack('random/orb',.3,1))tone(ctx.currentTime,.12,'sine',700,1100,.15);},
    fuse(){if(!ok())return;if(!playPack('random/fuse',.7,1))noise(ctx.currentTime,1.5,'highpass',2000,1,.2,.03);},
    // Layered blast: sharp crack, mid body, sub-bass thump, falling rumble, rolling echo and
    // debris clatter. Sound arrives after the flash (343 m/s) and loses its highs with distance.
    explode(dist=0,power=4){if(!ok())return;const t=ctx.currentTime+Math.min(.7,dist/343),s=Math.sqrt(power/4),near=s/(1+dist*.045),cut=Math.max(380,18000/(1+dist*.13));
      const bus=ctx.createBiquadFilter();bus.type='lowpass';bus.frequency.value=cut;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;bus.connect(comp);comp.connect(master);
      const N=(dt,dur,type,f,q,vol,a=.002,rate=1,f1=0)=>{const src=ctx.createBufferSource();src.buffer=noiseBuf;src.playbackRate.value=rate;src.loop=true;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t+dt);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t+dt+dur);fl.Q.value=q;
        const g=ctx.createGain();env(g,t+dt,a,dur,vol);src.connect(fl);fl.connect(g);g.connect(bus);src.start(t+dt,Math.random()*.5);src.stop(t+dt+a+dur+.05);};
      const T=(dt,dur,type,f0,f1,vol,a=.003)=>{const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t+dt);o.frequency.exponentialRampToValueAtTime(f1,t+dt+dur);const g=ctx.createGain();env(g,t+dt,a,dur,vol);o.connect(g);g.connect(bus);o.start(t+dt);o.stop(t+dt+a+dur+.05);};
      if(dist<60&&playPack('random/explode',.75*near,.92+Math.random()*.12)){T(0,1.5,'sine',62,22,.9*near);N(.05,2.4,'lowpass',260,.9,.5*near,.02,.5,70);return;}
      N(0,.08,'highpass',2400,.7,.9*near*(dist<40?1:.3));                   // crack of the shock front
      N(0,.42,'bandpass',1100,.55,.95*near,.002,1,180);                       // blast body
      T(0,1.6,'sine',68,20,1.1*near);T(0,.3,'triangle',150,42,.45*near);     // chest thump
      N(.03,2.8,'lowpass',520,.8,.8*near,.012,.6,80);                         // rumble, darkening
      N(.3+dist*.004,2.2,'lowpass',240,1.1,.38*near*(dist>25?1.5:1),.35,.5);   // echo rolling off the land
      if(dist<35)for(let k=0;k<16;k++)N(.4+Math.random()*1.6,.05+Math.random()*.05,'bandpass',900+Math.random()*3000,2.5,(.05+Math.random()*.07)*near,.002,.8+Math.random()*.6);   // falling debris
    },
    // close to a blast: muffled hearing that slowly comes back, with a faint ringing
    deafen(k){if(!ok()||k<=0||!muffle)return;const t=ctx.currentTime;muffle.frequency.cancelScheduledValues(t);muffle.frequency.setValueAtTime(Math.max(260,1800*(1-k)),t+.02);muffle.frequency.exponentialRampToValueAtTime(22000,t+1.5+k*3.5);
      const o=ctx.createOscillator();o.type='sine';o.frequency.value=3700+Math.random()*500;const g=ctx.createGain();env(g,t+.05,.15,2.5+k*3,.035*k*CONFIG.volume);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+3+k*3.5);},
    shoot(){if(!ok())return;if(!playPack('random/bow',.5,1))noise(ctx.currentTime,.12,'bandpass',1200,1,.3);},
    // pos: where the mob is; voices fade out over 16 blocks (bosses carry to 32) and are silent beyond
    mob(kind, hurt=false, pos=null){ if(!ok()) return; let k=1;
      if(pos){const c=camera.position,d=Math.hypot(pos.x-c.x,(pos.y+1)-c.y,pos.z-c.z),R=MOB_DEFS[kind]?.boss?32:16;if(d>=R)return;k=Math.pow(1-d/R,1.6);if(k<.02)return;}
      if(playPack('mob/'+kind+'/'+(hurt?'hurt':'say'),.4*k,1))return;
      const t=ctx.currentTime,f={pig:155,cow:95,sheep:210,chicken:530,piglin:118,piglin_brute:92,zombified_piglin:84,hoglin:62,blaze:330,wither_skeleton:72,magma_cube:54,strider:190,prismoth:620,shardling:400,mossback:70,sporeling:260,cinder_beetle:300,ashwraith:110,frostkit:480,rimewalker:55,enderman:90,prism_stalker:100,glow_stalker:84,ash_stalker:76,rime_stalker:96}[kind]||140;
      tone(t,.18,hurt?'sawtooth':'triangle',hurt?f*1.7:f,f*.7,.13*k); noise(t,.08,'bandpass',f*4,2,.08*k);
    },
    ui(kind){ if(!ok()) return; const t=ctx.currentTime; if(kind==='chest'){ tone(t,0.25,'triangle',150,95,0.25,0.02); noise(t,0.2,'bandpass',300,3,0.2,0.02); } else { noise(t,0.08,'bandpass',500,1.5,0.25); } },
    update(dt){
      if(!ctx || ctx.state!=='running' || gameState!=='playing') return;
      if(player.eyeInWater!==this._under){ if(this._under!==undefined) playPack(player.eyeInWater?'ambient/underwater/enter':'ambient/underwater/exit',0.5,1); this._under=player.eyeInWater; }
      // swimming strokes
      if(player.inWater && Math.hypot(player.vel.x,player.vel.z)>1){ swimT-=dt; if(swimT<=0){ swimT=0.7; this.swim(); } }
      // rare cave ambience when deep underground and dark
      caveT-=dt;
      if(caveT<=0){ caveT=60+Math.random()*90;
        const p=player.pos, under = p.y<SEA-8 && world.getBlock(Math.floor(p.x),Math.floor(p.y)+6,Math.floor(p.z))>0;
        if(under && !playPack('ambient/cave/cave',0.6,1)){ const t=ctx.currentTime; noise(t,2.5,'lowpass',180,4,0.35,1.2,0.4); tone(t+0.5,2.2,'sine',70+Math.random()*30,50,0.12,0.8); }
      }
    },
  };
})();
events.onStep = ()=>{ const id=world.getBlock(Math.floor(player.pos.x),Math.floor(player.pos.y-0.2),Math.floor(player.pos.z)); sfx.step(id>0?id:world.getBlock(Math.floor(player.pos.x),Math.floor(player.pos.y),Math.floor(player.pos.z))); };
events.onSplash = ()=>sfx.splash();
const _origAdd = inv.add.bind(inv);
inv.add = function(id,count,source){ const left=_origAdd(id,count,source); if(gameState==='playing' && count>0){sfx.pop();checkAdvancement(id);} return left; };

/* =========================================================================
   22. SKY — day/night cycle, gradient dome, square sun & moon, stars,
       3D block clouds
   ========================================================================= */
// Real-time length of each part of the day, in seconds. Sunrise and sunset are the twilight
// windows (the sun within ±0.35 of the horizon, ±TWI of dayTime around 0 and 0.5); the clock runs
// at a different speed in each part so every part lasts exactly this long.
const DAY_PHASES={day:600,sunset:50,night:420,sunrise:50};
const DAY_LENGTH=DAY_PHASES.day+DAY_PHASES.sunset+DAY_PHASES.night+DAY_PHASES.sunrise;   // one full cycle
const DAY_TWI=Math.asin(.35)/(Math.PI*2);
function dayRate(t){t=((t%1)+1)%1;   // dayTime per real second at time of day t
 if(t<DAY_TWI||t>=1-DAY_TWI)return 2*DAY_TWI/DAY_PHASES.sunrise;
 if(t<.5-DAY_TWI)return (.5-2*DAY_TWI)/DAY_PHASES.day;
 if(t<.5+DAY_TWI)return 2*DAY_TWI/DAY_PHASES.sunset;
 return (.5-2*DAY_TWI)/DAY_PHASES.night;}
const sky = { group:new THREE.Group() };
const SKY_COL = {
  dayTop:new THREE.Color(0x6f9cff), dayHor:new THREE.Color(0xb9d3ff),
  nightTop:new THREE.Color(0x01020a), nightHor:new THREE.Color(0x0b1024),
  sunset:new THREE.Color(0xff8a3c),
};
function buildSky(){
  // gradient dome
  sky.domeU = { uTop:{value:new THREE.Color()}, uHor:{value:new THREE.Color()}, uSun:{value:new THREE.Vector3(1,0,0)}, uGlow:{value:new THREE.Color()}, uGlowAmt:{value:0},
    uSkyLut:U.uSkyLut, uExposure:U.uExposure, uSunRad:U.uSunRad, uTrueSun:U.uTrueSun, uAtmo:U.uAtmo, uHazeK:U.uHazeK, uTime:U.uTime, uUnderwater:U.uUnderwater, uFogColor:U.uFogColor,
    uCloudTex:{value:null}, uCloudOn:{value:0}, uFlat:{value:0} };
  sky.dome = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({ uniforms:sky.domeU, side:THREE.BackSide, depthWrite:false, depthTest:false, fog:false,
    vertexShader:`varying vec3 vDir; varying vec4 vClip; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); vClip=gl_Position; }`,
    fragmentShader:`uniform vec3 uTop,uHor,uSun,uGlow; uniform float uGlowAmt,uFlat; varying vec3 vDir; varying vec4 vClip;
      #ifdef ULTRA
      ${ULTRA_GLSL}
      uniform float uTime,uUnderwater; uniform vec3 uFogColor;
      #endif
      #ifdef VCLOUDS
      uniform sampler2D uCloudTex; uniform float uCloudOn;
      #endif
      void main(){ vec3 d=normalize(vDir);
      #ifdef ULTRA
        // physically based sky from the scattering LUT, plus a limb-darkened sun disk and its aureole
        if(uUnderwater>0.5){ gl_FragColor=enc(toLin(uFogColor)/uExposure,1.0); return; }
        // the End has no atmosphere: its own painted gradient, in linear light
        if(uFlat>0.5){ float hf=max(d.y,0.0); vec3 g=mix(uHor,uTop,pow(hf,0.55)); if(d.y<0.0) g=mix(uHor,uHor*0.4,min(-d.y*3.0,1.0)); gl_FragColor=enc(toLin(g)/uExposure,1.0); return; }
        { vec3 c=skyL(vec3(d.x,max(d.y,0.0),d.z)); c*=mix(1.0,0.55,smoothstep(0.0,-0.3,d.y));
        float mu=dot(d,uTrueSun), rs=0.018, a=acos(clamp(mu,-1.0,1.0));
        float disk=1.0-smoothstep(rs*0.9,rs,a), r=clamp(a/rs,0.0,1.0), limb=1.0-0.55*(1.0-sqrt(1.0-r*r));
        float hor=smoothstep(-0.004,0.006,d.y);
        c+=uSunRad*hor*(disk*limb*60.0+hgPhase(mu,0.993)*0.05+hgPhase(mu,0.9)*0.02);
        c+=(hash12(gl_FragCoord.xy+fract(uTime)*91.0)-0.5)/255.0/max(uExposure,1.0);
      #ifdef VCLOUDS
        // volumetric clouds (ray-marched at reduced resolution in spCloudPass): in-scattered light
        // plus transmittance; alpha lets the stars and moon drawn underneath show through clear sky
        if(uCloudOn>0.5){ vec4 cl=texture2D(uCloudTex,vClip.xy/vClip.w*0.5+0.5); vec3 e=min(cl.rgb,vec3(0.996)); float T=clamp(cl.a,0.0,1.0);
          gl_FragColor=vec4(enc(c*T+e/(1.0-e),1.0).rgb,pow(T,1.0/2.2)); return; }
      #endif
        gl_FragColor=enc(c,1.0); return; }
      #endif
        float h=max(d.y,0.0); vec3 c=mix(uHor,uTop,pow(h,0.55));
        if(d.y<0.0) c=mix(uHor, uHor*0.55, min(-d.y*4.0,1.0));
        float s=max(dot(d,normalize(uSun)),0.0); c=mix(c,uGlow, uGlowAmt*pow(s,6.0)*(1.0-h*0.8));
        gl_FragColor=vec4(c,1.0); }` }));
  sky.dome.renderOrder=-10; sky.dome.frustumCulled=false;
  sky.group.add(sky.dome);
  // square sun and moon (pixel art)
  const sunTex = new THREE.CanvasTexture(pxCanvas(32,32,g=>{ g.fillStyle='rgba(255,240,170,0.18)'; g.fillRect(0,0,32,32); g.fillStyle='rgba(255,236,150,0.35)'; g.fillRect(4,4,24,24); g.fillStyle='#fff8d0'; g.fillRect(8,8,16,16); g.fillStyle='#ffffff'; g.fillRect(10,10,12,12); }));
  const moonTex = new THREE.CanvasTexture(pxCanvas(32,32,g=>{ g.fillStyle='rgba(200,210,255,0.12)'; g.fillRect(2,2,28,28); g.fillStyle='#d8dce8'; g.fillRect(9,9,14,14); g.fillStyle='#b4b8c8'; [[11,11,3,3],[17,13,4,3],[12,18,3,3],[19,19,2,2],[15,10,2,1]].forEach(r=>g.fillRect(...r)); g.fillStyle='#eef0f8'; g.fillRect(9,9,14,1); g.fillRect(9,9,1,14); }));
  for(const t of [sunTex,moonTex]){ t.magFilter=t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; }
  const mk=(tex,size)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size), new THREE.MeshBasicMaterial({map:tex, transparent:true, depthWrite:false, depthTest:true, blending:THREE.AdditiveBlending, fog:false})); m.renderOrder=-9; m.frustumCulled=false; return m; };
  sky.sun = mk(sunTex, 120); sky.moon = mk(moonTex, 90);
  sky.group.add(sky.sun); sky.group.add(sky.moon);
  // stars
  const N=900, pos=new Float32Array(N*3), r=mulberry32(99);
  for(let i=0;i<N;i++){ let x,y,z,l; do{ x=r()*2-1; y=r()*2-1; z=r()*2-1; l=x*x+y*y+z*z; }while(l>1||l<0.1); l=Math.sqrt(l); pos[i*3]=x/l*500; pos[i*3+1]=y/l*500; pos[i*3+2]=z/l*500; }
  const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  sky.starMat = new THREE.PointsMaterial({color:0xffffff, size:1.6, sizeAttenuation:false, transparent:true, opacity:0, depthWrite:false, depthTest:true, fog:false});
  sky.stars = new THREE.Points(sg, sky.starMat); sky.stars.renderOrder=-9.5; sky.stars.frustumCulled=false;
  sky.starPivot = new THREE.Group(); sky.starPivot.add(sky.stars); sky.group.add(sky.starPivot);
  scene.add(sky.group);
  buildClouds();
}

// ---- the End's sky dressing (built on first visit): an eclipsed star whose corona turns slowly,
// two nebula veils, and motes of light drifting up past the player. Sky-only, so every End gets it.
function buildEndSky(){
 const G=new THREE.Group();G.renderOrder=-9;
 const cv=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;};
 const R=mulberry32(4242);
 // the eclipse: dark disc, a thin bright rim and a corona of streamers, all in one texture (normal blending, so the disc hides the stars)
 const corona=cv(256,256,(g,w)=>{const c=w/2,rd=c*.3;let gr=g.createRadialGradient(c,c,rd,c,c,c);gr.addColorStop(0,'rgba(200,255,245,.95)');gr.addColorStop(.07,'rgba(110,230,225,.6)');gr.addColorStop(.3,'rgba(100,80,210,.22)');gr.addColorStop(1,'rgba(40,10,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,w);
  g.globalCompositeOperation='lighter';for(let i=0;i<46;i++){const a=R()*6.283,l=c*(.5+R()*.48),wd=.012+R()*.03;g.beginPath();g.moveTo(c+Math.cos(a)*rd,c+Math.sin(a)*rd);g.lineTo(c+Math.cos(a-wd)*l,c+Math.sin(a-wd)*l);g.lineTo(c+Math.cos(a+wd)*l,c+Math.sin(a+wd)*l);g.closePath();
   const sg=g.createRadialGradient(c,c,rd,c,c,l);sg.addColorStop(0,'rgba(170,255,240,.32)');sg.addColorStop(1,'rgba(120,80,255,0)');g.fillStyle=sg;g.fill();}
  g.globalCompositeOperation='source-over';g.beginPath();g.arc(c,c,rd+2.5,0,6.283);g.fillStyle='rgba(225,255,250,1)';g.fill();g.beginPath();g.arc(c,c,rd,0,6.283);g.fillStyle='#030208';g.fill();});
 const add=(tex,size,blend,order)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:true,blending:blend,fog:false}));m.renderOrder=order;m.frustumCulled=false;G.add(m);return m;};
 const dir=new THREE.Vector3(-.82,.34,-.46).normalize();   // above the island as you step off the arrival platform
 const cor=add(corona,170,THREE.NormalBlending,-9.3);cor.position.copy(dir).multiplyScalar(430);
 const N=WORLDGEN.makeNoise(913);
 const veil=(cols,seedOff)=>cv(256,128,(g,w,h)=>{const img=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=N.fbm2(x/48+seedOff,y/30,4)*.5+.5,band=Math.sin(y/h*Math.PI),e=Math.min(1,Math.min(x,w-x)/40),a=Math.max(0,v-.38)*1.9*band*e,k=(y*w+x)*4,c=v>.62?cols[1]:cols[0];
  img.data[k]=c[0];img.data[k+1]=c[1];img.data[k+2]=c[2];img.data[k+3]=Math.min(255,a*170);}g.putImageData(img,0,0);});
 const v1=add(veil([[60,150,170],[150,110,230]],0),1,THREE.AdditiveBlending,-9.4);v1.scale.set(1100,420,1);v1.position.set(-260,140,-330);v1.lookAt(0,0,0);
 const v2=add(veil([[120,70,200],[70,190,180]],7),1,THREE.AdditiveBlending,-9.4);v2.scale.set(900,300,1);v2.position.set(380,60,240);v2.lookAt(0,0,0);
 const M=180,pos=new Float32Array(M*3),seedP=[];for(let i=0;i<M;i++)seedP.push([R()*64,R()*40,R()*64,.4+R()*.9]);
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const motes=new THREE.Points(pg,new THREE.PointsMaterial({color:0xa8fff0,size:.16,sizeAttenuation:true,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));motes.frustumCulled=false;scene.add(motes);
 sky.endFx=G;sky.endMotes={pts:motes,seed:seedP,t:0};G.userData={cor,face:[cor,v1,v2]};sky.group.add(G);
}
function endSkyFrame(dt,camPos){
 if(!sky.endFx)buildEndSky();sky.endFx.visible=true;sky.group.updateMatrixWorld();   // lookAt works in world space: face the camera every frame
 const U_=sky.endFx.userData;U_.spin=(U_.spin||0)+dt*.02;for(const m of U_.face)m.lookAt(camPos);U_.cor.rotateZ(U_.spin);
 const m=sky.endMotes;m.t+=dt;m.pts.visible=CONFIG.reduceMotion!==true;const a=m.pts.geometry.attributes.position;
 for(let i=0;i<m.seed.length;i++){const s=m.seed[i],w=(v,c,span)=>((v-c)%span+span*1.5)%span-span/2;
  a.setXYZ(i,camPos.x+w(s[0]+Math.sin(m.t*.2+i)*1.5,camPos.x,64),camPos.y+w(s[1]+m.t*s[3],camPos.y,40),camPos.z+w(s[2]+Math.cos(m.t*.17+i)*1.5,camPos.z,64));}
 a.needsUpdate=true;
}
{const _us=updateSky;updateSky=function(dt,camPos){_us(dt,camPos);if(world.dimension!=='end'&&sky.endMotes)sky.endMotes.pts.visible=false;};}
// ---- clouds: a 64x64 noise map of 12x12-block cells, 4 blocks thick, face-culled
const CLOUD_CELL=12, CLOUD_N=64, CLOUD_Y=122, CLOUD_H=4, CLOUD_SPAN=CLOUD_CELL*CLOUD_N;
function buildClouds(){
  const noise = WORLDGEN.makeNoise(777);
  const map=new Uint8Array(CLOUD_N*CLOUD_N);
  for(let z=0;z<CLOUD_N;z++) for(let x=0;x<CLOUD_N;x++){
    // tileable noise: sample on a torus
    const a=x/CLOUD_N*Math.PI*2, b=z/CLOUD_N*Math.PI*2;
    const v=noise.n3(Math.cos(a)*1.6, Math.sin(a)*1.6, Math.cos(b)*1.6+Math.sin(b)*0.7) + 0.5*noise.n3(Math.cos(a)*3.2+5, Math.sin(a)*3.2, Math.sin(b)*3.2);
    map[x+z*CLOUD_N] = v>0.28 ? 1 : 0;
  }
  const at=(x,z)=>map[((x%CLOUD_N)+CLOUD_N)%CLOUD_N + (((z%CLOUD_N)+CLOUD_N)%CLOUD_N)*CLOUD_N];
  const P=[], S=[], I=[];
  const quad=(pts,sh)=>{ const b=P.length/3; for(const p of pts){ P.push(p[0],p[1],p[2]); S.push(sh); } I.push(b,b+1,b+2,b,b+2,b+3); };
  const C=CLOUD_CELL, H=CLOUD_H;
  for(let z=0;z<CLOUD_N;z++) for(let x=0;x<CLOUD_N;x++){
    if(!at(x,z)) continue; const x0=x*C, x1=x0+C, z0=z*C, z1=z0+C;
    quad([[x0,H,z1],[x1,H,z1],[x1,H,z0],[x0,H,z0]],1.0);
    quad([[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]],0.72);
    if(!at(x+1,z)) quad([[x1,0,z1],[x1,0,z0],[x1,H,z0],[x1,H,z1]],0.86);
    if(!at(x-1,z)) quad([[x0,0,z0],[x0,0,z1],[x0,H,z1],[x0,H,z0]],0.86);
    if(!at(x,z+1)) quad([[x0,0,z1],[x1,0,z1],[x1,H,z1],[x0,H,z1]],0.92);
    if(!at(x,z-1)) quad([[x1,0,z0],[x0,0,z0],[x0,H,z0],[x1,H,z0]],0.92);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  geo.setAttribute('aShade',new THREE.Float32BufferAttribute(S,1));
  geo.setIndex(I.length>65535? new THREE.Uint32BufferAttribute(I,1) : new THREE.Uint16BufferAttribute(I,1));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(CLOUD_SPAN/2,0,CLOUD_SPAN/2), CLOUD_SPAN);
  sky.cloudU = { uCol:{value:new THREE.Color(1,1,1)}, uCam:{value:new THREE.Vector3()}, uFar:{value:300}, uFogColor:U.uFogColor,
    uSkyLut:U.uSkyLut, uExposure:U.uExposure, uSunRad:U.uSunRad, uTrueSun:U.uTrueSun, uAtmo:U.uAtmo, uHazeK:U.uHazeK, uAmb:U.uAmb, uCloudSun:{value:new THREE.Vector3()}, uWet:{value:0} };
  const mat=new THREE.ShaderMaterial({ uniforms:sky.cloudU, transparent:true, depthWrite:true, extensions:{derivatives:true},
    vertexShader:`attribute float aShade; varying float vS; varying vec3 vW; void main(){ vS=aShade; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`uniform vec3 uCol,uCam,uFogColor; uniform float uFar; varying float vS; varying vec3 vW;
      #ifdef ULTRA
      ${ULTRA_GLSL}
      uniform vec3 uAmb[6],uCloudSun; uniform float uWet;
      #endif
      void main(){ float d=length(vW.xz-uCam.xz); float a=0.82*(1.0-smoothstep(uFar*0.55,uFar,d)); if(a<0.01) discard;
      #ifdef ULTRA
        // clouds lit by the sunlight that reaches their altitude (it stays golden/pink after sunset
        // on the ground), wrap-lit and brightened by forward scattering when you look toward the sun
        { vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,uCam-vW)<0.0) N=-N;
        vec3 V=normalize(vW-uCam), L=uTrueSun.y>-0.2?uTrueSun:-uTrueSun;
        float wrap=clamp(dot(N,L)*0.5+0.5,0.0,1.0), self=mix(0.45,1.0,clamp(N.y*0.5+0.5,0.0,1.0));
        float fwd=hgPhase(dot(V,L),0.55)*4.0+0.6;
        vec3 sun=uCloudSun*(wrap*0.75+0.25)*self*fwd*0.85;
        vec3 amb=(uAmb[2]*max(N.y,0.0)+(uAmb[0]+uAmb[1]+uAmb[4]+uAmb[5])*0.25*(1.0-abs(N.y))+uAmb[3]*max(-N.y,0.0))*1.25;
        vec3 c=(sun*(1.0-uWet*0.85)+amb)*0.95*mix(0.8,1.0,vS);
        float dist=length(vW-uCam), T=exp(-dist*uHazeK*0.55); vec3 sk=skyL(vec3(V.x,max(V.y,0.0),V.z));
        c=mix(c*T+sk*(1.0-T),sk,smoothstep(uFar*0.3,uFar,d)*0.7);
        gl_FragColor=enc(c,a*mix(1.0,0.9,uWet)); return; }
      #endif
        vec3 c=mix(uCol*vS, uFogColor, smoothstep(uFar*0.3,uFar,d)*0.6); gl_FragColor=vec4(c,a); }` });
  sky.clouds=[]; for(let i=0;i<4;i++){ const m=new THREE.Mesh(geo,mat); m.renderOrder=2; scene.add(m); sky.clouds.push(m); }
  sky.cloudDrift=0;
}
const _tmpC=new THREE.Color(),_sunDir=new THREE.Vector3();
function updateSky(dt, camPos){
  const nether=world.dimension==='nether';sky.group.visible=!nether;U.uAmbient.value=nether?.14:0;
  if(world.dimension==='end'||world.dimension==='outerend'){
    for(const cloud of sky.clouds)cloud.visible=false;sky.sun.visible=sky.moon.visible=false;sky.group.position.copy(camPos);
    // the End's own sky: a deep teal-violet void, an eclipsed star with a slow corona, nebula veils and drifting motes
    sky.domeU.uTop.value.setRGB(.035,.035,.1);sky.domeU.uHor.value.setRGB(.13,.21,.25);sky.domeU.uGlowAmt.value=0;sky.domeU.uFlat.value=1;sky.starMat.opacity=.95;sky.starPivot.rotation.z+=dt*.006;
    U.uSky.value=.85;U.uSkyTint.value.setRGB(.86,.92,1);U.uAmbient.value=.25;U.uFogColor.value.copy(sky.domeU.uHor.value);endSkyFrame(dt,camPos);if(world.dimension==='outerend')realmSkyFrame(dt,camPos);sfx.rain(0);sfx.update(dt);return;
  }
  sky.sun.visible=sky.moon.visible=true;sky.domeU.uFlat.value=0;if(sky.endFx)sky.endFx.visible=false;
  if(nether){
    for(const cloud of sky.clouds)cloud.visible=false;
    scene.background.setRGB(.17,.045,.025);U.uFogColor.value.copy(scene.background);U.uFog.value.set(12,CONFIG.renderDistance*16*.9);U.uSky.value=.35;U.uSkyTint.value.setRGB(1,.65,.45);sfx.rain(0);sfx.update(dt);return;
  }

  if(!world.dayLock){ dayTime = (dayTime + dt*dayRate(dayTime)); if(dayTime>=1){ dayTime-=1; dayCount++; } }   // frozen from the pause menu or /time lock
  const a=dayTime*Math.PI*2, sunY=Math.sin(a);
  const sunDir=_sunDir.set(Math.cos(a), sunY, 0.18).normalize();
  const day = THREE.MathUtils.smoothstep(sunY,-0.18,0.22);          // 0 night .. 1 day
  const twilight = Math.max(0, 1-Math.abs(sunY)/0.35) * (Math.cos(a)>-2?1:0);
  sky.group.position.copy(camPos);
  sky.domeU.uTop.value.copy(SKY_COL.nightTop).lerp(SKY_COL.dayTop, day);
  sky.domeU.uHor.value.copy(SKY_COL.nightHor).lerp(SKY_COL.dayHor, day);
  sky.domeU.uHor.value.lerp(SKY_COL.sunset, twilight*0.45);
  sky.domeU.uSun.value.copy(sunDir); sky.domeU.uGlow.value.copy(SKY_COL.sunset); sky.domeU.uGlowAmt.value = twilight*0.85;
  sky.group.updateMatrixWorld();
  sky.sun.position.copy(sunDir).multiplyScalar(450); sky.sun.lookAt(camPos);
  sky.moon.position.copy(sunDir).multiplyScalar(-450); sky.moon.lookAt(camPos);
  sky.starMat.opacity = Math.max(0, 1-day*1.6) * 0.9;
  sky.starPivot.rotation.z = a;
  // world lighting
  U.uSky.value = 0.16 + 0.84*day;
  U.uSkyTint.value.setRGB(1, 1-twilight*0.12, 1-twilight*0.22);
  if(player.eyeInWater && gameState!=='title'){
    U.uFogColor.value.setRGB(0.07,0.17,0.45).multiplyScalar(0.3+0.7*day); U.uFog.value.set(1, 22);
  } else U.uFogColor.value.copy(sky.domeU.uHor.value);
  // clouds
  const show = CONFIG.clouds;
  sky.cloudDrift += dt*1.4;
  const R=CONFIG.renderDistance*16;
  sky.cloudU.uCam.value.copy(camPos); sky.cloudU.uFar.value = Math.max(220, R*1.6);
  sky.cloudU.uCol.value.setRGB(1,1,1).multiplyScalar(0.12+0.88*day).lerp(_tmpC.setRGB(1,0.78,0.62), twilight*0.35*day);
  const ox = Math.floor((camPos.x - sky.cloudDrift)/CLOUD_SPAN - 0.5)*CLOUD_SPAN + sky.cloudDrift, oz = Math.floor(camPos.z/CLOUD_SPAN - 0.5)*CLOUD_SPAN;
  sky.clouds.forEach((m,i)=>{ m.visible=show; m.position.set(ox+(i&1)*CLOUD_SPAN, CLOUD_Y, oz+(i>>1)*CLOUD_SPAN); });
  sfx.update(dt);
}
// underwater: camera crossing the water surface
let wasUnder=false;


/* =========================================================================
   23. FIRST-PERSON HELD ITEM — 3D block, extruded pixel sprite, or bare arm,
       drawn in its own scene so it never clips into walls
   ========================================================================= */
const held = { scene:new THREE.Scene(), cam:new THREE.PerspectiveCamera(70, innerWidth/innerHeight, 0.01, 10), cache:new Map(), mesh:null, id:-1, equip:1, light:1, lightT:0 };
held.scene.add(held.cam);
addEventListener('resize', ()=>{ held.cam.aspect=innerWidth/innerHeight; held.cam.updateProjectionMatrix(); if(pPoints) pPoints.material.uniforms.uScale.value=innerHeight*0.5; });
let heldMat=null;
function heldMaterial(){ return heldMat || (heldMat = new THREE.MeshBasicMaterial({ map:atlasTex, vertexColors:true, alphaTest:0.5, side:THREE.DoubleSide })); }
function tileRectUV(tile){ const tu=(tile&15)/16, tv=(tile>>4)/ATLAS_ROWS; return [tu,tv]; }
function buildHeldBlock(id){
  const P=[],UV=[],C=[],I=[];
  const shades=[0.6,0.6,1.0,0.5,0.8,0.8];
  const b=BLOCKS[id];
  const boxes=SHAPE_CACHE[id]||FULL_SHAPE;
  for(const box of boxes)FACES.forEach((f,fi)=>{
    const tile=FACE_TILE[id*6+(fi===4 && b.facing!==undefined ? FACING_FACE[b.facing] : fi)];
    const [tu,tv]=tileRectUV(tile), base=P.length/3, s=shades[fi];
    f.c.forEach((c,k)=>{ P.push(lerp(box[0],box[3],c[0])-.5,lerp(box[1],box[4],c[1])-.5,lerp(box[2],box[5],c[2])-.5); const uv=UVS[k]; UV.push(tu+uv[0]/16, tv+(1-uv[1])/ATLAS_ROWS); C.push(s,s,s); });
    I.push(base,base+1,base+2,base,base+2,base+3);
  });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I);
  return new THREE.Mesh(g, heldMaterial());
}
function buildHeldSprite(tileName){
  // every opaque pixel becomes a 1/16 voxel: front/back faces plus edge walls
  const cv=TILE_CANVAS[tileName], d=cv.getContext('2d').getImageData(0,0,16,16).data, tile=TEX[tileName];
  const [tu,tv]=tileRectUV(tile), op=(x,y)=> x>=0&&y>=0&&x<16&&y<16 && d[(y*16+x)*4+3]>127;
  const P=[],UV=[],C=[],I=[], s=1/16, t=s*0.5;
  const q=(pts,u,v,sh)=>{ const b=P.length/3; for(const p of pts){ P.push(p[0],p[1],p[2]); UV.push(u,v); C.push(sh,sh,sh); } I.push(b,b+1,b+2,b,b+2,b+3); };
  for(let y=0;y<16;y++) for(let x=0;x<16;x++){ if(!op(x,y)) continue;
    const x1=0.5-x*s, x0=x1-s, y1=0.5-y*s, y0=y1-s, u=tu+(x+0.5)/256, v=tv+(y+0.5)/(ATLAS_ROWS*16);
    q([[x0,y0,t],[x1,y0,t],[x1,y1,t],[x0,y1,t]],u,v,0.7);
    q([[x1,y0,-t],[x0,y0,-t],[x0,y1,-t],[x1,y1,-t]],u,v,1);
    if(!op(x+1,y)) q([[x0,y0,-t],[x0,y0,t],[x0,y1,t],[x0,y1,-t]],u,v,0.6);
    if(!op(x-1,y)) q([[x1,y0,t],[x1,y0,-t],[x1,y1,-t],[x1,y1,t]],u,v,0.6);
    if(!op(x,y-1)) q([[x0,y1,t],[x1,y1,t],[x1,y1,-t],[x0,y1,-t]],u,v,0.9);
    if(!op(x,y+1)) q([[x0,y0,-t],[x1,y0,-t],[x1,y0,t],[x0,y0,t]],u,v,0.5);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I);
  return new THREE.Mesh(g, heldMaterial());
}
function heldMeshFor(id){
  if(held.cache.has(id)) return held.cache.get(id);
  let m, kind;
  if(id===0){ m=buildArm(); kind='arm'; }
  else if(!BLOCKS[id]){ m=buildHeldSprite('item_'+ITEMS[id].icon); kind=ITEMS[id].tool?'tool':'item'; }
  else { const b=BLOCKS[id]; if(b.plant||b.model==='torch'||b.model==='flat'||b.liquid){ m=buildHeldSprite(b.liquid?b.tex.all:TEX_NAME[FACE_TILE[id*6]]); kind='item'; } else { m=buildHeldBlock(id); kind='block'; } }
  const o={mesh:m, kind}; held.cache.set(id,o); return o;
}
function localBrightness(){
  // the light where the player's eyes are (same sampler as mobs and dropped items)
  const p=player.pos; return clamp(lightAt(p.x,p.y+1.6,p.z), 0.06, 1);
}
function updateHeld(dt){
  const id=inv.heldId();
  if(id!==held.id){ held.id=id; held.equip=0;
    if(held.mesh) held.cam.remove(held.mesh);
    const o=heldMeshFor(id); held.mesh=o.mesh; held.kind=o.kind; held.cam.add(held.mesh); }
  held.equip=Math.min(1, held.equip+dt*5);
  held.lightT-=dt; if(held.lightT<=0){ held.lightT=0.25; held.target=localBrightness(); }
  held.light += ((held.target||1)-held.light)*Math.min(1,dt*6);
  held.drink=lerp(held.drink||0,potionUse>0?1:0,Math.min(1,dt*12));
}
const _hq=new THREE.Quaternion(), _hq2=new THREE.Quaternion(), _he=new THREE.Euler(), _hv=new THREE.Vector3(), DEG=Math.PI/180;
function hRot(q, x, y, z){ q.multiply(_hq2.setFromEuler(_he.set(x*DEG, y*DEG, z*DEG, 'XYZ'))); return q; }
function renderHeld(){
  if(cameraMode>0||!held.mesh || $('hud').style.opacity==='0') return;
  const sw = held.forceP!==undefined ? held.forceP : swingT;
  const m=held.mesh, p=sw<1 ? sw : 0, sp=Math.sqrt(p);
  const hv=Math.hypot(player.vel.x,player.vel.z), bobA = (CONFIG.bob && player.onGround) ? Math.min(hv/5.6,1) : 0;
  const bx=Math.sin(player.bob)*0.035*bobA, by=-Math.abs(Math.cos(player.bob))*0.03*bobA;
  const eq=(1-held.equip)*0.6;
  if(held.drink>.01&&held.kind!=='arm'){   // drinking: the bottle tips up toward the mouth with a little glug wobble
    const k=held.drink,w=Math.sin(performance.now()*.025)*.02*k;
    m.position.set(0.56-0.3*k+bx, -0.52+0.2*k+w+by-eq, -0.72-0.25*k);_hq.identity();hRot(_hq,0,-45+20*k,0);hRot(_hq,-35*k,0,0);hRot(_hq,0,0,30*k);m.quaternion.copy(_hq);m.scale.setScalar(.6);}
  else if(held.kind==='arm'){
    // bare hand: shoulder at the lower right, the fist jabs forward and sweeps in toward the crosshair
    const f=Math.sin(sp*Math.PI), g2=Math.sin(p*Math.PI);
    m.position.set(0.62 - 0.22*f + bx, -0.6 + 0.07*f + by - eq, -0.22 - 0.3*g2);
    _hq.identity(); hRot(_hq, 0, 20 + 32*f, 0); hRot(_hq, 26 - 14*f, 0, 0); hRot(_hq, 0, 0, -12*Math.sin(p*p*Math.PI));
    m.quaternion.copy(_hq); m.scale.setScalar(1);
  } else {
    // items and blocks: offset arc, then the downward "chop" rotation toward the crosshair
    let px=0.56 - 0.4*Math.sin(sp*Math.PI), py=-0.52 + 0.2*Math.sin(sp*Math.PI*2) - eq, pz=-0.72 - 0.2*Math.sin(p*Math.PI);
    if(player.eatT>0){ const e=Math.min(1,player.eatT*4); px-=0.32*e; py+=0.12*e+Math.abs(Math.cos(player.eatT*14))*0.05; pz+=0.1*e; }
    _hq.identity(); hRot(_hq,0, 45 - Math.sin(p*p*Math.PI)*20, 0);
    const f=Math.sin(sp*Math.PI); hRot(_hq,0,0,-f*20); hRot(_hq,-f*80,0,0); hRot(_hq,0,-45,0);
    // per-kind display pose (applied after the swing)
    if(held.kind==='block'){ _hv.set(0,0,0); hRot(_hq,0,45,0); m.scale.setScalar(0.4); }
    else { _hv.set(1.13/16, 3.2/16, 1.13/16).applyQuaternion(_hq); hRot(_hq,0,-90,25); m.scale.setScalar(0.68); }
    if(held.kind==='block') _hv.set(0,0,0);
    m.quaternion.copy(_hq); m.position.set(px+bx+_hv.x, py+by+_hv.y, pz+_hv.z);
  }
  const L=held.light; if(m.material.color) m.material.color.setRGB(L,L,L);
  renderer.autoClear=false; renderer.clearDepth(); renderer.render(held.scene, held.cam); renderer.autoClear=true;
}

// ---- offhand in first person: whatever is in the offhand slot sits at the lower left, mirrored;
// a shield comes up to the middle while you block with it (right mouse held)
const offHeld={g:new THREE.Group(),id:-1,mesh:null,kind:null,equip:1,raise:0};held.cam.add(offHeld.g);
function updateOffHeld(dt){
 const id=offhand[0]?.id||0;
 if(id!==offHeld.id){offHeld.id=id;offHeld.equip=0;if(offHeld.mesh)offHeld.g.remove(offHeld.mesh);offHeld.mesh=null;
  if(id){const o=heldMeshFor(id);offHeld.mesh=new THREE.Mesh(o.mesh.geometry,o.mesh.material);offHeld.kind=o.kind;offHeld.g.add(offHeld.mesh);}}
 offHeld.equip=Math.min(1,offHeld.equip+dt*5);
 const blocking=id===B.shield&&mouse.right&&gameState==='playing';offHeld.raise+=((blocking?1:0)-offHeld.raise)*Math.min(1,dt*14);
 const m=offHeld.mesh;offHeld.g.visible=!!m&&cameraMode===0;if(!m)return;
 const hv=Math.hypot(player.vel.x,player.vel.z),bobA=(CONFIG.bob&&player.onGround)?Math.min(hv/5.6,1):0;
 const bx=-Math.sin(player.bob)*0.035*bobA,by=-Math.abs(Math.cos(player.bob))*0.03*bobA,eq=(1-offHeld.equip)*0.6,k=offHeld.raise;
 _hq.identity();
 if(id===B.shield){m.scale.set(1.05,1.05,1.05);hRot(_hq,0,12-12*k,0);m.quaternion.copy(_hq);m.position.set(-0.62+0.3*k+bx,-0.5+0.2*k+by-eq,-0.8+0.2*k);}
 else if(offHeld.kind==='block'){hRot(_hq,0,-45,0);m.quaternion.copy(_hq);m.scale.setScalar(0.4);m.position.set(-0.56+bx,-0.52+by-eq,-0.72);}
 else{hRot(_hq,0,90,-25);m.quaternion.copy(_hq);m.scale.set(-0.68,0.68,0.68);_hv.set(-1.13/16,3.2/16,1.13/16);m.position.set(-0.56+bx+_hv.x,-0.52+by-eq+_hv.y,-0.72+_hv.z);}
}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);updateOffHeld(dt);};}

/* =========================================================================
   25. DROPPED ITEMS — small spinning items that bounce, float, merge and get
       picked up when the player walks over them
   ========================================================================= */
const itemEntities = [];
const ITEM_MAX = 300, ITEM_LIFE = 300, ITEM_R = 0.125;
const itemGroup = new THREE.Group(); scene.add(itemGroup);
// Light at a point for sprites, items and mobs. Samples the light levels the mesher computed (chunk.blockLight:
// low nibble block light, high nibble sky light) so mobs match the terrain they stand on; the old "is any opaque
// block above me" test turned mobs black under branches, fast-leaves canopies and overhangs below sea level.
const LIGHT_GAMMA=.5;   // shared with the chunk shaders (U.uGamma): 0 = Minecraft "moody" curve, 1 = linear
const lightCurve=(v,g=LIGHT_GAMMA)=>{v=clamp(v,0,1);return v/(4-3*v)*(1-g)+v*g;};   // block light uses g=.65 (as in the shaders)
function lightLevels(bx,by,bz){
  if(by<0||by>=CH) return by>=CH?{s:15,b:0}:null;
  const c=world.get(bx>>4,bz>>4), L=c&&c.blockLight; if(!L) return null;
  const at=(x,y,z)=>{ if(y<0||y>=CH) return y>=CH?240:0; const cc=world.get(x>>4,z>>4), LL=cc&&cc.blockLight; return LL?LL[(x&15)+((z&15)<<4)+(y<<8)]:-1; };
  let v=L[(bx&15)+((bz&15)<<4)+(by<<8)];
  const id=world.getBlock(bx,by,bz);
  if(id>0&&BLOCKS[id]&&BLOCKS[id].opaque){   // sample point is inside a solid block: borrow the brightest open neighbour, one level dimmer
    let s=0,b=0; for(const [dx,dy,dz] of [[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]]){ const n=at(bx+dx,by+dy,bz+dz); if(n<0) continue; s=Math.max(s,(n>>4)-1); b=Math.max(b,(n&15)-1); }
    return {s,b};
  }
  return {s:v>>4,b:v&15};
}
function lightAt(x,y,z){
  const bx=Math.floor(x), by=Math.floor(y), bz=Math.floor(z), dim=world.dimension||'overworld';
  const floor=Math.max(player.effects?.night_vision>0?.8:0,dim==='nether'?.18:dim==='end'||dim==='outerend'?.35:.09);
  const lv=lightLevels(bx,by,bz);
  if(lv){ const sky=lightCurve(lv.s/15*U.uSky.value), blk=lightCurve(lv.b/15,.65); return clamp(Math.max(floor,sky,blk),.05,1); }
  // chunk not meshed yet: rough column test
  let open=true; for(let yy=by+1;yy<CH;yy++){ const id=world.getBlock(bx,yy,bz); if(id>0 && BLOCKS[id].opaque){ open=false; break; } }
  let bl=0; const cx=bx>>4, cz=bz>>4;
  for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){ const c=world.get(cx+dx,cz+dz); if(!c||!c.emitters.size) continue;
    for(const li of c.emitters){ const ex=(cx+dx)*16+(li&15), ez=(cz+dz)*16+((li>>4)&15), ey=li>>8; bl=Math.max(bl,(BLOCKS[c.data[li]].light-Math.abs(ex-bx)-Math.abs(ey-by)-Math.abs(ez-bz))/15); } }
  return clamp(Math.max(floor,open ? U.uSky.value : 0.4*U.uSky.value, lightCurve(bl,.65)), 0.05, 1);
}
function makeItemVisual(id, count){
  const o=heldMeshFor(id), isBlock = o.kind==='block', g=new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map:atlasTex, vertexColors:true, alphaTest:0.5, side:THREE.DoubleSide });
  const copies = count>=17 ? 3 : (count>=2 ? 2 : 1);
  for(let i=0;i<copies;i++){
    const m=new THREE.Mesh(o.mesh.geometry, mat);
    m.scale.setScalar(isBlock ? 0.25 : 0.42);
    m.position.set(i*0.06, (isBlock?0.125:0.21) + i*0.04, -i*0.06);
    g.add(m);
  }
  g.userData.mat=mat; return g;
}
function spawnItem(id, count, x, y, z, scatter,stack=null){
  if(!id || count<=0) return null;
  if(itemEntities.length>=ITEM_MAX) removeItem(itemEntities[0]);
  const e = { id, count, en:stack?.en?{...stack.en}:undefined,d:ITEMS[id]?.durability?(stack?.d??ITEMS[id].durability):undefined, pos:new THREE.Vector3(x,y,z),
    vel:new THREE.Vector3((Math.random()-0.5)*(scatter?5:2), 2.2+Math.random()*(scatter?3:1.5), (Math.random()-0.5)*(scatter?5:2)),
    age:0, delay:0.5, spin:Math.random()*Math.PI*2, phase:Math.random()*6.28, onGround:false, lightT:0, mergeT:Math.random()*0.5 };
  e.mesh = makeItemVisual(id, count); itemGroup.add(e.mesh);
  e.light = lightAt(x,y,z); e.mesh.userData.mat.color.setScalar(e.light);
  itemEntities.push(e); return e;
}
function throwItem(id, count,stack=null){ // from the player's eyes, in the look direction
  const d=new THREE.Vector3(); camera.getWorldDirection(d);
  const e=spawnItem(id, count, camera.position.x+d.x*0.3, camera.position.y-0.3+d.y*0.3, camera.position.z+d.z*0.3,false,stack);
  if(e){ e.vel.set(d.x*6+player.vel.x*0.5, d.y*6+1.5, d.z*6+player.vel.z*0.5); e.delay=2; }
  return e;
}
function removeItem(e){ const i=itemEntities.indexOf(e); if(i>=0) itemEntities.splice(i,1); itemGroup.remove(e.mesh); e.mesh.userData.mat.dispose(); }
function clearItems(){ while(itemEntities.length) removeItem(itemEntities[itemEntities.length-1]); }
function itemSolid(x,y,z){ const id=world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z)); return id<0 || (id>0 && BLOCKS[id].solid); }
function updateItems(dt){
  const t=U.uTime.value;
  for(let i=itemEntities.length-1;i>=0;i--){
    const e=itemEntities[i], p=e.pos, v=e.vel;
    e.age+=dt; e.delay-=dt;
    if(e.age>ITEM_LIFE || p.y<-20){ removeItem(e); continue; }
    if(world.getBlock(Math.floor(p.x),64,Math.floor(p.z))<0){ continue; }   // chunk not loaded: freeze
    // pickup: anything inside the player's box grown by 1 block sideways and 0.5 up/down
    // flies to the player and is collected
    const canPick = e.delay<=0 && gameState==='playing' && player.health>0 && player.mode!=='spectator';
    const pp=player.pos;
    if(canPick && !e.fly && Math.abs(p.x-pp.x)<PW+1 && Math.abs(p.z-pp.z)<PW+1 && p.y>pp.y-0.75 && p.y<pp.y+PH+0.5 && inventoryRoomFor(e.id)) e.fly=0.0001;
    if(e.fly){
      e.fly+=dt; const k=Math.min(1,dt*18);
      p.x+= (pp.x-p.x)*k; p.y+= (pp.y+0.6-p.y)*k; p.z+= (pp.z-p.z)*k;
      e.mesh.position.copy(p); e.mesh.rotation.y = e.spin + t*1.6;
      if(e.fly>0.12){
        const left = inv.add(e.id, e.count,e);
        if(left<=0){ removeItem(e); continue; }
        e.count=left; e.fly=0; e.delay=1; itemGroup.remove(e.mesh); e.mesh.userData.mat.dispose(); e.mesh=makeItemVisual(e.id,e.count); itemGroup.add(e.mesh);
      }
      continue;
    }
    // physics
    const inWater = BLOCKS[world.getBlock(Math.floor(p.x),Math.floor(p.y+0.1),Math.floor(p.z))]?.fluid==='water';
    if(inWater){ v.y += (3 - v.y)*Math.min(1,dt*2); v.x*=Math.pow(0.3,dt); v.z*=Math.pow(0.3,dt); }
    else v.y -= 24*dt;
    v.y=Math.max(v.y,-40);
    // inside a block (e.g. a block placed on top): pop upward
    if(itemSolid(p.x,p.y+0.05,p.z)){ p.y = Math.floor(p.y+0.05)+1.001; v.y=Math.max(v.y,0); }
    let ny=p.y+v.y*dt; e.onGround=false;
    if(v.y<0 && itemSolid(p.x,ny,p.z)){ ny=Math.floor(ny)+1; v.y = Math.abs(v.y)>3 ? -v.y*0.25 : 0; e.onGround=v.y===0; }
    else if(v.y>0 && itemSolid(p.x,ny+ITEM_R*2,p.z)){ ny=p.y; v.y=0; }
    p.y=ny;
    const nx=p.x+v.x*dt; if(itemSolid(nx+Math.sign(v.x)*ITEM_R,p.y+0.05,p.z)) v.x*=-0.3; else p.x=nx;
    const nz=p.z+v.z*dt; if(itemSolid(p.x,p.y+0.05,nz+Math.sign(v.z)*ITEM_R)) v.z*=-0.3; else p.z=nz;
    if(e.onGround){ const f=Math.pow(0.002,dt); v.x*=f; v.z*=f; }
    // merge with identical stacks nearby
    e.mergeT-=dt;
    if(e.mergeT<=0){ e.mergeT=0.5;
      for(let j=i-1;j>=0;j--){ const o=itemEntities[j]; if(!stacksMatch(o,e) || o.count+e.count>maxStack(e.id)) continue;
        if(o.pos.distanceToSquared(p)<0.6*0.6){ o.count+=e.count; o.delay=Math.max(o.delay,e.delay); o.age=Math.min(o.age,e.age);
          itemGroup.remove(o.mesh); o.mesh.userData.mat.dispose(); o.mesh=makeItemVisual(o.id,o.count); itemGroup.add(o.mesh); o.mesh.userData.mat.color.setScalar(o.light);
          removeItem(e); break; } }
      if(!itemEntities.includes(e)) continue;
    }
    // visuals: spin and bob, lit like the spot it lies on
    e.lightT-=dt; if(e.lightT<=0){ e.lightT=0.5; e.light=lightAt(p.x,p.y+0.2,p.z); e.mesh.userData.mat.color.setScalar(e.light); }
    e.mesh.position.set(p.x, p.y + 0.05 + Math.sin(t*2.2+e.phase)*0.06 + 0.06, p.z);
    e.mesh.rotation.y = e.spin + t*1.6;
  }
}
function inventoryCapacity(id){let n=0;for(const st of inv.slots)if(!st)n+=maxStack(id);else if(stacksMatch(st,makeStack(id)))n+=maxStack(id)-st.count;return n;}
function inventoryRoomFor(id){ for(let i=0;i<36;i++){ const s=inv.slots[i]; if(!s || (s.id===id && s.count<maxStack(id))) return true; } return false; }

/* =========================================================================
   24. RECIPE BOOK — shows what can be crafted and fills the grid on click
   ========================================================================= */
let recipeBookOpen=false, recipePage=0, recipeQuery='', recipeCanOnly=false;
const RB_ICON = ()=> GUI.book || (GUI.book = artCanvas(['................','..oooooooooooo..','.oGGGGGGGGGGGGo.','.oGLLLLLLLLLLGo.','.oGLGGGGGGGGLGo.','.oGLGWWWWWWGLGo.','.oGLGGGGGGGGLGo.','.oGLGWWWWWGGLGo.','.oGLGGGGGGGGLGo.','.oGLLLLLLLLLLGo.','.oGGGGGGGGGGGGo.','.oPPPPPPPPPPPPo.','.oPPPPPPPPPPPPo.','..oooooooooooo..'],{o:'#1a2a10',G:'#3c8a2a',L:'#62b84a',W:'#e8e8d0',P:'#e0d8c0'}).toDataURL());
function invCounts(){ const m=new Map(); const add=(s)=>{ if(s) m.set(s.id,(m.get(s.id)||0)+s.count); }; inv.slots.forEach(add); (guiOpen==='table'?craftGrid3:craftGrid2).forEach(add); return m; }
function recipeCells(r){ // -> list of [cellIndexInPattern(x,y), candidates]
  if(r.shapeless) return r.shapeless.map((id,i)=>[i,0,[id]]);
  const out=[]; r.pattern.forEach((row,y)=>{ for(let x=0;x<row.length;x++){ const ch=row[x]; if(ch!==' ') out.push([x,y,r.key[ch]]); } }); return out;
}
function recipeFits(r,n){ if(r.shapeless) return r.shapeless.length<=n*n; return r.pattern.length<=n && Math.max(...r.pattern.map(s=>s.length))<=n; }
function canCraft(r, counts){ const c=new Map(counts); for(const [, , cands] of recipeCells(r)){ const id=cands.find(i=>(c.get(i)||0)>0); if(id===undefined) return false; c.set(id,c.get(id)-1); } return true; }
function fillRecipe(r){
  const n = guiOpen==='table'?3:2, grid = guiOpen==='table'?craftGrid3:craftGrid2;
  for(let i=0;i<grid.length;i++) if(grid[i]){ const left=inv.add(grid[i].id,grid[i].count,grid[i]);if(left)throwItem(grid[i].id,left,grid[i]); grid[i]=null; }
  if(!canCraft(r, invCounts())) return;
  for(const [x,y,cands] of recipeCells(r)){
    const id=cands.find(i=>inv.slots.some(s=>s&&s.id===i));
    const si=inv.slots.findIndex(s=>s&&s.id===id); const s=inv.slots[si]; s.count--; if(s.count<=0) inv.slots[si]=null;
    const idx = r.shapeless ? x : y*n+x; grid[idx]={id,count:1};
  }
}
function buildRecipeBook(wrap, panelH){
  const n = guiOpen==='table'?3:2;
  const counts=invCounts(),q=recipeQuery.trim().toLowerCase();
  const list = RECIPES.filter(r=>recipeFits(r,n)&&(!q||itemLabel(r.out).toLowerCase().includes(q))&&(!recipeCanOnly||canCraft(r,counts)));
  list.sort((a,b)=>(canCraft(b,counts)?1:0)-(canCraft(a,counts)?1:0));
  const per=20, pages=Math.max(1,Math.ceil(list.length/per)); recipePage=clamp(recipePage,0,pages-1);
  const book=el('div','panel',{position:'absolute',left:g(-152),top:0,width:g(147),height:g(panelH)},wrap);
  label(book,10,8,'Recipe Book');
  // search by name, and a toggle for "only what I can make now"
  const sr=el('input','search',{left:g(8),top:g(18),width:g(96)},book);sr.value=recipeQuery;sr.placeholder='Search…';sr.setAttribute('aria-label','Search recipes');
  sr.oninput=()=>{recipeQuery=sr.value;recipePage=0;buildGui();const ni=$('gui').querySelector('.panel .search');if(ni){ni.focus();ni.setSelectionRange(ni.value.length,ni.value.length);}};sr.onmousedown=e=>e.stopPropagation();sr.onkeydown=e=>{if(e.code!=='Escape')e.stopPropagation();};
  const tg=el('div',null,{position:'absolute',left:g(107),top:g(18),width:g(32),height:g(12),fontSize:g(8),cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',background:recipeCanOnly?'#7fbf5f':'#a0a0a0',border:`${g(1)} solid #000`},book,recipeCanOnly?'Can make':'All');tg.title='Show only recipes you can make now';
  tg.onmousedown=e=>{e.stopPropagation();recipeCanOnly=!recipeCanOnly;recipePage=0;sfx.click();buildGui();};
  if(!list.length)el('div',null,{position:'absolute',left:g(12),top:g(44),width:g(122),fontSize:g(9),color:'#303030',lineHeight:1.3},book,q?'No recipe matches “'+q.replace(/[<>&]/g,'')+'”.':'Nothing you can make yet.');
  const area=el('div',null,{position:'absolute',left:g(8),top:g(33),width:g(131),height:g(panelH-61),background:'#8b8b8b',boxShadow:`inset ${g(1)} ${g(1)} 0 #373737, inset ${g(-1)} ${g(-1)} 0 #fff`},book);
  list.slice(recipePage*per, recipePage*per+per).forEach((r,i)=>{
    const ok=canCraft(r,counts);
    const s=el('div','slot',{left:g(8+(i%5)*25+3),top:g(35+((i/5)|0)*25+2),width:g(24),height:g(24),background: ok?'#a8a8a8':'#a86060',cursor:'pointer'},book);
    const inner=el('div','in',{left:g(3),top:g(3)},s,`<img class="icon" src="${iconURL(r.out)}"><span class="count">${r.count>1?r.count:''}</span>`);
    s.onmousedown=(e)=>{ e.stopPropagation(); if(ok){ fillRecipe(r); if(typeof sfx==='object') sfx.click(); buildGui(); onInventoryChange(); } };
    s.onmousemove=(e)=>{ e.stopPropagation(); const names=[...new Set(recipeCells(r).map(c=>itemLabel(c[2][0])))].join(', '); showTip(e, itemLabel(r.out), (ok?'':'Missing ingredients · ')+names); };
    void inner;
  });
  if(pages>1){
    const prev=el('button','btn',{position:'absolute',left:g(30),top:g(panelH-24),width:g(20),height:g(16),margin:0},book,'<'); prev.onmousedown=(e)=>{ e.stopPropagation(); recipePage=Math.max(0,recipePage-1); buildGui(); };
    el('div','t',{left:g(62),top:g(panelH-21)},book,`${recipePage+1}/${pages}`);
    const next=el('button','btn',{position:'absolute',left:g(96),top:g(panelH-24),width:g(20),height:g(16),margin:0},book,'>'); next.onmousedown=(e)=>{ e.stopPropagation(); recipePage=Math.min(pages-1,recipePage+1); buildGui(); };
  }
}
function addRecipeButton(panel, x, y){
  const b=el('div',null,{position:'absolute',left:g(x),top:g(y),width:g(20),height:g(18),cursor:'pointer',background:'#c6c6c6',border:`${g(1)} solid #000`,boxShadow:`inset ${g(1)} ${g(1)} 0 #fff, inset ${g(-1)} ${g(-1)} 0 #555`,boxSizing:'border-box'},panel);
  el('img',null,{position:'absolute',left:g(2),top:g(1),width:g(16),height:g(14)},b).src=RB_ICON();
  b.setAttribute('role','button');b.setAttribute('aria-label','Recipe book');b.title='Show or hide recipes';
  b.onmousedown=(e)=>{ e.stopPropagation(); recipeBookOpen=!recipeBookOpen; if(typeof sfx==='object') sfx.click(); buildGui(); };
  b.onmousemove=(e)=>{ e.stopPropagation(); showTip(e, recipeBookOpen?'Hide recipes':'Show all recipes'); };
}

/* =========================================================================
   26. ENTITIES — bounded 20 Hz simulation, shared swept AABB physics,
       original procedural skins, passive AI, breeding and v1 save migration.
   ========================================================================= */
const MOB_DEFS = {
  ember_kite:{hp:20,w:.75,h:1.6,speed:1.2,color:[197,155,118],hostile:true,flying:true,fireImmune:true,loot:[['blaze_rod',2],['nether_wart',2]]},
  pig: {hp:10,w:.42,h:.95,speed:1.25,color:[218,142,139],food:'wheat',loot:[['raw_pork',2]]},
  cow: {hp:16,w:.45,h:1.4,speed:1.1,color:[109,77,57],food:'wheat',loot:[['raw_beef',2],['leather',1]]},
  sheep: {hp:8,w:.42,h:1.2,speed:1.2,color:[220,218,195],food:'wheat',loot:[['wool',2]]},
  zombie:{hp:20,w:.3,h:1.8,speed:1.7,color:[91,128,93],hostile:true,burns:true,loot:[['rotten_flesh',2]]},
  skeleton:{hp:16,w:.28,h:1.8,speed:1.6,color:[200,194,158],hostile:true,burns:true,loot:[['bone',2],['arrow',2]]},
  spider:{hp:16,w:.65,h:.7,speed:2.1,color:[87,70,96],hostile:true,loot:[['string',2]]},
  creeper:{hp:20,w:.32,h:1.65,speed:1.5,color:[92,140,116],hostile:true,loot:[['gunpowder',2]]},
  chicken: {hp:4,w:.23,h:.7,speed:1.4,color:[227,206,153],food:'seeds',loot:[['raw_chicken',1],['feather',2]]},
};
const entities=[], mobChunks=new Set(), mobMaterials={}, mobGeometry=new THREE.BoxGeometry(1,1,1);
const entityGroup=new THREE.Group(); scene.add(entityGroup);
const entityClock={acc:0,tick:0,ms:0,spawnT:0};
const ENTITY_LIMIT=40;   // raised from 32 with the ocean's fish, squid and dolphins
function buildEntityTextures(){
  const colors={bone:[217,214,173],gunpowder:[87,87,103],arrow:[171,141,86],rotten_flesh:[133,95,61],string:[231,221,189],flint:[76,82,93],wheat:[211,180,64],seeds:[92,145,49],leather:[155,87,48],feather:[221,224,204],raw_pork:[235,148,147],cooked_pork:[178,104,55],raw_beef:[173,62,48],cooked_beef:[121,71,40],raw_chicken:[226,172,144],cooked_chicken:[195,133,65]};
  for(const name in colors) makeTile('item_'+name,(P,R)=>{
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      const thin=name==='wheat'||name==='feather', dx=x-7.5,dy=y-8;
      const inside=thin ? Math.abs(dx+dy*.4)<(y<10?2.6:1) && y>1 && y<15 : dx*dx/30+dy*dy/19<1;
      P(x,y,inside?vary(colors[name],R,32):[0,0,0],inside?255:0);
    }
  });
  makeTile('item_bow',(P)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const arc=Math.round(4+Math.sin(y/15*Math.PI)*7);const wood=Math.abs(x-arc)<=1;P(x,y,wood?[167,115,54]:[218,213,186],wood||x===4?255:0);}});
  makeTile('smoke',(P,R)=>fillPal(P,R,[[114,117,121],[154,156,157],[192,192,186]]));
  for(const kind in MOB_DEFS){ const def=MOB_DEFS[kind];
    makeTile('mob_'+kind,(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      let c=vary(def.color,R,24);
      if(kind==='cow' && ((x*3+y*5)%17<5)) c=[228,217,187];
      if(kind==='creeper' && (x+y*3)%7<2)c=[37,77,71];
      if(kind==='spider' && y===6 && x>2&&x<13)c=[240,102,72];
      if(kind==='sheep' && (x+y)%4===0) c=[181,180,160];
      if(y>=6&&y<=8&&(x===4||x===11)) c=[24,31,24];
      if(y===7&&(x===3||x===10)) c=[245,245,211];
      if(y>10&&y<14&&x>5&&x<10) c=kind==='chicken'?[216,149,40]:[105,67,57];
      P(x,y,c);
    }});
  }
  CREATIVE_TABS[3].items.push(...Object.keys(colors).map(n=>B[n]));
}
/* =========================================================================
   26b. SKINNED BOX MODELS — every part is a box with its own per-face pixel
        art packed into one small texture per model kind. Models face +Z, the
        same direction entity yaw moves them (vel = sin(yaw), cos(yaw)).
        Units are 1/16 block "pixels".
   ========================================================================= */
const SKIN_FACES=['front','back','right','left','top','bottom'];
const SKIN_SHADE={front:.86,back:.86,right:.74,left:.74,top:1,bottom:.55};
const skinCache={};
function wrapAngle(a){a=(a+Math.PI)%(Math.PI*2);if(a<0)a+=Math.PI*2;return a-Math.PI;}
function px(P,x,y,c){P(x|0,y|0,c);}
function rectP(P,x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,c);}
// Build (once per kind) the packed skin canvas and one geometry per part.
function buildSkin(key,spec){
  if(skinCache[key])return skinCache[key];
  const faces=[];
  for(const part of spec.parts){const [,, ,w,h,d]=part.box;const dims={front:[w,h],back:[w,h],right:[d,h],left:[d,h],top:[w,d],bottom:[w,d]};
    for(const f of SKIN_FACES){const [fw,fh]=dims[f];faces.push({part,f,w:Math.max(1,Math.round(fw)),h:Math.max(1,Math.round(fh))});}}
  const order=faces.slice().sort((a,b)=>b.h-a.h);
  let W=64;
  const pack=()=>{let x=0,y=0,rowH=0;for(const fc of order){if(x+fc.w+1>W){x=0;y+=rowH+1;rowH=0;}fc.x=x;fc.y=y;x+=fc.w+1;rowH=Math.max(rowH,fc.h);}return y+rowH+1;};
  let used=pack();while(used>W&&W<512){W*=2;used=pack();}
  let H=16;while(H<used)H*=2;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d'),img=ctx.createImageData(W,H),D=img.data;
  const R=mulberry32(hashStr('skin:'+key));
  for(const fc of faces){
    const P=(x,y,c,a=255)=>{x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=fc.w||y>=fc.h||!c)return;const o=((fc.y+y)*W+fc.x+x)*4;D[o]=clamp(c[0]|0,0,255);D[o+1]=clamp(c[1]|0,0,255);D[o+2]=clamp(c[2]|0,0,255);D[o+3]=a;};
    const part=fc.part,base=part.c||[200,0,200],amt=part.n??16;
    for(let y=0;y<fc.h;y++)for(let x=0;x<fc.w;x++)P(x,y,vary(base,R,amt));
    const fx=part.f||{};
    const painter=fx[fc.f]||((fc.f==='front'||fc.f==='back'||fc.f==='left'||fc.f==='right')&&fx.sides)||fx.all;
    if(painter)painter(P,fc.w,fc.h,R,fc.f);
  }
  ctx.putImageData(img,0,0);
  const tex=new THREE.CanvasTexture(cv);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.flipY=false;
  // geometry per part
  const geos={};
  for(const part of spec.parts){
    const [bx,by,bz,w,h,d]=part.box,s=1/16,inf=part.inflate||0,x0=(bx-inf)*s,y0=(by-inf)*s,z0=(bz-inf)*s,x1=(bx+w+inf)*s,y1=(by+h+inf)*s,z1=(bz+d+inf)*s;
    const C={front:[[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1]],back:[[x1,y1,z0],[x0,y1,z0],[x0,y0,z0],[x1,y0,z0]],right:[[x1,y1,z1],[x1,y1,z0],[x1,y0,z0],[x1,y0,z1]],
      left:[[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[x0,y0,z0]],top:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],bottom:[[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]]};
    const pos=[],uv=[],col=[],idx=[];
    for(const fc of faces){if(fc.part!==part)continue;const b=pos.length/3,u0=fc.x/W,v0=fc.y/H,u1=(fc.x+fc.w)/W,v1=(fc.y+fc.h)/H,sh=SKIN_SHADE[fc.f];
      for(const p of C[fc.f])pos.push(p[0],p[1],p[2]);uv.push(u0,v0,u1,v0,u1,v1,u0,v1);for(let k=0;k<4;k++)col.push(sh,sh,sh);idx.push(b,b+3,b+2,b,b+2,b+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
    geos[part.id]=g;
  }
  return skinCache[key]={tex,geos,canvas:cv};
}
// Instantiate a model: groups at pivots, one material shared by every part.
function instantiateSkin(key,spec,material=null){
  const skin=buildSkin(key,spec),mat=material||new THREE.MeshBasicMaterial({map:skin.tex,vertexColors:true,alphaTest:.5,side:spec.doubleSide?THREE.DoubleSide:THREE.FrontSide});
  const root=new THREE.Group(),inner=new THREE.Group();root.add(inner);inner.scale.setScalar(spec.scale||1);
  const nodes={},limbs=[];
  for(const part of spec.parts){
    const node=new THREE.Group(),pv=part.pivot||[0,0,0];node.position.set(pv[0]/16,pv[1]/16,pv[2]/16);
    if(part.rot)node.rotation.set(part.rot[0]||0,part.rot[1]||0,part.rot[2]||0);
    (part.parent?nodes[part.parent]:inner).add(node);
    const mesh=new THREE.Mesh(skin.geos[part.id],part.ownMaterial?part.ownMaterial(skin):mat);node.add(mesh);node.userData.mesh=mesh;
    nodes[part.id]=node;
    if(part.limb)limbs.push({node,axis:part.limb.axis||'x',amp:part.limb.amp??.6,phase:part.limb.phase||0,base:node.rotation[part.limb.axis||'x'],idle:!!part.limb.idle});
    if(part.hidden)node.visible=false;
  }
  return {g:root,inner,nodes,limbs,head:nodes[spec.head||'head']||inner,mat,parts:Object.values(nodes).map(n=>n.userData.mesh)};
}
/* ---- painters ---- */
const eye2=(x,y,white,pupil,right=false)=>(P)=>{px(P,x,y,white);px(P,x+1,y,pupil);};
function facePainter(o){return (P,w,h,R)=>{
  if(o.hair){for(let x=0;x<w;x++){P(x,0,vary(o.hair,R,14));if(o.hairRows>1)P(x,1,vary(o.hair,R,14));}if(o.fringe)for(const x of o.fringe)P(x,o.hairRows||1,vary(o.hair,R,14));}
  if(o.eyes)for(const [x,y,c1,c2] of o.eyes){P(x,y,c1);if(c2)P(x+1,y,c2);}
  if(o.extra)o.extra(P,w,h,R);
};}
const C={black:[20,18,22],white:[240,240,236],dark:[40,30,30]};
/* ---- mob designs ---- */
const MOB_SPECS={
 pig:{parts:[
  {id:'body',pivot:[0,6,0],box:[-5,0,-7,10,8,14],c:[234,158,156],f:{top:(P,w,h,R)=>{for(let i=0;i<6;i++)px(P,R()*w,R()*h,[216,138,140]);}}},
  {id:'head',pivot:[0,10,7],box:[-4,-4,0,8,8,7],c:[236,162,160],f:{front:facePainter({eyes:[[1,2,C.white,C.black],[5,2,C.black,C.white]]})}},
  {id:'snout',parent:'head',pivot:[0,0,7],box:[-2.5,-3,0,5,3,1],c:[242,128,138],n:6,f:{front:(P)=>{P(1,1,[150,70,80]);P(3,1,[150,70,80]);}}},
  {id:'leg0',pivot:[3,6,4.5],box:[-2,-6,-2,4,6,4],c:[226,148,146],limb:{phase:0},f:{sides:(P,w,h)=>rectP(P,0,h-1,w,1,[120,80,80])}},
  {id:'leg1',pivot:[-3,6,4.5],box:[-2,-6,-2,4,6,4],c:[226,148,146],limb:{phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,h-1,w,1,[120,80,80])}},
  {id:'leg2',pivot:[3,6,-4.5],box:[-2,-6,-2,4,6,4],c:[226,148,146],limb:{phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,h-1,w,1,[120,80,80])}},
  {id:'leg3',pivot:[-3,6,-4.5],box:[-2,-6,-2,4,6,4],c:[226,148,146],limb:{phase:0},f:{sides:(P,w,h)=>rectP(P,0,h-1,w,1,[120,80,80])}},
 ]},
 cow:{parts:[
  {id:'body',pivot:[0,10,0],box:[-6,0,-9,12,10,18],c:[78,56,42],f:{all:(P,w,h,R)=>{for(let n=0;n<3;n++){const x=R()*w,y=R()*h,r=2+R()*3;for(let j=-4;j<=4;j++)for(let i=-5;i<=5;i++)if(i*i+j*j*1.4<r*r)P(x+i,y+j,vary([232,226,214],R,10));}}}},
  {id:'udder',pivot:[0,10,-5],box:[-2,-2,-2,4,2,4],c:[228,160,160]},
  {id:'head',pivot:[0,17,9],box:[-4,-4,0,8,8,6],c:[80,58,44],f:{front:facePainter({eyes:[[1,3,C.white,C.black],[5,3,C.black,C.white]],extra:(P,w,h,R)=>rectP(P,3,0,2,4,vary([236,230,220],R,8))})}},
  {id:'muzzle',parent:'head',pivot:[0,0,6],box:[-3,-4,0,6,3,1],c:[214,192,172],n:8,f:{front:(P)=>{P(1,1,C.dark);P(4,1,C.dark);}}},
  {id:'hornL',parent:'head',pivot:[0,0,0],box:[-5,2,2,1,3,1],c:[226,220,196]},
  {id:'hornR',parent:'head',pivot:[0,0,0],box:[4,2,2,1,3,1],c:[226,220,196]},
  ...[[4,6.5,0],[-4,6.5,Math.PI],[4,-6.5,Math.PI],[-4,-6.5,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,10,z],box:[-2,-10,-2,4,10,4],c:[70,50,38],limb:{phase:ph,amp:.5},f:{sides:(P,w,h)=>rectP(P,0,h-2,w,2,[40,34,30])}})),
 ]},
 sheep:{parts:[
  {id:'body',pivot:[0,8,0],box:[-4,0,-6,8,7,12],c:[208,186,166]},
  {id:'wool',pivot:[0,8,0],box:[-5,-1,-7,10,10,14],c:[236,234,224],n:10,f:{all:(P,w,h,R)=>{for(let i=0;i<w*h/6;i++)P(R()*w,R()*h,[214,212,200]);}}},
  {id:'head',pivot:[0,14,6],box:[-3,-3,0,6,6,7],c:[206,182,160],f:{front:facePainter({eyes:[[0,2,C.white,C.black],[4,2,C.black,C.white]],extra:(P)=>{P(2,4,[170,130,120]);P(3,4,[170,130,120]);}}),top:(P,w,h,R)=>rectP(P,0,0,w,h-2,[236,234,224])}},
  ...[[3,4.5,0],[-3,4.5,Math.PI],[3,-4.5,Math.PI],[-3,-4.5,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,8,z],box:[-2,-8,-2,4,8,4],c:[206,184,164],limb:{phase:ph,amp:.5},f:{sides:(P,w,h)=>rectP(P,0,0,w,3,[236,234,224])}})),
 ]},
 chicken:{parts:[
  {id:'body',pivot:[0,3,0],box:[-3,0,-4,6,5,8],c:[244,244,238],n:8},
  {id:'head',pivot:[0,6,3],box:[-2,0,0,4,5,3],c:[246,246,240],n:6,f:{front:facePainter({eyes:[[0,1,C.black],[3,1,C.black]]})}},
  {id:'beak',parent:'head',pivot:[0,0,3],box:[-2,2,0,4,2,2],c:[236,170,50],n:6},
  {id:'wattle',parent:'head',pivot:[0,0,3],box:[-1,0,0,2,2,1],c:[214,40,40],n:6},
  {id:'wingL',pivot:[3.5,7,0],box:[-0.5,-3,-3,1,4,6],c:[236,236,230],limb:{axis:'z',amp:.25,phase:0}},
  {id:'wingR',pivot:[-3.5,7,0],box:[-0.5,-3,-3,1,4,6],c:[236,236,230],limb:{axis:'z',amp:.25,phase:Math.PI}},
  {id:'leg0',pivot:[1.5,3,0],box:[-0.5,-3,-0.5,1,3,1],c:[232,170,60],limb:{phase:0}},
  {id:'leg1',pivot:[-1.5,3,0],box:[-0.5,-3,-0.5,1,3,1],c:[232,170,60],limb:{phase:Math.PI}},
  {id:'foot0',parent:'leg0',pivot:[0,-3,0],box:[-1,0,-1,2,0.5,3],c:[232,170,60]},
  {id:'foot1',parent:'leg1',pivot:[0,-3,0],box:[-1,0,-1,2,0.5,3],c:[232,170,60]},
 ]},
 zombie:{scale:.9,parts:[
  {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:[46,136,140],f:{sides:(P,w,h,R)=>{for(let i=0;i<5;i++)P(R()*w,h-1-R()*3,[96,140,84]);rectP(P,0,h-2,w,2,[56,64,122]);}}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,8,8],c:[96,142,84],f:{front:facePainter({hair:[52,82,46],eyes:[[1,3,[28,30,26],[60,22,22]],[5,3,[60,22,22],[28,30,26]]],extra:(P)=>{rectP(P,2,6,4,1,[44,62,40]);}}),top:(P,w,h,R)=>rectP(P,0,0,w,h,vary([52,82,46],R,10)),back:(P,w,h,R)=>rectP(P,0,0,w,3,[52,82,46])}},
  {id:'armR',pivot:[-6,22,0],box:[-2,-10,-2,4,12,4],c:[96,142,84],rot:[-Math.PI/2+.1,0,0],limb:{amp:.12,phase:0},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,[46,136,140]),top:(P,w,h)=>rectP(P,0,0,w,h,[46,136,140])}},
  {id:'armL',pivot:[6,22,0],box:[-2,-10,-2,4,12,4],c:[96,142,84],rot:[-Math.PI/2+.1,0,0],limb:{amp:.12,phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,[46,136,140]),top:(P,w,h)=>rectP(P,0,0,w,h,[46,136,140])}},
  {id:'legR',pivot:[-2,12,0],box:[-2,-12,-2,4,12,4],c:[56,64,122],limb:{phase:0},f:{sides:(P,w,h)=>rectP(P,0,h-2,w,2,[44,44,48])}},
  {id:'legL',pivot:[2,12,0],box:[-2,-12,-2,4,12,4],c:[56,64,122],limb:{phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,h-2,w,2,[44,44,48])}},
 ]},
 skeleton:{scale:.9,parts:[
  {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:[60,58,56],n:6,f:{front:(P,w,h,R)=>{rectP(P,3,0,2,h,[214,212,198]);for(let y=1;y<h-3;y+=2)rectP(P,0,y,w,1,vary([214,212,198],R,10));rectP(P,0,h-2,w,2,[200,198,184]);},back:(P,w,h)=>rectP(P,3,0,2,h,[200,198,184])}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,8,8],c:[218,216,202],n:12,f:{front:facePainter({extra:(P)=>{rectP(P,1,3,2,2,C.black);rectP(P,5,3,2,2,C.black);P(4,5,[90,88,80]);for(let x=1;x<7;x+=1)P(x,7,x%2?[60,58,54]:[200,198,184]);}})}},
  {id:'armR',pivot:[-5,22,0],box:[-1,-11,-1,2,12,2],c:[214,212,198],rot:[-Math.PI/2+.2,0,0],limb:{amp:.08}},
  {id:'armL',pivot:[5,22,0],box:[-1,-11,-1,2,12,2],c:[214,212,198],rot:[-Math.PI/2+.2,.3,0],limb:{amp:.08,phase:Math.PI}},
  {id:'bow',parent:'armL',pivot:[0,-11,0],box:[-0.5,-1,-5,1,2,10],c:[150,104,56]},
  {id:'legR',pivot:[-2,12,0],box:[-1,-12,-1,2,12,2],c:[214,212,198],limb:{phase:0}},
  {id:'legL',pivot:[2,12,0],box:[-1,-12,-1,2,12,2],c:[214,212,198],limb:{phase:Math.PI}},
 ]},
 spider:{parts:[
  {id:'thorax',pivot:[0,6,0],box:[-3,-3,-3,6,6,6],c:[52,42,46]},
  {id:'abdomen',pivot:[0,7,-3],box:[-5,-4,-12,10,8,12],c:[46,36,40],f:{top:(P,w,h,R)=>{for(let y=2;y<h-2;y+=3)rectP(P,3,y,4,1,[110,60,50]);}}},
  {id:'head',pivot:[0,6,3],box:[-4,-4,0,8,8,7],c:[50,40,44],f:{front:(P)=>{for(const [x,y] of [[1,3],[6,3],[2,2],[5,2],[3,4],[4,4]])P(x,y,[236,40,40]);P(2,3,[255,120,110]);P(5,3,[255,120,110]);rectP(P,2,6,1,2,[30,24,26]);rectP(P,5,6,1,2,[30,24,26]);}}},
  ...[0,1,2,3].flatMap(i=>[1,-1].map(side=>({id:'leg'+i+(side>0?'r':'l'),pivot:[side*3,6,3-i*2],box:side>0?[0,-1,-1,14,2,2]:[-14,-1,-1,14,2,2],c:[44,34,38],rot:[0,side*(i-1.5)*.25,side>0?-.55:.55],limb:{axis:'y',amp:.3,phase:(i+(side>0?1:0))%2?Math.PI:0}}))),
 ]},
 creeper:{parts:[ // original "moss bomb": leafy column with an ember core
  {id:'body',pivot:[0,5,0],box:[-4,0,-2.5,8,13,5],c:[78,128,62],f:{sides:(P,w,h,R,f)=>{for(let i=0;i<w*h/4;i++)P(R()*w,R()*h,vary(R()<.5?[52,98,44]:[110,160,80],R,12));if(f==='front'){rectP(P,3,5,2,4,[255,150,40]);P(3,6,[255,220,120]);P(4,7,[255,220,120]);}}}},
  {id:'head',pivot:[0,18,0],box:[-4,0,-4,8,8,8],c:[86,138,66],f:{all:(P,w,h,R)=>{for(let i=0;i<w*h/4;i++)P(R()*w,R()*h,vary(R()<.5?[52,98,44]:[118,170,86],R,12));},front:(P,w,h,R)=>{for(let i=0;i<w*h/4;i++)P(R()*w,R()*h,vary([60,104,48],R,12));rectP(P,1,3,2,2,[255,186,40]);rectP(P,5,3,2,2,[255,186,40]);P(1,3,[255,244,170]);P(5,3,[255,244,170]);}}},
  {id:'tuft',parent:'head',pivot:[0,8,0],box:[-2,0,-2,4,2,4],c:[104,168,74]},
  ...[[2,2.5,0],[-2,2.5,Math.PI],[2,-2.5,Math.PI],[-2,-2.5,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,5,z],box:[-2,-5,-2,4,5,4],c:[60,104,48],limb:{phase:ph,amp:.5}})),
 ]},
 wolf:{parts:[
  {id:'body',pivot:[0,8,0],box:[-3,0,-6,6,6,9],c:[176,172,164]},
  {id:'mane',pivot:[0,8,3],box:[-4,-.5,-1,8,7,5],c:[196,192,184]},
  {id:'head',pivot:[0,11,5],box:[-3,-3,0,6,6,4],c:[184,180,172],f:{front:facePainter({eyes:[[1,2,C.black],[4,2,C.black]]})}},
  {id:'snout',parent:'head',pivot:[0,0,4],box:[-1.5,-3,0,3,3,3],c:[150,146,138],f:{front:(P)=>P(1,0,C.black)}},
  {id:'earL',parent:'head',pivot:[0,0,0],box:[-3,3,1,2,2,1],c:[140,136,128]},
  {id:'earR',parent:'head',pivot:[0,0,0],box:[1,3,1,2,2,1],c:[140,136,128]},
  {id:'tail',pivot:[0,12,-6],box:[-1,-8,-1,2,8,2],c:[168,164,156],rot:[.8,0,0]},
  ...[[1.5,3.5,0],[-1.5,3.5,Math.PI],[1.5,-4.5,Math.PI],[-1.5,-4.5,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,8,z],box:[-1,-8,-1,2,8,2],c:[170,166,158],limb:{phase:ph}})),
 ]},
 cat:{parts:[
  {id:'body',pivot:[0,6,0],box:[-2,0,-6,4,4,12],c:[214,148,72],f:{all:(P,w,h,R,f)=>{if(f==='top'||f==='left'||f==='right')for(let i=0;i<(f==='top'?h:w);i+=3)f==='top'?rectP(P,0,i,w,1,[170,100,40]):rectP(P,i,0,1,h,[170,100,40]);}}},
  {id:'head',pivot:[0,8,6],box:[-2.5,-2,0,5,4,5],c:[220,156,80],f:{front:facePainter({eyes:[[0,1,[110,200,80]],[4,1,[110,200,80]]],extra:(P)=>P(2,2,[230,140,140])})}},
  {id:'earL',parent:'head',pivot:[0,0,0],box:[-2.5,2,1,1,1,2],c:[200,140,70]},
  {id:'earR',parent:'head',pivot:[0,0,0],box:[1.5,2,1,1,1,2],c:[200,140,70]},
  {id:'tail',pivot:[0,9,-6],box:[-.5,-.5,-9,1,1,9],c:[200,136,64],rot:[.5,0,0]},
  ...[[1,4,0],[-1,4,Math.PI],[1,-4,Math.PI],[-1,-4,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,6,z],box:[-1,-6,-1,2,6,2],c:[214,148,72],limb:{phase:ph}})),
 ]},
 horse:{parts:[
  {id:'body',pivot:[0,11,0],box:[-5,0,-10,10,10,20],c:[142,98,62]},
  {id:'saddle',pivot:[0,11,0],box:[-5.5,9,-3,11,1.5,7],c:[90,52,30],hidden:true,f:{top:(P,w,h)=>rectP(P,0,0,w,1,[60,34,20])}},
  {id:'neck',pivot:[0,19,8],box:[-2,-2,-2,4,10,6],c:[142,98,62],rot:[.5,0,0]},
  {id:'mane',parent:'neck',pivot:[0,0,0],box:[-1,-2,-3,2,12,1],c:[54,38,28]},
  {id:'head',pivot:[0,26,11],box:[-2.5,-2,-2,5,5,10],c:[138,94,60],rot:[.35,0,0],f:{right:(P,w,h)=>P(3,1,C.black),left:(P,w,h)=>P(w-4,1,C.black),front:(P)=>{P(1,3,C.dark);P(3,3,C.dark);}}},
  {id:'earL',parent:'head',pivot:[0,0,0],box:[-2.5,3,0,1,2,1],c:[120,84,54]},
  {id:'earR',parent:'head',pivot:[0,0,0],box:[1.5,3,0,1,2,1],c:[120,84,54]},
  {id:'tail',pivot:[0,20,-10],box:[-1,-10,-1,2,10,2],c:[54,38,28],rot:[.4,0,0]},
  ...[[3.5,7,0],[-3.5,7,Math.PI],[3.5,-7,Math.PI],[-3.5,-7,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,11,z],box:[-2,-11,-2,4,11,4],c:[132,90,58],limb:{phase:ph,amp:.5},f:{sides:(P,w,h)=>rectP(P,0,h-2,w,2,[40,32,26])}})),
 ]},
 villager:{scale:.9,parts:[
  {id:'body',pivot:[0,0,0],box:[-4,0,-3,8,24,6],c:[96,124,70],f:{sides:(P,w,h,R)=>{rectP(P,0,11,w,1,[70,50,34]);for(let i=0;i<w*h/10;i++)P(R()*w,R()*h,[84,110,60]);}}},
  {id:'arms',pivot:[0,20,2.5],box:[-4,-4,0,8,4,4],c:[96,124,70],rot:[-.6,0,0],f:{front:(P,w,h)=>rectP(P,2,0,4,h,[196,146,112])}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,10,8],c:[196,146,112],f:{front:facePainter({eyes:[[1,4,C.white,[60,140,70]],[5,4,[60,140,70],C.white]],extra:(P)=>{rectP(P,1,3,6,1,[90,60,44]);rectP(P,2,8,4,1,[150,100,80]);}}),top:(P,w,h)=>rectP(P,0,0,w,h,[90,60,44])}},
  {id:'nose',parent:'head',pivot:[0,0,4],box:[-1,2,0,2,4,2],c:[184,132,100]},
 ]},
 guardian:{parts:[ // original stone-and-iron village guardian
  {id:'body',pivot:[0,11,0],box:[-8,0,-5,16,12,10],c:[196,196,188],f:{all:(P,w,h,R)=>{for(let i=0;i<w*h/14;i++)P(R()*w,R()*h,[150,150,144]);for(let i=0;i<3;i++){let x=R()*w;for(let y=0;y<h;y++){P(x,y,[74,128,58]);x+=R()<.5?1:-1;}}}}},
  {id:'head',pivot:[0,23,1],box:[-4,0,-4,8,9,8],c:[200,200,192],f:{front:facePainter({eyes:[[1,4,[200,60,40]],[6,4,[200,60,40]]],extra:(P)=>rectP(P,1,3,6,1,[120,120,116])})}},
  {id:'nose',parent:'head',pivot:[0,0,4],box:[-1,1,0,2,4,2],c:[180,180,172]},
  {id:'armR',pivot:[-10,22,0],box:[-2,-20,-2,4,22,4],c:[190,190,182],limb:{amp:.3,phase:0},f:{sides:(P,w,h,R)=>{for(let y=0;y<h;y+=4)rectP(P,0,y,w,1,[150,150,144]);}}},
  {id:'armL',pivot:[10,22,0],box:[-2,-20,-2,4,22,4],c:[190,190,182],limb:{amp:.3,phase:Math.PI},f:{sides:(P,w,h,R)=>{for(let y=0;y<h;y+=4)rectP(P,0,y,w,1,[150,150,144]);}}},
  {id:'legR',pivot:[-4,11,0],box:[-2.5,-11,-2.5,5,11,5],c:[184,184,176],limb:{phase:Math.PI,amp:.4}},
  {id:'legL',pivot:[4,11,0],box:[-2.5,-11,-2.5,5,11,5],c:[184,184,176],limb:{phase:0,amp:.4}},
 ]},
 slime:{head:'body',parts:[
  {id:'body',pivot:[0,0,0],box:[-8,0,-8,16,16,16],c:[112,184,92],n:10,f:{all:(P,w,h,R)=>{for(let i=0;i<w;i++)P(i,0,[146,214,118]);},front:(P)=>{rectP(P,3,4,3,3,[30,60,30]);rectP(P,10,4,3,3,[30,60,30]);rectP(P,6,10,4,1,[30,60,30]);}}},
 ]},
 ember_kite:{head:'body',parts:[ // original Nether flyer: a hot paper kite with tendrils
  {id:'body',pivot:[0,14,0],box:[-7,0,-6,14,10,12],c:[206,150,92],f:{all:(P,w,h,R)=>{for(let i=0;i<5;i++){let x=R()*w,y=R()*h;for(let k=0;k<6;k++){P(x,y,[240,112,40]);x+=R()<.5?1:-1;y+=1;}}},front:(P,w,h)=>{rectP(P,3,3,3,2,[255,236,90]);rectP(P,8,3,3,2,[255,236,90]);rectP(P,5,7,4,1,[90,40,20]);}}},
  ...[0,1,2,3,4,5].map(i=>({id:'t'+i,pivot:[(i%3-1)*4.5,14,i<3?-3:3],box:[-1,-10,-1,2,10,2],c:[236,124,52],limb:{idle:true,amp:.3,phase:i*1.1,axis:i%2?'x':'z'}})),
 ]},
};
// The player's own original character (not any existing game's mascot).
const SKIN_COL={hair:[64,40,24],skin:[224,170,124],eye:[46,64,150],shirt:[192,57,43],emblem:[241,196,15],pants:[74,74,86],boots:[46,30,20]};
function playerSpec(){const S=SKIN_COL;return {scale:.9,parts:[
  {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:S.shirt,n:10,f:{front:(P,w,h)=>{rectP(P,3,3,2,2,S.emblem);rectP(P,0,h-1,w,1,[60,46,40]);},sides:(P,w,h)=>rectP(P,0,h-1,w,1,[60,46,40])}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,8,8],c:S.skin,n:10,f:{front:facePainter({hair:S.hair,hairRows:2,fringe:[0,7],eyes:[[1,4,C.white,S.eye],[5,4,S.eye,C.white]],extra:(P)=>{rectP(P,3,6,2,1,[170,100,80]);}}),top:(P,w,h,R)=>rectP(P,0,0,w,h,vary(S.hair,R,10)),back:(P,w,h,R)=>rectP(P,0,0,w,6,S.hair),right:(P,w,h)=>{rectP(P,0,0,w,2,S.hair);rectP(P,4,2,4,3,S.hair);},left:(P,w,h)=>{rectP(P,0,0,w,2,S.hair);rectP(P,0,2,4,3,S.hair);}}},
  {id:'armR',pivot:[-6,22,0],box:[-2,-10,-2,4,12,4],c:S.skin,n:10,limb:{amp:.6,phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,S.shirt),top:(P,w,h)=>rectP(P,0,0,w,h,S.shirt)}},
  {id:'armL',pivot:[6,22,0],box:[-2,-10,-2,4,12,4],c:S.skin,n:10,limb:{amp:.6,phase:0},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,S.shirt),top:(P,w,h)=>rectP(P,0,0,w,h,S.shirt)}},
  {id:'legR',pivot:[-2,12,0],box:[-2,-12,-2,4,12,4],c:S.pants,n:8,limb:{amp:.6,phase:0},f:{sides:(P,w,h)=>rectP(P,0,h-3,w,3,S.boots),bottom:(P,w,h)=>rectP(P,0,0,w,h,S.boots)}},
  {id:'legL',pivot:[2,12,0],box:[-2,-12,-2,4,12,4],c:S.pants,n:8,limb:{amp:.6,phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,h-3,w,3,S.boots),bottom:(P,w,h)=>rectP(P,0,0,w,h,S.boots)}},
  // armor overlays (shown when worn; tinted per material)
  {id:'a_helmet',parent:'head',box:[-4,0,-4,8,8,8],inflate:.6,c:[255,255,255],n:20,f:{front:(P,w,h)=>{for(let y=3;y<h;y++)for(let x=1;x<w-1;x++)P(x,y,[0,0,0],0);},sides:(P,w,h,R,f)=>{if(f!=='front'&&f!=='back')for(let y=5;y<h;y++)for(let x=0;x<w;x++)if(f==='right'?x>2:x<w-3)P(x,y,[0,0,0],0);}},hidden:true,ownMaterial:armorMaterial},
  {id:'a_chest',parent:'body',box:[-4,0,-2,8,12,4],inflate:.5,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
  {id:'a_armR',parent:'armR',box:[-2,-3,-2,4,5,4],inflate:.5,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
  {id:'a_armL',parent:'armL',box:[-2,-3,-2,4,5,4],inflate:.5,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
  {id:'a_legR',parent:'legR',box:[-2,-9,-2,4,9,4],inflate:.4,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
  {id:'a_legL',parent:'legL',box:[-2,-9,-2,4,9,4],inflate:.4,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
  {id:'a_bootR',parent:'legR',box:[-2,-12,-2,4,3,4],inflate:.7,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
  {id:'a_bootL',parent:'legL',box:[-2,-12,-2,4,3,4],inflate:.7,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
]};}
const armorMaterial=(skin)=>new THREE.MeshBasicMaterial({map:skin.tex,vertexColors:true,alphaTest:.5});
const ARMOR_TINT={leather:0x9a643a,iron:0xd6dde2,golden:0xf0c43a,diamond:0x4fd6c8};
function applyArmorToModel(model){
  const groups=[['a_helmet'],['a_chest','a_armR','a_armL'],['a_legR','a_legL'],['a_bootR','a_bootL']];
  for(let i=0;i<4;i++){const st=armorSlots[i],d=st&&ITEMS[st.id],m=d?armorMatOf(d):null;
    for(const id of groups[i]){const n=model.nodes[id];if(!n)continue;n.visible=!!m;if(m)n.userData.mesh.material.color.setHex(ARMOR_TINT[m]||0xaaaaaa);}}
}
function poseHumanoid(model,walk,moving,swing=0,pitch=0){
  const n=model.nodes,a=Math.sin(walk)*moving*.7;
  if(n.legR){n.legR.rotation.x=a;n.legL.rotation.x=-a;}
  if(n.armL){n.armL.rotation.x=-a*.8;n.armR.rotation.x=a*.8;}
  if(swing>0&&swing<1&&n.armR){const s=Math.sin(swing*Math.PI);n.armR.rotation.x=-1.2*s-.3*s;n.armR.rotation.y=.4*s;}else if(n.armR)n.armR.rotation.y=0;
  if(n.head)n.head.rotation.x=pitch;
}
// ---- mob models ----
function mobModel(kind){
  const spec=MOB_SPECS[kind]||MOB_SPECS.pig;
  const model=instantiateSkin('mob:'+kind,spec);
  model.light=1;return model;
}
function mobMaterial(kind){return {normal:null,hurt:null};}
// First-person arm, textured like the character's sleeve and hand.
function buildArm(){
  const S=SKIN_COL,spec={parts:[{id:'arm',box:[-1.5,-1.5,-12,3,3,12],c:S.skin,n:10,f:{
    top:(P,w,h)=>rectP(P,0,8,w,h-8,S.shirt),bottom:(P,w,h)=>rectP(P,0,0,w,4,S.shirt),
    right:(P,w,h)=>rectP(P,0,0,4,h,S.shirt),left:(P,w,h)=>rectP(P,w-4,0,4,h,S.shirt),front:(P,w,h)=>rectP(P,0,0,w,h,S.shirt)}}]};
  const m=instantiateSkin('fp_arm',spec);const mesh=m.g;mesh.material=m.mat;return mesh;
}

function spawnMob(kind,x,y,z,options={}){
  if(!MOB_DEFS[kind]||entities.length>=ENTITY_LIMIT) return null;
  const d=MOB_DEFS[kind], model=mobModel(kind);
  const e={kind,pos:new THREE.Vector3(x,y,z),prev:new THREE.Vector3(x,y,z),vel:new THREE.Vector3(),yaw:Math.random()*Math.PI*2,hp:d.hp,age:0,aiT:0,panic:0,hurt:0,love:0,breedCD:0,baby:0,persistent:false,onGround:false,walk:0,dead:0,...options,model};
  if(kind==='slime'){e.size=options.size||2;e.hp=options.hp??4*e.size*e.size;}
  model.g.position.copy(e.pos); entityGroup.add(model.g); entities.push(e); return e;
}
function removeMob(e){ const i=entities.indexOf(e); if(i>=0) entities.splice(i,1); entityGroup.remove(e.model.g); }
function resetMobs(){riding=null;if(typeof fishing!=='undefined'&&fishing.bobber){scene.remove(fishing.bobber.mesh);fishing.bobber=null;}dormantMobs.length=0; while(entities.length) removeMob(entities[entities.length-1]); mobChunks.clear();if(typeof xpOrbs!=='undefined')while(xpOrbs.length)removeXP(xpOrbs[0]);if(typeof projectiles!=='undefined')while(projectiles.length)removeArrow(projectiles[0]); entityClock.acc=0; entityClock.spawnT=0; }
function migrateMeta(m){
  if((m.v||1)<2){ m.mobs=[]; m.mobChunks=[]; m.v=2; }
  if(m.v<3){m.armor=[];m.xpOrbs=[];m.v=3;}
  if(m.v<4){m.signs=[];m.v=4;}
  if(m.v<5){if(m.p)m.p.fire=0;m.v=5;}
  if(m.v<6){m.generator=1;m.v=6;}
  if(m.v<7){m.days=0;m.weather={type:'clear',remaining:300};m.v=7;}
  if(m.v<8){m.tnt=[];m.v=8;}
  if(m.v<9){m.advancements=[];m.v=9;}
  if(m.v<10){m.effects={};m.v=10;}
  if(m.v<11){m.dimension='overworld';m.dimensions={};m.v=11;}
  if(m.v<12){m.stats={};m.pistons=[];m.plantAges=[];m.offhand=null;m.v=12;}
  if(m.v<13){m.pendingItems=[];m.portalLinks=[];m.v=13;}
  if(m.v<14){m.endPortals=[];m.endBoss={defeated:false};m.v=14;}
  if(m.v<15){if(m.mp&&typeof m.mp==='object')m.mp.pvp=!!m.mp.pvp;m.v=15;}   // 16-bit block ids, generator 4, friendly fire
  if(m.v<16){m.dayLock=false;m.v=16;}   // time of day can be frozen
  if(!(Number.isInteger(m.generator)&&m.generator>=1&&m.generator<=18))m.generator=2;   // 1..latest (generator 13 worlds used to fall back to 2 here)
  // v17: the Nether keeps its own generator. A world that never went to the Nether gets the
  // generator 10 Nether (biomes, fortresses, bastions); one that did keeps the Nether it has.
  if(m.v<17){const visited=m.dimension==='nether'||!!m.dimensions?.nether;m.netherGen=visited?m.generator:Math.max(10,m.generator);m.v=17;}
  if(!(Number.isInteger(m.netherGen)&&m.netherGen>=1&&m.netherGen<=16))m.netherGen=Math.min(m.generator,16);   // keep the generator a world was built with (4+ used to fall back to 2)
  // v18: gravestones, map waypoints (per dimension) and living-village growth
  if(m.v<18){m.graves=[];m.waypoints={};m.villages={};m.v=18;}
  // v19: the Atomic Age — blast records (craters, fallout), armed bombs, radiation dose, boss and silo state
  if(m.v<19){m.blasts=[];m.bombs=[];m.rads=0;m.atomic={};m.v=19;}
  // v20: decorations (armor stands, item frames, paintings, banners per dimension) and the hardcore flag
  if(m.v<20){m.decor={};m.hardcore=!!m.hardcore;m.ocean={};m.v=20;}
  // v21: End generator 2 (the Shattered Halo). Worlds whose End was already built keep generator 1
  if(m.v<21){const e=m.endBoss||{},visited=m.dimension==='end'||!!m.dimensions?.end||!!e.defeated||Number.isFinite(e.hp)&&e.hp>0;m.endGen=visited?1:2;m.v=21;}
  // v22: the Outer Realm (gateway, heart pedestals, Elder Dragon, reward) and its generator
  if(m.v<22){m.realm={};m.realmGen=1;m.v=22;}
  // v23: Grand Overworld landmarks, Nether huts and the Tesseract. Existing terrain stays intact; new chunks use generator 15.
  if(m.v<23){m.generator=15;m.netherGen=15;m.tesseractPhase=(m.tesseractPhase|0)%4;m.tesseractClock=Number.isFinite(m.tesseractClock)?m.tesseractClock:0;m.v=23;}
  // v24: expanded Grand Overworld/Nether landmarks; old chunks remain untouched, newly generated chunks use 16.
  if(m.v<24){if(m.generator===15)m.generator=16;if(m.netherGen===15)m.netherGen=16;m.v=24;}
  // v25: Deep Dark / sculk generation for unexplored Overworld chunks. Existing chunks stay byte-for-byte intact.
  if(m.v<25){if(m.generator<17)m.generator=17;if(!Number.isInteger(m.netherGen)||m.netherGen>16)m.netherGen=16;m.features=Object.assign({atomicAge:true,deepDark:true,redstone:true},m.features||{});m.v=25;}
  if(m.v<27){if(m.generator>=17)m.generator=18;m.v=27;}
  if(!m.features||typeof m.features!=='object'||Array.isArray(m.features))m.features={atomicAge:true,deepDark:true,redstone:true,animals:true};else m.features=Object.assign({atomicAge:true,deepDark:true,redstone:true,animals:true},m.features);
  if(!m.notePitches||typeof m.notePitches!=='object'||Array.isArray(m.notePitches))m.notePitches={};if(!Array.isArray(m.minecarts))m.minecarts=[];
  // v26: persisted gameplay rules and sculk warning progress.
  if(m.v<26){m.sculkWarnings=0;m.rules={doDaylightCycle:true,doMobSpawning:true,keepInventory:false};m.v=26;}
  if(!Number.isInteger(m.sculkWarnings)||m.sculkWarnings<0)m.sculkWarnings=0;
  if(!m.rules||typeof m.rules!=='object'||Array.isArray(m.rules))m.rules={doDaylightCycle:true,doMobSpawning:true,keepInventory:false};else m.rules=Object.assign({doDaylightCycle:true,doMobSpawning:true,keepInventory:false},m.rules);
  if(m.endGen!==1&&m.endGen!==2)m.endGen=1;if(!m.realm||typeof m.realm!=='object'||Array.isArray(m.realm))m.realm={};if(!Number.isInteger(m.realmGen)||![1,2].includes(m.realmGen))m.realmGen=2;
  if(!m.ocean||typeof m.ocean!=='object'||Array.isArray(m.ocean))m.ocean={};
  if(!m.decor||typeof m.decor!=='object'||Array.isArray(m.decor))m.decor={};
  if(!Array.isArray(m.blasts))m.blasts=[];if(!Array.isArray(m.bombs))m.bombs=[];if(!Number.isFinite(m.rads))m.rads=0;if(!m.atomic||typeof m.atomic!=='object'||Array.isArray(m.atomic))m.atomic={};
  if(!Array.isArray(m.graves))m.graves=[];if(!m.waypoints||typeof m.waypoints!=='object'||Array.isArray(m.waypoints))m.waypoints={};if(!m.villages||typeof m.villages!=='object'||Array.isArray(m.villages))m.villages={};
  return m;
}
function mobRecord(e){return {kind:e.kind,x:e.pos.x,y:e.pos.y,z:e.pos.z,hp:e.hp,yaw:e.yaw,baby:e.baby,breedCD:e.breedCD,persistent:e.persistent,tamed:!!e.tamed,owner:e.owner||'',sitting:!!e.sitting,sleeping:!!e.sleeping,campGuard:e.campGuard||null,campSlot:e.campSlot||null,saddled:!!e.saddled,shorn:e.shorn||0,size:e.size||1,home:e.home||null,job:e.job||null,stock:e.stock||null,name:e.name||''};}
function saveMobs(){return entities.filter(e=>!e.dead&&e.kind!=='starwing'&&!(MOB_DEFS[e.kind]?.aquatic&&!e.persistent&&!aquaSpotOk(e.pos.x,e.pos.y,e.pos.z))).map(mobRecord).concat(dormantMobs);}
// a water mob's saved spot is fine if its body (or the cell under it) is in water; unloaded counts as unknown (true)
function aquaSpotOk(x,y,z){const id=world.getBlock(Math.floor(x),Math.floor(y+.3),Math.floor(z));if(id<0)return true;const w=i=>i>0&&(BLOCKS[i]?.fluid==='water'||BLOCKS[i]?.aquatic);return w(id)||w(world.getBlock(Math.floor(x),Math.floor(y-.3),Math.floor(z)));}
function restoreMobs(meta){if(!meta)return;for(const k of meta.mobChunks||[])mobChunks.add(k);for(const m of meta.mobs||[])if(Number.isFinite(m.x)&&Number.isFinite(m.y)&&Number.isFinite(m.z)){if(!MOB_DEFS[m.kind]?.aquatic&&Math.abs(m.x-player.pos.x)<64&&Math.abs(m.z-player.pos.z)<64&&entities.length<ENTITY_LIMIT)spawnMob(m.kind,m.x,m.y,m.z,m);else dormantMobs.push(m);}}   // water mobs wait (dormant) until their chunk is loaded and can be checked for water

function mobScale(e){ return (e.baby>0?.55:1)*(e.size||1)*(e.kind==='guardian'?1.35:1); }
function mobPhysics(e,dt){
  const p=e.pos,v=e.vel,d=MOB_DEFS[e.kind],scale=mobScale(e),w=d.w*scale,h=d.h*scale;
  if(world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))<0) return;
  const fb=BLOCKS[world.getBlock(Math.floor(p.x),Math.floor(p.y+.2),Math.floor(p.z))],fluid=fb?.fluid||(fb?.aquatic?'water':undefined);const inWater=!!fluid;if(fluid==='lava'&&!d.fireImmune){e.lavaT=(e.lavaT||0)+dt;if(e.lavaT>=1){e.lavaT=0;hurtMob(e,4);}}
  v.y=d.flying?(d.hover?v.y:Math.sin(e.age)*.5):inWater?Math.min(3,v.y+dt*12):Math.max(-35,v.y-28*dt);
  if(e.kind==='chicken' && v.y<-3) v.y=-3;
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))*dt/.4)),sd=dt/steps;
  e.onGround=false;
  for(let n=0;n<steps;n++){
    const dy=v.y*sd, my=moveAxis(p,1,dy,w,h); if(my!==dy){ if(dy<0)e.onGround=true; v.y=0; }
    const dx=v.x*sd,dz=v.z*sd, mx=moveAxis(p,0,dx,w,h),mz=moveAxis(p,2,dz,w,h);
    if((mx!==dx||mz!==dz)&&e.onGround){
      // A one-block step uses the same swept collision routine, including head clearance.
      const sy=p.y, up=moveAxis(p,1,1.02,w,h);
      const sx=p.x,sz=p.z;
      moveAxis(p,0,dx-mx,w,h); moveAxis(p,2,dz-mz,w,h);
      if(up<1 || (p.x===sx&&p.z===sz)){p.y=sy;p.x=sx;p.z=sz;e.yaw+=1.3;} else moveAxis(p,1,-1.02,w,h);
    }
  }
}
const _rayEye=new THREE.Vector3(),_mobRay=new THREE.Ray(), _mobBox=new THREE.Box3(), _mobHit=new THREE.Vector3();
function raycastMob(){
  camera.getWorldDirection(_rd);if(cameraMode>0){_rd.set(-Math.sin(player.yaw)*Math.cos(player.pitch),Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch));_rayEye.set(player.pos.x,player.pos.y+player.eye,player.pos.z);}else _rayEye.copy(camera.position); _mobRay.set(_rayEye,_rd);
  const block=raycastBlock(REACH); let nearest=block?block.t:REACH, found=null;
  for(const e of entities){ if(e.dead)continue; const d=MOB_DEFS[e.kind],s=mobScale(e),p=e.pos;
    _mobBox.min.set(p.x-d.w*s,p.y,p.z-d.w*s); _mobBox.max.set(p.x+d.w*s,p.y+d.h*s,p.z+d.w*s);
    if(_mobRay.intersectBox(_mobBox,_mobHit)){ const dist=_mobHit.distanceTo(_rayEye); if(dist<nearest){ nearest=dist;found=e;} }
  }
  return found;
}
function hurtMob(e,amount){
  if(!e||e.dead||e.hurt>0) return false;
  e.hp-=amount;e.hurt=.45;e.knockX=(e.pos.x-player.pos.x);e.knockZ=(e.pos.z-player.pos.z);const kl=Math.hypot(e.knockX,e.knockZ)||1;e.knockX=e.knockX/kl*5;e.knockZ=e.knockZ/kl*5;e.panic=4;e.yaw=Math.atan2(e.pos.x-player.pos.x,e.pos.z-player.pos.z);e.vel.y=4;
  sfx.mob(e.kind,true,e.pos);
  if(e.hp<=0){if(e.kind==='slime'&&e.size>1){for(let i=0;i<2;i++)spawnMob('slime',e.pos.x+(i?-.3:.3),e.pos.y,e.pos.z,{size:1,hp:4});}
    worldStats.kills++;if(e.kind==='starwing')onBossDefeated(e);else if(MOB_DEFS[e.kind].hostile)awardAdvancement('Monster Hunter',B.iron_sword);if(e.kind==='zombie'&&Math.random()<.3)spawnItem(Math.random()<.5?B.carrot:B.potato,1,e.pos.x,e.pos.y+.5,e.pos.z);e.dead=.001;e.love=0; if(!e.baby)spawnXP(MOB_DEFS[e.kind].hostile?5:2,e.pos.x,e.pos.y+.5,e.pos.z); if(!e.baby&&!(e.kind==='slime'&&e.size>1)) for(const [name,n] of MOB_DEFS[e.kind].loot)spawnItem(B[name],n,e.pos.x,e.pos.y+.4,e.pos.z,true);}
  return true;
}
function attackMob(){
 const e=raycastMob();if(!e)return false;
 if(combat.cooldown>0)return true;combat.cooldown=.6;
 const tool=ITEMS[inv.heldId()],base=tool?.tool==='sword'?3+tool.tier:tool?.tool==='axe'?2+tool.tier:1;const bonus=(inv.held()?.en?.sharpness||0)+(player.effects?.strength>0?4:0);
 const crit=player.vel.y<-.5&&!player.onGround&&!player.inWater&&!player.flying;
 if(hurtMob(e,Math.floor((base+bonus)*(crit?1.5:1)))){wearHeld(tool?.tool==='sword'?1:2);player.exh+=.1;if(crit){toast('Critical hit!');for(let i=0;i<8;i++)emitParticle(e.pos.x,e.pos.y+1,e.pos.z,(Math.random()-.5)*2,2,(Math.random()-.5)*2,TEX.item_diamond);}}
 return true;
}
function feedMob(e,a=localActor()){
  if(!e||MOB_DEFS[e.kind].hostile||e.dead||e.baby>0||e.breedCD>0||e.love>0||a.held!==B[MOB_DEFS[e.kind].food])return false;
  e.love=30;e.persistent=true;a.consume();sfx.pop();a.toast(e.kind+' is ready to breed');return true;
}
function feedTargetMob(){return feedMob(raycastMob());}
// The nearest player (the host or, on the host, any guest) holding this food within 8 blocks.
function temptPos(e,food){
 if(!food)return null;let best=null,bd=64;const p=e.pos;
 if(['playing','inventory','chat'].includes(gameState)&&inv.heldId()===food){const d=p.distanceToSquared(player.pos);if(d<bd){bd=d;best=player.pos;}}
 if(net.role==='host')for(const q of net.peers.values())if(q.name&&q.v&&!(q.flags&8)&&(q.held|0)===food){const d=p.distanceToSquared(q.v);if(d<bd){bd=d;best=q.v;}}
 return bd>2?best:null;
}
// Where a tamed pet's owner is: the local player for pets without one (older saves and the
// host's own), or a guest who is online in the host's world.
function ownerPos(e){if(!e.owner)return player.pos;if(net.role==='host')for(const q of net.peers.values())if(q.name===e.owner&&q.v&&!(q.flags&8))return q.v;return null;}
function spawnPassiveChunks(){
  if(world.dimension!=='overworld'||entities.length>=24)return;
  let checked=0;
  for(const c of world.chunks.values()){
    if(!c.data||mobChunks.has(ckey(c.cx,c.cz)))continue;
    mobChunks.add(ckey(c.cx,c.cz)); if(++checked>4)break;
    const R=mulberry32((world.seed^Math.imul(c.cx,73856093)^Math.imul(c.cz,19349663)^8153)>>>0);
    if(R()>.2)continue;
    const kinds=Object.keys(MOB_DEFS).filter(k=>!MOB_DEFS[k].hostile&&!MOB_DEFS[k].boat&&!['villager','guardian','strider'].includes(k)),kind=kinds[(R()*kinds.length)|0];
    for(let i=0;i<2;i++){
      const x=c.cx*16+3+((R()*10)|0),z=c.cz*16+3+((R()*10)|0);
      for(let y=CH-3;y>SEA;y--){const id=world.getBlock(x,y,z);if(id===B.grass||id===B.grass_taiga){if(world.getBlock(x,y+1,z)===0&&world.getBlock(x,y+2,z)===0)spawnMob(kind,x+.5,y+1,z+.5);break;}if(id>0&&BLOCKS[id].solid)break;}
    }
  }
}
function tickEntities(dt){
  const start=performance.now();activateDormant(); entityClock.tick++;worldStats.seconds+=dt;worldStats.distance+=Math.hypot(player.vel.x,player.vel.z)*dt;if(entityClock.tick%4===0&&player.sprinting&&player.onGround)emitParticle(player.pos.x,player.pos.y+.1,player.pos.z,(Math.random()-.5)*2,.6,(Math.random()-.5)*2,TEX.dirt); combat.cooldown=Math.max(0,combat.cooldown-dt);combat.hurt=Math.max(0,combat.hurt-dt);tickProjectiles(dt);tickXP(dt);tickFluids(dt);tickFire(dt);tickRandomBlocks(dt);updateSigns(dt);tickHostileSpawns(dt);tickSpawners(dt);tickWeatherRoof();tickRedstone(dt);tickMagic(dt);tickPortals(dt);tickEndPortals(dt);tickEndBoss(dt);if(gameState==='loading')return;tickFishing(dt);tickAutomation(dt);
  entityClock.spawnT-=dt;if(entityClock.spawnT<=0){entityClock.spawnT=.5;spawnPassiveChunks();}
  for(let i=entities.length-1;i>=0;i--){
    const e=entities[i],p=e.pos,d=MOB_DEFS[e.kind]; e.prev.copy(p);
    if(e.dead){e.dead+=dt;if(e.dead>.65){for(let n=0;n<8;n++)emitParticle(p.x,p.y+.5,p.z,(Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2,TEX.smoke);removeMob(e);}continue;}
    const dist=netNearestDist2(p);
    if(dist>128*128&&d.hostile&&!e.persistent){removeMob(e);continue;}
    if(dist>80*80&&!d.hostile&&!e.tamed){dormantMobs.push(mobRecord(e));removeMob(e);continue;}
    if(e.tamed&&!e.sitting){const op=ownerPos(e);if(op&&e.pos.distanceToSquared(op)>144){const px=Math.floor(op.x)+2,pz=Math.floor(op.z)+2,py=Math.floor(op.y);if(world.getBlock(px,py,pz)===0&&isSolidAt(px,py-1,pz)){e.pos.set(px+.5,py,pz+.5);e.prev.copy(e.pos);e.path=null;}}}
    if(!d.boss&&(dist>80*80||world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))<0)){if(d.burns&&net.role!=='client'&&world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))>=0)tickDaylightBurn(e,d,dt);continue;}
    if(d.hostile&&!d.boss&&CONFIG.difficulty==='peaceful'){removeMob(e);continue;}
    e.age+=dt;e.hurt=Math.max(0,e.hurt-dt);e.panic=Math.max(0,e.panic-dt);e.love=Math.max(0,e.love-dt);e.breedCD=Math.max(0,e.breedCD-dt);e.baby=Math.max(0,e.baby-dt);
    tickAnimalSpecial(e,dt);if(riding===e){(d.boat?tickBoatRide:tickRiding)(e,dt);continue;}
    if(e.rider){tickGuestMount(e,dt);continue;}
    if(d.boat){tickBoat(e,dt,false);continue;}
    if(d.boss){tickBoss(e,dt);continue;}
    if(d.hostile){tickHostile(e,dt,dist);mobPhysics(e,dt);e.walk+=Math.hypot(e.vel.x,e.vel.z)*dt*5;continue;}
    e.aiT-=dt;
    if(e.aiT<=0){e.aiT=1+Math.random()*3;if(!e.panic)e.yaw+=(Math.random()-.5)*3;e.moving=Math.random()>.3;}
    let speed=e.panic?d.speed*2.5:(e.moving?d.speed:0);
    const lure=!e.panic&&temptPos(e,B[d.food]);if(lure){e.yaw=Math.atan2(lure.x-p.x,lure.z-p.z);speed=d.speed;}
    if(e.love>0){
      for(const o of entities){if(o===e||o.kind!==e.kind||o.love<=0||o.dead)continue;
        const dd=o.pos.distanceToSquared(p);if(dd<100){e.yaw=Math.atan2(o.pos.x-p.x,o.pos.z-p.z);speed=d.speed;}
        if(dd<2.5&&entities.length<ENTITY_LIMIT){const baby=spawnMob(e.kind,p.x,p.y,p.z,{baby:1200,persistent:true});if(baby){e.love=o.love=0;e.breedCD=o.breedCD=300;sfx.pop();}break;}
      }
      if(entityClock.tick%10===0)emitParticle(p.x,p.y+d.h+.2,p.z,0,.8,0,TEX.item_raw_beef);
    }
    if(e.kind==='villager')speed=villagerAI(e,dt,speed);
    speed=petAndGuardianAI(e,dt,speed);
    e.vel.x=Math.sin(e.yaw)*speed;e.vel.z=Math.cos(e.yaw)*speed;
    applyKnock(e,dt);mobPhysics(e,dt);e.walk+=speed*dt*5;
    if(p.y<-10)removeMob(e);
  }
  entityClock.ms=performance.now()-start;
}
// Where the rider's feet go relative to the mount, chosen so the seated hips meet the seat.
const RIDE_SEAT={boat:-.45,horse:.6,strider:1.15};
function updateEntities(dt){
  if(mouse.right&&inv.heldId()===B.bow&&gameState==='playing')combat.draw=Math.min(1,combat.draw+dt);else if(inv.heldId()!==B.bow)combat.draw=0;
  entityClock.acc=Math.min(entityClock.acc+dt,.2);
  let steps=0;while(entityClock.acc>=.05&&steps++<4){tickEntities(.05);if(gameState==='loading'){entityClock.acc=0;return;}entityClock.acc-=.05;}
  const alpha=entityClock.acc/.05;
  for(const e of entities){
    const m=e.model,p=e.pos,d=MOB_DEFS[e.kind];m.g.position.set(lerp(e.prev.x,p.x,alpha),lerp(e.prev.y,p.y,alpha),lerp(e.prev.z,p.z,alpha));
    if(riding===e){const g=m.g.position;player.pos.set(g.x,g.y+(d.boat?RIDE_SEAT.boat:RIDE_SEAT[e.kind]??RIDE_SEAT.horse),g.z);player.vel.set(0,0,0);if(d.boat)steerBoat(e,dt);}
    m.g.rotation.set(0,e.yaw,e.dead?Math.min(Math.PI/2,e.dead*3):0);m.g.scale.setScalar(mobScale(e));
    // per-mob lighting: dark in caves, lit by torches, bright in daylight
    e.lightT=(e.lightT||0)-dt;if(e.lightT<=0){e.lightT=.35+Math.random()*.2;m.light=lightAt(p.x,p.y+d.h*.6,p.z);}
    const L=Math.max(m.light??1,player.effects?.night_vision>0?.85:0,d.boss?.95:0),hurt=e.hurt>0,flash=e.fuse>0&&entityClock.tick%6<3;
    if(flash)m.mat.color.setRGB(1.7,1.7,1.7);else if(hurt)m.mat.color.setRGB(L,L*.35,L*.35);else m.mat.color.setRGB(L,L,L);
    for(const l of m.limbs)l.node.rotation[l.axis]=l.base+Math.sin((l.idle?e.age*3:e.walk)+l.phase)*l.amp;
    if(m.nodes.saddle)m.nodes.saddle.visible=!!e.saddled;
    if(!e.dead)m.head.rotation.y=clamp(wrapAngle(Math.atan2(player.pos.x-p.x,player.pos.z-p.z)-e.yaw),-.8,.8);
  }
  if(riding&&entities.includes(riding))updateCamera(0);
}

/* =========================================================================
   27. COMBAT & HOSTILES — cooldown melee, swept arrows, budgeted spawns,
       daylight burning, terrain explosions and difficulty-scaled attacks.
   ========================================================================= */
const combat={cooldown:0,hurt:0,draw:0,spawnT:0};
const projectiles=[],arrowGeometry=new THREE.BoxGeometry(.065,.065,.65);
let arrowMaterial;
function skyVisible(x,y,z){for(let yy=Math.floor(y)+1;yy<CH;yy++){const id=world.getBlock(Math.floor(x),yy,Math.floor(z));if(id<0||BLOCKS[id]?.opaque)return false;}return true;}
function blockLightAt(x,y,z){const c=world.get(x>>4,z>>4);return (c?.blockLight?.[(x&15)+((z&15)<<4)+(y<<8)]||0)&15;}
function clearSight(ax,ay,az,bx,by,bz){
 const dx=bx-ax,dy=by-ay,dz=bz-az,n=Math.ceil(Math.hypot(dx,dy,dz)*3);
 for(let i=1;i<n;i++){const id=world.getBlock(Math.floor(ax+dx*i/n),Math.floor(ay+dy*i/n),Math.floor(az+dz*i/n));if(id<0||BLOCKS[id]?.solid)return false;}return true;
}
function applyKnock(e,dt){e.vel.x+=e.knockX||0;e.vel.z+=e.knockZ||0;e.knockX=(e.knockX||0)*Math.exp(-10*dt);e.knockZ=(e.knockZ||0)*Math.exp(-10*dt);}
const BALLISTIC=new Set(['gunfire','marauder','sentry','drone','juggernaut']);   // hits from guns: each round counts
function mobDamage(n,cause,source=null){if(combat.hurt>0||!['playing','inventory','chat'].includes(gameState)||CONFIG.difficulty==='peaceful')return false;combat.hurt=BALLISTIC.has(cause)?.09:.65;if(blockWithShield(n,cause,source))return false;damage(n*(CONFIG.difficulty==='hard'?1.5:CONFIG.difficulty==='easy'?.5:1),cause);return true;}
function tickHostile(e,dt,dist){
 const d=MOB_DEFS[e.kind],p=e.pos,T=hostileTarget(p),pp=T.pos;dist=p.distanceToSquared(pp);
 e.attackT=Math.max(0,(e.attackT||0)-dt);e.sightT=(e.sightT||0)-dt;
 if(e.sightT<=0){e.sightT=.4;e.sees=dist<28*28&&clearSight(p.x,p.y+d.h*.8,p.z,pp.x,pp.y+1,pp.z);}
 tickDaylightBurn(e,d,dt);
 let speed=0;const live=T.mode!=='creative'&&T.active;
 // once a mob has seen its target it keeps hunting for a few seconds, pathing around walls
 if(e.sees&&live)e.memT=8;else e.memT=Math.max(0,(e.memT||0)-dt);
 if(live&&(e.sees||e.memT>0&&dist<40*40)){
   e.yaw=Math.atan2(pp.x-p.x,pp.z-p.z);speed=d.speed;
   if(e.kind==='ember_kite'){speed=dist<100?-.7:1;if(e.sees&&e.attackT<=0){e.attackT=3;const dx=pp.x-p.x,dy=pp.y+1-p.y,dz=pp.z-p.z,l=Math.hypot(dx,dy,dz)||1;spawnFireball(p.x,p.y+1,p.z,dx/l*12,dy/l*12,dz/l*12);}}
   else if(e.kind==='skeleton'){
     if(e.sees&&dist<100)speed=dist<16?-d.speed:0;
     if(e.sees&&e.attackT<=0){e.attackT=2;const dx=pp.x-p.x,dz=pp.z-p.z,dy=pp.y+1.1-(p.y+1.4),l=Math.hypot(dx,dy,dz)||1;spawnArrow(p.x,p.y+1.4,p.z,dx/l*17,(dy/l+Math.sqrt(dist)/400)*17,dz/l*17,'hostile');}
   }else if(e.kind==='creeper'){
     if(e.sees&&dist<9||e.fuse>0){e.fuse=Math.max(0,(e.fuse||0)+(dist<16?dt:-dt*2));speed=0;if(!e.hissed){e.hissed=true;sfx.fuse();}if(e.fuse>=1.5){explode(p.x,p.y+.5,p.z,3);removeMob(e);return;}}
   }else if(e.sees&&dist<2.5&&Math.abs(pp.y-p.y)<1.8&&e.attackT<=0){e.attackT=1;T.hurt(e.kind==='spider'?2:3,e.kind,p);}
   if(speed>0&&!d.flying&&!navYaw(e,pp.x,pp.y,pp.z))speed=0;
 }else {e.aiT-=dt;if(e.aiT<=0){e.aiT=2;e.yaw+=(Math.random()-.5)*2;}speed=.3*d.speed;}
 e.vel.x=Math.sin(e.yaw)*speed;e.vel.z=Math.cos(e.yaw)*speed;applyKnock(e,dt);
 if(e.kind==='slime'&&e.onGround&&entityClock.tick%25===0)e.vel.y=7;
 if(e.kind==='spider'&&e.onGround&&e.sees&&entityClock.tick%30===0)e.vel.y=7;
}
// Minecraft's rule: a hostile mob may spawn only where block light is 0 and the sky light, after the
// time of day darkens it (0 at noon, -11 at midnight; rain already dims uSky), is at most a random
// 0-7. Reads the mesher's light levels, so overhangs, tree canopies and cave mouths that still get
// sky light stay safe in daylight. (It used to only skip spots with open sky straight above.)
function hostileSpawnDark(x,y,z){const L=lightLevels(x,y,z);if(!L||L.b>0)return false;if(world.dimension==='nether')return true;
 const day=clamp((U.uSky.value-.16)/.84,0,1),sky=Math.max(0,L.s-Math.round((1-day)*11));return sky<=Math.floor(Math.random()*8);}
function tickHostileSpawns(dt){
 combat.spawnT-=dt;if(combat.spawnT>0||CONFIG.difficulty==='peaceful'||world.dimension==='end'||world.dimension==='outerend')return;combat.spawnT=1;
 let count=0;for(const e of entities)if(MOB_DEFS[e.kind].hostile)count++;
 if(count>=netHostileCap()||entities.length>=ENTITY_LIMIT)return;
 const pp=netSpawnCenter();
 for(let attempt=0;attempt<6;attempt++){
   const a=Math.random()*Math.PI*2,r=20+Math.random()*25,x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r),c=world.get(x>>4,z>>4);
   if(!c?.meshed||c.dirty)continue;
   const y=attempt<3?gen.heightAt(x,z)+1:Math.floor(8+Math.random()*Math.max(1,pp.y-8));
   if(y>=CH-2||world.getBlock(x,y,z)!==0||world.getBlock(x,y+1,z)!==0||!isSolidAt(x,y-1,z))continue;
   if(!hostileSpawnDark(x,y,z))continue;
   const kinds=['zombie','skeleton','spider','creeper'];if(gen.biomeAt(x,z)===8&&Math.random()<.4)kinds[0]='slime';spawnMob(world.dimension==='nether'?'ember_kite':kinds[(Math.random()*4)|0],x+.5,y,z+.5);break;
 }
}
function spawnArrow(x,y,z,vx,vy,vz,owner='player'){
 if(projectiles.length>=64)return null;
 if(!arrowMaterial){const t=new THREE.CanvasTexture(TILE_CANVAS.item_arrow);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;arrowMaterial=new THREE.MeshBasicMaterial({map:t});}
 const mesh=new THREE.Mesh(arrowGeometry,arrowMaterial),e={pos:new THREE.Vector3(x,y,z),vel:new THREE.Vector3(vx,vy,vz),owner,age:0,stuck:false,mesh};scene.add(mesh);mesh.position.copy(e.pos);projectiles.push(e);return e;
}
function removeArrow(e){const i=projectiles.indexOf(e);if(i>=0)projectiles.splice(i,1);scene.remove(e.mesh);}
function releaseBow(){
 if(inv.heldId()!==B.bow||combat.draw<.15||gameState!=='playing'){combat.draw=0;return;}
 const slot=inv.slots.findIndex(s=>s?.id===B.arrow);if(player.mode!=='creative'&&slot<0){toast('You need arrows');combat.draw=0;return;}
 if(player.mode==='survival'){if(--inv.slots[slot].count<=0)inv.slots[slot]=null;onInventoryChange();}
 camera.getWorldDirection(_rd);const v=12+combat.draw*18;spawnArrow(camera.position.x+_rd.x*.5,camera.position.y+_rd.y*.5,camera.position.z+_rd.z*.5,_rd.x*v,_rd.y*v,_rd.z*v);combat.draw=0;wearHeld(1);sfx.shoot();
}
function tickProjectiles(dt){
 for(let i=projectiles.length-1;i>=0;i--){const e=projectiles[i];e.age+=dt;if(e.age>30){removeArrow(e);continue;}
   if(e.stuck){if(e.owner==='player'&&e.pos.distanceToSquared(player.pos)<2&&inv.add(B.arrow,1)===0)removeArrow(e);continue;}
   if(e.owner!=='voidorb'&&e.owner!=='smallfire')e.vel.y-=12*dt;const steps=Math.max(1,Math.ceil(e.vel.length()*dt/.15)),sd=dt/steps;
   for(let k=0;k<steps;k++){
     e.pos.addScaledVector(e.vel,sd);const p=e.pos,id=world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));
     if(id<0||BLOCKS[id]?.solid){if(id===B.star_glass&&world.dimension==='end'&&e.owner==='player'){const bx=Math.floor(p.x),by=Math.floor(p.y),bz=Math.floor(p.z);world.setBlock(bx,by,bz,0);explode(bx+.5,by+.5,bz+.5,3);e.age=31;break;}if(e.owner==='egg'||e.owner==='pearl'){(e.owner==='pearl'?pearlImpact:eggImpact)(e);e.age=31;}else if(e.owner==='fireball'||e.owner==='voidorb'){explode(e.pos.x,e.pos.y,e.pos.z,2);e.age=31;}else if(e.owner==='smallfire'){for(let k=0;k<5;k++)emitParticle(p.x,p.y,p.z,(Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2,TEX.smoke);e.age=31;}else e.stuck=true;break;}
     if(e.owner==='hostile'||e.owner==='fireball'||e.owner==='voidorb'||e.owner==='smallfire'){
       const pp=player.pos,big=e.owner==='voidorb'?.5:0;if(Math.abs(p.x-pp.x)<PW+.08+big&&Math.abs(p.z-pp.z)<PW+.08+big&&p.y>pp.y-big&&p.y<pp.y+PH+big){const hit=mobDamage(e.owner==='arrow'||e.owner==='hostile'?4:e.owner==='smallfire'?5:6,e.owner==='fireball'||e.owner==='smallfire'?'fire':e.owner==='voidorb'?'starwing':'arrow',{x:pp.x-e.vel.x,z:pp.z-e.vel.z});if(hit&&(e.owner==='fireball'||e.owner==='smallfire')&&!player.effects?.fire_resistance)player.fire=5;if(e.owner==='voidorb')explode(p.x,p.y,p.z,1);e.age=31;break;}
       if(netProjectileHit(e,p)){if(e.owner==='voidorb')explode(p.x,p.y,p.z,1);e.age=31;break;}
     }else for(const m of entities){const d=MOB_DEFS[m.kind],s=mobScale(m);if(!m.dead&&Math.abs(p.x-m.pos.x)<d.w*s&&Math.abs(p.z-m.pos.z)<d.w*s&&p.y>m.pos.y&&p.y<m.pos.y+d.h*s){if(e.owner==='egg')eggImpact(e);else if(e.owner==='pearl'){hurtMob(m,1);pearlImpact(e);}else hurtMob(m,6);e.age=31;break;}}
     if(e.age>30)break;
   }
   e.mesh.position.copy(e.pos);if(!e.stuck)e.mesh.lookAt(e.pos.x+e.vel.x,e.pos.y+e.vel.y,e.pos.z+e.vel.z);
 }
}
// Explosions: rays cast from the centre lose energy to each block's blast resistance, so
// soft ground craters wider than stone and cover (or water) protects. Entities take damage
// and knockback scaled by distance and by how much of them the blast can see. The look and
// sound live in boomFx / sfx.explode: flash, fireball, smoke column, dust ring, sparks,
// flung debris, a shockwave, terrain lit by the fireball, camera shake and delayed sound.
const blastRes=b=>b.hardness<=0?0:b.hardness<1?b.hardness:b.hardness*1.6;
function blastSees(x0,y0,z0,x1,y1,z1){const d=Math.hypot(x1-x0,y1-y0,z1-z0),n=Math.ceil(d/.35);
 for(let i=1;i<n;i++){const t=i/n,id=world.getBlock(Math.floor(x0+(x1-x0)*t),Math.floor(y0+(y1-y0)*t),Math.floor(z0+(z1-z0)*t));if(id>0&&BLOCKS[id].solid&&BLOCKS[id].opaque)return false;}return true;}
function explode(x,y,z,radius){
 const power=radius,cid=world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z)),wet=cid>0&&!!BLOCKS[cid].liquid,hit=new Map();
 if(!wet)for(let i=0;i<16;i++)for(let j=0;j<16;j++)for(let k=0;k<16;k++){if(i&&i<15&&j&&j<15&&k&&k<15)continue;
  let dx=i/15*2-1,dy=j/15*2-1,dz=k/15*2-1;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
  let f=power*(.7+Math.random()*.6),px=x,py=y,pz=z;
  while(f>0){const bx=Math.floor(px),by=Math.floor(py),bz=Math.floor(pz),id=world.getBlock(bx,by,bz);if(id<0)break;
   if(id>0){const b=BLOCKS[id],res=b.hardness<0||b.blastProof||id===B.obsidian||id===B.crying_obsidian?1e9:b.liquid?100:blastRes(b);f-=(res+.3)*.3;if(f>0&&res<100)hit.set(posKey(bx,by,bz),[bx,by,bz,id]);}
   px+=dx*.3;py+=dy*.3;pz+=dz*.3;f-=.225;}}
 const chips=[];let n=0;
 for(const [bx,by,bz,id] of hit.values()){const b=BLOCKS[id];
  if(id===B.tnt){const e=primeTNT(bx,by,bz,.5+Math.random());if(e){const dx=e.pos.x-x,dz=e.pos.z-z,l=Math.hypot(dx,dz)||1;e.vel.set(dx/l*5,6+Math.random()*3,dz/l*5);}continue;}
  if(b.container)dropContainer(bx,by,bz);world.setBlock(bx,by,bz,0);unlinkShape(bx,by,bz,id);breakPistonLink(bx,by,bz,id);
  if(chips.length<40&&(n++)%2===0)chips.push([bx,by,bz,id]);
  if(b.drop&&Math.random()<.3){const it=spawnItem(b.drop,1,bx+.5,by+.4,bz+.5);if(it){const dx=bx+.5-x,dy=by+.5-y,dz=bz+.5-z,l=Math.hypot(dx,dy,dz)||1,v=6+Math.random()*6;it.vel.set(dx/l*v,Math.abs(dy/l)*v*.6+4+Math.random()*3,dz/l*v);}}
 }
 const push=(px,py,pz,h)=>{const dist=Math.hypot(px-x,py+h*.5-y,pz-z);if(dist>=power*2)return null;
  const see=[0,.5,1].filter(t=>blastSees(x,y,z,px,py+h*t+.05,pz)).length/3,impact=(1-dist/(power*2))*see,l=dist||1;
  return {impact,dmg:Math.ceil((impact*impact+impact)/2*power*6),nx:(px-x)/l,ny:(py+h*.5-y)/l,nz:(pz-z)/l};};
 for(const e of entities){if(e.dead)continue;const d=MOB_DEFS[e.kind],r=push(e.pos.x,e.pos.y,e.pos.z,d.h*mobScale(e));if(!r||r.impact<=0)continue;
  hurtMob(e,r.dmg);e.knockX=r.nx*r.impact*16;e.knockZ=r.nz*r.impact*16;if(e.vel)e.vel.y=Math.max(e.vel.y,r.impact*9);if(typeof flingMob==='function')flingMob(e,r,power);}
 for(const it of itemEntities){const r=push(it.pos.x,it.pos.y,it.pos.z,.25);if(r&&r.impact>0){it.vel.x+=r.nx*r.impact*14;it.vel.y+=Math.max(.3,r.ny+.5)*r.impact*10;it.vel.z+=r.nz*r.impact*14;}}
 for(const t of primedTNT){const r=push(t.pos.x,t.pos.y,t.pos.z,.96);if(r&&r.impact>0){t.vel.x+=r.nx*r.impact*10;t.vel.y+=r.impact*8;t.vel.z+=r.nz*r.impact*10;}}
 blastPlayer(x,y,z,power);
 explosionEffects(x,y,z,power,{wet,chips});
}
function blastPlayer(x,y,z,power){
 const h=1.8,p=player.pos,dist=Math.hypot(p.x-x,p.y+h*.5-y,p.z-z);if(dist>=power*2)return;
 const see=[0,.5,1].filter(t=>blastSees(x,y,z,p.x,p.y+h*t+.05,p.z)).length/3,impact=(1-dist/(power*2))*see,l=dist||1;if(impact<=0)return;
 const dmg=Math.ceil((impact*impact+impact)/2*power*6);if(dmg>0)mobDamage(dmg,'explosion');
 if(!(player.mode==='creative'&&player.flying)){const hl=Math.hypot(p.x-x,p.z-z)||1,push=impact*(10+power*3.5);player.kbx=(player.kbx||0)+(p.x-x)/hl*push;player.kbz=(player.kbz||0)+(p.z-z)/hl*push;player.vel.x+=(p.x-x)/hl*push*.6;player.vel.z+=(p.z-z)/hl*push*.6;player.vel.y=Math.max(player.vel.y,(Math.max((p.y+h*.5-y)/l,0)+.55)*impact*(10+power*1.5));player.onGround=false;}
 if(dist<power*1.6&&typeof sfx==='object')sfx.deafen?.(1-dist/(power*1.6));
}
// ---- explosion look & feel (also used by multiplayer guests from the 'boom' message)
const boomFx={P:[],max:1600,mesh:null,trauma:0,t:0,flashes:[]};
const BOOM_VERT=`attribute vec3 iPos; attribute vec4 iData; attribute vec4 iExtra; varying vec2 vUv; varying vec4 vD; varying vec4 vE; varying vec3 vW;
 void main(){ vUv=position.xy*2.0; vD=iData; vE=iExtra;
  vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  float c=cos(iExtra.z), s=sin(iExtra.z); vec2 p=vec2(c*position.x-s*position.y,s*position.x+c*position.y);
  if(iData.w>6.5){ R=normalize(vec3(R.x,0.0,R.z)+vec3(1e-4,0.0,0.0)); Up=vec3(0.0,1.0,0.0); p=position.xy; }   // 7 flame tongue: stays upright
  vec3 w=iPos+(R*p.x+Up*p.y)*iData.x; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }`;
const BOOM_FRAG=`uniform float uHdr,uExposure,uSky,uSoft; uniform vec3 uSunRad,uSunDir,uFogColor; uniform vec3 uAmb[6]; uniform vec2 uFog,uScreen,uNearFar; uniform sampler2D uSceneDep;
 varying vec2 vUv; varying vec4 vD; varying vec4 vE; varying vec3 vW;
 float bh(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
 float bn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(bh(i),bh(i+vec2(1.0,0.0)),f.x),mix(bh(i+vec2(0.0,1.0)),bh(i+vec2(1.0,1.0)),f.x),f.y); }
 float fbm(vec2 p){ return bn(p)*0.5+bn(p*2.1+3.7)*0.28+bn(p*4.3+9.1)*0.14+bn(p*8.7+1.3)*0.08; }
 // incandescent colour of a cooling gas (approximate blackbody, 900 K .. 3000 K), linear
 vec3 bb(float h){ h=clamp(h,0.0,1.0); return vec3(1.0,0.18+0.72*h*h,0.02+0.6*h*h*h)*(0.05+h*h*h*3.0); }
 float linZ(float d){ float z=d*2.0-1.0; return 2.0*uNearFar.x*uNearFar.y/(uNearFar.y+uNearFar.x-z*(uNearFar.y-uNearFar.x)); }
 void main(){
  float r=length(vUv); if(r>1.0) discard;
  float kind=vD.w, age=vD.y, seed=vD.z, heat=vE.x, op=vE.y; vec3 C=vec3(0.0), E=vec3(0.0); float a=0.0;
  vec3 V=normalize(cameraPosition-vW);
  if(kind<1.5){   // 0 fireball/smoke puff, 1 dust or spray
   float n=fbm(vUv*1.6+seed*17.0+vec2(0.0,age*0.6)), edge=r+(n-0.5)*0.8; a=smoothstep(1.0,0.3,edge)*op;
   vec3 Rw=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Uw=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
   vec3 N=normalize(Rw*vUv.x+Uw*vUv.y+V*sqrt(max(0.0,1.0-r*r))*0.8);
   float sunNL=0.35+0.65*max(dot(N,uSunDir),0.0), selfSh=mix(0.55,1.0,n);
   vec3 alb=kind<0.5?mix(vec3(0.06,0.06,0.058),vec3(0.26,0.255,0.25),n*n):(vE.w>0.5?vec3(0.85,0.9,0.95):mix(vec3(0.3,0.25,0.2),vec3(0.5,0.44,0.37),n));
   if(uHdr<0.5) alb*=1.5;
   vec3 lit=uHdr>0.5?(uSunRad*sunNL*0.9+uAmb[2]*0.85+uAmb[3]*0.3)*selfSh:vec3(max(uSky,0.12))*(0.55+0.45*sunNL)*selfSh;
   C=alb*lit;
   float core=heat*smoothstep(0.95,0.05,edge+0.35*(1.0-n));          // glowing inner gas
   E=bb(heat*(0.55+0.6*n))*core*(uHdr>0.5?14.0:1.6)*a;
  } else if(kind<2.5){   // 2 spark / ember
   E=bb(heat)*(uHdr>0.5?40.0:2.5)*max(exp(-r*r*5.0)-0.0067,0.0)*op;
  } else if(kind<3.5){   // 3 flash (falls to zero at the sprite edge)
   E=vec3(1.0,0.82,0.55)*max(exp(-r*r*6.0)-0.0025,0.0)*op*(uHdr>0.5?45.0:2.2);
  } else if(kind>6.5){   // 7 flame tongue (section 59): a noisy teardrop that licks upward and cools from white-yellow to deep red
   float y=vUv.y*0.5+0.5, n=fbm(vec2(vUv.x*1.7+seed,vUv.y*1.3-age*3.2+seed*0.37)), n2=bn(vec2(vUv.x*3.1-seed,vUv.y*2.4-age*5.0));
   float x=vUv.x+(n-0.5)*0.75*y+(n2-0.5)*0.18;
   float w=0.62*pow(max(1.0-y,0.0),0.75)*smoothstep(-0.12,0.22,y);
   float m=smoothstep(w,w*0.35,abs(x))*smoothstep(0.0,0.35,n+(1.0-y)*0.9-0.42);
   float core=smoothstep(w*0.55,0.0,abs(x))*(1.0-y);
   float h=clamp(0.42+0.58*heat*(0.35+0.75*core+0.3*n)-y*0.3,0.0,1.0);
   E=bb(min(h,uHdr>0.5?0.74:0.92))*(uHdr>0.5?1.3:1.0)*m*op; a=m*op*0.5;   // a little occlusion so it reads orange against a bright sky
  } else if(kind>4.5){   // 5 Cherenkov blue / 6 radioactive green glow mote (section 57)
   vec3 gc=kind<5.5?vec3(0.3,0.7,1.0):vec3(0.55,1.0,0.3); E=gc*(uHdr>0.5?22.0:1.8)*max(exp(-r*r*4.0)-0.018,0.0)*op;
  } else {               // 4 shockwave: thin condensation ring
   a=smoothstep(0.78,0.94,r)*smoothstep(1.0,0.95,r)*op*0.35; C=uHdr>0.5?(uAmb[2]*1.6+uSunRad*0.4):vec3(max(uSky,0.2));
  }
  if(uSoft>0.5){ float zs=linZ(texture2D(uSceneDep,gl_FragCoord.xy/uScreen).r), zp=linZ(gl_FragCoord.z); float sf=clamp((zs-zp)/max(vD.x*0.35,0.2),0.0,1.0); a*=sf; E*=sf; }
  float f=smoothstep(uFog.x,uFog.y,length(vW-cameraPosition));
  // premultiplied alpha: lit smoke blends over the scene by its alpha, glowing gas adds on top
  // glow is adapted like torchlight (exposure^0.4) so a night blast does not white out the screen
  vec3 cs=uHdr>0.5?pow(max(C*uExposure,0.0),vec3(1.0/2.2)):C, ce=uHdr>0.5?pow(max(E*pow(uExposure,0.4),0.0),vec3(1.0/2.2)):E;
  gl_FragColor=vec4(mix(cs,uFogColor,f)*a+ce*(1.0-f),a);
 }`;
function boomInit(){
 if(boomFx.mesh)return;const base=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();
 g.index=base.index;g.setAttribute('position',base.attributes.position);g.instanceCount=0;
 const M=boomFx.max;boomFx.aPos=new THREE.InstancedBufferAttribute(new Float32Array(M*3),3);boomFx.aData=new THREE.InstancedBufferAttribute(new Float32Array(M*4),4);boomFx.aExtra=new THREE.InstancedBufferAttribute(new Float32Array(M*4),4);
 for(const a of [boomFx.aPos,boomFx.aData,boomFx.aExtra])a.setUsage(THREE.DynamicDrawUsage);
 g.setAttribute('iPos',boomFx.aPos);g.setAttribute('iData',boomFx.aData);g.setAttribute('iExtra',boomFx.aExtra);
 boomFx.U={uHdr:{value:0},uSoft:{value:0},uExposure:U.uExposure,uSky:U.uSky,uSunRad:U.uSunRad,uSunDir:U.uSunDir,uFogColor:U.uFogColor,uAmb:U.uAmb,uFog:U.uFog,uScreen:U.uScreen,uNearFar:U.uNearFar,uSceneDep:U.uSceneDep};
 const mat=new THREE.ShaderMaterial({uniforms:boomFx.U,vertexShader:BOOM_VERT,fragmentShader:BOOM_FRAG,transparent:true,depthWrite:false,
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation});
 boomFx.mesh=new THREE.Mesh(g,mat);boomFx.mesh.frustumCulled=false;boomFx.mesh.renderOrder=4;scene.add(boomFx.mesh);
}
// kind: 0 puff (heat>0 = fireball), 1 dust/spray, 2 spark, 3 flash, 4 shockwave, 5/6 blue/green glow, 7 flame tongue
function boomPart(o){if(boomFx.P.length>=boomFx.max)boomFx.P.shift();boomFx.P.push(Object.assign({vx:0,vy:0,vz:0,size:1,grow:0,growK:2,life:1,age:0,kind:0,heat:0,cool:2,drag:1,rise:0,grav:0,rot:Math.random()*6.28,spin:(Math.random()-.5)*.6,op:1,tint:0,seed:Math.random()*50},o));}
const _bxDir=(up=0)=>{let x,y,z,l;do{x=Math.random()*2-1;y=Math.random()*2-1;z=Math.random()*2-1;l=x*x+y*y+z*z;}while(l>1||l<.05);l=Math.sqrt(l);y=y/l*(1-up)+up;return [x/l,y,z/l];};
function explosionEffects(x,y,z,power,o={}){
 boomInit();const s=power/4,wet=!!o.wet,P=boomPart;
 const dist=camera.position.distanceTo(_boomV.set(x,y,z));
 sfx.explode(dist,power);boomFx.trauma=Math.min(1.2,boomFx.trauma+Math.max(0,1-dist/(28*s+10))*1.1*Math.sqrt(s));
 boomFx.flashes.push({x,y,z,age:0,s});
 P({x,y,z,kind:3,size:16*s,life:.16,op:1});
 P({x,y,z,kind:4,size:1,grow:30*s,growK:9,life:.42,drag:0});
 // ground under the blast, for the dust ring
 let gy=Math.floor(y);for(let k=0;k<6;k++){const id=world.getBlock(Math.floor(x),gy-1,Math.floor(z));if(id>0&&BLOCKS[id].solid)break;gy--;}
 if(wet){ // underwater: a dome of white spray and a churning column instead of fire
  for(let i=0;i<40*s;i++){const [dx,dy,dz]=_bxDir(.55),v=(5+Math.random()*12)*s;P({x,y,z,vx:dx*v,vy:dy*v*1.4,vz:dz*v,kind:1,tint:1,size:.8,grow:3*s,growK:2.5,life:1.4+Math.random()*1.8,drag:1.6,grav:9});}
 }else{
  for(let i=0;i<26*s;i++){const [dx,dy,dz]=_bxDir(.25),v=(5+Math.random()*10)*s;     // fireball
   P({x:x+dx*.4,y:y+dy*.4,z:z+dz*.4,vx:dx*v,vy:dy*v,vz:dz*v,kind:0,heat:1,cool:1.2+Math.random()*1.3,size:(1+Math.random())*s,grow:(2.6+Math.random()*2)*s,growK:3,life:1.6+Math.random()*1.6,drag:4.5,rise:2.2});}
 }
 for(let i=0;i<30*s;i++){const [dx,dy,dz]=_bxDir(.6),v=(1.5+Math.random()*4)*s;            // rising smoke column, starting a moment later
  P({x:x+dx*1.2*s,y:y+Math.random()*1.5,z:z+dz*1.2*s,vx:dx*v*.6,vy:v,vz:dz*v*.6,kind:wet?1:0,tint:wet?1:0,heat:wet?0:.12,cool:3,size:1.4*s,grow:(4.5+Math.random()*3)*s,growK:.55,life:6+Math.random()*5,age:-.1-Math.random()*.6,drag:.7,rise:wet?.3:1.2,op:.85});}
 for(let i=0;i<22*s;i++){const a=Math.random()*6.283,v=(9+Math.random()*9)*s;              // dust ring hugging the ground
  P({x:x+Math.cos(a)*.8,y:gy+.4+Math.random()*.4,z:z+Math.sin(a)*.8,vx:Math.cos(a)*v,vy:.6+Math.random(),vz:Math.sin(a)*v,kind:1,tint:wet?1:0,size:.9*s,grow:(3+Math.random()*2)*s,growK:1.4,life:2.5+Math.random()*2.5,drag:2.6,op:.5});}
 if(!wet)for(let i=0;i<70*s;i++){const [dx,dy,dz]=_bxDir(.2),v=(10+Math.random()*22)*s;       // sparks and burning embers
  P({x,y,z,vx:dx*v,vy:dy*v+3,vz:dz*v,kind:2,heat:1,cool:.7+Math.random()*1.2,size:.08+Math.random()*.1,life:.5+Math.random()*1.4,drag:.9,grav:14});}
 // debris: chips of the destroyed blocks, flung out with the blast
 for(const [bx,by,bz,id] of o.chips||[]){const tile=particleTile(id);for(let k=0;k<5;k++){const dx=bx+.5-x,dy=by+.5-y,dz=bz+.5-z,l=Math.hypot(dx,dy,dz)||1,v=8+Math.random()*12;
  emitParticle(bx+Math.random(),by+Math.random(),bz+Math.random(),dx/l*v+(Math.random()-.5)*4,Math.abs(dy/l)*v*.5+5+Math.random()*7,dz/l*v+(Math.random()-.5)*4,tile);}}
}
const _boomV=new THREE.Vector3(),_boomR=new THREE.Vector3(),_boomUp=new THREE.Vector3();
function updateBoomFx(dt){
 boomFx.t+=dt;
 // primed TNT: fuse sparks and a smoke wisp from the top, a white pulse that quickens, a swell before it blows
 if(primedTNT.length)for(const e of primedTNT){if(Math.random()<dt*28){boomInit();boomPart({x:e.pos.x+(Math.random()-.5)*.2,y:e.pos.y+1.02,z:e.pos.z+(Math.random()-.5)*.2,vx:(Math.random()-.5)*2.5,vy:1.5+Math.random()*2.5,vz:(Math.random()-.5)*2.5,kind:2,heat:.9,cool:2.5,size:.05+Math.random()*.05,life:.35+Math.random()*.3,grav:9});}
  if(Math.random()<dt*7){boomInit();boomPart({x:e.pos.x,y:e.pos.y+1.1,z:e.pos.z,vy:.8,vx:(Math.random()-.5)*.3,vz:(Math.random()-.5)*.3,kind:0,heat:.05,cool:4,size:.18,grow:.7,growK:1,life:1.4,drag:.6,rise:.6,op:.45});}
  const sw=e.fuse<.35?1+(.35-e.fuse)*.25:1;e.mesh.scale.setScalar(.96*sw);}
 if(boomFx.flashes.length){let best=null,bi=0;for(const f of boomFx.flashes){f.age+=dt;const k=Math.exp(-f.age*9)*1.2+Math.max(0,1-f.age/1.4)*.08;if(k>bi){bi=k;best=f;}}
  boomFx.flashes=boomFx.flashes.filter(f=>f.age<1.6);U.uBoom.value.set(best?best.x:0,best?best.y:0,best?best.z:0,best?bi*best.s:0);}
 else U.uBoom.value.w=0;
 // camera shake (trauma model: offset ~ trauma^2, smooth noise, decays)
 if(boomFx.trauma>0){boomFx.trauma=Math.max(0,boomFx.trauma-dt*1.3);if(gameState!=='title'){const k=boomFx.trauma*boomFx.trauma,t=boomFx.t*30;
  const nx=Math.sin(t*1.13)+Math.sin(t*2.71+1.3)*.5,ny=Math.sin(t*1.37+2.1)+Math.sin(t*3.07)*.5,nr=Math.sin(t*.91+4.2);
  _boomR.setFromMatrixColumn(camera.matrixWorld,0);_boomUp.setFromMatrixColumn(camera.matrixWorld,1);
  camera.position.addScaledVector(_boomR,nx*k*.12).addScaledVector(_boomUp,ny*k*.12);camera.rotation.z+=nr*k*.035;camera.rotation.x+=ny*k*.012;}}
 const P=boomFx.P;if(!P.length&&!boomFx.mesh)return;
 let w=0;const ap=boomFx.aPos.array,ad=boomFx.aData.array,ae=boomFx.aExtra.array;
 for(let i=0;i<P.length;i++){const p=P[i];p.age+=dt;if(p.age>=p.life)continue;
  if(p.age>=0){const dr=Math.exp(-p.drag*dt);p.vx*=dr;p.vz*=dr;p.vy=p.vy*dr+(p.rise*(p.kind===0?Math.max(.25,p.heat):1)-p.grav)*dt;
   const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt,nz=p.z+p.vz*dt;
   if(p.kind===2||p.kind===1){const id=world.getBlock(Math.floor(nx),Math.floor(ny),Math.floor(nz));if(id>0&&BLOCKS[id].solid){p.vy=p.kind===2?-p.vy*.35:0;p.vx*=.5;p.vz*=.5;}else{p.x=nx;p.y=ny;p.z=nz;}}
   else{p.x=nx;p.y=ny;p.z=nz;}
   p.heat*=Math.exp(-p.cool*dt);p.rot+=p.spin*dt;}
  P[w++]=p;}
 P.length=w;
 boomFx.U.uHdr.value=shadersOn()?1:0;boomFx.U.uSoft.value=shadersOn()&&U.uRefract.value>.5?1:0;
 let n=0;for(let i=P.length-1;i>=0&&n<boomFx.max;i--){const p=P[i];if(p.age<0)continue;const t=p.age/p.life;
  const size=p.size+p.grow*(1-Math.exp(-p.age*p.growK)),fade=Math.min(1,p.age/.06+(p.kind>=2?1:0))*(p.kind===3?1-t:p.kind===4?1-t:1-Math.max(0,(t-.45)/.55)**1.5);
  ap[n*3]=p.x;ap[n*3+1]=p.y;ap[n*3+2]=p.z;ad[n*4]=size;ad[n*4+1]=p.age;ad[n*4+2]=p.seed;ad[n*4+3]=p.kind;ae[n*4]=p.heat;ae[n*4+1]=p.op*fade;ae[n*4+2]=p.rot;ae[n*4+3]=p.tint;n++;}
 if(boomFx.mesh){boomFx.mesh.geometry.instanceCount=n;boomFx.mesh.visible=n>0;for(const a of [boomFx.aPos,boomFx.aData,boomFx.aExtra])a.needsUpdate=true;}
}
{const _uc=updateCamera;updateCamera=function(dt){_uc(dt);updateBoomFx(dt);};}
/* =========================================================================
   28. EQUIPMENT & EXPERIENCE — per-stack durability survives every storage
       path; armor is equipped by slot, drawn over the original preview doll.
   ========================================================================= */
function buildEquipmentTextures(){
 for(const [name,col] of [['iron_nugget',[205,211,218]],['gold_nugget',[241,196,51]]])makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(col,R,40),Math.abs(x-8)+Math.abs(y-8)<5?255:0);});
 const colors={leather:[150,90,54],iron:[208,214,218],golden:[237,192,58],diamond:[83,213,204]};
 for(const [m] of ARMOR_MATS)for(const [i,kind] of ['helmet','chestplate','leggings','boots'].entries())makeTile('item_'+m+'_'+kind,(P,R)=>{
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    let inside=i===0 ? x>=3&&x<=12&&y>=3&&y<=10&&!(x>=5&&x<=10&&y>=7) : i===1 ? y>=3&&y<=13&&x>=2&&x<=13&&!(y<5&&x>5&&x<10)&&!(y>6&&(x<4||x>11)) : i===2 ? x>=4&&x<=11&&y>=2&&y<=14&&!(y>6&&x>=7&&x<=8) : y>=7&&y<=13&&x>=3&&x<=12&&!(x>=7&&x<=8);
    P(x,y,vary(colors[m],R,28),inside?255:0);
   }
 });
 makeTile('xp_orb',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(x+y<14?[197,255,82]:[92,184,40],R,30));});
 CREATIVE_TABS[3].items.push(...Array.from({length:5},(_,i)=>320+i),...Array.from({length:16},(_,i)=>330+i),B.iron_nugget,B.gold_nugget,B.bow);
}
function wearHeld(n=1){if(player.mode==='creative')return;const s=inv.held(),d=s&&ITEMS[s.id];if(!d?.durability)return;if(Math.random()<1-1/(1+(s.en?.unbreaking||0)))return;s.d=(s.d??d.durability)-n;if(s.d<=0){inv.slots[inv.sel]=null;sfx.toolBreak();}onInventoryChange();}
function absorbDamage(n,cause){
 if(['fall','starve','drown','void'].includes(cause))return Math.max(1,Math.ceil(n));
 let defense=0;
 for(let i=0;i<4;i++){const s=armorSlots[i],d=s&&ITEMS[s.id];if(!d||d.armor!==i)continue;defense+=d.defense+(s.en?.protection||0);if(d.unbreakable)continue;s.d=(s.d??d.durability)-Math.max(1,Math.floor(n/4));if(s.d<=0){armorSlots[i]=null;sfx.toolBreak();}}
 return Math.max(1,Math.floor(n*(1-Math.min(20,defense)*.04)));
}
let armorPreviewKey='',armorPreviewURL='';
function armorPreview(){
 const key=armorSlots.map(s=>s?.id||0).join(',');if(key===armorPreviewKey&&armorPreviewURL)return armorPreviewURL;armorPreviewKey=key;
 const cv=pxCanvas(16,24,ctx=>{ctx.drawImage(GUI.dollCanvas,0,0,16,24);
   for(let i=0;i<4;i++){const st=armorSlots[i];if(!st)continue;const d=ITEMS[st.id],m=armorMatOf(d),col={leather:'#966138',iron:'#cdd6dc',golden:'#e9bf35',diamond:'#50cdbf',netherite:'#4d4449'}[m];ctx.fillStyle=col||'#aaa';
    if(i===0){ctx.fillRect(3,0,10,3);ctx.fillRect(3,3,1,3);ctx.fillRect(12,3,1,3);}if(i===1){ctx.fillRect(4,8,8,7);ctx.fillRect(1,9,3,3);ctx.fillRect(12,9,3,3);}if(i===2){ctx.fillRect(4,16,3,6);ctx.fillRect(9,16,3,6);}if(i===3){ctx.fillRect(3,22,4,2);ctx.fillRect(9,22,4,2);}
   }
 });return armorPreviewURL=cv.toDataURL();
}
const xpOrbs=[],xpGeometry=new THREE.BoxGeometry(.18,.18,.18);let xpMaterial;
function spawnXP(value,x,y,z){if(value<=0)return null;if(xpOrbs.length>=96){xpOrbs[0].value+=value;return xpOrbs[0];}
 if(!xpMaterial){const t=new THREE.CanvasTexture(TILE_CANVAS.xp_orb);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;xpMaterial=new THREE.MeshBasicMaterial({map:t});}
 const e={value,pos:new THREE.Vector3(x,y,z),vel:new THREE.Vector3((Math.random()-.5)*2,3,(Math.random()-.5)*2),age:0,mesh:new THREE.Mesh(xpGeometry,xpMaterial)};e.mesh.position.copy(e.pos);scene.add(e.mesh);xpOrbs.push(e);return e;
}
function removeXP(e){const i=xpOrbs.indexOf(e);if(i>=0)xpOrbs.splice(i,1);scene.remove(e.mesh);}
function tickXP(dt){
 for(let i=xpOrbs.length-1;i>=0;i--){const e=xpOrbs[i],p=e.pos,pp=player.pos;e.age+=dt;if(e.age>300){removeXP(e);continue;}
   const dx=pp.x-p.x,dy=pp.y+.8-p.y,dz=pp.z-p.z,dist=dx*dx+dy*dy+dz*dz;
   if(dist<.7&&gameState==='playing'){player.xp+=e.value;sfx.xp();removeXP(e);continue;}
   if(dist<64&&gameState==='playing'){const l=Math.sqrt(dist)||1;e.vel.set(dx/l*5,dy/l*5,dz/l*5);}else e.vel.y=Math.max(-10,e.vel.y-dt*16);
   const v=e.vel;for(let axis=0;axis<3;axis++){const amount=v.getComponent(axis)*dt;if(moveAxis(p,axis,amount,.1,.2)!==amount)v.setComponent(axis,axis===1?Math.abs(v.y)*.3:-v.getComponent(axis)*.3);}
   e.mesh.position.copy(p);e.mesh.rotation.y+=dt*2;
 }
}
/* =========================================================================
   29. FARMING — random ticks sample three blocks per 16³ section at 20 Hz.
       The .8 ms budget carries a rotating cursor; no farm scans per frame.
   ========================================================================= */
const farmClock={list:[],cursor:0,refresh:0,ms:0,samples:0};
function buildFarmTextures(){
 for(const wet of [false,true])makeTile(wet?'farmland_wet':'farmland_dry',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const ridge=y%4===0;P(x,y,vary(wet?(ridge?[69,45,30]:[94,62,38]):(ridge?[109,75,44]:[145,105,65]),R,20));}});
 for(const crop of ['wheat_crop','carrot_crop','potato_crop'])for(let stage=0;stage<8;stage++)makeTile(crop+'_'+stage,(P,R)=>{
  for(let i=0;i<256;i++)P(i&15,i>>4,[0,0,0],0);
  for(let n=0;n<5;n++){const x=2+n*3,h=3+stage;for(let k=0;k<h;k++){const leaf=(k+n)%3===0;const c=crop==='wheat_crop'&&stage>5?[204,178,64]:[74+stage*3,132+stage*3,43];P(x,15-k,vary(c,R,24));if(leaf)P(x+(n%2?1:-1),15-k,c);}if(stage===7&&crop!=='wheat_crop')for(let dx=-1;dx<=1;dx++)P(x+dx,14,crop==='carrot_crop'?[220,126,29]:[188,156,82]);}
 });
 for(const [i,name] of ['oak_sapling','spruce_sapling','birch_sapling','cherry_sapling'].entries())makeTile(name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const leaf=Math.abs(x-8)+Math.abs(y-6)<6;P(x,y,leaf?vary(i===3?[214,139,165]:[61,126-i*10,47],R,24):[116,83,45],leaf||(x===8&&y>6)?255:0);}});
 makeTile('sugar_cane',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y%5===0?[107,151,53]:[146,184,77],R,20),x%5===2||x%5===3?255:0);});
 makeTile('hay_bale',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y===3||y===12?[146,80,43]:[199+(x%3)*10,175,60],R,26));});
 for(const [name,c] of [['carrot',[226,139,38]],['potato',[188,158,94]],['baked_potato',[153,113,57]],['bone_meal',[224,224,196]],['paper',[233,227,206]]])makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const inside=name==='paper'?x>=3&&x<=12&&y>=3&&y<=12:Math.abs(x-8)+Math.abs(y-8)<7;P(x,y,vary(c,R,26),inside?255:0);}});
 CREATIVE_TABS[1].items.push(B.farmland,B.farmland_wet,B.oak_sapling,B.spruce_sapling,B.birch_sapling,B.cherry_sapling,B.sugar_cane,B.hay_bale);
 CREATIVE_TABS[3].items.push(B.carrot,B.potato,B.baked_potato,B.bone_meal,B.paper);
}
function farmland(id){return id===B.farmland||id===B.farmland_wet;}
function waterNear(x,y,z,r=4){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)for(let dy=0;dy<=1;dy++)if(BLOCKS[world.getBlock(x+dx,y+dy,z+dz)]?.fluid==='water')return true;return false;}
function hydrateFarmland(x,y,z){const wet=waterNear(x,y,z);world.setBlock(x,y,z,wet?B.farmland_wet:B.farmland);return wet;}
function growCrop(x,y,z,force=false){
 const id=world.getBlock(x,y,z),d=BLOCKS[id];if(!d?.crop)return false;
 if(!farmland(world.getBlock(x,y-1,z))){breakBlock(x,y,z,true);return false;}
 if(d.stage===7)return false;
 if(!force&&lightAt(x,y,z)<.45)return false;
 const growth=force?2+((Math.random()*3)|0):1;world.setBlock(x,y,z,id+Math.min(growth,7-d.stage));return true;
}
function growTree(x,y,z){
 const id=world.getBlock(x,y,z),d=BLOCKS[id];if(!d?.sapling||y>CH-9)return false;
 const below=world.getBlock(x,y-1,z);if(![B.dirt,B.grass,B.grass_taiga,B.grass_snow].includes(below))return false;
 const variants=[[B.log,B.leaves],[B.spruce_log,B.spruce_leaves],[B.birch_log,B.birch_leaves],[B.cherry_log,B.cherry_leaves]],v=variants[id-83],height=id===84?7:5;
 for(let dy=0;dy<=height+1;dy++)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
   const b=world.getBlock(x+dx,y+dy,z+dz);if(b<0||b!==0&&b!==id&&!BLOCKS[b].plant&&!LEAVES.has(b))return false;
 }
 world.setBlock(x,y-1,z,B.dirt);
 for(let dy=height-2;dy<=height+1;dy++){const radius=dy===height+1?1:2;for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++)if(Math.abs(dx)+Math.abs(dz)<=radius*2-1)world.setBlock(x+dx,y+dy,z+dz,v[1]);}
 for(let dy=0;dy<height;dy++)world.setBlock(x,y+dy,z,v[0]);return true;
}
function farmInteract(){
 if(!target)return false;const t=target,id=inv.heldId(),tool=ITEMS[id];
 if(tool?.tool==='hoe'&&[B.grass,B.grass_taiga,B.grass_snow,B.dirt].includes(t.id)&&world.getBlock(t.x,t.y+1,t.z)===0){world.setBlock(t.x,t.y,t.z,waterNear(t.x,t.y,t.z)?B.farmland_wet:B.farmland);wearHeld();sfx.blockPlace(B.dirt);return true;}
 if(id===B.bone_meal){const changed=BLOCKS[t.id].crop?growCrop(t.x,t.y,t.z,true):BLOCKS[t.id].sapling?growTree(t.x,t.y,t.z):false;if(changed){if(player.mode==='survival')inv.consumeHeld();sfx.pop();return true;}return false;}
 const crops={[B.seeds]:B.wheat_crop_0,[B.carrot]:B.carrot_crop_0,[B.potato]:B.potato_crop_0};
 if(crops[id]&&farmland(t.id)&&world.getBlock(t.x,t.y+1,t.z)===0){world.setBlock(t.x,t.y+1,t.z,crops[id]);if(player.mode==='survival')inv.consumeHeld();sfx.blockPlace(B.tall_grass);return true;}
 if(id===B.sugar_cane){const x=t.x+t.nx,y=t.y+t.ny,z=t.z+t.nz,below=world.getBlock(x,y-1,z);if(world.getBlock(x,y,z)!==0)return false;const valid=below===B.sugar_cane||[B.sand,B.dirt,B.grass].includes(below)&&waterNear(x,y-1,z,1);if(!valid)return false;world.setBlock(x,y,z,id);if(player.mode==='survival')inv.consumeHeld();return true;}
 return false;
}
function farmDrops(id,x,y,z,wartAge=0){
 const d=BLOCKS[id];
 if(id===B.nether_wart_block){const age=wartAge;spawnItem(B.nether_wart,age>=3?2+((Math.random()*3)|0):1,x+.5,y+.3,z+.5);return true;}
 if(id===B.tall_grass){if(Math.random()<.3)spawnItem(B.seeds,1,x+.5,y+.3,z+.5);return true;}
 if(LEAVES.has(id)){if(Math.random()<.07)spawnItem(83+[B.leaves,B.spruce_leaves,B.birch_leaves,B.cherry_leaves].indexOf(id),1,x+.5,y+.3,z+.5);return false;}
 if(!d?.crop)return false;
 const mature=d.stage===7,drop=d.crop==='wheat_crop'?B.seeds:d.crop==='carrot_crop'?B.carrot:B.potato;
 spawnItem(drop,mature?3:1,x+.5,y+.3,z+.5);if(mature&&d.crop==='wheat_crop')spawnItem(B.wheat,1,x+.5,y+.3,z+.5);return true;
}
const DECAY_LEAVES=new Set([B.leaves,B.spruce_leaves,B.birch_leaves,B.cherry_leaves,B.dark_leaves,B.jungle_leaves,B.acacia_leaves]);
const LOGS=new Set([B.log,B.spruce_log,B.birch_log,B.cherry_log,B.jungle_log,B.acacia_log,B.mushroom_stem]);
const GRASSES=new Set([B.grass,B.grass_taiga,B.grass_snow,B.mycelium]);
function leafSupported(x,y,z){ // breadth-first through connected leaves, up to 5 steps, looking for a log
 const seen=new Set([posKey(x,y,z)]);let frontier=[[x,y,z]];
 for(let step=0;step<5;step++){const next=[];for(const [a,b,c] of frontier)for(const d of FLUID_DIR){const nx=a+d[0],ny=b+d[1],nz=c+d[2],k=posKey(nx,ny,nz);if(seen.has(k))continue;seen.add(k);const id=world.getBlock(nx,ny,nz);if(id<0||LOGS.has(id))return true;if(DECAY_LEAVES.has(id))next.push([nx,ny,nz]);}frontier=next;if(!frontier.length)break;}
 return false;
}
function decayLeaf(x,y,z,id){
 const li=(x&15)+((z&15)<<4)+(y<<8);if(world.edits.get(ckey(x>>4,z>>4))?.get(li)===id)return; // placed by the player: persistent
 if(leafSupported(x,y,z))return;
 world.setBlock(x,y,z,0);spawnBreakParticles(x,y,z,id);
 const sap={[B.leaves]:B.oak_sapling,[B.spruce_leaves]:B.spruce_sapling,[B.birch_leaves]:B.birch_sapling,[B.cherry_leaves]:B.cherry_sapling,[B.dark_leaves]:B.oak_sapling,[B.jungle_leaves]:B.oak_sapling,[B.acacia_leaves]:B.oak_sapling}[id];
 if(sap&&Math.random()<.05)spawnItem(sap,1,x+.5,y+.3,z+.5);if(id===B.leaves&&Math.random()<.01)spawnItem(B.apple,1,x+.5,y+.3,z+.5);if(Math.random()<.02)spawnItem(B.stick,1,x+.5,y+.3,z+.5);
}
function spreadGrass(x,y,z){
 const above=world.getBlock(x,y+1,z);if(above<0)return;
 if(above>0&&(BLOCKS[above].opaque||BLOCKS[above].liquid))return;
 if(!skyVisible(x,y+1,z)&&blockLightAt(x,y+1,z)<9)return;
 for(let n=0;n<4;n++){const dx=((Math.random()*3)|0)-1,dy=((Math.random()*3)|0)-1,dz=((Math.random()*3)|0)-1,g=world.getBlock(x+dx,y+dy,z+dz);if(GRASSES.has(g)&&g!==B.mycelium){world.setBlock(x,y,z,g);return;}}
}
function randomBlockTick(x,y,z){
 if(world.getBlock(x,y,z)===B.nether_wart_block){growNetherWart(x,y,z);return;}
 const id=world.getBlock(x,y,z),d=BLOCKS[id];if(!d)return;
 if(DECAY_LEAVES.has(id)){decayLeaf(x,y,z,id);return;}
 if(id===B.dirt){spreadGrass(x,y,z);return;}
 if(GRASSES.has(id)&&id!==B.mycelium){const a=world.getBlock(x,y+1,z);if(a>0&&(BLOCKS[a].opaque||BLOCKS[a].liquid))world.setBlock(x,y,z,B.dirt);return;}
 if(farmland(id)){const wet=hydrateFarmland(x,y,z);if(!wet&&!BLOCKS[world.getBlock(x,y+1,z)]?.crop&&Math.random()<.15)world.setBlock(x,y,z,B.dirt);}
 else if(d.crop){if(Math.random()<.7)growCrop(x,y,z);}
 else if(d.sapling){if(Math.random()<.4&&skyVisible(x,y,z))growTree(x,y,z);}
 else if(id===B.sugar_cane){
   let bottom=y;while(bottom>0&&world.getBlock(x,bottom-1,z)===B.sugar_cane)bottom--;
   if(!waterNear(x,bottom-1,z,1)){breakBlock(x,y,z,true);return;}
   if(y-bottom<2&&world.getBlock(x,y+1,z)===0)world.setBlock(x,y+1,z,B.sugar_cane);
 }
}
function tickRandomBlocks(dt){
 const t=performance.now();farmClock.refresh-=dt;
 if(farmClock.refresh<=0){farmClock.refresh=1;farmClock.list.length=0;const px=player.pos.x,pz=player.pos.z;for(const c of world.chunks.values())if(c.data&&Math.abs(c.cx*16-px)<64&&Math.abs(c.cz*16-pz)<64)farmClock.list.push(c);}
 const a=farmClock.list;if(!a.length)return;
 let done=0;while(done<a.length&&performance.now()-t<.8){const c=a[farmClock.cursor++%a.length];done++;if(world.get(c.cx,c.cz)!==c)continue;
  for(let section=0;section<8;section++)for(let n=0;n<3;n++){const bits=(Math.random()*4096)|0,x=c.cx*16+(bits&15),z=c.cz*16+((bits>>4)&15),y=section*16+(bits>>8);randomBlockTick(x,y,z);farmClock.samples++;}
 }
 farmClock.ms=performance.now()-t;
}
/* =========================================================================
   30. BLOCK SHAPES — component AABBs shared by mesher, ray selection,
       held models, placement tests and player/entity swept collision.
   ========================================================================= */
const shapeOutline=new THREE.Group();for(let n=0;n<12;n++)shapeOutline.add(new THREE.LineSegments(outline.geometry,outline.material));scene.add(shapeOutline);
const FULL_SHAPE=[[0,0,0,1,1,1]],SHAPE_CACHE=[],SHAPE_DIR=[[0,1],[-1,0],[0,-1],[1,0]],CONNECT_CACHE={fence:[],pane:[]};
function rotateShape(boxes,f){return boxes.map(b=>{let x0=b[0],z0=b[2],x1=b[3],z1=b[5];for(let n=0;n<f;n++){const a=x0;x0=1-z1;z1=x1;x1=1-z0;z0=a;}return b.length>6?[x0,b[1],z0,x1,b[4],z1,b[6]]:[x0,b[1],z0,x1,b[4],z1];});}   // a 7th entry names a tile for that box
function buildShapeCache(){
 const shapes={slab:[[0,0,0,1,.5,1]],slab_top:[[0,.5,0,1,1,1]],stairs:[[0,0,0,1,.5,1],[0,.5,.5,1,1,1]],farmland:[[0,0,0,1,.9375,1]],
  fence:[[.375,0,.375,.625,1.5,.625]],gate:[[0,0,.375,.125,1.5,.625],[.875,0,.375,1,1.5,.625],[.125,.4,.4375,.875,1.2,.5625]],
  gate_open:[[0,0,.375,.125,1.5,.625],[.875,0,.375,1,1.5,.625]],door:[[0,0,0,1,1,.1875]],door_open:[[0,0,0,.1875,1,1]],trapdoor:[[0,0,0,1,.1875,1]],trapdoor_open:[[0,0,0,1,1,.1875]],
  ladder:[[0,0,0,1,1,.0625]],pane:[[.4375,0,.4375,.5625,1,.5625]],bed:[[0,.1875,0,1,.5625,1],[.0625,0,.0625,.1875,.1875,.1875],[.8125,0,.8125,.9375,.1875,.9375]],
  piston_head:[[0,0,.75,1,1,1],[.375,.375,0,.625,.625,.75]],hopper:[[0,.625,0,1,1,.1875],[0,.625,.8125,1,1,1],[0,.625,.1875,.1875,1,.8125],[.8125,.625,.1875,1,1,.8125],[.25,.25,.25,.75,.625,.75],[.375,0,.375,.625,.25,.625]],
  portal:[[0,0,.4375,1,1,.5625]],enchant:[[0,0,0,1,.75,1],[.15,.75,.3,.85,.86,.7]],brewing:[[0,0,0,1,.125,1],[.4375,.125,.4375,.5625,.9,.5625],[.125,.125,.125,.375,.45,.375],[.625,.125,.625,.875,.45,.875]],
  lever:[[.25,0,.25,.75,.2,.75],[.4375,.2,.375,.5625,.7,.5]],button:[[.3125,0,.3125,.6875,.125,.6875]],plate:[[.0625,0,.0625,.9375,.0625,.9375]],layer:[[0,0,0,1,.0625,1]],repeater:[[0,0,0,1,.125,1],[.25,.125,.2,.375,.4,.325],[.625,.125,.7,.75,.4,.825]],
  sign:[[.4375,0,.4375,.5625,.6,.5625],[0,.5,.4375,1,1,.5625]],wall_torch:[[.4375,.25,0,.5625,.875,.1875]],grave:[[.1875,0,.375,.8125,.875,.5625]],
  anvil:[[.125,0,.125,.875,.25,.875],[.25,.25,.3125,.75,.3125,.6875],[.375,.3125,.375,.625,.625,.625],[0,.625,.1875,1,1,.8125]],
  campfire:[[.3125,0,.3125,.6875,.0625,.6875,'campfire_embers'],[0,0,.0625,1,.25,.3125],[0,0,.6875,1,.25,.9375],[.0625,.1875,0,.3125,.4375,1],[.6875,.1875,0,.9375,.4375,1]],
  lectern:[[0,0,0,1,.125,1,'planks'],[.25,.125,.25,.75,.75,.75],[.0625,.75,.0625,.9375,.9375,.9375]],
  bell:[[0,0,.375,.125,1,.625,'stone'],[.875,0,.375,1,1,.625,'stone'],[.125,.8125,.4375,.875,.9375,.5625,'stone'],[.3125,.3125,.3125,.6875,.8125,.6875],[.25,.25,.25,.75,.375,.75]],
  rail:[[.05,.025,.12,.95,.10,.22,'life_rail'],[.05,.025,.78,.95,.10,.88,'life_rail'],[.12,0,.1,.18,.055,.9,'life_rail'],[.32,0,.1,.38,.055,.9,'life_rail'],[.52,0,.1,.58,.055,.9,'life_rail'],[.72,0,.1,.78,.055,.9,'life_rail'],[.92,0,.1,.98,.055,.9,'life_rail']],
  vine:[[.1,0,.1,.9,1,.9,'life_vine']]};
 for(const b of BLOCKS)if(b&&shapes[b.model])SHAPE_CACHE[b.id]=rotateShape(shapes[b.model],b.facing||0);
 for(const type of ['fence','pane'])for(let mask=0;mask<16;mask++){
   const a=shapes[type].map(b=>b.slice()),thin=type==='pane';
   for(let i=0;i<4;i++)if(mask&(1<<i)){const arm=thin?[[.4375,0,.5,.5625,1,1]]:[[.4375,.4,.5,.5625,.6,1],[.4375,.9,.5,.5625,1.1,1]];a.push(...rotateShape(arm,i));}
   CONNECT_CACHE[type][mask]=a;
 }
}
function shapeBoxes(id,x=0,y=0,z=0){
 const b=BLOCKS[id];
 if(b?.model==='rail'){const tile=b.tex?.all||'life_rail';return [[.05,.025,.12,.95,.10,.22,tile],[.05,.025,.78,.95,.10,.88,tile],...[.12,.32,.52,.72,.92].map(v=>[v,.0,.1,v+.055,.055,.9,tile])];}
 if(b?.model==='vine'){const attached=[];const solid=(xx,yy,zz)=>!!BLOCKS[world.getBlock(xx,yy,zz)]?.solid;if(solid(x,y,z+1))attached.push([0,0,.9375,1,1,1,'life_vine']);if(solid(x,y,z-1))attached.push([0,0,0,1,1,.0625,'life_vine']);if(solid(x+1,y,z))attached.push([.9375,0,0,1,1,1,'life_vine']);if(solid(x-1,y,z))attached.push([0,0,0,.0625,1,1,'life_vine']);if(!attached.length&&solid(x,y+1,z))attached.push([.0625,.9375,.0625,.9375,1,.9375,'life_vine']);return attached.length?attached:[[.0625,0,.0625,.9375,1,.9375,'life_vine']];}
 if(b?.model==='portal'){const alongZ=world.getBlock(x,y,z-1)===id||world.getBlock(x,y,z+1)===id;return alongZ?[[.4375,0,0,.5625,1,1]]:SHAPE_CACHE[id];}if(b?.model==='fence'||b?.model==='pane'){
  let mask=0;for(let i=0;i<4;i++){const dir=SHAPE_DIR[i],n=BLOCKS[world.getBlock(x+dir[0],y,z+dir[1])];if(n&&(n.opaque||n.model===b.model||n.model==='gate'||n.model==='gate_open'))mask|=1<<i;}
  return CONNECT_CACHE[b.model][mask];
 }
 return SHAPE_CACHE[id]||FULL_SHAPE;
}
function shapeRayHit(id,x,y,z,ox,oy,oz,dx,dy,dz,maxDist){
 const b=BLOCKS[id],boxes=SHAPE_CACHE[id]?shapeBoxes(id,x,y,z):b.plant?[[.15,0,.15,.85,b.plantHeight||.8,.85]]:b.model==='torch'?[[.4,0,.4,.6,.62,.6]]:FULL_SHAPE;
 let best=maxDist+1,result=null;
 for(const r of boxes){let lo=0,hi=maxDist,axis=-1,sign=0;
  for(let a=0;a<3;a++){const origin=a===0?ox:a===1?oy:oz,dir=a===0?dx:a===1?dy:dz,base=a===0?x:a===1?y:z,min=base+r[a],max=base+r[a+3];if(Math.abs(dir)<1e-10){if(origin<min||origin>max){lo=Infinity;break;}continue;}
   let t0=(min-origin)/dir,t1=(max-origin)/dir;const n=dir>0?-1:1;if(t0>t1){const t=t0;t0=t1;t1=t;}if(t0>lo){lo=t0;axis=a;sign=n;}hi=Math.min(hi,t1);if(lo>hi)break;
  }
  if(lo<=hi&&lo<best&&hi>=0){best=lo;result={t:lo,nx:axis===0?sign:0,ny:axis===1?sign:0,nz:axis===2?sign:0};}
 }
 return result;
}
function pushShape(buf,x,y,z,id,i,wx,wz){
 const boxes=shapeBoxes(id,wx,y,wz),b=BLOCKS[id];
 if(b.model==='wall_torch'){pushWallTorch(buf,x,y,z,FACE_TILE[id*6],i,b.facing);return;}
 for(const r of boxes)for(let f=0;f<6;f++){
   const face=FACES[f],off=i+FACE_N_OFF[f],edge=f===0?r[3]===1:f===1?r[0]===0:f===2?r[4]===1:f===3?r[1]===0:f===4?r[5]===1:r[2]===0;
   if(edge&&opq[off])continue;
   const pts=face.c.map(c=>[x+lerp(r[0],r[3],c[0]),y+lerp(r[1],r[4],c[1]),z+lerp(r[2],r[5],c[2])]);
   const tile=r.length>6&&TEX[r[6]]!==undefined?TEX[r[6]]:FACE_TILE[id*6+f],uv=tileUV(tile,0,0,16,16),light=[face.shade,Math.max(skyL[i],skyL[off])/15,Math.max(blkL[i],blkL[off])/15];
   if(T_EMIS[id])light[0]+=4;
   pushRawQuad(buf,pts,uv,light);
 }
}
function shapePlayerIntersects(id,x,y,z){const p=player.pos;for(const b of shapeBoxes(id,x,y,z))if(p.x+PW>x+b[0]&&p.x-PW<x+b[3]&&p.y+PH>y+b[1]&&p.y<y+b[4]&&p.z+PW>z+b[2]&&p.z-PW<z+b[5])return true;return false;}
function toggleShape(x,y,z){
 let id=world.getBlock(x,y,z);if(id>=116&&id<=123){y--;id-=8;}
 const b=BLOCKS[id];if(!b)return false;
 let next=id;
 if(b.model==='door'||b.model==='door_open')next=id+(b.model==='door'?4:-4);
 else if(['gate','gate_open','trapdoor','trapdoor_open'].includes(b.model))next=id+(b.model.endsWith('_open')?-4:4);
 else return false;
 if(BLOCKS[next].solid&&shapePlayerIntersects(next,x,y,z))return false;
 world.setBlock(x,y,z,next);if(b.model==='door'||b.model==='door_open')world.setBlock(x,y+1,z,next+8);sfx.blockPlace(B.planks);return true;
}
function shapeInteract(){
 if(!target)return false;const t=target,d=BLOCKS[t.id],id=inv.heldId();
 if(!player.sneaking){if(toggleShape(t.x,t.y,t.z))return true;if(d.model==='bed'){sleepBed(t.x,t.y,t.z);return true;}if(d.model==='sign'){openSignAt(t.x,t.y,t.z);return true;}}
 if(BLOCKS[id]?.slabTop&&(t.id===id||t.id===BLOCKS[id].slabTop)&&((d.model==='slab'&&t.ny>0)||(d.model==='slab_top'&&t.ny<0))){if(playerIntersects(t.x,t.y,t.z))return false;world.setBlock(t.x,t.y,t.z,BLOCKS[id].slabFull);if(player.mode==='survival')inv.consumeHeld();worldStats.placed++;sfx.blockPlace(id);return true;}
 return false;
}
function unlinkShape(x,y,z,id){
 if(id>=108&&id<=123){const top=id>=116;const other=world.getBlock(x,y+(top?-1:1),z);if(other>=108&&other<=123)world.setBlock(x,y+(top?-1:1),z,0);}
 if(id>=137&&id<=144){const head=id>=141,dir=SHAPE_DIR[BLOCKS[id].facing],xx=x+dir[0]*(head?-1:1),zz=z+dir[1]*(head?-1:1),other=world.getBlock(xx,y,zz);if(other>=137&&other<=144)world.setBlock(xx,y,zz,0);}
 if(BLOCKS[id]?.model==='sign'){signTexts.delete(posKey(x,y,z));removeSignVisual(posKey(x,y,z));}
}
function validateAttachments(x,y,z){
 for(let i=0;i<4;i++){const dir=SHAPE_DIR[i],xx=x+dir[0],zz=z+dir[1],id=world.getBlock(xx,y,zz),b=BLOCKS[id];if((b?.model==='wall_torch'||b?.model==='ladder')&&b.facing===i)breakBlock(xx,y,zz,true);}
 const above=world.getBlock(x,y+1,z);if(above>=108&&above<116)breakBlock(x,y+1,z,true);
}
function sleepBed(x,y,z){
 world.spawn=[x+.5,y+1,z+.5];
 if(dayTime<.5){toast('Spawn point set. You can sleep at night.');return false;}
 if(entities.some(e=>!e.dead&&MOB_DEFS[e.kind].hostile&&e.pos.distanceToSquared(player.pos)<64)){toast('Monsters are too close to sleep');return false;}
 const fade=el('div',null,{position:'fixed',inset:0,background:'#000',opacity:'1',zIndex:50,pointerEvents:'none'},document.body);
 setTimeout(()=>{dayTime=.02;dayCount++;player.health=Math.min(20,player.health+2);fade.style.transition='opacity .6s';fade.style.opacity=0;setTimeout(()=>fade.remove(),650);saveWorld();},500);return true;
}
function buildShapeTextures(){
 for(const [name,color] of [['door_bottom',[150,107,56]],['door_top',[160,119,64]],['trapdoor',[145,103,54]],['ladder',[155,113,59]],['bed_top',[155,67,45]],['bed_head',[220,205,171]],['bed_side',[136,64,40]]])makeTile(name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  let c=vary(color,R,22),alpha=255;
  if(name.startsWith('door')&&(x===1||x===14||y===1||y===14))c=[80,58,33];
  if(name==='door_top'&&y>3&&y<10&&x>3&&x<12){c=[192,213,195];alpha=(x===7||x===8)?255:0;}
  if(name==='ladder')alpha=x===2||x===3||x===12||x===13||y%4===1?255:0;
  if(name==='trapdoor'&&x%6>2&&y%6>2)alpha=0;
  P(x,y,c,alpha);
 }});
 for(const name of ['door','door_open','door_top','door_top_open','trapdoor','trapdoor_open','ladder'])for(let f=0;f<4;f++)BLOCKS[B[name]+f].cutout=true;
 CREATIVE_TABS[0].items.push(B.oak_slab,B.stone_slab,B.oak_stairs,B.stone_stairs,B.fence,B.glass_pane);
 CREATIVE_TABS[2].items.push(B.fence_gate,B.door,B.trapdoor,B.ladder,B.bed,B.sign);
 shaped(['PPP'],{P:PLANKS},B.oak_slab,6);shaped(['SSS'],{S:[B.stone_bricks]},B.stone_slab,6);
 shaped(['P  ','PP ','PPP'],{P:PLANKS},B.oak_stairs,4);shaped(['S  ','SS ','SSS'],{S:[B.stone_bricks]},B.stone_stairs,4);
 shaped(['PSP','PSP'],{P:PLANKS,S:[B.stick]},B.fence,3);shaped(['SPS','SPS'],{P:PLANKS,S:[B.stick]},B.fence_gate);
 shaped(['PP','PP','PP'],{P:PLANKS},B.door,3);shaped(['PPP','PPP'],{P:PLANKS},B.trapdoor,2);
 shaped(['S S','SSS','S S'],{S:[B.stick]},B.ladder,3);shaped(['GGG','GGG'],{G:[B.glass]},B.glass_pane,16);
 shaped(['WWW','PPP'],{W:[B.wool],P:PLANKS},B.bed);shaped(['PPP','PPP',' S '],{P:PLANKS,S:[B.stick]},B.sign,3);
}
/* 30b. Original 3x5 sign font on a 16x16 procedural texture (four rows). */
const signTexts=new Map(),signVisuals=new Map();let signTimer=0;
const SIGN_FONT='A:010101111101101 B:110101110101110 C:011100100100011 D:110101101101110 E:111100110100111 F:111100110100100 G:011100101101011 H:101101111101101 I:111010010010111 J:001001001101010 K:101101110101101 L:100100100100111 M:101111111101101 N:101111111111101 O:010101101101010 P:110101110100100 Q:010101101111011 R:110101110101101 S:011100010001110 T:111010010010010 U:101101101101111 V:101101101101010 W:101101111111101 X:101101010101101 Y:101101010010010 Z:111001010100111 0:111101101101111 1:010110010010111 2:110001010100111 3:110001010001110 4:101101111001001 5:111100110001110 6:011100110101010 7:111001010010010 8:010101010101010 9:010101011001110'.split(' ').reduce((a,s)=>{const [k,v]=s.split(':');a[k]=v;return a;},{});
Object.assign(SIGN_FONT,{'!':'010010010000010','?':'110001010000010','.':'000000000000010','-':'000000111000000',' ':'000000000000000'});
// Signs: wrap to two centred lines, full 3x5 glyphs at 2x scale on a canvas shaped like the board.
function signCanvas(text){
  const words=String(text).split(' '),lines=[''];
  for(const w of words){const cur=lines[lines.length-1];if(!cur)lines[lines.length-1]=w;else if((cur+' '+w).length<=10)lines[lines.length-1]=cur+' '+w;else if(lines.length<2)lines.push(w);else lines[1]=(lines[1]+' '+w);}
  const fit=lines.map(l=>l.length>10?l.slice(0,10):l),W=96,H=44,S=2,lh=7*S;
  return pxCanvas(W,H,ctx=>{ctx.fillStyle='#2b2019';const top=Math.round((H-fit.length*lh+S*2)/2);
    fit.forEach((line,li)=>{const w=line.length*4*S-S,ox=Math.round((W-w)/2),oy=top+li*lh;
      for(let n=0;n<line.length;n++){const art=SIGN_FONT[line[n]];if(!art)continue;for(let py=0;py<5;py++)for(let px=0;px<3;px++)if(art[py*3+px]==='1')ctx.fillRect(ox+n*4*S+px*S,oy+py*S,S,S);}});});
}
function openSignAt(x,y,z){openGui('sign',{x,y,z});}
function setSignText(x,y,z,text){const key=posKey(x,y,z);signTexts.set(key,String(text).toUpperCase().replace(/[^A-Z0-9 !?.-]/g,'').slice(0,16));removeSignVisual(key);updateSigns(1);}
function removeSignVisual(key){const m=signVisuals.get(key);if(m){scene.remove(m);m.geometry.dispose();m.material.map.dispose();m.material.dispose();signVisuals.delete(key);}}
function clearSigns(){for(const key of signVisuals.keys())removeSignVisual(key);signTexts.clear();}
function updateSigns(dt){
 signTimer-=dt;if(signTimer>0)return;signTimer=.5;
 for(const [key,m] of signVisuals)if(m.position.distanceToSquared(player.pos)>80*80)removeSignVisual(key);
 for(const [key,text] of signTexts){if(signVisuals.has(key))continue;const [x,y,z]=key.split(',').map(Number),id=world.getBlock(x,y,z);if(BLOCKS[id]?.model!=='sign'||Math.abs(x-player.pos.x)>64||Math.abs(z-player.pos.z)>64)continue;
  const cv=signCanvas(text);
  const t=new THREE.CanvasTexture(cv);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;const m=new THREE.Mesh(new THREE.PlaneGeometry(.9,.42),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false}));const f=BLOCKS[id].facing,dir=SHAPE_DIR[f];m.position.set(x+.5+dir[0]*.064,y+.75,z+.5+dir[1]*.064);m.rotation.y=-f*Math.PI/2;scene.add(m);signVisuals.set(key,m);
 }
}
/* =========================================================================
   31. FLUIDS — stable block IDs encode source, levels 1–7 and falling.
       Typed ring + dedup set, fixed tick, .8 ms/96-cell work cap.
   ========================================================================= */
const FLUID_CAP=32768,fluidX=new Int32Array(FLUID_CAP),fluidY=new Int16Array(FLUID_CAP),fluidZ=new Int32Array(FLUID_CAP),fluidPending=new Set();
const fluidClock={head:0,tail:0,count:0,tick:0,ms:0,processed:0};
const FLUID_DIR=[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]],_liquidCorners=new Float32Array(4);
function enqueueFluid(x,y,z){if(y<1||y>=CH||fluidClock.count>=FLUID_CAP)return;const key=posKey(x,y,z);if(fluidPending.has(key))return;fluidPending.add(key);const i=fluidClock.tail;fluidX[i]=x;fluidY[i]=y;fluidZ[i]=z;fluidClock.tail=(i+1)&(FLUID_CAP-1);fluidClock.count++;}
function clearFluidQueue(){fluidPending.clear();fluidClock.head=fluidClock.tail=fluidClock.count=0;}
function wakeFluids(x,y,z){enqueueFluid(x,y,z);for(const d of FLUID_DIR)enqueueFluid(x+d[0],y+d[1],z+d[2]);}
function sourceFluid(type,level=0){return type==='water'?(level===0?B.water:level===8?B.water_falling:154+level):163+level;}
function fluidPassable(id){return id===0||BLOCKS[id]?.plant&&!BLOCKS[id].aquatic||BLOCKS[id]?.liquid;}   // water flows past kelp and coral instead of washing them away
function seedFluidChunk(c){
 const d=c.data;for(let y=1;y<CH-1;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){const i=x+(z<<4)+(y<<8),id=d[i];if(!BLOCKS[id].fluid)continue;
  if(BLOCKS[id].level>0||d[i-256]===0||x>0&&d[i-1]===0||x<15&&d[i+1]===0||z>0&&d[i-16]===0||z<15&&d[i+16]===0)enqueueFluid(c.cx*16+x,y,c.cz*16+z);
 }
}
function updateFluidCell(x,y,z){
 const id=world.getBlock(x,y,z),b=BLOCKS[id];if(id<0||!fluidPassable(id))return;
 const above=world.getBlock(x,y+1,z),ab=BLOCKS[above],below=world.getBlock(x,y-1,z),bb=BLOCKS[below];
 let type=b?.fluid||ab?.fluid;
 if(!type)for(let i=1;i<5;i++){const d=FLUID_DIR[i],n=BLOCKS[world.getBlock(x+d[0],y,z+d[2])];if(n?.fluid){type=n.fluid;break;}}
 if(!type)return;
 if(type==='lava'&&fluidClock.tick%6!==0){enqueueFluid(x,y,z);return;}
 for(const d of FLUID_DIR){const nx=x+d[0],ny=y+d[1],nz=z+d[2],n=BLOCKS[world.getBlock(nx,ny,nz)];if(n?.fluid&&n.fluid!==type){
   if(type==='lava'){world.setBlock(x,y,z,b?.level===0?B.obsidian:B.cobblestone);return;}
   world.setBlock(nx,ny,nz,n.level===0?B.obsidian:B.cobblestone);
 }}
 if(b?.fluid&&b.level===0){if(fluidPassable(below)&&!bb?.fluid)enqueueFluid(x,y-1,z);for(let i=1;i<5;i++){const d=FLUID_DIR[i];if(fluidPassable(world.getBlock(x+d[0],y,z+d[2]))&&!BLOCKS[world.getBlock(x+d[0],y,z+d[2])]?.fluid)enqueueFluid(x+d[0],y,z+d[2]);}return;}
 let level=9,sources=0;
 if(ab?.fluid===type)level=8;
 else for(let i=1;i<5;i++){const d=FLUID_DIR[i],nx=x+d[0],nz=z+d[2],n=BLOCKS[world.getBlock(nx,y,nz)];if(n?.fluid!==type)continue;if(n.level===0)sources++;
   if(n.level===8&&fluidPassable(world.getBlock(nx,y-1,nz))&&!BLOCKS[world.getBlock(nx,y-1,nz)]?.solid)continue;
   level=Math.min(level,(n.level===8?0:n.level)+1);
 }
 sources=0;for(let i=1;i<5;i++){const d=FLUID_DIR[i],n=BLOCKS[world.getBlock(x+d[0],y,z+d[2])];if(n?.fluid===type&&n.level===0)sources++;}
 if(type==='water'&&sources>=2&&(bb?.solid||bb?.fluid==='water'&&bb.level===0))level=0;
 const next=(level<=7||level===8&&ab?.fluid===type)?sourceFluid(type,level):0;
 if(next!==id){if(b?.plant&&next){const harvested=farmDrops(id,x,y,z,world.plantAges.get(posKey(x,y,z))||0);if(!harvested&&b.drop)spawnItem(b.drop,1,x+.5,y+.2,z+.5);}world.setBlock(x,y,z,next);}
}
function tickFluids(dt){
 const center=(Math.floor(player.pos.x)>>4)+','+(Math.floor(player.pos.z)>>4);if(center!==fluidClock.center){fluidClock.center=center;for(const c of world.chunks.values())if(c.data&&Math.abs(c.cx*16-player.pos.x)<48&&Math.abs(c.cz*16-player.pos.z)<48)seedFluidChunk(c);}
 fluidClock.tick++;if(fluidClock.tick%2)return;const t=performance.now(),n=Math.min(96,fluidClock.count);let done=0;
 while(done<n&&performance.now()-t<.8){const i=fluidClock.head,x=fluidX[i],y=fluidY[i],z=fluidZ[i];fluidClock.head=(i+1)&(FLUID_CAP-1);fluidClock.count--;fluidPending.delete(posKey(x,y,z));if(Math.abs(x-player.pos.x)<48&&Math.abs(z-player.pos.z)<48)updateFluidCell(x,y,z);done++;}
 fluidClock.ms=performance.now()-t;fluidClock.processed+=done;
}
function liquidCorners(i,type){
 for(let z=0;z<2;z++)for(let x=0;x<2;x++){let sum=0,weight=0,full=false;
  for(let dz=z-1;dz<=z;dz++)for(let dx=x-1;dx<=x;dx++){const j=i+dx+dz*VX,b=BLOCKS[vol[j]];if(b?.fluid!==type)continue;
   if(BLOCKS[vol[j+VXZ]]?.fluid===type||b.level===8){full=true;break;}
   const w=b.level===0?8:1;sum+=(1-(b.level+1)/9)*w;weight+=w;
  }
  _liquidCorners[x+z*2]=full?1:weight?sum/weight:.1;
 }
}
function bucketInteract(){
 const id=inv.heldId();if(![B.bucket,B.water_bucket,B.lava_bucket].includes(id))return false;
 const t=raycastBlock(REACH,id===B.bucket);if(!t)return false;
 if(id===B.bucket){const b=BLOCKS[t.id];if(!b.fluid||b.level!==0)return false;world.setBlock(t.x,t.y,t.z,0);if(player.mode==='survival'){inv.consumeHeld();const full=b.fluid==='water'?B.water_bucket:B.lava_bucket;if(inv.add(full,1))spawnItem(full,1,player.pos.x,player.pos.y+1,player.pos.z);}sfx.splash();return true;}
 const x=t.x+t.nx,y=t.y+t.ny,z=t.z+t.nz;if(!fluidPassable(world.getBlock(x,y,z))||y<1||y>=CH)return false;
 if(world.dimension==='nether'&&id===B.water_bucket){sfx.fuse();toast('Water evaporates in the Nether');if(player.mode==='survival'){inv.consumeHeld();if(inv.add(B.bucket,1))spawnItem(B.bucket,1,player.pos.x,player.pos.y+1,player.pos.z);}return true;}
 world.setBlock(x,y,z,id===B.water_bucket?B.water:B.lava);if(player.mode==='survival'){inv.consumeHeld();if(inv.add(B.bucket,1))spawnItem(B.bucket,1,player.pos.x,player.pos.y+1,player.pos.z);}sfx.splash();return true;
}
const fireOverlay=el('div',null,{position:'fixed',inset:0,pointerEvents:'none',zIndex:3,display:'none',background:'linear-gradient(0deg,rgba(244,97,14,.62),transparent 48%)'},document.body);
function tickFire(dt){
 const p=player,x=Math.floor(p.pos.x),y=Math.floor(p.pos.y),z=Math.floor(p.pos.z),fluid=BLOCKS[world.getBlock(x,y,z)]?.fluid;
 if(fluid==='water')p.fire=0;else if(fluid==='lava')p.fire=8;
 if(p.fire>0){p.fire=Math.max(0,p.fire-dt);p.fireT=(p.fireT||0)+dt;if(p.fireT>=1){p.fireT=0;damage(fluid==='lava'?4:1,'fire');}}else p.fireT=0;
 fireOverlay.style.display=p.fire>0&&p.mode==='survival'&&gameState!=='title'?'block':'none';
}
function buildFluidTextures(){
 // molten lava: tileable wave noise (integer frequencies over 16 px) through a crust -> orange -> yellow-white ramp
 makeTile('lava_still',(P,R)=>{const T=Math.PI*2/16,W=[[1,0,0.3,1],[0,1,1.7,1],[1,1,2.9,.8],[2,-1,4.1,.55],[1,-2,.9,.5],[3,1,5.3,.3],[-1,3,2.2,.3]];
  const ramp=[[0,[96,14,4]],[.22,[158,34,6]],[.42,[214,72,10]],[.6,[240,112,14]],[.76,[252,156,28]],[.9,[255,206,72]],[1,[255,240,160]]];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){let h=0,n=0;for(const [a,b,ph,w] of W){h+=Math.sin((a*x+b*y)*T+ph)*w;n+=w;}
   h=h/n*.5+.5;h=clamp(Math.pow(h,1.15)*1.25-.08+(R()-.5)*.06,0,1);let k=1;while(k<ramp.length-1&&ramp[k][0]<h)k++;
   const [t0,c0]=ramp[k-1],[t1,c1]=ramp[k],f=clamp((h-t0)/(t1-t0),0,1),q=Math.round(f*3)/3;P(x,y,[c0[0]+(c1[0]-c0[0])*q,c0[1]+(c1[1]-c0[1])*q,c0[2]+(c1[2]-c0[2])*q]);}});
 // obsidian: glassy volcanic facets (wrapped Voronoi), darker seams, curved conchoidal sheen and a few purple glints
 makeTile('obsidian',(P,R)=>{const S=[];for(let i=0;i<9;i++)S.push([R()*16,R()*16,(R()-.5)*14,R()*6.28]);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){let d1=1e9,d2=1e9,bi=0;for(let i=0;i<S.length;i++){let dx=Math.abs(x+.5-S[i][0]),dy=Math.abs(y+.5-S[i][1]);dx=Math.min(dx,16-dx);dy=Math.min(dy,16-dy);const d=Math.hypot(dx,dy);if(d<d1){d2=d1;d1=d;bi=i;}else if(d<d2)d2=d;}
   const c=S[bi],sheen=Math.sin(d1*1.9+c[3])>.82&&d1>1.2,seam=d2-d1<.9,v=c[2];
   P(x,y,seam?[16+v*.3,12,28]:sheen?[78+v,58+v,118+v]:vary([36+v+(y<8?4:0),28+v,54+v],R,6));}
  for(let n=0;n<4;n++){const x=(R()*16)|0,y=(R()*16)|0;P(x,y,[150,104,214]);if(R()<.5)P((x+1)&15,y,[96,66,150]);}});
 for(const [name,fill] of [['bucket',null],['water_bucket',[57,112,218]],['lava_bucket',[244,136,24]]])makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const shape=y>=4&&y<=13&&x>=2+((y-4)/5|0)&&x<=13-((y-4)/5|0);P(x,y,vary(fill&&y<7?fill:x<5?[223,225,228]:[126,139,151],R,18),shape?255:0);}});
 CREATIVE_TABS[1].items.push(B.lava,B.obsidian);CREATIVE_TABS[3].items.push(B.bucket,B.water_bucket,B.lava_bucket);shaped(['I I',' I '],{I:[B.iron_ingot]},B.bucket);
}
function initFluidMaterial(){const t=new THREE.CanvasTexture(TILE_CANVAS.lava_still);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;U.uLava={value:t};MAT_WATER.uniforms.uLava=U.uLava;}
/* =========================================================================
   32. WORLDGEN V2 — old metadata migrates to generator 1, retaining the
       original terrain. New worlds opt into biomes/structures without edits
       to the existing compact chunk-save encoding or the world height.
   ========================================================================= */
const WHITE_TINT=[1,1,1],BIOME_TINT={0:[1,1,1],1:[1.12,.94,.78],2:[.86,.96,.92],3:[.86,.94,1],4:[1,1.04,.95],5:[.92,1,1],6:[.9,.98,1],7:[.94,1,1],8:[.72,.88,.64],9:[.82,1.1,.72],10:[1.18,1,.65],11:[1.15,.9,.68],12:[.74,.89,.76],13:[.88,1,.98],14:[.82,.94,1]};
let currentTint=WHITE_TINT,currentTintAll=false,spawnerTimer=0;
function buildBiomeTextures(){
 makeTile('copper_ore',oreFill([189,113,70],[232,166,110],[82,142,113],6));makeTile('lapis_ore',oreFill([39,69,160],[91,133,224],[22,39,87],6));makeTile('emerald_ore',oreFill([48,191,115],[147,247,183],[24,103,63],4));
 for(const [name,c] of [['terracotta',[159,100,72]],['red_terracotta',[155,69,48]],['orange_terracotta',[185,101,48]],['yellow_terracotta',[192,157,69]],['mud',[91,83,70]],['mycelium',[131,109,131]],['copper_block',[184,114,76]],['mushroom_stem',[204,194,166]],['mushroom_cap',[188,63,60]]])makeTile(name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(name==='mushroom_cap'&&(x+y*3)%11<2?[230,221,187]:c,R,20));});
 for(const [name,pal] of [['dark_leaves',[[36,75,36],[48,92,42],[30,64,31]]],['jungle_leaves',[[49,121,37],[66,141,41],[38,104,31]]],['acacia_leaves',[[100,132,50],[112,148,62],[90,120,44]]]])makeTile(name,leavesFill(pal));
 makeTile('jungle_log',logSide([130,100,63],[87,69,38]));makeTile('acacia_log',logSide([120,120,103],[84,87,72]));
 makeTile('vine',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([61,109,42],R,28),x%5<2||y%5<2?255:0);});
 makeTile('lily_pad',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([62,112,45],R,20),(x-7.5)**2+(y-7.5)**2<54&&!(x>7&&y>8&&x-y<2)?255:0);});
 for(const name of ['red_mushroom','brown_mushroom'])makeTile(name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const cap=y>4&&y<10&&Math.abs(x-8)<7-(y<7?7-y:0),stem=y>=9&&y<15&&x>6&&x<10;P(x,y,stem?[213,197,165]:vary(name==='red_mushroom'?[193,69,54]:[133,98,59],R,26),cap||stem?255:0);}});
 makeTile('spawner',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([59,76,81],R,24),x%5<2||y%5<2?255:0);});
 for(const [name,c] of [['raw_copper',[191,119,76]],['copper_ingot',[213,137,91]],['lapis',[47,84,181]],['emerald',[67,214,131]]])makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(c,R,34),Math.abs(x-8)+Math.abs(y-8)<6?255:0);});
 CREATIVE_TABS[1].items.push(...Array.from({length:22},(_,i)=>173+i));CREATIVE_TABS[3].items.push(B.raw_copper,B.copper_ingot,B.lapis,B.emerald);
 SMELT[B.raw_copper]=B.copper_ingot;SMELT[B.copper_ore]=B.copper_ingot;shaped(['CCC','CCC','CCC'],{C:[B.copper_ingot]},B.copper_block);shapeless([B.copper_block],B.copper_ingot,9);
 shapeless([B.jungle_log],B.planks,4);shapeless([B.acacia_log],B.planks,4);FUEL[B.jungle_log]=FUEL[B.acacia_log]=15;
}
function tickSpawners(dt){
 spawnerTimer-=dt;if(spawnerTimer>0||CONFIG.difficulty==='peaceful')return;spawnerTimer=10;
 for(const c of world.chunks.values())for(const li of c.spawners){const x=c.cx*16+(li&15),y=li>>8,z=c.cz*16+((li>>4)&15);if(Math.abs(x-player.pos.x)>16||Math.abs(z-player.pos.z)>16)continue;
  const xx=x+((Math.random()*7)|0)-3,zz=z+((Math.random()*7)|0)-3;if(world.getBlock(xx,y,zz)===0&&world.getBlock(xx,y+1,zz)===0&&isSolidAt(xx,y-1,zz))spawnMob('zombie',xx+.5,y,zz+.5);
 }
}
/* =========================================================================
   33. WEATHER — GPU rain/snow, a procedural 16² roof-height texture updated
       in bounded batches, synthesized ambience and original moon phases.
   ========================================================================= */
const weather={type:'clear',remaining:300,strength:0,flash:0,thunderT:12,snow:false,roof:new Uint8Array(256),roofCursor:0,origin:new THREE.Vector2(1e9,1e9),moonPhase:-1};
function setWeather(type,duration=300){if(!['clear','rain','thunder'].includes(type))return false;weather.type=type;weather.remaining=Math.max(1,duration);return true;}
function buildWeather(){
 const count=1536,a=new Float32Array(count*3),R=mulberry32(73415);for(let i=0;i<count;i++){a[i*3]=R()*64-32;a[i*3+1]=R()*42;a[i*3+2]=R()*64-32;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(a,3));
 const roofs=new THREE.DataTexture(weather.roof,16,16,THREE.LuminanceFormat);roofs.magFilter=roofs.minFilter=THREE.NearestFilter;roofs.needsUpdate=true;
 const rain=pxCanvas(16,16,ctx=>{ctx.fillStyle='#becfe9';ctx.fillRect(7,0,2,16);ctx.fillStyle='#eff7ff';ctx.fillRect(7,1,1,10);});
 const snow=pxCanvas(16,16,ctx=>{ctx.fillStyle='#eff6ff';ctx.fillRect(5,7,6,2);ctx.fillRect(7,5,2,6);ctx.fillRect(6,6,4,4);});
 const maps=[rain,snow].map(c=>{const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;return t;});
 weather.uniforms={uTime:U.uTime,uCenter:{value:new THREE.Vector3()},uOrigin:{value:weather.origin},uRoof:{value:roofs},uRain:{value:maps[0]},uSnow:{value:maps[1]},uSnowing:{value:0},uStrength:{value:0},uHeight:{value:innerHeight}};
 const mat=new THREE.ShaderMaterial({uniforms:weather.uniforms,transparent:true,depthWrite:false,
  vertexShader:`uniform float uTime,uSnowing,uHeight;uniform vec3 uCenter;uniform vec2 uOrigin;uniform sampler2D uRoof;varying float vVisible,vDistance;
   void main(){vec3 p=position+uCenter;float speed=mix(22.0,2.4,uSnowing);p.y=uCenter.y+mod(position.y-uTime*speed,42.0)-12.0;p.x+=sin(uTime*.7+position.z)*uSnowing*.5;vec2 uv=(p.xz-uOrigin)/64.0;float roof=texture2D(uRoof,uv).r*127.5;vVisible=step(roof+.2,p.y)*step(0.0,uv.x)*step(0.0,uv.y)*step(uv.x,1.0)*step(uv.y,1.0);vec4 mv=modelViewMatrix*vec4(p,1.0);vDistance=length(mv.xyz);gl_PointSize=clamp(uHeight*mix(.24,.14,uSnowing)/max(1.0,-mv.z),2.0,22.0);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform sampler2D uRain,uSnow;uniform float uSnowing,uStrength;varying float vVisible,vDistance;void main(){vec4 t=mix(texture2D(uRain,gl_PointCoord),texture2D(uSnow,gl_PointCoord),uSnowing);float a=t.a*uStrength*vVisible*(1.0-smoothstep(22.0,42.0,vDistance))*.65;if(a<.03)discard;gl_FragColor=vec4(t.rgb,a);}`});
 weather.points=new THREE.Points(geo,mat);weather.points.frustumCulled=false;weather.points.visible=false;scene.add(weather.points);
 weather.boltGeo=new THREE.BufferGeometry();weather.boltGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(16*3),3));weather.bolt=new THREE.LineSegments(weather.boltGeo,new THREE.LineBasicMaterial({color:0xe8f3ff,transparent:true,opacity:0}));weather.bolt.frustumCulled=false;scene.add(weather.bolt);
 weather.moons=Array.from({length:8},(_,phase)=>{
  const c=pxCanvas(16,16,ctx=>{const image=ctx.createImageData(16,16),d=image.data,R=mulberry32(542),angle=phase/8*Math.PI*2;for(let y=2;y<14;y++)for(let x=2;x<14;x++){
   const nx=(x-7.5)/6,ny=(y-7.5)/6,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),lit=nx*Math.sin(angle)+nz*Math.cos(angle)>.02,v=lit?202+R()*42:30;const i=(x+y*16)*4;d[i]=v;d[i+1]=v+2;d[i+2]=v+8;d[i+3]=lit?255:120;}
   ctx.putImageData(image,0,0);
  });const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;return t;
 });
}
function tickWeatherRoof(){
 if(weather.strength<.01||!weather.uniforms)return;const px=Math.floor(player.pos.x/4)*4-32,pz=Math.floor(player.pos.z/4)*4-32;
 if(px!==weather.origin.x||pz!==weather.origin.y){weather.origin.set(px,pz);weather.roofCursor=0;}
 for(let n=0;n<16;n++){const i=weather.roofCursor++&255,x=px+(i&15)*4+2,z=pz+(i>>4)*4+2;let top=0;for(let y=CH-1;y>=0;y--){const id=world.getBlock(x,y,z);if(id<0){top=CH-1;break;}if(BLOCKS[id]?.solid){top=y+1;break;}}weather.roof[i]=Math.min(255,top*2);}
 weather.uniforms.uRoof.value.needsUpdate=true;
}
function lightning(x=player.pos.x+(Math.random()-.5)*60,z=player.pos.z+(Math.random()-.5)*60){
 weather.flash=.28;const a=weather.boltGeo.attributes.position.array,R=mulberry32((Math.random()*1e9)|0),bottom=gen.heightAt(Math.floor(x),Math.floor(z))+1;let ox=x,oy=CH,oz=z;
 for(let i=0;i<8;i++){const yy=lerp(CH,bottom,(i+1)/8),xx=x+(R()-.5)*5,zz=z+(R()-.5)*5,j=i*6;a[j]=ox;a[j+1]=oy;a[j+2]=oz;a[j+3]=xx;a[j+4]=yy;a[j+5]=zz;ox=xx;oy=yy;oz=zz;}
 weather.boltGeo.attributes.position.needsUpdate=true;sfx.thunder();if(Math.hypot(player.pos.x-x,player.pos.z-z)<2&&skyVisible(x,player.pos.y,z)){damage(5,'lightning');player.fire=6;}
}
function updateWeather(dt){
 if(!weather.points)return;
 if(world.dimension!=='overworld'){weather.points.visible=false;weather.bolt.material.opacity=0;weather.strength=0;sfx.rain(0);return;}
 weather.remaining-=dt;if(weather.remaining<=0){if(weather.type!=='clear')setWeather('clear',900+Math.random()*1500);else if(Math.random()<.3)setWeather(Math.random()<.2?'thunder':'rain',150+Math.random()*270);else setWeather('clear',600+Math.random()*900);}
 weather.strength=lerp(weather.strength,weather.type==='clear'?0:1,Math.min(1,dt*.5));
 const biome=gen.biomeAt(Math.floor(player.pos.x),Math.floor(player.pos.z));weather.snow=biome===3||biome===14;
 weather.points.visible=weather.strength>.005;weather.uniforms.uCenter.value.copy(camera.position);weather.uniforms.uStrength.value=weather.strength;weather.uniforms.uSnowing.value=weather.snow?1:0;weather.uniforms.uHeight.value=innerHeight;
 const dim=1-weather.strength*.43;U.uSky.value*=dim;sky.domeU.uTop.value.multiplyScalar(dim);sky.domeU.uHor.value.multiplyScalar(dim);sky.cloudU.uCol.value.multiplyScalar(1-weather.strength*.5);
 if(!player.eyeInWater)U.uFogColor.value.lerp(_tmpC.setRGB(.32,.37,.43),weather.strength*.55);
 if(weather.type==='thunder'){weather.thunderT-=dt;if(weather.thunderT<=0){weather.thunderT=12+Math.random()*30;lightning();}}
 weather.flash=Math.max(0,weather.flash-dt);weather.bolt.material.opacity=weather.flash>0?.95:0;
 if(weather.flash>0){U.uSky.value=1;sky.domeU.uTop.value.lerp(_tmpC.setRGB(.8,.85,1),weather.flash*2);}
 const phase=dayCount%8;if(phase!==weather.moonPhase){weather.moonPhase=phase;sky.moon.material.map=weather.moons[phase];sky.moon.material.needsUpdate=true;}
 sfx.rain(weather.snow||gameState!=='playing'||!skyVisible(player.pos.x,player.pos.y+1.6,player.pos.z)?weather.strength*.2:weather.strength);
}
/* =========================================================================
   34. REDSTONE — bounded work queue, decaying wire levels, directional
       repeaters and edge-triggered devices; TNT uses shared swept physics.
   ========================================================================= */
const redstoneQueue=[],redstonePending=new Set(),redstoneDevices=new Map(),redstoneTimers=new Map(),primedTNT=[];
const redstoneClock={tick:0,head:0,ms:0};
function queueRedstone(x,y,z){if(y<0||y>=CH||redstoneQueue.length-redstoneClock.head>8192)return;const key=posKey(x,y,z);if(redstonePending.has(key))return;redstonePending.add(key);redstoneQueue.push([x,y,z,key]);}
function wakeRedstone(x,y,z){queueRedstone(x,y,z);for(const d of FLUID_DIR)queueRedstone(x+d[0],y+d[1],z+d[2]);
 for(const [dx,dz] of WIRE_DIRS)for(const dy of [1,-1])if(BLOCKS[world.getBlock(x+dx,y+dy,z+dz)]?.wire!==undefined)queueRedstone(x+dx,y+dy,z+dz);}   // wires climbing a block up or down
function isRedstoneBlock(id){return id>=195&&id<=229||id>=236&&id<=247||id>=B.chest&&id<B.chest+4;}
function seedRedstoneChunk(c){
 if(!c.redstoneCells){c.redstoneCells=new Set();for(let i=0;i<c.data.length;i++)if(isRedstoneBlock(c.data[i]))c.redstoneCells.add(i);}
 for(const i of c.redstoneCells){const x=c.cx*16+(i&15),y=i>>8,z=c.cz*16+((i>>4)&15);wakeRedstone(x,y,z);if(c.data[i]===B.button_on)redstoneTimers.set(posKey(x,y,z),{tick:redstoneClock.tick+20,id:B.button});}
}
function powerAt(x,y,z,fromX=null,fromZ=null){
 const id=world.getBlock(x,y,z),b=BLOCKS[id];if(!b)return 0;if(b.wire!==undefined)return b.wire;
 if(b.powered&&['lever','button','plate','torch'].includes(b.model))return 15;
 if(b.model==='repeater'&&b.powered){const d=SHAPE_DIR[b.facing];return fromX===null||fromX-x===d[0]&&fromZ-z===d[1]?15:0;}return 0;
}
function adjacentPower(x,y,z){let p=0;for(const d of FLUID_DIR)p=Math.max(p,powerAt(x+d[0],y+d[1],z+d[2],x,z));return p;}
function redstoneCell(x,y,z,key){
 const id=world.getBlock(x,y,z),b=BLOCKS[id];if(!b)return;
 if(id>=236&&id<=247){updatePiston(x,y,z);return;}
 const device=world.containers.get(key);if(device?.type==='dispenser'){const powered=adjacentPower(x,y,z)>0;if(powered&&!device.powered)dispense(device);device.powered=powered;return;}
 if(b.wire!==undefined){if(!isSolidAt(x,y-1,z)){world.setBlock(x,y,z,0);spawnItem(B.redstone,1,x+.5,y,z+.5);return;}
  let p=0;for(const d of FLUID_DIR){const nx=x+d[0],ny=y+d[1],nz=z+d[2],nid=world.getBlock(nx,ny,nz),n=BLOCKS[nid];const power=powerAt(nx,ny,nz,x,z);p=Math.max(p,n?.wire!==undefined?Math.max(0,power-1):power);}
  const opq=(a,b,c)=>!!BLOCKS[world.getBlock(a,b,c)]?.opaque,wv=(a,b,c)=>BLOCKS[world.getBlock(a,b,c)]?.wire,openTop=!opq(x,y+1,z);
  for(const [dx,dz] of WIRE_DIRS){const sx=x+dx,sz=z+dz;let w;
   if(openTop&&opq(sx,y,sz)&&(w=wv(sx,y+1,sz))!==undefined)p=Math.max(p,w-1);
   if(!opq(sx,y,sz)&&(w=wv(sx,y-1,sz))!==undefined)p=Math.max(p,w-1);}
  if(p!==b.wire)world.setBlock(x,y,z,195+p);return;
 }
 if(id===B.pressure_plate||id===B.pressure_plate_on){const p=player.pos,on=Math.abs(p.x-(x+.5))<.7&&Math.abs(p.z-(z+.5))<.7&&p.y>=y-.1&&p.y<y+.3;const next=on?B.pressure_plate_on:B.pressure_plate;if(next!==id)world.setBlock(x,y,z,next);queueRedstone(x,y,z);return;}
 if(b.model==='repeater'){
  const d=SHAPE_DIR[b.facing],input=powerAt(x-d[0],y,z-d[1],x,z)>0,next=(input?225:221)+b.facing;
  if(next!==id&&!redstoneTimers.has(key))redstoneTimers.set(key,{tick:redstoneClock.tick+2,id:next});return;
 }
 if(id===B.redstone_torch||id===B.redstone_torch_off){let power=0;for(const d of FLUID_DIR){const nx=x+d[0],ny=y-1+d[1],nz=z+d[2];if(nx===x&&ny===y&&nz===z)continue;power=Math.max(power,powerAt(nx,ny,nz,x,z));}const below=power>0,next=below?B.redstone_torch_off:B.redstone_torch;if(next!==id)world.setBlock(x,y,z,next);return;}
 if(id===B.redstone_lamp||id===B.redstone_lamp_on){const next=adjacentPower(x,y,z)>0?B.redstone_lamp_on:B.redstone_lamp;if(next!==id)world.setBlock(x,y,z,next);return;}
 const power=adjacentPower(x,y,z)>0,prev=redstoneDevices.get(key);redstoneDevices.set(key,power);
 if(id===B.tnt&&power){primeTNT(x,y,z);return;}
 if((prev!==undefined||power)&&prev!==power&&(id>=108&&id<116||id>=124&&id<=131||id>=100&&id<=107)){const open=b.model.endsWith('_open');if(open!==power)toggleShape(x,y,z);}
}
function tickRedstone(dt){
 redstoneClock.tick++;const t=performance.now();
 for(const [key,timer] of redstoneTimers)if(timer.tick<=redstoneClock.tick){const [x,y,z]=key.split(',').map(Number),id=world.getBlock(x,y,z);redstoneTimers.delete(key);if(id===B.button_on||BLOCKS[id]?.model==='repeater')world.setBlock(x,y,z,timer.id);}
 const stop=Math.min(redstoneQueue.length,redstoneClock.head+128);
 while(redstoneClock.head<stop&&performance.now()-t<.6){const [x,y,z,key]=redstoneQueue[redstoneClock.head++];redstonePending.delete(key);redstoneCell(x,y,z,key);}
 if(redstoneClock.head>4096){redstoneQueue.splice(0,redstoneClock.head);redstoneClock.head=0;}
 for(let i=primedTNT.length-1;i>=0;i--){const e=primedTNT[i];e.fuse-=dt;e.vel.y=Math.max(-20,e.vel.y-28*dt);for(let axis=0;axis<3;axis++){const amount=e.vel.getComponent(axis)*dt;if(moveAxis(e.pos,axis,amount,.48,.96)!==amount)e.vel.setComponent(axis,0);}e.mesh.position.set(e.pos.x,e.pos.y+.48,e.pos.z);e.mesh.material.color.setScalar(e.fuse<1&&redstoneClock.tick%4<2?1.8:1);if(e.fuse<=0){scene.remove(e.mesh);e.mesh.material.dispose();primedTNT.splice(i,1);explode(e.pos.x,e.pos.y+.5,e.pos.z,4);}}
 redstoneClock.ms=performance.now()-t;
}
function resetRedstone(){redstoneQueue.length=0;redstoneClock.head=0;redstonePending.clear();redstoneDevices.clear();redstoneTimers.clear();while(primedTNT.length){const e=primedTNT.pop();scene.remove(e.mesh);e.mesh.material.dispose();}}
function primeTNT(x,y,z,fuse=4,restoring=false){
 if(primedTNT.length>=32)return null;if(!restoring){if(world.getBlock(x,y,z)!==B.tnt)return null;world.setBlock(x,y,z,0);x+=.5;z+=.5;}
 const source=heldMeshFor(B.tnt).mesh,mesh=new THREE.Mesh(source.geometry,source.material.clone());mesh.scale.setScalar(.96);const e={pos:new THREE.Vector3(x,y,z),vel:new THREE.Vector3(0,2,0),fuse,mesh};scene.add(mesh);primedTNT.push(e);sfx.fuse();return e;
}
function redstoneInteract(){
 if(!target)return false;const t=target;
 if(!player.sneaking&&(t.id===B.lever||t.id===B.lever_on)){world.setBlock(t.x,t.y,t.z,t.id===B.lever?B.lever_on:B.lever);sfx.click();return true;}
 if(!player.sneaking&&(t.id===B.button||t.id===B.button_on)){world.setBlock(t.x,t.y,t.z,B.button_on);redstoneTimers.set(posKey(t.x,t.y,t.z),{tick:redstoneClock.tick+20,id:B.button});sfx.click();return true;}
 if(t.id===B.tnt&&inv.heldId()===B.flint_and_steel){primeTNT(t.x,t.y,t.z);wearHeld();return true;}return false;
}
function buildRedstoneTextures(){
 for(const [name,powered] of [['wire_off',false],['wire_on',true]])makeTile(name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.12?(powered?[255,120,90]:[150,40,34]):r>.9?(powered?[190,30,20]:[84,18,16]):vary(powered?[236,48,32]:[118,28,24],R,10),255);}});
 for(const [name,c] of [['lever',[143,125,92]],['lamp_off',[103,74,44]],['lamp_on',[244,196,93]],['repeater',[167,150,133]],['repeater_on',[214,127,112]],['tnt',[195,78,41]],['redstone_torch',[223,45,28]]])makeTile(name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const color=name==='tnt'&&y>5&&y<11?[225,211,174]:name.startsWith('lamp')&&(x%5===0||y%5===0)?[70,55,41]:c;P(x,y,vary(color,R,24));}});
 CREATIVE_TABS[2].items.push(B.wire,B.lever,B.button,B.pressure_plate,B.redstone_torch,B.redstone_lamp,B.repeater,B.tnt);CREATIVE_TABS[3].items.push(B.flint_and_steel);
 shapeless([B.stick,B.cobblestone],B.lever);shapeless([B.stone],B.button);shaped(['PP'],{P:PLANKS},B.pressure_plate);shaped(['R','S'],{R:[B.redstone],S:[B.stick]},B.redstone_torch);
 shaped([' R ','RGR',' R '],{R:[B.redstone],G:[B.glowstone]},B.redstone_lamp);shaped(['TRT','SSS'],{T:[B.redstone_torch],R:[B.redstone],S:[B.stone]},B.repeater);
 shaped(['GSG','SGS','GSG'],{G:[B.gunpowder],S:[B.sand]},B.tnt);shapeless([B.iron_ingot,B.flint],B.flint_and_steel);
}
/* =========================================================================
   35. PLAYER & QUALITY OF LIFE — original character, safe text command UI,
       advancements, death messages and combat feedback.
   ========================================================================= */
let cameraMode=0;const avatar={group:new THREE.Group(),limbs:[]};
const attackBar=el('div',null,{position:'absolute',left:'calc(50% - var(--g)*8)',top:'calc(50% + var(--g)*12)',height:g(1),background:'#eee',width:g(16)},$('hud'));
const deathMessage=el('div','sh',{marginBottom:g(8)},$('death'));$('death').insertBefore(deathMessage,$('deathScore'));
function buildPlayerModel(){
 avatar.model=instantiateSkin('player',playerSpec());avatar.group=avatar.model.g;avatar.head=avatar.model.nodes.head;
 avatar.hand=new THREE.Group();avatar.hand.position.set(0,-10/16,1/16);avatar.model.nodes.armR.add(avatar.hand);avatar.handId=-1;
 avatar.handL=new THREE.Group();avatar.handL.position.set(0,-10/16,1/16);avatar.model.nodes.armL.add(avatar.handL);avatar.offCache={id:-1};
 avatar.group.visible=false;scene.add(avatar.group);
}
// Seated: legs straight out in front, arms reaching forward as if holding the oars or reins.
function sitPose(m){const n=m.nodes;if(n.legL){n.legL.rotation.set(-1.45,0,0);n.legR.rotation.set(-1.45,0,0);}if(n.armL){n.armL.rotation.x=Math.min(n.armL.rotation.x,-.55);if(!(swingT<1))n.armR.rotation.x=-.55;}}
function updateAvatarHand(model,hand,id,cache,left=false){
 if(cache.id===id)return;cache.id=id;while(hand.children.length)hand.remove(hand.children[0]);if(!id)return;
 const o=heldMeshFor(id),m=new THREE.Mesh(o.mesh.geometry,heldMaterial());
 if(o.kind==='block'){m.scale.setScalar(.3);m.rotation.set(0,Math.PI/4,0);m.position.set(0,-.05,0);}
 else if(id===B.shield){m.scale.setScalar(.7);m.rotation.set(0,0,0);m.position.set(left?.16:-.16,.1,.02);}   // strapped flat to the forearm, facing out
 else{m.scale.setScalar(.55);m.rotation.set(0,Math.PI/2,o.kind==='tool'?-Math.PI*.75:0);m.position.set(0,-.05,.08);}
 if(left&&id!==B.shield&&o.kind!=='block')m.scale.x*=-1;
 hand.add(m);
}
// offhand pose on top of the walk: a raised shield while blocking, a torch held a little forward
function poseOffhand(model,id,blocking){const n=model.nodes;if(!n.armL||!id)return;
 if(id===B.shield&&blocking){n.armL.rotation.x=-1.05;n.armL.rotation.y=-.55;n.armL.rotation.z=0;}
 else if(id===B.shield)n.armL.rotation.x=n.armL.rotation.x*.5-.25;
 else n.armL.rotation.x=n.armL.rotation.x*.6-.3;}
function updateThirdPerson(dt){
 avatar.group.visible=cameraMode>0&&gameState!=='title'&&gameState!=='loading';if(!avatar.group.visible)return;
 const p=player,m=avatar.model,crouch=p.sneaking&&!p.flying;avatar.group.position.set(p.pos.x,p.pos.y-(crouch?.12:0),p.pos.z);avatar.group.rotation.y=p.yaw+Math.PI;
 const moving=Math.min(1,Math.hypot(p.vel.x,p.vel.z)/4);
 poseHumanoid(m,p.bob*2,p.onGround||p.inWater?moving:.15,swingT<1?swingT:0,-p.pitch*.9);
 m.nodes.body.rotation.x=crouch?.35:0;if(riding)sitPose(m);
 applyArmorToModel(m);updateAvatarHand(m,avatar.hand,inv.heldId(),avatar);updateAvatarHand(m,avatar.handL,offhand[0]?.id||0,avatar.offCache,true);
 if(!riding)poseOffhand(m,offhand[0]?.id||0,!!(mouse.right&&offhand[0]?.id===B.shield));
 const L=held.light||1;m.mat.color.setRGB(L,L,L);
 const sign=cameraMode===1?1:-1,dx=Math.sin(p.yaw)*sign*Math.cos(p.pitch),dz=Math.cos(p.yaw)*sign*Math.cos(p.pitch),dy=-Math.sin(p.pitch)*sign;
 let distance=4;for(let d=.2;d<4;d+=.15){const x=p.pos.x+dx*d,y=p.pos.y+p.eye+dy*d,z=p.pos.z+dz*d;if(isSolidAt(Math.floor(x),Math.floor(y),Math.floor(z))){distance=Math.max(.2,d-.2);break;}}
 camera.position.set(p.pos.x+dx*distance,p.pos.y+p.eye+dy*distance,p.pos.z+dz*distance);if(cameraMode===2)camera.rotation.set(-p.pitch,p.yaw+Math.PI,0,'YXZ');
}
/* ---- 3D character preview for the inventory (follows the mouse) ---- */
const doll={renderer:null,scene:null,cam:null,model:null,canvas:null,mx:null,my:null,hand:null,handCache:{id:-1},failed:false};
function dollCanvas(){
 if(doll.failed)return null;
 if(!doll.renderer){try{doll.canvas=document.createElement('canvas');doll.canvas.className='doll3d';Object.assign(doll.canvas.style,{position:'absolute',inset:0,width:'100%',height:'100%',imageRendering:'pixelated'});
  doll.renderer=new THREE.WebGLRenderer({canvas:doll.canvas,alpha:true,antialias:false});doll.renderer.setClearColor(0,0);
  doll.scene=new THREE.Scene();doll.model=instantiateSkin('player',playerSpec());doll.scene.add(doll.model.g);
  doll.hand=new THREE.Group();doll.hand.position.set(0,-10/16,1/16);doll.model.nodes.armR.add(doll.hand);
  doll.handL=new THREE.Group();doll.handL.position.set(0,-10/16,1/16);doll.model.nodes.armL.add(doll.handL);doll.offCache={id:-1};
  doll.cam=new THREE.OrthographicCamera(-.74,.74,1.05,-1.05,.1,20);doll.cam.position.set(0,.92,6);doll.cam.lookAt(0,.92,0);}catch(e){doll.failed=true;return null;}}
 return doll.canvas;
}
function renderDoll(){
 if(!doll.renderer||!doll.canvas.isConnected)return;
 const host=doll.canvas.parentElement,r=host.getBoundingClientRect();if(!r.width)return;
 const w=Math.round(r.width),h=Math.round(r.height);if(doll.canvas.width!==w||doll.canvas.height!==h){doll.renderer.setSize(w,h,false);const a=w/h;doll.cam.left=-1.05*a;doll.cam.right=1.05*a;doll.cam.updateProjectionMatrix();}
 const cx=r.left+r.width/2,cy=r.top+r.height*.25,mx=doll.mx??cx,my=doll.my??cy;
 const yaw=clamp((mx-cx)/(r.width*2),-1,1)*1.1,pitch=clamp((my-cy)/(r.height*2),-1,1)*.8;
 doll.model.g.rotation.y=yaw*.6;doll.model.nodes.head.rotation.y=yaw*.5;poseHumanoid(doll.model,0,0,0,pitch);
 applyArmorToModel(doll.model);updateAvatarHand(doll.model,doll.hand,inv.heldId(),doll.handCache);updateAvatarHand(doll.model,doll.handL,offhand[0]?.id||0,doll.offCache,true);
 doll.renderer.render(doll.scene,doll.cam);
}
function deathText(cause){return {pvp:'Another player defeated you.',fall:'You hit the ground too hard.',drown:'You ran out of air.',starve:'You ran out of food.',cactus:'You got too close to a cactus.',zombie:'A moss wanderer caught you.',spider:'A dusk crawler caught you.',arrow:'An arrow found its mark.',explosion:'You were caught in an explosion.',fire:'You burned in the heat.',lightning:'Lightning struck you.',command:'You used /kill.',void:'You fell out of the world.',starwing:'The Starwing struck you down.',wither:'You withered away.',piglin:'A piglin defended its gold.',piglin_brute:'A piglin brute guarded the bastion.',zombified_piglin:'You angered a zombified piglin.',hoglin:'A hoglin ran you down.',wither_skeleton:'A wither skeleton cut you down.',magma_cube:'A magma cube squashed you.',blaze:'A blaze burned you.'}[cause]||'Your adventure ended.';}
const advancements=new Set(),advanceQueue=[];let advanceTimer=0;
const advanceToast=el('div','panel',{position:'fixed',right:g(5),top:g(5),padding:g(7),fontSize:g(10),display:'none',pointerEvents:'none',zIndex:20},document.body);
function awardAdvancement(name,id=B.log){if(advancements.has(name)||!world.persist)return;advancements.add(name);advanceQueue.push([name,id]);showNextAdvancement();}
function showNextAdvancement(){if(advanceTimer||!advanceQueue.length)return;const [name,id]=advanceQueue.shift();advanceToast.innerHTML='';const icon=el('img',null,{width:g(16),height:g(16),verticalAlign:'middle',marginRight:g(5)},advanceToast);icon.src=iconURL(id);const text=el('span',null,null,advanceToast);text.textContent='Advancement: '+name;advanceToast.style.display='block';advanceTimer=setTimeout(()=>{advanceTimer=0;advanceToast.style.display='none';showNextAdvancement();},3500);}
function checkAdvancement(id){if([B.log,B.spruce_log,B.birch_log,B.cherry_log,B.jungle_log,B.acacia_log].includes(id))awardAdvancement('Getting Wood',id);if(id===B.cobblestone)awardAdvancement('Stone Age',id);if(id===B.iron_ingot)awardAdvancement('Acquire Hardware',id);if(id===B.diamond)awardAdvancement('Shining Discovery',id);if(id===B.bread)awardAdvancement('Fresh Bread',id);if(id===B.raw_uranium)awardAdvancement('Hot Rocks',id);if(id===B.enriched_uranium)awardAdvancement('Enriched',id);}
let chatOpen=false;const chatHistory=[];/* Up/Down in chat recalls earlier lines */const chatLog=el('div','sh',{position:'fixed',left:g(4),bottom:g(62),maxWidth:'70vw',fontSize:g(10),pointerEvents:'none',zIndex:20},document.body);
const chatInput=el('input','field',{position:'fixed',left:g(4),bottom:g(42),width:'calc(100% - var(--g)*8)',display:'none',zIndex:21},document.body);chatInput.maxLength=180;chatInput.setAttribute('aria-label','Chat or command');
function chatLine(text){const d=el('div',null,{padding:g(2),background:'rgba(0,0,0,.55)',marginTop:g(1)},chatLog);d.textContent=text;while(chatLog.children.length>6)chatLog.firstChild.remove();setTimeout(()=>d.remove(),15000);}
function openChat(){chatOpen=true;setState('chat');if(document.pointerLockElement)document.exitPointerLock();chatInput.style.display='block';chatInput.value='';chatInput.focus();}
function closeChat(){chatOpen=false;chatInput.style.display='none';chatInput.blur();setState('playing');requestLock();}
function command(line){
 const args=line.trim().split(/\s+/),cmd=args.shift().toLowerCase();if(!cmd.startsWith('/')){chatLine('You: '+line);return true;}
 let ok=true,message='';const coord=(s,base)=>s?.startsWith('~')?base+(Number(s.slice(1))||0):Number(s);
 if(cmd==='/help')message='/gamemode /time set|add|lock|unlock|query /tp /give /weather /seed /kill /spawnpoint /difficulty /dimension /power /friendlyfire';
 else if(cmd==='/dimension'){ok=switchDimension(args[0],null,args[0]==='end'||world.dimension==='end'?'end':'portal');message='Travelling to '+args[0];}
 else if(cmd==='/power'){const p=target||{x:Math.floor(player.pos.x),y:Math.floor(player.pos.y),z:Math.floor(player.pos.z)};message='Redstone power: '+powerAt(p.x,p.y,p.z);}
 else if(cmd==='/gamemode'){const mode=({0:'survival',1:'creative',3:'spectator'})[args[0]]||args[0];if(!['survival','creative','spectator'].includes(mode)||world.hardcore)ok=false;else{player.mode=mode;if(mode==='survival')player.flying=false;message='Game mode: '+mode;}}
 else if(cmd==='/time'){   // /time set <sunrise|day|noon|sunset|night|midnight|hh:mm|ticks> · add <ticks|hh:mm> · lock · unlock · query
  const parse=a=>{const named={sunrise:0,day:.02,noon:.25,sunset:.5,night:.55,midnight:.75}[a];if(named!==undefined)return named;const hm=/^(\d{1,2}):(\d{2})$/.exec(a||'');if(hm)return ((+hm[1]+ +hm[2]/60-6)/24+1)%1;const n=Number(a);return a&&Number.isFinite(n)?n/24000:NaN;};
  if(args[0]==='set'||args[0]==='add'){const hm=/^(\d{1,3}):(\d{2})$/.exec(args[1]||''),v=args[0]==='add'?(hm?(+hm[1]+ +hm[2]/60)/24:Number(args[1])/24000):parse(args[1]);   // add takes ticks or a duration h:mm
   if(!args[1]||!Number.isFinite(v))ok=false;else{setWorldTime(args[0]==='add'?dayTime+v:v);message='Time is now '+timeClock(dayTime);}}
  else if(args[0]==='lock'||args[0]==='unlock'){setWorldTime(dayTime,args[0]==='lock');message=world.dayLock?'Time frozen at '+timeClock(dayTime):'Daylight cycle resumed';}
  else if(args[0]==='query'||!args[0])message='It is '+timeClock(dayTime)+', day '+(dayCount+1)+(world.dayLock?' (time frozen)':'');
  else ok=false;}
 else if(cmd==='/tp'){const p=player.pos,x=coord(args[0],p.x),y=coord(args[1],p.y),z=coord(args[2],p.z);if(![x,y,z].every(Number.isFinite)||Math.abs(x)>500000||Math.abs(z)>500000||y<1||y>CH-2)ok=false;else{p.set(x,y,z);player.vel.set(0,0,0);player.fallStart=null;message='Teleported';}}
 else if(cmd==='/give'){if(args[0]==='@s')args.shift();const name=args[0],id=B[name]??Number(name),count=Number(args[1]||1);if(!itemDef(id)||id===0||!Number.isInteger(count)||count<1||count>2304)ok=false;else{const left=inv.add(id,count);if(left)spawnItem(id,left,player.pos.x,player.pos.y+1,player.pos.z);message='Given '+count+' '+itemLabel(id);}}
 else if(cmd==='/weather'){ok=setWeather(args[0],Number(args[1])||300);message='Weather: '+args[0];}
 else if(cmd==='/seed')message='Seed: '+world.seed;
 else if(cmd==='/friendlyfire'){if(net.role==='client'){ok=false;message='';chatLine('Only the host can change friendly fire.');return false;}if(!world.mp)world.mp={players:{},banned:[],on:false};const on=args[0]==='on'?true:args[0]==='off'?false:!world.mp.pvp;netSetPvp(on);message='Friendly fire: '+(on?'on':'off');}
 else if(cmd==='/difficulty'){if(!['peaceful','easy','normal','hard'].includes(args[0]))ok=false;else{CONFIG.difficulty=args[0];saveSettings();message='Difficulty: '+args[0];}}
 else if(cmd==='/kill'){player.health=0;die('command');message='You died';}
 else if(cmd==='/spawnpoint'){const p=player.pos;world.spawn=[p.x,p.y,p.z];message='Spawn point set';}
 else ok=false;
 chatLine(ok?message:'Invalid command or arguments. Try /help.');return ok;
}
document.addEventListener('keydown',e=>{
 if(chatOpen){if(e.code==='Escape'){e.preventDefault();closeChat();}else if(e.code==='Enter'){e.preventDefault();const line=chatInput.value;closeChat();if(line.trim()){chatHistory.push(line);if(chatHistory.length>30)chatHistory.shift();command(line);}chatHistory.i=chatHistory.length;}
  else if(e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();const h=chatHistory;if(!h.length)return;h.i=clamp((h.i??h.length)+(e.code==='ArrowUp'?-1:1),0,h.length);chatInput.value=h[h.i]||'';}return;}
 if(gameState!=='playing'||e.target?.tagName==='INPUT')return;
 if(e.code==='F5'||e.code==='KeyV'){e.preventDefault();if(!e.repeat){cameraMode=(cameraMode+1)%3;toast(['First-person view','Third-person view (behind)','Third-person view (front)'][cameraMode]+' · V to switch');}}
 if(e.code==='KeyT'||e.code==='Slash'){e.preventDefault();openChat();if(e.code==='Slash')chatInput.value='/';}
});
/* =========================================================================
   36. ENCHANTING & BREWING — equipment metadata, XP/lapis costs,
       bookshelf levels, fueled timed batches and actual survival effects.
   ========================================================================= */
const ENCHANTMENTS={efficiency:{label:'Efficiency',tool:true,max:3},unbreaking:{label:'Unbreaking',any:true,max:3},sharpness:{label:'Sharpness',sword:true,max:3},protection:{label:'Protection',armor:true,max:3},fortune:{label:'Fortune',tool:true,max:3},silk_touch:{label:'Silk Touch',tool:true,max:1}};
const BREW={};let potionUse=0;const POTION_TIME=1.0;
// a small ring under the crosshair fills while you drink
let _drinkRing=null;function drinkRing(k){if(!_drinkRing){_drinkRing=el('div',null,{position:'fixed',left:'50%',top:'50%',width:g(18),height:g(18),margin:`${g(6)} 0 0 ${g(-9)}`,borderRadius:'50%',pointerEvents:'none',zIndex:5,display:'none'},document.body);}
 if(k<=0){if(_drinkRing.style.display!=='none')_drinkRing.style.display='none';return;}_drinkRing.style.display='block';const c=POTION_COL[ITEMS[inv.heldId()]?.effect]||'#c060ff';
 _drinkRing.style.background=`conic-gradient(${c} ${k*360}deg, rgba(0,0,0,.35) 0)`;_drinkRing.style.mask=_drinkRing.style.webkitMask='radial-gradient(circle, transparent 52%, #000 54%)';}
const POTION_COL={speed:'#7fd8f0',strength:'#e0503c',healing:'#ff5a84',night_vision:'#7a68e0',fire_resistance:'#f0a038'};
const effectHud=el('div','sh',{position:'fixed',right:g(5),top:g(38),fontSize:g(10),textAlign:'right',pointerEvents:'none'},document.body);
function enchantHeld(name,desk=null){
 const st=inv.held(),d=st&&ITEMS[st.id],en=ENCHANTMENTS[name];if(!d?.durability||!en)return false;
 if(!(en.any||en.tool&&d.tool&&d.tool!=='sword'||en.sword&&d.tool==='sword'||en.armor&&d.armor!==undefined))return false;
 if(name==='silk_touch'&&st.en?.fortune||name==='fortune'&&st.en?.silk_touch)return false;
 let shelves=0;if(desk)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)for(let dy=0;dy<2;dy++)if(world.getBlock(desk.x+dx,desk.y+dy,desk.z+dz)===B.bookshelf)shelves++;
 const level=(st.en?.[name]||0)+1,max=Math.min(en.max,1+Math.floor(shelves/5)),cost=2+level;
 if(level>max){toast('More bookshelves are needed, or this enchantment is at its maximum');return false;}
 if(player.mode!=='creative'){
  if(xpLevel(player.xp)[0]<cost||!inv.slots.some(s=>s?.id===B.lapis)){toast('Need '+cost+' XP levels and 1 lapis');return false;}
  let remove=0;for(let i=xpLevel(player.xp)[0]-cost;i<xpLevel(player.xp)[0];i++)remove+=xpForLevel(i);player.xp=Math.max(0,player.xp-remove);
  const i=inv.slots.findIndex(s=>s?.id===B.lapis);if(--inv.slots[i].count<=0)inv.slots[i]=null;
 }
 if(!st.en)st.en={};st.en[name]=level;onInventoryChange();sfx.xp();toast(en.label+' '+level);return true;
}
function buildEnchantGui(panel){
 const st=inv.held(),d=st&&ITEMS[st.id];
 label(panel,12,9,'Enchant: '+(st?itemLabel(st.id):'empty hand'));
 label(panel,12,23,d?.durability?'Lapis + XP; shelves raise maximum levels':'Hold equipment, then reopen this table');
 Object.entries(ENCHANTMENTS).forEach(([name,en],i)=>{
  const level=(st?.en?.[name]||0)+1,eligible=!!d?.durability&&(en.any||en.tool&&d.tool&&d.tool!=='sword'||en.sword&&d.tool==='sword'||en.armor&&d.armor!==undefined);
  const button=el('button','btn',{position:'absolute',left:g(12),top:g(39+i*22),width:g(206),fontSize:g(10)},panel,en.label+' '+level+' · '+(2+level)+' levels + lapis');button.disabled=!eligible;button.onclick=()=>{if(enchantHeld(name,guiData))buildGui();};
 });
}
function drinkPotion(id){
 const effect=ITEMS[id]?.effect;if(!effect)return false;if(!player.effects)player.effects={};
 if(effect==='healing')player.health=Math.min(20,player.health+8);else player.effects[effect]=180;
 if(player.mode==='survival'){inv.consumeHeld();if(inv.add(B.glass_bottle,1))spawnItem(B.glass_bottle,1,player.pos.x,player.pos.y+1,player.pos.z);}sfx.burp();return true;
}
function magicInteract(){
 if(target?.id===B.enchanting_table&&!player.sneaking){openGui('enchant',{x:target.x,y:target.y,z:target.z});return true;}
 if(inv.heldId()===B.glass_bottle){const t=raycastBlock(REACH,true);if(BLOCKS[t?.id]?.fluid==='water'){if(player.mode==='survival')inv.consumeHeld();if(inv.add(B.water_bottle,1))spawnItem(B.water_bottle,1,player.pos.x,player.pos.y+1,player.pos.z);sfx.splash();return true;}}
 return false;
}
function tickMagic(dt){
 U.uNightVision.value=player.effects?.night_vision>0?1:0;
 if(player.effects)for(const key in player.effects){player.effects[key]=Math.max(0,player.effects[key]-dt);if(player.effects[key]===0)delete player.effects[key];}
 const st=inv.held(),effect=ITEMS[st?.id]?.effect;
 if(mouse.right&&effect&&gameState==='playing'){if(potionUse===0)sfx.splash?.();potionUse+=dt;if(Math.floor(potionUse/.28)!==Math.floor((potionUse-dt)/.28))sfx.burp?.();if(potionUse>=POTION_TIME){potionUse=0;drinkPotion(st.id);}}
 else{if(potionUse>0&&potionUse<POTION_TIME*.5&&effect&&!tickMagic.hinted){tickMagic.hinted=1;toast('Hold right-click to drink');}potionUse=0;}
 drinkRing(potionUse/POTION_TIME);
 if(entityClock.tick%20===0){effectHud.innerHTML='';for(const [key,time] of Object.entries(player.effects||{})){const row=el('div',null,null,effectHud),img=el('img',null,{width:g(12),height:g(12),verticalAlign:'middle',marginRight:g(3)},row);img.src=iconURL(B[({speed:'speed_potion',strength:'strength_potion',night_vision:'night_vision_potion',fire_resistance:'fire_resistance_potion',wither:'bone',dolphins_grace:'raw_fish',pressure:'prismarine_shard'})[key]]??B.glass_bottle);const text=el('span',null,null,row);text.textContent=key.replaceAll('_',' ')+' '+Math.ceil(time)+'s';}effectHud.style.display=gameState==='title'?'none':'block';}
 for(const c of world.containers.values()){
  if(c.type!=='brewing'||world.getBlock(c.x,c.y,c.z)<0)continue;
  const ingredient=c.slots[3],can=ingredient&&c.slots.slice(0,3).some(s=>s&&BREW[s.id+':'+ingredient.id]);
  if(!can){c.cook=0;continue;}
  if(c.burn<=0&&c.slots[4]?.id===B.blaze_powder){if(--c.slots[4].count<=0)c.slots[4]=null;c.burn=20;}
  if(c.burn<=0)continue;c.cook+=dt;if(guiOpen==='brewing'&&guiData===c&&entityClock.tick%4===0)renderGui();
  if(c.cook>=20){for(let i=0;i<3;i++){const s=c.slots[i],r=s&&BREW[s.id+':'+ingredient.id];if(r)c.slots[i]=makeStack(r.out,1);}if(--ingredient.count<=0)c.slots[3]=null;c.burn--;c.cook=0;if(guiOpen==='brewing'&&guiData===c)renderGui();}
 }
}
function buildMagicTextures(){
 const potions=[['bottle_empty',null],['bottle_water',[65,124,219]],['potion_speed',[139,210,225]],['potion_strength',[193,75,65]],['potion_healing',[238,91,122]],['potion_night',[105,87,194]],['potion_fire',[226,156,53]]];
 for(const [name,c] of potions)makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const neck=x>=6&&x<=9&&y>=2&&y<7,body=(x-7.5)**2+(y-10)**2<24&&y>=6,edge=body&&((x-7.5)**2+(y-10)**2>14);P(x,y,vary(y<4?[165,125,70]:neck||edge?[198,220,228]:c||[161,190,205],R,18),neck||body?255:0);}});
 for(const [name,col] of [['sugar',[230,229,211]],['blaze_powder',[241,163,40]],['golden_apple',[232,191,56]],['book',[122,78,49]]])makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(col,R,30),name==='book'?x>2&&x<13&&y>2&&y<14?255:0:Math.abs(x-8)+Math.abs(y-8)<7?255:0);});
 makeTile('enchant_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x+y)%7<2?[93,168,171]:[114,56,53],R,24));});makeTile('enchant_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y<3?[161,67,49]:x%7===0?[71,171,177]:[31,32,47],R,20));});
 const brew=(input,ingredient,out)=>BREW[input+':'+ingredient]={ingredient,out};brew(B.water_bottle,B.nether_wart,B.awkward_potion);brew(B.awkward_potion,B.sugar,B.speed_potion);brew(B.awkward_potion,B.blaze_powder,B.strength_potion);brew(B.awkward_potion,B.golden_apple,B.healing_potion);brew(B.awkward_potion,B.carrot,B.night_vision_potion);brew(B.awkward_potion,B.magma_cream,B.fire_resistance_potion);
 CREATIVE_TABS[2].items.push(B.enchanting_table,B.brewing_stand);CREATIVE_TABS[3].items.push(...Object.values(ITEMS).filter(d=>d.id>=354&&d.id<=374).map(d=>d.id));
 shaped(['G G',' G '],{G:[B.glass]},B.glass_bottle,3);shapeless([B.sugar_cane],B.sugar);shapeless([B.blaze_rod],B.blaze_powder,2);shapeless([B.slime_ball,B.blaze_powder],B.magma_cream);
 shapeless([B.paper,B.paper,B.paper,B.leather],B.book);shaped(['PPP','BBB','PPP'],{P:PLANKS,B:[B.book]},B.bookshelf);
 shaped([' B ','DOD','OOO'],{B:[B.book],D:[B.diamond],O:[B.obsidian]},B.enchanting_table);shaped([' R ','CCC'],{R:[B.blaze_rod],C:[B.cobblestone]},B.brewing_stand);shaped(['GGG','GAG','GGG'],{G:[B.gold_nugget],A:[B.apple]},B.golden_apple);
}
/* =========================================================================
   37. DIMENSIONS — inventories stay global; chunk edits, containers, entities,
       signs, positions and spawn points are isolated per dimension.
   ========================================================================= */
const portalState={time:0,cooldown:0,arrival:null,mustLeave:false,editing:false,lastPos:null};
function chunkPrefix(){return chunkPrefixFor(world.dimension||'overworld');}
function captureDimension(meta){const out={};for(const key of ['p','spawn','containers','mobs','mobChunks','items','xpOrbs','signs','tnt','time','days','weather','pistons','plantAges','endPortals','blasts','bombs'])out[key]=meta[key];return out;}
function portalKey(f){return f.x+','+f.y+','+f.z+','+f.axis;}
function portalFrame(x,y,z,axis,lit=true){
 if(y<1||y+4>=CH)return null;
 for(let h=0;h<5;h++)for(let w=0;w<4;w++){
  const id=world.getBlock(x+(axis===0?w:0),y+h,z+(axis===1?w:0));
  if((h===0||h===4)&&(w===0||w===3)){if(id<0)return null;continue;}
  const edge=h===0||h===4||w===0||w===3;
  if(edge?id!==B.obsidian:lit?id!==B.portal:id!==0&&id!==B.portal)return null;
 }
 return {x,y,z,axis};
}
function findPortal(x,y,z,lit=true){
 for(let axis=0;axis<2;axis++)for(let h=0;h<5;h++)for(let w=0;w<4;w++){
  const f=portalFrame(x-(axis===0?w:0),y-h,z-(axis===1?w:0),axis,lit);if(f)return f;
 }return null;
}
function invalidatePortal(x,y,z){
 if(portalState.editing)return;portalState.editing=true;
 const queue=[[x,y,z],...FLUID_DIR.map(d=>[x+d[0],y+d[1],z+d[2]])],seen=new Set();
 for(let i=0;i<queue.length&&i<128;i++){
  const [xx,yy,zz]=queue[i],key=posKey(xx,yy,zz);if(seen.has(key))continue;seen.add(key);
  if(world.getBlock(xx,yy,zz)!==B.portal||findPortal(xx,yy,zz))continue;
  world.setBlock(xx,yy,zz,0);for(const d of FLUID_DIR)queue.push([xx+d[0],yy+d[1],zz+d[2]]);
 }portalState.editing=false;
}
function createPortal(x,y,z,axis=0){
 const prior=portalState.editing;portalState.editing=true;
 for(let h=0;h<5;h++)for(let w=0;w<4;w++)world.setBlock(x+(axis===0?w:0),y+h,z+(axis===1?w:0),h===0||h===4||w===0||w===3?B.obsidian:B.portal);
 portalState.editing=prior;return {x,y,z,axis};
}
function lightPortal(x,y,z){
 const f=findPortal(x,y,z,false);if(!f)return false;
 portalState.editing=true;
 for(let h=1;h<4;h++)for(let w=1;w<3;w++)world.setBlock(f.x+(f.axis===0?w:0),f.y+h,f.z+(f.axis===1?w:0),B.portal);
 portalState.editing=false;sfx.fuse();toast('Portal lit — stand inside to travel');return true;
}
function portalInteract(){
 if(inv.heldId()!==B.flint_and_steel||!target||target.id!==B.obsidian)return false;
 const t=target;if(lightPortal(t.x,t.y,t.z)){wearHeld();return true;}
 toast('Portal needs a clear 2 × 3 opening in an obsidian frame');return true;
}
function portalExit(f){
 for(const side of [1,-1])for(const w of [1.5,2.5]){
  const x=f.x+(f.axis===0?w:.5+side*1.2),z=f.z+(f.axis===1?w:.5+side*1.2),y=f.y+1;
  let safe=true;
  for(let zz=Math.floor(z-PW);zz<=Math.floor(z+PW);zz++)for(let xx=Math.floor(x-PW);xx<=Math.floor(x+PW);xx++){
   const floor=BLOCKS[world.getBlock(xx,y-1,zz)];if(!floor?.solid||floor.liquid)safe=false;
   for(let yy=y;yy<y+2;yy++)if(world.getBlock(xx,yy,zz)!==0)safe=false;
  }if(safe)return {x,y:y+.001,z,side};
 }
 const x=f.x+(f.axis===0?1.5:.5),z=f.z+(f.axis===1?1.5:.5);
 if(portalFrame(f.x,f.y,f.z,f.axis))return {x,y:f.y+1.001,z};
 return null;
}
function portalSiteUntouched(f){
 for(let w=-1;w<=4;w++)for(let n=-2;n<=2;n++)for(let h=-1;h<=5;h++){
  const x=f.x+(f.axis===0?w:n),z=f.z+(f.axis===1?w:n),y=f.y+h;
  if(y<1||y>=CH-1||world.getBlock(x,y,z)<0)return false;
  if(world.edits.get(ckey(x>>4,z>>4))?.has((x&15)+((z&15)<<4)+(y<<8)))return false;
 }return true;
}
function buildArrivalPortal(x,z,axis){
 for(let r=0;r<=32;r+=4)for(let dz=-r;dz<=r;dz+=4)for(let dx=-r;dx<=r;dx+=4){
  if(r&&Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
  const xx=Math.floor(x)+dx,zz=Math.floor(z)+dz;let y=clamp(gen.heightAt(xx,zz),3,CH-8);
  if(world.dimension==='nether'){
   y=48;let best=Infinity;for(let yy=33;yy<90;yy++)if(world.getBlock(xx,yy,zz)===0&&world.getBlock(xx,yy+1,zz)===0&&BLOCKS[world.getBlock(xx,yy-1,zz)]?.solid&&Math.abs(yy-48)<best){best=Math.abs(yy-48);y=yy-1;}
  }
  const f={x:xx,y,z:zz,axis};if(!portalSiteUntouched(f))continue;
  portalState.editing=true;
  for(let w=-1;w<=4;w++)for(let n=-2;n<=2;n++){
   const bx=xx+(axis===0?w:n),bz=zz+(axis===1?w:n);world.setBlock(bx,y,bz,B.obsidian);
   for(let h=1;h<=5;h++)world.setBlock(bx,y+h,bz,0);
  }createPortal(xx,y,zz,axis);portalState.editing=false;return f;
 }return null;
}
function settlePortalArrival(){
 const a=portalState.arrival,px=Math.floor(player.pos.x)>>4,pz=Math.floor(player.pos.z)>>4;
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)if(!world.get(px+dx,pz+dz)?.data)return;
 let f=a.linked&&portalFrame(a.linked.x,a.linked.y,a.linked.z,a.linked.axis),exit=f&&portalExit(f);
 if(!exit){let distance=Infinity;const seen=new Set();
  for(const c of world.chunks.values())if(c.data&&Math.abs(c.cx-px)<=2&&Math.abs(c.cz-pz)<=2)for(let i=0;i<c.data.length;i++)if(c.data[i]===B.portal){
   const candidate=findPortal(c.cx*16+(i&15),i>>8,c.cz*16+((i>>4)&15));if(!candidate||seen.has(portalKey(candidate)))continue;seen.add(portalKey(candidate));
   const d=(candidate.x-a.x)**2+(candidate.z-a.z)**2;if(d>32*32||d>=distance)continue;const e=portalExit(candidate);if(e){f=candidate;exit=e;distance=d;}
  }
 }
 if(!exit){f=buildArrivalPortal(a.x,a.z,a.source?.axis||0);exit=f&&portalExit(f);}
 if(!exit){
  // Preserve builds rather than excavating edited land. Return to the intact source.
  const previous=a.previous;portalState.arrival=null;spawnPending=false;toast('No unedited landing site nearby. Returning safely.');
  beginGame(previous.seed,previous,previous.mode);portalState.mustLeave=true;return;
 }
 player.pos.set(exit.x,exit.y,exit.z);player.vel.set(0,0,0);player.fallStart=null;
 if(exit.side){player.yaw=f.axis===0?(exit.side>0?Math.PI:0):(exit.side>0?-Math.PI/2:Math.PI/2);player.pitch=0;}
 if(a.source){const pair={};pair[a.from]=a.source;pair[world.dimension]=f;world.portalLinks=(world.portalLinks||[]).filter(p=>portalKey(p[a.from]||{})!==portalKey(a.source));world.portalLinks.push(pair);if(world.portalLinks.length>1024)world.portalLinks.shift();}
 if(!world.spawn)world.spawn=[exit.x,exit.y,exit.z];
 portalState.arrival=null;portalState.time=0;portalState.cooldown=2;portalState.mustLeave=true;spawnPending=false;saveWorld();
}
function switchDimension(next,source=null,mode='portal'){
 if(!DIMENSIONS.includes(next)||next===(world.dimension||'overworld'))return false;
 if(!saveWorld()){toast('Travel cancelled: save the world successfully first');return false;}
 const meta=readMeta();if(!meta)return false;const current=world.dimension||'overworld',states=world.dimensionStates||{};states[current]=captureDimension(meta);
 const saved=states[next]||{},scale=next==='nether'?1/8:8;
 const fixed=d=>d==='end'||d==='groundzero'||d==='outerend'||d==='tesseract';
 const linked=source&&(world.portalLinks||[]).slice().reverse().find(p=>p[current]&&portalKey(p[current])===portalKey(source))?.[next];
 const x=linked?.x??clamp((source?.x??player.pos.x)*scale,-490000,490000),z=linked?.z??clamp((source?.z??player.pos.z)*scale,-490000,490000);
 const state={spawn:null,containers:[],mobs:[],mobChunks:[],items:[],xpOrbs:[],signs:[],tnt:[],pistons:[],plantAges:[],endPortals:[],blasts:[],bombs:[],time:meta.time,days:meta.days,weather:{type:'clear',remaining:600},...saved};
 if(fixed(next)||fixed(current)||mode==='home'){
  // End and Ground Zero travel and going home use fixed destinations instead of scaled portal links;
  // stepping back through a Fission Gate returns you to the gate you left from
  const realmGate=meta.realm?.gate||world.realm?.gate;
  // Dimension switches pass a saved player position to startWorld, so the
  // normal settleRealmSpawn/settleEndSpawn hooks do not run. Put the player
  // directly on the v2 Outer Realm landing terrace and return them beside the
  // realm gate when travelling back to the End.
  const home=next==='overworld'?(mode==='gate'&&saved.p?[saved.p.x,saved.p.y,saved.p.z]:saved.spawn||[saved.p?.x??0.5,saved.p?.y??80,saved.p?.z??0.5]):next==='groundzero'?[.5,60,150.5]:next==='outerend'?[.5,62,57.5]:next==='end'&&current==='outerend'&&mode==='realm'&&realmGate?[realmGate.x+.5,realmGate.y+1.001,realmGate.z+3.5]:next==='tesseract'?[.5,61,.5]:[100.5,49,.5];
  const merged={...meta,...state,p:{...meta.p,x:home[0],y:home[1],z:home[2]},dimension:next,dimensions:states,pendingItems:meta.pendingItems};
  beginGame(meta.seed,merged,meta.mode);portalState.arrival=null;portalState.cooldown=3;portalState.time=0;portalState.mustLeave=true;spawnPending=true;if(next==='overworld'&&mode!=='gate')respawnPending=true;world.keepArrival=mode==='gate';return true;
 }
 const merged={...meta,...state,p:{...meta.p,x,y:linked?.y?linked.y+1:70,z},dimension:next,dimensions:states,pendingItems:meta.pendingItems};
 beginGame(meta.seed,merged,meta.mode);portalState.arrival={source,from:current,linked,x,z,previous:meta};portalState.cooldown=2;portalState.time=0;spawnPending=true;return true;
}
function settleNetherSpawn(){
 const x=Math.floor(player.pos.x),z=Math.floor(player.pos.z);let y=48;
 for(let yy=33;yy<90;yy++)if(world.getBlock(x,yy,z)===0&&world.getBlock(x,yy+1,z)===0&&BLOCKS[world.getBlock(x,yy-1,z)]?.solid){y=yy;break;}
 player.pos.y=y;player.vel.set(0,0,0);spawnPending=false;
}
function tickPortals(dt){
 portalState.cooldown=Math.max(0,portalState.cooldown-dt);
 const p=player.pos,last=portalState.lastPos;portalState.lastPos={x:p.x,y:p.y,z:p.z};let f=null;if(world.dimension==='end'||world.dimension==='groundzero'||world.dimension==='outerend'||world.dimension==='tesseract')return;
 const at=(x,y,z)=>{if(world.getBlock(x,y,z)!==B.portal)return null;const frame=findPortal(x,y,z);if(!frame)invalidatePortal(x,y,z);return frame;};
 for(const dy of [.1,1]){f=at(Math.floor(p.x),Math.floor(p.y+dy),Math.floor(p.z));if(f)break;}
 // Creative flight may cross an entire portal voxel between rendered frames.
 if(!f&&player.mode==='creative'&&last){const distance=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z);if(distance>.05&&distance<8){const steps=Math.ceil(distance/.25);for(let i=1;i<=steps&&!f;i++){const t=i/steps;for(const dy of [.1,1]){f=at(Math.floor(last.x+(p.x-last.x)*t),Math.floor(last.y+(p.y-last.y)*t+dy),Math.floor(last.z+(p.z-last.z)*t));if(f)break;}}}}
 if(!f){portalState.time=0;portalState.mustLeave=false;return;}
 if(portalState.mustLeave||portalState.cooldown>0||gameState!=='playing')return;
 portalState.time+=dt;if(portalState.time>=.1&&portalState.time-dt<.1)toast('Entering '+(world.dimension==='nether'?'Overworld':'Nether')+'…');
 if(portalState.time>=(player.mode==='creative'?.05:2))if(!switchDimension(world.dimension==='nether'?'overworld':'nether',f)){portalState.time=0;portalState.cooldown=2;portalState.mustLeave=true;}
}
let fireballGeometry=new THREE.BoxGeometry(.3,.3,.3),fireballMaterial;
function spawnFireball(x,y,z,vx,vy,vz){const e=spawnArrow(x,y,z,vx,vy,vz,'fireball');if(!e)return null;if(!fireballMaterial){const t=new THREE.CanvasTexture(TILE_CANVAS.lava_still);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;fireballMaterial=new THREE.MeshBasicMaterial({map:t});}e.mesh.geometry=fireballGeometry;e.mesh.material=fireballMaterial;return e;}
function buildNetherTextures(){
 makeTile('netherrack',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x*7+y*3)%11<3?[91,43,37]:[128,64,49],R,28));});
 makeTile('soul_sand',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x*5+y*7)%19<3?[68,57,45]:[115,91,68],R,24));});
 makeTile('nether_quartz_ore',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x*5+y*3)%17<4?[229,217,191]:[122,60,47],R,28));});
 makeTile('portal',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=Math.sin(x*.7+Math.sin(y*.7)*2)*30;P(x,y,vary([108+v,48+v*.3,163+v],R,16));}});
 makeTile('item_nether_quartz',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([224,214,192],R,32),Math.abs(x-8)*.8+Math.abs(y-8)<6?255:0);});
 CREATIVE_TABS[1].items.push(B.netherrack,B.soul_sand,B.nether_quartz_ore);CREATIVE_TABS[3].items.push(B.nether_quartz);
}
/* =========================================================================
   38. MESH WORKERS & GRAPHICS — send padded volumes (not live chunks),
       transfer typed geometry arrays back, reject results after revisions or
       dimension changes, and retain the tested synchronous fallback.
   ========================================================================= */
let meshWorkers=[],meshJobSerial=0,meshWorkerError='',meshWorkerPrefixPromise=null,meshWorkerStartToken=0;
function getMeshWorkerPrefix(){
 if(!meshWorkerPrefixPromise){
  const sourceURL=new URL('js/01-world-core.js',document.baseURI);
  meshWorkerPrefixPromise=fetch(sourceURL).then(r=>{if(!r.ok)throw new Error('Could not load mesher source ('+r.status+')');return r.text();}).then(source=>{
   const start=source.indexOf('const PADW ='),end=source.indexOf('let meshStats =');
   if(start<0||end<=start)throw new Error('Mesher source markers were not found in js/01-world-core.js');
   const prefix=source.slice(start,end);
   if(!prefix.includes('function buildBlockTables'))throw new Error('Mesher worker source is missing buildBlockTables');
   return prefix;
  }).catch(error=>{meshWorkerPrefixPromise=null;throw error;});
 }
 return meshWorkerPrefixPromise;
}
function meshChunk(ch){
 if(!CONFIG.meshingWorkers||!meshWorkers.length){meshChunkSync(ch);return true;}
 const worker=meshWorkers.find(w=>!w.job);if(!worker||ch.meshPending)return false;
 if(!ch.biomes){ch.biomes=new Uint8Array(256);for(let z=0;z<16;z++)for(let x=0;x<16;x++)ch.biomes[x+z*16]=gen.biomeAt(ch.cx*16+x,ch.cz*16+z);}
 fillVolume(ch);const volume=vol.slice(),emitters=[];
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const c=world.get(ch.cx+dx,ch.cz+dz);if(!c?.data||!c.emitters.size)continue;const a=[];for(const li of c.emitters)a.push(li,c.data[li]);emitters.push([dx,dz,a]);}
 const job={id:++meshJobSerial,cx:ch.cx,cz:ch.cz,rev:ch.rev||0,epoch:world.meshEpoch||0};worker.job={...job,ch};ch.meshPending=true;ch.dirty=false;
 worker.worker.postMessage({...job,volume,emitters,biomes:ch.biomes,plantAges:ch.plantAges||{},smoothLighting:CONFIG.smoothLighting,greedyMesh:CONFIG.greedyMesh!==false&&!CONFIG.mipmaps},[volume.buffer]);return true;
}
function workerGeometry(data){
 if(!data.pos.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(data.pos,3));g.setAttribute('uv',new THREE.BufferAttribute(data.uv,2));if(data.rep)g.setAttribute('aRep',new THREE.BufferAttribute(data.rep,2));g.setAttribute('aLight',new THREE.BufferAttribute(data.lt,3));g.setAttribute('aTint',new THREE.BufferAttribute(data.tint,3));g.setIndex(new THREE.BufferAttribute(data.pos.length/3>65535?data.idx:Uint16Array.from(data.idx),1));return g;
}
function stopMeshingWorkers(){meshWorkerStartToken++;for(const w of meshWorkers){w.worker.terminate();if(w.job){w.job.ch.meshPending=false;w.job.ch.dirty=true;}}meshWorkers=[];}
async function startMeshingWorkers(){
 stopMeshingWorkers();meshWorkerError='';if(!CONFIG.meshingWorkers)return;
 const startToken=meshWorkerStartToken;
 try{
  // The old monolithic page read this prefix from its inline script. In the
  // modular layout that script is external, so load the exact mesher section
  // from the world-core module instead of reading empty HTMLScriptElement text.
  const prefix=await getMeshWorkerPrefix();
  if(startToken!==meshWorkerStartToken||!CONFIG.meshingWorkers)return;
  let body=meshChunkSync.toString();body=body.slice(body.indexOf('{')+1,body.indexOf('  ch.solidGeo ='));
  body=body.replace('fillVolume(ch); computeLight(ch);','vol.set(job.volume);fillWorkerMasks();computeLight(ch);');
  const declarations=`const CS=16,CH=128,FACING_FACE=[4,1,5,0],B=${JSON.stringify(B)},BLOCKS=${JSON.stringify(BLOCKS)},BLOCK_COUNT=${BLOCK_COUNT},TEX=${JSON.stringify(TEX)},CONFIG={smoothLighting:true},WHITE_TINT=[1,1,1],BIOME_TINT=${JSON.stringify(BIOME_TINT)},FULL_SHAPE=[[0,0,0,1,1,1]],SHAPE_CACHE=[],SHAPE_DIR=[[0,1],[-1,0],[0,-1],[1,0]],CONNECT_CACHE={fence:[],pane:[]};let currentTint=WHITE_TINT,currentTintAll=false;const LEAVES=new Set(${JSON.stringify([...LEAVES])});const clamp=${clamp.toString()},lerp=${lerp.toString()};let job,neighbors;const world={get(cx,cz){return neighbors.get((cx-job.cx)+','+(cz-job.cz));},getBlock(x,y,z){if(y<0)return B.bedrock;if(y>=128)return 0;x-=job.cx*16;z-=job.cz*16;if(x<-4||x>=20||z<-4||z>=20)return -1;return vol[vi(x,y,z)];}};`;
  const extra=[rotateShape,buildShapeCache,shapeBoxes,pushShape,liquidCorners].map(f=>f.toString()).join('\n');
  const code=declarations+prefix+extra+`
   const _liquidCorners=new Float32Array(4);
   function fillWorkerMasks(){for(let i=0;i<VOL;i++){opq[i]=T_OPAQUE[vol[i]];aoq[i]=T_AO[vol[i]];}for(let y=0;y<VY;y++)for(let k=0;k<VX;k++){opq[k+y*VXZ]=1;opq[k+(VX-1)*VX+y*VXZ]=1;opq[k*VX+y*VXZ]=1;opq[k*VX+VX-1+y*VXZ]=1;}for(let k=0;k<VXZ;k++)opq[k]=1;}
   function outputBuffer(b){return {pos:b.pos.slice(0,b.v*3),uv:b.uv.slice(0,b.v*2),rep:b.rep.slice(0,b.v*2),lt:b.lt.slice(0,b.v*3),tint:b.tint.slice(0,b.v*3),idx:b.idx.slice(0,b.i)};}
   buildShapeCache();buildBlockTables();
   onmessage=e=>{job=e.data;CONFIG.smoothLighting=job.smoothLighting;CONFIG.greedyMesh=job.greedyMesh;neighbors=new Map();for(const [dx,dz,a] of job.emitters){const c={emitters:new Set(),data:[]};for(let i=0;i<a.length;i+=2){c.emitters.add(a[i]);c.data[a[i]]=a[i+1];}neighbors.set(dx+','+dz,c);}const ch={cx:job.cx,cz:job.cz,biomes:job.biomes,plantAges:job.plantAges};
   ${body}
   const solid=outputBuffer(bufSolid),water=outputBuffer(bufWater),cut=outputBuffer(bufCut),out={id:job.id,solid,water,cut,minY,maxY,blockLight:ch.blockLight,ms:performance.now()-t0};const transfers=[ch.blockLight.buffer];for(const a of [solid,water,cut])for(const key in a)transfers.push(a[key].buffer);postMessage(out,transfers);};`;
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  for(let i=0;i<Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-3));i++){
   const record={worker:new Worker(url),job:null};record.worker.onmessage=e=>{
    if(!meshWorkers.includes(record))return;const task=record.job;record.job=null;if(!task)return;const ch=task.ch;ch.meshPending=false;
    if(world.get(ch.cx,ch.cz)!==ch||task.epoch!==(world.meshEpoch||0))return;
    // a block changed while this was meshing: still show it (it is newer than what's on screen) and mesh again.
    // Dropping it starved chunks that change every tick, e.g. near the fires a nuke leaves, so placed blocks stayed invisible.
    const stale=task.rev!==(ch.rev||0);
    const data=e.data;if(ch.solidGeo)ch.solidGeo.dispose();if(ch.waterGeo)ch.waterGeo.dispose();if(ch.cutGeo)ch.cutGeo.dispose();ch.solidGeo=workerGeometry(data.solid);ch.waterGeo=workerGeometry(data.water);ch.cutGeo=workerGeometry(data.cut);ch.blockLight=data.blockLight;
    const radius=Math.sqrt(128+((data.maxY-data.minY+1)/2)**2),cy=(data.minY+data.maxY+1)/2;for(const g of [ch.solidGeo,ch.waterGeo,ch.cutGeo])if(g)g.boundingSphere=new THREE.Sphere(new THREE.Vector3(8,cy,8),radius);
    attachMeshes(ch);ch.meshed=true;ch.urgent=stale;ch.dirty=stale;meshStats.last=data.ms;meshStats.avg=meshStats.avg*.95+data.ms*.05;
   };record.worker.onerror=e=>{if(!meshWorkers.includes(record))return;meshWorkerError=e.message;stopMeshingWorkers();toast('Mesh worker unavailable; using the synchronous mesher');};meshWorkers.push(record);
  }
  URL.revokeObjectURL(url);
 }catch(e){if(startToken!==meshWorkerStartToken)return;meshWorkerError=String(e);stopMeshingWorkers();}
}
function applyGraphicsSettings(){
 const leaves=[...LEAVES,B.dark_leaves,B.jungle_leaves,B.acacia_leaves];
 for(const id of leaves){const b=BLOCKS[id];if(!b)continue;b.opaque=!CONFIG.fancyLeaves;const name=b.tex.all,c=TILE_CANVAS[name],tile=TEX[name];atlasCtx.clearRect((tile&15)*16,(tile>>4)*16,16,16);atlasCtx.drawImage(c,(tile&15)*16,(tile>>4)*16);
  if(!CONFIG.fancyLeaves){const image=atlasCtx.getImageData((tile&15)*16,(tile>>4)*16,16,16);for(let i=0;i<image.data.length;i+=4)if(image.data[i+3]<128){image.data[i]=56;image.data[i+1]=102;image.data[i+2]=43;image.data[i+3]=255;}atlasCtx.putImageData(image,(tile&15)*16,(tile>>4)*16);}
 }
 buildBlockTables();atlasTex.generateMipmaps=!!CONFIG.mipmaps;atlasTex.minFilter=CONFIG.mipmaps?THREE.NearestMipmapLinearFilter:THREE.NearestFilter;atlasTex.needsUpdate=true;
 for(const c of world.chunks.values()){c.dirty=true;c.rev=(c.rev||0)+1;}
 startMeshingWorkers();saveSettings();
}
/* =========================================================================
   39. EXPANSION II / FOUNDATIONS — validated save interchange and recovery.
   ========================================================================= */
const worldStats={broken:0,placed:0,kills:0,crafted:0,trades:0,fished:0,distance:0,seconds:0};let riding=null;
function exportWorld(){
 saveWorld();const chunks={},base=slotBase(),canon=k=>'bc.'+k.slice(base.length);for(const key of store.keys())if(isSlotChunkKey(key))chunks[canon(key)]=store.get(key);
 for(const [key,edits] of world.edits){const cx=Math.floor(key/65536)-32768,cz=key%65536-32768;let raw='';for(const [index,id] of edits)raw+=index.toString(36)+'.'+id.toString(36)+',';chunks[canon(chunkPrefix()+cx+','+cz)]=raw;}
 return {format:'Minercraft',version:1,meta:world.saveSnapshot||readMeta(),chunks};
}
function validateWorldFile(data){
 if(!data||data.format!=='Minercraft'||data.version!==1||!data.meta||!data.chunks||Array.isArray(data.chunks))throw Error('Not a Minercraft world export');
 const m=data.meta;if(!Number.isInteger(m.v)||m.v<1||m.v>22||!Number.isFinite(m.seed)||!m.p||!['x','y','z'].every(k=>Number.isFinite(m.p[k])))throw Error('Invalid world metadata');
 if(Math.abs(m.p.x)>500000||Math.abs(m.p.z)>500000||m.p.y<-32||m.p.y>160)throw Error('Player coordinates are outside the supported world');
 if(!Array.isArray(m.inv)||m.inv.length>36)throw Error('Invalid inventory');
 const stack=s=>{if(!s)return;if(!Array.isArray(s)||!itemDef(s[0])||s[0]===0||!Number.isInteger(s[1])||s[1]<1||s[1]>maxStack(s[0])||s[2]!==null&&s[2]!==undefined&&(!Number.isFinite(s[2])||s[2]<1))throw Error('Invalid saved item stack');};
 if(!['survival','creative','spectator'].includes(m.mode))throw Error('Invalid game mode');
 if(!Number.isFinite(m.p.xp||0)||m.p.xp<0||m.p.xp>10000000)throw Error('Invalid experience');
 if(m.offhand)stack(m.offhand);
 if(m.pendingItems!==undefined&&(!Array.isArray(m.pendingItems)||m.pendingItems.length>14))throw Error('Invalid pending inventory');
 if(m.portalLinks!==undefined){
  if(!Array.isArray(m.portalLinks)||m.portalLinks.length>1024)throw Error('Invalid portal links');
  for(const pair of m.portalLinks)for(const [dim,f] of Object.entries(pair||{}))if(!['overworld','nether'].includes(dim)||!f||![f.x,f.y,f.z].every(Number.isInteger)||Math.abs(f.x)>500000||Math.abs(f.z)>500000||f.y<1||f.y>CH-5||![0,1].includes(f.axis))throw Error('Invalid portal destination');
 }
 if(m.plantAges!==undefined&&(!Array.isArray(m.plantAges)||m.plantAges.some(e=>!Array.isArray(e)||!/^[-0-9]+,[-0-9]+,[-0-9]+$/.test(e[0])||!Number.isInteger(e[1])||e[1]<0||e[1]>3)))throw Error('Invalid growth data');
 if(m.effects&&Object.keys(m.effects).some(k=>!/^[a-z_]{2,24}$/.test(k)||!Number.isFinite(m.effects[k])||m.effects[k]<0||m.effects[k]>100000))throw Error('Invalid status effects');
 for(const state of Object.values(m.dimensions||{})){if(state.p&&!['x','y','z'].every(k=>Number.isFinite(state.p[k])))throw Error('Invalid dimension coordinates');for(const entry of state.containers||[]){if(!Array.isArray(entry?.[1]?.s)||entry[1].s.length>(entry[1].t==='grave'?41:27))throw Error('Invalid dimension container');entry[1].s.forEach(stack);}}
 (m.pendingItems||[]).forEach(stack);m.inv.forEach(stack);(m.armor||[]).forEach(stack);for(const entry of m.containers||[]){if(!Array.isArray(entry)||!entry[1]||!Array.isArray(entry[1].s))throw Error('Invalid container');entry[1].s.forEach(stack);}
 const entries=Object.entries(data.chunks);if(entries.length>4096)throw Error('Too many chunks in the import');
 for(const [key,value] of entries){if(!/^bc\.(?:n\.|e\.|g\.)?c\.-?\d+,-?\d+$/.test(key)||typeof value!=='string'||value.length>500000)throw Error('Invalid chunk entry');for(const part of value.split(',')){if(!part)continue;if(!/^[0-9a-z]+\.[0-9a-z]+$/.test(part))throw Error('Invalid block edit');const [a,b]=part.split('.').map(v=>parseInt(v,36));if(a<0||a>=32768||b<0||b>=BLOCK_ID_LIMIT||!BLOCKS[b])throw Error('Invalid block edit index or ID');}}
 return data;
}
function importWorld(data){
 validateWorldFile(data);const local=k=>slotBase()+k.slice(3),before=store.get(saveKey())?exportWorld():{chunks:{}},keys=Object.keys(before.chunks).map(local),rawBefore=new Map(),written=new Set();
 for(const key of store.keys())if(key===saveKey()||isSlotChunkKey(key))rawBefore.set(key,store.get(key));
 try{
  const incoming=new Set();for(const [key,value] of Object.entries(data.chunks)){const k=local(key);incoming.add(k);if(!store.set(k,value))throw Error('Browser storage is full');written.add(k);}
  if(!store.set(saveKey(),JSON.stringify(data.meta)))throw Error('Could not write world metadata');written.add(saveKey());
  for(const key of keys)if(!incoming.has(key))store.del(key);
 }catch(error){
  // Restore only successfully overwritten keys. Never delete untouched saves
  // when the first write is rejected (e.g. blocked storage or exhausted quota).
  for(const key of written)store.del(key);
  for(const key of written)if(rawBefore.has(key))store.set(key,rawBefore.get(key));
  throw error;
 }
 const meta=migrateMeta(data.meta);world.edits.clear();world.dirtyEdits.clear();world.seed=NaN;beginGame(meta.seed,meta,meta.mode);return true;
}
function downloadWorld(){const data=exportWorld();if(!data.meta){toast('Create a world first');return;}const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Minercraft-'+world.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const importInput=el('input',null,{display:'none'},document.body);importInput.type='file';importInput.accept='.json,application/json';
importInput.onchange=async()=>{const f=importInput.files[0];if(!f){importAsNew=false;return;}const prevSlot=worldSlot;try{if(f.size>16*1024*1024)throw Error('World file exceeds 16 MB');const data=JSON.parse(await f.text());if(importAsNew){validateWorldFile(data);worldSlot=newSlotId();}importWorld(data);toast('World imported');}catch(error){if(importAsNew)worldSlot=prevSlot;toast(error.message);}importAsNew=false;importInput.value='';};
importInput.addEventListener('cancel',()=>{importAsNew=false;});
$('bExport').onclick=downloadWorld;$('bImport').onclick=()=>importInput.click();
$('bBackup').onclick=()=>toast(store.set(slotBase()+'backup',JSON.stringify(exportWorld()))?'Backup created':'Storage is full; export a file instead');
$('bRestore').onclick=()=>{try{const raw=store.get(slotBase()+'backup');if(!raw)throw Error('No backup exists');importWorld(JSON.parse(raw));toast('Backup restored');}catch(error){toast(error.message);}};
$('bJournal').onclick=()=>{journalTab=0;openGui('journal');};
/* =========================================================================
   40. LIVING WORLD — archived passive entities, animal resources, pets,
       horses, villagers, guardians, slimes, spawn eggs and fishing.
   ========================================================================= */
Object.assign(MOB_DEFS,{
 wolf:{hp:12,w:.32,h:.9,speed:2.4,color:[168,166,146],food:'bone',loot:[]},
 cat:{hp:10,w:.25,h:.65,speed:2.5,color:[199,139,69],food:'raw_fish',loot:[]},
 horse:{hp:24,w:.62,h:1.65,speed:1.7,color:[146,104,69],food:'wheat',loot:[['leather',2]]},
 villager:{hp:20,w:.3,h:1.8,speed:1.1,color:[164,125,86],food:'wheat',loot:[]},
 guardian:{hp:80,w:.55,h:1.8,speed:1.5,color:[164,175,152],food:null,loot:[['iron_ingot',3]]},
 slime:{hp:16,w:.5,h:1,speed:1.7,color:[113,171,82],hostile:true,loot:[['slime_ball',2]]}
});MOB_DEFS.sheep.loot.push(['raw_mutton',1]);MOB_DEFS.pig.food='carrot';
const SPAWN_EGGS=['pig','cow','sheep','chicken','zombie','skeleton','spider','creeper','ember_kite','wolf','cat','horse','villager','guardian','slime','ghoul','marauder','sentry','drone','juggernaut'];
SPAWN_EGGS.forEach((kind,i)=>defItem(400+i,'spawn_'+kind,{label:'Spawn '+kind.replaceAll('_',' '),icon:'egg',spawn:kind}));
const dormantMobs=[];
function activateDormant(){if(entityClock.tick%20!==0)return;for(let i=dormantMobs.length-1;i>=0&&entities.length<ENTITY_LIMIT;i--){const m=dormantMobs[i];if(Math.abs(m.x-player.pos.x)<48&&Math.abs(m.z-player.pos.z)<48&&world.getBlock(Math.floor(m.x),Math.floor(m.y),Math.floor(m.z))>=0){dormantMobs.splice(i,1);if(MOB_DEFS[m.kind]?.aquatic&&!m.persistent&&!aquaSpotOk(m.x,m.y,m.z))continue;spawnMob(m.kind,m.x,m.y,m.z,m);}}}   // stranded ocean life from older saves is dropped
function shearSheep(e,a=localActor()){if(e.kind!=='sheep'||e.shorn>0||e.baby>0)return false;e.shorn=180;e.persistent=true;spawnItem(B.wool,1+((Math.random()*3)|0),e.pos.x,e.pos.y+.5,e.pos.z);a.wear();sfx.blockBreak(B.wool);return true;}
function tamePet(e,a=localActor()){const wanted=e.kind==='wolf'?B.bone:e.kind==='cat'?B.raw_fish:0;if(!wanted||a.held!==wanted)return false;a.consume();if(Math.random()<.5){e.tamed=true;e.owner=a.name;e.persistent=true;e.hp=MOB_DEFS[e.kind].hp;a.toast(e.kind+' is now your companion');}else a.toast('Your '+e.kind+' is curious. Try again.');return true;}
function tickAnimalSpecial(e,dt){
 if(e.kind==="sheep"){e.shorn=Math.max(0,(e.shorn||0)-dt);if(e.model.nodes.wool)e.model.nodes.wool.visible=!(e.shorn>0);}
 if(e.kind==='chicken'&&!e.baby){e.eggT=(e.eggT??(300+Math.random()*300))-dt;if(e.eggT<=0){spawnItem(B.egg,1,e.pos.x,e.pos.y+.2,e.pos.z);e.eggT=300+Math.random()*300;}}
 if(e.kind==='villager'){e.restock=(e.restock||0)+dt;if(e.restock>180){e.restock=0;e.stock=null;}}
}
function petAndGuardianAI(e,dt,speed){
 if(e.tamed&&['wolf','cat'].includes(e.kind)){if(e.sitting)return 0;const op=ownerPos(e);if(!op)return speed*.3;const dist=e.pos.distanceToSquared(op);if(dist>9){speed=navYaw(e,op.x,op.y,op.z)?MOB_DEFS[e.kind].speed*1.3:0;}else speed=0;}
 if(e.kind==='guardian'||e.kind==='wolf'&&e.tamed){const r=e.kind==='guardian'?(e.guardR||10):10;let target=null,dist=r*r;for(const m of entities)if(!m.dead&&MOB_DEFS[m.kind].hostile){const d=e.pos.distanceToSquared(m.pos);if(d<dist){dist=d;target=m;}}if(target){speed=navYaw(e,target.pos.x,target.pos.y,target.pos.z)?2:0;e.defendT=Math.max(0,(e.defendT||0)-dt);if(dist<4&&e.defendT<=0){e.yaw=Math.atan2(target.pos.x-e.pos.x,target.pos.z-e.pos.z);hurtMob(target,e.kind==='guardian'?7:3);e.defendT=1;}}}
 return speed;
}
function tickRiding(e,dt){
 if(keys.has('ShiftLeft')||keys.has('ShiftRight')||e.dead){riding=null;player.pos.set(e.pos.x+1.5,e.pos.y,e.pos.z);player.vel.set(0,0,0);return;}
 const f=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0),s=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);e.yaw=player.yaw;e.vel.x=(-Math.sin(e.yaw)*f+Math.cos(e.yaw)*s)*7;e.vel.z=(-Math.cos(e.yaw)*f-Math.sin(e.yaw)*s)*7;if(keys.has('Space')&&e.onGround)e.vel.y=10;mobPhysics(e,dt);player.pos.set(e.pos.x,e.pos.y+(RIDE_SEAT[e.kind]??RIDE_SEAT.horse),e.pos.z);player.vel.set(0,0,0);player.fallStart=null;
}
// Guardians stand outdoors: the nearest column in this chunk open to the sky, standing on
// solid ground (not a roof, leaves or water), searched outward from the house.
function outdoorSpot(c,bx,bz){
 const d=c.data,at=(x,y,z)=>d[x+(z<<4)+(y<<8)];
 for(let r=2;r<16;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const x=bx+dx,z=bz+dz;if(x<0||x>15||z<0||z>15)continue;
  let y=CH-1;while(y>0&&at(x,y,z)===0)y--;const g=BLOCKS[at(x,y,z)];
  if(g&&g.solid&&g.opaque&&!g.fluid&&!LEAVES.has(at(x,y,z))&&![B.planks,B.spruce_planks,B.acacia_planks,B.smooth_sandstone,B.cut_sandstone,B.cobblestone_slab,B.log,B.spruce_log,B.acacia_log].includes(at(x,y,z))&&!BLOCKS[at(x,y,z)].name.includes('stairs')&&y<CH-3)return [x,y+1,z];}
 return null;
}
function seedVillageMobs(c){
 if(world.dimension!=='overworld'||world.genVersion<2)return;const key='village:'+c.cx+','+c.cz;if(mobChunks.has(key))return;
 for(let i=0;i<c.data.length;i++)if(c.data[i]>=B.bed&&c.data[i]<B.bed+4){mobChunks.add(key);const x=c.cx*16+(i&15)+.5,y=i>>8,z=c.cz*16+((i>>4)&15)+.5;
  const m={kind:'villager',x,y,z,hp:20,persistent:true};if(entities.length<ENTITY_LIMIT&&gameState==='playing')spawnMob(m.kind,x,y,z,m);else dormantMobs.push(m);
  if((c.cx+c.cz)%2===0){const o=outdoorSpot(c,i&15,(i>>4)&15);if(o)dormantMobs.push({kind:'guardian',x:c.cx*16+o[0]+.5,y:o[1],z:c.cz*16+o[2]+.5,hp:80,persistent:true});}break;
 }
}
const TRADE_OFFERS=[['wheat',20,'emerald',1],['coal',16,'emerald',1],['emerald',1,'bread',6],['emerald',3,'iron_pickaxe',1],['leather',8,'emerald',1],['emerald',5,'book',1],['emerald',4,'raw_uranium',3]];   // the last one lets older worlds (no uranium ore) reach the enrichment chain
function inventoryCount(id){let count=0;for(const s of inv.slots)if(s?.id===id)count+=s.count;return count;}
function consumeInventory(id,count){if(inventoryCount(id)<count)return false;for(let i=0;i<36&&count>0;i++){const s=inv.slots[i];if(s?.id!==id)continue;const n=Math.min(count,s.count);s.count-=n;count-=n;if(!s.count)inv.slots[i]=null;}return true;}
function trade(e,index){const offer=TRADE_OFFERS[index];if(!e||e.dead||!offer)return false;if(!e.stock)e.stock=TRADE_OFFERS.map(()=>16);if(e.stock[index]<=0||inventoryCount(B[offer[0]])<offer[1]||!inventoryRoomFor(B[offer[2]]))return false;consumeInventory(B[offer[0]],offer[1]);const left=inv.add(B[offer[2]],offer[3]);if(left)spawnItem(B[offer[2]],left,player.pos.x,player.pos.y+1,player.pos.z);e.stock[index]--;worldStats.trades++;spawnXP(2,e.pos.x,e.pos.y+1,e.pos.z);onInventoryChange();return true;}
function buildTradeGui(panel,e){label(panel,10,8,'Villager Exchange');TRADE_OFFERS.forEach((r,i)=>{const b=el('button','btn',{position:'absolute',left:g(10),top:g(27+i*22),width:g(188),fontSize:g(10)},panel,r[1]+' '+itemLabel(B[r[0]])+' → '+r[3]+' '+itemLabel(B[r[2]]));b.onclick=()=>{if(!trade(e,i))toast('Missing items, room, or stock');else buildGui();};});}
const fishing={bobber:null,wait:0,bite:0},bobberGeo=new THREE.BoxGeometry(.15,.15,.15);let bobberMat,eggMat;
function castFishing(){
 if(fishing.bobber){if(fishing.bite>0){const loot=Math.random()<.9?B.raw_fish:Math.random()<.5?B.saddle:B.book;if(inv.add(loot,1))spawnItem(loot,1,player.pos.x,player.pos.y+1,player.pos.z);worldStats.fished++;awardAdvancement('Patient Angler',B.fishing_rod);}scene.remove(fishing.bobber.mesh);fishing.bobber=null;wearHeld();return true;}
 if(!bobberMat)bobberMat=new THREE.MeshBasicMaterial({color:0xb54128});camera.getWorldDirection(_rd);const mesh=new THREE.Mesh(bobberGeo,bobberMat);scene.add(mesh);fishing.bobber={pos:camera.position.clone(),vel:_rd.clone().multiplyScalar(12),mesh,water:false};fishing.wait=8+Math.random()*12;fishing.bite=0;sfx.splash();return true;
}
function tickFishing(dt){const e=fishing.bobber;if(!e)return;if(e.pos.distanceToSquared(player.pos)>32*32||inv.heldId()!==B.fishing_rod){scene.remove(e.mesh);fishing.bobber=null;return;}
 const id=world.getBlock(Math.floor(e.pos.x),Math.floor(e.pos.y),Math.floor(e.pos.z));if(BLOCKS[id]?.fluid==='water'){e.water=true;e.pos.y=Math.floor(e.pos.y)+.88;fishing.wait-=dt;if(fishing.wait<=0&&fishing.bite===0){fishing.bite=2;sfx.splash();toast('The bobber splashed — reel in!');}if(fishing.bite>0){fishing.bite-=dt;if(fishing.bite<=0){fishing.bite=0;fishing.wait=8+Math.random()*10;}}}
 else if(!e.water){e.vel.y-=16*dt;const pos=e.pos.clone().addScaledVector(e.vel,dt);if(!itemSolid(pos.x,pos.y,pos.z))e.pos.copy(pos);else e.vel.set(0,0,0);}e.mesh.position.copy(e.pos);if(fishing.bite>0)e.mesh.position.y-=.12;
}
function throwEgg(){camera.getWorldDirection(_rd);const e=spawnArrow(camera.position.x, camera.position.y,camera.position.z,_rd.x*14,_rd.y*14+1,_rd.z*14,'egg');if(!e)return false;if(!eggMat){const t=new THREE.CanvasTexture(TILE_CANVAS.item_egg);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;eggMat=new THREE.MeshBasicMaterial({map:t});}e.mesh.geometry=bobberGeo;e.mesh.material=eggMat;if(player.mode==='survival')inv.consumeHeld();sfx.shoot();return true;}
function eggImpact(e){if(Math.random()<.125)spawnMob('chicken',e.pos.x,e.pos.y,e.pos.z,{baby:1200,persistent:true});for(let i=0;i<5;i++)emitParticle(e.pos.x,e.pos.y,e.pos.z,(Math.random()-.5)*2,1,(Math.random()-.5)*2,TEX.item_egg);}
function livingInteract(){
 const id=inv.heldId(),d=ITEMS[id],mob=raycastMob();
 if(d?.spawn&&target){const x=target.x+target.nx+.5,y=target.y+target.ny,z=target.z+target.nz+.5;if(world.getBlock(Math.floor(x),y,Math.floor(z))!==0)return false;const e=spawnMob(d.spawn,x,y,z,{persistent:!MOB_DEFS[d.spawn].hostile});if(!e){toast('Entity limit reached');return true;}if(player.mode==='survival')inv.consumeHeld();return true;}
 if(id===B.egg)return throwEgg();if(id===B.fishing_rod)return castFishing();
 if(id===B.milk_bucket){player.effects={};if(player.mode==='survival'){inv.consumeHeld();if(inv.add(B.bucket,1))spawnItem(B.bucket,1,player.pos.x,player.pos.y+1,player.pos.z);}sfx.burp();return true;}
 return mobUse(localActor(),mob);
}
// Whoever right-clicks a mob is an "actor": the local player, or on the host a guest whose
// 'use' request arrived over the network (section 43, peerActor). Every mob interaction goes
// through it, so guests feed, breed, tame, saddle, ride and barter exactly like the host.
function localActor(){return {name:'',local:true,held:inv.heldId(),mode:player.mode,sneak:player.sneaking,pos:player.pos,
 consume(n=1){if(player.mode==='survival')inv.consumeHeld(n);},
 give(id,n=1,st=null){const l=inv.add(id,n,st);if(l)spawnItem(id,l,player.pos.x,player.pos.y+1,player.pos.z,false,st);},
 wear(){wearHeld();},toast(m){toast(m);},mounted(){return riding;},ride(e){riding=e;}};}
function mountMob(a,mob,msg){
 if(a.mounted())return false;
 if(riding===mob||mob.rider){a.toast('Someone is already riding that');return true;}
 a.ride(mob);a.toast(msg);return true;
}
function mobUse(a,mob){
 if(!mob||mob.dead)return false;const id=a.held,d=ITEMS[id];
 if(mob.kind==='villager'){if(mob.sleeping){a.toast?.('Shh, this villager is asleep.');return true;}if(!a.local)return false;openGui('trade',mob);return true;}
 if(mob.kind==='boat')return mountMob(a,mob,'W/S to row, A/D to turn, Shift to get out');
 if(id===B.shears&&shearSheep(mob,a))return true;
 if(id===B.bucket&&mob.kind==='cow'){a.consume();a.give(B.milk_bucket,1);sfx.pop();return true;}
 if(['wolf','cat'].includes(mob.kind)){
  if(!mob.tamed)return tamePet(mob,a);
  if((mob.owner||'')!==a.name){a.toast('This '+mob.kind+' follows '+(mob.owner||(net.role?'the host':'someone else')));return true;}
  if(d?.food){mob.hp=Math.min(MOB_DEFS[mob.kind].hp,mob.hp+4);a.consume();return true;}
  mob.sitting=!mob.sitting;a.toast(mob.kind+(mob.sitting?' is sitting':' is following'));return true;
 }
 if(mob.kind==='horse'){
  if(!mob.tamed){mob.tameCount=(mob.tameCount||0)+1;if(mob.tameCount>=3){mob.tamed=true;mob.persistent=true;a.toast('Horse tamed. Equip a saddle.');}else a.toast('The horse is getting used to you');return true;}
  if(id===B.saddle&&!mob.saddled){mob.saddled=true;a.consume();a.toast('Saddle equipped');return true;}
  if(mob.saddled&&mountMob(a,mob,'WASD to ride, Space to jump, Shift to dismount'))return true;
 }
 // Nether: barter with piglins, saddle, breed and ride striders, breed hoglins (section 48)
 if(mob.kind==='piglin'&&id===B.gold_ingot&&!(mob.angryT>0)&&!(mob.admireT>0)){a.consume();mob.admireT=6;mob.barterTo=a.pos;mob.vel.set(0,0,0);sfx.pop();return true;}
 if(mob.kind==='strider'){
  if(id===B.saddle&&!mob.saddled){mob.saddled=true;mob.persistent=true;a.consume();a.toast('Saddle equipped');return true;}
  if(id===B.warped_fungus&&!mob.baby&&!(mob.love>0)&&!(mob.breedCD>0)){mob.love=30;mob.persistent=true;a.consume();sfx.pop();return true;}
  if(mob.saddled&&mountMob(a,mob,'WASD to ride across lava, Shift to get off'))return true;
 }
 if(mob.kind==='hoglin'&&id===B.crimson_fungus&&!mob.baby&&!(mob.love>0)&&!(mob.breedCD>0)){mob.love=30;mob.persistent=true;a.consume();sfx.pop();return true;}
 return feedMob(mob,a);
}
// The host follows a guest's mount from the positions that guest reports ('mnt' messages).
function tickGuestMount(e,dt){
 const q=net.role==='host'?netJoined().find(p=>p.name===e.rider):null;if(!q||q.mount!==e){e.rider=null;e.mntT=null;return;}
 if(e.mntT){const ox=e.pos.x,oz=e.pos.z;e.pos.lerp(e.mntT,.5);e.walk+=Math.hypot(e.pos.x-ox,e.pos.z-oz)*5;if(Number.isFinite(e.mntYaw))e.yaw=e.yaw+wrapAngle(e.mntYaw-e.yaw)*.5;}
 e.vel.set(0,0,0);
}
function buildLivingTextures(){
 const colors={egg:[227,215,180],shears:[183,198,201],fishing_rod:[151,113,63],milk_bucket:[229,228,208],raw_fish:[102,156,155],cooked_fish:[174,124,72],shield:[151,108,61]};
 for(const name in colors)makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let inside=name==='egg'?((x-8)**2/20+(y-8)**2/35<1):name==='raw_fish'||name==='cooked_fish'?Math.abs(x-8)*.6+Math.abs(y-8)<5:name==='fishing_rod'?Math.abs(x-(14-y))<2||x===13&&y>2:name==='shears'?Math.abs(x-y)<2||Math.abs(15-x-y)<2:x>2&&x<13&&y>2&&y<14;P(x,y,vary(colors[name],R,26),inside?255:0);}});
 SMELT[B.raw_mutton]=B.cooked_mutton;SMELT[B.raw_fish]=B.cooked_fish;shaped([' I','I '],{I:[B.iron_ingot]},B.shears);shaped(['  S',' SF','S F'],{S:[B.stick],F:[B.string]},B.fishing_rod);shaped(['LLL','LIL'],{L:[B.leather],I:[B.iron_ingot]},B.saddle);shaped(['PIP','PPP',' P '],{P:PLANKS,I:[B.iron_ingot]},B.shield);
 CREATIVE_TABS[3].items.push(...Array.from({length:10},(_,i)=>375+i),B.glowstone_dust,B.brick,...SPAWN_EGGS.map((_,i)=>400+i));
}
/* =========================================================================
   41. EQUIPMENT & ENGINEERING — shields, wart, pistons, hoppers,
       dispenser retrofits, repair kits, maps and compass.
   ========================================================================= */
world.plantAges=new Map();const pistonSticky=new Set();let automationT=0,automationCursor=0;const compassHud=el('div','sh',{position:'fixed',left:'50%',bottom:g(66),transform:'translateX(-50%)',fontSize:g(10),pointerEvents:'none',display:'none'},document.body);
function blockWithShield(n,cause,source){
 const st=offhand[0];if(!mouse.right||st?.id!==B.shield||!['zombie','spider','slime','arrow','explosion','fire','ember_kite','starwing','piglin','piglin_brute','zombified_piglin','hoglin','wither_skeleton','magma_cube'].includes(cause))return false;
 if(source){const dx=source.x-player.pos.x,dz=source.z-player.pos.z,l=Math.hypot(dx,dz)||1;if((-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz)/l<.15)return false;}
 st.d=(st.d??336)-Math.ceil(n);if(st.d<=0){offhand[0]=null;sfx.toolBreak();}sfx.blockHit(B.planks);onInventoryChange();return true;
}
function growNetherWart(x,y,z){
 if(world.getBlock(x,y-1,z)!==B.soul_sand)return false;const key=posKey(x,y,z),age=world.plantAges.get(key)||0;if(age>=3)return false;world.plantAges.set(key,age+1);const c=world.get(x>>4,z>>4);if(c){if(!c.plantAges)c.plantAges={};c.plantAges[(x&15)+((z&15)<<4)+(y<<8)]=age+1;c.dirty=true;c.urgent=true;c.rev=(c.rev||0)+1;}return true;
}
function pistonMovable(id){return id>0&&BLOCKS[id].hardness>=0&&!BLOCKS[id].container&&id!==B.obsidian&&id!==B.spawner&&!['door','door_open','bed','sign','ladder','wall_torch','portal'].includes(BLOCKS[id].model)&&!(id>=236&&id<=251);}
function updatePiston(x,y,z){
 const id=world.getBlock(x,y,z),b=BLOCKS[id];if(id<236||id>247)return false;const f=b.facing,d=SHAPE_DIR[f],key=posKey(x,y,z),extended=id>=240&&id<244;
 let powered=false;for(const off of FLUID_DIR){if(off[0]===d[0]&&off[2]===d[1]&&off[1]===0)continue;if(powerAt(x+off[0],y+off[1],z+off[2],x,z)>0)powered=true;}
 if(powered&&!extended){let length=0;for(;length<13;length++){const n=world.getBlock(x+d[0]*(length+1),y,z+d[1]*(length+1));if(n===0||BLOCKS[n]?.plant)break;if(!pistonMovable(n))return false;}if(length>12)return false;
  for(let i=1;i<=length+1;i++)if(playerIntersects(x+d[0]*i,y,z+d[1]*i))return false;
  for(let i=length;i>=1;i--){const sx=x+d[0]*i,sz=z+d[1]*i,n=world.getBlock(sx,y,sz);world.setBlock(sx+d[0],y,sz+d[1],n);}
  if(id>=244)pistonSticky.add(key);else pistonSticky.delete(key);world.setBlock(x+d[0],y,z+d[1],248+f);world.setBlock(x,y,z,240+f);sfx.blockPlace(B.stone);return true;
 }
 if(!powered&&extended){world.setBlock(x+d[0],y,z+d[1],0);const sticky=pistonSticky.has(key);world.setBlock(x,y,z,(sticky?244:236)+f);if(sticky){const sx=x+d[0]*2,sz=z+d[1]*2,n=world.getBlock(sx,y,sz);if(pistonMovable(n)&&!playerIntersects(x+d[0],y,z+d[1])){world.setBlock(x+d[0],y,z+d[1],n);world.setBlock(sx,y,sz,0);}}return true;}return false;
}
function breakPistonLink(x,y,z,id){
 if(id>=240&&id<244){const d=SHAPE_DIR[BLOCKS[id].facing],head=world.getBlock(x+d[0],y,z+d[1]);if(head>=248&&head<=251)world.setBlock(x+d[0],y,z+d[1],0);}
 if(id>=248&&id<=251){const f=BLOCKS[id].facing,d=SHAPE_DIR[f],xx=x-d[0],zz=z-d[1],base=world.getBlock(xx,y,zz);if(base>=240&&base<244){world.setBlock(xx,y,zz,0);spawnItem(pistonSticky.has(posKey(xx,y,zz))?B.sticky_piston:B.piston,1,xx+.5,y+.5,zz+.5);}}
}
function slotTransfer(source,target,sourceIndices=null,targetIndices=null,accept=null){
 const src=sourceIndices||source.map((_,i)=>i),dst=targetIndices||target.map((_,i)=>i);
 for(const i of src){const st=source[i];if(!st)continue;for(const j of dst){if(accept&&!accept(st,j))continue;const to=target[j];if(!to){target[j]=makeStack(st.id,1,st);if(--st.count<=0)source[i]=null;return true;}if(stacksMatch(to,st)&&to.count<maxStack(st.id)){to.count++;if(--st.count<=0)source[i]=null;return true;}}}return false;
}
function tickAutomation(dt){
 automationT+=dt;if(automationT<.4)return;automationT=0;compassHud.style.display=(inv.heldId()===B.compass||inv.heldId()===B.grave_compass)&&gameState==='playing'?'block':'none';
 if(inv.heldId()===B.grave_compass){const gr=myGrave();if(!gr)compassHud.textContent='The needle spins: no grave in this dimension';else{const dx=gr.x+.5-player.pos.x,dz=gr.z+.5-player.pos.z,index=(Math.round(Math.atan2(dx,-dz)/(Math.PI/4))+8)%8;compassHud.textContent='Grave: '+['N','NE','E','SE','S','SW','W','NW'][index]+' · '+Math.round(Math.hypot(dx,dz))+' blocks';}}
 else if(inv.heldId()===B.compass&&world.spawn){const dx=world.spawn[0]-player.pos.x,dz=world.spawn[2]-player.pos.z,index=(Math.round(Math.atan2(dx,-dz)/(Math.PI/4))+8)%8;compassHud.textContent='Spawn: '+['N','NE','E','SE','S','SW','W','NW'][index]+' · '+Math.round(Math.hypot(dx,dz))+' blocks';}let processed=0;
 const containers=[...world.containers.values()];for(let checked=0;checked<Math.min(256,containers.length)&&processed<24;checked++){const c=containers[automationCursor++%containers.length];if(c.type!=='hopper'||Math.abs(c.x-player.pos.x)>40||Math.abs(c.z-player.pos.z)>40)continue;processed++;if(adjacentPower(c.x,c.y,c.z)>0)continue;
  const above=world.containers.get(posKey(c.x,c.y+1,c.z));if(above)slotTransfer(above.slots,c.slots,above.type==='furnace'?[2]:above.type==='brewing'?[0,1,2]:above.type==='enrichment'?[2,3]:null);
  for(let i=itemEntities.length-1;i>=0;i--){const e=itemEntities[i];if(Math.abs(e.pos.x-c.x-.5)<.65&&Math.abs(e.pos.z-c.z-.5)<.65&&e.pos.y>c.y+.5&&e.pos.y<c.y+1.8){const source=[makeStack(e.id,e.count,e)];if(slotTransfer(source,c.slots)){e.count--;if(e.count<=0)removeItem(e);}break;}}
  const below=world.containers.get(posKey(c.x,c.y-1,c.z));if(below){if(below.type==='furnace')slotTransfer(c.slots,below.slots,null,[0],st=>SMELT[st.id]!==undefined);else if(below.type==='brewing')slotTransfer(c.slots,below.slots,null,[0,1,2,3,4],(st,j)=>canAccept({kind:j<3?'brew_bottle':j===3?'brew_ingredient':'brew_fuel'},st.id));else if(below.type==='enrichment')slotTransfer(c.slots,below.slots,null,[0,1],(st,j)=>canAccept({kind:j?'enrich_power':'enrich_feed'},st.id));else slotTransfer(c.slots,below.slots);}
 }
 if(guiOpen==='hopper')renderGui();
}
function dispense(c){
 const index=c.slots.findIndex(Boolean);if(index<0)return false;const s=c.slots[index],b=BLOCKS[world.getBlock(c.x,c.y,c.z)],d=SHAPE_DIR[b?.facing||0],x=c.x+.5+d[0]*.7,y=c.y+.55,z=c.z+.5+d[1]*.7;
 if(s.id===B.arrow)spawnArrow(x,y,z,d[0]*22,0,d[1]*22,'player');else if(s.id===B.egg)spawnArrow(x,y,z,d[0]*14,1,d[1]*14,'egg');else{const e=spawnItem(s.id,1,x,y,z,false,s);e.vel.set(d[0]*4,1,d[1]*4);}if(--s.count<=0)c.slots[index]=null;sfx.click();return true;
}
function repairStack(st){
 const d=st&&ITEMS[st.id];if(!d?.durability||(st.d??d.durability)>=d.durability)return false;
 let material=d.material||d.name.split('_')[0],id=({wooden:B.planks,stone:B.cobblestone,iron:B.iron_ingot,golden:B.gold_ingot,diamond:B.diamond,leather:B.leather})[material]||B.iron_ingot;
 const kit=inv.slots.find(s=>s?.id===B.repair_kit);if(!kit||inventoryCount(id)<1||xpLevel(player.xp)[0]<1){toast('Need a repair kit, 1 material and 1 XP level');return false;}
 consumeInventory(id,1);const level=xpLevel(player.xp)[0];player.xp=Math.max(0,player.xp-xpForLevel(level-1));st.d=Math.min(d.durability,(st.d??d.durability)+Math.ceil(d.durability*.25));kit.d=(kit.d??32)-1;if(kit.d<=0)inv.slots[inv.slots.indexOf(kit)]=null;onInventoryChange();return true;
}
function buildRepairGui(panel){label(panel,8,8,'Repair equipment · material + 1 XP level');const candidates=inv.slots.concat(armorSlots,offhand).filter(s=>s&&ITEMS[s.id]?.durability&&(s.d??ITEMS[s.id].durability)<ITEMS[s.id].durability).slice(0,7);candidates.forEach((s,i)=>{const b=el('button','btn',{position:'absolute',left:g(10),top:g(28+i*21),width:g(218)},panel,itemLabel(s.id)+' '+s.d+'/'+ITEMS[s.id].durability);b.onclick=()=>{if(repairStack(s))buildGui();};});}
function buildMapGui(panel){
 label(panel,10,8,world.dimension==='nether'?'Nether Survey':world.dimension==='end'?'End Survey':world.dimension==='outerend'?'Realm Survey':'Explorer Map');const cv=el('canvas',null,{position:'absolute',left:g(14),top:g(27),width:g(160),height:g(160),imageRendering:'pixelated'},panel);cv.width=cv.height=16;const ctx=cv.getContext('2d'),px=Math.floor(player.pos.x),pz=Math.floor(player.pos.z),colors=['#719557','#d3bc7c','#54775b','#d1e0e1','#9eae7c','#416f9e','#2e527d','#4b88a8','#61724b','#477d3a','#a9a050','#ad724d','#3e633b','#90828e','#d1e0e1'];for(let z=0;z<16;z++)for(let x=0;x<16;x++){const wx=px+(x-8)*4,wz=pz+(z-8)*4,b=gen.biomeAt(wx,wz);ctx.fillStyle=world.dimension==='nether'?(gen.BIOME_NAMES.length===5?['#8c4937','#a3202a','#167a72','#5e4a3c','#5a5660'][b]:'#8c4937'):world.dimension==='end'?(gen.heightAt(wx,wz)?'#dcd9a5':'#120a1c'):colors[b]||'#9b987b';ctx.fillRect(x,z,1,1);}ctx.fillStyle='#fff';ctx.fillRect(8,8,1,1);label(panel,10,192,'X '+px+'  Z '+pz+' · white: you');
}
function engineeringInteract(){
 const id=inv.heldId();if(id===B.map){openGui('map');return true;}if(id===B.repair_kit){openGui('repair');return true;}
 if(id===B.nether_wart&&target){const x=target.x+target.nx,y=target.y+target.ny,z=target.z+target.nz;if(world.getBlock(x,y-1,z)===B.soul_sand&&world.getBlock(x,y,z)===0){world.setBlock(x,y,z,B.nether_wart_block);if(player.mode==='survival')inv.consumeHeld();return true;}}
 if(id===B.dispenser_mechanism&&target&&BLOCKS[target.id]?.container==='chest'){const c=getContainer(target.x,target.y,target.z,'chest');if(c.type==='dispenser'){toast('This chest already has a dispenser mechanism');return true;}c.type='dispenser';c.powered=false;wakeRedstone(c.x,c.y,c.z);if(player.mode==='survival')inv.consumeHeld();toast('Chest fitted with a dispenser mechanism');return true;}
 return false;
}
function buildEngineeringTextures(){
 makeTile('piston_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y<3?[158,126,74]:x%4<2?[117,123,122]:[143,144,133],R,20));});
 makeTile('piston_front',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(x<2||y<2||x>13||y>13?[113,118,115]:[166,135,82],R,24));});
 makeTile('sticky_front',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(x<2||y<2||x>13||y>13?[121,123,105]:[126,167,86],R,24));});
 makeTile('nether_wart',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([137,46,47],R,32),y>4&&Math.abs(x-8)<6-(y%5)?255:0);});
 // End textures are built here so the atlas indices are stable before worker setup.
 // end stone: pale and porous, with pits that are lit on the upper-left rim and shadowed inside
 makeTile('end_stone',(P,R)=>{const base=[221,219,168],px=new Array(256);for(let i=0;i<256;i++){const r=R();px[i]=r<.12?[232,230,182]:r<.22?[206,204,152]:vary(base,R,10);}
  for(let n=0;n<13;n++){const cx=R()*16,cy=R()*16,r=.5+R()*1.3;for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){const d=Math.hypot(x,y);if(d>r+.6)continue;const X=(Math.floor(cx)+x+16)&15,Y=(Math.floor(cy)+y+16)&15;
   px[Y*16+X]=d<r-.4?(x+y>0?[176,174,124]:[160,158,112]):(x+y<0?[198,196,144]:[236,234,190]);}}
  for(let i=0;i<256;i++)P(i&15,i>>4,px[i]);});
 makeTile('end_portal',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,R()<.06?[106,183,181]:[17,31,38]);});
 CREATIVE_TABS[2].items.push(B.piston,B.sticky_piston,B.hopper);CREATIVE_TABS[0].items.push(B.end_stone,B.star_glass);CREATIVE_TABS[3].items.push(B.dispenser_mechanism,B.repair_kit,B.map,B.compass);
 shaped(['PPP','CIC','CRC'],{P:PLANKS,C:[B.cobblestone],I:[B.iron_ingot],R:[B.redstone]},B.piston);shapeless([B.piston,B.slime_ball],B.sticky_piston);
 shaped(['I I','ICI',' I '],{I:[B.iron_ingot],C:[B.chest]},B.hopper);shaped(['CCC','CBC','CRC'],{C:[B.cobblestone],B:[B.bow],R:[B.redstone]},B.dispenser_mechanism);
 /* repair kits are no longer craftable (the anvil replaced them); old kits still work */shaped([' I ','IRI',' I '],{I:[B.iron_ingot],R:[B.redstone]},B.compass);shaped(['PPP','PCP','PPP'],{P:[B.paper],C:[B.compass]},B.map);
}
document.addEventListener('keydown',e=>{if(gameState!=='playing'||e.target?.tagName==='INPUT')return;if(e.code==='KeyF'){e.preventDefault();const s=inv.slots[inv.sel];inv.slots[inv.sel]=offhand[0];offhand[0]=s;onInventoryChange();}if(e.code==='KeyJ'){e.preventDefault();journalTab=0;openGui('journal');}if(e.code==='KeyM'){e.preventDefault();if(player.mode==='creative'||inventoryCount(B.map))openGui('map');else toast('You need an Explorer Map (paper around a compass) to open the map');}});
/* =========================================================================
   42. THE END — End Portal Frames (12 in a flat ring around a 3x3 hole) open
       a portal; an original flying boss, the Starwing, guards the island and
       heals from pillar crystals. Defeating it opens an exit portal home.
   ========================================================================= */
const END_RING=[];for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)if(Math.max(Math.abs(dx),Math.abs(dz))===2&&!(Math.abs(dx)===2&&Math.abs(dz)===2))END_RING.push([dx,dz]);
const endPortalGroup=new THREE.Group();scene.add(endPortalGroup);
// End portal / gateway: a layered parallax starfield. Each layer lies at a different depth below the surface
// and is sampled along the view ray, so the stars slide past each other as you move; each has its own colour
// and slow drift, over a deep shifting nebula.
const endPortalMat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime},side:THREE.DoubleSide,
 vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float uTime;varying vec3 vW;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 stars(vec2 p,float dens,vec3 col){vec2 g=floor(p),f=fract(p)-0.5;float r=h(g);if(r<dens)return vec3(0.0);vec2 o=vec2(h(g+3.1),h(g+7.7))-0.5;float d=length(f-o*0.6);
   float tw=0.6+0.4*sin(uTime*(1.0+r*3.0)+r*40.0);return col*(smoothstep(0.3,0.0,d)*1.7+smoothstep(0.08,0.0,d))*tw*(0.6+r);}
  void main(){vec3 V=normalize(vW-cameraPosition);float vy=max(abs(V.y),0.12);vec2 dir=V.xz/vy;vec3 col=vec3(0.006,0.012,0.022);
   // deep nebula
   vec2 np=vW.xz+dir*9.0;float nb=n2(np*0.35+uTime*0.02)*0.6+n2(np*0.9-uTime*0.03)*0.4;col+=mix(vec3(0.03,0.08,0.12),vec3(0.14,0.04,0.2),n2(np*0.2+3.0))*smoothstep(0.35,0.9,nb);
   // star layers, far to near
   for(int i=0;i<6;i++){float fi=float(i),depth=8.0-fi*1.3,sc=2.2+fi*0.9;vec2 p=(vW.xz+dir*depth)*sc+vec2(uTime*0.05*(1.0+fi*0.4),uTime*0.03*(fi-2.5));
    vec3 c=fi<2.0?vec3(0.25,0.55,0.9):fi<4.0?vec3(0.4,0.95,0.85):vec3(0.85,0.55,1.0);col+=stars(p,0.8,c)*(0.5+fi*0.14);}
   // a soft rim glow where the portal meets its frame
   gl_FragColor=vec4(col,1.0);}`});
function endPortalValid(p){
 if(p.exit){for(const [dx,dz] of END_RING)if(world.getBlock(p.x+dx,p.y,p.z+dz)>=0&&world.getBlock(p.x+dx,p.y,p.z+dz)!==B.bedrock)return false;return true;}
 for(const [dx,dz] of END_RING){const id=world.getBlock(p.x+dx,p.y,p.z+dz);if(id<0)return true;if(id!==B.star_glass)return false;}return true;
}
function rebuildEndPortals(){
 while(endPortalGroup.children.length){const m=endPortalGroup.children.pop();m.geometry.dispose();}
 for(const p of world.endPortals||[]){const m=new THREE.Mesh(new THREE.PlaneGeometry(3,3),endPortalMat);m.rotation.x=-Math.PI/2;m.position.set(p.x+.5,p.y+.75,p.z+.5);endPortalGroup.add(m);}
}
function checkEndPortalAt(x,y,z){
 if(world.dimension==='end')return false;
 for(const [dx,dz] of END_RING){const cx=x-dx,cz=z-dz;
  if((world.endPortals||[]).some(p=>p.x===cx&&p.y===y&&p.z===cz))continue;
  if(!END_RING.every(([ax,az])=>world.getBlock(cx+ax,y,cz+az)===B.star_glass))continue;
  let open=true;for(let iz=-1;iz<=1;iz++)for(let ix=-1;ix<=1;ix++){const id=world.getBlock(cx+ix,y,cz+iz);if(id!==0&&!BLOCKS[id]?.plant)open=false;}
  if(!open)continue;
  for(let iz=-1;iz<=1;iz++)for(let ix=-1;ix<=1;ix++)if(world.getBlock(cx+ix,y,cz+iz)!==0)world.setBlock(cx+ix,y,cz+iz,0);
  (world.endPortals=world.endPortals||[]).push({x:cx,y,z:cz});rebuildEndPortals();sfx.explode();toast('The End portal opens. Jump in!');awardAdvancement('The End?',B.eye_of_ender);saveWorld();return true;
 }
 return false;
}
function invalidateEndPortals(x,y,z){
 const before=(world.endPortals||[]).length;if(!before)return;
 world.endPortals=world.endPortals.filter(p=>p.y!==y||Math.abs(p.x-x)>2||Math.abs(p.z-z)>2||endPortalValid(p));
 if(world.endPortals.length!==before)rebuildEndPortals();
}
let endT=0;
function tickEndPortals(dt){
 endT-=dt;
 if(endT<=0){endT=1;for(const p of world.endPortals||[])if(!endPortalValid(p)){invalidateEndPortals(p.x,p.y,p.z);break;}}
 if(gameState!=='playing'||portalState.cooldown>0)return;
 const pp=player.pos;
 for(const p of world.endPortals||[]){
  if(Math.abs(pp.x-(p.x+.5))<1.5&&Math.abs(pp.z-(p.z+.5))<1.5&&pp.y>=p.y-.3&&pp.y<p.y+.95){
   if(world.dimension==='end'){toast('Returning home…');switchDimension('overworld',null,'home');}
   else{toast('Entering the End…');switchDimension('end',null,'end');}
   return;
  }
 }
}
function settleEndSpawn(){
 portalState.editing=true;
 for(let z=-2;z<=2;z++)for(let x=98;x<=102;x++){world.setBlock(x,48,z,B.obsidian);for(let y=49;y<=51;y++)if(world.getBlock(x,y,z)!==0)world.setBlock(x,y,z,0);}
 portalState.editing=false;
 player.pos.set(100.5,49.001,.5);player.vel.set(0,0,0);player.yaw=Math.PI/2;player.pitch=0;player.fallStart=null;spawnPending=false;
}
/* ---- the Starwing ---- */
MOB_DEFS.starwing={hp:200,w:2.2,h:2,speed:10,color:[40,30,56],hostile:true,flying:true,fireImmune:true,boss:true,loot:[]};
// The Starwing: a celestial manta. A flat indigo body mapped with constellations, broad swept
// wings whose glowing leading edges ripple in a slow wave, four cyan eyes under a crown of crystal
// shards, a crystal spine and a long whip tail ending in a magenta star-barb.
const SW={ink:[30,26,62],belly:[96,110,150],wing:[40,48,92],wing2:[56,70,120],edge:[120,232,236],star:[236,250,255],eye:[150,255,240],gem:[255,118,226],crys:[160,236,240]};
const swStars=(P,w,h,R,n=1)=>{for(let i=0;i<w*h/14*n;i++){const x=R()*w|0,y=R()*h|0;P(x,y,R()<.3?SW.edge:SW.star);}for(let k=0;k<3;k++){let x=R()*w|0,y=R()*h|0;for(let s=0;s<4;s++){const nx=clamp(x+((R()*5)|0)-2,0,w-1),ny=clamp(y+((R()*5)|0)-2,0,h-1);P(nx,ny,SW.star);x=nx;y=ny;}}};
const swWing=(P,w,h,R,mirror)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=(mirror?w-1-x:x)/w;P(x,y,[SW.wing[0]+(SW.wing2[0]-SW.wing[0])*t,SW.wing[1]+(SW.wing2[1]-SW.wing[1])*t,SW.wing[2]+(SW.wing2[2]-SW.wing[2])*t]);}
 rectP(P,0,h-2,w,2,SW.edge);for(let x=2;x<w;x+=4)rectP(P,mirror?w-1-x:x,0,1,h-2,[70,90,150]);swStars(P,w,h-2,R,.7);};
// The Starwing (rebuilt): a long-necked celestial wyrm. Three-segment neck, a skull with a hinged jaw,
// swept horns and a crystal crest; wings with three bones each (arm, forearm, finger) carrying their own
// membrane panels; a five-segment tail ending in a star-barb; tucked hind legs. Wingbeats ripple out along
// the bones and the tail and neck undulate (starwingAnimate); the jaw opens when it attacks.
const swMem=(mirror)=>(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/h;P(x,y,[SW.wing[0]+(SW.wing2[0]-SW.wing[0])*t,SW.wing[1]+(SW.wing2[1]-SW.wing[1])*t,SW.wing[2]+(SW.wing2[2]-SW.wing[2])*t]);}
 rectP(P,0,h-1,w,1,SW.edge);for(let x=3;x<w;x+=5)rectP(P,mirror?w-1-x:x,0,1,h-1,[64,82,136]);swStars(P,w,h-1,R,.8);};
const swBone={all:(P,w,h)=>{rectP(P,0,0,w,h,[52,46,96]);rectP(P,0,0,w,1,SW.edge);}};
const swWingParts=(s)=>{const m=s<0,n=m?'L':'R',sx=v=>v*s;   // s = +1 right wing, -1 left wing (boxes mirrored)
 const box=(x0,y0,z0,w,h,d)=>m?[-x0-w,y0,z0,w,h,d]:[x0,y0,z0,w,h,d];
 return [
  {id:'wing'+n,pivot:[sx(6),7,4],box:box(0,-1,-1.5,16,2,3),c:[52,46,96],f:swBone},
  {id:'mem1'+n,parent:'wing'+n,box:box(0,-.25,-16,16,.5,14.5),c:SW.wing,f:{top:swMem(m),bottom:swMem(m)}},
  {id:'fore'+n,parent:'wing'+n,pivot:[sx(16),0,0],box:box(0,-1,-1,14,2,2),c:[52,46,96],f:swBone},
  {id:'mem2'+n,parent:'fore'+n,box:box(0,-.25,-14,14,.5,13),c:SW.wing2,f:{top:swMem(m),bottom:swMem(m)}},
  {id:'tip'+n,parent:'fore'+n,pivot:[sx(14),0,0],rot:[0,-.35*s,0],box:box(0,-.5,-.75,11,1,1.5),c:[60,54,108],f:swBone},
  {id:'mem3'+n,parent:'tip'+n,box:box(0,-.2,-9,11,.4,8.5),c:SW.wing2,f:{top:swMem(m),bottom:swMem(m)}},
  {id:'claw'+n,parent:'tip'+n,pivot:[sx(11),0,0],box:box(0,-.5,-.5,2,1,1),c:SW.crys}];};
MOB_SPECS.starwing={scale:2.5,parts:[
 {id:'body',pivot:[0,6,0],box:[-6,-4,-10,12,8,20],c:SW.ink,f:{top:(P,w,h,R)=>{swStars(P,w,h,R);rectP(P,w/2-1,0,2,h,[60,52,110]);},bottom:(P,w,h)=>{rectP(P,0,0,w,h,SW.belly);for(let y=1;y<h;y+=3)rectP(P,1,y,w-2,1,[70,84,124]);}}},
 {id:'core',parent:'body',box:[-2,-4.6,-3,4,1,6],c:SW.gem},
 {id:'spine1',parent:'body',box:[-1,3.5,-7,2,4,2],c:SW.crys,rot:[-.4,0,0]},
 {id:'spine2',parent:'body',box:[-1,3.5,-2,2,5,2],c:SW.crys,rot:[-.4,0,0]},
 {id:'spine3',parent:'body',box:[-1,3.5,3,2,4,2],c:SW.crys,rot:[-.4,0,0]},
 {id:'neck1',pivot:[0,7,10],box:[-3.5,-3.5,0,7,7,6],c:[34,30,70],f:{top:(P,w,h,R)=>swStars(P,w,h,R)}},
 {id:'neck2',parent:'neck1',pivot:[0,.5,6],box:[-3,-3,0,6,6,6],c:[36,32,72],f:{top:(P,w,h,R)=>swStars(P,w,h,R)}},
 {id:'neck3',parent:'neck2',pivot:[0,.5,6],box:[-2.5,-2.5,0,5,5,5],c:[38,34,76]},
 {id:'head',parent:'neck3',pivot:[0,.5,5],box:[-4.5,-2.5,0,9,6,8],c:[40,36,80],f:{top:(P,w,h,R)=>swStars(P,w,h,R),front:(P,w,h)=>{for(const x of [1,2,6,7])rectP(P,x,1,1,2,SW.eye);rectP(P,2,4,5,1,[14,10,30]);}}},
 {id:'snout',parent:'head',box:[-3,-1.5,8,6,3,6],c:[44,40,86],f:{top:(P,w,h)=>{P(1,h-1,[20,14,40]);P(w-2,h-1,[20,14,40]);}}},
 {id:'jaw',parent:'head',pivot:[0,-2.5,2],box:[-2.5,-1.5,0,5,1.5,11],c:[32,28,64],f:{top:(P,w,h)=>{for(let y=1;y<h;y+=2){P(0,y,[230,240,255]);P(w-1,y,[230,240,255]);}}}},
 {id:'hornL',parent:'head',pivot:[-3.5,3,1],rot:[-.7,-.3,0],box:[-1,0,-7,2,2,8],c:[200,196,228]},
 {id:'hornR',parent:'head',pivot:[3.5,3,1],rot:[-.7,.3,0],box:[-1,0,-7,2,2,8],c:[200,196,228]},
 {id:'crest1',parent:'head',pivot:[0,3.5,3],rot:[-.9,0,0],box:[-.75,0,-1,1.5,6,2],c:SW.crys},
 {id:'crest2',parent:'head',pivot:[-1.8,3.2,2],rot:[-.8,0,.35],box:[-.6,0,-1,1.2,4.5,1.6],c:SW.crys},
 {id:'crest3',parent:'head',pivot:[1.8,3.2,2],rot:[-.8,0,-.35],box:[-.6,0,-1,1.2,4.5,1.6],c:SW.crys},
 ...swWingParts(1),...swWingParts(-1),
 {id:'tail1',pivot:[0,6,-10],box:[-3,-3,-8,6,6,8],c:SW.ink,f:{top:(P,w,h)=>{for(let y=1;y<h;y+=3)P(w/2,y,SW.edge);}}},
 {id:'tail2',parent:'tail1',pivot:[0,0,-8],box:[-2.5,-2.5,-8,5,5,8],c:[34,30,70]},
 {id:'tail3',parent:'tail2',pivot:[0,0,-8],box:[-2,-2,-8,4,4,8],c:[36,32,72]},
 {id:'tail4',parent:'tail3',pivot:[0,0,-8],box:[-1.5,-1.5,-7,3,3,7],c:[38,34,76]},
 {id:'tail5',parent:'tail4',pivot:[0,0,-7],box:[-1,-1,-6,2,2,6],c:[42,38,84]},
 {id:'barb',parent:'tail5',pivot:[0,0,-6],box:[-2.5,-.5,-5,5,1,5],c:SW.gem,f:{top:(P,w,h)=>{rectP(P,0,0,w,h,SW.gem);P(2,1,[255,230,250]);}}},
 {id:'barb2',parent:'tail5',pivot:[0,0,-6],box:[-.5,-2.5,-4,1,5,4],c:[220,90,200]},
 {id:'legL',pivot:[-4,3,-6],rot:[.9,0,0],box:[-1.5,-6,-1.5,3,6,3],c:[34,30,70]},
 {id:'legR',pivot:[4,3,-6],rot:[.9,0,0],box:[-1.5,-6,-1.5,3,6,3],c:[34,30,70]},
 {id:'footL',parent:'legL',pivot:[0,-6,0],box:[-1.5,-1,-1,3,1,4],c:SW.crys},
 {id:'footR',parent:'legR',pivot:[0,-6,0],box:[-1.5,-1,-1,3,1,4],c:SW.crys},
]};
// wingbeats ripple out along the bones (each segment lags the one before), the neck and tail undulate,
// the body bobs with the beat, and the jaw opens when it swoops or spits a void orb
function starwingAnimate(e,dt){const n=e.model?.nodes;if(!n?.wingR)return;const t=(e.age||0),beat=e.state==='swoop'?5.2:3.1,a=t*beat;
 for(const [s,k] of [[1,'R'],[-1,'L']]){n['wing'+k].rotation.z=s*(Math.sin(a)*.62+.1);n['fore'+k].rotation.z=s*Math.sin(a-.7)*.42;n['tip'+k].rotation.z=s*Math.sin(a-1.3)*.34;}
 n.body.position.y=(6+Math.sin(a+Math.PI)*1.6)/16;
 n.neck1.rotation.x=Math.sin(t*1.3)*.12-.08;n.neck2.rotation.x=Math.sin(t*1.3-.6)*.12;n.neck3.rotation.x=Math.sin(t*1.3-1.2)*.1+.08;n.neck1.rotation.y=Math.sin(t*.7)*.15;
 for(let i=1;i<=5;i++)n['tail'+i].rotation.y=Math.sin(t*2.1-i*.7)*(.1+i*.035);
 const open=e.state==='swoop'||(e.shotT!==undefined&&e.shotT<.4)?.55:Math.max(0,Math.sin(t*.9))*.12;e.jawK=lerp(e.jawK||0,open,Math.min(1,dt*8));n.jaw.rotation.x=e.jawK;}
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);for(const e of entities)if(e.kind==='starwing'&&!e.dead)starwingAnimate(e,dt);};}
const bossBar=el('div',null,{position:'fixed',left:'50%',top:g(6),transform:'translateX(-50%)',width:g(182),display:'none',pointerEvents:'none',zIndex:15,textAlign:'center'},document.body);
const bossName=el('div','sh',{fontSize:g(10),marginBottom:g(2),color:'#fff'},bossBar);bossName.textContent='Starwing';
const bossTrack=el('div',null,{height:g(5),background:'#2a1030',border:`${g(1)} solid #000`},bossBar);
const bossFill=el('div',null,{height:'100%',width:'100%',background:'linear-gradient(#ff7ae6,#b02aa0)'},bossTrack);
const healBeams=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xe070ff,transparent:true,opacity:.8}));healBeams.frustumCulled=false;scene.add(healBeams);
function endCrystals(){return (world.dimension==='end'&&gen?.pillars)?gen.pillars.filter(p=>world.getBlock(p.x,p.top+1,p.z)===B.star_glass):[];}
function tickBoss(e,dt){
 const p=e.pos,pp=player.pos,b=world.endBoss||(world.endBoss={defeated:false});
 e.state=e.state||'circle';e.stateT=(e.stateT||0)+dt;e.theta=(e.theta??0)+dt*.32;e.shotT=(e.shotT??4)-dt;e.healT=(e.healT??1)-dt;
 const canAttack=player.mode!=='creative'&&['playing','inventory','chat'].includes(gameState)&&CONFIG.difficulty!=='peaceful';
 let tx,ty,tz,speed=11;
 if(e.state==='circle'){tx=Math.cos(e.theta)*42;tz=Math.sin(e.theta)*42;ty=80+Math.sin(e.theta*2)*6;
  if(canAttack&&e.shotT<=0&&p.distanceToSquared(pp)<90*90){e.shotT=3.5+Math.random()*2;const dx=pp.x-p.x,dy=pp.y+1-p.y,dz=pp.z-p.z,l=Math.hypot(dx,dy,dz)||1;spawnVoidOrb(p.x,p.y+1,p.z,dx/l*14,dy/l*14,dz/l*14);}
  if(canAttack&&e.stateT>13&&Math.hypot(pp.x,pp.z)<80){e.state='swoop';e.stateT=0;sfx.mob('starwing');}}
 else if(e.state==='swoop'){tx=pp.x;ty=pp.y+1;tz=pp.z;speed=17;
  if(p.distanceToSquared(new THREE.Vector3(pp.x,pp.y+1,pp.z))<9){if(mobDamage(8,'starwing',p)){const dx=pp.x-p.x,dz=pp.z-p.z,l=Math.hypot(dx,dz)||1;player.vel.x+=dx/l*12;player.vel.z+=dz/l*12;player.vel.y=9;}e.state='climb';e.stateT=0;}
  if(e.stateT>6){e.state='climb';e.stateT=0;}}
 else{tx=p.x+Math.sin(e.yaw)*20;tz=p.z+Math.cos(e.yaw)*20;ty=88;if(e.stateT>2.5){e.state='circle';e.stateT=0;e.theta=Math.atan2(p.z,p.x);}}
 const dx=tx-p.x,dy=ty-p.y,dz=tz-p.z,l=Math.hypot(dx,dy,dz)||1,k=Math.min(1,dt*1.6);
 e.vel.x+=(dx/l*speed-e.vel.x)*k;e.vel.y+=(dy/l*speed-e.vel.y)*k;e.vel.z+=(dz/l*speed-e.vel.z)*k;
 p.addScaledVector(e.vel,dt);if(Math.hypot(e.vel.x,e.vel.z)>.5)e.yaw=Math.atan2(e.vel.x,e.vel.z);
 // crystals mend the boss; break or shoot them first
 const crystals=endCrystals();
 if(e.healT<=0){e.healT=1;if(crystals.length&&e.hp<MOB_DEFS.starwing.hp)e.hp=Math.min(MOB_DEFS.starwing.hp,e.hp+crystals.length*.5);}
 const pos=[];if(e.hp<MOB_DEFS.starwing.hp)for(const c of crystals)if(Math.hypot(c.x-p.x,c.z-p.z)<70)pos.push(c.x+.5,c.top+1.5,c.z+.5,p.x,p.y+1,p.z);
 healBeams.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));healBeams.visible=pos.length>0;
 b.hp=e.hp;
}
let voidOrbMat=null;
function spawnVoidOrb(x,y,z,vx,vy,vz){const e=spawnArrow(x,y,z,vx,vy,vz,'voidorb');if(!e)return null;if(!voidOrbMat)voidOrbMat=new THREE.MeshBasicMaterial({color:0xd060ff});e.mesh.geometry=fireballGeometry;e.mesh.material=voidOrbMat;e.mesh.scale.setScalar(1.6);return e;}
function tickEndBoss(dt){
 const boss=entities.find(e=>e.kind==='starwing');
 if(world.dimension!=='end'){if(boss)removeMob(boss);bossBar.style.display='none';healBeams.visible=false;return;}
 if(!world.endBoss)world.endBoss={defeated:false};
 if(!world.endBoss.defeated&&!boss&&Math.hypot(player.pos.x,player.pos.z)<180&&gameState==='playing'){
  if(entities.length>=ENTITY_LIMIT)removeMob(entities.find(e=>e.kind!=='starwing'));
  const e=spawnMob('starwing',0,85,0,{persistent:true});if(e){e.hp=world.endBoss.hp||MOB_DEFS.starwing.hp;e.yaw=0;}
 }
 const show=!!boss&&!boss.dead&&Math.hypot(player.pos.x-boss.pos.x,player.pos.z-boss.pos.z)<160;
 setStyle(bossBar,'display',show?'block':'none');if(show)setStyle(bossFill,'width',Math.max(0,boss.hp/MOB_DEFS.starwing.hp*100).toFixed(1)+'%');
 if(!boss||boss.dead)healBeams.visible=false;
}
function onBossDefeated(e){
 world.endBoss={defeated:true,hp:0};bossBar.style.display='none';healBeams.visible=false;
 for(let i=0;i<12;i++)spawnXP(40,e.pos.x+(Math.random()-.5)*4,e.pos.y+1,e.pos.z+(Math.random()-.5)*4);
 const top=Math.max(40,gen.heightAt(0,0))+1;portalState.editing=true;
 for(const [dx,dz] of END_RING)world.setBlock(dx,top,dz,B.bedrock);for(let iz=-1;iz<=1;iz++)for(let ix=-1;ix<=1;ix++)for(let y=top;y<top+3;y++)world.setBlock(ix,y,iz,0);
 for(let y=top-1;y>=top-1;y--)for(let iz=-1;iz<=1;iz++)for(let ix=-1;ix<=1;ix++)world.setBlock(ix,y,iz,B.bedrock);
 portalState.editing=false;
 (world.endPortals=world.endPortals||[]).push({x:0,y:top,z:0,exit:true});rebuildEndPortals();
 spawnItem(B.starwing_heart,1,.5,top+3,.5);awardAdvancement('Free the End',B.starwing_heart);
 toast('The Starwing falls! An exit portal opened at the island centre.');saveWorld();if(typeof showLastHorizon==='function')showLastHorizon();
}
function buildEndItems(){
 makeTile('end_portal',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=Math.min(x,y,15-x,15-y);let c=e<3?vary(e===0?[150,160,118]:[196,206,160],R,14):vary([18,46,44],R,10);if(e>=3&&(x-7.5)**2+(y-7.5)**2<9)c=[60,170,150];if(e>=3&&(x-7.5)**2+(y-7.5)**2<3)c=[200,255,230];P(x,y,c);}});
 artTile('item_eye_of_ender',T=>{T.ell(8,8,5,5,(x,y,dx,dy)=>dx*dx+dy*dy>.55?[40,110,90]:[90,200,160]);T.ell(8,8,2,3.2,[20,40,30]);T.S(7,6,[220,255,230]);});
 artTile('item_starwing_heart',T=>{T.rows(['.aa...aa.','abba.abba','abbbabbba','abbbbbbca','.abbbbca.','..abbca..','...aba...','....a....'],{a:[60,20,70],b:[200,80,230],c:[120,40,150]},3,4);T.S(5,6,[255,220,255]);});
 CREATIVE_TABS[3].items.push(B.eye_of_ender,B.starwing_heart);
 shapeless([B.blaze_powder,B.nether_quartz,B.emerald],B.eye_of_ender,2);
 shaped([' E ','GOG'],{E:[B.eye_of_ender],G:[B.glass],O:[B.obsidian]},B.star_glass);
}
