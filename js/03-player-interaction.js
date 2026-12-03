"use strict";

/* =========================================================================
   9. PLAYER — input, physics, AABB collision, swimming
   ========================================================================= */
const keys = new Set();
const player = {
  pos:new THREE.Vector3(0,80,0), vel:new THREE.Vector3(), yaw:0, pitch:0,
  onGround:false, inWater:false, eyeInWater:false, sneaking:false, sprinting:false, flying:false,
  eye:1.62, health:20, air:300, fallStart:null, mode:'survival', walkDist:0, bob:0, hurtTime:0,
};
const PW=0.3, PH=1.8;
function isSolidAt(x,y,z){ const id=world.getBlock(x,y,z); return id<0 ? true : BLOCKS[id].solid; }
function collectBoxes(minX,minY,minZ,maxX,maxY,maxZ, out){
  out.length=0;
  for(let y=Math.floor(minY)-1;y<=Math.floor(maxY);y++)for(let z=Math.floor(minZ);z<=Math.floor(maxZ);z++)for(let x=Math.floor(minX);x<=Math.floor(maxX);x++){
    const id=world.getBlock(x,y,z);if(id>=0&&!BLOCKS[id].solid)continue;
    const boxes=id<0?FULL_SHAPE:shapeBoxes(id,x,y,z);
    for(const b of boxes){const x0=x+b[0],y0=y+b[1],z0=z+b[2],x1=x+b[3],y1=y+b[4],z1=z+b[5];if(x1>minX&&x0<maxX&&y1>minY&&y0<maxY&&z1>minZ&&z0<maxZ)out.push(x0,y0,z0,x1,y1,z1);}
  }
  return out;
}
const _boxes=[];
function moveAxis(p, axis, d, halfWidth=PW, height=PH){
  if(d===0) return 0;
  let minX=p.x-halfWidth, maxX=p.x+halfWidth, minY=p.y, maxY=p.y+height, minZ=p.z-halfWidth, maxZ=p.z+halfWidth;
  if(axis===0){ if(d>0) maxX+=d; else minX+=d; } else if(axis===1){ if(d>0) maxY+=d; else minY+=d; } else { if(d>0) maxZ+=d; else minZ+=d; }
  collectBoxes(minX,minY,minZ,maxX,maxY,maxZ,_boxes);
  const e=1e-4;
  for(let k=0;k<_boxes.length;k+=6){
    const bx=_boxes[k], by=_boxes[k+1], bz=_boxes[k+2],bx1=_boxes[k+3],by1=_boxes[k+4],bz1=_boxes[k+5];
    if(axis===0){ if(p.y+height<=by+e || p.y>=by1-e || p.z+halfWidth<=bz+e || p.z-halfWidth>=bz1-e) continue;
      if(d>0 && p.x+halfWidth<=bx+e) d=Math.min(d, bx-(p.x+halfWidth)-e); else if(d<0 && p.x-halfWidth>=bx1-e) d=Math.max(d, bx1-(p.x-halfWidth)+e); }
    else if(axis===1){ if(p.x+halfWidth<=bx+e || p.x-halfWidth>=bx1-e || p.z+halfWidth<=bz+e || p.z-halfWidth>=bz1-e) continue;
      if(d>0 && p.y+height<=by+e) d=Math.min(d, by-(p.y+height)-e); else if(d<0 && p.y>=by1-e) d=Math.max(d, by1-p.y+e); }
    else { if(p.y+height<=by+e || p.y>=by1-e || p.x+halfWidth<=bx+e || p.x-halfWidth>=bx1-e) continue;
      if(d>0 && p.z+halfWidth<=bz+e) d=Math.min(d, bz-(p.z+halfWidth)-e); else if(d<0 && p.z-halfWidth>=bz1-e) d=Math.max(d, bz1-(p.z-halfWidth)+e); }
  }
  if(axis===0) p.x+=d; else if(axis===1) p.y+=d; else p.z+=d;
  return d;
}
function hasGroundBelow(x,z){ // used for sneak edge protection
  collectBoxes(x-PW+0.001, player.pos.y-0.6, z-PW+0.001, x+PW-0.001, player.pos.y-0.01, z+PW-0.001, _boxes);
  return _boxes.length>0;
}
function blockAtFeet(off=0){ return world.getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y+off), Math.floor(player.pos.z)); }

