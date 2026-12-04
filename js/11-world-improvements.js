/* =========================================================================
   MINERCraft v16 WORLD IMPROVEMENTS
   Deterministic structure guards, jukebox discs, temporal dimension controls,
   pet presentation, water-sensitive Endermen and the Elder Dragon entrance.
   This file is intentionally loaded last so it can wrap the stable game APIs.
   ========================================================================= */
(()=>{
  'use strict';

  /* ---- 1. Endermen: flee nearby water, take damage on contact and escape ---- */
  {
    const base=ENDER_AI.enderman;
    ENDER_AI.enderman=function(e,dt,T,dist2){
      const p=e.pos,x=Math.floor(p.x),z=Math.floor(p.z),y=Math.floor(p.y);
      // The original AI decrements this cooldown; the water branch bypasses it.
      e.tpT=(e.tpT??2)-dt;
      const water=id=>id>0&&(BLOCKS[id]?.fluid==='water'||BLOCKS[id]?.aquatic||isWater(id));
      const inWater=[.1,.65,1.2,1.8,2.35].some(h=>water(world.getBlock(x,Math.floor(p.y+h),z)));
      const rain=weather.type!=='clear'&&weather.strength>.4&&skyVisible(p.x,p.y+3,p.z);
      let ax=0,az=0,nearest=Infinity;
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){
        const id=world.getBlock(Math.floor(p.x+dx*1.6),y,Math.floor(p.z+dz*1.6));
        if(water(id)){const d=dx*dx+dz*dz;if(d<nearest){nearest=d;const n=Math.hypot(dx,dz)||1;ax=-dx/n;az=-dz/n;}}
      }
      if(inWater||rain||Number.isFinite(nearest)){
        e.wetT=(e.wetT||0)+dt;e.waterDamageT=(e.waterDamageT||0)-dt;
        if(inWater||rain){e.vel.x*=.35;e.vel.z*=.35;if(e.waterDamageT<=0){e.waterDamageT=1.1;hurtMob(e,2);}}
        if(ax||az){e.yaw=Math.atan2(ax,az);e.vel.x=ax*4.2;e.vel.z=az*4.2;}
        if((inWater||rain)&&e.tpT<=0)enderTeleport(e,p.x+(ax||Math.cos(e.yaw))*5,p.y,p.z+(az||Math.sin(e.yaw))*5,18);
        else if(Number.isFinite(nearest)){e.vel.x=(e.vel.x||0)+ax*2*dt;e.vel.z=(e.vel.z||0)+az*2*dt;}
        return;
      }
      e.wetT=0;return base(e,dt,T,dist2);
    };
  }

  /* ---- 2. Tesseract: four physical time-slices and a visible control panel ---- */
  const T_PHASES=['PAST','PRESENT','FUTURE','ECHO'];
  const T_COLORS=[
    {top:0x271b43,horizon:0x694d83,fog:0x49355f,tint:0xd1b9ff},
    {top:0x071e32,horizon:0x246b83,fog:0x16475d,tint:0x8deaff},
    {top:0x321b28,horizon:0x9c4054,fog:0x5d263e,tint:0xffb4c6},
    {top:0x151c31,horizon:0x59618c,fog:0x343b64,tint:0xd3d9ff}
  ];
  function setTesseractPhase(next,announce=true){
    const old=((world.tesseractPhase|0)%4+4)%4,phase=((next|0)%4+4)%4;
    if(old===phase)return false;
    const live=world.dimension==='tesseract'&&gameState==='playing'&&world.persist&&net.role!=='client';
    let meta=null;
    if(live){
      if(!saveWorld()){toast('Time shift cancelled: the current slice could not be saved.');return false;}
      meta=readMeta();if(!meta){toast('Time shift cancelled: world data could not be read.');return false;}
      meta.tesseractPhase=phase;meta.tesseractClock=0;
      if(!store.set(saveKey(),JSON.stringify(meta))){toast('Time shift cancelled: the new slice could not be saved.');return false;}
      world.edits.clear();world.dirtyEdits.clear();
    }
    world.tesseractPhase=phase;world.tesseractClock=0;
    if(live)beginGame(meta.seed,meta,player.mode);
    if(announce){toast('Tesseract time: '+T_PHASES[phase]+'. The W-slice and gravity have changed.');sfx.pop?.();}
    return true;
  }
  function shiftTesseractPhase(next){return setTesseractPhase(next===undefined?(world.tesseractPhase+1)%4:next,true);}
  const tessHud=document.createElement('div');
  Object.assign(tessHud.style,{position:'fixed',right:'16px',top:'16px',zIndex:'18',padding:'9px 12px',border:'1px solid rgba(170,210,255,.45)',borderRadius:'7px',background:'rgba(8,12,28,.76)',color:'#e5edff',font:'600 12px/1.45 system-ui,sans-serif',letterSpacing:'.08em',pointerEvents:'none',textAlign:'right',boxShadow:'0 0 24px rgba(110,160,255,.18)',display:'none'});
  document.body.appendChild(tessHud);
  function renderTessHud(){
    if(world.dimension!=='tesseract'){tessHud.style.display='none';return;}
    const p=(world.tesseractPhase|0)%4,remaining=Math.max(0,90-(world.tesseractClock||0));
    tessHud.style.display='block';tessHud.style.borderColor=['rgba(190,150,255,.6)','rgba(100,220,255,.6)','rgba(255,140,170,.6)','rgba(180,190,255,.6)'][p];
    tessHud.innerHTML='T E S S E R A C T<br><span style="font-size:16px;color:'+['#d9b9ff','#94efff','#ffc0d0','#d5dcff'][p]+'">'+T_PHASES[p]+'</span><br><span style="font-weight:400;letter-spacing:.02em;opacity:.8">R — shift time · '+Math.ceil(remaining)+'s</span>';
  }
  document.addEventListener('keydown',e=>{
    if(e.code!=='KeyR'||world.dimension!=='tesseract'||gameState!=='playing'||e.repeat||e.target?.tagName==='INPUT'||chatOpen)return;
    e.preventDefault();shiftTesseractPhase();
  });
  {
    const base=updateSky;
    updateSky=function(dt,camPos){
      base(dt,camPos);
      if(world.dimension!=='tesseract')return;
      const p=(world.tesseractPhase|0)%4,c=T_COLORS[p];
      sky.group.visible=true;sky.group.position.copy(camPos);sky.domeU.uFlat.value=1;sky.domeU.uTop.value.setHex(c.top);sky.domeU.uHor.value.setHex(c.horizon);sky.domeU.uGlowAmt.value=.18;
      sky.sun.visible=false;sky.moon.visible=false;for(const cloud of sky.clouds)cloud.visible=false;
      if(sky.endFx)sky.endFx.visible=false;sky.starMat.opacity=.9;sky.starPivot.rotation.z+=dt*(p===2?-.018:.012);
      scene.background.setHex(c.top);U.uFogColor.value.setHex(c.fog);U.uFog.value.set(8,Math.max(90,CONFIG.renderDistance*16*.78));U.uSky.value=.55;U.uSkyTint.value.setHex(c.tint);U.uAmbient.value=.32;
    };
  }
  {
    const base=updateEntities;
    let campScan=0;
    updateEntities=function(dt){
      base(dt);
      if(world.dimension==='tesseract'&&gameState==='playing'){
        world.tesseractClock=(world.tesseractClock||0)+dt;
        if(world.tesseractClock>=90){shiftTesseractPhase();}
        world._tGateCooldown=Math.max(0,(world._tGateCooldown||0)-dt);
        if(world._tGateCooldown<=0&&gen?.tesseractGates){
          const gate=gen.tesseractGates.find(g=>Math.hypot(player.pos.x-g.x,player.pos.z-g.z)<4.5&&Math.abs(player.pos.y-g.y)<3.5);
          if(gate&&setTesseractPhase(gate.phase,true))world._tGateCooldown=2.25;
        }
      }else world._tGateCooldown=0;
      renderTessHud();
      campScan-=dt;
      if(campScan<=0){campScan=6;spawnPrisonCampGuards();}
      updateJukeboxes();
      updatePetPresentation();
      updateDragonEntrance(dt);
    };
  }
  function spawnPrisonCampGuards(){
    if(world.dimension!=='overworld'||gameState!=='playing'||net.role==='client'||CONFIG.difficulty==='peaceful'||!gen?.nearestStructure)return;
    const p=player.pos,camp=gen.nearestStructure(p.x,p.z,'prison_camp');if(!camp||Math.hypot(camp.x-p.x,camp.z-p.z)>58)return;
    const key=Math.round(camp.x)+','+Math.round(camp.z),near=entities.filter(e=>!e.dead&&e.campGuard===key);
    if(near.length>=4)return;
    const spots=[[-12,-8,'sentry'],[12,-8,'sentry'],[-8,8,'sentry'],[8,8,'sentry']];
    for(const [dx,dz,kind] of spots){
      if(near.some(e=>e.campSlot===kind+':'+dx+':'+dz))continue;
      if(entities.length>=ENTITY_LIMIT-2)break;
      const x=camp.x+dx+.5,z=camp.z+dz+.5,y=camp.y+1;
      if([0,1,2].some(k=>world.getBlock(Math.floor(x),y+k,Math.floor(z))!==0))continue;
      if(!isSolidAt(Math.floor(x),y-1,Math.floor(z)))continue;
      spawnMob(kind,x,y,z,{persistent:true,campGuard:key,campSlot:kind+':'+dx+':'+dz,home:[camp.x,camp.y,camp.z]});
    }
  }

  // Breaking either half of a bed wakes its sleeper immediately, not on a later AI tick.
  {
    const base=world.setBlock;
    world.setBlock=function(x,y,z,id,record=true){
      const old=this.getBlock(x,y,z),result=base.call(this,x,y,z,id,record);
      if(old!==id&&old>=B.bed&&old<B.bed+8&&!(id>=B.bed&&id<B.bed+8)){
        for(const e of entities)if(e.kind==='villager'&&e.sleeping&&e.home){
          if(!bedPoseAt(e.home[0],e.home[1],e.home[2]))wakeVillager(e,true);
        }
      }
      return result;
    };
  }

  /* ---- 3. Original music discs and a looping synthesized jukebox ---- */
  const MUSIC_TRACKS={
    1072:{name:'First Light',bpm:92,wave:'triangle',notes:[60,64,67,null,72,67,64,null,55,60,64,null,67,64,60,null,62,65,69,null,74,69,65,null,57,62,65,null,69,65,62,null]},
    1073:{name:'Clockwork Bloom',bpm:108,wave:'sine',notes:[64,null,67,71,74,null,71,67,62,null,66,69,73,null,69,66,60,null,64,67,72,null,76,72,67,null,59,62,67,null,71,67]},
    1074:{name:'Ash and Embers',bpm:82,wave:'sawtooth',notes:[57,60,null,64,65,null,64,60,53,null,57,60,62,null,60,57,55,null,58,62,65,null,69,65,62,null,50,53,57,null,60,57]},
    1075:{name:'Farther Shore',bpm:76,wave:'triangle',notes:[67,null,71,null,74,79,null,74,65,null,69,null,72,77,null,72,62,null,65,null,69,74,null,69,60,null,64,null,67,72,null,67]}
  };
  for(const [id,name,title] of [[1072,'music_disc_first_light','Music Disc — First Light'],[1073,'music_disc_clockwork_bloom','Music Disc — Clockwork Bloom'],[1074,'music_disc_ash_embers','Music Disc — Ash and Embers'],[1075,'music_disc_farther_shore','Music Disc — Farther Shore']]){
    defItem(id,name,{label:title,icon:name,stack:1});
    makeTile('item_'+name,(P,R)=>{
      for(let y=0;y<16;y++)for(let x=0;x<16;x++){
        const d=Math.hypot(x-7.5,y-7.5),a=Math.atan2(y-7.5,x-7.5),groove=Math.sin(d*4+a*2)>0;
        if(d<7.3)P(x,y,d>6.1?[25,28,34]:d<2.1?[42,46,54]:groove?[64,69,80]:[35,39,48],255);
      }
      const col=[[236,168,90],[104,218,225],[236,106,80],[183,154,247]][id-1072];
      for(let y=5;y<11;y++)for(let x=5;x<11;x++)if((x-7.5)**2+(y-7.5)**2<6)P(x,y,col,255);
      P(7,7,[245,240,220]);P(8,8,[245,240,220]);
    });
    if(CREATIVE_TABS[3]&&!CREATIVE_TABS[3].items.includes(id))CREATIVE_TABS[3].items.push(id);
  }
  if(typeof shapeless==='function'){
    shapeless([B.diamond,B.glowstone_dust,B.paper],1072);
    shapeless([B.clock,B.copper_ingot,B.redstone],1073);
    shapeless([B.blaze_powder,B.magma_cream,B.gold_nugget],1074);
    shapeless([B.nether_quartz,B.lapis,B.emerald],1075);
  }
  if(typeof atlasTex!=='undefined'&&atlasTex)atlasTex.needsUpdate=true;
  const jukeboxVoices=new Map();
  function stopJukebox(key){const state=jukeboxVoices.get(key);if(!state)return;for(const o of state.oscs)try{o.stop();}catch{}jukeboxVoices.delete(key);}
  function scheduleJukebox(key,c,state,ctx,master){
    const track=MUSIC_TRACKS[c.slots?.[0]?.id];if(!track)return;
    const step=60/track.bpm/2,start=ctx.currentTime+.08,oscs=[];
    const note=(midi,t,duration,volume,wave)=>{
      if(midi==null)return;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=wave;osc.frequency.value=440*Math.pow(2,(midi-69)/12);
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+duration+.03);oscs.push(osc);
    };
    track.notes.forEach((m,i)=>{note(m,start+i*step,step*.82,.035,track.wave);if(i%4===0)note(m==null?null:m-12,start+i*step,step*3.4,.025,'sine');});
    state.oscs=oscs;state.next=start+track.notes.length*step;state.track=c.slots[0].id;
  }
  function startJukebox(c){
    if(!c?.slots?.[0]||!MUSIC_TRACKS[c.slots[0].id])return;
    const key=posKey(c.x,c.y,c.z);stopJukebox(key);jukeboxVoices.set(key,{oscs:[],next:0,track:0});
    const R=sfx.rig();if(R){if(R.ctx.state==='suspended')R.ctx.resume().catch(()=>{});scheduleJukebox(key,c,jukeboxVoices.get(key),R.ctx,R.master);}
    toast('Now playing: '+MUSIC_TRACKS[c.slots[0].id].name);
  }
  function updateJukeboxes(){
    for(const [key,state] of [...jukeboxVoices]){
      const c=world.containers.get(key);if(!c?.slots?.[0]||!MUSIC_TRACKS[c.slots[0].id]){stopJukebox(key);continue;}
      const R=sfx.rig();if(!R)continue;
      if(state.track!==c.slots[0].id||R.ctx.currentTime>=state.next-.08)scheduleJukebox(key,c,state,R.ctx,R.master);
    }
    for(const [key,c] of world.containers){if(c.type==='jukebox'&&c.slots?.[0]&&!jukeboxVoices.has(key))startJukebox(c);}
  }
  {
    const base=tryPlace;
    tryPlace=function(repeat=false){
      if(!repeat&&target?.id===B.jukebox&&!player.sneaking&&!raycastMob()){
        const c=getContainer(target.x,target.y,target.z,'jukebox'),held=inv.held(),heldId=held?.id,key=posKey(c.x,c.y,c.z);
        if(MUSIC_TRACKS[heldId]){
          if(c.slots[0]){const old=c.slots[0];stopJukebox(key);spawnItem(old.id,old.count,target.x+.5,target.y+1,target.z+.5,false,old);}
          c.slots[0]=makeStack(heldId,1);if(player.mode==='survival')inv.consumeHeld(1);startJukebox(c);sfx.click();return true;
        }
        if(!heldId){
          if(c.slots[0]){const old=c.slots[0];stopJukebox(key);c.slots[0]=null;spawnItem(old.id,old.count,target.x+.5,target.y+1,target.z+.5,false,old);toast('Disc ejected.');}
          else toast('Insert a music disc to play a track.');
          return true;
        }
      }
      return base(repeat);
    };
  }
  {
    const base=breakBlock;
    breakBlock=function(x,y,z,...args){
      if(world.getBlock(x,y,z)===B.jukebox){const key=posKey(x,y,z),c=world.containers.get(key);if(c){stopJukebox(key);if(c.slots?.[0]){const st=c.slots[0];c.slots[0]=null;spawnItem(st.id,st.count,x+.5,y+.6,z+.5,false,st);}world.containers.delete(key);}}
      return base(x,y,z,...args);
    };
  }

  /* ---- 4. Tamed wolves: a visible collar and a genuine sit pose ---- */
  function updatePetPresentation(){
    for(const e of entities){
      if(e.kind!=='wolf'||!e.model?.inner)continue;
      if(!e._collar){
        const group=new THREE.Group(),ring=new THREE.Mesh(new THREE.TorusGeometry(.12,.018,5,18),new THREE.MeshBasicMaterial({color:0xb72c43}));
        ring.position.set(0,.61,.30);group.add(ring);
        const tag=new THREE.Mesh(new THREE.BoxGeometry(.055,.075,.028),new THREE.MeshBasicMaterial({color:0xe7bf63}));tag.position.set(0,.49,.414);group.add(tag);
        const stud=new THREE.Mesh(new THREE.BoxGeometry(.018,.018,.012),new THREE.MeshBasicMaterial({color:0x5e4530}));stud.position.set(0,.49,.432);group.add(stud);
        e.model.inner.add(group);e._collar=group;
      }
      e._collar.visible=!!e.tamed;
      const n=e.model.nodes;
      if(e.sitting){
        n.leg0.rotation.x=-.58;n.leg1.rotation.x=-.58;n.leg2.rotation.x=1.08;n.leg3.rotation.x=1.08;
        if(n.body)n.body.rotation.x=.12;if(n.tail)n.tail.rotation.x=1.45;if(n.head)n.head.rotation.x=.12;
      }else{
        if(n.body)n.body.rotation.x=0;if(n.tail)n.tail.rotation.x=.8;if(n.head)n.head.rotation.x=0;
      }
    }
  }

  /* ---- 5. Elder Dragon: a multi-orbit descent through a dimensional rift ---- */
  const DRAGON_INTRO=8.8;
  {
    const base=elderSpawn;
    elderSpawn=function(hp,fresh){
      const e=base(hp,fresh);if(!e||!fresh)return e;
      e.introActive=true;e.introT=0;e.introFx=new THREE.Group();
      for(let i=0;i<3;i++){
        const ring=new THREE.Mesh(new THREE.TorusGeometry(7+i*4,.055,5,72),new THREE.MeshBasicMaterial({color:[0x8e75ff,0x75dcff,0xf0a4ff][i],transparent:true,opacity:.68,blending:THREE.AdditiveBlending,depthWrite:false}));
        ring.rotation.x=Math.PI/2+(i-1)*.3;ring.userData.phase=i*Math.PI*.66;e.introFx.add(ring);
      }
      e.model.g.add(e.introFx);e.pos.set(.5,72,.5);e.prev.copy(e.pos);e.vel.set(0,0,0);e.state='intro';
      return e;
    };
    const baseTick=elderTick;
    elderTick=function(e,dt){
      if(!e.introActive)return baseTick(e,dt);
      e.introT+=dt;const t=clamp(e.introT/DRAGON_INTRO,0,1),ease=t*t*(3-2*t),spin=t*Math.PI*7.5,r=23-17*ease;
      e.pos.set(.5+Math.cos(spin)*r,166-54*ease+Math.sin(spin*1.8)*8*(1-t),.5+Math.sin(spin)*r);
      e.prev.copy(e.pos);e.yaw=spin+Math.PI/2;e.vel.set(0,0,0);
      if(e.introFx){e.introFx.rotation.y=-spin*.55;for(const ring of e.introFx.children){ring.rotation.z+=dt*(ring.userData.phase+1)*.2;ring.material.opacity=.32+.28*Math.sin(e.introT*2+ring.userData.phase);}}
      if(Math.random()<dt*32){const a=Math.random()*Math.PI*2,d=5+Math.random()*15;emitParticle(.5+Math.cos(a)*d,70+Math.random()*48,.5+Math.sin(a)*d,(Math.random()-.5)*1.5,1+Math.random()*4,(Math.random()-.5)*1.5,Math.random()<.5?TEX.amethyst_block:TEX.portal,.12,.9);}
      if(e.introT>=DRAGON_INTRO){e.introActive=false;e.state='circle';e.stT=0;e.vel.set(0,0,0);if(e.introFx){e.model.g.remove(e.introFx);e.introFx=null;}toast('THE ELDER DRAGON HAS DESCENDED');sfx.explode?.(14,1.2);for(let i=0;i<36;i++)emitParticle(.5,112,.5,(Math.random()-.5)*9,Math.random()*7,(Math.random()-.5)*9,TEX.portal,.28,1.4);}
    };
  }
  function updateDragonEntrance(dt){/* ticked by elderTick on the authoritative simulation */}

  /* ---- 6. Juggernaut: layered armor, a reinforced power core and hazard detail ---- */
  {
    const J=MOB_SPECS.juggernaut;
    const body=J.parts.find(p=>p.id==='body');
    if(body){body.c=[104,103,82];body.f={
      sides:(P,w,h,R)=>{for(let y=1;y<h;y+=3)for(let x=0;x<w;x++)P(x,y,[50,56,48]);for(let i=0;i<w*h/7;i++)P(R()*w,R()*h,R()<.5?[72,83,61]:[133,128,94]);},
      front:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,R()<.5?[81,88,67]:[116,112,83]);rectP(P,1,2,w-2,1,[38,42,40]);rectP(P,2,4,w-4,4,[58,65,56]);for(let x=1;x<w;x+=3)rectP(P,x,0,1,h,[150,130,65]);rectP(P,3,5,4,1,[250,190,55]);}
    };}
    J.parts.push(
      {id:'chest_armor',parent:'body',pivot:[0,6,3.55],box:[-4.7,-3.7,0,9.4,7.4,.75],c:[74,82,70],f:{front:(P,w,h)=>{rectP(P,0,0,w,1,[30,34,31]);rectP(P,0,h-1,w,1,[30,34,31]);for(let x=0;x<w;x+=3)rectP(P,x,2,1,h-4,[115,119,90]);rectP(P,Math.floor(w/2)-1,2,2,3,[255,178,55]);}}},
      {id:'core_housing',parent:'chest_armor',pivot:[0,0,.8],box:[-1.4,-1.1,0,2.8,2.2,.45],c:[35,47,51],f:{front:(P,w,h)=>{rectP(P,1,1,w-2,h-2,[255,155,45]);P(1,1,[255,235,150]);}}},
      {id:'shoulderR',parent:'body',pivot:[-5.5,10,0],box:[-3,-2,-4,6,5,8],c:[82,88,72],f:{top:(P,w,h)=>{rectP(P,0,0,w,2,[38,43,39]);for(let x=0;x<w;x+=3)rectP(P,x,3,1,h-3,[202,170,70]);}}},
      {id:'shoulderL',parent:'body',pivot:[5.5,10,0],box:[-3,-2,-4,6,5,8],c:[82,88,72],f:{top:(P,w,h)=>{rectP(P,0,0,w,2,[38,43,39]);for(let x=0;x<w;x+=3)rectP(P,x,3,1,h-3,[202,170,70]);}}},
      {id:'filterL',parent:'head',pivot:[-2.5,1,4],box:[-1,-2,0,2,4,2],c:[57,64,61],f:{front:(P,w,h)=>{for(let y=0;y<h;y+=2)rectP(P,0,y,w,1,[164,170,145]);}}},
      {id:'filterR',parent:'head',pivot:[2.5,1,4],box:[-1,-2,0,2,4,2],c:[57,64,61],f:{front:(P,w,h)=>{for(let y=0;y<h;y+=2)rectP(P,0,y,w,1,[164,170,145]);}}},
      {id:'belt',parent:'body',pivot:[0,2,0],box:[-5.2,-.5,-4,10.4,1.1,8],c:[39,41,38],f:{front:(P,w,h)=>{for(let x=0;x<w;x+=3)rectP(P,x,0,1,h,[194,155,66]);}}},
      {id:'pouchR',parent:'body',pivot:[-4.3,1,2.8],box:[-1.2,-2,-.2,2.4,3,2],c:[91,83,57]},
      {id:'pouchL',parent:'body',pivot:[4.3,1,2.8],box:[-1.2,-2,-.2,2.4,3,2],c:[91,83,57]},
      {id:'kneeR',parent:'legR',pivot:[0,-6,0],box:[-3.2,-2,-3.2,6.4,4,6.4],c:[77,84,70],f:{front:(P,w,h)=>rectP(P,1,1,w-2,h-2,[154,135,77])}},
      {id:'kneeL',parent:'legL',pivot:[0,-6,0],box:[-3.2,-2,-3.2,6.4,4,6.4],c:[77,84,70],f:{front:(P,w,h)=>rectP(P,1,1,w-2,h-2,[154,135,77])}}
    );
  }

  /* ---- 7. Helpful commands and command autocomplete ---- */
  {
    if(typeof COMMANDS!=='undefined'){
      COMMANDS.push(['/tesseract','shift [past|present|future|echo]','Shift the Tesseract’s physical time dimension']);
      const locate=COMMANDS.find(x=>x[0]==='/locate');if(locate)locate[1]='<fortress|bastion|nether_hut|nether_watchtower|soul_forge|piglin_prison|overworld_fortress|prison_camp|watchtower|ruined_tower|shrine|mountain_keep|sky_bridge|temple|shipwreck|silo|time_gate|time_nexus|tesseract_hypercube>'; 
      const dim=COMMANDS.find(x=>x[0]==='/dimension');if(dim)dim[1]='<overworld|nether|end|groundzero|outerend|tesseract>';
    }
    const base=command;
    command=function(line){
      const args=line.trim().split(/\s+/),cmd=(args[0]||'').toLowerCase(),want=(args[1]||'').toLowerCase();
      if(cmd==='/tesseract'){
        if(world.dimension!=='tesseract'){chatLine('Enter the Tesseract first with /dimension tesseract.');return true;}
        if(want!=='shift'&&want!=='phase'){chatLine('Usage: /tesseract shift [past|present|future|echo]');return true;}
        const names={past:0,present:1,future:2,echo:3},next=names[(args[2]||'').toLowerCase()];
        if(args[2]&&next===undefined){chatLine('Choose past, present, future or echo.');return true;}
        shiftTesseractPhase(next);return true;
      }
      if(cmd==='/locate'&&['fortress','bastion','overworld_fortress','prison_camp','watchtower','ruined_tower','shrine','mountain_keep','sky_bridge','nether_hut','nether_watchtower','soul_forge','piglin_prison','time_gate','time_nexus','tesseract_hypercube','temple','shipwreck','buried_treasure'].includes(want)){
        if(['fortress','bastion','nether_hut','nether_watchtower','soul_forge','piglin_prison'].includes(want)&&world.dimension!=='nether'||['overworld_fortress','prison_camp','watchtower','ruined_tower','shrine','mountain_keep','sky_bridge'].includes(want)&&world.dimension!=='overworld'||['time_gate','time_nexus','tesseract_hypercube'].includes(want)&&world.dimension!=='tesseract'){
          chatLine('That structure is not in this dimension.');return true;
        }
        const st=gen?.nearestStructure?.(player.pos.x,player.pos.z,want);
        if(!st){chatLine('No '+want.replaceAll('_',' ')+' was found in the searched area.');return true;}
        chatLine('Nearest '+want.replaceAll('_',' ')+': '+st.x+', '+st.y+', '+st.z+' ('+Math.round(Math.hypot(st.x-player.pos.x,st.z-player.pos.z))+' blocks away)');return true;
      }
      if(cmd==='/help'){const r=base(line);chatLine('Also: /dimension tesseract · /tesseract shift [past|present|future|echo] · /locate prison_camp|watchtower|mountain_keep|sky_bridge|nether_hut|soul_forge|piglin_prison');return r;}
      return base(line);
    };
  }

})();
