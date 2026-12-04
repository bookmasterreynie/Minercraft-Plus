"use strict";

/* =========================================================================
   20. BOOT
   ========================================================================= */
/* Runtime asset initialization is awaited at the end of this file. */
window.__bc = { checkEndPortalAt, get endPortals(){return world.endPortals;}, get endBoss(){return world.endBoss;}, get worldSlot(){return worldSlot;}, setWorldSlot:(s)=>{worldSlot=s;}, newSlotId, worldList, skinCache, MOB_SPECS, instantiateSkin, playerSpec, doll, get atlasTiles(){return tileCount;},mobChunks,entityClock,sky,portalState,findPortal,portalFrame,portalExit,stacksMatch, offhand, blockWithShield, pistonSticky, updatePiston, growNetherWart, tickAutomation, dispense, repairStack, buildMapGui, castFishing, tickAnimalSpecial, tickRiding, eggImpact, petAndGuardianAI, iconURL, livingInteract, tickFishing, fishing, trade, shearSheep, tamePet, dormantMobs, mobRecord, activateDormant, get riding(){return riding;}, setRiding:e=>riding=e, exportWorld, importWorld, validateWorldFile, worldStats, meshChunkSync, meshChunk, applyGraphicsSettings, get meshWorkers(){return meshWorkers;},get meshWorkerError(){return meshWorkerError;}, switchDimension, lightPortal, createPortal, tickPortals, spawnFireball, chunkPrefix, enchantHeld, tickMagic, BREW, drinkPotion, command, pickBlock, advancements, awardAdvancement, get cameraMode(){return cameraMode;}, setCameraMode:(m)=>cameraMode=((m%3)+3)%3, updateThirdPerson, redstoneClock, powerAt, tickRedstone, wakeRedstone, primeTNT, primedTNT, redstoneInteract, weather, setWeather, updateWeather, tickWeatherRoof, lightning, makeGenMain, WORLDGEN, tickSpawners, tickFluids, tickFire, fluidClock, wakeFluids, bucketInteract, sourceFluid, shapeBoxes, shapeRayHit, shapePlayerIntersects, toggleShape, sleepBed, signTexts, setSignText, SHAPE_CACHE, collectBoxes, hydrateFarmland, growCrop, growTree, randomBlockTick, farmInteract, tickRandomBlocks, farmClock, farmDrops, wearHeld, absorbDamage, spawnXP, xpOrbs, tickXP, makeStack, packStack, unpackStack, quickMove, canAccept, armorPreview, attackMob, mobDamage, combat, projectiles, spawnArrow, tickProjectiles, explode, skyVisible, blockLightAt, tickHostile, releaseBow, entities, MOB_DEFS, spawnMob, hurtMob, feedMob, updateEntities, raycastMob, resetMobs, saveMobs, migrateMeta, getContainer, updateFurnaces, ITEMS, armorSlots, moveAxis, itemEntities, spawnItem, throwItem, updateItems, setSwing:(v)=>{held.forceP=v; held.equip=1;}, step:(dt,n)=>{ for(let i=0;i<n;i++){ updatePlayer(dt); updateCamera(dt); updateInteraction(dt); updateSurvival(dt); updateChunks(player.pos.x,player.pos.z,50); } }, prof, get locked(){return locked;}, get noLock(){return noLock;}, sfx, setDay:(t)=>{dayTime=t;}, get gen(){return gen;}, inv, mouse, mining, get target(){return target;}, breakBlock, tryPlace, world, player, B, BLOCKS, CONFIG, keys, meshStats, stats, camera, renderer, scene, setState, startWorld, beginGame, openGui, closeGui, saveWorld, readMeta, matchRecipe, craftGrid2, craftGrid3, craftOut, getFps:()=>fps, get state(){return gameState;}, get cursor(){return cursor;}, clickSlot };
/* =========================================================================
   43. MULTIPLAYER — peer-to-peer worlds for a static site (GitHub Pages).
       The host's browser runs the world; guests connect directly over
       WebRTC data channels. Free public MQTT relays carry only the server
       list and the connection handshake (encrypted with ECDH + AES-GCM);
       no gameplay goes through them.
   ========================================================================= */
const NET_V=13, NET_NS='minercraft-jupixels/v1', NET_MAX=8, NET_STALE=150000;
const NET_QS=new URLSearchParams(location.search);
const NET_BROKERS=(NET_QS.get('relay')||'wss://mqtt.eclipseprojects.io:443/mqtt,wss://broker.emqx.io:8084/mqtt,wss://broker.hivemq.com:8884/mqtt,wss://test.mosquitto.org:8081/mqtt').split(',').map(s=>s.trim()).filter(Boolean);
const NET_RTC={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}]};
// TURN relay for networks that only allow ports 80/443. Paste a Metered credentials URL
// (https://<app>.metered.live/api/v1/turn/credentials?apiKey=...) or a JSON iceServers list here, or pass
// ?turn=<same> once (remembered in this browser; ?turn= with nothing clears it). Empty = direct connections only.
const NET_TURN_DEFAULT='https://cultivation.metered.live/api/v1/turn/credentials?apiKey=7159975908ce81062958fa816b7d0a6cffc9';
const NET_TURN=(()=>{const q=NET_QS.get('turn');try{if(q!==null){if(q)localStorage.setItem('bc.turn',q);else localStorage.removeItem('bc.turn');}return (q||localStorage.getItem('bc.turn')||NET_TURN_DEFAULT).trim();}catch(e){return (q||NET_TURN_DEFAULT).trim();}})();
let netIceP=null,netIceAt=0;
function netIce(){// STUN plus TURN credentials, fetched once and reused for 30 minutes; falls back to STUN only
 if(!NET_TURN)return Promise.resolve(NET_RTC);
 if(netIceP&&performance.now()-netIceAt<18e5)return netIceP;netIceAt=performance.now();
 return netIceP=(async()=>{try{let j;
   if(/^[\[{]/.test(NET_TURN))j=JSON.parse(NET_TURN);
   else{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),5000);try{j=await (await fetch(NET_TURN,{signal:ctl.signal,cache:'no-store'})).json();}finally{clearTimeout(t);}}
   const list=(Array.isArray(j)?j:j?.iceServers||[j]).filter(x=>x&&x.urls);if(!list.length)throw new Error('no servers');
   return {iceServers:[...NET_RTC.iceServers,...list]};
  }catch(e){netIceP=null;console.warn('TURN relay unavailable:',e);return NET_RTC;}})();}
const NET_CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const _te=new TextEncoder(),_td=new TextDecoder();
const netRandHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
const netRandCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>NET_CODE_CHARS[b%NET_CODE_CHARS.length]).join('');
const netCleanName=s=>String(s||'').replace(/[^A-Za-z0-9_ ]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
const netValidName=s=>/^[A-Za-z0-9_ ]{3,16}$/.test(s)&&s.trim()===s;
const netCleanText=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,'').slice(0,n);
const r2=v=>Math.round(v*100)/100;

/* ---- a tiny MQTT 3.1.1 client over WebSocket (QoS 0 only) ---- */
function mqStr(s){const b=_te.encode(s),o=new Uint8Array(2+b.length);o[0]=b.length>>8;o[1]=b.length&255;o.set(b,2);return o;}
function mqPacket(type,...parts){let len=0;for(const p of parts)len+=p.length;const hdr=[type];let x=len;do{let d=x%128;x=Math.floor(x/128);if(x>0)d|=128;hdr.push(d);}while(x>0);
 const o=new Uint8Array(hdr.length+len);o.set(hdr,0);let off=hdr.length;for(const p of parts){o.set(p,off);off+=p.length;}return o;}
class MiniMQTT{
 constructor(url,opts){this.url=url;this.opts=opts;this.subs=new Set();this.queue=[];this.open=false;this.closed=false;this.buf=new Uint8Array(0);this.pid=1;this.retry=1500;this.connect();}
 connect(){
  if(this.closed)return;let ws;try{ws=new WebSocket(this.url,'mqtt');}catch(e){this.later();return;}
  this.ws=ws;ws.binaryType='arraybuffer';this.buf=new Uint8Array(0);
  ws.onopen=()=>{const w=this.opts.will;let flags=0x02;if(w)flags|=0x04|0x20;
   const parts=[new Uint8Array([0,4,77,81,84,84,4,flags,0,60]),mqStr(this.opts.clientId)];if(w)parts.push(mqStr(w.topic),mqStr(w.payload||''));
   ws.send(mqPacket(0x10,...parts));};
  ws.onmessage=e=>{try{this.feed(new Uint8Array(e.data));}catch(err){}};
  ws.onclose=ws.onerror=()=>{if(this.ws!==ws)return;this.ws=null;this.open=false;clearInterval(this.pingT);this.later();this.opts.onstatus?.();};
 }
 later(){if(this.closed)return;clearTimeout(this.retryT);this.retryT=setTimeout(()=>this.connect(),this.retry);this.retry=Math.min(30000,this.retry*2);}
 feed(chunk){
  const b=new Uint8Array(this.buf.length+chunk.length);b.set(this.buf);b.set(chunk,this.buf.length);let off=0;
  while(b.length-off>=2){
   let mult=1,len=0,i=off+1,done=false;
   while(i<b.length){const d=b[i++];len+=(d&127)*mult;mult*=128;if(!(d&128)){done=true;break;}if(mult>268435456)break;}
   if(!done||i+len>b.length)break;
   const type=b[off]>>4,flags=b[off]&15,body=b.subarray(i,i+len);off=i+len;
   if(type===2){if(body[1]===0){this.open=true;this.retry=1500;for(const t of this.subs)this.sendSub(t);const q=this.queue;this.queue=[];for(const p of q)this.ws.send(p);
     clearInterval(this.pingT);this.pingT=setInterval(()=>{if(this.open)this.ws?.send(new Uint8Array([0xC0,0]));},25000);this.opts.onstatus?.();}}
   else if(type===3){const tl=(body[0]<<8)|body[1],topic=_td.decode(body.subarray(2,2+tl));let p=2+tl;if((flags>>1)&3)p+=2;this.opts.onmessage?.(topic,_td.decode(body.subarray(p)),flags&1);}
  }
  this.buf=b.slice(off);
 }
 sendSub(t){const id=this.pid=(this.pid%65535)+1;this.ws.send(mqPacket(0x82,new Uint8Array([id>>8,id&255]),mqStr(t),new Uint8Array([0])));}
 subscribe(t){if(this.subs.has(t))return;this.subs.add(t);if(this.open)this.sendSub(t);}
 unsubscribe(t){if(!this.subs.delete(t)||!this.open)return;const id=this.pid=(this.pid%65535)+1;this.ws.send(mqPacket(0xA2,new Uint8Array([id>>8,id&255]),mqStr(t)));}
 publish(t,payload,retain){const p=mqPacket(0x30|(retain?1:0),mqStr(t),_te.encode(payload));if(this.open)this.ws.send(p);else{this.queue.push(p);if(this.queue.length>40)this.queue.shift();}}
 close(){this.closed=true;clearTimeout(this.retryT);clearInterval(this.pingT);const ws=this.ws;this.ws=null;if(ws){try{if(this.open)ws.send(new Uint8Array([0xE0,0]));}catch(e){}setTimeout(()=>{try{ws.close();}catch(e){}},300);}this.open=false;}
}
/* ---- several relays at once: publish everywhere, de-duplicate on receipt ---- */
const relay={clients:[],handlers:new Set(),seen:new Map(),will:undefined,startedAt:0,
 start(will=null){const key=JSON.stringify(will);if(this.clients.length&&this.will===key)return;this.stop();this.will=key;this.startedAt=performance.now();
  const id='mc'+netRandHex(6);NET_BROKERS.forEach((url,i)=>this.clients.push(new MiniMQTT(url,{clientId:id+i,will,onmessage:(t,p,r)=>this.dispatch(t,p,r),onstatus:()=>netLobbyStatus()})));},
 stop(){for(const c of this.clients)c.close();this.clients=[];this.will=undefined;this.seen.clear();},
 sub(t){for(const c of this.clients)c.subscribe(t);},
 unsub(t){for(const c of this.clients)c.unsubscribe(t);},
 pub(t,p,retain=false){for(const c of this.clients)c.publish(t,p,retain);},
 connected(){return this.clients.filter(c=>c.open).length;},
 dispatch(t,p,r){const k=t+'\n'+p,now=performance.now();if(now-(this.seen.get(k)??-1e9)<8000)return;this.seen.set(k,now);
  if(this.seen.size>600)for(const [key,at] of this.seen)if(now-at>8000)this.seen.delete(key);
  for(const h of this.handlers)try{h(t,p,r);}catch(e){}},
};
/* ---- handshake encryption: the server list publishes the host's ECDH key ---- */
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode(...u8.subarray(i,i+8192));return btoa(s);};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const ecdhPair=()=>crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
async function ecdhPub(kp){return b64(new Uint8Array(await crypto.subtle.exportKey('raw',kp.publicKey)));}
async function ecdhKey(kp,pub){const k=await crypto.subtle.importKey('raw',unb64(pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
 return crypto.subtle.deriveKey({name:'ECDH',public:k},kp.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function seal(key,obj){const iv=crypto.getRandomValues(new Uint8Array(12));return {iv:b64(iv),ct:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,_te.encode(JSON.stringify(obj)))))};}
async function unseal(key,m){return JSON.parse(_td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(m.iv)},key,unb64(m.ct))));}
function waitIce(pc,ms=NET_TURN?6000:3500){return new Promise(res=>{if(pc.iceGatheringState==='complete')return res();const t=setTimeout(res,ms);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);res();}});});}