let lastWTap=0, lastSpaceTap=0;
const events = { onLand:null, onStep:null, onJump:null, onSplash:null };
function updatePlayer(dt){
  const p=player, pos=p.pos;
  if(riding)return;
  const here = world.get(Math.floor(pos.x)>>4, Math.floor(pos.z)>>4);
  if(!here || !here.data || !here.meshed) return;     // wait for terrain

  const feet=blockAtFeet(0.1), body=blockAtFeet(0.9);
  const wasInWater = p.inWater;
  p.inWater = (feet>0&&(BLOCKS[feet].liquid||BLOCKS[feet].aquatic)) || (body>0&&(BLOCKS[body].liquid||BLOCKS[body].aquatic));
  const eyeB = world.getBlock(Math.floor(pos.x), Math.floor(pos.y+p.eye), Math.floor(pos.z));
  p.eyeInWater = eyeB>0 && !!(BLOCKS[eyeB].liquid||BLOCKS[eyeB].aquatic) && (pos.y+p.eye - Math.floor(pos.y+p.eye) < 0.9);
  if(p.inWater && !wasInWater && p.vel.y < -4 && events.onSplash) events.onSplash();

  // ---- input (arrow keys also look around)
  const lk=2.2*dt*CONFIG.sensitivity;
  if(keys.has('ArrowLeft')) p.yaw+=lk; if(keys.has('ArrowRight')) p.yaw-=lk;
  if(keys.has('ArrowUp')) p.pitch=Math.min(Math.PI/2-0.001,p.pitch+lk); if(keys.has('ArrowDown')) p.pitch=Math.max(-Math.PI/2+0.001,p.pitch-lk);
  let fwd = (keys.has('KeyW')?1:0) - (keys.has('KeyS')?1:0);
  let str = (keys.has('KeyD')?1:0) - (keys.has('KeyA')?1:0);
  const stick = touchMove.active&&!fwd&&!str;   // the on-screen joystick (section 49) is analog
  if(stick){ fwd=touchMove.f; str=touchMove.s; }
  p.sneaking = keys.has('ShiftLeft')||keys.has('ShiftRight');
  if(p.flying) p.sneaking=false;
  if(fwd<=0 || (p.sneaking&&!p.flying)) p.sprinting=false;
  const sinY=Math.sin(p.yaw), cosY=Math.cos(p.yaw);
  let wx = -sinY*fwd + cosY*str, wz = -cosY*fwd - sinY*str;
  const wl=Math.hypot(wx,wz); if(wl>0){ wx/=wl; wz/=wl; }
  let speed = 4.317*(stick?clamp(touchMove.mag*1.15,.3,1):1);
  if(p.flying) speed = p.mode!=='creative'&&p.mode!=='spectator'? (p.sprinting?15:8.5) : p.sprinting? 21.6 : 10.9;
  else if(p.inWater) speed = inLava()?1.6:3.1;   // water: brisk wading; lava stays thick
  else if(p.sneaking) speed = 1.31;
  else if(p.sprinting) speed = 5.612;
  if(!p.flying&&!p.inWater&&blockAtFeet(-.1)===B.soul_sand)speed*=.6;
  if(player.effects?.speed>0)speed*=1.4;
  if(player.effects?.stoneskin>0)speed*=.75;
  if(player.effects?.chill>0)speed*=.6;
  if(!p.flying)speed*=atomicMoveFactor();
  const control = p.flying ? 10 : (p.onGround ? 18 : (p.inWater? (inLava()?5:11) : 4));
  const k = 1-Math.exp(-control*dt);
  p.vel.x += (wx*speed + (p.kbx||0) - p.vel.x)*k;
  p.vel.z += (wz*speed + (p.kbz||0) - p.vel.z)*k;
  if(p.kbx||p.kbz){const f=Math.exp(-dt*(p.onGround?3.2:1.1));p.kbx*=f;p.kbz*=f;if(Math.hypot(p.kbx,p.kbz)<.05)p.kbx=p.kbz=0;}   // blast push (blastPlayer)

  // ---- vertical
  const jump = keys.has('Space');
  if(p.flying){
    const vy = (jump?1:0) - ((keys.has('ShiftLeft')||keys.has('ShiftRight'))?1:0);
    p.vel.y += (vy*8 - p.vel.y)*(1-Math.exp(-10*dt));
  } else if(p.inWater){
    const lav=inLava();p.vel.y -= (lav?9:7)*dt; p.vel.y *= Math.pow(lav?0.4:0.6, dt*2.5);   // water: lighter drag than lava
    if(jump){ p.vel.y = Math.min(p.vel.y + (lav?26:34)*dt, lav?3.2:4.3);
      // hop out of water onto a ledge
      const fx=pos.x+wx*0.5, fz=pos.z+wz*0.5;
      if(wl>0 && isSolidAt(Math.floor(fx),Math.floor(pos.y+0.4),Math.floor(fz)) && !isSolidAt(Math.floor(fx),Math.floor(pos.y+1.4),Math.floor(fz))) p.vel.y=6.5;
    }
    p.vel.y = Math.max(p.vel.y, -4);
  } else {
    const tPhase=world.dimension==='tesseract'?(world.tesseractPhase||0):1;
    const tGravity=world.dimension==='tesseract'?[8,18,-17,3][tPhase]:28;
    p.vel.y -= tGravity*dt;
    if(world.dimension==='tesseract'){if(tPhase===1)p.vel.x+=9*dt;else if(tPhase===3)p.vel.z-=9*dt;}
    if(p.vel.y < -60) p.vel.y = -60;
    if(jump && p.onGround){ p.vel.y = 8.7; p.onGround=false;
      if(p.sprinting){ p.vel.x += -sinY*1.6; p.vel.z += -cosY*1.6; }
      if(events.onJump) events.onJump(); }
  }

  const ladder=BLOCKS[feet]?.model==='ladder'||BLOCKS[body]?.model==='ladder';if(ladder&&!p.flying){p.vel.y=keys.has('KeyW')||fwd>.3||jump?3:p.sneaking?0:Math.max(-2,p.vel.y);p.fallStart=null;}
  // ---- move with collision (sub-stepped)
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(p.vel.x),Math.abs(p.vel.y),Math.abs(p.vel.z))*dt/0.45));
  const sdt = dt/steps; let landed=false; const startY=pos.y;
  for(let s=0;s<steps;s++){
    const dy = p.vel.y*sdt, my = moveAxis(pos,1,dy);
    if(my!==dy){ if(dy<0){ landed=true; } p.vel.y=0; }
    let dx = p.vel.x*sdt, dz=p.vel.z*sdt;
    if(p.sneaking && p.onGround && !p.flying){
      while(dx!==0 && !hasGroundBelow(pos.x+dx,pos.z)){ dx = Math.abs(dx)<0.02?0:dx*0.5; }
      while(dz!==0 && !hasGroundBelow(pos.x,pos.z+dz)){ dz = Math.abs(dz)<0.02?0:dz*0.5; }
      while(dx!==0 && dz!==0 && !hasGroundBelow(pos.x+dx,pos.z+dz)){ dx*=0.5; dz*=0.5; if(Math.abs(dx)<0.02){dx=0;} }
    }
    let mx=moveAxis(pos,0,dx);
    if(mx!==dx&&p.onGround&&!p.sneaking){const sx=pos.x,sy=pos.y,sz=pos.z,up=moveAxis(pos,1,.6);if(up>.59){const extra=moveAxis(pos,0,dx-mx);mx+=extra;}moveAxis(pos,1,-up);if(mx!==dx){pos.x=sx;pos.y=sy;pos.z=sz;}}
    if(mx!==dx){ p.vel.x=0; if(p.sprinting && Math.abs(dx)>0.001) p.sprinting=false; }
    let mz=moveAxis(pos,2,dz);
    if(mz!==dz&&p.onGround&&!p.sneaking){const sx=pos.x,sy=pos.y,sz=pos.z,up=moveAxis(pos,1,.6);if(up>.59){const extra=moveAxis(pos,2,dz-mz);mz+=extra;}moveAxis(pos,1,-up);if(mz!==dz){pos.x=sx;pos.y=sy;pos.z=sz;}}
    if(mz!==dz){ p.vel.z=0; }
  }
  const wasGround=p.onGround;
  p.onGround = landed || (p.vel.y===0 && collectBoxes(pos.x-PW+0.001,pos.y-0.05,pos.z-PW+0.001,pos.x+PW-0.001,pos.y-0.01,pos.z+PW-0.001,_boxes).length>0);
  if(p.onGround && p.flying && p.mode==='creative') p.flying=false;

  // ---- fall tracking
  if(p.onGround || p.inWater || p.flying){
    if(p.fallStart!==null && p.onGround && !wasGround && events.onLand) events.onLand(p.fallStart-pos.y);
    p.fallStart=null;
  } else if(p.fallStart===null || pos.y>p.fallStart) p.fallStart=pos.y;

  // ---- footsteps / bob
  const hs = Math.hypot(pos.x-p._lx||0, pos.z-p._lz||0);
  if(p.onGround && !p.inWater){ p.walkDist += Math.hypot(p.vel.x,p.vel.z)*dt; }
  if(p.walkDist > (p.sprinting?2.2:1.8)){ p.walkDist=0; if(events.onStep) events.onStep(); }
  if(world.dimension==='end'&&pos.y < -30&&p.mode!=='spectator'){p.endVoidT=(p.endVoidT||0)+dt;if(p.endVoidT>=1.05&&gameState!=='dead'){p.endVoidT=0;die('void');}}
  else if(pos.y < -30){ if(p.mode==='survival'){ p.voidT=(p.voidT||0)+dt; if(p.voidT>.5){ p.voidT=0; damage(4,'void'); } if(pos.y<-90){ pos.y=-90; p.vel.y=0; } } else { pos.y = 100; p.vel.set(0,0,0); } }
  if(pos.y>=-30)p.endVoidT=0;
  void hs; void startY;
}
function updateCamera(dt){
  const p=player;
  const targetEye = p.sneaking&&!p.flying ? 1.32 : 1.62;
  p.eye += (targetEye-p.eye)*(1-Math.exp(-dt*14));
  const hv = Math.hypot(p.vel.x,p.vel.z);
  p.bob += (p.onGround? hv : 0)*dt*1.8;
  const bobAmt = p.onGround ? Math.min(hv/5.6,1)*0.045 : 0;
  camera.position.set(p.pos.x + Math.cos(p.yaw)*Math.sin(p.bob)*bobAmt*0.6, p.pos.y + p.eye + Math.abs(Math.cos(p.bob))*bobAmt, p.pos.z - Math.sin(p.yaw)*Math.sin(p.bob)*bobAmt*0.6);
  camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  updateThirdPerson(dt);
  const targetFov = CONFIG.fov * (p.sprinting? 1.12 : 1) * (p.flying&&p.sprinting?1.05:1) * spyglassFactor();
  if(Math.abs(camera.fov-targetFov)>0.01){ camera.fov += (targetFov-camera.fov)*(1-Math.exp(-dt*10)); camera.updateProjectionMatrix(); }
}

