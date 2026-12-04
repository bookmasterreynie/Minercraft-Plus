'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/06-simulation-entities.js','utf8');
const start=source.indexOf('function switchDimension(next,source=null,mode=\'portal\'){');
const end=source.indexOf('\nfunction settleNetherSpawn(){',start);
assert(start>=0&&end>start,'could not isolate the real switchDimension implementation');
const fn=source.slice(start,end);
function harness(initial){
  const context={
    world:structuredClone(initial.world),
    player:{pos:{...initial.playerPos}},
    DIMENSIONS:['overworld','nether','end','groundzero','outerend','tesseract'],
    portalLinks:[],portalState:{},spawnPending:false,respawnPending:false,
    saveWorld:()=>true,
    readMeta(){return {...context.meta, endBoss:context.world.endBoss, realm:context.world.realm, dimension:context.world.dimension, dimensions:context.world.dimensionStates||{}};},
    captureDimension(meta){return {p:meta.p,spawn:meta.spawn,dimension:context.world.dimension};},
    clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),
    beginGame(seed,meta,mode){context.started={seed,meta,mode};context.world={...context.world,...meta,dimension:meta.dimension,dimensionStates:meta.dimensions||{},endBoss:meta.endBoss,realm:meta.realm};context.player.pos={x:meta.p.x,y:meta.p.y,z:meta.p.z};},
    toast(){},
  };
  context.meta={seed:777,p:{x:10,y:70,z:20},spawn:[10.5,70,20.5],dimensions:{},realm:context.world.realm,endBoss:context.world.endBoss,dimension:context.world.dimension};
  vm.createContext(context);
  vm.runInContext(fn+'\nglobalThis.__switchDimension=switchDimension;',context,{filename:'switchDimension-extract.js'});
  return context;
}

const toRealm=harness({world:{dimension:'end',realm:{gate:{x:0,y:60,z:68}},dimensionStates:{},portalLinks:[]},playerPos:{x:0.5,y:50,z:0.5}});
assert.equal(toRealm.__switchDimension('outerend',null,'realm'),true);
assert.deepEqual({...toRealm.started.meta.p},{x:.5,y:62,z:57.5},'End-to-realm transition must place the player on the raised arrival terrace');

const fromRealm=harness({world:{dimension:'outerend',realm:{gate:{x:12,y:44,z:-9}},dimensionStates:{},portalLinks:[]},playerPos:{x:.5,y:62,z:57.5}});
assert.equal(fromRealm.__switchDimension('end',null,'realm'),true);
assert.deepEqual({...fromRealm.started.meta.p},{x:12.5,y:45.001,z:-5.5},'Outer-Realm return must place the player beside the End-side gate');

console.log('PASS: actual switchDimension implementation sends arrivals to the raised realm terrace and returns players beside the saved End gateway.');
