"use strict";

/* =========================================================================
   44. CAVES & CLIFFS / BUILDERS' UPDATE — 16-bit block ids (512+), procedural
       tiles for every new block and item, recipes, creative tabs, the
       spyglass and clock, and daylight burning that does not depend on the
       renderer. Terrain for these blocks lives in generator 4 (js/worldgen.js).
   ========================================================================= */
function xTile(rec){
 const [k,a,b,c,d,e]=rec,C=(col,v)=>[col[0]+v,col[1]+v,col[2]+v],clear=P=>{for(let i=0;i<256;i++)P(i&15,i>>4,[0,0,0],0);};
 switch(k){
  case 'fn':return a;   // a hand-written (P,R) tile painter
  case 'sore':return oreFill(a,b,c,d);   // ore on plain stone: [cluster, highlight, shadow, clusters]
  case 'speck':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(a,R,b||16));if(c)for(let n=0;n<22;n++)P((R()*16)|0,(R()*16)|0,vary(pick(R,c),R,10));};
  case 'stone':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(a,R,18));
   for(let n=0;n<16;n++){let x=(R()*16)|0,y=(R()*16)|0;const dark=R()<.55,len=2+((R()*3)|0);for(let j=0;j<len;j++){P((x+j)&15,y,vary(C(a,dark?-20:18),R,6));if(R()<.3)y=(y+1)&15;}}};
  case 'polish':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,x===0||y===0?C(a,16):x===15||y===15?C(a,-24):vary(a,R,7));};
  case 'deep':return (P,R)=>{for(let y=0;y<16;y++){const row=(R()-.5)*14;for(let x=0;x<16;x++)P(x,y,vary(C(a,row+((x+y*3)%11===0?-14:0)),R,8));}};
  case 'bricks':return (P,R)=>{const h=b&&c===2?4:8,w=h*2;
   for(let y=0;y<16;y++){const row=Math.floor(y/h),shift=(row%2)*(w/2);for(let x=0;x<16;x++){const mortar=y%h===h-1||(x+shift)%w===w-1;P(x,y,mortar?vary(b,R,8):vary(C(a,(y%h===0?10:0)),R,12));}}
   if(d){let x=3+((R()*4)|0),y=2;while(y<15){P(x,y,C(b,-10));y++;x+=R()<.5?1:-1;x=clamp(x,0,15);}}
   if(e)for(let n=0;n<26;n++)P((R()*16)|0,(R()*16)|0,vary([70,110,40],R,24));};
  case 'tiles':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const lx=x&7,ly=y&7;P(x,y,lx===7||ly===7?C(a,-26):lx===0||ly===0?C(a,14):vary(a,R,8));}};
  case 'chisel':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const m=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));P(x,y,m>7?C(a,-26):m>6?C(a,14):(Math.floor(m)%3===0?C(a,-18):vary(a,R,8)));}};
  case 'pillar':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,x===0||x===15?C(a,-26):x===1||(x%5===3)?C(a,-10):vary(a,R,7));};
  case 'ptop':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const m=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));P(x,y,m>7?C(a,-26):Math.floor(m)%2?C(a,-8):vary(a,R,8));}};
  case 'cobble':return (P,R)=>{const S=[];for(let i=0;i<12;i++)S.push([R()*16,R()*16,(R()-.5)*40]);
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){let d1=1e9,d2=1e9,bi=0;for(let i=0;i<S.length;i++){let dx=Math.abs(x+.5-S[i][0]),dy=Math.abs(y+.5-S[i][1]);dx=Math.min(dx,16-dx);dy=Math.min(dy,16-dy);const dd=Math.hypot(dx,dy);if(dd<d1){d2=d1;d1=dd;bi=i;}else if(dd<d2)d2=dd;}
    P(x,y,d2-d1<1.1?C(a,-46):vary(C(a,S[bi][2]),R,12));}
   if(b)for(let n=0;n<30;n++){const x=(R()*16)|0,y=(R()*16)|0;P(x,y,vary([74,112,42],R,20));if(R()<.5)P((x+1)&15,y,vary([60,96,34],R,20));}};
  case 'ore':return (P,R)=>{xTile(['deep',a])(P,R);for(let n=0;n<5;n++){const cx=1+((R()*13)|0),cy=1+((R()*13)|0);for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1],[2,1],[1,2]])if(R()<.85)P(cx+dx,cy+dy,vary(b,R,16));P(cx,cy,c);P(cx+1,cy+1,d);}};
  case 'planks':return planksFill(a,b);
  case 'logside':return logSide(a,b);
  case 'logtop':return logTop(a,b,c);
  case 'leaves':return leavesFill(a);
  case 'wool':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(C(a,((x+y)%4===0?-14:0)+((x*3+y)%7===0?-8:0)),R,8));};
  case 'concrete':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(a,R,5));};
  case 'terra':return (P,R)=>{const t=mix3(a,[152,94,67],.42);for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(t,R,9));};
  case 'sglass':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const edge=x===0||y===0||x===15||y===15;P(x,y,edge?C(a,-20):a,edge?255:(((x+y)%5===0||(x*7+y*3)%11===0)?255:0));}};
  case 'lamp':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const q=Math.min(Math.abs((x&7)-3.5),Math.abs((y&7)-3.5));P(x,y,x%8===0||y%8===0?C(a,-30):q<1.5?vary(b,R,10):vary(a,R,14));}};
  case 'mineral':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const edge=x===0||y===0||x===15||y===15;P(x,y,edge?C(a,-40):(x+y)%9===0||(x+y)%9===1?C(a,40):vary(a,R,10));}};
  case 'raw':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(a,R,30));for(let n=0;n<10;n++){const x=(R()*15)|0,y=(R()*15)|0;P(x,y,C(a,34));P(x+1,y+1,C(a,-34));}};
  case 'copper':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,R()<c?vary(b,R,24):vary(a,R,18));for(let i=0;i<16;i++){P(i,0,C(a,-30));P(0,i,C(a,-30));}};
  case 'moss':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(R()<.2?C(a,-22):R()<.15?C(a,22):a,R,12));};
  case 'amethyst':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const f=((x+y)>>2)+((x-y+16)>>2);P(x,y,vary(C(a,f%2?18:-10),R,12));}
   if(b)for(let n=0;n<5;n++){const x=2+((R()*12)|0),y=2+((R()*12)|0);P(x,y,[60,30,90]);P(x+1,y,[80,46,120]);}else for(let n=0;n<6;n++)P((R()*16)|0,(R()*16)|0,[230,200,255]);};
  case 'strata':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(C(a,y<3?14:y===3||y===12?-20:0),R,7));};
  case 'grassy':return (P,R)=>{fillPal(P,R,PAL.dirt);for(let x=0;x<16;x++){const dd=3+((R()*2)|0);for(let y=0;y<dd;y++)P(x,y,vary(a,R,18));}};
  case 'roots':return (P,R)=>{fillPal(P,R,PAL.dirt);for(let n=0;n<4;n++){let x=(R()*16)|0;for(let y=0;y<16;y++){P(x,y,[176,140,100]);if(R()<.35)x=(x+(R()<.5?1:15))&15;}}};
  case 'magma':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const crack=((x*5+y*3)%13<2)||((x+y*7)%17<2);P(x,y,crack?[255,(150+R()*80)|0,40]:vary([110,40,20],R,24));}};
  case 'crying':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(R()<.5?[20,10,34]:[44,20,74],R,12));for(let n=0;n<9;n++){const x=(R()*16)|0,y=(R()*14)|0;P(x,y,[170,60,255]);P(x,y+1,[120,30,220]);}};
  case 'honey':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const hx=(x+(((y>>2)&1)*2))%4;P(x,y,(y&3)===3||hx===3?[178,110,24]:vary([232,166,44],R,14));}};
  case 'slime':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const m=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));P(x,y,m>7?[80,150,60]:m<4?vary([110,190,90],R,10):vary([130,210,110],R,12));}};
  case 'sponge':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([196,190,72],R,20));for(let n=0;n<14;n++)P((R()*16)|0,(R()*16)|0,[140,128,40]);};
  case 'kelp':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(x%4===0?[40,48,30]:[64,74,46],R,12));};
  case 'target':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=Math.hypot(x-7.5,y-7.5);P(x,y,a?vary([214,194,160],R,10):Math.floor(r/2)%2?vary([226,214,196],R,8):vary([214,40,40],R,10));}};
  case 'jukebox':return (P,R)=>{planksFill([116,76,52],[80,50,32])(P,R);for(let i=0;i<16;i++){P(i,0,[60,40,26]);P(i,15,[60,40,26]);P(0,i,[60,40,26]);P(15,i,[60,40,26]);}if(a)for(let y=5;y<11;y++)for(let x=3;x<13;x++)P(x,y,y===7?[20,20,20]:[48,36,30]);else for(let y=4;y<12;y++)for(let x=4;x<12;x++)if((x+y)%3===0)P(x,y,[50,32,20]);};
  case 'barrel':return (P,R)=>{if(a){planksFill([150,110,62],[100,70,36])(P,R);for(let i=0;i<16;i++){P(i,0,[60,48,40]);P(i,15,[60,48,40]);P(0,i,[60,48,40]);P(15,i,[60,48,40]);}for(let x=4;x<12;x++)P(x,7,[60,40,24]);}
   else{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y===2||y===13?[70,70,74]:vary(x%4===0?[106,76,42]:[140,104,58],R,10));}};
  case 'gourd':return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const rib=x%4===0;P(x,y,b?vary((x>>1)%2?[60,110,26]:a,R,10):vary(rib?C(a,-34):a,R,10));}};
  case 'face':return (P,R)=>{xTile(['gourd',a])(P,R);const hole=b?[255,(200+R()*40)|0,60]:[40,22,6];for(const [x,y] of [[4,5],[5,5],[4,6],[10,5],[11,5],[11,6],[7,8],[8,8]])P(x,y,hole);for(let x=3;x<13;x++)P(x,11,hole);for(const x of [4,7,10])P(x,12,hole);};
  case 'grave':return (P,R)=>{   // weathered headstone: 0 side, 1 engraved front, 2 top
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x===0||x===15||y===15;P(x,y,vary(e?[96,98,100]:[134,136,138],R,10));}
   for(let n=0;n<10;n++){const x=(R()*16)|0,y=8+((R()*8)|0);P(x,y,vary([92,118,70],R,16));}   // moss creeping up from the ground
   if(a===1){const ink=[58,60,64];for(let y=3;y<12;y++)P(7,y,ink),P(8,y,ink);for(let x=4;x<12;x++)P(x,5,ink),P(x,6,ink);for(let x=4;x<12;x++)P(x,13,[110,112,114]);}
   if(a===2)for(let x=0;x<16;x++)P(x,0,[150,152,154]);};
  case 'lichen':return (P,R)=>{clear(P);for(let n=0;n<40;n++){const x=(R()*16)|0,y=(R()*16)|0;P(x,y,R()<.3?[200,255,210]:vary([96,160,120],R,30));}};
  case 'flower':return (P,R)=>{clear(P);for(let y=8;y<16;y++)P(8,y,[66,130,36]);P(7,12,[80,150,40]);P(6,11,[80,150,40]);P(9,13,[80,150,40]);P(10,12,[80,150,40]);
   for(let y=3;y<9;y++)for(let x=5;x<12;x++){const r=Math.hypot(x-8,y-5.5);if(r<3.2)P(x,y,r<1.2?b:vary(a,R,22));}};
  case 'cross':return (P,R)=>{clear(P);const n=a;
   if(n==='pointed_dripstone'){for(let y=0;y<16;y++){const w=Math.max(0,Math.floor((16-y)/4));for(let x=8-w;x<=7+w;x++)P(x,15-y,vary([134,107,92],R,16));}}
   else if(n==='amethyst_cluster'){for(const [x0,h] of [[4,8],[7,13],[10,10],[12,6]])for(let y=0;y<h;y++){P(x0,15-y,vary([170,120,220],R,20));P(x0+1,15-y,vary([200,160,250],R,20));}}
   else if(n==='cave_vines'||n==='hanging_roots'){const col=n==='cave_vines'?[70,110,40]:[150,110,80];for(const x0 of [5,10]){let x=x0;for(let y=0;y<16;y++){P(x,y,vary(col,R,18));if(R()<.25)x+=R()<.5?1:-1;}}if(n==='cave_vines')for(const [x,y] of [[4,6],[11,9],[5,13],[10,3]]){P(x,y,[255,190,60]);P(x+1,y,[255,150,40]);}}
   else if(n==='fern'){for(let k=0;k<5;k++){const x0=3+k*2;for(let y=4+((R()*4)|0);y<16;y++)P(x0+(y<9?(k<2?-1:k>2?1:0):0),y,vary([80,140,50],R,24));}}
   else{const pink=n==='flowering_azalea';for(let y=3;y<13;y++)for(let x=2;x<14;x++)if(Math.hypot(x-7.5,(y-8)*1.3)<6)P(x,y,pink&&R()<.18?[220,120,220]:vary([96,124,48],R,22));for(let y=13;y<16;y++)P(8,y,[100,74,44]);}};
 }
 return (P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[255,0,255]);};
}
function itemArt(name,draw){makeTile('item_'+name,(P,R)=>{for(let i=0;i<256;i++)P(i&15,i>>4,[0,0,0],0);draw(P,R);});}
function blob(P,R,col,cx,cy,rx,ry,v=20){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=((x-cx)/rx)**2+((y-cy)/ry)**2;if(d<1)P(x,y,vary(d>.6?[col[0]*.7,col[1]*.7,col[2]*.7]:col,R,v));}}
function buildCavesCliffsTextures(){
 for(const name in EXT_TEX)makeTile(name,xTile(EXT_TEX[name]));
 for(const [c,col] of DYES)itemArt(c+'_dye',(P,R)=>{blob(P,R,col,8,9,5,5,16);P(6,6,[255,255,255]);});
 itemArt('clay_ball',(P,R)=>blob(P,R,[160,166,179],8,9,4.5,4,14));
 itemArt('nether_brick',(P,R)=>{for(let y=6;y<11;y++)for(let x=2;x<14;x++)P(x,y,vary(y===6?[90,40,46]:[54,26,30],R,10));});
 itemArt('prismarine_shard',(P,R)=>{for(let y=3;y<14;y++){const w=Math.max(1,4-Math.abs(y-8)/2);for(let x=8-w;x<8+w;x++)P(Math.round(x+(y-8)*.3),y,vary([110,180,170],R,24));}});
 itemArt('prismarine_crystals',(P,R)=>{for(const [x,y] of [[5,5],[10,6],[7,10],[11,11],[4,11]]){P(x,y,[220,250,240]);P(x+1,y,[170,220,210]);P(x,y+1,[150,200,190]);P(x+1,y+1,[120,180,170]);}});
 itemArt('amethyst_shard',(P,R)=>{for(let y=2;y<15;y++){const w=y<8?(y-1)/2:(15-y)/2;for(let x=8-w;x<=8+w;x++)P(Math.round(x),y,vary(x<8?[200,160,250]:[140,96,200],R,16));}});
 itemArt('melon_slice',(P,R)=>{for(let y=4;y<14;y++)for(let x=2;x<14;x++){const d=Math.hypot(x-8,y-14);if(d<10&&d>0&&y<14)P(x,y,d>8.6?[60,120,30]:d>7.6?[200,230,150]:((x+y)%5===0?[30,20,20]:vary([230,60,60],R,16)));}});
 itemArt('pumpkin_pie',(P,R)=>{for(let y=6;y<13;y++)for(let x=2;x<14;x++)P(x,y,y<8?vary([214,140,60],R,12):y>11?[150,100,50]:vary([230,170,90],R,12));});
 itemArt('golden_carrot',(P,R)=>{for(let k=0;k<10;k++)for(let t=-1;t<=1;t++)P(4+k+t,12-k,vary([250,210,60],R,20));P(13,2,[90,170,60]);P(14,3,[90,170,60]);P(12,2,[90,170,60]);});
 itemArt('cookie',(P,R)=>{blob(P,R,[200,140,70],8,8,6,6,14);for(const [x,y] of [[6,6],[10,7],[7,10],[9,11],[11,9]])P(x,y,[80,46,24]);});
 const bowl=(P,R,fill)=>{for(let y=8;y<14;y++){const w=7-(y-8);for(let x=8-w;x<8+w;x++)P(x,y,vary([130,94,52],R,12));}if(fill)for(let x=2;x<14;x++)P(x,8,vary(fill,R,14));};
 itemArt('bowl',(P,R)=>bowl(P,R,null));itemArt('mushroom_stew',(P,R)=>bowl(P,R,[200,150,110]));
 itemArt('spyglass',(P,R)=>{for(let k=0;k<11;k++){const x=3+k,y=12-k;P(x,y,k<4?[200,120,70]:[230,150,90]);P(x+1,y,k<4?[150,80,40]:[190,110,60]);P(x,y-1,k<4?[150,80,40]:[190,110,60]);}P(13,2,[170,220,255]);P(14,2,[120,170,220]);});
 itemArt('clock',(P,R)=>{blob(P,R,[240,200,60],8,8,6,6,10);blob(P,R,[90,120,200],8,6,3.6,2.6,6);blob(P,R,[30,30,40],8,10.5,3.6,2,6);P(8,8,[60,40,10]);});
 itemArt('glow_berries',(P,R)=>{for(const [x,y] of [[6,8],[9,10],[7,12],[10,6]]){P(x,y,[255,200,60]);P(x+1,y,[255,150,40]);P(x,y+1,[230,130,30]);P(x+1,y+1,[200,100,20]);}for(let y=2;y<7;y++)P(9,y,[80,130,40]);});
 itemArt('raw_iron',(P,R)=>blob(P,R,[200,170,140],8,9,5,4.5,30));itemArt('raw_gold',(P,R)=>blob(P,R,[240,190,50],8,9,5,4.5,30));
}

// Recipes, smelting and fuel for everything above.
{
 const ring=(out,inner,ring2,count=8)=>shaped(['RRR','RIR','RRR'],{R:[ring2],I:[inner]},out,count);
 const square=(out,input,count=4)=>shaped(['XX','XX'],{X:[input]},out,count);
 const nine=(block,item)=>{shaped(['XXX','XXX','XXX'],{X:[item]},block);shapeless([block],item,9);};
 square(B.polished_granite,B.granite);square(B.polished_diorite,B.diorite);square(B.polished_andesite,B.andesite);
 shapeless([B.diorite,B.nether_quartz],B.granite);shaped(['CQ','QC'],{C:[B.cobblestone],Q:[B.nether_quartz]},B.diorite,2);shapeless([B.diorite,B.cobblestone],B.andesite,2);
 square(B.polished_deepslate,B.cobbled_deepslate);square(B.deepslate_bricks,B.polished_deepslate);square(B.deepslate_tiles,B.deepslate_bricks);
 square(B.polished_blackstone,B.blackstone);square(B.polished_blackstone_bricks,B.polished_blackstone);square(B.polished_basalt,B.basalt);
 shapeless([B.cobblestone,B.vine],B.mossy_cobblestone);shapeless([B.cobblestone,B.moss_block],B.mossy_cobblestone);shapeless([B.stone_bricks,B.vine],B.mossy_stone_bricks);shapeless([B.stone_bricks,B.moss_block],B.mossy_stone_bricks);
 shaped(['S','S'],{S:[B.stone_slab]},B.chiseled_stone_bricks);
 square(B.cut_sandstone,B.sandstone);square(B.red_sandstone,B.red_sand,1);square(B.cut_red_sandstone,B.red_sandstone);
 square(B.quartz_block,B.nether_quartz,1);square(B.quartz_bricks,B.quartz_block);shaped(['Q','Q'],{Q:[B.quartz_block]},B.quartz_pillar,2);
 shapeless([B.nether_quartz,B.lapis],B.prismarine_shard,4);shapeless([B.prismarine_shard,B.glowstone_dust],B.prismarine_crystals,2);
 square(B.prismarine,B.prismarine_shard,1);nine(B.prismarine_bricks,B.prismarine_shard);RECIPES.pop();ring(B.dark_prismarine,B.black_dye,B.prismarine_shard,1);
 shaped(['SCS','CCC','SCS'],{S:[B.prismarine_shard],C:[B.prismarine_crystals]},B.sea_lantern);
 square(B.nether_bricks,B.nether_brick,1);shaped(['NW','WN'],{N:[B.nether_brick],W:[B.nether_wart]},B.red_nether_bricks);
 square(B.magma_block,B.magma_cream,1);square(B.end_stone_bricks,B.end_stone);shapeless([B.end_stone,B.amethyst_shard],B.purpur_block,2);shaped(['P','P'],{P:[B.purpur_block]},B.purpur_pillar,2);
 shapeless([B.mud,B.wheat],B.packed_mud);square(B.mud_bricks,B.packed_mud);
 nine(B.packed_ice,B.ice);RECIPES.pop();nine(B.blue_ice,B.packed_ice);RECIPES.pop();
 square(B.clay,B.clay_ball,1);shaped(['DG','GD'],{D:[B.dirt],G:[B.gravel]},B.coarse_dirt,4);shaped(['MM'],{M:[B.moss_block]},B.moss_carpet,3);
 for(const [block,item] of [[B.coal_block,B.coal],[B.iron_block,B.iron_ingot],[B.gold_block,B.gold_ingot],[B.diamond_block,B.diamond],[B.emerald_block,B.emerald],[B.lapis_block,B.lapis],[B.redstone_block,B.redstone],[B.raw_iron_block,B.raw_iron],[B.raw_copper_block,B.raw_copper],[B.raw_gold_block,B.raw_gold],[B.bone_block,B.bone_meal],[B.slime_block,B.slime_ball]])nine(block,item);
 nine(B.melon,B.melon_slice);RECIPES.pop();
 square(B.cut_copper,B.copper_block);shapeless([B.copper_block,B.water_bottle],B.exposed_copper);shapeless([B.exposed_copper,B.water_bottle],B.weathered_copper);shapeless([B.weathered_copper,B.water_bottle],B.oxidized_copper);
 square(B.amethyst_block,B.amethyst_shard,1);square(B.dripstone_block,B.pointed_dripstone,1);
 for(const [log,planks] of [[B.jungle_log,B.jungle_planks],[B.acacia_log,B.acacia_planks],[B.dark_oak_log,B.dark_oak_planks],[B.mangrove_log,B.mangrove_planks],[B.crimson_stem,B.crimson_planks],[B.warped_stem,B.warped_planks],[B.stripped_oak_log,B.planks],[B.stripped_spruce_log,B.spruce_planks],[B.stripped_birch_log,B.birch_planks]]){shapeless([log],planks,4);FUEL[log]=15;}
 for(const p of [B.jungle_planks,B.acacia_planks,B.dark_oak_planks,B.mangrove_planks,B.bamboo_planks,B.crimson_planks,B.warped_planks]){PLANKS.push(p);FUEL[p]=15;}
 // Slabs: three in a row make six; stairs: the usual staircase makes four; two slabs stack back into the block.
 for(const [slab,stairs,full] of SHAPE_FAMILIES){shaped(['XXX'],{X:[full]},slab,6);shaped(['X  ','XX ','XXX'],{X:[full]},stairs,4);RECIPES.unshift(RECIPES.pop(),RECIPES.pop());}  // ahead of the any-planks oak recipes
 shaped(['PSP','P P','PSP'],{P:PLANKS,S:[B.oak_slab,B.spruce_slab,B.birch_slab]},B.barrel);
 shaped(['PPP','PRP','PPP'],{P:PLANKS,R:[B.redstone]},B.note_block);shaped(['PPP','PDP','PPP'],{P:PLANKS,D:[B.diamond]},B.jukebox);
 shaped([' R ','RHR',' R '],{R:[B.redstone],H:[B.hay_bale]},B.target);
 shapeless([B.pumpkin],B.carved_pumpkin);shaped(['C','T'],{C:[B.carved_pumpkin],T:[B.torch]},B.jack_o_lantern);
 shapeless([B.pumpkin,B.sugar,B.egg],B.pumpkin_pie);shaped(['NNN','NCN','NNN'],{N:[B.gold_nugget],C:[B.carrot]},B.golden_carrot);
 shaped(['WSW'],{W:[B.wheat],S:[B.sugar]},B.cookie,8);shaped(['P P',' P '],{P:PLANKS},B.bowl,4);shapeless([B.red_mushroom,B.brown_mushroom,B.bowl],B.mushroom_stew);
 shaped([' A ',' C ',' C '],{A:[B.amethyst_shard],C:[B.copper_ingot]},B.spyglass);shaped([' G ','GRG',' G '],{G:[B.gold_ingot],R:[B.redstone]},B.clock);
 // Dyes from flowers and minerals, then mixing.
 for(const [src,dye,n] of [[B.dandelion,'yellow',1],[B.poppy,'red',1],[B.red_tulip,'red',1],[B.orange_tulip,'orange',1],[B.white_tulip,'light_gray',1],[B.pink_tulip,'pink',1],[B.pink_petals,'pink',1],[B.cornflower,'blue',1],[B.allium,'magenta',1],[B.azure_bluet,'light_gray',1],[B.oxeye_daisy,'light_gray',1],[B.blue_orchid,'light_blue',1],[B.lily_of_the_valley,'white',1],[B.bone_meal,'white',1],[B.lapis,'blue',1],[B.coal,'black',1],[B.brown_mushroom,'brown',1]])shapeless([src],B[dye+'_dye'],n);
 for(const [a,b,out] of [['red','white','pink'],['red','yellow','orange'],['blue','white','light_blue'],['green','white','lime'],['blue','green','cyan'],['red','blue','purple'],['purple','pink','magenta'],['black','white','gray'],['gray','white','light_gray']])shapeless([B[a+'_dye'],B[b+'_dye']],B[out+'_dye'],2);
 SMELT[B.cactus]=B.green_dye;
 for(const [c] of DYES){const dye=B[c+'_dye'];
  if(c!=='white')shapeless([dye,B.wool],B[c+'_wool']);
  shapeless([dye,B.sand,B.sand,B.sand,B.sand,B.gravel,B.gravel,B.gravel,B.gravel],B[c+'_concrete'],8);
  ring(B[c+'_stained_glass'],dye,B.glass);ring(B[c+'_terracotta']||B[c==='red'?'red_terracotta':c==='orange'?'orange_terracotta':'yellow_terracotta'],dye,B.terracotta);}
 Object.assign(SMELT,{[B.cobbled_deepslate]:B.deepslate,[B.stone]:B.smooth_stone,[B.stone_bricks]:B.cracked_stone_bricks,[B.deepslate_bricks]:B.cracked_deepslate_bricks,[B.nether_bricks]:B.cracked_nether_bricks,[B.sandstone]:B.smooth_sandstone,[B.red_sandstone]:B.smooth_red_sandstone,[B.quartz_block]:B.smooth_quartz,[B.basalt]:B.smooth_basalt,
  [B.clay_ball]:B.brick,[B.clay]:B.terracotta,[B.netherrack]:B.nether_brick,[B.raw_iron]:B.iron_ingot,[B.raw_gold]:B.gold_ingot,[B.deepslate_iron_ore]:B.raw_iron,[B.deepslate_gold_ore]:B.raw_gold,[B.deepslate_copper_ore]:B.copper_ingot,
  [B.jungle_log]:B.coal,[B.acacia_log]:B.coal,[B.dark_oak_log]:B.coal,[B.mangrove_log]:B.coal});
 Object.assign(SMELT_XP,{[B.raw_iron]:.7,[B.raw_gold]:1,[B.deepslate_iron_ore]:.7,[B.deepslate_gold_ore]:1});
 Object.assign(FUEL,{[B.coal_block]:800,[B.dried_kelp_block]:200,[B.barrel]:15,[B.bowl]:5,[B.note_block]:15,[B.jukebox]:15});
}
// Creative inventory: builders get everything, grouped by material.
{
 const ext=[];for(let id=EXT_BLOCK_BASE;id<BLOCK_COUNT;id++){const b=BLOCKS[id];if(b&&!b.noItem&&b.model!=='slab_top'&&(b.facing===undefined||b.base===id))ext.push(id);}
 const natural=new Set(['deepslate','tuff','calcite','smooth_basalt','basalt','blackstone','gilded_blackstone','dripstone_block','amethyst_block','budding_amethyst','red_sand','clay','coarse_dirt','rooted_dirt','podzol','moss_block','packed_ice','blue_ice','magma_block','crying_obsidian','pumpkin','melon','azalea_leaves','flowering_azalea_leaves','mangrove_leaves','dark_oak_log','mangrove_log','crimson_stem','warped_stem','moss_carpet','glow_lichen','raw_iron_block','raw_copper_block','raw_gold_block']);
 for(const id of ext){const b=BLOCKS[id];(natural.has(b.name)||b.plant||b.name.endsWith('_ore')?CREATIVE_TABS[1]:b.container||['note_block','jukebox','target'].includes(b.name)?CREATIVE_TABS[2]:CREATIVE_TABS[0]).items.push(id);}
 CREATIVE_TABS[3].items.push(...Array.from({length:32},(_,i)=>420+i).filter(id=>ITEMS[id]));
}
// Daylight burning: zombies and skeletons catch fire under open sky once the sun is
// up, keep smouldering briefly in shade, and stop in water or rain. Uses the clock,
// not the renderer, so it works for every hostile the host simulates.
function isNightTime(){return (world.dimension||'overworld')==='overworld'&&Math.sin(dayTime*Math.PI*2)<-.02;}
function sunIsUp(){return (world.dimension||'overworld')==='overworld'&&Math.sin(dayTime*Math.PI*2)>.06;}
function tickDaylightBurn(e,d,dt){
 if(!d.burns||e.dead)return;const p=e.pos;
 e.sunT=(e.sunT||0)-dt;if(e.sunT<=0){e.sunT=.5;const wet=y=>{const b=BLOCKS[world.getBlock(Math.floor(p.x),Math.floor(y),Math.floor(p.z))];return b?.fluid==='water'||!!b?.aquatic;},fluid=wet(p.y+.4)||wet(p.y+d.h*.6)?'water':null;
  e.inSun=sunIsUp()&&weather.type==='clear'&&fluid!=='water'&&skyVisible(p.x,p.y+d.h,p.z);if(e.inSun)e.onFire=Math.max(e.onFire||0,3);if(fluid==='water')e.onFire=0;}
 if(!(e.onFire>0))return;e.onFire-=dt;e.burn=(e.burn||0)+dt;
 if(e.burn>=.75){e.burn=0;hurtMob(e,2);}
 if(Math.random()<dt*14)emitParticle(p.x+(Math.random()-.5)*.6,p.y+Math.random()*d.h,p.z+(Math.random()-.5)*.6,0,1.5,0,TEX.torch);
}
// Spyglass: hold right mouse to zoom. Clock: use to read the time of day.
function spyglassFactor(){return mouse.right&&gameState==='playing'&&inv.heldId()===B.spyglass?.18:1;}
function caveItemInteract(){
 const id=inv.heldId();
 if(id===B.clock){const t=(dayTime*24+6)%24,h=Math.floor(t),m=Math.floor((t-h)*60);toast(`Day ${dayCount+1} · ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}${(world.dimension||'overworld')!=='overworld'?' (the clock spins wildly here)':''}`);return true;}
 if(id===B.spyglass)return true;
 if(target&&ITEMS[id]?.tool==='axe'&&!player.sneaking){const strip={[B.log]:B.stripped_oak_log,[B.spruce_log]:B.stripped_spruce_log,[B.birch_log]:B.stripped_birch_log}[target.id];
  if(strip){world.setBlock(target.x,target.y,target.z,strip);wearHeld();sfx.blockPlace(strip);return true;}}
 return false;
}
/* =========================================================================
   45. SHADER PACK — optional (pause-menu slider or Options → Shaders).
       Fancy and Ultra are one pipeline; Fancy is the performant tier (see
       SP_TIER: smaller shadow map, sky-only water reflections, no refraction
       pass, SSAO or volumetric light, block clouds, slower sky refresh).
       Ultra adds ray-marched volumetric clouds (CLOUD_GLSL, spCloudPass).
       The pipeline is physically based: linear HDR lighting, a Rayleigh +
       Mie + ozone scattering sky (sky-view LUT) that also drives sun colour,
       ambient light and aerial perspective; soft PCF sun shadows; refractive
       water with depth absorption, shore foam, world reflections and glints;
       then SSAO, shadow-mapped volumetric light, bloom, auto exposure and ACES.
       Off keeps the original renderer untouched.
   ========================================================================= */
const shaderPack={shadowRT:null,shadowCam:null,depthMat:null,reflRT:null,reflCam:null,mode:null,ultra:null};
const shadersOn=()=>CONFIG.shaders==='fancy'||CONFIG.shaders==='ultra';
// Scene-depth readers drawn in the late pass (nuclear clouds): SP_LATE holds their meshes, SP_SOFT is
// their uSoft uniform, 1 only while the late pass draws them (when the scene depth is a separate texture).
const SP_LATE=[],SP_SOFT={value:0};
// Fancy and Ultra share one pipeline (same sky, light, water and grade); Fancy is the
// cheaper tier: 1024² shadows with fewer taps, sky-only water reflections, no refraction
// pass, SSAO or volumetric light, slower sky/ambient refresh and the block clouds.
const SP_TIER={fancy:{shadow:1024,refl:false,split:false,ssao:0,vol:0,lutEvery:6,ambEvery:12,clouds:false},
 ultra:{shadow:2048,refl:true,split:true,ssao:.85,vol:1,lutEvery:3,ambEvery:6,clouds:true}};