/* ---- pointer lock & keyboard ---- */
let locked=false, gameState='title';   // title | playing | paused | inventory | dead
let noLock=false;   // fallback when the page is not allowed to capture the mouse
// Once capture has worked, later failures are transient (browsers refuse to re-lock for
// about a second after Esc, and key presses don't count as a click), so we never switch
// to the no-capture fallback after that; "Click to play" shows and the next click locks.
let lockWorked=false;
function enableNoLock(){ if(noLock||lockWorked) return; noLock=true; if(typeof toast==='function') toast('Mouse capture unavailable here: move the mouse (or use arrow keys) to look, Esc to pause'); }
// Esc that closes a menu/GUI must not also pause: remember when Esc closed a UI, defer the
// re-lock to Esc key-up, and ignore the lock loss / key repeat that follows within a short window.
let escUiAt=-1e9, escHeld=false, escLockPending=false;
const escGrace=()=>performance.now()-escUiAt<700;
document.addEventListener('keydown',e=>{if(e.code!=='Escape')return;escHeld=true;if(gameState!=='playing'&&gameState!=='title')escUiAt=performance.now();},true);
document.addEventListener('keyup',e=>{if(e.code!=='Escape')return;escHeld=false;if(escLockPending){escLockPending=false;if(gameState==='playing'&&!locked)requestLock();}},true);
addEventListener('blur',()=>{escHeld=false;});
function requestLock(fromGesture){
  if(noLock) return;
  if(escHeld&&!fromGesture){ escLockPending=true; return; }
  try{ const r=canvas.requestPointerLock(); if(r&&r.catch) r.catch(()=>{ if(fromGesture&&gameState==='playing')enableNoLock(); }); }catch(e){ if(fromGesture&&gameState==='playing')enableNoLock(); }
  // some embedded views ignore the request silently: fall back if nothing happened
  if(fromGesture) setTimeout(()=>{ if(!locked && !lockWorked && gameState==='playing' && document.hasFocus()) enableNoLock(); }, 1500);
}
document.addEventListener('pointerlockerror', ()=>{ if(gameState==='playing'&&lastLockGesture&&performance.now()-lastLockGesture<1000) enableNoLock(); });
let lastLockGesture=0;
document.addEventListener('pointerlockchange', ()=>{
  locked = document.pointerLockElement===canvas;
  if(locked){ lockWorked=true; noLock=false; }
  if(locked&&gameState!=='playing'&&gameState!=='photo'){document.exitPointerLock();return;}
  if(!locked&&gameState==='photo'&&!noLock){photoExit(true);return;}
  if(!locked && gameState==='playing' && !noLock && !escGrace()){ setState('paused'); if(typeof saveWorld==='function') saveWorld(); }
});
document.addEventListener('mousemove', (e)=>{
  if(!(locked||noLock) || gameState!=='playing') return;
  const s = 0.0022*CONFIG.sensitivity;
  player.yaw -= e.movementX*s; player.pitch -= e.movementY*s;
  player.pitch = clamp(player.pitch, -Math.PI/2+0.001, Math.PI/2-0.001);
});
document.addEventListener('keydown', (e)=>{
  if(gameState!=='playing') return;
  if(e.code==='KeyW' && !e.repeat){ const t=performance.now(); if(t-lastWTap<300 && !player.sneaking) player.sprinting=true; lastWTap=t; }
  if((e.code==='ControlLeft'||e.code==='ControlRight') && keys.has('KeyW') && !player.sneaking) player.sprinting=true;
  if(e.code==='KeyW' && (keys.has('ControlLeft')||keys.has('ControlRight')) && !player.sneaking) player.sprinting=true;
  if(e.code==='Space' && !e.repeat && player.mode==='creative'){ const t=performance.now(); if(t-lastSpaceTap<300){ player.flying=!player.flying; player.vel.y=0; } lastSpaceTap=t; }
  keys.add(e.code);
  if(['Space','Tab','F3'].includes(e.code)) e.preventDefault();
});
document.addEventListener('keyup', (e)=>{ keys.delete(e.code); if(e.key==='Shift'||/^Shift/.test(e.code)){keys.delete('ShiftLeft');keys.delete('ShiftRight');} });
// Shift is read from the modifier state too: some keyboards, remote desktops and IMEs send Shift with an
// empty/'Unidentified' code, and a Shift already held when a menu closes or the window regains focus never
// fires a keydown. Every trusted key/mouse event carries shiftKey, so keep 'ShiftLeft' in step with it.
function syncShift(e){if(!e.isTrusted||gameState!=='playing'||touchUI?.sneak||PAD?.on)return;
 if(e.shiftKey)keys.add(keys.has('ShiftRight')?'ShiftRight':'ShiftLeft');else if(e.type==='keydown'||e.type==='keyup'){keys.delete('ShiftLeft');keys.delete('ShiftRight');}}   // mouse events only ever add it: synthetic moves can report a stale false