/* ---- a peer link: JSON messages, split into 16 KB parts, sent with back-pressure ---- */
function linkInit(link,dc,onmsg,maxParts){
 link.dc=dc;link.q=[];link.parts=new Map();link.partId=0;dc.bufferedAmountLowThreshold=262144;
 dc.onbufferedamountlow=()=>linkPump(link);
 dc.onmessage=e=>{if(typeof e.data!=='string')return;let m;try{
   if(e.data.charCodeAt(0)===1){const [id,i,n,chunk]=JSON.parse(e.data.slice(1));if(!(n>0&&n<=maxParts&&i>=0&&i<n))return;let p=link.parts.get(id);
     if(!p){if(link.parts.size>8)link.parts.clear();p={n,got:0,arr:new Array(n)};link.parts.set(id,p);}if(p.arr[i]===undefined){p.arr[i]=chunk;p.got++;}if(p.got<p.n)return;link.parts.delete(id);m=JSON.parse(p.arr.join(''));}
   else m=JSON.parse(e.data);}catch(err){return;}
  if(m&&typeof m.t==='string')try{onmsg(m);}catch(err){console.error(err);}};
}
function linkSend(link,obj){const dc=link?.dc;if(!dc||dc.readyState!=='open')return;const s=JSON.stringify(obj);
 if(s.length<=16000)link.q.push(s);else{const id=++link.partId,n=Math.ceil(s.length/16000);for(let i=0;i<n;i++)link.q.push('\u0001'+JSON.stringify([id,i,n,s.slice(i*16000,(i+1)*16000)]));}
 linkPump(link);}
function linkPump(link){const dc=link.dc;try{while(link.q.length&&dc.readyState==='open'&&dc.bufferedAmount<1048576)dc.send(link.q.shift());}catch(e){}}
function linkClose(link){try{link.dc?.close();}catch(e){}try{link.pc?.close();}catch(e){}}

/* ---- session state ---- */
const net={role:null,peers:new Map(),pending:new Set(),host:null,applying:false,suppress:false,editQ:[],newItems:[],itemSeq:0,mobSeq:0,tag:netRandHex(2)+':',
 timers:{ps:0,mobs:0,time:0,cont:0,roster:0,save:0,list:0,ping:0},avatars:new Map(),roster:[],dim:null,credit:null,inUse:false,viewing:null,viewJSON:null,me:''};
const netNameOf=()=>netCleanName(CONFIG.playerName);
function netEnsureToken(){if(typeof CONFIG.playerToken!=='string'||CONFIG.playerToken.length<16){CONFIG.playerToken=netRandHex(16);saveSettings();}return CONFIG.playerToken;}
function netChat(text,color){chatLine(text);const d=chatLog.lastChild;if(d&&color)d.style.color=color;}
function netJoined(){return [...net.peers.values()].filter(p=>p.name);}
function netSend(obj){if(net.role==='client')linkSend(net.host,obj);}
function netSendPeer(p,obj){linkSend(p,obj);}
function netBroadcast(obj,except=null){for(const p of net.peers.values())if(p.name&&p!==except)linkSend(p,obj);}

/* ---- block edits ---- */
function netEncodeEdits(m){let out='';for(const [li,id] of m)out+=li.toString(36)+'.'+id.toString(36)+',';return out;}
function netDecodeEdits(s){const m=new Map();for(const part of String(s).split(',')){if(!part)continue;const [a,b]=part.split('.'),li=parseInt(a,36),id=parseInt(b,36);if(li>=0&&li<CS*CS*CH&&id>=0&&BLOCKS[id])m.set(li,id);}return m;}
function netApplyEdit(x,y,z,id){
 if(y<0||y>=CH)return;const old=world.getBlock(x,y,z);
 if(old<0){const cx=x>>4,cz=z>>4,k=ckey(cx,cz);let m=loadChunkEdits(cx,cz);if(!m){m=new Map();world.edits.set(k,m);}m.set((x&15)+((z&15)<<4)+(y<<8),id);world.dirtyEdits.add(k);return;}
 if(old===id)return;
 if(old>0&&BLOCKS[old].container&&BLOCKS[id]?.container!==BLOCKS[old].container){if(net.role==='host')dropContainer(x,y,z);else world.containers.delete(posKey(x,y,z));}
 net.applying=true;try{world.setBlock(x,y,z,id);}finally{net.applying=false;}
}
{const _set=world.setBlock;world.setBlock=function(x,y,z,id,record=true){
 const before=net.role&&!net.applying?this.getBlock(x,y,z):-1;_set.call(this,x,y,z,id,record);
 if(before>=0&&before!==id&&this.getBlock(x,y,z)===id)net.editQ.push([x,y,z,id]);};}
function netSnapshot(at){
 const edits={};
 if(world.persist){const prefix=chunkPrefix();for(const k of store.keys())if(k.startsWith(prefix)){const rest=k.slice(prefix.length);if(/^-?\d+,-?\d+$/.test(rest))edits[rest]=store.get(k)||'';}}
 for(const [k,m] of world.edits){const cx=Math.floor(k/65536)-32768,cz=(k%65536)-32768;edits[cx+','+cz]=netEncodeEdits(m);}
 const items=itemEntities.filter(e=>e.nid&&!e.fly).map(e=>[e.nid,e.id,e.count,e.d??null,e.en||null,r2(e.pos.x),r2(e.pos.y),r2(e.pos.z)]);
 return {name:world.name,seed:world.seed,lk:!!world.dayLock,gen:world.genVersion||2,ng:world.netherGen||world.genVersion||2,eg:world.endGen||1,rl:world.realm||null,dim:world.dimension||'overworld',mode:world.mp?.mode||player.mode,spawn:world.spawn,day:dayTime,days:dayCount,
  w:[weather.type,weather.remaining],diff:CONFIG.difficulty,pvp:!!world.mp?.pvp,blasts:world.blasts||[],signs:[...signTexts],pistons:[...pistonSticky],edits,items,host:net.me,at:at||[player.pos.x,player.pos.y,player.pos.z]};
}

/* ---- items: every machine simulates drops; the host decides who picks them up ---- */
{const _spawn=spawnItem;spawnItem=function(id,count,x,y,z,scatter,stack=null){
 const e=_spawn(id,count,x,y,z,scatter,stack);
 if(e&&net.role&&!net.applying){e.nid=net.tag+(++net.itemSeq);net.newItems.push(e);}
 return e;};}
{const _remove=removeItem;removeItem=function(e){const had=itemEntities.includes(e);_remove(e);
 if(had&&e.nid&&net.role==='host'&&!net.applying&&!net.suppress)netBroadcast({t:'it-',n:e.nid});};}
{const _clear=clearItems;clearItems=function(){net.suppress=true;try{_clear();}finally{net.suppress=false;}};}
function netItemMsg(e){return {t:'it+',n:e.nid,i:[e.id,e.count,e.d??null,e.en||null],p:[r2(e.pos.x),r2(e.pos.y),r2(e.pos.z)],v:[r2(e.vel.x),r2(e.vel.y),r2(e.vel.z)],dl:r2(Math.max(0,e.delay))};}
function netSpawnRemoteItem(m){
 if(typeof m.n!=='string'||m.n.length>24||!Array.isArray(m.i)||!Array.isArray(m.p))return null;
 const [id,count,d,en]=m.i;if(!itemDef(id)||!(count>0&&count<=64)||!m.p.every(Number.isFinite))return null;
 if(itemEntities.some(e=>e.nid===m.n))return null;
 net.applying=true;let e;try{e=spawnItem(id,count|0,m.p[0],m.p[1],m.p[2],false,{d:Number.isFinite(d)?d:undefined,en:en&&typeof en==='object'?en:undefined});}finally{net.applying=false;}
 if(!e)return null;e.nid=m.n;e.netCount=e.count;
 if(Array.isArray(m.v)&&m.v.every(Number.isFinite))e.vel.set(...m.v);else e.vel.set(0,0,0);
 e.delay=Number.isFinite(m.dl)?Math.max(0,Math.min(5,m.dl)):0;e.pickAt=performance.now()+e.delay*1000;if(net.role==='client')e.delay=Math.max(e.delay,.25);return e;
}
function netFlushItems(){
 if(!net.newItems.length)return;const list=net.newItems;net.newItems=[];
 for(const e of list){if(!itemEntities.includes(e))continue;e.netCount=e.count;e.pickAt=performance.now()+Math.max(0,e.delay)*1000;
  if(net.role==='host')netBroadcast(netItemMsg(e));else netSend(netItemMsg(e));}
}
function netClientItems(){
 const now=performance.now(),pp=player.pos;
 for(const e of itemEntities){if(!e.nid)continue;e.mergeT=1e9;const ready=now>=(e.pickAt||0);e.delay=Math.max(e.delay,.25);
  if(!ready||gameState!=='playing'||player.health<=0)continue;const p=e.pos;
  if(Math.abs(p.x-pp.x)<PW+1&&Math.abs(p.z-pp.z)<PW+1&&p.y>pp.y-.75&&p.y<pp.y+PH+.5&&inventoryRoomFor(e.id)&&now-(e.takeAt||0)>1500){e.takeAt=now;netSend({t:'take',n:e.nid});}}
}
function netHostItemCounts(){for(const e of itemEntities)if(e.nid&&e.netCount!==undefined&&e.count!==e.netCount){e.netCount=e.count;netBroadcast({t:'itc',n:e.nid,c:e.count});}}

