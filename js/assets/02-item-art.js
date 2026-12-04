"use strict";

/* =========================================================================
   15b. ITEM ART — hand-made 16x16 pixel icons replacing placeholder blobs.
        Drawn with small primitives, then given a dark outline.
   ========================================================================= */
function artTile(name,draw,outlineCol=[28,22,20]){
  return makeTile(name,(P,R,G,D)=>{
    for(let i=0;i<256;i++)P(i&15,i>>4,[0,0,0],0);
    const S=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<16&&y<16&&c)P(x,y,c);};
    const T={S,R,
      rect:(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)S(x+i,y+j,typeof c==='function'?c(i,j):c);},
      ell:(cx,cy,rx,ry,c)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)S(x,y,typeof c==='function'?c(x,y,dx,dy):c);}},
      line:(x0,y0,x1,y1,c,w=1)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))*2+1;for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n;for(let a=0;a<w;a++)S(x+a,y,typeof c==='function'?c(k/n):c);}},
      rows:(rows,pal,ox=0,oy=0)=>rows.forEach((r,y)=>{for(let x=0;x<r.length;x++)if(pal[r[x]])S(ox+x,oy+y,pal[r[x]]);}),
      shade:(c,f)=>[c[0]*f,c[1]*f,c[2]*f],
    };
    draw(T);
    if(outlineCol){ // outline transparent pixels that touch opaque ones
      const op=(x,y)=>x>=0&&y>=0&&x<16&&y<16&&D[(y*16+x)*4+3]>0&&!D._o?.[y*16+x];
      const add=[];for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(D[(y*16+x)*4+3])continue;if(op(x+1,y)||op(x-1,y)||op(x,y+1)||op(x,y-1))add.push([x,y]);}
      for(const [x,y] of add)P(x,y,outlineCol);
    }
  });
}
const IC={
  meat:(T,raw,fat,bone)=>{T.ell(8.5,8.5,6,4.6,(x,y,dx,dy)=>dx*dx+dy*dy>.62?fat:T.shade(raw,1-.18*dy+(T.R()-.5)*.12));if(bone){T.rect(1,11,3,2,bone);T.S(1,10,bone);T.S(1,13,bone);}},
  gem:(T,c,hi,lo)=>{T.rows(['....aaaa....','...abbbba...','..abbcbbba..','.abbcbbbbda.','abbbbbbbbdda','.adbbbbbdda.','..addbbdda..','...adddda...','....adda....','.....aa.....'],{a:lo,b:c,c:hi,d:T.shade(c,.75)},2,3);},
  ingot:(T,c,hi,lo)=>{for(let y=6;y<11;y++)for(let x=2+(10-y);x<15-(y-6);x++)T.S(x,y,y===6?hi:y===10?lo:x<4+(10-y)?hi:c);},
  pile:(T,cols,n=26)=>{T.ell(8,10.5,5.6,3.8,(x,y,dx,dy)=>{const c=cols[(T.R()*cols.length)|0];return dy<-.4&&dx<0?T.shade(c,1.08):dy>.5?T.shade(c,.82):c;});T.ell(8,7.5,3,2.2,()=>cols[(T.R()*cols.length)|0]);},
  ball:(T,c,hi,lo,rx=4.5,ry=4.5)=>T.ell(8,8.5,rx,ry,(x,y,dx,dy)=>dx<-.25&&dy<-.25?hi:dx+dy>.7?lo:c),
  egg:(T,c,spot,R)=>{T.ell(8,8.5,4.2,5.6,(x,y,dx,dy)=>dx<-.3&&dy<-.3?T.shade(c,1.12):dx+dy>.8?T.shade(c,.8):c);if(spot)for(let k=0;k<7;k++){const x=5+R()*7,y=4+R()*9;T.S(x,y,spot);T.S(x+1,y,spot);}},
  rod:(T,c,hi,lo)=>{for(let k=0;k<11;k++){T.S(3+k,13-k,hi);T.S(4+k,13-k,c);T.S(4+k,14-k,lo);}},
};
function buildItemArt(){
  const W=[244,244,236],GR=[150,150,150];
  artTile('item_bone',T=>{T.line(4,12,12,4,[236,232,214],2);for(const [x,y] of [[2,12],[3,14],[12,2],[14,3]])T.rect(x,y,2,2,[228,224,204]);});
  artTile('item_gunpowder',T=>IC.pile(T,[[70,70,74],[104,104,110],[54,54,58],[130,128,132]],40));
  artTile('item_arrow',T=>{T.line(3,12,12,3,[140,104,62]);T.rows(['.bbb','bbbb','.bbb','..b.'],{b:[214,214,220]},11,1);T.rows(['w.w','.ww','wwr'],{w:W,r:[200,60,60]},2,11);});
  artTile('item_rotten_flesh',T=>IC.meat(T,[120,138,72],[90,104,52],null));
  artTile('item_string',T=>{for(let k=0;k<13;k++)T.S(2+k,8+Math.round(Math.sin(k*.9)*3),[236,236,236]);});
  artTile('item_flint',T=>T.rows(['....aa....','...abba...','..abbbba..','.abbcbbba.','.abcbbbba.','abbbbbbbda','.abbbbbdd.','..abbbdd..','...addd...'],{a:[40,42,48],b:[74,78,88],c:[120,126,138],d:[54,56,62]},3,3));
  artTile('item_wheat',T=>{for(const [x,c] of [[5,[210,176,70]],[8,[224,192,84]],[11,[200,164,60]]]){T.line(x,14,x+1,5,[150,140,60]);for(let y=2;y<8;y+=2){T.S(x,y,c);T.S(x+2,y+1,c);}}T.rect(4,10,9,1,[170,120,50]);});
  artTile('item_seeds',T=>{for(const [x,y] of [[4,6],[8,4],[11,7],[6,10],[10,11],[7,8]]){T.S(x,y,[96,150,52]);T.S(x+1,y,[76,126,40]);T.S(x,y+1,[60,104,32]);}},null);
  artTile('item_leather',T=>T.rows(['.aa.....aa.','abbaaaaabba','abbbbbbbbba','.abbbbbbba.','.abbbbbbba.','.abbbbbbba.','abbbbbbbbba','abbaaaaabba','.aa.....aa.'],{a:[110,60,32],b:[160,92,52]},2,3));
  artTile('item_feather',T=>{T.line(3,13,12,3,[230,230,224]);for(let k=0;k<8;k++){T.S(5+k,12-k-1,[250,250,246]);T.S(6+k,13-k-1,[210,210,204]);}T.S(3,13,[160,150,140]);});
  artTile('item_raw_pork',T=>IC.meat(T,[238,150,150],[250,210,200],null));
  artTile('item_cooked_pork',T=>IC.meat(T,[186,110,62],[226,176,120],null));
  artTile('item_raw_beef',T=>IC.meat(T,[186,52,44],[236,200,180],null));
  artTile('item_cooked_beef',T=>IC.meat(T,[120,70,40],[170,120,80],null));
  artTile('item_raw_mutton',T=>IC.meat(T,[208,82,76],[240,220,206],null));
  artTile('item_cooked_mutton',T=>IC.meat(T,[150,88,52],[200,150,104],null));
  artTile('item_raw_chicken',T=>{T.ell(9,7,5,4.5,(x,y,dx,dy)=>T.shade([236,184,160],1-.15*dy));T.rect(3,10,4,2,[240,232,214]);T.rect(2,12,2,2,[240,232,214]);});
  artTile('item_cooked_chicken',T=>{T.ell(9,7,5,4.5,(x,y,dx,dy)=>T.shade([200,132,64],1-.15*dy));T.rect(3,10,4,2,[240,232,214]);T.rect(2,12,2,2,[240,232,214]);});
  artTile('item_raw_fish',T=>{T.ell(8,8,5.5,3,(x,y,dx,dy)=>dy<-.2?[120,170,170]:[90,140,150]);T.rows(['a..','aa.','aaa','aa.','a..'],{a:[80,120,130]},12,6);T.S(4,7,[20,20,20]);});
  artTile('item_cooked_fish',T=>{T.ell(8,8,5.5,3,(x,y,dx,dy)=>dy<-.2?[200,150,90]:[170,116,64]);T.rows(['a..','aa.','aaa','aa.','a..'],{a:[150,100,56]},12,6);T.S(4,7,[40,30,20]);});
  artTile('item_carrot',T=>{T.line(3,13,10,6,(k)=>[236,140-k*20,30],3);T.rows(['.g.g','gggg','.gg.'],{g:[80,160,50]},10,2);});
  artTile('item_potato',T=>{T.ell(8,8.5,5,4,(x,y,dx,dy)=>dx<-.3&&dy<-.3?[224,190,120]:[196,158,94]);T.S(6,7,[150,116,64]);T.S(10,9,[150,116,64]);T.S(8,11,[150,116,64]);});
  artTile('item_baked_potato',T=>{T.ell(8,8.5,5,4,(x,y,dx,dy)=>dx<-.3&&dy<-.3?[230,186,90]:[176,124,58]);T.rect(6,6,4,2,[250,220,140]);});
  artTile('item_bone_meal',T=>IC.pile(T,[[240,240,230],[220,220,206],[250,250,244]],34));
  artTile('item_paper',T=>{T.rect(3,2,10,12,(i,j)=>i===9||j===11?[200,196,180]:[244,240,226]);for(let y=4;y<12;y+=2)T.rect(5,y,6,1,[180,176,160]);});
  artTile('item_raw_copper',T=>T.rows(['...aaa..','..abbba.','.abcbbba','abbbbdba','abdbbbba','.abbbbda','..abbba.','...aaa..'],{a:[120,70,44],b:[190,116,74],c:[236,170,120],d:[100,150,110]},4,4));
  artTile('item_copper_ingot',T=>IC.ingot(T,[214,132,86],[250,184,140],[150,82,50]));
  artTile('item_lapis',T=>IC.gem(T,[44,82,190],[110,150,240],[22,40,100]));
  artTile('item_emerald',T=>IC.gem(T,[54,200,110],[150,250,190],[20,100,56]));
  artTile('item_nether_quartz',T=>IC.gem(T,[232,226,214],[255,255,250],[150,140,126]));
  artTile('item_sugar',T=>IC.pile(T,[[250,250,250],[230,230,236],[214,214,224]],34));
  artTile('item_blaze_powder',T=>IC.pile(T,[[255,200,60],[250,150,30],[255,236,140],[220,110,20]],40));
  artTile('item_glowstone_dust',T=>IC.pile(T,[[255,220,120],[240,180,80],[255,248,190],[200,140,60]],40));
  artTile('item_brick',T=>{T.rows(['....aaaaaaaa','...abbbbbbbba','..abbbbbbbbca','.abbbbbbbbcca','abbbbbbbbccca','addddddddcca.','adddddddcca..','addddddddca..','.aaaaaaaaa...'],{a:[90,40,30],b:[190,92,70],c:[150,66,50],d:[166,76,58]},2,4);});
  artTile('item_blaze_rod',T=>IC.rod(T,[240,170,40],[255,236,120],[200,110,20]));
  artTile('item_magma_cream',T=>{IC.ball(T,[230,110,30],[255,190,80],[150,50,20],4,4);T.S(7,7,[255,240,140]);T.S(9,10,[255,240,140]);});
  artTile('item_slime_ball',T=>{IC.ball(T,[110,190,90],[180,240,150],[60,130,50],4,4);T.S(7,8,[70,140,60]);});
  artTile('item_nether_wart',T=>{T.line(8,14,8,8,[110,30,30]);for(const [x,y] of [[5,5],[10,4],[8,8],[4,9],[11,9]])T.ell(x+.5,y+.5,1.8,1.8,[170,40,44]);});
  artTile('item_golden_apple',T=>{T.ell(7.8,9.2,5,4.6,(x,y,dx,dy)=>dx<-.3&&dy<-.3?[255,250,180]:dx+dy>.6?[200,150,30]:[244,204,60]);T.line(8,2,8,4,[110,80,40]);T.rows(['gg','.g'],{g:[90,170,50]},9,2);});
  artTile('item_book',T=>{T.rect(3,3,10,11,(i,j)=>i<1?[90,40,24]:[140,64,40]);T.rect(12,4,2,9,[236,230,210]);T.rect(5,5,5,2,[200,170,90]);});
  artTile('item_saddle',T=>T.rows(['..aaaaaaaa..','.abbbbbbbba.','abbbbbbbbbba','abbccccccbba','.abbbbbbbba.','..a.dd.da...','....d..d....','....e..e....'],{a:[70,36,20],b:[140,78,40],c:[176,108,60],d:[90,90,96],e:[180,180,190]},2,4));
  artTile('item_dispenser_mechanism',T=>{T.rect(3,3,10,10,(i,j)=>(i+j*3)%5===0?[100,100,100]:[136,136,136]);T.rect(6,6,4,4,[30,30,30]);T.line(6,9,9,6,[160,110,60]);});
  artTile('item_repair_kit',T=>{T.rect(2,6,12,8,(i,j)=>j===0?[200,60,50]:[170,40,36]);T.rect(6,4,4,2,[90,90,96]);T.rect(7,9,2,3,[220,220,226]);T.rect(6,10,4,1,[220,220,226]);});
  artTile('item_map',T=>{T.rect(2,2,12,12,(i,j)=>i===0||j===0||i===11||j===11?[200,180,130]:[226,214,170]);T.ell(7,7,3.5,3,[110,170,80]);T.ell(10,10,2,1.5,[80,130,200]);T.S(8,7,[200,40,40]);});
  artTile('item_compass',T=>{T.ell(8,8,6,6,(x,y,dx,dy)=>dx*dx+dy*dy>.62?[120,120,128]:[226,226,214]);T.line(8,8,10,4,[210,40,40]);T.line(8,8,6,12,[60,60,70]);T.S(8,8,[40,40,40]);});
  artTile('item_flint_and_steel',T=>{T.rows(['..aaaa','.a...a','a.....','a.....','.a....','..aa..'],{a:[190,190,200]},2,3);T.rows(['.bb.','bccb','bccb','.bb.'],{b:[40,42,48],c:[90,96,106]},9,9);});
  artTile('item_egg',T=>IC.egg(T,[234,222,190],null,T.R));
  artTile('item_shears',T=>{T.line(3,3,11,11,[210,214,220],2);T.line(11,3,3,11,[180,186,194],2);T.ell(3.5,12.5,2,2,[180,60,50]);T.ell(12.5,12.5,2,2,[180,60,50]);});
  artTile('item_fishing_rod',T=>{for(let k=0;k<12;k++)T.S(2+k,14-k,[130,92,52]);T.line(13,2,13,11,[220,220,220]);T.S(13,12,[90,90,96]);T.S(12,12,[90,90,96]);});
  artTile('item_milk_bucket',T=>{for(let y=4;y<=13;y++)for(let x=2+((y-4)/5|0);x<=13-((y-4)/5|0);x++)T.S(x,y,y<7?[250,250,246]:x<5?[223,225,228]:[126,139,151]);});
  artTile('item_shield',T=>{T.rows(['aaaaaaaaaa','abbbbbbbba','abbbccbbba','abbcccdbba','abbbccbbba','abbbbbbbba','abbbbbbbba','.abbbbbba.','..abbbba..','...abba...','....aa....'],{a:[150,150,160],b:[150,104,58],c:[200,200,206],d:[120,120,126]},3,2);});
  makeTile('redstone_torch',(P)=>{for(let i=0;i<256;i++)P(i&15,i>>4,[0,0,0],0);for(let y=8;y<16;y++){P(7,y,[132,98,56]);P(8,y,[100,74,42]);}P(7,6,[255,80,60]);P(8,6,[230,40,30]);P(7,7,[200,30,20]);P(8,7,[160,20,16]);P(7,5,[255,160,140],200);P(8,5,[255,90,70],160);});
  // spawn eggs, one palette per creature
  const EGG={pig:[[236,160,158],[200,110,110]],cow:[[78,56,42],[230,224,212]],sheep:[[236,234,224],[200,180,160]],chicken:[[240,240,236],[214,40,40]],zombie:[[46,136,140],[96,142,84]],skeleton:[[200,198,186],[90,88,84]],spider:[[52,42,46],[220,40,40]],creeper:[[78,128,62],[255,170,40]],ember_kite:[[206,150,92],[255,236,90]],wolf:[[200,196,190],[140,136,128]],cat:[[214,148,72],[120,70,30]],horse:[[142,98,62],[54,38,28]],villager:[[96,124,70],[196,146,112]],guardian:[[196,196,188],[74,128,58]],slime:[[112,184,92],[60,120,50]]};
  for(const kind in EGG){artTile('item_egg_'+kind,T=>IC.egg(T,EGG[kind][0],EGG[kind][1],mulberry32(hashStr(kind))));const it=ITEMS[B['spawn_'+kind]];if(it)it.icon='egg_'+kind;}
  for(const [name,icon] of [['blaze_rod','blaze_rod'],['magma_cream','magma_cream'],['slime_ball','slime_ball'],['nether_wart','nether_wart'],['saddle','saddle'],['dispenser_mechanism','dispenser_mechanism'],['repair_kit','repair_kit'],['map','map'],['compass','compass'],['flint_and_steel','flint_and_steel'],['raw_mutton','raw_mutton'],['cooked_mutton','cooked_mutton']])if(ITEMS[B[name]])ITEMS[B[name]].icon=icon;
}
/* ---- shape-aware isometric block icons (slabs, stairs, fences, doors ...) ---- */
const ICON_SHAPE_OVERRIDE={stairs:2,fence:5,pane:5};
function isoShapeIcon(id,k=iconK()){
  const b=BLOCKS[id];let boxes;
  if(b.model==='fence'||b.model==='pane')boxes=CONNECT_CACHE[b.model][5];
  else if(b.model==='stairs')boxes=rotateShape([[0,0,0,1,.5,1],[0,.5,.5,1,1,1]],2);
  else boxes=SHAPE_CACHE[id]||FULL_SHAPE;
  // normalise tall shapes (fences/gates are 1.5 high) into the icon
  let ymax=1;for(const r of boxes)ymax=Math.max(ymax,r[4]);const s=1/ymax;
  boxes=boxes.map(r=>[r[0],r[1]*s,r[2],r[3],r[4]*s,r[5]]).sort((a,c)=>(a[0]+a[3]+a[2]+a[5]+a[1]+a[4])-(c[0]+c[3]+c[2]+c[5]+c[1]+c[4]));
  return isoBoxesCanvas(boxes,f=>TILE_CANVAS[TEX_NAME[FACE_TILE[id*6+f]]],k);
}