for(const t of ['keydown','keyup','mousemove','mousedown','mouseup','wheel'])document.addEventListener(t,e=>{if((t==='keyup'||t==='keydown')&&(e.key==='Shift'||/^Shift/.test(e.code))){if(t==='keydown'&&gameState==='playing')keys.add(e.code&&/^Shift/.test(e.code)?e.code:'ShiftLeft');return;}syncShift(e);},{passive:true});   // Shift's own events speak for themselves
addEventListener('blur', ()=>keys.clear());

/* =========================================================================
   10a. INVENTORY MODEL (36 slots: 0-8 hotbar, 9-35 main)
   ========================================================================= */
const inv = {
  slots: new Array(36).fill(null), sel: 0,
  held(){ return this.slots[this.sel]; },
  heldId(){ const s=this.slots[this.sel]; return s?s.id:0; },
  add(id, count=1,source=null){
    // merge into existing stacks (hotbar first), then empty slots
    for(let pass=0;pass<2 && count>0;pass++) for(let i=0;i<36 && count>0;i++){
      const s=this.slots[i];
      if(pass===0 && s && stacksMatch(s,makeStack(id,1,source)) && s.count<maxStack(id)){ const n=Math.min(count, maxStack(id)-s.count); s.count+=n; count-=n; }
      if(pass===1 && !s){ const n=Math.min(count,maxStack(id)); this.slots[i]=makeStack(id,n,source); count-=n; }
    }
    if(typeof onInventoryChange==='function') onInventoryChange();
    return count;   // leftover
  },
  consumeHeld(n=1){ const s=this.slots[this.sel]; if(!s) return; s.count-=n; if(s.count<=0) this.slots[this.sel]=null; if(typeof onInventoryChange==='function') onInventoryChange(); },
};

/* =========================================================================
   10b. INTERACTION — raycast, outline, breaking (hardness + tools), placing
   ========================================================================= */
