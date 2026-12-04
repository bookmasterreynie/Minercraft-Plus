/* =========================================================================
   16. V33 RELIABILITY PATCH — HUD recovery, realm visuals and End exit credits
   ========================================================================= */
(() => {
  'use strict';
  const log=(...args)=>{try{console.warn('[Minercraft v33]',...args);}catch(_){}};
  const byId=id=>document.getElementById(id);
  const visibleStates=new Set(['playing','inventory','paused','dead','chat']);
  let hudRepairing=false;

  function ensureHudStructure(){
    if(hudRepairing)return false;
    const hud=byId('hud');if(!hud)return false;
    hudRepairing=true;
    try{
      let hotbar=byId('hotbar');
      if(!hotbar){hotbar=document.createElement('div');hotbar.id='hotbar';hud.appendChild(hotbar);}
      let selector=byId('hotsel');
      if(!selector){selector=document.createElement('div');selector.id='hotsel';hotbar.insertBefore(selector,hotbar.firstChild);}
      let slots=[...hotbar.querySelectorAll('.hslot')];
      for(let i=slots.length;i<9;i++){
        const slot=document.createElement('div');slot.className='hslot';
        slot.innerHTML='<img class="icon" alt=""><span class="count"></span>';
        hotbar.appendChild(slot);slots.push(slot);
      }
      while(slots.length>9){const extra=slots.pop();extra.remove();}
      slots.forEach((slot,i)=>{slot.style.left=`calc(var(--g)*${3+i*20})`;});
      if(typeof hudEls!=='undefined'&&hudEls?.slots){hudEls.slots.splice(0,hudEls.slots.length,...slots);}
      for(const id of ['hearts','food','bubbles']){
        const host=byId(id);if(!host)continue;
        while(host.children.length<10)host.appendChild(new Image());
      }
      const itemName=byId('itemName');if(!itemName){const n=document.createElement('div');n.id='itemName';n.className='sh';hud.appendChild(n);}
      return slots.length===9;
    }catch(error){log('HUD repair failed',error);return false;}
    finally{hudRepairing=false;}
  }
  function syncHudVisibility(){
    const hud=byId('hud');if(!hud)return;
    if(visibleStates.has(gameState)){
      ensureHudStructure();hud.classList.remove('hidden');hud.style.visibility='visible';
      if(!document.body.classList.contains('hudoff'))hud.style.opacity='';
      hud.style.zIndex='25';
    }else hud.classList.add('hidden');
  }
  if(typeof buildHud==='function'){
    const baseBuildHud=buildHud;
    buildHud=function(...args){let out;try{out=baseBuildHud.apply(this,args);}catch(error){log('original HUD builder failed; repairing structure',error);}ensureHudStructure();syncHudVisibility();return out;};
  }
  if(typeof onInventoryChange==='function'){
    const baseInventoryChange=onInventoryChange;
    onInventoryChange=function(...args){ensureHudStructure();try{return baseInventoryChange.apply(this,args);}catch(error){log('inventory HUD refresh recovered',error);return undefined;}};
  }
  if(typeof updateHud==='function'){
    const baseUpdateHud=updateHud;
    updateHud=function(...args){ensureHudStructure();try{return baseUpdateHud.apply(this,args);}catch(error){log('HUD update recovered',error);}finally{syncHudVisibility();}};
  }
  if(typeof onStateChange==='function'){
    const baseStateChange=onStateChange;
    onStateChange=function(state){try{baseStateChange.call(this,state);}catch(error){log('state UI handler recovered',error);}syncHudVisibility();};
  }
  ensureHudStructure();syncHudVisibility();

  // Mount realm statues and the embellished gateway independently of mob AI
  // updates. They are scenery, and must still render if an entity update exits early.
  if(typeof renderScene==='function'){
    const baseRenderScene=renderScene;
    renderScene=function(...args){
      if(world?.dimension==='outerend'){
        try{
          const visuals=window.MINERCRAFT_REALM_VISUALS;
          visuals?.mountRealmStatues?.(performance.now()/1000);
          if(typeof realmGateMeshes==='function')realmGateMeshes();
          visuals?.mountPortalOrnaments?.();
        }catch(error){log('realm scenery mount failed',error);}
      }
      return baseRenderScene.apply(this,args);
    };
  }

  // The base End portal handler transitions with switchDimension('overworld', null, 'home').
  // Catch that actual transition, rather than relying on a narrow, duplicate proximity test.
  function isAtDefeatedEndExit(){
    if(world?.dimension!=='end'||!world?.endBoss?.defeated||!player?.pos)return false;
    const p=player.pos;
    return (world.endPortals||[]).some(q=>q?.exit&&
      Math.abs(p.x-(q.x+.5))<2.1&&Math.abs(p.z-(q.z+.5))<2.1&&
      p.y>=q.y-1.1&&p.y<q.y+2.0);
  }
  if(typeof switchDimension==='function'){
    const baseSwitchDimension=switchDimension;
    switchDimension=function(next,source=null,mode='portal'){
      const trigger=next==='overworld'&&mode==='home'&&isAtDefeatedEndExit();
      let old=null;
      if(trigger){
        old={...world.endBoss};
        // v31 showed the poem immediately on the boss kill. Re-arm those old
        // saves so the requested portal-exit presentation happens exactly here.
        world.endBoss.exitPortalTriggered=true;
        world.endBoss.poemPending=false;
        world.endBoss.poemShown=false;
        world.endBoss.poemStarted=false;
        world.endBoss.poemRequestedByExit=true;
        try{saveWorld();}catch(error){log('could not persist End exit trigger before travel',error);}
      }
      let result=false;
      try{result=baseSwitchDimension.call(this,next,source,mode);}catch(error){log('dimension transition failed',error);throw error;}
      if(trigger&&!result){world.endBoss=old;try{saveWorld();}catch(_){} }
      return result;
    };
  }
  if(typeof showLastHorizon==='function'){
    const baseShowLastHorizon=showLastHorizon;
    showLastHorizon=function(...args){
      if(world?.endBoss?.defeated&&!world.endBoss.exitPortalTriggered){
        world.endBoss.poemPending=true;
        try{saveWorld();}catch(_){}
        return false;
      }
      return baseShowLastHorizon.apply(this,args);
    };
  }
  window.MINERCRAFT_V33={
    version:33,
    repairHud:ensureHudStructure,
    hudVisible:()=>!!byId('hud')&&!byId('hud').classList.contains('hidden'),
    realmVersion:()=>({world:world?.realmGen||0,generator:gen?.realmGen||0,dimension:world?.dimension||''}),
    poemExitReady:()=>!!world?.endBoss?.exitPortalTriggered,
    diagnostics:()=>({
      hud:{visible:!!byId('hud')&&!byId('hud').classList.contains('hidden'),slots:byId('hotbar')?.querySelectorAll('.hslot').length||0},
      realm:{dimension:world?.dimension||'',worldVersion:world?.realmGen||0,generatorVersion:gen?.realmGen||0,arrival:gen?.arrival||null,arena:gen?.arena||null,statuesMounted:!!window.MINERCRAFT_REALM_VISUALS?.statueGroup?.parent},
      poem:{defeated:!!world?.endBoss?.defeated,exitTriggered:!!world?.endBoss?.exitPortalTriggered,shown:!!world?.endBoss?.poemShown,pending:!!world?.endBoss?.poemPending},
      terrain:typeof terrainWorkerDiagnostics!=='undefined'?{...terrainWorkerDiagnostics,workerCount:typeof workers!=='undefined'?workers.length:0,localQueue:typeof pendingLocal!=='undefined'?pendingLocal.length:0}:{state:'unknown'}
    })
  };
})();