const spTier=()=>SP_TIER[CONFIG.shaders]||SP_TIER.ultra;
function buildWaveMap(){
 const d=new Uint8Array(16*64*4),flag=(name,ch)=>{const t=TEX[name];if(t!==undefined)d[t*4+ch]=255;};
 for(const b of BLOCKS){if(!b||!b.tex)continue;const name=b.tex.all||b.tex.side;
  if(b.plant&&!b.hanging&&!b.placeAny&&!b.crop)flag(name,0);
  else if(b.cutout&&b.tool==='hoe'||b.name==='vine'||b.name==='cave_vines'||b.name==='hanging_roots')flag(name,1);}
 for(const id of [...LEAVES,B.dark_leaves,B.jungle_leaves,B.acacia_leaves])if(BLOCKS[id])flag(BLOCKS[id].tex.all,1);
 const t=new THREE.DataTexture(d,16,64,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;U.uWaveMap.value=t;
}
function applyShaderMode(){
 const mode=shadersOn()?CONFIG.shaders:'off';if(mode===shaderPack.mode)return;shaderPack.mode=mode;
 for(const [m,extra] of [[MAT_SOLID,{}],[MAT_CUT,{WAVE:''}],[MAT_WATER,{}]]){const d={};
  if(mode!=='off'){d.SHADERS='';Object.assign(d,extra);d.SHADOWS='';d.ULTRA='';if(mode==='ultra')d.REFLECT='';else d.LITE='';}m.defines=d;m.needsUpdate=true;}
 const vc=mode==='ultra',dm=sky.dome.material;dm.defines=mode==='off'?{}:vc?{ULTRA:'',VCLOUDS:''}:{ULTRA:''};dm.needsUpdate=true;
 // with volumetric clouds the dome is drawn after the stars and moon and lets them through by
 // its alpha (dst*T), so clouds hide stars; it then needs the depth test to stay behind terrain
 dm.transparent=vc;dm.depthTest=vc;dm.blending=vc?THREE.CustomBlending:THREE.NormalBlending;dm.blendSrc=THREE.OneFactor;dm.blendDst=THREE.SrcAlphaFactor;dm.blendEquation=THREE.AddEquation;
 sky.dome.renderOrder=vc?-9:-10;sky.moon.renderOrder=vc?-9.8:-9;sky.stars.renderOrder=-9.5;
 sky.clouds[0].material.defines=mode==='off'?{}:{ULTRA:''};sky.clouds[0].material.needsUpdate=true;
 MAT_WATER.depthWrite=false;
 if(shaderPack.reflRT){shaderPack.reflRT.dispose();shaderPack.reflRT=null;}
 if(shaderPack.shadowRT){shaderPack.shadowRT.dispose();shaderPack.shadowRT=null;}
 if(mode==='off'){spUltraDispose();U.uShadowAmt.value=0;}
 U.uReflY.value=-1e9;if(shaderPack.ultra)shaderPack.ultra.lutDirty=true;
}
const _spBlack=new THREE.Color(0,0,0),_spV=new THREE.Vector3(),_spV2=new THREE.Vector3(),_spDir=new THREE.Vector3(),_spCol=new THREE.Color();
function spUniforms(){
 U.uUnderwater.value=player.eyeInWater?1:0;
 const over=(world.dimension||'overworld')==='overworld',a=dayTime*Math.PI*2,sunY=Math.sin(a),wet=weather.strength||0;
 const sun=_spDir.set(Math.cos(a),sunY,0.18).normalize();
 U.uSkyTop.value.copy(sky.domeU.uTop.value);U.uSkyHor.value.copy(sky.domeU.uHor.value);
 if(!over){U.uSunCol.value.setRGB(0,0,0);U.uSkyCol.value.copy(U.uSkyTint.value).multiplyScalar(U.uSky.value*1.15);U.uShadowAmt.value=0;U.uDay.value=0;return {sun,vis:0,day:0};}
 const day=THREE.MathUtils.smoothstep(sunY,-0.12,0.18);U.uDay.value=day;
 if(sunY>-0.04){U.uSunDir.value.copy(sun);U.uSunCol.value.setRGB(1,.56,.3).lerp(_spCol.setRGB(1,.92,.8),THREE.MathUtils.smoothstep(sunY,.04,.45)).multiplyScalar(.9*THREE.MathUtils.smoothstep(sunY,-.04,.12)*(1-wet*.85));}
 else{U.uSunDir.value.copy(sun).negate();U.uSunCol.value.setRGB(.09,.12,.22).multiplyScalar(THREE.MathUtils.smoothstep(-sunY,.04,.2)*(1-wet*.8));}
 _spCol.copy(sky.domeU.uHor.value).lerp(sky.domeU.uTop.value,.55);U.uSkyCol.value.setRGB(1,1,1).lerp(_spCol,.7).multiplyScalar(U.uSky.value*.55);
 U.uShadowAmt.value=shadersOn()?THREE.MathUtils.smoothstep(Math.abs(U.uSunDir.value.y),.005,.05)*(1-wet*.85):0;
 return {sun,vis:THREE.MathUtils.smoothstep(sunY,-.06,.06)*(1-wet)*(player.eyeInWater?.25:1),day};
}
function spShadowPass(){
 if(!(U.uShadowAmt.value>0))return;
 const res=spTier().shadow;if(!shaderPack.shadowRT){shaderPack.shadowRT=new THREE.WebGLRenderTarget(res,res,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  shaderPack.shadowCam=new THREE.OrthographicCamera(-80,80,80,-80,1,500);shaderPack.shadowCam.layers.set(1);
  // Simple natural shadows: leaves (and vines) cast one solid shadow per block instead of a
  // speckle of every gap in the texture; grass, flowers and other small plants cast none.
  // Everything else (glass, torches, fences...) keeps its cut-out shape. Uses the sway map
  // from buildWaveMap (r = rooted plant, g = leaves/vines) to tell them apart.
  shaderPack.depthMat=new THREE.ShaderMaterial({uniforms:{uMap:U.uMap,uWaveMap:U.uWaveMap},
   vertexShader:`varying vec2 vUv,vZW; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); vZW=gl_Position.zw; }`,
   fragmentShader:`#include <packing>
    uniform sampler2D uMap,uWaveMap; varying vec2 vUv,vZW;
    void main(){ vec4 f=texture2D(uWaveMap,(floor(vUv*vec2(16.0,64.0))+0.5)/vec2(16.0,64.0));
     if(f.r>0.5) discard;
     if(f.g<0.5&&texture2D(uMap,vUv).a<0.5) discard;
     gl_FragColor=packDepthToRGBA(0.5*vZW.x/vZW.y+0.5); }`});}
 const cam=shaderPack.shadowCam,c=camera.position,L=U.uSunDir.value;
 cam.up.set(0,1,0);if(Math.abs(L.y)>.98)cam.up.set(0,0,1);
 cam.position.copy(c).addScaledVector(L,220);cam.lookAt(c);cam.updateMatrixWorld();
 // snap to whole shadow texels so edges don't shimmer as the player moves
 const p=_spV.copy(c).applyMatrix4(cam.matrixWorldInverse),texel=160/res,dx=p.x-Math.round(p.x/texel)*texel,dy=p.y-Math.round(p.y/texel)*texel;
 _spV2.setFromMatrixColumn(cam.matrixWorld,0);cam.position.addScaledVector(_spV2,dx);_spV2.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(_spV2,dy);cam.updateMatrixWorld();
 U.uShadowVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 const bg=scene.background;scene.background=null;scene.overrideMaterial=shaderPack.depthMat;
 renderer.setClearColor(0xffffff,1);renderer.setRenderTarget(shaderPack.shadowRT);renderer.clear();renderer.render(scene,cam);
 scene.overrideMaterial=null;scene.background=bg;renderer.setRenderTarget(null);U.uShadowMap.value=shaderPack.shadowRT.texture;
}
function spReflectionPass(){
 const y=SEA+.875;U.uReflY.value=-1e9;
 if(!shadersOn()||!spTier().refl||(world.dimension||'overworld')!=='overworld'||camera.position.y<y+.05||gameState==='title')return;
 const size=renderer.getDrawingBufferSize(_spV2.set(0,0,0)),w=Math.max(2,size.x>>1),h=Math.max(2,size.y>>1);
 if(!shaderPack.reflRT||shaderPack.reflRT.width!==w||shaderPack.reflRT.height!==h){if(shaderPack.reflRT)shaderPack.reflRT.dispose();shaderPack.reflRT=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,type:spHalf()?THREE.HalfFloatType:THREE.UnsignedByteType});}
 const rc=shaderPack.reflCam||(shaderPack.reflCam=new THREE.PerspectiveCamera());
 rc.fov=camera.fov;rc.aspect=camera.aspect;rc.near=camera.near;rc.far=camera.far;rc.updateProjectionMatrix();
 const c=camera.position;camera.getWorldDirection(_spV);
 rc.position.set(c.x,2*y-c.y,c.z);_spV2.set(c.x+_spV.x,2*y-(c.y+_spV.y),c.z+_spV.z);
 rc.up.set(0,1,0).applyQuaternion(camera.quaternion);rc.up.y=-rc.up.y;rc.lookAt(_spV2);rc.updateMatrixWorld();
 const hidden=[];for(const ch of world.chunks.values())if(ch.water&&ch.water.visible){ch.water.visible=false;hidden.push(ch.water);}
 const held=pPoints?.visible;if(pPoints)pPoints.visible=false;const lv=SP_LATE.map(o=>o.visible);for(const o of SP_LATE)o.visible=false;   // the clouds would read the wrong depth here
 if(spTier().clouds)spCloudPass(null,rc,'clR',2);
 U.uClipY.value=y-.02;renderer.setRenderTarget(shaderPack.reflRT);renderer.render(scene,rc);renderer.setRenderTarget(null);U.uClipY.value=-1e9;
 if(shaderPack.ultra?.cl)sky.domeU.uCloudTex.value=shaderPack.ultra.cl.texture;
 for(const m of hidden)m.visible=true;if(pPoints)pPoints.visible=held;SP_LATE.forEach((o,i)=>o.visible=lv[i]);
 U.uReflVP.value.multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse);U.uReflMap.value=shaderPack.reflRT.texture;U.uReflY.value=y;
}
// ---- Ultra: atmosphere model in km (Rayleigh + Mie + ozone, single scattering). The GLSL
// copy renders the sky-view LUT; this CPU copy gives the matching sun colour, ambient light
// cube and exposure, so terrain, clouds, water and sky are all lit by the same sky.
const ATM={Re:6360,Ra:6420,bR:[5.802e-3,13.558e-3,33.1e-3],bMs:3.0e-3,bMe:3.33e-3,bO:[.65e-3,1.881e-3,.085e-3],SUN:1.15,SKY:6.2,MS:.075,FILL:.6,MOON:.02,MC:[.72,.84,1],GLOW:[.0004,.0006,.0012]};
const ATMO_GLSL=`
const float Re=6360.0,Ra=6420.0,bMs=3.0e-3,bMe=3.33e-3; const vec3 bR=vec3(5.802e-3,13.558e-3,33.1e-3),bO=vec3(0.65e-3,1.881e-3,0.085e-3);
vec2 rsph(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; if(h<0.0) return vec2(-1.0); h=sqrt(h); return vec2(-b-h,-b+h); }
vec3 adens(float h){ return vec3(exp(-h/8.0),exp(-h/1.2),max(0.0,1.0-abs(h-25.0)/15.0)); }
vec3 aext(vec3 od){ return bR*od.x+bMe*od.y+bO*od.z; }
vec3 sunTr(vec3 p,vec3 L){ if(rsph(p,L,Re).x>0.0) return vec3(0.0); float ds=rsph(p,L,Ra).y/5.0; vec3 od=vec3(0.0);
  for(int i=0;i<5;i++){ vec3 q=p+L*(ds*(float(i)+0.5)); od+=adens(length(q)-Re)*ds; } return exp(-aext(od)); }
vec3 msSum;   // camera-transmittance-weighted scattering, for the multiple-scattering fill
vec3 scatter(vec3 o,vec3 d,vec3 L){
  vec2 ta=rsph(o,d,Ra), tg=rsph(o,d,Re); float t=tg.x>0.0?tg.x:ta.y;
  float mu=dot(d,L), pr=0.0596831*(1.0+mu*mu), g=0.8, gg=g*g, pm=0.1193662*(1.0-gg)*(1.0+mu*mu)/((2.0+gg)*pow(1.0+gg-2.0*g*mu,1.5));
  vec3 od=vec3(0.0), sR=vec3(0.0), sM=vec3(0.0); float prev=0.0; msSum=vec3(0.0);
  for(int i=0;i<20;i++){ float s1=t*pow((float(i)+1.0)/20.0,2.0), ds=s1-prev, s=0.5*(prev+s1); prev=s1;
    vec3 p=o+d*s, dd=adens(length(p)-Re); od+=dd*ds; vec3 Tc=exp(-aext(od)), T=Tc*sunTr(p,L); sR+=T*dd.x*ds; sM+=T*dd.y*ds; msSum+=Tc*(bR*dd.x+bMs*dd.y)*ds; }
  return sR*bR*(pr+${ATM.MS})+sM*bMs*pm;
}`;
function atmRs(o,d,r){const b=o[0]*d[0]+o[1]*d[1]+o[2]*d[2],c=o[0]*o[0]+o[1]*o[1]+o[2]*o[2]-r*r,h=b*b-c;if(h<0)return null;const q=Math.sqrt(h);return[-b-q,-b+q];}
function atmSunT(p,L,n,out){
 const g=atmRs(p,L,ATM.Re);if(g&&g[0]>0){out[0]=out[1]=out[2]=0;return out;}
 const ds=atmRs(p,L,ATM.Ra)[1]/n;let a=0,b=0,c=0;
 for(let i=0;i<n;i++){const s=ds*(i+.5),x=p[0]+L[0]*s,y=p[1]+L[1]*s,z=p[2]+L[2]*s,h=Math.sqrt(x*x+y*y+z*z)-ATM.Re;a+=Math.exp(-h/8)*ds;b+=Math.exp(-h/1.2)*ds;c+=Math.max(0,1-Math.abs(h-25)/15)*ds;}
 for(let k=0;k<3;k++)out[k]=Math.exp(-(ATM.bR[k]*a+ATM.bMe*b+ATM.bO[k]*c));return out;
}
const _atT=[0,0,0];
const _atMs=[0,0,0];
function atmScatter(o,d,L,n,out){
 const ta=atmRs(o,d,ATM.Ra),tg=atmRs(o,d,ATM.Re),t=tg&&tg[0]>0?tg[0]:ta[1];
 const mu=d[0]*L[0]+d[1]*L[1]+d[2]*L[2],pr=.0596831*(1+mu*mu),g=.8,gg=g*g,pm=.1193662*(1-gg)*(1+mu*mu)/((2+gg)*Math.pow(1+gg-2*g*mu,1.5));
 let oa=0,ob=0,oc=0,prev=0;const sR=[0,0,0],sM=[0,0,0];
 for(let i=0;i<n;i++){const s1=t*((i+1)/n)**2,ds=s1-prev,s=.5*(prev+s1);prev=s1;
  const p=[o[0]+d[0]*s,o[1]+d[1]*s,o[2]+d[2]*s],h=Math.hypot(p[0],p[1],p[2])-ATM.Re,dr=Math.exp(-h/8),dm=Math.exp(-h/1.2);
  oa+=dr*ds;ob+=dm*ds;oc+=Math.max(0,1-Math.abs(h-25)/15)*ds;atmSunT(p,L,4,_atT);if(i===0)_atMs[0]=_atMs[1]=_atMs[2]=0;
  for(let k=0;k<3;k++){const Tc=Math.exp(-(ATM.bR[k]*oa+ATM.bMe*ob+ATM.bO[k]*oc)),T=Tc*_atT[k];sR[k]+=T*dr*ds;sM[k]+=T*dm*ds;_atMs[k]+=Tc*(ATM.bR[k]*dr+ATM.bMs*dm)*ds;}}
 for(let k=0;k<3;k++)out[k]=sR[k]*ATM.bR[k]*(pr+ATM.MS)+sM[k]*ATM.bMs*pm;return out;
}
// sky radiance in scene units (sun + moon + airglow, greyed toward overcast by rain)
const _atS=[0,0,0];
function atmSkyRad(o,d,sun,wet,out,fill){
 out[0]=ATM.GLOW[0];out[1]=ATM.GLOW[1];out[2]=ATM.GLOW[2];
 if(sun[1]>-.3){atmScatter(o,d,sun,10,_atS);for(let k=0;k<3;k++)out[k]+=_atS[k]*ATM.SKY;}
 if(sun[1]<.15){atmScatter(o,d,[-sun[0],-sun[1],-sun[2]],10,_atS);for(let k=0;k<3;k++)out[k]+=_atS[k]*ATM.SKY*ATM.MOON*ATM.MC[k];}
 for(let k=0;k<3;k++)out[k]+=_atMs[k]*fill[k];
 const l=.2126*out[0]+.7152*out[1]+.0722*out[2];for(let k=0;k<3;k++)out[k]+=(l*[.71,.75,.79][k]-out[k])*wet*.85;return out;
}
const AMB_DIRS=Array.from({length:40},(_,i)=>{const y=(i+.5)/40,r=Math.sqrt(1-y*y),a=i*2.39996;return[r*Math.cos(a),y,r*Math.sin(a)];});
const spHalf=()=>{if(shaderPack.half===undefined){try{shaderPack.half=renderer.capabilities.isWebGL2&&!!renderer.extensions.get('EXT_color_buffer_float');}catch(e){shaderPack.half=false;}}return shaderPack.half;};
const spU=()=>shaderPack.ultra||(shaderPack.ultra={frame:0,exp:0,last:0,bl:[]});
const _spSize=new THREE.Vector2(),_atV=[0,0,0],_atO=[0,0,0];
function spUltraUniforms(info){
 const S=spU(),over=(world.dimension||'overworld')==='overworld',wet=weather.strength||0,now=performance.now(),dt=S.last?Math.min(.5,(now-S.last)/1000):1;S.last=now;S.frame++;
 U.uNearFar.value.set(camera.near,camera.far);U.uTrueSun.value.copy(info.sun);
 if(!over){ // nether / end: linear version of the dimension's own ambient, no sun
  U.uAtmo.value=0;U.uSunRad.value.set(0,0,0);U.uExposure.value=1;S.exp=1;const c=U.uSkyCol.value;
  for(const a of U.uAmb.value)a.set(c.r**2.2,c.g**2.2,c.b**2.2).multiplyScalar(1.4);sky.cloudU.uCloudSun.value.set(0,0,0);return;}
 U.uAtmo.value=1;
 const sun=[info.sun.x,info.sun.y,info.sun.z],isSun=info.sun.y>-.04,L=isSun?sun:sun.map(v=>-v),o=[0,ATM.Re+Math.max(.01,.2+(camera.position.y-62)*.001),0];
 atmSunT(o,L,8,_atV);const k=ATM.SUN*(isSun?1:ATM.MOON),dim=1-wet*.9;
 U.uSunRad.value.set(_atV[0]*k*(isSun?1:ATM.MC[0]),_atV[1]*k*(isSun?1:ATM.MC[1]),_atV[2]*k*(isSun?1:ATM.MC[2])).multiplyScalar(dim);
 // clouds sit ~1.5 km up, so they keep catching (redder) sunlight a little after sunset
 const cL=info.sun.y>-.2?sun:sun.map(v=>-v);atmSunT([0,ATM.Re+1.5,0],cL,8,_atV);const ck=ATM.SUN*(info.sun.y>-.2?1:ATM.MOON);
 sky.cloudU.uCloudSun.value.set(_atV[0]*ck,_atV[1]*ck,_atV[2]*ck);sky.cloudU.uWet.value=wet;
 if(S.frame%spTier().ambEvery===1||!S.amb||Math.abs(dayTime-S.ambT)>.002){S.ambT=dayTime; // ambient cube: cosine-weighted sky radiance per face + ground bounce
  const A=S.amb||(S.amb=[0,1,2,3,4,5].map(()=>[0,0,0]));
  const fill=[0,1,2].map(c=>A[2][c]*ATM.FILL);for(const a of A)a[0]=a[1]=a[2]=0;
  for(const d of AMB_DIRS){atmSkyRad(o,d,sun,wet,_atO,fill);const w=[Math.max(d[0],0),Math.max(-d[0],0),d[1],0,Math.max(d[2],0),Math.max(-d[2],0)];
   for(let f=0;f<6;f++)for(let c=0;c<3;c++)A[f][c]+=_atO[c]*w[f]*2/AMB_DIRS.length;}
  const sr=U.uSunRad.value,up=Math.max(L[1],0)*.8,g=[.2*(sr.x*up+A[2][0]),.2*(sr.y*up+A[2][1]),.2*(sr.z*up+A[2][2])];
  for(let f=0;f<6;f++)for(let c=0;c<3;c++)A[f][c]+=g[c]*(f===3?1:f===2?0:.5);
  A.forEach((a,f)=>U.uAmb.value[f].set(a[0],a[1],a[2]).multiplyScalar(1.0));
 }
 // auto exposure: partial adaptation (sunsets stay dimmer than noon, nights stay dark)
 const lum=v=>.2126*v.x+.7152*v.y+.0722*v.z,A=U.uAmb.value,Lavg=.15*(lum(U.uSunRad.value)*Math.max(L[1],0)+lum(A[2]))+.25*Math.max(lum(A[0]),lum(A[1]),lum(A[4]),lum(A[5]))+2e-5;
 const target=THREE.MathUtils.clamp(Math.pow(.24/Lavg,.5),1,6)*(1-wet*.35);
 S.exp=S.exp?Math.exp(Math.log(S.exp)+(Math.log(target)-Math.log(S.exp))*(1-Math.exp(-dt*1.6))):target;U.uExposure.value=S.exp;
 // haze: light all day, thicker morning mist around sunrise, heavy in rain
 const dawn=Math.max(0,1-Math.abs(info.sun.y-.05)/.2)*(info.sun.x>0?1:.35);
 U.uHazeK.value=.0011*(1+dawn*2+wet*3.5);S.fogDens=.0022*(1+dawn*3+wet*2);
 if(player.eyeInWater){ // underwater fog: the colour the water column scatters back, lit by sun and sky
  const a=U.uAmb.value[2],r=U.uSunRad.value,k=Math.max(L[1],0)*.6,f=(x,c)=>Math.pow(Math.min(1,x*c*S.exp*1.6),1/2.2);
  U.uFogColor.value.setRGB(f(a.x+r.x*k,.012),f(a.y+r.y*k,.085),f(a.z+r.z*k,.11));}
}
function spSkyLut(){
 const S=spU();if((world.dimension||'overworld')!=='overworld')return;
 if(!S.lut){S.lut=new THREE.WebGLRenderTarget(256,128,{type:spHalf()?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.ClampToEdgeWrapping});S.lutDirty=true;}
 if(!S.lutDirty&&S.frame%spTier().lutEvery)return;S.lutDirty=false;
 if(!S.lutMat)S.lutMat=new THREE.ShaderMaterial({uniforms:{uTrueSun:U.uTrueSun,uMsFill:{value:new THREE.Vector3()},uCamH:{value:.2},uWet:{value:0},uSkyE:{value:ATM.SKY},uMoonE:{value:ATM.SKY*ATM.MOON}},depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }`,
  fragmentShader:`uniform vec3 uTrueSun,uMsFill; uniform float uCamH,uWet,uSkyE,uMoonE; varying vec2 vUv;
   ${ATMO_GLSL}
   void main(){ float az=(vUv.x-0.5)*6.2831853, el=vUv.y*vUv.y*1.5707963; vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)), o=vec3(0.0,Re+uCamH,0.0);
    vec3 c=vec3(${ATM.GLOW.join(',')});
    if(uTrueSun.y>-0.3) c+=scatter(o,d,uTrueSun)*uSkyE;
    if(uTrueSun.y<0.15) c+=scatter(o,d,-uTrueSun)*uMoonE*vec3(${ATM.MC.join(',')});
    c+=msSum*uMsFill;   // light scattered a second time from the sky dome (bluish fill, softer horizon)
    float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(c,l*vec3(0.71,0.75,0.79),uWet*0.85);
    gl_FragColor=vec4(c/(1.0+c),1.0); }`});
 const m=spFullscreen();m.material=S.lutMat;S.lutMat.uniforms.uCamH.value=Math.max(.01,.2+(camera.position.y-62)*.001);S.lutMat.uniforms.uWet.value=weather.strength||0;S.lutMat.uniforms.uMsFill.value.copy(U.uAmb.value[2]).multiplyScalar(ATM.FILL);
 renderer.setRenderTarget(S.lut);renderer.render(shaderPack.fs,shaderPack.postCam);renderer.setRenderTarget(null);U.uSkyLut.value=S.lut.texture;
}
// ---- Ultra volumetric clouds: a cumulus layer 900–2600 m up on the curved Earth, ray-marched at
// a third of the screen resolution. Density = weather-map coverage x height profile x billowy
// fbm, eroded by fine noise; sunlight is marched toward the sun with a multiple-scattering
// approximation (several attenuated, broadening phase octaves) and a "powder" term that darkens
// sun-facing edges, plus sky ambient that brightens with height. Distant clouds fade into the
// aerial haze of the sky behind them. The dome composites the result (spCloudPass -> uCloudTex).
const CLOUD_GLSL=`
const float ER=6360000.0, CB=900.0, CT=2600.0;
uniform mat4 uProjInv,uViewInv; uniform vec3 uCamPos,uWind,uCloudSun; uniform vec3 uAmb[6]; uniform float uCover,uWet,uTime,uSkip; uniform sampler2D tPrevDepth; uniform vec2 uPrevTexel;
varying vec2 vUv;
vec2 shell(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; if(h<0.0) return vec2(-1.0); h=sqrt(h); return vec2(-b-h,-b+h); }
float h3(vec3 p){ p=fract(p*0.3183099+vec3(0.71,0.113,0.419)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1.0,0.0,0.0)),f.x),mix(h3(i+vec3(0.0,1.0,0.0)),h3(i+vec3(1.0,1.0,0.0)),f.x),f.y),
             mix(mix(h3(i+vec3(0.0,0.0,1.0)),h3(i+vec3(1.0,0.0,1.0)),f.x),mix(h3(i+vec3(0.0,1.0,1.0)),h3(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z); }
const mat3 RT=mat3(0.00,0.80,0.60,-0.80,0.36,-0.48,-0.60,-0.48,0.64);
float density(vec3 p,float hf,bool fine){
  vec3 q=p+uWind;
  float wm=n3(vec3(q.xz*0.00011,0.37))*0.65+n3(vec3(q.xz*0.00031,5.1))*0.35;          // weather map
  float cov=clamp(uCover*(0.55+0.9*wm),0.0,0.98);
  float top=mix(0.3,1.0,smoothstep(0.4,0.85,wm));                                       // towers where it is dense
  float prof=smoothstep(0.0,0.07,hf)*(1.0-smoothstep(top*0.45,top,hf));
  vec3 s=q*0.00085+vec3(0.0,-uTime*0.002,0.0);
  float n=n3(s)*0.55; s=RT*s*2.03; n+=n3(s)*0.28; s=RT*s*2.01; n+=n3(s)*0.17;
  float d=clamp((n*prof-(1.0-cov))/max(cov,0.05),0.0,1.0);
  if(fine&&d>0.0){ vec3 e=RT*q*0.0075+vec3(uTime*0.01); float er=n3(e)*0.55+n3(RT*e*2.4)*0.3+n3(RT*e*5.1)*0.15;
    er=mix(er,1.0-er,clamp(hf*3.0,0.0,1.0));                                   // wispy bases, cauliflower tops
    d=clamp((d-er*0.5*(1.0-d*0.6))/(1.0-er*0.3),0.0,1.0); }
  return d*(0.7+0.6*hf);
}
float hgP(float mu,float g){ float gg=g*g; return 0.0795775*(1.0-gg)/pow(1.0+gg-2.0*g*mu,1.5); }
void main(){
  vec4 vp=uProjInv*vec4(vUv*2.0-1.0,1.0,1.0); vec3 rd=normalize((uViewInv*vec4(vp.xyz/vp.w,0.0)).xyz);
  vec3 o=vec3(0.0,ER+max(uCamPos.y-62.0,1.0),0.0);
  float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
  if(shell(o,rd,ER).x>0.0||uCover<=0.0){ gl_FragColor=vec4(0.0,0.0,0.0,1.0); return; }
  // skip pixels that last frame's depth says are covered by terrain (with a margin for motion)
  if(uSkip>0.5){ float sky=0.0; for(int i=0;i<9;i++){ vec2 o2=vec2(float(i-(i/3)*3)-1.0,float(i/3)-1.0)*uPrevTexel*5.0; sky+=step(0.99999,texture2D(tPrevDepth,vUv+o2).r); }
    if(sky<0.5){ gl_FragColor=vec4(0.0,0.0,0.0,1.0); return; } }
  float t0=shell(o,rd,ER+CB).y, t1=shell(o,rd,ER+CT).y;
  if(t0>60000.0){ gl_FragColor=vec4(0.0,0.0,0.0,1.0); return; }
  t1=min(t1,t0+9000.0);
  vec3 L=uTrueSun.y>-0.2?uTrueSun:-uTrueSun; float mu=dot(rd,L);
  // dual-lobe phase: strong forward silver lining + soft back scatter
  float ph[4]; ph[0]=mix(hgP(mu,0.82),hgP(mu,-0.2),0.28);
  float muc=mu; for(int k=1;k<4;k++){ muc*=0.7; ph[k]=mix(hgP(muc,0.82*pow(0.6,float(k))),0.0795775,0.3); }
  const int N=56; float st=(t1-t0)/float(N), t=t0+st*jit, T=1.0, wsum=0.0, tw=0.0; vec3 scat=vec3(0.0);
  vec3 sunC=uCloudSun*(1.0-uWet*0.8), ambTop=uAmb[2], ambBot=(uAmb[0]+uAmb[1]+uAmb[4]+uAmb[5])*0.25*0.6;
  for(int i=0;i<N;i++){
    vec3 p=o+rd*t; float h=length(p)-ER, hf=clamp((h-CB)/(CT-CB),0.0,1.0); vec3 pw=vec3(uCamPos.x,0.0,uCamPos.z)+vec3(p.x,h,p.z);
    float d=density(pw,hf,true);
    if(d>0.003){
      float sig=d*0.055;
      // light march toward the sun (coarse, growing steps)
      float od=0.0, ls=30.0; vec3 lp=pw;
      for(int j=0;j<6;j++){ lp+=L*ls; float lh=clamp((lp.y-CB)/(CT-CB),0.0,1.0); od+=density(lp,lh,j<2)*ls; ls*=1.75; }
      od*=0.055;
      float ms=0.0, a=1.0, b=1.0; for(int k=0;k<4;k++){ ms+=a*exp(-od*b)*ph[k]; a*=0.55; b*=0.35; }
      float powder=1.0-exp(-sig*90.0); powder=mix(powder,1.0,0.5+0.5*mu);
      vec3 S=sunC*ms*powder*14.0+mix(ambBot*0.7,ambTop,hf*hf)*(0.4+0.6*hf)*0.9;
      float tr=exp(-sig*st); vec3 Sint=S*(1.0-tr);
      scat+=T*Sint; float w=T*(1.0-tr); wsum+=w; tw+=w*t; T*=tr;
      if(T<0.015) break;
    }
    t+=st;
  }
  if(wsum>0.0){ float dAvg=tw/wsum, ap=exp(-dAvg*0.000055); vec3 sk=skyL(vec3(rd.x,max(rd.y,0.02),rd.z));
    scat=scat*ap+sk*(1.0-ap)*(1.0-T); }
  scat=max(scat,0.0);
  gl_FragColor=vec4(scat/(1.0+scat),T);
}`;
function spCloudPass(info,cam=camera,key='cl',scale=2){
 const S=spU(),over=(world.dimension||'overworld')==='overworld';sky.domeU.uCloudOn.value=over&&CONFIG.clouds?1:0;if(!sky.domeU.uCloudOn.value)return;
 const size=renderer.getDrawingBufferSize(_spSize),src=key==='cl'?size:{x:shaderPack.reflRT?.width||size.x>>1,y:shaderPack.reflRT?.height||size.y>>1};
 const w=Math.max(2,Math.ceil(src.x/scale)),h=Math.max(2,Math.ceil(src.y/scale));
 if(!S[key]||S[key].width!==w||S[key].height!==h){if(S[key])S[key].dispose();S[key]=new THREE.WebGLRenderTarget(w,h,{type:spHalf()?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});}
 if(!S.clMat)S.clMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:FS_VERT,
  uniforms:{uProjInv:{value:new THREE.Matrix4()},uViewInv:{value:new THREE.Matrix4()},uCamPos:{value:new THREE.Vector3()},uWind:{value:new THREE.Vector3()},uCloudSun:sky.cloudU.uCloudSun,uAmb:U.uAmb,
   uCover:{value:.5},uWet:{value:0},uTime:U.uTime,uSkip:{value:0},tPrevDepth:{value:null},uPrevTexel:{value:new THREE.Vector2()},uSkyLut:U.uSkyLut,uExposure:U.uExposure,uTrueSun:U.uTrueSun,uSunRad:U.uSunRad,uAtmo:U.uAtmo,uHazeK:U.uHazeK},
  fragmentShader:ULTRA_GLSL+CLOUD_GLSL});
 const u=S.clMat.uniforms,wet=weather.strength||0,t=U.uTime.value;
 u.uProjInv.value.copy(cam.projectionMatrixInverse);u.uViewInv.value.copy(cam.matrixWorld);u.uCamPos.value.copy(cam.position);
 u.uWind.value.set(t*7+(world.seed%997)*31,0,t*2.5+(world.seed%613)*47);
 const prev=key==='cl'&&S.b&&S.b.width===size.x&&S.b.height===size.y;u.uSkip.value=prev?1:0;u.tPrevDepth.value=prev?S.b.depthTexture:null;if(prev)u.uPrevTexel.value.set(1/size.x,1/size.y);u.uWet.value=wet;u.uCover.value=.52+wet*.48;
 const m=spFullscreen();m.material=S.clMat;renderer.setRenderTarget(S[key]);renderer.render(shaderPack.fs,shaderPack.postCam);renderer.setRenderTarget(null);
 sky.domeU.uCloudTex.value=S[key].texture;
}
function spFullscreen(){
 if(!shaderPack.fs){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  shaderPack.fs=new THREE.Scene();shaderPack.fsMesh=new THREE.Mesh(geo);shaderPack.fsMesh.frustumCulled=false;shaderPack.fs.add(shaderPack.fsMesh);if(!shaderPack.postCam)shaderPack.postCam=new THREE.Camera();}
 return shaderPack.fsMesh;
}
function spUltraDispose(){const S=shaderPack.ultra;if(!S)return;for(const k of ['a','b','lut','cl','clR'])if(S[k]){S[k].dispose();S[k]=null;}for(const t of S.bl)t.dispose();S.bl=[];S.exp=0;}
const FS_VERT=`varying vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }`;
function spUltraTargets(){
 const S=spU(),size=renderer.getDrawingBufferSize(_spSize),w=size.x,h=size.y,half=spHalf(),gl2=renderer.capabilities.isWebGL2;
 if(!S.a||S.a.width!==w||S.a.height!==h){
  for(const k of ['a','b'])if(S[k])S[k].dispose();for(const t of S.bl)t.dispose();
  const mk=()=>{const t=new THREE.WebGLRenderTarget(w,h,{type:half?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});t.depthTexture=new THREE.DepthTexture(w,h);t.depthTexture.type=gl2?THREE.UnsignedIntType:THREE.UnsignedShortType;return t;};
  S.a=mk();S.b=mk();S.bl=[];let bw=w,bh=h;
  for(let i=0;i<6;i++){bw=Math.max(1,bw>>1);bh=Math.max(1,bh>>1);S.bl.push(new THREE.WebGLRenderTarget(bw,bh,{type:half?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false}));}
 }
 if(!S.blit){
  S.split=gl2||!!renderer.extensions.get('EXT_frag_depth');
  S.blit=new THREE.ShaderMaterial({uniforms:{tC:{value:null},tD:{value:null}},depthTest:true,depthWrite:true,depthFunc:THREE.AlwaysDepth,extensions:{fragDepth:true},vertexShader:FS_VERT,
   fragmentShader:`uniform sampler2D tC,tD; varying vec2 vUv; void main(){ gl_FragColor=texture2D(tC,vUv); gl_FragDepthEXT=texture2D(tD,vUv).r; }`});
  // bloom: dual-filter (Kawase) down/up chain; the first downsample decodes to linear and clamps fireflies
  S.down=new THREE.ShaderMaterial({uniforms:{tSrc:{value:null},uTexel:{value:new THREE.Vector2()},uFirst:{value:0}},depthTest:false,depthWrite:false,vertexShader:FS_VERT,
   fragmentShader:`uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst; varying vec2 vUv;
    vec3 tap(vec2 o){ vec3 c=texture2D(tSrc,vUv+o*uTexel).rgb; return uFirst>0.5?min(pow(c,vec3(2.2)),vec3(24.0)):c; }
    void main(){ gl_FragColor=vec4((tap(vec2(0.0))*4.0+tap(vec2(-1.0,-1.0))+tap(vec2(1.0,-1.0))+tap(vec2(-1.0,1.0))+tap(vec2(1.0,1.0)))/8.0,1.0); }`});
  S.up=new THREE.ShaderMaterial({uniforms:{tSrc:{value:null},uTexel:{value:new THREE.Vector2()}},depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:FS_VERT,
   fragmentShader:`uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
    vec3 tap(vec2 o){ return texture2D(tSrc,vUv+o*uTexel).rgb; }
    void main(){ vec3 c=tap(vec2(-2.0,0.0))+tap(vec2(2.0,0.0))+tap(vec2(0.0,-2.0))+tap(vec2(0.0,2.0))+(tap(vec2(-1.0,1.0))+tap(vec2(1.0,1.0))+tap(vec2(-1.0,-1.0))+tap(vec2(1.0,-1.0)))*2.0;
     gl_FragColor=vec4(c/12.0,1.0); }`});
  S.finU={tColor:{value:null},tDepth:{value:null},tBloom:{value:null},uShadowMap:U.uShadowMap,uShadowVP:U.uShadowVP,uProjInv:{value:new THREE.Matrix4()},uViewInv:{value:new THREE.Matrix4()},
   uSunRad:U.uSunRad,uLightDir:U.uSunDir,uCamPos:{value:new THREE.Vector3()},uRes:{value:new THREE.Vector2()},uProjY:{value:1},uFogDens:{value:0},uVol:{value:0},uSSAO:{value:.85},
   uBloom:{value:.06},uNight:{value:0},uUnder:{value:0},uTime:U.uTime,uSunUv:{value:new THREE.Vector2()},uSunVis:{value:0},uAspect:{value:1},uDof:{value:0},uFocus:{value:10}};
  S.fin=new THREE.ShaderMaterial({uniforms:S.finU,depthTest:false,depthWrite:false,extensions:{derivatives:true},vertexShader:FS_VERT,
   fragmentShader:`#include <packing>
    uniform sampler2D tColor,tDepth,tBloom,uShadowMap; uniform mat4 uShadowVP,uProjInv,uViewInv; uniform vec3 uSunRad,uLightDir,uCamPos; uniform vec2 uRes,uSunUv;
    uniform float uProjY,uFogDens,uVol,uSSAO,uBloom,uNight,uUnder,uTime,uSunVis,uAspect,uDof,uFocus; varying vec2 vUv;
    vec3 viewPos(vec2 uv){ float d=texture2D(tDepth,uv).r; vec4 p=uProjInv*vec4(uv*2.0-1.0,d*2.0-1.0,1.0); return p.xyz/p.w; }
    float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
    float hgPhase(float mu,float g){ float gg=g*g; return 0.0795775*(1.0-gg)/pow(1.0+gg-2.0*g*mu,1.5); }
    // ACES filmic (Hill's RRT+ODT fit) and the exact sRGB transfer curve
    vec3 aces(vec3 v){ v=mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777)*v;
      vec3 a=v*(v+0.0245786)-0.000090537, b=v*(0.983729*v+0.4329510)+0.238081;
      return clamp(mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602)*(a/b),0.0,1.0); }
    vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(0.0031308,c)); }
    void main(){
     vec3 c=pow(texture2D(tColor,vUv).rgb,vec3(2.2)); float dep=texture2D(tDepth,vUv).r; bool sky=dep>=0.99999;
     vec3 P=viewPos(vUv); float z=-P.z, jit=ign(gl_FragCoord.xy);
     // photo mode depth of field: a 24-tap golden-angle gather sized by each tap's own blur, so
     // sharp subjects don't bleed into the blurred background
     if(uDof>0.0){ float k=uDof*uRes.y*0.014, mx=uRes.y*0.02, coc=min(abs(z-uFocus)/max(z,0.3)*k,mx);
      if(coc>0.7){ vec3 acc=c; float ws=1.0;
       for(int i=0;i<24;i++){ float fi=(float(i)+0.5)/24.0, an=float(i)*2.39996+jit*6.2831853, r=sqrt(fi)*coc; vec2 uv=vUv+vec2(cos(an),sin(an))*r/uRes;
        float zt=-viewPos(uv).z, ct=min(abs(zt-uFocus)/max(zt,0.3)*k,mx), w=clamp(ct-r+1.0,0.0,1.0);
        acc+=pow(texture2D(tColor,uv).rgb,vec3(2.2))*w; ws+=w; }
       c=acc/ws; } }
     // screen-space ambient occlusion (normal-oriented, 10 spiral taps, fades out with distance)
     if(!sky&&uSSAO>0.0&&z<56.0){
      vec3 N=normalize(cross(dFdx(P),dFdy(P))); float rad=0.75, pr=min(rad*uProjY*uRes.y*0.5/z,80.0), occ=0.0;
      for(int i=0;i<10;i++){ float fi=(float(i)+jit)/10.0, an=float(i)*2.39996+jit*6.2831853; vec2 o=vec2(cos(an),sin(an))*max(fi*pr,1.5)/uRes;
        vec3 v=viewPos(vUv+o)-P; float vv=dot(v,v); occ+=max(0.0,dot(v,N)*inversesqrt(vv+1e-4)-0.2)*(1.0-smoothstep(rad*rad,4.0*rad*rad,vv)); }
      c*=mix(1.0,clamp(1.0-occ/10.0*1.6,0.0,1.0),uSSAO*(1.0-smoothstep(36.0,56.0,z)));
     }
     // volumetric sunlight: march the view ray through the shadow map (light shafts through trees,
     // over ridges, in sunset haze); Henyey-Greenstein phase so it glows toward the sun
     if(uVol>0.0){
      vec3 wp=(uViewInv*vec4(P,1.0)).xyz, rd=wp-uCamPos; float len=length(rd); rd/=len; float maxD=sky?96.0:min(len,96.0), st=maxD/12.0, acc=0.0;
      for(int i=0;i<12;i++){ vec3 q=uCamPos+rd*(st*(float(i)+jit)); vec4 sc=uShadowVP*vec4(q,1.0); vec3 sp=sc.xyz/sc.w*0.5+0.5; float lit=1.0;
        if(sp.x>0.0&&sp.y>0.0&&sp.x<1.0&&sp.y<1.0&&sp.z<1.0) lit=step(sp.z-0.001,unpackRGBAToDepth(texture2D(uShadowMap,sp.xy)));
        acc+=lit*exp(-max(q.y-62.0,0.0)/40.0); }
      float mu=dot(rd,uLightDir); c+=uSunRad*3.14159*mix(hgPhase(mu,0.78),0.0795775,0.3)*acc*st*uFogDens*uVol;
     }
     // gentle screen-space shafts for the sun behind distant terrain (outside the shadow map)
     if(uSunVis>0.001){ vec2 d=(uSunUv-vUv)/24.0, uv=vUv; float a=0.0, w=1.0;
      for(int i=0;i<24;i++){ uv+=d; if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) break; a+=step(0.99999,texture2D(tDepth,uv).r)*w; w*=0.94; }
      float r=length((vUv-uSunUv)*vec2(uAspect,1.0)); c+=uSunRad*a/14.0*0.35*exp(-r*2.2)*uSunVis; }
     c=mix(c,texture2D(tBloom,vUv).rgb/5.0,uBloom);
     float Lm=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(c,vec3(Lm)*vec3(0.62,0.78,1.12),uNight*(1.0-smoothstep(0.0,0.1,Lm))*0.55);   // night: scotopic blue shift
     c*=mix(vec3(1.0),vec3(0.72,0.95,1.1),uUnder);
     c=srgb(aces(c*0.95/0.6));
     vec2 q=vUv-0.5; c*=1.0-dot(q,q)*0.28;
     gl_FragColor=vec4(c+(ign(gl_FragCoord.xy+fract(uTime*7.0)*64.0)-0.5)/255.0,1.0);
    }`});
 }
 return S;
}
function spUltraRender(info){
 const S=spUltraTargets(),m=spFullscreen(),over=(world.dimension||'overworld')==='overworld',ac=renderer.autoClear;
 U.uScreen.value.set(S.a.width,S.a.height);
 const tier=spTier();
 // Volumes that read the scene depth (nuclear clouds, SP_LATE) must never be drawn into the
 // target whose depth they sample (a WebGL feedback loop that silently drops the draw), so
 // whenever one is live the frame takes the split path, Fancy included; Fancy keeps its water
 // in pass 1 so it still looks like Fancy.
 const vols=SP_LATE.filter(o=>o.visible&&o.parent),wsplit=tier.split;
 if(S.split&&(wsplit||vols.length)){
  // pass 1: everything except water and late transparents; then copy colour+depth so the
  // water pass can sample the scene behind it (refraction, depth absorption, shore foam)
  const hidden=[],late=[pPoints,weather.points,boomFx.mesh,...(wsplit?sky.clouds:[])].filter(Boolean),all=[...late,...vols];
  if(wsplit)for(const ch of world.chunks.values())if(ch.water){ch.water.layers.enable(2);if(ch.water.visible){ch.water.visible=false;hidden.push(ch.water);}}
  for(const o of all){o.layers.enable(2);if(o.visible){o.visible=false;hidden.push(o);}}
  U.uRefract.value=wsplit?1:0;SP_SOFT.value=0;renderer.setRenderTarget(S.a);renderer.render(scene,camera);for(const o of hidden)o.visible=true;
  m.material=S.blit;S.blit.uniforms.tC.value=S.a.texture;S.blit.uniforms.tD.value=S.a.depthTexture;renderer.setRenderTarget(S.b);renderer.render(shaderPack.fs,shaderPack.postCam);
  U.uSceneCol.value=S.a.texture;U.uSceneDep.value=S.a.depthTexture;
  const bg=scene.background,mask=camera.layers.mask,ro=late.map(o=>o.renderOrder);late.forEach(o=>{if(!sky.clouds.includes(o))o.renderOrder=3;});
  scene.background=null;camera.layers.set(2);renderer.autoClear=false;MAT_WATER.depthWrite=wsplit;SP_SOFT.value=1;
  renderer.render(scene,camera);SP_SOFT.value=0;
  for(const o of vols)o.layers.disable(2);
  MAT_WATER.depthWrite=false;renderer.autoClear=ac;camera.layers.mask=mask;scene.background=bg;late.forEach((o,i)=>o.renderOrder=ro[i]);
 }else{U.uRefract.value=0;SP_SOFT.value=0;renderer.setRenderTarget(S.b);renderer.render(scene,camera);}
 // bloom chain
 m.material=S.down;let src=S.b.texture,sw=S.b.width,sh=S.b.height;
 S.bl.forEach((t,i)=>{S.down.uniforms.tSrc.value=src;S.down.uniforms.uTexel.value.set(1/sw,1/sh);S.down.uniforms.uFirst.value=i?0:1;renderer.setRenderTarget(t);renderer.render(shaderPack.fs,shaderPack.postCam);src=t.texture;sw=t.width;sh=t.height;});
 m.material=S.up;renderer.autoClear=false;
 for(let i=S.bl.length-2;i>=0;i--){const s=S.bl[i+1];S.up.uniforms.tSrc.value=s.texture;S.up.uniforms.uTexel.value.set(.5/s.width,.5/s.height);renderer.setRenderTarget(S.bl[i]);renderer.render(shaderPack.fs,shaderPack.postCam);}
 renderer.autoClear=ac;
 // composite
 const F=S.finU,under=!!player.eyeInWater;
 F.tColor.value=S.b.texture;F.tDepth.value=S.b.depthTexture;F.tBloom.value=S.bl[0].texture;
 F.uProjInv.value.copy(camera.projectionMatrixInverse);F.uViewInv.value.copy(camera.matrixWorld);F.uCamPos.value.copy(camera.position);
 F.uRes.value.set(S.b.width,S.b.height);F.uProjY.value=camera.projectionMatrix.elements[5];F.uAspect.value=camera.aspect;
 F.uDof.value=photo.on?photo.dof:0;F.uFocus.value=photo.focus;F.uFogDens.value=S.fogDens||0;F.uVol.value=over&&!under&&U.uShadowAmt.value>0?U.uShadowAmt.value*tier.vol:0;F.uSSAO.value=tier.ssao;F.uUnder.value=under?1:0;
 F.uNight.value=over?THREE.MathUtils.smoothstep(U.uExposure.value,2.5,9):0;
 camera.getWorldDirection(_spV);_spV2.copy(info.sun).multiplyScalar(500).add(camera.position).project(camera);
 const front=_spV.dot(info.sun)>0&&Math.abs(_spV2.x)<1.6&&Math.abs(_spV2.y)<1.6;F.uSunUv.value.set(_spV2.x*.5+.5,_spV2.y*.5+.5);F.uSunVis.value=front&&over&&!under?info.vis:0;
 m.material=S.fin;renderer.setRenderTarget(null);renderer.render(shaderPack.fs,shaderPack.postCam);
}
function renderScene(){
 applyShaderMode();
 if(!shadersOn()){renderer.render(scene,camera);return;}
 const info=spUniforms();if(!player.eyeInWater&&(world.dimension||'overworld')!=='nether')U.uFog.value.x=Math.max(U.uFog.value.x,U.uFog.value.y*.86);
 spFullscreen();spUltraUniforms(info);spSkyLut();spShadowPass();
 // Ultra swaps the block clouds for ray-marched volumetric ones drawn by the sky dome
 const vc=spTier().clouds,cv=sky.clouds.map(c=>c.visible),bg=scene.background;
 if(vc){spCloudPass(info);for(const c of sky.clouds)c.visible=false;if(sky.group.visible)scene.background=_spBlack;}   // the dome adds itself over the black clear
 const sv=sky.sun.visible;sky.sun.visible=false;spReflectionPass();spUltraRender(info);sky.sun.visible=sv;   // the dome draws a real sun disk
 if(vc){sky.clouds.forEach((c,i)=>c.visible=cv[i]);scene.background=bg;}
}
/* =========================================================================
   46. BOATS — a boat is an entity that floats at the water surface. Right-click
       water (or ground) with a boat to place it, right-click the boat to sit in
       it, W/S to row, A/D to turn, Shift to get out, hit it to pick it back up.
   ========================================================================= */
defItem(452,'oak_boat',{label:'Boat',stack:1});
MOB_DEFS.boat={hp:6,w:.62,h:.55,speed:0,color:[150,111,64],food:null,loot:[],boat:true};
MOB_SPECS.boat={parts:[
 {id:'body',pivot:[0,0,0],box:[-8,0,-14,16,2,28],c:[150,111,64],f:{top:(P,w,h)=>{for(let y=0;y<h;y+=4)rectP(P,0,y,w,1,[118,86,48]);}}},
 {id:'sideL',pivot:[0,0,0],box:[-8,2,-14,2,5,28],c:[140,103,58],f:{sides:(P,w,h)=>rectP(P,0,0,w,1,[106,78,44])}},
 {id:'sideR',pivot:[0,0,0],box:[6,2,-14,2,5,28],c:[140,103,58],f:{sides:(P,w,h)=>rectP(P,0,0,w,1,[106,78,44])}},
 {id:'bow',pivot:[0,0,0],box:[-6,2,12,12,5,2],c:[140,103,58]},
 {id:'stern',pivot:[0,0,0],box:[-6,2,-14,12,5,2],c:[140,103,58]},
 {id:'seat',pivot:[0,0,0],box:[-6,4,-2,12,1,4],c:[120,88,50]},
 {id:'oarL',pivot:[-8,6,0],box:[-1,-.5,-.5,1,1,12],c:[110,82,46],rot:[0,-1.1,.35]},
 {id:'oarR',pivot:[8,6,0],box:[0,-.5,-.5,1,1,12],c:[110,82,46],rot:[0,1.1,-.35]},
]};
itemArt('oak_boat',(P,R)=>{for(let x=1;x<15;x++){const d=x<3?x-1:x>12?14-x:2;for(let y=8+2-d;y<13-Math.max(0,1-d);y++)P(x,y,y<9+2-d?[176,134,80]:vary([150,111,64],R,12));}for(let x=3;x<13;x++)P(x,13,[96,70,40]);});
shaped(['P P','PPP'],{P:PLANKS},B.oak_boat);CREATIVE_TABS[3].items.push(B.oak_boat);FUEL[B.oak_boat]=60;
function boatWaterLevel(p){
 const x=Math.floor(p.x),z=Math.floor(p.z);
 for(let y=Math.floor(p.y+.9);y>=Math.floor(p.y)-1;y--){if(BLOCKS[world.getBlock(x,y,z)]?.fluid!=='water')continue;return y+(BLOCKS[world.getBlock(x,y+1,z)]?.fluid==='water'?1:.875);}
 return null;
}
function tickBoat(e,dt,driven){
 const p=e.pos,v=e.vel,d=MOB_DEFS.boat,wl=boatWaterLevel(p),inWater=wl!==null;
 if(inWater){v.y+=((wl-.3)-p.y)*40*dt;v.y*=Math.exp(-7*dt);v.x*=Math.exp(-.9*dt);v.z*=Math.exp(-.9*dt);}
 else{v.y=Math.max(-30,v.y-28*dt);const f=e.onGround?Math.exp(-7*dt):Math.exp(-.4*dt);v.x*=f;v.z*=f;}
 if(driven){
  const fwd=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?.5:0);
  const acc=fwd*(inWater?11:2.2);v.x+=Math.sin(e.yaw)*acc*dt;v.z+=Math.cos(e.yaw)*acc*dt;
  const sp=Math.hypot(v.x,v.z),max=inWater?8:1.5;if(sp>max){v.x*=max/sp;v.z*=max/sp;}
  if(fwd){e.row=(e.row||0)+dt*7;}
 }
 const n=e.model?.nodes;if(n?.oarL){const r=e.row||0;n.oarL.rotation.set(Math.sin(r)*.5,-1.1+Math.cos(r)*.35,.35);n.oarR.rotation.set(Math.sin(r)*.5,1.1-Math.cos(r)*.35,-.35);}
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))*dt/.4)),sd=dt/steps;e.onGround=false;
 for(let k=0;k<steps;k++){const dy=v.y*sd,my=moveAxis(p,1,dy,d.w,d.h);if(my!==dy){if(dy<0)e.onGround=true;v.y=0;}
  const dx=v.x*sd,dz=v.z*sd;if(moveAxis(p,0,dx,d.w,d.h)!==dx)v.x*=-.2;if(moveAxis(p,2,dz,d.w,d.h)!==dz)v.z*=-.2;}
}
// Turning runs every frame (not on the 20 Hz tick) and turns the rider's view with the boat.
function steerBoat(e,dt){if(gameState!=='playing')return;const turn=(keys.has('KeyA')?1:0)-(keys.has('KeyD')?1:0);if(!turn)return;const r=turn*dt*(boatWaterLevel(e.pos)!==null?2.2:1.2);e.yaw+=r;player.yaw+=r;}
function tickBoatRide(e,dt){
 if(keys.has('ShiftLeft')||keys.has('ShiftRight')||e.dead||!entities.includes(e)){riding=null;player.pos.set(e.pos.x,e.pos.y+.7,e.pos.z);player.vel.set(0,0,0);player.fallStart=null;return;}
 tickBoat(e,dt,true);player.pos.set(e.pos.x,e.pos.y+RIDE_SEAT.boat,e.pos.z);player.vel.set(0,0,0);player.fallStart=null;player.onGround=true;
}
function placeBoat(){
 if(inv.heldId()!==B.oak_boat)return false;
 camera.getWorldDirection(_rd);const o=camera.position;
 for(let t=.5;t<=REACH;t+=.1){const x=o.x+_rd.x*t,y=o.y+_rd.y*t,z=o.z+_rd.z*t,id=world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z));
  if(id<0)return false;const b=BLOCKS[id];
  if(b?.fluid==='water'||b?.solid){const top=b.fluid==='water'?boatWaterLevel({x,y:Math.floor(y),z}):Math.floor(y)+1;
   const e=spawnMob('boat',Math.floor(x)+.5,(top??Math.floor(y)+1)-(b.fluid==='water'?.3:0),Math.floor(z)+.5,{persistent:true,yaw:player.yaw+Math.PI});
   if(!e){toast('Entity limit reached');return true;}if(player.mode==='survival')inv.consumeHeld();sfx.blockPlace(B.planks);return true;}}
 return false;
}
// Hitting a boat breaks it back into an item instead of hurting it like a mob.
{const _hurtMob=hurtMob;hurtMob=function(e,amount){
 if(e?.kind!=='boat')return _hurtMob(e,amount);if(e.dead||e.hurt>0)return false;
 e.hp-=amount;e.hurt=.25;sfx.blockBreak(B.planks);
 if(e.hp<=0){if(riding===e)riding=null;removeMob(e);if(player.mode==='survival'||net.role)spawnItem(B.oak_boat,1,e.pos.x,e.pos.y+.5,e.pos.z);}
 return true;};}
// Right-click: climb into the boat you're looking at (mobUse), or place one.
{const _living=livingInteract;livingInteract=function(){
 if(raycastMob()?.kind==='boat')return _living();
 if(placeBoat())return true;return _living();};}
/* =========================================================================
   47. URANIUM & ENRICHMENT — groundwork for the coming nuclear update.
       Uranium ore (generator 9+, y 4-52, a little rarer than iron; iron pickaxe)
       drops raw uranium. A furnace mills it into yellowcake (U3O8). The
       Enrichment Table is a gas-centrifuge cascade: powered by redstone, every
       12 s it splits 3 yellowcake into 1 enriched uranium (~3.5% U-235) and 2
       depleted uranium. Its state is an ordinary container (slots, burn =
       power cycles left, cook = seconds), so saving and multiplayer sync come
       for free; the host runs the cascade from updateFurnaces.
   ========================================================================= */
const ENRICH_POWER={[B.redstone]:1,[B.redstone_block]:9},ENRICH_TIME=12,ENRICH_FEED=3,ENRICH_DEPLETED=2;
function tickEnrichment(step){
 for(const c of world.containers.values()){
  if(c.type!=='enrichment'||world.getBlock(c.x,c.y,c.z)<0)continue;
  const [feed,pow,out,dep]=c.slots,was=c.cook||0;
  const room=(!out||out.id===B.enriched_uranium&&out.count<64)&&(!dep||dep.id===B.depleted_uranium&&dep.count<=64-ENRICH_DEPLETED);
  const can=feed?.id===B.yellowcake&&feed.count>=ENRICH_FEED&&room;
  if(can&&c.burn<=0&&pow&&ENRICH_POWER[pow.id]){c.burn=c.burnMax=ENRICH_POWER[pow.id];if(--pow.count<=0)c.slots[1]=null;}
  if(!can||c.burn<=0)c.cook=Math.max(0,was-step*2);   // the rotors spin down
  else{c.cook=was+step;
   if(c.cook>=ENRICH_TIME){c.cook=0;c.burn--;feed.count-=ENRICH_FEED;if(feed.count<=0)c.slots[0]=null;
    if(out)out.count++;else c.slots[2]=makeStack(B.enriched_uranium,1);if(dep)dep.count+=ENRICH_DEPLETED;else c.slots[3]=makeStack(B.depleted_uranium,ENRICH_DEPLETED);c.xp=(c.xp||0)+1.2;}}
  if(guiOpen&&guiData===c&&(c.cook||was))renderGui();
 }
}
function buildEnrichGui(panel){
 if(!$('enrichCss')){const st=document.createElement('style');st.id='enrichCss';st.textContent=`
  .cascade{position:absolute;background:#16191c;border:var(--g) solid #000;box-shadow:inset var(--g) var(--g) 0 #2c3136,inset calc(var(--g)*-1) calc(var(--g)*-1) 0 #0b0c0e;overflow:hidden}
  .cent{position:absolute;width:calc(var(--g)*7);background:linear-gradient(90deg,#3d4247,#cfd6dc 32%,#9aa2a9 55%,#4a5056 85%,#2e3236);box-shadow:0 0 0 var(--g) #0e1012}
  .cent::before{content:'';position:absolute;left:0;right:0;top:0;height:calc(var(--g)*3);background:#596068;border-bottom:var(--g) solid #22262a}
  .cent.run::after{content:'';position:absolute;inset:calc(var(--g)*3) 0 0 0;background:repeating-linear-gradient(90deg,transparent 0 calc(var(--g)*2),rgba(255,255,255,.38) calc(var(--g)*2) calc(var(--g)*3),transparent calc(var(--g)*3) calc(var(--g)*7));background-size:calc(var(--g)*7) 100%;animation:centSpin .18s linear infinite}
  @keyframes centSpin{to{background-position:calc(var(--g)*7) 0}}
  .cpipe{position:absolute;height:var(--g);background:#7d858c}
  .cled{position:absolute;width:calc(var(--g)*3);height:calc(var(--g)*3);background:#3a1010;border:var(--g) solid #000}
  .cled.on{background:#7cff5a;box-shadow:0 0 calc(var(--g)*3) #7cff5a}
  .cbar{position:absolute;background:#000;border:var(--g) solid #555}
  .cbar>div{position:absolute;left:0;bottom:0;top:0;width:0;background:linear-gradient(90deg,#b8e23a,#e6ff7a)}
  .cpow{position:absolute;width:calc(var(--g)*4);background:#200;border:var(--g) solid #000}
  .cpow>div{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(0deg,#a01010,#ff4a2a)}
  .cread{position:absolute;color:#d8f07a;font-size:calc(var(--g)*8);white-space:nowrap;text-shadow:var(--g) var(--g) 0 #1a2200}`;document.head.appendChild(st);}
 label(panel,8,7,'Enrichment Table');
 addSlot(panel,16,20,{arr:guiData.slots,i:0,kind:'enrich_feed',group:'enrich'},false,iconURL(B.yellowcake));
 addSlot(panel,16,56,{arr:guiData.slots,i:1,kind:'enrich_power',group:'enrich'},false,iconURL(B.redstone));
 el('div','cpow',{left:g(37),top:g(20),height:g(52)},panel,'<div></div>');
 const box=el('div','cascade',{left:g(46),top:g(16),width:g(80),height:g(46)},panel);
 for(let i=0;i<8;i++){const top=i%2?6:3;el('div','cent',{left:g(4+i*9.4),top:g(top),height:g(32+3-top+3)},box);}
 el('div','cpipe',{left:g(2),top:g(2),width:g(76)},box);el('div','cpipe',{left:g(2),top:g(43),width:g(76)},box);
 el('div','cled',{left:g(71),top:g(-1)},box);
 el('div','cbar',{left:g(46),top:g(64),width:g(80),height:g(5)},panel,'<div></div>');
 el('div','cread',{left:g(46),top:g(71)},panel,'');
 addSlot(panel,140,22,{arr:guiData.slots,i:2,kind:'output',group:'enrich'},true);
 addSlot(panel,144,56,{arr:guiData.slots,i:3,kind:'output',group:'enrich'});
 addInvSlots(panel,8,84);
}
function updateEnrichGui(){
 const c=guiData,root=$('gui');if(!c)return;const run=c.burn>0&&c.cook>0,f=Math.min(1,(c.cook||0)/ENRICH_TIME);
 for(const e of root.querySelectorAll('.cent'))e.classList.toggle('run',run);
 root.querySelector('.cled')?.classList.toggle('on',run);
 const bar=root.querySelector('.cbar>div');if(bar)bar.style.width=(f*100)+'%';
 const pw=root.querySelector('.cpow>div');if(pw)pw.style.height=(c.burnMax?Math.min(1,c.burn/c.burnMax)*100:0)+'%';
 const rd=root.querySelector('.cread');if(rd)rd.textContent=run?`U-235  ${(0.72+f*(3.5-0.72)).toFixed(2)}% → 3.50%`:c.slots[0]?.id===B.yellowcake&&c.slots[0].count<ENRICH_FEED?`Needs ${ENRICH_FEED} yellowcake`:!c.burn&&!c.slots[1]?'Needs redstone power':'Idle';
}
function buildUraniumTextures(){
 const steel=(P,R,base)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,x===0||y===0?[base[0]+28,base[1]+28,base[2]+28]:x===15||y===15?[base[0]-30,base[1]-30,base[2]-30]:vary(base,R,6));};
 makeTile('enrich_side',(P,R)=>{steel(P,R,[132,138,144]);
  for(let y=3;y<14;y++)for(let x=2;x<14;x++)P(x,y,vary([24,27,30],R,4));                            // viewing window
  for(const x0 of [3,7,11]){for(let y=4;y<13;y++){P(x0,y,vary([88,94,100],R,6));P(x0+1,y,vary([214,220,226],R,8));}P(x0,4,[150,156,162]);P(x0+1,4,[176,182,188]);}
  for(let x=1;x<15;x++){P(x,1,(x>>1)%2?[230,190,40]:[30,28,24]);}                                   // hazard stripe
  P(13,1,[124,255,90]);P(2,14,[60,64,68]);P(13,14,[60,64,68]);});
 makeTile('enrich_top',(P,R)=>{steel(P,R,[120,126,132]);
  for(let i=0;i<16;i++){const c=((i>>1)%2)?[226,186,36]:[28,26,22];P(i,0,c);P(i,15,c);P(0,i,c);P(15,i,c);}
  for(const [cx,cy] of [[5,5],[10.5,5],[5,10.5],[10.5,10.5]])for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x+.5-cx,y+.5-cy);if(d<2.6)P(x,y,d>1.8?[40,44,48]:d<.9?[220,226,232]:vary([168,174,180],R,8));}});
 makeTile('enrich_bottom',(P,R)=>steel(P,R,[86,90,96]));
 const lump=(P,R,base,speck,n)=>{blob(P,R,base,8,9,5.2,4.6,22);for(let k=0;k<n;k++){const x=4+((R()*9)|0),y=6+((R()*7)|0);if(((x-8)/5.2)**2+((y-9)/4.6)**2<.7)P(x,y,vary(speck,R,20));}};
 itemArt('raw_uranium',(P,R)=>lump(P,R,[58,62,50],[206,224,70],9));
 itemArt('yellowcake',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const h=12-Math.abs(x-7.5)*.9;if(y>=16-h*.75&&y<14)P(x,y,vary(y<16-h*.75+1.5?[250,224,90]:[226,190,46],R,26));}});
 itemArt('enriched_uranium',(P,R)=>{for(let y=2;y<14;y++)for(let x=5;x<11;x++){const edge=x===5||x===10||y===2||y===13;P(x,y,edge?[40,92,28]:vary(x<7?[176,255,120]:[110,220,70],R,16));}
  for(const y of [5,9])for(let x=5;x<11;x++)P(x,y,[60,130,40]);});
 itemArt('depleted_uranium',(P,R)=>{for(let y=5;y<12;y++)for(let x=2+(y-5)*.4|0;x<14-(y-5)*.4;x++)P(x,y,vary(y===5?[150,152,140]:y>9?[70,72,66]:[108,110,100],R,12));});
 // recipes, smelting and the creative inventory
 SMELT[B.raw_uranium]=B.yellowcake;SMELT[B.uranium_ore]=B.yellowcake;SMELT[B.deepslate_uranium_ore]=B.yellowcake;
 Object.assign(SMELT_XP,{[B.raw_uranium]:.9,[B.uranium_ore]:.9,[B.deepslate_uranium_ore]:.9});
 shaped(['RRR','RRR','RRR'],{R:[B.raw_uranium]},B.raw_uranium_block);shapeless([B.raw_uranium_block],B.raw_uranium,9);
 shaped(['IGI','RDR','III'],{I:[B.iron_ingot],G:[B.glass],R:[B.redstone],D:[B.diamond]},B.enrichment_table);
 CREATIVE_TABS[3].items.push(B.raw_uranium,B.yellowcake,B.enriched_uranium,B.depleted_uranium);
}
/* =========================================================================
   48. THE NETHER UPDATE — generator 10 Nether: five biomes, Nether Fortresses and
       Bastion Remnants (terrain in js/worldgen.js makeNether10), ruined portals in the
       overworld, Nether blocks and netherite, piglins (neutral to gold wearers, they
       barter for gold ingots), zombified piglins, hoglins, blazes, wither skeletons,
       magma cubes and rideable striders, structure loot, respawn anchors, fire
       charges, per-biome fog and floating spores/ash, and /locate.
       Mob tweaks shared with the overworld: ground mobs no longer walk off cliffs or
       into lava, and melee hits knock the player back.
   ========================================================================= */
const NETHER_FOG=[[.3,.075,.045],[.27,.04,.035],[.04,.05,.09],[.08,.17,.17],[.33,.3,.36]];   // wastes, crimson, warped, soul sand valley, basalt deltas
const NETHER_TINT=[[1,.65,.45],[1,.5,.42],[.6,.75,.95],[.6,.85,.9],[.9,.86,.95]];
const NETHER_SOILS=new Set([B.crimson_nylium,B.warped_nylium,B.soul_soil,B.netherrack,B.grass,B.dirt,B.podzol,B.moss_block,B.coarse_dirt,B.rooted_dirt]);
const armorMatOf=d=>d?.armorMat||ARMOR_MATS[Math.floor((d?.id-330)/4)]?.[0]||null;
ARMOR_TINT.netherite=0x4d4449;
function netherGenActive(){return world.dimension==='nether'&&gen?.BIOME_NAMES?.length===5;}

/* ---- tiles and icons ---- */
function buildNetherUpdateTextures(){
 const spores=(base,hi,lo)=>(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,vary(r<.18?hi:r<.32?lo:base,R,22));}};
 const side=(top,lo)=>(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x*7+y*3)%11<3?[91,43,37]:[128,64,49],R,28));
  for(let x=0;x<16;x++){const d=3+((R()*3)|0)+(x%5===2?2:0);for(let y=0;y<d;y++)P(x,y,vary(y===d-1?lo:top,R,20));}};
 makeTile('crimson_nylium_top',spores([132,24,26],[176,46,44],[92,12,18]));makeTile('crimson_nylium_side',side([138,26,28],[96,14,20]));
 makeTile('warped_nylium_top',spores([26,122,112],[44,160,138],[18,84,84]));makeTile('warped_nylium_side',side([30,124,112],[20,86,84]));
 const wart=(c,hi,lo)=>(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const b=Math.sin(x*1.3+y*.7)+Math.cos(y*1.1-x*.5);P(x,y,vary(b>1?hi:b<-1?lo:c,R,18));}};
 makeTile('wart_block',wart([118,12,14],[150,26,26],[82,6,8]));makeTile('warped_wart_block',wart([22,118,120],[40,150,144],[14,82,88]));
 makeTile('soul_soil',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x*3+y*5)%13<2?[52,40,32]:[76,58,46],R,18));for(let n=0;n<3;n++){const x=2+((R()*11)|0),y=2+((R()*11)|0);P(x,y,[44,32,26]);P(x+2,y,[44,32,26]);P(x+1,y+2,[44,32,26]);}});
 makeTile('nether_gold_ore',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x*7+y*3)%11<3?[91,43,37]:[128,64,49],R,28));for(let n=0;n<9;n++){const x=(R()*15)|0,y=(R()*15)|0;P(x,y,[255,222,90]);P(x+1,y,[236,180,40]);if(R()<.5)P(x,y+1,[200,140,30]);}});
 makeTile('ancient_debris_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const ring=Math.floor(Math.abs(Math.sin(x*.9+Math.sin(y*.45)*1.6))*3);P(x,y,vary([[96,64,56],[116,82,70],[78,52,46]][ring],R,12));}for(let x=0;x<16;x++){P(x,0,[70,46,42]);P(x,15,[70,46,42]);}});
 makeTile('ancient_debris_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=Math.hypot(x-7.5,y-7.5);P(x,y,vary(Math.floor(r)%3===0?[124,90,76]:Math.floor(r)%3===1?[94,64,56]:[80,54,48],R,12));}});
 const clear=P=>{for(let i=0;i<256;i++)P(i&15,i>>4,[0,0,0],0);};
 makeTile('crimson_fungus',(P,R)=>{clear(P);for(let y=8;y<16;y++)P(7+(y>12?1:0),y,vary([214,170,150],R,16));for(let y=3;y<9;y++)for(let x=3;x<13;x++)if(Math.hypot(x-7.5,(y-6.5)*1.5)<5)P(x,y,vary(y<5?[190,40,40]:[160,24,30],R,18));P(5,5,[255,180,80]);P(10,6,[255,180,80]);});
 makeTile('warped_fungus',(P,R)=>{clear(P);for(let y=8;y<16;y++)P(7+(y>12?1:0),y,vary([214,170,150],R,16));for(let y=3;y<9;y++)for(let x=3;x<13;x++)if(Math.hypot(x-7.5,(y-6.5)*1.5)<5)P(x,y,vary(y<5?[30,160,150]:[22,120,112],R,18));P(5,5,[255,140,60]);P(10,6,[255,140,60]);});
 const roots=(c)=>(P,R)=>{clear(P);for(let k=0;k<6;k++){let x=2+k*2+((R()*2)|0);const top=3+((R()*7)|0);for(let y=15;y>=top;y--){P(x,y,vary(c,R,24));if(R()<.25)x+=R()<.5?1:-1;}}};
 makeTile('crimson_roots',roots([150,28,40]));makeTile('warped_roots',roots([30,150,140]));
 makeTile('nether_sprouts',(P,R)=>{clear(P);for(let k=0;k<9;k++){const x=1+((R()*14)|0),h=2+((R()*5)|0);for(let y=15;y>15-h;y--)P(x+(y<12&&k%2?1:0),y,vary([24,160,140],R,30));}});
 const vines=(c,leaf,up)=>(P,R)=>{clear(P);for(const x0 of [4,10]){let x=x0;for(let y=0;y<16;y++){P(x,up?15-y:y,vary(c,R,20));if(y%3===1){P(x+1,up?15-y:y,vary(leaf,R,24));P(x-1,up?15-y:y,vary(leaf,R,24));}if(R()<.2)x+=R()<.5?1:-1;}}};
 makeTile('weeping_vines',vines([150,20,30],[190,40,40],false));makeTile('twisting_vines',vines([20,140,130],[40,180,160],true));
 makeTile('cracked_polished_blackstone_bricks',xTile(['bricks',[50,44,52],[28,24,30],2,1]));makeTile('chiseled_polished_blackstone',xTile(['chisel',[53,48,56]]));
 makeTile('netherite_block',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x===0||y===0||x===15||y===15;P(x,y,e?[40,34,38]:(x+y)%7===0?[96,86,92]:vary([66,58,63],R,10));}});
 makeTile('soul_torch',(P,R)=>{clear(P);for(let y=6;y<16;y++){P(7,y,vary([110,80,48],R,14));P(8,y,vary([90,64,38],R,14));}for(const [x,y,c] of [[7,4,[180,250,255]],[8,4,[120,220,240]],[7,5,[90,200,230]],[8,5,[60,170,210]],[7,3,[220,255,255]],[8,6,[40,90,110]],[7,6,[40,90,110]]])P(x,y,c);});
 makeTile('respawn_anchor_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const m=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));P(x,y,m<3?vary([120,40,200],R,30):m>6.5?[30,16,44]:vary([24,12,36],R,12));}});
 makeTile('respawn_anchor_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(R()<.5?[20,10,34]:[44,20,74],R,12));for(let x=2;x<14;x++){P(x,13,[255,210,110]);P(x,12,[200,150,60]);}for(let x=0;x<16;x++){P(x,0,[56,46,64]);P(x,15,[56,46,64]);}});
 // items
 artTile('item_netherite_scrap',T=>{T.rows(['..aaaa..','.abbbba.','abcbbbba','abbbbcba','.abbbba.','..aaaa..'],{a:[52,40,40],b:[106,80,72],c:[150,120,104]},4,5);});
 artTile('item_netherite_ingot',T=>IC.ingot(T,[72,64,68],[120,110,116],[44,38,42]));
 artTile('item_fire_charge',T=>IC.ball(T,[60,40,34],[255,170,60],[30,20,18],4.6,4.6));
 const recolor=(src,dst)=>{const c=TILE_CANVAS[src];if(!c)return;const d=c.getContext('2d').getImageData(0,0,16,16).data;
  makeTile(dst,(P)=>{for(let i=0;i<256;i++){const o=i*4,r=d[o],g=d[o+1],b=d[o+2],a=d[o+3];const cyan=g>r+25&&b>r+20,l=(r+g+b)/3;P(i&15,i>>4,cyan?[l*.42+18,l*.36+14,l*.4+16]:[r,g,b],a);}});};
 for(const [k] of TOOL_KINDS)recolor('item_diamond_'+k,'item_netherite_'+k);for(const k of ['helmet','chestplate','leggings','boots'])recolor('item_diamond_'+k,'item_netherite_'+k);
 const EGGS={piglin:[[226,150,130],[240,200,60]],piglin_brute:[[120,70,50],[240,200,60]],zombified_piglin:[[226,150,130],[90,120,70]],hoglin:[[190,120,96],[230,200,150]],blaze:[[240,180,40],[255,250,180]],wither_skeleton:[[30,30,32],[80,80,84]],magma_cube:[[60,10,10],[255,160,40]],strider:[[150,50,50],[90,80,90]]};
 for(const kind in EGGS){artTile('item_egg_'+kind,T=>IC.egg(T,EGGS[kind][0],EGGS[kind][1],mulberry32(hashStr(kind))));ITEMS[B['spawn_'+kind]].icon='egg_'+kind;}
 CREATIVE_TABS[0].items.push(B.wart_block,B.warped_wart_block,B.polished_blackstone,B.polished_blackstone_bricks,B.cracked_polished_blackstone_bricks,B.chiseled_polished_blackstone,B.nether_brick_fence,B.netherite_block,B.polished_blackstone_slab,B.polished_blackstone_stairs,B.polished_blackstone_brick_slab,B.polished_blackstone_brick_stairs,B.red_nether_brick_slab,B.red_nether_brick_stairs);
 CREATIVE_TABS[1].items.push(B.crimson_nylium,B.warped_nylium,B.soul_soil,B.nether_gold_ore,B.ancient_debris,B.crimson_fungus,B.warped_fungus,B.crimson_roots,B.warped_roots,B.nether_sprouts,B.weeping_vines,B.twisting_vines);
 CREATIVE_TABS[2].items.push(B.soul_torch,B.respawn_anchor);
 CREATIVE_TABS[3].items.push(B.netherite_scrap,B.netherite_ingot,...TOOL_KINDS.map(([k])=>B['netherite_'+k]),B.netherite_helmet,B.netherite_chestplate,B.netherite_leggings,B.netherite_boots,B.fire_charge,...Object.keys(EGGS).map(k=>B['spawn_'+k]));
}
Object.keys({piglin:0,piglin_brute:0,zombified_piglin:0,hoglin:0,blaze:0,wither_skeleton:0,magma_cube:0,strider:0}).forEach((kind,i)=>defItem(470+i,'spawn_'+kind,{label:'Spawn '+kind.replaceAll('_',' '),icon:'egg',spawn:kind}));

/* ---- recipes and smelting ---- */
Object.assign(SMELT,{[B.ancient_debris]:B.netherite_scrap,[B.nether_gold_ore]:B.gold_ingot,[B.polished_blackstone_bricks]:B.cracked_polished_blackstone_bricks});
shapeless([B.netherite_scrap,B.netherite_scrap,B.netherite_scrap,B.netherite_scrap,B.gold_ingot,B.gold_ingot,B.gold_ingot,B.gold_ingot],B.netherite_ingot);
shaped(['III','III','III'],{I:[B.netherite_ingot]},B.netherite_block);shapeless([B.netherite_block],B.netherite_ingot,9);
for(const k of [...TOOL_KINDS.map(t=>t[0]),'helmet','chestplate','leggings','boots']){shapeless([B['diamond_'+k],B.netherite_ingot],B['netherite_'+k]);RECIPES[RECIPES.length-1].upgrade=true;}
shaped(['WWW','WWW','WWW'],{W:[B.nether_wart]},B.wart_block);
shaped(['C','S','O'],{C:[B.coal],S:[B.stick],O:[B.soul_sand,B.soul_soil]},B.soul_torch,4);
shaped(['CCC','GGG','CCC'],{C:[B.crying_obsidian],G:[B.glowstone]},B.respawn_anchor);
shaped(['NBN','NBN'],{N:[B.nether_bricks],B:[B.nether_brick]},B.nether_brick_fence,6);
shapeless([B.blaze_powder,B.coal,B.gunpowder],B.fire_charge,3);
shaped(['BB','BB'],{B:[B.blackstone]},B.polished_blackstone,4);shaped(['PP','PP'],{P:[B.polished_blackstone]},B.polished_blackstone_bricks,4);
shaped(['S','S'],{S:[B.polished_blackstone_slab]},B.chiseled_polished_blackstone);shaped(['GGG','GGG','GGG'],{G:[B.gold_nugget]},B.gold_ingot);
// An upgrade keeps the diamond item's enchantments and its share of durability left.
function upgradeResult(r,grid){const src=grid.find(s=>s&&ITEMS[s.id]&&s.id!==B.netherite_ingot),out=makeStack(r.out,1,src&&{en:src.en}),max=ITEMS[r.out].durability,old=ITEMS[src?.id]?.durability;
 if(src&&old&&src.d!==undefined)out.d=Math.max(1,Math.round(src.d/old*max));return out;}

/* ---- mobs ---- */
Object.assign(MOB_DEFS,{
 piglin:{hp:16,w:.3,h:1.9,speed:2.2,color:[226,150,130],hostile:true,neutral:'gold',loot:[['gold_nugget',2]]},
 piglin_brute:{hp:50,w:.3,h:1.9,speed:2.3,color:[120,70,50],hostile:true,loot:[['gold_nugget',4]]},
 zombified_piglin:{hp:20,w:.3,h:1.9,speed:2,color:[226,150,130],hostile:true,fireImmune:true,neutral:'anger',loot:[['rotten_flesh',1],['gold_nugget',1]]},
 hoglin:{hp:40,w:.65,h:1.4,speed:2.1,color:[190,120,96],hostile:true,loot:[['raw_pork',3],['leather',1]]},
 blaze:{hp:20,w:.3,h:1.8,speed:2.2,color:[240,180,40],hostile:true,flying:true,hover:true,fireImmune:true,loot:[['blaze_rod',1]]},
 wither_skeleton:{hp:20,w:.35,h:2.4,speed:2.1,color:[40,40,42],hostile:true,fireImmune:true,loot:[['coal',1],['bone',2]]},
 magma_cube:{hp:4,w:.26,h:.5,speed:2,color:[60,10,10],hostile:true,fireImmune:true,loot:[]},
 strider:{hp:20,w:.45,h:1.7,speed:1.6,color:[150,50,50],fireImmune:true,food:'warped_fungus',loot:[['string',3]]},
});
const NETHER_KINDS=new Set(['piglin','piglin_brute','zombified_piglin','hoglin','blaze','wither_skeleton','magma_cube','strider']);
const pigHead=(skin,dark,eye=[60,40,30])=>({front:facePainter({eyes:[[1,3,C.white,eye],[7,3,eye,C.white]],extra:(P,w,h)=>{rectP(P,0,0,w,1,dark);rectP(P,2,6,2,1,[250,230,200]);rectP(P,w-4,6,2,1,[250,230,200]);}})});
function piglinSpec(o){return {scale:.95,parts:[
 {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:o.shirt,n:10,f:{sides:(P,w,h,R)=>{rectP(P,0,h-3,w,1,o.belt);if(o.rot)for(let i=0;i<5;i++)P(R()*w,R()*h,o.rot);}}},
 {id:'head',pivot:[0,24,0],box:[-5,0,-4,10,8,8],c:o.skin,n:12,f:{...pigHead(o.skin,o.dark,o.eye),top:(P,w,h,R)=>{if(o.rot)for(let i=0;i<6;i++)P(R()*w,R()*h,o.rot);}}},
 {id:'snout',parent:'head',pivot:[0,0,4],box:[-2,1,0,4,3,1],c:o.snout,n:6,f:{front:(P)=>{P(0,1,[110,60,60]);P(3,1,[110,60,60]);}}},
 {id:'earR',parent:'head',pivot:[-5,6,0],box:[-1,-5,-2,1,5,4],c:o.skin,rot:[0,0,-.5],limb:{idle:true,amp:.15,axis:'z'}},
 {id:'earL',parent:'head',pivot:[5,6,0],box:[0,-5,-2,1,5,4],c:o.skin,rot:[0,0,.5],limb:{idle:true,amp:.15,axis:'z',phase:1}},
 {id:'armR',pivot:[-6,22,0],box:[-2,-10,-2,4,12,4],c:o.skin,rot:[-.35,0,0],limb:{amp:.25,phase:0},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,o.shirt),top:(P,w,h)=>rectP(P,0,0,w,h,o.shirt)}},
 {id:'armL',pivot:[6,22,0],box:[-2,-10,-2,4,12,4],c:o.skin,limb:{amp:.5,phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,o.shirt),top:(P,w,h)=>rectP(P,0,0,w,h,o.shirt)}},
 {id:'weapon',parent:'armR',pivot:[0,-10,0],rot:[-1.15,0,0],box:o.axe?[-.5,-9,-.5,1,10,1]:[-.5,-10,-.5,1,10,1],c:o.axe?[110,80,48]:[244,206,70],n:12},
 ...(o.axe?[{id:'axehead',parent:'weapon',pivot:[0,-8,0],box:[-.6,-1,-.5,1.2,4,4],c:[244,206,70]}]:[{id:'guard',parent:'weapon',pivot:[0,-2,0],box:[-2,-1,-.5,4,1,1],c:[200,160,40]}]),
 {id:'crossbow',parent:'armL',pivot:[0,-10,0],box:[-4,-1,-1,8,2,3],c:[120,86,52],hidden:true},
 {id:'gold',parent:'armL',pivot:[0,-10,0],box:[-1.5,-1,-1.5,3,2,3],c:[250,214,70],hidden:true},
 {id:'legR',pivot:[-2,12,0],box:[-2,-12,-2,4,12,4],c:o.pants,limb:{phase:0},f:{sides:(P,w,h)=>rectP(P,0,h-2,w,2,[50,36,26])}},
 {id:'legL',pivot:[2,12,0],box:[-2,-12,-2,4,12,4],c:o.pants,limb:{phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,h-2,w,2,[50,36,26])}},
]};}
Object.assign(MOB_SPECS,{
 piglin:piglinSpec({skin:[228,152,132],dark:[176,96,86],snout:[244,174,156],shirt:[132,96,60],belt:[240,200,60],pants:[96,66,44]}),
 piglin_brute:piglinSpec({skin:[220,140,120],dark:[60,40,30],snout:[236,160,140],shirt:[44,34,30],belt:[240,200,60],pants:[52,40,34],axe:true,eye:[140,30,30]}),
 zombified_piglin:piglinSpec({skin:[214,134,120],dark:[120,150,80],snout:[230,150,136],shirt:[110,90,62],belt:[160,150,120],pants:[88,70,52],rot:[110,150,90],eye:[200,220,120]}),
 hoglin:{parts:[
  {id:'body',pivot:[0,10,0],box:[-7,0,-11,14,11,22],c:[184,116,92],f:{all:(P,w,h,R)=>{for(let i=0;i<w*h/7;i++)P(R()*w,R()*h,[160,96,74]);}}},
  {id:'mane',pivot:[0,21,-4],box:[-1.5,0,-6,3,4,16],c:[226,196,144],n:20},
  {id:'head',pivot:[0,15,10],box:[-6,-9,0,12,9,9],c:[176,108,86],rot:[.45,0,0],f:{front:(P,w,h)=>{rectP(P,1,2,2,1,[40,20,20]);rectP(P,w-3,2,2,1,[40,20,20]);rectP(P,3,h-3,w-6,2,[214,150,130]);}}},
  {id:'tuskL',parent:'head',pivot:[0,0,0],box:[5,-7,8,1,5,1],c:[240,236,220]},{id:'tuskR',parent:'head',pivot:[0,0,0],box:[-6,-7,8,1,5,1],c:[240,236,220]},
  {id:'earL',parent:'head',pivot:[6,-1,2],box:[0,-1,-1,5,1,3],c:[176,108,86]},{id:'earR',parent:'head',pivot:[-6,-1,2],box:[-5,-1,-1,5,1,3],c:[176,108,86]},
  ...[[4,7,0],[-4,7,Math.PI],[4,-7,Math.PI],[-4,-7,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,10,z],box:[-2.5,-10,-2.5,5,10,5],c:[150,90,72],limb:{phase:ph,amp:.5},f:{sides:(P,w,h)=>rectP(P,0,h-2,w,2,[70,50,44])}})),
 ]},
 blaze:{head:'head',parts:[
  {id:'head',pivot:[0,18,0],box:[-4,0,-4,8,8,8],c:[236,178,40],f:{front:(P)=>{rectP(P,1,3,2,1,[60,30,10]);rectP(P,5,3,2,1,[60,30,10]);rectP(P,2,6,4,1,[200,110,20]);}}},
  {id:'ring1',pivot:[0,14,0],box:[0,0,0,0,0,0],c:[0,0,0]},{id:'ring2',pivot:[0,6,0],box:[0,0,0,0,0,0],c:[0,0,0]},
  ...[0,1,2,3].map(i=>({id:'r1_'+i,parent:'ring1',pivot:[Math.sin(i*Math.PI/2)*7,0,Math.cos(i*Math.PI/2)*7],box:[-1,-4,-1,2,8,2],c:[250,200,60],limb:{idle:true,amp:.25,phase:i,axis:'x'}})),
  ...[0,1,2,3].map(i=>({id:'r2_'+i,parent:'ring2',pivot:[Math.sin(i*Math.PI/2+.8)*5,0,Math.cos(i*Math.PI/2+.8)*5],box:[-1,-4,-1,2,8,2],c:[240,170,40],limb:{idle:true,amp:.25,phase:i+2,axis:'z'}})),
 ]},
 wither_skeleton:{scale:1.2,parts:[
  {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:[22,22,24],n:6,f:{front:(P,w,h,R)=>{rectP(P,3,0,2,h,[54,54,58]);for(let y=1;y<h-3;y+=2)rectP(P,0,y,w,1,vary([50,50,54],R,8));}}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,8,8],c:[48,48,52],n:10,f:{front:facePainter({extra:(P)=>{rectP(P,1,3,2,2,[10,10,10]);rectP(P,5,3,2,2,[10,10,10]);P(4,5,[20,20,20]);for(let x=1;x<7;x++)P(x,7,x%2?[16,16,16]:[60,60,64]);}})}},
  {id:'armR',pivot:[-5,22,0],box:[-1,-11,-1,2,12,2],c:[50,50,54],rot:[-.5,0,0],limb:{amp:.2}},
  {id:'armL',pivot:[5,22,0],box:[-1,-11,-1,2,12,2],c:[50,50,54],limb:{amp:.4,phase:Math.PI}},
  {id:'sword',parent:'armR',pivot:[0,-11,0],box:[-.5,-10,-.5,1,10,1],c:[140,140,140]},
  {id:'legR',pivot:[-2,12,0],box:[-1,-12,-1,2,12,2],c:[50,50,54],limb:{phase:0}},
  {id:'legL',pivot:[2,12,0],box:[-1,-12,-1,2,12,2],c:[50,50,54],limb:{phase:Math.PI}},
 ]},
 magma_cube:{head:'top',scale:.5,parts:[
  {id:'base',pivot:[0,0,0],box:[-8,0,-8,16,8,16],c:[70,14,10],n:14,f:{sides:(P,w,h)=>{for(let y=1;y<h;y+=3)rectP(P,0,y,w,1,[200,70,16]);},top:(P,w,h)=>rectP(P,3,3,w-6,h-6,[255,150,40])}},
  {id:'top',pivot:[0,8,0],box:[-8,0,-8,16,8,16],c:[66,12,10],n:14,f:{sides:(P,w,h)=>{for(let y=1;y<h;y+=3)rectP(P,0,y,w,1,[190,60,14]);},front:(P,w,h)=>{rectP(P,3,2,3,2,[255,220,90]);rectP(P,10,2,3,2,[255,220,90]);for(let y=5;y<h;y+=3)rectP(P,0,y,w,1,[190,60,14]);}}},
 ]},
 strider:{scale:.9,parts:[
  {id:'body',pivot:[0,16,0],box:[-8,0,-8,16,14,16],c:[156,52,52],n:14,f:{front:(P,w,h)=>{rectP(P,3,4,3,3,[30,10,10]);rectP(P,10,4,3,3,[30,10,10]);rectP(P,4,5,1,1,[255,200,120]);rectP(P,11,5,1,1,[255,200,120]);rectP(P,5,10,6,1,[90,24,24]);},top:(P,w,h,R)=>{for(let i=0;i<20;i++)P(R()*w,R()*h,[190,70,60]);}}},
  ...[0,1,2,3,4,5].map(i=>({id:'hair'+i,parent:'body',pivot:[-6+(i%3)*6,14,i<3?-4:4],box:[-.5,0,-.5,1,6,1],c:[90,70,90],limb:{idle:true,amp:.35,phase:i,axis:i%2?'x':'z'}})),
  {id:'saddle',parent:'body',pivot:[0,14,0],box:[-5,0,-5,10,1,10],c:[120,70,40],hidden:true},
  {id:'legR',pivot:[-4,16,0],box:[-2,-16,-2,4,16,4],c:[96,82,96],limb:{phase:0,amp:.6}},
  {id:'legL',pivot:[4,16,0],box:[-2,-16,-2,4,16,4],c:[96,82,96],limb:{phase:Math.PI,amp:.6}},
 ]},
});
for(const k of NETHER_KINDS)makeTile('mob_'+k,(P,R)=>{for(let i=0;i<256;i++)P(i&15,i>>4,vary(MOB_DEFS[k].color,R,24));});