const REACH = 5;
const _rd = new THREE.Vector3();
function raycastBlock(maxDist,includeLiquids=false){
  camera.getWorldDirection(_rd);
  if(cameraMode>0)_rd.set(-Math.sin(player.yaw)*Math.cos(player.pitch),Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch));
  const ox=cameraMode>0?player.pos.x:camera.position.x, oy=cameraMode>0?player.pos.y+player.eye:camera.position.y, oz=cameraMode>0?player.pos.z:camera.position.z, dx=_rd.x, dy=_rd.y, dz=_rd.z;
  let x=Math.floor(ox), y=Math.floor(oy), z=Math.floor(oz);
  const sx=dx>0?1:-1, sy=dy>0?1:-1, sz=dz>0?1:-1;
  const tdx=Math.abs(1/dx), tdy=Math.abs(1/dy), tdz=Math.abs(1/dz);
  let tmx = dx!==0 ? (dx>0? x+1-ox : ox-x)*tdx : Infinity;
  let tmy = dy!==0 ? (dy>0? y+1-oy : oy-y)*tdy : Infinity;
  let tmz = dz!==0 ? (dz>0? z+1-oz : oz-z)*tdz : Infinity;
  let nx=0,ny=0,nz=0, t=0;
  while(t<=maxDist){
    const id=world.getBlock(x,y,z);
    if(id>0 && (includeLiquids||!BLOCKS[id].liquid)){const hit=shapeRayHit(id,x,y,z,ox,oy,oz,dx,dy,dz,maxDist);if(hit)return {x,y,z,id,...hit};}
    if(tmx<tmy && tmx<tmz){ x+=sx; t=tmx; tmx+=tdx; nx=-sx; ny=0; nz=0; }
    else if(tmy<tmz){ y+=sy; t=tmy; tmy+=tdy; nx=0; ny=-sy; nz=0; }
    else { z+=sz; t=tmz; tmz+=tdz; nx=0; ny=0; nz=-sz; }
  }
  return null;
}
function blockBox(id){ // selection box [x0,y0,z0,x1,y1,z1]
  const b=BLOCKS[id];
  if(SHAPE_CACHE[id]){const boxes=SHAPE_CACHE[id];let x0=1,y0=2,z0=1,x1=0,y1=0,z1=0;for(const r of boxes){x0=Math.min(x0,r[0]);y0=Math.min(y0,r[1]);z0=Math.min(z0,r[2]);x1=Math.max(x1,r[3]);y1=Math.max(y1,r[4]);z1=Math.max(z1,r[5]);}return [x0,y0,z0,x1,y1,z1];}
  if(b.model==='farmland')return [0,0,0,1,.9375,1];
  if(b.plant) return [0.15,0,0.15,0.85,b.plantHeight||.8,0.85];
  if(b.model==='torch') return [0.4,0,0.4,0.6,0.62,0.6];
  if(b.model==='flat') return [0,0,0,1,0.1,1];
  return [0,0,0,1,1,1];
}
// outline
const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)), new THREE.LineBasicMaterial({color:0x000000, transparent:true, opacity:0.5}));
outline.visible=false; scene.add(outline);
// crack overlay (10 destroy stages)
let crackMats=[];
const crackMesh = new THREE.Mesh(new THREE.BoxGeometry(1.004,1.004,1.004));
crackMesh.visible=false; scene.add(crackMesh);
function makeCrackMats(){
  crackMats = [];
  for(let s=0;s<10;s++){ const t=new THREE.CanvasTexture(TILE_CANVAS['destroy_'+s]); t.magFilter=t.minFilter=THREE.NearestFilter; t.generateMipmaps=false;
    crackMats.push(new THREE.MeshBasicMaterial({map:t, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1, opacity:0.75})); }
  crackMesh.material=crackMats[0];
}

const mining = { x:0,y:0,z:0, id:0, progress:0, active:false, cooldown:0, hitTimer:0 };
const mouse = { left:false, right:false, rightTimer:0 };
let target = null;

