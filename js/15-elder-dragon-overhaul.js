/* =========================================================================
   15. THE FOURFOLD REALM — Elder Dragon, biome, statue and gateway overhaul.
   Generator 1 remains available for old deterministic worlds; new realm worlds
   use generator 2 and a sculpted sky-island arena.
   ========================================================================= */
(() => {
  'use strict';

  // ---- A richer visual language for the four realm biomes -----------------
  const realmTiles = {
    prismstone: (P,R) => {
      const palette=[[84,48,126],[112,74,158],[150,112,194],[190,158,224]];
      for(let y=0;y<16;y++)for(let x=0;x<16;x++){
        const band=((x*2+y*3)%9===0),facet=((x>>2)+(y>>2))%2===0;
        P(x,y,band?[228,192,255]:vary(palette[facet?2:1],R,14));
      }
      for(let y=1;y<15;y++)for(let x=1;x<15;x++)if((x+y*2)%11===0){P(x,y,[244,220,255]);P(Math.min(15,x+1),y,[198,154,242]);}
    },
    glowcap_turf_top: (P,R) => {
      for(let y=0;y<16;y++)for(let x=0;x<16;x++){const n=R();P(x,y,n<.09?[170,255,224]:vary(n<.52?[28,102,92]:[45,142,112],R,12));}
      for(let i=0;i<22;i++){const x=R()*16|0,y=R()*16|0;P(x,y,[180,255,226]);}
    },
    glowcap_turf_side: (P,R) => {
      for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y<4?vary([70,168,126],R,12):vary([118,100,78],R,14));
      for(let x=0;x<16;x++)if(R()<.7)P(x,3,[190,255,226]);
      for(let i=0;i<10;i++)P(R()*16|0,5+(R()*10|0),[72,178,140]);
    },
    glowcap_cap: (P,R) => {
      for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=Math.hypot((x-7.5)/1.1,y-7.5);P(x,y,r<5.6?vary([36,154,146],R,14):vary([22,82,92],R,10));}
      for(const [x,y,r] of [[4,4,1],[11,3,1],[8,9,2],[3,11,1],[13,12,1]])for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(dx*dx+dy*dy<=r*r)P(x+dx,y+dy,[190,255,232]);
      for(let x=1;x<15;x+=3)P(x,14,[92,226,190]);
    },
    cinder_slate: (P,R) => {
      for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x+y)%5===0?[84,63,62]:[43,36,42],R,10));
      for(let y=1;y<15;y++)for(let x=1;x<15;x++)if(Math.abs(Math.sin(x*.85+y*.57)+Math.sin(y*1.1-x*.22))<.12)P(x,y,[255,115,48]);
      for(let i=0;i<8;i++){const x=R()*16|0,y=R()*16|0;P(x,y,[255,176,70]);}
    },
    rimeglass: (P,R) => {
      for(let y=0;y<16;y++)for(let x=0;x<16;x++){const vein=(x+y*2)%13===0||(x-y+32)%17===0;P(x,y,vein?[245,255,255]:vary(x<2||y<2?[190,235,250]:[108,174,218],R,12));}
      for(let x=2;x<14;x+=5){P(x,2,[228,252,255]);P(x+1,3,[196,232,250]);}
    },
    prism_shard: (P,R) => {
      for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);
      for(let y=1;y<15;y++){const c=7+Math.round(Math.sin(y*.5)*2),w=Math.max(0,Math.round((1-y/16)*4));for(let x=c-w;x<=c+w;x++)P(x,y,x===c?[250,232,255]:x===c-w?[130,92,180]:[207,154,246]);}
      for(let y=2;y<13;y+=4)P(8,y,[255,255,255]);
    }
  };
  const applyRealmTilePainters=()=>{
    if(typeof makeTile!=='function')return;
    for(const [name,painter] of Object.entries(realmTiles)){
      try { makeTile(name,painter); }
      catch(err){ console.warn('Realm texture enhancement skipped:',name,err); }
    }
  };
  // Apply once now to register stable atlas slots. The full-export loader is
  // wrapped again below because older exported PNGs otherwise overwrite these
  // newer procedural realm materials during startup.
  applyRealmTilePainters();
  if(typeof REALM_SKY!=='undefined'){
    Object.assign(REALM_SKY[0],{hor:[.48,.25,.72],top:[.045,.018,.12],fog:[.22,.8],mote:[.98,.76,1],vy:.32,size:.16});
    Object.assign(REALM_SKY[1],{hor:[.035,.34,.27],top:[.008,.055,.065],fog:[.12,.68],mote:[.4,1,.78],vy:.18,size:.18});
    Object.assign(REALM_SKY[2],{hor:[.42,.12,.075],top:[.09,.018,.025],fog:[.08,.62],mote:[1,.42,.14],vy:.82,size:.13});
    Object.assign(REALM_SKY[3],{hor:[.42,.66,.88],top:[.035,.10,.2],fog:[.14,.76],mote:[.7,.94,1],vy:-.72,size:.16});
  }

  // ---- The realm's Endermen: four distinct silhouettes and bespoke skins --
  const stalkerPalettes=[
    {skin:[58,37,86],dark:[27,18,42],eye:[255,132,255],glow:[216,164,255],metal:[148,102,214]},
    {skin:[21,69,65],dark:[10,34,37],eye:[142,255,216],glow:[80,224,190],metal:[146,255,211]},
    {skin:[48,31,30],dark:[21,16,20],eye:[255,146,64],glow:[255,106,42],metal:[157,76,49]},
    {skin:[89,119,148],dark:[37,57,82],eye:[190,242,255],glow:[108,202,250],metal:[210,244,255]}
  ];
  const makeStalkerSkin=(palette,kind)=>{
    const body=(P,w,h,R)=>{
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y>h*.78?palette.dark:palette.skin,R,9));
      for(let y=2;y<h-2;y+=4)for(let x=(y%2?1:0);x<w;x+=4)P(x,y,palette.metal);
      for(let i=0;i<w*h/17;i++)P(R()*w|0,R()*h|0,palette.glow);
    };
    const face=(P,w,h,R)=>{
      body(P,w,h,R);
      if(w>=7&&h>=6){rectP(P,0,3,3,1,palette.eye);rectP(P,w-3,3,3,1,palette.eye);P(1,3,[255,255,255]);P(w-2,3,[255,255,255]);rectP(P,2,h-2,w-4,1,palette.dark);}
      if(kind===0){for(let x=1;x<w;x+=3)P(x,0,[242,222,255]);}
      if(kind===1){for(let x=1;x<w;x+=2)P(x,h-1,[112,255,207]);}
      if(kind===2){P(0,0,[255,120,48]);P(w-1,0,[255,120,48]);}
      if(kind===3){for(let x=1;x<w;x+=3)P(x,0,[226,251,255]);}
    };
    return {body,face};
  };
  const stalkerDetails=[
    [
      {id:'prismMantleL',parent:'body',pivot:[-4,11,0],rot:[0,0,.42],box:[-1,0,-1,2,7,2],c:[150,104,214],f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,y%3===0?[245,222,255]:[138,88,205]);}}},
      {id:'prismMantleR',parent:'body',pivot:[4,11,0],rot:[0,0,-.42],box:[-1,0,-1,2,7,2],c:[150,104,214]},
      {id:'prismCrown',parent:'head',pivot:[0,8,0],box:[-4,0,-1,8,1,2],c:[216,165,255]},
      {id:'prismCrownA',parent:'head',pivot:[-2,8,0],rot:[0,0,-.35],box:[-.55,0,-.55,1.1,4,1.1],c:[236,204,255]},
      {id:'prismCrownB',parent:'head',pivot:[2,8,0],rot:[0,0,.35],box:[-.55,0,-.55,1.1,4,1.1],c:[236,204,255]},
      {id:'prismHeart',parent:'body',pivot:[0,4,2.2],box:[-1.5,-1.5,0,3,3,1],c:[235,192,255]}
    ],
    [
      {id:'cap',parent:'head',pivot:[0,8,0],box:[-6,0,-6,12,2,12],c:[45,170,153],f:{top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary([44,172,155],R,12));for(const [x,y] of [[2,3],[8,2],[5,7],[10,10],[1,11]])P(x,y,[216,255,232]);}}},
      {id:'gills',parent:'head',pivot:[0,8,0],box:[-5,1,-5,10,1,10],c:[172,255,220]},
      {id:'sporeSatchel',parent:'body',pivot:[3,5,1.8],box:[0,-1,0,3,4,2],c:[30,123,112]},
      {id:'vineL',parent:'armL',pivot:[0,-20,0],box:[-.5,-5,-.5,1,5,1],c:[78,211,154]},
      {id:'vineR',parent:'armR',pivot:[0,-20,0],box:[-.5,-5,-.5,1,5,1],c:[78,211,154]}
    ],
    [
      {id:'ashHood',parent:'head',pivot:[0,7,0],box:[-5,0,-5,10,2,10],c:[46,32,34]},
      {id:'ashHornL',parent:'head',pivot:[-3,5,0],rot:[-.5,0,-.45],box:[-.7,0,-.7,1.4,6,1.4],c:[164,80,52]},
      {id:'ashHornR',parent:'head',pivot:[3,5,0],rot:[-.5,0,.45],box:[-.7,0,-.7,1.4,6,1.4],c:[164,80,52]},
      {id:'ashBreast',parent:'body',pivot:[0,5,2.2],box:[-3,-2,0,6,5,1],c:[100,48,40]},
      {id:'ashEmber',parent:'body',pivot:[0,5,3],box:[-1,-1,0,2,2,.5],c:[255,126,44]}
    ],
    [
      {id:'iceMantle',parent:'body',pivot:[0,11,0],box:[-6,0,-3,12,2,6],c:[160,222,250]},
      {id:'iceAntlerL',parent:'head',pivot:[-2,7,0],rot:[-.4,0,-.18],box:[-.6,0,-.6,1.2,8,1.2],c:[222,249,255]},
      {id:'iceAntlerR',parent:'head',pivot:[2,7,0],rot:[-.4,0,.18],box:[-.6,0,-.6,1.2,8,1.2],c:[222,249,255]},
      {id:'iceShoulderL',parent:'body',pivot:[-4,12,0],rot:[0,0,.5],box:[-1,0,-1,2,5,2],c:[177,227,255]},
      {id:'iceShoulderR',parent:'body',pivot:[4,12,0],rot:[0,0,-.5],box:[-1,0,-1,2,5,2],c:[177,227,255]},
      {id:'iceRune',parent:'body',pivot:[0,5,2.2],box:[-2,-1,0,4,3,.5],c:[226,250,255]}
    ]
  ];
  const stalkerKinds=['prism_stalker','glow_stalker','ash_stalker','rime_stalker'];
  stalkerKinds.forEach((kind,i)=>{
    const C=stalkerPalettes[i],paint=makeStalkerSkin(C,i);
    const parts=[
      {id:'legL',pivot:[-2,30,0],box:[-1,-30,-1,2,30,2],c:C.dark,limb:{phase:0,amp:.42}},
      {id:'legR',pivot:[2,30,0],box:[-1,-30,-1,2,30,2],c:C.dark,limb:{phase:Math.PI,amp:.42}},
      {id:'body',pivot:[0,30,0],box:[-4,0,-2,8,13,4],c:C.skin,f:{all:paint.body}},
      {id:'armL',pivot:[-5,41,0],box:[-1,-28,-1,2,28,2],c:C.dark,limb:{phase:Math.PI,amp:.17}},
      {id:'armR',pivot:[5,41,0],box:[-1,-28,-1,2,28,2],c:C.dark,limb:{phase:0,amp:.17}},
      {id:'head',pivot:[0,43,0],box:[-4,0,-4,8,8,8],c:C.skin,f:{all:paint.body,front:paint.face}},
      {id:'jaw',parent:'head',pivot:[0,0,0],box:[-3.5,-2,-3.5,7,2,7],c:C.dark,f:{all:paint.body}},
      ...stalkerDetails[i]
    ];
    MOB_SPECS[kind]={scale:i===1?.99:1.04,parts};
    if(typeof skinCache!=='undefined')delete skinCache['mob:'+kind];
    if(MOB_SPECS[kind].parts.length<12)throw new Error('Incomplete realm stalker model: '+kind);
  });
  // Improve the ordinary Enderman face and body as well; the new stalkers remain individual.
  if(MOB_SPECS.enderman){
    const base=MOB_SPECS.enderman.parts;
    const body=base.find(p=>p.id==='body'),head=base.find(p=>p.id==='head');
    if(body)body.f={all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y%4===0?[56,34,76]:[20,15,30],R,10));for(let x=1;x<w;x+=3)P(x,h-1,[108,55,142]);}};
    if(head)head.f={front:(P,w,h)=>{rectP(P,0,3,3,1,[225,104,255]);rectP(P,w-3,3,3,1,[225,104,255]);P(1,3,[255,245,255]);P(w-2,3,[255,245,255]);}};
    delete skinCache['mob:enderman'];
  }

  // Other indigenous realm creatures keep their established behavior, but gain
  // stronger silhouettes, material breakup and biome-specific appendages.
  const augment=(kind,parts)=>{const spec=MOB_SPECS[kind];if(!spec)return;const ids=new Set(spec.parts.map(p=>p.id));for(const p of parts)if(!ids.has(p.id))spec.parts.push(p);delete skinCache['mob:'+kind];};
  if(MOB_SPECS.prismoth){
    const wing=(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/h;P(x,y,vary([102+80*t,66+110*t,178+68*t],R,10));}for(let x=1;x<w;x+=4)rectP(P,x,0,1,h,[232,210,255]);for(const [x,y] of [[2,3],[w-3,4],[w/2|0,h/2|0]])P(x,y,[255,255,255]);};
    for(const p of MOB_SPECS.prismoth.parts)if(p.id==='wingR'||p.id==='wingL'||p.id==='hindR'||p.id==='hindL')p.f={top:wing,bottom:wing};
    augment('prismoth',[
      {id:'wingEyeL',parent:'body',pivot:[-2,1,1],box:[-3,-.2,-3,6,.4,6],c:[204,164,255],f:{top:(P,w,h)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x-w/2)**2+(y-h/2)**2<8)P(x,y,[244,226,255]);}}},
      {id:'wingEyeR',parent:'body',pivot:[2,1,1],box:[-3,-.2,-3,6,.4,6],c:[204,164,255]},
      {id:'tailFan',parent:'body',pivot:[0,0,-3],box:[-2,-.3,-5,4,.6,5],c:[150,100,220]}
    ]);
  }
  augment('mossback',[
    {id:'fernCrest',parent:'body',pivot:[0,9,-2],box:[-4,0,-1,8,4,2],c:[74,176,118],f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x+y)%3===0)P(x,y,[160,238,172]);}}},
    {id:'glowPodL',parent:'body',pivot:[-5,8,-4],box:[-1,0,-1,2,3,2],c:[48,206,185]},
    {id:'glowPodR',parent:'body',pivot:[5,8,4],box:[-1,0,-1,2,3,2],c:[48,206,185]}
  ]);
  augment('cinder_beetle',[
    {id:'elytraL',parent:'body',pivot:[-2,5,-1],rot:[0,0,.12],box:[-3,0,-5,5,1.2,9],c:[74,42,38],f:{top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,Math.abs(Math.sin(x*.9+y*.4))<.2?[255,120,44]:vary([71,39,36],R,8));}}},
    {id:'elytraR',parent:'body',pivot:[2,5,-1],rot:[0,0,-.12],box:[-2,0,-5,5,1.2,9],c:[74,42,38]},
    {id:'emberCrown',parent:'head',pivot:[0,1,0],box:[-2,0,-1,4,2,2],c:[255,134,48]}
  ]);
  augment('frostkit',[
    {id:'ruff',parent:'body',pivot:[0,3,2],box:[-4,-1,-2,8,5,5],c:[223,243,255],f:{all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary((x+y)%3?[218,240,255]:[160,208,244],R,8));}}},
    {id:'tailCrystal',parent:'tail',pivot:[0,-1,-7],box:[-1,-1,-2,2,2,3],c:[184,232,255]}
  ]);
  augment('shardling',[
    {id:'floatingShardA',parent:'body',pivot:[-4,2,0],rot:[0,0,.65],box:[-.75,0,-.75,1.5,7,1.5],c:[236,198,255]},
    {id:'floatingShardB',parent:'body',pivot:[4,2,0],rot:[0,0,-.65],box:[-.75,0,-.75,1.5,6,1.5],c:[194,160,246]},
    {id:'chestCrystal',parent:'body',pivot:[0,0,5],box:[-1.5,-1.5,0,3,3,1],c:[250,226,255]}
  ]);
  augment('sporeling',[
    {id:'capRing',parent:'head',pivot:[0,1,0],box:[-6,0,-6,12,1,12],c:[62,196,168],f:{top:(P,w,h,R)=>{for(let i=0;i<18;i++)P(R()*w|0,R()*h|0,[210,255,230]);}}},
    {id:'rootL',parent:'body',pivot:[-4,0,0],box:[-.5,-4,-.5,1,4,1],c:[170,210,176]},
    {id:'rootR',parent:'body',pivot:[4,0,0],box:[-.5,-4,-.5,1,4,1],c:[170,210,176]}
  ]);
  augment('ashwraith',[
    {id:'hoodCrest',parent:'head',pivot:[0,8,0],box:[-3,0,-2,6,2,4],c:[98,55,44]},
    {id:'tatterL',parent:'body',pivot:[-4,1,0],box:[-1,-9,-1,2,9,2],c:[40,28,29],limb:{axis:'z',amp:.16,idle:true}},
    {id:'tatterR',parent:'body',pivot:[4,1,0],box:[-1,-8,-1,2,8,2],c:[40,28,29],limb:{axis:'z',amp:-.18,idle:true}}
  ]);
  augment('rimewalker',[
    {id:'antlerL',parent:'head',pivot:[-2,6,0],rot:[-.25,0,-.35],box:[-.6,0,-.6,1.2,9,1.2],c:[227,250,255]},
    {id:'antlerR',parent:'head',pivot:[2,6,0],rot:[-.25,0,.35],box:[-.6,0,-.6,1.2,9,1.2],c:[227,250,255]},
    {id:'frostMantle',parent:'body',pivot:[0,13,0],box:[-10,0,-5,20,2,10],c:[136,198,235],f:{top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary([190,230,248],R,9));}}}
  ]);

  // ---- Elder Dragon: layered scales, luminous wing membranes and a longer animation rig.
  const dragonSpec=MOB_SPECS.elder_dragon;
  const dParts=dragonSpec?.parts;
  const dragonInk=[38,20,62],dragonViolet=[93,48,134],dragonGold=[226,192,248],dragonGlow=[255,126,231],dragonCyan=[104,239,232];
  const dragonHide=(P,w,h,R,face)=>{
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const ridge=(x+y*2)%7===0,scale=((x>>1)+(y>>1))%2===0;
      P(x,y,vary(ridge?dragonViolet:scale?[56,34,86]:dragonInk,R,10));
    }
    for(let y=2;y<h;y+=4)for(let x=(y%2?0:2);x<w;x+=5){P(x,y,dragonGold);if(x+1<w)P(x+1,y,dragonViolet);}
    if(face==='front'&&w>4&&h>5){P(1,2,dragonGlow);P(w-2,2,dragonGlow);}
  };
  const dragonMembrane=(P,w,h,R)=>{
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const t=y/Math.max(1,h-1),beam=(x%Math.max(2,Math.floor(w/4))===0);
      P(x,y,vary(beam?dragonCyan:[95+70*t,38+35*t,146+55*t],R,8));
    }
    for(let x=1;x<w;x+=5){P(x,0,dragonGold);P(x,h-1,dragonGlow);}
    for(let y=2;y<h;y+=4)for(let x=2;x<w-1;x+=6)P(x,y,[222,200,255]);
  };
  if(dParts){
    for(const p of dParts){
      if(['body','neck1','neck2','neck3','tail1','tail2','tail3','tail4','tail5'].includes(p.id))p.f={all:dragonHide};
      if(['wmR','wmL','wnR','wnL','wmR2','wmL2','wnR2','wnL2'].includes(p.id))p.f={all:dragonMembrane,top:dragonMembrane,bottom:dragonMembrane};
      if(p.id==='core'){p.c=[255,220,255];p.f={all:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,(x+y)%3===0?dragonGlow:dragonCyan);}};}
      if(p.id==='head')p.f={all:dragonHide,front:(P,w,h,R)=>{dragonHide(P,w,h,R,'front');rectP(P,1,2,2,1,[255,246,255]);rectP(P,w-3,2,2,1,[255,246,255]);}};
      if(p.id==='snout')p.f={all:dragonHide,front:(P,w,h,R)=>{dragonHide(P,w,h,R,'front');P(1,0,[31,16,34]);P(w-2,0,[31,16,34]);}};
      if(p.id==='blade')p.f={top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,x%3===0?dragonGlow:dragonCyan);}};
    }
    const add=p=>{if(!dParts.some(q=>q.id===p.id))dParts.push(p);};
    for(let i=0;i<7;i++)add({id:'dorsalCrest'+i,parent:'body',pivot:[0,6,-7+i*2.2],rot:[-.3,0,0],box:[-.8,0,-.7,1.6,3.5+(i%2),1.4],c:i%2?dragonCyan:dragonGlow});
    add({id:'shoulderL',parent:'body',pivot:[-5,5,5],rot:[0,0,.28],box:[-2,0,-2,4,2,6],c:dragonViolet,f:{all:dragonHide}});
    add({id:'shoulderR',parent:'body',pivot:[5,5,5],rot:[0,0,-.28],box:[-2,0,-2,4,2,6],c:dragonViolet,f:{all:dragonHide}});
    add({id:'neckGorget',parent:'neck2',pivot:[0,-2,2],box:[-3.5,-1,0,7,2,2],c:dragonGold});
    add({id:'browL',parent:'head',pivot:[-3,3,2],rot:[0,0,.2],box:[-1,-.5,0,3,1,3],c:dragonGlow});
    add({id:'browR',parent:'head',pivot:[3,3,2],rot:[0,0,-.2],box:[-2,-.5,0,3,1,3],c:dragonGlow});
    add({id:'jawFangL',parent:'jaw',pivot:[-2,-1,8],box:[-.45,-2,-.45,.9,2,.9],c:[255,244,255]});
    add({id:'jawFangR',parent:'jaw',pivot:[2,-1,8],box:[-.45,-2,-.45,.9,2,.9],c:[255,244,255]});
    add({id:'tailCrown',parent:'tail5',pivot:[0,1,-5],box:[-1.1,0,-1,2.2,3,2],c:dragonCyan});
    add({id:'talonFL',parent:'legFL',pivot:[0,-7,0],box:[-2,-1,0,1,1,2],c:dragonGold});
    add({id:'talonFR',parent:'legFR',pivot:[0,-7,0],box:[1,-1,0,1,1,2],c:dragonGold});
    add({id:'talonBL',parent:'legBL',pivot:[0,-7,0],box:[-2,-1,0,1,1,2],c:dragonGold});
    add({id:'talonBR',parent:'legBR',pivot:[0,-7,0],box:[1,-1,0,1,1,2],c:dragonGold});
    delete skinCache['mob:elder_dragon'];
  }

  // ---- Actual sculpted 3D guardian statues, replacing the old block silhouettes.
  let statueGroup=null,statueKey='',statueOrbits=[];
  const statueColors=[
    {stone:0x49306d,light:0xcda0ff,glow:0xeb9cff,metal:0x8a65c3},
    {stone:0x245e5c,light:0x9bffe0,glow:0x5fffd0,metal:0x438b80},
    {stone:0x3b2929,light:0xffa45d,glow:0xff6333,metal:0x9c553a},
    {stone:0x567a9b,light:0xd8f5ff,glow:0x91dfff,metal:0x9bc4df}
  ];
  function statueMat(hex,em=0){return new THREE.MeshStandardMaterial({color:hex,roughness:.32,metalness:.55,emissive:em,emissiveIntensity:em?0.55:0});}
  function buildRealmStatue(info){
    const C=statueColors[info.b]||statueColors[0],g=new THREE.Group(),stone=statueMat(C.stone),light=statueMat(C.light,C.glow),metal=statueMat(C.metal),dark=statueMat(0x181421),gem=statueMat(C.glow,C.glow);
    const put=(geo,mat,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
    put(new THREE.CylinderGeometry(1.35,1.55,.35,10),metal,0,.18,0);
    put(new THREE.TorusGeometry(1.05,.075,8,32),light,0,.42,0,Math.PI/2);
    put(new THREE.CylinderGeometry(.78,.9,1.4,8),stone,0,1.15,0);
    put(new THREE.OctahedronGeometry(.95,1),light,0,2.15,0,0,0,0,1,.95,.72);
    put(new THREE.SphereGeometry(.57,12,10),stone,0,3.18,.12,0,0,0,1,1.08,.9);
    put(new THREE.BoxGeometry(.76,.22,.22),gem,0,3.15,.65);
    put(new THREE.CylinderGeometry(.18,.28,1.35,7),stone,-.82,1.12,0,0,0,-.35);
    put(new THREE.CylinderGeometry(.18,.28,1.35,7),stone,.82,1.12,0,0,0,.35);
    put(new THREE.CylinderGeometry(.3,.4,1.2,7),dark,-.38,.55,0);
    put(new THREE.CylinderGeometry(.3,.4,1.2,7),dark,.38,.55,0);
    put(new THREE.TorusGeometry(1.22,.09,8,32),metal,0,2.12,0,Math.PI/2);
    if(info.b===0){
      put(new THREE.IcosahedronGeometry(.4,1),gem,0,2.12,.79,0,0,0,1,1.2,.65);
      for(const side of [-1,1]){put(new THREE.OctahedronGeometry(.5,0),light,side*1.25,2.45,0,0,0,side*.35,.75,1.8,.65);put(new THREE.ConeGeometry(.26,1.5,5),metal,side*.4,4.1,.12,0,0,side*-.2);}
      put(new THREE.TorusGeometry(.72,.045,6,32),gem,0,3.2,0,0,0,0);
    }else if(info.b===1){
      put(new THREE.SphereGeometry(1.5,18,12,0,Math.PI*2,0,Math.PI/2),light,0,3.8,0,0,0,0,1,.62,1);
      put(new THREE.TorusGeometry(1.12,.12,8,32),metal,0,3.35,0,0,0,0,1,1,.9);
      for(let k=0;k<7;k++){const a=k*Math.PI*2/7;put(new THREE.CylinderGeometry(.045,.08,1.35,5),metal,Math.cos(a)*1.05,2.55,Math.sin(a)*1.05,0,0,0);}
      for(const side of [-1,1])put(new THREE.SphereGeometry(.23,10,8),gem,side*1.3,3.15,.1);
    }else if(info.b===2){
      for(const side of [-1,1]){put(new THREE.ConeGeometry(.32,1.65,5),metal,side*.64,4.05,.1,0,0,side*-.36);put(new THREE.BoxGeometry(.3,1.8,.45),stone,side*1.1,2.55,0,0,0,side*.22);}
      put(new THREE.DodecahedronGeometry(.48,0),gem,0,2.2,.85,0,0,0,1,1,.55);
      for(let k=0;k<4;k++){const a=k*Math.PI/2;put(new THREE.ConeGeometry(.18,1.2,5),metal,Math.cos(a)*1.1,1.9,Math.sin(a)*1.1,0,0,Math.cos(a)*.5);}
    }else{
      for(const side of [-1,1]){put(new THREE.ConeGeometry(.22,1.8,5),light,side*.45,4.1,.05,0,0,side*-.16);put(new THREE.OctahedronGeometry(.42,0),gem,side*1.18,2.5,0,0,0,0,.75,1.6,.75);}
      put(new THREE.OctahedronGeometry(.55,1),gem,0,2.5,.78,0,0,0,.7,1.3,.6);
      put(new THREE.TorusGeometry(1.15,.055,6,32),light,0,2.1,0,Math.PI/2);
    }
    const halo=new THREE.Group();g.add(halo);put(new THREE.TorusGeometry(1.75,.045,6,48),gem,0,4.25,0,Math.PI/2); // fixed halo anchor
    const orbit=new THREE.Group();orbit.position.set(0,4.35,0);g.add(orbit);for(let k=0;k<3;k++){const q=new THREE.Mesh(new THREE.OctahedronGeometry(.18+k*.035,0),gem);const a=k*Math.PI*2/3;q.position.set(Math.cos(a)*1.7,Math.sin(a*.7)*.25,Math.sin(a)*1.7);orbit.add(q);}statueOrbits.push({orbit,phase:info.b*Math.PI/2});
    g.position.set(info.x+.5,info.y,info.z+.5);g.rotation.y=Math.atan2(-info.x,-info.z);g.userData.statue=true;return g;
  }
  function mountRealmStatues(t){
    const inRealm=world?.dimension==='outerend',realmVersion=Math.max(Number(world?.realmGen)||0,Number(gen?.realmGen)||0);
    if(!inRealm||realmVersion<2||typeof scene==='undefined'||typeof THREE==='undefined'){
      if(statueGroup?.parent&&typeof scene!=='undefined')scene.remove(statueGroup);
      statueGroup=null;statueKey='';statueOrbits=[];return false;
    }
    // Keep the sculpted figures available even if a stale save or a failed
    // worker handshake left the page-side generator reference uninitialized.
    const statueList=Array.isArray(gen?.statues)&&gen.statues.length===4?gen.statues:[
      {b:0,x:25,z:0,y:87},{b:1,x:0,z:25,y:87},{b:2,x:-25,z:0,y:87},{b:3,x:0,z:-25,y:87}
    ];
    const key=String(world.seed)+':'+String(realmVersion)+':'+statueList.map(s=>`${s.b},${s.x},${s.y},${s.z}`).join('|');
    if(key!==statueKey||!statueGroup){
      if(statueGroup?.parent)scene.remove(statueGroup);
      statueGroup=new THREE.Group();statueGroup.name='fourfold-realm-statues';statueOrbits=[];
      for(const info of statueList)statueGroup.add(buildRealmStatue(info));
      statueKey=key;
    }
    if(statueGroup.parent!==scene)scene.add(statueGroup);
    for(const o of statueOrbits)o.orbit.rotation.y=t*.22+o.phase;
    return true;
  }

  // ---- The portal arch gets a 3D crystal corona and floating dimensional runes.
  let portalOrnamentGroup=null,portalOrnamentKey='';
  function portalMat(color,opacity=.9){return new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,blending:THREE.AdditiveBlending,depthWrite:false});}
  function mountPortalOrnaments(){
    const gate=typeof realmGateSpot==='function'?realmGateSpot():null;
    const key=gate?world.dimension+':'+gate.x+','+gate.y+','+gate.z:'';
    if(key!==portalOrnamentKey){if(portalOrnamentGroup?.parent)scene.remove(portalOrnamentGroup);portalOrnamentGroup=null;portalOrnamentKey=key;}
    if(!gate)return;
    if(!portalOrnamentGroup){
      const group=new THREE.Group();group.name='realm-gateway-crystal-crown';group.position.set(gate.x+.5,gate.y,gate.z+.5);
      const colors=[0xb78cff,0x65e6e0,0xffa0e8,0xe5f7ff];
      for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(3.45+i*.46,.055-i*.008,8,72),portalMat(colors[i],.68-i*.12));ring.position.set(0,4.5,-.22-i*.06);ring.rotation.z=(i-1)*.12;ring.userData.spin=(i%2?-.12:.1);group.add(ring);}
      for(const side of [-1,1]){
        for(let y=1.5;y<=8.5;y+=1.75){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.34+(y%2)*.05,1),portalMat(side<0?0xb78cff:0x75e9e0));gem.position.set(side*3.55,y,-.35);gem.rotation.z=side*.24;gem.userData.float=(y+side)*.7;gem.userData.baseY=y;group.add(gem);}
        const top=new THREE.Mesh(new THREE.OctahedronGeometry(.8,1),portalMat(side<0?0xd5a6ff:0x8df4ed));
        top.position.set(side*4.5,10.3,-.25);top.rotation.z=side*.2;group.add(top);
      }
      for(let k=0;k<8;k++){const a=k*Math.PI/4,orb=new THREE.Mesh(new THREE.OctahedronGeometry(.16,0),portalMat(colors[k%4]));orb.position.set(Math.cos(a)*4.75,4.5+Math.sin(a)*4.75,-.4);orb.userData.float=k*.8;orb.userData.baseY=orb.position.y;group.add(orb);}
      const crown=new THREE.Mesh(new THREE.OctahedronGeometry(.75,1),portalMat(0xf0caff));crown.position.set(0,11.8,-.2);crown.scale.set(.8,1.5,.8);group.add(crown);
      const groundRing=new THREE.Mesh(new THREE.TorusGeometry(4.8,.075,8,64),portalMat(0x9f7bdf,.55));groundRing.rotation.x=Math.PI/2;groundRing.position.set(0,.23,0);group.add(groundRing);
      scene.add(group);portalOrnamentGroup=group;
    }
    const t=performance.now()/1000;portalOrnamentGroup.rotation.y=Math.sin(t*.22)*.025;
    for(const m of portalOrnamentGroup.children){if(m.userData.spin)m.rotation.z+=m.userData.spin*.01;if(m.userData.float!==undefined)m.position.y=m.userData.baseY+Math.sin(t*1.6+m.userData.float)*.18;}
  }
  if(typeof realmGateMeshes==='function'){
    const baseGateMeshes=realmGateMeshes;
    realmGateMeshes=function(){baseGateMeshes();mountPortalOrnaments();};
  }
  if(typeof realmGateCells==='function'&&WORLDGEN.realmGatewayCellsV2){realmGateCells=function(){return REALM.cells||(REALM.cells=WORLDGEN.realmGatewayCellsV2(B));};REALM.cells=null;}

  // ---- The sky-island arena needs its own visible statue and portal updates.
  if(typeof updateEntities==='function'){
    const baseUpdateEntities=updateEntities;
    updateEntities=function(dt){
      baseUpdateEntities(dt);
      const now=performance.now()/1000;mountRealmStatues(now);
      for(const e of entities){
        if(e.kind!=='elder_dragon'||!e.model?.nodes)continue;
        const n=e.model.nodes,ground=e.state==='ground'||e.state==='charge',intro=e.state==='intro';
        const wingbeat=Math.sin(now*(ground?2.1:4.25)+(e.phase||1)*.4);
        if(n.body){n.body.rotation.x=(ground?.04:-.055)+Math.sin(now*1.35)*.07;n.body.rotation.z=Math.sin(now*.85)*.045;}
        if(n.wR)n.wR.rotation.z=-.2+wingbeat*(ground?.16:.52);
        if(n.wL)n.wL.rotation.z=.2-wingbeat*(ground?.16:.52);
        if(n.wR2)n.wR2.rotation.z=-.13+Math.sin(now*4.25+.8)*(ground?.12:.38);
        if(n.wL2)n.wL2.rotation.z=.13-Math.sin(now*4.25+.8)*(ground?.12:.38);
        if(n.wfR)n.wfR.rotation.y=-.22+Math.sin(now*3.1)*.12;
        if(n.wfL)n.wfL.rotation.y=.22-Math.sin(now*3.1)*.12;
        if(n.neck1)n.neck1.rotation.x=(ground?.3:-.14)+Math.sin(now*1.1)*.08;
        if(n.neck2)n.neck2.rotation.z=Math.sin(now*1.45+.8)*.09;
        if(n.neck3)n.neck3.rotation.z=Math.sin(now*1.8+1.5)*.11;
        if(n.head)n.head.rotation.y=Math.sin(now*.8)*.12;
        if(n.jaw&&e.breath>0)n.jaw.rotation.x=.42+Math.sin(now*9)*.12;
        for(let k=1;k<=5;k++){const tail=n['tail'+k];if(tail)tail.rotation.y=Math.sin(now*1.9-k*.52)*(.16+k*.012);}
        for(const id of ['dorsalCrest0','dorsalCrest1','dorsalCrest2','dorsalCrest3','dorsalCrest4','dorsalCrest5','dorsalCrest6'])if(n[id])n[id].rotation.z=Math.sin(now*2+Number(id.slice(-1))*.55)*.045;
        if(n.neckGorget)n.neckGorget.rotation.y=Math.sin(now*2.1)*.055;
        if(intro&&e.introFx)e.introFx.rotation.y+=dt*.22;
      }
    };
  }

  // ---- The Last Horizon now belongs to the End exit portal, not the boss kill.
  if(typeof showLastHorizon==='function'){
    const baseShowLastHorizon=showLastHorizon;
    showLastHorizon=function(){
      if(world?.endBoss?.defeated&&world.dimension==='end'&&!world.endBoss.exitPortalTriggered){
        world.endBoss.poemPending=true;
        if(typeof saveWorld==='function')saveWorld();
        return false;
      }
      if(world?.endBoss?.defeated&&!world.endBoss.exitPortalTriggered&&!world.endBoss.poemShown){
        // Legacy saves which were already in the Overworld have necessarily left the End.
        if(world.dimension==='overworld'){world.endBoss.exitPortalTriggered=true;world.endBoss.poemPending=false;}
        else return false;
      }
      return baseShowLastHorizon();
    };
  }
  if(typeof tickEndPortals==='function'){
    const baseTickEndPortals=tickEndPortals;
    tickEndPortals=function(dt){
      if(gameState==='playing'&&portalState.cooldown<=0&&world.dimension==='end'&&world.endBoss?.defeated&&!world.endBoss.exitPortalTriggered){
        const p=player.pos;
        const exit=(world.endPortals||[]).find(q=>q.exit&&Math.abs(p.x-(q.x+.5))<1.5&&Math.abs(p.z-(q.z+.5))<1.5&&p.y>=q.y-.3&&p.y<q.y+.95);
        if(exit){world.endBoss.exitPortalTriggered=true;world.endBoss.poemPending=false;if(typeof saveWorld==='function')saveWorld();}
      }
      baseTickEndPortals(dt);
    };
  }

  // The bundled v31 visual export is deliberately retained for every asset
  // that has not been redesigned. However, its old realm PNGs must not replace
  // the newly authored realm palette or updated mob/dragon skins. Reapply only
  // these redesigned sources after the export has hydrated the runtime caches.
  if(typeof loadFullExportTileTextures==='function'){
    const loadBaseRealmTiles=loadFullExportTileTextures;
    loadFullExportTileTextures=async function(manifest){
      const result=await loadBaseRealmTiles(manifest);
      applyRealmTilePainters();
      return result;
    };
  }
  const refreshRealmSkins=()=>{
    if(typeof MOB_SPECS==='undefined'||typeof skinCache==='undefined'||typeof buildSkin!=='function')return;
    const revised=['enderman','prism_stalker','glow_stalker','ash_stalker','rime_stalker',
      'prismoth','mossback','cinder_beetle','frostkit','shardling','sporeling','ashwraith','rimewalker','elder_dragon'];
    for(const kind of revised){
      const spec=MOB_SPECS[kind];if(!spec)continue;
      const key='mob:'+kind;
      delete skinCache[key];
      try{buildSkin(key,spec);}
      catch(err){console.warn('Realm skin refresh skipped:',kind,err);}
    }
  };
  if(typeof loadFullExportStandaloneTextures==='function'){
    const loadBaseRealmStandalone=loadFullExportStandaloneTextures;
    loadFullExportStandaloneTextures=async function(manifest){
      const result=await loadBaseRealmStandalone(manifest);
      refreshRealmSkins();
      return result;
    };
  }

  // Versioned realm marker and a short update note are exposed for diagnostics.
  window.MINERCRAFT_REALM_VISUALS={mountRealmStatues,mountPortalOrnaments,get statueGroup(){return statueGroup;}};
  window.MINERCRAFT_REALM_OVERHAUL={version:2,arenaY:86,statues:'sculpted-3d',poemTrigger:'end-exit-portal',
    redesignedTiles:Object.keys(realmTiles),redesignedSkins:['enderman','prism_stalker','glow_stalker','ash_stalker','rime_stalker','elder_dragon']};
})();
