"use strict";

/* =========================================================================
   3. PROCEDURAL PIXEL-ART TEXTURES (16x16 tiles packed into a 256x256 atlas)
   ========================================================================= */
const TEX = {};            // tile name -> atlas index
const TILE_CANVAS = {};    // tile name -> 16x16 canvas (for icons)
const atlasCanvas = document.createElement('canvas'); atlasCanvas.width = 256; atlasCanvas.height = 1024;   // 16 x 64 tiles
const atlasCtx = atlasCanvas.getContext('2d');
let tileCount = 0;

function makeTile(name, fn){
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'); const img = g.createImageData(16,16); const D = img.data;
  const R = mulberry32(hashStr(name));
  const P = (x,y,col,a)=>{ if(x<0||y<0||x>15||y>15) return; const o=(y*16+x)*4; D[o]=clamp(col[0]|0,0,255); D[o+1]=clamp(col[1]|0,0,255); D[o+2]=clamp(col[2]|0,0,255); D[o+3]=a===undefined?255:a; };
  const G = (x,y)=>{ const o=(y*16+x)*4; return [D[o],D[o+1],D[o+2],D[o+3]]; };
  fn(P,R,G,D);
  g.putImageData(img,0,0);
  if(!name.startsWith('mob_')){
    const idx = TEX[name]!==undefined ? TEX[name] : tileCount++;   // a tile drawn again keeps its slot
    if(idx>=16*ATLAS_ROWS) throw Error('Texture atlas is full ('+idx+' tiles): grow ATLAS_ROWS');
    atlasCtx.clearRect((idx%16)*16, (idx>>4)*16, 16, 16); atlasCtx.drawImage(c, (idx%16)*16, (idx>>4)*16);
    TEX[name] = idx;
  }
  TILE_CANVAS[name] = c;
  return c;
}
const pick = (R,pal)=> pal[(R()*pal.length)|0];
const vary = (c,R,a)=> { const v=(R()-0.5)*a; return [c[0]+v,c[1]+v,c[2]+v]; };
const mix3 = (a,b,t)=> [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
function fillPal(P,R,pal){ for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,pick(R,pal)); }

const PAL = {
  grass:[[112,162,64],[101,151,57],[122,173,71],[92,140,50],[133,182,79],[108,157,61]],
  dirt:[[134,96,67],[134,96,67],[121,86,59],[134,96,67],[150,108,76],[102,72,50],[134,96,67],[115,82,56]],
  sand:[[219,207,163],[219,207,163],[213,200,153],[226,216,174],[205,192,143],[231,224,186]],
  snow:[[246,252,252],[236,245,247],[252,255,255],[228,238,242]],
  leaves:[[56,118,30],[46,102,24],[68,134,38],[38,90,20],[80,146,46],[52,110,28]],
  spruce:[[46,82,48],[38,70,40],[56,96,58],[32,60,34],[64,104,64]],
  taiga:[[92,142,82],[82,128,72],[102,152,92],[74,118,66],[110,160,98]],
};
// Minecraft-style stone: a calm mid-grey with soft lighter and darker smudges.
function stoneFill(P,R){
  for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const v=126+(R()-0.5)*7; P(x,y,[v,v,v]); }
  for(let n=0;n<16;n++){ const x=(R()*16)|0, y=(R()*16)|0, dark=R()<0.55, w=2+((R()*3)|0), h=1+((R()*2)|0);
    for(let j=0;j<h;j++) for(let k=0;k<w;k++){ if((k===0||k===w-1)&&j>0&&R()<.5) continue; const v=(dark?108:142)+(R()-.5)*6; P((x+k)&15,(y+j)&15,[v,v,v]); } }
}
// Clustered fill: tones are laid down in small 1-3 pixel clumps, like the vanilla look.
function clumpFill(P,R,pal,base,count=46){
  for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,vary(base,R,6));
  for(let n=0;n<count;n++){ const x=(R()*16)|0,y=(R()*16)|0,c=pick(R,pal),w=1+((R()*2)|0); for(let k=0;k<w;k++)P((x+k)&15,y,vary(c,R,6)); if(R()<.3)P(x,(y+1)&15,vary(c,R,6)); }
}
function oreFill(col,hi,lo,clusters){
  return (P,R)=>{ stoneFill(P,R);
    for(let n=0;n<clusters;n++){ const cx=1+((R()*13)|0), cy=1+((R()*13)|0);
      const pts=[[0,0],[1,0],[0,1],[1,1]]; if(R()<0.6) pts.push([2,1]); if(R()<0.5) pts.push([1,2]); if(R()<0.4) pts.push([-1,1]);
      for(const [dx,dy] of pts) P(cx+dx,cy+dy,vary(col,R,16));
      P(cx,cy,hi); P(cx+1,cy+1,lo); if(R()<0.5) P(cx+1,cy+2,lo); } };
}
function logSide(base,dark){ return (P,R)=>{ for(let x=0;x<16;x++){ const off=(R()-0.5)*16; const line=R()<0.28;
  for(let y=0;y<16;y++){ const c=line?dark:base; P(x,y,vary([c[0]+off,c[1]+off,c[2]+off],R,10)); } } }; }