function toolFor(blockId){ const h=inv.heldId(); const t=ITEMS[h]; return (t && t.tool && t.tool===BLOCKS[blockId].tool) ? t : null; }
function canHarvest(blockId){ const b=BLOCKS[blockId]; if(!b.needsTool) return true; const t=toolFor(blockId); return !!t && t.tier>=Math.max(1,b.minTier); }
function breakTime(blockId){
  const b=BLOCKS[blockId]; if(b.hardness<0) return Infinity; if(b.hardness===0) return 0.05;
  const t=toolFor(blockId); let time = b.hardness*(canHarvest(blockId)?1.5:5)/(t?t.speed:1);
  time/=1+(inv.held()?.en?.efficiency||0)*.35;
  if(player.eyeInWater) time*=5; if(!player.onGround && !player.flying && !player.inWater) time*=5;
  return time;
}
function settleColumn(x,y,z){ // sand & gravel fall into the gap; supported blocks pop off
  const above=world.getBlock(x,y+1,z);
  if(above>0 && (BLOCKS[above].plant || BLOCKS[above].model==='torch')){ breakBlock(x,y+1,z,true); return; }
  if(above===B.sand || above===B.gravel){
    let yy=y; while(yy>0 && world.getBlock(x,yy-1,z)===0) yy--;
    world.setBlock(x,y+1,z,0); world.setBlock(x,yy,z,above); settleColumn(x,y+1,z);
  }
}
function flowWater(x,y,z){wakeFluids(x,y,z);}
function breakBlock(x,y,z, silent){
  const id=world.getBlock(x,y,z); if(id<=0) return;
  if(world.dimension==='end'&&id===B.star_glass&&y>=70){ world.setBlock(x,y,z,0); explode(x+.5,y+.5,z+.5,3); return; }   // pillar crystal
  const harvest = canHarvest(id), b=BLOCKS[id],wartAge=world.plantAges.get(posKey(x,y,z))||0,pistonLoot=id>=240&&id<244&&pistonSticky.has(posKey(x,y,z))?B.sticky_piston:0;
  if(!silent)worldStats.broken++;
  world.setBlock(x,y,z,0);
  unlinkShape(x,y,z,id);breakPistonLink(x,y,z,id);
  if(b.container) dropContainer(x,y,z);
  if(player.mode==='survival'){
    player.exh+=0.005;
    if(harvest){const en=inv.held()?.en;if(pistonLoot)spawnItem(pistonLoot,1,x+.5,y+.4,z+.5);else if(en?.silk_touch&&id!==B.bedrock)spawnItem(id,1,x+.5,y+.4,z+.5);else if(!farmDrops(id,x,y,z,wartAge)){const d=b.drop; if(d) spawnItem(d,(id===B.glowstone?2+((Math.random()*3)|0):b.dropCount?b.dropCount[0]+((Math.random()*(b.dropCount[1]-b.dropCount[0]+1))|0):1)+((en?.fortune&&b.name.endsWith('_ore'))?Math.floor(Math.random()*(en.fortune+1)):0),x+0.5,y+0.4,z+0.5);} }
    if(id===B.gravel && Math.random()<.1)spawnItem(B.flint,1,x+.5,y+.4,z+.5);
    if(id===B.leaves && Math.random()<0.05) spawnItem(B.apple,1,x+0.5,y+0.4,z+0.5);
    const XP={11:1,14:5,35:2}; if(harvest && XP[id]) spawnXP(XP[id] + ((Math.random()*2)|0),x+.5,y+.5,z+.5);
  }
  spawnBreakParticles(x,y,z,id);
  if(!silent && player.mode==='survival')wearHeld(ITEMS[inv.heldId()]?.tool==='sword'?2:1);
  if(!silent && typeof sfx==='object') sfx.blockBreak(id);
  settleColumn(x,y,z);
  validateAttachments(x,y,z);
  flowWater(x,y,z);
}
function playerIntersects(x,y,z){
  const p=player.pos;
  return p.x+PW>x && p.x-PW<x+1 && p.y+PH>y && p.y<y+1 && p.z+PW>z && p.z-PW<z+1;
}
function tryPlace(repeat=false){
  if(!repeat&&target&&!player.sneaking&&!raycastMob()){
    const d=BLOCKS[target.id];
    if(target.id===B.crafting_table){openInventory(true);return true;}
    if(d.container&&!(d.container==='chest'&&inv.heldId()===B.dispenser_mechanism)){openContainerAt(target);return true;}
    if(target.id===B.enchanting_table){openGui('enchant',{x:target.x,y:target.y,z:target.z});return true;}
    if(['door','door_open','gate','gate_open','trapdoor','trapdoor_open','bed','sign'].includes(d.model)&&shapeInteract())return true;
    if(['lever','button'].includes(d.model)&&redstoneInteract())return true;
  }
  if(repeat){const id=inv.heldId(),d=BLOCKS[target?.id];if(!isBlockId(id)&&id!==B.redstone)return false;if(!player.sneaking&&(d?.container||['door','door_open','gate','gate_open','trapdoor','trapdoor_open','bed','sign','lever','button'].includes(d?.model)||target?.id===B.crafting_table))return false;}
  if(engineeringInteract())return true;
  if(caveItemInteract())return true;
  if(livingInteract())return true;
  if(magicInteract())return true;
  if(portalInteract())return true;
  if(redstoneInteract())return true;
  if(bucketInteract())return true;
  if([B.bucket,B.water_bucket,B.lava_bucket].includes(inv.heldId()))return false;
  if(shapeInteract())return true;
  if(farmInteract()) return true;
  if(inv.heldId()===B.sugar_cane)return false;
  if(feedTargetMob()) return true;
  if(!target) return false;
  const tb=BLOCKS[target.id];
  if(!player.sneaking){
    if(tb.name==='crafting_table'){ openInventory(true); return true; }
    if(tb.container){ openContainerAt(target); return true; }
  }
  const held=inv.held(); if(!held || !isBlockId(held.id)&&held.id!==B.redstone&&!ITEMS[held.id]?.places) return false;
  let id=held.id===B.redstone?B.wire:ITEMS[held.id]?.places||held.id; const b=BLOCKS[id];
  if(b?.rail&&!isSolidAt(target.x+target.nx,target.y+target.ny-1,target.z+target.nz))return false;
  if(b?.model==='vine'&&![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>BLOCKS[world.getBlock(target.x+target.nx+dx,target.y+target.ny,target.z+target.nz+dz)]?.solid)&&!BLOCKS[world.getBlock(target.x+target.nx,target.y+target.ny+1,target.z+target.nz)]?.solid)return false;
  if(b.model==='ladder'&&target.ny===0)id=b.base+SHAPE_DIR.findIndex(d=>d[0]===target.nx&&d[1]===target.nz);
  else if(b.facing!==undefined){ const k=((Math.round(player.yaw/(Math.PI/2))%4)+4)%4; id=b.base+((4-k+(b.model==='stairs'||b.model==='bed'?2:0))%4); }
  let x=target.x+target.nx, y=target.y+target.ny, z=target.z+target.nz;
  if(tb.plant && tb.name!=='dead_bush' || target.id===B.tall_grass){ x=target.x; y=target.y; z=target.z; }   // replace grass
  const cur=world.getBlock(x,y,z);
  if(b.slabTop){
    const upper=b.slabTop,wantTop=target.ny<0||target.ny===0&&(camera.position.y+_rd.y*target.t)%1>.5;
    if((cur===id&&wantTop||cur===upper&&!wantTop)&&!playerIntersects(x,y,z)){world.setBlock(x,y,z,b.slabFull);if(player.mode==='survival')inv.consumeHeld();worldStats.placed++;sfx.blockPlace(id);return true;}
  }
  if(!(cur===0 || BLOCKS[cur]?.liquid || cur===B.tall_grass)) return false;
  if(y<0||y>=CH) return false;
  if(b.slabTop&&(target.ny<0||(target.ny===0&&(camera.position.y+_rd.y*target.t)%1>.5)))id=b.slabTop;
  if(b.solid && shapePlayerIntersects(id,x,y,z)) return false;
  if(b.model==='door'&&id<112){if(world.getBlock(x,y+1,z)!==0||!isSolidAt(x,y-1,z)||shapePlayerIntersects(id+8,x,y+1,z))return false;world.setBlock(x,y+1,z,id+8);}
  if(b.model==='bed'&&id<141){const dir=SHAPE_DIR[BLOCKS[id].facing],hx=x+dir[0],hz=z+dir[1];if(world.getBlock(hx,y,hz)!==0||!isSolidAt(x,y-1,z)||!isSolidAt(hx,y-1,hz)||shapePlayerIntersects(id+4,hx,y,hz))return false;world.setBlock(hx,y,hz,id+4);}
  if(b.model==='ladder'){const dir=SHAPE_DIR[BLOCKS[id].facing];if(!isSolidAt(x-dir[0],y,z-dir[1]))return false;}
  const below=world.getBlock(x,y-1,z);
  if(b.plant && !b.placeAny && !(b.nether?NETHER_SOILS.has(below):below===B.grass||below===B.dirt||below===B.grass_snow||below===B.grass_taiga||below===B.podzol||below===B.coarse_dirt||below===B.rooted_dirt||below===B.moss_block||(id===B.dead_bush&&(below===B.sand||below===B.red_sand)))) return false;
  if(b.placeAny&&!(b.hanging?world.getBlock(x,y+1,z)>0&&BLOCKS[world.getBlock(x,y+1,z)].solid:below>0&&BLOCKS[below].solid||world.getBlock(x,y+1,z)>0&&BLOCKS[world.getBlock(x,y+1,z)].solid))return false;
  if(b.model==='torch'){if(target.ny===0&&held.id===B.torch){const f=SHAPE_DIR.findIndex(d=>d[0]===target.nx&&d[1]===target.nz);if(f<0)return false;id=B.wall_torch+f;}else if(!(below>0 && BLOCKS[below].opaque)) return false;}
  if((id>=195&&id<=218||id>=221&&id<=228)&&!(below>0&&BLOCKS[below].solid))return false;
  if(id===B.cactus && !(below===B.sand||below===B.cactus)) return false;
  world.setBlock(x,y,z,id);worldStats.placed++;
  if(id===B.star_glass) checkEndPortalAt(x,y,z);
  if(player.mode==='survival') inv.consumeHeld(1);
  if(typeof sfx==='object') sfx.blockPlace(id);
  if(b.model==='sign')openSignAt(x,y,z);
  if(id===B.sand||id===B.gravel){ let yy=y; while(yy>0 && world.getBlock(x,yy-1,z)===0) yy--; if(yy!==y){ world.setBlock(x,y,z,0); world.setBlock(x,yy,z,id); } }
  return true;
}
canvas.addEventListener('mousedown',(e)=>{
  if(gameState==='playing' && !locked && !noLock){ lastLockGesture=performance.now(); requestLock(true); return; }
  if(gameState!=='playing') return;
  if(e.button===0){ if(attackPlayer()) { swing(); return; } if(attackMob()) { swing(); return; } mouse.left=true;if(player.mode==='creative'&&target&&mining.cooldown<=0){breakBlock(target.x,target.y,target.z);mining.cooldown=.25;mining.active=false;}swing(); }
  if(e.button===2){ mouse.right=true; mouse.rightTimer=0.22; if(tryPlace()) swing(); }
  if(e.button===1 && target){ pickBlock(target.id); }
});
addEventListener('mouseup',(e)=>{ if(e.button===0){ mouse.left=false; mining.active=false; } if(e.button===2){releaseBow();mouse.right=false;} });
addEventListener('contextmenu',(e)=>e.preventDefault());
function pickBlock(id){const b=BLOCKS[id];if(b&&(b.facing!==undefined||b.model==='slab_top'||b.wire!==undefined||b.name.endsWith('_on')||b.name.endsWith('_off')))id=b.model==='piston_head'?B.piston:b.drop||b.base||id;for(let i=0;i<9;i++) if(inv.slots[i]&&inv.slots[i].id===id){ inv.sel=i; onInventoryChange&&onInventoryChange(); return; } if(player.mode==='survival'){const i=inv.slots.findIndex(s=>s?.id===id);if(i<0)return;const a=inv.slots[i];inv.slots[i]=inv.slots[inv.sel];inv.slots[inv.sel]=a;}else inv.slots[inv.sel]={id,count:1}; onInventoryChange&&onInventoryChange(); }
let swingT=1;   // 0..1 progress of the arm swing (0.3 s), 1 = idle
function swing(){ if(swingT>=0.5) swingT=0; }

