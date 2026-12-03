"use strict";
/* LIFE / RAIL / ART UPDATE
 * Append-only items, original pixel art and local engine integrations.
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
  const foodColors=[[196,65,70],[220,128,40],[154,54,80],[202,157,80],[235,130,75],[190,110,70],[196,60,115],[180,65,140],[190,120,85],[220,90,100],[90,170,65],[190,130,60],[180,140,75],[140,90,65],[190,130,75],[230,202,76],[204,150,56],[236,194,100],[235,200,110],[185,160,120],[240,210,80],[230,185,80],[70,155,110],[55,130,90],[240,186,40],[210,65,55],[225,215,130],[180,125,65],[180,140,80],[160,110,75]];
  foods.forEach(([name,label,food,ingredients],i)=>{
    const id=1520+i;addItem(id,name,label,{food,stack:64,icon:name,desc:'A freshly prepared meal'});
    makeTile('item_'+name,(P,R)=>{const c=foodColors[i];for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.abs(x-7.5)+Math.abs(y-7.5);const inside=d<10&&y>2&&y<14;P(x,y,inside?vary(c,R,28):[0,0,0],inside?255:0);if(inside&&(x+y+i)%7===0)P(x,y,[255,225,155]);}});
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
  allEnchantNames.forEach((name,i)=>{
    const id=1590+i;addItem(id,'enchanted_book_'+name,'Enchanted Book: '+ENCHANTMENTS[name].label,{stack:1,icon:'enchanted_book',enchantedBook:true,enchant:name,desc:`Applies ${ENCHANTMENTS[name].label} to compatible equipment`});
    makeTile('item_enchanted_book',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const inside=x>2&&x<13&&y>2&&y<14;P(x,y,inside?((x+y)%4===0?[180,90,235]:[90,45,140]):[0,0,0],inside?255:0);if(inside&&x===4)P(x,y,[250,210,80]);}});
  });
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

  // First-person bow now has a wooden curved silhouette and a separately animated nocked arrow.
  const oldHeldMeshFor=heldMeshFor;
  heldMeshFor=function(id){if(id!==B.bow)return oldHeldMeshFor(id);const g=new THREE.Group(),wood=new THREE.MeshLambertMaterial({color:0x986337}),string=new THREE.MeshBasicMaterial({color:0xd7d0b8}),shaft=new THREE.MeshBasicMaterial({color:0xd4bb85}),metal=new THREE.MeshBasicMaterial({color:0xb8b9b5});
    for(let i=0;i<5;i++){const seg=new THREE.Mesh(new THREE.BoxGeometry(.055,.055,.32),wood);seg.position.set(-.14+Math.sin(i/4*Math.PI)*.15,0,-.45+i*.22);seg.rotation.z=(i/4-.5)*.42;g.add(seg);}
    const cord=new THREE.Mesh(new THREE.BoxGeometry(.018,.58,.018),string);cord.position.set(.03,0,0);g.add(cord);const arrow=new THREE.Group(),body=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.65,5),shaft);body.rotation.x=Math.PI/2;arrow.add(body);const tip=new THREE.Mesh(new THREE.ConeGeometry(.05,.16,5),metal);tip.rotation.x=Math.PI/2;tip.position.z=-.4;arrow.add(tip);arrow.visible=false;arrow.position.set(.03,0,-.3);g.add(arrow);g.userData.drawArrow=arrow;return {mesh:g,kind:'item'};};
  const oldRenderHeld=renderHeld;
  renderHeld=function(){oldRenderHeld();if(held.id===B.bow&&held.mesh?.userData?.drawArrow){const a=held.mesh.userData.drawArrow;a.visible=combat.draw>.03;a.scale.set(1,1,Math.max(.2,combat.draw));a.position.z=-.24-.26*combat.draw;}};

  // Real projectile geometry: shaft, metal point and feather fletching, all aligned along travel.
  const oldSpawnArrow=spawnArrow;
  spawnArrow=function(x,y,z,vx,vy,vz,owner='player'){const en=inv.held()?.en||{};if(owner==='player'&&en.power>0){const m=1+en.power*.18;vx*=m;vy*=m;vz*=m;}const e=oldSpawnArrow(x,y,z,vx,vy,vz,owner);if(e&&owner==='player'&&(en.boomerang||0)>0)e.boomerang=true;if(e&&owner==='player'&&(en.flame||0)>0)e.flameArrow=true;if(!e||owner!=='player')return e;scene.remove(e.mesh);const g=new THREE.Group(),wood=new THREE.MeshBasicMaterial({color:0x9a7443}),metal=new THREE.MeshBasicMaterial({color:0xc4c7c9}),feather=new THREE.MeshBasicMaterial({color:0xe1ddd1,side:THREE.DoubleSide});const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.9,6),wood);shaft.rotation.x=Math.PI/2;g.add(shaft);const tip=new THREE.Mesh(new THREE.ConeGeometry(.065,.22,6),metal);tip.rotation.x=Math.PI/2;tip.position.z=.54;g.add(tip);for(const side of [-1,1]){const f=new THREE.Mesh(new THREE.BoxGeometry(.02,.16,.13),feather);f.position.set(side*.04,0,-.38);f.rotation.z=side*.55;g.add(f);}g.position.set(x,y,z);scene.add(g);e.mesh=g;return e;};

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
  // 3D dropped food models: each food has a distinct silhouette while using its pixel texture.
  const baseMakeItemVisual=makeItemVisual;
  makeItemVisual=function(id,count){
    if(id>=1520&&id<1550){const name=ITEMS[id].name,tex=new THREE.CanvasTexture(TILE_CANVAS['item_'+name]);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}),g=new THREE.Group(),i=id-1520;let geo;
      if([0,5,8,13,14,26,29].includes(i))geo=new THREE.CylinderGeometry(.25,.28,.12,8);else if([1,2,9,17,18,20,21,27].includes(i))geo=new THREE.BoxGeometry(.48,.18,.42);else if([3,4,12,15,16,19,22,23].includes(i))geo=new THREE.SphereGeometry(.24,8,6);else geo=new THREE.IcosahedronGeometry(.25,0);
      const mesh=new THREE.Mesh(geo,mat);mesh.rotation.x=[0,5,8,13,14,26,29].includes(i)?0:-.25;g.add(mesh);if(i%3===0){const garnish=new THREE.Mesh(new THREE.BoxGeometry(.12,.04,.12),new THREE.MeshBasicMaterial({color:0x5c9b3d}));garnish.position.y=.12;g.add(garnish);}g.userData.mat=mat;return g;
    }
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