// shared AI helpers
const _ahead=new THREE.Vector3();
function targetHeld(T){return T.pos===player.pos?inv.heldId():(T.held|0);}
function wearsGold(){return armorSlots.some(s=>s&&ITEMS[s.id]?.name?.startsWith('golden_'));}
// Would a step in the direction of travel walk this mob into lava or off a ledge (> 3 blocks)?
function unsafeStep(e){
 const d=MOB_DEFS[e.kind];if(d.flying||e.kind==='strider'||!e.onGround)return false;
 const sp=Math.hypot(e.vel.x,e.vel.z);if(sp<.05)return false;
 const r=d.w*mobScale(e)+.45,x=Math.floor(e.pos.x+e.vel.x/sp*r),z=Math.floor(e.pos.z+e.vel.z/sp*r),y=Math.floor(e.pos.y+.05);
 const at=yy=>world.getBlock(x,yy,z),fl=yy=>BLOCKS[at(yy)]?.fluid;
 if(at(y)<0)return true;
 if(!d.fireImmune&&(fl(y)==='lava'||fl(y-1)==='lava'))return true;
 if(BLOCKS[at(y)]?.solid)return false;          // a wall or a step up: physics handles it
 for(let k=1;k<=3;k++){const id=at(y-k);if(id<0)return true;if(BLOCKS[id]?.solid||BLOCKS[id]?.fluid==='water')return false;if(BLOCKS[id]?.fluid==='lava')return !d.fireImmune;}
 return true;
}
function chase(e,T,speed){const p=e.pos,pp=T.pos;e.yaw=Math.atan2(pp.x-p.x,pp.z-p.z);if(speed>0&&!MOB_DEFS[e.kind].flying&&!navYaw(e,pp.x,pp.y,pp.z))speed=0;e.vel.x=Math.sin(e.yaw)*speed;e.vel.z=Math.cos(e.yaw)*speed;}
function wander(e,dt,speed){e.aiT-=dt;if(e.aiT<=0){e.aiT=2+Math.random()*3;e.yaw+=(Math.random()-.5)*2.5;e.moving=Math.random()<.6;}const s=e.moving?speed:0;e.vel.x=Math.sin(e.yaw)*s;e.vel.z=Math.cos(e.yaw)*s;}
// Seen targets are remembered for a few seconds, so mobs path around corners after them.
function sight(e,T,d,range=28){e.sightT=(e.sightT||0)-.05;if(e.sightT<=0){const p=e.pos,pp=T.pos;e.sightT=.4;e.sees=p.distanceToSquared(pp)<range*range&&clearSight(p.x,p.y+d.h*.8,p.z,pp.x,pp.y+1,pp.z);}
 const live=T.mode!=='creative'&&T.active;if(e.sees&&live)e.memT=8;else e.memT=Math.max(0,(e.memT||0)-.05);return live&&(e.sees||e.memT>0&&e.pos.distanceToSquared(T.pos)<(range+8)**2);}
