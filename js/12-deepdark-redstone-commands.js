/* =========================================================================
   12. DEEP DARK, REDSTONE EXPANSION, FEATURE SELECTOR & COMMANDS
   Generator 17 adds deterministic underground Ancient Cities.  This file is
   deliberately loaded last so it can extend the existing registries and
   wrap mature engine systems without rewriting their original behaviour.
   ========================================================================= */
(function(){
  'use strict';

  // -----------------------------------------------------------------------
  // Main-menu feature selector. Choices apply to newly created worlds; each
  // save stores its own feature flags so an existing world never changes
  // silently when the menu defaults are changed.
  // -----------------------------------------------------------------------
  function renderFeatureSelect(){
    const labels=[['tFeatureAtomic','Fallout / Atomic Age',CONFIG.featureAtomicAge!==false],['tFeatureDeepDark','Deep Dark & Warden',CONFIG.featureDeepDark!==false],['tFeatureRedstone','Expanded Redstone',CONFIG.featureRedstone!==false]];
    for(const [id,label,on] of labels){const b=$(id);if(b)b.textContent=label+': '+(on?'ON':'OFF');}
  }
  if($('bFeatures'))$('bFeatures').onclick=()=>{renderFeatureSelect();showScreen('features');};
  for(const [id,key] of [['tFeatureAtomic','featureAtomicAge'],['tFeatureDeepDark','featureDeepDark'],['tFeatureRedstone','featureRedstone']]){
    if($(id))$(id).onclick=()=>{CONFIG[key]=CONFIG[key]===false;saveSettings();renderFeatureSelect();};
  }
  if($('bFeaturesDone'))$('bFeaturesDone').onclick=()=>{saveSettings();showScreen('title');refreshTitle();};
  renderFeatureSelect();

  // -----------------------------------------------------------------------
  // Procedural pixel art for the newly registered blocks and the Warden.
  // -----------------------------------------------------------------------
  const C=(r,g,b)=>[r,g,b];
  makeTile('sculk',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let n=(x*13+y*7)%17;P(x,y,n<4?C(22,54,62):n<8?C(18,35,45):C(12,23,32));if((x*3+y*5)%19===0)P(x,y,C(36,180,153));}});
  makeTile('sculk_sensor',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let edge=x<2||x>13||y<2||y>13;P(x,y,edge?C(16,49,60):C(21,43,54));if((x-7.5)**2+(y-7.5)**2<20)P(x,y,((x+y)%3===0)?C(75,210,172):C(33,105,111));}for(let i=0;i<16;i+=4){P(i,7,C(125,250,204));P(i,8,C(125,250,204));}});
  makeTile('sculk_shrieker',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){P(x,y,(x<2||x>13||y<2||y>13)?C(23,43,51):C(13,25,34));if((x===4||x===11)&&(y===5||y===6))P(x,y,C(180,65,205));if(y===10&&x>4&&x<11)P(x,y,C(80,210,175));}});
  makeTile('sculk_catalyst',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){P(x,y,(x===0||y===0||x===15||y===15)?C(12,31,44):C(24,71,83));if((x+y)%6===0)P(x,y,C(73,204,173));if(x>5&&x<10&&y>5&&y<10)P(x,y,C(184,222,233));}});
  makeTile('reinforced_deepslate',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const edge=x<2||x>13||y<2||y>13;P(x,y,edge?C(36,43,49):C(62,68,73));if(x===3||x===12||y===3||y===12)P(x,y,C(108,119,126));}});
  makeTile('ancient_city_bricks',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const mortar=(y%4===3)||((x+(Math.floor(y/4)%2)*4)%8===7);P(x,y,mortar?C(31,40,46):C(51,59,65));if((x*7+y*11)%29===0)P(x,y,C(65,114,101));}});
  makeTile('comparator',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.abs(y-8);P(x,y,(x>2&&x<14&&d<2)?C(139,128,112):C(67,65,63));}for(const x of [4,8,12])for(let y=5;y<11;y++)P(x,y,C(213,61,46));});
  makeTile('observer',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){P(x,y,(x<2||x>13||y<2||y>13)?C(75,76,81):C(130,132,133));if(x>4&&x<11&&y>4&&y<11)P(x,y,C(42,46,52));}for(let y=6;y<10;y++)for(let x=6;x<10;x++)P(x,y,C(205,61,46));});
  makeTile('dropper',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){P(x,y,x<2||x>13||y<2||y>13?C(55,58,61):C(105,108,111));if((x-7.5)**2+(y-7.5)**2<16)P(x,y,C(39,42,45));}});
  makeTile('daylight_detector',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){P(x,y,x<2||x>13||y<2||y>13?C(87,62,40):C(153,111,64));if(x%4===0||y%4===0)P(x,y,C(207,166,104));}});
  makeTile('tripwire_hook',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,x>6&&x<10&&y>2&&y<14?C(175,170,158):C(81,73,65));for(let x=3;x<13;x++)P(x,7,C(186,181,168));});
  makeTile('mob_warden',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=C(18,31,40);if(y>3&&y<13&&x>3&&x<13)c=C(35,75,82);if(y>6&&y<10&&(x===5||x===10))c=C(54,219,176);if(y===8&&x>5&&x<10)c=C(13,20,29);if(y<3&&(x<3||x>12))c=C(19,44,52);P(x,y,c);}});

  // The Warden uses the existing skinned-box model system. It is large,
  // slow, durable, tracks vibrations, and has a short-range sonic attack.
  MOB_DEFS.warden={hp:500,w:.85,h:2.9,speed:1.35,color:[28,61,70],hostile:true,loot:[['sculk',2]],fireImmune:true};
  MOB_SPECS.warden={scale:1.05,parts:[
    {id:'body',pivot:[0,20,0],box:[-7,-2,-4,14,17,8],c:[28,65,74],f:{front:(P,w,h)=>{for(let x=2;x<w-2;x+=3)for(let y=2;y<h-2;y+=4)P(x,y,[45,119,121]);}}},
    {id:'chest',parent:'body',pivot:[0,8,4],box:[-4,-6,0,8,10,1],c:[18,35,44],f:{front:(P,w,h)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x+y)%3===0)P(x,y,[65,210,172]);}}},
    {id:'head',pivot:[0,34,0],box:[-6,-5,-5,12,10,10],c:[22,47,57],f:{front:(P,w,h)=>{for(let x=1;x<w-1;x++)P(x,6,[22,31,40]);for(const x of [2,8]){P(x,3,[71,235,184]);P(x+1,3,[71,235,184]);}}}},
    {id:'hornL',parent:'head',pivot:[-5,4,0],box:[-2,0,-2,3,9,3],c:[13,34,42]},
    {id:'hornR',parent:'head',pivot:[5,4,0],box:[-1,0,-2,3,9,3],c:[13,34,42]},
    {id:'armL',pivot:[-9,18,0],box:[-3,-15,-3,6,17,6],c:[25,57,66],limb:{amp:.12,phase:0}},
    {id:'armR',pivot:[9,18,0],box:[-3,-15,-3,6,17,6],c:[25,57,66],limb:{amp:.12,phase:Math.PI}},
    {id:'legL',pivot:[-4,3,0],box:[-3,-12,-3,6,13,6],c:[18,43,53],limb:{amp:.16,phase:0}},
    {id:'legR',pivot:[4,3,0],box:[-3,-12,-3,6,13,6],c:[18,43,53],limb:{amp:.16,phase:Math.PI}}
  ]};

  // -----------------------------------------------------------------------
  // New recipes and creative entries. Existing classic redstone remains as-is.
  // -----------------------------------------------------------------------
  try{
    shaped(['SQS','STS','SSS'],{S:[B.stone],Q:[B.quartz_block||B.redstone],T:[B.redstone_torch]},B.comparator);
    shaped(['CCC','CRC','CCC'],{C:[B.cobblestone],R:[B.redstone]},B.observer);
    shaped(['CCC','C C','CRC'],{C:[B.cobblestone],R:[B.redstone]},B.dropper);
    shaped(['PPP','PQP','PPP'],{P:PLANKS,Q:[B.quartz_block||B.glass]},B.daylight_detector);
    shaped(['S','I'],{S:[B.stick],I:[B.iron_ingot]},B.tripwire_hook,2);
    shaped(['SSS','SRS','SSS'],{S:[B.stone],R:[B.redstone]},B.sculk_sensor);
    for(const id of [B.sculk,B.sculk_sensor,B.sculk_shrieker,B.sculk_catalyst,B.reinforced_deepslate,B.ancient_city_bricks,B.comparator,B.observer,B.dropper,B.daylight_detector,B.tripwire_hook])if(!CREATIVE_TABS[2].items.includes(id))CREATIVE_TABS[2].items.push(id);
  }catch(e){console.warn('Optional Deep Dark/redstone recipes could not be registered',e);}

  // -----------------------------------------------------------------------
  // Sc​​ulk vibration network and Warden warnings.
  // -----------------------------------------------------------------------
  const sensorUntil=new Map(),shriekerCooldown=new Map(),deviceOutput=new Map(),observerUntil=new Map();
  let lastFootstep=0,lastPlayerVibration=null,lastDaylightScan=0;
  const keyAt=(x,y,z)=>posKey(x,y,z);
  function pulseDevice(x,y,z,ticks=8){const k=keyAt(x,y,z);deviceOutput.set(k,{power:15,until:(entityClock?.tick||0)+ticks});queueRedstone(x,y,z);}
  function tryWarden(x,y,z){
    if(!world.features?.deepDark||entities.some(e=>e.kind==='warden'&&!e.dead&&e.pos.distanceToSquared(new THREE.Vector3(x,y,z))<900))return false;
    let spot=null;
    for(let r=4;r<=11&&!spot;r++)for(let a=0;a<12;a++){const ang=a*Math.PI/6,px=Math.floor(x+Math.cos(ang)*r),pz=Math.floor(z+Math.sin(ang)*r);for(let py=Math.max(2,Math.floor(y)-5);py<=Math.min(CH-4,Math.floor(y)+5);py++)if(isSolidAt(px,py-1,pz)&&world.getBlock(px,py,pz)===0&&world.getBlock(px,py+1,pz)===0&&world.getBlock(px,py+2,pz)===0){spot={x:px+.5,y:py,z:pz+.5};break;}if(spot)break;}
    if(!spot)return false;const e=spawnMob('warden',spot.x,spot.y,spot.z,{persistent:true,warningSpawn:true});if(e){e.targetX=player.pos.x;e.targetY=player.pos.y;e.targetZ=player.pos.z;toast('Something ancient has awakened beneath the city…');return true;}return false;
  }
  function emitVibration(x,y,z,kind='movement'){
    if(!world.features?.deepDark||world.dimension!=='overworld'||gameState!=='playing')return;
    const r=8,rr=r*r;
    for(let dy=-r;dy<=r;dy++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
      const d2=dx*dx+dy*dy+dz*dz;if(d2>rr)continue;const bx=Math.floor(x)+dx,by=Math.floor(y)+dy,bz=Math.floor(z)+dz,id=world.getBlock(bx,by,bz);if(id!==B.sculk_sensor&&id!==B.sculk_shrieker)continue;
      if(id===B.sculk_sensor){sensorUntil.set(keyAt(bx,by,bz),(entityClock.tick||0)+32);pulseDevice(bx,by,bz,32);if(entityClock.tick%20===0)emitParticle(bx+.5,by+.8,bz+.5,0,.35,0,TEX.glowstone||TEX.smoke,.08,.5);}
      else {const k=keyAt(bx,by,bz),last=shriekerCooldown.get(k)||0;if((entityClock.tick||0)-last<160)continue;shriekerCooldown.set(k,entityClock.tick||1);pulseDevice(bx,by,bz,20);if(!world.sculkWarnings)world.sculkWarnings=0;world.sculkWarnings++;toast('Sculk shrieker warning '+Math.min(4,world.sculkWarnings)+'/4');if(world.sculkWarnings>=4){world.sculkWarnings=0;tryWarden(bx,by,bz);}}
    }
    lastPlayerVibration={x,y,z,t:(entityClock.tick||0),kind};
  }

  // Extend the live registry tests so new devices are discovered on chunk load.
  const baseIsRedstoneBlock=isRedstoneBlock;
  isRedstoneBlock=function(id){return baseIsRedstoneBlock(id)||id===B.sculk_sensor||id===B.sculk_shrieker||id===B.sculk_catalyst||id===B.comparator||id===B.observer||id===B.dropper||id===B.daylight_detector||id===B.tripwire_hook||id===B.redstone_block;};
  const basePowerAt=powerAt;
  powerAt=function(x,y,z,fromX=null,fromZ=null){
    const id=world.getBlock(x,y,z),k=keyAt(x,y,z),out=deviceOutput.get(k);
    if(out&&out.until>entityClock.tick)return out.power;
    if(id===B.redstone_block)return 15;
    if(id===B.daylight_detector){let v=Math.max(0,Math.round(Math.cos((dayTime-.25)*Math.PI*2)*15));if(weather.type==='rain')v=Math.max(0,v-3);if(weather.type==='thunder')v=Math.max(0,v-7);return v;}
    if(id===B.comparator)return out?.power||0;
    if(id===B.observer)return (observerUntil.get(k)||0)>entityClock.tick?15:0;
    return basePowerAt(x,y,z,fromX,fromZ);
  };
  const baseRedstoneCell=redstoneCell;
  redstoneCell=function(x,y,z,key){
    const id=world.getBlock(x,y,z),device=world.containers.get(key);
    if((id===B.sculk_sensor||id===B.sculk_shrieker||id===B.sculk_catalyst)&&world.features?.deepDark!==false)return;
    if(id===B.dropper&&device){
      if(world.features?.redstone===false)return;
      const powered=adjacentPower(x,y,z)>0;if(powered&&!device.powered){const slot=device.slots.findIndex(s=>s&&s.count>0);if(slot>=0){const st=device.slots[slot];spawnItem(st.id,1,x+.5,y+.5,z+.5,false,st);st.count--;if(st.count<=0)device.slots[slot]=null;onInventoryChange();sfx.pop();}}device.powered=powered;return;
    }
    if(id===B.comparator&&world.features?.redstone!==false){
      const d=SHAPE_DIR[BLOCKS[id]?.facing||0],rx=x-d[0],rz=z-d[1],rear=powerAt(rx,y,rz,x,z);let container=null;
      const ck=world.containers.get(keyAt(rx,y,rz));if(ck?.slots){const total=ck.slots.reduce((n,s)=>n+(s?.count||0),0),cap=ck.slots.length*64;container=total?Math.floor(1+14*total/cap):0;}
      let side=0;for(const [sx,sz] of [[-d[1],d[0]],[d[1],-d[0]]])side=Math.max(side,powerAt(x+sx,y,z+sz,x,z));
      const value=container===null?rear:(container>0?container:0),out=value>=side&&value>0?value:0,k=keyAt(x,y,z),prev=deviceOutput.get(k)?.power||0;
      if(out!==prev){if(out)deviceOutput.set(k,{power:out,until:entityClock.tick+999999});else deviceOutput.delete(k);wakeRedstone(x,y,z);}return;
    }
    if(id===B.tripwire_hook&&world.features?.redstone!==false){const p=player.pos,on=Math.abs(p.x-(x+.5))<.8&&Math.abs(p.z-(z+.5))<.8&&p.y>=y-.25&&p.y<y+1.6,k=keyAt(x,y,z),prev=deviceOutput.get(k)?.power||0;if(on&&!prev){deviceOutput.set(k,{power:15,until:entityClock.tick+6});wakeRedstone(x,y,z);}else if(!on&&prev){deviceOutput.delete(k);wakeRedstone(x,y,z);}return;}
    if(id===B.daylight_detector&&world.features?.redstone!==false){const k=keyAt(x,y,z),n=powerAt(x,y,z),prev=redstoneDevices.get(k);if(prev!==n){redstoneDevices.set(k,n);wakeRedstone(x,y,z);}return;}
    if(id===B.observer&&world.features?.redstone!==false){return;}
    baseRedstoneCell(x,y,z,key);
  };

  // A player movement is one vibration, not a frame-by-frame sensor spam.
  const baseUpdatePlayer=updatePlayer;
  updatePlayer=function(dt){const before=player.pos.clone();baseUpdatePlayer(dt);if(gameState!=='playing')return;const dx=player.pos.x-before.x,dy=player.pos.y-before.y,dz=player.pos.z-before.z,dist=Math.hypot(dx,dy,dz),now=performance.now();if(dist>.62&&now-lastFootstep>180){lastFootstep=now;emitVibration(player.pos.x,player.pos.y+.15,player.pos.z,player.sneaking?'sneak':'step');}};

  // Observe block changes in front of observer faces and announce vibrations.
  const baseSetBlock=world.setBlock;
  world.setBlock=function(x,y,z,id,record=true){
    const old=this.getBlock(x,y,z);baseSetBlock.call(this,x,y,z,id,record);
    if(record&&old!==id&&gameState==='playing'){
      if(id!==B.sculk_sensor&&id!==B.sculk_shrieker&&id!==B.sculk_catalyst)emitVibration(x+.5,y+.5,z+.5,'block');
      if(world.features?.redstone!==false){for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const ox=x+dx,oy=y+dy,oz=z+dz;if(world.getBlock(ox,oy,oz)!==B.observer)continue;const f=SHAPE_DIR[BLOCKS[B.observer]?.facing||0];if(x===ox+f[0]&&z===oz+f[1]&&y===oy){const k=keyAt(ox,oy,oz);observerUntil.set(k,entityClock.tick+4);deviceOutput.set(k,{power:15,until:entityClock.tick+4});queueRedstone(ox,oy,oz);}}}
    }
  };

  const baseTickRedstone=tickRedstone;
  tickRedstone=function(dt){
    baseTickRedstone(dt);
    if(world.features?.redstone!==false&&entityClock.tick%4===0)for(const c of world.chunks.values())if(c.redstoneCells)for(const i of c.redstoneCells){const id=c.data[i];if(id===B.tripwire_hook){const x=c.cx*16+(i&15),y=i>>8,z=c.cz*16+((i>>4)&15);queueRedstone(x,y,z);}}
    for(const [k,o] of deviceOutput)if(o.until<=entityClock.tick){deviceOutput.delete(k);const [x,y,z]=k.split(',').map(Number);queueRedstone(x,y,z);}
    for(const [k,t] of observerUntil)if(t<=entityClock.tick)observerUntil.delete(k);
    if(world.features?.redstone!==false&&entityClock.tick-lastDaylightScan>20){lastDaylightScan=entityClock.tick;for(const c of world.chunks.values())if(c.redstoneCells)for(const i of c.redstoneCells){if(c.data[i]!==B.daylight_detector)continue;const x=c.cx*16+(i&15),y=i>>8,z=c.cz*16+((i>>4)&15),k=keyAt(x,y,z),n=powerAt(x,y,z),old=redstoneDevices.get(k);if(old!==n){redstoneDevices.set(k,n);queueRedstone(x,y,z);for(const d of FLUID_DIR)queueRedstone(x+d[0],y+d[1],z+d[2]);}}}
  };

  // Warden behavior: it follows recent sound positions and can release a
  // short sonic pulse through walls at medium range. It is not a fast chaser.
  const baseTickHostile=tickHostile;
  tickHostile=function(e,dt,dist){
    if(e.kind!=='warden'){baseTickHostile(e,dt,dist);return;}
    const p=e.pos,T=hostileTarget(p),pp=T.pos,dx=pp.x-p.x,dy=pp.y-p.y,dz=pp.z-p.z,d2=dx*dx+dy*dy+dz*dz;
    e.attackT=Math.max(0,(e.attackT||0)-dt);e.sonarT=Math.max(0,(e.sonarT||0)-dt);
    if(d2<42*42&&T.active){e.targetX=pp.x;e.targetY=pp.y;e.targetZ=pp.z;e.memT=8;}else e.memT=Math.max(0,(e.memT||0)-dt);
    let speed=0;if(e.memT>0){const tx=e.targetX??pp.x,tz=e.targetZ??pp.z,dd=Math.hypot(tx-p.x,tz-p.z);if(dd>2){e.yaw=Math.atan2(tx-p.x,tz-p.z);speed=dd<5?.55:MOB_DEFS.warden.speed;if(!navYaw(e,tx,Math.max(p.y,e.targetY||p.y),tz))speed=0;}}
    if(d2<4&&e.attackT<=0&&T.active){e.attackT=1.6;T.hurt(8,'warden',p);}
    else if(d2<20*20&&e.sonarT<=0&&T.active){e.sonarT=4.2;const hit=clearSight(p.x,p.y+1.5,p.z,pp.x,pp.y+1,pp.z)||d2<9*9;if(hit)T.hurt(6,'sonic_boom',p);for(let n=0;n<8;n++)emitParticle(p.x+dx*.35+(Math.random()-.5),p.y+1+dy*.3,p.z+dz*.35+(Math.random()-.5),dx*.04,.1,dz*.04,TEX.glowstone||TEX.smoke,.08,.5);}
    e.vel.x=Math.sin(e.yaw)*speed;e.vel.z=Math.cos(e.yaw)*speed;applyKnock(e,dt);
  };

  // Sculk catalysts convert nearby mob deaths into a small bloom of sculk.
  const baseHurtMob=hurtMob;
  hurtMob=function(e,amount){const before=e?.hp||0,r=baseHurtMob(e,amount);if(r&&e&&before>0&&e.hp<=0&&world.features?.deepDark!==false&&world.dimension==='overworld'){
      let best=null,bd=8*8;for(let dy=-4;dy<=4;dy++)for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++){const x=Math.floor(e.pos.x)+dx,y=Math.floor(e.pos.y)+dy,z=Math.floor(e.pos.z)+dz,d2=dx*dx+dy*dy+dz*dz;if(d2>bd)continue;if(world.getBlock(x,y,z)===B.sculk_catalyst){best={x,y,z};bd=d2;}}
      if(best)for(let n=0;n<6;n++){const x=best.x+((Math.random()*7)|0)-3,z=best.z+((Math.random()*7)|0)-3,y=best.y-1;const id=world.getBlock(x,y,z);if(id===B.stone||id===B.deepslate)world.setBlock(x,y,z,B.sculk,false);}
    }return r;};

  // -----------------------------------------------------------------------
  // Expanded commands. These operate only on loaded chunks and cap bulk edits
  // to keep a typo from freezing the browser or corrupting large worlds.
  // -----------------------------------------------------------------------
  const extraCommands=[
    ['/setblock','<x> <y> <z> <block> [replace|destroy|keep]','Set one block at absolute or relative coordinates'],
    ['/fill','<x1> <y1> <z1> <x2> <y2> <z2> <block> [replace|destroy|keep]','Fill up to 4096 blocks'],
    ['/clone','<x1> <y1> <z1> <x2> <y2> <z2> <x> <y> <z>','Clone up to 4096 loaded blocks'],
    ['/clear','[item] [count]','Remove matching items from your inventory'],
    ['/summon','<mob> [x y z]','Summon an entity by type'],
    ['/effect','give <effect> [seconds] | clear','Apply or clear a player effect'],
    ['/xp','add <points> | set <points> | query','Manage experience points'],
    ['/gamerule','<doDaylightCycle|doMobSpawning|keepInventory> <true|false>','Change a supported world rule'],
    ['/locate','<structure>','Find the nearest generated structure'],
    ['/teleport','<x> <y> <z>','Alias for /tp'],
    ['/setworldspawn','[x y z]','Set the world spawn point'],
    ['/execute','as @s run <command>','Run a command as yourself'],
    ['/say','<message>','Send a world chat message'],
    ['/particle','<glow|smoke|portal> [x y z]','Create a visual particle effect'],
    ['/enchant','<enchantment> [levels]','Enchant the held item using the existing enchanting rules'],
    ['/damage','[@s|@target] <amount> [cause]','Damage yourself or the mob you are looking at'],
    ['/playsound','<click|pop|fuse|xp|shoot|splash|thunder>','Play a supported game sound'],
    ['/title','<message>','Display a title-style notification'],
    ['/locate','biome <biome>','Search nearby terrain for a biome']
  ];
  for(const entry of extraCommands)if(!COMMANDS.some(c=>c[0]===entry[0]&&c[1]===entry[1]))COMMANDS.push(entry);
  for(const id of [B.redstone,B.redstone_block,B.wire,B.lever,B.button,B.pressure_plate,B.redstone_torch,B.redstone_lamp,B.repeater,B.piston,B.sticky_piston,B.dispenser,B.dropper,B.hopper,B.tnt,B.comparator,B.observer,B.daylight_detector,B.tripwire_hook,B.sculk_sensor])if(Number.isInteger(id)&&BLOCKS[id]&&!CREATIVE_TABS[2].items.includes(id))CREATIVE_TABS[2].items.push(id);
  const baseCommand=command;
  function numCoord(s,base){if(typeof s!=='string')return NaN;if(s.startsWith('~'))return base+(s.length>1?Number(s.slice(1)):0);return Number(s);}
  function blockArg(s){const id=B[s]??Number(s);return Number.isInteger(id)&&BLOCKS[id]?id:null;}
  function itemArg(s){const id=B[s]??Number(s);return Number.isInteger(id)&&itemDef(id)?id:null;}
  function setOne(x,y,z,id,mode='replace'){
    if(![x,y,z].every(Number.isFinite)||Math.abs(x)>500000||Math.abs(z)>500000||y<1||y>CH-2)return false;
    const old=world.getBlock(x,y,z);if(old<0)return false;if(mode==='keep'&&old!==B.air)return true;if(mode==='destroy'&&old!==B.air)spawnItem(BLOCKS[old]?.drop??old,1,x+.5,y,z+.5);
    world.setBlock(x,y,z,id);return true;
  }
  command=function(line){
    const a=line.trim().split(/\s+/),cmd=a.shift()?.toLowerCase(),p=player.pos;let message='',ok=true;
    if(cmd==='/setblock'){
      if(a.length<4){ok=false;}else{const x=Math.floor(numCoord(a[0],p.x)),y=Math.floor(numCoord(a[1],p.y)),z=Math.floor(numCoord(a[2],p.z)),id=blockArg(a[3]),mode=a[4]||'replace';ok=[x,y,z].every(Number.isFinite)&&id!==null&&['replace','destroy','keep'].includes(mode)&&setOne(x,y,z,id,mode);message='Block set';}
    }else if(cmd==='/fill'){
      if(a.length<7)ok=false;else{let [x1,y1,z1,x2,y2,z2]=a.slice(0,6).map((v,i)=>Math.floor(numCoord(v,[p.x,p.y,p.z,p.x,p.y,p.z][i])));const id=blockArg(a[6]),mode=a[7]||'replace';if(![x1,y1,z1,x2,y2,z2].every(Number.isFinite)||id===null||!['replace','destroy','keep'].includes(mode))ok=false;else{const lo=[Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2)],hi=[Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2)],count=(hi[0]-lo[0]+1)*(hi[1]-lo[1]+1)*(hi[2]-lo[2]+1);if(count>4096||lo[1]<1||hi[1]>=CH-1)ok=false;else{for(let y=lo[1];y<=hi[1]&&ok;y++)for(let z=lo[2];z<=hi[2]&&ok;z++)for(let x=lo[0];x<=hi[0];x++)if(world.getBlock(x,y,z)<0){ok=false;break;}if(ok){let done=0;for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(let x=lo[0];x<=hi[0];x++)if(setOne(x,y,z,id,mode))done++;ok=done===count;message='Filled '+done+' blocks';}}}}
    }else if(cmd==='/clone'){
      if(a.length<9)ok=false;else{const v=a.slice(0,9).map((s,i)=>Math.floor(numCoord(s,[p.x,p.y,p.z,p.x,p.y,p.z,p.x,p.y,p.z][i]))),[x1,y1,z1,x2,y2,z2,tx,ty,tz]=v,lo=[Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2)],hi=[Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2)],count=(hi[0]-lo[0]+1)*(hi[1]-lo[1]+1)*(hi[2]-lo[2]+1);if(!v.every(Number.isFinite)||count>4096||ty<1||ty+(hi[1]-lo[1])>=CH-1)ok=false;else{const snap=[];for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(let x=lo[0];x<=hi[0];x++){const id=world.getBlock(x,y,z);if(id<0){ok=false;break;}snap.push(id);}if(ok){for(let y=0;y<=hi[1]-lo[1]&&ok;y++)for(let z=0;z<=hi[2]-lo[2]&&ok;z++)for(let x=0;x<=hi[0]-lo[0];x++)if(world.getBlock(tx+x,ty+y,tz+z)<0){ok=false;break;}if(ok){let i=0;for(let y=0;y<=hi[1]-lo[1];y++)for(let z=0;z<=hi[2]-lo[2];z++)for(let x=0;x<=hi[0]-lo[0];x++)world.setBlock(tx+x,ty+y,tz+z,snap[i++]);message='Cloned '+count+' blocks';}}}}
    }else if(cmd==='/clear'){
      if(a[0]==='@s')a.shift();const id=a[0]?itemArg(a[0]):null,count=Math.max(0,Math.min(2304,Number(a[1]||2304)));if(a[0]&&id===null)ok=false;else{let left=count,removed=0;for(let i=0;i<inv.slots.length&&left>0;i++){const st=inv.slots[i];if(!st||(id!==null&&st.id!==id))continue;const n=Math.min(left,st.count);st.count-=n;left-=n;removed+=n;if(st.count<=0)inv.slots[i]=null;}onInventoryChange();message='Removed '+removed+' items';}
    }else if(cmd==='/summon'){
      const kind=a[0],x=a.length>=4?numCoord(a[1],p.x):p.x+2,y=a.length>=4?numCoord(a[2],p.y):p.y,z=a.length>=4?numCoord(a[3],p.z):p.z+2;if(!MOB_DEFS[kind]||![x,y,z].every(Number.isFinite))ok=false;else{const e=spawnMob(kind,x,y,z,{persistent:true});ok=!!e;message=e?'Summoned '+kind:'Could not summon entity';}
    }else if(cmd==='/effect'){
      if(a[0]==='clear'){player.effects={};message='Cleared all effects';}else if(a[0]==='give'){const effect=a[1],seconds=Math.max(1,Math.min(3600,Number(a[2]||30)));if(!['speed','strength','night_vision','fire_resistance','stoneskin','chill','dolphins_grace','wither','pressure','spores','chronoshell','embertrail'].includes(effect)||!Number.isFinite(seconds))ok=false;else{player.effects=player.effects||{};player.effects[effect]=seconds;message='Effect '+effect+' for '+seconds+' seconds';}}else ok=false;
    }else if(cmd==='/xp'||cmd==='/experience'){
      if(a[0]==='query')message='Experience: '+player.xp+' points ('+xpLevel(player.xp)[0]+' levels)';else if((a[0]==='add'||a[0]==='set')&&Number.isInteger(Number(a[1]))&&Math.abs(Number(a[1]))<=100000){player.xp=a[0]==='add'?Math.max(0,player.xp+Number(a[1])):Math.max(0,Number(a[1]));message='Experience: '+player.xp+' points';}else ok=false;
    }else if(cmd==='/gamerule'){
      const key=a[0],value=a[1],rules=world.rules||(world.rules={doDaylightCycle:true,doMobSpawning:true,keepInventory:false});
      if(!['doDaylightCycle','doMobSpawning','keepInventory'].includes(key))ok=false;
      else if(value===undefined)message=key+' = '+rules[key];
      else if(!['true','false'].includes(value))ok=false;
      else{rules[key]=value==='true';if(key==='doDaylightCycle')setWorldTime(dayTime,value!=='true');message=key+' = '+value;}
    }else if(cmd==='/enchant'){
      const name=a[0],times=Math.max(1,Math.min(3,Number(a[1]||1)));if(!Number.isInteger(times)||!ENCHANTMENTS[name])ok=false;else{let applied=0;for(let i=0;i<times;i++){if(!enchantHeld(name))break;applied++;}ok=applied>0;message=applied?('Applied '+name+' '+applied+' time(s)'):'Could not apply that enchantment';}
    }else if(cmd==='/damage'){
      let who='@s';if(a[0]==='@s'||a[0]==='@target')who=a.shift();const amount=Number(a[0]),cause=a[1]||'command';if(!Number.isFinite(amount)||amount<=0||amount>1000)ok=false;
      else if(who==='@target'){const e=raycastMob();ok=!!e&&hurtMob(e,amount);message=ok?'Damaged '+e.kind:'No mob is in reach';}
      else{damage(amount,cause);message='Took '+amount+' damage';}
    }else if(cmd==='/playsound'){
      const name=a[0],sound={click:()=>sfx.click(),pop:()=>sfx.pop(),fuse:()=>sfx.fuse(),xp:()=>sfx.xp(),shoot:()=>sfx.shoot(),splash:()=>sfx.splash(),thunder:()=>sfx.thunder()}[name];if(!sound)ok=false;else{sound();message='Played '+name;}
    }else if(cmd==='/title'){
      if(!a.length)ok=false;else{message=a.join(' ');toast(message);}
    }else if(cmd==='/locate'){
      const dim=world.dimension==='nether'?'nether':'overworld',f=makeGenMain(world.seed,B,dim==='nether'?(world.netherGen||16):(world.genVersion||17),dim,world.features||{});
      if(a[0]==='biome'){
        const wanted=(a[1]||'').toLowerCase().replaceAll(' ','_'),names=(f.BIOME_NAMES||[]).map(n=>String(n).toLowerCase().replaceAll(' ','_')),biome=names.indexOf(wanted);let found=null;
        if(biome<0)ok=false;else for(let r=0;r<=64&&!found;r++)for(let dz=-r;dz<=r&&!found;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const x=Math.round(player.pos.x+dx*32),z=Math.round(player.pos.z+dz*32);if(f.biomeAt(x,z)===biome){found={x,z};break;}}
        if(!found)ok=false;message=found?'biome '+wanted+': '+found.x+', '+found.z:'No nearby biome named '+wanted;
      }else{const type=(a[0]||'ancient_city').toLowerCase().replaceAll(' ','_'),st=f.nearestStructure(player.pos.x,player.pos.z,type);if(!st){ok=false;message='No '+type+' could be found nearby';}else message=type+': '+Math.round(st.x)+', '+Math.round(st.y||0)+', '+Math.round(st.z);}
    }else if(cmd==='/teleport'){
      return command('/tp '+a.join(' '));
    }else if(cmd==='/setworldspawn'){
      const x=a.length>=3?numCoord(a[0],p.x):p.x,y=a.length>=3?numCoord(a[1],p.y):p.y,z=a.length>=3?numCoord(a[2],p.z):p.z;if(![x,y,z].every(Number.isFinite)||y<1||y>CH-2)ok=false;else{world.spawn=[x,y,z];message='World spawn set';}
    }else if(cmd==='/say'||cmd==='/me'){
      message=(cmd==='/me'?'* ':'')+a.join(' ');
    }else if(cmd==='/particle'){
      const name=a[0],x=a.length>=4?numCoord(a[1],p.x):p.x,y=a.length>=4?numCoord(a[2],p.y):p.y,z=a.length>=4?numCoord(a[3],p.z):p.z,tex=name==='glow'?TEX.glowstone:name==='portal'?TEX.portal:TEX.smoke;if(!tex||!['glow','smoke','portal'].includes(name)||![x,y,z].every(Number.isFinite))ok=false;else{for(let i=0;i<12;i++)emitParticle(x+(Math.random()-.5),y+Math.random(),z+(Math.random()-.5),(Math.random()-.5),Math.random()*.5,(Math.random()-.5),tex,.08,.8);message='Particle emitted';}
    }else if(cmd==='/execute'){
      let i=0;while(a[i]==='as'||a[i]==='at'){if(a[i+1]!=='@s'){ok=false;break;}i+=2;}if(a[i]!=='run'||i+1>=a.length)ok=false;else return command(a.slice(i+1).join(' ').startsWith('/')?a.slice(i+1).join(' '):'/'+a.slice(i+1).join(' '));
    }else if(cmd==='/help'){
      chatLine('/setblock /fill /clone /clear /summon /effect /xp /gamerule /locate /teleport /setworldspawn /execute /say /particle /enchant /damage /playsound /title plus /gamemode /time /weather /tp /give /difficulty');return true;
    }else return baseCommand(line);
    chatLine(ok?(message||'Command complete'):'Invalid command, unloaded area, or command limit exceeded. Try /help.');return ok;
  };

  // Persist and enforce vanilla-style world rules.
  const baseTickHostileSpawns=tickHostileSpawns;
  tickHostileSpawns=function(dt){if(world.rules?.doMobSpawning===false)return;baseTickHostileSpawns(dt);};
  const baseDie=die;
  die=function(cause){
    if(!world.rules?.keepInventory||player.mode!=='survival')return baseDie(cause);
    const slots=inv.slots.map(st=>st?{...st}:null),hand=offhand[0]?{...offhand[0]}:null,armor=armorSlots.map(st=>st?{...st}:null),xp=player.xp;
    inv.slots.fill(null);offhand[0]=null;armorSlots.fill(null);
    const result=baseDie(cause);
    for(let i=0;i<slots.length;i++)inv.slots[i]=slots[i];offhand[0]=hand;for(let i=0;i<armor.length;i++)armorSlots[i]=armor[i];
    world.keepInventoryXP=xp;player.xp=xp;onInventoryChange();saveWorld();return result;
  };
  const baseRespawn=respawn;
  respawn=function(resume=true){const kept=world.rules?.keepInventory?world.keepInventoryXP:null,result=baseRespawn(resume);if(kept!==null&&kept!==undefined){player.xp=kept;world.keepInventoryXP=undefined;saveWorld();}return result;};

  // Add an explicit description of the new command group to the command UI.
  window.__minercraftV17={emitVibration,tryWarden,features:()=>world.features,deviceOutput};
})();