function updateInteraction(dt){
  target = (gameState==='playing') ? raycastBlock(REACH,[B.bucket,B.glass_bottle].includes(inv.heldId())) : null;
  if(target){
    const bb=blockBox(target.id), e=0.002;
    outline.visible=true;
    outline.scale.set(bb[3]-bb[0]+e*2, bb[4]-bb[1]+e*2, bb[5]-bb[2]+e*2);
    outline.position.set(target.x+(bb[0]+bb[3])/2, target.y+(bb[1]+bb[4])/2, target.z+(bb[2]+bb[5])/2);
  } else outline.visible=false;

  shapeOutline.visible=false;
  if(target&&SHAPE_CACHE[target.id]){outline.visible=false;shapeOutline.visible=true;const boxes=shapeBoxes(target.id,target.x,target.y,target.z);for(let i=0;i<shapeOutline.children.length;i++){const m=shapeOutline.children[i],b=boxes[i];m.visible=!!b;if(b){m.scale.set(b[3]-b[0]+.004,b[4]-b[1]+.004,b[5]-b[2]+.004);m.position.set(target.x+(b[0]+b[3])/2,target.y+(b[1]+b[4])/2,target.z+(b[2]+b[5])/2);}}}
  mining.cooldown -= dt;
  if(mouse.left && target && !raycastMob()){
    if(!mining.active || mining.x!==target.x || mining.y!==target.y || mining.z!==target.z || mining.id!==target.id){
      Object.assign(mining,{active:true,x:target.x,y:target.y,z:target.z,id:target.id,progress:0,hitTimer:0});
    }
    if(mining.cooldown<=0){
      if(player.mode==='creative'){ breakBlock(target.x,target.y,target.z); mining.cooldown=0.25; mining.active=false; }
      else {
        const bt=breakTime(target.id);
        mining.progress += dt/bt;
        mining.hitTimer -= dt;
        if(mining.hitTimer<=0){ mining.hitTimer=0.25; if(typeof sfx==='object') sfx.blockHit(target.id); spawnHitParticles(target); }
        if(mining.progress>=1){ breakBlock(target.x,target.y,target.z); mining.active=false; mining.cooldown=0.25; }
      }
    }
  } else if(!mouse.left) mining.active=false;

  if(mining.active && mining.progress>0 && player.mode!=='creative'){
    crackMesh.visible=true; crackMesh.position.set(mining.x+0.5,mining.y+0.5,mining.z+0.5);
    crackMesh.material = crackMats[clamp(Math.floor(mining.progress*10),0,9)];
  } else crackMesh.visible=false;

  if(mouse.right){ mouse.rightTimer-=dt; if(mouse.rightTimer<=0){ mouse.rightTimer=0.22; if(tryPlace(true)) swing(); } }
  if(mouse.left && target && gameState==='playing' && swingT>=1) swingT=0;   // keep swinging while the button is held
  swingT = Math.min(1, swingT + dt/0.3);
}