function melee(e,T,dist2,dmg,reach=2.5){if(e.sees&&dist2<reach*reach&&Math.abs(T.pos.y-e.pos.y)<2&&e.attackT<=0){e.attackT=1;e.swing=.3;T.hurt(dmg,e.kind,e.pos);return true;}return false;}
function angerNearby(kind,center,radius,time,kinds){for(const o of entities){if(o.dead||!(kinds||[kind]).includes(o.kind))continue;if(o.pos.distanceToSquared(center)<radius*radius)o.angryT=Math.max(o.angryT||0,time);}}
const BARTER=[[B.obsidian,1,1,40],[B.crying_obsidian,1,3,40],[B.fire_resistance_potion,1,1,8],[B.nether_quartz,5,12,20],[B.string,3,9,20],[B.leather,2,4,20],[B.soul_sand,2,8,40],[B.nether_brick,2,8,40],[B.gravel,8,16,40],[B.blackstone,8,16,40],[B.iron_nugget,10,36,10],[B.arrow,6,12,40],[B.magma_cream,2,4,10],[B.glowstone_dust,2,6,20],[B.netherite_scrap,1,1,1],[B.ender_pearl??B.blaze_powder,1,2,10],[B.fire_charge,1,1,20],[B.gold_nugget,4,10,10]];
function barterLoot(){const tot=BARTER.reduce((a,b)=>a+(b[0]?b[3]:0),0);let r=Math.random()*tot;for(const [id,lo,hi,w] of BARTER){if(!id)continue;if((r-=w)<0)return [id,lo+((Math.random()*(hi-lo+1))|0)];}return [B.gravel,8];}
function tossToward(id,n,e){const p=e.pos,pp=e.barterTo||player.pos,dx=pp.x-p.x,dz=pp.z-p.z,l=Math.hypot(dx,dz)||1;const it=spawnItem(id,n,p.x+dx/l*.6,p.y+1.2,p.z+dz/l*.6,true);if(it?.vel)it.vel.set(dx/l*3,3,dz/l*3);}

const NETHER_AI={
 piglin(e,dt,T,dist2){const d=MOB_DEFS[e.kind],seen=sight(e,T,d);
  if(e.admireT>0){e.admireT-=dt;e.vel.x=e.vel.z=0;if(e.admireT<=0){const [id,n]=barterLoot();tossToward(id,n,e);sfx.mob('piglin');}return;}
  // pick up gold ingots lying nearby (thrown with Q)
  if(entityClock.tick%5===0&&!(e.angryT>0))for(const it of itemEntities){if(it.id!==B.gold_ingot||it.pos.distanceToSquared(e.pos)>2.2)continue;if(it.count>1)it.count--;else removeItem(it);e.admireT=6;e.barterTo=null;sfx.pop();return;}
  const hostile=e.angryT>0||(seen&&(T.pos===player.pos?!wearsGold():!T.gold));
  if(seen&&hostile){
   if(e.ranged){const want=dist2<36?-d.speed*.6:dist2>100?d.speed:0;chase(e,T,want);e.yaw=Math.atan2(T.pos.x-e.pos.x,T.pos.z-e.pos.z);
    if(e.sees&&e.attackT<=0&&dist2<400){e.attackT=2.6;const p=e.pos,pp=T.pos,dx=pp.x-p.x,dz=pp.z-p.z,dy=pp.y+1.1-(p.y+1.5),l=Math.hypot(dx,dy,dz)||1;spawnArrow(p.x,p.y+1.5,p.z,dx/l*20,(dy/l+Math.sqrt(dist2)/420)*20,dz/l*20,'hostile');sfx.shoot();}}
   else{chase(e,T,d.speed);melee(e,T,dist2,5);}
  }else if(seen&&targetHeld(T)===B.gold_ingot&&dist2<64){chase(e,T,dist2>6?d.speed*.6:0);}
  else wander(e,dt,d.speed*.35);
 },
 piglin_brute(e,dt,T,dist2){const d=MOB_DEFS[e.kind];if(sight(e,T,d,20)){chase(e,T,d.speed);melee(e,T,dist2,8);}else wander(e,dt,d.speed*.3);},
 zombified_piglin(e,dt,T,dist2){const d=MOB_DEFS[e.kind];if(e.angryT>0&&sight(e,T,d,40)){chase(e,T,d.speed);melee(e,T,dist2,5);}else wander(e,dt,d.speed*.3);},
 hoglin(e,dt,T,dist2){const d=MOB_DEFS[e.kind],seen=sight(e,T,d,20);
  const repelled=targetHeld(T)===B.warped_fungus;
  if(seen&&repelled&&dist2<64){chase(e,T,-d.speed*.8);return;}
  if(e.love>0)return hoglinLove(e,dt);
  if(seen){chase(e,T,dist2<4?d.speed*.4:d.speed);if(melee(e,T,dist2,6,2.6)&&T.pos===player.pos&&!(player.mode==='creative')){player.vel.y=Math.max(player.vel.y,9);}}else wander(e,dt,d.speed*.3);
 },
 blaze(e,dt,T,dist2){const d=MOB_DEFS[e.kind],p=e.pos,seen=sight(e,T,d,32);
  const floorY=(()=>{for(let y=Math.floor(p.y);y>Math.floor(p.y)-12;y--)if(BLOCKS[world.getBlock(Math.floor(p.x),y,Math.floor(p.z))]?.solid)return y+1;return p.y-12;})();
  let wantY=floorY+1.5+Math.sin(e.age*.8)*.8;
  if(seen){wantY=Math.max(wantY,T.pos.y+1+Math.sin(e.age)*1.2);chase(e,T,dist2<64?0:dist2>196?d.speed:d.speed*.4);e.yaw=Math.atan2(T.pos.x-p.x,T.pos.z-p.z);
   if(e.sees&&e.attackT<=0){e.attackT=4.5;e.volley=3;e.volleyT=.6;sfx.fuse();}
   if(e.volley>0&&(e.volleyT-=dt)<=0){e.volley--;e.volleyT=.32;const dx=T.pos.x-p.x+(Math.random()-.5),dy=T.pos.y+1-(p.y+1.4),dz=T.pos.z-p.z+(Math.random()-.5),l=Math.hypot(dx,dy,dz)||1;spawnSmallFire(p.x,p.y+1.4,p.z,dx/l*14,dy/l*14,dz/l*14);}
  }else wander(e,dt,d.speed*.4);
  e.vel.y=clamp((wantY-p.y)*2,-3,3);
  if(entityClock.tick%3===0)emitParticle(p.x+(Math.random()-.5)*.8,p.y+.4+Math.random(),p.z+(Math.random()-.5)*.8,0,.6,0,TEX.lava_still??0);
 },
 wither_skeleton(e,dt,T,dist2){const d=MOB_DEFS[e.kind];if(sight(e,T,d,20)){chase(e,T,d.speed);if(melee(e,T,dist2,7,2.8)&&T.pos===player.pos&&player.mode!=='creative'){player.effects=player.effects||{};player.effects.wither=Math.max(player.effects.wither||0,8);}}else wander(e,dt,d.speed*.3);},
 magma_cube(e,dt,T,dist2){const d=MOB_DEFS[e.kind],s=e.size||1,seen=sight(e,T,d,20);
  e.hopT=(e.hopT||0)-dt;
  if(e.onGround){e.vel.x*=.5;e.vel.z*=.5;e.squash=Math.max(0,(e.squash||0)-dt*3);
   if(e.hopT<=0){e.hopT=seen?.9+Math.random()*.6:2+Math.random()*3;if(seen)e.yaw=Math.atan2(T.pos.x-e.pos.x,T.pos.z-e.pos.z);else e.yaw+=(Math.random()-.5)*2;
    const sp=(seen?3.2:1.5)+s*.4;e.hopVX=Math.sin(e.yaw)*sp;e.hopVZ=Math.cos(e.yaw)*sp;e.vel.y=6+s*1.2;e.onGround=false;e.squash=1;}
   else{e.hopVX=e.hopVZ=0;}}
  e.vel.x=e.hopVX||0;e.vel.z=e.hopVZ||0;
  const reach=.7+s*.45;if(seen&&dist2<reach*reach&&Math.abs(T.pos.y-e.pos.y)<1.5+s*.5&&e.attackT<=0){e.attackT=1;T.hurt(s>=4?6:s>=2?4:3,'magma_cube',e.pos);}
 },
};
function hoglinLove(e,dt){const d=MOB_DEFS.hoglin;for(const o of entities){if(o===e||o.kind!=='hoglin'||o.love<=0||o.dead)continue;const dd=o.pos.distanceToSquared(e.pos);if(dd<144){chase(e,{pos:o.pos},d.speed*.5);}
  if(dd<3&&entities.length<ENTITY_LIMIT){const b=spawnMob('hoglin',e.pos.x,e.pos.y,e.pos.z,{baby:1200,persistent:true});if(b){e.love=o.love=0;e.breedCD=o.breedCD=300;sfx.pop();}}return;}wander(e,dt,d.speed*.3);}

// Blaze fireballs: small, fast, no gravity, set you alight, never break blocks.
let smallFireGeo=null,smallFireMat=null;
function spawnSmallFire(x,y,z,vx,vy,vz){const e=spawnArrow(x,y,z,vx,vy,vz,'smallfire');if(!e)return null;
 if(!smallFireMat){const t=new THREE.CanvasTexture(TILE_CANVAS.lava_still||TILE_CANVAS.magma_block);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;smallFireMat=new THREE.MeshBasicMaterial({map:t,color:0xffd080});smallFireGeo=new THREE.BoxGeometry(.22,.22,.22);}
 e.mesh.geometry=smallFireGeo;e.mesh.material=smallFireMat;return e;}

// Wrap the hostile tick: Nether kinds use NETHER_AI, then every ground mob gets the lava / ledge check.
{const _th=tickHostile;tickHostile=function(e,dt,dist){
 const ai=NETHER_AI[e.kind];e.angryT=Math.max(0,(e.angryT||0)-dt);
 if(ai){const T=hostileTarget(e.pos);e.attackT=Math.max(0,(e.attackT||0)-dt);ai(e,dt,T,e.pos.distanceToSquared(T.pos));applyKnock(e,dt);}
 else _th(e,dt,dist);
 if(unsafeStep(e)&&!(Math.abs(e.knockX||0)>1||Math.abs(e.knockZ||0)>1)){e.vel.x=e.vel.z=0;if(!e.sees){e.yaw+=Math.PI*(.6+Math.random()*.8);e.aiT=.5;}}
};}
// Passive and neutral wanderers (animals, villagers, striders) also stop at cliff edges and lava.
{const _mp=mobPhysics;mobPhysics=function(e,dt){const d=MOB_DEFS[e.kind];
 if(!d.hostile&&!d.boat&&riding!==e&&unsafeStep(e)&&!(Math.abs(e.knockX||0)>1||Math.abs(e.knockZ||0)>1)&&!e.panic){e.vel.x=e.vel.z=0;e.yaw+=Math.PI*.8;e.aiT=.4;}
 if(e.kind==='strider'){if(riding===e){e.vel.x*=.55;e.vel.z*=.55;}else if(!e.panic){strideAI(e,dt);}}
 _mp(e,dt);
 if(e.kind==='strider'){const p=e.pos,id=world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));if(BLOCKS[id]?.fluid==='lava'){p.y=Math.floor(p.y)+1;e.vel.y=0;e.onGround=true;}e.cold=!(BLOCKS[world.getBlock(Math.floor(p.x),Math.floor(p.y-.1),Math.floor(p.z))]?.fluid==='lava');}
};}
// Striders prefer lava: on land they head for the nearest lava they can see nearby.
function strideAI(e,dt){if(entityClock.tick%20!==(e.nid||0)%20)return;if(!e.cold)return;const p=e.pos;let best=null,bd=1e9;
 for(let dz=-6;dz<=6;dz+=2)for(let dx=-6;dx<=6;dx+=2){for(let dy=-2;dy<=1;dy++){const id=world.getBlock(Math.floor(p.x)+dx,Math.floor(p.y)+dy,Math.floor(p.z)+dz);if(BLOCKS[id]?.fluid==='lava'){const dd=dx*dx+dz*dz;if(dd<bd){bd=dd;best=[dx,dz];}break;}}}
 if(best){e.yaw=Math.atan2(best[0],best[1]);e.moving=true;e.aiT=1.5;}}

