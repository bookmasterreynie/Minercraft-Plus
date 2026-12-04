'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/15-elder-dragon-overhaul.js','utf8');

(async()=>{
  const world={dimension:'end',endBoss:{defeated:true,hp:0,poemShown:false},endPortals:[{x:0,y:50,z:0,exit:true}]};
  let saves=0,poems=0;
  const context={
    MOB_SPECS:{},skinCache:{},WORLDGEN:{},window:{},world,
    portalState:{cooldown:0},player:{pos:{x:.5,y:50,z:.5}},gameState:'playing',entities:[],
    saveWorld(){saves++;},
    showLastHorizon(){poems++;world.endBoss.poemStarted=true;return true;},
    onStateChange(state){if(state==='playing'&&world.endBoss.defeated&&!world.endBoss.poemShown)context.showLastHorizon();},
    tickEndPortals(){world.dimension='overworld';context.onStateChange('playing');},
    updateEntities(){},console
  };
  vm.createContext(context);
  vm.runInContext(source,context,{filename:'js/15-elder-dragon-overhaul.js'});
  assert.equal(context.window.MINERCRAFT_REALM_OVERHAUL.version,2);
  assert.equal(context.window.MINERCRAFT_REALM_OVERHAUL.statues,'sculpted-3d');
  // Boss-death callback may request the poem, but the sequence remains pending while inside the End.
  context.showLastHorizon();
  assert.equal(poems,0,'poem must not start on the Starwing death event while still in the End');
  assert.equal(world.endBoss.poemPending,true,'poem should persist as pending until portal exit');
  // Walking through the exit portal marks the flag before dimension switch, then starts the poem.
  context.tickEndPortals(.016);
  assert.equal(world.endBoss.exitPortalTriggered,true,'exit portal should persist the poem trigger');
  assert.equal(world.dimension,'overworld','exit portal should still perform its original dimension transition');
  assert.equal(poems,1,'poem should start after leaving the End through its exit portal');
  assert(saves>=2,'pending and exit trigger should be persisted');
  // No exit portal contact means there is no premature credit sequence.
  const world2={dimension:'end',endBoss:{defeated:true,poemShown:false},endPortals:[{x:0,y:50,z:0,exit:true}]};
  const idle={MOB_SPECS:{},skinCache:{},WORLDGEN:{},window:{},world:world2,portalState:{cooldown:0},player:{pos:{x:20,y:50,z:20}},gameState:'playing',entities:[],saveWorld(){},showLastHorizon(){throw Error('premature poem');},tickEndPortals(){},updateEntities(){},console};
  vm.createContext(idle);vm.runInContext(source,idle);
  idle.showLastHorizon();idle.tickEndPortals(.016);
  assert.equal(world2.endBoss.exitPortalTriggered,undefined,'being away from the portal must not trigger the poem');

  // The bundled v31 PNG export must not stomp the new procedural realm tiles
  // or the new Enderman/Elder Dragon skin painters during boot hydration.
  let tilePaints=0;const refreshed=[];
  const mobs={enderman:{parts:[]},elder_dragon:{parts:[]}};
  const assets={
    MOB_SPECS:mobs,skinCache:{},WORLDGEN:{},window:{},world:{dimension:'overworld'},entities:[],
    makeTile(){tilePaints++;},
    loadFullExportTileTextures:async()=>({atlasApplied:700,skipped:0}),
    loadFullExportStandaloneTextures:async()=>({canvasTextures:100,skipped:0}),
    buildSkin(key){refreshed.push(key);return {};},
    updateEntities(){},console
  };
  vm.createContext(assets);vm.runInContext(source,assets);
  const initialPaints=tilePaints;
  await assets.loadFullExportTileTextures({});
  assert(tilePaints>initialPaints,'new realm tile art should be repainted after legacy atlas export hydration');
  await assets.loadFullExportStandaloneTextures({});
  assert(refreshed.includes('mob:enderman'),'custom Enderman skin should be rebuilt after exported PNGs load');
  assert(refreshed.includes('mob:elder_dragon'),'Elder Dragon skin should be rebuilt after exported PNGs load');
  assert.equal(assets.window.MINERCRAFT_REALM_OVERHAUL.poemTrigger,'end-exit-portal');
  console.log('PASS: realm generation registration, legacy export-safe realm art, refreshed Enderman/Dragon skins, and portal-gated Last Horizon flow.');
})().catch(error=>{console.error(error);process.exitCode=1;});
