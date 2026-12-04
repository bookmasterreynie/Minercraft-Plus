"use strict";
/* LIFE / RAIL / ART UPDATE
 * Append-only items, custom high-resolution UI illustrations, and local engine integrations.
 * Deliberately uses custom texture names so exported atlas assets do not overwrite these fixes.
 */
(function(){
  const addItem=(id,name,label,extra={})=>{ if(!ITEMS[id])defItem(id,name,{label,...extra}); return id; };
  const addRecipe=(items,out,count=1)=>{ items=items.filter(id=>Number.isInteger(id)&&(ITEMS[id]||BLOCKS[id])); if(items.length&&!RECIPES.some(r=>r.out===out&&r.shapeless&&r.shapeless.length===items.length&&items.every(i=>r.shapeless.includes(i))))shapeless(items,out,count); };
  const makePixel=(name,base,style=0)=>makeTile(name,(P,R)=>{
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const edge=x===0||y===0||x===15||y===15;
      let c=base;
      if(style===0){const d=Math.abs(x-7.5)+Math.abs(y-7.5);c=d<2?[255,244,220]:vary(base,R,28);}
      else if(style===1){c=(y%4===0||x%5===0)?base.map(v=>v*.62):vary(base,R,18);}
      else if(style===2){c=(x+y)%5===0?base.map(v=>Math.min(255,v+45)):vary(base,R,18);}
      P(x,y,c,edge?220:255);
    }
  });

  // Rail-family blocks were reserved in v28; give them crisp, recognizable atlas textures.
  if(B.rail!==undefined){
    makeTile('life_rail',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=[88,78,70];if(y===12||y===13)c=[146,137,126];if((x%4===0||x%4===1)&&y>=9&&y<=13)c=[112,72,43];if(y===8&&(x%4===0||x%4===1))c=[180,180,174];P(x,y,c);}});
    makeTile('life_powered_rail',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const base=(x%4<2)?[120,80,46]:[88,78,70];P(x,y,y===8?[240,172,45]:y===9?[220,104,30]:base);}});
    makeTile('life_detector_rail',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y===8?[210,65,50]:x%4<2?[120,82,50]:[84,80,76]);});
    makeTile('life_activator_rail',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y===8?[188,72,45]:x%4<2?[130,86,50]:[80,76,72]);});
    for(const [id,name] of [[B.rail,'life_rail'],[B.powered_rail,'life_powered_rail'],[B.detector_rail,'life_detector_rail'],[B.activator_rail,'life_activator_rail']]) if(BLOCKS[id])BLOCKS[id].tex={all:name};
  }

  // Distinct item IDs sit above the pre-existing item namespace.
  const railItems=[['rail_item',1500,'Rail',B.rail],['powered_rail_item',1501,'Powered Rail',B.powered_rail],['detector_rail_item',1502,'Detector Rail',B.detector_rail],['activator_rail_item',1503,'Activator Rail',B.activator_rail]];
  for(const [n,id,label,places] of railItems)addItem(id,n,label,{places,stack:64,icon:n});
  addItem(1504,'minecart','Minecart',{stack:1,icon:'minecart'});
  shaped(['I I','ISI','I I'],{I:[B.iron_ingot],S:[B.stick]},1500,16);
  shaped(['G G','GSG','GRG'],{G:[B.gold_ingot],S:[B.stick],R:[B.redstone]},1501,6);
  shaped(['I I','IPI','IRI'],{I:[B.iron_ingot],P:[B.stone_pressure_plate,B.pressure_plate],R:[B.redstone]},1502,6);
  shaped(['I I','ITI','IRI'],{I:[B.iron_ingot],T:[B.redstone_torch,B.torch],R:[B.redstone]},1503,6);
  shaped(['I I','III'],{I:[B.iron_ingot]},1504,1);

  // Small pantry ingredients used by recipes and potion brewing.
  addItem(1510,'beetroot','Beetroot',{food:1,icon:'beetroot'});
  addItem(1511,'salt','Salt',{icon:'salt'});
  addItem(1512,'pufferfish','Pufferfish',{food:1,icon:'pufferfish'});
  addItem(1513,'rabbit_foot','Rabbit Foot',{icon:'rabbit_foot'});
  addItem(1514,'echo_shard','Echo Shard',{icon:'echo_shard'});
  addItem(1515,'chorus_fruit','Chorus Fruit',{food:4,icon:'chorus_fruit'});
  addItem(1516,'tropical_fish','Tropical Fish',{food:2,icon:'tropical_fish'});
  // Thirty original food items, each with its own icon, survival nutrition and recipe.
  const foods=[
    ['berry_tart','Berry Tart',6,[B.wheat,B.glow_berries]],['pumpkin_soup','Pumpkin Soup',7,[B.pumpkin,B.bowl]],['beetroot_soup','Beetroot Soup',6,[B.beetroot,B.bowl]],
    ['baked_cod','Baked Cod',5,[B.raw_fish,B.wheat]],['baked_salmon','Baked Salmon',6,[B.raw_fish,B.sugar]],['apple_pie','Apple Pie',8,[B.apple,B.wheat]],
    ['sweet_berry_bowl','Sweet Berry Bowl',5,[B.glow_berries,B.bowl]],['glow_berry_jam','Glow Berry Jam',4,[B.glow_berries,B.sugar]],['mushroom_pie','Mushroom Pie',7,[B.red_mushroom,B.wheat]],
    ['melon_juice','Melon Juice',4,[B.melon_slice,B.bowl]],['cactus_fruit','Cactus Fruit',3,[B.cactus,B.sugar]],['honey_cookie','Honey Cookie',4,[B.wheat,B.sugar]],
    ['fish_and_chips','Fish and Chips',8,[B.raw_fish,B.potato]],['rabbit_stew','Rabbit Stew',8,[B.raw_mutton,B.carrot,B.potato]],['chicken_pot_pie','Chicken Pot Pie',8,[B.raw_chicken,B.wheat,B.carrot]],
    ['corn','Corn',3,[B.wheat,B.seeds]],['roasted_corn','Roasted Corn',6,[B.wheat,B.coal]],['cheese','Cheese',5,[B.milk_bucket,B.salt]],
    ['cheese_wedge','Cheese Wedge',3,[B.milk_bucket,B.wheat]],['dumplings','Dumplings',6,[B.wheat,B.raw_pork]],['fried_egg','Fried Egg',4,[B.egg,B.coal]],
    ['omelet','Omelet',7,[B.egg,B.milk_bucket]],['sushi_roll','Sushi Roll',6,[B.raw_fish,B.seagrass]],['seaweed_crisps','Seaweed Crisps',3,[B.seagrass,B.salt]],
    ['golden_berry','Golden Berry',7,[B.glow_berries,B.gold_nugget]],['nether_pepper','Nether Pepper',5,[B.nether_wart,B.raw_beef]],['chorus_custard','Chorus Custard',7,[B.chorus_fruit,B.milk_bucket]],
    ['spiced_bread','Spiced Bread',6,[B.bread,B.sugar]],['trail_mix','Trail Mix',5,[B.apple,B.seeds]],['feast_platter','Feast Platter',10,[B.cooked_beef,B.baked_potato,B.carrot]]
  ];
  // Reusable 16x16 pixel-art primitives. These sprites are deliberately drawn
  // at native resolution so the inventory, held item and dropped item share one crisp source.
  function pixelOps(P){
    const rect=(x,y,w,h,c)=>{for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)P(x+xx,y+yy,c);};
    const line=(x0,y0,x1,y1,c,w=1)=>{let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){for(let k=0;k<w;k++)P(x0+k,y0,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}};
    const ellipse=(cx,cy,rx,ry,fill,edge=null)=>{for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry,d=dx*dx+dy*dy;if(d<=1)P(x,y,edge&&d>.72?edge:fill);}};
    const poly=(pts,fill,edge=null)=>{const lo=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1])))),hi=Math.min(15,Math.ceil(Math.max(...pts.map(p=>p[1]))));for(let y=lo;y<=hi;y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xs.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.ceil(xs[i]);x<=Math.floor(xs[i+1]);x++)P(x,y,fill);}if(edge)for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];line(Math.round(a[0]),Math.round(a[1]),Math.round(b[0]),Math.round(b[1]),edge);}};
    const plate=()=>{ellipse(8,11.8,7,2.4,[45,42,38]);ellipse(8,10.7,7,3,[198,202,199],[82,87,86]);ellipse(8,10.3,5.4,2,[238,234,218]);};
    const bowl=(soup)=>{ellipse(8,8.8,6.2,2.3,[70,49,38]);ellipse(8,8.1,5.7,1.8,soup,[242,216,166]);poly([[2,8],[14,8],[12,13],[10,15],[6,15],[4,13]], [151,102,61],[59,40,31]);line(4,13,12,13,[211,158,91]);};
    const berry=(x,y,c)=>{ellipse(x,y,1.65,1.55,c,[76,35,47]);P(x-1,y-1,[255,193,188]);};
    const herb=(x,y)=>{line(x,y+2,x+1,y-2,[44,112,51],2);P(x-2,y-1,[64,150,65]);P(x+2,y-2,[90,177,73]);};
    const fish=(cx,cy,body,edge,fin)=>{poly([[2,cy],[5,cy-3],[10,cy-3],[12,cy],[10,cy+3],[5,cy+3]],body,edge);poly([[11,cy],[15,cy-4],[15,cy+4]],fin,edge);poly([[6,cy-2],[8,cy-5],[10,cy-2]],fin,edge);P(4,cy-1,[28,29,27]);line(6,cy+1,10,cy+1,edge);};
    return {rect,line,ellipse,poly,plate,bowl,berry,herb,fish};
  }
  // Higher-resolution UI artwork for the 30 foods. The terrain atlas remains 16x16,
  // but inventory and trade UI can display these 96px hand-drawn illustrations.
  const detailedFoodIcons=new Map(), detailedBookIcons=new Map(), detailedBookFaces=new Map();
  function foodCanvas(name){
    if(detailedFoodIcons.has(name))return detailedFoodIcons.get(name);
    const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');
    const grad=(x,y,w,h,a,b)=>{const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,a);q.addColorStop(1,b);return q;};
    const ellipse=(x,y,rx,ry,fill,stroke='#47352d',lw=2)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke();}};
    const path=(pts,fill,stroke='#47352d',lw=2)=>{g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke();}};
    const line=(pts,color='#70472f',w=2)=>{g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke();};
    const berry=(x,y,r=7,color='#c9365b')=>{ellipse(x,y,r,r*.92,grad(x-r,y-r,r*1.5,r*1.5,'#ffb0ad',color),'#6f263e',1.5);ellipse(x-r*.28,y-r*.32,r*.2,r*.2,'#ffe0c4',null);line([[x,y-r*.8],[x+2,y-r*1.3],[x+6,y-r*1.25]],'#4c9a4e',2);};
    const leaf=(x,y,scale=1)=>{g.save();g.translate(x,y);g.scale(scale,scale);path([[0,8],[2,-4],[14,-11],[11,1]],grad(0,-8,12,15,'#a8d66b','#387b40'),'#285739',1.5);line([[1,6],[10,-6]],'#c3e78b',1);g.restore();};
    const plate=()=>{ellipse(48,72,39,11,'#55504a',null);ellipse(48,68,39,13,grad(15,55,70,25,'#ffffff','#b9c5c8'),'#66757a',2);ellipse(48,67,31,8,'#f3ead3','#c2b8a1',1.5);};
    const bowl=(liquid='#dc8735')=>{g.beginPath();g.moveTo(12,43);g.quadraticCurveTo(15,82,48,83);g.quadraticCurveTo(81,82,84,43);g.closePath();g.fillStyle=grad(12,45,65,36,'#e7e5d9','#8c9691');g.fill();g.strokeStyle='#596866';g.lineWidth=3;g.stroke();ellipse(48,44,36,10,'#7b573d','#4a3329',2);ellipse(48,42,31,7,grad(18,36,60,11,'#ffc86a',liquid),'#f2d39b',1);};
    const fish=(x=48,y=48,salmon=false)=>{g.save();g.translate(x,y);path([[-32,0],[-18,-17],[13,-17],[27,0],[13,17],[-18,17]],salmon?grad(-18,-18,25,34,'#ffb18b','#c95155'):grad(-20,-18,30,36,'#f5d59a','#9c845b'),'#604b3d',2.5);path([[23,0],[43,-17],[40,0],[43,17]],'#c9985a','#604b3d',2);path([[-4,-13],[9,-25],[17,-13]],'#d59d62','#604b3d',1.5);ellipse(-19,-4,3,3,'#272321',null);for(let k=-1;k<=1;k++)line([[k*7,-10],[k*7+3,0],[k*7,10]],salmon?'#ffdfbb':'#fff0c9',1.3);g.restore();};
    // Soft ground shadow keeps every object visually anchored.
    g.save();g.shadowColor='rgba(0,0,0,.2)';g.shadowBlur=5;ellipse(48,84,27,5,'rgba(0,0,0,.22)',null);g.restore();
    switch(name){
      case 'berry_tart':case 'mushroom_pie':case 'apple_pie':case 'chicken_pot_pie':
        plate();ellipse(48,51,27,22,grad(24,29,55,62,'#f5d08d','#a96535'),'#70452c',3);ellipse(48,47,23,18,grad(23,31,60,57,name==='mushroom_pie'?'#d5a36d':'#f6c777'),'#9a5d34',2);
        if(name==='berry_tart'){for(const [x,y] of [[34,43],[47,37],[59,44],[40,55],[56,55]])berry(x,y,6);} 
        else if(name==='mushroom_pie'){for(const [x,y] of [[34,42],[51,38],[62,50]]){ellipse(x,y+3,7,3,'#f1e2c8','#784a36',1);ellipse(x,y,8,5,grad(x-5,y-5,12,9,'#f5d7d0','#a94449'),'#703b3b',1.5);}}
        else {for(let k=0;k<4;k++){line([[28+k*9,36],[40+k*7,59]],'#9c6339',2.5);line([[29,40+k*7],[66,32+k*7]],'#9c6339',2.5);}}
        if(name==='chicken_pot_pie'){ellipse(48,51,18,12,grad(34,43,60,63,'#f3c978','#a96736'),'#70452c',2);for(let k=0;k<3;k++)line([[35+k*11,44],[39+k*8,57]],'#f9e0a7',2);}
        break;
      case 'pumpkin_soup':case 'beetroot_soup':case 'sweet_berry_bowl':case 'rabbit_stew':
        bowl(name==='pumpkin_soup'?'#db7b24':name==='beetroot_soup'?'#8c244b':name==='sweet_berry_bowl'?'#632b4a':'#a76d3e');
        if(name==='pumpkin_soup'){ellipse(40,42,8,3,'#f9c35b',null);ellipse(60,44,7,3,'#ffdc85',null);leaf(51,36,.75);}
        if(name==='beetroot_soup'){ellipse(34,41,6,4,'#d54b70',null);ellipse(58,43,7,4,'#bd345a',null);leaf(48,34,.7);}
        if(name==='sweet_berry_bowl'){for(const [x,y] of [[31,40],[44,35],[57,41],[68,38],[50,46]])berry(x,y,5);}
        if(name==='rabbit_stew'){ellipse(35,42,7,4,'#b97846',null);ellipse(57,39,6,4,'#e2b16a',null);path([[47,39],[51,31],[56,39]],'#df8538','#8f522d',1);leaf(63,35,.7);}
        break;
      case 'baked_cod':case 'baked_salmon':plate();fish(48,49,name==='baked_salmon');if(name==='baked_cod'){line([[32,44],[61,44],[57,50]],'#fff0c9',2);line([[34,56],[59,55]],'#9b7651',2);}else{line([[32,41],[59,43]],'#fff0c9',2);line([[31,52],[59,54]],'#fff0c9',2);line([[38,59],[56,60]],'#b64c49',2);}leaf(72,28,.65);break;
      case 'glow_berry_jam':
        g.fillStyle=grad(22,28,70,66,'rgba(255,255,255,.9)','rgba(100,156,158,.55)');g.beginPath();g.roundRect(25,29,46,48,8);g.fill();g.strokeStyle='#5c7e83';g.lineWidth=3;g.stroke();g.fillStyle=grad(29,42,65,70,'#f47aa1','#9c235a');g.fillRect(29,45,38,27);g.fillStyle='#b1a06a';g.fillRect(22,24,52,9);g.fillStyle='#e7d7a4';g.fillRect(26,21,44,5);g.fillStyle='#f7e9c8';g.fillRect(31,49,34,15);g.fillStyle='#9e315c';g.font='bold 9px sans-serif';g.textAlign='center';g.fillText('JAM',48,60);for(const q of [[38,38],[52,39],[60,43]])berry(q[0],q[1],3);break;
      case 'melon_juice':
        g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.roundRect(32,31,34,48,5);g.fill();g.strokeStyle='#668f95';g.lineWidth=3;g.stroke();g.fillStyle=grad(34,44,62,73,'#ffb5c5','#bd365f');g.fillRect(35,49,28,26);g.fillStyle='#e8f3e8';g.fillRect(35,47,28,3);line([[53,37],[68,14]],'#c08c48',4);ellipse(31,36,9,7,'#79b95a','#3e7c3e',2);ellipse(31,36,5,4,'#f6a3b0',null);break;
      case 'cactus_fruit':case 'golden_berry':case 'nether_pepper':
        if(name==='nether_pepper'){path([[37,28],[57,24],[68,40],[57,70],[43,76],[33,61]],grad(34,27,68,71,'#f06b39','#8d1c32'),'#5d2e30',2.5);line([[51,28],[54,18],[65,17]],'#4a8b4e',4);line([[45,44],[55,58]],'#ffb35e',2);}
        else if(name==='golden_berry'){ellipse(48,51,21,24,grad(28,28,61,68,'#fff28a','#c98920'),'#815d24',2);ellipse(41,43,7,8,'#fff1a8',null);leaf(49,26,.8);for(const [x,y] of [[29,45],[65,56],[46,73]])ellipse(x,y,2,2,'#fff3a1',null);}
        else {ellipse(48,50,24,27,grad(26,27,64,73,'#8ec85b','#326a3c'),'#254e35',2.5);ellipse(47,50,15,18,grad(38,35,58,67,'#ff92ba','#bd376e'),'#782c53',2);for(let y=35;y<68;y+=9){line([[25,y],[31,y-2]],'#e4e3a4',2);line([[65,y],[71,y+2]],'#e4e3a4',2);}leaf(45,23,.7);}
        break;
      case 'honey_cookie':
        ellipse(48,52,26,23,grad(25,30,65,70,'#f3c66f','#a96435'),'#70432a',3);for(const [x,y] of [[34,42],[48,37],[61,48],[42,57],[57,62],[30,57]])ellipse(x,y,3,3,'#59372b',null);ellipse(39,43,6,3,'#ffe3a0',null);break;
      case 'fish_and_chips':case 'feast_platter':
        plate();fish(39,48,true);for(let k=0;k<(name==='feast_platter'?6:5);k++){g.save();g.translate(58+(k%2)*5,38+k*5);g.rotate(-.24+k*.08);g.fillStyle=grad(-5,-4,9,12,'#ffe19a','#b87433');g.strokeStyle='#8a532c';g.lineWidth=1.5;g.beginPath();g.roundRect(-4,-11,9,23,3);g.fill();g.stroke();g.restore();}leaf(72,29,.55);if(name==='feast_platter'){berry(70,62,5);ellipse(28,61,5,4,'#d99a42',null);}break;
      case 'corn':case 'roasted_corn':
        g.save();g.translate(48,49);g.rotate(-.65);g.fillStyle=grad(-14,-25,17,26,name==='corn'?'#ffe26d':'#ffc35a',name==='corn'?'#bd852b':'#8b4b28');g.strokeStyle='#805329';g.lineWidth=2;g.beginPath();g.roundRect(-13,-26,26,52,11);g.fill();g.stroke();for(let y=-18;y<=18;y+=8)for(let x=-7;x<=7;x+=7)ellipse(x,y,3,3,name==='corn'?'#ffef9e':'#d78537','#a86b2c',.8);g.restore();leaf(28,68,.9);leaf(64,67,.9);break;
      case 'cheese':case 'cheese_wedge':
        if(name==='cheese'){g.beginPath();g.ellipse(48,57,29,18,0,0,Math.PI*2);g.fillStyle=grad(19,36,65,74,'#ffe17d','#d08d2b');g.fill();g.strokeStyle='#996323';g.lineWidth=2.5;g.stroke();ellipse(48,42,29,18,grad(20,23,64,57,'#fff0a7','#d99d3b'),'#996323',2);}
        else {path([[20,66],[38,28],[78,63],[44,78]],grad(25,27,72,72,'#ffdf76','#b97627'),'#805224',2.5);ellipse(42,48,5,4,'#b97926',null);ellipse(59,60,4,3,'#b97926',null);ellipse(51,43,3,3,'#b97926',null);}
        break;
      case 'dumplings':
        for(const [x,y] of [[32,55],[48,43],[62,56],[42,67],[63,72]]){ellipse(x,y,13,10,grad(x-7,y-7,15,13,'#fff3d2','#c89a61'),'#785637',1.8);for(let k=-2;k<=2;k++)line([[x+k*3,y-8],[x+k*2,y-3]],'#a4774d',1);ellipse(x-4,y-3,3,2,'#fff9e9',null);}leaf(70,32,.55);break;
      case 'fried_egg':
        path([[19,54],[22,39],[31,34],[39,39],[46,30],[54,37],[67,34],[77,46],[71,61],[61,69],[43,66],[32,72],[21,65]],'#f5f0df','#897c69',2.5);ellipse(49,49,12,11,grad(39,37,58,60,'#fff28a','#e3a83c'),'#a87930',1.5);ellipse(45,44,4,3,'#fff9c7',null);break;
      case 'omelet':
        plate();path([[22,56],[27,36],[43,31],[62,39],[73,58],[59,70],[35,69]],grad(27,32,66,69,'#ffdd80','#c58231'),'#81512f',2.5);path([[31,52],[38,40],[54,42],[64,55],[53,63],[37,61]],'#f8c55e',null);leaf(67,34,.6);break;
      case 'sushi_roll':
        for(let k=0;k<3;k++){const x=31+k*18;ellipse(x,52,13,15,'#183d36','#102a26',2);ellipse(x,52,9,11,'#f4e8c8','#b8a57c',1);ellipse(x-1,50,4,5,k===1?'#eb7864':'#e5aa63',null);ellipse(x+4,55,3,3,'#76a75c',null);}break;
      case 'seaweed_crisps':
        for(let k=0;k<4;k++){g.save();g.translate(28+k*12,54-(k%2)*9);g.rotate(-.35+k*.18);path([[-8,15],[-11,-5],[-3,-15],[9,-11],[12,7],[3,17]],grad(-8,-14,13,25,'#76a75f','#193f32'),'#18392b',1.5);line([[-4,10],[0,-9],[6,-12]],'#a2c782',1.2);g.restore();}break;
      case 'spiced_bread':
        path([[19,69],[19,49],[28,33],[43,26],[61,30],[75,49],[75,68]],grad(22,27,70,72,'#e7ad65','#874b2d'),'#613d2c',3);path([[29,49],[36,36],[48,33],[63,42],[66,58],[31,61]],'#c98545',null);for(let k=0;k<4;k++)line([[32+k*9,42],[38+k*7,55]],'#70452d',2);break;
      case 'trail_mix':
        bowl('#71503c');for(let k=0;k<9;k++){const x=29+(k*17)%39,y=38+(k*13)%20,r=3+(k%3);ellipse(x,y,r+1,r, k%3===0?'#c54654':k%3===1?'#d69c50':'#8b5a36','#573f2d',1);if(k%2===0)ellipse(x-1,y-1,1.7,1.4,'#f5d69a',null);}break;
      case 'chorus_custard':
        g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.roundRect(27,41,43,35,7);g.fill();g.strokeStyle='#7c788f';g.lineWidth=2.5;g.stroke();path([[30,49],[34,36],[64,36],[68,49],[62,68],[36,68]],grad(30,36,70,68,'#e8d1ff','#9771c7'),'#654a90',2);ellipse(48,38,15,6,'#fff0c4','#8e6d9b',1);ellipse(44,35,4,3,'#fff',null);leaf(64,31,.5);break;
      default: // An individually colored plated meal remains a valid fallback for future additions.
        plate();ellipse(48,48,20,15,grad(28,34,63,64,'#f2c777','#a9693c'),'#70442e',2);
    }
    detailedFoodIcons.set(name,c);return c;
  }
  function bookFaceCanvas(name){
    if(detailedBookFaces.has(name))return detailedBookFaces.get(name);
    const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),rgb=bookColors[name]||[112,72,156],col=`rgb(${rgb.join(',')})`,dark=`rgb(${rgb.map(v=>Math.round(v*.42)).join(',')})`;
    g.fillStyle=gradForBook(g,8,8,88,88,dark,col);g.fillRect(0,0,96,96);
    // Pressed leather grain and subtly aged edges.
    for(let y=7;y<93;y+=7){g.strokeStyle=y%2?'rgba(255,220,160,.055)':'rgba(20,10,10,.07)';g.lineWidth=1;g.beginPath();g.moveTo(5,y);g.lineTo(91,y+((y%3)-1));g.stroke();}
    g.strokeStyle='#e9c66b';g.lineWidth=4;g.strokeRect(7,7,82,82);g.strokeStyle='rgba(255,235,174,.65)';g.lineWidth=1.5;g.strokeRect(12,12,72,72);
    for(const [x,y,sx,sy] of [[14,14,1,1],[82,14,-1,1],[14,82,1,-1],[82,82,-1,-1]]){g.fillStyle='#edc66c';g.beginPath();g.moveTo(x,y);g.lineTo(x+sx*12,y);g.lineTo(x+sx*12,y+sy*4);g.lineTo(x+sx*4,y+sy*4);g.lineTo(x+sx*4,y+sy*12);g.lineTo(x,y+sy*12);g.closePath();g.fill();}
    g.save();g.translate(48,48);g.strokeStyle='#f4d782';g.fillStyle='#f4d782';g.lineWidth=4;g.lineCap='round';g.lineJoin='round';
    const p=(pts)=>{g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke();};
    if(name==='feather_falling'){p([[-10,16],[0,-17],[8,-2],[14,1]]);for(let i=0;i<4;i++)p([[-2-i*2,7-i*5],[8-i*2,5-i*5]]);}
    else if(name==='respiration'){p([[-18,0],[-11,-8],[-3,9],[5,-9],[13,3],[19,-1]]);}
    else if(name==='power'){p([[-3,-17],[-12,1],[-2,1],[-8,17],[13,-7],[3,-7]]);}
    else if(name==='flame'){g.beginPath();g.moveTo(0,-18);g.quadraticCurveTo(18,-1,8,15);g.quadraticCurveTo(0,22,-9,13);g.quadraticCurveTo(-17,3,-5,-7);g.quadraticCurveTo(-5,1,0,3);g.quadraticCurveTo(7,-6,0,-18);g.fill();}
    else if(name==='looting'){p([[-13,-12],[12,13]]);p([[-12,13],[13,-12]]);g.strokeRect(-17,-17,6,6);g.strokeRect(11,11,6,6);}
    else if(name==='mending'){g.fillRect(-4,-19,8,38);g.fillRect(-19,-4,38,8);}
    else if(name==='bounce'){p([[-16,-7],[-6,3],[0,-4],[7,4],[16,-7]]);p([[-14,7],[-5,16],[0,10],[6,16],[15,7]]);}
    else if(name==='magnetism'){g.beginPath();g.arc(0,-1,15,0,Math.PI);g.stroke();p([[-15,-1],[-15,-15]]);p([[15,-1],[15,-15]]);g.fillRect(-18,-17,9,5);g.fillRect(9,-17,9,5);}
    else if(name==='phase_walk'){g.strokeRect(-16,-17,10,34);g.strokeRect(6,-17,10,34);p([[-5,-10],[5,-10],[5,10],[-5,10]]);}
    else if(name==='confetti'){for(const [x,y,r] of [[-12,-9,3],[8,-13,2],[-3,2,4],[13,9,3],[-11,13,2],[4,12,2]]){g.save();g.translate(x,y);g.rotate(x*.08);g.fillRect(-r,-r,r*2,r*2);g.restore();}}
    else if(name==='yoink'){p([[-10,-16],[-10,3],[-2,13],[11,13],[16,5]]);g.beginPath();g.arc(14,3,5,-.5,Math.PI*1.4);g.stroke();}
    else if(name==='boomerang'){p([[-16,-13],[-1,-1],[16,-13],[9,7],[-1,17],[-10,6]]);}
    else if(name==='midas_touch'){g.beginPath();g.moveTo(0,-18);g.lineTo(16,0);g.lineTo(0,18);g.lineTo(-16,0);g.closePath();g.stroke();p([[-9,0],[9,0]]);p([[0,-9],[0,9]]);}
    else {g.beginPath();g.arc(0,0,15,0,Math.PI*2);g.stroke();g.beginPath();g.ellipse(0,0,7,15,0,0,Math.PI*2);g.stroke();p([[-14,0],[14,0]]);p([[0,-15],[0,15]]);}
    g.restore();
    const textureName=c;detailedBookFaces.set(name,textureName);return c;
  }
  function gradForBook(ctx,x,y,w,h,a,b){const gr=ctx.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,a);gr.addColorStop(1,b);return gr;}
  function detailedBookIcon(name){
    if(detailedBookIcons.has(name))return detailedBookIcons.get(name);
    const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');
    g.save();g.shadowColor='rgba(0,0,0,.38)';g.shadowBlur=7;g.fillStyle='#d7c8a2';g.beginPath();g.moveTo(25,17);g.lineTo(75,21);g.lineTo(87,34);g.lineTo(82,83);g.lineTo(27,78);g.closePath();g.fill();g.restore();
    g.save();g.translate(47,48);g.rotate(-.09);g.fillStyle='#e9dfc7';g.strokeStyle='#76634b';g.lineWidth=2;g.beginPath();g.moveTo(-23,-31);g.lineTo(24,-29);g.lineTo(32,-20);g.lineTo(29,29);g.lineTo(-22,28);g.closePath();g.fill();g.stroke();
    g.fillStyle='#b9aa8b';for(let y=-17;y<25;y+=6){g.fillRect(-16,y,37-(y%3)*2,1.5);}
    const face=bookFaceCanvas(name);g.drawImage(face,-30,-34,61,69);
    // Spine cap and page bevel create an unmistakably three-dimensional closed book.
    g.fillStyle='#3a2928';g.fillRect(-29,-31,8,64);g.fillStyle='rgba(255,230,159,.65)';g.fillRect(-23,-29,2,60);
    g.fillStyle='#e8c36b';for(const [x,y] of [[-24,-29],[24,-29],[-24,27],[24,27]]){g.fillRect(x,y,6,5);}
    g.restore();g.save();g.translate(47,48);g.rotate(-.09);g.fillStyle='#f3d889';g.beginPath();g.arc(0,0,3,0,Math.PI*2);g.fill();g.restore();
    detailedBookIcons.set(name,c);return c;
  }

  function drawFoodIcon(name,P){
    const a=pixelOps(P),{rect,line,ellipse:el,poly,plate,bowl,berry,herb,fish}=a;
    const crust=[193,125,62],crustHi=[239,189,103],crustDark=[117,69,38],cream=[244,230,194],red=[176,44,62],leaf=[55,126,53];
    switch(name){
      case 'berry_tart': plate();el(8,7.8,5.3,4.1,crust,crustDark);el(8,7.5,4.2,3.1,[181,49,73],[91,36,49]);for(const q of [[5,6],[8,5],[11,7],[7,9],[10,9]])berry(q[0],q[1],[212,71,91]);herb(8,4);break;
      case 'pumpkin_soup': bowl([224,121,34]);el(8,7.6,4.7,1.4,[245,173,66]);line(5,7,8,6,[255,220,126]);line(10,8,12,7,[255,213,113]);rect(8,6,2,1,leaf);break;
      case 'beetroot_soup': bowl([140,39,73]);el(8,7.6,4.8,1.4,[188,61,87]);P(6,7,[238,127,145]);P(10,8,[229,112,125]);herb(8,5);break;
      case 'baked_cod': plate();fish(8,7,[197,167,112],[87,87,75],[221,193,139]);line(6,5,8,8,[255,223,163]);line(8,9,10,7,[143,90,50]);P(4,6,[32,30,26]);break;
      case 'baked_salmon': plate();poly([[2,7],[5,4],[12,5],[14,8],[11,11],[4,10]],[223,112,93],[108,54,51]);line(5,6,11,6,[255,191,154]);line(4,8,11,8,[255,196,152]);line(6,9,12,9,[167,67,63]);P(12,5,[255,227,180]);break;
      case 'apple_pie': plate();el(8,8,5.8,4.5,crust,crustDark);el(8,7.5,4.8,3.5,crustHi,crustDark);for(let k=0;k<4;k++){line(4+k,5,7+k,11,[151,81,43],1);line(4,6+k,12,5+k,[151,81,43],1);}P(5,6,[255,221,151]);break;
      case 'sweet_berry_bowl': bowl([85,56,42]);el(8,7.7,4.7,1.5,[105,35,62]);for(const q of [[5,7],[7,6],[9,7],[11,6],[8,8]])berry(q[0],q[1],[201,53,107]);break;
      case 'glow_berry_jam': rect(4,3,8,2,[100,100,102]);rect(3,5,10,8,[61,91,94]);rect(4,6,8,6,[165,40,82]);rect(4,5,1,8,[207,226,213]);rect(11,6,1,7,[33,53,62]);rect(5,2,6,1,[177,156,109]);for(const q of [[6,7],[9,9],[7,11]])P(q[0],q[1],[255,204,76]);break;
      case 'mushroom_pie': plate();el(8,8,5.8,4.3,crust,crustDark);el(8,7.5,4.7,3.2,[215,162,99],[130,81,48]);for(const q of [[5,6],[8,5],[11,7]]){el(q[0],q[1],2,1.5,[173,52,50],[86,40,35]);P(q[0],q[1]-1,[244,205,174]);}break;
      case 'melon_juice': rect(5,6,6,8,[75,130,145]);rect(6,7,4,6,[218,82,117]);rect(5,5,6,1,[200,226,216]);line(9,5,12,1,[185,132,62],1);P(7,8,[255,156,171]);break;
      case 'cactus_fruit': el(8,8,4.5,5.5,[67,137,64],[30,76,41]);el(8,8,3.1,3.9,[205,61,98],[104,37,66]);for(let y=4;y<12;y+=2){P(4,y,[228,219,151]);P(12,y+1,[228,219,151]);}P(7,6,[255,177,182]);herb(8,2);break;
      case 'honey_cookie': el(8,9,6,4.8,[177,107,48],[88,51,28]);el(8,8,5.1,3.8,[226,166,76],[197,123,48]);for(const q of [[5,7],[9,6],[11,9],[7,10],[4,9]])el(q[0],q[1],.8,.7,[91,51,31]);line(5,6,8,5,[255,223,146]);break;
      case 'fish_and_chips': plate();fish(6,7,[202,161,91],[111,75,39],[229,194,125]);for(const q of [[10,5],[12,6],[11,9],[13,9]]){line(q[0],q[1]+2,q[0]+1,q[1]-2,[242,198,91],2);line(q[0],q[1]+2,q[0]+1,q[1]-2,[255,227,150]);}break;
      case 'rabbit_stew': bowl([126,82,48]);el(8,7.7,4.8,1.4,[178,126,73]);poly([[4,7],[6,5],[8,7],[7,8]], [226,114,49],[116,59,34]);rect(9,6,2,2,[223,180,91]);P(11,8,leaf);break;
      case 'chicken_pot_pie': plate();el(8,8,5.8,4.2,crust,crustDark);el(8,7.3,4.7,3.2,crustHi);for(const q of [[6,6],[9,5],[11,7],[6,9]]){P(q[0],q[1],[164,99,48]);P(q[0]+1,q[1],[241,204,133]);}line(4,8,6,6,[255,225,159]);break;
      case 'corn': poly([[3,12],[5,5],[11,4],[13,12],[9,14]], [226,181,52],[116,85,28]);for(let y=6;y<12;y+=2)for(let x=6;x<12;x+=2)P(x,y,[255,225,95]);poly([[3,12],[1,6],[5,9],[7,14]],[47,121,56],[29,71,38]);poly([[12,13],[15,6],[12,9],[9,14]],[66,143,64],[30,80,40]);break;
      case 'roasted_corn': poly([[3,12],[5,5],[11,4],[13,12],[9,14]], [188,126,43],[92,62,29]);for(let y=6;y<12;y+=2)for(let x=6;x<12;x+=2)P(x,y,(x+y)%3?[242,187,73]:[116,71,37]);line(6,7,11,10,[102,57,33]);poly([[3,12],[1,6],[5,9],[7,14]],[50,116,52]);break;
      case 'cheese': poly([[2,11],[6,4],[14,8],[9,14]],[245,194,68],[139,94,35]);poly([[2,11],[9,14],[9,15],[2,12]],[184,119,38]);for(const q of [[6,8],[10,9],[8,11]])el(q[0],q[1],.8,.8,[172,111,37]);P(6,6,[255,226,135]);break;
      case 'cheese_wedge': poly([[3,12],[7,4],[14,10],[8,14]],[255,211,91],[144,98,39]);poly([[3,12],[8,14],[8,15],[3,13]],[176,111,39]);for(const q of [[7,8],[11,10],[8,12]])el(q[0],q[1],.7,.65,[182,116,39]);break;
      case 'dumplings': for(const q of [[5,7],[10,6],[8,11]]){el(q[0],q[1],3,2.2,[238,215,171],[135,101,72]);line(q[0]-2,q[1],q[0],q[1]-1,[255,244,216]);line(q[0],q[1]-1,q[0]+2,q[1],[174,136,94]);}herb(8,4);break;
      case 'fried_egg': el(8,9,6.2,4.5,[239,235,214],[115,112,92]);el(8,8,2.5,2.2,[247,190,45],[167,115,27]);P(7,7,[255,225,113]);P(10,6,[255,255,244]);break;
      case 'omelet': poly([[2,9],[5,5],[12,5],[14,9],[10,13],[4,12]],[231,171,58],[123,79,34]);poly([[4,8],[7,6],[12,7],[11,10],[6,11]],[255,214,100]);line(5,8,10,9,[187,118,42]);herb(9,5);break;
      case 'sushi_roll': el(8,8,6,5.5,[42,70,54],[18,35,32]);el(8,8,4.5,4,[237,229,204]);el(8,8,2,2,[227,115,91],[131,60,48]);P(7,7,[255,192,147]);P(10,5,[80,143,76]);break;
      case 'seaweed_crisps': poly([[3,3],[12,4],[13,13],[4,12]],[38,88,62],[15,43,36]);poly([[5,2],[14,4],[12,12],[4,10]],[62,128,82],[21,66,46]);for(const q of [[6,5],[9,7],[7,10],[11,10]])P(q[0],q[1],[131,174,102]);break;
      case 'golden_berry': line(8,4,8,13,[91,105,45],1);el(6,8,3.3,3.7,[231,169,37],[125,83,24]);el(10,7,3.3,3.7,[255,208,65],[139,96,26]);P(5,6,[255,242,150]);P(9,5,[255,250,168]);herb(7,3);break;
      case 'nether_pepper': poly([[3,4],[7,3],[11,6],[10,10],[7,13],[4,12],[5,9],[2,7]],[178,42,43],[78,27,30]);poly([[4,5],[7,4],[9,7],[7,10],[5,11]],[237,76,54]);line(7,3,9,1,[62,125,47],2);P(4,6,[255,142,89]);break;
      case 'chorus_custard': bowl([111,75,135]);el(8,7.7,4.8,1.4,[230,211,146]);el(7,7,1.4,1.2,[165,99,191]);P(8,6,[255,232,176]);P(11,7,[115,73,157]);break;
      case 'spiced_bread': poly([[2,11],[3,7],[6,4],[11,4],[14,8],[14,12],[11,14],[4,14]],[151,84,41],[76,47,30]);poly([[4,9],[5,6],[10,5],[12,8],[12,11],[6,12]],[216,151,78]);for(const q of [[6,7],[8,6],[10,8]])line(q[0],q[1],q[0]+1,q[1]-1,[117,70,38]);break;
      case 'trail_mix': el(8,11,6.3,2.7,[79,54,36]);for(const q of [[4,9],[7,7],[10,9],[6,11],[11,11]])el(q[0],q[1],1.5,1,[145,91,53],[76,46,31]);berry(8,9,[175,49,76]);P(12,7,[226,173,68]);break;
      case 'feast_platter': plate();fish(5,8,[176,102,59],[88,53,35],[213,156,87]);el(11,7,2.4,2.2,[196,130,59],[109,66,33]);el(11,7,1.5,1.3,[228,177,85]);rect(10,10,4,1,[79,126,54]);P(12,5,[234,64,54]);herb(13,4);break;
    }
  }
  // Add a small cel-shaded contour and upper-left highlight so the food sprites
  // remain legible at inventory size, rather than collapsing into flat colour blobs.
  const rawFoodIcon=drawFoodIcon;
  drawFoodIcon=function(name,P){
    const pixels=new Array(256).fill(null);
    rawFoodIcon(name,(x,y,c,a=255)=>{if(x>=0&&x<16&&y>=0&&y<16)pixels[y*16+x]=[c[0],c[1],c[2],a];});
    const has=(x,y)=>x>=0&&x<16&&y>=0&&y<16&&(pixels[y*16+x]?.[3]||0)>127;
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){const q=pixels[y*16+x];if(!q)continue;let c=q.slice(0,3),a=q[3],edge=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(!has(x+dx,y+dy))edge++;
      if(edge>=2)c=c.map(v=>Math.round(v*.70));else if(edge===1&&(x+y)<17)c=c.map(v=>Math.min(255,Math.round(v*1.08+3)));
      if((x===0||y===0||x===15||y===15)&&edge)c=c.map(v=>Math.round(v*.82));
      P(x,y,c,a);
    }
  };
  foods.forEach(([name,label,food,ingredients],i)=>{
    const id=1520+i;addItem(id,name,label,{food,stack:64,icon:name,desc:'A freshly prepared meal'});
    makeTile('item_'+name,(P)=>drawFoodIcon(name,P));
    addRecipe(ingredients.filter(id=>Number.isInteger(id)&&ITEMS[id]||Number.isInteger(id)&&BLOCKS[id]),id);
  });
  if(typeof CREATIVE_TABS!=='undefined')CREATIVE_TABS.push({name:'Food & Feasts',icon:B.apple,items:foods.map((_,i)=>1520+i).concat([B.apple,B.bread,B.cooked_beef,B.cooked_pork,B.cooked_chicken,B.baked_potato,B.pumpkin_pie,B.cookie,B.melon_slice,B.glow_berries])});

  // More potions: effects are deliberately whimsical but mechanically distinct.
  const potions=[
    ['haste_potion','Potion of Haste','haste',120,[235,190,55]],['leaping_potion','Potion of Leaping','jump_boost',120,[100,220,100]],
    ['slow_falling_potion','Potion of Slow Falling','slow_falling',180,[220,225,235]],['water_breathing_potion','Potion of Water Breathing','water_breathing',180,[55,150,220]],
    ['luck_potion','Potion of Luck','luck',180,[100,205,80]],['moonwalk_potion','Potion of Moonwalk','moonwalk',90,[140,120,230]],
    ['confetti_potion','Potion of Confetti','confetti',45,[245,90,170]],['levitation_potion','Potion of Levitation','levitation',45,[190,130,250]],
    ['gravity_potion','Potion of Heavy Gravity','heavy_gravity',90,[95,90,110]],['echo_potion','Potion of Echoes','echo_sense',120,[80,220,210]]
  ];
  // Keep each ingredient distinct from the original potion table so no recipe gets shadowed.
  const potionIngredients=[B.redstone,B.rabbit_foot,B.chorus_fruit,B.pufferfish,B.gold_nugget,B.diamond,B.salt,B.eye_of_ender,B.cobblestone,B.echo_shard];
  potions.forEach(([name,label,effect,dur,col],i)=>{
    addItem(1560+i,name,label,{effect,dur,stack:1,bottle:true,icon:name,desc:()=>`A strange brew: ${effect.replaceAll('_',' ')} for ${dur} seconds`});POTION_COL[effect]='#'+col.map(x=>x.toString(16).padStart(2,'0')).join('');
    makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const dx=x-7.5,dy=y-10,inside=(dx*dx/25+dy*dy/36<1&&y>5&&y<15)||(x>=6&&x<=9&&y>=2&&y<7);const edge=inside&&((dx*dx/25+dy*dy/36>.78&&y>5)||y===2);P(x,y,!inside?[0,0,0]:edge?[198,215,220]:y<5?[170,128,75]:vary(col,R,15),inside?255:0);}});
    const ing=potionIngredients[i];
    if(Number.isInteger(ing))BREW[B.awkward_potion+':'+ing]={ingredient:ing,out:1560+i};
  });
  // Expanded custom effects are applied at the same player-update boundary as vanilla effects.
  const oldUpdatePlayer=updatePlayer;
  updatePlayer=function(dt){
    oldUpdatePlayer(dt);const E=player.effects||{},ground=player.onGround;
    if(E.haste>0){player.breakSpeed=(player.breakSpeed||1.0)+0.0;}
    if(E.jump_boost>0&&ground&&keys.has('Space'))player.vel.y=Math.max(player.vel.y,8.2);
    if(E.slow_falling>0&&player.vel.y< -2)player.vel.y=Math.max(player.vel.y,-2.1);
    if(E.moonwalk>0&&!ground)player.vel.y+=9.81*dt;
    if(E.levitation>0)player.vel.y=Math.min(5,player.vel.y+9*dt);
    if(E.heavy_gravity>0)player.vel.y-=12*dt;
    if(E.water_breathing>0)player.air=player.maxAir||300;
    if(E.confetti>0&&Math.random()<.16)emitParticle(player.pos.x+(Math.random()-.5),player.pos.y+1.1,player.pos.z+(Math.random()-.5),(Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2,TEX.glowstone,.08,.7);
    if(E.echo_sense>0){echoSenseClock-=dt;if(echoSenseClock<=0){echoSenseClock=.8;for(const mob of entities)if(!mob.dead&&mob.pos.distanceToSquared(player.pos)<26*26)emitParticle(mob.pos.x,mob.pos.y+MOB_DEFS[mob.kind].h*.6,mob.pos.z,0,.08,0,TEX.glowstone,.12,.9);}}
  };
  let echoSenseClock=0;
  const baseDrinkPotion=drinkPotion;drinkPotion=function(id){const item=ITEMS[id],ok=baseDrinkPotion(id);if(ok&&item?.effect&&item.dur)player.effects[item.effect]=item.dur;return ok;};
  const baseSurvivalUpdate=updateSurvival;updateSurvival=function(dt){baseSurvivalUpdate(dt);if(player.effects?.water_breathing>0){player.air=300;player.drownT=0;}const helmet=armorSlots[0],resp=helmet?.en?.respiration||0;if(resp>0&&player.eyeInWater)player.air=Math.min(300,player.air+dt*20*Math.min(3,resp)/3);};
  const baseDamage=damage;damage=function(n,cause){if(cause==='fall'){const ff=armorSlots.reduce((v,s)=>v+(s?.en?.feather_falling||0),0);n*=Math.max(.4,1-Math.min(4,ff)*.12);}return baseDamage(n,cause);};

  // Chaotic books: names/original effects, not copied creator content.
  const wildEnchants=[
    ['feather_falling','Feather Falling',false,4,'armor'],['respiration','Respiration',false,3,'armor'],
    ['power','Power',false,5,'bow'],['flame','Flame',false,1,'bow'],['looting','Looting',false,3,'sword'],['mending','Mending',true,1,'any'],
    ['bounce','Bounce',true,2,'any'],['magnetism','Magnetism',true,2,'any'],['phase_walk','Phase Walk',true,1,'any'],['confetti','Confetti Trail',true,1,'any'],
    ['yoink','Yoink',true,1,'any'],['boomerang','Boomerang',true,1,'any'],['midas_touch','Midas Touch',true,1,'any'],['tiny_world','Tiny World',true,1,'any']
  ];
  wildEnchants.forEach(([name,label,any,max,type])=>ENCHANTMENTS[name]={label,any,armor:type==='armor',bow:type==='bow',sword:type==='sword',max});
  ITEMS[B.bow].bow=true;
  const allEnchantNames=Object.keys(ENCHANTMENTS);
  const canEnchantStack=(st,name)=>{const d=st&&ITEMS[st.id],en=ENCHANTMENTS[name];return !!d&&!!en&&(st.id===B.book||!!d.durability&&(en.any||en.tool&&d.tool&&d.tool!=='sword'||en.sword&&d.tool==='sword'||en.armor&&d.armor!==undefined||en.bow&&d.bow));};
  const bookColors={feather_falling:[74,133,183],respiration:[44,139,145],power:[160,68,48],flame:[178,69,34],looting:[93,87,139],mending:[46,139,96],bounce:[120,151,48],magnetism:[161,93,48],phase_walk:[78,79,165],confetti:[174,69,140],yoink:[126,89,59],boomerang:[48,128,139],midas_touch:[171,126,36],tiny_world:[83,102,159]};
  function drawEnchantedBook(name,P){
    const {rect,line,ellipse:el,poly}=pixelOps(P),c=bookColors[name]||[112,72,156],dark=c.map(v=>Math.max(0,Math.round(v*.48))),light=c.map(v=>Math.min(255,Math.round(v*1.35))),gold=[246,202,91],paper=[239,226,188];
    // Page block, leather cover, gilded corners, spine and clasp.
    poly([[4,2],[12,3],[15,6],[14,14],[5,13],[3,11]],[44,35,35],[22,20,24]);
    poly([[5,3],[12,4],[14,6],[13,13],[5,12]],paper,[116,98,76]);
    for(let y=6;y<=11;y+=2)line(7,y,12,y,[185,166,133]);
    poly([[2,2],[10,2],[13,5],[12,14],[4,13],[2,11]],c,dark);
    rect(2,3,2,8,dark);line(4,3,10,3,light);line(4,12,11,13,dark);line(11,4,12,6,gold);
    P(4,4,gold);P(10,4,gold);P(11,5,gold);P(4,11,gold);P(10,12,gold);P(11,11,gold);
    // A distinct embossed glyph for each enchantment (original symbols, not copied artwork).
    if(name==='feather_falling'){line(8,5,6,10,gold,2);line(7,7,10,7,light);line(6,9,9,9,light);P(5,11,gold);}
    else if(name==='respiration'){line(4,8,6,6,light);line(6,6,8,10,light);line(8,10,10,7,light);line(10,7,12,8,light);}
    else if(name==='power'){poly([[9,4],[6,8],[8,8],[6,12],[11,7],[9,7]],gold,[92,51,29]);}
    else if(name==='flame'){poly([[8,4],[10,7],[9,8],[11,9],[9,12],[6,11],[5,9],[7,8]],gold,[109,42,26]);P(8,10,[255,236,146]);}
    else if(name==='looting'){line(6,5,10,10,gold,2);line(8,7,11,5,light);line(5,10,8,12,light);}
    else if(name==='mending'){rect(7,5,2,7,gold);rect(5,7,6,2,gold);}
    else if(name==='bounce'){poly([[5,6],[8,9],[11,6]],gold);poly([[5,9],[8,12],[11,9]],light);}
    else if(name==='magnetism'){line(5,5,5,9,light,2);line(5,9,7,11,gold,2);line(7,11,10,11,gold,2);line(10,11,12,9,light,2);line(12,9,12,5,light,2);}
    else if(name==='phase_walk'){rect(6,5,1,7,gold);rect(10,5,1,7,gold);line(7,6,10,6,light);line(7,10,10,10,light);P(8,8,[233,212,255]);}
    else if(name==='confetti'){for(const q of [[6,6],[10,6],[8,8],[6,11],[11,10]]){P(q[0],q[1],gold);P(q[0]+1,q[1]-1,light);}}
    else if(name==='yoink'){line(6,5,6,9,light,2);line(6,9,9,11,gold,2);line(9,11,12,8,gold,2);P(12,7,light);}
    else if(name==='boomerang'){poly([[5,5],[8,8],[12,5],[10,10],[8,12],[6,9]],gold,[99,70,39]);}
    else if(name==='midas_touch'){poly([[8,4],[11,7],[8,12],[5,7]],gold,[114,79,31]);line(6,7,10,7,light);P(8,9,[255,244,171]);}
    else if(name==='tiny_world'){el(8,8,3.5,3.5,[87,146,176],gold);line(5,8,11,8,light);line(8,5,8,11,light);line(6,6,10,10,[53,111,75]);}
  }
  const rawEnchantedBookIcon=drawEnchantedBook;
  drawEnchantedBook=function(name,P){
    const pixels=new Array(256).fill(null);
    rawEnchantedBookIcon(name,(x,y,c,a=255)=>{if(x>=0&&x<16&&y>=0&&y<16)pixels[y*16+x]=[c[0],c[1],c[2],a];});
    const has=(x,y)=>x>=0&&x<16&&y>=0&&y<16&&(pixels[y*16+x]?.[3]||0)>127;
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){const q=pixels[y*16+x];if(!q)continue;let c=q.slice(0,3),edge=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(!has(x+dx,y+dy))edge++;
      if(edge>=2)c=c.map(v=>Math.round(v*.76));else if((x+y)<15&&edge===1)c=c.map(v=>Math.min(255,Math.round(v*1.12+4)));
      if((x===4&&y===4)||(x===10&&y===11))c=[255,226,133];P(x,y,c,q[3]);
    }
  };
  allEnchantNames.forEach((name,i)=>{
    const id=1590+i,icon='enchanted_book_'+name;addItem(id,'enchanted_book_'+name,'Enchanted Book: '+ENCHANTMENTS[name].label,{stack:1,icon,enchantedBook:true,enchant:name,desc:`Applies ${ENCHANTMENTS[name].label} to compatible equipment`});
    makeTile('item_'+icon,(P)=>drawEnchantedBook(name,P));
  });
  // Replace low-resolution UI thumbnails with dedicated 96x96 illustrations.
  // The game atlas and chunk UVs remain untouched; iconURL only affects item UI.
  const baseIconURLForLifeArt=iconURL;
  iconURL=function(id){
    if(id>=1520&&id<1550){const name=foods[id-1520]?.[0];if(name){const key=iconK()+':'+id;if(!ICONS[key])ICONS[key]=foodCanvas(name).toDataURL('image/png');return ICONS[key];}}
    const item=ITEMS[id];if(item?.enchantedBook){const key=iconK()+':'+id;if(!ICONS[key])ICONS[key]=detailedBookIcon(item.enchant||'mending').toDataURL('image/png');return ICONS[key];}
    return baseIconURLForLifeArt(id);
  };
  makeTile('item_enchanted_book',(P)=>drawEnchantedBook('mending',P));
  // Books can be enchanted too, producing a transferable tome with a saved level.
  const baseEnchantHeld= enchantHeld;
  enchantHeld=function(name,desk=null){
    const st=inv.held(),en=ENCHANTMENTS[name];if(st?.id!==B.book)return baseEnchantHeld(name,desk);if(!en)return false;
    const bookIndex=allEnchantNames.indexOf(name),bookId=1590+bookIndex;if(bookIndex<0||!ITEMS[bookId])return false;
    let shelves=0;if(desk)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)for(let dy=0;dy<2;dy++)if(world.getBlock(desk.x+dx,desk.y+dy,desk.z+dz)===B.bookshelf)shelves++;
    const level=Math.min(en.max,1+Math.floor(shelves/5)),cost=2+level;
    if(player.mode!=='creative'){if(xpLevel(player.xp)[0]<cost||!inv.slots.some(s=>s?.id===B.lapis)){toast('Need '+cost+' XP levels and 1 lapis');return false;}}
    const slot=inv.sel,source={en:{[name]:level}};
    if(st.count>1){if(!inventoryRoomFor(bookId)){toast('Make room for the enchanted book');return false;}st.count--;}else inv.slots[slot]=null;
    if(inv.add(bookId,1,source)){if(st.count>1)st.count++;else inv.slots[slot]=st;toast('No room for the enchanted book');return false;}
    if(player.mode!=='creative'){let remove=0;for(let i=xpLevel(player.xp)[0]-cost;i<xpLevel(player.xp)[0];i++)remove+=xpForLevel(i);player.xp=Math.max(0,player.xp-remove);const li=inv.slots.findIndex(s=>s?.id===B.lapis);if(li>=0&&--inv.slots[li].count<=0)inv.slots[li]=null;}
    onInventoryChange();sfx.xp();toast('Created Enchanted Book: '+en.label+' '+level);return true;
  };
  // Apply an enchanted tome to compatible equipment at the enchanting table.
  const originalEnchantGui=buildEnchantGui;
  buildEnchantGui=function(panel){
    label(panel,10,8,'Enchantment Workshop');label(panel,10,22,'Choose equipment, then a standard enchant or tome');
    const candidates=inv.slots.map((s,i)=>s&&(ITEMS[s.id]?.durability||s.id===B.book)?{s,i}:null).filter(Boolean).slice(0,12);
    let selected=candidates.find(c=>c.i===inv.sel)||candidates[0]||null;
    const pick=el('select','search',{position:'absolute',left:g(10),top:g(38),width:g(238),height:g(20),fontSize:g(10)},panel);
    candidates.forEach(c=>{const o=el('option',null,null,pick,itemLabel(c.s.id)+' · slot '+(c.i+1));o.value=String(c.i);});
    if(selected)pick.value=String(selected.i);
    const list=el('div',null,{position:'absolute',left:g(10),top:g(64),width:g(240),height:g(150),overflowY:'auto',background:'#777',border:'1px solid #222'},panel);
    const draw=()=>{list.innerHTML='';const idx=Number(pick.value),st=inv.slots[idx],d=st&&ITEMS[st.id];
      label(panel,10,218,st?(st.id===B.book?'A blank book becomes an enchanted tome':'Selected: '+itemLabel(st.id)):'No enchantable item in inventory');
      const names=Object.keys(ENCHANTMENTS);
      names.forEach(name=>{const en=ENCHANTMENTS[name],eligible=canEnchantStack(st,name);const b=el('button','btn',{display:'block',width:'100%',margin:'2px 0',fontSize:'10px'},list,en.label+' · '+((st?.en?.[name]||0)+1));b.disabled=!eligible;b.onclick=()=>{const old=inv.sel;inv.sel=idx;const ok=enchantHeld(name,guiData);inv.sel=old;if(ok)buildGui();};});
      const tomes=inv.slots.map((s,i)=>s?.id&&ITEMS[s.id]?.enchantedBook?{s,i}:null).filter(Boolean);
      if(tomes.length){const hr=el('div',null,{padding:'3px',color:'#fff',fontSize:'10px'},list,'Enchanted tomes');tomes.forEach(t=>{const b=el('button','btn',{display:'block',width:'100%',margin:'2px 0',fontSize:'10px'},list,ITEMS[t.s.id].label);b.onclick=()=>{const target=inv.slots[idx],book=ITEMS[t.s.id],name=book.enchant;if(!target||!canEnchantStack(target,name)||target.id===B.book){toast('Choose compatible equipment');return;}if(target.en?.[name]&&name==='silk_touch'&&target.en?.fortune){toast('Conflicting enchantment');return;}target.en=target.en||{};target.en[name]=Math.min(ENCHANTMENTS[name].max,(target.en[name]||0)+(t.s.en?.[name]||1));if(player.mode!=='creative'){if(--inv.slots[t.i].count<=0)inv.slots[t.i]=null;}onInventoryChange();sfx.xp();buildGui();};});}
    };
    pick.onchange=draw;draw();
  };

  // Visual repairs and block atlas mappings.
  makeTile('life_enchant_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.abs(x-7.5)+Math.abs(y-7.5);P(x,y,d<3?[245,220,120]:d<5?[80,170,185]:vary([72,52,74],R,18));}});
  makeTile('life_enchant_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=y<3?[116,55,46]:[40,42,53];if(y>=3&&((x+y)%7<2))c=[92,172,180];if(x===1||x===14)c=[22,24,34];P(x,y,vary(c,R,10));}});
  makeTile('life_brew_stand',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const stem=x>=7&&x<=8&&y>3&&y<15,base=y>=13&&x>=3&&x<=12,arm=y>=6&&y<=8&&((x>=2&&x<=6)||(x>=9&&x<=13));P(x,y,stem||arm||base?[188,165,102]:[0,0,0],stem||arm||base?255:0);}});
  makeTile('life_mushroom_cap',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const spots=[[3,4],[11,3],[7,8],[13,11],[2,12]].some(([a,b])=>(x-a)**2+(y-b)**2<2);P(x,y,spots?[245,236,220]:vary(y<11?[188,65,58]:[125,45,42],R,14));}});
  makeTile('life_mushroom_stem',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(x<2||x>13?[170,157,139]:[224,211,186],R,12));});
  makeTile('life_tnt_side',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=y<3||y>12?[120,112,100]:[190,48,40];if(y>=6&&y<=10)c=[242,238,220];P(x,y,c);if(y>=7&&y<=9&&x>=4&&x<=11)P(x,y,[42,36,32]);}});
  makeTile('life_tnt_top',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,(x<2||y<2||x>13||y>13)?[108,96,84]:[194,58,45]);});
  makeTile('life_vine',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const stem=(x===3||x===4||x===10||x===11)&&((y+x)%6<4),leaf=(x>4&&x<10&&y%5<2&&x%3===0);P(x,y,stem||leaf?vary([48,112,45],R,20):[0,0,0],stem||leaf?255:0);}});
  makeTile('life_fire',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const flame=y>3&&Math.sin(x*1.7+y*.6)>.05+(y/16)*.4;P(x,y,flame?(y<7?[255,224,90]:y<12?[255,115,25]:[190,40,10]):[0,0,0],flame?220:0);}});
  makeTile('life_note_block',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y<3?[135,82,43]:[116,69,38]);for(let x=3;x<13;x++)P(x,6,[225,178,112]);});
  makeTile('life_arrow',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const shaft=Math.abs(y-8)<=1&&x>2&&x<14,head=x>=11&&Math.abs(y-8)<=Math.max(0,14-x),tail=x<5&&((x+y)%4===0);P(x,y,shaft?[174,139,82]:head?[192,190,180]:tail?[220,220,215]:[0,0,0],shaft||head||tail?255:0);}});
  if(B.enchanting_table){BLOCKS[B.enchanting_table].tex={top:'life_enchant_top',side:'life_enchant_side',bottom:'obsidian'};}
  if(B.brewing_stand){BLOCKS[B.brewing_stand].tex={all:'life_brew_stand'};}
  if(B.mushroom_cap){BLOCKS[B.mushroom_cap].tex={top:'life_mushroom_cap',side:'life_mushroom_cap',bottom:'life_mushroom_stem'};}
  if(B.mushroom_stem){BLOCKS[B.mushroom_stem].tex={all:'life_mushroom_stem'};}
  if(B.tnt){BLOCKS[B.tnt].tex={top:'life_tnt_top',bottom:'life_tnt_top',side:'life_tnt_side'};}
  if(B.vine){BLOCKS[B.vine].tex={all:'life_vine'};BLOCKS[B.vine].cutout=true;BLOCKS[B.vine].opaque=false;BLOCKS[B.vine].plant=false;BLOCKS[B.vine].model='vine';}
  if(B.fire){BLOCKS[B.fire].tex={all:'life_fire'};BLOCKS[B.fire].cutout=true;BLOCKS[B.fire].opaque=false;}
  if(B.note_block){BLOCKS[B.note_block].tex={all:'life_note_block'};}

  // Item icons for the pantry ingredients.
  for(const [name,col] of [['beetroot',[160,48,62]],['salt',[235,235,220]],['pufferfish',[240,160,55]],['rabbit_foot',[190,145,120]],['echo_shard',[80,190,205]],['chorus_fruit',[155,90,190]],['tropical_fish',[60,170,190]],['minecart',[120,125,130]],['rail_item',[130,132,137]],['powered_rail_item',[210,150,55]],['detector_rail_item',[190,80,65]],['activator_rail_item',[180,70,45]],['enchanted_book',[125,65,180]],['mooshroom_spawn_egg',[190,65,65]],['axolotl_spawn_egg',[225,140,175]]])makeTile('item_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const inside=Math.abs(x-8)+Math.abs(y-8)<8;P(x,y,inside?vary(col,R,24):[0,0,0],inside?255:0);}});
  // Stronghold plan lives in the procedural generator, while mob models are appended here.
  MOB_DEFS.mooshroom={hp:10,w:.55,h:1.35,speed:1.6,color:[188,72,68],food:'wheat',passive:true,loot:[[B.raw_beef,1,3],[B.leather,0,2]],rareSpawnOnly:true};
  MOB_DEFS.axolotl={hp:14,w:.28,h:.38,speed:1.9,color:[220,140,174],food:'raw_fish',passive:true,aquatic:true,fireImmune:false,loot:[[B.raw_fish,0,1]],rareSpawnOnly:true};
  addItem(1580,'mooshroom_spawn_egg','Mooshroom Spawn Egg',{stack:64,icon:'mooshroom_spawn_egg',spawn:'mooshroom'});
  addItem(1581,'axolotl_spawn_egg','Axolotl Spawn Egg',{stack:64,icon:'axolotl_spawn_egg',spawn:'axolotl'});
  if(CREATIVE_TABS?.[3])CREATIVE_TABS[3].items.push(1500,1501,1502,1503,1504,1510,1511,1512,1513,1514,1515,1516,...potions.map((_,i)=>1560+i),1580,1581,...allEnchantNames.map((_,i)=>1590+i));
  MOB_SPECS.mooshroom={parts:[
    {id:'body',pivot:[0,9,0],box:[-6,0,-8,12,9,16],c:[184,65,62]},
    {id:'head',pivot:[0,16,8],box:[-4,-4,0,8,8,6],c:[190,76,70]},
    {id:'muzzle',parent:'head',pivot:[0,0,6],box:[-3,-3,0,6,3,1],c:[218,156,140]},
    {id:'mushroom0',pivot:[-3,18,0],box:[-3,0,-3,6,2,6],c:[190,62,55]},
    {id:'mushroom1',pivot:[3,16,-4],box:[-3,0,-3,6,2,6],c:[190,62,55]},
    ...[[4,7,0],[-4,7,Math.PI],[4,-6,Math.PI],[-4,-6,0]].map(([x,z,ph],i)=>({id:'leg'+i,pivot:[x,9,z],box:[-2,-9,-2,4,9,4],c:[170,65,60],limb:{phase:ph}}))
  ]};
  MOB_SPECS.axolotl={scale:.62,parts:[
    {id:'body',pivot:[0,5,0],box:[-3,0,-6,6,5,12],c:[220,135,174]},
    {id:'head',pivot:[0,8,5],box:[-4,-3,0,8,6,6],c:[232,160,188]},
    {id:'tail',pivot:[0,5,-6],box:[-1,-2,-6,2,4,6],c:[236,132,180],limb:{axis:'x',amp:.35,idle:true}},
    ...[[-4,9,2],[4,9,2]].map(([x,y,z],i)=>({id:'gill'+i,pivot:[x,y,z],box:[-1,-1,-3,2,2,6],c:[240,75,120]})),
    ...[[2,4,3],[-2,4,3],[2,4,-3],[-2,4,-3]].map(([x,y,z],i)=>({id:'leg'+i,pivot:[x,y,z],box:[-.8,-2,-1,1.6,2,2],c:[228,120,164],limb:{axis:'x',amp:.45,phase:i*Math.PI/2}}))
  ]};
  // Add more robust skins to the existing entity texture pass.
  const oldEntityTextures=buildEntityTextures;
  buildEntityTextures=function(){oldEntityTextures();
    for(const [name,col] of [['mooshroom',[190,72,68]],['axolotl',[220,140,174]]])makeTile('mob_'+name,(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const eye=(y>=5&&y<=7&&(x===4||x===11));const fin=(y<5&&(x<3||x>12));P(x,y,eye?[28,22,28]:fin?[242,90,140]:vary(col,R,18));}});
  };
  const oldTextures=buildTextures;
  buildTextures=function(){oldTextures();};

  // Spawn the new passive species in appropriate habitats, never in generic spawn roulette.
  const oldPassive=spawnPassiveChunks;
  spawnPassiveChunks=function(){const hidden=[];for(const [k,d] of Object.entries(MOB_DEFS))if(d.rareSpawnOnly){hidden.push([k,d]);delete MOB_DEFS[k];}try{oldPassive();}finally{for(const [k,d] of hidden)MOB_DEFS[k]=d;}
    if(!world.features||world.features.animals!==false){
      const cands=[...world.chunks.values()].filter(c=>c?.meshed&&!c.dirty);
      for(const c of cands){const x=c.cx*16+8,z=c.cz*16+8,bi=gen.biomeAt(x,z),h=gen.heightAt(x,z);
        if(bi===13&&Math.random()<.025&&!entities.some(e=>e.kind==='mooshroom'&&Math.hypot(e.pos.x-x,e.pos.z-z)<32))spawnMob('mooshroom',x+.5,h+1,z+.5,{persistent:false});
        if((bi===5||bi===6||bi===7)&&Math.random()<.05){for(let k=0;k<8;k++){const ax=x+(Math.random()-.5)*14,az=z+(Math.random()-.5)*14;for(let ay=Math.max(2,Math.floor(h)+1);ay<Math.min(SEA,CH-2);ay++){const id=world.getBlock(Math.floor(ax),ay,Math.floor(az));if(BLOCKS[id]?.fluid==='water'&&world.getBlock(Math.floor(ax),ay+1,Math.floor(az))===B.water){spawnMob('axolotl',ax,ay,az,{persistent:false});k=8;break;}}}}
      }
    }
  };

  // Note blocks: right-click cycles pitch, ordinary click plays. Redstone rising edge plays too.
  const notePitches=world.notePitches||(world.notePitches={});let lastNotePower=new Map();
  function playNote(x,y,z,pitch){const freq=440*Math.pow(2,((pitch|0)-12)/12);try{const AC=window.AudioContext||window.webkitAudioContext;const ac=window.__mcNoteAudio||(window.__mcNoteAudio=new AC());if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),gain=ac.createGain();o.type='sine';o.frequency.value=freq;gain.gain.setValueAtTime(.0001,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.18,ac.currentTime+.015);gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.28);o.connect(gain);gain.connect(ac.destination);o.start();o.stop(ac.currentTime+.3);}catch(e){}for(let i=0;i<4;i++)emitParticle(x+.5,y+1.1,z+.5,(Math.random()-.5)*.7,.5+Math.random()*.5,(Math.random()-.5)*.7,TEX.glowstone,.06,.55);}
  const oldTryPlace=tryPlace;
  tryPlace=function(repeat=false){
    if(!repeat&&target&&target.id===B.note_block){const k=posKey(target.x,target.y,target.z),v=((notePitches[k]||0)+(player.sneaking?1:0))%25;if(player.sneaking){notePitches[k]=v;toast('Note pitch: '+v);}else playNote(target.x,target.y,target.z,v);return true;}
    if(!repeat&&inv.heldId()===1504&&target&&BLOCKS[target.id]?.rail){const x=target.x+.5,y=target.y+.13,z=target.z+.5;createMinecart(x,y,z);if(player.mode==='survival')inv.consumeHeld();return true;}
    return oldTryPlace(repeat);
  };
  const baseIsRedstoneBlock=isRedstoneBlock;
  isRedstoneBlock=function(id){return id===B.note_block||baseIsRedstoneBlock(id);};
  const oldRedstoneCell=redstoneCell;
  redstoneCell=function(x,y,z,key){const r=oldRedstoneCell(x,y,z,key);const id=world.getBlock(x,y,z);if(id===B.note_block){const p=adjacentPower(x,y,z)>0,k=posKey(x,y,z),prev=lastNotePower.get(k)||false;if(p&&!prev)playNote(x,y,z,notePitches[k]||0);lastNotePower.set(k,p);}return r;};

  // Minecarts are lightweight rideable entities. They follow contiguous track, accelerate on powered rail,
  // brake on ordinary downhill/flat track, and can be mounted/dismounted with R.
  const minecarts=[];const cartGeo=new THREE.BoxGeometry(1,1,1),cartMat=new THREE.MeshLambertMaterial({color:0x777b80}),wheelMat=new THREE.MeshLambertMaterial({color:0x28282b});
  const basePowerAt=powerAt;
  powerAt=function(x,y,z,fromX=null,fromZ=null){if(world.getBlock(x,y,z)===B.detector_rail&&world.minecartDetector?.has(posKey(x,y,z)))return 15;return basePowerAt(x,y,z,fromX,fromZ);};
  function createMinecart(x,y,z){const g=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(.85,.28,.65),cartMat);body.position.y=.25;g.add(body);const rim=new THREE.Mesh(new THREE.BoxGeometry(.78,.14,.58),new THREE.MeshLambertMaterial({color:0x9ca1a5}));rim.position.y=.45;g.add(rim);for(const sx of [-.32,.32])for(const sz of [-.25,.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.08,8),wheelMat);w.rotation.z=Math.PI/2;w.position.set(sx,.12,sz);g.add(w);}g.position.set(x,y,z);scene.add(g);const cart={g,pos:new THREE.Vector3(x,y,z),dir:new THREE.Vector3(1,0,0),speed:0,rider:false};minecarts.push(cart);return cart;}
  function isRail(x,y,z){for(const yy of [y,y-1,y+1]){const id=world.getBlock(x,yy,z);if(BLOCKS[id]?.rail)return {id,y:yy};}return null;}
  function cartTick(dt){const previous=world.minecartDetector||new Set(),present=new Set();for(let i=minecarts.length-1;i>=0;i--){const c=minecarts[i],cx=Math.floor(c.pos.x),cz=Math.floor(c.pos.z),track=isRail(cx,Math.floor(c.pos.y)-1,cz);if(!track){if(c.rider){c.rider=false;player.minecart=null;toast('Minecart left the rails');}c.speed=0;c.pos.y-=dt*4;if(c.pos.y< -10){scene.remove(c.g);minecarts.splice(i,1);continue;}}
      else {c.pos.y=track.y+.16;const railId=world.getBlock(cx,track.y,cz),railKey=posKey(cx,track.y,cz);if(railId===B.detector_rail)present.add(railKey);const powered=railId===B.powered_rail&&adjacentPower(cx,track.y,cz)>0;if(powered)c.speed=Math.min(9,c.speed+dt*5);else c.speed*=Math.pow(.28,dt);if(Math.abs(c.speed)<.06)c.speed=0;if(railId===B.activator_rail&&adjacentPower(cx,track.y,cz)>0&&c.rider){c.rider=false;player.minecart=null;toast('Activator rail dismounted you');}
        const aheadX=Math.floor(c.pos.x+c.dir.x*.7),aheadZ=Math.floor(c.pos.z+c.dir.z*.7);const next=isRail(aheadX,track.y,aheadZ);
        if(!next&&Math.abs(c.speed)>.1){const axes=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dz])=>isRail(cx+dx,track.y,cz+dz));if(axes.length){const a=axes[0];c.dir.set(a[0],0,a[1]);}else c.speed*=.7;}
        const input=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0);if(c.rider)c.speed=clamp(c.speed+input*dt*4,-5,9);
        c.pos.addScaledVector(c.dir,c.speed*dt);
      }
      c.g.position.copy(c.pos);c.g.rotation.y=Math.atan2(c.dir.x,c.dir.z);if(c.rider){player.pos.set(c.pos.x,c.pos.y+.75,c.pos.z);player.vel.set(0,0,0);}
    }
    world.minecartDetector=present;for(const k of new Set([...previous,...present]))if(previous.has(k)!==present.has(k)){const [x,y,z]=k.split(',').map(Number);wakeRedstone(x,y,z);for(const [dx,dy,dz] of FLUID_DIR)wakeRedstone(x+dx,y+dy,z+dz);}
  }
  function nearestCart(){let best=null,bd=3.2*3.2;for(const c of minecarts){const d=c.pos.distanceToSquared(player.pos);if(d<bd){best=c;bd=d;}}return best;}
  addEventListener('keydown',e=>{if(e.code==='KeyR'&&gameState==='playing'&&!guiOpen){const c=player.minecart?minecarts.find(v=>v===player.minecart):nearestCart();if(player.minecart){player.minecart.rider=false;player.minecart=null;player.pos.x+=.8;toast('Dismounted');}else if(c){c.rider=true;player.minecart=c;toast('Minecart mounted · W/S accelerate · R dismount');} }});
  const oldUpdateEntities=updateEntities;
  updateEntities=function(dt){oldUpdateEntities(dt);for(const e of entities){if(e.tinyT>0)e.tinyT=Math.max(0,e.tinyT-dt);if(e.fireT>0){e.fireT-=dt;e.fireClock=(e.fireClock||0)+dt;if(e.fireClock>=1){e.fireClock=0;hurtMob(e,1);}}}cartTick(dt);};
  // Rail geometry is a visible pair of iron bars with sleeper ties, not a full collision cube.

  // A genuinely animated first-person bow: the limbs flex, string pulls back
  // into a visible nock, and the arrow is aligned with the shot direction.
  const oldHeldMeshFor=heldMeshFor;
  heldMeshFor=function(id){
    if(id!==B.bow)return oldHeldMeshFor(id);
    if(held.cache.has(id))return held.cache.get(id);
    const g=new THREE.Group(),wood=new THREE.MeshLambertMaterial({color:0x986039}),woodLight=new THREE.MeshLambertMaterial({color:0xb27a43}),cordMat=new THREE.MeshBasicMaterial({color:0xe6dfc9}),shaftMat=new THREE.MeshLambertMaterial({color:0xb58a55}),tipMat=new THREE.MeshLambertMaterial({color:0xc7d0d5,metalness:.25}),featherMat=new THREE.MeshLambertMaterial({color:0xe7e2d4,side:THREE.DoubleSide});
    const up=new THREE.Vector3(0,1,0),beamGeo=new THREE.CylinderGeometry(.034,.043,1,7),stringGeo=new THREE.CylinderGeometry(.006,.006,1,5);
    const makeBeam=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);g.add(m);return m;};
    const limbs=[makeBeam(beamGeo,wood),makeBeam(beamGeo,woodLight),makeBeam(beamGeo,wood),makeBeam(beamGeo,woodLight)];
    const grip=new THREE.Mesh(new THREE.BoxGeometry(.105,.22,.105),wood);grip.position.set(.205,0,.005);g.add(grip);
    const gripWrap=new THREE.Mesh(new THREE.BoxGeometry(.112,.075,.112),new THREE.MeshLambertMaterial({color:0x493126}));gripWrap.position.set(.205,0,.007);g.add(gripWrap);
    const strings=[makeBeam(stringGeo,cordMat),makeBeam(stringGeo,cordMat)];
    const arrow=new THREE.Group();
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.016,.021,.82,7),shaftMat);shaft.rotation.x=Math.PI/2;arrow.add(shaft);
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.047,.17,6),tipMat);tip.rotation.x=-Math.PI/2;tip.position.z=-.485;arrow.add(tip);
    const nock=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,.045),wood);nock.position.z=.40;arrow.add(nock);
    for(let axis=0;axis<2;axis++){const f=new THREE.Mesh(new THREE.PlaneGeometry(.13,.12),featherMat);f.position.z=.30;if(axis===0)f.rotation.x=Math.PI/2;arrow.add(f);}
    arrow.visible=false;g.add(arrow);
    g.userData.bowRig={limbs,strings,arrow,up,draw:0};
    const out={mesh:g,kind:'item'};held.cache.set(id,out);return out;
  };
  held.cache.delete(B.bow);
  const oldRenderHeld=renderHeld;
  const bowBeamFromTo=(mesh,a,b,up)=>{const delta=new THREE.Vector3().subVectors(b,a),len=delta.length();mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,delta.normalize());mesh.scale.set(1,Math.max(.001,len),1);};
  function updateBowRig(){
    if(inv.heldId()!==B.bow||!held.mesh?.userData?.bowRig||cameraMode>0)return;
    const rig=held.mesh.userData.bowRig,now=performance.now(),step=rig.lastFrame?Math.min(.06,Math.max(0,(now-rig.lastFrame)/1000)):0;rig.lastFrame=now;
    const drawing=!!(mouse.right&&gameState==='playing');
    rig.displayDraw=drawing?Math.min(1,(rig.displayDraw||0)+step):clamp(combat.draw||0,0,1);
    const d=clamp(Math.max(combat.draw||0,rig.displayDraw||0),0,1),bend=.19+.29*d,pull=.025+.66*d;
    const top=new THREE.Vector3(-.025,.60,-.015-.075*d),topMid=new THREE.Vector3(bend*.82,.34,-.012),upperGrip=new THREE.Vector3(.205,.105,0);
    const lowerGrip=new THREE.Vector3(.205,-.105,0),bottomMid=new THREE.Vector3(bend*.82,-.34,-.012),bottom=new THREE.Vector3(-.025,-.60,-.015-.075*d);
    bowBeamFromTo(rig.limbs[0],top,topMid,rig.up);bowBeamFromTo(rig.limbs[1],topMid,upperGrip,rig.up);
    bowBeamFromTo(rig.limbs[2],lowerGrip,bottomMid,rig.up);bowBeamFromTo(rig.limbs[3],bottomMid,bottom,rig.up);
    const nock=new THREE.Vector3(-.025,0,pull);
    bowBeamFromTo(rig.strings[0],top,nock,rig.up);bowBeamFromTo(rig.strings[1],nock,bottom,rig.up);
    rig.arrow.visible=d>.015||drawing;rig.arrow.position.set(-.025,0,pull+.02);rig.arrow.scale.set(1,1,1);rig.draw=d;
    rig.arrow.rotation.x=.015*Math.sin(d*Math.PI);
  }
  // Animate the bow before drawing its held-item scene. This ensures the same frame
  // shows the flexing limbs, pulled string and nocked arrow at the current draw strength.
  renderHeld=function(){updateBowRig();oldRenderHeld();};

  // Hand-painted arrow sprite, used by the inventory and held-item voxel model.
  if(ITEMS[B.arrow])ITEMS[B.arrow].icon='life_arrow';
  makeTile('item_life_arrow',(P)=>{const {line,poly}=pixelOps(P);line(3,12,11,4,[99,70,43],2);line(4,12,12,4,[217,181,121]);poly([[10,2],[15,1],[13,6],[11,5]], [193,201,204],[82,91,96]);poly([[2,10],[5,11],[4,15]], [233,231,219],[112,105,90]);poly([[5,12],[7,13],[6,15]], [209,65,54],[91,40,40]);P(10,4,[255,244,190]);});

  // Projectiles use a correctly aligned 3D shaft, pointed head and two crossing fletch planes.
  // This avoids the old atlas-UV stretch on the arrow's thin rectangular prism.
  const oldSpawnArrow=spawnArrow;
  spawnArrow=function(x,y,z,vx,vy,vz,owner='player'){
    const en=inv.held()?.en||{};if(owner==='player'&&en.power>0){const m=1+en.power*.18;vx*=m;vy*=m;vz*=m;}
    const e=oldSpawnArrow(x,y,z,vx,vy,vz,owner);if(e&&owner==='player'&&(en.boomerang||0)>0)e.boomerang=true;if(e&&owner==='player'&&(en.flame||0)>0)e.flameArrow=true;if(!e||owner!=='player')return e;
    scene.remove(e.mesh);const g=new THREE.Group(),wood=new THREE.MeshLambertMaterial({color:0x987044}),metal=new THREE.MeshStandardMaterial({color:0xc9d1d6,metalness:.55,roughness:.42}),feather=new THREE.MeshLambertMaterial({color:0xe9e2d0,side:THREE.DoubleSide});
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.018,.024,.86,8),wood);shaft.rotation.x=Math.PI/2;g.add(shaft);
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.064,.21,7),metal);tip.rotation.x=Math.PI/2;tip.position.z=.535;g.add(tip);
    for(let axis=0;axis<2;axis++){const f=new THREE.Mesh(new THREE.PlaneGeometry(.14,.13),feather);f.position.z=-.34;if(axis===0)f.rotation.x=Math.PI/2;g.add(f);}
    const collar=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,.055,7),metal);collar.rotation.x=Math.PI/2;collar.position.z=.39;g.add(collar);
    g.position.set(x,y,z);scene.add(g);e.mesh=g;return e;
  };

  // Boomerang arrows curve back after their outbound pass and are recoverable.
  const baseTickProjectiles=tickProjectiles;
  tickProjectiles=function(dt){for(const e of projectiles)if(e.boomerang&&e.age>.45){const d=player.pos.clone().add(new THREE.Vector3(0,1,0)).sub(e.pos);if(d.lengthSq()<1.8*1.8){e._returned=true;}else e.vel.copy(d.normalize().multiplyScalar(Math.min(25,10+e.age*3)));}baseTickProjectiles(dt);for(const e of [...projectiles]){if(e.flameArrow&&!e.flameDone&&e.age>=30){e.flameDone=true;for(const mob of entities)if(!mob.dead&&!MOB_DEFS[mob.kind].fireImmune&&mob.pos.distanceToSquared(e.pos)<.9)mob.fireT=Math.max(mob.fireT||0,4);}if(e.boomerang&&(e._returned||e.pos.distanceToSquared(player.pos)<1.8*1.8)){if(player.mode!=='creative')inv.add(B.arrow,1);removeArrow(e);}}};
  const baseMobScale=mobScale;mobScale=function(e){const scale=baseMobScale(e);return e.tinyT>0?scale*.48:scale;};
  const baseHurtMob=hurtMob;hurtMob=function(e,amount,...rest){const wasDead=!!e?.dead,result=baseHurtMob(e,amount,...rest),en=inv.held()?.en||{};if(e&&!e.dead){if(en.yoink>0){const d=player.pos.clone().sub(e.pos);if(d.lengthSq()>0){d.normalize();e.vel.x+=d.x*(2+en.yoink);e.vel.z+=d.z*(2+en.yoink);}}if(en.tiny_world>0)e.tinyT=Math.max(e.tinyT||0,12);}if(e&&!wasDead&&e.dead){const loot=MOB_DEFS[e.kind]?.loot||[],first=loot[0],id=typeof first?.[0]==='number'?first[0]:B[first?.[0]];if(en.looting>0&&Number.isInteger(id)&&id>0)spawnItem(id,Math.max(1,en.looting),e.pos.x,e.pos.y+.4,e.pos.z,true);if(player.effects?.luck>0&&Number.isInteger(id)&&id>0&&Math.random()<.55)spawnItem(id,1,e.pos.x+.2,e.pos.y+.5,e.pos.z+.2,true);}return result;};
  // Mooshrooms can be milked/bowled and sheared; axolotls accept fish and can be bred.
  const baseMobUse=mobUse;
  mobUse=function(actor,mob){if(mob&&!mob.dead&&mob.kind==='mooshroom'){const id=actor.held;if(id===B.bucket){actor.consume();actor.give(B.milk_bucket,1);sfx.pop();return true;}if(id===B.bowl){actor.consume();actor.give(B.mushroom_stew,1);sfx.pop();return true;}if(id===B.shears){actor.consume();for(let i=0;i<5;i++)spawnItem(Math.random()<.5?B.red_mushroom:B.brown_mushroom,1,mob.pos.x,mob.pos.y+1,mob.pos.z,true);const x=mob.pos.x,y=mob.pos.y,z=mob.pos.z;removeMob(mob);spawnMob('cow',x,y,z,{persistent:true});return true;}}if(mob&&!mob.dead&&mob.kind==='axolotl'&&actor.held===B.raw_fish){if(mob.love>0){actor.toast('The axolotl is already in love');return true;}mob.love=30;actor.consume();actor.toast('The axolotl is ready to breed');return true;}return baseMobUse(actor,mob);};

  // A few chaotic enchantments have actual, bounded gameplay effects.
  const baseUpdatePlayerForEnchants=updatePlayer;
  updatePlayer=function(dt){baseUpdatePlayerForEnchants(dt);const en=inv.held()?.en||{};if(en.bounce>0&&player.onGround&&keys.has('Space'))player.vel.y=Math.max(player.vel.y,7+en.bounce*2);if(en.confetti>0&&Math.random()<.22)emitParticle(player.pos.x,player.pos.y+1,player.pos.z,(Math.random()-.5)*2,1,(Math.random()-.5)*2,TEX.glowstone,.07,.7);if(en.phase_walk>0&&player.onGround){const dx=-Math.sin(player.yaw),dz=-Math.cos(player.yaw),x=Math.floor(player.pos.x+dx*.9),z=Math.floor(player.pos.z+dz*.9),y=Math.floor(player.pos.y);if(world.getBlock(x,y,z)>0&&world.getBlock(x,y+1,z)===0&&world.getBlock(x,y+2,z)===0&&isSolidAt(x,y-1,z)){player.pos.x=x+.5;player.pos.z=z+.5;}}};
  // Mending diverts nearby XP into the held item's durability before adding the remainder to player XP.
  const baseTickXP=tickXP;tickXP=function(dt){const st=inv.held(),d=st&&ITEMS[st.id];if(st?.en?.mending>0&&d?.durability&&(st.d??d.durability)<d.durability){for(const orb of [...xpOrbs])if(orb.pos.distanceToSquared(player.pos)<.7){const need=d.durability-(st.d??d.durability),repair=Math.min(need,Math.floor(orb.value*2));if(repair>0){st.d=(st.d??d.durability)+repair;orb.value-=repair/2;if(orb.value<.5){removeXP(orb);}onInventoryChange();}}}baseTickXP(dt);};
  const baseUpdateItemsForEnchant=updateItems;
  updateItems=function(dt){const en=inv.held()?.en||{};if(en.magnetism>0){for(const e of itemEntities){if(e.pos.distanceToSquared(player.pos)<64&&inventoryRoomFor(e.id))e.fly=e.fly||.0001;}}baseUpdateItemsForEnchant(dt);};
  const baseBreakBlockForEnchant=breakBlock;
  breakBlock=function(x,y,z){const id=world.getBlock(x,y,z),en=inv.held()?.en||{};if(en.midas_touch>0&&id>0&&id!==B.bedrock&&id!==B.chest&&Math.random()<.35){const r=baseBreakBlockForEnchant(x,y,z);spawnItem(B.gold_nugget,1,x+.5,y+.5,z+.5);return r;}return baseBreakBlockForEnchant(x,y,z);};
  const baseBreakTime=breakTime;breakTime=function(id){const t=baseBreakTime(id);return player.effects?.haste>0?t*.55:t;};

  // Restore minecarts from saved metadata whenever a world is started.
  const baseStartWorld=startWorld;
  startWorld=function(seed,state,keepChunks){for(const c of minecarts)scene.remove(c.g);minecarts.length=0;const r=world.minecartRecords||[];const out=baseStartWorld(seed,state,keepChunks);for(const c of r)if(Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.z)){const m=createMinecart(c.x,c.y,c.z);m.dir.set(c.dx||1,0,c.dz||0);m.speed=Number.isFinite(c.speed)?c.speed:0;}return out;};

  const oldSaveWorld=saveWorld;
  saveWorld=function(){world.minecartRecords=minecarts.map(c=>({x:c.pos.x,y:c.pos.y,z:c.pos.z,dx:c.dir.x,dz:c.dir.z,speed:c.speed}));return oldSaveWorld();};
  // Richer dropped-item and held-item models for the pantry and enchanted books.
  // Food models use distinct material palettes and layered silhouettes; inventory uses the 96px art above.
  const foodTextureCache=new Map(),bookTextureCache=new Map();
  function cachedTexture(cache,tileName){if(!cache.has(tileName)){const t=new THREE.CanvasTexture(TILE_CANVAS[tileName]);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;cache.set(tileName,t);}return cache.get(tileName);}
  const foodDetailMats={
    plate:new THREE.MeshStandardMaterial({color:0xd9d9d3,roughness:.45}),rim:new THREE.MeshStandardMaterial({color:0x8a9294,roughness:.42}),
    cream:new THREE.MeshLambertMaterial({color:0xf1e7ce}),gold:new THREE.MeshStandardMaterial({color:0xe4b74d,metalness:.18,roughness:.55}),
    green:new THREE.MeshLambertMaterial({color:0x4d9142}),red:new THREE.MeshLambertMaterial({color:0xb83e50}),
    dark:new THREE.MeshLambertMaterial({color:0x49352c}),glass:new THREE.MeshStandardMaterial({color:0x9dc6cf,transparent:true,opacity:.55,roughness:.16}),
  };
  function foodMaterial(name){const palette={berry_tart:0xc96c49,pumpkin_soup:0xd98735,beetroot_soup:0x92334f,baked_cod:0xc9a66e,baked_salmon:0xdc806f,apple_pie:0xd69a52,sweet_berry_bowl:0x774456,glow_berry_jam:0x9f3b65,mushroom_pie:0xc79b69,melon_juice:0xd76b83,cactus_fruit:0x8bb34d,honey_cookie:0xd3a45c,fish_and_chips:0xc89b59,rabbit_stew:0x9c7048,chicken_pot_pie:0xc9955b,corn:0xe6c75c,roasted_corn:0xc99645,cheese:0xe8c95f,cheese_wedge:0xe6bd4f,dumplings:0xe8d0a2,fried_egg:0xf1e7d1,omelet:0xe8b85d,sushi_roll:0x344c3e,seaweed_crisps:0x476e4e,golden_berry:0xe5bb40,nether_pepper:0xc94a42,chorus_custard:0xbba3dc,spiced_bread:0xb77c4c,trail_mix:0x8c6548,feast_platter:0xc99a5a};return new THREE.MeshStandardMaterial({color:palette[name]||0xb88954,roughness:.88,metalness:0});}
  function makeFoodItemModel(id){
    const i=id-1520,name=ITEMS[id]?.name||foods[i]?.[0],g=new THREE.Group(),mat=foodMaterial(name);
    const add=(geo,m=mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const mesh=new THREE.Mesh(geo,m);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);g.add(mesh);return mesh;};
    const ball=(r,m,x,y,z,sx=1,sy=1,sz=1)=>{const mesh=add(new THREE.SphereGeometry(r,10,7),m,x,y,z);mesh.scale.set(sx,sy,sz);return mesh;};
    const plate=()=>{add(new THREE.CylinderGeometry(.43,.45,.055,16),foodDetailMats.plate,0,-.06,0);add(new THREE.TorusGeometry(.36,.018,5,20),foodDetailMats.rim,0,-.026,0);};
    const bowl=()=>{const profile=[new THREE.Vector2(0,-.12),new THREE.Vector2(.18,-.12),new THREE.Vector2(.28,-.06),new THREE.Vector2(.34,.04),new THREE.Vector2(.36,.12),new THREE.Vector2(.31,.13),new THREE.Vector2(.27,.04),new THREE.Vector2(.18,-.015),new THREE.Vector2(0,-.015)];add(new THREE.LatheGeometry(profile,16),foodDetailMats.plate,0,.02,0);add(new THREE.CylinderGeometry(.265,.265,.025,16),mat,0,.135,0);add(new THREE.TorusGeometry(.33,.018,5,20),foodDetailMats.rim,0,.15,0);};
    const pie=(r=.34)=>{plate();add(new THREE.CylinderGeometry(r,r,.16,16),mat,0,.055,0);add(new THREE.TorusGeometry(r*.91,.027,5,16),foodDetailMats.gold,0,.14,0);};
    const berry=(x,y,z,m=foodDetailMats.red)=>ball(.09,m,x,y,z,.95,1,.95);
    const fish=(x=0,y=.09,z=0)=>{const b=ball(.24,mat,x,y,z,1.45,.36,.72);const tail=add(new THREE.ConeGeometry(.13,.22,4),foodDetailMats.gold,x-.38,y,z,0,0,Math.PI/2);tail.scale.set(.8,.65,.8);ball(.022,foodDetailMats.dark,x+.24,y+.065,z-.11);};
    if(i===0){pie(.33);for(const [x,z] of [[-.15,-.08],[.03,-.16],[.17,.02],[-.08,.13]])berry(x,.19,z);}
    else if(i===1||i===2||i===13||i===26){bowl();for(const [x,z] of [[-.13,-.05],[.08,-.12],[.15,.06]])ball(.045,i===1?foodDetailMats.gold:foodDetailMats.red,x,.17,z,1,.5,1);add(new THREE.ConeGeometry(.07,.13,5),foodDetailMats.green,.02,.23,.03);}
    else if(i===3||i===4){plate();fish();if(i===4)for(let k=-2;k<=2;k++)add(new THREE.BoxGeometry(.32,.012,.012),foodDetailMats.gold,0,.145,k*.045);}
    else if(i===5){pie(.37);for(let k=-2;k<=2;k++){const a=add(new THREE.BoxGeometry(.035,.018,.58),foodDetailMats.gold,k*.105,.155,0);a.rotation.y=.42;const b=add(new THREE.BoxGeometry(.58,.018,.035),foodDetailMats.gold,0,.157,k*.105);b.rotation.y=-.42;}}
    else if(i===6){bowl();for(const [x,z] of [[-.13,-.08],[.08,-.13],[.15,.06],[-.05,.13]])berry(x,.17,z);}
    else if(i===7){add(new THREE.CylinderGeometry(.19,.22,.42,12),foodDetailMats.glass,0,.13,0);add(new THREE.CylinderGeometry(.17,.18,.27,12),mat,0,.12,0);add(new THREE.CylinderGeometry(.105,.11,.07,10),foodDetailMats.gold,0,.38,0);add(new THREE.CylinderGeometry(.07,.07,.06,10),foodDetailMats.dark,0,.45,0);}
    else if(i===8||i===14){pie(.35);if(i===8){for(const [x,z] of [[-.13,-.1],[.12,-.06],[0,.13]])ball(.085,foodDetailMats.red,x,.19,z,.95,.48,.95);}else for(const x of [-.16,-.05,.06,.17])add(new THREE.BoxGeometry(.035,.018,.35),foodDetailMats.gold,x,.16,0);}
    else if(i===9){add(new THREE.CylinderGeometry(.18,.15,.38,12),foodDetailMats.glass,0,.12,0);add(new THREE.CylinderGeometry(.145,.14,.28,12),mat,0,.09,0);add(new THREE.CylinderGeometry(.10,.10,.045,10),foodDetailMats.cream,0,.34,0);add(new THREE.CylinderGeometry(.018,.018,.32,6),foodDetailMats.gold,.08,.43,0,0,0,-.25);}
    else if(i===10||i===24||i===25){ball(i===25?.21:.23,mat,0,.15,0,.78,1.12,.78);if(i===24){berry(-.1,.23,-.03,foodDetailMats.gold);berry(.1,.22,.03,foodDetailMats.gold);}if(i===25)add(new THREE.CylinderGeometry(.025,.035,.12,6),foodDetailMats.green,0,.41,0);}
    else if(i===11||i===20||i===21){add(new THREE.CylinderGeometry(.29,.29,.075,16),mat,0,.02,0);if(i===20){ball(.14,foodDetailMats.gold,.02,.10,0,1,.38,1);add(new THREE.TorusGeometry(.27,.012,4,16),foodDetailMats.cream,0,.07,0);}else if(i===21)add(new THREE.BoxGeometry(.27,.035,.06),foodDetailMats.green,0,.09,0);}
    else if(i===12||i===29){plate();fish(-.08,.08,0);for(let k=0;k<(i===29?6:4);k++){const fry=add(new THREE.BoxGeometry(.28,.07,.055),foodDetailMats.gold,.2,.07,-.19+k*.075);fry.rotation.z=k%2?.15:-.12;}if(i===29){ball(.13,foodDetailMats.red,.16,.08,.18);berry(-.22,.1,.2);}}
    else if(i===15||i===16){add(new THREE.CylinderGeometry(.14,.14,.62,10),mat,0,.08,0,Math.PI/2,0,0);for(let k=0;k<3;k++)add(new THREE.ConeGeometry(.11,.46,4),foodDetailMats.green,k*.09-.09,.03,.05,0,0,Math.PI/2);}
    else if(i===17||i===18){const w=add(new THREE.CylinderGeometry(.35,.35,.22,3),mat,0,.09,0,0,Math.PI/6,0);w.scale.z=.85;for(const [x,z] of [[-.08,-.08],[.12,.03]])ball(.035,foodDetailMats.gold,x,.18,z);}
    else if(i===19){for(const [x,z] of [[-.14,-.08],[.1,-.11],[0,.12]])ball(.16,mat,x,.09,z,1.25,.7,1);}
    else if(i===22){add(new THREE.CylinderGeometry(.23,.23,.24,12),foodDetailMats.dark,0,.08,0,Math.PI/2,0,0);add(new THREE.CylinderGeometry(.18,.18,.245,12),foodDetailMats.cream,0,.08,0,Math.PI/2,0,0);add(new THREE.CylinderGeometry(.075,.075,.25,10),mat,0,.08,0,Math.PI/2,0,0);}
    else if(i===23){for(let k=0;k<3;k++){const leaf=add(new THREE.BoxGeometry(.33,.025,.27),mat,(k-1)*.07,.08+k*.015,(k%2-.5)*.05);leaf.rotation.y=k*.6;}}
    else if(i===27){ball(.27,mat,0,.12,0,1.3,.72,.82);for(let k=-1;k<=1;k++)add(new THREE.BoxGeometry(.018,.012,.28),foodDetailMats.gold,k*.11,.31,0,0,0,.1);}
    else if(i===28){for(let k=0;k<8;k++)ball(.065,k%3===0?foodDetailMats.red:k%3===1?foodDetailMats.gold:foodDetailMats.dark,Math.cos(k*2.4)*.18,.02+(k%3)*.055,Math.sin(k*2.4)*.18,1.1,.8,1);}
    else {add(new THREE.BoxGeometry(.42,.14,.32),mat,0,.06,0);}
    g.scale.setScalar(.76);g.userData.mat=mat;return g;
  }
  const bookDetailCache=new Map();
  function makeEnchantedBookModel(id){
    const item=ITEMS[id],name=item?.enchant||'mending',cover=bookColors[name]||[112,72,156],g=new THREE.Group();let texture=bookTextureCache.get(name);if(!texture){texture=new THREE.CanvasTexture(bookFaceCanvas(name));texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;bookTextureCache.set(name,texture);}
    if(!bookDetailCache.has(name))bookDetailCache.set(name,{pages:new THREE.MeshStandardMaterial({color:0xe8dfc7,roughness:.95}),spine:new THREE.MeshStandardMaterial({color:0x30252a,roughness:.82}),foil:new THREE.MeshStandardMaterial({color:0xe8c66c,metalness:.48,roughness:.35}),front:new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide})});
    const shared=bookDetailCache.get(name),pages=shared.pages,spineMat=shared.spine,foil=shared.foil,frontMat=shared.front,coverMat=new THREE.MeshStandardMaterial({color:new THREE.Color(cover[0]/255,cover[1]/255,cover[2]/255),roughness:.7});
    const add=(geo,mat,x,y,z)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);g.add(mesh);return mesh;};
    add(new THREE.BoxGeometry(.46,.58,.12),pages,0,0,0);add(new THREE.BoxGeometry(.50,.64,.045),coverMat,0,0,.077);add(new THREE.BoxGeometry(.50,.64,.045),coverMat,0,0,-.077);add(new THREE.BoxGeometry(.075,.66,.16),spineMat,-.22,0,0);
    add(new THREE.PlaneGeometry(.43,.57),frontMat,0,0,.102);
    for(const [x,y] of [[-.19,-.25],[.19,-.25],[-.19,.25],[.19,.25]])add(new THREE.BoxGeometry(.055,.035,.012),foil,x,y,.105);
    const clasp=add(new THREE.BoxGeometry(.028,.19,.018),foil,.17,-.12,.11);clasp.rotation.z=-.18;
    g.scale.setScalar(.78);g.userData.mat=coverMat;return g;
  }
  const previousHeldMeshFor=heldMeshFor;
  heldMeshFor=function(id){if(id>=1590&&id<1590+allEnchantNames.length&&ITEMS[id]?.enchantedBook){if(held.cache.has(id))return held.cache.get(id);const out={mesh:makeEnchantedBookModel(id),kind:'item'};held.cache.set(id,out);return out;}return previousHeldMeshFor(id);};
  const baseMakeItemVisual=makeItemVisual;
  makeItemVisual=function(id,count){
    if(id>=1520&&id<1550)return makeFoodItemModel(id);
    if(id>=1590&&id<1590+allEnchantNames.length&&ITEMS[id]?.enchantedBook)return makeEnchantedBookModel(id);
    return baseMakeItemVisual(id,count);
  };

  // Better trade cards with real item icons, availability and remaining stock.
  buildTradeGui=function(panel,e){label(panel,10,7,'Villager Market');label(panel,10,20,'Select an offer · stock is limited');TRADE_OFFERS.forEach((r,i)=>{const y=38+i*27,card=el('div',null,{position:'absolute',left:g(8),top:g(y),width:g(262),height:g(24),background:'#7b7b7b',border:'1px solid #292929',boxShadow:'inset 1px 1px #aaa'},panel);const a=el('img',null,{position:'absolute',left:g(4),top:g(4),width:g(16),height:g(16)},card);a.src=iconURL(B[r[0]]);label(card,24,6,r[1]+' '+itemLabel(B[r[0]]));const arrow=label(card,138,6,'→');const bicon=el('img',null,{position:'absolute',left:g(150),top:g(4),width:g(16),height:g(16)},card);bicon.src=iconURL(B[r[2]]);label(card,168,6,r[3]+' '+itemLabel(B[r[2]]));const stock=e?.stock?.[i]??16;const btn=el('button','btn',{position:'absolute',right:g(2),top:g(2),width:g(40),height:g(19),fontSize:g(8)},card,'Trade '+stock);btn.disabled=stock<=0;btn.onclick=()=>{if(!trade(e,i))toast('Missing items, room, or stock');else buildGui();};});};

  // Flickering fire tile updates in-place, so existing chunk UVs stay valid.
  let fireAnimClock=0,fireAnimFrame=0;const baseUpdateParticles=updateParticles;
  updateParticles=function(dt){baseUpdateParticles(dt);fireAnimClock+=dt;if(fireAnimClock>=.12){fireAnimClock=0;fireAnimFrame++;makeTile('life_fire',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const wave=Math.sin(x*1.15+fireAnimFrame*.8+Math.sin(y*.42+fireAnimFrame*.3)*1.6),flame=y>2&&wave>.0+(y/16)*.33;const hot=Math.sin(x*.65+fireAnimFrame+y*.8)>0;P(x,y,flame?(y<7?[255,hot?238:214,hot?132:80]:y<12?[255,hot?145:102,hot?36:18]:[190,hot?58:30,8]):[0,0,0],flame?230:0);}});if(atlasTex)atlasTex.needsUpdate=true;}};

  // GUI viewport now permits the recipe-book companion panel to render beside crafting.
  const lifeStyle=document.createElement('style');lifeStyle.textContent='#gui{overflow:visible!important;overflow-x:visible!important;overflow-y:visible!important}#gui .panel{box-sizing:border-box}#gui select.search{color:#111;background:#ddd}#gui .panel[style*=absolute]{pointer-events:auto}';document.head.appendChild(lifeStyle);
  // Give the recipe book a real, reserved side-by-side layout. The panel existed before,
  // but its absolutely positioned width was outside the wrapper's intrinsic size and could
  // be clipped by the flex screen on narrow windows.
  const baseBuildGuiForRecipeBook=buildGui;
  buildGui=function(...args){baseBuildGuiForRecipeBook(...args);if(recipeBookOpen&&['inventory','table'].includes(guiOpen)){
    const host=$('gui'),wrap=host?.firstElementChild,book=wrap?.lastElementChild;
    if(wrap){wrap.style.position='relative';wrap.style.width=g(176);wrap.style.height=g(166);wrap.style.flexShrink='0';wrap.style.overflow='visible';}
    if(book?.classList.contains('panel')){book.style.left=g(-152);book.style.top='0';book.style.width=g(147);book.style.height=g(166);book.style.zIndex='12';book.style.display='block';book.style.visibility='visible';book.style.pointerEvents='auto';}
    if(host){host.style.overflow='visible';host.style.overflowX='visible';host.style.overflowY='visible';}
  }};
  // Reliable Ghoststep: phase through one- or two-block-thick walls when walking directly into them.
  // The original implementation required near-zero horizontal velocity and checked only one destination layout,
  // which made the potion feel inert against many ordinary wall shapes. This replacement validates the full body.
  let ghoststepCooldown=0;
  const beforeGhoststep=updatePlayer;
  updatePlayer=function(dt){beforeGhoststep(dt);ghoststepCooldown=Math.max(0,ghoststepCooldown-dt);
    if(!(player.effects?.ghoststep>0)||player.flying||player.mode==='spectator'||ghoststepCooldown>0)return;
    const forward=keys.has('KeyW'),back=keys.has('KeyS');if(forward===back)return;
    const sign=forward?1:-1,fx=-Math.sin(player.yaw)*sign,fz=-Math.cos(player.yaw)*sign;
    const ax=Math.abs(fx)>Math.abs(fz)?Math.sign(fx):0,az=ax?0:Math.sign(fz);if(!ax&&!az)return;
    const bx=Math.floor(player.pos.x),by=Math.floor(player.pos.y),bz=Math.floor(player.pos.z);
    let thickness=0;
    for(let depth=1;depth<=2;depth++){
      const wx=bx+ax*depth,wz=bz+az*depth;
      const foot=world.getBlock(wx,by,wz),head=world.getBlock(wx,by+1,wz);
      if(foot===B.bedrock||head===B.bedrock||foot===B.portal||head===B.portal)break;
      if(!isSolidAt(wx,by,wz)&&!isSolidAt(wx,by+1,wz))break;
      thickness=depth;
    }
    if(!thickness)return;
    const tx=bx+ax*(thickness+1)+.5,tz=bz+az*(thickness+1)+.5;
    const clear=()=>{for(const ox of [-PW*.8,0,PW*.8])for(const oz of [-PW*.8,0,PW*.8])for(const yy of [by,by+1])if(isSolidAt(Math.floor(tx+ox),yy,Math.floor(tz+oz)))return false;return isSolidAt(Math.floor(tx),by-1,Math.floor(tz));};
    if(!clear())return;
    player.pos.x=tx;player.pos.z=tz;player.vel.x=0;player.vel.z=0;player.fallStart=null;ghoststepCooldown=.65;
    for(let i=0;i<12;i++)emitParticle(player.pos.x,player.pos.y+.8,player.pos.z,(Math.random()-.5)*.9,Math.random()*.9,(Math.random()-.5)*.9,TEX.smoke,.09,.65);
    sfx.pop?.();toast('Ghoststep: phased through '+thickness+' block'+(thickness===1?'':'s'));
  };
  window.__minercraftLife={minecarts,createMinecart,playNote,foods:foods.map(f=>f[0]),potions:potions.map(p=>p[0]),strongholds:'generator18'};

  // New original painting choices, using the existing variable-size painting renderer.
  const paint=(name,w,h,draw)=>ARTS.push([name,w,h,draw]);
  paint('Aurora Gate',2,2,(P,w,h,R)=>{aSky(P,w,h,[15,22,55],[36,68,90]);for(let x=0;x<w;x++){const c=[45+Math.sin(x*.13)*40,160+Math.sin(x*.09+1)*60,170+Math.sin(x*.12+2)*65];for(let y=0;y<h;y++)if(Math.sin(x*.12+y*.05)>0)P(x,y,c);}aFill(P,22,23,20,9,[28,27,42]);});
  paint('Clockwork',2,1,(P,w,h,R)=>{aSky(P,w,h,[35,30,48],[120,84,58]);aCircle(P,16,8,7,[205,165,85]);aCircle(P,16,8,5,[60,50,45]);for(let i=0;i<12;i++){const a=i*Math.PI/6;P(16+Math.cos(a)*6,8+Math.sin(a)*6,[242,211,140]);}aFill(P,15,3,2,10,[225,210,165]);});
  paint('Quiet Library',2,2,(P,w,h,R)=>{aSky(P,w,h,[38,28,27],[86,53,34]);for(let x=3;x<29;x+=8){aFill(P,x,5,5,23,[105,66,39]);for(let y=7;y<25;y+=4)aFill(P,x+1,y,3,3,[180,100+(x%3)*20,50]);}aFill(P,0,29,w,3,[35,24,20]);});
  paint('Moonlit Reef',3,2,(P,w,h,R)=>{aSky(P,w,h,[5,25,60],[20,75,115]);aCircle(P,39,9,6,[205,225,230]);for(let i=0;i<80;i++){const x=R()*w,y=R()*h;P(x,y,[80,180,210]);}for(let x=0;x<w;x+=9){aFill(P,x,22,3,10,[35,120,105]);aFill(P,x+2,18,2,7,[70,175,120]);}});
  paint('Desert Observatory',3,2,(P,w,h,R)=>{aSky(P,w,h,[235,140,80],[255,220,155]);aCircle(P,40,8,5,[255,240,180]);aFill(P,0,24,w,8,[190,140,86]);aFill(P,27,8,10,17,[120,85,65]);aFill(P,24,6,16,3,[70,60,60]);aFill(P,31,0,2,8,[80,70,70]);});
  paint('Fungal Cathedral',2,3,(P,w,h,R)=>{aSky(P,w,h,[30,25,55],[75,40,70]);for(let x=4;x<28;x+=8){aFill(P,x,13,3,35,[165,80,150]);aFill(P,x-2,9,7,5,[220,105,175]);}aFill(P,0,43,w,5,[26,24,40]);for(let i=0;i<20;i++)P(R()*w,R()*h,[210,155,235]);});
  paint('The Long Road',4,2,(P,w,h,R)=>{aSky(P,w,h,[130,185,230],[255,220,170]);aFill(P,0,25,w,7,[78,135,70]);for(let x=0;x<w;x++){const y=18+Math.abs(x-w/2)*.22|0;P(x,y,[220,190,135]);}for(let y=20;y<h;y++)for(let x=0;x<w;x++)if(Math.abs(x-w/2)<(y-18)*.75)P(x,y,[130,100,75]);});
  paint('Tiny Cosmos',1,1,(P,w,h,R)=>{aSky(P,w,h,[8,10,24],[22,20,50]);for(let i=0;i<36;i++)P(R()*w,R()*h,[170+R()*80,170+R()*80,220+R()*35]);aCircle(P,8,8,3,[240,230,180]);});
})();