// Ledges are dangerous for players on striders too: dismount onto the nearest safe ground.
{const _tr=tickRiding;tickRiding=function(e,dt){
 if(e.kind==='strider'&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||e.dead)){riding=null;const p=e.pos;
  for(let r=1;r<=4;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){const x=Math.floor(p.x)+dx,z=Math.floor(p.z)+dz;for(let dy=2;dy>=-1;dy--){const y=Math.floor(p.y)+dy;if(BLOCKS[world.getBlock(x,y-1,z)]?.solid&&!BLOCKS[world.getBlock(x,y-1,z)]?.fluid&&world.getBlock(x,y,z)===0&&world.getBlock(x,y+1,z)===0){player.pos.set(x+.5,y,z+.5);player.vel.set(0,0,0);return;}}}
  player.pos.set(p.x,p.y+1.2,p.z);player.vel.set(0,0,0);return;}
 _tr(e,dt);};}

// Hits: piglins and zombified piglins call their friends; magma cubes split; piglins hold a grudge.
{const _hm=hurtMob;hurtMob=function(e,amount){
 const ok=_hm(e,amount);if(!ok||!e)return ok;
 if(e.kind==='zombified_piglin')angerNearby('zombified_piglin',e.pos,24,40);
 if(e.kind==='piglin'||e.kind==='piglin_brute'){angerNearby('piglin',e.pos,16,30,['piglin','piglin_brute']);e.admireT=0;}
 if(e.kind==='hoglin'||e.kind==='strider')e.angryT=20;
 if(e.kind==='magma_cube'&&e.hp<=0&&e.dead){const s=e.size||1;
  if(s>1&&net.role!=='client')for(let i=0;i<2+((Math.random()*2)|0);i++)spawnMob('magma_cube',e.pos.x+(Math.random()-.5)*.6,e.pos.y+.2,e.pos.z+(Math.random()-.5)*.6,{size:s/2,hp:s*s/4*4});
  else if(s===1&&Math.random()<.5)spawnItem(B.magma_cream,1,e.pos.x,e.pos.y+.3,e.pos.z,true);}
 if(e.kind==='wither_skeleton'&&e.hp<=0&&Math.random()<.08)spawnItem(B.stone_sword??B.coal,1,e.pos.x,e.pos.y+.4,e.pos.z,true);
 if((e.kind==='piglin'||e.kind==='zombified_piglin')&&e.hp<=0&&Math.random()<.085)spawnItem(B.golden_sword,1,e.pos.x,e.pos.y+.4,e.pos.z,true);
 if(e.hp<=0&&NETHER_KINDS.has(e.kind)&&e.kind!=='strider')awardAdvancement('Hot Topic',B.blaze_rod);
 return ok;};}
{const _sm=spawnMob;spawnMob=function(kind,x,y,z,options={}){
 if(kind==='magma_cube'&&!options.size){const r=Math.random();options={...options,size:r<.4?1:r<.8?2:4};}
 const e=_sm(kind,x,y,z,options);if(!e||!e.model)return e;
 if(kind==='magma_cube'&&options.hp===undefined)e.hp=(e.size||1)*(e.size||1)*4;
 if(kind==='piglin'){e.ranged=options.ranged??Math.random()<.4;const n=e.model.nodes;if(e.ranged){n.weapon.visible=false;n.crossbow.visible=true;}}
 return e;};}
// Melee hits knock the player back a little, away from the attacker.
{const _md=mobDamage;mobDamage=function(n,cause,source=null){const hit=_md(n,cause,source);
 if(hit&&source&&Number.isFinite(source.x)&&!(player.mode==='creative'&&player.flying)&&!['arrow','fire','explosion'].includes(cause)){const dx=player.pos.x-source.x,dz=player.pos.z-source.z,l=Math.hypot(dx,dz)||1;player.vel.x+=dx/l*5;player.vel.z+=dz/l*5;player.vel.y=Math.max(player.vel.y,4.5);}
 return hit;};}

// Right-click: respawn anchors, fire charges, bone meal on Nether plants. (Bartering, striders
// and hoglins are part of mobUse in section 40, so guests can do them too.)
{const _li=livingInteract;livingInteract=function(){
 const id=inv.heldId(),mob=raycastMob();
 if(!mob&&target&&netherBlockInteract(id))return true;
 return _li();};}
function netherBlockInteract(id){
 const t=target;
 if(t.id===B.respawn_anchor&&!player.sneaking){const c=getContainer(t.x,t.y,t.z,'anchor');
  if(id===B.glowstone&&(c.burn||0)<4){c.burn=(c.burn||0)+1;if(player.mode==='survival')inv.consumeHeld();sfx.fuse();toast('Respawn anchor charge: '+c.burn+'/4');return true;}
  if((c.burn||0)>0){if(world.dimension!=='nether'){world.containers.delete(posKey(t.x,t.y,t.z));world.setBlock(t.x,t.y,t.z,0);explode(t.x+.5,t.y+.5,t.z+.5,5);return true;}
   for(const o of world.containers.values())if(o.type==='anchor')o.powered=false;c.powered=true;toast('Respawn point set ('+c.burn+' charges)');sfx.pop();return true;}
  toast('Charge it with glowstone blocks');return true;}
 if(id===B.fire_charge&&t.id===B.obsidian){if(lightPortal(t.x,t.y,t.z)){if(player.mode==='survival')inv.consumeHeld();return true;}}
 if(id===B.bone_meal){
  if(t.id===B.crimson_fungus||t.id===B.warped_fungus){if(player.mode==='survival')inv.consumeHeld();sfx.pop();if(Math.random()<.45)growHugeFungus(t.x,t.y,t.z,t.id===B.crimson_fungus);for(let i=0;i<6;i++)emitParticle(t.x+Math.random(),t.y+Math.random(),t.z+Math.random(),0,1,0,TEX.item_bone_meal??0);return true;}
  if(t.id===B.netherrack&&world.getBlock(t.x,t.y+1,t.z)===0){const n=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>world.getBlock(t.x+a,t.y,t.z+b)).find(v=>v===B.crimson_nylium||v===B.warped_nylium);if(!n)return false;world.setBlock(t.x,t.y,t.z,n);if(player.mode==='survival')inv.consumeHeld();sfx.pop();return true;}
  if((t.id===B.crimson_nylium||t.id===B.warped_nylium)&&world.getBlock(t.x,t.y+1,t.z)===0){const red=t.id===B.crimson_nylium;
   for(let i=0;i<14;i++){const x=t.x+((Math.random()*5)|0)-2,z=t.z+((Math.random()*5)|0)-2;for(let y=t.y+1;y>=t.y-1;y--)if(world.getBlock(x,y,z)===0&&(world.getBlock(x,y-1,z)===B.crimson_nylium||world.getBlock(x,y-1,z)===B.warped_nylium)){const r=Math.random();world.setBlock(x,y,z,red?(r<.12?B.crimson_fungus:B.crimson_roots):(r<.12?B.warped_fungus:r<.55?B.warped_roots:B.nether_sprouts));break;}}
   if(player.mode==='survival')inv.consumeHeld();sfx.pop();return true;}
 }
 return false;
}
function growHugeFungus(x,y,z,crimson){
 const below=world.getBlock(x,y-1,z);if(below!==(crimson?B.crimson_nylium:B.warped_nylium)){toast('Fungi grow big only on matching nylium');return false;}
 const H=5+((Math.random()*8)|0),r=H>9?3:2,capH=2+Math.floor(H/4);for(let k=1;k<=H+1;k++)if(world.getBlock(x,y+k,z)!==0)return false;
 const stem=crimson?B.crimson_stem:B.warped_stem,wart=crimson?B.wart_block:B.warped_wart_block,put=(xx,yy,zz,id)=>{const v=world.getBlock(xx,yy,zz);if(v===0||BLOCKS[v]?.plant)world.setBlock(xx,yy,zz,id);};
 for(let k=0;k<H;k++)world.setBlock(x,y+k,z,stem);
 for(let l=0;l<=capH;l++){const yy=y+H-l,rad=l===0?r-1:r;for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){const m=Math.max(Math.abs(dx),Math.abs(dz));if(l>0&&Math.abs(dx)===rad&&Math.abs(dz)===rad)continue;if(l<=1||m===rad)put(x+dx,yy,z+dz,wart);else if(m===rad-1&&Math.random()<.13)put(x+dx,yy,z+dz,B.shroomlight);}}
 return true;
}
// Dying in the Nether with a set, charged anchor brings you back to it instead of home.
{const _rs=respawn;respawn=function(resume=true){
 if(world.dimension==='nether'&&world.persist){let a=null;for(const c of world.containers.values())if(c.type==='anchor'&&c.powered&&c.burn>0)a=c;
  if(a&&[a.x,a.y,a.z].every(Number.isFinite)){a.burn--;world.deathCause='';player.health=20;player.food=20;player.sat=5;player.air=300;player.xp=0;player.fire=0;player.effects={};player.hurtTime=0;player.exh=0;
   player.pos.set(a.x+.5,a.y+1,a.z+.5);player.vel.set(0,0,0);player.fallStart=null;toast('Respawned at your anchor ('+a.burn+' charges left)');if(resume){setState('playing');requestLock();}return saveWorld();}}
 return _rs(resume);};}
// Bastion piglins guard their gold: opening a chest or breaking gold there makes them angry.
function provokeBastion(x,y,z){if(world.dimension!=='nether'||gen?.structureAt?.(x,y,z)!=='bastion')return;let n=0;for(const o of entities)if((o.kind==='piglin'||o.kind==='piglin_brute')&&o.pos.distanceToSquared(player.pos)<24*24){o.angryT=30;n++;}if(n)toast('The piglins saw that!');}
{const _oc=openContainerAt;openContainerAt=function(t){if(t&&BLOCKS[t.id]?.container==='chest')provokeBastion(t.x,t.y,t.z);return _oc(t);};}
{const _bb=breakBlock;breakBlock=function(x,y,z,...rest){const id=world.getBlock(x,y,z);const r=_bb(x,y,z,...rest);if(id===B.gold_block||id===B.gilded_blackstone||id===B.chest||id>=B.chest&&id<B.chest+4)provokeBastion(x,y,z);
 if(id===B.respawn_anchor)world.containers.delete(posKey(x,y,z));return r;};}

/* ---- spawning ---- */
const NETHER_SPAWNS=[ // [kind, weight, group min, group max]
 [['zombified_piglin',50,2,4],['piglin',12,2,3],['ember_kite',10,1,1],['magma_cube',8,1,2]],              // wastes
 [['hoglin',35,2,3],['piglin',35,2,4],['zombified_piglin',20,2,3]],                                         // crimson forest
 [['strider',0,0,0]],                                                                                     // warped forest: the quiet one
 [['skeleton',40,1,2],['ember_kite',25,1,1]],                                                              // soul sand valley
 [['magma_cube',60,1,3],['ember_kite',15,1,1]],                                                            // basalt deltas
];
const STRUCTURE_SPAWNS={fortress:[['blaze',30,1,2],['wither_skeleton',40,1,2],['magma_cube',8,1,1],['zombified_piglin',12,1,2]],bastion:[['piglin',70,2,4],['piglin_brute',14,1,1],['hoglin',10,1,2]],nether_hut:[['piglin',34,1,2],['zombified_piglin',28,1,2],['magma_cube',16,1,1],['ember_kite',8,1,1]],nether_watchtower:[['piglin_brute',32,1,2],['piglin',28,1,2],['ember_kite',18,1,1]],soul_forge:[['blaze',42,1,2],['wither_skeleton',30,1,2],['magma_cube',24,1,2]],piglin_prison:[['piglin_brute',45,1,2],['piglin',35,1,2],['zombified_piglin',20,1,2]]};
const SPAWN_CAPS={ember_kite:2,blaze:5,piglin_brute:3,hoglin:5,wither_skeleton:5};
function pickSpawn(list){const tot=list.reduce((a,b)=>a+b[1],0);if(tot<=0)return null;let r=Math.random()*tot;for(const s of list)if((r-=s[1])<0)return s;return list[0];}
function netherFloor(x,yTop,yBot,space=2){for(let y=yTop;y>=yBot;y--){if(y<2||y>=CH-3)continue;const f=world.getBlock(x.x,y-1,x.z);if(!BLOCKS[f]?.solid||BLOCKS[f]?.fluid||f===B.bedrock||f===B.magma_block)continue;let ok=true;for(let k=0;k<space;k++){const v=world.getBlock(x.x,y+k,x.z);if(v!==0&&!(BLOCKS[v]?.plant&&k===0)){ok=false;break;}}if(ok)return y;}return -1;}
function tickNetherSpawns(dt){
 combat.spawnT-=dt;if(combat.spawnT>0||CONFIG.difficulty==='peaceful')return;combat.spawnT=.75;
 let count=0;const kinds={};for(const e of entities){if(MOB_DEFS[e.kind].hostile){count++;kinds[e.kind]=(kinds[e.kind]||0)+1;}}
 if(count>=netHostileCap()+4||entities.length>=ENTITY_LIMIT-2)return;
 const pp=netSpawnCenter();
 for(let attempt=0;attempt<8;attempt++){
  const a=Math.random()*Math.PI*2,r=18+Math.random()*26,x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r),c=world.get(x>>4,z>>4);
  if(!c?.meshed||c.dirty)continue;
  const y=netherFloor({x,z},Math.min(CH-4,Math.floor(pp.y)+14),Math.max(2,Math.floor(pp.y)-18));if(y<0||blockLightAt(x,y,z)>11)continue;
  const st=gen.structureAt?.(x,y,z),b=gen.biomeAt(x,z),s=pickSpawn(st?STRUCTURE_SPAWNS[st]:NETHER_SPAWNS[b]||NETHER_SPAWNS[0]);if(!s||!s[1])continue;
  const [kind,,lo,hi]=s;if((kinds[kind]||0)>=(SPAWN_CAPS[kind]??99))continue;
  if(kind==='ember_kite'){let open=true;for(let k=0;k<6;k++)if(world.getBlock(x,y+k,z)!==0)open=false;if(!open)continue;spawnMob(kind,x+.5,y+3,z+.5);return;}
  const n=lo+((Math.random()*(hi-lo+1))|0);let made=0;
  for(let i=0;i<n*3&&made<n;i++){const gx=x+(i?((Math.random()*5)|0)-2:0),gz=z+(i?((Math.random()*5)|0)-2:0),gy=netherFloor({x:gx,z:gz},y+2,y-2,kind==='wither_skeleton'?3:2);if(gy<0)continue;if(spawnMob(kind,gx+.5,gy,gz+.5))made++;}
  if(made)return;
 }
}
// Striders gather on the lava sea, a few per chunk, the way animals seed overworld chunks.
function spawnStriders(){
 if(entities.length>=24)return;let checked=0,have=0;for(const e of entities)if(e.kind==='strider')have++;if(have>=6)return;
 for(const c of world.chunks.values()){if(!c.data||mobChunks.has(ckey(c.cx,c.cz)))continue;mobChunks.add(ckey(c.cx,c.cz));if(++checked>4)break;
  const R=mulberry32((world.seed^Math.imul(c.cx,73856093)^Math.imul(c.cz,19349663)^0x5747)>>>0);if(R()>.18)continue;
  for(let i=0;i<2;i++){const x=c.cx*16+2+((R()*12)|0),z=c.cz*16+2+((R()*12)|0);for(let y=40;y>20;y--){const id=world.getBlock(x,y,z);if(BLOCKS[id]?.fluid==='lava'){if(world.getBlock(x,y+1,z)===0&&world.getBlock(x,y+2,z)===0)spawnMob('strider',x+.5,y+1,z+.5);break;}if(id!==0)break;}}}
}
{const _ths=tickHostileSpawns;tickHostileSpawns=function(dt){if(netherGenActive())return tickNetherSpawns(dt);return _ths(dt);};}
{const _sp=spawnPassiveChunks;spawnPassiveChunks=function(){if(netherGenActive())return spawnStriders();return _sp();};}
// Nether spawners (fortress blaze rooms) make blazes, up to four nearby at a time.
{const _ts=tickSpawners;tickSpawners=function(dt){
 if(world.dimension!=='nether')return _ts(dt);
 spawnerTimer-=dt;if(spawnerTimer>0||CONFIG.difficulty==='peaceful')return;spawnerTimer=7+Math.random()*5;
 for(const c of world.chunks.values())for(const li of c.spawners){const x=c.cx*16+(li&15),y=li>>8,z=c.cz*16+((li>>4)&15);if(Math.abs(x-player.pos.x)>18||Math.abs(z-player.pos.z)>18||Math.abs(y-player.pos.y)>12)continue;
  let near=0;for(const e of entities)if(e.kind==='blaze'&&Math.abs(e.pos.x-x)<9&&Math.abs(e.pos.z-z)<9)near++;if(near>=4)continue;
  for(let i=0;i<1+((Math.random()*2)|0);i++){const xx=x+((Math.random()*5)|0)-2,zz=z+((Math.random()*5)|0)-2;if(world.getBlock(xx,y+1,zz)===0&&world.getBlock(xx,y+2,zz)===0){spawnMob('blaze',xx+.5,y+1,zz+.5);for(let k=0;k<8;k++)emitParticle(xx+.5,y+1.5,zz+.5,(Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2,TEX.smoke);}}}
};}

/* ---- chest loot ---- */
const LOOT_TABLES={
 fortress:{rolls:[3,6],items:[[B.gold_ingot,1,3,15],[B.iron_ingot,1,5,15],[B.diamond,1,3,5],[B.nether_wart,3,7,6],[B.golden_sword,1,1,5],[B.golden_chestplate,1,1,5],[B.iron_sword,1,1,5],[B.saddle,1,1,10],[B.obsidian,2,4,3],[B.flint_and_steel,1,1,5],[B.blaze_rod,1,2,3]]},
 bastion:{rolls:[4,7],items:[[B.gold_ingot,2,6,18],[B.gold_nugget,4,12,15],[B.gold_block,1,2,4],[B.netherite_scrap,1,1,3],[B.ancient_debris,1,2,3],[B.diamond,1,2,4],[B.magma_cream,2,4,6],[B.crying_obsidian,1,4,8],[B.gilded_blackstone,2,5,8],[B.golden_axe,1,1,4],[B.golden_helmet,1,1,4],[B.golden_boots,1,1,4],[B.obsidian,4,6,6],[B.cooked_pork,2,5,10],[B.arrow,6,12,8],[B.string,4,6,6]]},
 bastion_treasure:{rolls:[5,8],items:[[B.netherite_ingot,1,1,6],[B.netherite_scrap,1,2,8],[B.ancient_debris,1,2,8],[B.diamond,2,4,10],[B.gold_block,2,5,12],[B.gold_ingot,3,9,16],[B.diamond_sword,1,1,4],[B.diamond_chestplate,1,1,4],[B.crying_obsidian,3,8,8],[B.golden_apple,1,2,6]]},
 ruined_portal:{rolls:[4,8],items:[[B.obsidian,1,2,40],[B.flint,1,4,40],[B.iron_nugget,9,18,40],[B.flint_and_steel,1,1,40],[B.fire_charge,1,1,40],[B.golden_apple,1,1,15],[B.gold_nugget,4,24,15],[B.golden_sword,1,1,15],[B.golden_axe,1,1,15],[B.golden_pickaxe,1,1,15],[B.golden_helmet,1,1,15],[B.golden_chestplate,1,1,15],[B.golden_boots,1,1,15],[B.golden_carrot,4,12,15],[B.gold_ingot,2,8,5],[B.gold_block,1,2,1]]},
};
function chestLoot(x,y,z){
 const st=gen?.structureAt?.(x,y,z);if(!st)return null;let tab=LOOT_TABLES[st];
 if(st==='bastion'&&[B.gold_block,B.gilded_blackstone].includes(world.getBlock(x,y-1,z)))tab=LOOT_TABLES.bastion_treasure;
 const R=mulberry32(world.seed^Math.imul(x,0x2c1b3c6d)^Math.imul(z,0x297a2d39)^Math.imul(y,0x1b56c4e9)),out=new Array(27).fill(null),items=tab.items.filter(i=>i[0]),tot=items.reduce((a,b)=>a+b[3],0);
 const rolls=tab.rolls[0]+((R()*(tab.rolls[1]-tab.rolls[0]+1))|0);
 for(let n=0;n<rolls;n++){let r=R()*tot,pick=items[0];for(const it of items)if((r-=it[3])<0){pick=it;break;}
  const st2=makeStack(pick[0],Math.min(maxStack(pick[0]),pick[1]+((R()*(pick[2]-pick[1]+1))|0)));const max=ITEMS[pick[0]]?.durability;if(max)st2.d=Math.max(1,Math.round(max*(.25+R()*.75)));
  let slot=(R()*27)|0;for(let k=0;k<27&&out[slot];k++)slot=(slot+7)%27;out[slot]=st2;}
 return out;
}

/* ---- atmosphere: biome fog, floating spores and ash, wither, ambient sound ---- */
const netherAtmo={fog:[.17,.045,.025],tint:[1,.65,.45],near:1,b:0,partT:0};
{const _us=updateSky;updateSky=function(dt,camPos){_us(dt,camPos);
 if(world.dimension!=='nether'||!gen?.BIOME_NAMES||gen.BIOME_NAMES.length!==5)return;
 const b=gen.biomeAt(Math.floor(camPos.x),Math.floor(camPos.z)),k=1-Math.exp(-dt*1.5),A=netherAtmo;A.b=b;
 for(let i=0;i<3;i++){A.fog[i]+=(NETHER_FOG[b][i]-A.fog[i])*k;A.tint[i]+=(NETHER_TINT[b][i]-A.tint[i])*k;}
 A.near+=(((b===3||b===4)?.55:b===2?.8:1)-A.near)*k;
 U.uAmbient.value=[.27,.25,.25,.23,.3][b];   // brighter than the old Nether so caves and fortress halls stay readable
 scene.background.setRGB(A.fog[0],A.fog[1],A.fog[2]);U.uFogColor.value.copy(scene.background);U.uSkyTint.value.setRGB(A.tint[0],A.tint[1],A.tint[2]);
 if(!player.eyeInWater)U.uFog.value.set(4,CONFIG.renderDistance*16*.62*A.near);   // a real haze: depth and distance in the caverns
};}
const NETHER_MOTES=[['lava_still',[.2,-.3],.25],['crimson_nylium_top',[-.4,-.1],.9],['warped_nylium_top',[.1,.4],.9],['soul_soil',[-.1,.2],.7],['ash',[-.5,-.35],1.6]];   // basalt deltas: drifting ash flakes
function netherTick(dt){
 if(player.effects?.wither>0&&player.mode!=='creative'){player.witherT=(player.witherT||0)+dt;if(player.witherT>=1.5){player.witherT=0;damage(1,'wither');}}
 if(!netherGenActive()||gameState!=='playing')return;
 const A=netherAtmo,[tile,vel,rate]=NETHER_MOTES[A.b]||NETHER_MOTES[0];A.partT+=dt*rate*12;
 while(A.partT>=1){A.partT--;const p=player.pos,x=p.x+(Math.random()-.5)*18,y=p.y+(Math.random()-.3)*10,z=p.z+(Math.random()-.5)*18;if(world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z))===0)emitParticle(x,y,z,vel[0]+(Math.random()-.5)*.3,vel[1]+(Math.random()-.5)*.3,(Math.random()-.5)*.3,TEX[tile]??TEX.smoke,.02,2.5+Math.random()*3);}
 if(Math.random()<dt*.05){const kinds=['piglin','zombified_piglin','hoglin','blaze','ember_kite'];for(const e of entities)if(kinds.includes(e.kind)&&e.pos.distanceToSquared(player.pos)<400&&Math.random()<.4){sfx.mob(e.kind,false,e.pos);break;}}
}
{const _te=tickEntities;tickEntities=function(dt){_te(dt);if(gameState!=='loading')netherTick(dt);};}
// Per-frame animation: blaze rods orbit, magma cubes squash, striders shiver off lava, piglins admire gold.
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);
 for(const e of entities){const n=e.model?.nodes;if(!n||e.dead)continue;
  if(e.kind==='blaze'){n.ring1.rotation.y+=dt*2.2;n.ring2.rotation.y-=dt*1.6;}
  else if(e.kind==='magma_cube'){const s=e.onGround?1-(e.squash||0)*.35:1.2;n.top.position.y=(8+(s-1)*8)/16;n.top.scale.y=s;n.base.scale.y=s;}
  else if(e.kind==='strider'){if(n.saddle)n.saddle.visible=!!e.saddled;if(e.cold){e.model.mat.color.multiplyScalar(.85);e.model.mat.color.b=Math.min(1,e.model.mat.color.b*1.6);e.model.g.rotation.z+=Math.sin(e.age*40)*.02;}}
  else if(e.kind==='piglin'){const admire=e.admireT>0;n.gold.visible=admire;if(admire){n.armL.rotation.x=-1.3;n.head.rotation.x=.45;}if(e.swing>0){e.swing-=dt;n.armR.rotation.x=-.35-Math.sin(e.swing/.3*Math.PI)*1.2;}}
  else if((e.kind==='piglin_brute'||e.kind==='zombified_piglin'||e.kind==='wither_skeleton')&&e.swing>0){e.swing-=dt;n.armR.rotation.x=(e.kind==='wither_skeleton'?-.5:-.35)-Math.sin(e.swing/.3*Math.PI)*1.2;}
 }};}
// Piglins in the overworld turn into zombified piglins after a while.
{const _ta=tickAnimalSpecial;tickAnimalSpecial=function(e,dt){_ta(e,dt);
 if((e.kind==='piglin'||e.kind==='piglin_brute')&&world.dimension!=='nether'&&net.role!=='client'){e.zombT=(e.zombT||0)+dt;if(e.zombT>15){const p=e.pos;removeMob(e);spawnMob('zombified_piglin',p.x,p.y,p.z,{persistent:e.persistent});for(let k=0;k<10;k++)emitParticle(p.x,p.y+1,p.z,(Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2,TEX.smoke);}}
};}

/* ---- /locate ---- */
{const _cmd=command;command=function(line){
 const args=line.trim().split(/\s+/),cmd=(args[0]||'').toLowerCase();
 if(cmd==='/locate'){const want=(args[1]||'').toLowerCase().replace('ruined_portal','ruined_portal');
  if(!['fortress','bastion','ruined_portal'].includes(want)){chatLine('Usage: /locate fortress|bastion|ruined_portal');return true;}
  const s=gen?.nearestStructure?.(player.pos.x,player.pos.z,want);
  if(!s){chatLine(want==='ruined_portal'?'Ruined portals need a world made with generator 10 (new worlds).':'That structure is not in this dimension'+(world.dimension==='nether'?' — this Nether predates the Nether Update.':'.'));return true;}
  chatLine(`Nearest ${want.replace('_',' ')}: ${s.x}, ${s.y}, ${s.z} (${Math.round(Math.hypot(s.x-player.pos.x,s.z-player.pos.z))} blocks away)`);return true;}
 // Opt-in for worlds that already visited the old Nether: rebuild it as the generator 10 Nether.
 if(cmd==='/netherupdate'){
  if((world.netherGen||world.genVersion)>=10){chatLine('This world already has the new Nether.');return true;}
  if(net.role||!world.persist){chatLine('Run this in a saved single-player world.');return true;}
  if(world.dimension!=='overworld'){chatLine('Run this from the Overworld.');return true;}
  if(args[1]!=='confirm'){chatLine('This rebuilds the Nether with biomes, fortresses and bastions. Everything built or left in this world\'s old Nether is lost. Type /netherupdate confirm to go ahead.');return true;}
  const pre=chunkPrefixFor('nether');for(const k of [...store.keys()])if(k.startsWith(pre))store.del(k);
  if(world.dimensionStates)delete world.dimensionStates.nether;world.portalLinks=(world.portalLinks||[]).filter(p=>!p.nether);
  world.netherGen=10;saveWorld();chatLine('The Nether has been rebuilt. Step through a portal to see it.');return true;}
 if(cmd==='/help'){const r=_cmd(line);chatLine('Also: /locate fortress|bastion|ruined_portal · /netherupdate (older worlds)');return r;}
 return _cmd(line);};}

/* =========================================================================
   49. TOUCH CONTROLS — phones and tablets. Shown only on touch devices (Options
       → Touch: Auto follows the last input, so a laptop touchscreen flips back
       when the mouse or keyboard is used). Left thumb: a floating joystick
       (push to the rim to sprint). Right thumb: drag to look, tap to use/place
       (or hit a mob), hold to mine/attack; buttons for jump, sneak, attack, use,
       and a top bar for pause, inventory, chat, camera and map. The hotbar takes
       taps (hold to drop). In menus: tap a slot to pick up/put down, hold for
       half a stack, "Quick move" makes taps act like shift-click. Pointer events
       work in mobile Safari 13+ and Chrome; keyboard and mouse are untouched.
   ========================================================================= */
const touchMove={active:false,f:0,s:0,mag:0};
const touchUI={on:false,built:false,stick:null,look:null,quick:false,sneak:false,atk:false,jumpT:0,synth:new Set(),hb:null};
if(CONFIG.touch===undefined)CONFIG.touch='auto';if(!(CONFIG.touchLook>0))CONFIG.touchLook=1;
const TOUCH_COARSE=!!window.matchMedia?.('(pointer: coarse)').matches;
const tRoot=el('div',null,{position:'absolute',inset:0,display:'none',pointerEvents:'none'});tRoot.id='touch';$('ui').insertBefore(tRoot,$('hud'));
const tPad=el('div',null,{position:'absolute',inset:0,pointerEvents:'auto',touchAction:'none'},tRoot);
const guiTouch=el('div',null,{position:'fixed',top:'calc(var(--g)*4 + env(safe-area-inset-top))',left:'calc(var(--g)*4 + env(safe-area-inset-left))',display:'none',gap:g(4),zIndex:35},document.body);guiTouch.id='guiTouch';
const SAFE={l:'env(safe-area-inset-left)',r:'env(safe-area-inset-right)',b:'env(safe-area-inset-bottom)',t:'env(safe-area-inset-top)'};
const gs=(n,side)=>`calc(var(--g)*${n} + ${SAFE[side]})`;
function touchIcons(){
 const A=(rows,pal)=>artCanvas(rows,pal).toDataURL(),W='#ffffff',D='#202020';
 return {
  jump:A(['....ww....','...wwww...','..wwwwww..','.wwwwwwww.','wwwwwwwwww','...wwww...','...wwww...','...wwww...','...wwww...'],{w:W}),
  sneak:A(['ww......ww','.ww....ww.','..ww..ww..','...wwww...','....ww....','ww......ww','.ww....ww.','..ww..ww..','...wwww...','....ww....'],{w:W}),
  pause:A(['ww..ww','ww..ww','ww..ww','ww..ww','ww..ww','ww..ww','ww..ww'],{w:W}),
  chat:A(['.wwwwwwww.','wwwwwwwwww','ww.w.w.www','wwwwwwwwww','.wwwwwwww.','..ww......','.w........'],{w:W}),
  view:A(['...wwww...','.ww....ww.','w...ww...w','w..wddw..w','w...ww...w','.ww....ww.','...wwww...'],{w:W,d:D}),
  up:A(['....w....','...www...','..wwwww..','.wwwwwww.','wwwwwwwww'],{w:W}),
  down:A(['wwwwwwwww','.wwwwwww.','..wwwww..','...www...','....w....'],{w:W}),
  shutter:A(['..wwwwww..','.w......w.','w..wwww..w','w.w....w.w','w.w....w.w','w..wwww..w','.w......w.','..wwwwww..'],{w:W}),
  close:A(['w......w','.w....w.','..w..w..','...ww...','...ww...','..w..w..','.w....w.','w......w'],{w:W}),
  grid:A(['w..w..w','wwwwwww','w..w..w','wwwwwww','w..w..w'],{w:W}),
  list:A(['wwwwwww','.......','wwwwwww','.......','wwwwwww'],{w:W}),
  full:A(['www..www','w......w','w......w','........','........','w......w','w......w','www..www'],{w:W}),
 };
}
let TI=null;
// A tap's compatibility click lands on whatever opened under the finger (a menu button, the
// GUI's Close): swallow clicks right where a touch control was just pressed.
let touchGhost=null;const ghostAt=e=>{touchGhost={x:e.clientX,y:e.clientY,t:performance.now()};};
addEventListener('click',e=>{const g2=touchGhost;if(g2&&performance.now()-g2.t<700&&Math.abs(e.clientX-g2.x)<40&&Math.abs(e.clientY-g2.y)<40){e.stopPropagation();e.preventDefault();touchGhost=null;}},true);
function tBtn(id,icon,css,down,up,parent=tRoot){
 const b=el('div','tbtn',css,parent);b.id=id;if(icon)b.innerHTML=`<img alt="" src="${icon}">`;
 b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ghostAt(e);try{b.setPointerCapture(e.pointerId);}catch(err){}b.classList.add('on');setTouchMode(true);down?.(e);});
 const end=()=>{if(!b.classList.contains('on'))return;b.classList.remove('on');up?.();};
 b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);b.addEventListener('lostpointercapture',end);
 b.addEventListener('contextmenu',e=>e.preventDefault());return b;
}
function touchBuild(){
 if(touchUI.built)return;touchUI.built=true;TI=touchIcons();
 const st=el('div',null,null,tRoot);st.id='tStick';st.innerHTML='<div id="tKnob"></div>';
 // right thumb cluster
 tBtn('tJump',TI.jump,{right:gs(12,'r'),bottom:gs(30,'b'),width:g(36),height:g(36)},()=>{if(gameState==='photo'){photo.move.y=1;return;}const t=performance.now();
  if(player.mode==='creative'&&t-touchUI.jumpT<300){player.flying=!player.flying;player.vel.y=0;}touchUI.jumpT=t;keys.add('Space');},()=>{photo.move.y=0;keys.delete('Space');});
 tBtn('tSneak',TI.sneak,{right:gs(52,'r'),bottom:gs(22,'b'),width:g(28),height:g(28)},()=>{if(gameState==='photo'){photo.move.y=-1;return;}
  if(player.flying||riding){keys.add('ShiftLeft');return;}touchUI.sneak=!touchUI.sneak;if(touchUI.sneak)keys.add('ShiftLeft');else keys.delete('ShiftLeft');$('tSneak').classList.toggle('act',touchUI.sneak);},
  ()=>{photo.move.y=0;if(!touchUI.sneak)keys.delete('ShiftLeft');});
 tBtn('tAtk',iconURL(B.iron_sword),{right:gs(52,'r'),bottom:gs(56,'b'),width:g(30),height:g(30)},touchAttackDown,touchAttackUp);
 tBtn('tUse',iconURL(B.planks),{right:gs(14,'r'),bottom:gs(72,'b'),width:g(32),height:g(32)},()=>{if(gameState==='photo'){photo.capture=true;return;}touchUseDown();},touchUseUp);
 // top bar
 const bar=el('div',null,{position:'absolute',top:gs(4,'t'),right:gs(4,'r'),display:'flex',gap:g(3)},tRoot);bar.id='tBar';
 const small={position:'relative',width:g(20),height:g(20)};
 tBtn('tMap',iconURL(B.map),small,()=>{if(player.mode==='creative'||inventoryCount(B.map))openGui('map');else toast('You need an Explorer Map (paper around a compass)');},null,bar);
 tBtn('tView',TI.view,small,()=>{cameraMode=(cameraMode+1)%3;toast(['First-person view','Third-person view (behind)','Third-person view (front)'][cameraMode]);},null,bar);
 tBtn('tList',TI.list,small,()=>{netTabHeld=true;},()=>{netTabHeld=false;},bar);
 tBtn('tChat',TI.chat,small,()=>openChat(),null,bar);
 tBtn('tInv',iconURL(B.chest),small,()=>openInventory(false),null,bar);
 if(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)tBtn('tFull',TI.full,small,()=>$('fsBtn').onclick({stopPropagation(){}}),null,bar);
 tBtn('tPause',TI.pause,small,()=>{if(gameState==='photo'){photoExit(false);return;}setState('paused');saveWorld();},null,bar);
 // photo mode: grid toggle, help, FOV and blur sliders
 const pbar=el('div',null,{position:'absolute',top:gs(28,'t'),right:gs(4,'r'),display:'none',flexDirection:'column',alignItems:'flex-end',gap:g(3)},tRoot);pbar.id='tPhoto';
 const row=el('div',null,{display:'flex',gap:g(3)},pbar);
 tBtn('tGrid',TI.grid,small,()=>{photo.grid=!photo.grid;$('phGrid').style.display=photo.grid?'block':'none';},null,row);
 tBtn('tHelp',TI.list,small,()=>{photo.help=!photo.help;$('phHelp').style.display=photo.help?'block':'none';},null,row);
 const slider=(text,min,max,get,set)=>{const w=el('label','sh',{display:'flex',alignItems:'center',gap:g(3),fontSize:g(9),background:'rgba(0,0,0,.4)',padding:g(2),pointerEvents:'auto'},pbar);el('span',null,null,w,text);
  const r=el('input',null,{width:g(70)},w);r.type='range';r.min=min;r.max=max;r.step='any';r.value=get();r.oninput=()=>{set(+r.value);photoBar();};w.sync=()=>r.value=get();return w;};
 touchUI.pSliders=[slider('FOV',20,110,()=>photo.fov,v=>photo.fov=v),slider('Blur',0,1,()=>photo.dof,v=>photo.dof=v)];
 // rotate hint for phones held upright
 const hint=el('div','sh',{position:'absolute',left:'50%',top:'38%',transform:'translateX(-50%)',background:'rgba(0,0,0,.6)',padding:`${g(5)} ${g(8)}`,fontSize:g(10),display:'none',pointerEvents:'auto',textAlign:'center'},tRoot,'Turn your phone sideways for the best view<br><span style="color:#aaa;font-size:.8em">tap to dismiss</span>');hint.id='tRotate';
 hint.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();touchUI.rotDismissed=true;hint.style.display='none';});
 // GUI helpers: close and quick move
 const gb=(id,text,fn)=>{const b=el('button','btn',{width:g(64),height:g(18),margin:0,fontSize:g(9)},guiTouch,text);b.id=id;b.onclick=e=>{e.stopPropagation();fn();};b.onmousedown=e=>e.stopPropagation();return b;};
 gb('gQuick','Quick move: Off',()=>{touchUI.quick=!touchUI.quick;$('gQuick').textContent='Quick move: '+(touchUI.quick?'On':'Off');$('gQuick').style.color=touchUI.quick?'#ffff55':'';clickSound();});
 gb('gClose','Close',()=>{clickSound();if(guiOpen)closeGui();});
}
function touchAttackDown(){
 if(gameState!=='playing')return;touchUI.atk=true;
 if(attackPlayer()||attackMob()){swing();return;}
 mouse.left=true;if(player.mode==='creative'&&target&&mining.cooldown<=0){breakBlock(target.x,target.y,target.z);mining.cooldown=.25;mining.active=false;}swing();
}
function touchAttackUp(){touchUI.atk=false;mouse.left=false;mining.active=false;}
function touchUseDown(){if(gameState!=='playing')return;touchUI.useHeld=true;mouse.right=true;mouse.rightTimer=.22;if(tryPlace())swing();}
function touchUseUp(){touchUI.useHeld=false;releaseBow();mouse.right=false;}
// A short tap on the view: talk to / feed / ride the mob in the crosshair (or hit it if nothing
// happens), otherwise use the held item or place the block — the same as a right-click.
function touchTap(){
 if(gameState!=='playing')return;
 if(raycastAvatar?.()){if(attackPlayer())swing();return;}
 if(raycastMob()){if(livingInteract())swing();else if(attackMob())swing();return;}
 if(tryPlace())swing();
}
function setTouchMode(on){
 if(CONFIG.touch==='on')on=true;else if(CONFIG.touch==='off')on=false;
 if(on===touchUI.on)return;touchUI.on=on;document.body.classList.toggle('touch',on);
 if(on){touchBuild();noLock=true;if(document.pointerLockElement)document.exitPointerLock();}else{noLock=false;touchReset();}
 applyGuiScale();touchSync();
}
function touchReset(){touchMove.active=false;touchMove.f=touchMove.s=touchMove.mag=0;for(const k of touchUI.synth)keys.delete(k);touchUI.synth.clear();if(touchUI.sneak){touchUI.sneak=false;keys.delete('ShiftLeft');}
 touchUI.stick=touchUI.look=null;clearTimeout(touchUI.holdT);if(touchUI.atk)touchAttackUp();$('tStick')?.classList.remove('live');}
