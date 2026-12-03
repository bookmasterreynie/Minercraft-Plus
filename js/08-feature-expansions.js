"use strict";

/* =========================================================================
   57. THE ATOMIC AGE — the Armory Workbench and its guns, ammunition and gear;
       weapons-grade uranium, the Atomic Bomb and the full nuclear detonation
       (flash, fireball, mushroom cloud, shockwave, crater, fallout); radiation,
       the Geiger counter, Rad-Away and hazmat suits; ICBM silos (generator 11)
       with launch consoles and missiles that fly anywhere; ghouls, marauders,
       sentry turrets, hunter drones and the Juggernaut; and the Fission Gate to
       Ground Zero, where Hezmas, Warlord of Ground Zero, waits.
       Craters are blast records (world.blasts), applied to chunks as they load,
       so a nuke costs a few bytes of save data instead of tens of thousands of
       block edits, and multiplayer guests replay the same records.
   ========================================================================= */

/* ---- 57a. art, recipes and the Armory Workbench ---- */
const ATOM_C={steel:[150,158,166],gun:[54,58,64],gunD:[32,34,38],gunL:[96,102,110],olive:[88,100,60],oliveD:[58,66,40],wood:[134,88,50],woodD:[94,60,32],brass:[218,172,72],brassD:[150,110,40],hazY:[238,192,38],hazK:[34,32,30],cher:[96,196,255],glow:[150,255,110]};
const aC=(c,v)=>[c[0]+v,c[1]+v,c[2]+v];
function buildAtomicTextures(){
 const metal=(P,R,base,amt=6)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(aC(base,(x*3+y*5)%13===0?7:(x+y*2)%9===0?-5:0),R,amt));};
 const bevel=(P,base,k=1)=>{for(let i=0;i<16;i++){P(i,0,aC(base,28*k));P(0,i,aC(base,24*k));P(i,15,aC(base,-34*k));P(15,i,aC(base,-30*k));}};
 const bolt=(P,x,y,base)=>{P(x,y,aC(base,46));P(x+1,y,aC(base,10));P(x,y+1,aC(base,-10));P(x+1,y+1,aC(base,-44));};
 const hazard=(P,x0,y0,w,h,phase=0)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)P(x,y,((x+y+phase)>>1)%2?ATOM_C.hazK:ATOM_C.hazY);};
 makeTile('steel_block',(P,R)=>{metal(P,R,[146,154,162],5);for(let y=1;y<15;y++)for(let x=1;x<15;x++)if((x+y*7)%19===0)P(x,y,[176,184,192]);bevel(P,[146,154,162]);for(const [x,y] of [[2,2],[12,2],[2,12],[12,12]])bolt(P,x,y,[146,154,162]);});
 makeTile('lead_block',(P,R)=>{metal(P,R,[92,98,112],9);for(let n=0;n<8;n++){const x=(R()*14)|0,y=(R()*14)|0;P(x,y,[118,124,140]);P(x+1,y,[110,116,132]);}bevel(P,[92,98,112],.7);});
 makeTile('reinforced_concrete',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(R()<.08?[124,124,120]:[146,146,142],R,7));
  for(const [x,y] of [[3,3],[11,3],[3,11],[11,11]]){P(x,y,[84,84,82]);P(x+1,y,[100,100,98]);P(x,y+1,[104,104,100]);}
  for(let i=0;i<16;i++){P(i,7,vary([136,136,132],R,5));P(7,i,vary([138,138,134],R,5));}for(let i=0;i<16;i++){P(i,15,[118,118,114]);P(15,i,[120,120,116]);}});
 makeTile('cracked_concrete',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([138,136,130],R,10));
  for(let k=0;k<3;k++){let x=(R()*16)|0,y=0;while(y<16){P(x,y,[78,76,72]);if(R()<.4)P(x+1,y,[100,98,94]);y++;x=clamp(x+(R()<.5?-1:1),0,15);}}
  for(const [x,y] of [[5,9],[12,4]]){P(x,y,[140,92,60]);P(x+1,y,[120,80,52]);}});
 makeTile('hazard_block',(P,R)=>{hazard(P,0,0,16,16);for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(R()<.06)P(x,y,[90,80,60]);bevel(P,[120,112,70],.6);});
 makeTile('steel_plating',(P,R)=>{metal(P,R,[128,134,142],4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const a=(x+y)%4,b=(x-y+16)%4;if(a===0&&(y>>1)%2===0||b===0&&(y>>1)%2===1)P(x,y,[168,174,182]);if(a===1&&(y>>1)%2===0)P(x,y,[100,106,114]);}bevel(P,[128,134,142],.8);});
 makeTile('metal_grate',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const bar=x%4===0||y%4===0||x===15||y===15;P(x,y,bar?vary(x%4===0&&y%4===0?[150,156,162]:[98,104,112],R,8):[0,0,0],bar?255:0);}});
 makeTile('chain_link',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d1=(x+y)%6===0,d2=(x-y+18)%6===0,post=x===7||x===8;const on=d1||d2||post&&false||y===0||y===15;P(x,y,on?vary(post?[120,124,128]:[170,176,180],R,14):[0,0,0],on?255:0);}});
 makeTile('warning_light',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);P(x,y,d<5.5?vary(d<2.2?[255,190,170]:d<4?[255,60,40]:[200,30,24],R,10):vary([70,72,76],R,8));}
  for(let i=0;i<16;i++){if(i>2&&i<13){P(i,7,[60,62,66]);P(7,i,[60,62,66]);}}bevel(P,[70,72,76]);});
 makeTile('console_top',(P,R)=>{metal(P,R,[92,98,106],4);for(let x=2;x<14;x++)for(let y=3;y<7;y++)P(x,y,(x+y)%3===0?[50,54,58]:[70,74,80]);for(const [x,y,c] of [[3,10,[220,40,30]],[6,10,[60,200,60]],[9,10,[240,200,40]],[12,10,[60,140,240]]]){P(x,y,c);P(x+1,y,c);P(x,y+1,aC(c,-60));P(x+1,y+1,aC(c,-60));}bevel(P,[92,98,106]);});
 makeTile('console_side',(P,R)=>{metal(P,R,[96,102,110],4);for(let y=3;y<14;y+=3)for(let x=2;x<14;x++)P(x,y,[70,74,80]);P(12,13,[60,220,90]);bevel(P,[96,102,110]);});
 makeTile('console_front',(P,R)=>{metal(P,R,[96,102,110],4);for(let y=1;y<9;y++)for(let x=1;x<15;x++)P(x,y,y===1||y===8||x===1||x===14?[30,32,34]:[10,34,18]);
  for(let x=2;x<14;x++){const y=Math.round(4.5+Math.sin(x*1.1)*2);P(x,y,[90,255,120]);}for(let x=2;x<14;x+=3)P(x,7,[40,140,60]);
  for(const [x,c] of [[2,[220,40,30]],[5,[240,200,40]],[8,[60,200,60]],[11,[60,140,240]]]){P(x,11,c);P(x+1,11,c);P(x,12,aC(c,-70));P(x+1,12,aC(c,-70));}for(let x=2;x<14;x++)P(x,14,[50,54,58]);});
 makeTile('launch_front',(P,R)=>{metal(P,R,[96,102,110],4);for(let y=1;y<8;y++)for(let x=1;x<15;x++)P(x,y,y===1||y===7||x===1||x===14?[30,32,34]:[34,10,8]);
  for(let y=2;y<7;y++)P(7,y,[255,120,80]);P(6,3,[255,120,80]);P(8,3,[255,120,80]);P(6,6,[220,90,60]);P(8,6,[220,90,60]);P(3,3,[255,60,40]);P(11,5,[255,60,40]);
  hazard(P,1,9,14,1);for(let y=10;y<15;y++)for(let x=3;x<8;x++){const d=Math.hypot(x-5,y-12.2);if(d<2.4)P(x,y,d<1.2?[255,110,90]:[200,24,20]);}
  for(let y=11;y<14;y++)for(let x=10;x<14;x++)P(x,y,[180,184,190]);P(11,12,[40,40,44]);P(12,12,[40,40,44]);});
 makeTile('launch_pad_top',(P,R)=>{metal(P,R,[90,94,100],4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);if(d>5.5&&d<7.5)P(x,y,(Math.floor(Math.atan2(y-7.5,x-7.5)*2.6)+16)%2?ATOM_C.hazK:ATOM_C.hazY);else if(d<4.6)P(x,y,(x+y)%2?[40,42,46]:[64,66,70]);else if(d<5.5)P(x,y,[60,30,20]);}
  bevel(P,[90,94,100]);});
 makeTile('launch_pad_side',(P,R)=>{metal(P,R,[100,106,114],5);hazard(P,0,0,16,3);for(let x=2;x<14;x+=4)for(let y=6;y<13;y++)P(x,y,[60,64,70]);bevel(P,[100,106,114]);});
 makeTile('silo_hatch',(P,R)=>{metal(P,R,[118,124,128],5);for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(x===7||x===8)P(x,y,x===7?[70,74,78]:[160,166,170]);if(y%5===2&&x!==7&&x!==8)P(x,y,[134,140,146]);}
  for(const [x,y] of [[2,1],[12,1],[2,13],[12,13],[4,7],[10,7]])bolt(P,x,y,[118,124,128]);bevel(P,[118,124,128],.8);});
 const trefoil=(P,cx,cy,r,col,bg)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const dx=x+.5-cx,dy=y+.5-cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);if(d>r)continue;if(d<r*.24)P(x,y,col);else if(d<r*.36)P(x,y,bg);else{const s=((a+Math.PI/2)%(Math.PI*2/3)+Math.PI*2/3)%(Math.PI*2/3);P(x,y,s<Math.PI/3?col:bg);}}};
 makeTile('bomb_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y<2||y>13?ATOM_C.oliveD:ATOM_C.olive,R,8));for(let x=0;x<16;x++){P(x,2,[60,70,40]);P(x,13,[50,58,34]);}
  for(let y=4;y<12;y++)for(let x=4;x<12;x++)P(x,y,ATOM_C.hazY);trefoil(P,8,8,3.9,[24,22,20],ATOM_C.hazY);for(const x of [1,14])for(let y=3;y<13;y+=3)bolt(P,x,y,ATOM_C.olive);});
 makeTile('bomb_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);P(x,y,vary(d<6.5?(d<2?[200,40,30]:ATOM_C.olive):ATOM_C.oliveD,R,8));}
  for(let a=0;a<4;a++){const x=Math.round(7.5+Math.cos(a*1.571)*4.5),y=Math.round(7.5+Math.sin(a*1.571)*4.5);P(x,y,[40,44,30]);}});
 makeTile('scorched_earth',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(R()<.25?[36,30,26]:R()<.2?[74,60,48]:[52,44,38],R,10));for(let n=0;n<5;n++)P((R()*16)|0,(R()*16)|0,[120,70,40]);});
 makeTile('fused_rock',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary((x*5+y*3)%11<2?[40,40,44]:[66,64,66],R,10));for(let n=0;n<10;n++){const x=(R()*15)|0,y=(R()*15)|0;P(x,y,[104,100,104]);P(x+1,y+1,[30,30,34]);}});
 makeTile('trinitite',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(R()<.3?[64,116,58]:[86,146,72],R,12));for(let n=0;n<9;n++){const x=1+((R()*13)|0),y=1+((R()*13)|0);P(x,y,[30,60,30]);P(x+1,y,[150,210,130]);}
  for(let n=0;n<6;n++)P((R()*16)|0,(R()*16)|0,[190,240,170]);});
 makeTile('charred_log',(P,R)=>{for(let x=0;x<16;x++){const o=(R()-.5)*10;for(let y=0;y<16;y++)P(x,y,vary(aC([34,28,26],o+((y*7+x)%9===0?16:0)),R,8));}for(let n=0;n<6;n++)P((R()*16)|0,(R()*16)|0,[150,60,24]);});
 makeTile('charred_log_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));P(x,y,vary(d>6.5?[30,24,22]:Math.floor(d)%2?[58,46,40]:[72,58,50],R,8));}});
 // ash: soft pale powder with darker flecks and the odd cinder (was a hard grey stone-like tile)
 makeTile('ash',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R(),n=Math.sin(x*1.3+y*.7)*Math.sin(y*1.1-x*.5);P(x,y,r<.04?[70,66,63]:r<.052?[150,74,46]:vary(n>.4?[176,172,166]:n<-.4?[140,137,132]:[160,156,150],R,10));}});
 makeTile('sludge',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const w=Math.sin(x*.9+Math.sin(y*.6)*1.8)+Math.sin(y*.7-x*.3);P(x,y,vary(w>.9?[200,255,120]:w>0?[110,220,60]:[60,150,40],R,10));}for(let n=0;n<5;n++){const x=(R()*14)|0,y=(R()*14)|0;P(x,y,[230,255,190]);}});
 makeTile('fission_gate',(P)=>{for(let i=0;i<256;i++)P(i&15,i>>4,[80,180,255],0);});
 makeTile('sandbags',(P,R)=>{for(let y=0;y<16;y++){const row=y>>2,sh=(row%2)*4;for(let x=0;x<16;x++){const lx=(x+sh)%8,ly=y%4,edge=lx===0||ly===3;P(x,y,vary(edge?[128,110,78]:ly===0?[196,178,136]:[176,158,116],R,10));}}});
 makeTile('sandbags_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y%8===7||x===0?[130,112,80]:[182,164,120],R,12));});
 makeTile('ammo_crate_side',(P,R)=>{planksFill([96,108,62],[60,68,38])(P,R);for(let i=0;i<16;i++){P(i,0,[46,52,30]);P(i,15,[46,52,30]);P(0,i,[46,52,30]);P(15,i,[46,52,30]);}
  for(let x=3;x<13;x++)P(x,6,[230,220,160]);for(let x=4;x<12;x++)if(x%2)P(x,8,[230,220,160]);for(let x=3;x<13;x++)P(x,10,[230,220,160]);bolt(P,1,7,[96,108,62]);bolt(P,13,7,[96,108,62]);});
 makeTile('ammo_crate_top',(P,R)=>{planksFill([100,112,64],[62,70,40])(P,R);for(let i=0;i<16;i++){P(i,0,[46,52,30]);P(i,15,[46,52,30]);P(0,i,[46,52,30]);P(15,i,[46,52,30]);}for(let x=5;x<11;x++){P(x,7,[60,60,60]);P(x,8,[120,120,120]);}});
 makeTile('armory_top',(P,R)=>{metal(P,R,[112,118,126],5);for(let i=0;i<16;i++){P(i,0,ATOM_C.woodD);P(i,15,ATOM_C.woodD);P(0,i,ATOM_C.woodD);P(15,i,ATOM_C.woodD);}
  for(let x=2;x<14;x++){P(x,6,[40,42,46]);P(x,7,[64,68,74]);}for(let x=9;x<13;x++)P(x,8,[40,42,46]);P(11,9,[40,42,46]);for(let x=3;x<6;x++)for(let y=8;y<10;y++)P(x,y,ATOM_C.wood);
  for(let y=10;y<14;y++){P(3,y,[200,40,30]);}P(2,10,[160,160,170]);P(4,10,[160,160,170]);for(let x=8;x<13;x++)P(x,12,[180,186,190]);P(12,11,[180,186,190]);P(12,13,[180,186,190]);});
 makeTile('armory_side',(P,R)=>{metal(P,R,[104,110,118],5);hazard(P,0,0,16,2);for(let y=4;y<15;y+=5){for(let x=2;x<14;x++){P(x,y,[70,74,80]);P(x,y+3,[140,146,152]);}P(7,y+1,[200,204,210]);P(8,y+1,[200,204,210]);}bevel(P,[104,110,118],.6);});
 buildAtomicItemArt();
}
function buildAtomicItemArt(){
 const A=(n,f)=>artTile('item_'+n,f),K=ATOM_C;
 const ingot=(T,c,hi,lo)=>{T.rows(['....aaaaaa....','...abbbbbba...','..abbbbbbbbc..','.accccccccccd.','.dddddddddddd.'],{a:hi,b:c,c:T.shade(c,.86),d:lo},1,6);};
 A('steel_blend',T=>{for(let n=0;n<40;n++){const x=3+T.R()*10,y=7+T.R()*6;T.S(x,y,T.R()<.4?[40,40,44]:[150,150,156]);}T.ell(8,11,5.5,3,(x,y)=>T.R()<.5?[120,122,128]:[60,60,66]);});
 A('steel_ingot',T=>ingot(T,[160,170,180],[226,232,238],[96,104,114]));
 A('lead_ingot',T=>ingot(T,[100,106,122],[150,156,174],[60,64,76]));
 A('brass_casing',T=>{for(const [x,y] of [[4,4],[8,6],[6,10],[10,10]]){T.rect(x,y,2,4,K.brass);T.S(x,y,[250,220,140]);T.rect(x,y+4,2,1,K.brassD);}});
 A('gun_barrel',T=>{T.line(2,13,13,2,[70,74,80],2);T.line(3,13,14,2,[150,156,164]);T.rect(12,1,3,3,[40,42,46]);});
 A('receiver',T=>{T.rect(3,5,10,6,K.gun);T.rect(3,5,10,1,K.gunL);T.rect(5,11,3,3,K.gunD);T.rect(9,7,3,2,[200,40,30]);T.S(4,7,[160,170,180]);T.S(11,10,[160,170,180]);});
 A('gun_stock',T=>{T.rows(['......aaaa..','....aabbba..','..aabbbbba..','aabbbbbbba..','abbbbbbbba..','.aaaaaaaa...'],{a:K.woodD,b:K.wood},2,5);});
 A('scope',T=>{T.rect(2,6,12,4,[40,42,46]);T.rect(2,6,12,1,[90,96,104]);T.rect(1,5,2,6,[30,32,36]);T.rect(13,5,2,6,[30,32,36]);T.S(14,7,[120,200,255]);T.S(1,7,[120,200,255]);T.rect(6,10,3,2,[60,64,70]);});
 A('weapons_grade_uranium',T=>{T.ell(8,8.5,4.6,4.6,(x,y,dx,dy)=>dx*dx+dy*dy>.6?[60,150,40]:dx<0&&dy<0?[220,255,170]:[150,240,90]);T.S(6,6,[255,255,230]);for(const [x,y] of [[2,3],[13,4],[3,13],[13,12]])T.S(x,y,[180,255,140]);});
 A('nuclear_warhead',T=>{T.rows(['......aa......','....aabbaa....','...abbbbbba...','..abbbbbbbba..','..abbyyyybba..','..abbykkybba..','..abbyyyybba..','..abbbbbbbba..','..accccccca...','..a.a....a.a..','.aa.a....a.aa.'],{a:K.oliveD,b:K.olive,c:[60,68,44],y:K.hazY,k:K.hazK},1,2);});
 A('icbm',T=>{T.line(3,13,12,4,[236,238,240],2);T.line(4,13,13,4,[200,204,210]);T.S(13,3,[200,40,30]);T.S(12,3,[200,40,30]);T.S(13,2,[220,60,40]);T.rect(1,12,3,2,[90,94,100]);T.S(2,14,[255,160,60]);T.S(1,15,[255,220,120]);T.S(9,8,K.hazK);});
 A('launch_key',T=>{T.ell(4.5,5,3,3,[220,180,60]);T.ell(4.5,5,1.2,1.2,null);T.S(4,5,null);T.line(6,7,13,13,[200,160,40],1);T.rect(11,11,2,1,[200,160,40]);T.rect(9,9,1,2,[200,160,40]);T.S(13,13,[220,40,30]);});
 A('fuel_rod',T=>{T.line(4,13,11,2,[170,176,184],2);T.line(5,13,12,2,[110,116,124]);for(let k=0;k<4;k++)T.S(6+k*1.6,10-k*2.4,K.glow);T.rect(10,1,3,2,[70,74,80]);T.rect(3,13,3,2,[70,74,80]);});
 A('reactor_core',T=>{T.ell(8,8,6,6,(x,y,dx,dy)=>{const d=dx*dx+dy*dy;return d>.75?[70,74,82]:d>.45?[40,90,160]:d>.15?K.cher:[230,250,255];});for(const [x,y] of [[2,8],[14,8],[8,2],[8,14]])T.S(x,y,[160,170,180]);});
 A('rad_away',T=>{T.rect(5,3,6,2,[230,230,236]);T.rect(4,5,8,9,[240,150,40]);T.rect(4,5,8,1,[255,200,120]);T.rect(5,8,6,3,[250,250,250]);T.rect(7,8,2,3,[220,40,30]);T.rect(6,9,4,1,[220,40,30]);T.rect(4,13,8,1,[180,100,30]);});
 A('geiger_counter',T=>{T.rect(3,5,9,8,[226,190,50]);T.rect(3,5,9,1,[250,226,120]);T.rect(4,6,5,4,[40,46,40]);T.line(5,9,7,7,[255,60,40]);T.S(10,7,[200,40,30]);T.S(10,10,[60,60,60]);T.line(12,9,14,3,[60,60,64]);T.rect(13,1,2,3,[150,156,164]);});
 // weapons: side views, muzzle to the right
 A('pistol',T=>{T.rows(['..aaaaaaaaaaa.','..bbbbbbbbbbbc','..dddddddddd..','..ee.d........','..eef.........','.eee..........','.eee..........','.eee..........'],{a:K.gunL,b:K.gun,c:[20,20,22],d:K.gunD,e:[44,40,38],f:K.gunD},1,4);});
 A('smg',T=>{T.rows(['....aaaaaaaa...','..bbbbbbbbbbbbc','b.bbbbbbbbb....','bbbb..dd.ee....','b.....dd.ee....','.......d.ee....','.........ee....','..........e....'],{a:K.gunL,b:K.gun,c:[20,20,22],d:[44,40,38],e:K.gunD},0,4);});
 A('assault_rifle',T=>{T.rows(['......aa.a.....','aaa.bbbbbbbbbbc','abbbbbbbbbbbbbb','ab.bbddbb......','...ddd.ee......','...dd...ee.....','.........e.....'],{a:K.gunD,b:K.gun,c:[20,20,22],d:[44,40,38],e:[30,30,34]},0,5);T.rect(9,5,4,1,K.gunL);});
 A('shotgun',T=>{T.rows(['....bbbbbbbbbbc','aaabbbbbbbbbbbb','aaaa.dd..ffff..','aa...dd........','a..............'],{a:K.wood,b:K.gun,c:[20,20,22],d:K.woodD,f:[110,80,46]},0,6);T.rect(5,6,10,1,K.gunL);});
 A('sniper_rifle',T=>{T.rows(['.....sssssss...','....s.....s....','aaabbbbbbbbbbbc','aaaabb.........','aa..dd.........','a..............'],{a:K.wood,b:K.gun,c:[20,20,22],d:K.woodD,s:[30,32,36]},0,5);T.S(5,5,[120,200,255]);T.S(11,5,[120,200,255]);});
 A('rpg',T=>{T.rows(['............rr.','aaaaaaaaaaarrrr','abbbbbbbbbbrrrr','aaaaaaaaaaarr..','....dd..d......','....dd.........'],{a:K.oliveD,b:K.olive,r:[90,96,70],d:[44,40,38]},0,5);T.S(14,5,[200,40,30]);});
 A('minigun',T=>{T.rows(['..aaaaa........','.abbbbbccccccc.','abbbbbbccccccce','abbbbbbccccccc.','.abbbbb........','..dddd.........','..dddd.........'],{a:K.gunL,b:K.gun,c:[70,74,80],d:K.olive,e:[255,160,60]},0,4);});
 A('cherenkov_lance',T=>{T.rows(['....aaaaaaa....','..aabbbbbbbaa..','aabcccccccccbaa','aabcwwwwwwwcbe.','aabcccccccccbaa','..aabbbbbbbaa..','.....dd........','.....dd........'],{a:[200,206,214],b:[120,128,140],c:[60,140,230],w:[210,245,255],e:[120,220,255],d:[60,64,70]},0,4);});
 A('frag_grenade',T=>{T.ell(8,9.5,4.5,5,(x,y,dx,dy)=>((x+y)%2?[86,100,58]:[66,78,44]));T.rect(6,3,4,2,[150,156,164]);T.line(10,3,12,6,[180,186,190]);T.ell(12.5,7,1.5,1.5,[200,200,206]);});
 const rounds=(T,tip,body,n)=>{for(let k=0;k<n;k++){const x=2+k*3;T.rect(x,6,2,7,body);T.rect(x,4,2,2,tip);T.S(x,6,aC(body,40));T.rect(x,12,2,1,aC(body,-50));}};
 A('pistol_ammo',T=>rounds(T,[190,120,70],K.brass,4));
 A('rifle_ammo',T=>{for(let k=0;k<4;k++){const x=2+k*3;T.rect(x,5,2,9,K.brass);T.rect(x,2,2,3,[200,130,80]);T.S(x+1,2,null);T.S(x,5,[250,220,140]);}});
 A('shotgun_shells',T=>{for(let k=0;k<3;k++){const x=2+k*4;T.rect(x,4,3,7,[200,40,30]);T.rect(x,4,3,1,[240,90,70]);T.rect(x,11,3,3,K.brass);}});
 A('heavy_rounds',T=>{for(let k=0;k<3;k++){const x=2+k*4;T.rect(x,4,3,10,K.brass);T.rect(x+1,1,1,3,[60,62,66]);T.rect(x,2,3,2,[90,92,96]);T.S(x,4,[250,220,140]);}});
 A('du_rounds',T=>{for(let k=0;k<3;k++){const x=2+k*4;T.rect(x,4,3,10,[150,156,140]);T.rect(x+1,1,1,3,[70,90,60]);T.rect(x,2,3,2,[90,120,70]);T.S(x,4,[200,210,190]);T.S(x+1,9,K.glow);}});
 A('rocket',T=>{T.line(2,13,11,4,[96,108,64],2);T.line(3,13,12,4,[70,80,46]);T.rect(11,2,3,3,[200,40,30]);T.S(13,1,[230,80,60]);T.rect(1,12,3,3,[60,64,70]);T.S(5,12,[60,64,70]);T.S(3,9,[60,64,70]);});
 A('uranium_cell',T=>{T.rect(5,3,6,11,[200,206,214]);T.rect(6,5,4,7,[60,150,230]);T.rect(6,5,4,2,[200,240,255]);T.rect(6,1,4,2,[120,128,140]);T.rect(5,13,6,1,[90,96,104]);});
 const armor=(T,i,c,d,extra)=>{const sh=[['.aaaaaa.','abbbbbba','abbbbbba','ab....ba','ab....ba'],['aa....aa','abaaaaba','abbbbbba','.abbbba.','.abbbba.','.abbbba.','.aaaaaa.'],['aaaaaa','abbbba','ab..ba','ab..ba','ab..ba','aa..aa'],['ab..ba','ab..ba','abb.abb','aaa.aaa']][i];
  T.rows(sh,{a:d,b:c},i===2?5:4,i===0?5:i===3?7:4);if(extra)extra(T);};
 ['helmet','chestplate','leggings','boots'].forEach((k,i)=>{
  A('hazmat_'+k,T=>armor(T,i,[236,196,40],[170,130,20],i===0?T2=>{T2.rect(6,7,4,2,[40,60,70]);T2.S(6,7,[150,200,220]);}:i===1?T2=>{T2.S(8,7,[30,30,30]);}:null));
  A('combat_'+k,T=>armor(T,i,[84,96,64],[52,60,38],i===1?T2=>{T2.rect(6,6,4,2,[60,64,70]);}:i===0?T2=>{T2.rect(5,5,6,1,[110,120,90]);}:null));});
 for(const n of ['hazmat_helmet','hazmat_chestplate','hazmat_leggings','hazmat_boots','combat_helmet','combat_chestplate','combat_leggings','combat_boots'])ITEMS[B[n]].icon=n;
}
ARMOR_TINT.hazmat=0xecc42c;ARMOR_TINT.combat=0x56603e;
// tooltips: what each weapon, round and nuclear part does
const ATOM_DESC={pistol_ammo:'Fits: Viper Pistol, Hornet SMG',rifle_ammo:'Fits: AR-7, Buzzsaw Minigun',shotgun_shells:'Fits: Thunder-12',heavy_rounds:'Fits: Longshot',du_rounds:'Longshot · pierces armour and bodies',rocket:'Fits: RPG-9',uranium_cell:'Fits: Cherenkov Lance',
 depleted_uranium:'Smelts into lead (the U-238 decay chain, 4.5 billion years early)',weapons_grade_uranium:'90% U-235 · the heart of a warhead',nuclear_warhead:'Assemble into an Atomic Bomb or an ICBM at the Armory',icbm:'Load onto a Launch Pad, then fire from a Launch Console',
 launch_key:'Turn it in a Launch Console',fuel_rod:'Use on a lead-block frame (4×5) to open a Fission Gate',reactor_core:'Taken from Hezmas · powers the Cherenkov Lance',rad_away:'Hold right-click to drink · flushes radiation',geiger_counter:'Clicks near radiation and shows your dose',
 atomic_bomb:'Arm with flint and steel or redstone · break it to defuse',frag_grenade:'Hold to cook, release to throw',hazmat_helmet:'Blocks 25% of radiation',hazmat_chestplate:'Blocks 25% of radiation',hazmat_leggings:'Blocks 25% of radiation',hazmat_boots:'Blocks 25% of radiation',
 combat_helmet:'Stops 8% more gunfire damage',combat_chestplate:'Stops 8% more gunfire damage',combat_leggings:'Stops 8% more gunfire damage',combat_boots:'Stops 8% more gunfire damage'};
for(const [n,t] of Object.entries(ATOM_DESC))if(itemDef(B[n]))itemDef(B[n]).desc=t;

// Crafting-table parts, smelting and the creative inventory.
{
 shapeless([B.iron_ingot,B.coal,B.coal],B.steel_blend);SMELT[B.steel_blend]=B.steel_ingot;SMELT_XP[B.steel_blend]=.6;
 SMELT[B.depleted_uranium]=B.lead_ingot;SMELT_XP[B.depleted_uranium]=.3;
 shaped(['XXX','XXX','XXX'],{X:[B.steel_ingot]},B.steel_block);shapeless([B.steel_block],B.steel_ingot,9);
 shaped(['XXX','XXX','XXX'],{X:[B.lead_ingot]},B.lead_block);shapeless([B.lead_block],B.lead_ingot,9);
 shaped(['SSS','ICI','IRI'],{S:[B.steel_ingot],I:[B.iron_ingot],C:[B.crafting_table],R:[B.redstone]},B.armory_workbench);
 shaped(['CNC','NCN','CNC'],{C:[B.gray_concrete,B.light_gray_concrete,B.white_concrete],N:[B.iron_nugget]},B.reinforced_concrete,5);
 shaped(['YK','KY'],{Y:[B.yellow_concrete],K:[B.black_concrete]},B.hazard_block,4);
 shaped(['SS','SS'],{S:[B.steel_ingot]},B.steel_plating,4);
 shaped(['S S',' S ','S S'],{S:[B.steel_ingot]},B.metal_grate,6);
 shaped(['NNN','NNN'],{N:[B.iron_nugget]},B.chain_link_fence,8);
 shapeless([B.glass,B.redstone,B.red_dye,B.steel_ingot],B.warning_light,2);
 shaped(['SGS','SRS','SSS'],{S:[B.steel_ingot],G:[B.glass_pane],R:[B.redstone]},B.control_console);
 shaped(['GDG','CRC'],{G:[B.gold_ingot],D:[B.diamond],C:[B.control_console],R:[B.redstone_block]},B.launch_console);
 shaped(['HHH','SPS'],{H:[B.hazard_block],S:[B.steel_ingot],P:[B.steel_plating]},B.launch_pad);
 shaped(['WW','SS'],{W:[B.wool],S:[B.sand,B.red_sand]},B.sandbags,4);
 shaped(['PPP','PIP','PPP'],{P:PLANKS,I:[B.iron_ingot]},B.ammo_crate);
 shaped([' C ','IRI',' I '],{C:[B.copper_ingot],I:[B.iron_ingot],R:[B.redstone]},B.geiger_counter);
 shapeless([B.water_bottle,B.sugar,B.gold_nugget,B.glowstone_dust],B.rad_away,2);
 shaped([' S ','SES',' S '],{S:[B.steel_ingot],E:[B.enriched_uranium]},B.fuel_rod,2);
 shaped(['C','C'],{C:[B.copper_ingot]},B.brass_casing,16);
 shaped(['SSS'],{S:[B.steel_ingot]},B.gun_barrel);
 shaped(['SNS','SRS'],{S:[B.steel_ingot],N:[B.iron_nugget],R:[B.redstone]},B.receiver);
 shaped(['SL','PP'],{S:[B.stick],L:[B.leather],P:PLANKS},B.gun_stock);
 shaped(['SGS'],{S:[B.steel_ingot],G:[B.spyglass]},B.scope);
 FUEL[B.ammo_crate]=15;
 CREATIVE_TABS[2].items.push(B.armory_workbench,B.atomic_bomb,B.launch_console,B.launch_pad,B.control_console,B.ammo_crate);
 CREATIVE_TABS[0].items.push(B.steel_block,B.lead_block,B.reinforced_concrete,B.cracked_concrete,B.hazard_block,B.steel_plating,B.metal_grate,B.chain_link_fence,B.warning_light,B.silo_hatch,B.sandbags);
 CREATIVE_TABS[1].items.push(B.scorched_earth,B.fused_rock,B.trinitite,B.charred_log,B.ash_layer,B.radioactive_sludge);
 CREATIVE_TABS[3].items.push(B.pistol,B.smg,B.assault_rifle,B.shotgun,B.sniper_rifle,B.rpg,B.minigun,B.cherenkov_lance,B.frag_grenade,B.pistol_ammo,B.rifle_ammo,B.shotgun_shells,B.heavy_rounds,B.du_rounds,B.rocket,B.uranium_cell,
  B.steel_blend,B.steel_ingot,B.lead_ingot,B.brass_casing,B.gun_barrel,B.receiver,B.gun_stock,B.scope,B.weapons_grade_uranium,B.nuclear_warhead,B.icbm,B.launch_key,B.fuel_rod,B.reactor_core,B.rad_away,B.geiger_counter,
  ...Array.from({length:8},(_,i)=>502+i),415,416,417,418,419);
}
{const _b=buildNetherUpdateTextures;buildNetherUpdateTextures=function(){_b();buildAtomicTextures();};}

/* ---- the Armory Workbench: blueprints assembled straight from your inventory ---- */
const ARMORY=[
 {tab:'Weapons',id:B.pistol,need:[[B.steel_ingot,3],[B.receiver,1],[B.gun_barrel,1]]},
 {tab:'Weapons',id:B.smg,need:[[B.steel_ingot,4],[B.receiver,1],[B.gun_barrel,1],[B.iron_ingot,2]]},
 {tab:'Weapons',id:B.assault_rifle,need:[[B.steel_ingot,5],[B.receiver,1],[B.gun_barrel,2],[B.gun_stock,1]]},
 {tab:'Weapons',id:B.shotgun,need:[[B.steel_ingot,3],[B.receiver,1],[B.gun_barrel,2],[B.gun_stock,1]]},
 {tab:'Weapons',id:B.sniper_rifle,need:[[B.steel_ingot,4],[B.receiver,1],[B.gun_barrel,2],[B.gun_stock,1],[B.scope,1],[B.diamond,1]]},
 {tab:'Weapons',id:B.rpg,need:[[B.steel_ingot,6],[B.gun_barrel,1],[B.receiver,1],[B.redstone,4]]},
 {tab:'Weapons',id:B.minigun,need:[[B.steel_block,2],[B.receiver,2],[B.gun_barrel,6],[B.redstone_block,1]]},
 {tab:'Weapons',id:B.cherenkov_lance,need:[[B.reactor_core,1],[B.steel_block,2],[B.enriched_uranium,8],[B.diamond,4],[B.receiver,1]]},
 {tab:'Weapons',id:B.frag_grenade,count:3,need:[[B.steel_ingot,1],[B.gunpowder,2],[B.iron_nugget,2]]},
 {tab:'Ammo',id:B.pistol_ammo,count:24,need:[[B.brass_casing,6],[B.gunpowder,1],[B.iron_nugget,2]]},
 {tab:'Ammo',id:B.rifle_ammo,count:20,need:[[B.brass_casing,8],[B.gunpowder,2],[B.iron_nugget,3]]},
 {tab:'Ammo',id:B.shotgun_shells,count:12,need:[[B.paper,2],[B.gunpowder,2],[B.iron_nugget,4]]},
 {tab:'Ammo',id:B.heavy_rounds,count:8,need:[[B.brass_casing,8],[B.gunpowder,3],[B.iron_ingot,1]]},
 {tab:'Ammo',id:B.du_rounds,count:8,need:[[B.brass_casing,8],[B.gunpowder,3],[B.depleted_uranium,2]]},
 {tab:'Ammo',id:B.rocket,count:2,need:[[B.steel_ingot,2],[B.tnt,1],[B.gunpowder,2],[B.redstone,1]]},
 {tab:'Ammo',id:B.uranium_cell,count:4,need:[[B.enriched_uranium,1],[B.steel_ingot,1],[B.redstone,1]]},
 {tab:'Nuclear',id:B.nuclear_warhead,need:[[B.weapons_grade_uranium,4],[B.tnt,8],[B.steel_block,1],[B.redstone_block,1]]},
 {tab:'Nuclear',id:B.atomic_bomb,need:[[B.nuclear_warhead,1],[B.steel_ingot,6],[B.hazard_block,1]]},
 {tab:'Nuclear',id:B.icbm,need:[[B.nuclear_warhead,1],[B.steel_block,4],[B.rocket,8],[B.receiver,2],[B.gold_ingot,4]]},
 {tab:'Nuclear',id:B.launch_key,need:[[B.gold_ingot,2],[B.iron_nugget,4],[B.redstone,2]]},
 {tab:'Nuclear',id:B.fuel_rod,count:2,need:[[B.enriched_uranium,1],[B.steel_ingot,4]]},
 {tab:'Gear',id:B.hazmat_helmet,need:[[B.yellow_wool,3],[B.lead_ingot,2],[B.glass,2]]},
 {tab:'Gear',id:B.hazmat_chestplate,need:[[B.yellow_wool,6],[B.lead_ingot,4]]},
 {tab:'Gear',id:B.hazmat_leggings,need:[[B.yellow_wool,5],[B.lead_ingot,3]]},
 {tab:'Gear',id:B.hazmat_boots,need:[[B.leather,2],[B.lead_ingot,2]]},
 {tab:'Gear',id:B.combat_helmet,need:[[B.steel_ingot,4],[B.leather,1]]},
 {tab:'Gear',id:B.combat_chestplate,need:[[B.steel_ingot,6],[B.leather,2],[B.iron_ingot,2]]},
 {tab:'Gear',id:B.combat_leggings,need:[[B.steel_ingot,5],[B.leather,2]]},
 {tab:'Gear',id:B.combat_boots,need:[[B.steel_ingot,2],[B.leather,2]]},
 {tab:'Gear',id:B.rad_away,count:2,need:[[B.water_bottle,1],[B.sugar,1],[B.gold_nugget,1],[B.glowstone_dust,1]]},
];
const armoryUI={tab:'Weapons',sel:0};
function invCount(id){let n=0;for(const s of inv.slots)if(s?.id===id)n+=s.count;return n;}
function invTake(id,n){for(let i=0;i<36&&n>0;i++){const s=inv.slots[i];if(s?.id!==id)continue;const k=Math.min(n,s.count);s.count-=k;n-=k;if(s.count<=0)inv.slots[i]=null;}onInventoryChange();}
function armoryCan(bp){return player.mode==='creative'||bp.need.every(([id,n])=>invCount(id)>=n);}
function armoryAssemble(bp,times=1){
 let made=0;for(let k=0;k<times&&armoryCan(bp);k++){if(player.mode!=='creative')for(const [id,n] of bp.need)invTake(id,n);
  const out=makeStack(bp.id,bp.count||1);if(GUNS[bp.id])(out.en={mag:0});const left=inv.add(out.id,out.count,out);if(left>0)spawnItem(out.id,left,player.pos.x,player.pos.y+1,player.pos.z,false,out);made++;}
 if(made){sfxAtomic('assemble');awardAdvancement(GUNS[bp.id]?'Lock and Load':bp.id===B.nuclear_warhead?'Critical Mass':'Gunsmith',bp.id);}
 return made;
}
function gunStatLines(id){const g=GUNS[id];if(!g)return [];const ammo=g.ammo.map(itemLabel).join(' / ');
 return [`Damage ${g.beam?g.dmg:g.projectile?'explosive':g.pellets>1?g.pellets+' × '+g.dmg:g.dmg}`,`${g.auto?'Automatic':g.bolt?'Bolt action':g.pump?'Pump action':'Semi-automatic'} · ${g.rpm} rpm`,`Magazine ${g.mag} · ${ammo}`];}
function buildArmoryGui(panel){
 if(!$('armoryCss')){const st=document.createElement('style');st.id='armoryCss';st.textContent=`
  .bp{position:absolute;background:#173452;border:var(--g) solid #000;box-shadow:inset var(--g) var(--g) 0 #2a5580,inset calc(var(--g)*-1) calc(var(--g)*-1) 0 #0c1d30;background-image:linear-gradient(rgba(140,200,255,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(140,200,255,.13) 1px,transparent 1px);background-size:calc(var(--g)*6) calc(var(--g)*6)}
  .bpt{position:absolute;height:calc(var(--g)*12);padding:0 calc(var(--g)*4);font-size:calc(var(--g)*7);line-height:calc(var(--g)*12);color:#ddd;background:#5a5a5a;border:var(--g) solid #000;box-shadow:inset var(--g) var(--g) 0 #8a8a8a;cursor:pointer}
  .bpt.on{background:#c6c6c6;color:#222;box-shadow:inset var(--g) var(--g) 0 #fff}
  .bpi{position:absolute;width:calc(var(--g)*18);height:calc(var(--g)*18);background:#8b8b8b;border:var(--g) solid #373737;cursor:pointer;box-sizing:border-box}
  .bpi img{position:absolute;left:var(--g);top:var(--g);width:calc(var(--g)*14);height:calc(var(--g)*14);image-rendering:pixelated}
  .bpi.on{background:#d6e8ff;border-color:#fff}.bpi.no img{opacity:.45}
  .bpn{position:absolute;color:#cfe6ff;font-size:calc(var(--g)*7);white-space:nowrap;text-shadow:var(--g) var(--g) 0 #061220}
  .bpr{position:absolute;font-size:calc(var(--g)*7);white-space:nowrap;text-shadow:var(--g) var(--g) 0 #000}
  .bpr img{width:calc(var(--g)*9);height:calc(var(--g)*9);image-rendering:pixelated;vertical-align:middle;margin-right:calc(var(--g)*2)}`;document.head.appendChild(st);}
 label(panel,8,7,'Armory Workbench');
 ['Weapons','Ammo','Nuclear','Gear'].forEach((t,i)=>{const b=el('div','bpt'+(armoryUI.tab===t?' on':''),{left:g(8+i*44),top:g(16)},panel,t);b.onmousedown=e=>{e.stopPropagation();armoryUI.tab=t;armoryUI.sel=0;sfx.click();buildGui();};});
 const list=ARMORY.filter(b=>b.tab===armoryUI.tab),sel=list[Math.min(armoryUI.sel,list.length-1)];
 list.forEach((bp,i)=>{const it=el('div','bpi'+(bp===sel?' on':'')+(armoryCan(bp)?'':' no'),{left:g(8+(i%4)*19),top:g(32+Math.floor(i/4)*19)},panel);el('img',null,null,it).src=iconURL(bp.id);
  it.onmousedown=e=>{e.stopPropagation();armoryUI.sel=i;sfx.click();buildGui();};it.onmousemove=e=>showTip(e,itemLabel(bp.id)+(bp.count>1?' ×'+bp.count:''));it.onmouseleave=()=>$('tooltip').classList.add('hidden');});
 const bpBox=el('div','bp',{left:g(86),top:g(31),width:g(146),height:g(76)},panel);
 if(sel){const big=el('img',null,{position:'absolute',left:g(4),top:g(4),width:g(30),height:g(30),imageRendering:'pixelated'},bpBox);big.src=iconURL(sel.id);
  el('div','bpn',{left:g(38),top:g(4)},bpBox,itemLabel(sel.id)+(sel.count>1?' ×'+sel.count:''));
  const lines=GUNS[sel.id]?gunStatLines(sel.id):[itemDef(sel.id)?.desc||''];lines.forEach((l,i)=>el('div','bpn',{left:g(38),top:g(13+i*8),color:'#9fc3e6',fontSize:g(6)},bpBox,l));
  sel.need.forEach(([id,n],i)=>{const have=invCount(id),ok=player.mode==='creative'||have>=n;el('div','bpr',{left:g(4+(i%2)*72),top:g(39+Math.floor(i/2)*11),color:ok?'#9dff8a':'#ff8a7a'},bpBox,`<img src="${iconURL(id)}">${Math.min(have,99)}/${n} ${itemLabel(id).slice(0,13)}`);});
  const btn=el('button','btn',{position:'absolute',left:g(86),top:g(110),width:g(98),height:g(16),fontSize:g(7)},panel,'Assemble'+(sel.count>1?' ×'+sel.count:''));btn.disabled=!armoryCan(sel);
  btn.onmousedown=e=>{e.stopPropagation();if(armoryAssemble(sel,e.shiftKey?64:1))buildGui();};
  el('div','t',{left:g(188),top:g(112),fontSize:g(6),color:'#555'},panel,'Shift: all');}
 addInvSlots(panel,40,132);
}
{const _bg=buildGui;buildGui=function(){
 if(guiOpen==='armory'||guiOpen==='console'||guiOpen==='launchpad'){const host=$('gui');host.innerHTML='';guiSlots=[];const wrap=el('div',null,{position:'relative'},host);
  const panel=el('div','panel',{width:g(guiOpen==='armory'?240:guiOpen==='console'?214:176),height:g(guiOpen==='armory'?214:guiOpen==='console'?200:150)},wrap);
  if(guiOpen==='armory')buildArmoryGui(panel);else if(guiOpen==='console')buildConsoleGui(panel);else buildPadGui(panel);renderGui();return;}
 return _bg();};}

/* ---- 57b. sound: layered synthesized gunfire, mechanisms, sirens, Geiger clicks ---- */
const AU={};
function auRig(){return sfx.rig();}
// a voice bus placed in the world: distance low-pass, gain falloff and stereo pan toward the source
function auBus(r,x,y,z,vol=1,ref=6){
 const cam=camera.position,dx=x-cam.x,dy=y-cam.y,dz=z-cam.z,dist=Math.hypot(dx,dy,dz);
 const g=r.ctx.createGain();g.gain.value=vol*Math.min(1.4,ref/(ref+Math.max(0,dist-1)*.55));
 const lp=r.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.max(500,20000/(1+dist*.05));
 let out=g;if(r.ctx.createStereoPanner){const pn=r.ctx.createStereoPanner();const yaw=player.yaw,rx=Math.cos(yaw),rz=-Math.sin(yaw);pn.pan.value=clamp((dx*rx+dz*rz)/(dist+1),-.85,.85);g.connect(pn);out=pn;}
 lp.connect(g);out.connect(r.master);return {node:lp,dist};
}
function auN(r,dest,t,dur,type,f,q,vol,a=.002,rate=1,f1=0){const s=r.ctx.createBufferSource();s.buffer=r.noiseBuf;s.loop=true;s.playbackRate.value=rate;const fl=r.ctx.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t+dur);fl.Q.value=q;
 const g=r.ctx.createGain();r.env(g,t,a,dur,vol);s.connect(fl);fl.connect(g);g.connect(dest);s.start(t,Math.random()*.5);s.stop(t+a+dur+.05);}
function auT(r,dest,t,dur,type,f0,f1,vol,a=.003){const o=r.ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=r.ctx.createGain();r.env(g,t,a,dur,vol);o.connect(g);g.connect(dest);o.start(t);o.stop(t+a+dur+.05);}
const GUN_VOICE={ // crack, body freq, body len, thump, tail len, mech
 pistol:[.55,1500,.16,.55,.5,1],smg:[.45,1700,.1,.4,.35,.6],rifle:[.8,1150,.2,.8,.9,.8],shotgun:[.7,650,.32,1.25,1.1,0],sniper:[1,900,.28,1.35,2.1,0],minigun:[.42,1300,.07,.35,.25,0],marauder:[.7,1250,.18,.7,.8,.6],turret:[.5,1900,.09,.4,.4,.8],hezmas:[.8,700,.14,1,.7,0]};
function gunSound(kind,x,y,z,vol=1){
 const r=auRig();if(!r)return;const v=GUN_VOICE[kind];const b=auBus(r,x,y,z,vol,8),t=r.ctx.currentTime+Math.min(.5,b.dist/343),D=b.node;
 if(kind==='rpg'){auN(r,D,t,.5,'bandpass',600,.8,.9,.004,1,3000);auT(r,D,t,.35,'sine',90,35,.9);auN(r,D,t+.05,1.4,'lowpass',500,.7,.5,.02,.6,120);return;}
 if(kind==='lance'){auT(r,D,t,.5,'sawtooth',2400,140,.25);auT(r,D,t,.7,'sine',900,60,.5);auN(r,D,t,.25,'highpass',4000,.7,.5);auN(r,D,t,.9,'bandpass',2600,4,.25,.004,1,400);auT(r,D,t,1.2,'sine',55,25,.8,.01);return;}
 if(!v)return;const [cr,bf,bl,th,tl,me]=v;
 auN(r,D,t,.035,'highpass',3200,.7,cr*vol);auN(r,D,t,bl,'bandpass',bf*(.95+Math.random()*.1),.6,.9*vol,.002,1,bf*.25);
 auT(r,D,t,.2,'sine',130,38,th*.9*vol);auN(r,D,t+.02,tl,'lowpass',700,.6,.35*vol*(1+b.dist/60),.01,.7,140);
 if(me)auT(r,D,t+.01,.02,'square',2600,1800,.06*me);
}
function sfxAtomic(kind,x=player.pos.x,y=player.pos.y+1.6,z=player.pos.z,vol=1){
 const r=auRig();if(!r)return;const b=auBus(r,x,y,z,vol,8),D=b.node,t=r.ctx.currentTime;
 switch(kind){
  case 'dry':auT(r,D,t,.02,'square',1900,1200,.12);auN(r,D,t,.03,'bandpass',3000,3,.1);break;
  case 'magout':auT(r,D,t,.03,'square',1500,900,.1);auN(r,D,t+.03,.12,'bandpass',1300,2,.25,.004,1,700);break;
  case 'magin':auN(r,D,t,.05,'bandpass',900,2,.35);auT(r,D,t,.04,'square',700,500,.12);auN(r,D,t+.06,.04,'highpass',3000,1,.2);break;
  case 'bolt':auN(r,D,t,.07,'bandpass',2200,3,.3,.003,1,1200);auN(r,D,t+.16,.06,'bandpass',1700,3,.3,.003,1,2600);auT(r,D,t+.2,.03,'square',2000,1400,.08);break;
  case 'pump':auN(r,D,t,.09,'bandpass',800,1.5,.45,.003,1,1600);auN(r,D,t+.15,.08,'bandpass',1200,1.5,.45,.003,1,600);break;
  case 'shell':auN(r,D,t,.06,'bandpass',1100,2,.3);auT(r,D,t+.02,.03,'square',900,700,.08);break;
  case 'tink':auT(r,D,t,.09,'sine',3800+Math.random()*1800,null,.05);auT(r,D,t+.07,.06,'sine',4200+Math.random()*1200,null,.03);break;
  case 'hit':auT(r,r.master,t,.05,'triangle',1900,1500,.12);break;
  case 'head':auT(r,r.master,t,.16,'sine',2600,2500,.14);auT(r,r.master,t,.12,'triangle',1300,1250,.1);break;
  case 'impact':auN(r,D,t,.05,'bandpass',1800+Math.random()*1200,1.2,.3);if(Math.random()<.18)auT(r,D,t+.02,.32,'sine',3000+Math.random()*900,900,.06,.01);break;
  case 'flesh':auN(r,D,t,.07,'lowpass',700,1,.3);break;
  case 'glass':for(let k=0;k<5;k++)auT(r,D,t+k*.015,.14+Math.random()*.1,'sine',2400+Math.random()*2600,null,.06);auN(r,D,t,.15,'highpass',3600,.7,.25);break;
  case 'whiz':auN(r,D,t,.18,'bandpass',3000,6,.18,.02,1,900);break;
  case 'pin':auT(r,D,t,.05,'square',2400,1800,.08);auN(r,D,t+.05,.08,'highpass',2500,1,.15);break;
  case 'throw':auN(r,D,t,.18,'bandpass',800,1,.25,.02,1,300);break;
  case 'bounce':auT(r,D,t,.05,'square',600+Math.random()*300,300,.12);auN(r,D,t,.04,'bandpass',900,2,.2);break;
  case 'assemble':for(let k=0;k<3;k++){auN(r,D,t+k*.12,.06,'bandpass',1200+k*400,2,.35);auT(r,D,t+k*.12,.03,'square',1800,1200,.08);}auT(r,D,t+.4,.25,'triangle',880,1320,.1);break;
  case 'beep':auT(r,D,t,.09,'square',1760,null,.12);break;
  case 'beep2':auT(r,D,t,.07,'square',2200,null,.12);auT(r,D,t+.1,.07,'square',2200,null,.12);break;
  case 'lock':auT(r,D,t,.25,'square',1200,1200,.1);auT(r,D,t+.26,.25,'square',1600,1600,.1);break;
  case 'arm':for(let k=0;k<3;k++)auT(r,D,t+k*.14,.1,'square',660+k*220,null,.14);auN(r,D,t,.2,'bandpass',500,2,.3);break;
  case 'defuse':auT(r,D,t,.5,'sawtooth',800,90,.2);auN(r,D,t,.3,'bandpass',600,2,.3);break;
  case 'hatch':auN(r,D,t,3.2,'lowpass',260,1.4,.9,.3,.5,90);auT(r,D,t,3,'sawtooth',55,48,.25,.4);for(let k=0;k<6;k++)auN(r,D,t+.4+k*.45,.12,'bandpass',900,3,.25);break;
  case 'stomp':auT(r,D,t,.45,'sine',80,26,1.2,.004);auN(r,D,t,.5,'lowpass',300,1,.9,.004,1,60);auN(r,D,t,.25,'bandpass',900,1,.35);break;
  case 'servo':auT(r,D,t,.35,'sawtooth',180,360,.08,.03);auN(r,D,t,.3,'bandpass',1400,6,.08,.02,1,2400);break;
  case 'missile':auN(r,D,t,1.2,'bandpass',900,.7,.6,.05,1,2400);auN(r,D,t,1.6,'lowpass',500,.8,.5,.05,.6,200);break;
  case 'ghoul':auT(r,D,t,.5,'sawtooth',140,70,.16,.05);auN(r,D,t,.45,'bandpass',500,4,.18,.05,1,250);break;
  case 'radio':for(let k=0;k<4;k++)auN(r,D,t+k*.09,.06,'bandpass',1800+Math.random()*900,3,.15);auT(r,D,t,.3,'square',1000,null,.03);break;
  case 'charge':auT(r,D,t,.75,'sawtooth',160,1800,.08,.05);auT(r,D,t,.75,'sine',300,2400,.12,.05);break;
  case 'core':auT(r,D,t,1.2,'sine',220,880,.2,.05);auN(r,D,t,1.2,'bandpass',800,6,.2,.05,1,3000);break;
 }
}
// looping voices (sirens, minigun spin, Geiger hiss) are created once and steered every frame
function auLoop(key,build){if(AU[key]===undefined){const r=auRig();if(!r)return null;AU[key]=build(r);}return AU[key];}
const sirenReq={v:0,p:1};function sirenLevel(v,pitch=1){if(v>sirenReq.v){sirenReq.v=v;sirenReq.p=pitch;}}
function applySiren(){const v=sirenReq.v,pitch=sirenReq.p;sirenReq.v=0;sirenReq.p=1;const s=(v>0||AU.siren)?auLoop('siren',r=>{const o=r.ctx.createOscillator();o.type='sawtooth';const f=r.ctx.createBiquadFilter();f.type='bandpass';f.Q.value=2.5;f.frequency.value=900;const g=r.ctx.createGain();g.gain.value=0;
  const l=r.ctx.createOscillator();l.frequency.value=.22;const lg=r.ctx.createGain();lg.gain.value=230;l.connect(lg);lg.connect(o.frequency);o.frequency.value=560;o.connect(f);f.connect(g);g.connect(r.master);o.start();l.start();return {g,o,l,r};}):null;
 if(s){s.g.gain.setTargetAtTime(v*.16,s.r.ctx.currentTime,.25);s.o.frequency.setTargetAtTime(560*pitch,s.r.ctx.currentTime,.3);}}
function spinLevel(v){const s=auLoop('spin',r=>{const o=r.ctx.createOscillator();o.type='sawtooth';const f=r.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const g=r.ctx.createGain();g.gain.value=0;o.connect(f);f.connect(g);g.connect(r.master);o.frequency.value=40;o.start();return {g,o,f,r};});
 if(s){const t=s.r.ctx.currentTime;s.g.gain.setTargetAtTime(v>.02?.05+v*.06:0,t,.08);s.o.frequency.setTargetAtTime(40+v*190,t,.08);s.f.frequency.setTargetAtTime(400+v*2200,t,.08);}}
function geigerClick(vol=.5){const r=auRig();if(!r)return;const t=r.ctx.currentTime;auN(r,r.master,t,.004,'highpass',2500,.7,vol*.35,.0005,1);auT(r,r.master,t,.003,'square',3000+Math.random()*2000,null,vol*.06,.0005);}
function nukeSound(dist,power,delay=true){
 const r=auRig();if(!r)return;const t=r.ctx.currentTime+(delay?Math.min(9,dist/SHOCK_SPEED):0),near=Math.min(1.6,power*90/(power*90+dist)),bus=r.ctx.createBiquadFilter();bus.type='lowpass';bus.frequency.value=Math.max(220,9000/(1+dist*.012));
 const comp=r.ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=6;bus.connect(comp);comp.connect(r.master);
 auN(r,bus,t,.12,'highpass',1800,.7,near*(dist<200?1:.4));auN(r,bus,t,1.1,'bandpass',600,.5,near*1.1,.003,1,90);
 auT(r,bus,t,4.5,'sine',52,18,near*1.5,.01);auT(r,bus,t,.6,'triangle',120,35,near*.8);
 auN(r,bus,t+.05,9,'lowpass',380,.8,near*1.1,.08,.5,60);auN(r,bus,t+1.4,7,'lowpass',200,1,near*.7,1.2,.4,70);
 for(let k=0;k<5;k++)auN(r,bus,t+2+k*1.6+Math.random(),2.2,'lowpass',240,1.2,near*.45/(k+1),.4,.5);
 if(dist<260)for(let k=0;k<26;k++)auN(r,bus,t+.6+Math.random()*5,.05+Math.random()*.06,'bandpass',800+Math.random()*3000,2.5,(.06+Math.random()*.08)*near,.002,.8+Math.random()*.6);
 // the afterwind: air rushing back toward ground zero
 auN(r,bus,t+3,10,'bandpass',420,.6,near*.5,3,.6,180);
}

/* ---- 57c. guns: definitions, hitscan, effects, first-person models ---- */
const GUNS={};
function defGun(id,o){GUNS[id]=Object.assign({auto:false,pellets:1,spread:.012,ads:.003,recoil:.03,kick:1,range:110,reload:1.8,adsFov:.85,falloff:[40,110,.6],pierce:0,head:2.2,wear:1},o);}
defGun(B.pistol,{key:'pistol',ammo:[B.pistol_ammo],mag:12,rpm:420,dmg:9,spread:.014,ads:.004,recoil:.034,kick:.8,reload:1.25,adsFov:.88});
defGun(B.smg,{key:'smg',ammo:[B.pistol_ammo],mag:30,rpm:900,auto:true,dmg:6.5,spread:.024,ads:.009,recoil:.016,kick:.45,reload:1.7,adsFov:.85});
defGun(B.assault_rifle,{key:'rifle',ammo:[B.rifle_ammo],mag:30,rpm:620,auto:true,dmg:11,spread:.016,ads:.0035,recoil:.022,kick:.6,reload:2.1,adsFov:.78});
defGun(B.shotgun,{key:'shotgun',ammo:[B.shotgun_shells],mag:6,rpm:72,dmg:5.5,pellets:9,spread:.065,ads:.05,recoil:.085,kick:1.6,reload:.5,perShell:true,pump:true,range:48,falloff:[10,38,.3],adsFov:.88});
defGun(B.sniper_rifle,{key:'sniper',ammo:[B.heavy_rounds,B.du_rounds],mag:5,rpm:48,dmg:70,spread:.045,ads:0,recoil:.12,kick:2,reload:2.6,bolt:true,scope:true,adsFov:.16,range:260,falloff:[220,260,1],head:2.5});
defGun(B.rpg,{key:'rpg',ammo:[B.rocket],mag:1,rpm:30,dmg:0,projectile:'rocket',spread:.01,ads:.003,recoil:.12,kick:2.2,reload:2.8,adsFov:.72});
defGun(B.minigun,{key:'minigun',ammo:[B.rifle_ammo],mag:200,rpm:1500,auto:true,spinUp:.65,dmg:8,spread:.034,ads:.03,recoil:.006,kick:.25,reload:4.2,adsFov:.96,slow:.55});
defGun(B.cherenkov_lance,{key:'lance',ammo:[B.uranium_cell],mag:8,rpm:70,dmg:60,charge:.75,beam:true,pierce:8,spread:.003,ads:0,recoil:.07,kick:1.4,reload:2.2,adsFov:.72,range:150,falloff:[150,150,1]});
for(const id in GUNS)itemDef(+id).desc=(st)=>{const G=GUNS[st.id];return `${st.en?.mag??0}/${G.mag} loaded · ${G.ammo.map(itemLabel).join(' or ')}`+(st.en?.am===B.du_rounds?' (DU)':'');};
const gunState={id:0,cool:0,trigger:false,edge:false,aim:false,ads:0,reload:0,reloadMax:0,bloom:0,kick:0,spin:0,charge:0,pump:0,bolt:0,flash:0,swayX:0,swayY:0,lastYaw:0,lastPitch:0,debt:0,hit:0,head:false,cook:-1,shotN:0};
const magOf=st=>st?.en?.mag||0;
function setMag(st,n,am){st.en={...(st.en||{}),mag:n};if(am)st.en.am=am;}
function ammoFor(G,st){const cur=st?.en?.am;if(cur&&G.ammo.includes(cur)&&(player.mode==='creative'||invCount(cur)>0))return cur;for(const a of G.ammo)if(player.mode==='creative'||invCount(a)>0)return a;return 0;}
function atomicMoveFactor(){const G=GUNS[inv.heldId()];let f=1;if(G?.slow)f*=G.slow;if(gunState.ads>.3)f*=.62;if(player.rads>70)f*=.85;return f;}
function startReload(force=false){
 const st=inv.held(),G=GUNS[st?.id];if(!G||gunState.reload>0)return;
 const have=magOf(st),am=ammoFor(G,st);
 if(force&&have>=G.mag&&G.ammo.length>1){const other=G.ammo.find(a=>a!==st.en?.am&&invCount(a)>0);if(other){if(player.mode!=='creative'&&have)inv.add(st.en.am,have);setMag(st,0,other);onInventoryChange();}else return;}
 else if(have>=G.mag)return;
 if(!am){toast('No '+G.ammo.map(itemLabel).join(' or '));sfxAtomic('dry');return;}
 if(st.en?.am&&st.en.am!==am&&have>0){if(player.mode!=='creative')inv.add(st.en.am,have);setMag(st,0);}
 gunState.reload=gunState.reloadMax=G.perShell?G.reload:G.reload;gunState.reloadAmmo=am;gunState.ads=Math.min(gunState.ads,.3);
 sfxAtomic(G.perShell?'shell':'magout');
}
function finishReload(){
 const st=inv.held(),G=GUNS[st?.id];if(!G)return;const am=gunState.reloadAmmo,have=magOf(st);
 const want=G.perShell?1:G.mag-have,got=player.mode==='creative'?want:Math.min(want,invCount(am));
 if(got>0){if(player.mode!=='creative')invTake(am,got);setMag(st,have+got,am);}
 if(G.perShell){sfxAtomic('shell');if(magOf(st)<G.mag&&(player.mode==='creative'||invCount(am)>0)){gunState.reload=gunState.reloadMax=G.reload;return;}sfxAtomic('pump');gunState.pump=.35;}
 else{sfxAtomic('magin');if(G.bolt||G.key==='rifle'||G.key==='smg'||G.key==='minigun')setTimeout(()=>sfxAtomic('bolt'),180);}
 onInventoryChange();
}
// world-space muzzle: just right of and below the eye at the hip, centred when aiming
const _gm=new THREE.Vector3(),_gr=new THREE.Vector3(),_gu=new THREE.Vector3(),_gf=new THREE.Vector3();
function muzzleWorld(out){if(cameraMode===1&&tps.gun?.visible&&tps.gun.parent){tps.gun.updateMatrixWorld(true);const sp=GUN_SPECS[tps.key];return out.set(sp.muzzle[0]/16,sp.muzzle[1]/16,sp.muzzle[2]/16).applyMatrix4(tps.gun.matrixWorld);}camera.getWorldDirection(_gf);_gr.setFromMatrixColumn(camera.matrixWorld,0);_gu.setFromMatrixColumn(camera.matrixWorld,1);const a=1-gunState.ads;
 return out.copy(camera.position).addScaledVector(_gf,.7).addScaledVector(_gr,.22*a).addScaledVector(_gu,-.16*a-.04);}
function spreadDir(base,cone,out){if(cone<=0)return out.copy(base);const u=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*cone;
 _gr.set(base.y,-base.x,0);if(_gr.lengthSq()<1e-4)_gr.set(1,0,0);_gr.normalize();_gu.crossVectors(base,_gr).normalize();
 return out.copy(base).addScaledVector(_gr,Math.cos(u)*r).addScaledVector(_gu,Math.sin(u)*r).normalize();}
const GLASSY=id=>{const b=BLOCKS[id];return b&&b.sound==='glass'&&b.hardness<=.5&&!b.light&&b.cutout;};
// Ray through the voxel grid. Soft things (plants, leaves, torches, liquids) let rounds through;
// glass shatters and the round carries on; anything else stops it where its real shape is hit.
function bulletRay(ox,oy,oz,dx,dy,dz,maxDist,shatter=true){
 let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);
 let tmx=dx!==0?(dx>0?x+1-ox:ox-x)*tdx:Infinity,tmy=dy!==0?(dy>0?y+1-oy:oy-y)*tdy:Infinity,tmz=dz!==0?(dz>0?z+1-oz:oz-z)*tdz:Infinity,t=0,nx=0,ny=0,nz=0,glass=null;
 while(t<=maxDist){const id=world.getBlock(x,y,z);
  if(id<0)return {t,x,y,z,id,nx,ny,nz,glass};
  if(id>0){const b=BLOCKS[id];
   if(shatter&&GLASSY(id)){(glass||(glass=[])).push([x,y,z,id]);}
   else if(b.solid!==false&&!b.liquid&&!b.plant&&!LEAVES.has(id)&&!(b.name.endsWith('_leaves'))&&b.model!=='torch'&&b.model!=='flat'&&b.model!=='portal'){const h=shapeRayHit(id,x,y,z,ox,oy,oz,dx,dy,dz,maxDist);if(h)return {t:h.t,x,y,z,id,nx:h.nx,ny:h.ny,nz:h.nz,glass};}}
  if(tmx<tmy&&tmx<tmz){x+=sx;t=tmx;tmx+=tdx;nx=-sx;ny=0;nz=0;}else if(tmy<tmz){y+=sy;t=tmy;tmy+=tdy;nx=0;ny=-sy;nz=0;}else{z+=sz;t=tmz;tmz+=tdz;nx=0;ny=0;nz=-sz;}}
 return {t:maxDist,x,y,z,id:0,nx:0,ny:0,nz:0,glass};
}
const _bRay=new THREE.Ray(),_bBox=new THREE.Box3(),_bHit=new THREE.Vector3(),_bO=new THREE.Vector3(),_bD=new THREE.Vector3();
function mobsOnRay(o,d,maxT,skip){const out=[];_bRay.set(o,d);
 for(const e of entities){if(e.dead||e===skip||MOB_DEFS[e.kind].boat)continue;const md=MOB_DEFS[e.kind],s=mobScale(e),p=e.pos;
  if(p.distanceToSquared(o)>(maxT+8)*(maxT+8))continue;
  _bBox.min.set(p.x-md.w*s,p.y,p.z-md.w*s);_bBox.max.set(p.x+md.w*s,p.y+md.h*s,p.z+md.w*s);
  if(_bRay.intersectBox(_bBox,_bHit)){const t=_bHit.distanceTo(o);if(t<=maxT)out.push({e,t,hy:(_bHit.y-p.y)/(md.h*s),hx:_bHit.x,hz:_bHit.z,hp:_bHit.clone()});}}
 return out.sort((a,b)=>a.t-b.t);}
// a mob's weak spot: heads for the walking kinds, Hezmas' reactor pack from behind
function weakSpot(e,h){const k=e.kind;if(k==='hezmas'){const dx=h.hx-e.pos.x,dz=h.hz-e.pos.z;return h.hy>.5&&dx*Math.sin(e.yaw)+dz*Math.cos(e.yaw)<-.2?2.4:h.hy>.86?1.3:1;}
 if(['sentry','drone','slime','magma_cube','spider','pig','cow','sheep','chicken'].includes(k))return 1;return h.hy>.8?null:1;}
function gunHitMob(e,dmg){
 if(net.role==='client'&&e.netId){if(e.dead)return;netSend({t:'gh',n:e.netId,a:Math.round(dmg*10)/10,g:inv.heldId()});e.hurt=.25;sfx.mob(e.kind,true,e.pos);return;}
 e.hurt=0;hurtMob(e,dmg);if(e.kind==='hezmas'||e.kind==='juggernaut'){e.knockX*=.05;e.knockZ*=.05;e.vel.y=Math.min(e.vel.y,0);}
}
// Friendly fire with guns: a gun does PVP_GUN of its mob damage to a player (a rifle round is about
// 4.4, ×1.5 on someone with no armour, a sniper body shot 28). The shooter finds the hit; the host checks
// the setting, the gun the shooter was last seen holding, range and fire rate before passing it on.
const PVP_GUN=.4,_pvRay=new THREE.Ray(),_pvBox=new THREE.Box3(),_pvHit=new THREE.Vector3();
function avatarsOnRay(o,d,maxT){const out=[];_pvRay.set(o,d);
 for(const a of net.avatars.values()){if((a.flags&8)||!a.model.g.visible)continue;const p=a.model.g.position;
  _pvBox.min.set(p.x-.34,p.y,p.z-.34);_pvBox.max.set(p.x+.34,p.y+1.85,p.z+.34);
  if(_pvRay.intersectBox(_pvBox,_pvHit)){const t=_pvHit.distanceTo(o);if(t<=maxT)out.push({a,t,hy:(_pvHit.y-p.y)/1.85,hp:_pvHit.clone()});}}
 return out.sort((x,y)=>x.t-y.t);}
function gunHitPlayer(a,dmg){const n=Math.round(Math.min(40,dmg)*10)/10;if(!(n>0))return;
 if(net.role==='host'){const peer=netJoined().find(p=>p.name===a.name);if(peer)netSendPeer(peer,{t:'hurt',a:n,c:'gunfire',x:player.pos.x,z:player.pos.z});}
 else netSend({t:'pg',n:a.name,a:n,g:inv.heldId()});}
function fireGun(G,st){
 const creative=player.mode==='creative';
 if(!creative){setMag(st,magOf(st)-1);wearHeld(G.wear);}
 const dir=camera.getWorldDirection(_bD).clone(),eye=camera.position.clone(),mz=muzzleWorld(new THREE.Vector3());
 const moving=Math.hypot(player.vel.x,player.vel.z)>1.5,air=!player.onGround&&!player.flying;
 const cone=lerp(G.spread,G.ads,gunState.ads)*(1+gunState.bloom)*(moving?1.5:1)*(air?2.2:1)*(player.sneaking?.7:1);
 gunState.bloom=Math.min(3,gunState.bloom+(G.auto?.22:.5));
 gunState.kick=Math.min(1.6,gunState.kick+G.kick*.6);gunState.flash=.06;gunState.shotN++;
 const up=G.recoil*(1-.45*gunState.ads)*(.85+Math.random()*.3);player.pitch=clamp(player.pitch+up,-Math.PI/2+.001,Math.PI/2-.001);player.yaw+=(Math.random()-.5)*G.recoil*.55;gunState.debt+=up*.62;
 boomFx.trauma=Math.min(1.2,boomFx.trauma+G.kick*.05);
 const am=st.en?.am||G.ammo[0],du=am===B.du_rounds;
 gunSound(G.key==='sniper'?'sniper':G.key,mz.x,mz.y,mz.z);
 muzzleFx(mz,dir,G.key==='minigun'?.6:G.key==='pistol'||G.key==='smg'?.55:1,true);
 if(!G.beam&&!G.projectile)ejectShell(G.key==='shotgun'?'shell':'brass');
 if(G.pump)gunState.pump=.55;if(G.bolt)gunState.bolt=.8;
 netFx({k:'shot',g:G.key,p:[r2(mz.x),r2(mz.y),r2(mz.z)],d:[+dir.x.toFixed(3),+dir.y.toFixed(3),+dir.z.toFixed(3)]});
 if(G.projectile==='rocket'){spawnRocket(mz,dir,'player');return;}
 const hits=new Map();let anyHit=false,headHit=false;
 const pvp=net.role&&(net.role==='host'?world.mp?.pvp:net.pvp)&&net.avatars.size&&player.mode!=='spectator',phits=new Map();
 for(let n=0;n<G.pellets;n++){
  const d=spreadDir(dir,cone,new THREE.Vector3()),r=bulletRay(eye.x,eye.y,eye.z,d.x,d.y,d.z,G.range,true);
  let end=r.t,pierce=G.beam?G.pierce:du?4:0;
  for(const h of mobsOnRay(eye,d,r.t,riding)){
   const w=weakSpot(h.e,h),mult=w===null?G.head:w;if(mult>1.2)headHit=true;
   const fall=h.t<G.falloff[0]?1:h.t>G.falloff[1]?G.falloff[2]:lerp(1,G.falloff[2],(h.t-G.falloff[0])/(G.falloff[1]-G.falloff[0]));
   const dmg=G.dmg*fall*mult*(du?1.25:1);hits.set(h.e,(hits.get(h.e)||0)+dmg);anyHit=true;fleshFx(h.hp,d,h.e);
   if(pierce--<=0){end=h.t;break;}}
  if(pvp&&pierce>=0)for(const h of avatarsOnRay(eye,d,end)){
   const mult=h.hy>.8?G.head:1;if(mult>1.2)headHit=true;
   const fall=h.t<G.falloff[0]?1:h.t>G.falloff[1]?G.falloff[2]:lerp(1,G.falloff[2],(h.t-G.falloff[0])/(G.falloff[1]-G.falloff[0]));
   phits.set(h.a,(phits.get(h.a)||0)+G.dmg*fall*mult*(du?1.25:1)*PVP_GUN);anyHit=true;
   for(let k=0;k<3;k++)emitParticle(h.hp.x,h.hp.y,h.hp.z,(Math.random()-.5)*2+d.x*2,Math.random()*1.5,(Math.random()-.5)*2+d.z*2,TEX.redstone_ore);
   if(pierce--<=0){end=h.t;break;}}
  if(r.glass)for(const [gx,gy,gz,gid] of r.glass){if(Math.hypot(gx+.5-eye.x,gy+.5-eye.y,gz+.5-eye.z)>end+.5)break;shatterGlass(gx,gy,gz,gid);}
  const ep=eye.clone().addScaledVector(d,end);
  if(G.beam)beamFx(mz,ep);else if(n%(G.pellets>1?3:1)===0)spawnTracer(mz,ep,G.key==='minigun'?.05:.035,0);
  if(end===r.t&&r.id>0)impactFx(ep,r,G.key==='shotgun'&&n%3?.5:1);
 }
 for(const [e,dmg] of hits)gunHitMob(e,dmg);
 for(const [a,dmg] of phits)gunHitPlayer(a,dmg);
 if(anyHit){gunState.hit=.22;gunState.head=headHit;sfxAtomic(headHit?'head':'hit');}
}
function shatterGlass(x,y,z,id){if(world.getBlock(x,y,z)!==id)return;spawnBreakParticles(x,y,z,id);world.setBlock(x,y,z,0);sfxAtomic('glass',x+.5,y+.5,z+.5);for(let k=0;k<6;k++)emitParticle(x+Math.random(),y+Math.random(),z+Math.random(),(Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4,particleTile(id));}
function updateGuns(dt){
 const st=inv.held(),G=GUNS[st?.id],id=st?.id||0,live=gameState==='playing';
 if(id!==gunState.id){gunState.id=id;gunState.reload=0;gunState.ads=0;gunState.spin=0;gunState.charge=0;gunState.cool=Math.max(gunState.cool,.25);gunState.trigger=gunState.edge=false;gunState.cook=-1;if(G&&!st.en)setMag(st,0);}
 tickGrenadeHold(dt,live);
 if(!G){spinLevel(0);updateGunHud(null);return;}
 if(touchUI?.on&&live){if(mouse.left&&!gunState.trigger)gunState.edgeT=.15;gunState.trigger=mouse.left;}
 gunState.edgeT=Math.max(0,(gunState.edgeT||0)-dt);if(gunState.edge){gunState.edgeT=.15;gunState.edge=false;}
 if(!live){gunState.trigger=false;gunState.aim=false;}
 const wantAds=gunState.aim&&live&&gunState.reload<=0&&!player.sprinting?1:0;gunState.ads+=(wantAds-gunState.ads)*Math.min(1,dt*(G.scope?10:13));if(gunState.ads>.3)player.sprinting=false;
 if(gunState.reload>0){gunState.reload-=dt;if(gunState.reload<=0){gunState.reload=0;finishReload();}}
 if(G.spinUp){const spinning=live&&(gunState.trigger||gunState.aim)&&(magOf(st)>0||player.mode==='creative');gunState.spin=clamp(gunState.spin+(spinning?dt/G.spinUp:-dt/1.4),0,1);spinLevel(gunState.spin);}
 gunState.cool-=dt;gunState.pump=Math.max(0,gunState.pump-dt);gunState.bolt=Math.max(0,gunState.bolt-dt);gunState.flash=Math.max(0,gunState.flash-dt);gunState.hit=Math.max(0,gunState.hit-dt);
 gunState.bloom=Math.max(0,gunState.bloom-dt*(G.auto?2.2:3.2));gunState.kick*=Math.exp(-dt*11);
 if(gunState.debt>0){const r=Math.min(gunState.debt,gunState.debt*dt*7+dt*.02);gunState.debt-=r;player.pitch=clamp(player.pitch-r,-Math.PI/2+.001,Math.PI/2-.001);}
 const ready=live&&gunState.cool<=0&&gunState.pump<=.05&&gunState.bolt<=.05&&(!G.spinUp||gunState.spin>=1);
 if(G.charge){if(live&&gunState.trigger&&(magOf(st)>0||player.mode==='creative')&&gunState.reload<=0){if(gunState.charge===0)sfxAtomic('charge');gunState.charge+=dt;if(gunState.charge>=G.charge&&ready){gunState.charge=0;gunState.cool=60/G.rpm;fireGun(G,st);}}else gunState.charge=0;}
 else if((G.auto?gunState.trigger:gunState.edgeT>0)&&ready){gunState.edgeT=0;
  if(gunState.reload>0&&G.perShell&&magOf(st)>0){gunState.reload=0;}
  if(gunState.reload<=0){if(magOf(st)>0||player.mode==='creative'){gunState.cool=60/G.rpm;fireGun(G,st);}
   else{gunState.cool=.3;sfxAtomic('dry');if(ammoFor(G,st))startReload();}}}
 if(gunState.reload<=0&&magOf(st)===0&&player.mode!=='creative'&&live&&!gunState.trigger&&gunState.cool<-.4&&ammoFor(G,st)&&!G.perShell)startReload();
 updateGunHud(G,st);
}
// input: guns take the mouse before the block/mob handlers see it
document.addEventListener('mousedown',e=>{
 if(gameState!=='playing'||!(locked||noLock))return;
 if(inv.heldId()===B.frag_grenade&&(e.button===0||e.button===2)){e.stopImmediatePropagation();e.preventDefault();grenadePull();return;}
 const G=GUNS[inv.heldId()];if(!G)return;
 if(e.button===2&&target&&!player.sneaking){const b=BLOCKS[target.id];if(b.container||target.id===B.crafting_table||target.id===B.armory_workbench||target.id===B.atomic_bomb||['door','door_open','gate','gate_open','trapdoor','trapdoor_open','lever','button','bed','sign'].includes(b.model))return;}
 if(e.button===0){gunState.trigger=true;gunState.edge=true;}else if(e.button===2)gunState.aim=true;else return;
 e.stopImmediatePropagation();e.preventDefault();
},true);
addEventListener('mouseup',e=>{if(e.button===0)gunState.trigger=false;if(e.button===2)gunState.aim=false;if(gunState.cook>=0&&(e.button===0||e.button===2))grenadeThrow();});
document.addEventListener('keydown',e=>{if(gameState!=='playing'||e.target?.tagName==='INPUT')return;if(e.code==='KeyR'&&GUNS[inv.heldId()]&&!e.repeat){startReload(true);}});
{const _sf=spyglassFactor;spyglassFactor=function(){const G=GUNS[inv.heldId()];const f=_sf();return G?f*lerp(1,G.adsFov,gunState.ads):f;};}
// aiming slows the mouse in step with the zoom, so a scope stays steady
document.addEventListener('mousemove',e=>{const G=GUNS[inv.heldId()];if(!G||!(locked||noLock)||gameState!=='playing')return;gunState.swayX+=e.movementX*.0009;gunState.swayY+=e.movementY*.0009;
 const f=lerp(1,Math.max(.22,G.adsFov),gunState.ads),s=.0022*CONFIG.sensitivity*(1-f);if(s>0){player.yaw+=e.movementX*s;player.pitch=clamp(player.pitch+e.movementY*s,-Math.PI/2+.001,Math.PI/2-.001);}});

/* ---- effects: tracers and beams, bullet holes, brass, muzzle flashes, impacts ---- */
const FX={tr:[],max:320,dec:[],decMax:180,shells:[],shellMax:60};
const TR_VERT=`attribute vec3 iA,iB; attribute vec4 iP; varying vec2 vUv; varying vec4 vP;
 void main(){ float t=position.x+0.5; vec3 p=mix(iA,iB,t); vec3 d=iB-iA; float L=length(d); d=L>1e-4?d/L:vec3(0.0,1.0,0.0);
  vec3 toC=normalize(cameraPosition-p); vec3 s=normalize(cross(d,toC)+vec3(1e-5)); p+=s*position.y*iP.x; vUv=vec2(t,position.y*2.0); vP=iP;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`;
const TR_FRAG=`uniform float uHdr,uExposure; varying vec2 vUv; varying vec4 vP;
 void main(){ float e=1.0-abs(vUv.y); float core=pow(e,4.0), glow=pow(e,1.5)*0.35; float tail=smoothstep(0.0,0.6,vUv.x)*smoothstep(1.0,0.96,vUv.x);
  vec3 c=vP.z<0.5?vec3(1.0,0.78,0.42):vP.z<1.5?vec3(1.0,0.12,0.06):vP.z<2.5?vec3(0.35,0.75,1.0):vec3(0.55,1.0,0.35);
  vec3 E=(c*core*2.2+c*glow+vec3(core*core)*1.4)*tail*vP.y; E*=uHdr>0.5?14.0:1.2;
  vec3 o=uHdr>0.5?pow(max(E*pow(uExposure,0.4),0.0),vec3(1.0/2.2)):E; gl_FragColor=vec4(o,0.0); }`;
function fxInit(){
 if(FX.mesh)return;const base=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);g.instanceCount=0;
 const M=FX.max;FX.aA=new THREE.InstancedBufferAttribute(new Float32Array(M*3),3);FX.aB=new THREE.InstancedBufferAttribute(new Float32Array(M*3),3);FX.aP=new THREE.InstancedBufferAttribute(new Float32Array(M*4),4);
 for(const a of [FX.aA,FX.aB,FX.aP])a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',FX.aA);g.setAttribute('iB',FX.aB);g.setAttribute('iP',FX.aP);
 FX.U={uHdr:{value:0},uExposure:U.uExposure};
 FX.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:FX.U,vertexShader:TR_VERT,fragmentShader:TR_FRAG,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,side:THREE.DoubleSide}));
 FX.mesh.frustumCulled=false;FX.mesh.renderOrder=5;scene.add(FX.mesh);
 // bullet holes and scorch marks
 const hole=pxCanvas(32,32,c=>{const im=c.createImageData(32,32),D=im.data,R=mulberry32(77);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const d=Math.hypot(x-15.5,y-15.5),o=(y*32+x)*4,n=R();let a=0,v=0;if(d<3.2){a=255;v=8;}else if(d<6+n*2.5){a=200*(1-(d-3)/6);v=30+n*30;}if(d<12&&n>.93){a=150;v=20;}D[o]=D[o+1]=D[o+2]=v;D[o+3]=a;}c.putImageData(im,0,0);});
 const scorch=pxCanvas(32,32,c=>{const im=c.createImageData(32,32),D=im.data,R=mulberry32(91);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const d=Math.hypot(x-15.5,y-15.5)/15.5,o=(y*32+x)*4,n=R();const a=d>1?0:Math.pow(1-d,.7)*235*(n>.15?1:.4);D[o]=D[o+1]=12+n*14;D[o+2]=10+n*10;D[o+3]=a;}c.putImageData(im,0,0);});
 const mk=(cv,max)=>{const t=new THREE.CanvasTexture(cv);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,color:0xffffff}),max);
  m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(max*3).fill(1),3);m.count=0;m.frustumCulled=false;m.renderOrder=1;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);return m;};
 FX.holeMesh=mk(hole,FX.decMax);FX.scorchMesh=mk(scorch,48);FX.scorch=[];
 FX.shellMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.035,.035,.1),new THREE.MeshBasicMaterial({color:0xffffff}),FX.shellMax);FX.shellMesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(FX.shellMax*3).fill(1),3);FX.shellMesh.count=0;FX.shellMesh.frustumCulled=false;scene.add(FX.shellMesh);
 // first-person muzzle flash star
 FX.flashTex=new THREE.CanvasTexture(pxCanvas(64,64,c=>{const im=c.createImageData(64,64),D=im.data;for(let y=0;y<64;y++)for(let x=0;x<64;x++){const dx=x-31.5,dy=y-31.5,d=Math.hypot(dx,dy)/32,a=Math.atan2(dy,dx),ray=Math.pow(Math.abs(Math.cos(a*3)),18)*.8+Math.pow(Math.abs(Math.cos(a*5+.4)),30)*.5;
  const v=Math.max(0,Math.exp(-d*d*28)*1.4+ray*Math.max(0,1-d*1.15)),o=(y*64+x)*4;D[o]=255;D[o+1]=clamp(150+v*120,0,255);D[o+2]=clamp(60+v*190,0,255);D[o+3]=clamp(v*255,0,255);}c.putImageData(im,0,0);}));
}
function spawnTracer(a,b,w,color,speed=380,len=7,life=0){fxInit();if(FX.tr.length>=FX.max)FX.tr.shift();const d=b.clone().sub(a),L=d.length();FX.tr.push({a:a.clone(),b:b.clone(),dir:d.divideScalar(L||1),L,head:0,w,color,speed,len,age:0,life:life||(L/speed+.05),beam:false});}
function beamFx(a,b,color=2){fxInit();if(FX.tr.length>=FX.max-2)FX.tr.splice(0,2);const d=b.clone().sub(a),L=d.length();
 FX.tr.push({a:a.clone(),b:b.clone(),dir:d.divideScalar(L||1),L,w:.22,color,age:0,life:.45,beam:true},{a:a.clone(),b:b.clone(),dir:d.clone(),L,w:.06,color,age:0,life:.3,beam:true});
 for(let k=0;k<Math.min(40,L*1.2);k++){const t=Math.random()*L;boomInit();boomPart({x:a.x+d.x*t,y:a.y+d.y*t,z:a.z+d.z*t,vx:(Math.random()-.5)*1.5,vy:Math.random()*1.2,vz:(Math.random()-.5)*1.5,kind:color===2?5:6,size:.05+Math.random()*.08,life:.4+Math.random()*.8,drag:1.5});}
 boomFx.flashes.push({x:b.x,y:b.y,z:b.z,age:.2,s:.05});}
function laserFx(a,b){fxInit();if(FX.tr.length>=FX.max)FX.tr.shift();const d=b.clone().sub(a),L=d.length();FX.tr.push({a:a.clone(),b:b.clone(),dir:d.divideScalar(L||1),L,w:.025,color:1,age:0,life:.06,beam:true,laser:true});}
function addDecal(mesh,list,max,p,n,size,life){fxInit();if(list.length>=max)list.shift();list.push({p:p.clone(),n:n.clone(),size,age:0,life,light:lightAt(p.x+n.x*.5,p.y+n.y*.5,p.z+n.z*.5),rot:Math.random()*6.28,cell:[Math.floor(p.x-n.x*.1),Math.floor(p.y-n.y*.1),Math.floor(p.z-n.z*.1)]});FX.decDirty=true;}
function impactFx(p,r,k=1){
 const n=new THREE.Vector3(r.nx,r.ny,r.nz),tile=particleTile(r.id),soft=['grass','gravel','sand','snow','cloth'].includes(BLOCKS[r.id]?.sound);
 addDecal(FX.holeMesh,FX.dec,FX.decMax,p.clone().addScaledVector(n,.004),n,.11+Math.random()*.05,40);
 boomInit();for(let i=0;i<(soft?1:4)*k;i++)boomPart({x:p.x,y:p.y,z:p.z,vx:n.x*4+(Math.random()-.5)*5,vy:n.y*4+Math.random()*4,vz:n.z*4+(Math.random()-.5)*5,kind:2,heat:.95,cool:3,size:.035,life:.18+Math.random()*.25,grav:16});
 boomPart({x:p.x+n.x*.1,y:p.y+n.y*.1,z:p.z+n.z*.1,vx:n.x*1.2,vy:n.y*1.2+.4,vz:n.z*1.2,kind:1,size:.12,grow:.6*k,growK:3,life:.7+Math.random()*.5,drag:3,op:.55,tint:BLOCKS[r.id]?.sound==='snow'?1:0});
 for(let i=0;i<3*k;i++)emitParticle(p.x+n.x*.05,p.y+n.y*.05,p.z+n.z*.05,n.x*2+(Math.random()-.5)*3,n.y*2+Math.random()*3,n.z*2+(Math.random()-.5)*3,tile);
 if(Math.random()<.5*k)sfxAtomic('impact',p.x,p.y,p.z,.8);
}
function fleshFx(p,d,e){boomInit();const red=!['sentry','drone','juggernaut','hezmas'].includes(e.kind);
 for(let i=0;i<5;i++)boomPart({x:p.x,y:p.y,z:p.z,vx:d.x*2+(Math.random()-.5)*3,vy:Math.random()*3,vz:d.z*2+(Math.random()-.5)*3,kind:red?1:2,heat:red?0:.9,cool:3,size:red?.08:.04,grow:red?.25:0,life:.35+Math.random()*.3,grav:red?6:14,op:.6,tint:0});
 if(!red)sfxAtomic('impact',p.x,p.y,p.z,.9);}
function muzzleFx(p,d,k=1,local=false){boomInit();if(!local||cameraMode>0)boomPart({x:p.x+d.x*.15,y:p.y+d.y*.15,z:p.z+d.z*.15,kind:3,size:.9*k,life:.05,op:.8});
 for(let i=0;i<3;i++)boomPart({x:p.x+d.x*.3,y:p.y+d.y*.3,z:p.z+d.z*.3,vx:d.x*(2+i*2)+(Math.random()-.5),vy:d.y*(2+i*2)+.4,vz:d.z*(2+i*2)+(Math.random()-.5),kind:0,heat:.05,cool:5,size:.1*k,grow:.5*k,growK:2,life:.8+Math.random()*.6,drag:2.5,rise:.4,op:.28});
 boomFx.flashes.push({x:p.x,y:p.y,z:p.z,age:.15,s:.12*k});}
function ejectShell(kind){fxInit();if(FX.shells.length>=FX.shellMax)FX.shells.shift();camera.getWorldDirection(_gf);_gr.setFromMatrixColumn(camera.matrixWorld,0);_gu.setFromMatrixColumn(camera.matrixWorld,1);
 const p=muzzleWorld(new THREE.Vector3()).addScaledVector(_gf,-.45).addScaledVector(_gr,.06);
 FX.shells.push({p,v:new THREE.Vector3().addScaledVector(_gr,2.6+Math.random()).addScaledVector(_gu,2.2+Math.random()).addScaledVector(_gf,-.4).add(player.vel),rx:Math.random()*6,ry:Math.random()*6,spin:12+Math.random()*10,age:0,col:kind==='shell'?[.75,.12,.1]:[.86,.68,.28],bounced:0});}
const _fxM=new THREE.Matrix4(),_fxQ=new THREE.Quaternion(),_fxE=new THREE.Euler(),_fxS=new THREE.Vector3(),_fxV=new THREE.Vector3(),_fxC=new THREE.Color(),_fxZ=new THREE.Vector3(0,0,1);
function updateFx(dt){
 if(!FX.mesh)return;
 FX.U.uHdr.value=shadersOn()?1:0;
 // tracers fly from the muzzle, beams and lasers flare in place
 let n=0;const A=FX.aA.array,Bb=FX.aB.array,P=FX.aP.array,keep=[];
 for(const t of FX.tr){t.age+=dt;if(t.age>t.life)continue;keep.push(t);
  let a,b,alpha=1;if(t.beam){a=t.a;b=t.b;alpha=t.laser?1:Math.pow(1-t.age/t.life,1.6);}
  else{t.head=Math.min(t.L,t.age*t.speed);const tail=Math.max(0,t.head-t.len);a=_fxV.copy(t.a).addScaledVector(t.dir,tail);b=_fxS.copy(t.a).addScaledVector(t.dir,t.head);if(t.head>=t.L)alpha=Math.max(0,1-(t.age-t.L/t.speed)/.05);}
  A[n*3]=a.x;A[n*3+1]=a.y;A[n*3+2]=a.z;Bb[n*3]=b.x;Bb[n*3+1]=b.y;Bb[n*3+2]=b.z;P[n*4]=t.w;P[n*4+1]=alpha;P[n*4+2]=t.color;P[n*4+3]=0;n++;}
 FX.tr=keep;FX.mesh.geometry.instanceCount=n;FX.mesh.visible=n>0;FX.aA.needsUpdate=FX.aB.needsUpdate=FX.aP.needsUpdate=true;
 // decals: fade out, vanish with their block
 FX.decT=(FX.decT||0)-dt;const check=FX.decT<=0;if(check)FX.decT=.5;
 for(const [mesh,list] of [[FX.holeMesh,FX.dec],[FX.scorchMesh,FX.scorch]]){let w=0,dirty=FX.decDirty||check;
  for(const d of list){d.age+=dt;if(d.age>d.life)continue;if(check){const id=world.getBlock(d.cell[0],d.cell[1],d.cell[2]);if(id===0){dirty=true;continue;}}list[w++]=d;}
  if(list.length!==w)dirty=true;list.length=w;
  if(dirty){for(let i=0;i<w;i++){const d=list[i];_fxQ.setFromUnitVectors(_fxZ,d.n);_fxE.set(0,0,d.rot);_fxQ.multiply(new THREE.Quaternion().setFromEuler(_fxE));_fxS.setScalar(d.size);_fxM.compose(d.p,_fxQ,_fxS);mesh.setMatrixAt(i,_fxM);
    const f=Math.min(1,(d.life-d.age)/4)*Math.max(.25,d.light);mesh.setColorAt(i,_fxC.setRGB(f,f,f));}
   mesh.count=w;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}}
 FX.decDirty=false;
 // brass: tumble, bounce, tinkle
 let s=0;for(const sh of FX.shells){sh.age+=dt;if(sh.age>5)continue;sh.v.y-=22*dt;const nx=sh.p.x+sh.v.x*dt,ny=sh.p.y+sh.v.y*dt,nz=sh.p.z+sh.v.z*dt;
  const id=world.getBlock(Math.floor(nx),Math.floor(ny),Math.floor(nz));
  if(id>0&&BLOCKS[id].solid&&!BLOCKS[id].liquid){if(sh.bounced<3&&Math.abs(sh.v.y)>1.5)sfxAtomic('tink',sh.p.x,sh.p.y,sh.p.z,.7);sh.bounced++;sh.v.y=Math.abs(sh.v.y)*.3;sh.v.x*=.45;sh.v.z*=.45;sh.spin*=.5;if(sh.bounced>4){sh.v.set(0,0,0);sh.spin=0;}}
  else sh.p.set(nx,ny,nz);
  sh.rx+=sh.spin*dt;sh.ry+=sh.spin*.7*dt;_fxE.set(sh.rx,sh.ry,0);_fxQ.setFromEuler(_fxE);_fxS.setScalar(1);_fxM.compose(sh.p,_fxQ,_fxS);FX.shellMesh.setMatrixAt(s,_fxM);
  const L=sh.lt??(sh.lt=lightAt(sh.p.x,sh.p.y,sh.p.z));FX.shellMesh.setColorAt(s,_fxC.setRGB(sh.col[0]*L,sh.col[1]*L,sh.col[2]*L));FX.shells[s++]=sh;}
 FX.shells.length=s;FX.shellMesh.count=s;FX.shellMesh.instanceMatrix.needsUpdate=true;if(FX.shellMesh.instanceColor)FX.shellMesh.instanceColor.needsUpdate=true;
}

/* ---- first-person gun models (skinned boxes, 1 unit = 1 pixel) ---- */
const GUN_SCALE=.042;
const sk=SKIN_COL,armPart=(id,pv,rot,len=14)=>({id,pivot:pv,rot,box:[-2.3,-2.3,-.5,4.6,4.6,len+10],c:sk.skin,n:8,f:{right:(P,w,h)=>rectP(P,0,0,w-7,h,sk.shirt),left:(P,w,h)=>rectP(P,7,0,w,h,sk.shirt),front:(P,w,h)=>rectP(P,0,0,w,h,sk.shirt),top:(P,w,h)=>rectP(P,0,7,w,h,sk.shirt),bottom:(P,w,h)=>rectP(P,0,0,w,h-7,sk.shirt)}});
const vents=(col)=>(P,w,h)=>{for(let x=1;x<w-1;x+=2)rectP(P,x,1,1,Math.max(1,h-2),col);};
// a red-dot sight: a dark housing, a tinted lens and a glowing reticle at the sight line
const redDot=(z,y)=>[{id:'rdBase',box:[-1.2,y,z-1.5,2.4,.8,4.5],c:[30,30,34]},
 {id:'rdT',box:[-1.7,y+3.6,z,3.4,.6,3],c:[34,36,40]},{id:'rdL',box:[-1.7,y+.8,z,.5,2.8,3],c:[34,36,40]},{id:'rdR',box:[1.2,y+.8,z,.5,2.8,3],c:[34,36,40]},
 {id:'rdLens',box:[-1.2,y+.8,z-.05,2.4,2.8,.1],c:[90,130,150],ownMaterial:()=>new THREE.MeshBasicMaterial({color:0x6aa0c0,transparent:true,opacity:.22,depthWrite:false})},
 {id:'rdDot',box:[-.2,y+2.1,z+.1,.4,.4,.05],c:[255,40,30],ownMaterial:G_RED_DOT}];
let _rdDot=null;function G_RED_DOT(){return _rdDot||(_rdDot=new THREE.MeshBasicMaterial({color:0xff2a1a}));}
const GUN_SPECS={
 pistol:{sight:4.8,muzzle:[0,3.1,-11],parts:[
  {id:'slide',box:[-1,2,-10,2,2.2,10.5],c:ATOM_C.gun,f:{top:(P,w,h)=>{for(let y=h-4;y<h;y++)P(0,y,[30,30,34]);},sides:(P,w,h)=>{for(let x=w-4;x<w;x+=1)if(x%2)rectP(P,x,0,1,h,[34,36,40]);}}},
  {id:'frame',box:[-.9,.6,-9,1.8,1.5,8.6],c:ATOM_C.gunD},{id:'tip',box:[-.55,2.5,-10.6,1.1,1.1,.6],c:[16,16,18]},
  {id:'grip',pivot:[0,.8,-.6],rot:[-.24,0,0],box:[-1,-5.2,-1.5,2,5.6,3],c:[44,40,38],f:{sides:(P,w,h,R)=>{for(let i=0;i<w*h/3;i++)P(R()*w,R()*h,[30,28,26]);}}},
  {id:'guard',box:[-.3,-.6,-3.8,.6,.5,2.8],c:ATOM_C.gunD},{id:'trig',box:[-.25,-.3,-2.4,.5,.9,.4],c:[24,24,26]},
  {id:'fs',box:[-.25,4.2,-9.6,.5,.6,.6],c:[24,24,26]},{id:'rs',box:[-.7,4.2,-.5,1.4,.6,.5],c:[24,24,26]},
  {id:'mag',pivot:[0,-4.6,-.8],box:[-.85,-.9,-1.3,1.7,1,2.6],c:ATOM_C.gun},armPart('arm',[0,-2.5,0],[.62,.18,0])]},
 smg:{sight:5.3,muzzle:[0,1.7,-17.4],parts:[
  {id:'body',box:[-1.4,0,-9,2.8,3,11],c:ATOM_C.gun,f:{sides:vents([36,38,42])}},{id:'bar',box:[-.5,1.2,-13,1,1,4],c:ATOM_C.gunD},{id:'sup',box:[-.85,.85,-17,1.7,1.7,4],c:[28,28,30]},
  {id:'grip',pivot:[0,0,.5],rot:[-.26,0,0],box:[-1,-4.8,-1.2,2,5,2.4],c:[40,38,36]},{id:'mag',pivot:[0,0,-6.2],box:[-.7,-6.2,-.9,1.4,6.2,1.8],c:ATOM_C.gunD},
  {id:'st1',box:[-.4,.5,2,.8,.8,6],c:ATOM_C.gunL},{id:'st2',box:[-.4,-2,7.4,.8,3.3,.8],c:ATOM_C.gunL},
  ...redDot(-5,3),armPart('arm',[0,-2.5,.5],[.62,.18,0]),armPart('arm2',[0,-.4,-11],[.75,-.55,0],16)]},
 rifle:{sight:6.5,muzzle:[0,2.1,-30.6],parts:[
  {id:'rec',box:[-1.4,0,-11,2.8,3.6,13],c:ATOM_C.gun,f:{sides:(P,w,h)=>{rectP(P,3,1,4,1,[36,38,42]);P(w-3,1,[200,40,30]);}}},
  {id:'rail',box:[-.8,3.6,-11,1.6,.6,12],c:ATOM_C.gunD,f:{top:(P,w,h)=>{for(let y=0;y<h;y+=2)rectP(P,0,y,w,1,[60,64,70]);}}},
  {id:'hg',box:[-1.6,.4,-21,3.2,3,10],c:[60,64,70],f:{sides:vents([40,42,46]),bottom:vents([40,42,46])}},
  {id:'bar',box:[-.5,1.6,-28,1,1,7],c:ATOM_C.gunD},{id:'brake',box:[-.8,1.3,-30,1.6,1.6,2],c:[24,24,26],f:{sides:(P,w,h)=>rectP(P,0,0,w,1,[60,60,64])}},
  {id:'fs',box:[-.3,3.4,-20.2,.6,1.8,.6],c:[24,24,26]},...redDot(-6.5,4.2),
  {id:'grip',pivot:[0,0,-1.5],rot:[-.32,0,0],box:[-1,-5.2,-1.2,2,5.4,2.6],c:[38,36,34]},
  {id:'mag',pivot:[0,.2,-6.6],rot:[.16,0,0],box:[-.9,-6.4,-1.4,1.8,6.4,2.8],c:[46,48,52],f:{sides:(P,w,h)=>{for(let y=1;y<h;y+=2)rectP(P,0,y,w,1,[38,40,44]);}}},
  {id:'stock',box:[-1.2,-.6,1.5,2.4,3.4,9],c:[44,46,50]},{id:'butt',box:[-1.3,-1.3,10.5,2.6,4.6,1],c:[26,26,28]},
  {id:'trig',box:[-.25,-.4,-3,.5,.9,.4],c:[24,24,26]},armPart('arm',[0,-2.6,-1.5],[.62,.18,0]),armPart('arm2',[0,-.2,-17],[.72,-.5,0],18)]},
 shotgun:{sight:3.7,muzzle:[0,2.6,-28.8],parts:[
  {id:'rec',box:[-1.4,0,-8,2.8,3.4,9],c:ATOM_C.gun},{id:'bar',box:[-.6,2,-28,1.2,1.2,20],c:ATOM_C.gunD},{id:'rib',box:[-.3,3.2,-27,.6,.3,19],c:[30,30,34]},
  {id:'tube',box:[-.6,.4,-24,1.2,1.2,16],c:ATOM_C.gun},{id:'pump',pivot:[0,0,-17],box:[-1.25,0,-3,2.5,1.9,6],c:ATOM_C.wood,f:{sides:(P,w,h)=>{for(let x=0;x<w;x+=2)rectP(P,x,0,1,h,ATOM_C.woodD);}}},
  {id:'stock',box:[-1.2,-1,1,2.4,3.4,10],c:ATOM_C.wood},{id:'grip',pivot:[0,0,0],rot:[-.3,0,0],box:[-1,-4.4,-.5,2,4.4,2.4],c:ATOM_C.wood},
  {id:'bead',box:[-.25,3.4,-27.4,.5,.5,.5],c:[220,220,210]},{id:'trig',box:[-.25,-.4,-2,.5,.9,.4],c:[24,24,26]},armPart('arm',[0,-2.4,0],[.62,.18,0]),armPart('arm2',[0,-.5,-17],[.75,-.5,0],18)]},
 sniper:{sight:5,muzzle:[0,1.8,-36.6],parts:[
  {id:'rec',box:[-1.3,0,-8,2.6,3,10],c:ATOM_C.gun},{id:'bar',box:[-.5,1.3,-34,1,1,26],c:ATOM_C.gunD},{id:'brake',box:[-.9,1,-36,1.8,1.6,2],c:[24,24,26]},
  {id:'fore',box:[-1.3,-1.4,-17,2.6,2.8,9],c:ATOM_C.wood},{id:'stock',box:[-1.3,-2.6,2,2.6,4.4,10],c:ATOM_C.wood,f:{sides:(P,w,h)=>rectP(P,0,0,w,1,ATOM_C.woodD)}},{id:'cheek',box:[-1.1,1.8,3,2.2,1,6],c:ATOM_C.woodD},
  {id:'tube',box:[-1,4,-10,2,2,11],c:[30,32,36]},{id:'bellF',box:[-1.45,3.55,-12.2,2.9,2.9,2.2],c:[24,26,30],f:{front:(P,w,h)=>{rectP(P,1,1,w-2,h-2,[60,150,230]);P(1,1,[200,240,255]);}}},
  {id:'bellR',box:[-1.3,3.7,1,2.6,2.6,2],c:[24,26,30]},{id:'mnt1',box:[-.6,3,-8,1.2,1,1],c:[40,40,44]},{id:'mnt2',box:[-.6,3,-1,1.2,1,1],c:[40,40,44]},
  {id:'bolt',pivot:[1.3,2,-2.5],box:[0,0,-.4,1.8,.6,.8],c:[150,156,164]},{id:'knob',parent:'bolt',pivot:[1.8,0,0],box:[0,-.4,-.6,1,1.2,1.2],c:[130,136,144]},
  {id:'grip',pivot:[0,-1,0],rot:[-.25,0,0],box:[-1,-4,-.5,2,4,2.4],c:ATOM_C.wood},armPart('arm',[0,-2.6,0],[.62,.18,0]),armPart('arm2',[0,-1.4,-14],[.72,-.5,0],18)]},
 rpg:{sight:6.4,muzzle:[0,2,-22],parts:[
  {id:'tube',box:[-2,0,-16,4,4,30],c:ATOM_C.olive,f:{sides:(P,w,h)=>{for(const x of [3,11,22])rectP(P,x,0,1,h,ATOM_C.oliveD);},top:(P,w,h)=>{rectP(P,0,4,w,1,ATOM_C.hazY);}}},
  {id:'rocket',pivot:[0,2,-16],box:[-1.6,-1.6,-3,3.2,3.2,3],c:[80,92,56]},{id:'r2',parent:'rocket',box:[-1,-1,-5,2,2,2],c:[90,100,64]},{id:'r3',parent:'rocket',box:[-.45,-.45,-6,.9,.9,1],c:[200,40,30]},
  {id:'flare',box:[-2.4,-.4,13.6,4.8,4.8,1.6],c:[40,42,40]},{id:'grip',pivot:[0,0,-2],rot:[-.2,0,0],box:[-1,-5,-1,2,5,2],c:[44,40,38]},{id:'fgrip',box:[-1,-4,-9,2,4,2],c:[44,40,38]},
  {id:'sightB',box:[-.8,4,-8,1.6,2,1.4],c:[34,36,34]},{id:'sightP',box:[-.3,6,-8.4,.6,.8,.6],c:[200,40,30]},armPart('arm',[0,-2.5,-2],[.62,.18,0]),armPart('arm2',[0,-2,-9],[.7,-.45,0],16)]},
 minigun:{sight:4.2,muzzle:[0,1.2,-25],parts:[
  {id:'house',box:[-2.4,-1,-6,4.8,4.4,12],c:ATOM_C.gun,f:{sides:vents([34,36,40])}},
  {id:'barrels',pivot:[0,1.2,-6],box:[-2,-2,-4.4,4,4,1],c:[60,64,70]},
  ...[0,1,2,3,4,5].map(i=>({id:'b'+i,parent:'barrels',pivot:[Math.cos(i*Math.PI/3)*1.35,Math.sin(i*Math.PI/3)*1.35,0],box:[-.4,-.4,-18,.8,.8,18],c:[50,52,58]})),
  {id:'clamp',parent:'barrels',box:[-2,-2,-15,4,4,1],c:[70,74,80]},{id:'ammo',box:[-2,-6,-4,4,4,6],c:ATOM_C.olive,f:{sides:(P,w,h)=>rectP(P,1,1,w-2,1,ATOM_C.hazY)}},
  {id:'h1',box:[-.6,3.4,-4,1.2,2.2,.8],c:[30,30,32]},{id:'h2',box:[-.6,4.8,-4,1.2,.8,6],c:[30,30,32]},{id:'grip',box:[-.8,-3,4,1.6,4,1.6],c:[40,38,36]},
  armPart('arm',[0,-2,5],[.5,.18,0],12),armPart('arm2',[-.5,5,-1],[.4,-.6,0],14)]},
 lance:{sight:4.9,muzzle:[0,1.9,-25.4],parts:[
  {id:'body',box:[-1.8,0,-12,3.6,3.8,16],c:[214,218,226],f:{sides:(P,w,h)=>{rectP(P,2,1,w-4,1,[60,140,230]);rectP(P,0,h-1,w,1,[150,156,166]);}}},
  {id:'core',box:[-.9,1,-22,1.8,1.8,12],c:[160,230,255],ownMaterial:()=>gunGlowMat()},
  ...[-14,-17,-20].map((z,i)=>({id:'coil'+i,box:[-2.2,-.4,z,4.4,4.6,1],c:[110,118,130]})),
  {id:'p1',box:[-1.7,3,-25,.6,.6,6],c:[200,206,214]},{id:'p2',box:[1.1,3,-25,.6,.6,6],c:[200,206,214]},{id:'p3',box:[-1.7,-.6,-25,.6,.6,6],c:[200,206,214]},{id:'p4',box:[1.1,-.6,-25,.6,.6,6],c:[200,206,214]},
  {id:'grip',pivot:[0,0,-.5],rot:[-.25,0,0],box:[-1,-5,-1.2,2,5.2,2.4],c:[50,54,60]},{id:'mag',box:[-1,-.5,4,2,3,4],c:[90,200,255],ownMaterial:()=>gunGlowMat()},
  {id:'sight',box:[-.5,3.8,-6,1,1,3],c:[60,64,72]},armPart('arm',[0,-2.5,-.5],[.62,.18,0]),armPart('arm2',[0,-.2,-12],[.72,-.5,0],16)]},
};
// machined look: every gun part gets lit top edges, shadowed bottoms and a little grain
for(const spec of Object.values(GUN_SPECS))for(const part of spec.parts){if(part.ownMaterial||part.id.startsWith('arm'))continue;const f=part.f||{},base=part.c;part.n=part.n??7;
 const bev=(P,w,h,R,face)=>{if(w>1&&h>1){for(let x=0;x<w;x++){P(x,0,aC(base,face==='bottom'?-10:26));P(x,h-1,aC(base,-22));}for(let y=1;y<h-1;y++){P(0,y,aC(base,10));P(w-1,y,aC(base,-14));}}if(w*h>12)for(let i=0;i<w*h/9;i++)P(R()*w,R()*h,aC(base,R()<.5?-9:8));};
 const wrap=pf=>(P,w,h,R,face)=>{bev(P,w,h,R,face);pf?.(P,w,h,R,face);};
 part.f={front:wrap(f.front||f.sides||f.all),back:wrap(f.back||f.sides||f.all),left:wrap(f.left||f.sides||f.all),right:wrap(f.right||f.sides||f.all),top:wrap(f.top||f.all),bottom:wrap(f.bottom||f.all)};}
let _glowMat=null;function gunGlowMat(){return _glowMat||(_glowMat=new THREE.MeshBasicMaterial({color:0x9fe6ff}));}
const gunModels={};
function gunModel(key){
 if(gunModels[key])return gunModels[key];const spec=GUN_SPECS[key];
 const m=instantiateSkin('gun:'+key,{parts:spec.parts,doubleSide:false});m.inner.scale.setScalar(GUN_SCALE*16);m.spec=spec;
 m.inner.traverse(o=>{if(o.isMesh){o.frustumCulled=false;}});
 fxInit();const fl=new THREE.Group(),fm=new THREE.MeshBasicMaterial({map:FX.flashTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,side:THREE.DoubleSide});
 for(let k=0;k<3;k++){const q=new THREE.Mesh(new THREE.PlaneGeometry(1,1),fm);q.rotation.set(k===0?0:Math.PI/2,k===2?Math.PI/2:0,0);if(k===0)q.scale.set(1.6,1.6,1);else q.scale.set(1,2.6,1);q.position.z=k?-.6:0;q.renderOrder=20;fl.add(q);}
 fl.position.set(spec.muzzle[0]/16,spec.muzzle[1]/16,spec.muzzle[2]/16);fl.scale.setScalar(.3);fl.visible=false;m.inner.add(fl);m.flash=fl;
 return gunModels[key]=m;
}
{const _hm=heldMeshFor;heldMeshFor=function(id){const G=GUNS[id];if(G){if(held.cache.has(id))return held.cache.get(id);const o={mesh:gunModel(G.key).g,kind:'gun'};held.cache.set(id,o);return o;}return _hm(id);};}
const _gq=new THREE.Quaternion();
{const _rh=renderHeld;renderHeld=function(){
 if(held.kind!=='gun')return _rh();
 if(cameraMode>0||!held.mesh||$('hud').style.opacity==='0')return;
 const G=GUNS[inv.heldId()];if(!G)return;const m=gunModel(G.key),n=m.nodes,a=gunState.ads,sp=m.spec;
 const hv=Math.hypot(player.vel.x,player.vel.z),bobA=(CONFIG.bob&&player.onGround)?Math.min(hv/5.6,1)*(1-a*.8):0,bx=Math.sin(player.bob)*.03*bobA,by=-Math.abs(Math.cos(player.bob))*.025*bobA;
 gunState.swayX*=Math.exp(-.016*9);gunState.swayY*=Math.exp(-.016*9);const swx=clamp(gunState.swayX,-.12,.12)*(1-a*.7),swy=clamp(gunState.swayY,-.12,.12)*(1-a*.7);
 const eq=(1-held.equip)*.5,sprint=player.sprinting&&player.onGround&&gunState.reload<=0?1:0;held.spr=(held.spr||0)+(sprint-(held.spr||0))*.15;const s=held.spr;
 const rl=gunState.reloadMax?Math.sin(Math.min(1,1-gunState.reload/gunState.reloadMax)*Math.PI):0,k=gunState.kick;
 const hipY=-.27-(G.key==='rpg'?.03:0),adsY=-sp.sight*GUN_SCALE,adsZ=G.key==='sniper'?-.3:G.key==='pistol'?-.4:-.36;
 m.g.position.set(lerp(.27,0,a)+bx-swx*.4-s*.08,lerp(hipY,adsY,a)+by+swy*.4-eq-rl*.1-s*.05,lerp(-.5,adsZ,a)+k*.06*(1-a*.3));
 m.g.rotation.set(k*.09*(1-a*.5)+swy*.6-rl*.35-s*.35+lerp(.04,0,a),-swx*.6+lerp(.11,0,a)+s*.65,rl*.6+s*.2+lerp(-.1,0,a)+(gunState.reload>0?0:-swx*.3),'YXZ');
 if(n.mag){n.mag.position.y=(n.mag.userData.y0??(n.mag.userData.y0=n.mag.position.y))-Math.max(0,Math.sin(rl*Math.PI))*.0;n.mag.visible=!(gunState.reloadMax&&gunState.reload>0&&gunState.reload<gunState.reloadMax*.65&&gunState.reload>gunState.reloadMax*.35&&!G.perShell);}
 if(n.slide)n.slide.position.z=gunState.flash>0?1.4/16:0;
 if(n.pump)n.pump.position.z=(-17+(gunState.pump>0?Math.sin((1-gunState.pump/.55)*Math.PI)*3.5:0))/16;
 if(n.bolt){const b=gunState.bolt>0?Math.sin((1-gunState.bolt/.8)*Math.PI):0;n.bolt.position.z=(-2.5+b*4)/16;n.bolt.rotation.z=b>0?-Math.min(1,b*3)*1.2:0;}
 if(n.barrels)n.barrels.rotation.z+=gunState.spin*.9;
 if(n.rocket)n.rocket.visible=magOf(inv.held())>0;
 if(n.core){const c=gunGlowMat().color;const f=.6+gunState.charge/(G.charge||1)*1.6+gunState.flash*20;c.setRGB(.55*f,.86*f,1*f);}
 m.flash.visible=gunState.flash>.02;if(m.flash.visible){m.flash.rotation.z=Math.random()*6.28;const f=.8+Math.random()*.5;m.flash.scale.setScalar((G.key==='pistol'||G.key==='smg'?.22:G.key==='minigun'?.28:.34)*f/(GUN_SCALE*16));}
 const scoped=G.scope&&a>.86;m.g.visible=!scoped;
 const L=held.light*(1+(gunState.flash>0?1.4:0));m.mat.color.setRGB(L,L,L);
 renderer.autoClear=false;renderer.clearDepth();renderer.render(held.scene,held.cam);renderer.autoClear=true;
};}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);updateGuns(dt);updateFx(dt);updateRockets(dt);updateGrenades(dt);};}


/* ---- third-person shooter view: over the shoulder, the character holding the real gun ---- */
const tps={gun:null,key:'',dist:3.2,side:.8};
function tpsGunFor(key){
 if(tps.key===key&&tps.gun)return tps.gun;if(tps.gun)avatar.group.remove(tps.gun);
 const spec=GUN_SPECS[key],m=instantiateSkin('tpsgun:'+key,{parts:spec.parts.filter(p=>p.id!=='arm'&&p.id!=='arm2')});m.inner.scale.setScalar(.6);
 tps.gun=m.g;tps.gunModel=m;tps.key=key;avatar.group.add(m.g);return m.g;}
{const _tp=updateThirdPerson;updateThirdPerson=function(dt){
 _tp(dt);const G=GUNS[inv.heldId()];
 if(!G||cameraMode===0||!avatar.group.visible||riding){if(tps.gun)tps.gun.visible=false;if(avatar.hand)avatar.hand.visible=true;return;}
 const p=player,m=avatar.model,n=m.nodes,pitch=p.pitch,a=gunState.ads,rl=gunState.reloadMax&&gunState.reload>0?Math.sin((1-gunState.reload/gunState.reloadMax)*Math.PI):0;
 // both arms up on the gun, which follows your aim
 avatar.hand.visible=false;const gun=tpsGunFor(G.key);gun.visible=true;
 const kick=gunState.kick*.08,big=G.key==='minigun'||G.key==='rpg';
 gun.position.set(-.3,1.26-(big?.12:0)-rl*.12,.32-kick);gun.rotation.set(pitch-rl*.5,Math.PI,rl*.4,'YXZ');
 if(n.armR){n.armR.rotation.set(-Math.PI/2-pitch*.95+kick,-.15,0);n.armL.rotation.set(-Math.PI/2-pitch*.95+.12+kick,.62,0);}
 if(n.head)n.head.rotation.x=-pitch*.9;
 if(tps.gunModel){const L=held.light||1;tps.gunModel.mat.color.setRGB(L,L,L);const gn=tps.gunModel.nodes;if(gn.barrels)gn.barrels.rotation.z+=gunState.spin*.9;if(gn.rocket)gn.rocket.visible=magOf(inv.held())>0;}
 if(cameraMode!==1)return;
 // the camera: behind and right of the head, closer when aiming, kept out of walls
 const fx=-Math.sin(p.yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(p.yaw)*Math.cos(pitch),rx=Math.cos(p.yaw),rz=-Math.sin(p.yaw);
 tps.dist+=(lerp(3.1,1.55,a)-tps.dist)*Math.min(1,dt*10);tps.side+=(lerp(.85,.62,a)-tps.side)*Math.min(1,dt*10);
 const ex=p.pos.x,ey=p.pos.y+p.eye+.12,ez=p.pos.z;
 let side=tps.side;for(let d=.1;d<=tps.side;d+=.1)if(isSolidAt(Math.floor(ex+rx*d),Math.floor(ey),Math.floor(ez+rz*d))){side=Math.max(0,d-.25);break;}
 const sx=ex+rx*side,sz=ez+rz*side;let dist=tps.dist;
 for(let d=.2;d<=tps.dist;d+=.1)if(isSolidAt(Math.floor(sx-fx*d),Math.floor(ey-fy*d),Math.floor(sz-fz*d))){dist=Math.max(.2,d-.25);break;}
 camera.position.set(sx-fx*dist,ey-fy*dist,sz-fz*dist);camera.rotation.set(pitch,p.yaw,0,'YXZ');
};}
// a sharper crosshair: gapped arms and a centre dot with a dark outline that reads on any
// background; it turns red over enemies, opens up while you mine and pulses when you land a hit
function buildCrosshair(){
 const st=document.createElement('style');st.textContent=`
 #crosshair{mix-blend-mode:normal!important;width:calc(var(--g)*16)!important;height:calc(var(--g)*16)!important}
 #crosshair:before,#crosshair:after{display:none!important}
 #crosshair i{position:absolute;background:#f6f6f6;box-shadow:0 0 0 calc(var(--g)*.5) rgba(0,0,0,.55);transition:transform .09s ease-out,background .12s}
 #crosshair .u{left:calc(var(--g)*7.5);top:calc(var(--g)*1.5);width:var(--g);height:calc(var(--g)*4)}
 #crosshair .d{left:calc(var(--g)*7.5);top:calc(var(--g)*10.5);width:var(--g);height:calc(var(--g)*4)}
 #crosshair .l{top:calc(var(--g)*7.5);left:calc(var(--g)*1.5);height:var(--g);width:calc(var(--g)*4)}
 #crosshair .r{top:calc(var(--g)*7.5);left:calc(var(--g)*10.5);height:var(--g);width:calc(var(--g)*4)}
 #crosshair .c{left:calc(var(--g)*7.5);top:calc(var(--g)*7.5);width:var(--g);height:var(--g)}
 #crosshair.foe i{background:#ff5a48}#crosshair.friend i{background:#8fe0ff}
 #crosshair.open .u{transform:translateY(calc(var(--g)*-1.5))}#crosshair.open .d{transform:translateY(calc(var(--g)*1.5))}#crosshair.open .l{transform:translateX(calc(var(--g)*-1.5))}#crosshair.open .r{transform:translateX(calc(var(--g)*1.5))}
 #crosshair.reach .c{transform:scale(1.6)}
 #gunX>div{background:#f6f6f6!important;box-shadow:0 0 0 1px rgba(0,0,0,.6)!important}#gunX .gc{position:absolute;left:-1px;top:-1px;width:2px;height:2px;background:#ff5a48;box-shadow:0 0 0 1px rgba(0,0,0,.6)}
 #gunX.foe>div{background:#ff5a48!important}`;document.head.appendChild(st);
 $('crosshair').innerHTML='<i class="u"></i><i class="d"></i><i class="l"></i><i class="r"></i><i class="c"></i>';
 if(gunHud.x&&!gunHud.x.querySelector('.gc'))el('span','gc',null,gunHud.x);
}
{const _bh=buildHud;buildHud=function(){_bh();buildCrosshair();};}
let _chT=0;
function updateCrosshair(dt){_chT-=dt;if(_chT>0)return;_chT=.08;const c=$('crosshair');if(!c)return;
 const mob=gameState==='playing'?raycastMob():null,foe=!!mob&&MOB_DEFS[mob.kind]?.hostile,friend=!!mob&&!foe;
 c.classList.toggle('foe',foe);c.classList.toggle('friend',friend);c.classList.toggle('open',(mining.active&&mining.progress>0)||swingT<.6);c.classList.toggle('reach',!!target&&!mob);
 if(gunHud.x){if(!gunHud.x.querySelector('.gc'))el('span','gc',null,gunHud.x);const far=GUNS[inv.heldId()]?.range||0;let enemy=foe;if(!enemy&&far&&gameState==='playing'){camera.getWorldDirection(_rd);const hits=mobsOnRay(camera.position,_rd.clone(),far,riding);enemy=!!hits.length&&MOB_DEFS[hits[0].e.kind].hostile;}gunHud.x.classList.toggle('foe',enemy);}}
{const _uhd=updateHud;updateHud=function(dt){_uhd(dt);updateCrosshair(dt);};}

/* ---- HUD: ammo counter, dynamic crosshair, hit markers, sniper scope ---- */
const gunHud={};
function buildGunHud(){
 const st=document.createElement('style');st.textContent=`
 #ammoHud{position:absolute;right:calc(var(--g)*24);bottom:calc(var(--g)*10);text-align:right;color:#fff;text-shadow:var(--g) var(--g) 0 #222;pointer-events:none;display:none}
 #ammoHud b{font-size:calc(var(--g)*16);font-weight:normal}#ammoHud span{font-size:calc(var(--g)*9);color:#c8c8c8}#ammoHud i{display:block;font-style:normal;font-size:calc(var(--g)*7);color:#e8d27a}
 #ammoHud .rl{display:block;height:calc(var(--g)*2);background:#333;margin-top:calc(var(--g)*2)}#ammoHud .rl>div{height:100%;background:#ffd24a;width:0}
 #gunX{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;display:none}
 #gunX>div{position:absolute;background:#eee;box-shadow:0 0 0 1px rgba(0,0,0,.45)}
 #hitX{position:absolute;left:50%;top:50%;width:calc(var(--g)*14);height:calc(var(--g)*14);transform:translate(-50%,-50%) rotate(45deg);pointer-events:none;opacity:0}
 #hitX:before,#hitX:after{content:'';position:absolute;background:#fff;left:calc(var(--g)*6.5);top:0;width:var(--g);height:calc(var(--g)*4);box-shadow:0 calc(var(--g)*10) 0 #fff}
 #hitX:after{transform:rotate(90deg)}#hitX.head:before,#hitX.head:after{background:#ff4a3a;box-shadow:0 calc(var(--g)*10) 0 #ff4a3a}
 #scopeOv{position:fixed;inset:0;pointer-events:none;display:none;z-index:4}
 #scopeOv canvas{width:100%;height:100%}`;document.head.appendChild(st);
 const hud=$('hud');gunHud.ammo=el('div',null,null,hud);gunHud.ammo.id='ammoHud';gunHud.ammo.innerHTML='<i></i><b>0</b><span> / 0</span><div class="rl"><div></div></div>';
 gunHud.x=el('div',null,null,hud);gunHud.x.id='gunX';gunHud.bars=[0,1,2,3].map(()=>el('div',null,null,gunHud.x));
 gunHud.hit=el('div',null,null,hud);gunHud.hit.id='hitX';
 gunHud.scope=el('div',null,null,document.body);gunHud.scope.id='scopeOv';gunHud.scopeCv=el('canvas',null,null,gunHud.scope);
}
{const _bh=buildHud;buildHud=function(){_bh();buildGunHud();buildAtomicHud();};}
function drawScope(){const c=gunHud.scopeCv,w=innerWidth,h=innerHeight;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const x=c.getContext('2d');x.clearRect(0,0,w,h);
 const r=Math.min(w,h)*.42,cx=w/2+gunState.swayX*60,cy=h/2+gunState.swayY*60;x.fillStyle='#000';x.beginPath();x.rect(0,0,w,h);x.arc(cx,cy,r,0,Math.PI*2,true);x.fill();
 const gr=x.createRadialGradient(cx,cy,r*.7,cx,cy,r);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.85)');x.fillStyle=gr;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill();
 x.strokeStyle='#0a0a0a';x.lineWidth=2;x.beginPath();x.moveTo(cx-r,cy);x.lineTo(cx-8,cy);x.moveTo(cx+8,cy);x.lineTo(cx+r,cy);x.moveTo(cx,cy-r);x.lineTo(cx,cy-8);x.moveTo(cx,cy+8);x.lineTo(cx,cy+r);x.stroke();
 x.lineWidth=5;x.beginPath();x.moveTo(cx-r,cy);x.lineTo(cx-r*.55,cy);x.moveTo(cx+r*.55,cy);x.lineTo(cx+r,cy);x.moveTo(cx,cy+r*.55);x.lineTo(cx,cy+r);x.stroke();
 x.fillStyle='#d22';x.beginPath();x.arc(cx,cy,2.2,0,Math.PI*2);x.fill();x.lineWidth=1.5;x.strokeStyle='#111';for(let k=1;k<=4;k++){x.beginPath();x.moveTo(cx-6,cy+k*r*.09);x.lineTo(cx+6,cy+k*r*.09);x.stroke();}
 x.strokeStyle='rgba(120,180,255,.08)';x.lineWidth=r*.5;x.beginPath();x.arc(cx-r*.25,cy-r*.25,r*.8,Math.PI*1.1,Math.PI*1.5);x.stroke();}
let _hudKey='';
function updateGunHud(G,st){
 if(!gunHud.ammo)return;const show=!!G&&gameState!=='title'&&cameraMode!==2;
 setStyle(gunHud.ammo,'display',G?'block':'none');setStyle(gunHud.x,'display',show&&gunState.ads<.6?'block':'none');$('crosshair').style.visibility=G?'hidden':'visible';
 const scoped=show&&G?.scope&&gunState.ads>.86;setStyle(gunHud.scope,'display',scoped?'block':'none');if(scoped)drawScope();
 setStyle(gunHud.hit,'opacity',gunState.hit>0?String(Math.min(1,gunState.hit*6)):'0');gunHud.hit.classList.toggle('head',gunState.head);
 if(!G)return;
 const mag=magOf(st),reserve=player.mode==='creative'?'∞':G.ammo.reduce((n,a)=>n+invCount(a),0),key=[mag,reserve,st.id,st.en?.am,gunState.reload>0].join();
 if(key!==_hudKey){_hudKey=key;gunHud.ammo.querySelector('b').textContent=mag;gunHud.ammo.querySelector('span').textContent=' / '+reserve;gunHud.ammo.querySelector('i').textContent=itemLabel(st.id)+(st.en?.am===B.du_rounds?' · DU':'');
  gunHud.ammo.querySelector('b').style.color=mag===0?'#ff6a5a':mag<=Math.ceil(G.mag*.25)?'#ffd24a':'#fff';}
 setStyle(gunHud.ammo.querySelector('.rl>div'),'width',gunState.reloadMax&&gunState.reload>0?((1-gunState.reload/gunState.reloadMax)*100).toFixed(0)+'%':'0%');
 const moving=Math.hypot(player.vel.x,player.vel.z)>1.5,cone=lerp(G.spread,G.ads,gunState.ads)*(1+gunState.bloom)*(moving?1.5:1)*(!player.onGround&&!player.flying?2.2:1);
 const px=Math.max(3,cone/Math.tan(camera.fov*Math.PI/360)*innerHeight*.5)+gunState.kick*6,L=G.pellets>1?3:6;
 const P=[[px,0,L,2],[-px-L,0,L,2],[0,px,2,L],[0,-px-L,2,L]];P.forEach(([x,y,w,h],i)=>{const b=gunHud.bars[i].style;b.left=(x-(w===2?1:0))+'px';b.top=(y-(h===2?1:0))+'px';b.width=w+'px';b.height=h+'px';});
}

/* ---- 57d. rockets and frag grenades ---- */
const rockets=[],grenades=[],RPG_DIRECT=45;
let _rocketGeo=null;
function rocketMesh(){
 if(!_rocketGeo){_rocketGeo=new THREE.Group();
  const add=(geo,col,y,rx=0)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col}));m.position.z=y;m.rotation.x=rx;_rocketGeo.add(m);};
  add(new THREE.CylinderGeometry(.075,.075,.55,8),0x5c6a3e,0,Math.PI/2);add(new THREE.ConeGeometry(.075,.2,8),0xc8281e,-.37,-Math.PI/2);
  for(let k=0;k<4;k++){const f=new THREE.Mesh(new THREE.BoxGeometry(.01,.12,.12),new THREE.MeshBasicMaterial({color:0x3a3c38}));f.position.z=.26;f.rotation.z=k*Math.PI/2;f.position.x=Math.cos(k*Math.PI/2)*.08;f.position.y=Math.sin(k*Math.PI/2)*.08;_rocketGeo.add(f);}}
 return _rocketGeo.clone();}
function spawnRocket(p,d,owner,o={}){
 const mesh=rocketMesh();mesh.position.copy(p);scene.add(mesh);
 rockets.push({pos:p.clone(),vel:d.clone().multiplyScalar(o.speed||48),owner,age:0,mesh,power:o.power||(owner==='player'?6.5:3),visual:!!o.visual,grav:o.grav??1.5,target:o.target||null,dmg:o.dmg||0,smoke:o.smoke??1});
 if(!o.silent)sfxAtomic('missile',p.x,p.y,p.z,o.vol||.8);}
function rocketBoom(r){
 scene.remove(r.mesh);const p=r.pos;
 if(r.visual){explosionEffects(p.x,p.y,p.z,r.power);return;}
 if(r.direct&&!r.direct.dead)gunHitMob(r.direct,RPG_DIRECT);   // the warhead itself, before the blast
 if(r.owner==='player'||net.role!=='client')explode(p.x,p.y,p.z,r.power);else explosionEffects(p.x,p.y,p.z,r.power);
 if(Math.random()<.8){const id=world.getBlock(Math.floor(p.x),Math.floor(p.y)-1,Math.floor(p.z));if(id>0)addDecal(FX.scorchMesh,FX.scorch,48,new THREE.Vector3(p.x,Math.floor(p.y)+.002,p.z),new THREE.Vector3(0,1,0),r.power*1.3,120);}
}
const _rv=new THREE.Vector3();
function updateRockets(dt){
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.age+=dt;
  if(r.target){_rv.copy(r.target).sub(r.pos).normalize().multiplyScalar(r.vel.length());r.vel.lerp(_rv,Math.min(1,dt*(r.age>.5?3.5:.4)));}
  r.vel.y-=r.grav*dt;const steps=Math.max(1,Math.ceil(r.vel.length()*dt/.3)),sd=dt/steps;let hit=r.age>9;
  for(let k=0;k<steps&&!hit;k++){r.pos.addScaledVector(r.vel,sd);const p=r.pos,id=world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));
   if(id<0&&!r.visual)hit=true;else if(id>0&&BLOCKS[id].solid&&!BLOCKS[id].plant&&!BLOCKS[id].liquid)hit=true;
   else if(r.owner==='player'){for(const e of entities){if(e.dead)continue;const d=MOB_DEFS[e.kind],s=mobScale(e);if(Math.abs(p.x-e.pos.x)<d.w*s+.2&&Math.abs(p.z-e.pos.z)<d.w*s+.2&&p.y>e.pos.y&&p.y<e.pos.y+d.h*s){hit=true;r.direct=e;break;}}}
   else{const pp=player.pos;if(Math.abs(p.x-pp.x)<PW+.3&&Math.abs(p.z-pp.z)<PW+.3&&p.y>pp.y-.2&&p.y<pp.y+PH+.2)hit=true;}}
  r.mesh.position.copy(r.pos);r.mesh.lookAt(r.pos.x-r.vel.x,r.pos.y-r.vel.y,r.pos.z-r.vel.z);
  if(hit){rockets.splice(i,1);rocketBoom(r);continue;}
  // exhaust: a white-hot flame, sparks and a thick grey smoke trail that hangs in the air
  boomInit();const p=r.pos,v=r.vel,l=v.length()||1,bx=p.x-v.x/l*.35,by=p.y-v.y/l*.35,bz=p.z-v.z/l*.35;
  boomPart({x:bx,y:by,z:bz,vx:-v.x*.05,vy:-v.y*.05,vz:-v.z*.05,kind:0,heat:1,cool:9,size:.18,grow:.25,growK:6,life:.18,drag:2});
  if(Math.random()<.7)boomPart({x:bx,y:by,z:bz,vx:-v.x/l*6+(Math.random()-.5)*3,vy:-v.y/l*6+(Math.random()-.5)*3,vz:-v.z/l*6+(Math.random()-.5)*3,kind:2,heat:1,cool:3,size:.05,life:.25,grav:4});
  if(r.smoke)for(let k=0;k<2;k++)boomPart({x:bx-v.x*dt*k*.5,y:by-v.y*dt*k*.5,z:bz-v.z*dt*k*.5,vx:(Math.random()-.5)*.6,vy:.3+Math.random()*.3,vz:(Math.random()-.5)*.6,kind:0,heat:.12,cool:3,size:.25,grow:1.3*r.smoke,growK:.8,life:2.5+Math.random()*2,drag:1.2,rise:.25,op:.55});
  boomFx.flashes.push({x:p.x,y:p.y,z:p.z,age:.3,s:.06});
 }
}
// Frag grenades: hold either button to pull the pin and cook, release to throw. Three seconds.
const GRENADE_FUSE=3.2;let _grenTex=null;
function grenadePull(){if(gunState.cook>=0)return;const st=inv.held();if(st?.id!==B.frag_grenade)return;gunState.cook=0;sfxAtomic('pin');}
function tickGrenadeHold(dt,live){if(gunState.cook<0)return;if(inv.heldId()!==B.frag_grenade){gunState.cook=-1;return;}gunState.cook+=dt;
 if(gunState.cook>=GRENADE_FUSE){gunState.cook=-1;if(player.mode!=='creative')inv.consumeHeld(1);explode(player.pos.x,player.pos.y+1,player.pos.z,2.6);toast('You held on too long!');}}
function grenadeThrow(){if(gunState.cook<0)return;const fuse=GRENADE_FUSE-gunState.cook;gunState.cook=-1;if(inv.heldId()!==B.frag_grenade)return;
 if(player.mode!=='creative')inv.consumeHeld(1);swing();sfxAtomic('throw');const d=camera.getWorldDirection(new THREE.Vector3());
 spawnGrenade(camera.position.clone().addScaledVector(d,.5),d.multiplyScalar(17).add(new THREE.Vector3(player.vel.x*.5,3,player.vel.z*.5)),fuse,'player');
 netFx({k:'gren',p:[r2(camera.position.x),r2(camera.position.y),r2(camera.position.z)],v:[r2(d.x),r2(d.y),r2(d.z)],f:+fuse.toFixed(2)});}
function spawnGrenade(p,v,fuse,owner,visual=false){
 if(!_grenTex){_grenTex=new THREE.CanvasTexture(TILE_CANVAS.item_frag_grenade);_grenTex.magFilter=_grenTex.minFilter=THREE.NearestFilter;}
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(.2,.24,.2),new THREE.MeshBasicMaterial({map:_grenTex,transparent:true,alphaTest:.3}));mesh.position.copy(p);scene.add(mesh);
 grenades.push({pos:p.clone(),vel:v.clone(),fuse,owner,mesh,visual,spin:(Math.random()-.5)*14,bounces:0});}
function updateGrenades(dt){
 for(let i=grenades.length-1;i>=0;i--){const gr=grenades[i];gr.fuse-=dt;gr.vel.y-=24*dt;
  for(let a=0;a<3;a++){const step=(a===0?gr.vel.x:a===1?gr.vel.y:gr.vel.z)*dt,np=gr.pos.clone();np.setComponent(a,np.getComponent(a)+step);
   const id=world.getBlock(Math.floor(np.x),Math.floor(np.y),Math.floor(np.z));
   if(id>0&&BLOCKS[id].solid&&!BLOCKS[id].plant&&!BLOCKS[id].liquid){const c=a===0?'x':a===1?'y':'z';const sp=Math.abs(gr.vel[c]);gr.vel[c]*=-.38;if(a===1){gr.vel.x*=.7;gr.vel.z*=.7;}if(sp>3&&gr.bounces++<6)sfxAtomic('bounce',gr.pos.x,gr.pos.y,gr.pos.z,.7);}
   else gr.pos.copy(np);}
  gr.mesh.position.copy(gr.pos);gr.mesh.rotation.x+=gr.spin*dt;gr.mesh.rotation.z+=gr.spin*.6*dt;
  if(Math.random()<dt*14){boomInit();boomPart({x:gr.pos.x,y:gr.pos.y+.1,z:gr.pos.z,vy:.6,kind:0,heat:.05,cool:4,size:.06,grow:.25,life:.8,op:.4,rise:.3});}
  if(gr.fuse<=0){grenades.splice(i,1);scene.remove(gr.mesh);gr.mesh.material.dispose();
   if(gr.visual)explosionEffects(gr.pos.x,gr.pos.y,gr.pos.z,3.6);else explode(gr.pos.x,gr.pos.y+.1,gr.pos.z,3.6);
   boomInit();for(let k=0;k<30;k++){const [dx,dy,dz]=_bxDir(.1);boomPart({x:gr.pos.x,y:gr.pos.y,z:gr.pos.z,vx:dx*24,vy:dy*24,vz:dz*24,kind:2,heat:.9,cool:2,size:.04,life:.4,grav:12});}}
 }
}

/* ---- 57e. the second enrichment stage: 4 enriched → 1 weapons-grade uranium (30 s) ---- */
const HEU_FEED=4,HEU_TIME=30,HEU_DEPLETED=3;
tickEnrichment=function(step){
 for(const c of world.containers.values()){
  if(c.type!=='enrichment'||world.getBlock(c.x,c.y,c.z)<0)continue;
  const [feed,pow,out,dep]=c.slots,was=c.cook||0,heu=feed?.id===B.enriched_uranium,outId=heu?B.weapons_grade_uranium:B.enriched_uranium,need=heu?HEU_FEED:ENRICH_FEED,T=heu?HEU_TIME:ENRICH_TIME,dn=heu?HEU_DEPLETED:ENRICH_DEPLETED;
  c.heu=heu;
  const room=(!out||out.id===outId&&out.count<64)&&(!dep||dep.id===B.depleted_uranium&&dep.count<=64-dn);
  const can=(feed?.id===B.yellowcake||heu)&&feed.count>=need&&room;
  if(can&&c.burn<=0&&pow&&ENRICH_POWER[pow.id]){c.burn=c.burnMax=ENRICH_POWER[pow.id];if(--pow.count<=0)c.slots[1]=null;}
  if(!can||c.burn<=0)c.cook=Math.max(0,was-step*2);
  else{c.cook=was+step;
   if(c.cook>=T){c.cook=0;c.burn--;feed.count-=need;if(feed.count<=0)c.slots[0]=null;
    if(out)out.count++;else c.slots[2]=makeStack(outId,1);if(dep)dep.count+=dn;else c.slots[3]=makeStack(B.depleted_uranium,dn);c.xp=(c.xp||0)+(heu?4:1.2);}}
  if(guiOpen&&guiData===c&&(c.cook||was))renderGui();
 }
};
updateEnrichGui=function(){
 const c=guiData,root=$('gui');if(!c)return;const heu=c.slots[0]?.id===B.enriched_uranium,T=heu?HEU_TIME:ENRICH_TIME,need=heu?HEU_FEED:ENRICH_FEED,run=c.burn>0&&c.cook>0,f=Math.min(1,(c.cook||0)/T);
 for(const e of root.querySelectorAll('.cent'))e.classList.toggle('run',run);
 root.querySelector('.cled')?.classList.toggle('on',run);
 const bar=root.querySelector('.cbar>div');if(bar){bar.style.width=(f*100)+'%';bar.style.background=heu?'linear-gradient(90deg,#3aa0e2,#9fe6ff)':'';}
 const pw=root.querySelector('.cpow>div');if(pw)pw.style.height=(c.burnMax?Math.min(1,c.burn/c.burnMax)*100:0)+'%';
 const rd=root.querySelector('.cread');if(rd)rd.textContent=run?(heu?`U-235  ${(3.5+f*(90-3.5)).toFixed(1)}% → 90% weapons-grade`:`U-235  ${(0.72+f*(3.5-0.72)).toFixed(2)}% → 3.50%`):(c.slots[0]&&c.slots[0].count<need)?`Needs ${need} ${heu?'enriched uranium':'yellowcake'}`:!c.burn&&!c.slots[1]?'Needs redstone power':'Idle';
};
{const _ca=canAccept;canAccept=function(ref,id){
 if(ref.kind==='enrich_feed')return id===B.yellowcake||id===B.enriched_uranium;
 if(ref.kind==='launch_key')return id===B.launch_key;if(ref.kind==='pad_missile')return id===B.icbm;
 return _ca(ref,id);};}
{const _qm=quickMove;quickMove=function(ref){const st=ref.arr[ref.i];
 if(st&&(ref.group==='hotbar'||ref.group==='main')&&guiData?.slots){
  const slot=guiOpen==='enrichment'&&st.id===B.enriched_uranium?0:guiOpen==='console'&&st.id===B.launch_key?0:guiOpen==='launchpad'&&st.id===B.icbm?0:-1;
  if(slot>=0){const t=guiData.slots[slot];if(!t){guiData.slots[slot]=st;ref.arr[ref.i]=null;return;}if(stacksMatch(t,st)&&t.count<maxStack(t.id)){const n=Math.min(st.count,maxStack(t.id)-t.count);t.count+=n;st.count-=n;if(st.count<=0)ref.arr[ref.i]=null;return;}}}
 return _qm(ref);};}

/* ---- 57f. radiation: dose, sickness, Geiger counter, hazmat suits, Rad-Away ---- */
const rad={rate:0,bg:0,clickT:0,scanT:0,tickT:0,useT:0,dmgT:0,ore:0,shown:false};
const worldClock=()=>(dayCount+dayTime)*DAY_LENGTH;
function hazmatShield(){let n=0;for(let i=0;i<4;i++){const s=armorSlots[i];if(s&&ITEMS[s.id]?.armorMat==='hazmat')n++;}return n>=4?.92:n*.25;}
function addRads(n,quiet){if(player.mode==='creative'||n<=0)return;const was=player.rads||0;player.rads=Math.min(100,was+n*(1-hazmatShield()));if(player.rads>=50&&was<50)awardAdvancement('Glowing',B.geiger_counter);if(!quiet&&n>3)toast('☢ Radiation exposure!');}
// dose rate here (rads/second): fallout from blast records, glowing sludge, Ground Zero's background
function doseRateAt(x,y,z){
 if(world.features?.atomicAge===false)return 0;
 let r=0;const now=worldClock();
 for(const b of world.blasts||[]){if(!b.f)continue;const age=Math.max(0,now-b.t),I=b.f*Math.exp(-age/900);if(I<.02)continue;const d=Math.hypot(x-b.x,z-b.z),R=b.R*1.4;if(d<R)r+=I*(1-d/R)*(1-d/R);}
 const fx=Math.floor(x),fy=Math.floor(y),fz=Math.floor(z);
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=1;dy++)if(world.getBlock(fx+dx,fy+dy,fz+dz)===B.radioactive_sludge){r+=.35/(1+dx*dx+dz*dz+dy*dy*.5);}
 if(world.dimension==='groundzero'&&skyVisible(x,y+1.6,z))r+=.04;
 for(const bb of bombState.list)if(bb.armed){const d=Math.hypot(x-bb.x,y-bb.y,z-bb.z);if(d<6)r+=.05;}
 return r;
}
function tickRadiation(dt){
 if(!['playing','inventory','chat'].includes(gameState))return;const p=player.pos;
 rad.tickT-=dt;if(rad.tickT<=0){rad.tickT=.25;rad.rate=doseRateAt(p.x,p.y,p.z);}
 rad.scanT-=dt;if(rad.scanT<=0){rad.scanT=1;let n=0;const fx=Math.floor(p.x),fy=Math.floor(p.y),fz=Math.floor(p.z);for(let dz=-4;dz<=4;dz++)for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const id=world.getBlock(fx+dx,fy+dy,fz+dz);if(id===B.uranium_ore||id===B.deepslate_uranium_ore||id===B.raw_uranium_block)n+=1/(1+dx*dx+dy*dy+dz*dz);}
  for(const s of inv.slots)if(s&&(s.id===B.weapons_grade_uranium||s.id===B.enriched_uranium||s.id===B.fuel_rod||s.id===B.reactor_core||s.id===B.uranium_cell))n+=.15*Math.min(4,s.count);rad.ore=n;}
 const shield=hazmatShield(),eff=rad.rate*(1-shield);
 if(player.mode!=='creative'&&eff>0)player.rads=Math.min(100,(player.rads||0)+eff*dt);
 else if(rad.rate<.01)player.rads=Math.max(0,(player.rads||0)-dt*.09);
 // the Geiger counter: clicks scale with the field, even through the suit
 const geiger=inv.slots.some(s=>s?.id===B.geiger_counter)||offhand[0]?.id===B.geiger_counter,cps=rad.rate*22+rad.ore*6+(geiger?.25:0);
 if(geiger){rad.clickT-=dt*cps;while(rad.clickT<=0){rad.clickT+=-Math.log(Math.random()+1e-6);geigerClick(Math.min(1,.35+cps*.02));}}
 const R=player.rads||0;
 if(player.mode!=='creative'&&R>=30)player.exh+=dt*.012*(R/30);
 if(player.mode!=='creative'&&R>=60){rad.dmgT+=dt;const every=R>=85?1.4:4;if(rad.dmgT>=every){rad.dmgT=0;damage(1,'radiation');}}else rad.dmgT=0;
 // Rad-Away: hold right-click
 if(mouse.right&&inv.heldId()===B.rad_away&&gameState==='playing'){rad.useT+=dt;if(rad.useT>=1.1){rad.useT=0;if(player.mode!=='creative')inv.consumeHeld(1);player.rads=Math.max(0,(player.rads||0)-45);sfx.burp();toast('Rad-Away flushes the radiation ('+Math.round(player.rads)+' rads left)');}}else rad.useT=0;
 updateRadHud(geiger,eff);
}
const radHud={};
function buildAtomicHud(){
 const st=document.createElement('style');st.textContent=`
 #radHud{position:absolute;left:calc(50% - var(--g)*91);bottom:calc(var(--g)*49);pointer-events:none;display:none;font-size:calc(var(--g)*7);color:#d9ff9a;text-shadow:var(--g) var(--g) 0 #142400;white-space:nowrap}
 #radHud .tb{display:inline-block;width:calc(var(--g)*9);height:calc(var(--g)*9);vertical-align:middle;margin-right:calc(var(--g)*2)}
 #radHud .bar{display:inline-block;width:calc(var(--g)*50);height:calc(var(--g)*4);background:#1c240c;border:var(--g) solid #000;vertical-align:middle;margin-right:calc(var(--g)*3)}
 #radHud .bar>div{height:100%;width:0;background:linear-gradient(90deg,#7cff5a,#ffe14a 55%,#ff4a2a)}
 #radOv{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:3;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(70,255,40,.38) 100%)}
 #nukeFlash{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:6;background:#fffdf2}
 #atomWarn{position:absolute;left:50%;top:calc(var(--g)*34);transform:translateX(-50%);pointer-events:none;display:none;text-align:center;color:#ffdf3a;font-size:calc(var(--g)*10);text-shadow:var(--g) var(--g) 0 #400;white-space:nowrap}
 #atomWarn b{display:block;font-size:calc(var(--g)*18);color:#ff4a3a;font-weight:normal}
 #mbBar{position:fixed;left:50%;top:calc(var(--g)*6);transform:translateX(-50%);width:calc(var(--g)*200);display:none;pointer-events:none;z-index:15;text-align:center}
 #mbBar .nm{font-size:calc(var(--g)*10);color:#ffe9a8;text-shadow:var(--g) var(--g) 0 #000;letter-spacing:calc(var(--g)*.5)}
 #mbBar .sub{font-size:calc(var(--g)*6);color:#c8b47a;margin-bottom:calc(var(--g)*2)}
 #mbBar .tr{height:calc(var(--g)*6);background:#1a1a12;border:var(--g) solid #000;box-shadow:inset 0 0 0 var(--g) #3a3a28;position:relative;overflow:hidden}
 #mbBar .fl{height:100%;width:100%;background:repeating-linear-gradient(135deg,#e2b636 0 calc(var(--g)*3),#c9961c calc(var(--g)*3) calc(var(--g)*6))}
 #mbBar .tk{position:absolute;top:0;bottom:0;width:var(--g);background:#000}`;document.head.appendChild(st);
 const hud=$('hud');radHud.el=el('div',null,null,hud);radHud.el.id='radHud';radHud.el.innerHTML='<img class="tb"><span class="bar"><div></div></span><span class="tx"></span>';radHud.el.querySelector('img').src=iconURL(B.geiger_counter);
 radHud.ov=el('div',null,null,document.body);radHud.ov.id='radOv';radHud.flash=el('div',null,null,document.body);radHud.flash.id='nukeFlash';
 radHud.warn=el('div',null,null,hud);radHud.warn.id='atomWarn';
 radHud.boss=el('div',null,null,document.body);radHud.boss.id='mbBar';radHud.boss.innerHTML='<div class="nm"></div><div class="sub"></div><div class="tr"><div class="fl"></div><i class="tk" style="left:33.3%"></i><i class="tk" style="left:66.6%"></i></div>';
}
function updateRadHud(geiger,eff){
 if(!radHud.el)return;const R=player.rads||0,show=gameState!=='title'&&(R>.5||geiger)&&player.mode!=='creative';
 setStyle(radHud.el,'display',show?'block':'none');
 if(show){setStyle(radHud.el.querySelector('.bar>div'),'width',R.toFixed(0)+'%');const t=`${Math.round(R)} rads${geiger?` · ${eff>=.005?'+'+(eff*60).toFixed(eff*60>=10?0:1)+'/min':'safe'}`:''}${R>=85?' · CRITICAL':R>=60?' · SICK':R>=30?' · NAUSEOUS':''}`;const tx=radHud.el.querySelector('.tx');if(tx.textContent!==t)tx.textContent=t;}
 setStyle(radHud.ov,'opacity',gameState==='title'?'0':String(clamp((R-25)/75,0,1)*(.75+.25*Math.sin(performance.now()/300))));
}
{const _ab=absorbDamage;absorbDamage=function(n,cause){
 if(cause==='radiation'||cause==='nuke')return Math.max(1,Math.ceil(n));
 if(BALLISTIC.has(cause)||cause==='explosion'){let def=0,pieces=0,c=0;
  for(let i=0;i<4;i++){const s=armorSlots[i],d=s&&ITEMS[s.id];if(!d||d.armor!==i)continue;pieces++;if(d.armorMat==='combat')c++;def+=d.defense+(s.en?.protection||0);s.d=(s.d??d.durability)-Math.max(1,Math.floor(n/4));if(s.d<=0){armorSlots[i]=null;sfx.toolBreak();}}
  let r=n*(1+.5*(1-pieces/4))*(1-Math.min(20,def)*.04);if(c&&cause!=='explosion')r*=1-c*.08;
  r=Math.floor(r+Math.random());return pieces?r:Math.max(1,r);}
 let r=_ab(n,cause);
 if(['gunfire','marauder','sentry','drone','juggernaut','hezmas'].includes(cause)){let c=0;for(let i=0;i<4;i++){const s=armorSlots[i];if(s&&ITEMS[s.id]?.armorMat==='combat')c++;}if(c)r=Math.max(1,Math.round(r*(1-c*.08)));}
 return r;};}
{const _dt=deathText;deathText=function(cause){return {radiation:'Radiation poisoning took you.',nuke:'You were caught in a nuclear blast.',gunfire:'You were gunned down.',ghoul:'A ghoul tore you apart.',marauder:'A marauder shot you.',sentry:'A sentry turret cut you down.',drone:'A hunter drone found you.',juggernaut:'The Juggernaut mowed you down.',hezmas:'Hezmas, Warlord of Ground Zero, ended you.'}[cause]||_dt(cause);};}

/* ---- 57g. nuclear detonations: blast records, craters, the bomb, and the full visual sequence ---- */
const SHOCK_SPEED=150;   // blocks per second: you see the flash first, the shock and the sound arrive later
// r: the crater, R: how far buildings, trees and anything alive are flattened; fx scales the cloud
const YIELDS={bomb:{r:34,R:120,f:1.3,fx:1.7},icbm:{r:50,R:170,f:1.8,fx:2.4},tactical:{r:0,R:40,f:0,fx:.7,nc:1},core:{r:0,R:24,f:0,fx:.5,nc:1}};
function validBlast(b){return b&&[b.x,b.y,b.z,b.r,b.R,b.t].every(Number.isFinite)&&b.r>=0&&b.r<=64&&b.R>0&&b.R<=220&&Number.isInteger(b.s)&&Math.abs(b.x)<5e5&&Math.abs(b.z)<5e5&&b.y>=0&&b.y<CH;}
function bH(x,z,s){let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1)^Math.imul(s|0,0x9e3779b1);h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296;}
function bN(x,z,s){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return lerp(lerp(bH(ix,iz,s),bH(ix+1,iz,s),u),lerp(bH(ix,iz+1,s),bH(ix+1,iz+1,s),u),v);}
const NATURAL=new Set();
function blastNatural(id){if(!NATURAL.size)for(const n of ['stone','dirt','grass','grass_snow','grass_taiga','sand','red_sand','gravel','sandstone','red_sandstone','deepslate','cobbled_deepslate','tuff','granite','diorite','andesite','clay','terracotta','red_terracotta','orange_terracotta','yellow_terracotta','podzol','coarse_dirt','rooted_dirt','mycelium','mud','calcite','smooth_basalt','basalt','netherrack','end_stone','scorched_earth','fused_rock','trinitite','moss_block','packed_ice','snow','dripstone_block','blackstone','soul_sand','soul_soil','crimson_nylium','warped_nylium','magma_block'])if(B[n])NATURAL.add(B[n]);
 const b=BLOCKS[id];return NATURAL.has(id)||b.name.endsWith('_ore');}
const blastSoft=id=>{const b=BLOCKS[id];return b.plant||LEAVES.has(id)||b.name.endsWith('_leaves')||b.model==='torch'||b.model==='wall_torch'||(b.model==='flat'&&id!==B.ash_layer)||b.sound==='cloth'||GLASSY(id)||id===B.ice||(b.model==='pane'&&id!==B.chain_link_fence)||b.name.startsWith('wire');};
// What a blast does to one block. Pure: the same block, place and record always give the same
// answer, so chunks that load later (or on a guest's machine) get the same crater.
function blastCell(id,x,y,z,b){
 if(id<=0)return id;const d=BLOCKS[id];if(!d||d.hardness<0||d.blastProof)return id;
 const h=Math.hypot(x-b.x,z-b.z),rr=b.r*(1+(bN(x/5,z/5,b.s)-.5)*.28);
 if(!b.nc&&h<rr){const fl=b.y-b.r*.62*Math.sqrt(Math.max(0,1-(h/rr)**2));
  if(y>fl)return 0;
  if(y>fl-2.4&&d.solid&&!d.liquid){const sandy=id===B.sand||id===B.red_sand||id===B.sandstone||id===B.red_sandstone||id===B.trinitite;return sandy?B.trinitite:(h<rr*.72||bH(x,y*31+z,b.s)<.45)?B.fused_rock:B.scorched_earth;}
  return id;}
 if(h>=b.R||y<b.y-Math.max(6,b.r*.55))return id;
 const k=1-Math.max(0,h-rr)/Math.max(1,b.R-rr),q=bH(x*7+y,z*13-y*3,b.s);
 if(d.liquid)return id;
 if(blastSoft(id))return q<.25+k*1.1?0:id;
 if(d.name.includes('log')||d.name.endsWith('_stem')||id===B.charred_log)return id===B.charred_log?(q<k*.5?0:id):q<k*.75-.1?0:B.charred_log;
 if(d.sound==='wood'&&!d.container)return q<k*1.15-.3?0:id;
 if(d.container)return q<k-.45?0:id;
 if(!blastNatural(id)&&d.solid&&k>.3)return q<(k-.3)*1.6?0:id;
 // the inner blast zone strips the loose top of natural ground too: a ragged, blown-out rim
 if(!b.nc&&k>.6&&d.solid&&y>b.y-3&&!/stone|deepslate|ore|basalt|blackstone|netherrack|end_stone/.test(d.name))return q<(k-.6)*1.3?0:id;
 return id;
}
const SCORCH_TOP=()=>[B.grass,B.grass_taiga,B.grass_snow,B.dirt,B.podzol,B.mycelium,B.coarse_dirt,B.moss_block,B.rooted_dirt,B.mud];
// Apply one blast to a chunk's block array. Edited cells get their edit rewritten too.
function carveChunkData(cx,cz,d,b,edits){
 const ox=cx*16,oz=cz*16;if(b.x+b.R<ox-1||b.x-b.R>ox+17||b.z+b.R<oz-1||b.z-b.R>oz+17)return null;
 const changed=[],ylo=Math.max(1,Math.floor(b.y-Math.max(6,b.r*.62)-3)),top=SCORCH_TOP();
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){const wx=ox+x,wz=oz+z,h=Math.hypot(wx-b.x,wz-b.z);if(h>=b.R+.5)continue;
  for(let y=CH-1;y>=ylo;y--){const li=x+(z<<4)+(y<<8),id=d[li];if(!id)continue;const n=blastCell(id,wx,y,wz,b);if(n!==id){d[li]=n;changed.push(li);}}
  const rr=b.r*(1+(bN(wx/5,wz/5,b.s)-.5)*.28);if(!b.nc&&h<rr)continue;
  const k=1-Math.max(0,h-rr)/Math.max(1,b.R-rr);
  for(let y=Math.min(CH-2,b.y+30);y>=ylo;y--){const li=x+(z<<4)+(y<<8),id=d[li];if(!id||!BLOCKS[id].solid&&!BLOCKS[id].liquid)continue;if(BLOCKS[id].liquid)break;
   const q=bH(wx*3+y,wz*5,b.s+7);let n=id;
   if(top.includes(id)&&q<k*1.35)n=B.scorched_earth;else if((id===B.sand||id===B.red_sand)&&k>.75&&q<.35)n=B.trinitite;else if(id===B.snow)n=B.dirt;
   if(n!==id){d[li]=n;changed.push(li);}
   const up=li+256;if(y+1<CH&&d[up]===0&&q>.55&&q<.55+k*.4){d[up]=B.ash_layer;changed.push(up);}
   break;}}
 if(edits)for(const li of changed)if(edits.has(li))edits.set(li,d[li]);
 return changed;
}
function transformEdits(m,cx,cz,b){let n=0;for(const [li,id] of m){const x=cx*16+(li&15),z=cz*16+((li>>4)&15),y=li>>8,v=blastCell(id,x,y,z,b);if(v!==id){m.set(li,v);n++;}}return n;}
function applyBlastsToData(cx,cz,d){for(const b of world.blasts||[])if(!b.nc)carveChunkData(cx,cz,d,b,null);}
// A big blast carves hundreds of chunks, so the work is queued and done a few chunks a frame as
// the shock front reaches each one: the destruction visibly rolls outward with the wave instead of
// freezing the game. The record is already in world.blasts, so a chunk that loads first gets carved
// by onChunkData and carving it again changes nothing (blastCell is idempotent).
const blastQueue=[];
function applyBlastLive(b,now=false){
 const c0x=Math.floor((b.x-b.R)/16),c1x=Math.floor((b.x+b.R)/16),c0z=Math.floor((b.z-b.R)/16),c1z=Math.floor((b.z+b.R)/16),t0=performance.now()/1000;
 for(let cz=c0z;cz<=c1z;cz++)for(let cx=c0x;cx<=c1x;cx++){const d=Math.max(0,Math.hypot(cx*16+8-b.x,cz*16+8-b.z)-11);blastQueue.push({b,cx,cz,at:now?0:t0+d/SHOCK_SPEED});}
 blastQueue.sort((p,q)=>p.at-q.at);if(now)tickBlastQueue(1e9);}
function tickBlastQueue(budgetMs=5){if(!blastQueue.length)return;const t=performance.now(),now=t/1000;
 while(blastQueue.length&&blastQueue[0].at<=now&&performance.now()-t<budgetMs){const j=blastQueue.shift();carveChunkLive(j.b,j.cx,j.cz);}}
function carveChunkLive(b,cx,cz){
 {const k=ckey(cx,cz),c=world.get(cx,cz);
  if(c?.data){const ed=loadChunkEdits(cx,cz),changed=carveChunkData(cx,cz,c.data,b,ed);if(!changed||!changed.length)return;if(ed)world.dirtyEdits.add(k);
   for(const li of changed){const id=c.data[li];if(id&&BLOCKS[id].light)c.emitters.add(li);else c.emitters.delete(li);c.spawners.delete(li);c.redstoneCells?.delete(li);
    const x=cx*16+(li&15),y=li>>8,z=cz*16+((li>>4)&15);const key=posKey(x,y,z);if(world.containers.has(key)&&!BLOCKS[id]?.container)world.containers.delete(key);
    if(!id)for(const dd of FLUID_DIR){const n=world.getBlock(x+dd[0],y+dd[1],z+dd[2]);if(n>0&&BLOCKS[n].liquid){wakeFluids(x,y,z);break;}}}
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const n=world.get(cx+dx,cz+dz);if(n?.data){n.dirty=true;n.urgent=true;n.rev=(n.rev||0)+1;}}}
  else{const m=loadChunkEdits(cx,cz);if(m&&transformEdits(m,cx,cz,b))world.dirtyEdits.add(k);}}
}
// the surface height under a point: the loaded chunk if there is one, otherwise the generator
function surfaceAt(x,z){const fx=Math.floor(x),fz=Math.floor(z);if(world.get(fx>>4,fz>>4)?.data){for(let y=CH-2;y>0;y--){const id=world.getBlock(fx,y,fz);if(id>0&&BLOCKS[id].solid&&!BLOCKS[id].plant&&!LEAVES.has(id)&&!BLOCKS[id].name.endsWith('_leaves'))return y;}return 0;}return gen?.heightAt?gen.heightAt(fx,fz):SEA;}
// Detonate: record the crater (host / single player), carve what is loaded and start the show.
function detonate(x,y,z,kind,o={}){
 const Y=YIELDS[kind]||YIELDS.bomb;
 const b={x:Math.round(x),y:Math.round(y),z:Math.round(z),r:Y.r,R:Y.R,s:(Math.random()*2e9)|0,t:Math.round(worldClock()),f:Y.f,nc:Y.nc?1:0,k:kind};
 if(!b.nc&&net.role!=='client'){(world.blasts=world.blasts||[]).push(b);if(world.blasts.length>64)world.blasts.shift();applyBlastLive(b);}
 if(net.role==='host')netBroadcast({t:'nuke',b,o:{by:o.by||''}});
 startNukeFx(b,Y,o);
 for(const it of [...itemEntities])if(Math.hypot(it.pos.x-b.x,it.pos.z-b.z)<b.r*1.1)removeItem(it);
 for(const t of primedTNT)if(t.pos.distanceTo(new THREE.Vector3(x,y,z))<b.R)t.fuse=Math.min(t.fuse,.3+Math.random());
 if(o.by==='player'&&kind!=='core')awardAdvancement('Brighter Than a Thousand Suns',B.atomic_bomb);
 saveWorld();return b;
}

/* ---- the Atomic Bomb block: arm (flint and steel or redstone), ten-second siren, defuse by breaking ---- */
const bombState={list:[],pollT:0,beepT:0};
function atomicBombsSave(){return bombState.list.filter(b=>b.armed).map(b=>[b.x,b.y,b.z,+b.t.toFixed(2)]);}
function armBomb(x,y,z,by='player'){
 if(world.getBlock(x,y,z)!==B.atomic_bomb)return false;if(bombState.list.some(b=>b.x===x&&b.y===y&&b.z===z&&b.armed))return false;
 if(net.role==='client'){netSend({t:'nukearm',p:[x,y,z]});return true;}
 bombState.list.push({x,y,z,t:10,armed:true,by});sfxAtomic('arm',x+.5,y+.5,z+.5,1.2);toast('☢ ATOMIC BOMB ARMED — 10 seconds. Break it to defuse!');netBroadcast?.({t:'bomb',l:atomicBombsSave()});return true;}
function tickBombs(dt){
 const host=net.role!=='client';
 bombState.pollT-=dt;if(host&&bombState.pollT<=0){bombState.pollT=.25;for(const k of gateCells.bombs){const [x,y,z]=k.split(',').map(Number);if(world.getBlock(x,y,z)!==B.atomic_bomb){gateCells.bombs.delete(k);continue;}if(adjacentPower(x,y,z)>0)armBomb(x,y,z,'redstone');}}
 let nearest=null,nd=1e9;
 for(let i=bombState.list.length-1;i>=0;i--){const b=bombState.list[i];if(!b.armed)continue;
  if(host&&world.getBlock(b.x,b.y,b.z)!==B.atomic_bomb&&world.getBlock(b.x,b.y,b.z)>=0){bombState.list.splice(i,1);sfxAtomic('defuse',b.x,b.y,b.z);toast('Bomb defused.');if(net.role==='host')netBroadcast({t:'bomb',l:atomicBombsSave()});continue;}
  b.t-=dt;const d=Math.hypot(player.pos.x-b.x,player.pos.y-b.y,player.pos.z-b.z);if(d<nd){nd=d;nearest=b;}
  const per=b.t<3?.25:b.t<6?.5:1;b.pulse=(b.pulse||0)-dt;if(b.pulse<=0){b.pulse=per;sfxAtomic('beep',b.x+.5,b.y+.5,b.z+.5,1.4);boomInit();boomPart({x:b.x+.5,y:b.y+1.15,z:b.z+.5,kind:3,size:1.6,life:.18,op:1});boomFx.flashes.push({x:b.x+.5,y:b.y+1,z:b.z+.5,age:.2,s:.12});}
  if(b.t<=0&&host){bombState.list.splice(i,1);world.setBlock(b.x,b.y,b.z,0);detonate(b.x+.5,b.y+.5,b.z+.5,'bomb',{by:b.by});if(net.role==='host')netBroadcast({t:'bomb',l:atomicBombsSave()});}}
 sirenLevel(nearest?clamp(1-nd/420,0,1):0,nearest&&nearest.t<4?1.25:1);
 if(radHud.warn&&!hez.nuking&&!(hez.tacT>0)){const show=!!nearest&&nd<520;setStyle(radHud.warn,'display',show?'block':'none');if(show){const t=`☢ ATOMIC BOMB ARMED<b>${Math.max(0,nearest.t).toFixed(1)}</b>${nd<YIELDS.bomb.R*1.1?'RUN!':Math.round(nd)+' blocks away'}`;if(radHud.warn.innerHTML!==t)radHud.warn.innerHTML=t;}}
}

/* ---- the detonation sequence ---- */
const NUKE_VERT=`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const NUKE_FRAG=`uniform vec3 uCen,uSunDir,uSunRad,uFogColor,uCamFwd; uniform vec3 uAmb[6]; uniform float uAge,uS,uSeed,uHdr,uExposure,uSky,uSoft,uFade,uSteps,uFar; uniform vec2 uScreen,uNearFar; uniform sampler2D uSceneDep; uniform vec3 uBMin,uBMax; uniform mat4 projectionMatrix; varying vec3 vW;
 float h3(vec3 p){ p=fract(p*0.3183099+vec3(0.71,0.113,0.419)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
 float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
 float fbm(vec3 p){ return vn(p)*0.55+vn(p*2.03+7.1)*0.28+vn(p*4.11+3.7)*0.17; }
 vec3 bb(float h){ h=clamp(h,0.0,1.0); return vec3(1.0,0.2+0.72*h*h,0.03+0.62*h*h*h)*(0.05+h*h*h*3.0); }
 float linZ(float d){ float z=d*2.0-1.0; return 2.0*uNearFar.x*uNearFar.y/(uNearFar.y+uNearFar.x-z*(uNearFar.y-uNearFar.x)); }
 // shape of the cloud at this age: fireball -> rising toroidal cap on a stem, with a dust skirt
 float A,Rf,Hc,Rt,rt,rs,tor,stemK,skirtR;
 void setup(){ A=uAge; float s=uS; float rf0=10.0*s;
  Rf=rf0*(1.0-exp(-A*5.0))*(1.0+0.75*(1.0-exp(-A/7.0)));
  Hc=rf0*0.9+105.0*s*(1.0-exp(-A/12.0))+A*0.05*s;
  tor=smoothstep(1.2,6.5,A); Rt=Rf*0.95*tor; rt=mix(Rf,Rf*0.64,tor);
  stemK=smoothstep(1.4,6.0,A); rs=Rf*0.24; skirtR=min(rf0*3.4,rf0*1.2+A*3.0*s); }
 float sdShape(vec3 p,out float hot,out float kindW){
  vec3 q=p-uCen; q.x-=A*0.12; // drifting downwind
  float l=length(q.xz);
  vec2 tq=vec2(l-Rt,q.y-Hc); float dt=length(tq)-rt;               // cap torus (sphere early)
  float dome=length(vec3(q.x,(q.y-Hc-rt*0.35)*1.55,q.z))-Rf*0.92*tor-1e-3; dome=mix(1e4,dome,tor);
  float cap=min(dt,dome);
  float sr=rs*(1.0+1.8*exp(-q.y/(5.0*uS)))*(0.75+0.25*stemK);
  float stem=max(l-sr,max(-q.y,q.y-Hc))*mix(8.0,1.0,stemK)+ (1.0-stemK)*20.0;
  float sk=length(vec2(l-skirtR*0.6,(q.y-1.2*uS)*2.2))-skirtR*0.32;  sk+= smoothstep(20.0,55.0,A)*skirtR;
  hot=clamp(1.0-length(vec3(q.x,q.y-Hc,q.z))/(max(Rf,1.0)*1.05),0.0,1.0);
  kindW=step(sk,min(cap,stem));
  return min(min(cap,stem),sk);
 }
 float dens(vec3 p,out float hot,out float skirt){
  float d=sdShape(p,hot,skirt); if(d>3.0*uS) return 0.0;
  vec3 q=(p-uCen)/(7.0*uS); q.y-=A*0.05; q.xz+=vec2(sin(q.y*0.9+A*0.15),cos(q.y*0.8-A*0.2))*0.3;
  // billowing cauliflower edges: big lumps that roll with the cap, eroded by sharper ridged detail
  float n=fbm(q+uSeed), b=1.0-abs(vn(q*3.3+uSeed*1.7)*2.0-1.0);
  float v=clamp(-d/(4.5*uS)+(n-0.5)*2.6+(b-0.55)*1.1+0.3,0.0,1.0);
  return v*(skirt>0.5?0.45:1.0)*(0.6+0.4*smoothstep(0.0,1.0,A*3.0))*uFade*(p.y<uCen.y-2.0?0.0:1.0);
 }
 void main(){
  setup(); vec3 ro=cameraPosition, rd=normalize(vW-ro);
  vec3 inv=1.0/rd, t0=(uBMin-ro)*inv, t1=(uBMax-ro)*inv, tmn=min(t0,t1), tmx=max(t0,t1);
  float tn=max(max(tmn.x,tmn.y),max(tmn.z,0.0)), tf=min(min(tmx.x,tmx.y),tmx.z); if(tf<=tn) discard;
  if(uSoft>0.5){ float zs=linZ(texture2D(uSceneDep,gl_FragCoord.xy/uScreen).r); tf=min(tf,zs/max(dot(rd,uCamFwd),1e-3)); if(tf<=tn) discard; }
  float T=1.0; vec3 C=vec3(0.0); float t=tn+h3(vec3(gl_FragCoord.xy,uAge))*1.5, tz=-1.0;
  float heatAll=exp(-A/3.2), capGlow=exp(-A/14.0);
  vec3 L=normalize(uSunDir+vec3(0.0,0.05,0.0));
  for(int i=0;i<64;i++){
   if(float(i)>=uSteps||t>tf||T<0.03) break;
   vec3 p=ro+rd*t; float hot,sk; float sd=sdShape(p,hot,sk);
   if(sd>4.0*uS){ t+=max(sd-3.0*uS,1.0); continue; }
   float st=max(0.9*uS,(tf-tn)/uSteps);
   float d=dens(p,hot,sk);
   if(d>0.001){
    float hs,ss; float sh=dens(p+L*3.0*uS,hs,ss)+dens(p+L*8.0*uS,hs,ss)*0.7;
    float sunT=exp(-sh*1.8);
    float up=clamp((p.y-uCen.y-Hc+rt)/(2.0*rt+1.0),0.0,1.0);   // undersides of the cap sit in their own shadow
    vec3 alb=sk>0.5?vec3(0.52,0.45,0.36):mix(vec3(0.17,0.15,0.14),mix(vec3(0.36,0.31,0.27),vec3(0.62,0.57,0.52),up),clamp((p.y-uCen.y)/(Hc+1.0),0.0,1.0));
    sunT*=mix(0.45,1.0,up*tor+(1.0-tor));
    float heat=clamp(hot*heatAll*1.6+hot*capGlow*0.42,0.0,1.0);
    vec3 glowLit=vec3(1.0,0.42,0.1)*(heatAll*2.4+capGlow*0.35)*pow(smoothstep(1.4,0.0,length(p-uCen-vec3(0.0,Hc,0.0))/max(Rf*1.4,1.0)),2.0);
    vec3 lit=uHdr>0.5?(uSunRad*sunT*0.85+uAmb[2]*0.9+uAmb[3]*0.25)+glowLit*6.0:vec3(max(uSky,0.16))*(0.3+0.85*sunT)+glowLit*1.2;
    vec3 E=bb(heat)*(uHdr>0.5?60.0:4.5)*heat*heat;
    float a=1.0-exp(-d*d*st*0.6);
    C+=T*a*(alb*lit+E); T*=1.0-a; if(tz<0.0&&T<0.92) tz=t;
   }
   t+=st;
  }
  float alpha=1.0-T; if(alpha<0.004) discard;
  // depth of the cloud's visible front, so blocks between you and the cloud hide it (even from inside the volume)
  vec4 zc=projectionMatrix*viewMatrix*vec4(ro+rd*(tz<0.0?min(t,tf):tz),1.0); gl_FragDepthEXT=clamp(zc.z/zc.w*0.5+0.5,0.0,1.0);
  vec3 c=C;
  float fogK=smoothstep(uFar*0.6,uFar*1.6,length(vW-cameraPosition))*0.5;
  if(uHdr>0.5){ c=pow(max(c*uExposure,0.0),vec3(1.0/2.2)); }
  c=mix(c,uFogColor*alpha,fogK);
  gl_FragColor=vec4(c,alpha);
 }`;
const SHELL_FRAG=`uniform float uA,uHdr; varying vec3 vN; varying vec3 vW; void main(){ vec3 V=normalize(cameraPosition-vW); float f=pow(1.0-abs(dot(normalize(vN),V)),2.2); float a=f*uA; gl_FragColor=vec4(vec3(0.92,0.95,1.0)*a*(uHdr>0.5?1.6:1.0),a*0.8); }`;
const SHELL_VERT=`varying vec3 vN; varying vec3 vW; void main(){ vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const RING_FRAG=`uniform float uA,uHdr; varying vec2 vUv; void main(){ float r=vUv.x; float edge=smoothstep(0.0,0.6,r)*smoothstep(1.0,0.8,r); float a=edge*uA; gl_FragColor=vec4(vec3(1.0,0.92,0.8)*a*(uHdr>0.5?2.0:1.0),a*0.5); }`;
const RING_VERT=`varying vec2 vUv; void main(){ vUv=vec2(length(position.xy)>0.0?(length(position.xy)-0.86)/0.14:0.0,0.0); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const nukes=[];
function startNukeFx(b,Y,o={}){
 const s=Y.fx,cen=new THREE.Vector3(b.x+.5,b.y+(Y.nc?.5:-b.r*.25),b.z+.5),W=10*s*1.75*2.8+14,H=10*s*.9+105*s+10*s*3.2+30;
 const U2={uCen:{value:cen.clone()},uAge:{value:0},uS:{value:s},uSeed:{value:(b.s%1000)/37},uHdr:{value:0},uExposure:U.uExposure,uSunDir:sky.domeU.uSun,uSunRad:U.uSunRad,uAmb:U.uAmb,uSky:U.uSky,uFogColor:U.uFogColor,
  uSoft:SP_SOFT,uSceneDep:U.uSceneDep,uScreen:U.uScreen,uNearFar:U.uNearFar,uCamFwd:{value:new THREE.Vector3()},uFade:{value:1},uSteps:{value:40},uFar:{value:300},uBMin:{value:new THREE.Vector3(cen.x-W,cen.y-4,cen.z-W)},uBMax:{value:new THREE.Vector3(cen.x+W+30,cen.y+H,cen.z+W)}};
 const box=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.ShaderMaterial({uniforms:U2,vertexShader:NUKE_VERT,fragmentShader:NUKE_FRAG,transparent:true,depthWrite:false,side:THREE.BackSide,depthTest:true,extensions:{fragDepth:true},
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation}));
 const bmin=U2.uBMin.value,bmax=U2.uBMax.value;box.scale.set(bmax.x-bmin.x,bmax.y-bmin.y,bmax.z-bmin.z);box.position.set((bmin.x+bmax.x)/2,(bmin.y+bmax.y)/2,(bmin.z+bmax.z)/2);box.frustumCulled=false;box.renderOrder=6;scene.add(box);SP_LATE.push(box);
 const shU={uA:{value:0},uHdr:{value:0}},shell=new THREE.Mesh(new THREE.SphereGeometry(1,40,20),new THREE.ShaderMaterial({uniforms:shU,vertexShader:SHELL_VERT,fragmentShader:SHELL_FRAG,transparent:true,depthWrite:false}));
 shell.position.copy(cen);shell.position.y+=7.5*s*.9;shell.renderOrder=7;scene.add(shell);
 const rU={uA:{value:0},uHdr:{value:0}},ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,128,1),new THREE.ShaderMaterial({uniforms:rU,vertexShader:RING_VERT,fragmentShader:RING_FRAG,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.set(cen.x,surfaceAt(cen.x,cen.z)+1.2,cen.z);ring.renderOrder=7;scene.add(ring);
 const n={b,Y,s,cen,age:0,box,U:U2,shell,shU,ring,rU,hit:new Set(),playerHit:false,dustA:0,emberT:0,o,flashK:0};
 nukes.push(n);
 // t=0: the gamma pulse and the heat flash reach you instantly
 const pp=player.pos,d=Math.hypot(pp.x-cen.x,pp.y-cen.y,pp.z-cen.z),fb=new THREE.Vector3(cen.x,cen.y+7.5*s,cen.z),los=blastSees(fb.x,fb.y,fb.z,pp.x,pp.y+1.6,pp.z);
 camera.getWorldDirection(_gf);const toward=_gf.dot(_gv.copy(fb).sub(camera.position).normalize());
 n.flashK=clamp((toward*.5+.6)*(1-d/2400),0,1.1)*(los?1:.18);
 if(los&&d<b.R*1.5&&player.mode!=='creative'){addRads((Y.nc?30:70)*(1-d/(b.R*1.5)),true);if(d<b.R*1.25&&!player.effects?.fire_resistance)player.fire=Math.max(player.fire||0,5);}
 boomInit();const P=boomPart;
 for(let i=0;i<220*s;i++){const [dx,dy,dz]=_bxDir(.15),v=(20+Math.random()*50)*s;P({x:fb.x,y:fb.y,z:fb.z,vx:dx*v,vy:dy*v+10,vz:dz*v,kind:2,heat:1,cool:.35+Math.random()*.5,size:.12+Math.random()*.25,life:2+Math.random()*4,drag:.5,grav:9});}
 for(let i=0;i<60*s;i++){const [dx,dy,dz]=_bxDir(.3),v=(6+Math.random()*16)*s;P({x:fb.x+dx*4*s,y:fb.y+dy*4*s,z:fb.z+dz*4*s,vx:dx*v,vy:dy*v,vz:dz*v,kind:0,heat:1,cool:.5+Math.random()*.6,size:3*s,grow:6*s,growK:1.5,life:5+Math.random()*4,drag:2.2,rise:1.5,op:.9});}
}
const _gv=new THREE.Vector3();
function updateNukes(dt){
 let flash=0,light=null,lightW=0;const hdr=shadersOn();
 for(let i=nukes.length-1;i>=0;i--){const n=nukes[i];n.age+=dt;const a=n.age,s=n.s,U2=n.U,b=n.b,cen=n.cen;
  U2.uAge.value=a;U2.uHdr.value=hdr?1:0;camera.getWorldDirection(U2.uCamFwd.value);U2.uSteps.value=hdr&&spTier?.()?.refl?52:36;U2.uFar.value=CONFIG.renderDistance*16;
  U2.uFade.value=1-THREE.MathUtils.smoothstep(a,150,240);
  // the box is drawn from inside when the camera is in it
  const bm=U2.uBMin.value,bx=U2.uBMax.value,cp=camera.position,inside=cp.x>bm.x&&cp.x<bx.x&&cp.y>bm.y&&cp.y<bx.y&&cp.z>bm.z&&cp.z<bx.z;
  n.box.material.side=inside?THREE.BackSide:THREE.FrontSide;
  const fbY=cen.y+10*s*.9+105*s*(1-Math.exp(-a/12));
  // flash on the screen and in the world
  flash=Math.max(flash,n.flashK*(a<.07?1:Math.exp(-(a-.07)*2.2)));
  const w=(a<.2?1:Math.exp(-(a-.2)*1.1))*900*s+Math.exp(-a/12)*60*s;if(w>lightW){lightW=w;light=[cen.x,fbY,cen.z];}
  // condensation shell and the ground shock ring
  const shockR=a*SHOCK_SPEED;n.shell.scale.setScalar(7.5*s*1.3+a*SHOCK_SPEED*.45);n.shU.uA.value=a<.12?a/.12*.7:Math.max(0,.7*(1-(a-.12)/2.2));n.shU.uHdr.value=hdr?1:0;n.shell.visible=n.shU.uA.value>.01;
  n.ring.scale.setScalar(Math.max(.1,shockR));n.rU.uA.value=Math.max(0,1-shockR/(b.R*3))*.9;n.rU.uHdr.value=hdr?1:0;n.ring.visible=n.rU.uA.value>.01;
  // a wall of dust racing out along the ground with the shock front
  if(shockR<b.R*2.4){n.dustA+=dt*90*s;boomInit();while(n.dustA>=1){n.dustA--;const ang=Math.random()*6.283,x=cen.x+Math.cos(ang)*shockR,z=cen.z+Math.sin(ang)*shockR,gy=surfaceAt(x,z);
   if(Math.abs(gy-cen.y)>40)continue;boomPart({x,y:gy+1+Math.random()*2,z,vx:Math.cos(ang)*20,vy:2+Math.random()*3,vz:Math.sin(ang)*20,kind:1,size:2*s,grow:(5+Math.random()*5)*s,growK:1,life:3+Math.random()*3,drag:1.4,op:.55});}}
  // embers rain back down and drift up from the scorched ground for a while
  n.emberT-=dt;if(a<40&&n.emberT<=0){n.emberT=.05;boomInit();const ang=Math.random()*6.283,r=Math.random()*Math.max(4,b.R*.6),x=cen.x+Math.cos(ang)*r,z=cen.z+Math.sin(ang)*r;boomPart({x,y:surfaceAt(x,z)+1,z,vx:(Math.random()-.5),vy:1.5+Math.random()*2,vz:(Math.random()-.5),kind:2,heat:.8,cool:.6,size:.06,life:2+Math.random()*2,drag:.4,rise:1.2});}
  // the shock reaches you: thump, shake, damage, knockback, ringing ears
  const pp=player.pos,pd=Math.hypot(pp.x-cen.x,pp.z-cen.z);
  if(!n.playerHit&&shockR>=pd){n.playerHit=true;nukeSound(pd,b.R/14,false);
   const k=Math.max(0,1-pd/(b.R*2.4));boomFx.trauma=Math.min(2,boomFx.trauma+k*2.2+.15);if(k>0)sfx.deafen?.(Math.min(1,k*1.5));
   if(k>0&&['playing','inventory','chat'].includes(gameState)){const los=blastSees(cen.x,cen.y+6*s,cen.z,pp.x,pp.y+1,pp.z),dmg=nukeDamage(pd,b,los);
    if(dmg>0&&player.mode!=='creative'){if(b.k==='tactical'&&!los)toast('The shelter held!');damage(dmg,'nuke');}
    if(!(player.mode==='creative'&&player.flying)){const l=pd||1;player.vel.x+=(pp.x-cen.x)/l*k*(los?30:10);player.vel.z+=(pp.z-cen.z)/l*k*(los?30:10);player.vel.y=Math.max(player.vel.y,k*(los?11:4));}
    if(b.k==='tactical'&&player.health>0&&gameState!=='dead')setTimeout(()=>{if(player.health>0&&world.dimension==='groundzero')awardAdvancement('Duck and Cover',B.sandbags);},400);}}
  if(net.role!=='client')for(const e of entities){if(e.dead||n.hit.has(e))continue;const ed=Math.hypot(e.pos.x-cen.x,e.pos.z-cen.z);if(ed>shockR)continue;n.hit.add(e);if(n.o.spare===e)continue;
   const los=blastSees(cen.x,cen.y+6*s,cen.z,e.pos.x,e.pos.y+1,e.pos.z),dmg=nukeDamage(ed,b,los);if(dmg>0&&!MOB_DEFS[e.kind].boss){e.hurt=0;hurtMob(e,dmg);const l=ed||1,k=Math.max(0,1-ed/(b.R*2));e.knockX=(e.pos.x-cen.x)/l*k*20;e.knockZ=(e.pos.z-cen.z)/l*k*20;}}
  // the afterwind pulls loose dust (and you) back toward ground zero
  if(a>5&&a<15&&pd<b.R*1.4&&!player.flying&&gameState==='playing'){const l=pd||1;player.vel.x-=(pp.x-cen.x)/l*dt*6;player.vel.z-=(pp.z-cen.z)/l*dt*6;}
  if(a>240){scene.remove(n.box,n.shell,n.ring);SP_LATE.splice(SP_LATE.indexOf(n.box)>>>0,1);n.box.material.dispose();n.box.geometry.dispose();n.shell.material.dispose();n.ring.material.dispose();nukes.splice(i,1);}
 }
 if(radHud.flash)setStyle(radHud.flash,'opacity',flash>.005?flash.toFixed(3):'0');
 if(light&&lightW>.5){const cur=U.uBoom.value.w;if(lightW*.002>cur)U.uBoom.value.set(light[0],light[1],light[2],lightW*.002);}
 // without the shader pack, the whole world washes out in the flash and glows orange after
 nukeTint=flash;
}
let nukeTint=0;
function nukeDamage(d,b,los){const r=Math.max(b.r,4);let dmg=d<r?500:d<b.R?lerp(140,24,(d-r)/(b.R-r)):d<b.R*2.2?lerp(24,0,(d-b.R)/(b.R*1.2)):0;if(b.k==='tactical')dmg=d<b.R*1.2?30:0;return los?dmg:dmg*(b.k==='tactical'?0:.3);}
// Ground Zero's sky and the flash wash in the plain renderer
{const _us=updateSky;updateSky=function(dt,camPos){
 if(world.dimension==='groundzero'){
  for(const cloud of sky.clouds)cloud.visible=false;sky.group.visible=true;sky.group.position.copy(camPos);sky.sun.visible=true;sky.moon.visible=false;
  const sd=_sunDir.set(.55,.22,-.8).normalize();sky.sun.position.copy(sd).multiplyScalar(450);sky.sun.lookAt(camPos);
  sky.domeU.uTop.value.setRGB(.36,.27,.17);sky.domeU.uHor.value.setRGB(.78,.55,.3);sky.domeU.uSun.value.copy(sd);sky.domeU.uGlow.value.setRGB(1,.62,.3);sky.domeU.uGlowAmt.value=.75;sky.starMat.opacity=0;
  U.uSky.value=.78;U.uSkyTint.value.setRGB(1,.84,.64);U.uAmbient.value=.2;U.uFogColor.value.copy(sky.domeU.uHor.value);scene.background.copy(sky.domeU.uHor.value);if(!player.eyeInWater){const R=CONFIG.renderDistance*16;U.uFog.value.set(R*.3,R*.85);}sfx.rain(0);sfx.update(dt);
 }else _us(dt,camPos);
 if(nukeTint>.01){const k=Math.min(1,nukeTint);U.uSky.value=lerp(U.uSky.value,1,k);U.uSkyTint.value.lerp(_tmpC.setRGB(1.6,1.5,1.35),k*.8);U.uAmbient.value=Math.max(U.uAmbient.value,k*.9);}
 for(const n of nukes){const g=Math.exp(-n.age/18)*Math.max(0,1-Math.hypot(camPos.x-n.cen.x,camPos.z-n.cen.z)/900)*.5;if(g>.01){U.uFogColor.value.lerp(_tmpC.setRGB(.85,.45,.22),g);if(world.dimension!=='groundzero')scene.background.lerp(_tmpC,g*.6);}}
};}
function settleZeroSpawn(){const a=gen.arrival||{x:.5,y:60,z:150.5};player.pos.set(a.x,a.y+.001,a.z);player.vel.set(0,0,0);player.yaw=0;player.pitch=0;player.fallStart=null;spawnPending=false;gateState.mustLeave=true;}

/* ---- the Fission Gate: a 4×5 lead-block frame lit with a uranium fuel rod ---- */
const gateState={time:0,mustLeave:false,cooldown:0,hum:0};
const gateCells={cells:new Map(),bombs:new Set(),pads:new Set(),dirty:true,mesh:null};
function gateFrame(x,y,z,axis,lit=true){
 if(y<1||y+4>=CH)return null;
 for(let h=0;h<5;h++)for(let w=0;w<4;w++){const id=world.getBlock(x+(axis===0?w:0),y+h,z+(axis===1?w:0));
  if((h===0||h===4)&&(w===0||w===3)){if(id<0)return null;continue;}
  const edge=h===0||h===4||w===0||w===3;if(edge?id!==B.lead_block:lit?id!==B.fission_gate:id!==0&&id!==B.fission_gate)return null;}
 return {x,y,z,axis};}
function findGate(x,y,z,lit=true){for(let axis=0;axis<2;axis++)for(let h=0;h<5;h++)for(let w=0;w<4;w++){const f=gateFrame(x-(axis===0?w:0),y-h,z-(axis===1?w:0),axis,lit);if(f)return f;}return null;}
let gateEditing=false;
function lightGate(x,y,z){const f=findGate(x,y,z,false);if(!f)return false;gateEditing=true;for(let h=1;h<4;h++)for(let w=1;w<3;w++)world.setBlock(f.x+(f.axis===0?w:0),f.y+h,f.z+(f.axis===1?w:0),B.fission_gate);gateEditing=false;
 sfxAtomic('core',x,y,z);boomInit();for(let k=0;k<60;k++)boomPart({x:f.x+(f.axis===0?2:.5)+(Math.random()-.5)*2,y:f.y+1+Math.random()*3,z:f.z+(f.axis===1?2:.5)+(Math.random()-.5)*2,vy:Math.random()*2,kind:5,size:.1+Math.random()*.1,life:1+Math.random(),drag:1});
 toast('The Fission Gate opens. Ground Zero lies beyond.');return true;}
function invalidateGate(x,y,z){if(gateEditing)return;gateEditing=true;const q=[[x,y,z],...FLUID_DIR.map(d=>[x+d[0],y+d[1],z+d[2]])],seen=new Set();
 for(let i=0;i<q.length&&i<128;i++){const [a,b,c]=q[i],k=posKey(a,b,c);if(seen.has(k))continue;seen.add(k);if(world.getBlock(a,b,c)!==B.fission_gate||findGate(a,b,c))continue;world.setBlock(a,b,c,0);for(const d of FLUID_DIR)q.push([a+d[0],b+d[1],c+d[2]]);}gateEditing=false;}
// track special blocks as chunks load and as blocks change: gate cells, bombs, launch pads
{const _sb=world.setBlock;world.setBlock=function(x,y,z,id,record=true){const old=this.getBlock(x,y,z);_sb.call(this,x,y,z,id,record);if(old===id||old<0)return;
 const k=posKey(x,y,z);
 if(old===B.fission_gate){gateCells.cells.delete(k);gateCells.dirty=true;}if(id===B.fission_gate){gateCells.cells.set(k,{x,y,z});gateCells.dirty=true;}
 if(id===B.atomic_bomb)gateCells.bombs.add(k);if(id===B.launch_pad)gateCells.pads.add(k);
 if((old===B.lead_block||old===B.fission_gate)&&id!==old)invalidateGate(x,y,z);};}
function scanChunkSpecials(c){const d=c.data,ox=c.cx*16,oz=c.cz*16;let any=false;for(let i=0;i<d.length;i++){const id=d[i];if(id===B.fission_gate||id===B.atomic_bomb||id===B.launch_pad){const k=posKey(ox+(i&15),i>>8,oz+((i>>4)&15));
 if(id===B.fission_gate){gateCells.cells.set(k,{x:ox+(i&15),y:i>>8,z:oz+((i>>4)&15)});any=true;}else if(id===B.atomic_bomb)gateCells.bombs.add(k);else gateCells.pads.add(k);}}if(any)gateCells.dirty=true;}
const GATE_VERT=`attribute float aAxis; attribute vec2 aC; varying vec2 vP; varying vec2 vC; varying vec3 vW; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.0); vW=w.xyz; vP=aAxis<0.5?w.xy:w.zy; vC=aC; gl_Position=projectionMatrix*viewMatrix*w; }`;
const GATE_FRAG=`uniform float uTime,uHdr,uExposure; varying vec2 vP; varying vec2 vC; varying vec3 vW;
 float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
 float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
 void main(){ vec2 q=vP-vC; q.y*=0.66; float r=length(q),a=atan(q.y,q.x);
  float sw=n2(vec2(a*2.0+uTime*0.6-r*4.0,r*3.0-uTime*1.4))*0.6+n2(vec2(a*5.0-uTime,r*9.0+uTime*2.3))*0.4;
  float rings=0.5+0.5*sin(r*18.0-uTime*6.0+sw*4.0);
  float spark=step(0.985,h2(floor(vP*16.0)+floor(uTime*8.0)));
  vec3 col=mix(vec3(0.05,0.25,0.9),vec3(0.55,0.9,1.0),sw*rings)+vec3(spark)*0.8;
  float core=exp(-r*r*2.5)*0.8; col+=vec3(0.7,0.95,1.0)*core;
  vec3 E=col*(0.55+0.45*rings)*(uHdr>0.5?7.0:1.0);
  vec3 o=uHdr>0.5?pow(max(E*pow(uExposure,0.4),0.0),vec3(1.0/2.2)):E; gl_FragColor=vec4(o,0.85); }`;
const _gateM=new THREE.Matrix4();
function rebuildGateMesh(){
 if(gateCells.mesh){scene.remove(gateCells.mesh);gateCells.mesh.geometry.dispose();gateCells.mesh=null;}
 const cells=[...gateCells.cells.values()].filter(c=>Math.abs(c.x-player.pos.x)<96&&Math.abs(c.z-player.pos.z)<96&&world.getBlock(c.x,c.y,c.z)===B.fission_gate);gateCells.dirty=false;if(!cells.length)return;
 const g=new THREE.PlaneGeometry(1,1);const ax=new Float32Array(cells.length),cc=new Float32Array(cells.length*2);
 const mat=gateCells.mat||(gateCells.mat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uHdr:{value:0},uExposure:U.uExposure},vertexShader:GATE_VERT,fragmentShader:GATE_FRAG,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));
 const m=new THREE.InstancedMesh(g,mat,cells.length);
 cells.forEach((c,i)=>{const alongZ=world.getBlock(c.x,c.y,c.z-1)===B.fission_gate||world.getBlock(c.x,c.y,c.z+1)===B.fission_gate||world.getBlock(c.x,c.y,c.z-1)===B.lead_block&&world.getBlock(c.x,c.y,c.z+1)===B.lead_block;ax[i]=alongZ?1:0;const f=findGate(c.x,c.y,c.z);cc[i*2]=f?(alongZ?f.z:f.x)+2:(alongZ?c.z:c.x)+.5;cc[i*2+1]=f?f.y+2.5:c.y+.5;
  _gateM.makeRotationY(alongZ?Math.PI/2:0);_gateM.setPosition(c.x+.5,c.y+.5,c.z+.5);m.setMatrixAt(i,_gateM);});
 g.setAttribute('aAxis',new THREE.InstancedBufferAttribute(ax,1));g.setAttribute('aC',new THREE.InstancedBufferAttribute(cc,2));m.frustumCulled=false;m.renderOrder=3;scene.add(m);gateCells.mesh=m;
}
function tickGates(dt){
 gateState.cooldown=Math.max(0,gateState.cooldown-dt);
 if(gateCells.dirty||(entityClock.tick%40===0&&gateCells.cells.size))rebuildGateMesh();
 if(gateCells.mat)gateCells.mat.uniforms.uHdr.value=shadersOn()?1:0;
 const p=player.pos;let inGate=false;for(const dy of [.1,1.1])if(world.getBlock(Math.floor(p.x),Math.floor(p.y+dy),Math.floor(p.z))===B.fission_gate)inGate=true;
 // motes and hum near any open gate
 let nd=1e9;for(const c of gateCells.cells.values()){const d=Math.abs(c.x-p.x)+Math.abs(c.z-p.z)+Math.abs(c.y-p.y);if(d<nd)nd=d;if(d<40&&Math.random()<dt*2.5){boomInit();boomPart({x:c.x+Math.random(),y:c.y+Math.random(),z:c.z+Math.random(),vx:(Math.random()-.5)*.4,vy:.3+Math.random()*.4,vz:(Math.random()-.5)*.4,kind:5,size:.04+Math.random()*.05,life:1.5+Math.random(),drag:.5});}}
 const hum=auLoop('gatehum',r=>{const o=r.ctx.createOscillator();o.type='sine';o.frequency.value=82;const o2=r.ctx.createOscillator();o2.type='triangle';o2.frequency.value=123.5;const g=r.ctx.createGain();g.gain.value=0;o.connect(g);o2.connect(g);g.connect(r.master);o.start();o2.start();return {g,r};});
 if(hum)hum.g.gain.setTargetAtTime(nd<20?.06*(1-nd/20)+(inGate?.05:0):0,hum.r.ctx.currentTime,.3);
 if(!inGate){gateState.time=0;gateState.mustLeave=false;if(radHud.gate)setStyle(radHud.gate,'opacity','0');return;}
 if(gateState.mustLeave||gateState.cooldown>0||gameState!=='playing')return;
 gateState.time+=dt;
 if(!radHud.gate){radHud.gate=el('div',null,{position:'fixed',inset:0,pointerEvents:'none',zIndex:5,background:'radial-gradient(ellipse at center,rgba(120,220,255,.25),rgba(20,90,255,.85))',opacity:0},document.body);}
 setStyle(radHud.gate,'opacity',String(Math.min(1,gateState.time/1.8).toFixed(2)));
 const dim=world.dimension||'overworld';
 if(gateState.time>=(player.mode==='creative'?.15:1.8)){gateState.time=0;
  if(dim!=='overworld'&&dim!=='groundzero'){toast('The gate only reaches Ground Zero from the Overworld');gateState.cooldown=3;gateState.mustLeave=true;return;}
  if(net.role==='client'){toast('Only the host can lead everyone through the gate');gateState.cooldown=3;gateState.mustLeave=true;return;}
  toast(dim==='overworld'?'Entering Ground Zero…':'Returning home…');gateState.mustLeave=true;gateState.cooldown=3;
  if(!switchDimension(dim==='overworld'?'groundzero':'overworld',null,'gate')){gateState.cooldown=2;}
  setTimeout(()=>{if(radHud.gate)setStyle(radHud.gate,'opacity','0');},600);}
}

/* ---- 57h. launch pads, launch consoles and ICBM flights ---- */
const SILO_LOOT={rolls:[4,7],items:[[B.rifle_ammo,6,16,20],[B.pistol_ammo,8,20,18],[B.shotgun_shells,4,10,10],[B.heavy_rounds,3,8,6],[B.frag_grenade,1,3,8],[B.steel_ingot,2,6,14],[B.receiver,1,1,5],[B.gun_barrel,1,2,5],
 [B.rad_away,1,2,8],[B.launch_key,1,1,4],[B.weapons_grade_uranium,1,1,2],[B.pistol,1,1,3],[B.combat_chestplate,1,1,2],[B.combat_helmet,1,1,2],[B.geiger_counter,1,1,3],[B.bread,2,4,8],[B.rocket,1,2,3],[B.brass_casing,8,24,8]]};
const ZERO_LOOT={rolls:[4,8],items:[[B.rad_away,1,3,14],[B.du_rounds,3,8,6],[B.uranium_cell,2,4,4],[B.enriched_uranium,1,3,6],[B.fuel_rod,1,1,3],[B.hazmat_helmet,1,1,3],[B.hazmat_chestplate,1,1,3],[B.hazmat_leggings,1,1,3],[B.hazmat_boots,1,1,3],
 [B.rifle_ammo,8,20,16],[B.shotgun_shells,4,12,10],[B.frag_grenade,1,4,10],[B.rocket,1,3,6],[B.steel_ingot,3,8,10],[B.cooked_beef,2,5,10],[B.golden_apple,1,1,3],[B.smg,1,1,2],[B.shotgun,1,1,2],[B.combat_leggings,1,1,2],[B.combat_boots,1,1,2]]};
function rollLoot(tab,x,y,z){const R=mulberry32(world.seed^Math.imul(x,0x2c1b3c6d)^Math.imul(z,0x297a2d39)^Math.imul(y,0x1b56c4e9)^0xa70),out=new Array(27).fill(null),items=tab.items.filter(i=>i[0]),tot=items.reduce((a,b)=>a+b[3],0);
 const rolls=tab.rolls[0]+((R()*(tab.rolls[1]-tab.rolls[0]+1))|0);
 for(let n=0;n<rolls;n++){let r=R()*tot,pick=items[0];for(const it of items)if((r-=it[3])<0){pick=it;break;}
  const st=makeStack(pick[0],Math.min(maxStack(pick[0]),pick[1]+((R()*(pick[2]-pick[1]+1))|0)));const max=ITEMS[pick[0]]?.durability;if(max)st.d=Math.max(1,Math.round(max*(.4+R()*.6)));if(GUNS[pick[0]])st.en={mag:0};
  let slot=(R()*27)|0;for(let k=0;k<27&&out[slot];k++)slot=(slot+7)%27;out[slot]=st;}
 return out;}
const structureHere=(x,y,z)=>gen?.structureAt?.(x,y,z)||(world.dimension==='groundzero'?'zero':null);
{const _gc=getContainer;getContainer=function(x,y,z,type){
 const k=posKey(x,y,z),fresh=!world.containers.has(k);
 if(fresh&&type==='launchpad'){const c={type,slots:[null],burn:0,burnMax:0,cook:0,x,y,z};world.containers.set(k,c);
  const li=(x&15)+((z&15)<<4)+(y<<8);if(structureHere(x,y,z)==='silo'&&!world.edits.get(ckey(x>>4,z>>4))?.has(li))c.slots[0]=makeStack(B.icbm,1);return c;}
 if(fresh&&type==='console'){const c={type,slots:[null],burn:0,burnMax:0,cook:0,x,y,z,owner:''};world.containers.set(k,c);return c;}
 const c=_gc(x,y,z,type);
 if(fresh&&type==='chest'&&world.get(x>>4,z>>4)?.data){const id=world.getBlock(x,y,z),li=(x&15)+((z&15)<<4)+(y<<8);
  if((id===B.ammo_crate||id>=B.chest&&id<B.chest+4)&&!world.edits.get(ckey(x>>4,z>>4))?.has(li)){const st=structureHere(x,y,z);if(st==='silo')c.slots=rollLoot(SILO_LOOT,x,y,z);else if(st==='zero'||st==='arena')c.slots=rollLoot(ZERO_LOOT,x,y,z);}}
 return c;};}
// ---- the ICBM model: a white body on a booster stage, red nose, black fins and nozzle
const ICBM_SPEC={parts:[
 {id:'boost',box:[-10,0,-10,20,44,20],c:[176,180,184],f:{sides:(P,w,h)=>{rectP(P,0,0,w,2,[60,62,64]);rectP(P,0,h-3,w,3,[40,42,44]);for(let x=0;x<w;x+=4)rectP(P,x,h-12,2,6,[30,30,32]);}}},
 {id:'body',box:[-8,44,-8,16,132,16],c:[236,238,240],n:6,f:{sides:(P,w,h,R,f)=>{rectP(P,0,4,w,2,[30,30,32]);rectP(P,0,h-30,w,3,[200,40,30]);if(f==='front'){rectP(P,6,40,4,40,[30,30,32]);for(let y=90;y<104;y+=3)rectP(P,5,y,6,1,[60,60,64]);}if(f==='back'||f==='front')for(let y=10;y<h;y+=22)rectP(P,0,y,w,1,[200,204,208]);}}},
 {id:'n1',box:[-6.5,176,-6.5,13,12,13],c:[232,234,236]},{id:'n2',box:[-4.5,188,-4.5,9,10,9],c:[226,228,230]},{id:'n3',box:[-2.5,198,-2.5,5,8,5],c:[200,40,30]},{id:'tip',box:[-1,206,-1,2,5,2],c:[160,30,24]},
 {id:'noz',box:[-6,-7,-6,12,7,12],c:[50,50,54],f:{bottom:(P,w,h)=>rectP(P,2,2,w-4,h-4,[16,14,14])}},
 ...[0,1,2,3].map(i=>({id:'fin'+i,pivot:[0,0,0],rot:[0,i*Math.PI/2,0],box:[-1,0,10,2,32,12],c:[36,38,40],f:{sides:(P,w,h)=>rectP(P,0,0,w,2,[200,40,30])}})),
]};
const padMissiles=new Map(),icbms=[];let _flameMat=null;
function flameMat(){return _flameMat||(_flameMat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uK:{value:1},uHdr:{value:0},uExposure:U.uExposure},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,side:THREE.DoubleSide,
 vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
 fragmentShader:`uniform float uTime,uK,uHdr,uExposure; varying vec2 vUv; void main(){ float y=vUv.y; float n=fract(sin(dot(floor(vec2(vUv.x*12.0,y*30.0-uTime*40.0)),vec2(12.9,78.2)))*43758.5); float core=pow(max(0.0,1.0-abs(vUv.x-0.5)*2.0),2.0);
  float a=pow(y,1.6)*core*(0.75+0.25*n); vec3 c=mix(vec3(1.0,0.35,0.05),vec3(1.0,0.95,0.8),pow(y,4.0))*a*uK; vec3 E=c*(uHdr>0.5?30.0:1.6); gl_FragColor=vec4(uHdr>0.5?pow(E*pow(uExposure,0.4),vec3(1.0/2.2)):E,0.0); }`}));}
function icbmModel(){const m=instantiateSkin('icbm',ICBM_SPEC);const fl=new THREE.Mesh(new THREE.ConeGeometry(.55,7,16,1,true),flameMat());fl.rotation.x=Math.PI;fl.position.y=-3.9;fl.visible=false;m.inner.add(fl);m.flame=fl;return m;}
function tickPadMissiles(){
 const seen=new Set();
 for(const k of gateCells.pads){const [x,y,z]=k.split(',').map(Number);if(world.getBlock(x,y,z)!==B.launch_pad){if(world.getBlock(x,y,z)>=0)gateCells.pads.delete(k);continue;}
  const c=getContainer(x,y,z,'launchpad');if(c.slots[0]?.id!==B.icbm||c.launching)continue;seen.add(k);
  let m=padMissiles.get(k);if(!m){m=icbmModel();m.g.position.set(x+.5,y+1,z+.5);scene.add(m.g);padMissiles.set(k,m);}
  const L=lightAt(x+.5,y+4,z+.5);m.mat.color.setRGB(Math.max(.25,L),Math.max(.25,L),Math.max(.25,L));}
 for(const [k,m] of padMissiles)if(!seen.has(k)){scene.remove(m.g);padMissiles.delete(k);}
}
function nearestLoadedPad(x,y,z,range=48){let best=null,bd=range*range;for(const k of gateCells.pads){const [px,py,pz]=k.split(',').map(Number);const d=(px-x)**2+(py-y)**2+(pz-z)**2;if(d>bd||world.getBlock(px,py,pz)!==B.launch_pad)continue;const c=getContainer(px,py,pz,'launchpad');if(c.slots[0]?.id!==B.icbm||c.launching)continue;bd=d;best=c;}return best;}
function buildPadGui(panel){
 label(panel,8,7,'Launch Pad');addSlot(panel,80,24,{arr:guiData.slots,i:0,kind:'pad_missile'},true,iconURL(B.icbm));
 label(panel,8,54,guiData.slots[0]?.id===B.icbm?'Missile on the pad. Fire it from a Launch Console within 48 blocks.':'Load an ICBM (assemble one at the Armory).').style.fontSize=g(6.5);
 addInvSlots(panel,8,66);
}
function buildConsoleGui(panel){
 const c=guiData;label(panel,8,7,'Launch Console');
 if(!$('consoleCss')){const st=document.createElement('style');st.id='consoleCss';st.textContent=`.crt{position:absolute;background:#071a0c;border:var(--g) solid #000;box-shadow:inset 0 0 calc(var(--g)*6) #000,inset var(--g) var(--g) 0 #123;color:#7dff8a;font-size:calc(var(--g)*6.5);line-height:calc(var(--g)*8);padding:calc(var(--g)*3);box-sizing:border-box;text-shadow:0 0 calc(var(--g)*2) #2f8;background-image:repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 1px,transparent 1px 3px)}
  .crt input{width:calc(var(--g)*34);background:#020a04;border:var(--g) solid #2a5a30;color:#9fffaa;font:inherit;padding:0 calc(var(--g)*2)}.crt .wp{cursor:pointer;color:#c8ffcf;text-decoration:underline}.lb{position:absolute;height:calc(var(--g)*20);font-size:calc(var(--g)*8);border:var(--g) solid #000;cursor:pointer;color:#fff;text-shadow:var(--g) var(--g) 0 #000}
  .lb.arm{background:linear-gradient(#e2b636,#a87a12);box-shadow:inset var(--g) var(--g) 0 #ffe27a}.lb.fire{background:linear-gradient(#d23a2a,#7a120a);box-shadow:inset var(--g) var(--g) 0 #ff8a7a}.lb[disabled]{filter:grayscale(1) brightness(.6);cursor:default}`;document.head.appendChild(st);}
 addSlot(panel,10,24,{arr:c.slots,i:0,kind:'launch_key'},false,iconURL(B.launch_key));label(panel,30,26,'Key').style.fontSize=g(6);
 const [tx,tz]=(c.owner||'').split(',').map(Number),pad=nearestLoadedPad(c.x,c.y,c.z);
 const crt=el('div','crt',{left:g(52),top:g(18),width:g(154),height:g(80)},panel);
 crt.innerHTML=`<div>${pad?`MISSILE READY · PAD ${pad.x} ${pad.y} ${pad.z}`:'NO MISSILE ON A PAD WITHIN 48'}</div><div>TARGET X <input id="ctX" value="${Number.isFinite(tx)?tx:Math.round(c.x+400)}"> Z <input id="ctZ" value="${Number.isFinite(tz)?tz:Math.round(c.z)}"></div><div id="ctInfo"></div><div id="ctWp"></div>`;
 const ix=crt.querySelector('#ctX'),iz=crt.querySelector('#ctZ'),info=crt.querySelector('#ctInfo');
 const upd=()=>{const X=Math.round(+ix.value),Z=Math.round(+iz.value);if(!Number.isFinite(X)||!Number.isFinite(Z)){info.textContent='ENTER COORDINATES';return;}c.owner=X+','+Z;const D=Math.hypot(X-c.x,Z-c.z);
  info.innerHTML=`RANGE ${Math.round(D)} · FLIGHT ${Math.round(icbmFlightTime(D))} S${D<160?' · <span style="color:#ff6a5a">DANGER CLOSE</span>':''}`;};
 for(const inp of [ix,iz]){inp.oninput=upd;inp.onmousedown=e=>e.stopPropagation();inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')closeGui();};}upd();
 const wps=(world.waypoints?.[world.dimension||'overworld']||[]).slice(0,4),wl=crt.querySelector('#ctWp');if(wps.length){wl.innerHTML='WAYPOINTS: ';wps.forEach(w=>{const a=el('span','wp',{marginRight:g(4)},wl,(w.name||'•').slice(0,10));a.onmousedown=e=>{e.stopPropagation();ix.value=Math.round(w.x);iz.value=Math.round(w.z);upd();};});}
 const armB=el('button','lb arm',{left:g(52),top:g(102),width:g(72)},panel,c.burn>0?'DISARM':'ARM');
 const fireB=el('button','lb fire',{left:g(130),top:g(102),width:g(76)},panel,'LAUNCH');
 const ok=c.slots[0]?.id===B.launch_key&&!!pad;armB.disabled=!ok;fireB.disabled=!(ok&&c.burn>0);
 armB.onmousedown=e=>{e.stopPropagation();c.burn=c.burn>0?0:1;sfxAtomic(c.burn?'lock':'beep');buildGui();};
 fireB.onmousedown=e=>{e.stopPropagation();const [X,Z]=(c.owner||'').split(',').map(Number);if(!Number.isFinite(X)||!Number.isFinite(Z))return;c.burn=0;
  if(net.role==='client'){netSend({t:'launch',k:posKey(c.x,c.y,c.z),x:X,z:Z});closeGui();return;}const p=nearestLoadedPad(c.x,c.y,c.z);if(p){launchICBM(p,X,Z,'player');closeGui();}};
 label(panel,8,128,'Inventory');addInvSlots(panel,22,138);
}
const icbmFlightTime=D=>8+D/150+Math.min(40,D/400);
// The launch: hatch doors grind open, a countdown, ignition, a column of fire and smoke up the shaft,
// a climb past the clouds, a long arc and a plunge onto the target.
function launchICBM(pad,tx,tz,by){
 pad.launching=true;const x=pad.x+.5,y=pad.y+1,z=pad.z+.5;
 const hatches=[];for(let yy=pad.y+1;yy<CH;yy++)for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++)if(world.getBlock(pad.x+dx,yy,pad.z+dz)===B.silo_hatch)hatches.push([pad.x+dx,yy,pad.z+dz]);
 const f={pad,x,y,z,tx,tz,by,t:-6,phase:'count',hatches,model:null,shown:new Set()};icbms.push(f);
 sfxAtomic('hatch',x,y+20,z,1.4);toast('Launch sequence initiated. T-minus 6');
 if(net.role==='host')netBroadcast({t:'icbm',p:[pad.x,pad.y,pad.z],g:[tx,tz]});
 if(by==='player')awardAdvancement('Mutually Assured',B.icbm);
}
const _iv=new THREE.Vector3();
function updateICBMs(dt){
 for(let i=icbms.length-1;i>=0;i--){const f=icbms[i];f.t+=dt;
  if(f.phase==='count'){
   const open=Math.min(1,(f.t+6)/3.5);for(let k=0;k<f.hatches.length*open;k++){const [hx,hy,hz]=f.hatches[k];if(!f.shown.has(k)){f.shown.add(k);if(net.role!=='client'&&world.getBlock(hx,hy,hz)===B.silo_hatch)world.setBlock(hx,hy,hz,0);boomInit();for(let s=0;s<4;s++)boomPart({x:hx+Math.random(),y:hy+1,z:hz+Math.random(),vx:(Math.random()-.5)*3,vy:2+Math.random()*3,vz:(Math.random()-.5)*3,kind:2,heat:.9,cool:2,size:.05,life:.5,grav:12});}}
   const sec=Math.ceil(-f.t);if(sec!==f.lastSec&&sec>0){f.lastSec=sec;sfxAtomic('beep2',f.x,f.y+10,f.z,1.3);if(Math.hypot(player.pos.x-f.x,player.pos.z-f.z)<200)toast('T-minus '+sec);}
   sirenLevel(clamp(1-Math.hypot(player.pos.x-f.x,player.pos.z-f.z)/260,0,1),1.1);
   if(f.t>=0){f.phase='boost';f.t=0;const pm=padMissiles.get(posKey(f.pad.x,f.pad.y,f.pad.z));if(pm){padMissiles.delete(posKey(f.pad.x,f.pad.y,f.pad.z));f.model=pm;}else{f.model=icbmModel();scene.add(f.model.g);}
    f.model.flame.visible=true;f.model.mat.color.setRGB(1,1,1);if(net.role!=='client'){f.pad.slots[0]=null;}f.pad.launching=false;f.pos=new THREE.Vector3(f.x,f.y,f.z);f.vel=new THREE.Vector3(0,0,0);
    nukeSoundLaunch(f.x,f.y,f.z);sirenLevel(0);toast('Missile away!');}}
  else{const p=f.pos,m=f.model;
   if(f.phase==='boost'){f.vel.y=Math.min(70,f.vel.y+dt*16);p.addScaledVector(f.vel,dt);
    // punch through anything left above the pad
    if(net.role!=='client')for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const bx=Math.floor(p.x)+dx,by=Math.floor(p.y+13.5),bz=Math.floor(p.z)+dz,id=world.getBlock(bx,by,bz);if(id>0&&BLOCKS[id].hardness>=0&&!BLOCKS[id].liquid){world.setBlock(bx,by,bz,0);spawnBreakParticles(bx,by,bz,id);}}
    if(p.y>Math.max(170,f.y+70)){f.phase='arc';f.t=0;f.a0=p.clone();const D=Math.hypot(f.tx-p.x,f.tz-p.z);f.T=Math.max(4,icbmFlightTime(D)-8);f.H=Math.min(420,90+D*.18);f.gy=surfaceAt(f.tx,f.tz)+1;}}
   else{const u=Math.min(1,f.t/f.T),e=u<.5?2*u*u:1-2*(1-u)*(1-u),hx=lerp(f.a0.x,f.tx+.5,e),hz=lerp(f.a0.z,f.tz+.5,e),hy=(1-u)*f.a0.y+u*f.gy+4*u*(1-u)*f.H;
    _iv.set(hx-p.x,hy-p.y,hz-p.z);f.vel.copy(_iv).divideScalar(Math.max(dt,1e-4));p.set(hx,hy,hz);
    if(u>=1){icbms.splice(i,1);scene.remove(m.g);if(net.role!=='client')detonate(f.tx+.5,f.gy,f.tz+.5,'icbm',{by:f.by});continue;}}
   // orient along the velocity; exhaust, smoke column, light and shake
   const v=f.vel,l=v.length()||1;m.g.position.copy(p);m.g.quaternion.setFromUnitVectors(_gu.set(0,1,0),_iv.copy(v).divideScalar(l));
   const boost=f.phase==='boost',near=Math.max(0,1-camera.position.distanceTo(p)/160);
   m.flame.scale.set(1,boost?1.2+Math.random()*.3:.8+Math.random()*.2,1);flameMat().uniforms.uK.value=boost?1.6:1;flameMat().uniforms.uHdr.value=shadersOn()?1:0;
   boomInit();const tx=p.x-v.x/l*.5,ty=p.y-v.y/l*.5,tz=p.z-v.z/l*.5;
   for(let k=0;k<(boost?6:2);k++)boomPart({x:tx+(Math.random()-.5)*.6,y:ty-Math.random()*1.5,z:tz+(Math.random()-.5)*.6,vx:(Math.random()-.5)*(boost?6:1.5),vy:boost?-2-Math.random()*4:(Math.random()-.5),vz:(Math.random()-.5)*(boost?6:1.5),kind:0,heat:boost?.35:.15,cool:1.2,size:boost?1.6:.9,grow:boost?9:4,growK:.6,life:boost?14+Math.random()*10:6,drag:boost?1.4:1,rise:.15,op:.75});
   if(boost&&f.t<2.5)for(let k=0;k<8;k++){const a=Math.random()*6.283;boomPart({x:f.x+Math.cos(a)*2,y:f.y+.5,z:f.z+Math.sin(a)*2,vx:Math.cos(a)*14,vy:3+Math.random()*12,vz:Math.sin(a)*14,kind:0,heat:.5,cool:1.5,size:2,grow:8,growK:.8,life:8+Math.random()*6,drag:1.6,rise:.6,op:.8});}
   boomPart({x:tx,y:ty,z:tz,kind:3,size:boost?5:2.5,life:.06,op:.7});boomFx.flashes.push({x:tx,y:ty,z:tz,age:.25,s:boost?.6:.2});
   if(boost)boomFx.trauma=Math.min(1.2,Math.max(boomFx.trauma,near*.9));
  }}
}
function nukeSoundLaunch(x,y,z){const r=auRig();if(!r)return;const b=auBus(r,x,y,z,1.6,30),D=b.node,t=r.ctx.currentTime;auN(r,D,t,9,'lowpass',420,.8,1.2,.4,.5,90);auN(r,D,t,6,'bandpass',900,.6,.6,.3,1,300);auT(r,D,t,6,'sine',48,30,.9,.4);auN(r,D,t,.3,'highpass',2000,.7,.6);}

/* ---- silos come alive: guards, sentries and the Juggernaut on your first visit ---- */
function siloKey(s){return s.x+','+s.z;}
function tickSiloGuards(){
 if(world.features?.atomicAge===false)return;
 if(net.role==='client'||(world.dimension||'overworld')!=='overworld'||CONFIG.difficulty==='peaceful')return;const s=gen?.siloAt?.(player.pos.x,player.pos.z);if(!s)return;
 const A=world.atomic||(world.atomic={}),st=(A.silos||(A.silos={}))[siloKey(s)]||(A.silos[siloKey(s)]={});
 const sd=Math.hypot(player.pos.x-s.x,player.pos.z-s.z);if(st.g||sd>34)return;
 // an unready survivor walking past isn't ambushed: warn once, and wake the garrison only if they go in
 if(!threatReady(player.pos)){if(!st.w){st.w=1;toast('Turrets and heavy footsteps… this silo is guarded. Come back with iron armour or a gun.');}if(sd>12)return;}
 const near=(x,y,z)=>world.get(Math.floor(x)>>4,Math.floor(z)>>4)?.data;if(!near(s.x+10,s.ctrl,s.z-4)||!near(s.x,s.y,s.z))return;
 st.g=1;const yC=s.ctrl,y0=s.y+1;
 for(const [x,y,z] of s.big?[[s.x+23.5,yC+4,s.z-12.5],[s.x+23.5,yC+4,s.z+4.5],[s.x+5.5,y0,s.z+5.5],[s.x-5.5,y0,s.z-5.5]]:[[s.x+12.5,yC,s.z-9.5],[s.x+12.5,yC,s.z+1.5],[s.x+5.5,y0,s.z+5.5],[s.x-5.5,y0,s.z-5.5]])spawnMob('sentry',x,y,z,{persistent:true});
 for(let k=0;k<3;k++)spawnMob('marauder',s.x-6+k*5+.5,y0,s.z+9.5,{persistent:true});
 spawnMob('drone',s.x+.5,y0+8,s.z+.5,{persistent:true});
 if(!st.j){const j=spawnMob('juggernaut',s.x+(s.big?14.5:8.5),yC,s.z-4.5,{persistent:true,silo:siloKey(s)});if(j)toast('Something heavy moves in the control room below…');}
}

/* ---- 57i. new enemies: ghouls, marauders, sentry turrets, hunter drones, the Juggernaut ---- */
Object.assign(MOB_DEFS,{
 ghoul:{hp:26,w:.3,h:1.8,speed:1.9,color:[110,140,80],hostile:true,loot:[['rotten_flesh',2]]},
 marauder:{hp:24,w:.3,h:1.8,speed:2.4,color:[90,96,70],hostile:true,loot:[['rifle_ammo',5],['pistol_ammo',4]]},
 sentry:{hp:32,w:.45,h:1.25,speed:0,color:[110,116,120],hostile:true,fireImmune:true,loot:[['steel_ingot',2],['redstone',3]]},
 drone:{hp:14,w:.45,h:.55,speed:6,color:[60,64,70],hostile:true,flying:true,hover:true,fireImmune:true,loot:[['redstone',2],['iron_nugget',4]]},
 juggernaut:{hp:340,w:.6,h:2.5,speed:1.4,color:[100,96,70],hostile:true,boss:true,loot:[]},
 hezmas:{hp:1300,w:1.6,h:6.2,speed:2.3,color:[90,96,70],hostile:true,boss:true,fireImmune:true,loot:[]},
});
let _greenGlow=null,_redGlow=null,_cyanGlow=null;
const glowMat=(c)=>()=>new THREE.MeshBasicMaterial({color:c});
const G_GREEN=()=>_greenGlow||(_greenGlow=new THREE.MeshBasicMaterial({color:0xa8ff6a})),G_RED=()=>_redGlow||(_redGlow=new THREE.MeshBasicMaterial({color:0xff3a2a})),G_CYAN=()=>_cyanGlow||(_cyanGlow=new THREE.MeshBasicMaterial({color:0x7fe4ff}));
const camo=(base)=>(P,w,h,R)=>{for(let i=0;i<w*h/5;i++){const x=R()*w,y=R()*h,c=R()<.5?[base[0]-22,base[1]-20,base[2]-18]:[base[0]+16,base[1]+14,base[2]+6];P(x,y,c);P(x+1,y,c);}};
const gunArm=(side,c)=>({id:side==='R'?'armR':'armL',pivot:[side==='R'?-6:6,22,0],box:[-2,-10,-2,4,12,4],c,rot:[-Math.PI/2+.15,side==='R'?0:.45,0],f:{sides:(P,w,h)=>rectP(P,0,0,w,4,[60,64,48])}});
Object.assign(MOB_SPECS,{
 ghoul:{scale:.92,parts:[
  {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:[96,84,64],f:{sides:(P,w,h,R)=>{for(let i=0;i<14;i++)P(R()*w,R()*h,[60,52,40]);for(let i=0;i<4;i++){const x=R()*w,y=R()*h;P(x,y,[150,190,90]);}rectP(P,0,h-3,w,3,[54,58,70]);}}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,8,8],c:[132,124,96],f:{front:(P,w,h,R)=>{for(let i=0;i<10;i++)P(R()*w,R()*h,[100,80,64]);rectP(P,2,6,4,1,[50,30,30]);P(3,7,[220,210,180]);P(5,7,[220,210,180]);},top:(P,w,h,R)=>{for(let i=0;i<w*h/3;i++)P(R()*w,R()*h,[90,80,64]);}}},
  {id:'eyeL',parent:'head',box:[1,3,4,2,1.2,.3],c:[200,255,140],ownMaterial:G_GREEN},{id:'eyeR',parent:'head',box:[-3,3,4,2,1.2,.3],c:[200,255,140],ownMaterial:G_GREEN},
  {id:'sore',parent:'body',box:[1,6,2,2,2,.4],c:[200,255,140],ownMaterial:G_GREEN},
  {id:'armR',pivot:[-6,22,0],box:[-2,-10,-2,4,12,4],c:[132,124,96],rot:[-Math.PI/2+.25,0,.1],limb:{amp:.25,phase:0},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,[96,84,64])}},
  {id:'armL',pivot:[6,22,0],box:[-2,-10,-2,4,12,4],c:[132,124,96],rot:[-Math.PI/2+.4,0,-.1],limb:{amp:.25,phase:Math.PI},f:{sides:(P,w,h)=>rectP(P,0,0,w,4,[96,84,64])}},
  {id:'legR',pivot:[-2,12,0],box:[-2,-12,-2,4,12,4],c:[54,58,70],limb:{phase:0}},{id:'legL',pivot:[2,12,0],box:[-2,-12,-2,4,12,4],c:[54,58,70],limb:{phase:Math.PI}},
 ]},
 marauder:{scale:.9,parts:[
  {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:[96,104,72],f:{sides:camo([96,104,72]),front:(P,w,h,R)=>{camo([96,104,72])(P,w,h,R);rectP(P,1,3,6,4,[60,62,48]);rectP(P,2,4,1,2,[180,150,60]);rectP(P,5,4,1,2,[180,150,60]);}}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,8,8],c:[56,58,52],f:{front:(P)=>{rectP(P,1,3,2,2,[30,40,50]);rectP(P,5,3,2,2,[30,40,50]);P(1,3,[140,180,200]);P(5,3,[140,180,200]);rectP(P,3,5,2,3,[40,40,38]);}}},
  {id:'helm',parent:'head',box:[-4.5,6,-4.5,9,3,9],c:[86,94,62],f:{sides:camo([86,94,62])}},
  {id:'filter',parent:'head',pivot:[0,1.5,4],box:[-1.5,-1.5,0,3,3,2],c:[70,72,66],f:{front:(P)=>{P(1,1,[20,20,20]);}}},
  gunArm('R',[96,104,72]),gunArm('L',[96,104,72]),
  {id:'rifle',parent:'armR',pivot:[2,-10,1],box:[-1,-1,-2,2,3,14],c:ATOM_C.gun,rot:[Math.PI/2,0,0],f:{sides:(P,w,h)=>rectP(P,0,0,w,1,[30,30,34])}},
  {id:'legR',pivot:[-2,12,0],box:[-2,-12,-2,4,12,4],c:[78,84,58],limb:{phase:0},f:{sides:(P,w,h,R)=>{camo([78,84,58])(P,w,h,R);rectP(P,0,h-3,w,3,[40,32,24]);}}},
  {id:'legL',pivot:[2,12,0],box:[-2,-12,-2,4,12,4],c:[78,84,58],limb:{phase:Math.PI},f:{sides:(P,w,h,R)=>{camo([78,84,58])(P,w,h,R);rectP(P,0,h-3,w,3,[40,32,24]);}}},
 ]},
 sentry:{head:'yaw',parts:[
  {id:'base',pivot:[0,0,0],box:[-5,6,-5,10,4,10],c:[90,96,100],f:{sides:(P,w,h)=>rectP(P,0,0,w,1,ATOM_C.hazY),top:(P,w,h)=>{for(let i=0;i<w;i+=2)P(i,0,ATOM_C.hazK);}}},
  ...[0,1,2].map(i=>({id:'leg'+i,pivot:[Math.cos(i*2.094)*4,7,Math.sin(i*2.094)*4],rot:[Math.sin(i*2.094)*.5,0,-Math.cos(i*2.094)*.5],box:[-1,-7,-1,2,8,2],c:[60,64,68]})),
  {id:'yaw',pivot:[0,10,0],box:[-3,0,-3,6,3,6],c:[100,106,112]},
  {id:'gun',parent:'yaw',pivot:[0,6,0],box:[-5,-3,-5,10,6,9],c:[120,126,132],f:{front:(P,w,h)=>{rectP(P,1,1,3,3,[30,30,32]);rectP(P,6,1,3,3,[30,30,32]);},sides:(P,w,h)=>rectP(P,0,0,w,1,ATOM_C.hazY)}},
  {id:'b1',parent:'gun',box:[-3.5,-1,4,2,2,9],c:[40,42,46]},{id:'b2',parent:'gun',box:[1.5,-1,4,2,2,9],c:[40,42,46]},
  {id:'eye',parent:'gun',box:[-1,1,4,2,1.5,.6],c:[255,80,60],ownMaterial:G_RED},{id:'ammo',parent:'gun',box:[5,-3,-3,3,4,5],c:ATOM_C.olive},
 ]},
 drone:{head:'cam',parts:[
  {id:'body',pivot:[0,4,0],box:[-3.5,0,-4.5,7,3,9],c:[54,58,64],f:{top:(P,w,h)=>{rectP(P,1,1,w-2,1,ATOM_C.hazY);}}},
  {id:'cam',pivot:[0,4,3],box:[-1.5,-2.5,-1,3,2.5,3],c:[30,30,34]},{id:'lens',parent:'cam',box:[-.8,-2,2,1.6,1.6,.4],c:[255,80,60],ownMaterial:G_RED},
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].flatMap(([sx,sz],i)=>[{id:'arm'+i,pivot:[0,5.5,0],rot:[0,Math.atan2(sx,sz),0],box:[-.6,-.6,0,1.2,1.2,8],c:[70,74,80]},
   {id:'rot'+i,pivot:[sx*5.6,6.6,sz*5.6],box:[-4,0,-.5,8,.3,1],c:[30,30,32],limb:{axis:'y',amp:0,idle:true}}]),
 ]},
 juggernaut:{scale:1.35,parts:[
  {id:'body',pivot:[0,12,0],box:[-5,0,-3.5,10,13,7],c:[118,110,80],f:{sides:(P,w,h,R)=>{for(let y=1;y<h;y+=3)rectP(P,0,y,w,1,[90,84,60]);},front:(P,w,h)=>{rectP(P,2,3,6,5,[70,74,60]);rectP(P,3,4,4,1,ATOM_C.hazY);}}},
  {id:'pack',parent:'body',pivot:[0,4,-3.5],box:[-4,0,-4,8,9,4],c:ATOM_C.olive,f:{sides:(P,w,h)=>rectP(P,0,1,w,1,ATOM_C.hazY)}},
  {id:'head',pivot:[0,25,0],box:[-4.5,0,-4.5,9,9,9],c:[110,104,76],f:{front:(P)=>{rectP(P,1,3,7,3,[20,24,28]);}}},
  {id:'visor',parent:'head',box:[-3.4,3,4.5,6.8,2.2,.3],c:[255,160,60],ownMaterial:()=>new THREE.MeshBasicMaterial({color:0xffa040})},
  {id:'armR',pivot:[-7,22,0],box:[-3,-11,-3,6,13,6],c:[118,110,80],rot:[-Math.PI/2+.1,0,0]},
  {id:'mini',parent:'armR',pivot:[0,-11,0],box:[-2.5,-2,-2.5,5,5,5],c:ATOM_C.gun},
  {id:'barrels',parent:'mini',pivot:[0,-2,0],box:[-2,-12,-2,4,12,4],c:[50,52,58],f:{sides:(P,w,h)=>{for(let x=0;x<w;x+=2)rectP(P,x,0,1,h,[30,30,34]);}}},
  {id:'armL',pivot:[7,22,0],box:[-3,-11,-3,6,13,6],c:[118,110,80],rot:[-Math.PI/2+.5,.5,0]},
  {id:'legR',pivot:[-2.5,12,0],box:[-3,-12,-3,6,12,6],c:[96,90,64],limb:{phase:0,amp:.4}},{id:'legL',pivot:[2.5,12,0],box:[-3,-12,-3,6,12,6],c:[96,90,64],limb:{phase:Math.PI,amp:.4}},
 ]},
});
// guns in mobs' hands: muzzle position, a hitscan round with spread, tracer, flash and sound
const _mo=new THREE.Vector3(),_mt=new THREE.Vector3(),_md2=new THREE.Vector3();
function mobShoot(e,ox,oy,oz,T,o){
 const pp=T.pos,aim=_mt.set(pp.x+(T.vel?T.vel.x*.15:0),pp.y+1.2,pp.z+(T.vel?T.vel.z*.15:0)),d=_md2.copy(aim).sub(_mo.set(ox,oy,oz)),dist=d.length();d.divideScalar(dist||1);
 const dir=spreadDir(d.clone(),o.spread+dist*.0015,new THREE.Vector3()),r=bulletRay(ox,oy,oz,dir.x,dir.y,dir.z,Math.min(80,dist+20),false);
 const end=_mo.clone().addScaledVector(dir,r.t);
 // did the round pass through the target's box before the wall?
 const tb=new THREE.Box3(new THREE.Vector3(pp.x-PW-.1,pp.y,pp.z-PW-.1),new THREE.Vector3(pp.x+PW+.1,pp.y+PH+.1,pp.z+PW+.1)),ray=new THREE.Ray(_mo.clone(),dir),hp=new THREE.Vector3();
 let hit=false;if(ray.intersectBox(tb,hp)&&hp.distanceTo(_mo)<=r.t+.05){hit=true;end.copy(hp);}
 spawnTracer(_mo.clone(),end,o.w||.04,o.color||0,o.speed||260);muzzleFx(_mo.clone(),dir,o.flash||.8);gunSound(o.sound||'marauder',ox,oy,oz,o.vol||1);
 netFx({k:'mshot',p:[r2(ox),r2(oy),r2(oz)],e:[r2(end.x),r2(end.y),r2(end.z)],s:o.sound||'marauder',w:o.w||.04});
 if(hit)T.hurt(o.dmg,o.cause||e.kind,e.pos);
 else{if(r.id>0)impactFx(end,r,.6);const pc=player.pos,cl=camera.position;const t=_md2.copy(cl).sub(_mo).dot(dir);if(t>0&&t<r.t){const c=_mo.clone().addScaledVector(dir,t);if(c.distanceTo(cl)<2.2)sfxAtomic('whiz',c.x,c.y,c.z,1);}}
 return hit;}
function modelMuzzle(e,node,off,out){const m=e.model;m.g.updateMatrixWorld(true);return out.set(off[0]/16,off[1]/16,off[2]/16).applyMatrix4(m.nodes[node].matrixWorld);}
const _mm=new THREE.Vector3();
const ATOM_AI={
 ghoul(e,dt,T,dist2){const d=MOB_DEFS.ghoul,seen=sight(e,T,d,24),feral=e.hp<d.hp*.5;
  if(seen){chase(e,T,d.speed*(feral?1.55:1));if(melee(e,T,dist2,feral?5:4,2.4)&&T.pos===player.pos){addRads(6,true);}}else wander(e,dt,d.speed*.3);
  if(Math.random()<dt*.15)sfxAtomic('ghoul',e.pos.x,e.pos.y+1.5,e.pos.z,.8);
  if(Math.random()<dt*3){boomInit();boomPart({x:e.pos.x+(Math.random()-.5)*.6,y:e.pos.y+Math.random()*1.7,z:e.pos.z+(Math.random()-.5)*.6,vy:.4,kind:6,size:.05,life:1,drag:.5});}},
 marauder(e,dt,T,dist2){const d=MOB_DEFS.marauder,seen=sight(e,T,d,34);
  if(!seen){wander(e,dt,d.speed*.3);e.burst=0;return;}
  const want=dist2<64?-d.speed*.7:dist2>324?d.speed:0;chase(e,T,want);e.yaw=Math.atan2(T.pos.x-e.pos.x,T.pos.z-e.pos.z);
  e.strafeT=(e.strafeT||0)-dt;if(e.strafeT<=0){e.strafeT=1.5+Math.random()*2;e.strafe=Math.random()<.5?-1:1;}
  if(e.onGround&&!unsafeStep(e)){e.vel.x+=Math.cos(e.yaw)*e.strafe*1.4;e.vel.z-=Math.sin(e.yaw)*e.strafe*1.4;}
  if(dist2<5&&melee(e,T,dist2,3))return;
  e.mag=e.mag??30;if(e.reloadT>0){e.reloadT-=dt;if(e.reloadT<=0){e.mag=30;}return;}
  if(e.sees&&e.attackT<=0&&!e.burst){e.burst=3;e.burstT=0;}
  if(e.burst>0){e.burstT-=dt;if(e.burstT<=0){e.burstT=.11;e.burst--;e.mag--;const m=modelMuzzle(e,'rifle',[0,.5,14],_mm);mobShoot(e,m.x,m.y,m.z,T,{spread:.05,dmg:4,sound:'marauder'});if(e.burst===0)e.attackT=1.2+Math.random()*.8;
   if(e.mag<=0){e.reloadT=2.2;e.burst=0;sfxAtomic('radio',e.pos.x,e.pos.y+1.6,e.pos.z,.9);}}}},
 sentry(e,dt,T,dist2){const d=MOB_DEFS.sentry,p=e.pos;e.vel.x=e.vel.z=0;e.knockX=e.knockZ=0;
  const seen=sight(e,T,d,30)&&e.sees;e.turn=e.turn??e.yaw;
  if(seen){const want=Math.atan2(T.pos.x-p.x,T.pos.z-p.z);e.turn+=clamp(wrapAngle(want-e.turn),-dt*3.2,dt*3.2);e.pitch=Math.atan2(T.pos.y+1-(p.y+1),Math.sqrt(dist2));
   e.lockT=(e.lockT||0)+dt;if(e.lockT>.1&&e.lockT-dt<=.1)sfxAtomic('lock',p.x,p.y+1,p.z,1);
   if(e.lockT>.7&&Math.abs(wrapAngle(want-e.turn))<.12&&e.attackT<=0){if(!e.burst){e.burst=6;e.burstT=0;}}}
  else{e.lockT=0;e.turn+=Math.sin(e.age*.6)*dt*.8;e.pitch=0;}
  e.yaw=e.turn;
  if(e.burst>0){e.burstT-=dt;if(e.burstT<=0){e.burstT=.09;e.burst--;const m=modelMuzzle(e,(e.burst%2)?'b1':'b2',[1,1,13],_mm);mobShoot(e,m.x,m.y,m.z,T,{spread:.035,dmg:2,sound:'turret',w:.035});if(!e.burst)e.attackT=1.4;}}
  // laser sight
  const eye=modelMuzzle(e,'eye',[1,.7,1],_mm),dir=new THREE.Vector3(Math.sin(e.turn)*Math.cos(e.pitch||0),Math.sin(e.pitch||0),Math.cos(e.turn)*Math.cos(e.pitch||0)),r=bulletRay(eye.x,eye.y,eye.z,dir.x,dir.y,dir.z,30,false);
  if(e.pos.distanceToSquared(player.pos)<60*60)laserFx(eye.clone(),eye.clone().addScaledVector(dir,r.t));},
 drone(e,dt,T,dist2){const d=MOB_DEFS.drone,p=e.pos,seen=sight(e,T,d,30);
  e.orb=(e.orb??Math.random()*6)+dt*.7;let tx,ty,tz;
  if(seen){if(!e.alerted){e.alerted=1;sfxAtomic('beep2',p.x,p.y,p.z,1);}e.diveT=(e.diveT??3)-dt;
   if(e.diveT<0){tx=T.pos.x;ty=T.pos.y+2.2;tz=T.pos.z;if(e.diveT<-1.2){e.diveT=3+Math.random()*2;}if(e.attackT<=0&&dist2<200){e.attackT=.16;const m=modelMuzzle(e,'cam',[0,-2,2],_mm);mobShoot(e,m.x,m.y,m.z,T,{spread:.06,dmg:2,sound:'turret',vol:.7,flash:.5});}}
   else{tx=T.pos.x+Math.cos(e.orb)*8;ty=T.pos.y+5.5+Math.sin(e.age*.8);tz=T.pos.z+Math.sin(e.orb)*8;}
   e.yaw=Math.atan2(T.pos.x-p.x,T.pos.z-p.z);}
  else{e.alerted=0;tx=p.x+Math.sin(e.age*.3)*3;ty=(e.homeY??(e.homeY=p.y))+Math.sin(e.age)*.5;tz=p.z+Math.cos(e.age*.3)*3;e.yaw+=dt*.6;}
  const dx=tx-p.x,dy=ty-p.y,dz=tz-p.z,l=Math.hypot(dx,dy,dz)||1,sp=Math.min(d.speed*(e.diveT<0?1.8:1),l*2);
  e.vel.x+=(dx/l*sp-e.vel.x)*Math.min(1,dt*3);e.vel.y+=(dy/l*sp-e.vel.y)*Math.min(1,dt*3);e.vel.z+=(dz/l*sp-e.vel.z)*Math.min(1,dt*3);
  if(Math.random()<dt*.4)sfxAtomic('servo',p.x,p.y,p.z,.4);},
};
// marauders, ghouls and the rest plug into the shared hostile tick (ledges, lava, knockback)
{const _th=tickHostile;tickHostile=function(e,dt,dist){const ai=ATOM_AI[e.kind];if(!ai)return _th(e,dt,dist);
 const T=hostileTarget(e.pos);e.attackT=Math.max(0,(e.attackT||0)-dt);ai(e,dt,T,e.pos.distanceToSquared(T.pos));if(e.kind!=='sentry')applyKnock(e,dt);
 if(e.kind!=='drone'&&e.kind!=='sentry'&&unsafeStep(e)&&!(Math.abs(e.knockX||0)>1||Math.abs(e.knockZ||0)>1)){e.vel.x=e.vel.z=0;}};}
{const _mp=mobPhysics;mobPhysics=function(e,dt){if(e.kind==='drone'){const p=e.pos;e.onGround=false;const w=.45,h=.55;for(let a=0;a<3;a++){const v=a===0?e.vel.x:a===1?e.vel.y:e.vel.z,m=moveAxis(p,a,v*dt,w,h);if(m!==v*dt){if(a===0)e.vel.x*=-.3;else if(a===1)e.vel.y*=-.3;else e.vel.z*=-.3;}}return;}
 if(e.kind==='sentry'){e.vel.x=e.vel.z=0;e.knockX=e.knockZ=0;}return _mp(e,dt);};}
// the Juggernaut: an armoured heavy gunner guarding a silo's control room
function tickJuggernaut(e,dt){
 const d=MOB_DEFS.juggernaut,T=hostileTarget(e.pos),dist2=e.pos.distanceToSquared(T.pos),seen=sight(e,T,d,30),rage=e.hp<d.hp*.5;
 e.attackT=Math.max(0,(e.attackT||0)-dt);e.spin=e.spin||0;e.grenT=(e.grenT??6)-dt;
 if(seen){chase(e,T,dist2>36?d.speed*(rage?1.4:1):0);e.yaw=Math.atan2(T.pos.x-e.pos.x,T.pos.z-e.pos.z);
  if(!e.firing&&e.attackT<=0){e.firing=rage?3.5:2.6;sfxAtomic('servo',e.pos.x,e.pos.y+2,e.pos.z,1);}
  if(e.firing>0){e.spin=Math.min(1,e.spin+dt*1.4);if(e.spin>=1){e.firing-=dt;e.shotT=(e.shotT||0)-dt;if(e.shotT<=0){e.shotT=rage?.06:.08;const m=modelMuzzle(e,'barrels',[0,-12,0],_mm);mobShoot(e,m.x,m.y,m.z,T,{spread:.07,dmg:1.5,sound:'minigun',w:.045,vol:1.1,cause:'juggernaut'});}
   if(e.firing<=0){e.firing=0;e.attackT=rage?1.4:2.2;}}}
  else e.spin=Math.max(0,e.spin-dt*.8);
  if(e.grenT<=0&&dist2<400){e.grenT=rage?5:8;const p=e.pos,dx=T.pos.x-p.x,dz=T.pos.z-p.z,l=Math.hypot(dx,dz)||1,v=Math.min(16,6+l*.5);spawnGrenade(new THREE.Vector3(p.x,p.y+3,p.z),new THREE.Vector3(dx/l*v,7,dz/l*v),2.4,'mob');sfxAtomic('pin',p.x,p.y+2,p.z,1);}
  if(dist2<5)melee(e,T,dist2,9,2.6);}
 else{wander(e,dt,d.speed*.3);e.spin=Math.max(0,e.spin-dt*.8);}
 applyKnock(e,dt);mobPhysics(e,dt);e.walk+=Math.hypot(e.vel.x,e.vel.z)*dt*5;
 bossBarFor(e,'THE JUGGERNAUT','Silo Guardian',d.hp);
}
// hits: armour on the big ones, the Juggernaut's loot, sentry and drone wreckage
{const _hm=hurtMob;hurtMob=function(e,amount){
 {const st=inv.held(),pierce=st?.en?.am===B.du_rounds||st?.id===B.cherenkov_lance||st?.id===B.rpg;
  if(e&&e.kind==='juggernaut'&&!pierce&&amount<30)amount*=.55;
  if(e&&!pierce&&((e.kind==='marauder'&&e.persistent)||e.kind==='sentry'))amount*=.75;}
 if(e&&e.kind==='hezmas'&&e.armor&&amount<40)amount*=e.vent>0?1.6:e.stun>0?2:.55;
 const ok=_hm(e,amount);if(!ok||!e||!e.dead)return ok;const p=e.pos;
 if(e.kind==='sentry'||e.kind==='drone'){explosionEffects(p.x,p.y+.6,p.z,1.2);blastPlayer(p.x,p.y+.6,p.z,e.kind==='drone'?1.6:1.2);if(Math.random()<.15)spawnItem(B.receiver,1,p.x,p.y+.5,p.z,true);}
 if(e.kind==='marauder'){if(Math.random()<.05)spawnItem(B.pistol,1,p.x,p.y+.5,p.z,true,{d:300,en:{mag:4}});if(Math.random()<.1)spawnItem(B.gun_barrel,1,p.x,p.y+.5,p.z,true);if(Math.random()<.25)spawnItem(B.steel_ingot,1,p.x,p.y+.5,p.z,true);if(Math.random()<.06)spawnItem(B.frag_grenade,1,p.x,p.y+.5,p.z,true);if(Math.random()<.08)spawnItem(B.combat_helmet,1,p.x,p.y+.5,p.z,true,{d:150});}
 if(e.kind==='ghoul'){if(Math.random()<.2)spawnItem(B.yellowcake,1,p.x,p.y+.5,p.z,true);if(Math.random()<.05)spawnItem(B.rad_away,1,p.x,p.y+.5,p.z,true);}
 if(e.kind==='juggernaut'){bossBarHide();for(const [id,n] of [[B.minigun,1],[B.launch_key,1],[B.rifle_ammo,40],[B.steel_ingot,6],[B.frag_grenade,3]])spawnItem(id,n,p.x,p.y+1,p.z,true,GUNS[id]?{d:2400,en:{mag:120}}:null);
  for(let k=0;k<6;k++)spawnXP(30,p.x+(Math.random()-.5)*2,p.y+1,p.z+(Math.random()-.5)*2);explosionEffects(p.x,p.y+1.5,p.z,2);
  const A=world.atomic||(world.atomic={});if(e.silo){(A.silos||(A.silos={}))[e.silo]={...(A.silos[e.silo]||{}),j:1};}awardAdvancement('Silo Breaker',B.minigun);toast('The Juggernaut falls. It dropped a launch key.');}
 return ok;};}
// Survival progression gate: gun-toting mobs (marauders, sentries, drones; the Juggernaut only
// lives in silos) spawn naturally only once a player is armed: a gun with rounds in its magazine,
// or a gun plus ammo it can fire anywhere in the inventory/offhand. Days survived and armour no
// longer count. Creative is unaffected; silo garrisons and spawn eggs are placed, not natural.
const THREAT_KINDS=new Set(['marauder','sentry','drone','juggernaut']);
function armedWith(stacks){
 const have=new Set();for(const s of stacks)if(s&&s.count>0)have.add(s.id);
 for(const s of stacks){const G=s&&GUNS[s.id];if(!G)continue;if((s.en&&s.en.mag)>0)return true;for(const a of G.ammo)if(have.has(a))return true;}
 return false;
}
// unarmed patrols that wandered in slip away while nobody can see them (an emptied-out player
// stops meeting new patrols); anything within 28 blocks of any player stays
function threatSlipAway(){const far=e=>{if(e.pos.distanceToSquared(player.pos)<=28*28)return false;if(net.role==='host')for(const p of net.peers.values())if(p.v&&e.pos.distanceToSquared(p.v)<=28*28)return false;return true;};
 for(const e of entities.slice())if(THREAT_KINDS.has(e.kind)&&!e.persistent&&!e.dead&&!e.sees&&far(e))removeMob(e);}
function threatReady(pp){
 if(!pp||pp===player.pos){if(player.mode!=='survival')return true;return armedWith([...inv.slots,offhand[0]]);}
 // a guest: their gear lives in their browser; the host judges it from the inventory they
 // report every 10 s in their 'save' message (no report yet = not armed)
 const peer=net.role==='host'?[...net.peers.values()].find(p=>p.v===pp):null;if(!peer)return false;
 if((peer.mode||'survival')!=='survival')return true;
 const sv=peer.save;if(!sv||!Array.isArray(sv.inv))return false;
 try{return armedWith([...sv.inv,sv.off].map(x=>Array.isArray(x)?{id:x[0]|0,count:x[1]|0,en:x[3]&&typeof x[3]==='object'?x[3]:null}:null));}catch(e){return false;}
}
// spawning: ghouls in fallout, the odd marauder patrol at night, and the silo garrison
{const _ths=tickHostileSpawns;tickHostileSpawns=function(dt){
 if(world.features?.atomicAge===false)return _ths(dt);
 if(world.dimension==='groundzero')return tickZeroSpawns(dt);
 _ths(dt);if(net.role==='client'||CONFIG.difficulty==='peaceful'||world.dimension==='end'||world.dimension==='outerend')return;
 rad.spawnT=(rad.spawnT||0)-dt;if(rad.spawnT>0)return;rad.spawnT=2;
 let ghouls=0,mar=0;for(const e of entities){if(e.kind==='ghoul')ghouls++;if(e.kind==='marauder'&&!e.persistent)mar++;}if(entities.length>=ENTITY_LIMIT-2)return;
 const pp=netSpawnCenter(),fall=doseRateAt(pp.x,pp.y,pp.z),ready=threatReady(pp),A=world.atomic||(world.atomic={});
 // patrols that wandered in before you were ready (older saves) slip away while out of sight
 if(!ready)threatSlipAway();
 if(ready&&!A.pw&&pp===player.pos&&player.mode==='survival'){A.pw=1;toast('Word spreads that you are armed. Marauder patrols now roam at night.');}
 if(fall>.05&&ghouls<6&&Math.random()<.6)spawnNear('ghoul',pp,16,30,1+((Math.random()*2)|0));
 else if(ready&&(world.dimension||'overworld')==='overworld'&&U.uSky.value<.3&&mar<3&&Math.random()<.035)spawnNear('marauder',pp,22,36,2);
 tickSiloGuards();
};}
function spawnNear(kind,pp,r0,r1,n){
 for(let attempt=0;attempt<8;attempt++){const a=Math.random()*Math.PI*2,r=r0+Math.random()*(r1-r0),x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r),c=world.get(x>>4,z>>4);if(!c?.meshed)continue;
  let y=-1;for(let yy=Math.min(CH-3,Math.floor(pp.y)+12);yy>Math.max(2,Math.floor(pp.y)-16);yy--)if(isSolidAt(x,yy-1,z)&&!BLOCKS[world.getBlock(x,yy-1,z)].liquid&&world.getBlock(x,yy,z)===0&&world.getBlock(x,yy+1,z)===0){y=yy;break;}
  if(y<0)continue;let made=0;for(let i=0;i<n;i++)if(spawnMob(kind,x+.5+(i?(Math.random()-.5)*3:0),kind==='drone'?y+5:y,z+.5+(i?(Math.random()-.5)*3:0)))made++;if(made)return true;}
 return false;}
function tickZeroSpawns(dt){
 if(net.role==='client'||CONFIG.difficulty==='peaceful')return;combat.spawnT-=dt;if(combat.spawnT>0)return;combat.spawnT=1.5;
 let n=0;for(const e of entities)if(MOB_DEFS[e.kind].hostile&&!MOB_DEFS[e.kind].boss)n++;if(n>=10||entities.length>=ENTITY_LIMIT-3)return;
 const pp=netSpawnCenter();if(Math.hypot(pp.x,pp.z)<70)return;
 const ready=threatReady(pp);if(!ready)threatSlipAway();
 let r=Math.random();if(!ready)r=Math.min(r,.44);   // unarmed: Ground Zero only sends ghouls
 const kind=r<.45?'ghoul':r<.75?'marauder':r<.92?'drone':'sentry';spawnNear(kind,pp,20,40,kind==='ghoul'?1+((Math.random()*3)|0):kind==='marauder'?2:1);
}
// per-frame animation for the new kinds
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);
 for(const e of entities){const n=e.model?.nodes;if(!n||e.dead)continue;
  if(e.kind==='marauder'||e.kind==='juggernaut'){n.armR.rotation.x=-Math.PI/2+.12;n.armL.rotation.x=-Math.PI/2+.4;if(e.kind==='juggernaut'){n.barrels.rotation.y+=(e.spin||0)*dt*30;}}
  else if(e.kind==='sentry'){n.yaw.rotation.y=0;n.gun.rotation.x=-(e.pitch||0);e.model.head.rotation.y=0;}
  else if(e.kind==='drone'){for(let i=0;i<4;i++)n['rot'+i].rotation.y+=dt*60;e.model.g.rotation.z=clamp(-(e.vel.x*Math.cos(e.yaw)-e.vel.z*Math.sin(e.yaw))*.05,-.3,.3);e.model.head.rotation.y=0;}
  else if(e.kind==='ghoul'&&e.swing>0){e.swing-=dt;n.armR.rotation.x=-Math.PI/2+.25-Math.sin(e.swing/.3*Math.PI)*1.1;}}};}
// military boss bar (Juggernaut and Hezmas)
let _bossFor=null,_bossT=0;
function bossBarFor(e,name,sub,max,phases=false){
 if(!radHud.boss)return;const near=Math.hypot(player.pos.x-e.pos.x,player.pos.z-e.pos.z)<70&&!e.dead;_bossFor=near?e:_bossFor===e?null:_bossFor;_bossT=near?.5:_bossT;
 if(!near)return;setStyle(radHud.boss,'display','block');radHud.boss.querySelector('.nm').textContent=name;radHud.boss.querySelector('.sub').textContent=sub;
 setStyle(radHud.boss.querySelector('.fl'),'width',Math.max(0,e.hp/max*100).toFixed(1)+'%');for(const t of radHud.boss.querySelectorAll('.tk'))setStyle(t,'display',phases?'block':'none');}
function bossBarHide(){if(radHud.boss)setStyle(radHud.boss,'display','none');_bossFor=null;}
function tickBossBar(dt){if(_bossT>0){_bossT-=dt;if(_bossT<=0)bossBarHide();}}

/* ---- 57j. HEZMAS, Warlord of Ground Zero ---- */
MOB_DEFS.hezmas.h=5.6;
const plate=(P,w,h,R)=>{for(let i=0;i<w*h/7;i++){const x=R()*w,y=R()*h;P(x,y,[70,78,48]);}for(let x=0;x<w;x+=6)for(let y=1;y<h;y+=6)P(x+1,y,[160,166,120]);};
MOB_SPECS.hezmas={head:'cockpit',parts:[
 {id:'pelvis',pivot:[0,36,0],box:[-12,0,-7,24,10,14],c:[70,76,52],f:{sides:plate}},
 ...['R','L'].flatMap(s=>{const x=s==='R'?-8:8,ph=s==='R'?0:Math.PI;return [
  {id:'thigh'+s,pivot:[x,38,0],box:[-5,-20,-5,10,20,10],c:[84,92,60],limb:{phase:ph,amp:.35},f:{sides:plate}},
  {id:'shin'+s,parent:'thigh'+s,pivot:[0,-20,0],box:[-4.5,-18,-6,9,18,11],c:[78,86,56],f:{front:(P,w,h)=>{rectP(P,0,2,w,2,ATOM_C.hazY);for(let x=0;x<w;x+=2)P(x,3,ATOM_C.hazK);},sides:plate}},
  {id:'foot'+s,parent:'shin'+s,pivot:[0,-18,0],box:[-6,-3,-7,12,3,17],c:[50,54,40]}];}),
 {id:'torso',pivot:[0,46,0],box:[-17,0,-11,34,28,22],c:[88,96,62],f:{sides:plate,front:(P,w,h,R)=>{plate(P,w,h,R);rectP(P,0,h-4,w,2,ATOM_C.hazY);for(let x=0;x<w;x+=3)P(x,h-3,ATOM_C.hazK);rectP(P,12,8,10,6,[40,44,32]);rectP(P,14,10,6,2,[200,40,30]);}}},
 {id:'plateF',parent:'torso',box:[-14,5,11,28,17,2],c:[104,112,74],f:{front:(P,w,h,R)=>{plate(P,w,h,R);rectP(P,2,2,w-4,1,[60,66,44]);rectP(P,11,6,6,5,ATOM_C.hazY);P(13,8,ATOM_C.hazK);P(14,8,ATOM_C.hazK);}}},
 {id:'cockpit',parent:'torso',pivot:[0,28,1],box:[-7,0,-7,14,10,15],c:[76,82,56],f:{sides:plate}},
 {id:'visor',parent:'cockpit',box:[-5.5,3.5,8,11,2.6,.4],c:[255,60,40],ownMaterial:G_RED},
 {id:'ant',parent:'cockpit',box:[4,10,-4,1,8,1],c:[40,40,40]},
 {id:'pack',parent:'torso',pivot:[0,4,-11],box:[-12,0,-12,24,24,12],c:[64,70,48],f:{sides:plate,back:(P,w,h)=>{rectP(P,1,1,w-2,1,ATOM_C.hazY);}}},
 {id:'core',parent:'pack',box:[-6,6,-12.6,12,12,.6],c:[150,240,255],ownMaterial:()=>hezCoreMat()},
 ...[0,1,2,3].map(i=>({id:'vent'+i,parent:'pack',box:[-11+i*6,24,-10,4,3,8],c:[40,42,36]})),
 {id:'plateB',parent:'pack',box:[-12,0,-13.5,24,5,1.5],c:[104,112,74]},
 ...['R','L'].flatMap(s=>{const sx=s==='R'?-1:1;return [
  {id:'pod'+s,parent:'torso',pivot:[sx*17,26,0],box:[sx>0?0:-12,-2,-8,12,10,16],c:[70,76,52],f:{front:(P,w,h)=>{for(let j=0;j<2;j++)for(let i=0;i<3;i++){rectP(P,1+i*4,1+j*4,2,2,[24,24,24]);P(1+i*4,1+j*4,[200,40,30]);}},sides:plate}},
  {id:'arm'+s,parent:'torso',pivot:[sx*21,22,0],box:[-6,-22,-6,12,24,12],c:[84,92,60],rot:[-.25,0,sx*.08],f:{sides:plate}},
  {id:'can'+s,parent:'arm'+s,pivot:[0,-22,0],box:[-6,-6,-6,12,12,16],c:[60,64,68],rot:[.25,0,0],f:{sides:(P,w,h)=>rectP(P,0,1,w,1,ATOM_C.hazY)}},
  {id:'bar'+s,parent:'can'+s,pivot:[0,0,10],box:[-4.5,-4.5,0,9,9,2],c:[90,94,100]},
  ...[0,1,2,3,4,5].map(i=>({id:'b'+s+i,parent:'bar'+s,pivot:[Math.cos(i*1.047)*2.8,Math.sin(i*1.047)*2.8,0],box:[-1,-1,0,2,2,20],c:[44,46,50]})),
  {id:'tip'+s,parent:'bar'+s,box:[-4,-4,18,8,8,2],c:[70,74,80]}];}),
]};
let _hezCore=null;function hezCoreMat(){return _hezCore||(_hezCore=new THREE.MeshBasicMaterial({color:0x7fe4ff}));}
const hez={markers:[],intro:false,nukeT:-1,line:''};
function hezSay(text){toast('HEZMAS: '+text);sfxAtomic('radio',player.pos.x,player.pos.y+1.6,player.pos.z,1);netFx({k:'say',s:text});}
function hezMarker(x,y,z){const m=new THREE.Mesh(new THREE.RingGeometry(.6,1,40),new THREE.MeshBasicMaterial({color:0xff2a1a,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
 m.rotation.x=-Math.PI/2;m.position.set(x,y+.06,z);m.renderOrder=4;scene.add(m);const k={m,t:0};hez.markers.push(k);return k;}
function tickHezmas(e,dt){
 const d=MOB_DEFS.hezmas,A=world.atomic||(world.atomic={}),T=hostileTarget(e.pos),pp=T.pos,dist2=e.pos.distanceToSquared(pp),dist=Math.sqrt(dist2),f=e.hp/d.hp;
 e.attackT=Math.max(0,(e.attackT||0)-dt);e.armor=e.armor??true;e.vent=Math.max(0,(e.vent||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);e.mode=e.mode||'walk';e.modeT=(e.modeT||0)-dt;e.spinL=e.spinL||0;
 const phase=f>.66?1:f>.33?2:3;
 if(phase!==e.phase){const was=e.phase;e.phase=phase;if(was){if(phase===2){hezSay('Calling in fire support.');}if(phase===3){hezSay('Initiating Protocol Zero. Duck and cover, little soldier.');e.nextNuke=0;}}}
 const live=T.active&&T.mode!=='creative'&&dist<80;
 // face the target (slowly, he is heavy)
 if(live&&e.stun<=0){const want=Math.atan2(pp.x-e.pos.x,pp.z-e.pos.z);e.yaw+=clamp(wrapAngle(want-e.yaw),-dt*1.4,dt*1.4);}
 let speed=0;
 if(e.stun>0){e.mode='stun';if(Math.random()<dt*10){boomInit();boomPart({x:e.pos.x+(Math.random()-.5)*2,y:e.pos.y+3+Math.random()*2,z:e.pos.z+(Math.random()-.5)*2,vy:2,kind:0,heat:.3,cool:2,size:.6,grow:2,life:3,rise:1,op:.7});}}
 else if(e.mode==='walk'){
  if(live){const want=dist>20?d.speed:dist<9?-d.speed*.6:0;speed=want;
   if(e.modeT<=0){e.modeT=1.2+Math.random();
    if(phase===3&&(e.nextNuke??0)<=0){e.mode='nuke';e.modeT=10;e.nextNuke=45;hezSay('Tactical nuke inbound. Ten seconds.');netFx({k:'tac',t:10});sfxAtomic('arm',e.pos.x,e.pos.y+4,e.pos.z,1.6);}
    else if(dist<8&&Math.random()<.7){e.mode='stomp';e.modeT=.9;sfxAtomic('servo',e.pos.x,e.pos.y+2,e.pos.z,1.3);}
    else if(phase>=2&&Math.random()<.4&&e.attackT<=0){e.mode='barrage';e.modeT=2;e.fired=0;}
    else if(e.attackT<=0){e.mode='cannon';e.modeT=3.8;e.side=0;sfxAtomic('servo',e.pos.x,e.pos.y+3,e.pos.z,1.4);}}}
  else if(e.modeT<=0){e.modeT=2;}}
 else if(e.mode==='cannon'){e.spinL=Math.min(1,e.spinL+dt*1.3);speed=dist>16?d.speed*.4:0;
  if(e.spinL>=1&&e.modeT<3){e.shotT=(e.shotT||0)-dt;if(e.shotT<=0&&live){e.shotT=.065;e.side^=1;const s=e.side?'R':'L',m=modelMuzzle(e,'tip'+s,[0,0,2],_mm);mobShoot(e,m.x,m.y,m.z,T,{spread:.055+(phase===1?.01:0),dmg:3,sound:'hezmas',w:.07,vol:1.2,flash:1.3,cause:'hezmas'});}}
  if(e.modeT<=0){e.mode='walk';e.modeT=.8;e.attackT=1.4;}}
 else if(e.mode==='stomp'){if(e.modeT<=0){e.mode='walk';e.modeT=1;
   const p=e.pos;sfxAtomic('stomp',p.x,p.y,p.z,1.8);boomFx.trauma=Math.min(1.5,boomFx.trauma+Math.max(0,1-dist/30)*1.2);boomInit();
   boomPart({x:p.x,y:p.y+.5,z:p.z,kind:4,size:1,grow:22,growK:7,life:.5,drag:0});for(let k=0;k<40;k++){const a=k/40*6.283;boomPart({x:p.x+Math.cos(a)*2,y:p.y+.4,z:p.z+Math.sin(a)*2,vx:Math.cos(a)*16,vy:1,vz:Math.sin(a)*16,kind:1,size:.8,grow:3,growK:1.5,life:2,drag:2.4,op:.55});}
   if(dist<10&&T.pos===player.pos&&player.onGround&&player.mode!=='creative'){mobDamage(8,'hezmas',p);player.vel.y=11;}}}
 else if(e.mode==='barrage'){
  const want=Math.min(6,Math.floor((2-e.modeT)/.2));while(e.fired<want&&live){e.fired++;const s=e.fired%2?'R':'L',m=modelMuzzle(e,'pod'+s,[0,4,8],_mm);
   const tx=pp.x+(Math.random()-.5)*9,tz=pp.z+(Math.random()-.5)*9,ty=surfaceAt(tx,tz)+1,mk=hezMarker(tx,ty,tz);
   spawnRocket(m.clone(),new THREE.Vector3((Math.random()-.5)*.3,1,(Math.random()-.5)*.3),'mob',{speed:28,power:2.2,grav:0,target:new THREE.Vector3(tx,ty,tz),vol:.7});const r=rockets[rockets.length-1];r.marker=mk;r.delay=1.6;}
  if(e.modeT<=0){e.mode='vent';e.modeT=4;e.vent=4;e.attackT=2;sfxAtomic('core',e.pos.x,e.pos.y+3,e.pos.z,1.2);
   if(entities.filter(o=>o.kind==='drone').length<4)for(let k=0;k<2;k++)spawnMob('drone',e.pos.x+(k?2:-2),e.pos.y+6,e.pos.z-2,{persistent:true});}}
 else if(e.mode==='vent'){if(Math.random()<dt*14){boomInit();const b=e.yaw+Math.PI;boomPart({x:e.pos.x+Math.sin(b)*1.2+(Math.random()-.5),y:e.pos.y+4.7,z:e.pos.z+Math.cos(b)*1.2+(Math.random()-.5),vx:Math.sin(b)*2,vy:4,vz:Math.cos(b)*2,kind:1,tint:1,size:.4,grow:2.5,life:2,drag:1.2,op:.6});}
  if(e.modeT<=0){e.mode='walk';e.modeT=1;}}
 else if(e.mode==='nuke'){
  e.shield=true;const t=e.modeT;sirenLevel(1,1.3);
  if(radHud.warn){setStyle(radHud.warn,'display','block');radHud.warn.innerHTML=`☢ TACTICAL NUKE INBOUND<b>${Math.max(0,t).toFixed(1)}</b>GET TO A GREEN-LIT SHELTER!`;}
  if(t<2.6&&!e.warhead){e.warhead=true;const a=new THREE.Vector3(30,200,-60),tg=new THREE.Vector3(.5,51,.5);spawnRocket(a,tg.clone().sub(a).normalize(),'none',{speed:Math.hypot(30,149,60)/2.5,grav:0,visual:true,silent:true,smoke:3});}
  if(t<=0){e.shield=false;e.warhead=false;e.mode='stun';e.stun=7;e.armor=false;e.modeT=7;sirenLevel(0);if(radHud.warn)setStyle(radHud.warn,'display','none');
   for(const r of rockets)if(r.visual&&r.owner==='none'){scene.remove(r.mesh);}for(let i=rockets.length-1;i>=0;i--)if(rockets[i].visual&&rockets[i].owner==='none')rockets.splice(i,1);
   detonate(.5,51,.5,'tactical',{spare:e});setTimeout(()=>hezSay(player.health>0?'Impossible. You survived.':'Exercise complete.'),2500);}}
 if(e.mode==='stun'&&e.stun<=0){e.mode='walk';e.modeT=1;e.armor=true;}
 if(e.mode!=='cannon')e.spinL=Math.max(0,e.spinL-dt*.7);
 if(e.mode!=='nuke')e.shield=false;hez.nuking=e.mode==='nuke';
 e.nextNuke=(e.nextNuke??45)-(phase===3?dt:0);
 // stay inside the arena; heavy footsteps
 const p=e.pos;e.vel.x=Math.sin(e.yaw)*speed;e.vel.z=Math.cos(e.yaw)*speed;if(Math.hypot(p.x+e.vel.x*.5,p.z+e.vel.z*.5)>40){e.vel.x=-p.x*.1;e.vel.z=-p.z*.1;}
 mobPhysics(e,dt);const wv=Math.hypot(e.vel.x,e.vel.z)*dt*2.2;e.walk+=wv;e.stepA=(e.stepA||0)+wv;if(e.stepA>Math.PI){e.stepA=0;sfxAtomic('stomp',p.x,p.y,p.z,.7);boomFx.trauma=Math.min(1,boomFx.trauma+Math.max(0,1-dist/24)*.25);}
 A.hezmas={...(A.hezmas||{}),hp:Math.round(e.hp)};
 bossBarFor(e,'HEZMAS','WARLORD OF GROUND ZERO · PHASE '+['I','II','III'][phase-1],d.hp,true);
}
function tickHezMarkers(dt){for(let i=hez.markers.length-1;i>=0;i--){const k=hez.markers[i];k.t+=dt;const s=1.2+Math.sin(k.t*14)*.25;k.m.scale.setScalar(s*(1+Math.min(1,k.t)*.6));k.m.material.opacity=.5+.4*Math.sin(k.t*14);
 if(k.t>6||k.done){scene.remove(k.m);k.m.geometry.dispose();k.m.material.dispose();hez.markers.splice(i,1);}}
 for(const r of rockets)if(r.marker&&r.age>.1)r.marker.alive=true;for(const k of hez.markers)if(k.alive&&!rockets.some(r=>r.marker===k))k.done=true;}
{const _tb=tickBoss;tickBoss=function(e,dt){if(e.kind==='hezmas')return tickHezmas(e,dt);if(e.kind==='juggernaut')return tickJuggernaut(e,dt);return _tb(e,dt);};}
// rockets launched by Hezmas climb for a moment before they steer onto their markers
{const _ur=updateRockets;updateRockets=function(dt){for(const r of rockets)if(r.delay>0){r.delay-=dt;r.age=Math.min(r.age,.1);if(r.delay<=0)r.age=.6;}return _ur(dt);};}
{const _hm=hurtMob;hurtMob=function(e,amount){
 if(e?.kind==='hezmas'&&e.shield)amount*=.08;
 const ok=_hm(e,amount);if(!ok||!e||e.kind!=='hezmas'||!e.dead)return ok;
 const p=e.pos;bossBarHide();sirenLevel(0);if(radHud.warn)setStyle(radHud.warn,'display','none');
 for(let k=0;k<6;k++)setTimeout(()=>explosionEffects(p.x+(Math.random()-.5)*4,p.y+1+Math.random()*4,p.z+(Math.random()-.5)*4,1.6+Math.random()),k*260);
 setTimeout(()=>{startNukeFx({x:p.x,y:p.y+2,z:p.z,r:0,R:18,s:7,k:'core'},YIELDS.core,{});sfxAtomic('core',p.x,p.y+3,p.z,2);},1700);
 for(const [id,n] of [[B.reactor_core,1],[B.minigun,1],[B.weapons_grade_uranium,4],[B.uranium_cell,8],[B.rad_away,4],[B.diamond,6]])spawnItem(id,n,p.x,p.y+2,p.z,true,GUNS[id]?{d:3000,en:{mag:200}}:null);
 for(let k=0;k<20;k++)spawnXP(40,p.x+(Math.random()-.5)*4,p.y+2,p.z+(Math.random()-.5)*4);
 world.atomic={...(world.atomic||{}),hezmas:{d:1,hp:0}};awardAdvancement('Warlord Down',B.reactor_core);
 setTimeout(()=>toast('Hezmas is destroyed. His reactor core is yours — the Armory can build the Cherenkov Lance.'),2600);saveWorld();
 return ok;};}
function tickZeroBoss(dt){
 const boss=entities.find(e=>e.kind==='hezmas');
 if(world.dimension!=='groundzero'){if(boss)removeMob(boss);return;}
 if(net.role==='client')return;
 const A=world.atomic||(world.atomic={});if(A.hezmas?.d||boss||gameState!=='playing')return;
 if(Math.hypot(player.pos.x,player.pos.z)>78)return;if(!world.get(0,0)?.data)return;
 if(entities.length>=ENTITY_LIMIT){const o=entities.find(e=>!MOB_DEFS[e.kind].boss);if(o)removeMob(o);}
 const e=spawnMob('hezmas',.5,51,.5,{persistent:true,yaw:0});if(!e)return;e.hp=A.hezmas?.hp>0?A.hezmas.hp:MOB_DEFS.hezmas.hp;
 if(!hez.intro){hez.intro=true;hezSay('Intruder detected. Commencing live-fire exercise.');}
}
{const _sm=saveMobs;saveMobs=function(){return _sm().filter(m=>m.kind!=='hezmas');};}

/* ---- using things: arming bombs, lighting gates, loading pads, opening the armory ---- */
{const _pi=portalInteract;portalInteract=function(){
 const id=inv.heldId(),t=target;
 if(t&&!player.sneaking&&t.id===B.armory_workbench){openGui('armory');return true;}
 if(t&&t.id===B.atomic_bomb&&(id===B.flint_and_steel||id===B.fire_charge)){if(armBomb(t.x,t.y,t.z)){if(id===B.flint_and_steel)wearHeld();else if(player.mode==='survival')inv.consumeHeld();}return true;}
 if(t&&t.id===B.atomic_bomb&&!player.sneaking){toast('Arm it with flint and steel, or power it with redstone');return true;}
 if(t&&id===B.fuel_rod&&t.id===B.lead_block){if(lightGate(t.x,t.y,t.z)){if(player.mode==='survival')inv.consumeHeld();}else toast('A Fission Gate needs a clear 2 × 3 opening in a lead-block frame');return true;}
 return _pi();};}

/* ---- 57k. the frame, saving, multiplayer, commands and hints ---- */
let _padT=0,_zeroT=0;
function atomicFrame(dt){
 tickRadiation(dt);tickBombs(dt);tickBlastQueue();updateNukes(dt);updateICBMs(dt);tickGates(dt);tickHezMarkers(dt);tickBossBar(dt);
 _padT-=dt;if(_padT<=0){_padT=.5;tickPadMissiles();}
 tickZeroBoss(dt);
 if(!entities.some(e=>e.kind==='hezmas'))hez.nuking=false;
 if(hez.tacT>0){hez.tacT-=dt;sirenLevel(1,1.3);if(radHud.warn){setStyle(radHud.warn,'display','block');radHud.warn.innerHTML=`☢ TACTICAL NUKE INBOUND<b>${Math.max(0,hez.tacT).toFixed(1)}</b>GET TO A GREEN-LIT SHELTER!`;}if(hez.tacT<=0){sirenLevel(0);setStyle(radHud.warn,'display','none');}}
 // Ground Zero: dust and ash on the wind, the odd distant rumble
 if(world.dimension==='groundzero'&&gameState==='playing'){_zeroT+=dt*14;while(_zeroT>=1){_zeroT--;const p=player.pos,x=p.x+(Math.random()-.5)*24,y=p.y+(Math.random()-.2)*10,z=p.z+(Math.random()-.5)*24;if(world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z))===0)emitParticle(x,y,z,1.2+(Math.random()-.5)*.4,-.25,.3,TEX.ash??TEX.smoke,.02,3+Math.random()*3);}
  if(Math.random()<dt*.03)nukeSound(900+Math.random()*600,1.2,false);}
 applySiren();
 // ash falls for a while downwind of recent blasts
 for(const b of world.blasts||[]){const age=worldClock()-b.t;if(age<0||age>240)continue;const d=Math.hypot(player.pos.x-b.x,player.pos.z-b.z);if(d>b.R*2.2)continue;
  if(Math.random()<dt*20*(1-age/240)){const p=player.pos,x=p.x+(Math.random()-.5)*20,z=p.z+(Math.random()-.5)*20,y=p.y+6+Math.random()*6;emitParticle(x,y,z,.3,-.8,.1,TEX.ash??TEX.smoke,.05,6);}}
}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);atomicFrame(dt);};}
// finish carving before leaving the dimension the blast happened in
{const _sd=switchDimension;switchDimension=function(...a){while(blastQueue.length){const j=blastQueue.shift();carveChunkLive(j.b,j.cx,j.cz);}return _sd.apply(this,a);};}
function atomicSave(){return world.atomic||{};}
if(typeof toTitle==='function'){const _tt=toTitle;toTitle=function(...a){sirenLevel(0);applySiren();spinLevel(0);if(AU.gatehum)AU.gatehum.g.gain.value=0;bossBarHide();if(radHud.flash)setStyle(radHud.flash,'opacity','0');if(gunHud.scope)setStyle(gunHud.scope,'display','none');return _tt(...a);};}
function atomicLoad(meta){
 world.blasts=(Array.isArray(meta?.blasts)?meta.blasts:[]).filter(validBlast);player.rads=Number.isFinite(meta?.rads)?clamp(meta.rads,0,100):0;
 world.atomic=meta?.atomic&&typeof meta.atomic==='object'&&!Array.isArray(meta.atomic)?meta.atomic:{};
 bombState.list=(Array.isArray(meta?.bombs)?meta.bombs:[]).filter(b=>Array.isArray(b)&&b.slice(0,4).every(Number.isFinite)).map(([x,y,z,t])=>({x,y,z,t:Math.max(1,t),armed:true,by:'player'}));
 for(const n of nukes){scene.remove(n.box,n.shell,n.ring);SP_LATE.splice(SP_LATE.indexOf(n.box)>>>0,1);}nukes.length=0;blastQueue.length=0;for(const f of icbms)if(f.model)scene.remove(f.model.g);icbms.length=0;
 for(const r of rockets)scene.remove(r.mesh);rockets.length=0;for(const gr of grenades)scene.remove(gr.mesh);grenades.length=0;
 for(const [,m] of padMissiles)scene.remove(m.g);padMissiles.clear();gateCells.cells.clear();gateCells.bombs.clear();gateCells.pads.clear();gateCells.dirty=true;
 for(const k of hez.markers)scene.remove(k.m);hez.markers.length=0;hez.intro=false;hez.tacT=0;
 Object.assign(gunState,{reload:0,ads:0,spin:0,charge:0,cook:-1,trigger:false,aim:false});bossBarHide();sirenLevel(0);spinLevel(0);nukeTint=0;
 if(radHud.warn)setStyle(radHud.warn,'display','none');if(radHud.flash)setStyle(radHud.flash,'opacity','0');
 if(FX.mesh){FX.tr.length=0;FX.dec.length=0;FX.scorch.length=0;FX.shells.length=0;FX.decDirty=true;}
}
// multiplayer: effects travel as 'gfx'; hits, bomb arming and launches are host-validated requests
function netFx(o){if(net.role==='host')netBroadcast({t:'gfx',...o});else if(net.role==='client')netSend({t:'gfx',...o});}
const okv=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
function playFx(m){
 if(m.k==='shot'&&okv(m.p,3)&&okv(m.d,3)){const p=new THREE.Vector3(...m.p),d=new THREE.Vector3(...m.d).normalize(),G=Object.values(GUNS).find(g=>g.key===m.g);if(!G)return;
  gunSound(G.key==='sniper'?'sniper':G.key,p.x,p.y,p.z);muzzleFx(p,d,.8);if(G.projectile){spawnRocket(p,d,'remote',{visual:true,silent:true,power:6.5});return;}
  const r=bulletRay(p.x,p.y,p.z,d.x,d.y,d.z,G.range,false),e=p.clone().addScaledVector(d,r.t);if(G.beam)beamFx(p,e);else spawnTracer(p,e,.035,0);if(r.id>0)impactFx(e,r,.6);}
 else if(m.k==='mshot'&&okv(m.p,3)&&okv(m.e,3)){const p=new THREE.Vector3(...m.p),e=new THREE.Vector3(...m.e);spawnTracer(p,e,Math.min(.1,+m.w||.04),0,260);muzzleFx(p,e.clone().sub(p).normalize(),.8);gunSound(GUN_VOICE[m.s]?m.s:'marauder',p.x,p.y,p.z);}
 else if(m.k==='gren'&&okv(m.p,3)&&okv(m.v,3)&&Number.isFinite(m.f)){const d=new THREE.Vector3(...m.v);spawnGrenade(new THREE.Vector3(...m.p).addScaledVector(d,.5),d.multiplyScalar(17),clamp(m.f,.1,3.2),'remote',true);}
 else if(m.k==='say'&&typeof m.s==='string')toast('HEZMAS: '+netCleanText(m.s,120));
 else if(m.k==='tac'&&Number.isFinite(m.t))hez.tacT=clamp(m.t,0,12);
 else if(m.k==='boss'&&typeof m.n==='string'&&Number.isFinite(m.f)&&radHud.boss){setStyle(radHud.boss,'display','block');radHud.boss.querySelector('.nm').textContent=netCleanText(m.n,40);radHud.boss.querySelector('.sub').textContent=netCleanText(m.s||'',60);setStyle(radHud.boss.querySelector('.fl'),'width',(clamp(m.f,0,1)*100).toFixed(1)+'%');_bossT=1.2;}
}
function atomicHostMsg(peer,m){
 switch(m.t){
  case 'gfx':{const now=performance.now();peer.fxT=(peer.fxT||[]).filter(t=>now-t<1000);if(peer.fxT.length>40||!['shot','gren'].includes(m.k))return true;peer.fxT.push(now);if(okv(m.p,3)&&peer.v&&Math.hypot(m.p[0]-peer.v.x,m.p[2]-peer.v.z)>8)return true;playFx(m);netBroadcast({...m},peer);return true;}
  case 'gh':{const e=entities.find(x=>x.nid===m.n),G=GUNS[peer.held|0];if(!e||e.dead||!G||!peer.v||e.pos.distanceTo(peer.v)>G.range+10)return true;
   const now=performance.now();peer.ghT=(peer.ghT||[]).filter(t=>now-t<1000);if(peer.ghT.length>30)return true;peer.ghT.push(now);
   const a=clamp(+m.a||0,0,G.dmg*Math.max(1,G.pellets)*2.6*1.25);e.hurt=0;hurtMob(e,a);return true;}
  case 'pg':{if(!world.mp?.pvp||typeof m.n!=='string'||!peer.v)return true;const G=GUNS[peer.held|0];if(!G||G.projectile||(m.g|0)!==(peer.held|0))return true;
   const now=performance.now(),gap=60000/G.rpm*.6;if(now-(peer.pgT||0)<Math.min(gap,400))return true;peer.pgT=now;
   const a=clamp(+m.a||0,0,Math.min(40,G.dmg*Math.max(1,G.pellets)*G.head*1.25*PVP_GUN));if(!(a>0))return true;
   if(m.n===net.me){if(player.pos.distanceTo(peer.v)>G.range+8)return true;mobDamage(a,'gunfire',{x:peer.v.x,z:peer.v.z});return true;}
   const t=netJoined().find(p=>p.name===m.n);if(!t||t===peer||!t.v||(t.flags&8)||t.v.distanceTo(peer.v)>G.range+8)return true;
   netSendPeer(t,{t:'hurt',a,c:'gunfire',x:peer.v.x,z:peer.v.z});return true;}
  case 'nukearm':{if(!okv(m.p,3)||!peer.v||Math.hypot(m.p[0]+.5-peer.v.x,m.p[1]-peer.v.y,m.p[2]+.5-peer.v.z)>8)return true;armBomb(m.p[0]|0,m.p[1]|0,m.p[2]|0,'player');return true;}
  case 'launch':{if(typeof m.k!=='string'||!/^-?\d+,-?\d+,-?\d+$/.test(m.k)||!Number.isFinite(m.x)||!Number.isFinite(m.z))return true;const [x,y,z]=m.k.split(',').map(Number),c=world.containers.get(m.k);
   if(!c||c.type!=='console'||c.slots[0]?.id!==B.launch_key||!peer.v||Math.hypot(x-peer.v.x,z-peer.v.z)>10)return true;const p=nearestLoadedPad(x,y,z);if(p)launchICBM(p,clamp(Math.round(m.x),-490000,490000),clamp(Math.round(m.z),-490000,490000),'remote');return true;}
 }
 return false;
}
function atomicClientMsg(m){
 switch(m.t){
  case 'gfx':playFx(m);return true;
  case 'nuke':{const b=m.b;if(!validBlast(b))return true;if(!b.nc){(world.blasts=world.blasts||[]).push(b);applyBlastLive(b);}startNukeFx(b,YIELDS[b.k]||YIELDS.bomb,{});return true;}
  case 'icbm':{if(!okv(m.p,3)||!okv(m.g,2))return true;const [x,y,z]=m.p,c=getContainer(x,y,z,'launchpad');c.slots[0]=makeStack(B.icbm,1);launchICBM(c,m.g[0],m.g[1],'remote');c.slots[0]=null;return true;}
  case 'bomb':if(Array.isArray(m.l))bombState.list=m.l.filter(b=>okv(b,4)).map(([x,y,z,t])=>({x,y,z,t,armed:true}));return true;
 }
 return false;
}
// host-side boss bar for guests
{const _bb=bossBarFor;bossBarFor=function(e,name,sub,max,ph){_bb(e,name,sub,max,ph);if(net.role==='host'){e.netBarT=(e.netBarT||0)-.05;if(e.netBarT<=0){e.netBarT=.5;netBroadcast({t:'gfx',k:'boss',n:name,s:sub,f:e.hp/max});}}};}
// commands
{const _cmd=command;command=function(line){
 const args=line.trim().split(/\s+/),cmd=(args[0]||'').toLowerCase();
 if(cmd==='/locate'&&(args[1]||'').toLowerCase()==='silo'){const s=gen?.nearestStructure?.(player.pos.x,player.pos.z,'silo');
  chatLine(s?`Nearest missile silo: ${s.x}, ${s.y}, ${s.z} (${Math.round(Math.hypot(s.x-player.pos.x,s.z-player.pos.z))} blocks away)`:(world.dimension||'overworld')!=='overworld'?'Missile silos are in the Overworld.':'Missile silos need a world made with generator 11 (new worlds). You can still build a launch pad and console yourself.');return true;}
 if(cmd==='/nuke'){if(player.mode!=='creative'||net.role==='client'){chatLine('/nuke works in Creative mode (host only).');return true;}
  const kind=['bomb','icbm','tactical'].includes(args[1])?args[1]:'bomb',t=raycastBlockFar(220),x=t?t.x+.5:player.pos.x-Math.sin(player.yaw)*80,z=t?t.z+.5:player.pos.z-Math.cos(player.yaw)*80,y=t?t.y+1:surfaceAt(x,z)+1;
  detonate(x,y,z,kind,{by:'player'});chatLine(`Detonated a ${kind} at ${Math.round(x)}, ${Math.round(y)}, ${Math.round(z)}`);return true;}
 if(cmd==='/rads'){if(player.mode!=='creative'&&!args[1]){chatLine(`You carry ${Math.round(player.rads||0)} rads.`);return true;}if(player.mode==='creative'||net.role!=='client'){player.rads=clamp(+args[1]||0,0,100);chatLine('Radiation set to '+player.rads);}return true;}
 if(cmd==='/hezmas'&&args[1]==='reset'){if(player.mode!=='creative'){chatLine('Creative mode only.');return true;}world.atomic={...(world.atomic||{}),hezmas:{}};const b=entities.find(e=>e.kind==='hezmas');if(b)removeMob(b);chatLine('Hezmas will return.');return true;}
 if(cmd==='/help'){const r=_cmd(line);chatLine('Atomic Age: /locate silo · /rads · /nuke [bomb|icbm|tactical] · /hezmas reset · /dimension groundzero');return r;}
 return _cmd(line);};}
function raycastBlockFar(max){camera.getWorldDirection(_rd);const r=bulletRay(camera.position.x,camera.position.y,camera.position.z,_rd.x,_rd.y,_rd.z,max,false);return r.id>0?r:null;}
{const _kh=keyHintsNow;keyHintsNow=function(){const T=touchUI.on,id=inv.heldId(),G=GUNS[id];
 if(G&&!riding){const H=[[T?'Hold':'Left click',G.charge?'Hold to charge':G.auto?'Fire':'Shoot'],[T?'Use':'Right click',G.scope?'Scope':'Aim'],['R','Reload']];if(G.ammo.length>1)H.push(['R (full)','Switch rounds']);return H;}
 if(id===B.frag_grenade)return [[T?'Hold':'Hold click','Cook, release to throw']];
 if(id===B.rad_away)return [[T?'Hold Use':'Hold right click','Drink']];
 if(target?.id===B.atomic_bomb)return [[T?'Tap':'Right click',id===B.flint_and_steel?'ARM THE BOMB':'Needs flint and steel'],[T?'Hold':'Left click','Break (defuse)']];
 if(target?.id===B.armory_workbench)return [[T?'Tap':'Right click','Open']];
 if(target?.id===B.lead_block&&id===B.fuel_rod)return [[T?'Tap':'Right click','Open a Fission Gate']];
 return _kh();};}
// advancements keep their icons
{const _ca=checkAdvancement;checkAdvancement=function(id){_ca(id);if(id===B.raw_uranium)awardAdvancement('Hot Rocks',B.raw_uranium);if(id===B.weapons_grade_uranium)awardAdvancement('Weapons-Grade',B.weapons_grade_uranium);if(id===B.reactor_core)awardAdvancement('Warlord Down',B.reactor_core);};}

/* =========================================================================
   58. COMBAT FEEL & POLISH — floating damage numbers and mob health bars,
       blood (spray that drips and splats on the ground and walls; bone dust,
       slime and ender ichor for the mobs that don't bleed), melee slash trails
       and hit sparks, a directional hurt indicator, mining chips, smoother mob
       and player animation, landing dip, and the corner minimap.
       /gore, /dmgnumbers and /minimap switch the optional parts on and off.
   ========================================================================= */
if(CONFIG.blood===undefined)CONFIG.blood=true;if(CONFIG.dmgNumbers===undefined)CONFIG.dmgNumbers=true;if(CONFIG.minimap===undefined)CONFIG.minimap=true;
const CF={ctx:null,nums:[],bars:new Map(),drops:[],splats:[],dropMax:420,splatMax:180,land:0,lastVy:0,wasGround:true,punch:0,slashT:1,slashCol:[1,1,1],slashDir:1,lastSlash:0,hurtArcs:[]};
// what each kind bleeds: null = bone dust, 'spark' = metal (the gun code already throws sparks)
const CF_BLOOD={slime:[.38,.82,.32],magma_cube:[1,.5,.12],creeper:[.3,.62,.26],enderman:[.6,.22,.78],endermite:[.6,.22,.78],shulker:[.6,.22,.78],starwing:[.6,.22,.78],
 skeleton:null,wither_skeleton:null,stray:null,skeleton_horse:null,snow_golem:[.92,.95,1],iron_golem:null,blaze:[1,.62,.15],ghast:[.9,.9,.92],ghoul:[.42,.5,.14],
 sentry:'spark',drone:'spark',juggernaut:[.55,.04,.04],hezmas:[.55,.04,.04],guardian:'spark',allay:[.5,.8,1],vex:[.5,.8,1]};
const cfBloodOf=e=>{const c=CF_BLOOD[e.kind];return c===undefined?[.52,.02,.02]:c;};
const _cfV=new THREE.Vector3(),_cfV2=new THREE.Vector3(),_cfM=new THREE.Matrix4(),_cfQ=new THREE.Quaternion(),_cfS=new THREE.Vector3(),_cfC=new THREE.Color(),_cfUp=new THREE.Vector3(0,1,0);

/* ---- blood: voxel droplets + splat decals ---- */
function cfInitBlood(){
 if(CF.dropMesh)return;
 const mat=new THREE.MeshBasicMaterial({color:0xffffff});
 CF.dropMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,CF.dropMax);CF.dropMesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CF.dropMax*3),3);
 CF.dropMesh.count=0;CF.dropMesh.frustumCulled=false;CF.dropMesh.renderOrder=2;scene.add(CF.dropMesh);
 // a procedural splat: a fat blob, a ring of smaller drops and a few streaks
 const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d');x.fillStyle='#fff';
 const R=(a,b)=>a+Math.random()*(b-a);x.beginPath();for(let i=0;i<=20;i++){const a=i/20*Math.PI*2,r=R(13,19);x.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}x.fill();
 for(let i=0;i<14;i++){const a=R(0,6.28),d=R(18,29),r=R(1.5,4.5);x.beginPath();x.arc(32+Math.cos(a)*d,32+Math.sin(a)*d,r,0,6.28);x.fill();}
 for(let i=0;i<5;i++){const a=R(0,6.28);x.save();x.translate(32,32);x.rotate(a);x.fillRect(12,-1.5,R(10,19),3);x.restore();}
 const img=x.getImageData(0,0,64,64);for(let i=0;i<64*64;i++){const k=i*4;if(img.data[k+3]){const v=225+Math.random()*30;img.data[k]=img.data[k+1]=img.data[k+2]=v;}}x.putImageData(img,0,0);
 const tex=new THREE.CanvasTexture(cv);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.LinearFilter;
 const sm=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,alphaTest:.05});
 CF.splatMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),sm,CF.splatMax);CF.splatMesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CF.splatMax*3),3);
 CF.splatMesh.count=0;CF.splatMesh.frustumCulled=false;CF.splatMesh.renderOrder=1;scene.add(CF.splatMesh);
}
function cfSpray(p,dir,col,n,force=1){
 if(!CONFIG.blood||!p)return;cfInitBlood();const L=lightAt(p.x,p.y,p.z),bone=col===null,c=bone?[.86,.84,.76]:col;
 for(let i=0;i<n;i++){if(CF.drops.length>=CF.dropMax)CF.drops.shift();const [dx,dy,dz]=_bxDir(.25),sp=(1.5+Math.random()*4)*force;
  CF.drops.push({x:p.x,y:p.y,z:p.z,vx:dir.x*sp*1.4+dx*sp,vy:Math.abs(dy)*sp*.8+1+Math.random()*2,vz:dir.z*sp*1.4+dz*sp,s:(bone?.04:.05)+Math.random()*(bone?.05:.07),
   life:1.6+Math.random(),age:0,r:c[0]*L,g:c[1]*L,b:c[2]*L,bone,splat:!bone&&Math.random()<.45});}}
function cfSplat(x,y,z,nx,ny,nz,size,r,g,b){
 cfInitBlood();if(CF.splats.length>=CF.splatMax)CF.splats.shift();
 const n=_cfV.set(nx,ny,nz);_cfQ.setFromUnitVectors(_cfV2.set(0,0,1),n);const spin=new THREE.Quaternion().setFromAxisAngle(n,Math.random()*6.28);
 const bx=Math.floor(x-nx*.5),by=Math.floor(y-ny*.5),bz=Math.floor(z-nz*.5);   // the block the splat is painted on, and the cell in front of it
 CF.splats.push({p:new THREE.Vector3(x+nx*.012,y+ny*.012,z+nz*.012),q:spin.multiply(_cfQ),size,age:0,life:45+Math.random()*20,r,g,b,sb:[bx,by,bz],fr:[bx+nx,by+ny,bz+nz]});}
// splats go when the block under them is broken/changed or the space in front fills in. Checked a
// slice at a time against world blocks, so it covers every edit path (mining, explosions, nukes,
// tornadoes, pistons) and guests too, since their blocks arrive through world.setBlock.
function cfSplatSupported(s){const [x,y,z]=s.sb,[fx,fy,fz]=s.fr;return cfSolid(x+.5,y+.5,z+.5)&&!cfSolid(fx+.5,fy+.5,fz+.5);}
function cfSolid(x,y,z){const id=world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z));return id>0&&BLOCKS[id].solid&&!BLOCKS[id].liquid&&!BLOCKS[id].plant&&!LEAVES.has(id);}
function cfUpdateBlood(dt){
 if(!CF.dropMesh)return;const D=CF.drops;
 for(let i=D.length-1;i>=0;i--){const d=D[i];d.age+=dt;if(d.age>d.life){D.splice(i,1);continue;}
  d.vy-=22*dt;const k=Math.exp(-dt*1.2);d.vx*=k;d.vz*=k;const nx=d.x+d.vx*dt,ny=d.y+d.vy*dt,nz=d.z+d.vz*dt;
  if(cfSolid(nx,ny,nz)){
   // which face did it hit?
   let fx=0,fy=0,fz=0;if(Math.floor(ny)!==Math.floor(d.y)&&!cfSolid(d.x,d.y,d.z)&&cfSolid(d.x,ny,d.z))fy=d.vy<0?1:-1;else if(Math.floor(nx)!==Math.floor(d.x))fx=d.vx<0?1:-1;else if(Math.floor(nz)!==Math.floor(d.z))fz=d.vz<0?1:-1;else fy=1;
   if(d.splat&&CF.splats.length<CF.splatMax*2){const sx=fx?Math.floor(nx)+(fx>0?1:0):d.x,sy=fy?Math.floor(ny)+(fy>0?1:0):d.y,sz=fz?Math.floor(nz)+(fz>0?1:0):d.z;cfSplat(sx,sy,sz,fx,fy,fz,.25+Math.random()*.45,d.r*.8,d.g*.8,d.b*.8);}
   if(d.bone||!d.splat){d.vx*=.2;d.vz*=.2;d.vy=fy>0?Math.abs(d.vy)*.15:d.vy*.2;if(fy>0){d.y=Math.floor(ny)+1+d.s/2;d.life=Math.min(d.life,d.age+.6);}continue;}
   D.splice(i,1);continue;}
  d.x=nx;d.y=ny;d.z=nz;}
 const m=CF.dropMesh;let n=0;
 for(const d of D){const s=d.s*(d.age>d.life-.3?Math.max(0,(d.life-d.age)/.3):1);_cfM.compose(_cfV.set(d.x,d.y,d.z),_cfQ.identity(),_cfS.set(s,d.bone?s:s*1.3,s));m.setMatrixAt(n,_cfM);m.instanceColor.setXYZ(n,d.r,d.g,d.b);n++;}
 m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
 const sm=CF.splatMesh,S=CF.splats;let k=0;
 const chk=Math.max(8,Math.ceil(S.length/6));CF.chk=(CF.chk||0)%Math.max(1,S.length);
 for(let n=0;n<chk&&S.length;n++){const i=(CF.chk+n)%S.length,s=S[i];if(s&&s.sb&&!s.gone&&!cfSplatSupported(s))s.gone=1;}CF.chk+=chk;
 for(let i=S.length-1;i>=0;i--){const s=S[i];s.age+=dt;if(s.age>s.life||s.gone){S.splice(i,1);}}
 for(const s of S){const grow=Math.min(1,s.age*8),fade=s.age>s.life-6?Math.max(0,(s.life-s.age)/6):1,z=s.size*grow*(.4+.6*fade),dry=Math.max(.45,1-s.age/40);
  _cfM.compose(s.p,s.q,_cfS.set(z,z,z));sm.setMatrixAt(k,_cfM);sm.instanceColor.setXYZ(k,s.r*dry,s.g*dry,s.b*dry);k++;}
 sm.count=k;sm.instanceMatrix.needsUpdate=true;sm.instanceColor.needsUpdate=true;
}

/* ---- floating damage numbers and mob health bars ---- */
let cfLayer=null;
function cfInitLayer(){
 if(cfLayer)return;const st=document.createElement('style');st.textContent=`
 #cfLayer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
 #cfLayer .dn{position:absolute;left:0;top:0;font-size:calc(var(--g)*9);color:#fff;text-shadow:calc(var(--g)*1) calc(var(--g)*1) 0 #2a0b08;white-space:nowrap;will-change:transform,opacity}
 #cfLayer .dn.crit{color:#ffd23a;font-size:calc(var(--g)*11)}#cfLayer .dn.head{color:#ff5440;font-size:calc(var(--g)*12)}#cfLayer .dn.kill{color:#ff9a3a}#cfLayer .dn.big{font-size:calc(var(--g)*14)}
 #cfLayer .hb{position:absolute;left:0;top:0;width:calc(var(--g)*22);height:calc(var(--g)*1.5);background:#1a1a1a;box-shadow:0 0 0 calc(var(--g)*.5) rgba(0,0,0,.7);will-change:transform,opacity}
 #cfLayer .hb>i{position:absolute;left:0;top:0;bottom:0;background:#e0e0e0;transition:width .35s ease-out}#cfLayer .hb>b{position:absolute;left:0;top:0;bottom:0;background:#e5372a}
 #cfLayer .ha{position:absolute;left:50%;top:50%;width:calc(var(--g)*70);height:calc(var(--g)*70);margin:calc(var(--g)*-35) 0 0 calc(var(--g)*-35);border-radius:50%;
  background:radial-gradient(circle at 50% 2%,rgba(255,30,20,.9),rgba(255,30,20,0) 22%);will-change:transform,opacity}
 #miniMap{position:absolute;right:calc(var(--g)*4);top:calc(var(--g)*4);width:calc(var(--g)*62);height:calc(var(--g)*62);border-radius:50%;pointer-events:none;
  box-shadow:0 0 0 calc(var(--g)*1) #111,0 0 0 calc(var(--g)*2) #8b8b8b,0 0 0 calc(var(--g)*3) #222;image-rendering:pixelated;display:none;z-index:2}
 #miniCoord{position:absolute;right:calc(var(--g)*4);top:calc(var(--g)*69);width:calc(var(--g)*62);text-align:center;font-size:calc(var(--g)*7);color:#eee;text-shadow:calc(var(--g)*.7) calc(var(--g)*.7) 0 #222;pointer-events:none;display:none;z-index:2}`;
 document.head.appendChild(st);cfLayer=el('div',null,null,$('hud'));cfLayer.id='cfLayer';}
function cfNumber(e,amt,kind,p){
 if(!CONFIG.dmgNumbers||!(amt>0))return;cfInitLayer();const now=performance.now();
 // rapid fire on one target adds up into one number instead of a spray of tiny ones
 const prev=CF.nums.find(n=>n.e===e&&now-n.t0<260&&n.age<.35&&n.kind!=='kill');
 if(prev){prev.v+=amt;prev.t0=now;prev.age=Math.min(prev.age,.05);if(kind==='head'||kind==='crit')prev.kind=kind;prev.dirty=true;return;}
 const d=el('div','dn',null,cfLayer);const h=MOB_DEFS[e.kind]?.h*mobScale(e)||1.8;
 CF.nums.push({e,el:d,v:amt,kind,t0:now,age:0,x:(p?.x??e.pos.x)+(Math.random()-.5)*.4,y:(p?.y??e.pos.y+h)+.25,z:(p?.z??e.pos.z)+(Math.random()-.5)*.4,vx:(Math.random()-.5)*.8,vy:2.4,dirty:true});
 if(CF.nums.length>40){const o=CF.nums.shift();o.el.remove();}}
const cfFmt=v=>v>=10||Math.abs(v-Math.round(v))<.05?String(Math.round(v)):v.toFixed(1);
function cfProject(x,y,z){_cfV.set(x,y,z).project(camera);if(_cfV.z>1||_cfV.z<-1)return null;return [(_cfV.x*.5+.5)*innerWidth,(-_cfV.y*.5+.5)*innerHeight];}
function cfUpdateLayer(dt){
 if(!cfLayer)return;const show=['playing','chat','inventory'].includes(gameState)&&$('hud').style.opacity!=='0';cfLayer.style.display=show?'block':'none';
 for(let i=CF.nums.length-1;i>=0;i--){const n=CF.nums[i];n.age+=dt;const life=n.kind==='kill'||n.kind==='head'?1.3:1;
  if(n.age>life){n.el.remove();CF.nums.splice(i,1);continue;}
  n.vy-=5*dt;n.x+=n.vx*dt;n.y+=Math.max(n.vy,.3)*dt;
  if(n.dirty){n.dirty=false;n.el.textContent=(n.kind==='head'?'✸ ':n.kind==='crit'?'✦ ':'')+cfFmt(n.v);n.el.className='dn'+(n.kind!=='hit'?' '+n.kind:'')+(n.v>=20?' big':'');}
  const s=cfProject(n.x,n.y,n.z);if(!s){n.el.style.opacity='0';continue;}
  const pop=n.age<.12?1+(1-n.age/.12)*.6:1,a=n.age>life-.35?(life-n.age)/.35:1;
  n.el.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`;n.el.style.opacity=a.toFixed(2);}
 // health bars over recently hurt mobs
 for(const [e,b] of CF.bars){b.t-=dt;if(b.t<=0||!entities.includes(e)){b.el.remove();CF.bars.delete(e);continue;}
  const md=MOB_DEFS[e.kind],g=e.model?.g?.position||e.pos,by=g.y+(md?.h||1.8)*mobScale(e)+.45,s=cfProject(g.x,by,g.z);if(!s||!show){b.el.style.opacity='0';continue;}
  // blocks between the camera and the bar hide it (checked a few times a second; the bar fades in/out)
  if((b.losT=(b.losT||0)-dt)<=0){b.losT=.12;b.hid=cfOccluded(g.x,by,g.z)&&cfOccluded(g.x,by-.6,g.z);}b.vis=clamp((b.vis??1)+(b.hid?-dt*10:dt*10),0,1);if(b.vis<=0){b.el.style.opacity='0';continue;}
  const f=clamp(Math.max(0,e.hp)/(e._mh||1),0,1);b.fill.style.width=(f*100).toFixed(1)+'%';b.ghost.style.width=(Math.max(f,b.ghostF)*100).toFixed(1)+'%';b.ghostF=Math.max(f,b.ghostF-dt*.8);
  b.el.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-50%)`;b.el.style.opacity=(Math.min(1,b.t*2)*b.vis).toFixed(2);}
 // directional hurt arcs
 for(let i=CF.hurtArcs.length-1;i>=0;i--){const h=CF.hurtArcs[i];h.age+=dt;if(h.age>1.1){h.el.remove();CF.hurtArcs.splice(i,1);continue;}
  const dx=h.x-player.pos.x,dz=h.z-player.pos.z,y=player.yaw,fwd=-Math.sin(y)*dx-Math.cos(y)*dz,rt=Math.cos(y)*dx-Math.sin(y)*dz;
  h.el.style.transform=`rotate(${Math.atan2(rt,fwd).toFixed(3)}rad)`;h.el.style.opacity=(Math.min(1,h.k)*(1-h.age/1.1)).toFixed(2);}}
// true when an opaque block sits on the line from the camera to (x,y,z): voxel walk (Amanatides-Woo)
function cfOccluded(x,y,z){const o=camera.position;let dx=x-o.x,dy=y-o.y,dz=z-o.z;const L=Math.hypot(dx,dy,dz);if(L<.5||L>96)return false;dx/=L;dy/=L;dz/=L;
 let ix=Math.floor(o.x),iy=Math.floor(o.y),iz=Math.floor(o.z);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);
 let tx=(dx>0?ix+1-o.x:o.x-ix)*tdx,ty=(dy>0?iy+1-o.y:o.y-iy)*tdy,tz=(dz>0?iz+1-o.z:o.z-iz)*tdz;
 for(let n=0;n<300;n++){let t;if(tx<ty&&tx<tz){t=tx;ix+=sx;tx+=tdx;}else if(ty<tz){t=ty;iy+=sy;ty+=tdy;}else{t=tz;iz+=sz;tz+=tdz;}if(t>=L-.05)return false;
  const id=world.getBlock(ix,iy,iz);if(id>0&&BLOCKS[id]?.opaque)return true;}return false;}
function cfBar(e,before){
 if(!CONFIG.dmgNumbers||MOB_DEFS[e.kind]?.boss)return;cfInitLayer();e._mh=Math.max(e._mh||0,MOB_DEFS[e.kind]?.hp||0,before||0);let b=CF.bars.get(e);
 if(!b){if(CF.bars.size>=14)return;const d=el('div','hb',null,cfLayer);b={el:d,ghost:el('b',null,null,d),fill:el('i',null,null,d),ghostF:clamp(before/(e._mh||1),0,1),t:0};CF.bars.set(e,b);}
 b.t=3.5;}

/* ---- the hit: numbers, bars, blood, sparks ---- */
function cfHit(e,dealt,before){
 if(!e||!(dealt>0))return;const now=performance.now(),ctx=CF.ctx||{},md=MOB_DEFS[e.kind]||{},sc=mobScale(e),h=(md.h||1.8)*sc;
 const head=now-(e._headT||0)<120,crit=!!ctx.crit,dead=e.hp<=0||e.dead;
 const p=e._hitP&&now-(e._hitPT||0)<120?e._hitP:_cfV2.set(e.pos.x,e.pos.y+h*.65,e.pos.z).clone();
 const dir=e._hitD&&now-(e._hitPT||0)<120?e._hitD:new THREE.Vector3(e.pos.x-player.pos.x,0,e.pos.z-player.pos.z).normalize();
 if(e.model?.g&&e.model.g.position.distanceToSquared(camera.position)<70*70){
  cfNumber(e,dealt,dead?'kill':head?'head':crit?'crit':'hit',head?new THREE.Vector3(p.x,e.pos.y+h+.2,p.z):null);cfBar(e,before);
  const col=cfBloodOf(e);
  // Blunt hits (fist, blocks, food, anything that isn't a weapon or tool) barely bleed: a drop or two
  // and no death fountain or pools. Swords, axes, guns and explosions keep the full spray.
  const hid=ctx.melee?inv.heldId():-1,blunt=ctx.melee&&!(ITEMS[hid]?.tool||GUNS[hid]||ITEMS[hid]?.weapon),bk=blunt?.15:1;
  if(col!=='spark'){const n=Math.round(clamp(dealt*1.4,4,28)*(dead?1.8:1)*(head?1.5:1)*bk);if(n>0)cfSpray(p,dir,col,n,(head?1.4:1)*(blunt?.6:1));
   if(dead&&!blunt){const c=_cfV.set(e.pos.x,e.pos.y+h*.5,e.pos.z).clone();cfSpray(c,_cfV2.set(0,1,0),col,Math.round(14*Math.min(2.5,sc)),.8);
    if(CONFIG.blood&&col)for(let i=0;i<3;i++){const gy=Math.floor(e.pos.y+.01)-1;if(cfSolid(e.pos.x,gy+.5,e.pos.z))cfSplat(e.pos.x+(Math.random()-.5)*.9*sc,gy+1,e.pos.z+(Math.random()-.5)*.9*sc,0,1,0,(.6+Math.random()*.7)*Math.min(2,sc),col[0]*.7,col[1]*.7,col[2]*.7);}}}
  if(ctx.melee){boomInit();boomPart({x:p.x,y:p.y,z:p.z,kind:3,size:crit?1.4:.9,life:.07,op:.9});
   for(let i=0;i<(blunt?0:crit?14:7);i++){const [dx,dy,dz]=_bxDir(.2);boomPart({x:p.x,y:p.y,z:p.z,vx:dx*7+dir.x*3,vy:dy*7,vz:dz*7+dir.z*3,kind:2,heat:crit?1:.75,cool:3,size:.035,life:.22+Math.random()*.15,grav:10});}
   CF.punch=Math.min(1,CF.punch+(crit?1:.6));boomFx.trauma=Math.min(1.2,boomFx.trauma+(crit?.22:.1));}}}
{const _hm=hurtMob;hurtMob=function(e,amount){const before=e?.hp,r=_hm.apply(this,arguments);
 if(r&&e){const dealt=Number.isFinite(before)&&Number.isFinite(e.hp)&&before>e.hp?before-e.hp:amount;try{cfHit(e,dealt,before);}catch(err){console.warn(err);}}return r;};}
// where a bullet hit, and whether it was the weak spot
{const _ws=weakSpot;weakSpot=function(e,h){const w=_ws(e,h),G=GUNS[inv.heldId()],m=w===null?(G?.head||1.6):w;if(m>1.2)e._headT=performance.now();return w;};}
{const _ff=fleshFx;fleshFx=function(p,d,e){e._hitP=p.clone();e._hitD=d.clone();e._hitPT=performance.now();return _ff(p,d,e);};}
// guests: the host owns mob health, so show the predicted number right away
{const _gh=gunHitMob;gunHitMob=function(e,dmg){if(net.role==='client'&&e.netId&&!e.dead){try{cfHit(e,dmg,e.hp);}catch(err){}}return _gh(e,dmg);};}

/* ---- melee: crit context, slash trail ---- */
const SLASH_VERT=`varying float vA; varying float vR; void main(){ vA=atan(position.y,position.x); vR=length(position.xy); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const SLASH_FRAG=`uniform float uT,uA0,uA1; uniform vec3 uCol; varying float vA; varying float vR;
 void main(){ float head=mix(uA0,uA1,uT); float k=(head-vA)/1.3; if(k<0.0||k>1.0) discard;
  float edge=smoothstep(0.82,0.95,vR)*smoothstep(1.3,1.12,vR); float core=smoothstep(1.0,1.06,vR)*smoothstep(1.16,1.08,vR);
  float a=(1.0-k)*(1.0-k)*edge*(1.0-smoothstep(0.55,1.0,uT))*0.85;
  gl_FragColor=vec4(mix(uCol,vec3(1.0),core*(1.0-k))*a,a); }`;
function cfSlashColor(){const st=inv.held(),n=ITEMS[st?.id]?.name||'';let c=n.includes('netherite')?[.72,.5,1]:n.includes('diamond')?[.5,1,.95]:n.includes('gold')?[1,.85,.35]:n.includes('iron')?[.92,.95,1]:[.8,.8,.82];
 if(st?.en&&Object.keys(st.en).some(k=>k!=='mag'&&k!=='am'))c=[c[0]*.7+.3,c[1]*.5+.15,c[2]*.6+.4];return c;}
function cfSlash(){
 const now=performance.now();if(now-CF.lastSlash<180)return;CF.lastSlash=now;
 if(!CF.slash){const U2={uT:{value:1},uA0:{value:0},uA1:{value:0},uCol:{value:new THREE.Vector3(1,1,1)}};
  CF.slash=new THREE.Mesh(new THREE.RingGeometry(.8,1.32,40,1,-.3,Math.PI*1.25),new THREE.ShaderMaterial({uniforms:U2,vertexShader:SLASH_VERT,fragmentShader:SLASH_FRAG,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  CF.slash.renderOrder=9;CF.slash.frustumCulled=false;CF.slash.visible=false;scene.add(CF.slash);CF.slashU=U2;}
 CF.slashT=0;CF.slashDir=-CF.slashDir;const c=cfSlashColor();CF.slashU.uCol.value.set(c[0],c[1],c[2]);
 // the trail always runs the same way in the shader; alternate swings mirror the mesh (cfUpdateSlash)
 CF.slashU.uA0.value=-.2;CF.slashU.uA1.value=Math.PI*.95+1.25;}
function cfUpdateSlash(dt){
 const s=CF.slash;if(!s)return;if(CF.slashT>=1){s.visible=false;return;}CF.slashT=Math.min(1,CF.slashT+dt/.2);s.visible=gameState==='playing'||gameState==='chat';
 CF.slashU.uT.value=1-Math.pow(1-CF.slashT,2.2);
 if(cameraMode===0){s.position.copy(camera.position);s.quaternion.copy(camera.quaternion);s.translateZ(-.62);s.translateY(-.06);}
 else{const g=player.pos;s.position.set(g.x,g.y+1.25,g.z);s.rotation.set(0,player.yaw,0,'YXZ');s.translateZ(-.55);}
 s.rotateZ(CF.slashDir>0?-.5:.5+Math.PI);s.scale.set(CF.slashDir>0?.62:-.62,.62,.62);}
const cfMeleeHeld=()=>{const t=ITEMS[inv.heldId()]?.tool;return t==='sword'||t==='axe';};
{const _am=attackMob;attackMob=function(){
 const crit=player.vel.y<-.5&&!player.onGround&&!player.inWater&&!player.flying,ready=combat.cooldown<=0,mob=ready?raycastMob():null;
 CF.ctx={melee:true,crit};let r;try{r=_am.apply(this,arguments);}finally{CF.ctx=null;}
 if(r&&ready&&mob&&cfMeleeHeld())cfSlash();return r;};}
{const _sw=swing;swing=function(){const was=swingT;_sw();if(swingT===0&&was>=.5&&cfMeleeHeld()&&!target&&gameState==='playing')cfSlash();};}

/* ---- the player is hit: a red arc pointing at whoever did it ---- */
{const _md=mobDamage;mobDamage=function(n,cause,source=null){const r=_md.apply(this,arguments);
 if(r){const sp=source?.pos||source;if(Number.isFinite(sp?.x)&&Number.isFinite(sp?.z)){cfInitLayer();const h=el('div','ha',null,cfLayer);CF.hurtArcs.push({el:h,x:sp.x,z:sp.z,age:0,k:.55+Math.min(.45,n/10)});if(CF.hurtArcs.length>6){const o=CF.hurtArcs.shift();o.el.remove();}}}
 return r;};}

/* ---- mining: chips fly off the face you're hitting, a puff when it breaks ---- */
{const _sh=spawnHitParticles;spawnHitParticles=function(t){_sh(t);if(!t)return;const tile=particleTile(t.id),c=camera.position;
 const nx=Math.sign(c.x-(t.x+.5))*(Math.abs(c.x-(t.x+.5))>.5?1:0),ny=Math.sign(c.y-(t.y+.5))*(Math.abs(c.y-(t.y+.5))>.5?1:0),nz=Math.sign(c.z-(t.z+.5))*(Math.abs(c.z-(t.z+.5))>.5?1:0);
 for(let i=0;i<4;i++)emitParticle(t.x+.5+nx*.52+(Math.random()-.5)*.6,t.y+.5+ny*.52+(Math.random()-.5)*.6,t.z+.5+nz*.52+(Math.random()-.5)*.6,nx*2.5+(Math.random()-.5)*2,ny*2.5+Math.random()*2.5,nz*2.5+(Math.random()-.5)*2,tile,1.2,.45+Math.random()*.3);
 CF.punch=Math.min(1,CF.punch+.35);CF.crackPulse=1;};}
{const _bb=breakBlock;breakBlock=function(x,y,z,silent){const id=world.getBlock(x,y,z),r=_bb.apply(this,arguments);
 if(!silent&&id>0&&Math.hypot(x+.5-player.pos.x,y+.5-player.pos.y,z+.5-player.pos.z)<8){boomInit();const b=BLOCKS[id];
  for(let i=0;i<5;i++)boomPart({x:x+.5+(Math.random()-.5)*.7,y:y+.3+Math.random()*.5,z:z+.5+(Math.random()-.5)*.7,vx:(Math.random()-.5)*1.2,vy:.4+Math.random()*.6,vz:(Math.random()-.5)*1.2,kind:1,size:.3,grow:.9,growK:2,life:.7+Math.random()*.4,drag:2.5,op:b.sound==='stone'||b.sound==='gravel'||b.sound==='sand'?.35:.2});
  CF.punch=Math.min(1,CF.punch+.5);}
 return r;};}

/* ---- animation: mobs ease into and out of their stride, bob, flinch, and fall over ---- */
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);if(photo?.on)return;
 for(const e of entities){const m=e.model;if(!m?.g)continue;const md=MOB_DEFS[e.kind]||{};if(md.boat)continue;const g=m.g;g.rotation.order='YXZ';
  const lp=e._lp||(e._lp=g.position.clone()),sp=Math.hypot(g.position.x-lp.x,g.position.z-lp.z)/Math.max(dt,1e-3);lp.copy(g.position);
  e._mv=lerp(e._mv??0,clamp(sp/2.5,0,1),Math.min(1,dt*8));const mv=e._mv;
  // stride: the base loop sets full amplitude at the current phase; scale toward rest when stopping
  for(const l of m.limbs)if(!l.idle)l.node.rotation[l.axis]=l.base+(l.node.rotation[l.axis]-l.base)*Math.min(1,.15+mv);
  if(e.sleeping)continue;
  // smooth turning (the AI ticks at 20 Hz)
  e._ry=e._ry===undefined?e.yaw:e._ry+wrapAngle(e.yaw-e._ry)*Math.min(1,dt*14);g.rotation.y=e._ry;
  if(!md.fly&&!e.dead&&(e.onGround??true))g.position.y+=Math.abs(Math.sin(e.walk))*.045*mv*mobScale(e);
  if(e.dead){const t=Math.min(1,e.dead/.42);g.rotation.z=Math.PI/2*(1-Math.pow(1-t,3))*(e._dz||(e._dz=Math.random()<.5?1:-1));g.position.y-=t*.08;m.mat?.color?.setRGB(.9,.25,.25);continue;}
  // flinch: snap back away from the hit, then recover
  if(e.hurt>0){const k=Math.sin(clamp((.45-e.hurt)/.45,0,1)*Math.PI);g.rotation.x=-.32*k;g.scale.y*=1-.07*k;}else g.rotation.x=0;}};}
// the player model: a fuller stride with arms that swing wider, and a proper overhead chop
// Classic block-character gait: straight limbs that pendulum straight forward and back from the hip and
// shoulder, each arm swinging with the opposite leg (right arm forward as the left leg steps), no side flare.
{const _ph=poseHumanoid;poseHumanoid=function(model,walk,moving,swing=0,pitch=0){_ph(model,walk,moving,swing,pitch);const n=model.nodes;
 const ph=Math.sin(walk),amp=moving*1.0;
 if(n.legR){n.legR.rotation.set(ph*amp,0,0);n.legL.rotation.set(-ph*amp,0,0);}
 if(n.armL){const t=performance.now()/1000,idle=1-Math.min(1,moving*3);
  n.armL.rotation.set(ph*amp*.9+Math.sin(t*1.1)*.05*idle,0,-.05*idle-Math.cos(t*1.3)*.05*idle);
  if(!(swing>0&&swing<1))n.armR.rotation.set(-ph*amp*.9-Math.sin(t*1.1)*.05*idle,0,.05*idle+Math.cos(t*1.3)*.05*idle);}
 if(swing>0&&swing<1&&n.armR){const wind=swing<.25?swing/.25:1,s=swing<.25?0:Math.sin((swing-.25)/.75*Math.PI*.5);
  n.armR.rotation.x=-2.4*wind+1.7*s;n.armR.rotation.y=.35*wind-.55*s;n.armR.rotation.z=-.2*wind+.1*s;if(n.body)n.body.rotation.y=-.2*wind+.38*s;}
 else if(n.body)n.body.rotation.y=0;};}

/* ---- first person: landing dip, hit impulse, crack pulse ---- */
{const _rh=renderHeld;renderHeld=function(){_rh();const m=held.mesh;if(!m||cameraMode>0)return;
 m.position.y-=CF.land*.09;m.position.z+=CF.punch*.035;m.rotation.z+=CF.land*.05;
 if(player.sprinting&&player.onGround&&!GUNS[inv.heldId()])m.rotation.x-=.08;};}
{const _uc=updateCamera;updateCamera=function(dt){_uc(dt);if(cameraMode===0&&CONFIG.bob&&CF.land>.01&&!photo?.on)camera.position.y-=CF.land*.14;};}
function cfFrame(dt){
 const og=player.onGround;if(og&&!CF.wasGround&&CF.lastVy<-7&&!player.flying&&!player.inWater)CF.land=Math.min(1,(-CF.lastVy-6)/14);CF.wasGround=og;CF.lastVy=player.vel.y;
 CF.land=Math.max(0,CF.land-dt*3.2);CF.punch=Math.max(0,CF.punch-dt*6);
 if(CF.crackPulse>0&&typeof crackMesh!=='undefined'){CF.crackPulse=Math.max(0,CF.crackPulse-dt*10);crackMesh.scale.setScalar(1.005+CF.crackPulse*.03);}
 cfUpdateBlood(dt);cfUpdateSlash(dt);cfUpdateLayer(dt);updateMinimap(dt);}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);try{cfFrame(dt);}catch(err){if(!CF.warned){CF.warned=true;console.warn('polish',err);}}};}

/* ---- the corner minimap: 48 blocks around you, turning with you; mobs, players and pins ---- */
const MM={R:48,M:12,UP:4,t:0,cv:null,off:null,big:null,coord:null};
// Terrain is baked into a buffer M blocks wider than the view and re-baked only when you drift
// M/2 blocks from its centre (or every few seconds); the dial itself redraws every frame from that
// buffer at your exact (interpolated) position, pre-upscaled so rotation stays crisp but smooth.
function updateMinimap(dt){
 if(!MM.cv){cfInitLayer();MM.cv=el('canvas',null,null,$('hud'));MM.cv.id='miniMap';MM.cv.width=MM.cv.height=192;MM.coord=el('div',null,null,$('hud'));MM.coord.id='miniCoord';}
 const show=CONFIG.minimap&&['playing','chat','inventory'].includes(gameState)&&$('hud').style.opacity!=='0'&&!photo?.on;
 setStyle(MM.cv,'display',show?'block':'none');setStyle(MM.coord,'display',show?'block':'none');if(!show)return;
 const R=MM.R,M=MM.M,N=(R+M)*2,U=MM.UP,off=MM.off||(MM.off=Object.assign(document.createElement('canvas'),{width:N,height:N})),big=MM.big||(MM.big=Object.assign(document.createElement('canvas'),{width:N*U,height:N*U}));
 const pp=player.pos,dimK=world.dimension||'o';MM.age=(MM.age||0)-dt;
 if(MM.dim!==dimK||!(MM.age>0)||Math.abs(pp.x-MM.cx)>M/2||Math.abs(pp.z-MM.cz)>M/2){
  MM.dim=dimK;MM.age=3;const bx=Math.floor(pp.x),bz=Math.floor(pp.z);MM.cx=bx;MM.cz=bz;
  const o=off.getContext('2d'),img=o.createImageData(N,N),D=img.data,dim=wpDim(),slice=dim==='nether'?clamp(Math.floor(player.pos.y)+1,2,CH-2):-1,H=new Int16Array(N*N).fill(-1),HR=N/2;
  let ck=null,cm=null;
  for(let pz=0;pz<N;pz++)for(let px=0;px<N;px++){const wx=bx-HR+px,wz=bz-HR+pz,o4=(pz*N+px)*4,k=(wx>>4)+','+(wz>>4);
   if(k!==ck){ck=k;const c=world.get(wx>>4,wz>>4);cm=c?.data?mapChunk(c,slice):null;}
   if(cm){const i=(wx&15)+((wz&15)<<4);D[o4]=cm.col[i*3];D[o4+1]=cm.col[i*3+1];D[o4+2]=cm.col[i*3+2];H[pz*N+px]=cm.h[i];}else{D[o4]=22;D[o4+1]=24;D[o4+2]=30;}D[o4+3]=255;}
  for(let pz=1;pz<N;pz++)for(let px=0;px<N;px++){const a=H[pz*N+px],b=H[(pz-1)*N+px];if(a<0||b<0)continue;const k=a>b?1.14:a<b?.82:1;if(k!==1){const o4=(pz*N+px)*4;D[o4]=Math.min(255,D[o4]*k);D[o4+1]=Math.min(255,D[o4+1]*k);D[o4+2]=Math.min(255,D[o4+2]*k);}}
  o.putImageData(img,0,0);const bg=big.getContext('2d');bg.imageSmoothingEnabled=false;bg.drawImage(off,0,0,N*U,N*U);}
 const x=MM.cv.getContext('2d'),W=192,sc=W/(R*2),yaw=player.yaw,HR=N/2;
 x.save();x.clearRect(0,0,W,W);x.beginPath();x.arc(W/2,W/2,W/2,0,Math.PI*2);x.clip();x.fillStyle='#16181e';x.fillRect(0,0,W,W);
 x.translate(W/2,W/2);x.rotate(yaw);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(big,(MM.cx-HR-pp.x)*sc,(MM.cz-HR-pp.z)*sc,N*sc,N*sc);
 const dot=(wx,wz,r,col,ring)=>{const dx=(wx-pp.x)*sc,dz=(wz-pp.z)*sc;if(dx*dx+dz*dz>(W/2-4)*(W/2-4))return;x.fillStyle=ring||'#000';x.fillRect(dx-r-1.5,dz-r-1.5,r*2+3,r*2+3);x.fillStyle=col;x.fillRect(dx-r,dz-r,r*2,r*2);};
 for(const e of entities){if(e.dead||Math.abs(e.pos.y-player.pos.y)>24)continue;const md=MOB_DEFS[e.kind];if(md.boat)continue;const q=e.model?.g?.position||e.pos;dot(q.x,q.z,md.boss?5:3,md.hostile?'#ff4b3e':e.tamed?'#7fd0ff':'#9be36b');}
 if(net.role)for(const a of net.avatars.values())if(a.model.g.visible){const q=a.model.g.position;dot(q.x,q.z,4,'#ffffff','#1b5cff');}
 for(const w of (typeof wpList==='function'?wpList():[])){let dx=(w.x+.5-pp.x)*sc,dz=(w.z+.5-pp.z)*sc;const l=Math.hypot(dx,dz),mx=W/2-9;if(l>mx){dx*=mx/l;dz*=mx/l;}
  x.save();x.translate(dx,dz);x.rotate(Math.PI/4);x.fillStyle='#000';x.fillRect(-6,-6,12,12);x.fillStyle=WP_COLORS[w.c%8];x.fillRect(-4.5,-4.5,9,9);x.restore();}
 x.restore();
 // you, always pointing up; N on the rim
 x.save();x.translate(W/2,W/2);x.fillStyle='#000';x.beginPath();x.moveTo(0,-12);x.lineTo(9,10);x.lineTo(0,5);x.lineTo(-9,10);x.closePath();x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(0,-8);x.lineTo(6,7);x.lineTo(0,3);x.lineTo(-6,7);x.closePath();x.fill();
 const na=yaw,nr=W/2-12;x.font='bold 18px Tiny5, monospace';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(0,0,0,.6)';x.fillRect(Math.sin(na)*nr-9,-Math.cos(na)*nr-9,18,18);x.fillStyle='#ff5a48';x.fillText('N',Math.sin(na)*nr,-Math.cos(na)*nr+1);x.restore();
 const t=`${Math.floor(player.pos.x)}, ${Math.floor(player.pos.y)}, ${Math.floor(player.pos.z)}`;if(MM.coord.textContent!==t)MM.coord.textContent=t;
}

/* ---- commands ---- */
{const _cmd=command;command=function(line){const a=line.trim().split(/\s+/),c=(a[0]||'').toLowerCase(),on=a[1]==='on'?true:a[1]==='off'?false:null;
 const set=(k,label)=>{CONFIG[k]=on===null?!CONFIG[k]:on;saveSettings();toast(label+(CONFIG[k]?' on':' off'));return true;};
 if(c==='/gore'||c==='/blood'){const r=set('blood','Blood effects');if(!CONFIG.blood){CF.drops.length=0;CF.splats.length=0;}return r;}
 if(c==='/dmgnumbers'||c==='/damagenumbers')return set('dmgNumbers','Damage numbers');
 if(c==='/minimap')return set('minimap','Minimap');
 return _cmd(line);};}

/* ---- command browser: every command, its usage and what it does, above the chat box while
   you type a "/" (filtered as you type; Tab or click completes it). /help opens it. ---- */
const COMMANDS=[
 ['/help','','Show this list of every command'],
 ['/gamemode','<survival|creative|spectator|0|1|3>','Switch game mode (not in hardcore)'],
 ['/time','set <sunrise|day|noon|sunset|night|midnight|hh:mm>','Set the time of day'],
 ['/time','add <ticks|h:mm>','Skip time forward'],
 ['/time','lock | unlock | query','Freeze or resume the day cycle, or show the time'],
 ['/tp','<x> <y> <z>','Teleport (~ for relative, e.g. ~ ~10 ~)'],
 ['/give','<item> [count]','Give yourself an item'],
 ['/weather','<clear|rain|thunder> [seconds]','Change the weather'],
 ['/seed','','Show the world seed'],
 ['/kill','','Kill yourself'],
 ['/spawnpoint','','Set your spawn point here'],
 ['/difficulty','<peaceful|easy|normal|hard>','Change the difficulty'],
 ['/dimension','<overworld|nether|end|groundzero|outerend>','Travel to a dimension'],
 ['/power','','Toggle redstone power on the block you look at'],
 ['/friendlyfire','<on|off>','Let players hurt each other (host)'],
 ['/locate','<fortress|bastion|ruined_portal|silo>','Find the nearest structure'],
 ['/netherupdate','','Upgrade an older world\'s Nether to the new generator'],
 ['/wp','add|remove|track <name>','Add, remove or track a waypoint'],
 ['/wp','list | clear','List or clear waypoints in this dimension'],
 ['/rads','','Show your radiation level'],
 ['/nuke','[bomb|icbm|tactical]','Detonate a nuke where you are looking'],
 ['/hezmas','reset','Reset the Hezmas boss fight'],
 ['/gore','[on|off]','Blood effects'],
 ['/dmgnumbers','[on|off]','Floating damage numbers and mob health bars'],
 ['/minimap','[on|off]','The corner minimap'],
 ['/list','','List players online',()=>!!net.role],
 ['/kick','<name>','Kick a player (host)',()=>net.role==='host'],
 ['/ban','<name>','Ban a player (host)',()=>net.role==='host'],
];
const cmdUI={el:null,sel:0,rows:[]};
function cmdPanel(){
 if(cmdUI.el)return cmdUI.el;const st=document.createElement('style');st.textContent=`
 #cmdList{position:fixed;left:calc(var(--g)*4);bottom:calc(var(--g)*64);max-height:calc(var(--g)*150);overflow-y:auto;min-width:calc(var(--g)*200);max-width:calc(100% - var(--g)*8);
  background:rgba(0,0,0,.78);box-shadow:0 0 0 calc(var(--g)*1) #555;z-index:21;display:none;font-size:calc(var(--g)*8);scrollbar-width:thin}
 #cmdList .h{padding:calc(var(--g)*2) calc(var(--g)*3);color:#aaa;font-size:calc(var(--g)*7);border-bottom:calc(var(--g)*.5) solid #444}
 #cmdList .r{padding:calc(var(--g)*1.5) calc(var(--g)*3);cursor:pointer;white-space:nowrap;display:flex;gap:calc(var(--g)*4)}
 #cmdList .r.on,#cmdList .r:hover{background:rgba(255,255,255,.14)}
 #cmdList .r b{color:#ffff55;font-weight:normal}#cmdList .r i{color:#9fd8ff;font-style:normal}#cmdList .r span{color:#bbb;margin-left:auto;padding-left:calc(var(--g)*6)}`;
 document.head.appendChild(st);cmdUI.el=el('div',null,null,document.body);cmdUI.el.id='cmdList';
 cmdUI.el.addEventListener('mousedown',e=>{const r=e.target.closest('.r');if(!r)return;e.preventDefault();cmdComplete(+r.dataset.i);});
 return cmdUI.el;}
function cmdRefresh(){
 const p=cmdPanel(),v=chatInput.value;if(!chatOpen||!v.startsWith('/')){p.style.display='none';return;}
 const word=v.split(/\s+/)[0].toLowerCase(),typingArgs=/\s/.test(v);
 const list=COMMANDS.filter(c=>!c[3]||c[3]()).filter(c=>typingArgs?c[0]===word:c[0].startsWith(word));
 cmdUI.rows=list;cmdUI.sel=clamp(cmdUI.sel,0,Math.max(0,list.length-1));
 if(!list.length){p.style.display='none';return;}
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
 p.innerHTML=`<div class="h">${word==='/'?'All commands':list.length+' command'+(list.length>1?'s':'')} · Tab to complete · ↑↓ history</div>`+
  list.map((c,i)=>`<div class="r${i===cmdUI.sel&&!typingArgs?' on':''}" data-i="${i}"><b>${c[0]}</b><i>${esc(c[1])}</i><span>${esc(c[2])}</span></div>`).join('');
 p.style.display='block';}
function cmdComplete(i){const c=cmdUI.rows[i];if(!c)return;chatInput.value=c[0]+' ';chatInput.focus();cmdRefresh();}
chatInput.addEventListener('input',()=>{cmdUI.sel=0;cmdRefresh();});
document.addEventListener('keydown',e=>{if(!chatOpen)return;
 if(e.code==='Tab'){e.preventDefault();e.stopImmediatePropagation();if(!/\s/.test(chatInput.value)&&cmdUI.rows.length){const n=cmdUI.rows.length,k=e.shiftKey?-1:1,first=chatInput.value===cmdUI.rows[cmdUI.sel]?.[0]+' ';cmdComplete(cmdUI.sel);if(first){cmdUI.sel=(cmdUI.sel+k+n)%n;}}return;}
 setTimeout(cmdRefresh,0);},true);
{const _oc=openChat;openChat=function(){_oc();cmdUI.sel=0;setTimeout(cmdRefresh,0);};}
{const _cc=closeChat;closeChat=function(){_cc();if(cmdUI.el)cmdUI.el.style.display='none';};}
// /help opens the browser (and still prints the short summary in chat)
{const _cmd=command;command=function(line){const c=line.trim().split(/\s+/)[0].toLowerCase();
 if(c==='/help'||c==='/?'||c==='/commands'){const r=_cmd('/help');setTimeout(()=>{if(['playing','chat'].includes(gameState)){openChat();chatInput.value='/';cmdRefresh();}},0);return r;}
 return _cmd(line);};}

/* =========================================================================
   59. FIRE, HELD LIGHT & BLAST RAGDOLLS — flint and steel (or a fire charge) lights the block face you
       right-click. Fire spreads to and eats flammable blocks (wood, leaves,
       wool, plants, hay…), sets off TNT, burns players and mobs standing in
       it, and goes out once its fuel is gone (netherrack and magma keep it
       burning forever). The host runs spread; everyone draws the flames.
   ========================================================================= */
const FIRE={on:new Map(),t:0,max:500,hurtT:0,fxT:0,mobT:0};
const FLAM=new Uint8Array(BLOCK_ID_LIMIT);   // 0 never burns, 1 slow (wood), 2 fast (leaves, wool, plants)
for(const b of BLOCKS){if(!b||b.fire||b.container||b.liquid||/crimson|warped|kelp|seagrass|coral|lily|nether|soul|wither|chorus/.test(b.name))continue;
 if(b.plant||LEAVES.has(b.id)||/leaves|wool|carpet|hay|vine|bookshelf|scaffold|tall_grass|fern|dead_bush/.test(b.name))FLAM[b.id]=2;
 else if(b.sound==='wood'||b.sound==='cloth'||b.name==='tnt')FLAM[b.id]=1;}
const FIRE_ETERNAL=new Set(['netherrack','magma_block'].map(n=>B[n]).filter(Boolean));
const FIRE_NB=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function fireTrack(x,y,z){const k=posKey(x,y,z);if(!FIRE.on.has(k))FIRE.on.set(k,{x,y,z,age:0,life:0,next:.3+Math.random()*.4});}
function fireFuel(x,y,z){let n=0;for(const d of FIRE_NB)if(FLAM[world.getBlock(x+d[0],y+d[1],z+d[2])])n++;return n;}
function fireCanSit(x,y,z){const id=world.getBlock(x,y,z);if(!(id===0||id===B.tall_grass))return false;const b=BLOCKS[world.getBlock(x,y-1,z)];return !!(b&&b.solid&&!b.liquid)||fireFuel(x,y,z)>0;}
function igniteAt(x,y,z){if(y<1||y>=CH-1||!fireCanSit(x,y,z))return false;world.setBlock(x,y,z,B.fire);fireTrack(x,y,z);return true;}
function fireSound(x,y,z,kind){const r=auRig();if(!r)return;const b=auBus(r,x,y,z,1,6),D=b.node,t=r.ctx.currentTime;
 if(kind==='strike'){auN(r,D,t,.09,'highpass',3200,1,.35);auN(r,D,t+.03,.25,'bandpass',900,.8,.25,.02);}
 else{for(let i=0;i<3;i++)auN(r,D,t+Math.random()*.25,.03+Math.random()*.03,'bandpass',1400+Math.random()*2400,2,.12+Math.random()*.1);auN(r,D,t,.5,'lowpass',380,.7,.08,.12);}}
// new fire blocks (yours, the host's, a guest's) are tracked for spread, flames and damage
{const _sb=world.setBlock;world.setBlock=function(x,y,z,id,...rest){const r=_sb.call(this,x,y,z,id,...rest);if(id===B.fire)fireTrack(x,y,z);return r;};}
// fire saved in a world (or loaded with a chunk) is picked up again by the random ticks
{const _rt=randomBlockTick;randomBlockTick=function(x,y,z){if(world.getBlock(x,y,z)===B.fire)fireTrack(x,y,z);return _rt(x,y,z);};}
// right-click: flint and steel / fire charge light the face you point at (portals, TNT and the bomb keep their own uses)
{const _pi=portalInteract;portalInteract=function(){
 if(_pi())return true;const id=inv.heldId(),t=target;
 if(!t||(id!==B.flint_and_steel&&id!==B.fire_charge)||t.id===B.tnt||t.id===B.obsidian)return false;
 const x=t.x+t.nx,y=t.y+t.ny,z=t.z+t.nz;swing();
 if(igniteAt(x,y,z)){fireSound(x+.5,y+.5,z+.5,'strike');if(id===B.flint_and_steel)wearHeld();else if(player.mode==='survival')inv.consumeHeld();}
 else fireSound(x+.5,y+.5,z+.5,'strike');
 return true;};}
// flames: upright noisy tongues (boomFx kind 7) that lick up from the block, embers that drift up and
// a thin smoke wisp; nearer fires get more of them
function fireFlames(f,k,d2){
 boomInit();const near=d2<256?1:d2<576?.6:.35,cx=f.x+.5,cz=f.z+.5,P=boomPart;
 const big=fireFuel(f.x,f.y,f.z)>0||FLAM[world.getBlock(f.x,f.y-1,f.z)]?1:.75,n=k*11*near*big;
 for(let left=n;left>0&&(left>=1||Math.random()<left);left--){const a=Math.random()*6.283,r=Math.random()*.32;
  const sz=(.5+Math.random()*.45)*big;P({x:cx+Math.cos(a)*r,y:f.y+sz*.42,z:cz+Math.sin(a)*r,vx:(Math.random()-.5)*.25,vy:.4+Math.random()*.5,vz:(Math.random()-.5)*.25,kind:7,heat:.9+Math.random()*.1,cool:.9+Math.random()*.6,
   size:sz,grow:-.25,growK:1.6,life:.38+Math.random()*.32,drag:1.4,rise:.5,op:1,rot:0,spin:0});}
 if(Math.random()<k*1.8*near)P({x:cx+(Math.random()-.5)*.6,y:f.y+.4,z:cz+(Math.random()-.5)*.6,vx:(Math.random()-.5)*.8,vy:1.6+Math.random()*1.6,vz:(Math.random()-.5)*.8,kind:2,heat:.9,cool:1.1+Math.random(),size:.035+Math.random()*.03,life:1+Math.random()*1.2,drag:.8,rise:.4});
 if(Math.random()<k*.7*near)P({x:cx+(Math.random()-.5)*.4,y:f.y+1.1,z:cz+(Math.random()-.5)*.4,vx:(Math.random()-.5)*.2,vy:.6+Math.random()*.4,vz:(Math.random()-.5)*.2,kind:1,heat:0,size:.22,grow:.7,growK:.9,life:1.6+Math.random()*1.2,drag:.6,rise:.4,op:.16});
}
// explosions (TNT, creepers, grenades, rockets, nukes) leave fires behind on the ground and in trees
function blastFires(x,y,z,radius,count){
 if(net.role==='client'||!(radius>=1.5))return;let lit=0;
 for(let i=0;i<count&&lit<count*.5;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*radius*1.25,bx=Math.floor(x+Math.cos(a)*r),bz=Math.floor(z+Math.sin(a)*r);
  for(let by=Math.floor(y+radius*.8);by>=Math.floor(y-radius*1.2);by--){const id=world.getBlock(bx,by,bz);if(id<0)break;if(id!==0&&id!==B.tall_grass)continue;
   const below=world.getBlock(bx,by-1,bz);if(below<=0||below===B.fire||BLOCKS[below].liquid)continue;
   if(Math.random()<(FLAM[below]||fireFuel(bx,by,bz)?.7:.3)&&igniteAt(bx,by,bz))lit++;break;}}
}
{const _ex=explode;explode=function(x,y,z,radius){const r=_ex.apply(this,arguments);
 try{const cid=world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z));if(!(cid>0&&BLOCKS[cid].liquid))blastFires(x,y,z,radius,Math.round(radius*radius*.9));}catch(err){}return r;};}
{const _cc=carveChunkLive;carveChunkLive=function(b,cx,cz){const r=_cc.apply(this,arguments);
 try{if(net.role!=='client'&&world.get(cx,cz)?.data&&FIRE.on.size<FIRE.max-40)for(let i=0;i<10;i++){const x=cx*16+((Math.random()*16)|0),z=cz*16+((Math.random()*16)|0),d=Math.hypot(x-b.x,z-b.z);
  if(d>b.R*1.05||d<b.R*.25)continue;let y=CH-2;while(y>1&&world.getBlock(x,y,z)===0)y--;if(Math.random()<.55)igniteAt(x,y+1,z);}}catch(err){}return r;};}
function tickBlockFire(dt){
 if(!FIRE.on.size||gameState==='title'||gameState==='loading')return;
 const host=net.role!=='client',p=player.pos,cam=camera.position;
 // standing in fire: burning, plus a sting while you're in the flames
 FIRE.hurtT-=dt;const fx=Math.floor(p.x),fz=Math.floor(p.z);
 if(player.mode!=='creative'&&!(player.effects?.fire_resistance>0)&&(world.getBlock(fx,Math.floor(p.y),fz)===B.fire||world.getBlock(fx,Math.floor(p.y+1),fz)===B.fire)){player.fire=Math.max(player.fire||0,6);if(FIRE.hurtT<=0){FIRE.hurtT=.75;damage(1,'fire');}}
 // flames, embers and smoke near you; a crackle now and then
 FIRE.fxT+=dt;if(FIRE.fxT>.05){const k=FIRE.fxT;FIRE.fxT=0;let n=0;
  for(const f of FIRE.on.values()){const dx=f.x+.5-cam.x,dy=f.y+.5-cam.y,dz=f.z+.5-cam.z,d2=dx*dx+dy*dy+dz*dz;if(d2>900)continue;if(++n>80)break;
   fireFlames(f,k,d2);
   if(d2<256&&Math.random()<k*.35)fireSound(f.x+.5,f.y+.5,f.z+.5,'crackle');}}
 if(!host)return;
 // mobs standing in fire catch alight
 FIRE.mobT-=dt;if(FIRE.mobT<=0){FIRE.mobT=.25;for(const e of entities){if(e.dead||MOB_DEFS[e.kind]?.fireImmune)continue;const id=world.getBlock(Math.floor(e.pos.x),Math.floor(e.pos.y),Math.floor(e.pos.z));if(id===B.fire){e.onFire=Math.max(e.onFire||0,5);if(!(e.hurt>0))hurtMob(e,1);}}}
 FIRE.t-=dt;if(FIRE.t>0)return;const step=.25;FIRE.t=step;
 const list=[...FIRE.on.values()];
 for(const f of list){const k=posKey(f.x,f.y,f.z);
  if(!world.get(f.x>>4,f.z>>4)){FIRE.on.delete(k);continue;}   // unloaded: the random ticks pick it up again
  if(world.getBlock(f.x,f.y,f.z)!==B.fire){FIRE.on.delete(k);continue;}
  f.next-=step;if(f.next>0)continue;f.next=.6+Math.random()*.8;
  const below=world.getBlock(f.x,f.y-1,f.z),eternal=FIRE_ETERNAL.has(below),fuel=fireFuel(f.x,f.y,f.z);
  if(!f.life)f.life=(FLAM[below]||fuel?10:3)+Math.random()*6;f.age+=.6;
  // water next to it, no floor and no fuel, or simply burnt out
  let wet=false;for(const d of FIRE_NB)if(BLOCKS[world.getBlock(f.x+d[0],f.y+d[1],f.z+d[2])]?.fluid==='water')wet=true;
  if(wet||(!eternal&&!fuel&&!BLOCKS[below]?.solid)||(!eternal&&f.age>f.life&&Math.random()<.45)){world.setBlock(f.x,f.y,f.z,0);FIRE.on.delete(k);continue;}
  // eat the neighbours
  for(const d of FIRE_NB){const x=f.x+d[0],y=f.y+d[1],z=f.z+d[2],id=world.getBlock(x,y,z),fl=FLAM[id];if(!fl)continue;
   if(Math.random()>(fl===2?.11:.03)*(d[1]===1?1.5:1))continue;
   if(id===B.tnt){primeTNT(x,y,z);continue;}
   world.setBlock(x,y,z,0);if(FIRE.on.size<FIRE.max&&Math.random()<.7&&fireCanSit(x,y,z)){world.setBlock(x,y,z,B.fire);}}
  // leap to nearby air next to fuel (more upward, like hot air)
  if(FIRE.on.size<FIRE.max&&fuel&&Math.random()<.2){const x=f.x+((Math.random()*3)|0)-1,y=f.y+((Math.random()*4)|0)-1,z=f.z+((Math.random()*3)|0)-1;
   if(world.getBlock(x,y,z)===0&&fireFuel(x,y,z)&&Math.random()<.5)igniteAt(x,y,z);}
 }
}
{const _te=tickEntities;tickEntities=function(dt){_te(dt);try{tickBlockFire(dt);}catch(err){if(!FIRE.warned){FIRE.warned=true;console.warn('fire',err);}}};}

// ---- held light: a torch (or any glowing block, or a lava bucket) in either hand lights up what's
// around you, like a moving block light. Shaders add a warm, flickering point light on top (U.uHand).
const HAND={w:0,t:0};
function heldLightOf(id){if(!id)return 0;if(id===B.lava_bucket)return 15;const b=isBlockId(id)&&BLOCKS[id];return b&&b.light||0;}
function updateHandLight(dt){
 const on=['playing','inventory','chat','paused','photo'].includes(gameState)&&player.health>0;
 const main=heldLightOf(inv.heldId()),off=heldLightOf(offhand[0]?.id),lvl=on?Math.max(main,off):0;
 const torchy=[B.torch,B.soul_torch].includes(off>=main?offhand[0]?.id:inv.heldId());
 const want=(player.eyeInWater&&torchy)?0:Math.min(1,lvl/14);
 HAND.w+=(want-HAND.w)*Math.min(1,dt*(want>HAND.w?6:4));HAND.t+=dt;
 const t=HAND.t,fl=.93+.04*Math.sin(t*13.1)+.03*Math.sin(t*7.3+1.3)+.02*Math.sin(t*23.7+.4);
 // the light sits in the hand holding it: left for the offhand, right for the main hand, a little ahead of you
 const side=off>=main?-1:1,y=player.yaw,p=player.pos,sx=Math.cos(y)*.32*side,sz=-Math.sin(y)*.32*side;
 U.uHand.value.set(p.x+sx-Math.sin(y)*.35,p.y+player.eye-.45,p.z+sz-Math.cos(y)*.35,HAND.w>.003?HAND.w*fl:0);
}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);try{updateHandLight(dt);}catch(err){if(!HAND.warned){HAND.warned=true;console.warn('hand light',err);}}};}

// ---- explosions launch mobs: a big arc away from the blast, tumbling end over end with flailing
// limbs, a bounce or two (off walls too), and corpses that fly before they puff away. Small mobs go
// further; bosses, turrets and flyers just take the normal shove. The host runs it; positions sync.
function flingMob(e,r,power){
 const d=MOB_DEFS[e.kind];if(!d||d.boss||d.flying||e.kind==='sentry'||e.rider||riding===e||!(r.impact>.12)||net.role==='client')return;
 const sc=mobScale(e),light=clamp(1.1/(d.w*2*d.h*sc+.4),.55,1.7),k=r.impact*light*(.8+power*.12),hl=Math.hypot(r.nx,r.nz)||1;
 const rnd=()=>(Math.random()-.5)*2;
 e.fling={t:0,vx:r.nx/hl*k*24+rnd()*1.5,vz:r.nz/hl*k*24+rnd()*1.5,bounces:0,
  sx:rnd()*9+Math.sign(rnd())*6*k,sy:rnd()*7,sz:rnd()*9,rx:0,ry:0,rz:0};
 e.vel.y=Math.max(e.vel.y,6+k*15);e.knockX=e.knockZ=0;e.onGround=false;
}
function flingStep(e,dt,run){
 const f=e.fling;f.t+=dt;const vy0=e.vel.y;
 e.vel.x=f.vx;e.vel.z=f.vz;run(e,dt);
 if(Math.abs(e.vel.x)<1e-4&&Math.abs(f.vx)>1){f.vx*=-.35;f.sz*=-1;}   // smacked into a wall: rebound
 if(Math.abs(e.vel.z)<1e-4&&Math.abs(f.vz)>1){f.vz*=-.35;f.sx*=-1;}
 const air=Math.exp(-dt*.35);f.vx*=air;f.vz*=air;f.rx+=f.sx*dt;f.ry+=f.sy*dt;f.rz+=f.sz*dt;
 if(e.onGround&&f.t>.12){
  if(vy0<-7&&f.bounces<2){f.bounces++;e.vel.y=-vy0*.38;e.onGround=false;f.vx*=.55;f.vz*=.55;f.sx*=.6;f.sz*=.6;if(!e.dead)sfx.mob(e.kind,true,e.pos);}
  else{f.vx*=Math.exp(-dt*9);f.vz*=Math.exp(-dt*9);if(Math.hypot(f.vx,f.vz)<.6||f.t>4)e.fling=null;}}
 if(f.t>6)e.fling=null;
}
{const _mp=mobPhysics;mobPhysics=function(e,dt){if(e.fling&&!e.dead)return flingStep(e,dt,_mp);return _mp(e,dt);};}
// corpses keep flying: hold the death timer while they're airborne
{const _te=tickEntities;tickEntities=function(dt){_te(dt);if(net.role==='client')return;
 for(const e of entities){if(!e.dead||!e.fling)continue;e.prev.copy(e.pos);flingStep(e,dt,mobPhysics);if(e.fling&&e.fling.t<3.5)e.dead=.001;else e.fling=null;}};}
// the tumble: rotate about the body's middle so it cartwheels instead of pivoting on its feet
const _flC=new THREE.Vector3(),_flE=new THREE.Euler();
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);if(photo?.on)return;
 for(const e of entities){const f=e.fling,m=e.model;if(!f||!m?.g)continue;const g=m.g,h=MOB_DEFS[e.kind].h*mobScale(e)*.5;
  _flE.set(f.rx,e.yaw+f.ry,f.rz,'YXZ');g.rotation.copy(_flE);_flC.set(0,h,0);g.position.y+=h;_flC.applyEuler(_flE);g.position.sub(_flC);
  if(m.limbs)for(let i=0;i<m.limbs.length;i++){const l=m.limbs[i];l.node.rotation[l.axis]=Math.sin(f.t*22+i*1.9)*1.3;}}};}

/* =========================================================================
   60. ROADMAP & ACHIEVEMENTS — J (or Pause → Roadmap) opens a short route to
       beating the game: what to do next and how to get into each dimension,
       with a tick on the stages you have done. L opens the Achievements tab:
       every advancement, earned or still locked (with a hint), not just toasts.
       ADVANCEMENTS is the registry; awardAdvancement() keeps working by name.
   ========================================================================= */
const ADVANCEMENTS=[
 ['Getting Wood','log','Chop down a tree for its logs'],['Stone Age','cobblestone','Mine cobblestone with a pickaxe'],['Acquire Hardware','iron_ingot','Smelt an iron ingot'],
 ['Fresh Bread','bread','Bake bread from wheat'],['Shining Discovery','diamond','Find a diamond'],['Monster Hunter','iron_sword','Defeat a hostile creature'],
 ['Patient Angler','fishing_rod','Catch something with a fishing rod'],['Hot Topic','blaze_rod','Take a blaze rod from a Nether Fortress blaze'],
 ['The End?','eye_of_ender','Open an End portal'],['Free the End','starwing_heart','Defeat the Starwing'],
 ['Hot Rocks','raw_uranium','Mine uranium ore'],['Enriched','enriched_uranium','Enrich uranium at an Enrichment Table'],['Weapons-Grade','weapons_grade_uranium','Refine weapons-grade uranium'],
 ['Gunsmith','receiver','Build something at the Armory Workbench'],['Lock and Load','pistol','Build your first gun'],['Critical Mass','nuclear_warhead','Assemble a nuclear warhead'],
 ['Glowing','geiger_counter','Soak up a dangerous dose of radiation'],['Brighter Than a Thousand Suns','atomic_bomb','Set off an atomic bomb'],['Mutually Assured','icbm','Launch an ICBM'],
 ['Silo Breaker','minigun','Defeat a silo Juggernaut'],['Duck and Cover','sandbags','Survive a tactical nuke in Ground Zero'],['Warlord Down','reactor_core','Destroy Hezmas, Warlord of Ground Zero'],
];
const ADV_EXTRA=[];   // later sections push [name, icon, hint] here
const advList=()=>ADVANCEMENTS.concat(ADV_EXTRA);
const ROADMAP=[
 {t:'Survive the first night',done:'Stone Age',tips:['Punch logs → planks → crafting table → wooden pickaxe, then stone tools.','Coal + stick = torches. Wool + planks = a bed to sleep through the night.']},
 {t:'Iron',done:'Acquire Hardware',tips:['Iron ore needs a stone pickaxe; smelt raw iron in a furnace.','Make iron tools, armor, a bucket and a shield (offhand: F swaps).']},
 {t:'Diamonds',done:'Shining Discovery',tips:['Dig deep, below the deepslate line, with an iron pickaxe.','A diamond pickaxe mines obsidian. Enchant gear with lapis + XP.']},
 {t:'Into the Nether',done:'Hot Topic',get:'Obsidian frame 4 wide × 5 tall (corners optional), light it with flint and steel. Stand inside for 2 s.',tips:['Water poured on still lava makes obsidian.','Wear one gold armor piece so piglins leave you alone.','Find a Nether Fortress (/locate fortress) and kill blazes for rods.']},
 {t:'The End',done:'Free the End',get:'12 End Portal Frames in a 5×5 ring (no corners) around a 3×3 hole.',tips:['Eye of Ender = blaze powder + nether quartz + emerald (makes 2).','Frame = eye on top, glass-obsidian-glass below.','Break the crystals on the pillars, then bring down the Starwing.']},
 {t:'The Atomic Age',done:'Enriched',tips:['Uranium ore (deep, iron pickaxe) → yellowcake in a furnace → Enrichment Table powered by redstone.','Steel = iron + 2 coal, smelted. Lead = smelted depleted uranium.','Armory Workbench builds guns, armor and Rad-Away. Silo Juggernauts drop launch keys.']},
 {t:'Ground Zero',done:'Warlord Down',get:'Frame of lead blocks 4 × 5 (2 × 3 opening); right-click it with a uranium fuel rod (steel around enriched uranium).',tips:['Bring hazmat or combat armor and Rad-Away.','Hit Hezmas’ reactor pack from behind. His core powers the Cherenkov Lance.']},
];
let journalTab=0;
function buildJournal(panel){
 const css='.rm{position:absolute;left:calc(var(--g)*8);top:calc(var(--g)*30);right:calc(var(--g)*8);bottom:calc(var(--g)*8);overflow-y:auto;font-size:calc(var(--g)*9);line-height:1.3;color:#303030;user-select:text}'+
  '.rm h4{margin:calc(var(--g)*5) 0 calc(var(--g)*1);font-size:calc(var(--g)*10);color:#202020;font-weight:normal}.rm h4 b{display:inline-block;width:calc(var(--g)*12);color:#2a7a2a}.rm h4 i{font-style:normal;color:#666}'+
  '.rm .get{background:#ddd2a8;border-left:calc(var(--g)*2) solid #a08030;padding:calc(var(--g)*1) calc(var(--g)*3);margin:calc(var(--g)*1) 0}.rm ul{margin:0;padding-left:calc(var(--g)*11)}'+
  '.rm .adv{display:flex;align-items:center;gap:calc(var(--g)*5);padding:calc(var(--g)*2);margin-bottom:calc(var(--g)*1);background:#b4b4b4}.rm .adv img{width:calc(var(--g)*16);height:calc(var(--g)*16);image-rendering:pixelated}'+
  '.rm .adv.off{opacity:.55}.rm .adv.off img{filter:grayscale(1) brightness(.4)}.rm .adv small{display:block;color:#505050}.jt{position:absolute;top:calc(var(--g)*6);height:calc(var(--g)*16);font-size:calc(var(--g)*9);margin:0}';
 el('style',null,null,panel,css);
 const all=advList(),got=all.filter(a=>advancements.has(a[0])).length;
 [['Roadmap',8],['Achievements '+got+'/'+all.length,148]].forEach(([name,x],i)=>{const b=el('button','btn jt',{left:g(x),width:g(136)},panel,name);if(i===journalTab)b.style.color='#ffffa0';b.onclick=()=>{journalTab=i;buildGui();};});
 const box=el('div','rm',null,panel);
 if(journalTab===0){
  box.innerHTML=ROADMAP.map((s,i)=>{const done=advancements.has(s.done);return `<h4><b>${done?'✔':(i+1)+'.'}</b>${s.t}${done?' <i>· done</i>':''}</h4>${s.get?`<div class="get">Get in: ${s.get}</div>`:''}<ul>${s.tips.map(t=>`<li>${t}</li>`).join('')}</ul>`;}).join('')+
   '<h4><b>?</b>Stuck?</h4><ul><li>T opens chat; /help lists every command. /locate finds structures.</li><li>Recipe book: the green book in the inventory. M map, V camera, P photo mode, L achievements.</li><li>Options → Controls lists and rebinds every key.</li></ul>';
 }else{
  const order=all.slice().sort((a,b)=>(advancements.has(b[0])?1:0)-(advancements.has(a[0])?1:0));
  for(const [name,icon,hint] of order){const on=advancements.has(name),row=el('div','adv'+(on?'':' off'),null,box);const im=el('img',null,null,row);im.src=iconURL(B[icon]??B.log);
   el('div',null,null,row,`${on?name:name+' 🔒'}<small>${hint}</small>`);}
 }
}
document.addEventListener('keydown',e=>{if(gameState!=='playing'||e.target?.tagName==='INPUT'||e.code!=='KeyL')return;e.preventDefault();journalTab=1;openGui('journal');});

/* =========================================================================
   61. WORKSHOP & VILLAGE — the anvil repairs (with a second copy of the item
       or its material), merges enchantments and renames (name in stack.en.nm,
       prior-work count in en.rw), paid in XP levels; it replaces repair kits
       (old kits keep working). The campfire is a 4-slot container that cooks
       food without fuel (30 s each, popped out on top), with flames, a tall
       smoke column and the food drawn on the logs. The lectern opens the
       Roadmap; the bell calls villagers home for 45 s. Lectern and anvil are
       villager job sites.
   ========================================================================= */
const stackName=st=>st?.en?.nm||itemLabel(st?.id);
function takeLevels(n){const [l,f]=xpLevel(player.xp),nl=Math.max(0,l-n);let t=0;for(let i=0;i<nl;i++)t+=xpForLevel(i);player.xp=t+f*xpForLevel(nl);}
function wsSound(kind,x,y,z){const r=auRig();if(!r)return;const b=auBus(r,x,y,z,1,8),D=b.node,t=r.ctx.currentTime;
 if(kind==='anvil'){for(const [f,v] of [[880,.16],[1312,.1],[2093,.06],[3150,.03]])auT(r,D,t,.55,'sine',f,0,v);auN(r,D,t,.06,'bandpass',3000,1.5,.25);}
 else if(kind==='bell'){for(const [f,v,d] of [[523.3,.22,2.8],[1046,.12,2.2],[1252,.08,1.6],[1568,.06,1.3],[2637,.03,.8]])auT(r,D,t,d,'sine',f,0,v,.004);auN(r,D,t,.04,'highpass',4000,1,.12);}
 if(typeof subtitle==='function')subtitle(kind==='anvil'?'Anvil clangs':'Bell rings',x,y,z);}
/* ---- anvil ---- */
const anvil={a:[null],b:[null],out:[null],name:'',cost:0,use:1,why:''};
function anvilMaterialOf(d){
 if(!d)return [];if(GUNS?.[d.id])return [B.steel_ingot];
 const m=d.armorMat||d.material||d.name.split('_')[0];
 return ({wooden:PLANKS,stone:[B.cobblestone],iron:[B.iron_ingot],golden:[B.gold_ingot],diamond:[B.diamond],netherite:[B.netherite_ingot],leather:[B.leather],combat:[B.steel_ingot],hazmat:[B.leather],
  bow:[B.string],fishing:[B.string],shears:[B.iron_ingot],flint:[B.iron_ingot],shield:PLANKS})[m]||(d.name==='tidecaller'?[B.prismarine_shard]:[]);
}
function enchantFits(name,d){const en=ENCHANTMENTS[name];return !!en&&!!(en.any||en.tool&&d.tool&&d.tool!=='sword'||en.sword&&d.tool==='sword'||en.armor&&d.armor!==undefined);}
function computeAnvil(){
 const A=anvil.a[0],Bs=anvil.b[0];anvil.why='';anvil.cost=0;anvil.use=1;if(!A)return null;
 const d=ITEMS[A.id],out=makeStack(A.id,A.count,A);out.en={...(A.en||{})};let cost=0,usedB=false;
 if(Bs){
  if(d?.durability&&Bs.id===A.id){const max=d.durability;out.d=Math.min(max,(A.d??max)+(Bs.d??max)+Math.floor(max*.12));if(out.d>(A.d??max))cost+=2;
   for(const [k,lv] of Object.entries(Bs.en||{})){if(!ENCHANTMENTS[k]||!enchantFits(k,d))continue;if(k==='silk_touch'&&out.en.fortune||k==='fortune'&&out.en.silk_touch){cost+=1;continue;}
    const cur=out.en[k]||0,nl=cur===lv?Math.min(ENCHANTMENTS[k].max,cur+1):Math.max(cur,lv);if(nl!==cur){out.en[k]=nl;cost+=nl*2;}}
   usedB=true;anvil.use=1;}
  else if(d?.durability&&anvilMaterialOf(d).includes(Bs.id)){const max=d.durability,miss=max-(A.d??max);if(miss<=0){anvil.why='Already fully repaired';return null;}
   const units=Math.min(Bs.count,Math.ceil(miss/(max*.25)));out.d=Math.min(max,(A.d??max)+Math.ceil(units*max*.25));cost+=units;usedB=true;anvil.use=units;}
  else{anvil.why=d?.durability?'These two items don’t combine':'This item can’t be repaired';return null;}}
 const nm=anvil.name.trim().slice(0,30),cur=A.en?.nm||'';
 if(nm&&nm!==cur&&nm!==itemLabel(A.id)){out.en.nm=nm;cost+=1;}else if(!nm&&cur){delete out.en.nm;cost+=1;}
 if(!cost){anvil.why=Bs?'':'Add a second item, or type a new name';return null;}
 const rw=A.en?.rw||0;cost+=(1<<Math.min(rw,5))-1;if(usedB)out.en.rw=rw+1;
 if(!Object.keys(out.en).length)delete out.en;
 anvil.cost=cost;if(cost>=40&&player.mode!=='creative'){anvil.why='Too Expensive!';return null;}
 return out;
}
function buildAnvilGui(panel){
 label(panel,8,6,'Anvil');
 const input=el('input','field',{position:'absolute',left:g(60),top:g(20),width:g(108),height:g(16),fontSize:g(9)},panel);input.maxLength=30;input.value=anvil.name;input.placeholder=anvil.a[0]?stackName(anvil.a[0]):'Item name';input.setAttribute('aria-label','New item name');
 input.oninput=()=>{anvil.name=input.value;renderGui();};input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape')input.blur();};input.onmousedown=e=>e.stopPropagation();
 addSlot(panel,27,47,{arr:anvil.a,i:0,kind:'anvil_in'});label(panel,54,51,'+').style.fontSize=g(14);addSlot(panel,76,47,{arr:anvil.b,i:0,kind:'anvil_in'});
 const ar=el('img',null,{position:'absolute',left:g(102),top:g(51),width:g(22),height:g(13)},panel);ar.src=GUI.arrow;addSlot(panel,134,47,{arr:anvil.out,i:0,kind:'anvil_out'});
 const c=label(panel,8,71,'');c.classList.add('anvil-cost');c.style.fontSize=g(9);
 addInvSlots(panel,8,84);
}
function updateAnvilGui(){
 anvil.out[0]=computeAnvil();const c=$('gui').querySelector('.anvil-cost');if(!c)return;
 const lvl=xpLevel(player.xp)[0],ok=player.mode==='creative'||lvl>=anvil.cost;
 c.textContent=anvil.out[0]?('Cost: '+anvil.cost+' level'+(anvil.cost===1?'':'s')+(ok?'':' (you have '+lvl+')')):anvil.why;c.style.color=anvil.out[0]&&ok?'#3a8a2a':'#b02a20';
 const inp=$('gui').querySelector('input.field');if(inp&&anvil.a[0])inp.placeholder=stackName(anvil.a[0]);
}
function takeAnvil(shift){
 const out=anvil.out[0];if(!out)return;if(player.mode!=='creative'&&xpLevel(player.xp)[0]<anvil.cost){toast('Not enough experience levels');return;}
 if(shift){if(inv.add(out.id,out.count,out)>0)return;}else{if(cursor)return;cursor=out;}
 if(player.mode!=='creative')takeLevels(anvil.cost);
 anvil.a[0]=null;const Bs=anvil.b[0];if(Bs){Bs.count-=anvil.use;if(Bs.count<=0)anvil.b[0]=null;}anvil.name='';anvil.out[0]=null;
 wsSound('anvil',player.pos.x,player.pos.y+1,player.pos.z);awardAdvancement('Forged Anew',B.anvil);buildGui();
}
/* ---- campfire ---- */
const CAMP={list:[],t:0,meshes:new Map(),mat:null,hurtT:0,cook:30};
const campCooks=id=>{const r=SMELT[id];return r!==undefined&&!!ITEMS[r]?.food;};
{const _gc=getContainer;getContainer=function(x,y,z,type){
 if(type==='campfire'&&!world.containers.has(posKey(x,y,z))){const c={type,slots:[null,null,null,null],ck:[0,0,0,0]};world.containers.set(posKey(x,y,z),c);}
 const c=_gc(x,y,z,type);if(c.type==='campfire'&&!Array.isArray(c.ck))c.ck=[0,0,0,0];return c;};}
function tickCampfires(step){
 for(const c of world.containers.values()){if(c.type!=='campfire')continue;const id=world.getBlock(c.x,c.y,c.z);if(id<0)continue;if(id!==B.campfire){continue;}
  if(!Array.isArray(c.ck))c.ck=[0,0,0,0];let changed=false;
  for(let i=0;i<4;i++){const st=c.slots[i];if(!st||!campCooks(st.id)){c.ck[i]=0;continue;}c.ck[i]+=step;
   if(c.ck[i]>=CAMP.cook){c.ck[i]=0;const res=SMELT[st.id];st.count--;if(st.count<=0)c.slots[i]=null;const e=spawnItem(res,1,c.x+.5,c.y+.6,c.z+.5);if(e)e.vel.set((Math.random()-.5)*1.5,3,(Math.random()-.5)*1.5);changed=true;
    if(Math.abs(c.x-player.pos.x)<16&&Math.abs(c.z-player.pos.z)<16)awardAdvancement('Campfire Cook',B.campfire);}}
  c.cook=Math.max(...c.ck);if((changed||guiData===c)&&guiOpen&&guiData===c)renderGui();}
}
{const _uf=updateFurnaces;updateFurnaces=function(dt){const before=furnaceTick;_uf(dt);if(furnaceTick===0&&before+dt>=.1)tickCampfires(before+dt);};}
function buildCampfireGui(panel){
 label(panel,8,6,'Campfire · no fuel needed');
 for(let i=0;i<4;i++){addSlot(panel,44+i*24,24,{arr:guiData.slots,i,kind:'campfire'});const p=label(panel,44+i*24,46,'');p.classList.add('camp-p'+i);p.style.fontSize=g(8);}
 label(panel,8,72,'Inventory');addInvSlots(panel,8,84);
}
function updateCampfireGui(){const c=guiData;if(!c?.ck)return;for(let i=0;i<4;i++){const e=$('gui').querySelector('.camp-p'+i);if(e)e.textContent=c.slots[i]&&campCooks(c.slots[i].id)?Math.floor(c.ck[i]/CAMP.cook*100)+'%':'';}}
function campfireScan(){
 const L=[],px=Math.floor(player.pos.x)>>4,pz=Math.floor(player.pos.z)>>4;
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const c=world.get(px+dx,pz+dz);if(!c?.data||!c.emitters?.size)continue;
  for(const li of c.emitters)if(c.data[li]===B.campfire)L.push({x:(px+dx)*16+(li&15),y:li>>8,z:(pz+dz)*16+((li>>4)&15)});}
 CAMP.list=L.slice(0,40);
}
function campfireFrame(dt){
 if(!['playing','inventory','chat','paused','photo'].includes(gameState))return;
 CAMP.t-=dt;if(CAMP.t<=0){CAMP.t=.5;campfireScan();campfireFood();}
 if(!CAMP.list.length)return;boomInit();const cam=camera.position,P=boomPart,k=Math.min(dt,.1);
 for(const f of CAMP.list){const dx=f.x+.5-cam.x,dz=f.z+.5-cam.z,d2=dx*dx+dz*dz;if(d2>900)continue;const near=d2<256?1:.5,cx=f.x+.5,cz=f.z+.5;
  for(let left=k*9*near;left>0&&(left>=1||Math.random()<left);left--){const a=Math.random()*6.283,rr=Math.random()*.2,sz=.38+Math.random()*.32;
   P({x:cx+Math.cos(a)*rr,y:f.y+.2+sz*.42,z:cz+Math.sin(a)*rr,vx:(Math.random()-.5)*.2,vy:.35+Math.random()*.4,vz:(Math.random()-.5)*.2,kind:7,heat:.92,cool:1+Math.random()*.5,size:sz,grow:-.2,growK:1.6,life:.36+Math.random()*.3,drag:1.4,rise:.5,op:1,rot:0,spin:0});}
  if(Math.random()<k*1.2*near)P({x:cx,y:f.y+.5,z:cz,vx:(Math.random()-.5)*.8,vy:1.4+Math.random()*1.4,vz:(Math.random()-.5)*.8,kind:2,heat:.9,cool:1.2,size:.03+Math.random()*.03,life:1+Math.random(),drag:.8,rise:.4});
  if(Math.random()<k*2.2)P({x:cx+(Math.random()-.5)*.3,y:f.y+.9,z:cz+(Math.random()-.5)*.3,vx:(Math.random()-.5)*.15,vy:1+Math.random()*.4,vz:(Math.random()-.5)*.15,kind:1,tint:1,heat:0,size:.3,grow:1.6,growK:.35,life:6+Math.random()*3,drag:.25,rise:.15,op:.2});}
 // standing on the logs stings (sneak to stand safely)
 CAMP.hurtT-=dt;const p=player.pos;if(player.mode==='survival'&&!player.sneaking&&!(player.effects?.fire_resistance>0)&&world.getBlock(Math.floor(p.x),Math.floor(p.y-.05),Math.floor(p.z))===B.campfire&&CAMP.hurtT<=0){CAMP.hurtT=.8;damage(1,'fire');}
}
function campfireFood(){
 if(!CAMP.mat){CAMP.mat=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide});}
 const seen=new Set();
 for(const f of CAMP.list){const k=posKey(f.x,f.y,f.z),c=world.containers.get(k);if(!c||c.type!=='campfire')continue;seen.add(k);
  const sig=c.slots.map(s=>s?s.id:0).join();let o=CAMP.meshes.get(k);if(o&&o.sig===sig)continue;if(o)scene.remove(o.g);
  const g=new THREE.Group();g.position.set(f.x,f.y,f.z);c.slots.forEach((s,i)=>{if(!s)return;const m=new THREE.Mesh(heldMeshFor(s.id).mesh.geometry,CAMP.mat);m.scale.setScalar(.34);m.rotation.set(-Math.PI/2,0,i*Math.PI/2+.4);m.position.set(i%2?.7:.3,.46,i<2?.3:.7);g.add(m);});
  scene.add(g);CAMP.meshes.set(k,{g,sig});}
 for(const [k,o] of CAMP.meshes)if(!seen.has(k)){scene.remove(o.g);CAMP.meshes.delete(k);}
}
/* ---- bell ---- */
const BELL={x:0,z:0,t:0};
function ringBell(x,y,z){wsSound('bell',x+.5,y+.5,z+.5);boomInit();boomPart({x:x+.5,y:y+.5,z:z+.5,kind:4,size:1,grow:14,growK:4,life:.6,drag:0,op:.6});
 BELL.x=x;BELL.z=z;BELL.t=45;awardAdvancement('Ring the Bell',B.bell);
 const n=entities.filter(e=>e.kind==='villager'&&!e.dead&&Math.hypot(e.pos.x-x,e.pos.z-z)<64).length;if(n)toast(n+' villager'+(n>1?'s hurry':' hurries')+' home');}
{const _va=villagerAI;villagerAI=function(e,dt,speed){
 if(BELL.t>0&&e.home&&Math.hypot(e.pos.x-BELL.x,e.pos.z-BELL.z)<64){const h=e.home,d=Math.hypot(h[0]+.5-e.pos.x,h[2]+.5-e.pos.z);navCloseDoor?.(e);
  if(d<1.6){e.vel.x=e.vel.z=0;return 0;}e.sleeping=false;return navYaw(e,h[0]+.5,h[1],h[2]+.5)?MOB_DEFS.villager.speed*1.6:0;}
 return _va(e,dt,speed);};}
/* ---- wiring: right-click, GUIs, slots ---- */
{const _tp=tryPlace;tryPlace=function(repeat=false){
 if(!repeat&&target&&!player.sneaking&&!raycastMob()){const id=target.id;
  if(id===B.anvil){openGui('anvil');return true;}
  if(id===B.lectern){journalTab=0;openGui('journal');sfx.click?.();return true;}
  if(id===B.bell){ringBell(target.x,target.y,target.z);swing();return true;}}
 return _tp(repeat);};}
{const _bg=buildGui;buildGui=function(){
 if(guiOpen!=='anvil'&&guiOpen!=='campfire')return _bg();
 const host=$('gui');host.innerHTML='';guiSlots=[];const wrap=el('div',null,{position:'relative'},host);
 const panel=el('div','panel',{width:g(176),height:g(166)},wrap);if(guiOpen==='anvil')buildAnvilGui(panel);else buildCampfireGui(panel);renderGui();};}
{const _rg=renderGui;renderGui=function(){if(guiOpen==='anvil')updateAnvilGui();_rg();if(guiOpen==='campfire')updateCampfireGui();};}
{const _ca=canAccept;canAccept=function(ref,id){if(ref.kind==='anvil_out')return false;if(ref.kind==='campfire')return campCooks(id);return _ca(ref,id);};}
{const _cs=clickSlot;clickSlot=function(ref,btn,shift){if(ref.kind==='anvil_out'){takeAnvil(shift);return;}return _cs(ref,btn,shift);};}
{const _cg=closeGui;closeGui=function(){if(guiOpen==='anvil'){for(const arr of [anvil.a,anvil.b]){const s=arr[0];if(s){const l=inv.add(s.id,s.count,s);if(l>0)throwItem(s.id,l,s);arr[0]=null;}}anvil.out[0]=null;anvil.name='';}return _cg();};}
// custom names show in tooltips and the hotbar label
{const _st=showTip;showTip=function(e,text,sub){const s=hoverSlot&&guiStackAt(hoverSlot);if(s?.en?.nm&&text===itemLabel(s.id))text='<i>'+s.en.nm.replace(/[<>&]/g,'')+'</i>';return _st(e,text,sub);};}
{const _oi=onInventoryChange;onInventoryChange=function(){_oi();const st=inv.held();if(st?.en?.nm&&$('itemName').style.opacity!=='0')$('itemName').textContent=$('itemName').textContent.replace(itemLabel(st.id),st.en.nm);};}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);try{campfireFrame(dt);BELL.t=Math.max(0,BELL.t-dt);}catch(err){if(!CAMP.warned){CAMP.warned=true;console.warn('campfire',err);}}};}
VJOBS.add(B.lectern);VJOBS.add(B.anvil);
ADV_EXTRA.push(['Forged Anew','anvil','Repair, combine or rename something at an anvil'],['Campfire Cook','campfire','Cook food on a campfire'],['Ring the Bell','bell','Ring a bell to call villagers home']);
function buildWorkshopTextures(){
 makeTile('campfire_embers',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.25?[255,190,70]:r<.55?[220,90,20]:r<.8?[120,40,16]:[40,30,28]);}});
 const LOGS=['log','spruce_log','birch_log','cherry_log','jungle_log','acacia_log','dark_oak_log','mangrove_log'].map(n=>B[n]).filter(Boolean);
 shaped(['BBB',' I ','III'],{B:[B.iron_block],I:[B.iron_ingot]},B.anvil);
 shaped([' S ','SCS','LLL'],{S:[B.stick],C:[B.coal],L:LOGS},B.campfire);
 shaped(['SSS',' K ',' S '],{S:[B.oak_slab],K:[B.bookshelf]},B.lectern);
 shaped(['SSS','GGG','GNG'],{S:[B.stick],G:[B.gold_ingot],N:[B.gold_nugget]},B.bell);
 CREATIVE_TABS[2].items.push(B.anvil,B.campfire,B.lectern,B.bell);
}

/* =========================================================================
   62. HARDCORE & SPECTATOR — the New World Mode button cycles Survival →
       Hardcore → Creative. Hardcore is survival with one life: on death the
       world locks into spectator mode for good (world.hardcore, meta
       'hardcore'; no /gamemode, the pause Mode button is disabled). Spectator
       flies through blocks, can't be hurt, seen, targeted or interact, and
       picks nothing up. Also /gamemode spectator in ordinary worlds.
   ========================================================================= */
world.hardcore=false;
$('bMode').onclick=()=>{newMode=newMode==='survival'?'hardcore':newMode==='hardcore'?'creative':'survival';
 $('bMode').textContent='Mode: '+({survival:'Survival',hardcore:'Hardcore',creative:'Creative'})[newMode];
 $('modeHint').textContent=({survival:'Search for resources, craft, gain levels, health and hunger',hardcore:'Survival with one life: when you die the world can only be watched',creative:'Unlimited resources, free flying and destroy blocks instantly'})[newMode];
 $('modeHint').style.color=newMode==='hardcore'?'#ff6060':'';clickSound();};
{const _bgm=beginGame;beginGame=function(seed,meta,mode){
 world.hardcore=mode==='hardcore'?true:!!meta?.hardcore;if(mode==='hardcore')mode='survival';
 const r=_bgm(seed,meta,mode);document.body.classList.toggle('hardcore',world.hardcore);spectatorUi();return r;};}
el('style',null,null,document.head,'body.spectator #hotbar,body.spectator #hotsel,body.spectator #stats,body.spectator #offhandHud,body.spectator #itemName{display:none!important}'+
 'body.hardcore #hearts img{filter:drop-shadow(0 0 calc(var(--g)*.6) #ffd23a) saturate(1.25)}.spec-tag{position:fixed;left:50%;bottom:calc(var(--g)*8);transform:translateX(-50%);font-size:calc(var(--g)*9);color:#ccc;pointer-events:none;display:none}body.spectator .spec-tag{display:block}');
const specTag=el('div','sh spec-tag',null,document.body,'Spectating · WASD fly · Space/Shift up/down · Ctrl faster');
function spectatorUi(){document.body.classList.toggle('spectator',player.mode==='spectator');if(player.mode==='spectator'){player.flying=true;specTag.textContent=world.hardcore?'Hardcore world · game over · spectating (WASD, Space/Shift, Ctrl faster)':'Spectating · WASD fly · Space/Shift up/down · Ctrl faster';}}
function spectatorMove(dt){
 const p=player,pos=p.pos;p.flying=true;p.onGround=false;p.inWater=false;p.fallStart=null;p.sneaking=false;
 const eyeB=world.getBlock(Math.floor(pos.x),Math.floor(pos.y+p.eye),Math.floor(pos.z));p.eyeInWater=eyeB>0&&!!BLOCKS[eyeB].liquid;
 let fwd=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0),str=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);
 if(touchMove.active&&!fwd&&!str){fwd=touchMove.f;str=touchMove.s;}
 const lk=2.2*dt*CONFIG.sensitivity;if(keys.has('ArrowLeft'))p.yaw+=lk;if(keys.has('ArrowRight'))p.yaw-=lk;
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw),fast=keys.has('ControlLeft')||keys.has('ControlRight')||p.sprinting,sp=fast?26:11;
 let wx=-s*fwd+c*str,wz=-c*fwd-s*str;const l=Math.hypot(wx,wz);if(l>1){wx/=l;wz/=l;}
 const vy=(keys.has('Space')?1:0)-((keys.has('ShiftLeft')||keys.has('ShiftRight'))?1:0),k=1-Math.exp(-8*dt);
 p.vel.x+=(wx*sp-p.vel.x)*k;p.vel.z+=(wz*sp-p.vel.z)*k;p.vel.y+=(vy*sp*.75-p.vel.y)*k;
 pos.addScaledVector(p.vel,dt);pos.y=clamp(pos.y,-20,CH+40);
}
{const _up=updatePlayer;updatePlayer=function(dt){if(player.mode==='spectator'&&!riding){const here=world.get(Math.floor(player.pos.x)>>4,Math.floor(player.pos.z)>>4);if(here?.data)spectatorMove(dt);return;}return _up(dt);};}
{const _us=updateSurvival;updateSurvival=function(dt){if(player.mode==='spectator'){Object.assign(player,{health:20,food:20,air:300,fire:0});return;}return _us(dt);};}
{const _ui=updateInteraction;updateInteraction=function(dt){if(player.mode==='spectator'){target=null;outline.visible=false;crackMesh.visible=false;if(typeof shapeOutline!=='undefined')shapeOutline.visible=false;mining.active=false;return;}return _ui(dt);};}
{const _tp=tryPlace;tryPlace=function(repeat){if(player.mode==='spectator')return false;return _tp(repeat);};}
{const _am=attackMob;attackMob=function(){if(player.mode==='spectator')return false;return _am.apply(this,arguments);};}
// attackPlayer is defined by the later multiplayer module and already rejects spectator attacks.
{const _tpv=updateThirdPerson;updateThirdPerson=function(dt){_tpv(dt);if(player.mode==='spectator')avatar.group.visible=false;};}
addEventListener('keydown',e=>{if(player.mode!=='spectator'||e.target?.tagName==='INPUT')return;if(['KeyQ','KeyE','KeyF','KeyR'].includes(e.code)&&gameState==='playing'){e.stopImmediatePropagation();e.preventDefault();}},true);
// one life: the death screen offers to watch the world instead of respawning
{const _die=die;die=function(cause){const hc=world.hardcore&&player.mode==='survival';_die(cause);
 $('bRespawn').textContent=hc?'Spectate World':'Respawn';if(hc){deathMessage.textContent+=' Hardcore: this world is over.';player.mode='spectator';player.health=20;saveWorld();}};}
{const _rb=$('bRespawn').onclick;$('bRespawn').onclick=()=>{if(world.hardcore&&player.mode==='spectator'){clickSound();world.deathCause='';player.health=20;player.vel.set(0,0,0);player.pos.y+=1.5;spectatorUi();setState('playing');requestLock();saveWorld();return;}return _rb();};}
{const _dt=$('bDeathTitle').onclick;$('bDeathTitle').onclick=()=>{if(world.hardcore&&player.mode==='spectator'){clickSound();world.deathCause='';player.health=20;saveWorld();toTitle();return;}return _dt();};}
// The game-mode button override is installed in 10-boot-multiplayer.js,
// after the base updateModeButton declaration.
{const _osc=onStateChange;onStateChange=function(s){_osc(s);if(s==='playing')spectatorUi();};}

/* =========================================================================
   63. CONTROLS — every keyboard action can be rebound (Options → Controls…).
       A capture-phase listener translates the key you pressed into the
       action's default key code and re-dispatches it, so every existing
       handler (which all test e.code / keys.has(code)) keeps working;
       defaults that were moved elsewhere are swallowed. CONFIG.keymap holds
       only the changes. Gamepads (standard mapping) also work: sticks move
       and look, A jump, B sneak, X drop, Y inventory, LB/RB hotbar, LT use,
       RT attack, Start menu, Back roadmap, L3 sprint, R3 camera, D-pad up
       swaps the offhand.
   ========================================================================= */
const KEY_ACTIONS=[['forward','Walk forward','KeyW'],['back','Walk backward','KeyS'],['left','Strafe left','KeyA'],['right','Strafe right','KeyD'],['jump','Jump · fly up','Space'],
 ['sneak','Sneak · fly down','ShiftLeft'],['sprint','Sprint','ControlLeft'],['inventory','Inventory','KeyE'],['drop','Drop item','KeyQ'],['offhand','Swap offhand','KeyF'],['chat','Chat','KeyT'],['command','Command','Slash'],
 ['camera','Camera view','KeyV'],['map','Map','KeyM'],['roadmap','Roadmap','KeyJ'],['achievements','Achievements','KeyL'],['photo','Photo mode','KeyP'],['reload','Reload gun','KeyR'],['playerlist','Player list','Tab'],
 ['hud','Hide HUD','F1'],['debug','Debug screen','F3'],...[1,2,3,4,5,6,7,8,9].map(n=>['hotbar'+n,'Hotbar slot '+n,'Digit'+n])];
const KEYMAP={phys:{},swallow:new Set(),waiting:null};
function keyName(code){if(!code)return '—';return ({Space:'Space',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt',Slash:'/',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Backslash:'\\',Enter:'Enter',Tab:'Tab',CapsLock:'Caps Lock',ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right'})[code]||code.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Num ');}
const boundKey=a=>(CONFIG.keymap||{})[a]||KEY_ACTIONS.find(k=>k[0]===a)?.[2];
function rebuildKeymap(){KEYMAP.phys={};KEYMAP.swallow.clear();const km=CONFIG.keymap||{};
 for(const [a,,def] of KEY_ACTIONS){const b=km[a]||def;if(b!==def)KEYMAP.phys[b]=def;}
 for(const [a,,def] of KEY_ACTIONS){const b=km[a]||def;if(b!==def&&KEYMAP.phys[def]===undefined)KEYMAP.swallow.add(def);}
 for(const [a,,def] of KEY_ACTIONS){const b=km[a]||def;if(b===def)delete KEYMAP.phys[b];}   // a key still doing its own job stays native
 // ...unless that key was also taken by another action: the explicit choice wins
 for(const [a,,def] of KEY_ACTIONS){const b=km[a];if(b&&b!==def)KEYMAP.phys[b]=def;}
}
function keyTranslate(e){
 if(!e.isTrusted||KEYMAP.waiting)return;const tag=e.target?.tagName;if(tag==='INPUT'||tag==='TEXTAREA')return;if(e.code==='Escape')return;
 const d=KEYMAP.phys[e.code];
 if(d===undefined){if(KEYMAP.swallow.has(e.code)){e.preventDefault();e.stopImmediatePropagation();}return;}
 if(d===e.code)return;e.preventDefault();e.stopImmediatePropagation();
 const key=d.startsWith('Key')?d.slice(3).toLowerCase():d.startsWith('Digit')?d.slice(5):d==='Space'?' ':d==='Slash'?'/':d;
 (e.target||document).dispatchEvent(new KeyboardEvent(e.type,{code:d,key,bubbles:true,cancelable:true,repeat:e.repeat,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey}));
}
addEventListener('keydown',keyTranslate,true);addEventListener('keyup',keyTranslate,true);
// waiting for a new key on the Controls screen
addEventListener('keydown',e=>{if(!KEYMAP.waiting)return;e.preventDefault();e.stopImmediatePropagation();const a=KEYMAP.waiting;KEYMAP.waiting=null;
 if(e.code!=='Escape'){CONFIG.keymap={...(CONFIG.keymap||{})};const def=KEY_ACTIONS.find(k=>k[0]===a)[2];if(e.code===def)delete CONFIG.keymap[a];else CONFIG.keymap[a]=e.code;if(e.code==='Backspace')delete CONFIG.keymap[a];saveSettings();rebuildKeymap();}
 renderControls();},true);
{const _rc=renderControls;renderControls=function(){
 if(touchUI.on)return _rc();const list=$('controlsList'),km=CONFIG.keymap||{};
 const used={};for(const [a] of KEY_ACTIONS){const b=boundKey(a);used[b]=(used[b]||0)+1;}
 const row=(a,k,extra='')=>`<div style="display:flex;justify-content:space-between;align-items:center;gap:calc(var(--g)*8);padding:calc(var(--g)*1) 0;border-bottom:var(--g) solid rgba(255,255,255,.08)"><span style="color:#ddd">${a}</span>${k}${extra}</div>`;
 list.innerHTML='<div style="color:#aaa;margin-bottom:calc(var(--g)*3)">Click a key to change it, then press the new key (Esc cancels, Backspace resets).</div>'+
  KEY_ACTIONS.map(([a,label])=>{const b=boundKey(a),w=KEYMAP.waiting===a,clash=used[b]>1;return row(label,`<button class="btn kb" data-a="${a}" style="width:calc(var(--g)*86);height:calc(var(--g)*14);margin:0;font-size:calc(var(--g)*8);color:${w?'#ffff55':clash?'#ff6a6a':km[a]?'#9fe08a':''}">${w?'> press a key <':keyName(b)}</button>`);}).join('')+
  row('Break · attack','<span style="color:#ffff8a">Left mouse</span>')+row('Use · place · open','<span style="color:#ffff8a">Right mouse</span>')+row('Pick block','<span style="color:#ffff8a">Middle mouse</span>')+row('Menu','<span style="color:#ffff8a">Esc</span>')+
  row('Gamepad','<span style="color:#ffff8a;text-align:right">Sticks move/look · A jump · B sneak · X drop · Y inventory · LB/RB hotbar · LT use · RT attack · Start menu</span>')+
  '<button class="btn" id="bKeysReset" style="width:100%;height:calc(var(--g)*16);margin-top:calc(var(--g)*4)">Reset all keys</button>';
 for(const b of list.querySelectorAll('.kb'))b.onclick=()=>{clickSound();KEYMAP.waiting=b.dataset.a;renderControls();};
 $('bKeysReset').onclick=()=>{clickSound();CONFIG.keymap={};saveSettings();rebuildKeymap();renderControls();};};}
{const _cd=$('bControlsDone').onclick;$('bControlsDone').onclick=()=>{KEYMAP.waiting=null;_cd();};}
rebuildKeymap();
/* ---- gamepad ---- */
const PAD={on:false,prev:[],moving:false,idx:-1};
function padSyn(code,down){(document.activeElement||document.body).dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}));if(down)keys.add(code);else keys.delete(code);}
function padFrame(dt){
 const pads=navigator.getGamepads?navigator.getGamepads():[];let gp=null;for(const p of pads)if(p&&p.connected){gp=p;break;}
 if(!gp){if(PAD.moving){touchMove.active=false;PAD.moving=false;}return;}
 if(!PAD.on){PAD.on=true;toast('Gamepad ready: sticks move/look · A jump · RT attack · LT use · Y inventory · Start menu');}
 const ax=i=>{const v=gp.axes[i]||0;return Math.abs(v)<.18?0:(v-Math.sign(v)*.18)/.82;},btn=i=>!!gp.buttons[i]?.pressed||(gp.buttons[i]?.value||0)>.5;
 const now=gp.buttons.map((b,i)=>btn(i)),was=PAD.prev,press=i=>now[i]&&!was[i],rel=i=>!now[i]&&was[i];PAD.prev=now;
 const playing=gameState==='playing';
 const lx=ax(0),ly=ax(1),rx=ax(2),ry=ax(3);
 if(playing&&(lx||ly)){touchMove.active=true;touchMove.f=-ly;touchMove.s=lx;touchMove.mag=Math.min(1,Math.hypot(lx,ly));PAD.moving=true;}else if(PAD.moving){touchMove.active=false;touchMove.f=touchMove.s=0;PAD.moving=false;}
 if(playing&&(rx||ry)){const s=CONFIG.sensitivity*dt;player.yaw-=rx*Math.abs(rx)*3.2*s;player.pitch=clamp(player.pitch-ry*Math.abs(ry)*2.4*s,-Math.PI/2+.001,Math.PI/2-.001);}
 if(playing){
  if(press(0))padSyn('Space',true);if(rel(0))padSyn('Space',false);
  if(press(1))padSyn('ShiftLeft',true);if(rel(1))padSyn('ShiftLeft',false);
  if(press(2))padSyn('KeyQ',true),padSyn('KeyQ',false);
  if(press(10))player.sprinting=true;
  if(press(11))padSyn('KeyV',true),padSyn('KeyV',false);
  if(press(12))padSyn('KeyF',true),padSyn('KeyF',false);
  if(press(4)||press(14)){inv.sel=(inv.sel+8)%9;onInventoryChange();}if(press(5)||press(15)){inv.sel=(inv.sel+1)%9;onInventoryChange();}
  if(press(7)){if(!attackPlayer()&&!attackMob()){mouse.left=true;if(player.mode==='creative'&&target&&mining.cooldown<=0){breakBlock(target.x,target.y,target.z);mining.cooldown=.25;mining.active=false;}}swing();}
  if(rel(7)){mouse.left=false;mining.active=false;}
  if(press(6)){mouse.right=true;mouse.rightTimer=.22;if(tryPlace())swing();}
  if(rel(6)){releaseBow();mouse.right=false;}
  if(press(8))padSyn('KeyJ',true),padSyn('KeyJ',false);
 }else{if(was[0]&&!now[0])keys.delete('Space');if(was[1]&&!now[1])keys.delete('ShiftLeft');if(was[7])mouse.left=false;if(was[6])mouse.right=false;}
 if(press(3))padSyn('KeyE',true),padSyn('KeyE',false);
 if(press(9)){if(gameState==='paused')$('bResume').onclick();else if(gameState==='playing'||gameState==='inventory')padSyn('Escape',true),padSyn('Escape',false);}
}
addEventListener('gamepadconnected',()=>{PAD.prev=[];});
{let last=performance.now();const loop=()=>{requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;if(!navigator.getGamepads)return;try{padFrame(dt);}catch(err){if(!PAD.warned){PAD.warned=true;console.warn('gamepad',err);}}};requestAnimationFrame(loop);}   // own loop: it must also run while paused

/* =========================================================================
   64. DECORATIONS — armor stands, item frames, paintings and banners. They are
       not blocks or mobs but light "decor" records per dimension
       (world.decor[dim], meta 'decor', save v20), drawn as small meshes and
       hit with their own ray (decorRay). Paintings pick the largest original
       artwork that fits the wall; banners take up to 6 dye pattern layers
       (right-click a placed banner with a dye). The host owns decor in
       multiplayer: guests send 'decq', the host checks range and shape and
       broadcasts 'dec'; the welcome snapshot carries the list as 'dc'.
   ========================================================================= */
defItem(1024,'armor_stand',{label:'Armor Stand',stack:16,desc:'Place on the ground · right-click with armor to dress it · sneak-right-click swaps armor with yours'});
defItem(1025,'item_frame',{label:'Item Frame',desc:'Hang on any block face · right-click to show an item, again to turn it'});
defItem(1026,'painting',{label:'Painting',desc:'Hang on a wall: the largest artwork that fits is chosen (sneak to cycle)'});
defItem(1027,'banner',{label:'Banner',stack:16,desc:st=>{const c=DYES[st?.en?.c|0]?.[0]||'white',n=(st?.en?.p||[]).length;return dyeLabel(c)+(n?' · '+n+' pattern'+(n>1?'s':''):'')+' · right-click a placed banner with dye to add a pattern';}});
const DECOR={g:new THREE.Group(),meshes:new Map(),lightT:0,seq:1,hits:new Map(),artCache:new Map(),bannerCache:new Map()};
world.decor={};
const decorDim=()=>world.dimension||'overworld';
const decorList=()=>world.decor[decorDim()]||(world.decor[decorDim()]=[]);
const DFACE=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];   // frame normals (away from the wall)
/* ---- artworks (original, drawn at 16 px per block) ---- */
const ARTS=[
 ['Ember',1,1,(P,w,h,R)=>{aSky(P,w,h,[20,14,30],[44,24,40]);for(let i=0;i<40;i++){const x=R()*w|0,y=h-1-(R()*R()*h*.6|0);P(x,y,R()<.5?[255,170,60]:[220,80,30]);}aFill(P,4,12,8,2,[70,46,26]);}],
 ['Bloom',1,1,(P,w,h,R)=>{aSky(P,w,h,[150,200,240],[220,236,250]);aFill(P,0,12,w,4,[90,150,60]);aFill(P,7,6,2,7,[60,120,40]);for(const [x,y] of [[8,4],[6,5],[10,5],[7,3],[9,3]])aFill(P,x-1,y-1,2,2,[230,80,120]);aFill(P,7,4,2,1,[250,220,80]);}],
 ['Night',1,1,(P,w,h,R)=>{aSky(P,w,h,[8,10,30],[30,30,70]);for(let i=0;i<14;i++)P(R()*w|0,R()*10|0,[230,230,255]);aCircle(P,10,5,3,[240,236,200]);aCircle(P,11,4,3,[8,10,30]);aFill(P,0,13,w,3,[20,30,24]);}],
 ['Deep Ore',1,1,(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary([96,96,100],R,24));for(const [x,y] of [[5,5],[9,8],[6,10],[10,4]]){aFill(P,x,y,2,2,[90,230,230]);P(x,y,[220,255,255]);}}],
 ['Dunes',2,1,(P,w,h,R)=>{aSky(P,w,h,[250,170,90],[255,220,150]);aCircle(P,22,6,3,[255,240,200]);for(let x=0;x<w;x++){const d=10+Math.round(Math.sin(x*.25)*2+Math.sin(x*.11)*1.5);for(let y=d;y<h;y++)P(x,y,y===d?[240,200,130]:vary([214,170,100],R,10));}aFill(P,6,8,1,3,[60,110,50]);aFill(P,5,9,3,1,[60,110,50]);}],
 ['High Seas',2,1,(P,w,h,R)=>{aSky(P,w,h,[120,180,230],[210,230,250]);for(let y=9;y<h;y++)for(let x=0;x<w;x++)P(x,y,(x+y*3)%7===0?[200,230,250]:vary([40,90,170],R,12));aFill(P,12,6,8,2,[110,70,40]);aFill(P,15,1,1,6,[80,60,40]);aFill(P,16,2,4,3,[240,240,230]);}],
 ['Lighthouse',1,2,(P,w,h,R)=>{aSky(P,w,h,[40,50,100],[250,170,120]);for(let y=26;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary([40,80,140],R,14));aFill(P,5,8,6,18,[236,236,230]);for(let y=10;y<26;y+=6)aFill(P,5,y,6,2,[200,50,40]);aFill(P,4,5,8,3,[60,60,70]);aFill(P,6,6,4,2,[255,240,140]);}],
 ['Pine',1,2,(P,w,h,R)=>{aSky(P,w,h,[160,200,230],[230,240,250]);aFill(P,0,28,w,4,[240,244,250]);aFill(P,7,24,2,5,[90,60,40]);for(let k=0;k<4;k++){const y=6+k*5,ww=3+k*2;aFill(P,8-ww,y,ww*2,5,[40,100,60]);aFill(P,8-ww,y,ww*2,1,[236,240,246]);}}],
 ['Atom Sky',2,2,(P,w,h,R)=>{aSky(P,w,h,[60,40,50],[250,150,70]);aFill(P,0,26,w,6,[40,30,26]);aFill(P,14,10,4,16,[150,100,80]);aCircle(P,16,9,8,[230,120,60]);aCircle(P,16,8,6,[255,200,120]);aCircle(P,16,7,3,[255,250,220]);for(let i=0;i<20;i++)P(R()*w|0,24+R()*2|0,[255,190,90]);}],
 ['Starwing',2,2,(P,w,h,R)=>{aSky(P,w,h,[10,6,20],[40,20,60]);for(let i=0;i<24;i++)P(R()*w|0,R()*h|0,[200,190,255]);aFill(P,0,26,w,6,[220,220,170]);aFill(P,12,12,8,3,[30,20,40]);for(let k=0;k<8;k++){aFill(P,4+k,10-((k/2)|0),1,3,[40,26,56]);aFill(P,27-k,10-((k/2)|0),1,3,[40,26,56]);}P(19,12,[200,60,255]);}],
 ['Village Dusk',2,2,(P,w,h,R)=>{aSky(P,w,h,[230,140,110],[255,210,160]);aFill(P,0,22,w,10,[80,130,60]);for(const [x,c] of [[3,[180,130,80]],[13,[200,160,110]],[23,[170,120,70]]]){aFill(P,x,14,7,8,c);for(let k=0;k<4;k++)aFill(P,x-1+k,13-k,9-k*2,1,[140,60,50]);aFill(P,x+2,17,2,2,[255,220,120]);}}],
 ['Blossom',2,2,(P,w,h,R)=>{aSky(P,w,h,[170,210,240],[240,240,250]);aFill(P,0,26,w,6,[100,160,70]);aFill(P,15,14,3,13,[100,60,50]);for(let i=0;i<140;i++){const a=R()*6.28,r=R()*10;P(16+Math.cos(a)*r*1.3|0,10+Math.sin(a)*r*.8|0,R()<.5?[250,190,210]:[240,150,190]);}for(let i=0;i<10;i++)P(R()*w|0,20+R()*10|0,[250,200,220]);}],
 ['Valley',4,2,(P,w,h,R)=>{aSky(P,w,h,[110,170,230],[220,236,250]);for(let x=0;x<w;x++){const m=12+Math.round(Math.sin(x*.09)*6+Math.sin(x*.23)*3);for(let y=m;y<h;y++)P(x,y,y<m+2&&m<12?[240,244,250]:vary([110,110,120],R,12));const g=22+Math.round(Math.sin(x*.05+1)*3);for(let y=g;y<h;y++)P(x,y,vary([80,140,60],R,14));}for(let x=0;x<w;x++){const ry=27+Math.round(Math.sin(x*.12)*1.5);P(x,ry,[70,130,200]);P(x,ry+1,[90,150,220]);}}],
 ['Fortress',4,2,(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y>24?[200,70,20]:[60,20,20],R,16));for(let x=4;x<60;x+=12)aFill(P,x,8,8,17,[50,24,30]);aFill(P,0,14,w,3,[50,24,30]);for(let x=6;x<60;x+=12)aFill(P,x+2,10,2,2,[255,170,60]);}],
 ['Grand Vista',4,3,(P,w,h,R)=>{aSky(P,w,h,[250,120,90],[255,210,140]);aCircle(P,40,20,6,[255,236,180]);for(let y=26;y<h;y++)for(let x=0;x<w;x++)P(x,y,vary(y%3===0&&R()<.4?[255,200,140]:[50,80,140],R,10));for(let x=0;x<18;x++){const c=10+x*.6|0;for(let y=c;y<h;y++)P(x,y,vary([90,80,70],R,14));if(c<26)P(x,c,[90,150,60]);}aFill(P,46,22,10,2,[110,70,40]);aFill(P,50,16,1,6,[80,60,40]);aFill(P,51,17,4,4,[240,240,230]);}],
];
function aSky(P,w,h,top,bot){for(let y=0;y<h;y++){const t=y/(h-1);for(let x=0;x<w;x++)P(x,y,[lerp(top[0],bot[0],t),lerp(top[1],bot[1],t),lerp(top[2],bot[2],t)]);}}
function aFill(P,x0,y0,w,h,c){for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)P(x,y,c);}
function aCircle(P,cx,cy,r,c){for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++)if((x-cx)**2+(y-cy)**2<=r*r)P(x,y,c);}
function artCanvasFor(i){
 if(DECOR.artCache.has(i))return DECOR.artCache.get(i);const [name,bw,bh,draw]=ARTS[i],w=bw*16,h=bh*16,cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d'),img=ctx.createImageData(w,h),D=img.data;
 const P=(x,y,c)=>{x|=0;y|=0;if(x<0||y<0||x>=w||y>=h)return;const o=(y*w+x)*4;D[o]=clamp(c[0],0,255);D[o+1]=clamp(c[1],0,255);D[o+2]=clamp(c[2],0,255);D[o+3]=255;};
 draw(P,w,h,mulberry32(hashStr(name)));
 for(let x=0;x<w;x++){P(x,0,[96,64,34]);P(x,h-1,[70,46,24]);}for(let y=0;y<h;y++){P(0,y,[96,64,34]);P(w-1,y,[70,46,24]);}
 ctx.putImageData(img,0,0);const tex=new THREE.CanvasTexture(cv);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;const o={cv,tex};DECOR.artCache.set(i,o);return o;
}
/* ---- banner patterns: original masks over a 20 × 40 banner ---- */
const BANNER_PATTERNS=[['Base Stripe',(u,v)=>v>.78],['Chief Stripe',(u,v)=>v<.22],['Pale',(u,v)=>Math.abs(u-.5)<.17],['Fess',(u,v)=>Math.abs(v-.5)<.11],['Left Pale',(u,v)=>u<.33],['Right Pale',(u,v)=>u>.67],
 ['Cross',(u,v)=>Math.abs(u-.5)<.12||Math.abs(v-.42)<.07],['Saltire',(u,v)=>Math.abs(u-v*.5)<.1||Math.abs(1-u-v*.5)<.1],['Border',(u,v)=>u<.12||u>.88||v<.06||v>.94],['Chevron',(u,v)=>v>.55+Math.abs(u-.5)*.6&&v<.75+Math.abs(u-.5)*.6],
 ['Roundel',(u,v)=>(u-.5)**2+((v-.42)*.5)**2<.06],['Lozenge',(u,v)=>Math.abs(u-.5)+Math.abs(v-.42)*.5<.3],['Per Fess',(u,v)=>v<.5],['Per Pale',(u,v)=>u<.5],['Bend',(u,v)=>Math.abs(u-v*.5-.0)<.14],
 ['Gradient',(u,v,x,y)=>((x*7+y*13)%17)/17<v*1.1-.1],['Bricks',(u,v,x,y)=>(y%4===0)||((x+(((y/4)|0)%2)*3)%6===0)],['Checks',(u,v,x,y)=>((x>>2)+(y>>2))%2===0],['Sunburst',(u,v)=>{const a=Math.atan2(v*2-.84,u-.5);return Math.abs(Math.sin(a*6))>.6&&(u-.5)**2+(v*2-.84)**2<.25;}],
 ['Wave',(u,v)=>Math.abs(v-.62-Math.sin(u*12.5)*.04)<.05||Math.abs(v-.75-Math.sin(u*12.5+1)*.04)<.05],['Flame',(u,v)=>v>.5&&u>.2&&u<.8&&v>.92-(.42-Math.abs(u-.5))*(1.2+Math.sin(u*25)*.25)],['Star',(u,v)=>{const x=u-.5,y=(v-.4)*.5,a=Math.atan2(y,x),r=Math.hypot(x,y);return r<.12+.1*Math.max(0,Math.cos(a*5));}]];
function bannerCanvas(c,pats){
 const key=c+'|'+JSON.stringify(pats||[]);if(DECOR.bannerCache.has(key))return DECOR.bannerCache.get(key);
 const w=20,h=40,cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d'),img=ctx.createImageData(w,h),D=img.data,R=mulberry32(hashStr(key));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(x+.5)/w,v=(y+.5)/h;let col=DYES[c|0]?.[1]||[233,236,236];
  for(const [pi,pc] of pats||[]){const p=BANNER_PATTERNS[pi];if(p&&p[1](u,v,x,y))col=DYES[pc|0]?.[1]||col;}
  const sh=1-(y%2)*.03-(x===0||x===w-1?.12:0),o=(y*w+x)*4,n=(R()-.5)*10;D[o]=clamp(col[0]*sh+n,0,255);D[o+1]=clamp(col[1]*sh+n,0,255);D[o+2]=clamp(col[2]*sh+n,0,255);D[o+3]=255;}
 ctx.putImageData(img,0,0);const tex=new THREE.CanvasTexture(cv);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;const o={cv,tex};
 if(DECOR.bannerCache.size>64)DECOR.bannerCache.clear();DECOR.bannerCache.set(key,o);return o;
}
/* ---- records ---- */
function decorValid(d){
 if(!d||typeof d!=='object'||!['stand','frame','painting','banner'].includes(d.k)||![d.x,d.y,d.z].every(Number.isInteger)||d.y<0||d.y>=CH||!Number.isInteger(d.id))return false;
 if(d.k==='frame'&&!(d.f>=0&&d.f<6))return false;if(d.k==='painting'&&!(ARTS[d.a]&&d.f>=0&&d.f<4))return false;
 if(d.k==='banner'&&!(d.c>=0&&d.c<16&&(!d.p||Array.isArray(d.p)&&d.p.length<=6&&d.p.every(q=>Array.isArray(q)&&BANNER_PATTERNS[q[0]]&&q[1]>=0&&q[1]<16))))return false;
 for(const s of [d.item,d.hand,...(d.arm||[])])if(s&&!(Array.isArray(s)&&itemDef(s[0])&&s[1]>=1&&s[1]<=64))return false;
 return true;
}
function decorBox(d){   // world AABB for the ray and support checks
 const x=d.x,y=d.y,z=d.z,t=.07;
 if(d.k==='stand')return [x+.2,y,z+.2,x+.8,y+1.95,z+.8];
 if(d.k==='frame'){const n=DFACE[d.f],b=[x+.12,y+.12,z+.12,x+.88,y+.88,z+.88];for(let a=0;a<3;a++){if(n[a]===1){b[a]=[x,y,z][a];b[a+3]=b[a]+t;}if(n[a]===-1){b[a+3]=[x,y,z][a]+1;b[a]=b[a+3]-t;}}return b;}
 const [dx,dz]=SHAPE_DIR[d.f||0];
 if(d.k==='painting'){const ax=-dz,az=dx;let x0=Math.min(x,x+ax*(d.w-1)),x1=Math.max(x,x+ax*(d.w-1))+1,z0=Math.min(z,z+az*(d.w-1)),z1=Math.max(z,z+az*(d.w-1))+1;
  if(dx===1)x1=x0+t;if(dx===-1)x0=x1-t;if(dz===1)z1=z0+t;if(dz===-1)z0=z1-t;return [x0,y,z0,x1,y+d.h,z1];}
 if(d.k==='banner'){if(d.wall){let x0=x+.05,x1=x+.95,z0=z+.05,z1=z+.95;if(dx===1){x0=x;x1=x+.15;}if(dx===-1){x1=x+1;x0=x+.85;}if(dz===1){z0=z;z1=z+.15;}if(dz===-1){z1=z+1;z0=z+.85;}return [x0,y-.75,z0,x1,y+1,z1];}return [x+.3,y,z+.3,x+.7,y+2,z+.7];}
 return [x,y,z,x+1,y+1,z+1];
}
function decorCells(d){if(d.k==='painting'){const [dx,dz]=SHAPE_DIR[d.f],out=[];for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++)out.push([d.x-dz*i,d.y+j,d.z+dx*i]);return out;}
 if(d.k==='stand'||d.k==='banner'&&!d.wall)return [[d.x,d.y,d.z],[d.x,d.y+1,d.z]];return [[d.x,d.y,d.z]];}
function decorIndex(){DECOR.sup=new Set();DECOR.cells=new Set();for(const d of decorList()){for(const s of decorSupport(d))DECOR.sup.add(posKey(...s));for(const c of decorCells(d))DECOR.cells.add(posKey(...c));}}
const decorSupport=d=>{if(d.k==='stand'||d.k==='banner'&&!d.wall)return [[d.x,d.y-1,d.z]];if(d.k==='frame'){const n=DFACE[d.f];return [[d.x-n[0],d.y-n[1],d.z-n[2]]];}
 const [dx,dz]=SHAPE_DIR[d.f];if(d.k==='banner')return [[d.x-dx,d.y,d.z-dz]];const ax=-dz,az=dx,out=[];for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++)out.push([d.x+ax*i-dx,d.y+j,d.z+az*i-dz]);return out;};
/* ---- meshes ---- */
const decorMats=[];
function decorMat(o){const m=new THREE.MeshBasicMaterial(Object.assign({vertexColors:false,alphaTest:.5,side:THREE.DoubleSide},o));decorMats.push(m);return m;}
let standSpecCache=null;
function standSpec(){return standSpecCache||(standSpecCache={scale:.9,parts:[
 {id:'base',pivot:[0,0,0],box:[-6,0,-6,12,1,12],c:[150,150,150],f:{all:(P,w,h,R)=>{for(let i=0;i<w*h/5;i++)P(R()*w,R()*h,[120,120,120]);}}},
 {id:'body',pivot:[0,12,0],box:[-1,-11,-1,2,23,2],c:[160,118,70]},
 {id:'shoulders',parent:'body',pivot:[0,10,0],box:[-6,0,-1.5,12,3,3],c:[160,118,70]},
 {id:'hips',parent:'body',pivot:[0,-1,0],box:[-4,0,-1,8,2,2],c:[160,118,70]},
 {id:'head',parent:'body',pivot:[0,12,0],box:[-1,0,-1,2,7,2],c:[160,118,70]},
 {id:'armR',parent:'body',pivot:[-6,11,0],box:[-1,-11,-1,2,12,2],c:[160,118,70]},
 {id:'armL',parent:'body',pivot:[6,11,0],box:[-1,-11,-1,2,12,2],c:[160,118,70]},
 {id:'legR',pivot:[-2,12,0],box:[-1,-11,-1,2,11,2],c:[160,118,70]},{id:'legL',pivot:[2,12,0],box:[-1,-11,-1,2,11,2],c:[160,118,70]},
 {id:'a_helmet',parent:'head',pivot:[0,0,0],box:[-4,0,-4,8,8,8],inflate:.6,c:[255,255,255],n:20,hidden:true,ownMaterial:armorMaterial},
 {id:'a_chest',parent:'body',pivot:[0,0,0],box:[-4,0,-2,8,12,4],inflate:.5,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
 {id:'a_armR',parent:'armR',pivot:[0,0,0],box:[-2,-3,-2,4,5,4],inflate:.5,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
 {id:'a_armL',parent:'armL',pivot:[0,0,0],box:[-2,-3,-2,4,5,4],inflate:.5,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
 {id:'a_legR',parent:'legR',pivot:[0,0,0],box:[-2,-9,-2,4,9,4],inflate:.4,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
 {id:'a_legL',parent:'legL',pivot:[0,0,0],box:[-2,-9,-2,4,9,4],inflate:.4,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
 {id:'a_bootR',parent:'legR',pivot:[0,0,0],box:[-2,-12,-2,4,3,4],inflate:.7,c:[255,255,255],hidden:true,ownMaterial:armorMaterial},
 {id:'a_bootL',parent:'legL',pivot:[0,0,0],box:[-2,-12,-2,4,3,4],inflate:.7,c:[255,255,255],hidden:true,ownMaterial:armorMaterial}]});}
function itemMesh(id,mat){const o=heldMeshFor(id);return {m:new THREE.Mesh(o.mesh.geometry,mat),kind:o.kind};}
function buildDecorMesh(d){
 const g=new THREE.Group(),mats=[];
 if(d.k==='stand'){
  const model=instantiateSkin('armor_stand',standSpec());g.add(model.g);model.g.position.set(d.x+.5,d.y,d.z+.5);model.g.rotation.y=d.yaw||0;mats.push(model.mat);
  // the head post sits inside the helmet; the body post is offset so the base sits on the floor
  const groups=[['a_helmet'],['a_chest','a_armR','a_armL'],['a_legR','a_legL'],['a_bootR','a_bootL']];
  for(let i=0;i<4;i++){const st=d.arm?.[i]&&unpackStack(d.arm[i]),it=st&&ITEMS[st.id],m=it?armorMatOf(it):null;for(const id of groups[i]){const n=model.nodes[id];n.visible=!!m;if(m){const mm=n.userData.mesh.material.clone();mm.color.setHex(ARMOR_TINT[m]||0xaaaaaa);n.userData.mesh.material=mm;mats.push(mm);}}}
  if(d.hand){const st=unpackStack(d.hand),hm=decorMat({map:atlasTex,vertexColors:true});mats.push(hm);const {m,kind}=itemMesh(st.id,hm);const hand=new THREE.Group();hand.position.set(0,-10/16,1/16);model.nodes.armR.add(hand);
   if(kind==='block'){m.scale.setScalar(.3);m.rotation.set(0,Math.PI/4,0);}else{m.scale.setScalar(.55);m.rotation.set(0,Math.PI/2,kind==='tool'?-Math.PI*.75:0);m.position.set(0,-.05,.08);}hand.add(m);model.nodes.armR.rotation.x=-.35;}
  g.userData.model=model;
 }else if(d.k==='frame'){
  const n=DFACE[d.f],wood=decorMat({map:atlasTex,vertexColors:false});mats.push(wood);
  const t=TEX.planks,[tu,tv]=tileRectUV(t),uvs=[];const back=new THREE.BoxGeometry(.76,.76,.06);const uv=back.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,tu+uv.getX(i)/16,tv+(1-uv.getY(i))/ATLAS_ROWS);
  const inner=new THREE.Group(),bm=new THREE.Mesh(back,wood);inner.add(bm);
  const paper=new THREE.Mesh(new THREE.PlaneGeometry(.62,.62),decorMat({color:0x8a6a4a}));paper.position.z=.031;inner.add(paper);mats.push(paper.material);
  if(d.item){const st=unpackStack(d.item),im=decorMat({map:atlasTex,vertexColors:true});mats.push(im);const {m,kind}=itemMesh(st.id,im);m.scale.setScalar(kind==='block'?.32:.5);m.position.z=kind==='block'?.12:.05;
   if(kind==='block')m.rotation.set(.35,.7,0);m.rotation.z+=(d.rot||0)*Math.PI/4;inner.add(m);}
  inner.position.set(d.x+.5-n[0]*.47,d.y+.5-n[1]*.47,d.z+.5-n[2]*.47);inner.lookAt(inner.position.x+n[0],inner.position.y+n[1],inner.position.z+n[2]);g.add(inner);
 }else if(d.k==='painting'){
  const art=artCanvasFor(d.a),mat=decorMat({map:art.tex});mats.push(mat);const [dx,dz]=SHAPE_DIR[d.f],ax=-dz,az=dx,m=new THREE.Mesh(new THREE.PlaneGeometry(d.w,d.h),mat);
  const cx=d.x+.5+ax*(d.w-1)/2-dx*.46,cz=d.z+.5+az*(d.w-1)/2-dz*.46;m.position.set(cx,d.y+d.h/2,cz);m.lookAt(cx+dx,d.y+d.h/2,cz+dz);g.add(m);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(d.w,d.h,.06),decorMat({color:0x5a3c20}));edge.position.copy(m.position).addScaledVector(new THREE.Vector3(dx,0,dz),-.035);edge.quaternion.copy(m.quaternion);g.add(edge);mats.push(edge.material);
 }else if(d.k==='banner'){
  const bc=bannerCanvas(d.c,d.p),cloth=decorMat({map:bc.tex}),pole=decorMat({color:0x6e5232});mats.push(cloth,pole);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.8,1,6),cloth);g.userData.flag=flag;
  if(d.wall){const [dx,dz]=SHAPE_DIR[d.f];const bar=new THREE.Mesh(new THREE.BoxGeometry(1,.08,.08),pole);const cx=d.x+.5-dx*.4,cz=d.z+.5-dz*.4;bar.position.set(cx,d.y+.95,cz);bar.lookAt(cx+dx,d.y+.95,cz+dz);flag.position.set(cx,d.y+.05,cz);flag.lookAt(cx+dx,d.y+.05,cz+dz);flag.position.addScaledVector(new THREE.Vector3(dx,0,dz),.03);g.add(bar,flag);}
  else{const yaw=d.yaw||0,post=new THREE.Mesh(new THREE.BoxGeometry(.1,2,.1),pole),bar=new THREE.Mesh(new THREE.BoxGeometry(1,.08,.08),pole);post.position.set(d.x+.5,d.y+1,d.z+.5);bar.position.set(d.x+.5,d.y+1.92,d.z+.5);bar.rotation.y=yaw;
   flag.position.set(d.x+.5-Math.sin(yaw)*.08,d.y+1.02,d.z+.5-Math.cos(yaw)*.08);flag.rotation.y=yaw;g.add(post,bar,flag);}
 }
 g.userData.mats=mats;return g;
}
function decorRefresh(d){const old=DECOR.meshes.get(d.id);if(old){DECOR.g.remove(old);old.traverse(o=>{if(o.geometry&&o.userData.own)o.geometry.dispose();});}const m=buildDecorMesh(d);DECOR.g.add(m);DECOR.meshes.set(d.id,m);decorLight(d,m);}
function decorRebuildAll(){for(const m of DECOR.meshes.values())DECOR.g.remove(m);DECOR.meshes.clear();for(const d of decorList())decorRefresh(d);decorIndex();}
function decorLight(d,m){const b=decorBox(d),l=Math.max(.2,lightAt((b[0]+b[3])/2,(b[1]+b[4])/2+.1,(b[2]+b[5])/2));for(const mt of m.userData.mats||[])if(mt.color){if(!mt.userData.base)mt.userData.base=mt.color.clone();mt.color.copy(mt.userData.base).multiplyScalar(l);}}
/* ---- edits (host-authoritative) ---- */
function decorApply(op,arg){const L=decorList();
 if(op==='set'){if(!decorValid(arg))return false;const i=L.findIndex(d=>d.id===arg.id);if(i>=0)L[i]=arg;else{if(L.length>=2000)return false;L.push(arg);}decorRefresh(arg);decorIndex();return true;}
 if(op==='del'){const i=L.findIndex(d=>d.id===arg);if(i<0)return false;L.splice(i,1);const m=DECOR.meshes.get(arg);if(m){DECOR.g.remove(m);DECOR.meshes.delete(arg);}decorIndex();return true;}
 return false;}
function decorEdit(op,arg){
 if(net.role==='client'){netSend({t:'decq',op,a:arg});decorApply(op,arg);return;}
 if(decorApply(op,arg)&&net.role==='host')netBroadcast({t:'dec',op,a:arg});
}
const decorNewId=()=>((Date.now()%1e7)*100+(DECOR.seq++%100))|0;
/* ---- ray ---- */
const _dRay=new THREE.Vector3();
function decorRay(maxDist=REACH){
 const L=decorList();if(!L.length)return null;camera.getWorldDirection(_dRay);let ox=camera.position.x,oy=camera.position.y,oz=camera.position.z;
 if(cameraMode>0){_dRay.set(-Math.sin(player.yaw)*Math.cos(player.pitch),Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch));ox=player.pos.x;oy=player.pos.y+player.eye;oz=player.pos.z;}
 let best=null,bt=maxDist;
 for(const d of L){if(Math.abs(d.x-ox)>10||Math.abs(d.z-oz)>10)continue;const b=decorBox(d);let lo=0,hi=bt;
  for(let a=0;a<3;a++){const o=a===0?ox:a===1?oy:oz,v=a===0?_dRay.x:a===1?_dRay.y:_dRay.z,mn=b[a],mx=b[a+3];if(Math.abs(v)<1e-9){if(o<mn||o>mx){lo=1e9;break;}continue;}let t0=(mn-o)/v,t1=(mx-o)/v;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi)break;}
  if(lo<=hi&&lo<bt){bt=lo;best=d;}}
 return best?{d:best,t:bt}:null;
}
function decorBlocked(r){return target&&target.t<r.t-.05;}
/* ---- placing ---- */
function decorCellFree(x,y,z){const id=world.getBlock(x,y,z);return id===0||id===B.tall_grass||(id>0&&BLOCKS[id].plant&&!BLOCKS[id].solid);}
function decorAt(x,y,z,k){if(DECOR.cells&&!DECOR.cells.has(posKey(x,y,z)))return null;return decorList().find(d=>(!k||d.k===k)&&decorCells(d).some(c=>c[0]===x&&c[1]===y&&c[2]===z));}
function placeDecor(){
 const held=inv.held(),id=held?.id;if(![B.armor_stand,B.item_frame,B.painting,B.banner].includes(id)||!target)return false;
 const tb=BLOCKS[target.id];if(!player.sneaking&&(tb.container||[B.crafting_table,B.enchanting_table,B.anvil,B.lectern,B.bell].includes(target.id)||['door','door_open','gate','gate_open','trapdoor','trapdoor_open','bed','sign','lever','button'].includes(tb.model)))return false;
 const t=target,x=t.x+t.nx,y=t.y+t.ny,z=t.z+t.nz,solid=isSolidAt(t.x,t.y,t.z);let d=null;
 const facePlayer=()=>Math.round((Math.atan2(player.pos.x-(x+.5),player.pos.z-(z+.5)))/(Math.PI/4))*(Math.PI/4);
 if(id===B.armor_stand){if(t.ny!==1||!solid||!decorCellFree(x,y,z)||!decorCellFree(x,y+1,z)||decorAt(x,y,z)||playerIntersects(x,y,z)||playerIntersects(x,y+1,z))return false;d={k:'stand',x,y,z,yaw:facePlayer(),arm:[0,0,0,0],hand:0};}
 else if(id===B.item_frame){if(!solid||!decorCellFree(x,y,z))return false;const f=DFACE.findIndex(n=>n[0]===t.nx&&n[1]===t.ny&&n[2]===t.nz);if(decorList().some(o=>o.k==='frame'&&o.x===x&&o.y===y&&o.z===z&&o.f===f))return false;d={k:'frame',x,y,z,f,item:0,rot:0};}
 else if(id===B.banner){
  if(t.ny===1&&solid){if(!decorCellFree(x,y,z)||!decorCellFree(x,y+1,z)||decorAt(x,y,z))return false;d={k:'banner',x,y,z,wall:false,yaw:facePlayer(),c:held.en?.c|0,p:(held.en?.p||[]).slice(0,6)};}
  else if(t.ny===0&&solid){if(!decorCellFree(x,y,z)||decorAt(x,y,z))return false;const f=SHAPE_DIR.findIndex(s=>s[0]===t.nx&&s[1]===t.nz);d={k:'banner',x,y,z,wall:true,f,c:held.en?.c|0,p:(held.en?.p||[]).slice(0,6)};}
  else return false;}
 else if(id===B.painting){if(t.ny!==0||!solid)return false;const f=SHAPE_DIR.findIndex(s=>s[0]===t.nx&&s[1]===t.nz),[dx,dz]=SHAPE_DIR[f],ax=-dz,az=dx;
  const fits=(w,h,ox,oy)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++){const cx=x+ax*(i-ox),cy=y+(j-oy),cz=z+az*(i-ox);if(!decorCellFree(cx,cy,cz)||!isSolidAt(cx-dx,cy,cz-dz)||decorAt(cx,cy,cz))return false;}return true;};
  const opts=[];ARTS.forEach((a,i)=>{const w=a[1],h=a[2];for(let oy=0;oy<h;oy++)for(let ox=0;ox<w;ox++)if(fits(w,h,ox,oy)){opts.push({i,w,h,ox,oy});return;}});
  if(!opts.length){toast('There is no room for a painting here');return true;}
  const big=Math.max(...opts.map(o=>o.w*o.h)),pool=player.sneaking?opts:opts.filter(o=>o.w*o.h===big),o=pool[(Math.random()*pool.length)|0];
  d={k:'painting',x:x-ax*o.ox,y:y-o.oy,z:z-az*o.ox,f,w:o.w,h:o.h,a:o.i};}
 if(!d)return false;d.id=decorNewId();decorEdit('set',d);if(player.mode==='survival')inv.consumeHeld();sfx.blockPlace(id===B.armor_stand?B.planks:B.wool);swing();return true;
}
/* ---- using and breaking ---- */
function decorUse(d){
 const st=inv.held(),c=JSON.parse(JSON.stringify(d));
 if(d.k==='frame'){if(!d.item){if(!st)return true;c.item=packStack(makeStack(st.id,1,st));if(player.mode==='survival')inv.consumeHeld();}else c.rot=((d.rot||0)+1)%8;decorEdit('set',c);sfx.click();return true;}
 if(d.k==='stand'){
  if(player.sneaking){const mine=armorSlots.map(packStack);for(let i=0;i<4;i++){armorSlots[i]=c.arm[i]?unpackStack(c.arm[i]):null;}c.arm=mine.map(s=>s||0);decorEdit('set',c);onInventoryChange();sfx.blockPlace(B.iron_block);return true;}
  const a=st&&ITEMS[st.id]?.armor;
  if(st&&a!==undefined&&!c.arm[a]){c.arm[a]=packStack(makeStack(st.id,1,st));if(player.mode==='survival')inv.consumeHeld();}
  else if(st&&!c.hand&&a===undefined){c.hand=packStack(makeStack(st.id,1,st));if(player.mode==='survival')inv.consumeHeld();}
  else if(!st){let took=null;if(c.hand){took=c.hand;c.hand=0;}else for(let i=0;i<4&&!took;i++)if(c.arm[i]){took=c.arm[i];c.arm[i]=0;}if(!took)return true;const s=unpackStack(took),l=inv.add(s.id,s.count,s);if(l>0)spawnItem(s.id,l,d.x+.5,d.y+1,d.z+.5,false,s);}
  else return true;decorEdit('set',c);sfx.blockPlace(B.iron_block);return true;}
 if(d.k==='banner'){const dye=st&&DYES.findIndex(([n])=>B[n+'_dye']===st.id);if(dye>=0){openGui('banner',{d,dye});return true;}if(!st&&player.sneaking&&d.p?.length){c.p=d.p.slice(0,-1);decorEdit('set',c);sfx.click();toast('Top layer washed off');}return true;}
 return true;
}
function decorDrops(d){const out=[];if(d.k==='stand'){out.push(makeStack(B.armor_stand,1));for(const s of [...(d.arm||[]),d.hand])if(s)out.push(unpackStack(s));}
 else if(d.k==='frame'){out.push(makeStack(B.item_frame,1));if(d.item)out.push(unpackStack(d.item));}else if(d.k==='painting')out.push(makeStack(B.painting,1));
 else if(d.k==='banner'){const s=makeStack(B.banner,1);s.en={c:d.c|0};if(d.p?.length)s.en.p=d.p.slice();out.push(s);}return out;}
function decorBreak(d){decorEdit('del',d.id);if(player.mode==='survival')for(const s of decorDrops(d))if(s)spawnItem(s.id,s.count,d.x+.5,d.y+.5,d.z+.5,false,s);sfx.blockBreak(d.k==='stand'?B.planks:B.wool);}
function decorHit(d){
 if(d.k==='frame'&&d.item){const s=unpackStack(d.item);decorEdit('set',{...d,item:0,rot:0});if(player.mode==='survival')spawnItem(s.id,s.count,d.x+.5,d.y+.5,d.z+.5,false,s);sfx.click();return;}
 if(d.k==='stand'&&player.mode==='survival'){const now=performance.now(),last=DECOR.hits.get(d.id)||0;DECOR.hits.set(d.id,now);const m=DECOR.meshes.get(d.id);if(m?.userData.model)m.userData.wob=1;if(now-last>500){sfx.blockHit?.(B.planks);return;}}
 decorBreak(d);
}
// blocks that disappear take their decorations with them
function decorCheckSupport(x,y,z){
 const k=posKey(x,y,z);if(!DECOR.sup?.has(k)&&!DECOR.cells?.has(k))return;if(net.role==='client')return;const id=world.getBlock(x,y,z);
 for(const d of decorList().slice()){const lost=DECOR.sup.has(k)&&!isSolidAt(x,y,z)&&decorSupport(d).some(s=>s[0]===x&&s[1]===y&&s[2]===z),buried=id>0&&BLOCKS[id].solid&&decorCells(d).some(c=>c[0]===x&&c[1]===y&&c[2]===z);
  if(lost||buried){for(const s of decorDrops(d))if(s)spawnItem(s.id,s.count,d.x+.5,d.y+.5,d.z+.5,false,s);decorEdit('del',d.id);}}
}
{const _sb=world.setBlock;world.setBlock=function(x,y,z,id,...rest){const r=_sb.call(this,x,y,z,id,...rest);if(DECOR.sup?.size)try{decorCheckSupport(x,y,z);}catch(err){}return r;};}
/* ---- banner pattern GUI ---- */
function buildBannerGui(panel){
 const {d,dye}=guiData;label(panel,8,6,'Banner · add a '+dyeLabel(DYES[dye][0]).toLowerCase()+' pattern ('+(d.p?.length||0)+'/6)');
 const prev=el('img',null,{position:'absolute',left:g(10),top:g(22),width:g(40),height:g(80),imageRendering:'pixelated',border:g(1)+' solid #555'},panel);prev.src=bannerCanvas(d.c,d.p).cv.toDataURL();
 BANNER_PATTERNS.forEach(([name],i)=>{const b=el('button',null,{position:'absolute',left:g(58+(i%8)*28),top:g(22+((i/8)|0)*50),width:g(26),height:g(48),padding:0,background:'#8b8b8b',border:g(1)+' solid #373737',cursor:'pointer'},panel);
  const im=el('img',null,{width:'100%',height:'100%',imageRendering:'pixelated',display:'block'},b);im.src=bannerCanvas(d.c,[...(d.p||[]),[i,dye]]).cv.toDataURL();b.title=name;
  b.onmousemove=e=>showTip(e,name);b.onmouseleave=()=>$('tooltip').classList.add('hidden');
  b.onclick=()=>{if((d.p?.length||0)>=6){toast('A banner holds at most 6 patterns');return;}const st=inv.held();if(!st||st.id!==B[DYES[dye][0]+'_dye']){closeGui();return;}
   const c=JSON.parse(JSON.stringify(d));c.p=[...(c.p||[]),[i,dye]];decorEdit('set',c);if(player.mode==='survival')inv.consumeHeld();sfx.click();guiData={d:c,dye};buildGui();};});
}
{const _bg=buildGui;buildGui=function(){if(guiOpen!=='banner')return _bg();const host=$('gui');host.innerHTML='';guiSlots=[];const wrap=el('div',null,{position:'relative'},host);
 const panel=el('div','panel',{width:g(290),height:g(178)},wrap);buildBannerGui(panel);renderGui();};}
/* ---- wiring ---- */
{const _tp=tryPlace;tryPlace=function(repeat=false){
 if(!repeat&&player.mode!=='spectator'){const r=decorRay();if(r&&!decorBlocked(r)){decorUse(r.d);swing();return true;}if(placeDecor())return true;}
 return _tp(repeat);};}
{const _am=attackMob;attackMob=function(){if(player.mode!=='spectator'){const r=decorRay();if(r&&!decorBlocked(r)){const mob=typeof raycastMob==='function'?raycastMob():null;if(!mob){decorHit(r.d);return true;}}}return _am.apply(this,arguments);};}
{const _bgm=beginGame;beginGame=function(seed,meta,mode){world.decor={};world.ocean=meta?.ocean&&typeof meta.ocean==='object'?meta.ocean:{};const src=meta?.decor&&typeof meta.decor==='object'?meta.decor:{};
 for(const dim in src)if(Array.isArray(src[dim]))world.decor[dim]=src[dim].filter(decorValid).slice(0,2000);const r=_bgm(seed,meta,mode);decorRebuildAll();return r;};}
{const _sd=switchDimension;switchDimension=function(){const r=_sd.apply(this,arguments);try{decorRebuildAll();}catch(err){}return r;};}
function decorFrame(dt){
 if(gameState==='title')return;DECOR.lightT-=dt;
 if(DECOR.lightT<=0){DECOR.lightT=.5;for(const d of decorList()){const m=DECOR.meshes.get(d.id);if(m)decorLight(d,m);}}
 const t=performance.now()/1000;for(const [id,m] of DECOR.meshes){if(m.userData.flag){const f=m.userData.flag,pos=f.geometry.attributes.position;if(!f.userData.base)f.userData.base=Float32Array.from(pos.array);
   const b=f.userData.base,a=f.geometry.attributes.position;for(let i=0;i<a.count;i++){const y=b[i*3+1],k=(.9-y)/1.8;a.setZ(i,Math.sin(t*1.7+y*2+id%7)*.06*k);}a.needsUpdate=true;}
  if(m.userData.wob>0){m.userData.wob=Math.max(0,m.userData.wob-dt*3);m.userData.model.g.rotation.z=Math.sin(m.userData.wob*20)*.08*m.userData.wob;}}
}
{const _uh=updateHeld;updateHeld=function(dt){_uh(dt);try{decorFrame(dt);}catch(err){if(!DECOR.warned){DECOR.warned=true;console.warn('decor',err);}}};}
scene.add(DECOR.g);
// multiplayer: host ⇄ guest
ADV_EXTRA.push(['Interior Decorator','painting','Hang a painting, a banner or an item frame']);
{const _de=decorEdit;decorEdit=function(op,arg){_de(op,arg);if(op==='set'&&arg?.k!=='stand')awardAdvancement('Interior Decorator',B.painting);};}
function buildDecorTextures(){
 itemArt('armor_stand',(P,R)=>{for(let y=2;y<14;y++)P(8,y,[170,126,74]);for(let x=4;x<13;x++)P(x,5,[170,126,74]);for(let x=5;x<12;x++)P(x,9,[150,110,64]);for(let x=3;x<14;x++)P(x,14,[150,150,150]);P(7,1,[170,126,74]);P(8,1,[170,126,74]);});
 itemArt('item_frame',(P,R)=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const e=x<4||x>11||y<4||y>11;P(x,y,e?vary([150,104,60],R,16):vary([140,104,74],R,8));}});
 itemArt('painting',(P,R)=>{for(let y=2;y<14;y++)for(let x=1;x<15;x++){const e=x<2||x>13||y<3||y>12;P(x,y,e?[110,74,40]:y>9?vary([90,150,70],R,14):y>7&&x>5&&x<10?[150,150,160]:vary([120,180,230],R,10));}P(11,5,[255,236,140]);});
 itemArt('banner',(P,R)=>{for(let y=1;y<15;y++)P(7,y,[120,90,56]);for(let x=3;x<12;x++)P(x,2,[120,90,56]);for(let y=3;y<13;y++)for(let x=4;x<11;x++)P(x,y,y>8&&y<11?[200,50,40]:vary([236,236,230],R,8));});
 shaped(['SSS',' S ','SPS'],{S:[B.stick],P:[B.stone_slab]},B.armor_stand);shaped(['SSS','SLS','SSS'],{S:[B.stick],L:[B.leather]},B.item_frame);
 shaped(['SSS','SWS','SSS'],{S:[B.stick],W:[B.wool,...DYES.slice(1).map(([c])=>B[c+'_wool'])]},B.painting);
 DYES.forEach(([c],i)=>{const w=i===0?B.wool:B[c+'_wool'];if(w)RECIPES.push({pattern:['WWW','WWW',' S '],key:{W:[w],S:[B.stick]},out:B.banner,count:1,en:{c:i}});});
 CREATIVE_TABS[2].items.push(B.armor_stand,B.item_frame,B.painting,B.banner);
}

/* =========================================================================
   65. THE OCEAN UPDATE — swimming (sprint in water: you swim where you look,
       with a low 0.6-block body, a crawl pose and clearer water as your eyes
       adjust), ocean life (squid with ink, dolphins that speed up swimmers
       and lead fed players to wrecks, fish schools you can scoop up with a
       water bucket), the drowned and their Tidecaller spears, Deepwatchers
       and the Elder Deepwatcher in ocean temples (a charging tide beam,
       spines, and the Elder's 'Pressure' that slows mining), shipwreck and
       buried-treasure loot, treasure maps, sponges that soak up water, kelp
       that grows. Terrain is generator 14 (js/worldgen.js); aquatic plants are
       blocks with `aquatic:true`.
   ========================================================================= */
defItem(1028,'ink_sac',{label:'Ink Sac'});
defItem(1029,'fish_bucket',{label:'Bucket of Fish',stack:1,desc:st=>(st?.en?.k==='reef_fish'?'Reef fish':'Silverfin')+' · right-click to release'});
defItem(1030,'tidecaller',{label:'Tidecaller',stack:1,durability:250,tool:'sword',tier:4,speed:1.5,material:'tidecaller',weapon:true,desc:'Melee weapon · hold right-click and release to throw; it always comes back'});
defItem(1031,'treasure_map',{label:'Treasure Map',stack:1,desc:st=>st?.en?.tx!==undefined?'Hold it to follow the needle · right-click to read':'A blank map'});
defItem(1032,'dried_kelp',{label:'Dried Kelp',food:1});
const OCEAN_KINDS=['squid','dolphin','fish','reef_fish','drowned','deepwatcher','elder_deepwatcher'];
Object.assign(MOB_DEFS,{
 squid:{hp:10,w:.4,h:.9,speed:1.1,color:[60,70,120],aquatic:true,loot:[['ink_sac',2]]},
 dolphin:{hp:10,w:.45,h:.6,speed:3.6,color:[124,144,166],aquatic:true,breathes:true,loot:[['raw_fish',1]]},
 fish:{hp:3,w:.22,h:.3,speed:1.7,color:[150,140,120],aquatic:true,school:true,loot:[['raw_fish',1]]},
 reef_fish:{hp:3,w:.2,h:.32,speed:1.6,color:[240,130,40],aquatic:true,school:true,loot:[['raw_fish',1]]},
 drowned:{hp:20,w:.3,h:1.8,speed:1.6,color:[70,130,120],hostile:true,burns:true,swimmer:true,loot:[['rotten_flesh',2]]},
 deepwatcher:{hp:30,w:.45,h:.9,speed:1.6,color:[86,150,140],hostile:true,aquatic:true,loot:[['prismarine_shard',2],['raw_fish',1]]},
 elder_deepwatcher:{hp:80,w:.95,h:1.9,speed:.9,color:[190,186,170],hostile:true,aquatic:true,elder:true,loot:[['wet_sponge',1],['prismarine_shard',3],['prismarine_crystals',2]]},
});
OCEAN_KINDS.forEach((k,i)=>defItem(1033+i,'spawn_'+k,{label:'Spawn '+k.replaceAll('_',' '),icon:'egg',spawn:k}));
{const rp=(P,x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)P(i,j,c);};
Object.assign(MOB_SPECS,{
 squid:{head:'body',parts:[{id:'body',pivot:[0,6,0],box:[-5,0,-5,10,14,10],c:[52,64,112],f:{all:(P,w,h,R)=>{for(let i=0;i<w*h/6;i++)P(R()*w,R()*h,[70,84,140]);},front:(P,w)=>{rp(P,1,3,2,2,[230,230,220]);rp(P,w-3,3,2,2,[230,230,220]);P(2,4,C.black);P(w-2,4,C.black);}}},
  ...[0,1,2,3,4,5,6,7].map(i=>{const a=i/8*Math.PI*2;return {id:'t'+i,pivot:[Math.cos(a)*3.5,6,Math.sin(a)*3.5],box:[-1,-11,-1,2,11,2],c:[60,72,124],limb:{idle:true,amp:.35,phase:i*.8,axis:i%2?'x':'z'}};})]},
 dolphin:{head:'body',parts:[{id:'body',pivot:[0,0,0],box:[-4,0,-9,8,7,18],c:[124,144,166],f:{bottom:(P,w,h)=>rp(P,0,0,w,h,[214,222,230]),sides:(P,w,h,R)=>{rp(P,0,h-2,w,2,[200,210,222]);}}},
  {id:'head',parent:'body',pivot:[0,1,9],box:[-3,0,0,6,5,5],c:[124,144,166],f:{sides:(P,w,h)=>{P(1,1,C.black);P(w-2,1,C.black);}}},
  {id:'snout',parent:'head',pivot:[0,0,5],box:[-1,.5,0,2,2,3],c:[150,170,190]},
  {id:'fin',parent:'body',pivot:[0,7,-1],box:[-.5,0,-2,1,4,4],c:[104,124,146],rot:[-.4,0,0]},
  {id:'tail',parent:'body',pivot:[0,3,-9],box:[-1.5,-1,-6,3,3,6],c:[118,138,160],limb:{idle:true,amp:.35,phase:0,axis:'x'}},
  {id:'fluke',parent:'tail',pivot:[0,0,-6],box:[-5,-.5,-3,10,1,3],c:[104,124,146]}]},
 fish:{head:'body',parts:[{id:'body',pivot:[0,0,0],box:[-1,0,-3,2,3,6],c:[150,140,120],f:{sides:(P,w,h)=>{rp(P,0,0,w,1,[110,104,90]);P(w-2,1,C.black);},bottom:(P,w,h)=>rp(P,0,0,w,h,[214,208,190])}},
  {id:'tail',parent:'body',pivot:[0,1.5,-3],box:[-.5,-1.5,-2,1,3,2],c:[130,120,100],limb:{idle:true,amp:.5,phase:0,axis:'y'}}]},
 reef_fish:{head:'body',parts:[{id:'body',pivot:[0,0,0],box:[-1,0,-2.5,2,4,5],c:[242,130,40],f:{sides:(P,w,h)=>{rp(P,1,0,1,h,[250,250,246]);rp(P,3,0,1,h,[250,250,246]);P(w-2,1,C.black);}}},
  {id:'tail',parent:'body',pivot:[0,2,-2.5],box:[-.5,-2,-2,1,4,2],c:[60,90,220],limb:{idle:true,amp:.55,phase:0,axis:'y'}}]},
 deepwatcher:{head:'body',parts:[{id:'body',pivot:[0,2,0],box:[-6,0,-6,12,12,12],c:[86,150,140],f:{all:(P,w,h,R)=>{for(let i=0;i<w*h/5;i++)P(R()*w,R()*h,[60,120,112]);rp(P,0,0,w,1,[200,120,60]);},front:(P,w,h)=>{rp(P,3,3,6,6,[236,236,226]);rp(P,4,4,4,4,[240,140,40]);rp(P,5,5,2,2,C.black);}}},
  ...[[0,14,0],[0,-.5,0],[6.5,8,0],[-6.5,8,0],[0,8,6.5],[0,8,-6.5]].map(([x,y,z],i)=>({id:'sp'+i,pivot:[x,y,z],box:[-.5,0,-.5,1,2,1],c:[226,200,150],rot:[z?Math.sign(z)*1.57:0,0,x?-Math.sign(x)*1.57:y<0?3.14:0]})),
  {id:'tail',parent:'body',pivot:[0,6,-6],box:[-1,-2,-7,2,4,7],c:[80,140,130],limb:{idle:true,amp:.4,phase:0,axis:'y'}},
  {id:'fluke',parent:'tail',pivot:[0,0,-7],box:[-3,-.5,-3,6,1,3],c:[200,120,60]}]},
});
MOB_SPECS.elder_deepwatcher={...MOB_SPECS.deepwatcher,parts:MOB_SPECS.deepwatcher.parts.map(p=>({...p,c:p.id==='body'?[196,192,176]:p.id==='tail'?[180,176,160]:p.c}))};
// the drowned: a waterlogged zombie. Same silhouette and outstretched arms as the zombie, but grey-green
// bloated skin, a rotted shirt torn open over the ribs, wet hair plastered down, a gaping mouth,
// kelp hanging off it and eyes that glow cyan in the dark (own unlit material, so they show at night)
{const SK=[84,116,104],SKd=[58,84,76],CL=[34,52,60],CLd=[24,36,42],KELP=[44,98,46],HAIR=[20,40,36],TEETH=[198,192,156],GORE=[112,44,42],BARN=[196,196,182];
 const rot=(P,w,h,R,n)=>{for(let i=0;i<n;i++){const x=R()*w,y=R()*h;P(x,y,vary(SKd,R,10));if(R()<.5)P(x+1,y,vary(SKd,R,10));}};
 const torn=(P,w,y0,y1,R,c)=>{for(let x=0;x<w;x++){const e=y1-((R()*3)|0);for(let y=y0;y<e;y++)P(x,y,vary(c,R,8));}};
 let eyeMat=null;const eyes=()=>eyeMat||(eyeMat=new THREE.MeshBasicMaterial({color:0x86fff0}));
 MOB_SPECS.drowned={scale:.9,parts:[
  {id:'body',pivot:[0,12,0],box:[-4,0,-2,8,12,4],c:SK,f:{
   front:(P,w,h,R)=>{rot(P,w,h,R,6);torn(P,w,0,9,R,CL);rp(P,3,2,3,5,SK);for(const y of [3,5])rp(P,3,y,3,1,SKd);P(4,6,GORE);   // shirt ripped open over the ribs
    for(let y=0;y<h;y++)P(1+y*.5,y,vary(KELP,R,14));P(6,1,BARN);P(7,2,BARN);P(6,2,BARN);},
   back:(P,w,h,R)=>{rot(P,w,h,R,5);torn(P,w,0,10,R,CL);rp(P,2,4,2,3,SK);P(5,7,CLd);P(1,2,BARN);},
   sides:(P,w,h,R)=>{torn(P,w,0,9,R,CL);rot(P,w,h,R,2);},bottom:(P,w,h)=>rp(P,0,0,w,h,SKd)}},
  {id:'head',pivot:[0,24,0],box:[-4,0,-4,8,8,8],c:SK,f:{
   front:(P,w,h,R)=>{rot(P,w,h,R,5);for(let x=0;x<w;x++){P(x,0,vary(HAIR,R,10));if(R()<.6)P(x,1,vary(HAIR,R,10));}rp(P,0,1,1,4,HAIR);rp(P,7,1,1,3,HAIR);   // plastered hair
    rp(P,1,2,2,3,[14,22,22]);rp(P,5,2,2,3,[14,22,22]);                         // sunken sockets (the glowing eyes sit in row 3)
    P(3,5,[28,36,34]);P(4,5,[28,36,34]);rp(P,1,6,6,2,[16,8,10]);for(const [x,y] of [[2,6],[4,6],[6,6],[1,7],[3,7],[5,7]])P(x,y,TEETH);   // gaping mouth
    P(7,5,GORE);P(7,6,GORE);P(0,6,SKd);},
   top:(P,w,h,R)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(R()<.82)P(x,y,vary(HAIR,R,10));P(2,3,BARN);P(5,5,BARN);},
   sides:(P,w,h,R)=>{rot(P,w,h,R,3);for(let x=0;x<w;x++){const l=2+((R()*4)|0);for(let y=0;y<l;y++)P(x,y,vary(HAIR,R,10));}},
   back:(P,w,h,R)=>{for(let x=0;x<w;x++){const l=4+((R()*4)|0);for(let y=0;y<l;y++)P(x,y,vary(HAIR,R,10));}}}},
  {id:'eyeL',parent:'head',pivot:[0,0,0],box:[-3,4,4,2,1,.3],c:[134,255,240],ownMaterial:eyes},
  {id:'eyeR',parent:'head',pivot:[0,0,0],box:[1,4,4,2,1,.3],c:[134,255,240],ownMaterial:eyes},
  ...['armR','armL'].map((id,k)=>({id,pivot:[k?6:-6,22,0],box:[-2,-10,-2,4,12,4],c:SK,rot:[-Math.PI/2+.1,0,0],limb:{amp:.12,phase:k?Math.PI:0},f:{
   sides:(P,w,h,R)=>{torn(P,w,0,5,R,CL);rot(P,w,h,R,3);rp(P,0,h-1,w,1,SKd);if(k)P(1,h-4,BARN);},top:(P,w,h)=>rp(P,0,0,w,h,CL),
   bottom:(P,w,h)=>{rp(P,0,0,w,h,SKd);for(let x=0;x<w;x+=2)P(x,0,[26,32,30]);}}})),
  ...['legR','legL'].map((id,k)=>({id,pivot:[k?2:-2,12,0],box:[-2,-12,-2,4,12,4],c:[38,48,64],limb:{phase:k?Math.PI:0},f:{
   sides:(P,w,h,R)=>{for(let i=0;i<4;i++)P(R()*w,R()*(h-4),[30,38,52]);for(let x=0;x<w;x++){const e=h-4+((R()*3)|0);for(let y=e;y<h;y++)P(x,y,vary(SK,R,10));}   // trousers rotted off at the shin
    rp(P,0,k?5:7,w,1,KELP);rp(P,0,h-1,w,1,SKd);},bottom:(P,w,h)=>rp(P,0,0,w,h,SKd)}})),
  {id:'kelp0',parent:'body',pivot:[-2.5,11.5,2.3],box:[-.5,-9,-.3,1,9,.6],c:KELP,n:20,limb:{idle:true,amp:.22,phase:0,axis:'z'}},
  {id:'kelp1',parent:'body',pivot:[2.8,12,-2.3],box:[-.5,-11,-.3,1,11,.6],c:[38,86,40],n:20,limb:{idle:true,amp:.18,phase:1.7,axis:'z'}},
  {id:'kelp2',parent:'head',pivot:[3.6,7,1],box:[-.3,-7,-.5,.6,7,1],c:KELP,n:20,limb:{idle:true,amp:.2,phase:3.1,axis:'z'}}]};}}
/* ---- helpers ---- */
const isWater=id=>id>0&&(BLOCKS[id].fluid==='water'||!!BLOCKS[id].aquatic);
const waterAt=(x,y,z)=>isWater(world.getBlock(Math.floor(x),Math.floor(y),Math.floor(z)));
const OCEAN={t:0,spawnT:0,beams:new Map(),spears:[],hud:null,mapCache:new Map(),eyeT:0,elderT:0};
/* ---- swimming ---- */
const SWIM_H=.6;
function inLava(){const p=player.pos,f=world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)),b=world.getBlock(Math.floor(p.x),Math.floor(p.y+1),Math.floor(p.z));return BLOCKS[f]?.fluid==='lava'||BLOCKS[b]?.fluid==='lava';}
function swimMove(dt){
 const p=player,pos=p.pos;p.fallStart=null;p.onGround=false;
 const pitch=p.pitch,yaw=p.yaw,grace=p.effects?.dolphins_grace>0?1.7:1;
 let fwd=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0),str=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);if(touchMove.active&&!fwd&&!str){fwd=touchMove.f;str=touchMove.s;}
 const cp=Math.cos(pitch),dx=-Math.sin(yaw)*cp*fwd+Math.cos(yaw)*str,dz=-Math.cos(yaw)*cp*fwd-Math.sin(yaw)*str,dy=Math.sin(pitch)*fwd+(keys.has('Space')?.6:0)-((keys.has('ShiftLeft')||keys.has('ShiftRight'))?.6:0);
 const sp=5.6*grace*atomicMoveFactor(),k=1-Math.exp(-7*dt);   // sprint-swim: quick to respond, like water
 p.vel.x+=(dx*sp-p.vel.x)*k;p.vel.y+=(dy*sp-p.vel.y)*k;p.vel.z+=(dz*sp-p.vel.z)*k;
 if(!waterAt(pos.x,pos.y+SWIM_H+.05,pos.z)&&p.vel.y>0)p.vel.y*=.4;   // don't leap out of the surface while swimming
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(p.vel.x),Math.abs(p.vel.y),Math.abs(p.vel.z))*dt/.3)),sd=dt/steps;
 for(let s=0;s<steps;s++){const my=moveAxis(pos,1,p.vel.y*sd,PW,SWIM_H);if(my!==p.vel.y*sd)p.vel.y=0;const mx=moveAxis(pos,0,p.vel.x*sd,PW,SWIM_H);if(mx!==p.vel.x*sd)p.vel.x=0;const mz=moveAxis(pos,2,p.vel.z*sd,PW,SWIM_H);if(mz!==p.vel.z*sd)p.vel.z=0;}
 p.walkDist+=Math.hypot(p.vel.x,p.vel.z)*dt*.5;if(p.walkDist>2.4){p.walkDist=0;sfx.swim?.();}
}
function roomToStand(){const p=player.pos;return collectBoxes(p.x-PW+.001,p.y+.01,p.z-PW+.001,p.x+PW-.001,p.y+PH,p.z+PW-.001,_boxes).length===0;}
{const _up=updatePlayer;updatePlayer=function(dt){
 const p=player;if(p.mode==='spectator'||riding||p.flying){p.swimming=false;return _up(dt);}
 const pos=p.pos,body=waterAt(pos.x,pos.y+.4,pos.z),here=world.get(Math.floor(pos.x)>>4,Math.floor(pos.z)>>4);if(!here?.data||!here.meshed)return _up(dt);
 const wantSwim=body&&p.sprinting&&(keys.has('KeyW')||touchMove.active&&touchMove.f>.3);
 if(p.swimming&&!wantSwim&&(body?true:roomToStand())){if(roomToStand()){p.swimming=false;}}
 else if(!p.swimming&&wantSwim)p.swimming=true;
 if(p.swimming&&!body&&roomToStand()&&!keys.has('KeyW'))p.swimming=false;
 if(p.swimming){p.inWater=body;const eyeB=world.getBlock(Math.floor(pos.x),Math.floor(pos.y+.45),Math.floor(pos.z));p.eyeInWater=isWater(eyeB);if(!body)p.sprinting=false;swimMove(dt);if(!body&&!keys.has('KeyW')&&!roomToStand()){p.vel.y-=20*dt;}return;}
 const r=_up(dt);
 // treading water: Space rises, Shift sinks, otherwise a slow drift down; a little faster than before
 if(p.inWater&&!p.flying){const jump=keys.has('Space'),down=keys.has('ShiftLeft')||keys.has('ShiftRight'),lav=inLava();if(!jump&&!down)p.vel.y=Math.max(p.vel.y,lav?-1.1:-1.7);if(down)p.vel.y=Math.max(lav?-3:-4.2,p.vel.y-(lav?6:12)*dt);}
 return r;};}
{const _uc=updateCamera;updateCamera=function(dt){const p=player;p.swimK=lerp(p.swimK||0,p.swimming?1:0,1-Math.exp(-dt*10));
 _uc(dt);if(p.swimK>.01&&cameraMode===0)camera.position.y+=(lerp(p.eye,.42,p.swimK)-p.eye);};}
{const _ue=updateInteraction;updateInteraction=function(dt){const p=player;if(!p.swimming)return _ue(dt);const e=p.eye;p.eye=.42;try{return _ue(dt);}finally{p.eye=e;}};}
// third person: lying flat with a front-crawl stroke
{const _tpv=updateThirdPerson;updateThirdPerson=function(dt){_tpv(dt);const m=avatar.model;if(!m||!avatar.group.visible)return;const k=player.swimK||0;
 m.inner.rotation.x=k*(Math.PI/2-player.pitch*.9);m.inner.position.y=k*.3;
 if(k>.5){const t=performance.now()/1000*4.2,n=m.nodes;n.armR.rotation.set(Math.sin(t)*1.6-1.4,0,.2);n.armL.rotation.set(Math.sin(t+Math.PI)*1.6-1.4,0,-.2);n.legR.rotation.x=Math.sin(t*1.5)*.35;n.legL.rotation.x=-Math.sin(t*1.5)*.35;n.head.rotation.x=-1.1;}};}
// clearer water: underwater fog opens up over a few seconds as your eyes adjust (plain renderer)
{const _us=updateSky;updateSky=function(dt,cam){_us(dt,cam);if(player.eyeInWater&&gameState!=='title'&&!shadersOn()){OCEAN.eyeT=Math.min(1,OCEAN.eyeT+dt/4);const far=lerp(16,48,OCEAN.eyeT)*(player.effects?.night_vision>0?1.3:1);U.uFog.value.set(1,far);U.uFogColor.value.setRGB(.06,.2,.46).multiplyScalar(.35+.65*Math.min(1,U.uSky.value*1.15));}else OCEAN.eyeT=Math.max(0,OCEAN.eyeT-dt);};}
/* ---- aquatic blocks: kelp grows, coral dies in air, broken water plants leave water, sponges soak ---- */
{const _bb=breakBlock;breakBlock=function(x,y,z,silent){const id=world.getBlock(x,y,z),aq=id>0&&BLOCKS[id].aquatic;const r=_bb(x,y,z,silent);if(aq&&world.getBlock(x,y,z)===0)world.setBlock(x,y,z,B.water);return r;};}
{const _rt=randomBlockTick;randomBlockTick=function(x,y,z){const id=world.getBlock(x,y,z);
 if(id===B.kelp&&net.role!=='client'&&Math.random()<.18){let top=y;while(world.getBlock(x,top+1,z)===B.kelp&&top<CH-3)top++;if(world.getBlock(x,top+1,z)===B.water&&isWater(world.getBlock(x,top+2,z)))world.setBlock(x,top+1,z,B.kelp);}
 else if(BLOCKS[id]?.coral&&id<B.azure_coral&&net.role!=='client'){let wet=false;for(const d of FIRE_NB)if(isWater(world.getBlock(x+d[0],y+d[1],z+d[2])))wet=true;if(!wet&&Math.random()<.3)world.setBlock(x,y,z,B.dead_coral_block);}
 return _rt(x,y,z);};}
function soakSponge(x,y,z){let n=0;const seen=new Set([posKey(x,y,z)]),q=[[x,y,z,0]];
 while(q.length&&n<65){const [cx,cy,cz,dd]=q.shift();if(dd>=6)continue;for(const d of FIRE_NB){const nx=cx+d[0],ny=cy+d[1],nz=cz+d[2],k=posKey(nx,ny,nz);if(seen.has(k))continue;seen.add(k);const id=world.getBlock(nx,ny,nz);
  if(id>0&&(BLOCKS[id].fluid==='water'||BLOCKS[id].aquatic)){world.setBlock(nx,ny,nz,0);n++;q.push([nx,ny,nz,dd+1]);if(n>=65)break;}}}
 if(n){world.setBlock(x,y,z,B.wet_sponge);sfx.splash?.();awardAdvancement('Sponge Worthy',B.sponge);}return n;}
{const _sb=world.setBlock;world.setBlock=function(x,y,z,id,...rest){const r=_sb.call(this,x,y,z,id,...rest);
 if(id===B.sponge&&net.role!=='client'&&!world.soaking){world.soaking=true;try{soakSponge(x,y,z);}finally{world.soaking=false;}}
 if(id===B.wet_sponge&&world.dimension==='nether'&&net.role!=='client'){_sb.call(this,x,y,z,B.sponge);}
 return r;};}
/* ---- items: placing water plants, fish buckets, treasure maps, the Tidecaller ---- */
{const _tp=tryPlace;tryPlace=function(repeat=false){
 const held=inv.held(),id=held?.id;if(player.mode==='spectator')return _tp(repeat);
 if(id&&BLOCKS[id]?.aquatic&&target){const x=target.x+target.nx,y=target.y+target.ny,z=target.z+target.nz,cur=world.getBlock(x,y,z),below=world.getBlock(x,y-1,z);
  if(cur!==B.water||!(BLOCKS[below]?.solid||id===B.kelp&&below===B.kelp)){if(!repeat)toast('Plant it underwater, on the sea floor');return false;}
  world.setBlock(x,y,z,id);if(player.mode==='survival')inv.consumeHeld();sfx.blockPlace(id);swing();return true;}
 if(id===B.fish_bucket&&target&&!repeat){const x=target.x+target.nx,y=target.y+target.ny,z=target.z+target.nz,cur=world.getBlock(x,y,z);
  if(!(cur===0||isWater(cur)||cur===B.tall_grass))return false;if(world.dimension==='nether'){toast('Water evaporates in the Nether');return true;}
  if(!isWater(cur))world.setBlock(x,y,z,B.water);const kind=held.en?.k==='reef_fish'?'reef_fish':'fish';spawnMob(kind,x+.5,y+.2,z+.5,{persistent:true});
  if(player.mode==='survival'){inv.slots[inv.sel]=makeStack(B.bucket,1);onInventoryChange();}sfx.splash?.();swing();return true;}
 if(id===B.treasure_map&&!repeat){openGui('treasure',held);return true;}
 return _tp(repeat);};}
// spawn eggs work in water too
{const _li=livingInteract;livingInteract=function(){const d=ITEMS[inv.heldId()];if(d?.spawn&&target){const x=target.x+target.nx,y=target.y+target.ny,z=target.z+target.nz,c=world.getBlock(x,y,z);
 if(isWater(c)){const e=spawnMob(d.spawn,x+.5,y+.1,z+.5,{persistent:!MOB_DEFS[d.spawn].hostile});if(!e){toast('Entity limit reached');return true;}if(player.mode==='survival')inv.consumeHeld();return true;}}return _li();};}
// scooping fish (also for guests, through mobUse); feeding a dolphin raw fish makes it lead you to a wreck
{const _mu=mobUse;mobUse=function(a,mob){
 if(mob&&!mob.dead&&MOB_DEFS[mob.kind]?.school&&a.held===B.water_bucket){a.consume();a.give(B.fish_bucket,1,{en:{k:mob.kind}});removeMob(mob);sfx.splash?.();return true;}
 if(mob&&!mob.dead&&mob.kind==='dolphin'&&a.held===B.raw_fish){a.consume();const w=gen.nearestStructure?.(mob.pos.x,mob.pos.z,'shipwreck');mob.lead=w?{x:w.x+.5,y:w.y+3,z:w.z+.5,t:40}:null;mob.persistent=true;a.toast(w?'The dolphin swims off: follow it!':'The dolphin chirps happily');awardAdvancement('Dolphin Friend',B.raw_fish);return true;}
 return _mu(a,mob);};}
/* ---- treasure map ---- */
function treasureHud(){
 if(!OCEAN.hud)OCEAN.hud=el('div','sh',{position:'fixed',left:'50%',bottom:g(78),transform:'translateX(-50%)',fontSize:g(10),pointerEvents:'none',display:'none',color:'#f3e2b0'},document.body);
 const st=inv.held();if(st?.id!==B.treasure_map||st.en?.tx===undefined||gameState!=='playing'){OCEAN.hud.style.display='none';return;}
 const dx=st.en.tx+.5-player.pos.x,dz=st.en.tz+.5-player.pos.z,d=Math.hypot(dx,dz),i=(Math.round(Math.atan2(dx,-dz)/(Math.PI/4))+8)%8;
 OCEAN.hud.textContent=d<3?'X marks the spot: dig here!':'Treasure: '+['N','NE','E','SE','S','SW','W','NW'][i]+' · '+Math.round(d)+' blocks';OCEAN.hud.style.display='block';}
function buildTreasureGui(panel){
 const st=guiData,tx=st?.en?.tx,tz=st?.en?.tz;label(panel,10,8,'Treasure Map');
 const cv=el('canvas',null,{position:'absolute',left:g(14),top:g(24),width:g(160),height:g(160),imageRendering:'pixelated'},panel);cv.width=cv.height=80;const ctx=cv.getContext('2d');
 ctx.fillStyle='#d9c79a';ctx.fillRect(0,0,80,80);
 if(tx===undefined){label(panel,10,190,'This map is blank.');return;}
 const key=tx+','+tz;let img=OCEAN.mapCache.get(key);
 if(!img){img=ctx.createImageData(80,80);for(let y=0;y<80;y++)for(let x=0;x<80;x++){const wx=tx+(x-40)*2,wz=tz+(y-40)*2,h=gen.heightAt(wx,wz),o=(y*80+x)*4,n=((wx*7+wz*13)&3)*4;
   const c=h<SEA-6?[96,130,160]:h<SEA?[122,156,178]:h<=SEA+2?[222,206,150]:h>SEA+30?[150,140,120]:[150,170,104];img.data[o]=c[0]-n;img.data[o+1]=c[1]-n;img.data[o+2]=c[2]-n;img.data[o+3]=255;}OCEAN.mapCache.set(key,img);}
 ctx.putImageData(img,0,0);ctx.strokeStyle='#a01810';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(36,36);ctx.lineTo(44,44);ctx.moveTo(44,36);ctx.lineTo(36,44);ctx.stroke();
 const px=40+(player.pos.x-tx)/2,pz=40+(player.pos.z-tz)/2;if(px>=0&&px<80&&pz>=0&&pz<80){ctx.fillStyle='#fff';ctx.fillRect(px-1,pz-1,3,3);ctx.fillStyle='#202020';ctx.fillRect(px,pz,1,1);}
 for(let i=0;i<80;i+=2){ctx.fillStyle='rgba(120,90,50,.35)';ctx.fillRect(i,0,1,1);ctx.fillRect(0,i,1,1);ctx.fillRect(79,i,1,1);ctx.fillRect(i,79,1,1);}
 const t=label(panel,184,30,'');t.style.whiteSpace='normal';t.style.width=g(100);t.style.fontSize=g(9);t.style.lineHeight='1.35';
 const d=Math.round(Math.hypot(tx-player.pos.x,tz-player.pos.z));t.textContent='The X marks a chest buried under the beach sand. '+(px>=0&&px<80&&pz>=0&&pz<80?'You are the white dot.':'You are '+d+' blocks away; hold the map to follow its needle.');
}
{const _bg=buildGui;buildGui=function(){if(guiOpen!=='treasure')return _bg();const host=$('gui');host.innerHTML='';guiSlots=[];const wrap=el('div',null,{position:'relative'},host);
 const panel=el('div','panel',{width:g(296),height:g(196)},wrap);buildTreasureGui(panel);renderGui();};}
/* ---- loot: shipwrecks and buried treasure ---- */
{const _cl=chestLoot;chestLoot=function(x,y,z){
 const st=gen?.structureAt?.(x,y,z);if(st!=='shipwreck'&&st!=='buried_treasure')return st==='temple'?null:_cl(x,y,z);
 const R=mulberry32(world.seed^Math.imul(x,0x2c1b3c6d)^Math.imul(z,0x297a2d39)^Math.imul(y,0x1b56c4e9)^0x0cea),out=new Array(27).fill(null);
 const put=(id,lo,hi)=>{if(!id)return;const n=lo+((R()*(hi-lo+1))|0);if(n<=0)return;let s=(R()*27)|0;for(let k=0;k<27&&out[s];k++)s=(s+7)%27;const stk=makeStack(id,Math.min(maxStack(id),n));const max=ITEMS[id]?.durability;if(max)stk.d=Math.max(1,Math.round(max*(.3+R()*.7)));out[s]=stk;return stk;};
 if(st==='buried_treasure'){put(B.diamond,1,2);put(B.gold_ingot,3,7);put(B.iron_ingot,4,9);put(B.emerald,2,6);put(B.prismarine_crystals,2,5);if(R()<.35)put(B.tidecaller,1,1);if(R()<.4)put(B.golden_apple,1,1);put(B.cooked_fish,2,5);awardAdvancement('Buried Treasure',B.treasure_map);return out;}
 const w=gen.wreckAt?.(x,z),stern=w&&(w.axis?(x===w.x&&z===w.z+7*w.dir):(z===w.z&&x===w.x+7*w.dir));
 if(stern){const m=put(B.treasure_map,1,1);if(m&&w.t)m.en={tx:w.t.x,tz:w.t.z};put(B.paper,2,6);put(B.emerald,1,3);put(B.iron_nugget,3,9);put(B.gold_nugget,2,7);put(B.compass,0,1);if(R()<.3)put(B.diamond,1,1);}
 else{put(B.bread,1,4);put(B.carrot,2,6);put(B.potato,2,6);put(B.coal,2,8);put(B.wheat,3,9);put(B.rotten_flesh,0,5);put(B.leather,0,3);put(B.dried_kelp,3,10);put(B.tnt,0,1);}
 return out;};}
/* ---- mobs: physics for swimmers ---- */
{const _mp=mobPhysics;mobPhysics=function(e,dt){const d=MOB_DEFS[e.kind];
 const wet=d&&(d.aquatic||d.swimmer)&&waterAt(e.pos.x,e.pos.y+d.h*mobScale(e)*.5,e.pos.z);
 if(!wet){if(d?.aquatic&&!e.dead){e.dryT=(e.dryT||0)+dt;if(e.onGround&&Math.random()<dt*2.5){e.vel.y=4;if(!e.seek)e.yaw+=(Math.random()-.5)*3;}if(e.dryT>(d.breathes?90:20)&&net.role!=='client'){e.dryT=0;hurtMob(e,1);}}return _mp(e,dt);}
 e.dryT=0;const p=e.pos,v=e.vel,s=mobScale(e),w=d.w*s,h=d.h*s;if(world.getBlock(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))<0)return;
 v.y+=((e.wantVy??0)-v.y)*Math.min(1,dt*4);
 if(!d.aquatic&&!e.swimChase){v.y=Math.max(v.y-6*dt,-1.5);}   // drowned without prey sink and walk the sea floor
 if(d.aquatic&&!waterAt(p.x+v.x*.3,p.y+h*.5+v.y*.3,p.z+v.z*.3)){const out=!waterAt(p.x,p.y+h+.15,p.z);if(out&&v.y>0)v.y=-.5;if(!waterAt(p.x+v.x*.3,p.y+h*.5,p.z+v.z*.3)){v.x*=-.3;v.z*=-.3;e.yaw+=Math.PI*(.6+Math.random()*.8);e.aiT=.3;}}
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))*dt/.4)),sd=dt/steps;e.onGround=false;
 for(let n=0;n<steps;n++){const dy=v.y*sd,my=moveAxis(p,1,dy,w,h);if(my!==dy){if(dy<0)e.onGround=true;v.y=0;}const dx=v.x*sd,dz=v.z*sd,mx=moveAxis(p,0,dx,w,h),mz=moveAxis(p,2,dz,w,h);
  if(mx!==dx||mz!==dz){if(!d.aquatic&&e.onGround){const sy=p.y,up=moveAxis(p,1,1.02,w,h);moveAxis(p,0,dx-mx,w,h);moveAxis(p,2,dz-mz,w,h);moveAxis(p,1,-up,w,h);if(Math.abs(p.y-sy)<.01)e.yaw+=1.2;}else{e.yaw+=1.3+Math.random();v.y+=.5;}}}
};}
{const _us=unsafeStep;unsafeStep=function(e){const d=MOB_DEFS[e.kind];if(d?.aquatic||d?.swimmer&&waterAt(e.pos.x,e.pos.y+.5,e.pos.z))return false;return _us(e);};}
/* ---- passive ocean life ---- */
function playerSwimPos(){return player.inWater&&['playing','inventory','chat'].includes(gameState)&&player.mode!=='spectator'?player.pos:null;}
// Beached: a water mob on land used to keep its full swim AI (a fed dolphin even "led" you
// straight over land), so it ran far inland. Now it flops toward the nearest water within 8
// blocks and, with none in reach, gives up and despawns after a while.
function nearestWater(x,y,z,r=8){for(let d=1;d<=r;d++)for(let k=0;k<16;k++){const a=k/16*6.283,wx=x+Math.sin(a)*d,wz=z+Math.cos(a)*d;for(const dy of [0,-1,1,-2])if(waterAt(wx,y+dy,wz))return {x:Math.floor(wx)+.5,z:Math.floor(wz)+.5};}return null;}
function beachedAI(e,dt){
 const p=e.pos;if((e.seekT=(e.seekT||0)-dt)<=0){e.seekT=1;e.seek=nearestWater(p.x,p.y+.3,p.z);}
 e.lead=null;e.wantVy=0;e.pitch=lerp(e.pitch||0,0,Math.min(1,dt*4));
 if(!e.seek){e.lostT=(e.lostT||0)+dt;if(e.lostT>30&&net.role!=='client'&&!e.dead){removeMob(e);return 0;}return 0;}
 e.lostT=0;e.yaw=Math.atan2(e.seek.x-p.x,e.seek.z-p.z);return e.onGround?0:1.6;   // drifts toward water while airborne from a flop
}
function aquaticAI(e,dt){
 const d=MOB_DEFS[e.kind],p=e.pos;e.aiT-=dt;let speed=d.speed*(e.moving?1:.35);
 if(!waterAt(p.x,p.y+d.h*mobScale(e)*.5,p.z)&&!waterAt(p.x,p.y-.2,p.z))return beachedAI(e,dt);
 e.lostT=0;
 const pp=playerSwimPos(),near=pp&&p.distanceToSquared(pp)<36;
 if(e.kind==='squid'){if(e.aiT<=0){e.aiT=1.5+Math.random()*2.5;e.yaw+=(Math.random()-.5)*2.5;e.wantVy=(Math.random()-.5)*1.2;e.moving=Math.random()<.7;}
  e.pulse=(e.pulse||0)+dt*2.4;speed*=.4+Math.max(0,Math.sin(e.pulse))*1.4;if(e.panic>0){speed=d.speed*3;if(pp)e.yaw=Math.atan2(p.x-pp.x,p.z-pp.z);}}
 else if(d.school){
  if(e.aiT<=0){e.aiT=1+Math.random()*2;e.moving=true;e.wantVy=(Math.random()-.5)*.8;let sx=0,sz=0,cx=0,cz=0,n=0;
   for(const o of entities)if(o!==e&&o.kind===e.kind&&!o.dead&&o.pos.distanceToSquared(p)<36){sx+=Math.sin(o.yaw);sz+=Math.cos(o.yaw);cx+=o.pos.x;cz+=o.pos.z;n++;}
   if(n){const ay=Math.atan2(sx,sz),ty=Math.atan2(cx/n-p.x,cz/n-p.z);e.yaw=Math.atan2(Math.sin(ay)*.6+Math.sin(ty)*.4,Math.cos(ay)*.6+Math.cos(ty)*.4)+(Math.random()-.5)*.6;}else e.yaw+=(Math.random()-.5)*2;}
  if(near||e.panic>0){speed=d.speed*2.4;if(pp)e.yaw=Math.atan2(p.x-pp.x,p.z-pp.z);}}
 else if(e.kind==='dolphin'){
  e.air=(e.air??60)-dt;const surface=!waterAt(p.x,p.y+1.2,p.z);if(surface)e.air=60;
  if(e.lead&&(e.lead.t-=dt)>0&&!waterAt(p.x+Math.sin(Math.atan2(e.lead.x-p.x,e.lead.z-p.z))*2,p.y+.3,p.z+Math.cos(Math.atan2(e.lead.x-p.x,e.lead.z-p.z))*2))e.lead.t=Math.min(e.lead.t,.5);
  if(e.lead&&e.lead.t>0){e.yaw=Math.atan2(e.lead.x-p.x,e.lead.z-p.z);e.wantVy=clamp((e.lead.y-p.y)*.5,-2,2);speed=pp&&p.distanceToSquared(pp)>196?0.6:d.speed*.8;if(Math.hypot(e.lead.x-p.x,e.lead.z-p.z)<4)e.lead=null;}
  else if(e.air<12){e.wantVy=3;speed=d.speed*.6;}
  else if(pp&&p.distanceToSquared(pp)<144){const a=Math.atan2(pp.x-p.x,pp.z-p.z)+Math.PI/2.4;e.yaw=a;e.wantVy=clamp((pp.y-p.y)*.8,-2,2);speed=d.speed;if(player.swimming&&p.distanceToSquared(pp)<49){player.effects=player.effects||{};player.effects.dolphins_grace=Math.max(player.effects.dolphins_grace||0,5);}}
  else{if(e.aiT<=0){e.aiT=2+Math.random()*3;e.yaw+=(Math.random()-.5)*2;e.wantVy=(Math.random()-.5)*1.5;e.moving=true;}}
  if(surface&&e.wantVy>0)e.wantVy=-.3;}
 if(p.y>SEA-.6&&(e.wantVy||0)>0&&e.kind!=='dolphin')e.wantVy=-.5;
 e.pitch=lerp(e.pitch||0,Math.atan2(e.vel.y,Math.max(.3,speed)),Math.min(1,dt*4));
 return speed;
}
{const _pg=petAndGuardianAI;petAndGuardianAI=function(e,dt,speed){if(MOB_DEFS[e.kind]?.aquatic)return aquaticAI(e,dt);return _pg(e,dt,speed);};}
/* ---- hostile: the drowned, Deepwatchers and the Elder ---- */
function oceanBeam(e,T,k){
 let b=OCEAN.beams.get(e);if(!b){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(6),3));
  b=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x8040ff,transparent:true,opacity:.9,depthWrite:false}));b.frustumCulled=false;scene.add(b);OCEAN.beams.set(e,b);}
 const p=e.model?.g?.position||e.pos,d=MOB_DEFS[e.kind],a=b.geometry.attributes.position,tp=T.pos;
 a.setXYZ(0,p.x,p.y+d.h*mobScale(e)*.55,p.z);a.setXYZ(1,tp.x,tp.y+1.2,tp.z);a.needsUpdate=true;b.material.color.setRGB(.5+.5*k,.25+.75*k*k,1-.8*k);b.material.opacity=.4+.6*k;b.visible=true;
}
function dropBeam(e){const b=OCEAN.beams.get(e);if(b){scene.remove(b);b.geometry.dispose();OCEAN.beams.delete(e);}}
function throwSpear(x,y,z,tx,ty,tz,owner,slot=null,stack=null,speed=22){
 const dx=tx-x,dy=ty-y,dz=tz-z,l=Math.hypot(dx,dy,dz)||1,mesh=new THREE.Mesh(heldMeshFor(B.tidecaller).mesh.geometry,heldMaterial());mesh.scale.setScalar(.8);scene.add(mesh);
 const s={pos:new THREE.Vector3(x,y,z),vel:new THREE.Vector3(dx/l*speed,dy/l*speed+1.5,dz/l*speed),owner,slot,stack,age:0,returning:false,mesh,hit:new Set()};OCEAN.spears.push(s);sfx.shoot?.();return s;}
const OCEAN_AI={
 drowned(e,dt,T,dist2,_th,dist){const d=MOB_DEFS.drowned,p=e.pos,inW=waterAt(p.x,p.y+.9,p.z),tw=T.pos===player.pos?player.inWater:waterAt(T.pos.x,T.pos.y+.5,T.pos.z);
  const seen=sight(e,T,d,24);e.swimChase=false;
  if(e.trident&&seen&&dist2>16&&dist2<256&&e.attackT<=0&&T.active!==false){e.attackT=3.2;throwSpear(p.x,p.y+1.5,p.z,T.pos.x,T.pos.y+1,T.pos.z,'drowned');}
  if(inW&&(tw||seen&&dist2<64)&&T.active!==false&&T.mode!=='creative'){e.swimChase=true;const pp=T.pos;e.yaw=Math.atan2(pp.x-p.x,pp.z-p.z);const h=Math.hypot(pp.x-p.x,pp.z-p.z);
   e.wantVy=clamp((pp.y+.3-p.y)*1.2,-2.5,2.5);const sp=h<1.2?0:d.speed*1.25;e.vel.x=Math.sin(e.yaw)*sp;e.vel.z=Math.cos(e.yaw)*sp;melee(e,T,dist2,3,1.9);applyKnock(e,dt);return;}
  if(inW){e.wantVy=-1;wander(e,dt,d.speed*.4);applyKnock(e,dt);return;}
  _th(e,dt,dist);},
 deepwatcher(e,dt,T,dist2){const d=MOB_DEFS[e.kind],p=e.pos,elder=!!d.elder,seen=sight(e,T,d,elder?20:16)&&T.active!==false&&T.mode!=='creative';
  if(!e.home)e.home=[p.x,p.y,p.z];e.aiT-=dt;
  if(seen&&e.attackT<=0){e.beamT=(e.beamT||0)+dt;e.yaw=Math.atan2(T.pos.x-p.x,T.pos.z-p.z);e.vel.x*=.6;e.vel.z*=.6;e.wantVy=clamp((T.pos.y+.5-p.y)*.4,-.6,.6);const k=Math.min(1,e.beamT/2.2);oceanBeam(e,T,k);
   if(e.beamT>=2.2){e.beamT=0;e.attackT=elder?2.4:1.8;T.hurt(elder?8:6,'deepwatcher',p);sfx.mob(e.kind,false,p);}}
  else{e.beamT=0;dropBeam(e);if(e.aiT<=0){e.aiT=1.5+Math.random()*2.5;const hx=e.home[0]-p.x,hz=e.home[2]-p.z,far=hx*hx+hz*hz>196;e.yaw=far?Math.atan2(hx,hz):e.yaw+(Math.random()-.5)*2.4;e.wantVy=far?clamp((e.home[1]-p.y)*.3,-1,1):(Math.random()-.5);e.moving=Math.random()<.75;}
   const sp=e.moving?d.speed:.2;e.vel.x=Math.sin(e.yaw)*sp;e.vel.z=Math.cos(e.yaw)*sp;}
  if(elder&&T.pos===player.pos&&p.distanceToSquared(player.pos)<40*40&&player.mode==='survival'&&(OCEAN.elderT-=dt)<=0){OCEAN.elderT=30;player.effects=player.effects||{};if(!(player.effects.pressure>0))toast('The Elder Deepwatcher’s gaze presses on you: mining is slow');player.effects.pressure=60;}
  e.pitch=lerp(e.pitch||0,Math.atan2(e.vel.y,1.5),Math.min(1,dt*3));applyKnock(e,dt);},
};
OCEAN_AI.elder_deepwatcher=OCEAN_AI.deepwatcher;
{const _th=tickHostile;tickHostile=function(e,dt,dist){const ai=OCEAN_AI[e.kind];if(!ai)return _th(e,dt,dist);
 const T=hostileTarget(e.pos);e.attackT=Math.max(0,(e.attackT||0)-dt);if(e.kind!=='drowned')tickDaylightBurn(e,MOB_DEFS[e.kind],dt);else if(waterAt(e.pos.x,e.pos.y+.9,e.pos.z))e.onFire=0;/* on land tickHostile burns the drowned, once */ai(e,dt,T,e.pos.distanceToSquared(T.pos),_th,dist);};}
{const _rm=removeMob;removeMob=function(e){dropBeam(e);return _rm(e);};}
// spines: hitting a Deepwatcher up close sometimes pricks you back; the Elder's 'Pressure' slows mining
{const _hm=hurtMob;hurtMob=function(e,amount){const r=_hm.apply(this,arguments);
 if(r&&e&&(e.kind==='deepwatcher'||e.kind==='elder_deepwatcher')&&!(e.beamT>0)&&e.pos.distanceToSquared(player.pos)<9&&Math.random()<.35)mobDamage(2,'deepwatcher',e.pos);
 if(r&&e?.dead&&e.kind==='elder_deepwatcher'){awardAdvancement('Into the Deep',B.prismarine_bricks);const A=world.ocean||(world.ocean={});const t=gen.templeAt?.(e.pos.x,e.pos.z);if(t)(A.elders||(A.elders={}))[t.x+','+t.z]=1;if(player.effects)delete player.effects.pressure;}
 if(r&&e?.dead&&e.kind==='drowned'){if(e.trident&&Math.random()<.25){const s=makeStack(B.tidecaller,1);s.d=Math.round(250*(.2+Math.random()*.6));spawnItem(B.tidecaller,1,e.pos.x,e.pos.y+.5,e.pos.z,true,s);}else if(Math.random()<.11)spawnItem(B.copper_ingot,1,e.pos.x,e.pos.y+.5,e.pos.z,true);}
 return r;};}
{const _bt=breakTime;breakTime=function(id){const t=_bt(id);return player.effects?.pressure>0?t*4:t;};}
// a drowned sometimes carries a Tidecaller (shown in its hand)
{const _sm=spawnMob;spawnMob=function(kind,x,y,z,options={}){const e=_sm(kind,x,y,z,options);
 if(e&&kind==='drowned'){if(options.trident===undefined)e.trident=Math.random()<.15;if(e.trident&&e.model?.nodes?.armR){const h=new THREE.Group();h.position.set(0,-10/16,1/16);e.model.nodes.armR.add(h);const m=new THREE.Mesh(heldMeshFor(B.tidecaller).mesh.geometry,heldMaterial());m.scale.setScalar(.6);m.rotation.set(0,Math.PI/2,-Math.PI*.75);h.add(m);}}
 return e;};}
{const _mr=mobRecord;mobRecord=function(e){const r=_mr(e);if(e.trident)r.trident=true;return r;};}
/* ---- the Tidecaller: hold right-click to wind up, release to throw; it flies back to you ---- */
const TIDE={draw:0};
function tideRelease(){const st=inv.held();if(st?.id!==B.tidecaller||TIDE.draw<.35||gameState!=='playing'){TIDE.draw=0;return;}
 const dir=new THREE.Vector3();camera.getWorldDirection(dir);const o=camera.position,sp=player.inWater?30:24;
 const slot=inv.sel;throwSpear(o.x+dir.x*.6,o.y+dir.y*.6-.1,o.z+dir.z*.6,o.x+dir.x*20,o.y+dir.y*20,o.z+dir.z*20,'player',slot,st,sp*Math.min(1,TIDE.draw/.8));
 inv.slots[slot]=null;onInventoryChange();TIDE.draw=0;awardAdvancement('Tidecaller',B.tidecaller);}
{const _rb=releaseBow;releaseBow=function(){if(inv.heldId()===B.tidecaller){tideRelease();return;}return _rb();};}
function tickSpears(dt){
 for(let i=OCEAN.spears.length-1;i>=0;i--){const s=OCEAN.spears[i];s.age+=dt;const wet=waterAt(s.pos.x,s.pos.y,s.pos.z);
  if(s.returning&&s.owner==='player'){const tgt=new THREE.Vector3(player.pos.x,player.pos.y+1.2,player.pos.z),d=tgt.clone().sub(s.pos),l=d.length();
   if(l<1.2||s.age>12){const st=s.stack;if(st){if(!inv.slots[s.slot])inv.slots[s.slot]=st;else{const left=inv.add(st.id,1,st);if(left)spawnItem(st.id,1,player.pos.x,player.pos.y+1,player.pos.z,false,st);}onInventoryChange();sfx.pop?.();}scene.remove(s.mesh);OCEAN.spears.splice(i,1);continue;}
   s.vel.copy(d.multiplyScalar(Math.min(40,12+s.age*14)/l));}
  else{s.vel.y-=(wet?4:14)*dt;if(wet)s.vel.multiplyScalar(Math.exp(-dt*.6));}
  const step=s.vel.clone().multiplyScalar(dt),next=s.pos.clone().add(step);
  if(!s.returning){
   const id=world.getBlock(Math.floor(next.x),Math.floor(next.y),Math.floor(next.z));
   if(id>0&&BLOCKS[id].solid||s.age>1.4){if(s.owner==='player')s.returning=true;else{scene.remove(s.mesh);OCEAN.spears.splice(i,1);continue;}}
   if(s.owner==='player'){for(const e of entities){if(e.dead||s.hit.has(e))continue;const d=MOB_DEFS[e.kind],sc=mobScale(e);if(Math.abs(e.pos.x-next.x)<d.w*sc+.3&&Math.abs(e.pos.z-next.z)<d.w*sc+.3&&next.y>e.pos.y-.2&&next.y<e.pos.y+d.h*sc+.2){s.hit.add(e);
     if(net.role==='client'&&e.netId)gunHitMob?.(e,8);else hurtMob(e,8+(s.stack?.en?.sharpness||0));if(s.stack){s.stack.d=(s.stack.d??250)-1;}s.returning=true;break;}}}
   else if(Math.abs(player.pos.x-next.x)<.5&&Math.abs(player.pos.z-next.z)<.5&&next.y>player.pos.y&&next.y<player.pos.y+1.9){mobDamage(6,'drowned',{x:s.pos.x,z:s.pos.z});scene.remove(s.mesh);OCEAN.spears.splice(i,1);continue;}}
  s.pos.copy(next);s.mesh.position.copy(s.pos);const v=s.vel;s.mesh.rotation.set(0,Math.atan2(v.x,v.z)-Math.PI/2,Math.atan2(v.y,Math.hypot(v.x,v.z))-Math.PI/4);
 }
}
/* ---- spawning: ocean life around you, drowned in the dark, Deepwatchers in temples ---- */
const AQUA_CAP=10;
function oceanSpawns(dt){
 if(net.role==='client'||(world.dimension||'overworld')!=='overworld')return;OCEAN.spawnT-=dt;if(OCEAN.spawnT>0)return;OCEAN.spawnT=1.5;
 const pp=netSpawnCenter?.()||player.pos;let aq=0,hostile=0,keepers=0;for(const e of entities){const d=MOB_DEFS[e.kind];if(d.aquatic&&!d.hostile)aq++;if(d.hostile)hostile++;if(e.kind==='deepwatcher'||e.kind==='elder_deepwatcher')keepers++;}
 // temples keep their guards
 const t=gen.templeAt?.(pp.x,pp.z);if(t&&Math.hypot(pp.x-t.x,pp.z-t.z)<48&&CONFIG.difficulty!=='peaceful'){
  const A=world.ocean||(world.ocean={}),k=t.x+','+t.z;
  if(!A.elders?.[k]&&!entities.some(e=>e.kind==='elder_deepwatcher'))spawnMob('elder_deepwatcher',t.x+.5,t.y+8,t.z+.5,{persistent:true,home:[t.x+.5,t.y+8,t.z+.5]});
  if(keepers<5&&entities.length<ENTITY_LIMIT){const a=Math.random()*6.283,r=6+Math.random()*12,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r,y=t.y+2+Math.random()*12;if(waterAt(x,y,z))spawnMob('deepwatcher',x,y,z,{home:[t.x+.5,t.y+6,t.z+.5]});}}
 if(sunIsUp())for(const e of entities.slice())if(e.kind==='drowned'&&!e.dead&&!e.persistent&&e.pos.distanceToSquared(pp)>24*24&&Math.random()<.2)removeMob(e);
 if(entities.length>=ENTITY_LIMIT)return;
 for(let attempt=0;attempt<4;attempt++){const a=Math.random()*6.283,r=14+Math.random()*26,x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r),c=world.get(x>>4,z>>4);if(!c?.meshed)continue;
  let y=SEA;while(y>2&&isWater(world.getBlock(x,y,z)))y--;const depth=SEA-y;if(depth<3)continue;const b=gen.biomeAt(x,z);if(b!==5&&b!==6&&b!==7)continue;const wy=y+1+Math.random()*(depth-1.5);
  if(Math.random()<.3&&hostile<netHostileCap()&&CONFIG.difficulty!=='peaceful'&&isNightTime()){spawnMob('drowned',x+.5,y+1,z+.5);return;}
  if(aq>=AQUA_CAP)return;const warm=gen.biomeAt&&b!==7&&reefWarm(x,z),roll=Math.random();
  if(roll<.42){const kind=warm?'reef_fish':'fish',n=3+((Math.random()*4)|0);for(let i=0;i<n&&entities.length<ENTITY_LIMIT;i++){const fx=x+.5+(Math.random()-.5)*2,fz=z+.5+(Math.random()-.5)*2;if(waterAt(fx,wy,fz))spawnMob(kind,fx,wy,fz,{yaw:a});}return;}
  if(roll<.78){spawnMob('squid',x+.5,wy,z+.5);return;}
  if(b!==7&&depth>5){const n=1+((Math.random()*3)|0);for(let i=0;i<n;i++){const dy=Math.max(y+1.5,SEA-2.5);if(waterAt(x+.5+i,dy,z+.5)&&waterAt(x+.5+i,dy+.6,z+.5))spawnMob('dolphin',x+.5+i,dy,z+.5);}return;}}
}
function reefWarm(x,z){let y=SEA;while(y>2&&isWater(world.getBlock(x,y,z)))y--;for(let dx=-3;dx<=3;dx+=3)for(let dz=-3;dz<=3;dz+=3){const id=world.getBlock(x+dx,y+1,z+dz);if(BLOCKS[id]?.coral)return true;}return false;}
// ocean life far from everyone simply goes (no archive), so the sea doesn't fill the save
{const _te=tickEntities;tickEntities=function(dt){
 if(net.role!=='client')for(let i=entities.length-1;i>=0;i--){const e=entities[i],d=MOB_DEFS[e.kind];if(d?.aquatic&&!d.hostile&&!e.persistent&&netNearestDist2(e.pos)>72*72)removeMob(e);}
 // hostile water mobs get the same beached rule as passive ones (which handle it in aquaticAI): 30 s on land with no water in reach and they go
 if(net.role!=='client'&&entityClock.tick%10===0)for(let i=entities.length-1;i>=0;i--){const e=entities[i],d=MOB_DEFS[e.kind];if(!d?.aquatic||!d.hostile||e.persistent||e.dead)continue;
  if(aquaSpotOk(e.pos.x,e.pos.y,e.pos.z)){e.landT=0;continue;}e.landT=(e.landT||0)+.5;if(e.landT>30&&!nearestWater(e.pos.x,e.pos.y+.3,e.pos.z))removeMob(e);}
 _te(dt);if(gameState==='loading')return;try{oceanSpawns(dt);}catch(err){if(!OCEAN.warned){OCEAN.warned=true;console.warn('ocean',err);}}};}
// draw pitch for swimmers; squid ink on hurt
{const _ue=updateEntities;updateEntities=function(dt){_ue(dt);for(const e of entities){const d=MOB_DEFS[e.kind];if(!(d?.aquatic)||e.dead||e.fling)continue;const g=e.model.g;g.rotation.order='YXZ';g.rotation.x=-(e.pitch||0);}
 if(inv.heldId()===B.tidecaller&&mouse.right&&gameState==='playing')TIDE.draw=Math.min(1,TIDE.draw+dt);else if(inv.heldId()!==B.tidecaller)TIDE.draw=0;
 try{tickSpears(dt);treasureHud();}catch(err){if(!OCEAN.warned2){OCEAN.warned2=true;console.warn('ocean',err);}}};}
{const _hm=hurtMob;hurtMob=function(e,amount){const r=_hm.apply(this,arguments);if(r&&e?.kind==='squid'){boomInit();for(let i=0;i<14;i++){const [dx,dy,dz]=_bxDir(0);boomPart({x:e.pos.x,y:e.pos.y+.5,z:e.pos.z,vx:dx*2,vy:dy*2,vz:dz*2,kind:0,heat:0,size:.4,grow:1.4,growK:1.5,life:2+Math.random(),drag:2,op:.85,tint:0});}}return r;};}
// voices
{const _mo=sfx.mob;sfx.mob=function(kind,hurt=false,pos=null){const r=OCEAN_KINDS.includes(kind)?auRig():null;if(!r)return _mo.call(sfx,kind,hurt,pos);
 const c=camera.position,dd=pos?Math.hypot(pos.x-c.x,pos.y-c.y,pos.z-c.z):0;if(dd>20)return;const b=auBus(r,pos?.x??c.x,pos?.y??c.y,pos?.z??c.z,1,6),D=b.node,t=r.ctx.currentTime;
 if(kind==='dolphin'){for(let i=0;i<3;i++)auT(r,D,t+i*.07,.06,'sine',2600+i*300,3600,.06);}
 else if(kind==='squid'||kind.includes('fish'))auN(r,D,t,.18,'lowpass',hurt?900:500,1,.12);
 else if(kind==='drowned')auN(r,D,t,.35,'bandpass',hurt?420:240,3,.16,.02,1,120);
 else{auT(r,D,t,.3,'sawtooth',hurt?300:180,hurt?120:360,.06);auT(r,D,t,.3,'sine',hurt?600:420,0,.05);}
 if(typeof subtitle==='function')subtitle(kind.replace('_',' ')+(hurt?' hurts':' sounds'),pos?.x,pos?.y,pos?.z);};}
ADV_EXTRA.push(['Sponge Worthy','sponge','Soak up water with a sponge'],['Dolphin Friend','raw_fish','Feed a dolphin a raw fish'],['Tidecaller','tidecaller','Throw a Tidecaller'],['Buried Treasure','treasure_map','Dig up the treasure a shipwreck map points to'],['Into the Deep','prismarine_bricks','Defeat an Elder Deepwatcher']);
ROADMAP.splice(4,0,{t:'The Ocean (optional)',done:'Into the Deep',tips:['Sprint in water to swim; dolphins nearby make you faster. Raw fish makes a dolphin lead you to a shipwreck.','Wreck maps point to buried treasure. Drowned may drop a Tidecaller.','Deep-ocean temples hold gold and sponges; beat the Elder Deepwatcher, its gaze slows mining.']});
function buildOceanTextures(){
 itemArt('ink_sac',(P,R)=>{blob(P,R,[30,30,40],8,9,4.5,5,12);P(6,6,[90,90,110]);P(7,6,[70,70,90]);for(let y=3;y<6;y++)P(8,y,[40,40,52]);});
 itemArt('fish_bucket',(P,R)=>{for(let y=4;y<=13;y++)for(let x=2+((y-4)/5|0);x<=13-((y-4)/5|0);x++)P(x,y,y<7?vary([60,110,200],R,14):x<5?[223,225,228]:[126,139,151]);for(const [x,y] of [[6,7],[7,7],[8,7],[9,6],[9,8],[5,6]])P(x,y,[240,140,50]);});
 itemArt('tidecaller',(P,R)=>{for(let k=0;k<12;k++){P(2+k,13-k,vary([60,150,140],R,14));P(3+k,13-k,vary([40,110,104],R,10));}for(const [x,y] of [[13,1],[14,1],[14,2],[11,1],[11,2],[13,3],[14,3],[12,1]])P(x,y,[220,226,236]);P(10,2,[190,200,214]);P(12,4,[190,200,214]);P(2,14,[200,140,60]);P(1,14,[200,140,60]);});
 itemArt('treasure_map',(P,R)=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++)P(x,y,x===2||y===2||x===13||y===13?[180,150,100]:vary([226,206,160],R,10));for(let k=0;k<6;k++){P(5+k,5+k,[170,40,30]);P(10-k,5+k,[170,40,30]);}for(let x=3;x<7;x++)P(x,11,[90,140,190]);});
 itemArt('dried_kelp',(P,R)=>{for(let y=3;y<14;y++){const x=7+Math.round(Math.sin(y*.7)*2);P(x,y,vary([60,70,40],R,12));P(x+1,y,vary([50,60,34],R,10));}});
 const EGG={squid:[[52,64,112],[90,110,160]],dolphin:[[124,144,166],[220,228,236]],fish:[[150,140,120],[214,208,190]],reef_fish:[[242,130,40],[60,90,220]],drowned:[[70,120,110],[150,230,220]],deepwatcher:[[86,150,140],[240,140,40]],elder_deepwatcher:[[196,192,176],[150,120,180]]};
 for(const k in EGG){artTile('item_egg_'+k,T=>IC.egg(T,EGG[k][0],EGG[k][1],mulberry32(hashStr(k))));const it=ITEMS[B['spawn_'+k]];if(it)it.icon='egg_'+k;}
 SMELT[B.kelp]=B.dried_kelp;SMELT[B.wet_sponge]=B.sponge;SMELT_XP[B.kelp]=.1;
 shapeless(Array(9).fill(B.dried_kelp),B.dried_kelp_block);shapeless([B.dried_kelp_block],B.dried_kelp,9);
 shapeless([B.ink_sac],B.black_dye);
 CREATIVE_TABS[1].items.push(B.kelp,B.seagrass,B.azure_coral_block,B.rose_coral_block,B.amber_coral_block,B.violet_coral_block,B.azure_coral,B.rose_coral,B.amber_coral,B.violet_coral,B.dead_coral_block,B.wet_sponge);
 CREATIVE_TABS[3].items.push(B.ink_sac,B.fish_bucket,B.tidecaller,B.treasure_map,B.dried_kelp,...OCEAN_KINDS.map(k=>B['spawn_'+k]));
}