function logTop(inner,ring,bark){ return (P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){
  const dx=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)); let c;
  if(dx>6.6) c=bark; else c = (Math.floor(dx)%2===0)? inner : ring; P(x,y,vary(c,R,10)); } }; }
function planksFill(base,seam){ return (P,R)=>{ for(let y=0;y<16;y++){ const row=y>>2; const s1=(row*5+3)%16, s2=(s1+8)%16; const rowOff=(R()-0.5)*10;
  for(let x=0;x<16;x++){ let c=[base[0]+rowOff,base[1]+rowOff,base[2]+rowOff];
    if((y&3)===3) c=seam; else if(x===s1&&row%2===0 || x===s2&&row%2===1) c=seam;
    else { const g=(R()-0.5)*14 + ((x+row*3)%7===0?-10:0); c=[c[0]+g,c[1]+g,c[2]+g]; }
    P(x,y,c); } } }; }
function leavesFill(pal){ return (P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ if(R()<0.17) P(x,y,[0,0,0],0); else P(x,y,pick(R,pal)); } }; }

function buildTextures(){
  makeTile('grass_top',(P,R)=>clumpFill(P,R,PAL.grass,[110,160,62],70));
  const dirtFill=(P,R)=>{ clumpFill(P,R,[[102,72,50],[89,61,41],[115,82,56],[150,108,76]],[134,96,67],52); for(let n=0;n<10;n++)P((R()*16)|0,(R()*16)|0,[185,133,92]); };
  makeTile('dirt',dirtFill);
  makeTile('grass_side',(P,R)=>{ dirtFill(P,R);
    for(let x=0;x<16;x++){ let d=3+((R()*2)|0); if(R()<0.3) d+=1+((R()*2)|0);
      for(let y=0;y<d;y++) P(x,y, y===d-1 ? mix3(pick(R,PAL.grass),[70,104,40],0.35) : pick(R,PAL.grass)); } });
  makeTile('stone',stoneFill);
  makeTile('cobblestone',(P,R)=>{ const S=[]; for(let i=0;i<12;i++) S.push([R()*16,R()*16,100+R()*55]);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){ let d1=1e9,d2=1e9,bi=0;
      for(let i=0;i<S.length;i++){ let dx=Math.abs(x+0.5-S[i][0]), dy=Math.abs(y+0.5-S[i][1]); dx=Math.min(dx,16-dx); dy=Math.min(dy,16-dy);
        const dd=Math.sqrt(dx*dx+dy*dy); if(dd<d1){d2=d1;d1=dd;bi=i;} else if(dd<d2) d2=dd; }
      if(d2-d1<1.1){ const v=70+R()*16; P(x,y,[v,v,v]); }
      else { let ddx=x+0.5-S[bi][0], ddy=y+0.5-S[bi][1]; if(ddx>8)ddx-=16; if(ddx<-8)ddx+=16; if(ddy>8)ddy-=16; if(ddy<-8)ddy+=16;
        const v=S[bi][2] - (ddx+ddy)*3 + (R()-0.5)*12; P(x,y,[v,v,v]); } } });
  makeTile('sand',(P,R)=>clumpFill(P,R,PAL.sand,[219,207,163],40));
  makeTile('log_side',(P,R)=>{ logSide([109,85,51],[76,61,36])(P,R); for(let n=0;n<12;n++){ const x=(R()*16)|0,y=(R()*14)|0; P(x,y,[128,102,64]); P(x,y+1,[118,93,57]); } });
  makeTile('log_top',logTop([178,144,88],[150,118,70],[96,76,46]));
  makeTile('planks',planksFill([164,132,80],[112,88,52]));
  makeTile('leaves',leavesFill(PAL.leaves));
  makeTile('glass',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      const edge = x===0||y===0||x===15||y===15;
      if(edge){ const c = (x+y)%5===0 ? [176,206,214] : [222,238,242]; P(x,y,c,255); }
      else P(x,y,[255,255,255],0); }
    for(let k=0;k<4;k++){ P(3+k,6-k,[240,250,252]); } for(let k=0;k<2;k++) P(4+k,11-k,[240,250,252]); P(11,4,[240,250,252]); P(12,3,[240,250,252]); });
  makeTile('water_still',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const w=Math.sin((x+y*0.6)*0.9)*10; P(x,y,[44+w*0.4,92+w,206+w*0.6]); } });
  makeTile('coal_ore',oreFill([42,42,42],[78,78,78],[22,22,22],6));
  makeTile('iron_ore',oreFill([214,172,142],[236,206,182],[170,130,104],5));
  makeTile('gold_ore',oreFill([250,232,70],[255,255,170],[200,150,28],5));
  makeTile('diamond_ore',oreFill([96,232,240],[214,255,255],[28,156,168],5));
  makeTile('redstone_ore',oreFill([206,20,20],[255,92,92],[132,0,0],6));
  makeTile('bedrock',(P,R)=>fillPal(P,R,[[87,87,87],[60,60,60],[118,118,118],[40,40,40],[140,140,140],[24,24,24]]));
  makeTile('gravel',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const v=131+(R()-0.5)*14; P(x,y,[v,v-4,v-5]); }
    const pal=[[164,158,156],[88,84,83],[178,172,170],[100,94,93],[125,110,104],[146,132,124],[110,104,103]];
    for(let n=0;n<24;n++){ const cx=(R()*16)|0, cy=(R()*16)|0, c=pick(R,pal); P(cx,cy,c); P((cx+1)&15,cy,c); P(cx,(cy+1)&15,vary(c,R,20)); if(R()<0.5) P((cx+1)&15,(cy+1)&15,[c[0]-30,c[1]-30,c[2]-30]); } });
  makeTile('sandstone_side',(P,R)=>{ fillPal(P,R,[[216,203,152],[208,194,142],[222,210,162]]);
    for(let x=0;x<16;x++){ P(x,0,[230,220,175]); P(x,1,[226,214,168]); P(x,2,[184,170,122]); P(x,12,[196,182,132]); P(x,15,[190,176,126]); } });
  makeTile('sandstone_top',(P,R)=>fillPal(P,R,[[220,208,158],[212,198,148],[226,215,168]]));
  makeTile('snow',(P,R)=>fillPal(P,R,PAL.snow));
  makeTile('grass_snow_side',(P,R)=>{ fillPal(P,R,PAL.dirt); for(let x=0;x<16;x++){ let d=2+((R()*2)|0); if(R()<0.2) d+=2; for(let y=0;y<d;y++) P(x,y,pick(R,PAL.snow)); } });
  makeTile('ice',(P,R)=>{ fillPal(P,R,[[146,184,252],[132,174,248],[160,196,255]]); for(let k=0;k<6;k++){ P(2+k,9-k,[200,224,255]); P(9+k,14-k,[200,224,255]); } P(12,3,[210,230,255]); });
  makeTile('bricks',(P,R)=>{ const pal=[[150,74,58],[138,66,50],[162,88,70],[126,60,46]];
    for(let y=0;y<16;y++){ const row=y>>2; for(let x=0;x<16;x++){ const shift=(row%2)*4; const bx=((x+shift)>>3);
      const mortar=(y&3)===3 || ((x+shift)&7)===7; const base=pal[(row*3+bx*5+7)%4];
      P(x,y, mortar? vary([168,160,152],R,10) : vary(base,R,12)); } } });
  makeTile('stone_bricks',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const top=y<8; const jx= top?15:7; const ly=y&7;
      let v=122+(R()-0.5)*14; if(ly===7||x===jx) v=78+R()*8; else if(ly===0||x===(jx+1)%16) v=142+R()*6; else if(ly===6||x===jx-1) v=106; P(x,y,[v,v,v]); } });
  makeTile('cactus_side',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ let c=[18,110,34]; if(x%4===1) c=[30,134,48]; if(x===0||x===15) c=[10,78,22]; P(x,y,vary(c,R,10)); }
    for(let n=0;n<8;n++){ const x=1+((R()*14)|0), y=(R()*16)|0; P(x,y,[12,40,12]); P(x,(y+15)&15,[214,214,150]); } });
  makeTile('cactus_top',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)); let c=d>6.5?[16,96,30]:(d>4.5?[90,150,60]:[120,170,80]); P(x,y,vary(c,R,10)); } });
  makeTile('tall_grass',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,[0,0,0],0);
    for(let b=0;b<7;b++){ let x=1+((R()*14)|0); const h=6+((R()*9)|0); const lean=R()<0.5?-1:1;
      for(let k=0;k<h;k++){ if(k>h*0.6 && R()<0.4) x+=lean; P(x,15-k,pick(R,[[96,158,52],[76,132,42],[112,174,62]])); } } });
  makeTile('dandelion',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,[0,0,0],0);
    for(let y=9;y<16;y++) P(7,y,[66,130,36]); P(6,12,[80,150,40]); P(5,11,[80,150,40]); P(8,13,[80,150,40]); P(9,12,[80,150,40]);
    for(let y=5;y<9;y++) for(let x=6;x<10;x++) P(x,y,[255,226,40]); P(7,6,[255,170,20]); P(8,7,[255,170,20]); P(6,5,[0,0,0],0); P(9,8,[0,0,0],0); });
  makeTile('poppy',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,[0,0,0],0);
    for(let y=9;y<16;y++) P(8,y,[66,130,36]); P(9,12,[80,150,40]); P(10,11,[80,150,40]); P(7,13,[80,150,40]);
    for(let y=4;y<9;y++) for(let x=6;x<11;x++) if(!((x===6||x===10)&&(y===4||y===8))) P(x,y,vary([214,32,30],R,26)); P(8,6,[40,10,10]); P(8,5,[90,20,10]); });
  makeTile('dead_bush',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,[0,0,0],0); const c=[122,82,40];
    for(let y=8;y<16;y++) P(8,y,c); for(let k=0;k<5;k++){ P(7-k,9-k,c); P(9+k,10-k,c); } for(let k=0;k<3;k++){ P(6-k,12-k*2,c); P(10+k,13-k*2,c); } P(4,6,c); P(12,6,c); });
  makeTile('table_top',(P,R)=>{ planksFill([168,134,80],[112,86,50])(P,R); for(let i=0;i<16;i++){ P(i,0,[86,64,36]);P(i,15,[86,64,36]);P(0,i,[86,64,36]);P(15,i,[86,64,36]); }
    for(let i=2;i<14;i++){ P(i,5,[110,84,50]); P(i,10,[110,84,50]); P(5,i,[110,84,50]); P(10,i,[110,84,50]); } });
  const tableSide=(front)=>(P,R)=>{ planksFill([150,118,70],[98,76,44])(P,R); for(let x=0;x<16;x++){ P(x,0,[110,84,50]); P(x,1,[134,104,62]); P(x,2,[86,64,36]); }
    if(front){ for(let y=5;y<12;y++){ P(3,y,[90,90,90]); P(4,y,[160,160,160]); } P(2,5,[90,90,90]); P(5,5,[90,90,90]);
      for(let y=6;y<13;y++) P(11,y,[96,70,40]); for(let x=9;x<14;x++) P(x,5,[120,120,120]); P(9,6,[90,90,90]); P(13,6,[90,90,90]); }
    else { for(let y=4;y<13;y++) P(7,y,[96,70,40]); for(let x=5;x<10;x++){ P(x,4,[140,140,140]); P(x,5,[110,110,110]); } for(let y=7;y<12;y++){P(11,y,[150,150,150]);P(12,y,[110,110,110]);} } };
  makeTile('table_side',tableSide(false));
  makeTile('table_front',tableSide(true));
  makeTile('wool',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const v=232+((x+y)%4===0?-12:0)+((x*3+y)%7===0?-8:0)+(R()-0.5)*8; P(x,y,[v,v+1,v+1]); } });
  makeTile('spruce_log_side',logSide([62,42,22],[40,26,12]));
  makeTile('spruce_log_top',logTop([120,92,56],[98,74,42],[56,38,20]));
  makeTile('spruce_leaves',leavesFill(PAL.spruce));
  makeTile('spruce_planks',planksFill([112,82,48],[72,52,28]));
  makeTile('grass_taiga_top',(P,R)=>fillPal(P,R,PAL.taiga));
  makeTile('grass_taiga_side',(P,R)=>{ fillPal(P,R,PAL.dirt);
    for(let x=0;x<16;x++){ let d=3+((R()*2)|0); if(R()<0.25) d+=1+((R()*2)|0);
      for(let y=0;y<d;y++) P(x,y, y===d-1 ? mix3(pick(R,PAL.taiga),[60,90,50],0.4) : pick(R,PAL.taiga)); } });
  makeTile('cherry_log_side',logSide([62,38,46],[38,22,30]));
  makeTile('cherry_log_top',logTop([214,150,150],[188,120,124],[62,38,46]));
  makeTile('cherry_leaves',leavesFill([[238,162,202],[246,184,218],[224,140,188],[252,206,230],[212,128,176]]));
  makeTile('cherry_planks',planksFill([226,176,168],[170,116,112]));
  makeTile('birch_log_side',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,vary([218,216,206],R,12));
    for(let n=0;n<9;n++){ const y=(R()*16)|0, x=(R()*13)|0, w=2+((R()*3)|0); for(let k=0;k<w;k++) P(x+k,y,[40,40,36]); if(R()<0.5) P(x+1,(y+1)&15,[70,68,60]); } });
  makeTile('birch_log_top',logTop([206,188,136],[184,166,114],[220,218,208]));
  makeTile('birch_leaves',leavesFill([[112,150,68],[96,134,56],[126,166,82],[88,122,48]]));
  makeTile('birch_planks',planksFill([206,186,128],[150,132,84]));
  makeTile('pink_petals',(P,R)=>{ for(let i=0;i<256;i++) P(i&15,i>>4,[0,0,0],0);
    for(let n=0;n<7;n++){ const x=1+((R()*13)|0), y=1+((R()*13)|0); P(x,y,[248,186,216]); P(x+1,y,[236,160,200]); P(x,y+1,[236,160,200]); P(x+1,y+1,[250,214,120]); if(R()<0.6) P(x-1,y+1,[86,140,50]); } });
  const furnaceBase=(P,R)=>{ stoneFill(P,R); for(let i=0;i<16;i++){ P(i,0,[96,96,96]); P(i,15,[80,80,80]); P(0,i,[96,96,96]); P(15,i,[80,80,80]); } };
  makeTile('furnace_side',furnaceBase);
  makeTile('furnace_top',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const v=134+(R()-0.5)*14; P(x,y,[v,v,v]); } for(let i=0;i<16;i++){ P(i,0,[98,98,98]);P(i,15,[98,98,98]);P(0,i,[98,98,98]);P(15,i,[98,98,98]); } });
  const furnaceFront=(lit)=>(P,R)=>{ furnaceBase(P,R); for(let x=3;x<13;x++){ P(x,3,[70,70,70]); P(x,4,[150,150,150]); }
    for(let y=8;y<14;y++) for(let x=4;x<12;x++){ const edge=y===8||x===4||x===11; P(x,y, edge?[48,48,48]: (lit ? (y>10?[255,(160+R()*80)|0,40]:[(220+R()*35)|0,(100+R()*60)|0,20]) : [22,22,22])); } };
  makeTile('furnace_front',furnaceFront(false));
  makeTile('furnace_front_lit',furnaceFront(true));
  const chestBase=(P,R)=>{ planksFill([160,112,52],[104,70,30])(P,R); for(let i=0;i<16;i++){ P(i,0,[60,40,18]);P(i,15,[60,40,18]);P(0,i,[60,40,18]);P(15,i,[60,40,18]); } };
  makeTile('chest_top',chestBase);
  makeTile('chest_side',(P,R)=>{ chestBase(P,R); for(let i=1;i<15;i++){ P(i,5,[60,40,18]); } });
  makeTile('chest_front',(P,R)=>{ chestBase(P,R); for(let i=1;i<15;i++){ P(i,5,[60,40,18]); } for(let y=3;y<8;y++) for(let x=7;x<9;x++) P(x,y, y===3?[230,230,230]:[180,180,190]); P(7,7,[40,40,40]); });
  makeTile('item_apple',(P,R)=>{ for(let i=0;i<256;i++) P(i&15,i>>4,[0,0,0],0);
    for(let y=4;y<14;y++) for(let x=3;x<13;x++){ const dx=x-7.5, dy=y-8.8; if(dx*dx+dy*dy*1.1>24) continue; P(x,y, (dx<-1&&dy<-1)?[255,120,110]:(dx+dy>4?[150,10,20]:[214,30,36])); }
    P(8,2,[90,60,30]); P(8,3,[90,60,30]); P(9,2,[70,150,40]); P(10,1,[70,150,40]); P(6,6,[255,200,190]); });
  makeTile('item_gold_ingot',(P)=>{ for(let i=0;i<256;i++) P(i&15,i>>4,[0,0,0],0); for(let y=7;y<11;y++) for(let x=3+(10-y);x<14-(y-7);x++) P(x,y, y===7?[255,255,160]:(y===10?[200,140,20]:[250,220,60])); });
  makeTile('item_redstone',(P,R)=>{ for(let i=0;i<256;i++) P(i&15,i>>4,[0,0,0],0); for(let n=0;n<30;n++){ const x=3+((R()*10)|0), y=5+((R()*8)|0); P(x,y,pick(R,[[200,0,0],[255,40,40],[140,0,0]])); } });
  makeTile('item_bread',(P)=>{ for(let i=0;i<256;i++) P(i&15,i>>4,[0,0,0],0); for(let k=0;k<11;k++) for(let t=0;t<4;t++){ const x=2+k+t, y=12-k+t-3; P(x,y, t===0?[230,170,80]:(t===3?[140,90,30]:[196,130,50])); } for(let k=1;k<10;k+=3) P(3+k+1,12-k-2,[240,200,120]); });
  makeTile('bookshelf',(P,R)=>{ planksFill([164,132,80],[112,88,52])(P,R); const cols=[[150,30,30],[40,70,150],[40,120,50],[170,130,40],[110,50,120],[60,60,60],[150,90,40]];
    for(const [y0,y1] of [[2,6],[9,13]]){ for(let x=0;x<16;x++) P(x,y0-1,[86,62,34]); P(0,0,[86,62,34]); let x=1;
      while(x<15){ const w=1+((R()*2)|0), c=pick(R,cols), hgt=y0+((R()*2)|0); for(let k=0;k<w&&x<15;k++,x++) for(let y=hgt;y<=y1;y++) P(x,y, y===hgt?[c[0]+40,c[1]+40,c[2]+40]:c); x+= R()<0.2?1:0; }
      for(let x2=0;x2<16;x2++) P(x2,y1+1,[86,62,34]); } });
  makeTile('glowstone',(P,R)=>{ const pal=[[255,214,120],[232,176,86],[170,116,54],[255,244,190],[208,150,70]];
    for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,pick(R,pal)); for(let n=0;n<10;n++){ const x=(R()*15)|0,y=(R()*15)|0; P(x,y,[255,250,220]); P(x+1,y,[255,236,170]); } });
  makeTile('torch',(P,R)=>{ for(let y=0;y<16;y++) for(let x=0;x<16;x++) P(x,y,[0,0,0],0);
    for(let y=8;y<16;y++){ P(7,y,[132,98,56]); P(8,y,[100,74,42]); }
    P(7,6,[255,240,140]); P(8,6,[255,220,90]); P(7,7,[255,200,60]); P(8,7,[255,170,40]); P(7,5,[255,255,220],180); P(8,5,[255,240,150],140); });
  // destroy stages 0..9
  { const cr=mulberry32(1234); const order=[]; const seen=new Set();
    const walkers=[[7,7],[8,8],[7,8]]; while(order.length<120){ const w=walkers[(cr()*walkers.length)|0];
      const d=(cr()*8)|0; w[0]=clamp(w[0]+[1,-1,0,0,1,-1,1,-1][d],0,15); w[1]=clamp(w[1]+[0,0,1,-1,1,-1,-1,1][d],0,15);
      const k=w[0]+w[1]*16; if(!seen.has(k)){seen.add(k);order.push(k);} if(cr()<0.06 && walkers.length<7) walkers.push([w[0],w[1]]); }
    for(let s=0;s<10;s++) makeTile('destroy_'+s,(P)=>{ for(let i=0;i<256;i++) P(i&15,i>>4,[0,0,0],0); const n=Math.floor(order.length*(s+1)/10);
      for(let i=0;i<n;i++){ const k=order[i]; P(k&15,k>>4,[20,20,20],200); } }); }
  // item icons
  const T=(P)=>{ for(let i=0;i<256;i++) P(i&15,i>>4,[0,0,0],0); };
  const stickPx=(P,from,to)=>{ for(let k=from;k<=to;k++){ P(k,15-k,[104,78,44]); P(k+1,15-k,[150,116,66]); } };
  makeTile('item_stick',(P)=>{ T(P); for(let k=0;k<11;k++){ const x=2+k, y=13-k; P(x,y,[150,112,52]); P(x+1,y,[84,62,28]); P(x+2,y,[42,30,12]); } P(2,14,[42,30,12]); P(3,14,[42,30,12]); P(13,2,[42,30,12]); P(14,2,[42,30,12]); });
  makeTile('item_coal',(P,R)=>{ T(P); for(let y=4;y<13;y++) for(let x=3;x<13;x++){ if((x-8)*(x-8)+(y-8)*(y-8)*1.4>26) continue; const v=30+R()*40; P(x,y,[v,v,v]); } P(6,6,[110,110,110]); P(7,6,[90,90,90]); });
  makeTile('item_diamond',(P)=>{ T(P); const rows=[[5,10],[4,11],[3,12],[4,11],[5,10],[6,9],[7,8]]; rows.forEach(([a,b],i)=>{ for(let x=a;x<=b;x++) P(x,4+i, x<a+2?[200,255,255]:(x>b-2?[30,170,180]:[96,232,240])); }); });
  makeTile('item_iron_ingot',(P)=>{ T(P); for(let y=7;y<11;y++) for(let x=3+(10-y);x<14-(y-7);x++) P(x,y, y===7?[240,240,240]:(y===10?[140,140,140]:[200,200,200])); });
  // Tool sprites: o outline, H/d handle light/dark, M/m/D head light/mid/dark
  const TOOL_ART = {
    pickaxe:['................','.....oooooo.....','....oMMMMMMoo...','.....ooommmMMo..','........ooHmmMo.','.........HdoDmo.','........Hdo.oMMo','.......Hdo..oDmo','......Hdo...oDmo','.....Hdo....oDmo','....Hdo......oDo','...Hdo.......oo.','..Hdo...........','.Hdo............','Hdo.............','oo..............'],
    axe:    ['................','.........ooo....','........oMMMo...','.......oMmmmMo..','.......oMmmmDo..','........oHmDDo..','........HdooDo..','.......Hdo.oo...','......Hdo.......','.....Hdo........','....Hdo.........','...Hdo..........','..Hdo...........','.Hdo............','Hdo.............','oo..............'],
    shovel: ['................','..........ooo...','.........oMMMo..','........oMmmmDo.','........oMmmmDo.','.........omDDo..','........Hdooo...','.......Hdo......','......Hdo.......','.....Hdo........','....Hdo.........','...Hdo..........','..ooo...........','.oHdo...........','.ooo............','................'],
    sword:  ['.............ooo','............oMMo','...........oMmDo','..........oMmDo.','.........oMmDo..','........oMmDo...','.......oMmDo....','......oMmDo.....','.oo..oMmDo......','.oHooMmDo.......','..oHMmDo........','...oHHo.........','..oHdoHo........','.oHdo.oo........','oHdo............','ooo.............'],
    hoe:    ['................','........oooo....','.......oMMMMoo..','........oooMmDo.','..........oHDDo.','.........Hdooo..','........Hdo.....','.......Hdo......','......Hdo.......','.....Hdo........','....Hdo.........','...Hdo..........','..Hdo...........','.Hdo............','Hdo.............','oo..............'],
  };
  const HANDLE = { H:[150,112,52], d:[84,62,28], o:[42,30,12] };
  const HEADS = {
    wooden: { M:[196,160,104], m:[152,118,66], D:[104,78,40], o:[58,42,18] },
    stone:  { M:[176,176,176], m:[132,132,132], D:[90,90,90], o:[46,46,46] },
    iron:   { M:[246,246,246], m:[212,212,212], D:[150,150,150], o:[66,66,66] },
    golden:{ M:[255,246,161], m:[241,194,49], D:[161,108,25], o:[73,49,15] },
    diamond:{ M:[170,255,246], m:[52,232,204], D:[20,150,138], o:[12,60,52] },
  };
  for(const m in HEADS) for(const k in TOOL_ART){
    makeTile('item_'+m+'_'+k,(P)=>{ T(P); const art=TOOL_ART[k], hc=HEADS[m];
      // head outline pixels touching head colours use the material outline, the rest the handle outline
      for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const ch=art[y][x]; if(!ch||ch==='.') continue;
        let col;
        if(ch==='H'||ch==='d') col=HANDLE[ch];
        else if(ch==='o'){ let nearHead=false; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const c2=(art[y+dy]||'')[x+dx]; if(c2==='M'||c2==='m'||c2==='D') nearHead=true; } col = nearHead? hc.o : HANDLE.o; }
        else col=hc[ch];
        P(x,y,col); } });
  }
}