/* ---- remote players: same character model, tinted per name, with a name tag ---- */
const NET_SHIRTS=[[192,57,43],[41,128,185],[39,174,96],[142,68,173],[230,126,34],[22,160,133],[241,196,15],[52,73,94],[236,112,99],[93,173,226]];
const NET_PANTS=[[74,74,86],[40,52,90],[90,70,50],[60,60,60]],NET_HAIR=[[64,40,24],[20,20,20],[200,160,80],[120,60,30],[150,40,30]];
function netNameTag(name){
 const c=document.createElement('canvas'),ctx=c.getContext('2d'),font='28px Tiny5, monospace';ctx.font=font;
 const w=Math.ceil(ctx.measureText(name).width)+16;c.width=w;c.height=40;ctx.font=font;ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(0,0,w,40);
 ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(name,8,21);
 const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(w/40*.3,.3,1);s.renderOrder=999;s.position.y=2.15;return s;
}
function netAvatar(name){
 let a=net.avatars.get(name);if(a)return a;
 const h=hashStr(name)>>>0,si=h%NET_SHIRTS.length,pi=(h>>>4)%NET_PANTS.length,hi=(h>>>8)%NET_HAIR.length,save={...SKIN_COL};
 Object.assign(SKIN_COL,{shirt:NET_SHIRTS[si],pants:NET_PANTS[pi],hair:NET_HAIR[hi]});
 let model;try{model=instantiateSkin(`player:${si}:${pi}:${hi}`,playerSpec());}finally{Object.assign(SKIN_COL,save);}
 const hand=new THREE.Group();hand.position.set(0,-10/16,1/16);model.nodes.armR.add(hand);
 const handL=new THREE.Group();handL.position.set(0,-10/16,1/16);model.nodes.armL.add(handL);
 a={name,model,hand,handL,offCache:{id:-1},off:0,cache:{id:-1},tag:netNameTag(name),pos:new THREE.Vector3(),target:new THREE.Vector3(),yaw:0,tyaw:0,pitch:0,held:0,flags:0,walk:0,swing:1,fresh:true,lightT:0,light:1};
 model.g.add(a.tag);scene.add(model.g);net.avatars.set(name,a);return a;
}
function netDropAvatar(name){const a=net.avatars.get(name);if(!a)return;scene.remove(a.model.g);a.tag.material.map.dispose();a.tag.material.dispose();net.avatars.delete(name);}
function netClearAvatars(){for(const name of [...net.avatars.keys()])netDropAvatar(name);}
function netAvatarState(name,x,y,z,yaw,pitch,held,flags,mount=0,off=0){
 if(![x,y,z,yaw,pitch].every(Number.isFinite))return;const a=netAvatar(name);a.target.set(x,y,z);a.tyaw=yaw;a.pitch=pitch;a.held=held|0;a.off=itemDef(off|0)?off|0:0;a.mount=(flags&16)&&Number.isInteger(mount)?mount:0;
 if((flags&2)&&!(a.flags&2))a.swing=0;a.flags=flags|0;a.seen=performance.now();if(a.fresh){a.fresh=false;a.pos.copy(a.target);a.yaw=yaw;}
}
function netUpdateAvatars(dt){
 const k=Math.min(1,dt*12);
 for(const a of net.avatars.values()){
  const g=a.model.g;g.visible=!(a.flags&8)&&gameState!=='title';if(!g.visible)continue;
  const ox=a.pos.x,oz=a.pos.z,mt=a.mount?entities.find(e=>(net.role==='host'?e.nid:e.netId)===a.mount&&!e.dead):null;
  if(mt){const mp=mt.model.g.position,md=MOB_DEFS[mt.kind];a.pos.set(mp.x,mp.y+RIDE_SEAT[md.boat?'boat':mt.kind==='strider'?'strider':'horse'],mp.z);}   // ride smoothly with the mount
  else a.pos.lerp(a.target,k);a.yaw+=wrapAngle(a.tyaw-a.yaw)*k;
  const moved=Math.hypot(a.pos.x-ox,a.pos.z-oz);a.walk+=moved*2.4;a.moving=lerp(a.moving||0,Math.min(1,moved/(dt*4+1e-6)),k);
  if(a.swing<1)a.swing=Math.min(1,a.swing+dt*3.3);
  const crouch=!!(a.flags&1);g.position.set(a.pos.x,a.pos.y-(crouch?.12:0),a.pos.z);g.rotation.y=a.yaw+Math.PI;
  poseHumanoid(a.model,a.walk,a.flags&16?0:a.moving,a.swing<1?a.swing:0,-a.pitch*.9);a.model.nodes.body.rotation.x=crouch?.35:0;if(a.flags&16)sitPose(a.model);
  updateAvatarHand(a.model,a.hand,a.held,a.cache);updateAvatarHand(a.model,a.handL,a.off,a.offCache,true);if(!(a.flags&16))poseOffhand(a.model,a.off,false);
  a.lightT-=dt;if(a.lightT<=0){a.lightT=.4;a.light=Math.max(.25,lightAt(a.pos.x,a.pos.y+1,a.pos.z));}a.model.mat.color.setRGB(a.light,a.light,a.light);
 }
}
// Friendly fire: hitting another player's avatar. Guests ask the host, which checks the
// world setting, range and rate before passing the hit on; the target's own client applies it.
function raycastAvatar(){
 if(!net.role||!net.avatars.size)return null;
 camera.getWorldDirection(_rd);if(cameraMode>0){_rd.set(-Math.sin(player.yaw)*Math.cos(player.pitch),Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch));_rayEye.set(player.pos.x,player.pos.y+player.eye,player.pos.z);}else _rayEye.copy(camera.position);_mobRay.set(_rayEye,_rd);
 const block=raycastBlock(REACH);let nearest=block?block.t:REACH,found=null;
 for(const a of net.avatars.values()){if((a.flags&8)||!a.model.g.visible)continue;_mobBox.min.set(a.pos.x-.32,a.pos.y,a.pos.z-.32);_mobBox.max.set(a.pos.x+.32,a.pos.y+1.85,a.pos.z+.32);
  if(_mobRay.intersectBox(_mobBox,_mobHit)){const d=_mobHit.distanceTo(_rayEye);if(d<nearest){nearest=d;found=a;}}}
 return found;
}
function attackPlayer(){
 if(!net.role||!(net.role==='host'?world.mp?.pvp:net.pvp)||player.mode==='spectator')return false;
 const a=raycastAvatar();if(!a)return false;if(combat.cooldown>0)return true;combat.cooldown=.6;
 const tool=ITEMS[inv.heldId()],base=tool?.tool==='sword'?3+tool.tier:tool?.tool==='axe'?2+tool.tier:1,bonus=(inv.held()?.en?.sharpness||0)+(player.effects?.strength>0?4:0);
 const crit=player.vel.y<-.5&&!player.onGround&&!player.inWater&&!player.flying,dmg=Math.min(20,Math.floor((base+bonus)*(crit?1.5:1)));
 if(net.role==='host'){const peer=netJoined().find(p=>p.name===a.name);if(peer)netSendPeer(peer,{t:'hurt',a:dmg,c:'pvp',x:player.pos.x,z:player.pos.z});}
 else netSend({t:'pvp',n:a.name,a:dmg});
 wearHeld(tool?.tool==='sword'?1:2);player.exh+=.1;for(let i=0;i<5;i++)emitParticle(a.pos.x,a.pos.y+1.2,a.pos.z,(Math.random()-.5)*2,1.5,(Math.random()-.5)*2,TEX.redstone_ore);
 return true;
}
function netMyFlags(){return (player.sneaking?1:0)|(swingT<.3?2:0)|(player.flying?4:0)|(player.health<=0||gameState==='dead'||player.mode==='spectator'?8:0)|(riding?16:0)|(wearsGold()?32:0);}

/* ---- hostile mobs, projectiles and spawns consider every player in the world ---- */
const _hostTarget={pos:player.pos,mode:'survival',active:false,hurt:(n,c,s)=>mobDamage(n,c,s)};
function hostileTarget(p){
 _hostTarget.mode=player.mode;_hostTarget.active=['playing','inventory','chat'].includes(gameState);
 let best=_hostTarget,bd=_hostTarget.active&&player.mode==='survival'?p.distanceToSquared(player.pos):Infinity;
 if(net.role==='host')for(const peer of net.peers.values()){if(!peer.name||!peer.v||(peer.flags&8)||peer.mode==='creative')continue;const d=p.distanceToSquared(peer.v);if(d<bd){bd=d;best=peer.target;}}
 return best;
}
function netNearestDist2(p){let d=p.distanceToSquared(player.pos);if(net.role==='host')for(const peer of net.peers.values())if(peer.name&&peer.v)d=Math.min(d,p.distanceToSquared(peer.v));return d;}
function netSpawnCenter(){if(net.role!=='host')return player.pos;const c=[player.pos];for(const p of net.peers.values())if(p.name&&p.v&&!(p.flags&8))c.push(p.v);return c[(Math.random()*c.length)|0];}
function netHostileCap(){return 10+(net.role==='host'?netJoined().length*5:0);}
function netProjectileHit(e,p){
 if(net.role!=='host')return false;const big=e.owner==='voidorb'?.5:0;
 for(const peer of net.peers.values()){const pp=peer.v;if(!peer.name||!pp||(peer.flags&8)||peer.mode==='creative')continue;
  if(Math.abs(p.x-pp.x)<PW+.08+big&&Math.abs(p.z-pp.z)<PW+.08+big&&p.y>pp.y-big&&p.y<pp.y+PH+big){
   netSendPeer(peer,{t:'hurt',a:e.owner==='hostile'?4:e.owner==='smallfire'?5:6,c:e.owner==='fireball'||e.owner==='smallfire'?'fire':e.owner==='voidorb'?'starwing':'arrow',x:pp.x-e.vel.x,z:pp.z-e.vel.z,f:e.owner==='fireball'||e.owner==='smallfire'?5:0});return true;}}
 return false;
}
{const _xp=spawnXP;spawnXP=function(value,x,y,z){if(net.role==='host'&&net.credit){netSendPeer(net.credit,{t:'xp',v:value,p:[r2(x),r2(y),r2(z)]});return null;}return _xp(value,x,y,z);};}
{const _explode=explode;explode=function(x,y,z,radius){
 if(net.role==='client'&&!net.applying){netSend({t:'explode',p:[x,y,z],r:radius});return;}
 if(net.role==='host')netBroadcast({t:'boom',p:[r2(x),r2(y),r2(z)],r:radius});return _explode(x,y,z,radius);};}
{const _prime=primeTNT;primeTNT=function(x,y,z,fuse=4,restoring=false){
 if(net.role==='client'&&!restoring){if(world.getBlock(x,y,z)===B.tnt)netSend({t:'tnt',p:[x,y,z]});return null;}
 const e=_prime(x,y,z,fuse,restoring);if(e&&net.role==='host')netBroadcast({t:'tntp',p:[r2(e.pos.x),r2(e.pos.y),r2(e.pos.z)],f:fuse});return e;};}
function netTntVisual(m){if(!Array.isArray(m.p)||!m.p.every(Number.isFinite))return;const src=heldMeshFor(B.tnt).mesh,mesh=new THREE.Mesh(src.geometry,src.material.clone());
 mesh.scale.setScalar(.96);mesh.position.set(m.p[0],m.p[1]+.5,m.p[2]);scene.add(mesh);sfx.fuse();const end=performance.now()+Math.min(8,Math.max(.3,+m.f||4))*1000;
 const tick=()=>{const left=end-performance.now();if(left<=0||net.role!=='client'){scene.remove(mesh);mesh.material.dispose();return;}mesh.material.color.setScalar(Math.floor(left/150)%2?1.6:1);
  if(Math.random()<.45){boomInit();boomPart({x:m.p[0]+(Math.random()-.5)*.2,y:m.p[1]+1.02,z:m.p[2]+(Math.random()-.5)*.2,vx:(Math.random()-.5)*2.5,vy:1.5+Math.random()*2.5,vz:(Math.random()-.5)*2.5,kind:2,heat:.9,cool:2.5,size:.06,life:.4,grav:9});}
  requestAnimationFrame(tick);};tick();}
function netBoom(m){if(!Array.isArray(m.p)||!m.p.every(Number.isFinite))return;const [x,y,z]=m.p,r=Math.min(4,Math.max(1,+m.r||3));
 const id=world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z));explosionEffects(x,y,z,r,{wet:id>0&&!!BLOCKS[id].liquid});blastPlayer(x,y,z,r);}

/* ---- guest-side gameplay: the host simulates the world, guests see puppets ---- */
{const _tick=tickEntities;tickEntities=function(dt){return net.role==='client'?netClientTick(dt):_tick(dt);};}
{const _furn=updateFurnaces;updateFurnaces=function(dt){if(net.role!=='client')_furn(dt);};}
{const _seed=seedVillageMobs;seedVillageMobs=function(c){if(net.role!=='client')_seed(c);};}
{const _drop=dropContainer;dropContainer=function(x,y,z){if(net.role==='client'){world.containers.delete(posKey(x,y,z));return;}_drop(x,y,z);};}
{const _spawnMob=spawnMob;spawnMob=function(kind,x,y,z,options={}){
 if(net.role!=='client'||net.applying)return _spawnMob(kind,x,y,z,options);
 if(net.inUse){netSend({t:'spawn',k:kind,p:[x,y,z]});return {};}return null;};}
{const _hurt=hurtMob;hurtMob=function(e,amount){
 if(net.role==='client'&&e?.netId){if(e.dead||e.hurt>0)return false;netSend({t:'hit',n:e.netId,a:Math.round(amount)});e.hurt=.45;sfx.mob(e.kind,true,e.pos);return true;}
 return _hurt(e,amount);};}
// Guests right-clicking a mob ask the host ('use'); the host checks the request and runs the
// same mobUse as for itself, then replies ('used') with what to consume, give, say or ride.
{const _li=livingInteract;livingInteract=function(){
 if(net.role!=='client')return _li();const mob=raycastMob();
 if(mob?.netId&&mob.kind!=='villager'&&!ITEMS[inv.heldId()]?.spawn&&!(mob.kind==='boat'&&riding)){
  const now=performance.now();if(now-(net.useT||0)<200)return true;net.useT=now;
  net.useReq={n:mob.netId,i:inv.heldId()};netSend({t:'use',n:mob.netId,i:inv.heldId(),s:!!player.sneaking});return true;}
 net.inUse=true;try{return _li();}finally{net.inUse=false;}};}
function peerActor(peer,held,sneak){return {name:peer.name,local:false,held,mode:peer.mode,sneak,pos:peer.v,ops:[],
 consume(n=1){if(this.mode==='survival')this.ops.push(['c',n]);},give(id,n=1,st=null){this.ops.push(['g',packStack(makeStack(id,n,st))]);},
 wear(){this.ops.push(['w']);},toast(m){this.ops.push(['m',String(m)]);},mounted(){return peer.mount&&entities.includes(peer.mount)?peer.mount:null;},
 ride(e){e.rider=peer.name;e.mntT=null;peer.mount=e;this.ops.push(['r',e.nid||(e.nid=++net.mobSeq)]);}};}
function netUsed(m){
 const req=net.useReq;if(!req||req.n!==m.n||!Array.isArray(m.ops))return;net.useReq=null;
 for(const op of m.ops.slice(0,8)){if(!Array.isArray(op))continue;
  if(op[0]==='c'){const n=Math.max(1,Math.min(64,op[1]|0));if(inv.heldId()===req.i)inv.consumeHeld(n);else consumeInventory(req.i,n);onInventoryChange();}
  else if(op[0]==='g'){let st;try{st=unpackStack(op[1]);}catch(e){}if(st&&itemDef(st.id)&&st.count>0&&st.count<=64){const left=inv.add(st.id,st.count,st);if(left)spawnItem(st.id,left,player.pos.x,player.pos.y+1,player.pos.z,false,st);}}
  else if(op[0]==='w')wearHeld();
  else if(op[0]==='m')toast(netCleanText(op[1],120));
  else if(op[0]==='r'){const e=entities.find(x=>x.netId===op[1]);if(e&&!riding){riding=e;net.mountId=op[1];}}}
 swing();
}
{const _open=openContainerAt;openContainerAt=function(t){
 const b=BLOCKS[t.id];if(net.role!=='client'||!b?.container)return _open(t);
 const k=posKey(t.x,t.y,t.z),c=getContainer(t.x,t.y,t.z,b.container);c.netKey=k;net.viewing=k;net.viewJSON=null;netSend({t:'copen',k,type:b.container});openGui(c.type,c);};}
{const _sign=setSignText;setSignText=function(x,y,z,text){_sign(x,y,z,text);if(net.role&&!net.applying){const m={t:'sign',p:[x,y,z],s:signTexts.get(posKey(x,y,z))||''};if(net.role==='host')netBroadcast(m);else netSend(m);}};}
{const _sleep=sleepBed;sleepBed=function(x,y,z){if(net.role==='client'){world.spawn=[x+.5,y+1,z+.5];toast('Spawn point set. Only the host can sleep through the night');return false;}
 const ok=_sleep(x,y,z);if(ok&&net.role==='host')setTimeout(()=>netBroadcast({t:'chat',s:1,m:net.me+' slept through the night'}),600);return ok;};}
