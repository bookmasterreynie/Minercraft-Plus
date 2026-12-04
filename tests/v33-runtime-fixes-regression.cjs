'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/16-v33-reliability-fixes.js','utf8');

class FakeElement{
  constructor(id=''){this.id=id;this.children=[];this.style={};this.className='';this.textContent='';this.innerHTML='';this.parentElement=null;this.classList={_s:new Set(),add:(v)=>this.classList._s.add(v),remove:(v)=>this.classList._s.delete(v),contains:(v)=>this.classList._s.has(v)};}
  appendChild(e){e.parentElement=this;this.children.push(e);return e;}
  insertBefore(e,b){e.parentElement=this;const i=this.children.indexOf(b);this.children.splice(i<0?0:i,0,e);return e;}
  remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
  querySelectorAll(selector){if(selector==='.hslot')return this.children.filter(e=>e.className==='hslot');return [];}
}
const map=new Map();
for(const id of ['hud','hotbar','hotsel','hearts','food','bubbles','itemName'])map.set(id,new FakeElement(id));
map.get('hud').classList.add('hidden');
map.get('hotbar').appendChild(map.get('hotsel'));
const document={body:new FakeElement('body'),getElementById:id=>map.get(id)||null,createElement:tag=>new FakeElement(tag)};
const world={dimension:'end',realmGen:2,seed:42,endBoss:{defeated:true,hp:0,poemShown:true,poemStarted:false},endPortals:[{x:0,y:50,z:0,exit:true}]};
const player={pos:{x:.5,y:50,z:.5}};
let poemCalls=0,saveCalls=0,renderCalls=0,dimensionCalls=0;
const context={
  document,world,player,gameState:'playing',hudEls:{slots:[]},console,
  performance:{now:()=>1000},
  saveWorld(){saveCalls++;return true;},
  showLastHorizon(){poemCalls++;return true;},
  switchDimension(next,source,mode){dimensionCalls++;world.dimension=next;return true;},
  onStateChange(){},
  renderScene(){renderCalls++;},
  realmGateMeshes(){},
  gen:{realmGen:2},
  Image:function(){return new FakeElement('img');}
};
context.window=context;
vm.createContext(context);
vm.runInContext(source,context,{filename:'js/16-v33-reliability-fixes.js'});

// HUD rebuild and visibility should restore the hotbar even if its slot nodes were lost.
context.onStateChange('playing');
assert.equal(context.MINERCRAFT_V33.hudVisible(),true,'HUD should be visible in playing state');
assert.equal(context.MINERCRAFT_V33.diagnostics().hud.slots,9,'runtime diagnostics should report all hotbar slots');
assert.equal(map.get('hotbar').querySelectorAll('.hslot').length,9,'HUD repair should recreate nine hotbar slots');
assert.equal(context.hudEls.slots.length,9,'HUD slot cache should point at the rebuilt hotbar elements');
assert.equal(map.get('hearts').children.length,10,'HUD repair should recreate health icons');
context.gameState='last_horizon';
context.onStateChange('last_horizon');
assert.equal(context.MINERCRAFT_V33.hudVisible(),false,'HUD must stay hidden during The Last Horizon');

// The old v31 poemShown flag is cleared only when the player makes the actual exit-portal transit.
context.showLastHorizon();
assert.equal(poemCalls,0,'poem must not trigger while still inside the End');
assert.equal(world.endBoss.poemPending,true);
assert.equal(context.switchDimension('overworld',null,'home'),true);
assert.equal(dimensionCalls,1);
assert.equal(world.endBoss.exitPortalTriggered,true,'portal transition should set its durable trigger');
assert.equal(world.endBoss.poemShown,false,'legacy boss-kill poem marker should be re-armed for the portal exit');
context.showLastHorizon();
assert.equal(poemCalls,1,'poem should start after the exit portal transition');
assert(saveCalls>=2,'poem pending and exit trigger should be persisted');

// An unrelated death/respawn transition while away from the exit portal must not start the poem.
const world2={dimension:'end',realmGen:2,endBoss:{defeated:true,poemShown:false},endPortals:[{x:0,y:50,z:0,exit:true}]};
context.world=world2;context.player.pos={x:30,y:50,z:30};context.gameState='playing';
context.switchDimension('overworld',null,'home');
assert.equal(world2.endBoss.exitPortalTriggered,undefined,'unrelated return-home transition must not trigger the poem');

// Realm visuals are requested from renderScene, independent of entity tick ordering.
let mounted=0,ornaments=0;
context.world={dimension:'outerend',realmGen:2,seed:5,endBoss:{}};
context.MINERCRAFT_REALM_VISUALS={mountRealmStatues(){mounted++;},mountPortalOrnaments(){ornaments++;}};
context.renderScene();
assert.equal(mounted,1,'statues should mount from render loop');
assert.equal(ornaments,1,'portal ornaments should mount from render loop');

const worker=fs.readFileSync('js/01-world-core.js','utf8');
assert(/dimension==='outerend'\?1:clamp/.test(worker),'Outer Realm should use one bounded terrain worker');
assert(/workerURL = new URL\('\.\/js\/worldgen\.js', location\.href\)/.test(worker),'worker path should resolve relative to the published game URL');
assert(/terrainReadyTimeout=setTimeout/.test(worker),'worker startup must have a handshake timeout');
assert(/stack\?` \| \$\{data\.stack\}`/.test(worker),'worker error should include the worker stack');
console.log('PASS: v33 HUD recovery, real portal-transition poem gate, legacy poem re-arm, render-loop realm visuals and terrain-worker diagnostics.');