// which touch pieces show for the current state
function touchSync(){
 const st=gameState,play=st==='playing',ph=st==='photo',show=touchUI.on&&(play||ph);tRoot.style.display=show?'block':'none';
 if(!show&&(touchUI.stick||touchUI.look))touchReset();
 guiTouch.style.display=touchUI.on&&st==='inventory'&&guiOpen?'flex':'none';
 if(!touchUI.built)return;
 for(const id of ['tAtk','tSneak','tMap','tView','tChat','tInv','tList'])$(id).style.display=ph?'none':'flex';
 $('tList').style.display=!ph&&net.role?'flex':'none';$('tMap').style.display=!ph&&(player.mode==='creative'||inventoryCount(B.map))?'flex':'none';
 $('tPhoto').style.display=ph?'flex':'none';if(ph)for(const s of touchUI.pSliders)s.sync();
 const u=$('tUse');u.innerHTML=`<img alt="" src="${ph?TI.shutter:iconURL(inv.heldId()||B.planks)}">`;u.style.width=u.style.height=g(ph?40:32);
 $('tJump').innerHTML=`<img alt="" src="${ph?TI.up:TI.jump}">`;$('tSneak').innerHTML=`<img alt="" src="${ph?TI.down:TI.sneak}">`;
 $('tRotate').style.display=play&&!touchUI.rotDismissed&&innerHeight>innerWidth*1.1&&Math.min(innerWidth,innerHeight)<600?'block':'none';
}
{const _osc=onStateChange;onStateChange=function(s){_osc(s);touchSync();};}
{const _oic=onInventoryChange;onInventoryChange=function(){_oic();if(touchUI.on&&touchUI.built&&gameState==='playing'){const u=$('tUse'),src=iconURL(inv.heldId()||B.planks);if(u.firstChild?.getAttribute('src')!==src)u.innerHTML=`<img alt="" src="${src}">`;}};}
{const _og=openGui;openGui=function(k,d){const r=_og(k,d);touchSync();return r;};}
{const _cg=closeGui;closeGui=function(){const r=_cg();touchSync();return r;};}
// joystick and look/tap on the pad
const stickR=()=>(parseFloat(document.body.style.getPropertyValue('--g'))||2)*30;
tPad.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse')return;e.preventDefault();setTouchMode(true);try{tPad.setPointerCapture(e.pointerId);}catch(err){}
 const x=e.clientX,y=e.clientY;
 if(!touchUI.stick&&x<innerWidth*.42&&y>innerHeight*.28){touchUI.stick={id:e.pointerId,x,y};const s=$('tStick');s.style.left=x+'px';s.style.top=y+'px';s.classList.add('live');$('tKnob').style.transform='';return;}
 if(touchUI.look)return;
 touchUI.look={id:e.pointerId,x,y,lx:x,ly:y,t:performance.now(),moved:false,held:false};
 clearTimeout(touchUI.holdT);touchUI.holdT=setTimeout(()=>{const l=touchUI.look;if(l&&!l.moved&&gameState==='playing'){l.held=true;touchAttackDown();}},300);
});
tPad.addEventListener('pointermove',e=>{
 const sk=touchUI.stick,lk=touchUI.look;
 if(sk&&e.pointerId===sk.id){const R=stickR();let dx=e.clientX-sk.x,dy=e.clientY-sk.y;const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}
  touchMove.active=true;touchMove.f=-dy/R;touchMove.s=dx/R;touchMove.mag=Math.min(1,l/R);$('tKnob').style.transform=`translate(${dx}px,${dy}px)`;
  if(touchMove.mag>.94&&touchMove.f>.75&&!player.sneaking&&gameState==='playing')player.sprinting=true;
  touchKeysFromStick();return;}
 if(lk&&e.pointerId===lk.id){const dx=e.clientX-lk.lx,dy=e.clientY-lk.ly;lk.lx=e.clientX;lk.ly=e.clientY;
  if(Math.hypot(e.clientX-lk.x,e.clientY-lk.y)>10)lk.moved=true;
  const s=.0055*CONFIG.touchLook;
  if(gameState==='photo'){const k=s*(photo.fov/70);photo.yaw-=dx*k;photo.pitch=clamp(photo.pitch-dy*k,-Math.PI/2+.001,Math.PI/2-.001);}
  else if(gameState==='playing'){player.yaw-=dx*s;player.pitch=clamp(player.pitch-dy*s,-Math.PI/2+.001,Math.PI/2-.001);}}
});
function touchUp(e){
 const sk=touchUI.stick,lk=touchUI.look;ghostAt(e);
 if(sk&&e.pointerId===sk.id){touchUI.stick=null;touchMove.active=false;touchMove.f=touchMove.s=touchMove.mag=0;const s=$('tStick');s.classList.remove('live');s.style.left=s.style.top='';$('tKnob').style.transform='';touchKeysFromStick();}
 if(lk&&e.pointerId===lk.id){touchUI.look=null;clearTimeout(touchUI.holdT);
  if(lk.held)touchAttackUp();else if(!lk.moved&&performance.now()-lk.t<350)touchTap();}
}
tPad.addEventListener('pointerup',touchUp);tPad.addEventListener('pointercancel',touchUp);
tPad.addEventListener('contextmenu',e=>e.preventDefault());
// Riding and boats read WASD, so while mounted the stick also presses those keys.
function touchKeysFromStick(){
 const want=new Set();if(touchMove.active&&riding){if(touchMove.f>.35)want.add('KeyW');if(touchMove.f<-.35)want.add('KeyS');if(touchMove.s>.35)want.add('KeyD');if(touchMove.s<-.35)want.add('KeyA');}
 for(const k of touchUI.synth)if(!want.has(k)){keys.delete(k);touchUI.synth.delete(k);}
 for(const k of want)if(!keys.has(k)){keys.add(k);touchUI.synth.add(k);}
}
// hold attack on a mob keeps swinging; hold the sneak button to get off a mount
{const _ui=updateInteraction;updateInteraction=function(dt){_ui(dt);if(!touchUI.on)return;
 if(touchUI.atk&&gameState==='playing'&&combat.cooldown<=0&&raycastMob()&&attackMob())swing();
 if(riding)touchKeysFromStick();};}
// hotbar: tap to select, hold to drop (one at a time)
$('hotbar').addEventListener('pointerdown',e=>{
 if(!touchUI.on||e.pointerType==='mouse'||gameState!=='playing')return;e.preventDefault();e.stopPropagation();
 ghostAt(e);const r=$('hotbar').getBoundingClientRect(),i=clamp(Math.floor((e.clientX-r.left)/r.width*9),0,8);inv.sel=i;onInventoryChange();
 clearTimeout(touchUI.hbT);const drop=()=>{if(inv.sel!==i||!inv.held())return;const h=inv.held();throwItem(h.id,1,h);inv.consumeHeld(1);swing();touchUI.hbT=setTimeout(drop,220);};touchUI.hbT=setTimeout(drop,550);
});
for(const ev of ['pointerup','pointercancel','pointerleave'])$('hotbar').addEventListener(ev,()=>clearTimeout(touchUI.hbT));
// inventory and containers: tap = click, hold = right-click (half / one), Quick move = shift-click
{let ts=null;const gui=$('gui'),pos=t=>{const c=$('cursorItem');c.style.left=t.clientX+'px';c.style.top=(t.clientY-28)+'px';};
 gui.addEventListener('touchstart',e=>{if(!touchUI.on)setTouchMode(true);const s=e.target.closest('.slot'),t=e.changedTouches[0];pos(t);if(!s||!s._ref)return;e.preventDefault();
  ts={s,ref:s._ref,x:t.clientX,y:t.clientY,lp:false,moved:false,palette:s._ref.kind==='palette'};clearTimeout(ts.timer);
  ts.timer=setTimeout(()=>{if(!ts||ts.moved)return;ts.lp=true;clickSlot(ts.ref,2,false);renderGui();onInventoryChange();navigator.vibrate?.(15);},420);},{passive:false});
 gui.addEventListener('touchmove',e=>{const t=e.changedTouches[0];pos(t);if(!ts)return;e.preventDefault();if(Math.hypot(t.clientX-ts.x,t.clientY-ts.y)>12){ts.moved=true;clearTimeout(ts.timer);}},{passive:false});
 const end=e=>{if(!ts)return;const t=e.changedTouches[0],cur=ts;ts=null;clearTimeout(cur.timer);e.preventDefault();
  if(cur.moved){if(guiOpen==='creative'&&cur.palette){const step=(parseFloat(document.body.style.getPropertyValue('--g'))||2)*18,d=Math.round((cur.y-t.clientY)/step);if(d){creativeScroll+=d;buildGui();}}return;}
  if(cur.lp)return;clickSlot(cur.ref,0,touchUI.quick);renderGui();onInventoryChange();
  const st=cursor||guiStackAt(cur.s);if(st){showTip({clientX:t.clientX,clientY:t.clientY-30},itemLabel(st.id));clearTimeout(touchUI.tipT);touchUI.tipT=setTimeout(()=>$('tooltip').classList.add('hidden'),1100);}};
 gui.addEventListener('touchend',end,{passive:false});gui.addEventListener('touchcancel',()=>{if(ts)clearTimeout(ts.timer);ts=null;});}
// switch modes with the last kind of input
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')setTouchMode(true);else if(e.pointerType==='mouse'&&CONFIG.touch==='auto'&&touchUI.on&&!TOUCH_COARSE)setTouchMode(false);},true);
addEventListener('keydown',e=>{if(touchUI.on&&CONFIG.touch==='auto'&&!TOUCH_COARSE&&!['INPUT','TEXTAREA'].includes(e.target?.tagName)&&e.key&&e.key.length===1)setTouchMode(false);},true);
document.addEventListener('gesturestart',e=>e.preventDefault());
addEventListener('resize',()=>touchSync());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&touchUI.on&&gameState==='playing'){setState('paused');saveWorld();}});
// GUI scale for touch: fractional steps so buttons stay thumb-sized on small phones
{const _ags=applyGuiScale;applyGuiScale=function(){
 if(!touchUI.on||CONFIG.guiScale!=='auto')return _ags();
 const s=Math.max(1.25,Math.floor(Math.min(innerWidth/320,innerHeight/226)*4)/4);document.body.style.setProperty('--g',Math.min(4,s)+'px');};}
// a touch device never asks for pointer lock
{const _rl=requestLock;requestLock=function(g2){if(touchUI.on)return;return _rl(g2);};}
setTimeout(()=>setTouchMode(CONFIG.touch==='on'||CONFIG.touch==='auto'&&TOUCH_COARSE),0);   // after boot drew the icons

/* =========================================================================
   50. GRAVESTONES — a survival death puts everything you carried (inventory,
       armour, offhand) and half your experience into a gravestone at the death
       spot instead of scattering it to despawn. Your newest grave shows as an
       on-screen marker (section 51) and on the map; a craftable Grave Compass
       points to it too. "Take All" puts things back where they were. Guests ask
       the host to dig their grave ('grave'); the host checks the spot and the
       contents and tells them where it is ('graves').
   ========================================================================= */
defItem(478,'grave_compass',{label:'Grave Compass',stack:1,icon:'grave_compass'});
shapeless([B.compass,B.bone],B.grave_compass);
world.graves=[];world.waypoints={};world.villages={};
const GRAVE_MAX=200;
function validGrave(g){return g&&[g.x,g.y,g.z].every(Number.isInteger)&&DIMENSIONS.includes(g.d)&&typeof g.o==='string';}
const graveSoft=id=>id===0||!!BLOCKS[id]&&!BLOCKS[id].solid&&!BLOCKS[id].container&&BLOCKS[id].fluid!=='lava'&&id!==B.portal&&id!==B.star_glass;
// The closest free cell to the death spot, preferring ones with a floor and out of water.
function findGraveSpot(x,y,z){
 x=Math.floor(x);z=Math.floor(z);y=clamp(Math.floor(y),1,CH-3);let best=null,bs=1e9;
 for(let r=0;r<=4&&bs>r*2;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
  for(const dy of [0,1,-1,2,-2,3,4,5,6]){const xx=x+dx,yy=y+dy,zz=z+dz;if(yy<1||yy>=CH-2)continue;const id=world.getBlock(xx,yy,zz);if(id<0||!graveSoft(id))continue;
   const below=world.getBlock(xx,yy-1,zz),floor=below>0&&BLOCKS[below].solid&&!BLOCKS[below].container&&BLOCKS[below].model!=='grave';
   const score=r*2+Math.abs(dy)+(floor?0:6)+(BLOCKS[id].fluid?3:0);if(score<bs){bs=score;best=[xx,yy,zz];}}}
 return best;
}
function digGrave(x,y,z,slots,owner,xp,yaw){
 const spot=findGraveSpot(x,y,z);if(!spot)return null;const [gx,gy,gz]=spot,k=((Math.round((yaw||0)/(Math.PI/2))%4)+4)%4;
 world.setBlock(gx,gy,gz,B.grave+((4-k)%4));if(world.getBlock(gx,gy,gz)<B.grave||world.getBlock(gx,gy,gz)>B.grave+3)return null;
 world.containers.delete(posKey(gx,gy,gz));const c=getContainer(gx,gy,gz,'grave');
 for(let i=0;i<41;i++)c.slots[i]=slots[i]||null;c.owner=owner;c.xp=Math.max(0,xp|0);
 world.graves=world.graves.filter(g=>!(g.x===gx&&g.y===gy&&g.z===gz&&g.d===(world.dimension||'overworld')));
 world.graves.push({x:gx,y:gy,z:gz,d:world.dimension||'overworld',o:owner,t:Date.now()});if(world.graves.length>GRAVE_MAX)world.graves.shift();
 for(let i=0;i<12;i++)emitParticle(gx+Math.random(),gy+.5+Math.random(),gz+Math.random(),(Math.random()-.5),1+Math.random(),(Math.random()-.5),TEX.smoke);
 return spot;
}
const isGraveId=id=>id>=B.grave&&id<B.grave+4;
function graveSlotsOfPlayer(){return [...inv.slots.map(st=>st||null),...armorSlots.map(st=>st||null),offhand[0]||null];}
function clearCarried(){inv.slots.fill(null);armorSlots.fill(null);offhand[0]=null;onInventoryChange();}
// The grave the local player should be guided to: the newest one of theirs in this dimension.
function myGrave(){const dim=world.dimension||'overworld',list=net.role==='client'?(net.graves||[]):world.graves.filter(g=>g.o==='');for(let i=list.length-1;i>=0;i--)if(list[i].d===dim)return list[i];return null;}
function graveLine(g){return g?`Your things are in a gravestone at ${g.x}, ${g.y}, ${g.z}${g.d!==(world.dimension||'overworld')?' in the '+g.d[0].toUpperCase()+g.d.slice(1):''}. Follow the marker to get them back.`:'';}
// Track the last place the player stood, so a fall into the void still leaves a reachable grave.
{const _up=updatePlayer;updatePlayer=function(dt){_up(dt);const p=player.pos;if(player.onGround&&!player.inWater&&p.y>1&&world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))>=0&&BLOCKS[world.getBlock(Math.floor(p.x),Math.floor(p.y-.2),Math.floor(p.z))]?.fluid!=='lava')(player.lastGround||(player.lastGround=new THREE.Vector3())).copy(p);};}
const deathGrave=el('div','sh',{marginBottom:g(10),maxWidth:g(260),textAlign:'center',lineHeight:1.3,color:'#ffd27a',fontSize:g(10)},$('death'));$('death').insertBefore(deathGrave,$('deathScore'));
{const _die=die;die=function(cause){
 deathGrave.textContent='';
 if(player.mode==='survival'&&gameState!=='dead'){
  const slots=graveSlotsOfPlayer(),xp=Math.floor((player.xp||0)/2);
  if(slots.some(Boolean)){
   const p=player.pos,lost=p.y<1||world.getBlock(Math.floor(p.x),clamp(Math.floor(p.y),0,CH-1),Math.floor(p.z))<0,at=lost&&player.lastGround?player.lastGround:p;
   if(net.role==='client'){netSend({t:'grave',p:[r2(at.x),r2(at.y),r2(at.z)],y:r2(player.yaw),s:slots.map(packStack),x:xp});clearCarried();deathGrave.textContent='Digging your gravestone…';}
   else{const spot=digGrave(at.x,at.y,at.z,slots,'',xp,player.yaw);if(spot){clearCarried();deathGrave.textContent=graveLine(myGrave());}}
  }
 }
 _die(cause);
};}
// "Take All": armour back on, offhand back, inventory items back in their own slots, then the rest.
function graveTakeAll(c){
 const s=c.slots;
 for(let i=0;i<4;i++){const st=s[36+i];if(st&&!armorSlots[i]&&ITEMS[st.id]?.armor===i){armorSlots[i]=st;s[36+i]=null;}}
 if(s[40]&&!offhand[0]){offhand[0]=s[40];s[40]=null;}
 for(let i=0;i<36;i++){const st=s[i];if(st&&!inv.slots[i]){inv.slots[i]=st;s[i]=null;}}
 for(let i=0;i<41;i++){const st=s[i];if(!st)continue;const left=inv.add(st.id,st.count,st);s[i]=left>0?makeStack(st.id,left,st):null;}
 onInventoryChange();return s.every(x=>!x);
}
// An emptied grave crumbles; the experience it kept goes to whoever emptied it.
function removeGrave(c,peer=null){
 const {x,y,z}=c;if(isGraveId(world.getBlock(x,y,z)))world.setBlock(x,y,z,0);world.containers.delete(posKey(x,y,z));
 if(c.xp>0){if(peer){net.credit=peer;try{spawnXP(c.xp,x+.5,y+.5,z+.5);}finally{net.credit=null;}}else{player.xp+=c.xp;sfx.xp();}c.xp=0;}
 for(let i=0;i<10;i++)emitParticle(x+Math.random(),y+Math.random(),z+Math.random(),(Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2,TEX.smoke);
 graveForget(x,y,z);
}
function graveForget(x,y,z){const dim=world.dimension||'overworld',g=world.graves.find(v=>v.x===x&&v.y===y&&v.z===z&&v.d===dim);if(!g)return;world.graves=world.graves.filter(v=>v!==g);
 if(g.o&&net.role==='host'){const q=netJoined().find(p=>p.name===g.o);if(q)netSendGraves(q);}}
// Drop graves whose block is gone (broken, or the area was edited) once their chunk is loaded.
function graveSweep(){const dim=world.dimension||'overworld';for(const g of [...world.graves]){if(g.d!==dim)continue;const id=world.getBlock(g.x,g.y,g.z);if(id>=0&&!isGraveId(id))graveForget(g.x,g.y,g.z);}}
{const _te=tickEntities;tickEntities=function(dt){_te(dt);if(net.role!=='client'&&entityClock.tick%40===7)graveSweep();};}
function buildGraveGui(panel){
 const c=guiData;label(panel,8,6,'Gravestone'+(c.owner?' of '+c.owner:''));
 for(let i=0;i<36;i++){const row=i<9?3:((i-9)/9|0);addSlot(panel,8+(i%9)*18,17+row*18+(i<9?3:0),{arr:c.slots,i,kind:'normal',group:'chest'});}
 for(let i=0;i<5;i++)addSlot(panel,8+i*18,98,{arr:c.slots,i:36+i,kind:'normal',group:'chest'},false,i<4?GUI.ghost[['helmet','chest','legs','boots'][i]]:null);
 const take=el('button','btn',{position:'absolute',left:g(100),top:g(97),width:g(68),height:g(18),margin:0,fontSize:g(10)},panel,'Take All');take.title='Put everything back where it was';
 take.onclick=()=>{if(net.role==='client'&&net.viewJSON===null){toast('Still loading the gravestone…');return;}
  const empty=graveTakeAll(c);sfx.pop();
  if(net.role==='client'){netSend({t:'cset',k:net.viewing,s:c.slots.map(packStack)});net.viewJSON=JSON.stringify(c.slots.map(packStack));}
  else if(empty)removeGrave(c);
  if(empty)closeGui();else{toast('Your inventory is full');renderGui();}};
 label(panel,8,120,'Inventory');addInvSlots(panel,8,130);
}
// Closing an emptied grave by hand removes it too.
{const _cg=closeGui;closeGui=function(){const c=guiOpen==='grave'?guiData:null;_cg();if(c&&net.role!=='client'&&c.slots.every(x=>!x)&&world.containers.get(posKey(c.x,c.y,c.z))===c)removeGrave(c);};}
{const _bg=beginGame;beginGame=function(seed,meta,mode){
 world.graves=Array.isArray(meta?.graves)?meta.graves.filter(validGrave):[];
 world.waypoints=meta?.waypoints&&typeof meta.waypoints==='object'?meta.waypoints:{};world.villages=meta?.villages&&typeof meta.villages==='object'?meta.villages:{};
 return _bg(seed,meta,mode);};}
function buildGraveTextures(){
 artTile('item_grave_compass',T=>{T.ell(8,8,6,6,(x,y,dx,dy)=>dx*dx+dy*dy>.62?[96,90,110]:[214,208,226]);T.line(8,8,10,4,[150,70,220]);T.line(8,8,6,12,[60,60,70]);T.S(8,8,[40,40,40]);T.S(10,3,[200,150,255]);});
 CREATIVE_TABS[3].items.push(B.grave_compass);
 for(const t of CREATIVE_TABS)if(t.items)t.items=t.items.filter(id=>!isGraveId(id));
}
{const _b=buildNetherUpdateTextures;buildNetherUpdateTextures=function(){_b();buildGraveTextures();};}

/* =========================================================================
   51. MAP & WAYPOINTS — the Explorer Map draws the real terrain of loaded
       chunks (top-block colours with height shading; a cave slice in the Nether)
       over a biome survey of everything else, with zoom and drag. Players pin
       named waypoints, kept per world and per dimension, and track one: an
       on-screen marker shows its direction and distance. Your newest gravestone
       gets a marker too. Guests keep their pins in their own browser, per host
       world (net.worldKey).
   ========================================================================= */
const WP_COLORS=['#ff5555','#55aaff','#55ff77','#ffdd44','#ff88ff','#ffaa33','#55ffee','#ffffff'],WP_MAX=60;
const wpDim=()=>world.dimension||'overworld';
function wpAll(){
 if(net.role==='client'){if(!net.wpStore){let o=null;try{o=JSON.parse(store.get('bc.mpwp.'+(net.worldKey||'x'))||'{}');}catch(e){}net.wpStore=o&&typeof o==='object'&&!Array.isArray(o)?o:{};}return net.wpStore;}
 return world.waypoints||(world.waypoints={});
}
function wpList(dim=wpDim()){const all=wpAll();if(!Array.isArray(all[dim]))all[dim]=[];const l=all[dim];for(let i=l.length-1;i>=0;i--){const w=l[i];if(!w||typeof w.n!=='string'||![w.x,w.y,w.z].every(Number.isFinite))l.splice(i,1);}return l;}
function wpSave(){if(net.role==='client')store.set('bc.mpwp.'+(net.worldKey||'x'),JSON.stringify(net.wpStore||{}));else if(world.persist)saveWorld();}
function wpAdd(name,x,y,z){
 const l=wpList();if(l.length>=WP_MAX){toast('That is a lot of pins: remove one first (60 per dimension)');return null;}
 const used=new Set(l.map(w=>w.c)),c=[0,1,2,3,4,5,6,7].find(i=>!used.has(i))??l.length%8;
 const w={n:String(name||'').replace(/[\u0000-\u001f]/g,'').trim().slice(0,24)||'Waypoint '+(l.length+1),x:Math.floor(x),y:Math.floor(y),z:Math.floor(z),c,on:false};
 l.push(w);wpTrack(w,true);wpSave();sfx.pop();return w;
}
function wpTrack(w,on){for(const v of wpList())v.on=v===w?(on??!v.on):false;wpSave();}
function wpRemove(w){const l=wpList(),i=l.indexOf(w);if(i>=0)l.splice(i,1);wpSave();}
const wpDist=w=>Math.round(Math.hypot(w.x+.5-player.pos.x,w.y-player.pos.y,w.z+.5-player.pos.z));

/* ---- on-screen markers: the tracked waypoint and your grave ---- */
const markerLayer=el('div',null,{position:'absolute',inset:0,pointerEvents:'none',overflow:'hidden'},$('hud'));markerLayer.id='markers';
const markerEls=new Map(),_mk=new THREE.Vector3();
function hudMarkers(){
 const out=[],w=wpList().find(v=>v.on);if(w)out.push({k:'wp',x:w.x+.5,y:w.y+1.3,z:w.z+.5,label:w.n,color:WP_COLORS[w.c%8]});
 const gr=myGrave();if(gr)out.push({k:'grave',x:gr.x+.5,y:gr.y+1.3,z:gr.z+.5,label:'Your grave',color:'#c79bff'});
 return out;
}
function updateMarkers(){
 const show=['playing','chat'].includes(gameState)&&$('hud').style.opacity!=='0'&&!photo.on;markerLayer.style.display=show?'block':'none';if(!show)return;
 const list=hudMarkers(),W=innerWidth,H=innerHeight,keys=new Set();
 for(const m of list){keys.add(m.k);let e=markerEls.get(m.k);
  if(!e){e=el('div',null,{position:'absolute',left:0,top:0,transform:'translate(-50%,-50%)',display:'flex',flexDirection:'column',alignItems:'center',gap:g(1),whiteSpace:'nowrap'},markerLayer);
   e.innerHTML='<div class="mk-i" style="width:calc(var(--g)*7);height:calc(var(--g)*7);transform:rotate(45deg);border:var(--g) solid #000;box-shadow:0 0 calc(var(--g)*3) rgba(0,0,0,.5)"></div><div class="mk-t sh" style="font-size:calc(var(--g)*9);color:#fff;background:rgba(0,0,0,.4);padding:0 var(--g)"></div><div class="mk-a" style="position:absolute;left:50%;top:calc(var(--g)*1);margin-left:calc(var(--g)*-4);width:0;height:0;border-left:calc(var(--g)*4) solid transparent;border-right:calc(var(--g)*4) solid transparent;border-bottom:calc(var(--g)*7) solid #fff;display:none"></div>';markerEls.set(m.k,e);}
  e.querySelector('.mk-i').style.background=m.color;e.querySelector('.mk-a').style.borderBottomColor=m.color;
  const d=Math.round(Math.hypot(m.x-player.pos.x,m.y-1.3-player.pos.y,m.z-player.pos.z));
  const t=m.label+' · '+(d<1000?d+' m':(d/1000).toFixed(1)+' km');const tx=e.querySelector('.mk-t');if(tx.textContent!==t)tx.textContent=t;
  // camera space: in front -> project; behind or off screen -> pin to the screen edge with an arrow
  _mk.set(m.x,m.y,m.z).applyMatrix4(camera.matrixWorldInverse);const front=_mk.z<-.1;let sx,sy;
  if(front){_mk.applyMatrix4(camera.projectionMatrix);sx=_mk.x;sy=_mk.y;}else{sx=_mk.x;sy=_mk.y;const l=Math.hypot(sx,sy)||1;sx=sx/l*2;sy=sy/l*2;if(Math.abs(sx)<1e-3&&Math.abs(sy)<1e-3)sy=-2;}
  const lim=[.9,.82],off=!front||Math.abs(sx)>lim[0]||Math.abs(sy)>lim[1];
  if(off){const k=1/Math.max(Math.abs(sx)/lim[0],Math.abs(sy)/lim[1]);sx*=k;sy*=k;}
  const gp=parseFloat(document.body.style.getPropertyValue('--g'))||2,hw=e.offsetWidth/2+4,px=clamp((sx*.5+.5)*W,hw,W-hw),py=clamp((1-(sy*.5+.5))*H,gp*12,H-gp*14);e.style.left=px+'px';e.style.top=py+'px';
  const a=e.querySelector('.mk-a');a.style.display=off?'block':'none';if(off){const ang=Math.atan2(sx,sy),l=Math.hypot(sx,sy)||1;a.style.transform=`translate(${sx/l*gp*11}px,${-sy/l*gp*11}px) rotate(${ang}rad)`;}
  e.style.opacity=d<4?.45:1;
 }
 for(const [k,e] of markerEls)if(!keys.has(k)){e.remove();markerEls.delete(k);}
}
{const _uh=updateHud;updateHud=function(dt){_uh(dt);updateMarkers();};}

/* ---- the Explorer Map ---- */
const mapView={cx:0,cz:0,scale:2,follow:true,place:false,sel:null,naming:null,armDel:null};
const MAPCOL=[],mapChunkCache=new WeakMap(),mapBiomeCache=new Map();
const MAP_BIOME=['#719557','#d3bc7c','#54775b','#d1e0e1','#9eae7c','#416f9e','#2e527d','#4b88a8','#61724b','#477d3a','#a9a050','#ad724d','#3e633b','#90828e','#d1e0e1'];
const MAP_NETHER=['#8c4937','#a3202a','#167a72','#5e4a3c','#5a5660'];
function blockMapColor(id){
 if(MAPCOL[id])return MAPCOL[id];const b=BLOCKS[id];let c=[128,128,128];
 const cv=TILE_CANVAS[TEX_NAME[FACE_TILE[id*6+2]]];if(cv){const d=cv.getContext('2d').getImageData(0,0,16,16).data;let r=0,gg=0,bb=0,n=0;for(let i=0;i<1024;i+=4)if(d[i+3]>100){r+=d[i];gg+=d[i+1];bb+=d[i+2];n++;}if(n)c=[r/n,gg/n,bb/n];}
 if(b?.fluid==='water')c=[52,96,196];else if(b?.fluid==='lava')c=[226,96,24];
 return MAPCOL[id]=c;
}
// Per chunk (cached until it changes): the colour and height of the top surface of each column.
// In the Nether the "top" is the floor of the cave the player is in (a slice at their height).
function mapChunk(c,sliceY){
 const key=(c.rev||0)+':'+sliceY,old=mapChunkCache.get(c);if(old&&old.key===key)return old;
 const col=new Uint8Array(768),h=new Int16Array(256),d=c.data,see=id=>{const b=BLOCKS[id];return b&&(b.solid||b.fluid||LEAVES.has(id)||b.cutout&&!b.plant&&b.model!=='torch');};
 for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){const base=lx+(lz<<4);let y=sliceY>=0?sliceY:CH-1;
  if(sliceY>=0){while(y>1&&d[base+(y<<8)]&&see(d[base+(y<<8)]))y--;}   // climb out of the ceiling into the cave
  while(y>0&&!(d[base+(y<<8)]&&see(d[base+(y<<8)])))y--;
  const id=d[base+(y<<8)];let rgb=blockMapColor(id),k=1;
  if(BLOCKS[id]?.fluid==='water'){let dep=0;while(y-dep>1&&BLOCKS[d[base+((y-dep)<<8)]]?.fluid==='water'&&dep<12)dep++;k=1.15-dep*.05;}
  const tint=(id===B.grass||id===B.grass_taiga||LEAVES.has(id))&&c.biomes?BIOME_TINT[c.biomes[base]]:null;
  for(let i=0;i<3;i++)col[base*3+i]=clamp(rgb[i]*k*(tint?tint[i]:1),0,255);h[base]=y;}
 const o={key,col,h};mapChunkCache.set(c,o);return o;
}
function mapBiome(wx,wz){
 const k=(wx>>3)+','+(wz>>3)+','+wpDim();let v=mapBiomeCache.get(k);if(v)return v;if(mapBiomeCache.size>20000)mapBiomeCache.clear();
 const x=(wx>>3)*8+4,z=(wz>>3)*8+4,dim=wpDim(),b=gen.biomeAt(x,z);
 const hex=dim==='nether'?(gen.BIOME_NAMES.length===5?MAP_NETHER[b]:MAP_NETHER[0]):dim==='end'?(gen.heightAt(x,z)?'#dcd9a5':'#120a1c'):dim==='outerend'?(gen.heightAt(x,z)?(REALM_MAP[b+1]||'#dcd9a5'):'#08040e'):MAP_BIOME[b]||'#9b987b';
 v=[parseInt(hex.slice(1,3),16)*.72,parseInt(hex.slice(3,5),16)*.72,parseInt(hex.slice(5,7),16)*.72];mapBiomeCache.set(k,v);return v;
}
function drawMap(cv){
 const N=128,S=mapView.scale,cx=Math.floor(mapView.cx),cz=Math.floor(mapView.cz),off=mapView.off||(mapView.off=document.createElement('canvas'));off.width=off.height=N;
 const octx=off.getContext('2d'),img=octx.createImageData(N,N),D=img.data,dim=wpDim(),slice=dim==='nether'?clamp(Math.floor(player.pos.y)+1,2,CH-2):-1;
 const H=new Int16Array(N*N).fill(-1);
 for(let pz=0;pz<N;pz++)for(let px=0;px<N;px++){const wx=cx+(px-64)*S,wz=cz+(pz-64)*S,c=world.get(wx>>4,wz>>4),o=(pz*N+px)*4;let r,gg,bb;
  if(c?.data){const m=mapChunk(c,slice),i=(wx&15)+((wz&15)<<4);r=m.col[i*3];gg=m.col[i*3+1];bb=m.col[i*3+2];H[pz*N+px]=m.h[i];}
  else [r,gg,bb]=mapBiome(wx,wz);
  D[o]=r;D[o+1]=gg;D[o+2]=bb;D[o+3]=255;}
 // relief: lighter where the ground rises toward the south-east, darker where it falls
 for(let pz=1;pz<N;pz++)for(let px=0;px<N;px++){const a=H[pz*N+px],b=H[(pz-1)*N+px];if(a<0||b<0)continue;const k=a>b?1.12:a<b?.84:1;if(k!==1){const o=(pz*N+px)*4;D[o]=Math.min(255,D[o]*k);D[o+1]=Math.min(255,D[o+1]*k);D[o+2]=Math.min(255,D[o+2]*k);}}
 octx.putImageData(img,0,0);
 const ctx=cv.getContext('2d'),W=cv.width,sc=W/N;ctx.imageSmoothingEnabled=false;ctx.drawImage(off,0,0,W,W);
 const at=(x,z)=>[((x-cx)/S+64)*sc,((z-cz)/S+64)*sc],inside=(p)=>p[0]>-8&&p[1]>-8&&p[0]<W+8&&p[1]<W+8;
 const u=W/256;ctx.font=Math.round(11*u)+'px Tiny5, monospace';ctx.textBaseline='middle';
 const label=(text,x,y,col)=>{const w=ctx.measureText(text).width;const lx=clamp(x-w/2,2,W-w-2);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(lx-2*u,y-7*u,w+4*u,13*u);ctx.fillStyle=col;ctx.fillText(text,lx,y);};
 const box=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x-w*u/2,y-h*u/2,w*u,h*u);};
 // spawn, graves, other players, waypoints, then you
 if(world.spawn&&dim==='overworld'&&net.role!=='client'){const p=at(world.spawn[0],world.spawn[2]);if(inside(p)){box(p[0],p[1],8,8,'#000');box(p[0],p[1],6,6,'#ffe066');}}
 const graves=net.role==='client'?(net.graves||[]):world.graves.filter(v=>v.o==='');
 for(const gr of graves){if(gr.d!==dim)continue;const p=at(gr.x+.5,gr.z+.5);if(!inside(p))continue;box(p[0],p[1],8,12,'#000');box(p[0],p[1],2,10,'#c79bff');box(p[0],p[1]-2*u,6,2,'#c79bff');}
 if(net.role)for(const a of net.avatars.values()){if(!a.model.g.visible)continue;const p=at(a.pos.x,a.pos.z);if(!inside(p))continue;box(p[0],p[1],6,6,'#000');box(p[0],p[1],4,4,'#fff');label(a.name,p[0],p[1]-10*u,'#fff');}
 for(const w of wpList()){const p=at(w.x+.5,w.z+.5);if(!inside(p))continue;const col=WP_COLORS[w.c%8],r=(w.on?6:4.5)*u;
  ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(Math.PI/4);ctx.fillStyle='#000';ctx.fillRect(-r-u,-r-u,r*2+2*u,r*2+2*u);ctx.fillStyle=col;ctx.fillRect(-r,-r,r*2,r*2);if(w===mapView.sel){ctx.strokeStyle='#fff';ctx.lineWidth=1.5*u;ctx.strokeRect(-r-2.5*u,-r-2.5*u,r*2+5*u,r*2+5*u);}ctx.restore();
  label(w.n,p[0],p[1]+14*u,w.on?'#fff':'#ddd');}
 const pp=at(player.pos.x,player.pos.z);if(inside(pp)){ctx.save();ctx.translate(pp[0],pp[1]);ctx.rotate(-player.yaw+Math.PI);ctx.scale(u,u);ctx.fillStyle='#000';ctx.beginPath();ctx.moveTo(0,10);ctx.lineTo(7,-7);ctx.lineTo(0,-3);ctx.lineTo(-7,-7);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(5,-5);ctx.lineTo(0,-2);ctx.lineTo(-5,-5);ctx.closePath();ctx.fill();ctx.restore();}
 if(mapView.place){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(0,W-20*u,W,20*u);ctx.fillStyle='#ffff55';ctx.fillText('Tap the map to drop a pin',8*u,W-10*u);}
}
buildMapGui=function(panel){
 const dim=wpDim();if(mapView.follow){mapView.cx=player.pos.x;mapView.cz=player.pos.z;}
 label(panel,10,8,dim==='nether'?'Nether Survey':dim==='end'?'End Survey':dim==='outerend'?'Realm Survey':'Explorer Map');
 const zl=label(panel,128,8,'1:'+mapView.scale);zl.style.color='#606060';
 const cv=el('canvas',null,{position:'absolute',left:g(10),top:g(20),width:g(170),height:g(170),imageRendering:'pixelated',cursor:mapView.place?'crosshair':'grab',touchAction:'none',outline:`${g(1)} solid #3a2a18`},panel);cv.width=cv.height=512;
 const toWorld=e=>{const r=cv.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fz=(e.clientY-r.top)/r.height;return [Math.floor(mapView.cx)+(fx*128-64)*mapView.scale,Math.floor(mapView.cz)+(fz*128-64)*mapView.scale];};
 let drag=null;
 cv.onpointerdown=e=>{e.stopPropagation();cv.setPointerCapture?.(e.pointerId);drag={x:e.clientX,y:e.clientY,cx:mapView.cx,cz:mapView.cz,moved:false};};
 cv.onpointermove=e=>{if(!drag)return;const r=cv.getBoundingClientRect(),dx=(e.clientX-drag.x)/r.width*128*mapView.scale,dz=(e.clientY-drag.y)/r.height*128*mapView.scale;if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>6)drag.moved=true;if(drag.moved){mapView.follow=false;mapView.cx=drag.cx-dx;mapView.cz=drag.cz-dz;drawMap(cv);}};
 cv.onpointerup=e=>{const d=drag;drag=null;if(!d||d.moved)return;const [wx,wz]=toWorld(e);
  if(mapView.place){mapView.place=false;const c=world.get(Math.floor(wx)>>4,Math.floor(wz)>>4);let y=Math.floor(player.pos.y);
   if(c?.data&&dim!=='nether'){const m=mapChunk(c,-1);y=m.h[(Math.floor(wx)&15)+((Math.floor(wz)&15)<<4)]+1;}else if(dim==='overworld')y=gen.heightAt(Math.floor(wx),Math.floor(wz))+1;
   const w=wpAdd('',wx,y,wz);if(w){mapView.sel=w;mapView.naming=w;}buildGui();return;}
  // tap a pin to select and track it
  let best=null,bd=(10*mapView.scale/(cv.getBoundingClientRect().width/170))**2*2;for(const w of wpList()){const dd=(w.x+.5-wx)**2+(w.z+.5-wz)**2;if(dd<bd){bd=dd;best=w;}}
  if(best){mapView.sel=best;wpTrack(best,true);mapView.armDel=null;sfx.click();buildGui();}};
 cv.onwheel=e=>{e.preventDefault();mapZoom(e.deltaY>0?1:-1);};
 drawMap(cv);
 // controls under the map
 const btn=(x,w,text,tip,fn)=>{const b=el('button','btn',{position:'absolute',left:g(x),top:g(193),width:g(w),height:g(16),margin:0,fontSize:g(9)},panel,text);b.title=tip;b.onclick=e=>{e.stopPropagation();clickSound();fn();};return b;};
 btn(10,16,'−','Zoom out (mouse wheel)',()=>mapZoom(1));btn(28,16,'+','Zoom in (mouse wheel)',()=>mapZoom(-1));
 btn(46,40,'Center','Center the map on you',()=>{mapView.follow=true;buildGui();});
 btn(88,44,'Pin here','Pin a waypoint where you stand',()=>{const w=wpAdd('',player.pos.x,player.pos.y,player.pos.z);if(w){mapView.sel=w;mapView.naming=w;buildGui();}});
 const pb=btn(134,46,mapView.place?'Cancel':'+ Pin','Then tap the map where the pin goes',()=>{mapView.place=!mapView.place;buildGui();});if(mapView.place)pb.style.color='#ffff55';
 // waypoint list
 const list=wpList();label(panel,188,8,'Waypoints '+list.length);
 const box=el('div',null,{position:'absolute',left:g(188),top:g(20),width:g(104),height:g(122),overflowY:'auto',background:'#8b8b8b',boxShadow:`inset ${g(1)} ${g(1)} 0 #373737, inset ${g(-1)} ${g(-1)} 0 #fff`,touchAction:'pan-y'},panel);
 if(!list.length)el('div',null,{padding:g(4),fontSize:g(9),color:'#303030',lineHeight:1.3},box,'No pins yet. Use “Pin here”, or “+ Pin” and tap the map.');
 for(const w of list){const sel=w===mapView.sel,row=el('div',null,{display:'flex',alignItems:'center',gap:g(3),padding:`${g(2)} ${g(3)}`,cursor:'pointer',background:sel?'rgba(255,255,255,.45)':w.on?'rgba(255,255,160,.3)':'transparent',fontSize:g(9),color:'#202020'},box);
  el('span',null,{width:g(6),height:g(6),flex:'none',background:WP_COLORS[w.c%8],border:`${g(1)} solid #000`,transform:'rotate(45deg)'},row);
  const nm=el('span',null,{flex:'1',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'},row);nm.textContent=(w.on?'▶ ':'')+w.n;
  el('span',null,{color:'#404040'},row,String(wpDist(w)));
  row.onclick=e=>{e.stopPropagation();mapView.sel=w;mapView.armDel=null;wpTrack(w,!(w.on&&sel));mapView.follow=false;mapView.cx=w.x;mapView.cz=w.z;clickSound();buildGui();};}
 // actions for the selected pin
 const w=list.includes(mapView.sel)?mapView.sel:null;
 if(mapView.naming&&mapView.naming===w){const inp=el('input','field',{position:'absolute',left:g(188),top:g(146),width:g(104),height:g(16),fontSize:g(9)},panel);inp.maxLength=24;inp.value=w.n;inp.setAttribute('aria-label','Waypoint name');
  const done=()=>{if(mapView.naming!==w)return;w.n=inp.value.replace(/[\u0000-\u001f]/g,'').trim().slice(0,24)||w.n;mapView.naming=null;wpSave();buildGui();};
  inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();done();}};inp.onblur=done;inp.onmousedown=e=>e.stopPropagation();setTimeout(()=>{inp.focus();inp.select();},0);
  el('div','t',{left:g(188),top:g(166),fontSize:g(8),color:'#505050'},panel,'Name it, then Enter');}
 else if(w){const a=(y,text,tip,fn)=>{const b=el('button','btn',{position:'absolute',left:g(188),top:g(y),width:g(104),height:g(15),margin:0,fontSize:g(9)},panel,text);b.title=tip;b.onclick=e=>{e.stopPropagation();clickSound();fn();};return b;};
  a(145,w.on?'Stop tracking':'Track','Show it on screen',()=>{wpTrack(w,!w.on);buildGui();});
  a(161,'Rename','Rename this pin',()=>{mapView.naming=w;buildGui();});
  const del=a(177,mapView.armDel===w?'Confirm remove':'Remove','Remove this pin',()=>{if(mapView.armDel!==w){mapView.armDel=w;buildGui();return;}wpRemove(w);mapView.sel=null;mapView.armDel=null;buildGui();});if(mapView.armDel===w)del.style.color='#ff8080';}
 else el('div',null,{position:'absolute',left:g(188),top:g(148),width:g(104),fontSize:g(8),color:'#505050',lineHeight:1.3},panel,'Tap a pin or a row to track it. Drag the map to look around.');
 label(panel,188,198,'X '+Math.floor(player.pos.x)+' Z '+Math.floor(player.pos.z)).style.fontSize=g(8);
};
function mapZoom(d){const S=[1,2,4,8,16],i=clamp(S.indexOf(mapView.scale)+d,0,S.length-1);if(S[i]!==mapView.scale){mapView.scale=S[i];if(guiOpen==='map')buildGui();}}
{const _og=openGui;openGui=function(kind,data){if(kind==='map'){mapView.follow=true;mapView.place=false;mapView.naming=null;mapView.armDel=null;}return _og(kind,data);};}
// /waypoint add <name> | remove <name> | track <name> | list | clear   (alias /wp)
{const _cmd=command;command=function(line){
 const args=line.trim().split(/\s+/),cmd=(args[0]||'').toLowerCase();
 if(cmd!=='/waypoint'&&cmd!=='/wp')return _cmd(line);
 const sub=(args[1]||'list').toLowerCase(),name=args.slice(2).join(' '),l=wpList(),find=()=>l.find(w=>w.n.toLowerCase()===name.toLowerCase())||l.find(w=>w.n.toLowerCase().startsWith(name.toLowerCase()));
 if(sub==='add'){const w=wpAdd(name,player.pos.x,player.pos.y,player.pos.z);if(w)chatLine(`Pinned "${w.n}" at ${w.x}, ${w.y}, ${w.z} and tracking it`);return true;}
 if(sub==='list'){chatLine(l.length?l.map(w=>(w.on?'▶':'')+w.n+' ('+wpDist(w)+' m)').join(' · '):'No waypoints in this dimension. /wp add <name> pins one here.');return true;}
 if(sub==='clear'){wpTrack(null,false);chatLine('Not tracking anything');return true;}
 const w=name&&find();if(!w){chatLine('Usage: /wp add|remove|track <name>, /wp list, /wp clear');return false;}
 if(sub==='remove'||sub==='del'){wpRemove(w);chatLine(`Removed "${w.n}"`);return true;}
 if(sub==='track'){wpTrack(w,true);chatLine(`Tracking "${w.n}" (${wpDist(w)} m)`);return true;}
 chatLine('Usage: /wp add|remove|track <name>, /wp list, /wp clear');return false;};}