function netClientTick(dt){
 entityClock.tick++;combat.cooldown=Math.max(0,combat.cooldown-dt);combat.hurt=Math.max(0,combat.hurt-dt);
 tickProjectiles(dt);tickXP(dt);updateSigns(dt);tickFishing(dt);
 const saved=world.containers;world.containers=new Map();try{tickMagic(dt);}finally{world.containers=saved;}
 if(riding&&!entities.includes(riding))riding=null;
 for(const e of entities){e.prev.copy(e.pos);
  if(riding===e){(MOB_DEFS[e.kind].boat?tickBoatRide:tickRiding)(e,dt);if(e.kind==='strider'){const p=e.pos;if(BLOCKS[world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))]?.fluid==='lava'){p.y=Math.floor(p.y)+1;e.vel.y=0;}}}
  else if(e.netT){const ox=e.pos.x,oz=e.pos.z;e.pos.lerp(e.netT,.5);e.walk+=Math.hypot(e.pos.x-ox,e.pos.z-oz)*5;}
  e.hurt=Math.max(0,e.hurt-dt);e.age+=dt;}
 entityClock.ms=0;
}
const NET_MOB_FLAGS=['hurt','dead','baby','saddled','tamed','sitting','fuse','shorn'];
function netMobRow(e){const f=(e.hurt>0?1:0)|(e.dead?2:0)|(e.baby>0?4:0)|(e.saddled?8:0)|(e.tamed?16:0)|(e.sitting?32:0)|(e.fuse>0?64:0)|(e.shorn?128:0)|(e.sleeping?256:0);
 return [e.nid||(e.nid=++net.mobSeq),e.kind,r2(e.pos.x),r2(e.pos.y),r2(e.pos.z),r2(e.yaw),f,e.size||1];}
function netApplyMobs(list){
 if(!Array.isArray(list))return;const seen=new Set();
 for(const r of list){if(!Array.isArray(r))continue;const [id,kind,x,y,z,yaw,f,size]=r;if(!MOB_DEFS[kind]||![x,y,z,yaw].every(Number.isFinite))continue;seen.add(id);
  let e=entities.find(m=>m.netId===id);
  if(!e){net.applying=true;try{e=spawnMob(kind,x,y,z,{netId:id,size:size||1,yaw,persistent:true});}finally{net.applying=false;}if(!e)continue;e.netT=new THREE.Vector3(x,y,z);}
  e.netT.set(x,y,z);if(e===riding)e.netT.copy(e.pos);else e.yaw=yaw;if(f&1)e.hurt=Math.max(e.hurt,.2);e.dead=f&2?Math.max(e.dead||0,.3):0;e.baby=f&4?1e9:0;e.saddled=!!(f&8);e.tamed=!!(f&16);e.sitting=!!(f&32);e.fuse=f&64?1:0;e.shorn=f&128?1:0;e.sleeping=!!(f&256);
 }
 for(let i=entities.length-1;i>=0;i--){const e=entities[i];if(!seen.has(e.netId))removeMob(e);}
}

/* ---- connection lifecycle (host) ---- */
function netListing(){const mp=world.mp;return JSON.stringify({v:NET_V,id:mp.id,name:world.name,host:net.me,mode:mp.mode||player.mode,players:1+netJoined().length,max:NET_MAX,pub:net.pub,vis:mp.vis,code:mp.code,t:Date.now()});}
function netPublishListing(){if(net.role!=='host'||!world.mp)return;const l=netListing();if(world.mp.vis==='public')relay.pub(`${NET_NS}/servers/${world.mp.id}`,l,true);relay.pub(`${NET_NS}/code/${world.mp.code}`,l,true);}
async function netHostStart(){
 const mp=world.mp;if(net.role||!mp?.on)return;net.me=netNameOf()||'Host';
 net.role='host';net.dim=world.dimension||'overworld';net.peers.clear();net.pending.clear();
 try{net.kp=await ecdhPair();net.pub=await ecdhPub(net.kp);}catch(e){net.role=null;toast('Multiplayer needs a secure (https) page');return;}
 if(net.role!=='host')return;
 relay.start(mp.vis==='public'?{topic:`${NET_NS}/servers/${mp.id}`,payload:''}:null);relay.handlers.add(netHostSignal);relay.sub(`${NET_NS}/peer/${mp.id}`);
 for(const e of itemEntities)if(!e.nid){e.nid=net.tag+(++net.itemSeq);e.netCount=e.count;}
 netPublishListing();net.timers.list=0;
 netChat(`Hosting "${world.name}" · ${mp.vis==='public'?'public':'friends only'} · join code ${mp.code}`,'#ffff55');
}
async function netHostSignal(topic,payload){
 if(net.role!=='host'||!world.mp||topic!==`${NET_NS}/peer/${world.mp.id}`||!payload)return;
 let m;try{m=JSON.parse(payload);}catch(e){return;}
 if(m?.type!=='offer'||typeof m.from!=='string'||!/^[0-9a-f]{16,40}$/.test(m.from)||typeof m.pub!=='string'||net.pending.has(m.from)||net.peers.has(m.from))return;
 if(net.pending.size>6||net.peers.size>=NET_MAX*2)return;
 net.pending.add(m.from);setTimeout(()=>net.pending.delete(m.from),30000);
 const peer={id:m.from,name:null,v:null,flags:0,mode:'survival',chatT:[],ping:0,joinedAt:performance.now()};
 try{
  const key=await ecdhKey(net.kp,m.pub),body=await unseal(key,m);if(net.role!=='host'||body?.sdp?.type!=='offer')throw 0;
  const pc=peer.pc=new RTCPeerConnection(await netIce());net.peers.set(peer.id,peer);
  pc.ondatachannel=e=>{linkInit(peer,e.channel,msg=>netHostOnMsg(peer,msg),64);e.channel.onclose=()=>netDropPeer(peer,'left the world');};
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))netDropPeer(peer,'lost connection');};
  await pc.setRemoteDescription(body.sdp);await pc.setLocalDescription(await pc.createAnswer());await waitIce(pc);
  relay.pub(`${NET_NS}/peer/${m.from}`,JSON.stringify({type:'answer',from:world.mp.id,...await seal(key,{sdp:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}})}));
  setTimeout(()=>{if(!peer.name&&net.peers.get(peer.id)===peer)netDropPeer(peer,null);},30000);
 }catch(e){net.peers.delete(peer.id);try{peer.pc?.close();}catch(err){}}
}
function netDropPeer(peer,why){
 if(net.peers.get(peer.id)!==peer)return;net.peers.delete(peer.id);if(peer.mount){peer.mount.rider=null;peer.mount.mntT=null;peer.mount=null;}
 if(peer.name){netSaveGuest(peer);netDropAvatar(peer.name);if(why)netChat(`${peer.name} ${why}`,'#ffff55');netBroadcast({t:'leave',n:peer.name});netPublishListing();}
 linkClose(peer);
}
function netSaveGuest(peer){const rec=world.mp?.players?.[peer.name];if(rec&&peer.save)rec.s=peer.save;}
function netWelcome(peer,rec){
 const at=[player.pos.x+(Math.random()-.5)*2,player.pos.y,player.pos.z+(Math.random()-.5)*2];
 return {t:'welcome',you:peer.name,me:rec?.s||null,players:[net.me,...netJoined().map(p=>p.name)],...netSnapshot(at)};
}
function netHostOnMsg(peer,m){
 if(!peer.name){
  if(m.t!=='hello')return;const name=netCleanName(m.name),tok=String(m.tok||'').slice(0,64);
  const reject=reason=>{linkSend(peer,{t:'reject',reason});setTimeout(()=>netDropPeer(peer,null),1500);};
  if(m.v!==NET_V)return reject('This world is running a different version of Minercraft. Refresh the page and try again.');
  if(!netValidName(name))return reject('Pick a name of 3 to 16 letters, numbers or spaces.');
  if(netJoined().length>=NET_MAX-1)return reject('This world is full.');
  if(name.toLowerCase()===net.me.toLowerCase()||netJoined().some(p=>p.name.toLowerCase()===name.toLowerCase()))return reject(`Someone called ${name} is already playing. Pick another name.`);
  const players=world.mp.players||(world.mp.players={}),key=Object.keys(players).find(k=>k.toLowerCase()===name.toLowerCase());
  if((world.mp.banned||[]).includes(name.toLowerCase()))return reject('You were removed from this world by the host.');
  let rec=key?players[key]:null;const th=hashStr('tok:'+tok).toString(36);
  if(rec&&rec.tok!==th)return reject(`The name ${name} belongs to another player in this world. Pick another name.`);
  if(!rec)rec=players[name]={tok:th,s:null};
  peer.name=name;peer.mode=world.mp.mode||player.mode;peer.v=new THREE.Vector3(...(rec.s?.p||[player.pos.x,player.pos.y,player.pos.z]).slice(0,3));
  peer.target={pos:peer.v,mode:peer.mode,active:true,hurt:(n,c,s)=>netSendPeer(peer,{t:'hurt',a:n,c,x:s?.x,z:s?.z})};
  net.pending.delete(peer.id);linkSend(peer,netWelcome(peer,rec));netSendGraves(peer);
  netBroadcast({t:'join',n:name},peer);netChat(`${name} joined the world`,'#ffff55');sfx.pop?.();netPublishListing();return;
 }
 switch(m.t){
  case 'st':{const s=m.s;if(!Array.isArray(s)||s.length<8||!s.slice(0,5).every(Number.isFinite))return;peer.v.set(s[0],s[1],s[2]);peer.yaw=s[3];peer.pitch=s[4];peer.held=s[5]|0;peer.flags=s[6]|0;peer.off=s[8]|0;peer.target.active=!(peer.flags&8);
   peer.target.held=peer.held;peer.target.gold=!!(peer.flags&32);const hh=peer.heldHist||(peer.heldHist=[]);if(!hh.length||hh[hh.length-1][0]!==peer.held){hh.push([peer.held,performance.now()]);if(hh.length>4)hh.shift();}else hh[hh.length-1][1]=performance.now();
   if(peer.mount&&(!entities.includes(peer.mount)||peer.mount.dead)){peer.mount.rider=null;peer.mount=null;}
   netAvatarState(peer.name,s[0],s[1],s[2],s[3],s[4],s[5],s[6],peer.mount?.nid||0,peer.off);break;}
  case 'b':{if(m.d!==(world.dimension||'overworld')||!Array.isArray(m.e)||m.e.length>8192)return;
   for(const r of m.e){if(!Array.isArray(r))continue;const [x,y,z,id]=r;if(![x,y,z,id].every(Number.isInteger)||!BLOCKS[id]||y<0||y>=CH)continue;
    if(Math.abs(x-peer.v.x)>96||Math.abs(z-peer.v.z)>96)continue;netApplyEdit(x,y,z,id);net.editQ.push([x,y,z,id]);
    if(id===B.button_on)redstoneTimers.set(posKey(x,y,z),{tick:redstoneClock.tick+20,id:B.button});}break;}
  case 'chat':{const now=performance.now();peer.chatT=peer.chatT.filter(t=>now-t<5000);if(peer.chatT.length>=5)return;peer.chatT.push(now);
   const text=netCleanText(m.m,180).trim();if(!text)return;netChat(`<${peer.name}> ${text}`);netBroadcast({t:'chat',f:peer.name,m:text},peer);break;}
  case 'hit':{const e=entities.find(x=>x.nid===m.n);if(!e||e.pos.distanceToSquared(peer.v)>100)return;const a=Math.max(0,Math.min(30,m.a|0)),sx=player.pos.x,sz=player.pos.z;
   player.pos.x=peer.v.x;player.pos.z=peer.v.z;net.credit=peer;try{hurtMob(e,a);}finally{player.pos.x=sx;player.pos.z=sz;net.credit=null;}break;}
  case 'it+':{if(typeof m.n!=='string'||!m.n.includes(':'))return;const e=netSpawnRemoteItem(m);if(e)netBroadcast(netItemMsg(e),peer);break;}
  case 'take':{const e=itemEntities.find(x=>x.nid===m.n);if(!e||e.fly||e.pos.distanceToSquared(peer.v)>16)return;const st=packStack(e);
   net.applying=true;try{removeItem(e);}finally{net.applying=false;}netBroadcast({t:'it-',n:m.n,by:peer.name});linkSend(peer,{t:'give',st});break;}
  case 'copen':{if(typeof m.k!=='string'||!/^-?\d+,-?\d+,-?\d+$/.test(m.k))return;const [x,y,z]=m.k.split(',').map(Number);if(Math.abs(x-peer.v.x)>12||Math.abs(z-peer.v.z)>12)return;
   const id=world.getBlock(x,y,z),type=id>0?BLOCKS[id].container:(['chest','furnace','hopper','brewing','dispenser','enrichment'].includes(m.type)?m.type:null);if(!type)return;
   getContainer(x,y,z,type);peer.viewing=m.k;peer.viewJSON=null;net.timers.cont=1;break;}
  case 'cset':{if(peer.viewing!==m.k||!Array.isArray(m.s))return;const c=world.containers.get(m.k);if(!c||m.s.length!==c.slots.length)return;
   c.slots=m.s.map(s=>{try{const st=unpackStack(s);return st&&itemDef(st.id)&&st.count>0&&st.count<=64?st:null;}catch(e){return null;}});
   peer.viewJSON=netContainerJSON(c);if(guiOpen&&guiData===c)renderGui();
   if(c.type==='grave'&&c.slots.every(x=>!x)){if(guiOpen&&guiData===c)closeGuiSilently();removeGrave(c,peer);peer.viewing=null;}break;}
  case 'grave':{const now=performance.now();if(now-(peer.graveT||0)<3000||!Array.isArray(m.p)||m.p.length!==3||!m.p.every(Number.isFinite)||!Array.isArray(m.s)||m.s.length>41)return;
   if(Math.hypot(m.p[0]-peer.v.x,m.p[2]-peer.v.z)>10)return;peer.graveT=now;
   const slots=new Array(41).fill(null);m.s.forEach((v,i)=>{try{const st=unpackStack(v);if(st&&itemDef(st.id)&&st.count>0&&st.count<=maxStack(st.id))slots[i]=st;}catch(e){}});
   const spot=slots.some(Boolean)?digGrave(m.p[0],m.p[1],m.p[2],slots,peer.name,Math.max(0,Math.min(100000,m.x|0)),+m.y||0):null;
   if(!spot)for(const st of slots)if(st)spawnItem(st.id,st.count,m.p[0],m.p[1]+1,m.p[2],true,st);   // nowhere to dig: drop them as before
   netSendGraves(peer);break;}
  case 'pvp':{if(!world.mp?.pvp||typeof m.n!=='string')return;const now=performance.now();if(now-(peer.pvpT||0)<450)return;peer.pvpT=now;
   const a=Math.max(1,Math.min(20,m.a|0));
   if(m.n===net.me){if(peer.v.distanceTo(player.pos)>6)return;netAvatarState(peer.name,peer.v.x,peer.v.y,peer.v.z,peer.yaw,peer.pitch,peer.held,(peer.flags|2));mobDamage(a,'pvp',{x:peer.v.x,z:peer.v.z});return;}
   const t=netJoined().find(p=>p.name===m.n);if(!t||t===peer||!t.v||t.v.distanceTo(peer.v)>6||(t.flags&8))return;netSendPeer(t,{t:'hurt',a,c:'pvp',x:peer.v.x,z:peer.v.z});break;}
  case 'cclose':peer.viewing=null;break;
  case 'sign':{if(!Array.isArray(m.p)||!m.p.every(Number.isInteger))return;net.applying=true;try{setSignText(m.p[0],m.p[1],m.p[2],netCleanText(m.s,16));}finally{net.applying=false;}
   netBroadcast({t:'sign',p:m.p,s:signTexts.get(posKey(...m.p))||''},peer);break;}
  case 'tnt':{if(!Array.isArray(m.p)||!m.p.every(Number.isInteger)||Math.abs(m.p[0]-peer.v.x)>8||Math.abs(m.p[2]-peer.v.z)>8)return;primeTNT(m.p[0],m.p[1],m.p[2]);break;}
  case 'explode':{if(!Array.isArray(m.p)||!m.p.every(Number.isFinite)||Math.abs(m.p[0]-peer.v.x)>64||Math.abs(m.p[2]-peer.v.z)>64)return;explode(m.p[0],m.p[1],m.p[2],Math.min(3,Math.max(1,m.r|0)));break;}
  case 'spawn':{if(!MOB_DEFS[m.k]||MOB_DEFS[m.k].boss||!Array.isArray(m.p)||!m.p.every(Number.isFinite)||Math.abs(m.p[0]-peer.v.x)>8||Math.abs(m.p[2]-peer.v.z)>8)return;spawnMob(m.k,m.p[0],m.p[1],m.p[2],{persistent:!MOB_DEFS[m.k].hostile});break;}
  case 'use':{const now=performance.now();if(now-(peer.useT||0)<150)return;peer.useT=now;
   const e=entities.find(x=>x.nid===m.n&&!x.dead),held=m.i|0;if(!e||!Number.isInteger(m.i)||held<0||held&&!itemDef(held))return;
   // the request must match what the guest was last seen holding, and the mob must be in reach
   if(!(peer.heldHist||[]).some(h=>h[0]===held&&now-h[1]<1500))return linkSend(peer,{t:'used',n:m.n,ops:[]});
   const r=5.5+MOB_DEFS[e.kind].w*mobScale(e);if(e.pos.distanceToSquared(peer.v)>r*r)return linkSend(peer,{t:'used',n:m.n,ops:[]});
   const a=peerActor(peer,held,!!m.s);mobUse(a,e);linkSend(peer,{t:'used',n:m.n,ops:a.ops});break;}
  case 'mnt':{const e=peer.mount;if(!e||e.nid!==m.n||e.rider!==peer.name||!Array.isArray(m.p)||m.p.length!==3||!m.p.every(Number.isFinite)||!Number.isFinite(m.y))return;
   const [x,y,z]=m.p,ref=e.mntT||e.pos;if(Math.hypot(x-ref.x,z-ref.z)>4||Math.abs(y-ref.y)>4||Math.hypot(x-peer.v.x,z-peer.v.z)>4||y<-64||y>CH+8)return;
   (e.mntT||(e.mntT=new THREE.Vector3())).set(x,y,z);e.mntYaw=m.y;break;}
  case 'dmt':{const e=peer.mount;if(e&&(e.nid===m.n||!m.n)){e.rider=null;e.mntT=null;}peer.mount=null;break;}
  case 'save':{const s=m.s;if(!s||!Array.isArray(s.inv)||s.inv.length>36||!Array.isArray(s.p)||!s.p.every(Number.isFinite))return;peer.save=s;netSaveGuest(peer);break;}
  case 'pi':linkSend(peer,{t:'po',k:m.k});break;
  case 'po':if(Number.isFinite(m.k))peer.ping=Math.round(performance.now()-m.k);break;
  case 'bye':if(m.s)peer.save=m.s;netDropPeer(peer,'left the world');break;
 }
}
function netSendGraves(peer){linkSend(peer,{t:'graves',l:world.graves.filter(g=>g.o===peer.name).slice(-16).map(g=>[g.x,g.y,g.z,g.d])});}
function netContainerJSON(c){return JSON.stringify({s:c.slots.map(packStack),b:c.burn||0,bm:c.burnMax||0,c:c.cook||0});}
function netStop(reason){
 if(!net.role)return;const role=net.role;
 if(role==='host'){for(const p of net.peers.values()){if(p.name){netSaveGuest(p);linkSend(p,{t:'bye',reason});}}
  if(world.mp){relay.pub(`${NET_NS}/code/${world.mp.code}`,'',true);if(world.mp.vis==='public')relay.pub(`${NET_NS}/servers/${world.mp.id}`,'',true);}
  const peers=[...net.peers.values()];setTimeout(()=>peers.forEach(linkClose),400);net.peers.clear();relay.handlers.delete(netHostSignal);setTimeout(()=>{if(!net.role&&!netLobby.open)relay.stop();},600);}
 else{net.leaving=true;netSend({t:'bye',s:netGuestSave()});const h=net.host;setTimeout(()=>linkClose(h),300);net.host=null;relay.stop();
  if(net.prevDifficulty!==undefined){CONFIG.difficulty=net.prevDifficulty;net.prevDifficulty=undefined;}
  if(net.prevSlot!==undefined){worldSlot=net.prevSlot;net.prevSlot=undefined;}world.loadedSlot=null;}
 net.role=null;net.editQ=[];net.newItems=[];net.viewing=null;net.roster=[];net.mountId=null;net.useReq=null;netClearAvatars();netTabEl.style.display='none';
 for(const e of entities){e.rider=null;e.mntT=null;}
 for(const e of itemEntities)delete e.nid;
}