/* =========================================================================
   10c. PARTICLES — tiny atlas fragments as GPU points
   ========================================================================= */
const PMAX = 512;
const particles = { pos:new Float32Array(PMAX*3), vel:new Float32Array(PMAX*3), life:new Float32Array(PMAX), tile:new Float32Array(PMAX*2), grav:new Float32Array(PMAX), n:0 };
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(particles.pos,3));
pGeo.setAttribute('aTile', new THREE.BufferAttribute(particles.tile,2));
pGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
let pPoints;
function makeParticles(){
  pPoints = new THREE.Points(pGeo, new THREE.ShaderMaterial({ uniforms:{ uMap:U.uMap, uSky:U.uSky, uScale:{value:innerHeight*0.5}, uFogColor:U.uFogColor, uFog:U.uFog },
    vertexShader:`attribute vec2 aTile; varying vec2 vT; varying float vF; uniform float uScale;
      void main(){ vT=aTile; vec4 mv=modelViewMatrix*vec4(position,1.0); vF=length(mv.xyz); gl_PointSize = uScale*0.17/ -mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform sampler2D uMap; uniform float uSky; uniform vec3 uFogColor; uniform vec2 uFog; varying vec2 vT; varying float vF;
      void main(){ vec4 t=texture2D(uMap, vT + gl_PointCoord*vec2(4.0/256.0,4.0/1024.0)); if(t.a<0.5) discard; float l=max(uSky,0.25);
        gl_FragColor=vec4(mix(t.rgb*l*0.9, uFogColor, smoothstep(uFog.x,uFog.y,vF)),1.0); }` }));
  pPoints.frustumCulled=false; scene.add(pPoints);
}
function emitParticle(x,y,z,vx,vy,vz,tile,grav=1,life=0){
  if(particles.n>=PMAX) return; const i=particles.n++;
  particles.pos[i*3]=x; particles.pos[i*3+1]=y; particles.pos[i*3+2]=z;
  particles.vel[i*3]=vx; particles.vel[i*3+1]=vy; particles.vel[i*3+2]=vz;
  particles.life[i]=life||0.6+Math.random()*0.6;particles.grav[i]=grav;
  particles.tile[i*2]=(tile&15)/16 + ((Math.random()*12)|0)/256; particles.tile[i*2+1]=(tile>>4)/ATLAS_ROWS + ((Math.random()*12)|0)/(ATLAS_ROWS*16);
}
function particleTile(id){ return FACE_TILE[id*6+5]>=0 ? FACE_TILE[id*6+5] : 0; }
function spawnBreakParticles(x,y,z,id){
  const tile=particleTile(id);
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) for(let k=0;k<4;k++){
    if(Math.random()<0.55) continue;
    const px=x+(i+0.5)/4, py=y+(j+0.5)/4, pz=z+(k+0.5)/4;
    emitParticle(px,py,pz,(px-x-0.5)*3+(Math.random()-0.5),(py-y-0.5)*3+Math.random()*2,(pz-z-0.5)*3+(Math.random()-0.5),tile);
  }
}
function spawnHitParticles(t){
  const tile=particleTile(t.id);
  for(let i=0;i<3;i++){
    const px=t.x+0.5+t.nx*0.52+(t.nx?0:(Math.random()-0.5)), py=t.y+0.5+t.ny*0.52+(t.ny?0:(Math.random()-0.5)), pz=t.z+0.5+t.nz*0.52+(t.nz?0:(Math.random()-0.5));
    emitParticle(px,py,pz,t.nx*1.5+(Math.random()-0.5),t.ny*1.5+Math.random()*1.5,t.nz*1.5+(Math.random()-0.5),tile);
  }
}
function updateParticles(dt){
  const P=particles; let i=0;
  while(i<P.n){
    P.life[i]-=dt;
    if(P.life[i]<=0){ const j=--P.n; // swap-remove
      for(let a=0;a<3;a++){ P.pos[i*3+a]=P.pos[j*3+a]; P.vel[i*3+a]=P.vel[j*3+a]; } P.life[i]=P.life[j];P.grav[i]=P.grav[j]; P.tile[i*2]=P.tile[j*2]; P.tile[i*2+1]=P.tile[j*2+1]; continue; }
    P.vel[i*3+1]-=16*dt*P.grav[i];
    const nx=P.pos[i*3]+P.vel[i*3]*dt, ny=P.pos[i*3+1]+P.vel[i*3+1]*dt, nz=P.pos[i*3+2]+P.vel[i*3+2]*dt;
    const id=world.getBlock(Math.floor(nx),Math.floor(ny),Math.floor(nz));
    if(id>0 && BLOCKS[id].solid){ P.vel[i*3]*=0.3; P.vel[i*3+1]=0; P.vel[i*3+2]*=0.3; }
    else { P.pos[i*3]=nx; P.pos[i*3+1]=ny; P.pos[i*3+2]=nz; }
    i++;
  }
  pGeo.setDrawRange(0,P.n);
  if(P.n||P.wasAlive){ pGeo.attributes.position.needsUpdate=true; pGeo.attributes.aTile.needsUpdate=true; } P.wasAlive=P.n>0;
}