/* =========================================================================
   52. PHOTO MODE — P (or Pause → Photo Mode) hides the HUD, freezes time, mobs,
       waves and clouds, and flies a free camera with FOV, roll, time of day and
       (with Fancy/Ultra shaders) depth of field with autofocus. F2/Enter saves a
       PNG of the 3D view. In multiplayer the world keeps running for everyone
       else, so mobs are frozen only in your view.
   ========================================================================= */
const photo={on:false,freeze:false,pos:new THREE.Vector3(),vel:new THREE.Vector3(),yaw:0,pitch:0,roll:0,fov:70,dof:0,focus:12,focusLock:false,grid:false,help:true,capture:false,keys:new Set(),frozen:null,move:{x:0,z:0,y:0}};
const photoUI=el('div',null,{position:'absolute',inset:0,pointerEvents:'none',display:'none',zIndex:5},$('ui'));photoUI.id='photoUI';
photoUI.innerHTML=`<div id="phGrid" style="position:absolute;inset:0;display:none;background:
 linear-gradient(90deg,transparent calc(33.33% - .5px),rgba(255,255,255,.35) calc(33.33% - .5px),rgba(255,255,255,.35) calc(33.33% + .5px),transparent calc(33.33% + .5px),transparent calc(66.66% - .5px),rgba(255,255,255,.35) calc(66.66% - .5px),rgba(255,255,255,.35) calc(66.66% + .5px),transparent calc(66.66% + .5px)),
 linear-gradient(0deg,transparent calc(33.33% - .5px),rgba(255,255,255,.35) calc(33.33% - .5px),rgba(255,255,255,.35) calc(33.33% + .5px),transparent calc(33.33% + .5px),transparent calc(66.66% - .5px),rgba(255,255,255,.35) calc(66.66% - .5px),rgba(255,255,255,.35) calc(66.66% + .5px),transparent calc(66.66% + .5px))"></div>
 <div id="phHelp" class="sh" style="position:absolute;left:calc(var(--g)*4);top:calc(var(--g)*4);font-size:calc(var(--g)*9);line-height:1.45;background:rgba(0,0,0,.45);padding:calc(var(--g)*4) calc(var(--g)*6);white-space:pre"></div>
 <div id="phBar" class="sh" style="position:absolute;left:50%;bottom:calc(var(--g)*5);transform:translateX(-50%);font-size:calc(var(--g)*9);background:rgba(0,0,0,.45);padding:calc(var(--g)*3) calc(var(--g)*7);white-space:nowrap"></div>
 <div id="phFlash" style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s"></div>
 <div id="phShot" class="panel" style="position:absolute;right:calc(var(--g)*6);bottom:calc(var(--g)*20);padding:calc(var(--g)*4);display:none;pointer-events:auto;text-align:center;font-size:calc(var(--g)*9)"></div>`;
const PHOTO_HELP='Photo mode\nWASD move · Space / Shift up / down · Ctrl faster\nMouse look (click to capture) · Wheel zoom (FOV)\nQ / E roll · R reset · , / . time of day\n[ / ] background blur · F lock focus · G grid\nF2 or Enter save picture · H hide help · Esc or P exit';
function photoEnter(){
 if(photo.on||!['playing','paused'].includes(gameState))return;const wasPaused=gameState==='paused';
 photo.on=true;photo.freeze=!net.role;photo.pos.copy(camera.position);photo.vel.set(0,0,0);photo.yaw=player.yaw;photo.pitch=player.pitch;photo.roll=0;photo.fov=CONFIG.fov;photo.keys.clear();photo.focusLock=false;
 if(cameraMode===2){photo.yaw+=Math.PI;photo.pitch=-photo.pitch;}
 // in multiplayer the host keeps simulating for everyone; freeze only what we draw
 photo.frozen=net.role?new Map(entities.map(e=>[e,{p:e.model.g.position.clone(),r:e.model.g.rotation.clone(),l:e.model.limbs.map(l=>l.node.rotation[l.axis])}])):null;
 gameState='photo';keys.clear();mouse.left=mouse.right=false;onStateChange('photo');document.body.classList.add('photo');
 photoUI.style.display='block';$('phHelp').textContent=PHOTO_HELP;$('phHelp').style.display=photo.help?'block':'none';$('phGrid').style.display=photo.grid?'block':'none';$('phShot').style.display='none';
 if(wasPaused&&!locked)requestLock(false);
 toast(net.role?'Photo mode · the world keeps running for other players':'Photo mode · time and mobs are frozen');photoBar();
}
function photoExit(toPause=false){
 if(!photo.on)return;photo.on=false;photo.capture=false;photo.frozen=null;photoUI.style.display='none';document.body.classList.remove('photo');
 for(const e of entities)e.model.g.visible=true;
 camera.fov=CONFIG.fov;camera.updateProjectionMatrix();camera.rotation.z=0;lastCenter=null;
 if(toPause){setState('paused');saveWorld();}else{gameState='playing';onStateChange('playing');if(!locked)requestLock();}
}
function photoBar(){const t=timeClock(dayTime);$('phBar').textContent=`FOV ${Math.round(photo.fov)} · Roll ${Math.round(photo.roll*180/Math.PI)}° · Blur ${photo.dof?Math.round(photo.dof*100)+'%'+(photo.focusLock?' (focus locked)':''):shadersOn()?'off':'needs shaders'} · ${t}${photo.freeze?' · frozen':''}`;}
// Autofocus: distance to the first solid block at the centre of the view.
function photoAutofocus(){const o=camera.position;camera.getWorldDirection(_rd);let t=0;for(;t<160;t+=.25){const id=world.getBlock(Math.floor(o.x+_rd.x*t),Math.floor(o.y+_rd.y*t),Math.floor(o.z+_rd.z*t));if(id<0||id>0&&BLOCKS[id].solid)break;}
 for(const e of entities){if(e.dead)continue;const d=e.model.g.position.distanceTo(o),p=e.model.g.position,h=MOB_DEFS[e.kind].h*mobScale(e);if(d<t){const q=o.clone().addScaledVector(_rd,d);if(Math.abs(q.x-p.x)<.6&&Math.abs(q.z-p.z)<.6&&q.y>p.y-.2&&q.y<p.y+h+.2)t=d;}}
 return Math.max(.5,t);}
function photoCamera(dt){
 const k=photo.keys,tm=touchMove,fast=k.has('ControlLeft')||k.has('ControlRight')?4:1;
 let f=(k.has('KeyW')?1:0)-(k.has('KeyS')?1:0),s=(k.has('KeyD')?1:0)-(k.has('KeyA')?1:0),u=(k.has('Space')?1:0)-(k.has('ShiftLeft')||k.has('ShiftRight')?1:0);
 if(tm?.active){f+=tm.f;s+=tm.s;}u+=photo.move.y;
 const sy=Math.sin(photo.yaw),cy=Math.cos(photo.yaw),cp=Math.cos(photo.pitch),sp=Math.sin(photo.pitch),speed=6*fast;
 const tx=(-sy*cp*f+cy*s)*speed,ty=(sp*f+u)*speed,tz=(-cy*cp*f-sy*s)*speed,a=1-Math.exp(-dt*8);
 photo.vel.x+=(tx-photo.vel.x)*a;photo.vel.y+=(ty-photo.vel.y)*a;photo.vel.z+=(tz-photo.vel.z)*a;photo.pos.addScaledVector(photo.vel,dt);
 // stay near the player so the terrain around the camera is loaded
 const dx=photo.pos.x-player.pos.x,dz=photo.pos.z-player.pos.z,l=Math.hypot(dx,dz),max=Math.max(48,(CONFIG.renderDistance-2)*16);if(l>max){photo.pos.x=player.pos.x+dx/l*max;photo.pos.z=player.pos.z+dz/l*max;}
 photo.pos.y=clamp(photo.pos.y,-16,CH+64);
 if(k.has('KeyQ'))photo.roll+=dt*.8;if(k.has('KeyE'))photo.roll-=dt*.8;
 if((k.has('Comma')||k.has('Period'))&&net.role!=='client'){setWorldTime(dayTime+(k.has('Period')?1:-1)*dt*.03);}
 if(k.has('BracketLeft'))photo.dof=Math.max(0,photo.dof-dt*.6);if(k.has('BracketRight'))photo.dof=Math.min(1,photo.dof+dt*.6);
 camera.position.copy(photo.pos);camera.rotation.set(photo.pitch,photo.yaw,photo.roll,'YXZ');
 if(Math.abs(camera.fov-photo.fov)>.01){camera.fov=photo.fov;camera.updateProjectionMatrix();}
 updateSky(0,camera.position);camera.updateMatrixWorld();if(!photo.focusLock&&photo.dof>0){const t=photoAutofocus();photo.focus+=(t-photo.focus)*Math.min(1,dt*6);}
 photo.barT=(photo.barT||0)-dt;if(photo.barT<=0){photo.barT=.25;photoBar();}
}
{const _uc=updateCamera;updateCamera=function(dt){
 if(!photo.on)return _uc(dt);const cm=cameraMode;cameraMode=cm||1;try{_uc(dt);}finally{cameraMode=cm;}boomFx.trauma=0;photoCamera(dt);};}
{const _rh=renderHeld;renderHeld=function(){if(photo.on)return;return _rh();};}
{const _uc2=updateChunks;updateChunks=function(px,pz,b){if(photo.on){px=photo.pos.x;pz=photo.pos.z;}return _uc2(px,pz,b);};}
// multiplayer: put every mob model back where it was when the shutter view froze
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);if(!photo.on||!photo.frozen)return;
 for(const e of entities){const f=photo.frozen.get(e);if(!f){e.model.g.visible=false;continue;}e.model.g.position.copy(f.p);e.model.g.rotation.copy(f.r);e.model.limbs.forEach((l,i)=>l.node.rotation[l.axis]=f.l[i]);}};}
function photoStamp(){const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;}
function photoCapture(){
 photo.capture=false;const name='Minercraft-'+photoStamp()+'.png';
 renderer.domElement.toBlob(blob=>{if(!blob){toast('Could not save the picture');return;}
  const url=URL.createObjectURL(blob),fl=$('phFlash');fl.style.transition='none';fl.style.opacity=.85;requestAnimationFrame(()=>{fl.style.transition='opacity .35s';fl.style.opacity=0;});sfx.click();
  const box=$('phShot');box.innerHTML='';box.style.display='block';const img=el('img',null,{display:'block',width:g(96),height:'auto',marginBottom:g(3),border:`${g(1)} solid #000`},box);img.src=url;
  const row=el('div',null,{display:'flex',gap:g(3),justifyContent:'center'},box);
  const save=()=>{const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();};
  const b1=el('button','btn',{width:g(46),height:g(15),margin:0,fontSize:g(9)},row,'Save');b1.onclick=e=>{e.stopPropagation();save();};
  let file=null;try{file=new File([blob],name,{type:'image/png'});}catch(e){}
  if(file&&navigator.canShare?.({files:[file]})){const b2=el('button','btn',{width:g(46),height:g(15),margin:0,fontSize:g(9)},row,'Share');b2.onclick=e=>{e.stopPropagation();navigator.share({files:[file],title:'Minercraft'}).catch(()=>{});};}
  if(!touchUI.on)save();   // desktop: download straight away; touch: let the tap on Save/Share do it
  clearTimeout(photo.shotT);photo.shotT=setTimeout(()=>{box.style.display='none';setTimeout(()=>URL.revokeObjectURL(url),60000);},touchUI.on?9000:4000);
 },'image/png');
}
document.addEventListener('keydown',e=>{
 if(gameState==='playing'&&e.code==='KeyP'&&!e.repeat&&e.target?.tagName!=='INPUT'){e.preventDefault();photoEnter();return;}
 if(gameState!=='photo')return;e.preventDefault();
 if(e.repeat&&!['Comma','Period','BracketLeft','BracketRight'].includes(e.code))return;
 if(e.code==='Escape'||e.code==='KeyP'){photoExit(false);return;}
 if(e.code==='F2'||e.code==='Enter'){photo.capture=true;return;}
 if(e.code==='KeyH'){photo.help=!photo.help;$('phHelp').style.display=photo.help?'block':'none';return;}
 if(e.code==='KeyG'){photo.grid=!photo.grid;$('phGrid').style.display=photo.grid?'block':'none';return;}
 if(e.code==='KeyR'){photo.roll=0;photo.fov=CONFIG.fov;photo.dof=0;photoBar();return;}
 if(e.code==='KeyF'){photo.focusLock=!photo.focusLock;if(!photo.focusLock&&!photo.dof)photo.dof=.5;toast(photo.focusLock?'Focus locked at '+photo.focus.toFixed(1)+' blocks':'Autofocus');photoBar();return;}
 photo.keys.add(e.code);
});
document.addEventListener('keyup',e=>photo.keys.delete(e.code));
addEventListener('blur',()=>photo.keys.clear());
document.addEventListener('mousemove',e=>{if(gameState!=='photo'||!(locked||noLock))return;const s=.0022*CONFIG.sensitivity*(photo.fov/70);photo.yaw-=e.movementX*s;photo.pitch=clamp(photo.pitch-e.movementY*s,-Math.PI/2+.001,Math.PI/2-.001);});
canvas.addEventListener('mousedown',()=>{if(gameState==='photo'&&!locked&&!noLock)requestLock(true);});
addEventListener('wheel',e=>{if(gameState!=='photo')return;photo.fov=clamp(photo.fov+(e.deltaY>0?4:-4),10,120);photoBar();},{passive:true});
for(const e of [chatLog,effectHud,compassHud,advanceToast])e.classList.add('hud-extra');
$('bPhoto').onclick=()=>{clickSound();photoEnter();};

/* =========================================================================
   53. PATHFINDING — mobs route around walls, climb stairs, slabs and one-block
       steps, and drop down at most three blocks (the same limit unsafeStep uses,
       which stays the final ledge/lava guard). A* runs over standable voxels;
       requests queue up and share a per-tick node and time budget (NAV), so
       twenty chasing mobs cost about what three do. Paths are followed by
       steering e.yaw at the next node; mobPhysics does the stepping.
   ========================================================================= */
const NAV={queue:[],budgetNodes:900,budgetMs:.8,maxNodes:420,ms:0,nodes:0,searches:0};
const NAV_NOSTAND=new Set(['fence','gate','gate_open','door','door_open','trapdoor_open','pane']);
function navOpts(e){const d=MOB_DEFS[e.kind],s=mobScale(e);return {h:Math.max(1,Math.ceil(d.h*s-.05)),w:Math.min(.45,d.w*s),fire:!!d.fireImmune,doors:e.kind==='villager',reach:1.2};}
// One voxel for a body to pass through: 0 free, 1 water, 2 lava (hurts), -1 blocked or not loaded.
function navCell(x,y,z,o){
 const id=world.getBlock(x,y,z);if(id===0)return 0;if(id<0)return -1;const b=BLOCKS[id];if(!b)return -1;
 if(b.fluid)return b.fluid==='water'?1:2;
 if(id===B.cactus)return -1;
 if(!b.solid)return 0;
 const m=b.model;if(m==='door_open'||m==='gate_open'||m==='trapdoor_open')return 0;
 if(m==='door'&&o.doors)return 0;            // villagers open doors on the way
 return -1;
}
// Cost of standing with feet in (x,y,z), or -1 if a body can't stand there.
function navStand(x,y,z,o){
 if(y<1||y>=CH-2)return -1;let wet=false;
 for(let k=0;k<o.h;k++){const c=navCell(x,y+k,z,o);if(c<0||c===2&&!o.fire)return -1;if(c===1&&k===0)wet=true;}
 const id=world.getBlock(x,y-1,z);if(id<0)return -1;const b=BLOCKS[id];
 if(wet)return 3;                                          // swimming
 if(!b.solid)return b.fluid==='water'?3:b.fluid==='lava'&&o.fire?2:-1;
 if(NAV_NOSTAND.has(b.model))return -1;                    // fences and gates are too tall to step onto
 if(!o.fire&&(id===B.magma_block||id===B.cactus))return -1;
 return 1;
}
function navClear(x,y,z,o){for(let k=0;k<o.h;k++){const c=navCell(x,y+k,z,o);if(c<0||c===2&&!o.fire)return false;}return true;}
const NAV_DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function navSearch(sx,sy,sz,tx,ty,tz,o,cap){
 const seen=new Map(),heap=[],key=(x,y,z)=>((x&1023)<<17)|((z&1023)<<7)|(y&127);
 const H=(x,y,z)=>{const dx=Math.abs(x-tx),dz=Math.abs(z-tz);return Math.max(dx,dz)+.414*Math.min(dx,dz)+Math.abs(y-ty)*.5;};
 const push=n=>{let i=heap.length;heap.push(n);while(i>0){const p=(i-1)>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p;}heap[i]=n;};
 const pop=()=>{const top=heap[0],last=heap.pop();const n=heap.length;if(n){let i=0;for(;;){const l=2*i+1,r=l+1;let m=i,mf=last.f;if(l<n&&heap[l].f<mf){m=l;mf=heap[l].f;}if(r<n&&heap[r].f<mf)m=r;if(m===i)break;heap[i]=heap[m];i=m;}heap[i]=last;}return top;};
 const start={x:sx,y:sy,z:sz,g:0,f:H(sx,sy,sz),h:H(sx,sy,sz),p:null,c:false};seen.set(key(sx,sy,sz),start);push(start);
 let best=start,done=null,n=0;const reach2=(o.reach||1.2)**2;
 const add=(from,x,y,z,cost)=>{const k=key(x,y,z),g=from.g+cost;let v=seen.get(k);
  if(v){if(v.c||v.g<=g)return;v.g=g;v.f=g+v.h;v.p=from;push(v);return;}
  const h=H(x,y,z);v={x,y,z,g,f:g+h,h,p:from,c:false};seen.set(k,v);push(v);};
 while(heap.length&&n<cap){
  const c=pop();if(c.c)continue;c.c=true;n++;
  const gx=c.x+.5-tx,gz=c.z+.5-tz;if(gx*gx+gz*gz<=reach2&&Math.abs(c.y-ty)<=1.5){done=c;break;}
  if(c.h<best.h)best=c;
  for(let i=0;i<8;i++){const [dx,dz]=NAV_DIRS[i],nx=c.x+dx,nz=c.z+dz,diag=i>3;
   const s=navStand(nx,c.y,nz,o);
   if(s>=0){if(diag&&!(navClear(c.x+dx,c.y,c.z,o)&&navClear(c.x,c.y,c.z+dz,o)))continue;add(c,nx,c.y,nz,s*(diag?1.414:1));continue;}
   if(diag)continue;
   const up=navStand(nx,c.y+1,nz,o);
   if(up>=0){if(navCell(c.x,c.y+o.h,c.z,o)===0)add(c,nx,c.y+1,nz,up+.6);continue;}
   if(!navClear(nx,c.y,nz,o))continue;                    // a wall
   for(let d=1;d<=3;d++){const s2=navStand(nx,c.y-d,nz,o);if(s2>=0){add(c,nx,c.y-d,nz,s2+d*.4);break;}if(navCell(nx,c.y-d,nz,o)!==0)break;}
  }
 }
 const end=done||best,path=[];for(let v=end;v&&v!==start;v=v.p)path.push([v.x,v.y,v.z]);path.reverse();
 return {path,ok:!!done,n};
}
function navRequest(e,tx,ty,tz,o){if(e.navReq){e.navReq.tx=tx;e.navReq.ty=ty;e.navReq.tz=tz;return;}e.navReq={tx,ty,tz,o};NAV.queue.push(e);}
function navProcess(){
 const t0=performance.now();let nodes=0,searches=0;
 while(NAV.queue.length&&nodes<NAV.budgetNodes&&performance.now()-t0<NAV.budgetMs){
  const e=NAV.queue.shift(),r=e.navReq;e.navReq=null;if(!r||e.dead||!entities.includes(e))continue;
  const sx=Math.floor(e.pos.x),sy=Math.floor(e.pos.y+.05),sz=Math.floor(e.pos.z);
  if(Math.abs(r.tx-e.pos.x)>48||Math.abs(r.tz-e.pos.z)>48){e.path=null;e.pathGoal=[r.tx,r.ty,r.tz];e.pathT=entityClock.tick;continue;}
  const res=navSearch(sx,sy,sz,Math.floor(r.tx),Math.floor(r.ty+.05),Math.floor(r.tz),r.o,Math.max(60,Math.min(NAV.maxNodes,NAV.budgetNodes-nodes)));
  nodes+=res.n;searches++;e.path=res.path;e.pathI=0;e.pathOk=res.ok;e.pathGoal=[r.tx,r.ty,r.tz];e.pathT=entityClock.tick;
 }
 NAV.nodes=nodes;NAV.searches=searches;NAV.ms=NAV.ms*.9+(performance.now()-t0)*.1;
}
// Is the straight walk from p to the centre of cell n clear at n's level? Lets mobs cut corners
// across open ground instead of zig-zagging through every node.
function navStraight(p,n,o){
 const x0=p.x,z0=p.z,x1=n[0]+.5,z1=n[2]+.5,len=Math.hypot(x1-x0,z1-z0),steps=Math.ceil(len/.3),w=(o.w||.3)+.05;
 if(Math.floor(p.y+.05)!==n[1]||len>10)return false;
 for(let i=1;i<=steps;i++){const t=i/steps,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;   // the body's four corners, not just its centre
  for(const [ax,az] of [[-w,-w],[w,-w],[-w,w],[w,w]])if(navStand(Math.floor(x+ax),n[1],Math.floor(z+az),o)!==1)return false;}
 return true;
}
// Steer e.yaw toward (tx,ty,tz) along a path. Returns false when the mob is as close as it can
// get (the target is unreachable and it stands at the nearest point), so the caller can stop.
function navYaw(e,tx,ty,tz,o=null){
 const p=e.pos,dx=tx-p.x,dz=tz-p.z,dd=dx*dx+dz*dz;
 if(dd<2.25&&Math.abs(ty-p.y)<1.2){e.yaw=Math.atan2(dx,dz);e.path=null;return true;}
 o=o||navOpts(e);const tick=entityClock.tick,g=e.pathGoal;
 // stuck check: a mob that should be moving but hasn't for a second gets a fresh path
 if(!e.navAt||tick-e.navAt>=20){if(e.navAt&&e.navPos&&Math.hypot(p.x-e.navPos[0],p.z-e.navPos[1])<.3&&e.path){e.path=null;e.pathGoal=null;e.yaw+=(Math.random()-.5)*1.5;}e.navAt=tick;e.navPos=[p.x,p.z];}
 const moved=g&&((g[0]-tx)**2+(g[2]-tz)**2>Math.max(4,dd*.04)||Math.abs(g[1]-ty)>2.5);
 if(!g||moved||tick-(e.pathT||0)>(e.pathOk?50:25))navRequest(e,tx,ty,tz,o);
 const path=e.path;
 if(path&&e.pathI<path.length){
  let n=path[e.pathI];
  for(;;){const ndx=n[0]+.5-p.x,ndz=n[2]+.5-p.z;
   const next=path[e.pathI+1];
   if(ndx*ndx+ndz*ndz<.12&&Math.abs(n[1]-p.y)<1.4||next&&navStraight(p,next,o)){e.pathI++;if(e.pathI>=path.length)break;n=path[e.pathI];continue;}
   break;}
  if(e.pathI<path.length){n=path[e.pathI];if(o.doors)navDoor(e,n);e.yaw=Math.atan2(n[0]+.5-p.x,n[2]+.5-p.z);return true;}
 }
 if(path&&!e.pathOk&&path.length&&e.pathI>=path.length)return false;   // nearest reachable spot
 e.yaw=Math.atan2(dx,dz);return true;
}
// Villagers open a closed door that is next on their path and shut it behind them.
function navDoor(e,n){
 for(const yy of [n[1],n[1]+1]){const id=world.getBlock(n[0],yy,n[2]);if(BLOCKS[id]?.model==='door'&&id<116){
  const d=Math.hypot(n[0]+.5-e.pos.x,n[2]+.5-e.pos.z);if(d<2.2&&net.role!=='client'&&toggleShape(n[0],yy,n[2]))e.doorOpen=[n[0],yy,n[2],entityClock.tick+50];return;}}
}
function navCloseDoor(e){
 const dr=e.doorOpen;if(!dr||entityClock.tick<dr[3])return;
 if(Math.hypot(dr[0]+.5-e.pos.x,dr[2]+.5-e.pos.z)<1.3){dr[3]=entityClock.tick+10;return;}
 const id=world.getBlock(dr[0],dr[1],dr[2]);if(BLOCKS[id]?.model==='door_open'&&id<116)toggleShape(dr[0],dr[1],dr[2]);e.doorOpen=null;
}
{const _te=tickEntities;tickEntities=function(dt){_te(dt);if(gameState!=='loading')navProcess();};}