/* ---- connection lifecycle (guest) ---- */
function netGuestSave(){return {inv:inv.slots.map(packStack),armor:armorSlots.map(packStack),off:packStack(offhand[0]),sel:inv.sel,hp:player.health,food:player.food,sat:player.sat,xp:player.xp,fx:player.effects||{},
 p:[r2(player.pos.x),r2(player.pos.y),r2(player.pos.z),r2(player.yaw),r2(player.pitch)]};}
async function netJoin(listing){
 const name=netNameOf();if(!netValidName(name)){netConnectFail('Pick a name of 3 to 16 letters, numbers or spaces first.');return;}
 if(listing.v!==NET_V){netConnectFail('That world is running a different version of Minercraft. Refresh the page and try again.');return;}
 netShowConnect(`Connecting to ${listing.name}…`,'Finding the host');
 const attempt=net.attempt={id:netRandHex(10),listing,done:false};
 const fail=msg=>{if(net.attempt!==attempt||attempt.done)return;attempt.done=true;relay.handlers.delete(onSignal);try{attempt.pc?.close();}catch(e){}net.attempt=null;if(net.role==='client'&&!net.inWorld)net.role=null;netConnectFail(msg);};
 attempt.fail=fail;
 const onSignal=async(topic,payload)=>{if(topic!==`${NET_NS}/peer/${attempt.id}`||!payload||attempt.answered)return;let m;try{m=JSON.parse(payload);}catch(e){return;}
  if(m.type!=='answer'||m.from!==listing.id)return;attempt.answered=true;try{const body=await unseal(attempt.key,m);await attempt.pc.setRemoteDescription(body.sdp);netConnectStatus('Joining the world');}catch(e){fail('The host sent an invalid reply.');}};
 relay.start(null);relay.handlers.add(onSignal);relay.sub(`${NET_NS}/peer/${attempt.id}`);
 try{
  const kp=await ecdhPair();attempt.key=await ecdhKey(kp,listing.pub);const pub=await ecdhPub(kp);
  const pc=attempt.pc=new RTCPeerConnection(await netIce()),dc=pc.createDataChannel('game',{ordered:true}),link={pc};
  linkInit(link,dc,msg=>netClientOnMsg(link,msg,attempt),8192);
  dc.onopen=()=>{netConnectStatus('Saying hello');linkSend(link,{t:'hello',v:NET_V,name,tok:netEnsureToken()});};
  dc.onclose=()=>{if(net.host===link&&!net.leaving){netStop();netLostHost('Lost connection to the host.');}else if(!attempt.done)fail('The host closed the connection.');};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){if(net.host===link&&!net.leaving){netStop();netLostHost('Lost connection to the host.');}else fail("Couldn't connect to the host. A firewall on one of your networks may be blocking peer-to-peer connections.");}};
  await pc.setLocalDescription(await pc.createOffer());await waitIce(pc);
  const offer=JSON.stringify({type:'offer',from:attempt.id,pub,...await seal(attempt.key,{sdp:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}})});
  const send=()=>{if(!attempt.answered&&!attempt.done)relay.pub(`${NET_NS}/peer/${listing.id}`,offer);};send();setTimeout(send,5000);setTimeout(send,11000);
  setTimeout(()=>{if(!attempt.answered)fail("The host didn't answer. They may have closed the world.");},20000);
  setTimeout(()=>fail("Couldn't connect to the host. A firewall on one of your networks may be blocking peer-to-peer connections."),35000);
 }catch(e){fail('Could not start a connection in this browser.');}
}
function netClientOnMsg(link,m,attempt){
 if(m.t==='reject'){attempt.fail?.(netCleanText(m.reason,200)||'The host refused the connection.');return;}
 if(m.t==='welcome'){if(attempt.done)return;attempt.done=true;net.worldKey=String(attempt.listing?.id||'x').slice(0,40);net.wpStore=null;net.graves=[];net.pvp=!!m.pvp;relay.stop();net.host=link;net.role='client';net.attempt=null;net.leaving=false;netEnterWorld(m,false);return;}
 if(net.host!==link)return;
 switch(m.t){
  case 'realm':world.realm=normRealm(m.r);REALM.key='';break;
  case 'rfx':realmClientFx(m);break;
  case 'dim':netEnterWorld(m,true);netChat(`${m.host} led everyone to ${m.dim==='nether'?'the Nether':m.dim==='end'?'the End':m.dim==='groundzero'?'Ground Zero':m.dim==='outerend'?'the Outer Realm':'the Overworld'}`,'#ffff55');break;
  case 'ps':if(Array.isArray(m.l)){const live=new Set();for(const r of m.l){if(!Array.isArray(r)||typeof r[0]!=='string'||r[0]===net.me)continue;live.add(r[0]);netAvatarState(r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[7],r[8]|0,r[9]|0);}
   for(const name of [...net.avatars.keys()])if(!live.has(name))netDropAvatar(name);}break;
  case 'b':if(Array.isArray(m.e))for(const r of m.e){if(!Array.isArray(r))continue;const [x,y,z,id]=r;if([x,y,z,id].every(Number.isInteger)&&BLOCKS[id])netApplyEdit(x,y,z,id);}break;
  case 'mobs':netApplyMobs(m.l);break;
  case 'it+':netSpawnRemoteItem(m);break;
  case 'it-':{const e=itemEntities.find(x=>x.nid===m.n);if(e){net.applying=true;try{removeItem(e);}finally{net.applying=false;}}break;}
  case 'itc':{const e=itemEntities.find(x=>x.nid===m.n);if(e&&m.c>0&&m.c<=64&&e.count!==m.c){e.count=m.c;itemGroup.remove(e.mesh);e.mesh.userData.mat.dispose();e.mesh=makeItemVisual(e.id,e.count);itemGroup.add(e.mesh);}break;}
  case 'give':{let st;try{st=unpackStack(m.st);}catch(e){}if(!st||!itemDef(st.id))break;const left=inv.add(st.id,st.count,st);sfx.pop?.();checkAdvancement?.(st.id);if(left>0)spawnItem(st.id,left,player.pos.x,player.pos.y+1,player.pos.z,false,st);onInventoryChange();break;}
  case 'time':if(typeof m.lk==='boolean')world.dayLock=m.lk;if(net.pvp!==!!m.pvp&&net.inWorld)toast('Friendly fire is '+(m.pvp?'on':'off'));net.pvp=!!m.pvp;if(Number.isFinite(m.d))dayTime=m.d;if(Number.isFinite(m.n))dayCount=m.n;if(Array.isArray(m.w)&&weather.type!==m.w[0])setWeather(m.w[0],1e9);weather.remaining=1e9;if(m.diff)CONFIG.difficulty=m.diff;break;
  case 'chat':netChat(m.s?String(m.m):`<${m.f}> ${netCleanText(m.m,180)}`,m.s?'#ffff55':null);break;
  case 'join':netChat(`${m.n} joined the world`,'#ffff55');break;
  case 'leave':netChat(`${m.n} left the world`,'#ffff55');netDropAvatar(m.n);break;
  case 'roster':if(Array.isArray(m.l))net.roster=m.l;break;
  case 'cdata':{if(net.viewing!==m.k||!guiOpen||guiData?.netKey!==m.k||!m.c||!Array.isArray(m.c.s))break;const c=guiData;if(m.c.s.length!==c.slots.length)break;
   c.slots.splice(0,c.slots.length,...m.c.s.map(s=>{try{return unpackStack(s);}catch(e){return null;}}));c.burn=m.c.b;c.burnMax=m.c.bm;c.cook=m.c.c;
   net.viewJSON=JSON.stringify(c.slots.map(packStack));renderGui();break;}
  case 'sign':if(Array.isArray(m.p)&&m.p.every(Number.isInteger)){net.applying=true;try{setSignText(m.p[0],m.p[1],m.p[2],netCleanText(m.s,16));}finally{net.applying=false;}}break;
  case 'hurt':{const a=Math.max(0,Math.min(20,+m.a||0));if(mobDamage(a,typeof m.c==='string'?m.c:'zombie',Number.isFinite(m.x)?{x:m.x,z:m.z}:null)&&m.f>0&&!player.effects?.fire_resistance)player.fire=m.f;break;}
  case 'used':netUsed(m);break;
  case 'graves':if(Array.isArray(m.l)){net.graves=m.l.filter(g=>Array.isArray(g)&&g.slice(0,3).every(Number.isInteger)&&DIMENSIONS.includes(g[3])).map(g=>({x:g[0],y:g[1],z:g[2],d:g[3],o:net.me}));if(gameState==='dead')deathGrave.textContent=graveLine(myGrave());}break;
  case 'xp':if(Array.isArray(m.p)&&m.p.every(Number.isFinite)&&m.v>0&&m.v<100)spawnXP(m.v|0,m.p[0],m.p[1],m.p[2]);break;
  case 'boom':netBoom(m);break;
  case 'tntp':netTntVisual(m);break;
  case 'pi':linkSend(link,{t:'po',k:m.k});break;
  case 'kick':case 'bye':net.leaving=true;netStop();netLostHost(netCleanText(m.reason,200)||'The host closed the world.');break;
 }
}
function netEnterWorld(w,dimChange){
 const keep=dimChange?netGuestSave():null,s=dimChange?keep:w.me;
 if(net.prevSlot===undefined)net.prevSlot=worldSlot;worldSlot='__mp';
 if(net.prevDifficulty===undefined)net.prevDifficulty=CONFIG.difficulty;CONFIG.difficulty=['peaceful','easy','normal','hard'].includes(w.diff)?w.diff:'normal';
 net.me=w.you||net.me;net.dim=w.dim;net.inWorld=true;netClearAvatars();
 const spawn=Array.isArray(w.spawn)&&w.spawn.every(Number.isFinite)?w.spawn:null,at=Array.isArray(w.at)&&w.at.every(Number.isFinite)?w.at:[.5,80,.5];
 const pos=dimChange?at:s?.p&&s.p.every(Number.isFinite)?s.p:spawn||at;
 const meta={v:24,realm:normRealm(w.rl),realmGen:1,endGen:w.eg===2?2:1,decor:Array.isArray(w.dc)?{[DIMENSIONS.includes(w.dim)?w.dim:'overworld']:w.dc}:{},graves:[],waypoints:{},villages:{},blasts:Array.isArray(w.blasts)?w.blasts.filter(validBlast):[],netherGen:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].includes(w.ng)?w.ng:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].includes(w.gen)?w.gen:16,dayLock:!!w.lk,name:String(w.name||'World').slice(0,32),seed:w.seed|0,mode:w.mode==='creative'?'creative':'survival',generator:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].includes(w.gen)?w.gen:16,dimension:DIMENSIONS.includes(w.dim)?w.dim:'overworld',
  spawn:dimChange?at:spawn,time:+w.day||0,days:w.days|0,weather:{type:Array.isArray(w.w)?w.w[0]:'clear',remaining:1e9},
  p:{x:pos[0],y:pos[1],z:pos[2],yaw:pos[3]||0,pitch:pos[4]||0,fire:0,hp:s?.hp??20,food:s?.food??20,sat:s?.sat??5,xp:s?.xp??0,fly:false},
  inv:s?.inv||[],armor:s?.armor||[],offhand:s?.off||null,sel:s?.sel||0,effects:s?.fx||{},signs:Array.isArray(w.signs)?w.signs:[],pistons:Array.isArray(w.pistons)?w.pistons:[],
  mobs:[],mobChunks:[],items:[],containers:[],xpOrbs:[],advancements:[],stats:{},plantAges:[],endPortals:[],endBoss:{defeated:true},tnt:[],portalLinks:[],dimensions:{}};
 net.applying=true;try{beginGame(meta.seed,meta,meta.mode);}finally{net.applying=false;}
 world.persist=false;world.mp=null;world.edits.clear();world.dirtyEdits.clear();world.containers.clear();
 for(const [k,v] of Object.entries(w.edits||{})){const m=/^(-?\d+),(-?\d+)$/.exec(k);if(m)world.edits.set(ckey(+m[1],+m[2]),netDecodeEdits(v));}
 for(const it of w.items||[])if(Array.isArray(it))netSpawnRemoteItem({n:it[0],i:[it[1],it[2],it[3],it[4]],p:[it[5],it[6],it[7]],v:[0,0,0],dl:0});
 if(dimChange||!s?.p){respawnPending=true;spawnPending=true;}
 if(Array.isArray(w.players))net.roster=w.players.map(n=>[n,0,n===w.host]);
 $('mpconnect').classList.add('hidden');
 if(!dimChange)netChat(`Joined ${meta.name} hosted by ${w.host}. Press T to chat, Tab for players.`,'#ffff55');
}
function netLostHost(msg){net.inWorld=false;if(gameState!=='title'){closeGuiSilently();toTitle();}netConnectFail(msg,'Disconnected');}

/* ---- per-frame networking ---- */
function netFrame(dt){
 const t=net.timers;for(const k in t)t[k]+=dt;
 netUpdateAvatars(dt);
 if(net.role==='host'){
  const dim=world.dimension||'overworld';
  if(net.dim!==dim){if(gameState==='loading'){net.editQ=[];return;}net.dim=dim;for(const p of netJoined()){p.viewing=null;linkSend(p,{t:'dim',...netSnapshot([player.pos.x,player.pos.y,player.pos.z])});}netPublishListing();}
  if(gameState==='loading'){net.editQ=[];net.newItems=[];return;}
  netFlushItems();netHostItemCounts();
  if(net.editQ.length){const e=net.editQ;net.editQ=[];for(let i=0;i<e.length;i+=4096)netBroadcast({t:'b',e:e.slice(i,i+4096)});}
  const peers=netJoined();
  if(t.ps>=1/12){t.ps=0;const rows=[[net.me,r2(player.pos.x),r2(player.pos.y),r2(player.pos.z),r2(player.yaw),r2(player.pitch),inv.heldId()||0,netMyFlags(),riding?(riding.nid||(riding.nid=++net.mobSeq)):0,offhand[0]?.id||0]];
   for(const p of peers)if(p.v)rows.push([p.name,r2(p.v.x),r2(p.v.y),r2(p.v.z),r2(p.yaw||0),r2(p.pitch||0),p.held||0,p.flags||0,p.mount?.nid||0,p.off||0]);
   for(const p of peers)linkSend(p,{t:'ps',l:rows.filter(r=>r[0]!==p.name)});}
  if(t.mobs>=.1){t.mobs=0;for(const p of peers){if(!p.v)continue;const l=[];for(const e of entities)if(e.pos.distanceToSquared(p.v)<80*80||MOB_DEFS[e.kind].boss)l.push(netMobRow(e));linkSend(p,{t:'mobs',l});}}
  if(t.time>=2){t.time=0;netBroadcast({t:'time',d:dayTime,n:dayCount,w:[weather.type,weather.remaining],diff:CONFIG.difficulty,pvp:!!world.mp?.pvp,lk:!!world.dayLock});}
  if(t.cont>=.25){t.cont=0;for(const p of peers){if(!p.viewing)continue;const c=world.containers.get(p.viewing);if(!c)continue;const j=netContainerJSON(c);if(j!==p.viewJSON){p.viewJSON=j;const o=JSON.parse(j);linkSend(p,{t:'cdata',k:p.viewing,c:o});}}}
  if(t.ping>=3){t.ping=0;for(const p of peers)linkSend(p,{t:'pi',k:performance.now()});const l=[[net.me,0,1],...peers.map(p=>[p.name,p.ping||0,0])];net.roster=l;netBroadcast({t:'roster',l});}
  if(t.list>=25){t.list=0;netPublishListing();}
 }else if(net.role==='client'&&net.host){
  if(gameState==='loading'){net.editQ=[];return;}
  netFlushItems();netClientItems();
  if(net.editQ.length){const e=net.editQ;net.editQ=[];for(let i=0;i<e.length;i+=4096)netSend({t:'b',d:world.dimension||'overworld',e:e.slice(i,i+4096)});}
  if(net.mountId&&(!riding||riding.netId!==net.mountId)){netSend({t:'dmt',n:net.mountId});net.mountId=null;}
  if(t.ps>=1/12){t.ps=0;netSend({t:'st',s:[r2(player.pos.x),r2(player.pos.y),r2(player.pos.z),r2(player.yaw),r2(player.pitch),inv.heldId()||0,netMyFlags(),player.health,offhand[0]?.id||0]});
   if(riding&&riding.netId===net.mountId)netSend({t:'mnt',n:net.mountId,p:[r2(riding.pos.x),r2(riding.pos.y),r2(riding.pos.z)],y:r2(riding.yaw)});}
  if(net.viewing){if(!guiOpen||guiData?.netKey!==net.viewing){netSend({t:'cclose',k:net.viewing});net.viewing=null;}
   else if(net.viewJSON!==null){const j=JSON.stringify(guiData.slots.map(packStack));if(j!==net.viewJSON){net.viewJSON=j;netSend({t:'cset',k:net.viewing,s:guiData.slots.map(packStack)});}}}
  if(t.save>=10){t.save=0;netSend({t:'save',s:netGuestSave()});}
 }
 netUpdateTab();
}

/* ---- chat & commands ---- */
{const _cmd=command;command=function(line){
 if(!net.role)return _cmd(line);const text=line.trim(),cmd=text.split(/\s+/)[0].toLowerCase();
 if(!text.startsWith('/')){const msg=netCleanText(text,180);netChat(`<${net.me}> ${msg}`);if(net.role==='host')netBroadcast({t:'chat',f:net.me,m:msg});else netSend({t:'chat',m:msg});return true;}
 if(cmd==='/list'){const names=net.role==='host'?[net.me,...netJoined().map(p=>p.name)]:net.roster.map(r=>r[0]);chatLine(`${names.length} online: ${names.join(', ')}`);return true;}
 if(cmd==='/help'){_cmd(line);chatLine(net.role==='host'?'Multiplayer: /list /kick <name> /ban <name>':'Multiplayer: /list');return true;}
 if(net.role==='host'&&(cmd==='/kick'||cmd==='/ban')){const who=text.slice(cmd.length).trim().toLowerCase(),p=netJoined().find(q=>q.name.toLowerCase()===who);
  if(!p){chatLine('No player called '+who);return false;}
  if(cmd==='/ban'){world.mp.banned=[...new Set([...(world.mp.banned||[]),who])];}
  linkSend(p,{t:'kick',reason:cmd==='/ban'?'The host banned you from this world.':'The host removed you from the world.'});setTimeout(()=>netDropPeer(p,cmd==='/ban'?'was banned':'was removed'),300);return true;}
 if(net.role==='client'&&['/time','/weather','/dimension','/difficulty','/gamemode','/give','/tp'].includes(cmd)){chatLine(`Only the host can use ${cmd} in multiplayer.`);return false;}
 return _cmd(line);};}