/* =========================================================================
   54. LIVING VILLAGES — villagers keep a daily routine: up at dawn, off to their
       workstation (farmers tend the village fields), together at the well in the
       afternoon, home and asleep in bed at night, opening doors on the way. When
       monsters come close they run home and the guardians widen their patrol;
       a village with no guardian gets one. On the host only, a village whose
       chunks are loaded grows by one piece (house, farm, pen or lamp, in its own
       style) every in-game day or two, built block by block. Growth only touches
       blocks nobody has edited, and stops the moment a target block changes, so
       it never overwrites a player's build. State lives in world.villages.
   ========================================================================= */
const VILLAGE={tick:0,toastT:0,build:null};
const VJOBS=new Set([B.crafting_table,B.furnace,B.furnace+1,B.furnace+2,B.furnace+3,B.bookshelf,B.farmland,B.farmland_wet,B.hay_bale,B.enchanting_table,B.brewing_stand]);
function villageOf(x,z){if(!gen?.villageAt||world.dimension&&world.dimension!=='overworld')return null;const C=gen.VCELL;
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const gx=Math.floor(x/C)+dx,gz=Math.floor(z/C)+dz,v=gen.villageAt(gx,gz);if(v&&Math.abs(v.cx-x)<96&&Math.abs(v.cz-z)<96)return {v,key:gx+','+gz};}return null;}
function villagePhase(){const t=dayTime;return t<.03||t>=.47?'sleep':t<.3?'work':t<.42?'gather':'home';}
function nearBlock(x,y,z,r,test,ry=2){let best=null,bd=1e9;for(let dy=-ry;dy<=ry;dy++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){const id=world.getBlock(x+dx,y+dy,z+dz);if(id>0&&test(id)){const d=dx*dx+dz*dz+dy*dy;if(d<bd){bd=d;best=[x+dx,y+dy,z+dz];}}}return best;}
// Beds: foot ids B.bed..+3 and head ids B.bed_head..+3 by facing; SHAPE_DIR[facing] points from the foot to the head.
// bedPoseAt finds the bed at/next to a cell and returns where a sleeper lies: feet at the foot end, head on the pillow.
function bedPoseAt(x,y,z){
 // Accept either block of the pair, normalize it to the foot, then validate the matching head.
 let id=world.getBlock(x,y,z),f=BLOCKS[id]?.facing,fx=x,fz=z;
 if(id>=B.bed_head&&id<B.bed_head+4){const u=SHAPE_DIR[f];if(!u)return null;fx=x-u[0];fz=z-u[1];id=world.getBlock(fx,y,fz);}
 if(!(id>=B.bed&&id<B.bed+4))return null;
 f=BLOCKS[id].facing;const u=SHAPE_DIR[f];if(!u)return null;
 const hx=fx+u[0],hz=fz+u[1],hid=world.getBlock(hx,y,hz);
 if(!(hid>=B.bed_head&&hid<B.bed_head+4)||BLOCKS[hid]?.facing!==f)return null;
 const L=MOB_DEFS.villager.h*.9;
 return {x:hx+.5+u[0]*.32-u[0]*L,z:hz+.5+u[1]*.32-u[1]*L,y:y+.5625+.16,yaw:Math.atan2(-u[0],-u[1]),whole:true,footX:fx,footZ:fz,headX:hx,headZ:hz};
}
// wake up: stand beside the bed (or where it was), drop the pose, and forget a bed that is gone
function wakeVillager(e,lost){if(!e.sleeping&&!lost)return;e.sleeping=false;e.bedPose=null;e.wakeT=8;const p=e.pos;
 if(lost){e.home=null;}const fx=Math.floor(p.x),fy=Math.floor(p.y),fz=Math.floor(p.z);
 for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]])for(const dy of [0,1,-1]){const x=fx+dx,y=fy+dy,z=fz+dz,id=world.getBlock(x,y,z),up=world.getBlock(x,y+1,z);
  if((id===0||!BLOCKS[id]?.solid)&&(up===0||!BLOCKS[up]?.solid)&&!(id>=B.bed&&id<B.bed+8)&&isSolidAt(x,y-1,z)){p.set(x+.5,y,z+.5);e.prev.copy(p);return;}}}
function villagerAI(e,dt,speed){
 const p=e.pos,phase=villagePhase();e.vT=(e.vT||0)-dt;navCloseDoor(e);
 // a sleeper wakes when morning comes, when hurt, or the moment its bed is gone (broken, blown up, replaced, or loaded asleep with no bed)
e.wakeT=Math.max(0,(e.wakeT||0)-dt);
 if(e.sleeping){const bed=e.home&&isBedAt(e.home);if(!bed)wakeVillager(e,true);else if(phase!=='sleep'||e.hurt>0||e.threat)wakeVillager(e,false);}
 if(!e.home){let b=nearBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z),4,id=>id>=B.bed&&id<B.bed+4,1);if(b&&!isBedAt(b))b=null;e.home=b||[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)];}   // claim the foot of a whole bed
 if(e.job===undefined||e.job===null&&e.vT<-60){const h=e.home;e.job=nearBlock(h[0],h[1],h[2],12,id=>VJOBS.has(id),3);if(!e.job)e.job=null;e.vT=0;}
 if(!e.vil&&e.vil!==false){const f=villageOf(p.x,p.z);e.vil=f?f.key:false;}
 const vil=e.vil?gen.villageAt(...e.vil.split(',').map(Number)):null,center=vil?[vil.cx,0,vil.cz]:e.home;
 // danger: run home and raise the alarm
 let threat=null;if(entityClock.tick%10===(e.nid||0)%10||e.threat){for(const m of entities)if(!m.dead&&MOB_DEFS[m.kind].hostile&&m.pos.distanceToSquared(p)<144){threat=m;break;}e.threat=threat;}else threat=e.threat;
 if(threat){villageAlarm(e,threat);e.sleeping=false;const h=e.home;return navYaw(e,h[0]+.5,h[1],h[2]+.5)?MOB_DEFS.villager.speed*1.7:0;}
 let goal=null;
 if(phase==='sleep'){const h=e.home;const d=Math.hypot(h[0]+.5-p.x,h[2]+.5-p.z);
  if(d<1.4&&Math.abs(h[1]-p.y)<1.5){if(e.wakeT>0)return 0;if(isBedAt(h)){e.sleeping=true;e.bedPose=bedPoseAt(h[0],h[1],h[2]);p.x=h[0]+.5;p.z=h[2]+.5;e.vel.x=e.vel.z=0;return 0;}e.home=null;return speed;}goal=h;}   // no bed here any more: find another
 else{e.sleeping=false;
  if(phase==='work'&&e.job)goal=e.job;
  else if(phase==='gather'){const a=((e.nid||e.home[0]*7+e.home[2])%8)/8*Math.PI*2;goal=[Math.floor(center[0]+Math.cos(a)*4),e.home[1],Math.floor(center[2]+Math.sin(a)*4)];if(vil){const gy=groundY(goal[0],goal[2]);if(gy>0)goal[1]=gy;}}
  else goal=e.home;}
 if(!goal)return speed;
 const d=Math.hypot(goal[0]+.5-p.x,goal[2]+.5-p.z);
 if(d<2.2){   // arrived: potter about, farmers tend the crops
  if(phase==='work'&&e.job&&entityClock.tick%40===(e.nid||0)%40&&vil)tendCrops(e,vil);
  if(e.vT<=0){e.vT=2+Math.random()*3;e.yaw+=(Math.random()-.5)*2;e.moving=Math.random()<.3;}return e.moving?MOB_DEFS.villager.speed*.4:0;}
 return navYaw(e,goal[0]+.5,goal[1],goal[2]+.5)?MOB_DEFS.villager.speed:0;
}
function isBedAt(h){const b=bedPoseAt(h[0],h[1],h[2]);return !!b?.whole&&b.footX===h[0]&&b.footZ===h[2];}   // both halves, or it isn't a bed
function groundY(x,z){for(let y=Math.min(CH-2,110);y>2;y--){const id=world.getBlock(x,y,z);if(id<0)return -1;const b=BLOCKS[id];if(id&&b.solid&&!LEAVES.has(id)&&!b.name.endsWith('_log'))return y+1;if(b?.fluid)return -1;}return -1;}
// Farmers harvest ripe crops in the village's own fields (never other farms) and replant them.
function tendCrops(e,vil){
 const p=e.pos,x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z);
 for(const s of vil.S){if(s.type!=='farm'||x<s.x0-3||x>s.x1+3||z<s.z0-3||z>s.z1+3)continue;
  for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const xx=x+dx,zz=z+dz;if(xx<=s.x0||xx>=s.x1||zz<=s.z0||zz>=s.z1)continue;
   for(const yy of [y,y+1,y-1]){const id=world.getBlock(xx,yy,zz),b=BLOCKS[id];if(b?.crop&&b.stage===7){world.setBlock(xx,yy,zz,id-7);sfx.blockBreak?.(id);for(let i=0;i<4;i++)emitParticle(xx+.5,yy+.5,zz+.5,(Math.random()-.5),1,(Math.random()-.5),particleTile(id));e.yaw=Math.atan2(xx+.5-p.x,zz+.5-p.z);return;}}}}
}
function villageAlarm(e,threat){
 const now=performance.now();for(const g2 of entities)if(g2.kind==='guardian'&&g2.pos.distanceToSquared(e.pos)<48*48){g2.guardR=26;g2.guardUntil=now+20000;}
 if(now-VILLAGE.toastT>60000&&e.pos.distanceToSquared(player.pos)<48*48&&net.role!=='client'){VILLAGE.toastT=now;toast('The village is under attack! Villagers are running home.');}
}
{const _pg=petAndGuardianAI;petAndGuardianAI=function(e,dt,speed){if(e.kind==='guardian'&&e.guardUntil&&performance.now()>e.guardUntil){e.guardR=10;e.guardUntil=0;}return _pg(e,dt,speed);};}
// sleeping villagers lie down in bed
// (on guests the pose comes from the bed under the synced position; the host's flag 256 says it's asleep)
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);for(const e of entities){if(e.kind!=='villager'||!e.sleeping||e.dead)continue;
  const b=e.home&&bedPoseAt(e.home[0],e.home[1],e.home[2]);
  if(!b){if(net.role!=='client')wakeVillager(e,true);else{e.sleeping=false;e.bedPose=null;e.model.g.rotation.set(0,e.yaw,0);}continue;}
  e.bedPose=b;e.model.g.position.set(b.x,b.y,b.z);e.model.g.rotation.set(-Math.PI/2,b.yaw,0,'YXZ');e.model.head.rotation.set(0,0,0);if(e.model.nodes.arms)e.model.nodes.arms.rotation.set(-1.1,0,0);for(const l of e.model.limbs||[])l.node.rotation[l.axis]=l.base;}};}

/* ---- growth ---- */
const VPIECES=[['house',.4],['farm',.22],['bighouse',.12],['pen',.1],['lamp',.16]];
function planVillagePiece(key,v,state){
 const R=mulberry32((world.seed^hashStr(key)^(state.n*7919+dayCount))>>>0),roads=v.roads.slice(0,4).filter(r=>Math.max(r[2]-r[0],r[3]-r[1])>8);if(!roads.length)return null;
 const taken=[...v.S.map(s=>[s.x0,s.z0,s.x1,s.z1]),...v.roads,...(state.pieces||[])];
 const free=(x0,z0,x1,z1)=>taken.every(q=>x1<q[0]-1||x0>q[2]+1||z1<q[1]-1||z0>q[3]+1);
 for(let tries=0;tries<24;tries++){
  let roll=R(),type='house';for(const [t,w] of VPIECES){if((roll-=w)<0){type=t;break;}}
  const road=roads[(R()*roads.length)|0],alongX=road[2]-road[0]>road[3]-road[1],[w,dd]=type==='farm'||type==='bighouse'?[9,7]:type==='pen'?[7,7]:type==='lamp'?[1,1]:[5+2*((R()*2)|0),5];
  const t=(alongX?road[0]:road[1])+Math.floor(R()*((alongX?road[2]-road[0]:road[3]-road[1])+12))-6,side=R()<.5?1:-1,gap=type==='lamp'?1:2+((R()*2)|0);
  const c=alongX?(side>0?road[3]+gap:road[1]-gap):(side>0?road[2]+gap:road[0]-gap);
  let x0,z0,x1,z1;if(alongX){x0=t;x1=t+w-1;if(side>0){z0=c;z1=c+dd-1;}else{z1=c;z0=c-dd+1;}}else{z0=t;z1=t+w-1;if(side>0){x0=c;x1=c+dd-1;}else{x1=c;x0=c-dd+1;}}
  if(!free(x0,z0,x1,z1))continue;
  const hs=[[x0,z0],[x1,z0],[x0,z1],[x1,z1],[(x0+x1)>>1,(z0+z1)>>1]].map(([x,z])=>groundY(x,z));if(hs.some(h=>h<=SEA+1))continue;
  if(Math.max(...hs)-Math.min(...hs)>2)continue;
  const y=hs[4]-1,face=alongX?(side>0?2:0):(side>0?1:3);   // the door faces the road
  const s={type,x0,z0,x1,z1,face,y,seed:(R()*1e9)|0},cells=new Map();
  gen.buildPiece(s,v.style,(x,yy,z,id)=>{if(yy>0&&yy<CH)cells.set(posKey(x,yy,z),[x,yy,z,id]);},(x,yy,z)=>world.getBlock(x,yy,z));
  if(!cells.size)continue;
  // never touch a block someone edited, a container, or anything not loaded
  let ok=true;const list=[];for(const [x,yy,z,id] of cells.values()){const cur=world.getBlock(x,yy,z);if(cur<0||cur>0&&BLOCKS[cur].container||world.edits.get(ckey(x>>4,z>>4))?.has((x&15)+((z&15)<<4)+(yy<<8))){ok=false;break;}if(cur!==id)list.push([x,yy,z,id,cur]);}
  if(!ok||!list.length)continue;
  list.sort((a,b)=>(a[3]===0)!==(b[3]===0)?(a[3]===0?-1:1):a[3]===0?b[1]-a[1]:a[1]-b[1]);   // clear top-down, then build bottom-up
  return {key,type,rect:[x0,z0,x1,z1],list,i:0};
 }
 return null;
}
function tickVillageGrowth(){
 if(net.role==='client'||!world.persist&&!net.role||(world.dimension||'overworld')!=='overworld'||!gen?.villageAt||(world.genVersion||2)<7)return;
 const b=VILLAGE.build;
 if(b){const state=world.villages[b.key];
  for(let k=0;k<2&&b.i<b.list.length;k++){const [x,y,z,id,before]=b.list[b.i];const cur=world.getBlock(x,y,z);
   if(cur<0)return;   // waits for the chunk to load again
   if(cur!==before&&cur!==id){VILLAGE.build=null;if(state){state.pieces=(state.pieces||[]).filter(r=>r!==b.rect);}return;}   // someone built here: stop
   world.setBlock(x,y,z,id);if(id&&b.i%6===0)sfx.blockPlace?.(id);b.i++;}
  if(b.i>=b.list.length){VILLAGE.build=null;if(state){state.n=(state.n||0)+1;state.built=(state.built||[]).concat([[b.type,...b.rect]]).slice(-24);}
   const bed=b.list.find(c=>c[3]>=B.bed&&c[3]<B.bed+4);if(bed&&entities.length<ENTITY_LIMIT)spawnMob('villager',bed[0]+.5,bed[1],bed[2]+.5,{persistent:true,home:[bed[0],bed[1],bed[2]]});
   if(Math.hypot(b.rect[0]-player.pos.x,b.rect[1]-player.pos.z)<64)toast('The villagers finished a new '+({house:'house',bighouse:'house',farm:'farm',pen:'animal pen',lamp:'lamp post'})[b.type]);}
  return;}
 if(++VILLAGE.tick%600!==0)return;   // every 30 s at 20 Hz
 const f=villageOf(player.pos.x,player.pos.z);if(!f)return;const v=f.v;
 if(Math.hypot(v.cx-player.pos.x,v.cz-player.pos.z)>110)return;
 const state=world.villages[f.key]||(world.villages[f.key]={n:0,day:dayCount,pieces:[]});
 // a village with villagers but no guardian gets one, at most once a day
 let vill=0,guard=0;for(const e of entities){const d=Math.hypot(e.pos.x-v.cx,e.pos.z-v.cz);if(d<64){if(e.kind==='villager')vill++;if(e.kind==='guardian')guard++;}}
 if(vill>=3&&!guard&&state.golemDay!==dayCount&&entities.length<ENTITY_LIMIT){const y=groundY(v.cx+3,v.cz+3);if(y>0){state.golemDay=dayCount;spawnMob('guardian',v.cx+3.5,y,v.cz+3.5,{persistent:true});}}
 if(state.n>=12||dayCount-(state.day??dayCount)<1)return;
 const plan=planVillagePiece(f.key,v,state);state.day=dayCount;if(!plan)return;
 state.pieces=(state.pieces||[]).concat([plan.rect]);VILLAGE.build=plan;
 if(Math.hypot(v.cx-player.pos.x,v.cz-player.pos.z)<64)toast('The villagers have started building something');
}
{const _te=tickEntities;tickEntities=function(dt){_te(dt);if(gameState!=='loading')tickVillageGrowth();};}
{const _bg=beginGame;beginGame=function(...a){VILLAGE.build=null;VILLAGE.tick=0;return _bg(...a);};}

/* =========================================================================
   55. UI QUALITY OF LIFE — World Tools sub-menu, coordinates readout, touch
       options, relative "last played" times, Enter to play the selected world,
       an "inventory full" hint, and the field guide covering the new features.
   ========================================================================= */
$('bWorldTools').onclick=()=>{clickSound();showScreen('worldtools');};
$('bWTBack').onclick=()=>{clickSound();showScreen('pause');};
function timeAgo(t){const s=(Date.now()-t)/1000;if(s<60)return 'just now';const m=s/60;if(m<60)return Math.floor(m)+' min ago';const h=m/60;if(h<24)return Math.floor(h)+(Math.floor(h)===1?' hour ago':' hours ago');const d=h/24;return d<30?Math.floor(d)+(Math.floor(d)===1?' day ago':' days ago'):new Date(t).toLocaleDateString();}
document.addEventListener('keydown',e=>{if($('worlds').classList.contains('hidden')||e.target?.tagName==='INPUT')return;
 if(e.code==='Enter'&&selectedWorld!==null){e.preventDefault();playWorld(selectedWorld);}
 else if(e.code==='ArrowDown'||e.code==='ArrowUp'){e.preventDefault();const l=worldList().sort((a,b)=>(b.played||0)-(a.played||0)),i=l.findIndex(w=>w.id===selectedWorld),n=l[clamp(i+(e.code==='ArrowDown'?1:-1),0,l.length-1)];if(n){selectedWorld=n.id;deleteArmed=null;renderWorldList();}}});
// coordinates readout (Options → Coordinates), without the full F3 screen
if(CONFIG.coords===undefined)CONFIG.coords=false;
const coordsEl=el('div','sh hud-extra',{position:'fixed',left:g(4),top:g(4),fontSize:g(9),background:'rgba(0,0,0,.35)',padding:`${g(1)} ${g(3)}`,pointerEvents:'none',display:'none',zIndex:3},document.body);
{const _uh=updateHud;updateHud=function(dt){_uh(dt);const show=CONFIG.coords&&['playing','chat','inventory'].includes(gameState)&&!debugOn;coordsEl.style.display=show?'block':'none';
 if(show){const p=player.pos,f=['S','W','N','E'][((Math.round(player.yaw/(Math.PI/2))%4)+4)%4],t=`XYZ ${Math.floor(p.x)} ${Math.floor(p.y)} ${Math.floor(p.z)} · facing ${f}`;if(coordsEl.textContent!==t)coordsEl.textContent=t;}};}
{const _oo=openOptions;openOptions=function(){_oo();
 toggleBtn('tCoords',()=>'Coordinates: '+(CONFIG.coords?'ON':'OFF'),()=>{CONFIG.coords=!CONFIG.coords;saveSettings();});
 toggleBtn('tTouch',()=>'Touch: '+({auto:'Auto',on:'On',off:'Off'})[CONFIG.touch],()=>{CONFIG.touch={auto:'on',on:'off',off:'auto'}[CONFIG.touch];saveSettings();setTouchMode(CONFIG.touch==='on'||CONFIG.touch==='auto'&&(TOUCH_COARSE||touchUI.on));});
 makeSlider('sTouchLook',v=>`Touch look: ${Math.round(v*100)}%`,.3,3,.05,()=>CONFIG.touchLook,v=>{CONFIG.touchLook=v;});};}
// standing on items with a full inventory says so (once in a while), instead of nothing happening
{let fullT=0;const _ui=updateItems;updateItems=function(dt){_ui(dt);if(gameState!=='playing'||performance.now()-fullT<20000)return;const pp=player.pos;
 for(const e of itemEntities)if(e.delay<=0&&!e.fly&&Math.abs(e.pos.x-pp.x)<PW+1&&Math.abs(e.pos.z-pp.z)<PW+1&&e.pos.y>pp.y-.75&&e.pos.y<pp.y+PH+.5&&!inventoryRoomFor(e.id)){fullT=performance.now();toast('Your inventory is full');break;}};}
// field guide: controls for the new features

/* =========================================================================
   56. KEY HINTS — make the controls obvious. A hint line above the hotbar names
       the keys for what you're doing right now (break, place, open, trade, eat,
       ride, swim…); a short getting-started checklist teaches the basics once
       per browser (each step ticks off when you do it); Options → Controls…
       lists every key. Touch devices get the touch wording. Options → Key hints
       turns the hint line and checklist off.
   ========================================================================= */
if(CONFIG.keyHints===undefined)CONFIG.keyHints=true;if(!Number.isInteger(CONFIG.tutorial))CONFIG.tutorial=0;
const hintEl=el('div','sh',{position:'absolute',left:'50%',bottom:g(60),transform:'translateX(-50%)',fontSize:g(9),whiteSpace:'nowrap',pointerEvents:'none',display:'flex',gap:g(8)},$('hud'));hintEl.id='keyHints';
const tutEl=el('div','sh hud-extra',{position:'fixed',left:g(4),top:g(20),fontSize:g(9),lineHeight:1.5,background:'rgba(0,0,0,.45)',padding:`${g(3)} ${g(6)}`,pointerEvents:'none',display:'none',zIndex:3,maxWidth:g(170)},document.body);
const kc=k=>`<span style="display:inline-block;min-width:calc(var(--g)*9);padding:0 calc(var(--g)*2);margin-right:calc(var(--g)*3);background:rgba(0,0,0,.55);border:var(--g) solid #bbb;color:#ffff8a;text-align:center">${k}</span>`;
// [key, action] pairs for the current moment; touch wording when playing by touch
function keyHintsNow(){
 const T=touchUI.on,L=T?'Hold':'Left click',R=T?'Tap':'Right click',H=[],id=inv.heldId(),it=ITEMS[id];
 if(riding){const boat=MOB_DEFS[riding.kind]?.boat;if(boat)H.push([T?'Stick':'W / S','Row'],[T?'Stick':'A / D','Turn']);else H.push([T?'Stick':'W A S D','Ride'],[T?'Jump':'Space','Jump']);H.push([T?'Sneak':'Shift','Get off']);return H;}
 if(player.inWater&&!player.onGround)H.push([T?'Jump':'Space','Swim up']);
 const mob=raycastMob();
 if(mob){const k=mob.kind;
  if(k==='villager')H.push([R,'Trade']);else if(k==='boat')H.push([R,'Get in'],[L,'Break']);
  else{if(!MOB_DEFS[k].hostile){const food=B[MOB_DEFS[k].food];if(id&&id===food)H.push([R,'Feed']);else if(['wolf','cat'].includes(k)&&!mob.tamed&&id===(k==='wolf'?B.bone:B.raw_fish))H.push([R,'Tame']);
    else if((k==='horse'||k==='strider')&&mob.saddled)H.push([R,'Ride']);else if((k==='horse'&&mob.tamed||k==='strider')&&id===B.saddle)H.push([R,'Saddle']);else if(k==='horse'&&!mob.tamed)H.push([R,'Tame']);
    else if(k==='sheep'&&id===B.shears)H.push([R,'Shear']);else if(k==='cow'&&id===B.bucket)H.push([R,'Milk']);else if(food&&!id)H.push(['',`Likes ${itemLabel(food).toLowerCase()}`]);}
   if(k==='piglin'&&id===B.gold_ingot)H.push([R,'Barter']);H.push([T?'Tap':'Left click','Attack']);}
  return H;}
 if(it?.food&&player.food<20&&player.mode==='survival')H.push([T?'Hold Use':'Hold right click','Eat']);
 else if(id===B.bow)H.push([T?'Hold Use':'Hold right click','Draw, release to shoot']);
 else if(id===B.spyglass)H.push([T?'Hold Use':'Hold right click','Zoom']);
 if(offhand[0]?.id===B.shield&&!it?.food&&id!==B.bow)H.push([T?'Hold Use':'Hold right click','Block']);
 if(target){const b=BLOCKS[target.id];
  if(b.container||target.id===B.crafting_table||target.id===B.enchanting_table)H.push([R,isGraveId(target.id)?'Open grave':'Open']);
  else if(['door','door_open','gate','gate_open','trapdoor','trapdoor_open'].includes(b.model))H.push([R,'Open / close']);
  else if(b.model==='bed')H.push([R,'Sleep']);else if(['lever','button'].includes(b.model))H.push([R,'Use']);
  if(b.hardness>=0)H.push([L,player.mode==='creative'?'Break':'Hold to break']);
  if((isBlockId(id)||ITEMS[id]?.places)&&!b.container)H.push([R,'Place']);}
 if(player.mode==='creative'&&!player.flying&&!target&&!mob)H.push([T?'Double-tap Jump':'Double Space','Fly']);
 return H.slice(0,4);
}
const TUTORIAL=[
 {t:()=>touchUI.on?'Move with the stick on the left':'Move with W A S D',done:s=>s.moved>4},
 {t:()=>touchUI.on?'Drag on the right side to look around':'Move the mouse to look around (click the game first)',done:s=>s.turned>1.2},
 {t:()=>touchUI.on?'Press the jump button':'Jump with Space',done:s=>s.jumped},
 {t:()=>touchUI.on?'Hold your finger on a block to break it (try a tree)':'Hold the left mouse button on a block to break it (try a tree)',done:s=>worldStats.broken>s.broken0},
 {t:()=>touchUI.on?'Open your inventory with the chest button':'Open your inventory with E',done:s=>s.inv},
 {t:()=>touchUI.on?'Tap a block face to place the block you hold':'Right-click to place the block you hold',done:s=>worldStats.placed>s.placed0},
 {t:()=>touchUI.on?'All set! The pause button (top right) opens the menu.':'All set! J opens the guide, Esc the menu, Options → Controls lists every key.',done:s=>s.lastT>7},
];
const tut={moved:0,turned:0,jumped:false,inv:false,broken0:0,placed0:0,lastT:0,px:null,yaw:null,started:false};
{const _j=events.onJump;events.onJump=()=>{tut.jumped=true;_j?.();};}
{const _og=openGui;openGui=function(k,d){if(k==='inventory'||k==='creative')tut.inv=true;return _og(k,d);};}
let hintT=0,hintKey='';
{const _uh=updateHud;updateHud=function(dt){_uh(dt);
 const playing=gameState==='playing'&&CONFIG.keyHints&&$('hud').style.opacity!=='0';
 hintT-=dt;if(hintT<=0){hintT=.2;const H=playing?keyHintsNow():[],k=JSON.stringify(H);if(k!==hintKey){hintKey=k;hintEl.innerHTML=H.map(([key,act])=>`<span>${key?kc(key):''}${act}</span>`).join('');}}
 hintEl.style.display=playing?'flex':'none';
 // getting-started checklist (once per browser)
 const step=TUTORIAL[CONFIG.tutorial];if(!step||!playing){tutEl.style.display='none';return;}
 if(!tut.started){tut.started=true;tut.broken0=worldStats.broken;tut.placed0=worldStats.placed;}
 const p=player.pos;if(tut.px)tut.moved+=Math.hypot(p.x-tut.px[0],p.z-tut.px[1]);tut.px=[p.x,p.z];if(tut.yaw!==null)tut.turned+=Math.abs(wrapAngle(player.yaw-tut.yaw))+Math.abs(player.pitch-(tut.pitch??player.pitch));tut.yaw=player.yaw;tut.pitch=player.pitch;
 if(CONFIG.tutorial===TUTORIAL.length-1)tut.lastT+=dt;
 if(step.done(tut)){CONFIG.tutorial++;saveSettings();sfx.click();tut.broken0=worldStats.broken;tut.placed0=worldStats.placed;}
 const cur=TUTORIAL[CONFIG.tutorial];if(!cur){tutEl.style.display='none';return;}
 tutEl.style.display='block';const html=`<span style="color:#ffff55">Getting started ${Math.min(CONFIG.tutorial+1,TUTORIAL.length-1)}/${TUTORIAL.length-1}</span><br>${cur.t()}`;if(tutEl.innerHTML!==html)tutEl.innerHTML=html;};}
// Options: hint toggle and the full controls list
function renderControls(){
 const T=touchUI.on,rows=T?[
  ['Move','Left stick (push to the edge to sprint)'],['Look','Drag on the right side'],['Use / place / open','Tap the screen, or the hand button'],['Break / attack','Hold on the screen, or the sword button'],
  ['Jump · Fly (Creative)','Jump button · double-tap it'],['Sneak','Sneak button (toggle)'],['Hotbar','Tap a slot · hold to drop'],['Inventory · Chat · Map','Chest · speech bubble · map buttons at the top'],
  ['Menu','Pause button (top right)'],['In menus','Tap to pick up / put down · hold for half · Quick move = shift-click']]:[
  ['Move','W A S D'],['Look','Mouse (click the game to capture it)'],['Jump · Fly (Creative)','Space · double Space'],['Sneak · Get off a mount','Shift'],['Sprint','Ctrl, or double-tap W'],
  ['Break / attack','Left mouse'],['Use / place / open','Right mouse (hold to eat, draw a bow, block)'],['Pick block','Middle mouse'],['Hotbar','1–9 or mouse wheel'],['Drop item','Q (Ctrl+Q whole stack)'],
  ['Swap offhand','F'],['Inventory','E'],['Chat · command','T · /  (Up/Down for history)'],['Map (with a map)','M'],['Field guide & stats','J'],['Camera view','V or F5'],
  ['Photo mode','P'],['Hide HUD','F1'],['Debug info','F3'],['Player list (online)','Tab'],['Menu','Esc'],
  ['In menus','Shift-click moves a stack · right-click takes half · 1–9 swaps with the hotbar · Q drops']];
 $('controlsList').innerHTML=rows.map(([a,k])=>`<div style="display:flex;justify-content:space-between;gap:calc(var(--g)*8);padding:calc(var(--g)*1) 0;border-bottom:var(--g) solid rgba(255,255,255,.08)"><span style="color:#ddd">${a}</span><span style="color:#ffff8a;text-align:right">${k}</span></div>`).join('');
}
$('bControls').onclick=()=>{clickSound();renderControls();showScreen('controls');};
$('bControlsDone').onclick=()=>{clickSound();showScreen('options');};
{const _oo=openOptions;openOptions=function(){_oo();toggleBtn('tHints',()=>'Key hints: '+(CONFIG.keyHints?'ON':'OFF'),()=>{CONFIG.keyHints=!CONFIG.keyHints;if(CONFIG.keyHints&&CONFIG.tutorial>=TUTORIAL.length)CONFIG.tutorial=0;saveSettings();});};}
document.addEventListener('keydown',e=>{if(e.code==='Escape'&&!$('controls').classList.contains('hidden')){e.stopImmediatePropagation();$('bControlsDone').onclick();}},true);