/* ---- Tab player list ---- */
const netTabEl=el('div','panel',{position:'fixed',left:'50%',top:g(10),transform:'translateX(-50%)',padding:g(6),minWidth:g(140),display:'none',zIndex:22,pointerEvents:'none',fontSize:g(10),background:'rgba(0,0,0,.6)',color:'#fff',boxShadow:'none',border:'none'},document.body);
let netTabHeld=false;
addEventListener('keydown',e=>{if(e.code==='Tab'&&net.role&&gameState!=='title'){e.preventDefault();netTabHeld=true;}});
addEventListener('keyup',e=>{if(e.code==='Tab')netTabHeld=false;});
addEventListener('blur',()=>{netTabHeld=false;});
function netUpdateTab(){
 const show=netTabHeld&&!!net.role&&['playing','chat','paused'].includes(gameState);netTabEl.style.display=show?'block':'none';if(!show)return;
 const rows=net.roster.length?net.roster:[[net.me,0,net.role==='host']];const key=JSON.stringify(rows);if(netTabEl._k===key)return;netTabEl._k=key;netTabEl.innerHTML='';
 const head=el('div','sh',{textAlign:'center',marginBottom:g(4),color:'#ffff55'},netTabEl);head.textContent=`${world.name} · ${rows.length}/${NET_MAX} players`;
 for(const [name,ping,host] of rows){const r=el('div',null,{display:'flex',justifyContent:'space-between',gap:g(12),padding:`${g(1)} 0`},netTabEl);
  const n=el('span','sh',null,r);n.textContent=(host?'★ ':'')+name+(name===net.me?' (you)':'');const p=el('span',null,{color:host?'#aaa':ping<120?'#80ff80':ping<300?'#ffff55':'#ff8080'},r);p.textContent=host?'host':ping?ping+' ms':'…';}
}

/* ---- server browser ---- */
const netLobby={open:false,listings:new Map(),selected:null,codeWait:null};
function netLobbyHandler(topic,payload){
 const prefix=`${NET_NS}/servers/`,cprefix=`${NET_NS}/code/`;
 if(topic.startsWith(prefix)){const id=topic.slice(prefix.length);if(!payload){netLobby.listings.delete(id);netRenderLobby();return;}
  let d;try{d=JSON.parse(payload);}catch(e){return;}if(!netListingOk(d)||d.id!==id||d.vis!=='public')return;netLobby.listings.set(id,d);netRenderLobby();}
 else if(topic.startsWith(cprefix)&&netLobby.codeWait&&topic===`${cprefix}${netLobby.codeWait.code}`){if(!payload)return;let d;try{d=JSON.parse(payload);}catch(e){return;}
  if(!netListingOk(d)||Date.now()-d.t>NET_STALE)return;const w=netLobby.codeWait;netLobby.codeWait=null;clearTimeout(w.timer);relay.unsub(topic);netJoin(d);}
}
function netListingOk(d){return d&&typeof d.id==='string'&&/^[0-9a-f]{16,40}$/.test(d.id)&&typeof d.pub==='string'&&d.pub.length<200&&Number.isFinite(d.t)&&typeof d.name==='string';}
relay.handlers.add(netLobbyHandler);
function netOpenLobby(){
 showScreen('multiplayer');netLobby.open=true;$('mpName').value=CONFIG.playerName||'';relay.start(null);relay.sub(`${NET_NS}/servers/+`);
 netRenderLobby();clearInterval(netLobby.timer);netLobby.timer=setInterval(netRenderLobby,1000);
 if(!netValidName(netNameOf()))setTimeout(()=>$('mpName').focus(),50);
}
function netCloseLobby(stop=true){netLobby.open=false;clearInterval(netLobby.timer);if(netLobby.codeWait){clearTimeout(netLobby.codeWait.timer);netLobby.codeWait=null;}if(stop&&!net.role&&!net.attempt)relay.stop();}
function netLobbyStatus(){if(netLobby.open)netRenderLobby();}
function netVisibleListings(){const q=$('mpSearch').value.trim().toLowerCase(),now=Date.now();
 return [...netLobby.listings.values()].filter(d=>now-d.t<NET_STALE&&(!q||d.name.toLowerCase().includes(q)||String(d.host||'').toLowerCase().includes(q)))
  .sort((a,b)=>(b.v===NET_V)-(a.v===NET_V)||(b.players||0)-(a.players||0)||a.name.localeCompare(b.name));}
function netRenderLobby(){
 if(!netLobby.open)return;const list=netVisibleListings(),box=$('mpList'),conn=relay.connected(),age=performance.now()-relay.startedAt;
 if(netLobby.selected&&!list.some(d=>d.id===netLobby.selected))netLobby.selected=null;if(!netLobby.selected&&list.length)netLobby.selected=list[0].id;
 const key=JSON.stringify([list.map(d=>[d.id,d.name,d.players,d.host,d.v,d.mode]),netLobby.selected]);
 if(box._k!==key){box._k=key;box.innerHTML='';
  if(!list.length){const e=el('div','sh',{padding:g(8),color:'#aaa',textAlign:'center',lineHeight:1.4},box);e.textContent=$('mpSearch').value.trim()?'No worlds match your search.':conn?'No public worlds online right now. Host one: Singleplayer → New World → Online: Public.':'';}
  for(const d of list){const ok=d.v===NET_V,full=(d.players||0)>=(d.max||NET_MAX),sel=d.id===netLobby.selected;
   const row=el('div',null,{padding:`${g(3)} ${g(5)}`,marginBottom:g(2),cursor:'pointer',border:`${g(1)} solid ${sel?'#fff':'transparent'}`,background:sel?'rgba(255,255,255,.12)':'transparent',opacity:ok?1:.5},box);
   const top=el('div',null,{display:'flex',justifyContent:'space-between',gap:g(6)},row);const nm=el('span','sh',{color:'#fff',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'},top);nm.textContent=d.name;
   const pl=el('span','sh',{color:full?'#ff8080':'#a0ffa0',whiteSpace:'nowrap'},top);pl.textContent=`${d.players||1}/${d.max||NET_MAX}`;
   const info=el('div',null,{color:'#a0a0a0',fontSize:g(9),marginTop:g(2)},row);info.textContent=ok?`${d.mode==='creative'?'Creative':'Survival'} · hosted by ${netCleanName(d.host)||'someone'}`:'Different game version · refresh to update';
   row.onclick=()=>{netLobby.selected=d.id;netRenderLobby();clickSound();};row.ondblclick=()=>netLobbyJoin();}}
 $('mpStatus').textContent=!relay.clients.length?'':conn?`${list.length} public world${list.length===1?'':'s'} online · connected to ${conn}/${relay.clients.length} relays`:age>9000?"Can't reach the server list. Check your internet connection; some school or work networks block it.":'Connecting to the server list…';
 $('bMpJoin').disabled=!netLobby.selected;
}
function netLobbyJoin(){
 const d=netLobby.listings.get(netLobby.selected);if(!d)return;if(!netSaveName())return;clickSound();
 if((d.players||0)>=(d.max||NET_MAX)){toast('That world is full');return;}netCloseLobby(false);netJoin(d);
}
function netSaveName(){const name=netCleanName($('mpName').value);$('mpName').value=name;if(!netValidName(name)){toast('Pick a name of 3 to 16 letters, numbers or spaces');$('mpName').focus();return false;}CONFIG.playerName=name;saveSettings();return true;}
function netJoinCode(code){
 code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==6){toast('Join codes are 6 letters and numbers');return;}if(!netSaveName())return;
 netCloseLobby(false);netShowConnect('Looking for that world…','Code '+code);relay.start(null);
 const topic=`${NET_NS}/code/${code}`;netLobby.codeWait={code,timer:setTimeout(()=>{netLobby.codeWait=null;relay.unsub(topic);netConnectFail(`No world is online with the code ${code}. Check the code, and make sure the host is playing.`);},12000)};relay.sub(topic);
}
function netShowConnect(text,sub){showScreen('mpconnect');$('mpcText').textContent=text;$('mpcSub').textContent=sub||'';$('bMpcCancel').textContent='Cancel';}
function netConnectStatus(sub){$('mpcSub').textContent=sub;}
function netConnectFail(msg,title='Could not join'){showScreen('mpconnect');$('mpcText').textContent=title;$('mpcSub').textContent=msg;$('bMpcCancel').textContent='Back to server list';}
$('bMpcCancel').onclick=()=>{clickSound();if(net.attempt){const a=net.attempt;a.done=true;try{a.pc?.close();}catch(e){}net.attempt=null;}if(netLobby.codeWait){clearTimeout(netLobby.codeWait.timer);netLobby.codeWait=null;}if(net.role==='client'&&!net.inWorld)net.role=null;netOpenLobby();};
$('bMulti').onclick=()=>{clickSound();netOpenLobby();};
$('bMpBack').onclick=()=>{clickSound();netCloseLobby();showScreen('title');refreshTitle();};
$('bMpJoin').onclick=netLobbyJoin;
$('bMpRefresh').onclick=()=>{clickSound();netLobby.listings.clear();relay.unsub(`${NET_NS}/servers/+`);relay.sub(`${NET_NS}/servers/+`);$('mpList')._k=null;netRenderLobby();};
$('bMpCode').onclick=()=>{clickSound();netJoinCode($('mpCode').value);};
$('mpCode').addEventListener('keydown',e=>{if(e.code==='Enter')netJoinCode($('mpCode').value);});
$('mpSearch').addEventListener('input',()=>netRenderLobby());
$('mpName').addEventListener('change',()=>{const n=netCleanName($('mpName').value);if(netValidName(n)){CONFIG.playerName=n;saveSettings();}});

/* ---- Create World: online setting ---- */
let newOnline='off';
const NET_ONLINE_HINT={off:'Only you can play in this world',public:'Anyone can find and join it in the server list',friends:'Hidden from the list; friends join with a code'};
function netUpdateCreate(){$('bMp').textContent='Online: '+({off:'Off',public:'Public',friends:'Friends only'})[newOnline];$('mpHint').textContent=NET_ONLINE_HINT[newOnline];$('mpNameRow').classList.toggle('hidden',newOnline==='off');}
$('bMp').onclick=()=>{newOnline={off:'public',public:'friends',friends:'off'}[newOnline];netUpdateCreate();clickSound();};
{const _newW=$('bNewW').onclick;$('bNewW').onclick=()=>{_newW();newOnline='off';$('fPlayer').value=CONFIG.playerName||'';netUpdateCreate();};}
{const _create=$('bCreate').onclick;$('bCreate').onclick=()=>{
 if(newOnline!=='off'){const name=netCleanName($('fPlayer').value);$('fPlayer').value=name;if(!netValidName(name)){toast('Pick a name of 3 to 16 letters, numbers or spaces');$('fPlayer').focus();return;}CONFIG.playerName=name;saveSettings();}
 _create();if(newOnline!=='off')world.mp={on:true,vis:newOnline,id:netRandHex(10),code:netRandCode(),players:{},mode:newMode};};}

/* ---- pause menu: open to multiplayer, invite, stop hosting ---- */
let hostVis='public',stopArmed=false;
function netUpdatePause(){
 const client=net.role==='client',host=net.role==='host';
 $('mpPauseRow').classList.toggle('hidden',client);$('mpPauseInfo').classList.toggle('hidden',!host&&!client);
 for(const id of ['bExport','bImport','bBackup','bRestore','bWorldTools'])$(id).disabled=client;
 $('bQuit').textContent=client?'Disconnect':host?'Save and Quit (closes the world)':'Save and Quit to Title';
 $('bMpPvp').classList.toggle('hidden',!host);$('bQuit').style.marginTop=host?'calc(var(--g)*3)':'calc(var(--g)*8)';
 if(host){$('bMpPvp').textContent='Friendly Fire: '+(world.mp.pvp?'On':'Off');$('mpPauseInfo').textContent=`Hosting · ${world.mp.vis==='public'?'Public':'Friends only'} · code ${world.mp.code} · ${1+netJoined().length}/${NET_MAX} players`;$('bMpOpen').textContent=stopArmed?'Confirm: stop hosting':'Stop Hosting';$('bMpInvite').disabled=false;}
 else if(client){$('mpPauseInfo').textContent=`Playing online · ${net.roster.length||1} players · hosted by ${net.roster.find(r=>r[2])?.[0]||'the host'}`;}
 else{$('bMpOpen').textContent='Open to Multiplayer…';$('bMpInvite').disabled=true;}
}
{const _osc=onStateChange;onStateChange=function(s){_osc(s);if(s==='paused'){stopArmed=false;netUpdatePause();}};}
$('bMpOpen').onclick=()=>{clickSound();
 if(net.role==='host'){if(!stopArmed){stopArmed=true;netUpdatePause();return;}stopArmed=false;netStop('The host stopped hosting this world.');world.mp.on=false;saveWorld();netUpdatePause();toast('Your world is offline now');return;}
 hostVis=world.mp?.vis||'public';$('mphName').value=CONFIG.playerName||'';netUpdateHostScreen();showScreen('mphost');};
function netSetPvp(on){if(!world.mp)return false;world.mp.pvp=!!on;saveWorld();if(net.role==='host'){netBroadcast({t:'time',d:dayTime,n:dayCount,w:[weather.type,weather.remaining],diff:CONFIG.difficulty,pvp:world.mp.pvp,lk:!!world.dayLock});netChat('Friendly fire is now '+(on?'on: players can hurt each other':'off'),'#ffff55');}return true;}
$('bMpPvp').onclick=()=>{clickSound();if(net.role==='host'){netSetPvp(!world.mp.pvp);netUpdatePause();}};
// Minimal full-screen toggle (bottom-right corner); hidden where the browser can't do it.
{const fs=$('fsBtn'),root=document.documentElement;if(!(root.requestFullscreen||root.webkitRequestFullscreen))fs.style.display='none';
 fs.onclick=e=>{e.stopPropagation();const on=document.fullscreenElement||document.webkitFullscreenElement;
  if(on)(document.exitFullscreen||document.webkitExitFullscreen).call(document);else{const r=(root.requestFullscreen||root.webkitRequestFullscreen).call(root);if(r?.then)r.then(()=>{if(gameState==='playing')requestLock(true);},()=>{});}};
 fs.onmousedown=e=>e.stopPropagation();}
// Pause-menu shader slider: Off / Fancy / Ultra are all visible; click or drag to a stop
// (arrow keys work too). Keeps the Options-screen button label in step.
const SHADER_NAMES={off:'Off',fancy:'Fancy',ultra:'Ultra'},SHADER_ORDER=['off','fancy','ultra'];
function updateShaderButton(){const m=CONFIG.shaders||'off',b=$('bShaders'),i=SHADER_ORDER.indexOf(m);b.className='btn '+m;
 b.querySelector('.sKnob').style.left=`calc(var(--g)*2 + ${i} * (100% - var(--g)*4) / 3)`;for(const sp of b.querySelectorAll('span'))sp.classList.toggle('on',sp.dataset.m===m);
 b.setAttribute('aria-valuenow',i);b.setAttribute('aria-valuetext',SHADER_NAMES[m]);const o=$('tShaders');if(o)o.textContent='Shaders: '+SHADER_NAMES[m];}
function setShaderMode(m){if((CONFIG.shaders||'off')===m)return;CONFIG.shaders=m;saveSettings();updateShaderButton();clickSound();}
{const b=$('bShaders');let drag=false;const pick=e=>{const r=b.getBoundingClientRect();setShaderMode(SHADER_ORDER[Math.max(0,Math.min(2,Math.floor((e.clientX-r.left)/r.width*3)))]);};
 b.onpointerdown=e=>{drag=true;b.setPointerCapture?.(e.pointerId);pick(e);e.stopPropagation();};b.onpointermove=e=>{if(drag)pick(e);};b.onpointerup=b.onpointercancel=()=>drag=false;
 b.onkeydown=e=>{const i=SHADER_ORDER.indexOf(CONFIG.shaders||'off'),d=e.key==='ArrowRight'||e.key==='ArrowUp'?1:e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:0;if(d){setShaderMode(SHADER_ORDER[Math.max(0,Math.min(2,i+d))]);e.preventDefault();}};
 updateShaderButton();}
{const _osc3=onStateChange;onStateChange=function(s){_osc3(s);if(s==='paused'){updateShaderButton();updateTimeControls();}};}
// Time of day: the pause-menu slider sets the clock (dragging it moves the sun live) and
// "Day Cycle" freezes or resumes it; /time does the same from chat. The host's choice
// reaches guests in the regular 'time' broadcast; guests see the controls greyed out.
function timeClock(d){const m=Math.round(((d*24+6)%24)*60)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
function setWorldTime(d,lock){if(net.role==='client')return false;dayTime=((d%1)+1)%1;if(lock!==undefined)world.dayLock=!!lock;
 if(shaderPack.ultra)shaderPack.ultra.lutDirty=true;if(gameState!=='title')updateSky(0,camera.position);
 if(net.role==='host')netBroadcast({t:'time',d:dayTime,n:dayCount,w:[weather.type,weather.remaining],diff:CONFIG.difficulty,pvp:!!world.mp?.pvp,lk:!!world.dayLock});return true;}
function updateTimeControls(){const client=net.role==='client';
 makeSlider('sTime',v=>'Time: '+timeClock(((v-6)/24+1)%1),0,23.75,.25,()=>Math.round(((dayTime*24+6)%24)*4)/4%24,v=>setWorldTime(((v-6)/24+1)%1));
 const s=$('sTime');s.querySelector('input').disabled=client;s.style.filter=client?'brightness(.55)':'';
 const b=$('bTimeLock');b.textContent=world.dayLock?'Resume Time':'Freeze Time';b.disabled=client;}
$('bTimeLock').onclick=()=>{if(net.role==='client')return;clickSound();setWorldTime(dayTime,!world.dayLock);updateTimeControls();toast(world.dayLock?'Time frozen at '+timeClock(dayTime):'Daylight cycle resumed');};
// Switch this world between Survival and Creative from the pause menu (saved with the world).
function updateModeButton(){const b=$('bGameMode');b.textContent='Mode: '+(player.mode==='creative'?'Creative':'Survival');b.disabled=net.role==='client';}
{const _mb=updateModeButton;updateModeButton=function(){_mb();const b=$('bGameMode');if(world.hardcore){b.textContent=player.mode==='spectator'?'Mode: Spectator':'Mode: Hardcore';b.disabled=true;}else if(player.mode==='spectator')b.textContent='Mode: Spectator';};}
$('bGameMode').onclick=()=>{if(net.role==='client')return;clickSound();player.mode=player.mode==='creative'?'survival':'creative';if(player.mode==='survival'){player.flying=false;}else{player.health=20;player.food=20;}
 if(world.mp)world.mp.mode=player.mode;saveWorld();updateModeButton();toast('Game mode: '+(player.mode==='creative'?'Creative':'Survival'));};
{const _osc2=onStateChange;onStateChange=function(s){_osc2(s);if(s==='paused')updateModeButton();};}
{const _osc4=onStateChange;onStateChange=function(s){_osc4(s);sfx.hold(s==='paused');};}   // sounds pause with the game
$('bMpInvite').onclick=()=>{clickSound();if(net.role!=='host')return;const link=location.origin+location.pathname+'?join='+world.mp.code;
 (navigator.clipboard?.writeText(link)||Promise.reject()).then(()=>toast('Invite link copied: '+link),()=>toast('Invite link: '+link));};
function netUpdateHostScreen(){$('bMphVis').textContent='Visibility: '+(hostVis==='public'?'Public':'Friends only');$('mphHint').textContent=NET_ONLINE_HINT[hostVis];}
$('bMphVis').onclick=()=>{hostVis=hostVis==='public'?'friends':'public';netUpdateHostScreen();clickSound();};
$('bMphCancel').onclick=()=>{clickSound();showScreen('pause');};
$('bMphStart').onclick=()=>{
 const name=netCleanName($('mphName').value);$('mphName').value=name;if(!netValidName(name)){toast('Pick a name of 3 to 16 letters, numbers or spaces');$('mphName').focus();return;}
 clickSound();CONFIG.playerName=name;saveSettings();
 world.mp={players:{},banned:[],...(world.mp||{}),on:true,vis:hostVis,mode:world.mp?.mode||player.mode};world.mp.id||=netRandHex(10);world.mp.code||=netRandCode();
 saveWorld();netHostStart().then(()=>{showScreen('pause');netUpdatePause();});};

/* ---- start/stop with the world ---- */
{const _toTitle=toTitle;toTitle=function(){if(net.role){if(net.role==='host')saveWorld();netStop(net.role==='host'?'The host closed the world.':undefined);}net.inWorld=false;_toTitle();};}
{const _begin=beginGame;beginGame=function(seed,meta,mode){net.suppress=true;try{return _begin(seed,meta,mode);}finally{net.suppress=false;}};}
/*
 * Cross-feature multiplayer extensions.
 * These wrappers originally lived beside their features, but the base message
 * handlers are declared in this file. Apply the wrappers only after the base
 * handlers exist; otherwise splitting the original monolithic script creates a
 * startup-time ReferenceError and prevents later feature constants from loading.
 */
{const _h=netHostOnMsg;netHostOnMsg=function(peer,m){if(peer?.name&&m&&atomicHostMsg(peer,m))return;return _h(peer,m);};}
{const _c=netClientOnMsg;netClientOnMsg=function(link,m,attempt){if(net.host===link&&m&&atomicClientMsg(m))return;return _c(link,m,attempt);};}
{const _snap=netSnapshot;netSnapshot=function(at){const s=_snap(at);s.dc=decorList();return s;};}
{const _h=netHostOnMsg;netHostOnMsg=function(peer,m){if(m?.t==='decq'){if(!peer.v)return;const a=m.a;
  if(m.op==='set'){if(!decorValid(a)||Math.abs(a.x-peer.v.x)>10||Math.abs(a.z-peer.v.z)>10||Math.abs(a.y-peer.v.y)>10)return;if(decorApply('set',a))netBroadcast({t:'dec',op:'set',a});}
  else if(m.op==='del'){const d=decorList().find(o=>o.id===a);if(!d||Math.abs(d.x-peer.v.x)>10||Math.abs(d.z-peer.v.z)>10)return;if(decorApply('del',a))netBroadcast({t:'dec',op:'del',a});}return;}
 return _h(peer,m);};}
{const _c=netClientOnMsg;netClientOnMsg=function(link,m,attempt){if(m?.t==='dec'){decorApply(m.op==='del'?'del':'set',m.a);return;}return _c(link,m,attempt);};}
{const _c=netClientOnMsg;netClientOnMsg=function(link,m,attempt){if(m?.t==='wx'){if(net.host===link)cxClientMsg(m);return;}return _c(link,m,attempt);};}
{const _h=netHostOnMsg;netHostOnMsg=function(peer,m){if(m?.t==='wx')return;return _h(peer,m);};}

addEventListener('pagehide',()=>{if(net.role)netStop(net.role==='host'?'The host closed the world.':undefined);});
window.__bc.net=net;
setInterval(()=>{if(!net.role&&world.mp?.on&&world.persist&&['playing','paused','inventory','chat','dead'].includes(gameState))netHostStart();},500);

async function initializeGameRuntime(){
  // Keep every procedural builder in its original order so block IDs, atlas
  // slots, texture recipes, and generated world data remain unchanged.
  buildTextures(); buildEntityTextures(); buildEquipmentTextures(); buildFarmTextures();
  buildShapeTextures(); buildFluidTextures(); buildBiomeTextures(); buildRedstoneTextures();
  buildMagicTextures(); buildNetherTextures(); buildLivingTextures(); buildEngineeringTextures();
  buildItemArt(); buildEndItems(); buildCavesCliffsTextures(); buildUraniumTextures();
  buildNetherUpdateTextures(); buildWorkshopTextures(); buildDecorTextures(); buildOceanTextures();
  buildEndermanTextures(); buildPotionTextures(); buildRealmCreatureTextures(); buildStalkerTextures();
  buildElderTextures(); buildMantleTextures(); buildTextureRefresh();

  // The full visual export is the base texture set. Its atlas and standalone
  // named tiles are copied into the live canvases first; the compact generated
  // PNG patch is then applied as a user-editable override on top.
  let fullVisualManifest = null;
  try {
    fullVisualManifest = await fetchFullVisualExportManifest();
    if (fullVisualManifest) await loadFullExportTileTextures(fullVisualManifest);
  } catch (error) {
    console.warn('Minercraft: full visual export could not be applied; using procedural textures.', error);
  }
  try {
    await loadExternalTextureOverrides();
  } catch (error) {
    // The procedural atlas is always a safe fallback. A broken optional art
    // pack must never prevent the game from starting.
    console.warn('Minercraft: generated texture patch was skipped; using available base textures.', error);
  }

  for(const n in TEX) TEX_NAME[TEX[n]]=n;
  buildWaveMap();
  buildShapeCache(); buildBlockTables(); makeMaterials(); initFluidMaterial(); makeCrackMats(); makeParticles();
  applyResolution(); buildGuiImages(); buildHud(); applyGuiScale(); buildSky(); buildWeather();
  buildPlayerModel(); applyGraphicsSettings(); if(CONFIG.soundPack===false) sfx.usePack=false; soundLabel();

  // These finite sources are lazy in normal play. Prewarm them in the same
  // order as the exporter, then apply the corresponding PNGs before the first
  // animation frame can upload their canvases to the GPU.
  if (fullVisualManifest) {
    prewarmFullExportTextureSources();
    try {
      await loadFullExportStandaloneTextures(fullVisualManifest);
    } catch (error) {
      console.warn('Minercraft: standalone visual assets could not be fully applied; procedural art remains active.', error);
    }
  }

  scene.background = new THREE.Color(0x9cc8ff);
}

const QS = new URLSearchParams(location.search);
initializeGameRuntime().then(()=>{
  if(QS.has('autostart')){ world.persist=false; startWorld(12345); player.mode=QS.get('mode')||'creative'; onInventoryChange(); setState('playing'); }
  else { toTitle(); if(QS.has('join')){ netOpenLobby(); $('mpCode').value=QS.get('join').toUpperCase().slice(0,6); if(netValidName(netNameOf())) netJoinCode(QS.get('join')); else toast('Pick a name, then press Join by Code'); } }
  requestAnimationFrame(frame);
}).catch(error=>{
  console.error('Minercraft startup failed:', error);
  const notice=document.getElementById('toast');
  if(notice) notice.textContent='The game could not finish starting. Open the browser console for details.';
});
