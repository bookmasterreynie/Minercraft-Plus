"use strict";
/* CHANGELOG & ROADMAP
 * THE ATOMIC AGE (generator 11, save v19, NET_V 7, section 57): Armory Workbench, eight guns,
 * grenades, ammo, hazmat/combat armour, shoulder camera, new crosshair; weapons-grade uranium,
 * atomic bombs (blast records), radiation; ICBM silos, launch pads, consoles, ICBMs; ghouls,
 * marauders, sentries, drones, the Juggernaut; Fission Gate to Ground Zero and Hezmas.
 * 2026-10-22 LIFE & TOUCH UPDATE (save v18, NET_V 6, sections 49-55):
 * - Touch controls for phones/tablets; gravestones + Grave Compass; explorer map with
 *   waypoints and on-screen markers; photo mode (free camera, FOV, roll, depth of field);
 *   budgeted A* pathfinding for mobs; villager routines, village defence and growth;
 *   guests can feed/breed/tame/saddle/ride/barter (host-validated); UI quality of life.
 * 2026-10-22 NETHER UPDATE (generator 10, save v17, NET_V 5, section 48):
 * - The Nether has five biomes over 3D-noise caverns: Nether Wastes, Crimson and
 *   Warped Forests (huge fungi, vines), Soul Sand Valleys (fossils, basalt pillars)
 *   and Basalt Deltas. Nether Fortresses (blaze rooms, wart gardens, bridges) and
 *   Bastion Remnants (three floors, treasure chest on a gold dais) every ~256 blocks.
 * - Overworld generator 10 = generator 9 + ruined portals. The Nether has its own
 *   generator (meta.netherGen) so worlds that never visited it get the new one;
 *   /netherupdate confirm rebuilds an old Nether on request.
 * - Mobs: piglins (barter, neutral to gold wearers), brutes, zombified piglins,
 *   hoglins, blazes, wither skeletons, magma cubes, rideable striders.
 * - Netherite, respawn anchors, fire charges, soul torches, structure loot,
 *   biome fog and ambient motes, /locate. Mobs avoid ledges and lava; melee
 *   hits knock the player back; v16 world exports import again.
 * 2026-10-19 OVERHAUL:
 * - Mobs no longer walk backwards (models faced away from their motion). All 15
 *   creatures rebuilt as skinned box models with per-face pixel art, forward
 *   heads, wrapped head-look angles and per-mob lighting (dark in caves).
 * - Player: skinned 3D character with armor overlays and held item; textured
 *   first-person arm; live 3D inventory preview that follows the mouse.
 *   Third person on V (F5 kept) and an Options camera button.
 * - Performance: resolution scale (default 1x, was up to 1.5x), opaque terrain
 *   split from alpha-tested blocks so early depth rejection works, one padding
 *   ring of chunk generation instead of two, cached HUD style writes.
 * - Atlas grown to 16x32 tiles. Shape-aware inventory icons; ~50 new item icons.
 * - Glowstone dust, bricks from smelted mud/netherrack, wool from string,
 *   furnace XP, leaf decay, grass spreading, Ctrl+W sprint in either order.
 * - Multiple worlds: world list with play/create/rename/delete/import. Slot ''
 *   keeps the original keys so existing saves load unchanged. Meta v14.
 * - The End: Eyes of Ender, End Portal Frames (12-ring), void islands, pillar
 *   crystals, the original Starwing boss with boss bar, exit portal, trophy.
 *   Death outside the Overworld respawns at home; falling into the void hurts.
 * QUALITY REPAIR PLAN (2026-10-18; baseline b77639a)
 * Audit evidence: real title/New World Survival, WASD, inventory, pause,
 * Save and Quit/Continue exercised in Chromium. Initial R6 loading took
 * over a minute while fluid edits invalidated thousands of mesh revisions.
 * Source audit findings below are hypotheses until their regression checks.
 * Q1 COMPLETE — loading no longer simulates fluids/entities before meshes
 * are ready (fresh Survival seed 12345: 2.28 s in Chromium/SwiftShader).
 * Escape releases mouse capture; holding use no longer rapidly casts/reels
 * fishing, milks cows or toggles doors/levers. Repeated block placement stays.
 * Save v13 stores cursor/crafting ingredients; recovery retains durability
 * and enchants. Shift crafting checks space before consuming/inserting;
 * recipe autofill/closing preserve overflow. Stack merges compare metadata.
 * Terrain-worker errors requeue unfinished chunks for the local fallback;
 * generation callbacks reject results from obsolete worlds/dimensions.
 * Player evidence: title/New Survival + Creative, WASD/E/F3, held fishing,
 * Escape/buttons, Save and Quit/Continue, held-left tree mining and edit
 * persistence. Cursor/grid recovery and full-inventory craft regression pass.
 * CPU after reload ~3.05 ms; GPU/frame-rate target not established.
 * Q1 original scope: stabilize loading; prevent repeated use actions, crafting duplication
 * and inventory loss during saves. Verify menus, gathering and crafting.
 * Q2 COMPLETE — dimension edits now use separate in-memory maps as well
 * as separate storage prefixes. XP orbs, piston/wart data and containers
 * remain local; health, hunger, XP and equipment travel with the player.
 * Validated lit frames (optional corners), two visible orientations, frame
 * destruction and persisted portal pairs replace last-position teleporting.
 * Arrival searches reuse portals, provide safe footing/clearance on new
 * unedited sites, preserve builds and require leaving before retriggering.
 * Interrupted travel leaves the last committed source save available.
 * Nether hides sky/clouds/weather/celestials and uses warm ambient/fog;
 * no more rain, sun or moon underground. Respawn clears fire/effects and
 * searches near the saved bed/spawn instead of teleporting onto its roof.
 * Audit also found quick Creative clicks lost between frames; break now
 * starts on mouse-down. Advertised /dimension and /power commands work.
 * Browser evidence: both full frames built/lit using right-click; Survival
 * crouch/walk entry; 2 repeat trips with Nether save/reload; HP 17, XP 42,
 * Fortune pickaxe d321, shield d200, chest sword d222 retained. One reused
 * destination; no leaked ore edit. Perpendicular return selected its source.
 * Held-left frame break cleared all six portal cells and survived Continue.
 * /kill and Respawn buttons tested: HP20, fire0, no old potion effects.
 * Quick Creative click regression passed; no page/mesh-worker errors.
 * Active arrival CPU ~2–3.4 ms at R2; software GPU performance remains limited.
 * Q2 original scope: repair dimension edit isolation, portal frames/orientations, safe
 * linked arrivals and return trips; retain equipment and dimension state.
 * Q3 COMPLETE — reproduced sun over solid stone in a browser screenshot.
 * Celestial transparent materials ignored the depth buffer; sun, moon and
 * stars now depth-test against terrain. Dome still draws first without
 * writing depth. Held-item clearDepth runs after the finished world pass.
 * Visual evidence: open sun; sun/moon through cutout glass but hidden by
 * stone; roofs at Y80 and Y20 in all three cameras. Central bright pixels
 * (crosshair excluded) fall from ~4,000 sun pixels to crosshair-only; no
 * altitude visibility gate. Day/night and Nether sky hiding also checked.
 * Zero page/worker errors. Q3 original scope: celestial depth tests against real walls/roofs in all camera modes.
 * Q4 COMPLETE — new worlds opt into generator 3; existing generators 1/2
 * are preserved (48 byte-identical reference chunks across three seeds and
 * both dimensions). Missing generator metadata retains legacy version 2.
 * Continental shelves and river banks blend continuously; broad hills and
 * ridges taper below the height limit rather than clipping flat. Caves use
 * deterministic region nodes, curved branches, chambers, connecting shafts,
 * sparse dry entrances/ravines and occasional deep lava basins. Wet columns
 * retain a protective roof. No old terrain function was silently replaced.
 * Nether v3 has varied low shores/lava lakes, a lower irregular ceiling,
 * occasional pillars and rare reachable ground glowstone; wart stays above
 * lava. Quartz, glowstone and wart surveyed in seeds 42/12345/-98765.
 * Browser: real New World for all three seeds; mountain/ocean/entrance
 * screenshots inspected, WASD cave approach and underground tunnel view.
 * 18 worker-generated chunks exactly match main-thread generation; worker
 * versus synchronous mesh positions match. Gen cost ~2–4 ms/chunk in Node.
 * New v3 Nether trips in seeds 42 and -98765 returned safely with sky/weather
 * hidden; v12 export imported as v13 with generator 2 and held rod intact.
 * No page/mesh-worker errors. Q4 original scope: generator 3: coherent shores/rivers and branching dry cave networks;
 * keep generator 1/2 output unchanged for existing edit-only saves.
 * Q5 COMPLETE — broader player audit repaired the following live failures:
 * - Powered pistons/dispenser functions were disconnected from redstone.
 *   Lever input now drives them; dispenser edges persist without reload shots.
 * - Nether netherrack was incorrectly seeded as redstone; device sets now
 *   avoid that queue flood and reseed correctly when continuing cached chunks.
 * - Recipe availability stayed stale after crafting. The book now updates;
 *   logs→planks→sticks→table→wooden pick→stone mining played through in UI.
 * - Slab side-clicks merged the previous slab instead of extending a roof.
 *   Side placement, top/bottom merging and complementary halves now work.
 * - Newly placed stairs/beds faced backwards. Their placement is corrected;
 *   existing saved orientations stay intact. A no-jump stair climb passed.
 * - Water destroyed mature crops without harvest drops. It now uses farming
 *   drop rules. Manual and water harvest both yielded wheat and seeds.
 * - Item use intercepted chest/lever actions. Blocks now take priority;
 *   dispenser upgrades remain accessible, and buckets outline their source.
 * - Hoppers stole raw furnace inputs/fuel. They extract output below and
 *   insert valid input above; processing rotates within a bounded work cap.
 * - Shields could block a fireball yet still ignite the player. No longer;
 *   normal blasts also leave obsidian intact and unlink destroyed shapes.
 * - Death→Title could asynchronously capture the mouse over menus. The
 *   title path no longer requests capture; late menu captures are released.
 *   Death cause/score persist, respawn clears fire/effects and saves promptly.
 * - Two-decimal player positions rounded bed/partial-block footing into the
 *   block. Four decimals preserve collision clearance on reload.
 * UI: visible offhand/durability, eligibility/costs at enchanting, brewing
 * progress/fuel, shift-click brew inputs, concise new-world-only guide hint.
 * Field guide documents hopper direction, dispenser retrofit and portal use.
 * Player checks: constructed 46 wall/window blocks and 25 slab roof blocks;
 * door toggle, wall torch, bed/night skip/spawn, sign editing and ladder climb.
 * Iron smelted with normal slot actions and real ten-second processing;
 * held pick enchanted; two real 20-second brew batches, potion drinking,
 * eating, armor equip, melee, bow and shield/fireball blocking exercised.
 * Hoed/watered/seeded/fertilized/harvested crops, bred cows, milked/drank milk;
 * tamed/saddled/rode/dismounted a horse; tamed/sat/followed wolf and cat;
 * traded wheat→emerald→bread; cast/reeled fishing (bite timer accelerated).
 * Tamed/saddled flags, sign, bed and equipment retained on reload/travel.
 * /kill→reload→death screen→Respawn and Death→Title→Continue played;
 * score 49 and enchanted/equipment drops persisted; respawn stayed under
 * the roof at bed Y70.5626, then retained that exact footing after Continue.
 * Browser: synchronous fallback selected through Options; mesh positions,
 * UVs and light exactly match worker output; workers restored without errors.
 * Repeatable developer checks: node tests/quality-regression.cjs (no build
 * dependency for players): syntax, sound pack file hash, stable 256 IDs,
 * 48 legacy chunk hashes, v3 determinism/resources, migration, portal frames.
 * Q6 FINAL: completed active profiling and fresh Survival walkthrough; user
 * requested immediate push before further expansion. Fresh tree gathering,
 * Nether quartz/wart mining, save/reload and return retained items and edits.
 * Fast Creative portal crossings now use swept detection and arrivals face
 * outward. Storage-full Save & Quit stays in-world; Export includes current
 * inventory and RAM edits. Actual export/import recovered both; injected import
 * failure restored existing storage byte-for-byte. Regression suite passes.
 * SwiftShader active exploration/combat/weather/automation: approximately
 * 14–34 FPS, average main-thread CPU 1–3.4 ms/frame; occasional long frames.
 * This does not establish 60 FPS on hardware. Further hardware performance
 * testing and a broader long-duration survival balance audit remain open.
 * Remaining limits: simplified entity pathfinding/redstone, downward-only
 * hoppers/manual furnace fuel, 128-block height, 32 active mobs, 12-block
 * piston push limit, 4×5 portal frames, no upside-down stair variants or
 * greedy meshing. Hardware 60 FPS is not established by CPU measurements.
 * End/bosses and broader vanilla parity remain deferred.
 * End/boss expansion remains deferred. No new block IDs or atlas slots.
 * M1 COMPLETE — shared AABB, water/step physics; four animated procedural mobs;
 * wander/panic/lure/breeding/babies; loot and cooked meats; bounded spawning;
 * persistence + v1→v2 migration. Browser: all 7 functional checks pass,
 * zero console errors. F3 CPU 1.42 ms, chunks .02 ms, render 1.21 ms
 * (headless SwiftShader, R2; hardware FPS is not inferred).
 * M2 COMPLETE — sword tiers/cooldown/crits/knockback/death smoke; four
 * hostiles; swept arrows; daylight burning; dark spawning using cached block
 * light; creeper terrain explosions; difficulty options. 9 browser checks pass,
 * zero errors; F3 CPU .66 ms, render .40 ms, chunks .02 ms (SwiftShader R2).
 * Self-directed: craftable bow, recoverable player arrows, flint and recipes.
 * M3 COMPLETE — durable tools/bows; gold tools and nugget recipes; all four
 * armor sets/equip slots, damage reduction and preview; collectible XP orbs.
 * v1/v2→v3 migration and stack metadata through chests, transfers, splits,
 * dropped items and save/reload. 11 browser checks pass; zero errors.
 * F3 CPU .91 ms, render .67 ms, chunks .01 ms (SwiftShader R2).
 * M4 COMPLETE — hydrated farmland/hoes; eight-stage wheat, carrots and
 * potatoes; harvest/seeds; four saplings/tree growth; cane on shores and
 * random growth; bread/hay/paper/bone meal; baked potatoes and zombie crop
 * drops. Bounded random ticks (.8 ms). 12 browser checks pass, zero errors;
 * F3 CPU .67 ms, render .38 ms, chunks .01 ms (SwiftShader R2).
 * M5 COMPLETE — component collision/raycast/selection/held models; lower
 * and upper slabs, stairs, connecting fences/panes, gates, linked doors,
 * trapdoors, ladders, beds/night skip/spawn, editable original pixel signs,
 * wall torches and recipes. v1–v3→v4 signs migration. 10 browser checks pass;
 * zero errors; F3 CPU 1.34 ms, render .91 ms, chunks .02 ms (SwiftShader R2).
 * Partial shapes use face lighting; fine-grained partial-shape AO is limited.
 * M6 COMPLETE — source/levels/falling water and lava; bounded deduplicated
 * fluid ticks; sloped liquid corners; infinite water; buckets; lava lighting,
 * underground pools, obsidian/cobblestone mixing and fire/extinguishing.
 * v1–v4→v5 migration. 9 browser checks pass, zero errors; F3 CPU 1.40 ms,
 * render .65 ms, chunks .02 ms (SwiftShader R2), 198/256 atlas tiles.
 * M7 COMPLETE — versioned terrain (legacy generator byte-identical in four
 * reference chunks), 15 biomes, biome vertex tint, expanded ores, ravines,
 * dungeon spawners/loot, two-cottage villages, wells and shore vegetation.
 * World height stays 128. Browser: all 15 biomes found; ores/dungeon/loot/
 * tint/save checks pass; zero errors. F3 CPU 7.18 ms including 5.01 ms
 * active streaming, render 1.41 ms (SwiftShader R2); 224/256 tiles.
 * M8 COMPLETE — GPU rain/snow, bounded 16² roof map, dim sky, thunder/
 * lightning bolts, synthesized filtered rain, eight original moon phases;
 * persisted weather/day count, v1–v6→v7. 6 browser checks pass; zero errors.
 * F3 CPU 7.44 ms in active fluid streaming (SwiftShader R2). Self-directed:
 * count urgent meshes against the same per-frame total as regular meshes.
 * M9 COMPLETE — wire levels 0–15 with decay, levers/buttons/plates,
 * torches/lamps, directional delayed repeaters, powered doors/gates/
 * trapdoors and saved primed TNT/chain reactions. Pistons deferred.
 * v1–v7→v8. 6 circuit/explosion browser checks pass; zero errors;
 * F3 CPU 5.78 ms, render .99 ms, chunks 3.56 ms (SwiftShader R2).
 * M10 COMPLETE — F5 back/front camera with wall collision and original
 * animated avatar; T chat and all requested commands, survival pick-block,
 * durability tooltips, sprint particles, attack meter, death messages and
 * saved advancement toasts. v1–v8→v9. 13 browser/UI checks pass, zero errors;
 * F3 CPU 6.03 ms, render 1.92 ms, chunks 2.68 ms (SwiftShader R2).
 * M11 COMPLETE — six working enchantments with bookshelf/XP/lapis costs,
 * metadata preservation; brewing fuel and timed batches; five drinkable
 * effects with HUD icons; recipes and original pixel bottles. v1–v9→v10.
 * 8 browser checks pass, zero errors; F3 CPU 4.72 ms, render .88 ms,
 * chunks 2.76 ms (SwiftShader R2), 246/256 atlas tiles.
 * M12 COMPLETE — lit obsidian portals, isolated dimension saves and return
 * positions, original Nether terrain/lava/quartz/glowstone/soul sand and
 * flying ember kites with explosive fireballs. v1–v10→v11. Round trip,
 * inventory/enchantments/XP and Overworld edits pass; zero console errors.
 * F3 CPU 4.49 ms, render 1.03 ms, chunks 2.54 ms (SwiftShader R2).
 * Self-directed fixes: loading readiness matched to circular mesh range;
 * enough padded generation neighbours; no urgent meshes outside view;
 * bounded fluid simulation distance. M13 COMPLETE — two mesh workers receive padded volumes and transfer
 * geometry; stale revisions/dimension results are rejected; synchronous
 * fallback retained. Fast/Fancy leaves, smooth light, mipmaps, FPS cap and
 * render distance controls. Worker/sync positions/UV/light/tints identical;
 * settings checks pass, zero console errors. F3 CPU 2.42 ms, chunks .79 ms,
 * render .55 ms (SwiftShader R2). Greedy merging deferred to preserve AO.
 * M5 shapes; M6 fluids; M7 worldgen; M8 weather; M9 redstone;
 * M10 player/QoL; M11 enchanting; M12 Nether; M13 performance.
 * Each milestone receives browser functional tests, F3 timing checks and a commit.
 * SECOND EXPANSION — 26 WORK PACKAGES (twice the original milestone count)
 * A01 validated export/import/backup recovery; A02 survival/combat consistency;
 * A03 entity persistence/despawning; A04 shears/wool regrowth; A05 milking/food;
 * A06 eggs/throwing/hatching; A07 fishing/loot; A08 tame/follow/sit pets;
 * A09 saddled horses/riding; A10 villagers/trades; A11 guardian golems;
 * A12 slimes/splitting; A13 creative spawn eggs; A14 shields/blocking;
 * A15 Nether wart growth; A16 normal/sticky pistons; A17 hopper transfers;
 * A18 dispenser chest upgrades; A19 equipment repair; A20 circuit diagnostics;
 * A21 map/compass; A22 journal/statistics/guide; A23 End portal/dimension;
 * A24 original flying boss; A25 loot/crafting/food progression;
 * A26 accessibility + consolidated regression/performance verification.
 * SECOND EXPANSION STOP POINT (user requested an early finish):
 * A01–A22 implemented. A23–A26 NOT STARTED; no End dimension or boss.
 * Browser evidence: 8 foundation/save checks + 9 animal/fishing/horse/skin
 * checks + 11 engineering/equipment checks passed; zero console errors.
 * Latest F3 CPU 1.73 ms, chunks .39 ms, render .57 ms (SwiftShader R2),
 * two active mesh workers; these CPU measurements do not prove 60 GPU FPS.
 * Self-directed: original mob skins now use separate 16×16 canvases instead
 * of wasting atlas slots; the block/item atlas uses exactly 256/256 tiles.
 * Added pale End Stone and decorative Star Glass as building materials.
 * Controls: WASD, Space, Shift; E inventory; Q drop; F swap offhand; F3 debug;
 * F5 camera; T or / chat; J guide/statistics; M owned map; middle-click pick;
 * right-click interact/use/block with an offhand shield; Shift dismounts.
 * Commands: /gamemode, /time set, /tp (supports ~), /give, /weather, /seed,
 * /kill, /spawnpoint, /difficulty, /dimension, /power, /help.
 * Known limits: simplified pathfinding/villages/redstone and partial-shape
 * AO; 128-block height, 32 active mobs, 12-block piston push limit; no full
 * End adventure, accessibility rebindings or greedy meshing. Dispensers are
 * chest retrofits; repair kits preserve enchants instead of anvil blocks.
 * Legacy-save contract remains intact. (2026-10-21: the sound pack moved out of
 * index.html into assets/sounds/ with identical bytes; v1 chunk edit encoding is preserved.)
 * Self-directed: enforce the existing urgent chunk meshing time budget.
 * Caves & Cliffs / Builders' update (save v15, NET_V 2): chunks hold 16-bit
 * block ids; ~400 new blocks from id 512 (stones, deepslate, ores, colours,
 * slabs/stairs, lights, cave plants) and new items (dyes, shards, foods,
 * spyglass, clock). Generator 4 (new worlds) adds huge caverns, deepslate,
 * lush/dripstone caves, geodes, ore veins and terraced cliffs; generators 1-3
 * are byte-identical. Friendly fire for hosted worlds; rain is rarer and
 * shorter; undead burn by the clock; creative starts with an empty hotbar.
 * Generator 5 (new worlds): generator 4 plus cave openings from the surface
 * (sloping mouths into the tunnel network and occasional sinkholes).
 * Generator 7 (new worlds): full villages (well, roads, houses, farms, pens,
 * smithies, libraries, lamps) and cave mouths as round pits over buried
 * tunnels instead of open slots. Boats ride smoothly with a seated rider.
 */
/* =========================================================================
   1. CONFIG & SMALL HELPERS
   ========================================================================= */
const CS = 16, CH = 128, SEA = 62;
const CONFIG = { shaders:'off', renderDistance: 12, settingsV:2, sensitivity: 1.0, fov: 70, difficulty:'normal',meshingWorkers:true,fancyLeaves:true,smoothLighting:true,mipmaps:false,maxFps:0, featureAtomicAge:true, featureDeepDark:true, featureRedstone:true };
const clamp = (v,a,b)=> v<a?a:(v>b?b:v);
const lerp = (a,b,t)=> a+(b-a)*t;
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function hashStr(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
const $ = (id)=>document.getElementById(id);

/* =========================================================================
   2. BLOCK & ITEM REGISTRY
   tex: {all} | {top,bottom,side} | {top,bottom,side,front}
   ========================================================================= */
const B = {}; const BLOCKS = [];
function defBlock(id, name, o){
  BLOCKS[id] = Object.assign({ id, name, label:name, solid:true, opaque:true, cutout:false, liquid:false, plant:false,
    model:'cube', hardness:1, sound:'stone', light:0, drop:id, tool:null, needsTool:false, minTier:0, ao:true, cullSelf:false }, o);
  B[name] = id;
}
defBlock(0,'air',{solid:false,opaque:false,ao:false,hardness:0});
defBlock(1,'grass',{label:'Grass Block',tex:{top:'grass_top',bottom:'dirt',side:'grass_side'},hardness:0.6,sound:'grass',tool:'shovel',drop:2});
defBlock(2,'dirt',{label:'Dirt',tex:{all:'dirt'},hardness:0.5,sound:'gravel',tool:'shovel'});
defBlock(3,'stone',{label:'Stone',tex:{all:'stone'},hardness:1.5,tool:'pickaxe',needsTool:true,drop:4});
defBlock(4,'cobblestone',{label:'Cobblestone',tex:{all:'cobblestone'},hardness:2,tool:'pickaxe',needsTool:true});
defBlock(5,'sand',{label:'Sand',tex:{all:'sand'},hardness:0.5,sound:'sand',tool:'shovel'});
defBlock(6,'log',{label:'Oak Log',tex:{top:'log_top',bottom:'log_top',side:'log_side'},hardness:2,sound:'wood',tool:'axe'});
defBlock(7,'planks',{label:'Oak Planks',tex:{all:'planks'},hardness:2,sound:'wood',tool:'axe'});
defBlock(8,'leaves',{label:'Oak Leaves',tex:{all:'leaves'},tool:'hoe',hardness:0.2,sound:'grass',opaque:false,cutout:true,drop:0});
defBlock(9,'glass',{label:'Glass',tex:{all:'glass'},hardness:0.3,sound:'glass',opaque:false,cutout:true,ao:false,cullSelf:true,drop:0});
defBlock(10,'water',{label:'Water',tex:{all:'water_still'},solid:false,opaque:false,liquid:true,ao:false,cullSelf:true,hardness:-1});
defBlock(11,'coal_ore',{label:'Coal Ore',tex:{all:'coal_ore'},hardness:3,tool:'pickaxe',needsTool:true,drop:257});
defBlock(12,'iron_ore',{label:'Iron Ore',tex:{all:'iron_ore'},hardness:3,tool:'pickaxe',needsTool:true,minTier:2});
defBlock(13,'gold_ore',{label:'Gold Ore',tex:{all:'gold_ore'},hardness:3,tool:'pickaxe',needsTool:true,minTier:3});
defBlock(14,'diamond_ore',{label:'Diamond Ore',tex:{all:'diamond_ore'},hardness:3,tool:'pickaxe',needsTool:true,minTier:3,drop:264});
defBlock(15,'bedrock',{label:'Bedrock',tex:{all:'bedrock'},hardness:-1});
defBlock(16,'gravel',{label:'Gravel',tex:{all:'gravel'},hardness:0.6,sound:'gravel',tool:'shovel'});
defBlock(17,'sandstone',{label:'Sandstone',tex:{top:'sandstone_top',bottom:'sandstone_top',side:'sandstone_side'},hardness:0.8,tool:'pickaxe',needsTool:true});
defBlock(18,'snow',{label:'Snow Block',tex:{all:'snow'},hardness:0.2,sound:'snow',tool:'shovel'});
defBlock(19,'grass_snow',{label:'Snowy Grass',tex:{top:'snow',bottom:'dirt',side:'grass_snow_side'},hardness:0.6,sound:'snow',tool:'shovel',drop:2});
defBlock(20,'ice',{label:'Ice',tex:{all:'ice'},hardness:0.5,sound:'glass',drop:0});
defBlock(21,'bricks',{label:'Bricks',tex:{all:'bricks'},hardness:2,tool:'pickaxe',needsTool:true});
defBlock(22,'cactus',{label:'Cactus',tex:{top:'cactus_top',bottom:'cactus_top',side:'cactus_side'},hardness:0.4,sound:'cloth'});
defBlock(23,'tall_grass',{label:'Grass',tex:{all:'tall_grass'},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass',drop:0});
defBlock(24,'dandelion',{label:'Dandelion',tex:{all:'dandelion'},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass'});
defBlock(25,'poppy',{label:'Poppy',tex:{all:'poppy'},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass'});
defBlock(26,'crafting_table',{label:'Crafting Table',tex:{top:'table_top',bottom:'planks',side:'table_side',front:'table_front'},hardness:2.5,sound:'wood',tool:'axe'});
defBlock(27,'stone_bricks',{label:'Stone Bricks',tex:{all:'stone_bricks'},hardness:1.5,tool:'pickaxe',needsTool:true});
defBlock(28,'wool',{label:'White Wool',tex:{all:'wool'},hardness:0.8,sound:'cloth'});
defBlock(29,'spruce_log',{label:'Spruce Log',tex:{top:'spruce_log_top',bottom:'spruce_log_top',side:'spruce_log_side'},hardness:2,sound:'wood',tool:'axe'});
defBlock(30,'spruce_leaves',{tool:'hoe',label:'Spruce Leaves',tex:{all:'spruce_leaves'},hardness:0.2,sound:'grass',opaque:false,cutout:true,drop:0});
defBlock(31,'bookshelf',{label:'Bookshelf',tex:{top:'planks',bottom:'planks',side:'bookshelf'},hardness:1.5,sound:'wood',tool:'axe'});
defBlock(32,'glowstone',{label:'Glowstone',tex:{all:'glowstone'},hardness:0.3,sound:'glass',light:15});
defBlock(33,'dead_bush',{label:'Dead Bush',tex:{all:'dead_bush'},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass',drop:0});
defBlock(34,'torch',{label:'Torch',tex:{all:'torch'},solid:false,opaque:false,model:'torch',ao:false,hardness:0,sound:'wood',light:14});
defBlock(35,'redstone_ore',{label:'Redstone Ore',tex:{all:'redstone_ore'},hardness:3,tool:'pickaxe',needsTool:true,minTier:3,drop:273});
defBlock(36,'spruce_planks',{label:'Spruce Planks',tex:{all:'spruce_planks'},hardness:2,sound:'wood',tool:'axe'});
defBlock(37,'grass_taiga',{label:'Taiga Grass Block',tex:{top:'grass_taiga_top',bottom:'dirt',side:'grass_taiga_side'},hardness:0.6,sound:'grass',tool:'shovel',drop:2});
defBlock(38,'cherry_log',{label:'Cherry Log',tex:{top:'cherry_log_top',bottom:'cherry_log_top',side:'cherry_log_side'},hardness:2,sound:'wood',tool:'axe'});
defBlock(39,'cherry_leaves',{tool:'hoe',label:'Cherry Leaves',tex:{all:'cherry_leaves'},hardness:0.2,sound:'grass',opaque:false,cutout:true,drop:0});
defBlock(40,'birch_log',{label:'Birch Log',tex:{top:'birch_log_top',bottom:'birch_log_top',side:'birch_log_side'},hardness:2,sound:'wood',tool:'axe'});
defBlock(41,'birch_leaves',{tool:'hoe',label:'Birch Leaves',tex:{all:'birch_leaves'},hardness:0.2,sound:'grass',opaque:false,cutout:true,drop:0});
// Directional blocks: four ids each; the variant decides which face shows the front
const FACING_FACE = [4,1,5,0];   // +z, -x, -z, +x
function defFacing(id, name, o){
  for(let f=0;f<4;f++) defBlock(id+f, f===0?name:name+'_'+f, Object.assign({}, o, {facing:f, base:id, drop:o.drop!==undefined?o.drop:id}));
}
defFacing(42,'furnace',{label:'Furnace',tex:{top:'furnace_top',bottom:'furnace_top',side:'furnace_side',front:'furnace_front'},hardness:3.5,tool:'pickaxe',needsTool:true,container:'furnace'});
defFacing(46,'furnace_lit',{label:'Furnace',tex:{top:'furnace_top',bottom:'furnace_top',side:'furnace_side',front:'furnace_front_lit'},hardness:3.5,tool:'pickaxe',needsTool:true,light:13,drop:42,container:'furnace'});
defFacing(50,'chest',{label:'Chest',tex:{top:'chest_top',bottom:'chest_top',side:'chest_side',front:'chest_front'},hardness:2.5,sound:'wood',tool:'axe',container:'chest'});
defBlock(54,'pink_petals',{label:'Pink Petals',tex:{all:'pink_petals'},solid:false,opaque:false,model:'flat',ao:false,hardness:0,sound:'grass'});
defBlock(55,'cherry_planks',{label:'Cherry Planks',tex:{all:'cherry_planks'},hardness:2,sound:'wood',tool:'axe'});
defBlock(56,'birch_planks',{label:'Birch Planks',tex:{all:'birch_planks'},hardness:2,sound:'wood',tool:'axe'});
defBlock(57,'farmland',{label:'Farmland',tex:{top:'farmland_dry',bottom:'dirt',side:'dirt'},hardness:.6,sound:'gravel',tool:'shovel',model:'farmland',opaque:false,drop:B.dirt});
defBlock(58,'farmland_wet',{label:'Hydrated Farmland',tex:{top:'farmland_wet',bottom:'dirt',side:'dirt'},hardness:.6,sound:'gravel',tool:'shovel',model:'farmland',opaque:false,drop:B.dirt});
for(const [crop,base] of [['wheat_crop',59],['carrot_crop',67],['potato_crop',75]])for(let stage=0;stage<8;stage++)defBlock(base+stage,crop+'_'+stage,{label:crop.replace('_crop','')+' ('+stage+'/7)',tex:{all:crop+'_'+stage},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass',crop,stage,plantHeight:.22+stage*.1,drop:0});
for(const [i,name] of ['oak_sapling','spruce_sapling','birch_sapling','cherry_sapling'].entries())defBlock(83+i,name,{label:name.replace('_',' '),tex:{all:name},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass',sapling:true});
defBlock(87,'sugar_cane',{label:'Sugar Cane',tex:{all:'sugar_cane'},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass'});
defBlock(88,'hay_bale',{label:'Hay Bale',tex:{all:'hay_bale'},hardness:.5,sound:'grass',tool:'hoe'});
// Shape families remain below 256; directional and open states have stable IDs.
const woodShape={tex:{all:'planks'},hardness:2,sound:'wood',tool:'axe',opaque:false,ao:false};
const stoneShape={tex:{all:'stone_bricks'},hardness:1.5,tool:'pickaxe',needsTool:true,opaque:false,ao:false};
defBlock(89,'oak_slab',{...woodShape,label:'Oak Slab',model:'slab'});defBlock(90,'stone_slab',{...stoneShape,label:'Stone Slab',model:'slab'});
defFacing(91,'oak_stairs',{...woodShape,label:'Oak Stairs',model:'stairs'});defFacing(95,'stone_stairs',{...stoneShape,label:'Stone Stairs',model:'stairs'});
defBlock(99,'fence',{...woodShape,label:'Oak Fence',model:'fence'});
defFacing(100,'fence_gate',{...woodShape,label:'Fence Gate',model:'gate'});defFacing(104,'fence_gate_open',{...woodShape,label:'Open Fence Gate',model:'gate_open',drop:100});
defFacing(108,'door',{...woodShape,label:'Oak Door',model:'door',tex:{all:'door_bottom'}});defFacing(112,'door_open',{...woodShape,label:'Open Door',model:'door_open',tex:{all:'door_bottom'},drop:108});
defFacing(116,'door_top',{...woodShape,label:'Oak Door',model:'door',tex:{all:'door_top'},drop:108});defFacing(120,'door_top_open',{...woodShape,label:'Open Door',model:'door_open',tex:{all:'door_top'},drop:108});
defFacing(124,'trapdoor',{...woodShape,label:'Trapdoor',model:'trapdoor',tex:{all:'trapdoor'}});defFacing(128,'trapdoor_open',{...woodShape,label:'Open Trapdoor',model:'trapdoor_open',tex:{all:'trapdoor'},drop:124});
defFacing(132,'ladder',{...woodShape,label:'Ladder',model:'ladder',tex:{all:'ladder'},solid:false});
defBlock(136,'glass_pane',{label:'Glass Pane',model:'pane',tex:{all:'glass'},opaque:false,cutout:true,ao:false,hardness:.3,sound:'glass',drop:0});
defFacing(137,'bed',{...woodShape,label:'Bed',model:'bed',tex:{top:'bed_top',bottom:'planks',side:'bed_side'}});defFacing(141,'bed_head',{...woodShape,label:'Bed',model:'bed',tex:{top:'bed_head',bottom:'planks',side:'bed_side'},drop:137});
defFacing(145,'sign',{...woodShape,label:'Sign',model:'sign',solid:false});
defFacing(149,'wall_torch',{label:'Wall Torch',model:'wall_torch',tex:{all:'torch'},solid:false,opaque:false,ao:false,hardness:0,sound:'wood',light:14,drop:B.torch});
defBlock(153,'oak_slab_top',{...woodShape,label:'Oak Slab',model:'slab_top',drop:89});defBlock(154,'stone_slab_top',{...stoneShape,label:'Stone Slab',model:'slab_top',drop:90});
for(let level=1;level<=7;level++)defBlock(154+level,'water_flow_'+level,{label:'Flowing Water',tex:{all:'water_still'},solid:false,opaque:false,liquid:true,ao:false,cullSelf:true,hardness:-1,fluid:'water',level});
defBlock(162,'water_falling',{label:'Falling Water',tex:{all:'water_still'},solid:false,opaque:false,liquid:true,ao:false,cullSelf:true,hardness:-1,fluid:'water',level:8});
for(let level=0;level<=8;level++)defBlock(163+level,level===0?'lava':level===8?'lava_falling':'lava_flow_'+level,{label:'Lava',tex:{all:'lava_still'},solid:false,opaque:false,liquid:true,ao:false,cullSelf:true,hardness:-1,light:15,fluid:'lava',level});
BLOCKS[B.water].fluid='water';BLOCKS[B.water].level=0;
defBlock(172,'obsidian',{label:'Obsidian',tex:{all:'obsidian'},hardness:50,tool:'pickaxe',needsTool:true,minTier:4});
defBlock(173,'copper_ore',{label:'Copper Ore',tex:{all:'copper_ore'},hardness:3,tool:'pickaxe',needsTool:true,minTier:2,drop:350});
defBlock(174,'lapis_ore',{label:'Lapis Ore',tex:{all:'lapis_ore'},hardness:3,tool:'pickaxe',needsTool:true,minTier:2,drop:352});
defBlock(175,'emerald_ore',{label:'Emerald Ore',tex:{all:'emerald_ore'},hardness:3,tool:'pickaxe',needsTool:true,minTier:3,drop:353});
for(const [i,name] of ['terracotta','red_terracotta','orange_terracotta','yellow_terracotta'].entries())defBlock(176+i,name,{label:name.replace('_',' '),tex:{all:name},hardness:1.25,tool:'pickaxe'});
defBlock(180,'dark_leaves',{label:'Dark Leaves',tex:{all:'dark_leaves'},hardness:.2,tool:'hoe',sound:'grass',opaque:false,cutout:true,drop:0});
for(const [i,name] of ['jungle','acacia'].entries()){defBlock(181+i*2,name+'_log',{label:name+' Log',tex:{top:'log_top',bottom:'log_top',side:name+'_log'},hardness:2,sound:'wood',tool:'axe'});defBlock(182+i*2,name+'_leaves',{label:name+' Leaves',tex:{all:name+'_leaves'},hardness:.2,sound:'grass',opaque:false,cutout:true,drop:0});}
defBlock(185,'mud',{label:'Mud',tex:{all:'mud'},hardness:.5,tool:'shovel',sound:'gravel'});
defBlock(186,'vine',{label:'Vines',tex:{all:'vine'},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass'});
defBlock(187,'lily_pad',{label:'Lily Pad',tex:{all:'lily_pad'},solid:false,opaque:false,model:'flat',ao:false,hardness:0,sound:'grass'});
defBlock(188,'mycelium',{label:'Mycelium',tex:{top:'mycelium',bottom:'dirt',side:'dirt'},hardness:.6,tool:'shovel',sound:'grass',drop:B.dirt});
for(const [i,name] of ['red_mushroom','brown_mushroom'].entries())defBlock(189+i,name,{label:name.replace('_',' '),tex:{all:name},solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass'});
defBlock(191,'spawner',{label:'Monster Spawner',tex:{all:'spawner'},opaque:false,cutout:true,hardness:5,tool:'pickaxe',needsTool:true,drop:0});
defBlock(192,'copper_block',{label:'Copper Block',tex:{all:'copper_block'},hardness:3,tool:'pickaxe',needsTool:true});
defBlock(193,'mushroom_stem',{label:'Mushroom Stem',tex:{all:'mushroom_stem'},hardness:.2,sound:'wood'});defBlock(194,'mushroom_cap',{label:'Mushroom Cap',tex:{all:'mushroom_cap'},hardness:.2,sound:'grass'});
for(let power=0;power<16;power++)defBlock(195+power,power?'wire_'+power:'wire',{label:'Redstone Wire ('+power+')',tex:{all:power?'wire_on':'wire_off'},model:'flat',solid:false,opaque:false,ao:false,hardness:0,drop:B.redstone,wire:power,sound:'stone'});
for(const [id,name,model,tex,powered] of [[211,'lever','lever','lever',false],[212,'lever_on','lever','lever',true],[213,'button','button','stone',false],[214,'button_on','button','stone',true],[215,'pressure_plate','plate','planks',false],[216,'pressure_plate_on','plate','planks',true],[217,'redstone_torch','torch','redstone_torch',true],[218,'redstone_torch_off','torch','torch',false],[219,'redstone_lamp','cube','lamp_off',false],[220,'redstone_lamp_on','cube','lamp_on',true]])defBlock(id,name,{label:name.replaceAll('_',' '),tex:{all:tex},model,solid:model==='cube',opaque:model==='cube',ao:model==='cube',hardness:.5,sound:'wood',powered,light:id===220?15:id===217?7:0,drop:({212:211,214:213,216:215,218:217,220:219})[id]||id});
defFacing(221,'repeater',{label:'Repeater',tex:{all:'repeater'},model:'repeater',opaque:false,ao:false,hardness:0,powered:false});defFacing(225,'repeater_on',{label:'Powered Repeater',tex:{all:'repeater_on'},model:'repeater',opaque:false,ao:false,hardness:0,powered:true,drop:221});
defBlock(229,'tnt',{label:'TNT',tex:{all:'tnt'},hardness:0,sound:'grass'});
defBlock(230,'enchanting_table',{label:'Enchanting Table',tex:{top:'enchant_top',bottom:'obsidian',side:'enchant_side'},model:'enchant',opaque:false,ao:false,hardness:5,tool:'pickaxe',needsTool:true});
defBlock(231,'brewing_stand',{label:'Brewing Stand',tex:{all:'cobblestone'},model:'brewing',opaque:false,ao:false,hardness:.5,container:'brewing'});
defBlock(232,'netherrack',{label:'Netherrack',tex:{all:'netherrack'},hardness:.4,tool:'pickaxe',needsTool:true});
defBlock(233,'soul_sand',{label:'Soul Sand',tex:{all:'soul_sand'},hardness:.5,sound:'sand',tool:'shovel'});
defBlock(234,'nether_quartz_ore',{label:'Nether Quartz Ore',tex:{all:'nether_quartz_ore'},hardness:3,tool:'pickaxe',needsTool:true,drop:367});
defBlock(235,'portal',{label:'Portal',tex:{all:'portal'},model:'portal',solid:false,opaque:false,ao:false,hardness:-1,light:13,drop:0});
defFacing(236,'piston',{label:'Piston',tex:{top:'planks',bottom:'cobblestone',side:'piston_side',front:'piston_front'},hardness:1.5,tool:'pickaxe'});
defFacing(240,'piston_extended',{label:'Extended Piston',tex:{top:'planks',bottom:'cobblestone',side:'piston_side',front:'piston_front'},hardness:1.5,tool:'pickaxe',drop:236});
defFacing(244,'sticky_piston',{label:'Sticky Piston',tex:{top:'planks',bottom:'cobblestone',side:'piston_side',front:'sticky_front'},hardness:1.5,tool:'pickaxe'});
defFacing(248,'piston_head',{label:'Piston Head',tex:{all:'piston_front'},model:'piston_head',opaque:false,ao:false,hardness:1.5,tool:'pickaxe',drop:0});
defBlock(252,'nether_wart_block',{label:'Nether Wart',tex:{all:'nether_wart'},solid:false,opaque:false,plant:true,ao:false,hardness:0,drop:374,sound:'grass',plantHeight:.65});
defBlock(253,'end_stone',{label:'End Stone',tex:{all:'end_stone'},hardness:3,tool:'pickaxe',needsTool:true});
defBlock(254,'star_glass',{label:'End Portal Frame',tex:{all:'end_portal'},opaque:false,ao:false,hardness:.3,sound:'glass',light:8,cullSelf:true});
defBlock(255,'hopper',{label:'Hopper',tex:{all:'furnace_side'},model:'hopper',opaque:false,ao:false,hardness:3,tool:'pickaxe',needsTool:true,container:'hopper'});
// Legacy slab pairs, described the same way as the new families below.
Object.assign(BLOCKS[89],{slabTop:153,slabFull:B.planks});Object.assign(BLOCKS[153],{slabBottom:89,slabFull:B.planks});
Object.assign(BLOCKS[90],{slabTop:154,slabFull:B.stone_bricks});Object.assign(BLOCKS[154],{slabBottom:90,slabFull:B.stone_bricks});

/* ---- Builders' blocks & Caves and Cliffs (save v15). Chunks store 16-bit ids:
   0-255 are the original blocks, 256-511 stay reserved for items, and new blocks
   take 512 upward in this exact order. Append only; never reorder or remove. */
const EXT_BLOCK_BASE=512, BLOCK_ID_LIMIT=1404;
const EXT_TEX={};   // tile name -> texture recipe, drawn by buildCavesCliffsTextures()
let extId=EXT_BLOCK_BASE;
const DYES=[['white',[233,236,236]],['orange',[240,118,19]],['magenta',[189,68,179]],['light_blue',[58,175,217]],['yellow',[248,197,39]],['lime',[112,185,25]],['pink',[237,141,172]],['gray',[62,68,71]],['light_gray',[142,142,134]],['cyan',[21,137,145]],['purple',[121,42,172]],['blue',[53,57,157]],['brown',[114,71,40]],['green',[84,109,27]],['red',[160,39,34]],['black',[20,21,25]]];
const dyeLabel=c=>c.split('_').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
const XSTONE={hardness:1.5,tool:'pickaxe',needsTool:true}, XWOOD={hardness:2,sound:'wood',tool:'axe'}, XSOIL={hardness:.5,sound:'gravel',tool:'shovel'};
const XPLANT={solid:false,opaque:false,plant:true,ao:false,hardness:0,sound:'grass'};
function xTex(name,tex){
  if(Array.isArray(tex)){EXT_TEX[name]=tex;return {all:name};}
  const t={};for(const k in tex){const v=tex[k];if(typeof v==='string')t[k]=v;else{const n=name+'_'+k;EXT_TEX[n]=v;t[k]=n;}}return t;
}
function xb(name,label,o,tex){defBlock(extId++,name,Object.assign({label,tex:xTex(name,tex)},o));return B[name];}
function xFacing(name,label,o,tex){defFacing(extId,name,Object.assign({label,tex:xTex(name,tex)},o));extId+=4;return B[name];}
const SHAPE_FAMILIES=[];   // [slab id, stairs id, full block id]
function xShapes(mat,label,tex,full,o){
  const base=Object.assign({tex,opaque:false,ao:false},o),s=extId;
  defBlock(s,mat+'_slab',Object.assign({},base,{label:label+' Slab',model:'slab',slabTop:s+1,slabFull:full}));
  defBlock(s+1,mat+'_slab_top',Object.assign({},base,{label:label+' Slab',model:'slab_top',drop:s,slabBottom:s,slabFull:full}));
  defFacing(s+2,mat+'_stairs',Object.assign({},base,{label:label+' Stairs',model:'stairs'}));
  extId+=6;SHAPE_FAMILIES.push([s,s+2,full]);
}
// Stone, deepslate and cave stones
xb('granite','Granite',XSTONE,['stone',[154,106,89]]);xb('polished_granite','Polished Granite',XSTONE,['polish',[154,106,89]]);
xb('diorite','Diorite',XSTONE,['speck',[190,190,192],22,[[230,230,232],[120,120,124]]]);xb('polished_diorite','Polished Diorite',XSTONE,['polish',[196,196,198]]);
xb('andesite','Andesite',XSTONE,['stone',[136,136,138]]);xb('polished_andesite','Polished Andesite',XSTONE,['polish',[132,135,134]]);
xb('deepslate','Deepslate',{...XSTONE,hardness:3},{top:['ptop',[86,86,92]],bottom:['ptop',[86,86,92]],side:['deep',[80,80,86]]});
xb('cobbled_deepslate','Cobbled Deepslate',{...XSTONE,hardness:3.5},['cobble',[78,78,84]]);BLOCKS[B.deepslate].drop=B.cobbled_deepslate;
xb('polished_deepslate','Polished Deepslate',{...XSTONE,hardness:3.5},['polish',[72,72,76]]);
xb('deepslate_bricks','Deepslate Bricks',{...XSTONE,hardness:3.5},['bricks',[74,74,78],[44,44,48],2]);
xb('cracked_deepslate_bricks','Cracked Deepslate Bricks',{...XSTONE,hardness:3.5},['bricks',[70,70,74],[40,40,44],2,1]);
xb('deepslate_tiles','Deepslate Tiles',{...XSTONE,hardness:3.5},['tiles',[56,56,60]]);
xb('chiseled_deepslate','Chiseled Deepslate',{...XSTONE,hardness:3.5},['chisel',[62,62,68]]);
xb('tuff','Tuff',XSTONE,['speck',[108,109,102],18,[[130,130,118],[86,88,82]]]);
xb('calcite','Calcite',{...XSTONE,hardness:.75},['speck',[223,224,220],10,[[200,202,200]]]);
xb('smooth_basalt','Smooth Basalt',{...XSTONE,hardness:1.25},['speck',[72,72,78],12]);
xb('basalt','Basalt',{...XSTONE,hardness:1.25},{top:['ptop',[82,82,88]],bottom:['ptop',[82,82,88]],side:['pillar',[78,78,84]]});
xb('polished_basalt','Polished Basalt',{...XSTONE,hardness:1.25},{top:['polish',[96,96,102]],bottom:['polish',[96,96,102]],side:['pillar',[100,100,106]]});
xb('blackstone','Blackstone',XSTONE,['speck',[42,36,41],16,[[62,56,64]]]);
xb('polished_blackstone','Polished Blackstone',{...XSTONE,hardness:2},['polish',[53,48,56]]);
xb('polished_blackstone_bricks','Polished Blackstone Bricks',{...XSTONE,hardness:2},['bricks',[50,44,52],[28,24,30],2]);
xb('gilded_blackstone','Gilded Blackstone',XSTONE,['ore',[42,36,41],[240,190,40],[255,240,140],[180,120,20]]);
xb('dripstone_block','Dripstone Block',XSTONE,['deep',[134,107,92]]);
xb('amethyst_block','Amethyst Block',{...XSTONE,needsTool:false,sound:'glass'},['amethyst',[133,97,191]]);
xb('budding_amethyst','Budding Amethyst',{...XSTONE,needsTool:false,sound:'glass',drop:0},['amethyst',[118,82,176],1]);
xb('mossy_cobblestone','Mossy Cobblestone',{...XSTONE,hardness:2},['cobble',[118,118,118],1]);
xb('mossy_stone_bricks','Mossy Stone Bricks',XSTONE,['bricks',[122,122,122],[80,80,80],4,0,1]);
xb('cracked_stone_bricks','Cracked Stone Bricks',XSTONE,['bricks',[120,120,120],[78,78,78],4,1]);
xb('chiseled_stone_bricks','Chiseled Stone Bricks',XSTONE,['chisel',[122,122,122]]);
xb('smooth_stone','Smooth Stone',{...XSTONE,hardness:2},['polish',[160,160,160]]);
// Sand, sandstone, quartz, prismarine
xb('cut_sandstone','Cut Sandstone',{...XSTONE,hardness:.8},{top:'sandstone_top',bottom:'sandstone_top',side:['tiles',[216,203,152]]});
xb('chiseled_sandstone','Chiseled Sandstone',{...XSTONE,hardness:.8},{top:'sandstone_top',bottom:'sandstone_top',side:['chisel',[216,203,152]]});
xb('smooth_sandstone','Smooth Sandstone',{...XSTONE,hardness:2},{all:'sandstone_top'});
xb('red_sand','Red Sand',{hardness:.5,sound:'sand',tool:'shovel'},['speck',[190,102,33],14,[[210,120,46],[160,84,26]]]);
xb('red_sandstone','Red Sandstone',{...XSTONE,hardness:.8},{top:['speck',[186,99,29],8],bottom:['speck',[186,99,29],8],side:['strata',[182,96,28]]});
xb('cut_red_sandstone','Cut Red Sandstone',{...XSTONE,hardness:.8},['tiles',[186,99,29]]);
xb('smooth_red_sandstone','Smooth Red Sandstone',{...XSTONE,hardness:2},['speck',[186,99,29],8]);
xb('quartz_block','Block of Quartz',{...XSTONE,hardness:.8},['polish',[236,230,223]]);
xb('quartz_bricks','Quartz Bricks',{...XSTONE,hardness:.8},['bricks',[234,228,221],[200,192,184],2]);
xb('quartz_pillar','Quartz Pillar',{...XSTONE,hardness:.8},{top:['ptop',[236,230,223]],bottom:['ptop',[236,230,223]],side:['pillar',[234,228,220]]});
xb('chiseled_quartz_block','Chiseled Quartz Block',{...XSTONE,hardness:.8},['chisel',[232,226,218]]);
xb('smooth_quartz','Smooth Quartz Block',{...XSTONE,hardness:2},['speck',[236,230,223],4]);
xb('prismarine','Prismarine',XSTONE,['speck',[99,156,151],26,[[78,140,124],[120,180,170]]]);
xb('prismarine_bricks','Prismarine Bricks',XSTONE,['bricks',[100,170,155],[72,124,112],2]);
xb('dark_prismarine','Dark Prismarine',XSTONE,['tiles',[52,92,76]]);
xb('sea_lantern','Sea Lantern',{hardness:.3,sound:'glass',light:15},['lamp',[172,200,190],[236,248,240]]);
// Nether and End building blocks
xb('nether_bricks','Nether Bricks',{...XSTONE,hardness:2},['bricks',[48,24,28],[22,10,12],2]);
xb('red_nether_bricks','Red Nether Bricks',{...XSTONE,hardness:2},['bricks',[74,8,10],[40,2,4],2]);
xb('cracked_nether_bricks','Cracked Nether Bricks',{...XSTONE,hardness:2},['bricks',[44,22,26],[20,8,10],2,1]);
xb('chiseled_nether_bricks','Chiseled Nether Bricks',{...XSTONE,hardness:2},['chisel',[48,24,28]]);
xb('magma_block','Magma Block',{...XSTONE,hardness:.5,light:3},['magma']);
xb('crying_obsidian','Crying Obsidian',{hardness:50,tool:'pickaxe',needsTool:true,minTier:4,light:10},['crying']);
xb('purpur_block','Purpur Block',XSTONE,['tiles',[169,125,169]]);
xb('purpur_pillar','Purpur Pillar',XSTONE,{top:['ptop',[171,129,171]],bottom:['ptop',[171,129,171]],side:['pillar',[169,125,169]]});
xb('end_stone_bricks','End Stone Bricks',{...XSTONE,hardness:3},['bricks',[218,224,162],[180,184,130],2]);
// Soils and ice
xb('mud_bricks','Mud Bricks',XSTONE,['bricks',[137,103,79],[100,74,56],2]);
xb('packed_mud','Packed Mud',{hardness:1,sound:'gravel',tool:'pickaxe'},['speck',[142,106,79],14]);
xb('packed_ice','Packed Ice',{hardness:.5,sound:'glass',tool:'pickaxe'},['speck',[141,180,250],10,[[170,200,255]]]);
xb('blue_ice','Blue Ice',{hardness:2.8,sound:'glass',tool:'pickaxe'},['speck',[116,167,253],12,[[150,190,255]]]);
xb('clay','Clay',{hardness:.6,sound:'gravel',tool:'shovel'},['speck',[160,166,179],10]);
xb('coarse_dirt','Coarse Dirt',XSOIL,['speck',[119,85,59],26,[[90,64,44],[150,112,80]]]);
xb('rooted_dirt','Rooted Dirt',XSOIL,['roots',[134,96,67]]);
xb('podzol','Podzol',{...XSOIL,drop:2},{top:['speck',[91,63,24],22,[[122,86,36]]],bottom:'dirt',side:['grassy',[91,63,24]]});
xb('moss_block','Moss Block',{hardness:.1,sound:'grass',tool:'hoe'},['moss',[89,109,45]]);
// Deepslate ores (drops match the stone ores)
for(const [ore,col,hi,lo,o] of [['coal',[42,42,42],[78,78,78],[22,22,22],{drop:257}],['iron',[214,172,142],[236,206,182],[170,130,104],{minTier:2}],['gold',[250,232,70],[255,255,170],[200,150,28],{minTier:3}],['diamond',[96,232,240],[214,255,255],[28,156,168],{minTier:3,drop:264}],['redstone',[206,20,20],[255,92,92],[132,0,0],{minTier:3,drop:273}],['copper',[201,122,76],[232,160,110],[150,82,50],{minTier:2,drop:350}],['lapis',[40,80,190],[90,130,230],[20,40,120],{minTier:2,drop:352}],['emerald',[67,214,131],[160,255,200],[20,140,70],{minTier:3,drop:353}]])
  xb('deepslate_'+ore+'_ore','Deepslate '+dyeLabel(ore)+' Ore',{...XSTONE,hardness:4.5,...o},['ore',[76,76,82],col,hi,lo]);
// Mineral storage blocks
for(const [name,label,col,o] of [['coal_block','Block of Coal',[24,24,26],{hardness:5}],['iron_block','Block of Iron',[220,220,220],{hardness:5,minTier:2}],['gold_block','Block of Gold',[246,208,61],{hardness:3,minTier:3}],['diamond_block','Block of Diamond',[98,236,228],{hardness:5,minTier:3}],['emerald_block','Block of Emerald',[42,203,88],{hardness:5,minTier:3}],['lapis_block','Block of Lapis Lazuli',[31,67,140],{hardness:3,minTier:2}],['redstone_block','Block of Redstone',[176,24,10],{hardness:5}]])
  xb(name,label,{...XSTONE,sound:'stone',...o},['mineral',col]);
xb('raw_iron_block','Block of Raw Iron',{...XSTONE,hardness:5,minTier:2},['raw',[166,136,107]]);
xb('raw_copper_block','Block of Raw Copper',{...XSTONE,hardness:5,minTier:2},['raw',[154,105,79]]);
xb('raw_gold_block','Block of Raw Gold',{...XSTONE,hardness:5,minTier:3},['raw',[221,169,46]]);
xb('exposed_copper','Exposed Copper',{...XSTONE,hardness:3},['copper',[161,125,103],[100,160,120],.25]);
xb('weathered_copper','Weathered Copper',{...XSTONE,hardness:3},['copper',[108,153,110],[80,170,140],.55]);
xb('oxidized_copper','Oxidized Copper',{...XSTONE,hardness:3},['copper',[82,162,132],[70,180,150],.9]);
xb('cut_copper','Cut Copper',{...XSTONE,hardness:3},['tiles',[191,107,80]]);
// Wood
xb('jungle_planks','Jungle Planks',XWOOD,['planks',[160,115,80],[108,74,50]]);
xb('acacia_planks','Acacia Planks',XWOOD,['planks',[168,90,50],[116,60,32]]);
xb('dark_oak_log','Dark Oak Log',XWOOD,{top:['logtop',[86,60,36],[70,48,28],[60,46,30]],bottom:['logtop',[86,60,36],[70,48,28],[60,46,30]],side:['logside',[60,46,30],[38,28,18]]});
xb('dark_oak_planks','Dark Oak Planks',XWOOD,['planks',[66,43,20],[40,26,12]]);
xb('mangrove_log','Mangrove Log',XWOOD,{top:['logtop',[118,54,48],[96,42,38],[84,66,48]],bottom:['logtop',[118,54,48],[96,42,38],[84,66,48]],side:['logside',[84,66,48],[60,46,34]]});
xb('mangrove_planks','Mangrove Planks',XWOOD,['planks',[117,54,48],[78,34,30]]);
xb('bamboo_planks','Bamboo Planks',XWOOD,['planks',[194,173,80],[150,130,50]]);
xb('crimson_stem','Crimson Stem',XWOOD,{top:['logtop',[130,50,80],[100,40,64],[94,26,30]],bottom:['logtop',[130,50,80],[100,40,64],[94,26,30]],side:['logside',[100,30,40],[150,40,40]]});
xb('crimson_planks','Crimson Planks',XWOOD,['planks',[101,48,70],[66,30,46]]);
xb('warped_stem','Warped Stem',XWOOD,{top:['logtop',[56,140,130],[44,110,100],[58,58,78]],bottom:['logtop',[56,140,130],[44,110,100],[58,58,78]],side:['logside',[58,58,78],[30,150,130]]});
xb('warped_planks','Warped Planks',XWOOD,['planks',[43,104,99],[28,72,68]]);
xb('stripped_oak_log','Stripped Oak Log',XWOOD,{top:'log_top',bottom:'log_top',side:['logside',[177,144,86],[150,118,70]]});
xb('stripped_spruce_log','Stripped Spruce Log',XWOOD,{top:'spruce_log_top',bottom:'spruce_log_top',side:['logside',[116,90,52],[96,72,40]]});
xb('stripped_birch_log','Stripped Birch Log',XWOOD,{top:'birch_log_top',bottom:'birch_log_top',side:['logside',[196,176,118],[176,156,100]]});
for(const [name,label,pal] of [['azalea_leaves','Azalea Leaves',[[90,116,44],[104,132,52],[78,102,38]]],['flowering_azalea_leaves','Flowering Azalea Leaves',[[90,116,44],[104,132,52],[200,110,200]]],['mangrove_leaves','Mangrove Leaves',[[60,120,40],[74,140,48],[50,104,32]]]])
  xb(name,label,{tool:'hoe',hardness:.2,sound:'grass',opaque:false,cutout:true,drop:0},['leaves',pal]);
// Sixteen colours of wool, concrete, terracotta and stained glass
for(const [c,col] of DYES)if(c!=='white')xb(c+'_wool',dyeLabel(c)+' Wool',{hardness:.8,sound:'cloth'},['wool',col]);
for(const [c,col] of DYES)xb(c+'_concrete',dyeLabel(c)+' Concrete',{...XSTONE,hardness:1.8},['concrete',col]);
for(const [c,col] of DYES)if(!['red','orange','yellow'].includes(c))xb(c+'_terracotta',dyeLabel(c)+' Terracotta',{hardness:1.25,tool:'pickaxe'},['terra',col]);
for(const [c,col] of DYES)xb(c+'_stained_glass',dyeLabel(c)+' Stained Glass',{hardness:.3,sound:'glass',opaque:false,cutout:true,ao:false,cullSelf:true,drop:0},['sglass',col]);
// Lights and decoration
xb('shroomlight','Shroomlight',{hardness:1,sound:'wood',tool:'hoe',light:15},['lamp',[240,146,70],[255,220,140]]);
xb('ochre_froglight','Ochre Froglight',{hardness:.3,sound:'glass',light:15},['lamp',[246,226,160],[255,250,214]]);
xb('verdant_froglight','Verdant Froglight',{hardness:.3,sound:'glass',light:15},['lamp',[204,236,180],[240,255,224]]);
xb('pearlescent_froglight','Pearlescent Froglight',{hardness:.3,sound:'glass',light:15},['lamp',[240,214,226],[255,244,250]]);
xb('pumpkin','Pumpkin',{hardness:1,sound:'wood',tool:'axe'},{top:['ptop',[198,118,24]],bottom:['ptop',[198,118,24]],side:['gourd',[214,128,26]]});
xFacing('carved_pumpkin','Carved Pumpkin',{hardness:1,sound:'wood',tool:'axe'},{top:['ptop',[198,118,24]],bottom:['ptop',[198,118,24]],side:['gourd',[214,128,26]],front:['face',[214,128,26],0]});
xFacing('jack_o_lantern',"Jack o'Lantern",{hardness:1,sound:'wood',tool:'axe',light:15},{top:['ptop',[198,118,24]],bottom:['ptop',[198,118,24]],side:['gourd',[214,128,26]],front:['face',[214,128,26],1]});
xb('melon','Melon',{hardness:1,sound:'wood',tool:'axe'},{top:['ptop',[120,150,36]],bottom:['ptop',[120,150,36]],side:['gourd',[100,150,30],1]});
xb('bone_block','Bone Block',XSTONE,{top:['ptop',[226,222,200]],bottom:['ptop',[226,222,200]],side:['pillar',[222,218,196]]});
xb('honeycomb_block','Honeycomb Block',{hardness:.6,sound:'cloth'},['honey']);
xb('slime_block','Slime Block',{hardness:0,sound:'cloth'},['slime']);
xb('sponge','Sponge',{hardness:.6,sound:'grass',tool:'hoe'},['sponge']);
xb('dried_kelp_block','Dried Kelp Block',{hardness:.5,sound:'grass',tool:'hoe'},['kelp']);
xb('target','Target',{hardness:.5,sound:'grass',tool:'hoe'},{top:['target',1],bottom:['target',1],side:['target',0]});
xb('note_block','Note Block',XWOOD,['jukebox',0]);
xb('jukebox','Jukebox',XWOOD,{top:['jukebox',1],bottom:['planks',[160,115,80],[108,74,50]],side:['jukebox',0]});
xb('barrel','Barrel',{...XWOOD,hardness:2.5,container:'chest'},{top:['barrel',1],bottom:['barrel',1],side:['barrel',0]});
// Cave and meadow plants
for(const [name,label,o] of [['pointed_dripstone','Pointed Dripstone',{hardness:1.5,sound:'stone',tool:'pickaxe',placeAny:true}],['amethyst_cluster','Amethyst Cluster',{hardness:1.5,sound:'glass',light:5,placeAny:true}],['cave_vines','Cave Vines',{light:14,placeAny:true,hanging:true}],['hanging_roots','Hanging Roots',{placeAny:true,hanging:true}],['azalea','Azalea',{}],['flowering_azalea','Flowering Azalea',{}],['fern','Fern',{drop:0}]])
  xb(name,label,{...XPLANT,...o},['cross',name]);
for(const [name,label,petal,center] of [['cornflower','Cornflower',[70,100,220],[40,60,170]],['allium','Allium',[180,110,230],[140,70,200]],['azure_bluet','Azure Bluet',[240,240,250],[240,220,90]],['oxeye_daisy','Oxeye Daisy',[245,245,240],[240,200,40]],['blue_orchid','Blue Orchid',[40,170,240],[20,120,200]],['lily_of_the_valley','Lily of the Valley',[250,250,250],[220,230,220]],['red_tulip','Red Tulip',[220,40,40],[170,20,20]],['orange_tulip','Orange Tulip',[244,130,30],[200,90,20]],['white_tulip','White Tulip',[240,240,240],[210,210,214]],['pink_tulip','Pink Tulip',[240,170,200],[220,120,170]]])
  xb(name,label,XPLANT,['flower',petal,center]);
xb('moss_carpet','Moss Carpet',{solid:false,opaque:false,model:'flat',ao:false,hardness:.1,sound:'grass'},['moss',[89,109,45]]);
xb('glow_lichen','Glow Lichen',{solid:false,opaque:false,model:'flat',ao:false,hardness:.2,sound:'grass',light:7,placeAny:true,drop:0},['lichen']);
// Slabs and stairs for builders
for(const [mat,label,tile,full,o] of [['cobblestone','Cobblestone','cobblestone',B.cobblestone],['mossy_cobblestone','Mossy Cobblestone','mossy_cobblestone',B.mossy_cobblestone],['brick','Brick','bricks',B.bricks],['sandstone','Sandstone',{top:'sandstone_top',bottom:'sandstone_top',side:'sandstone_side'},B.sandstone],['smooth_stone','Smooth Stone','smooth_stone',B.smooth_stone],
  ['granite','Granite','granite',B.granite],['diorite','Diorite','diorite',B.diorite],['andesite','Andesite','andesite',B.andesite],['cobbled_deepslate','Cobbled Deepslate','cobbled_deepslate',B.cobbled_deepslate],['polished_deepslate','Polished Deepslate','polished_deepslate',B.polished_deepslate],['deepslate_brick','Deepslate Brick','deepslate_bricks',B.deepslate_bricks],['deepslate_tile','Deepslate Tile','deepslate_tiles',B.deepslate_tiles],
  ['blackstone','Blackstone','blackstone',B.blackstone],['quartz','Quartz','quartz_block',B.quartz_block],['prismarine','Prismarine','prismarine',B.prismarine],['nether_brick','Nether Brick','nether_bricks',B.nether_bricks],['purpur','Purpur','purpur_block',B.purpur_block],['end_stone_brick','End Stone Brick','end_stone_bricks',B.end_stone_bricks],['mud_brick','Mud Brick','mud_bricks',B.mud_bricks],['red_sandstone','Red Sandstone','smooth_red_sandstone',B.red_sandstone],['tuff','Tuff','tuff',B.tuff],['cut_copper','Cut Copper','cut_copper',B.cut_copper]])
  xShapes(mat,label,typeof tile==='string'?{all:tile}:tile,full,XSTONE);
for(const [mat,label,tile,full] of [['spruce','Spruce','spruce_planks',B.spruce_planks],['birch','Birch','birch_planks',B.birch_planks],['cherry','Cherry','cherry_planks',B.cherry_planks],['jungle','Jungle','jungle_planks',B.jungle_planks],['acacia','Acacia','acacia_planks',B.acacia_planks],['dark_oak','Dark Oak','dark_oak_planks',B.dark_oak_planks],['mangrove','Mangrove','mangrove_planks',B.mangrove_planks],['bamboo','Bamboo','bamboo_planks',B.bamboo_planks],['crimson','Crimson','crimson_planks',B.crimson_planks],['warped','Warped','warped_planks',B.warped_planks]])
  xShapes(mat,label,{all:tile},full,XWOOD);
// Uranium (section 47): pitchblende ore with yellow-green autunite crusts, its deepslate
// variant, a raw block and the enrichment table (a centrifuge cascade; container 'enrichment').
xb('uranium_ore','Uranium Ore',{...XSTONE,hardness:3.5,minTier:3},['sore',[44,46,40],[214,222,64],[120,150,40],6]);
xb('deepslate_uranium_ore','Deepslate Uranium Ore',{...XSTONE,hardness:5,minTier:3},['ore',[64,64,70],[44,46,40],[226,232,78],[130,160,44]]);
xb('raw_uranium_block','Block of Raw Uranium',{...XSTONE,hardness:5,minTier:3},['raw',[92,98,64]]);
xb('enrichment_table','Enrichment Table',{...XSTONE,hardness:3.5,minTier:1,container:'enrichment'},{top:'enrich_top',bottom:'enrich_bottom',side:'enrich_side'});
// Nether Update (section 48 draws the tiles): biome soils, fungi, vines, ores, bastion stone
// and netherite. Nether plants only sit on the soils listed in `soils`.
xb('crimson_nylium','Crimson Nylium',{...XSTONE,hardness:.4,drop:B.netherrack},{top:'crimson_nylium_top',bottom:'netherrack',side:'crimson_nylium_side'});
xb('warped_nylium','Warped Nylium',{...XSTONE,hardness:.4,drop:B.netherrack},{top:'warped_nylium_top',bottom:'netherrack',side:'warped_nylium_side'});
xb('wart_block','Nether Wart Block',{hardness:1,sound:'grass',tool:'hoe'},{all:'wart_block'});
xb('warped_wart_block','Warped Wart Block',{hardness:1,sound:'grass',tool:'hoe'},{all:'warped_wart_block'});
xb('soul_soil','Soul Soil',{hardness:.5,sound:'sand',tool:'shovel'},{all:'soul_soil'});
xb('nether_gold_ore','Nether Gold Ore',{...XSTONE,hardness:3,minTier:1,dropCount:[2,6]},{all:'nether_gold_ore'});
xb('ancient_debris','Ancient Debris',{...XSTONE,hardness:30,minTier:4},{top:'ancient_debris_top',bottom:'ancient_debris_top',side:'ancient_debris_side'});
for(const [name,label,o] of [['crimson_fungus','Crimson Fungus',{}],['warped_fungus','Warped Fungus',{}],['crimson_roots','Crimson Roots',{}],['warped_roots','Warped Roots',{}],['nether_sprouts','Nether Sprouts',{drop:0}],
  ['weeping_vines','Weeping Vines',{placeAny:true,hanging:true}],['twisting_vines','Twisting Vines',{placeAny:true}]])xb(name,label,{...XPLANT,nether:true,...o},{all:name});
xb('cracked_polished_blackstone_bricks','Cracked Polished Blackstone Bricks',{...XSTONE,hardness:2},{all:'cracked_polished_blackstone_bricks'});
xb('chiseled_polished_blackstone','Chiseled Polished Blackstone',{...XSTONE,hardness:2},{all:'chiseled_polished_blackstone'});
xb('netherite_block','Block of Netherite',{...XSTONE,hardness:50,minTier:4},{all:'netherite_block'});
xb('nether_brick_fence','Nether Brick Fence',{...XSTONE,hardness:2,opaque:false,ao:false,model:'fence'},{all:'nether_bricks'});
xb('soul_torch','Soul Torch',{solid:false,opaque:false,model:'torch',ao:false,hardness:0,sound:'wood',light:10},{all:'soul_torch'});
xb('respawn_anchor','Respawn Anchor',{...XSTONE,hardness:50,minTier:4},{top:'respawn_anchor_top',bottom:'crying_obsidian',side:'respawn_anchor_side'});
for(const [mat,label,tile,full] of [['polished_blackstone','Polished Blackstone','polished_blackstone',B.polished_blackstone],['polished_blackstone_brick','Polished Blackstone Brick','polished_blackstone_bricks',B.polished_blackstone_bricks],['red_nether_brick','Red Nether Brick','red_nether_bricks',B.red_nether_bricks]])
  xShapes(mat,label,{all:tile},full,XSTONE);
// Gravestones (section 50): a headstone that holds a survival player's items where they died.
// Not obtainable as an item; blast-proof so creepers can't scatter the loot.
xFacing('grave','Gravestone',{hardness:2,sound:'stone',tool:'pickaxe',model:'grave',opaque:false,ao:false,container:'grave',drop:0,blastProof:true},{top:['grave',2],bottom:'cobblestone',side:['grave',0],front:['grave',1]});
// The Atomic Age (section 57 draws the tiles and runs everything): the armory, silo and
// test-site blocks, the atomic bomb, blast scars (scorched earth, fused rock, trinitite glass,
// charred logs, ash) and the Fission Gate to Ground Zero.
const XMIL={hardness:5,tool:'pickaxe',needsTool:true,sound:'stone'};
xb('armory_workbench','Armory Workbench',{hardness:3.5,tool:'pickaxe',sound:'stone'},{top:'armory_top',bottom:'steel_plating',side:'armory_side'});
xb('steel_block','Block of Steel',XMIL,{all:'steel_block'});
xb('lead_block','Block of Lead',{...XMIL,minTier:2},{all:'lead_block'});
xb('reinforced_concrete','Reinforced Concrete',{...XMIL,hardness:12,minTier:3},{all:'reinforced_concrete'});
xb('cracked_concrete','Cracked Concrete',{...XMIL,hardness:6},{all:'cracked_concrete'});
xb('hazard_block','Hazard Stripes',XMIL,{all:'hazard_block'});
xb('steel_plating','Steel Plating',XMIL,{all:'steel_plating'});
xb('metal_grate','Metal Grate',{...XMIL,hardness:3,opaque:false,cutout:true,ao:false},{all:'metal_grate'});
xb('chain_link_fence','Chain-Link Fence',{...XMIL,hardness:2,needsTool:false,model:'pane',opaque:false,cutout:true,ao:false},{all:'chain_link'});
xb('warning_light','Warning Light',{hardness:1,sound:'glass',light:12},{all:'warning_light'});
xFacing('control_console','Control Console',{...XMIL,light:7},{top:'console_top',bottom:'steel_plating',side:'console_side',front:'console_front'});
xFacing('launch_console','Launch Console',{...XMIL,light:7,container:'console'},{top:'console_top',bottom:'steel_plating',side:'console_side',front:'launch_front'});
xb('launch_pad','Launch Pad',{...XMIL,hardness:6,container:'launchpad'},{top:'launch_pad_top',bottom:'steel_plating',side:'launch_pad_side'});
xb('silo_hatch','Silo Hatch',{...XMIL,hardness:15,minTier:3},{all:'silo_hatch'});
xb('atomic_bomb','Atomic Bomb',{hardness:3,tool:'pickaxe',sound:'stone'},{top:'bomb_top',bottom:'bomb_top',side:'bomb_side'});
xb('scorched_earth','Scorched Earth',{hardness:.6,sound:'gravel',tool:'shovel'},{all:'scorched_earth'});
xb('fused_rock','Fused Rock',{...XSTONE,hardness:2},{all:'fused_rock'});
xb('trinitite','Trinitite',{hardness:.8,sound:'glass',tool:'pickaxe'},{all:'trinitite'});
xb('charred_log','Charred Log',{...XWOOD,drop:257},{top:'charred_log_top',bottom:'charred_log_top',side:'charred_log'});
xb('ash_layer','Ash',{solid:false,opaque:false,model:'layer',ao:false,hardness:.1,sound:'snow',tool:'shovel',drop:0},{all:'ash'});
xb('radioactive_sludge','Radioactive Sludge',{hardness:.6,sound:'gravel',tool:'shovel',light:10},{all:'sludge'});
xb('fission_gate','Fission Gate',{model:'portal',solid:false,opaque:false,cutout:true,ao:false,hardness:-1,light:13,drop:0},{all:'fission_gate'});
xb('sandbags','Sandbags',{hardness:1.2,sound:'sand',tool:'shovel'},{top:'sandbags_top',bottom:'sandbags_top',side:'sandbags'});
xb('ammo_crate','Ammo Crate',{...XWOOD,hardness:2.5,container:'chest'},{top:'ammo_crate_top',bottom:'ammo_crate_top',side:'ammo_crate_side'});
// Fire (985): lit with flint and steel or a fire charge; spreads to and eats flammable blocks (section 59)
xb('fire','Fire',{...XPLANT,sound:'cloth',light:15,drop:0,noItem:true,fire:true},['fn',(P,R)=>{
 const h=[];for(let x=0;x<16;x++)h[x]=4+Math.sin(x*1.7)*1.5+Math.sin(x*.6+1)*1.2+R()*2;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const top=16-h[x],t=(y-top)/h[x];if(y<top){P(x,y,[0,0,0],0);continue;}
  const core=Math.abs(x-7.5)<3.5-t*1.2&&t>.35;P(x,y,t<.12?vary([170,40,14],R,14):core?vary([255,236,150],R,12):t<.4?vary([238,110,22],R,16):vary([252,170,40],R,16));}}]);
// Workshop & village blocks (986-989, section 61): the anvil, a campfire that cooks, the lectern and
// the village bell. Their shapes give some boxes their own tile (7th entry, see rotateShape).
xb('anvil','Anvil',{hardness:5,tool:'pickaxe',needsTool:true,minTier:1,sound:'stone',model:'anvil',opaque:false,ao:false},{top:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x<2||x>13||y<1||y>14,w=Math.abs(x-7.5)<4.5&&Math.abs(y-7.5)<3;P(x,y,vary(e?[52,52,56]:w?[96,96,102]:[70,70,76],R,10));}}],
 bottom:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([56,56,60],R,12));}],side:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y<2?[86,86,92]:y>13?[44,44,48]:[64,64,70],R,10));}]});
xb('campfire','Campfire',{hardness:2,tool:'axe',sound:'wood',model:'campfire',opaque:false,ao:false,light:15,container:'campfire',flame:true},{top:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y%5===0?[66,46,26]:[96,70,40],R,14));}],
 bottom:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([82,60,34],R,14));}],side:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(x%4===0?[58,40,22]:[90,64,36],R,16));}]});
xb('lectern','Lectern',{hardness:2.5,tool:'axe',sound:'wood',model:'lectern',opaque:false,ao:false},{top:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const page=x>2&&x<13&&y>3&&y<13,spine=x===7||x===8;P(x,y,vary(page?(spine?[150,120,80]:(y%2&&x%5!==2?[214,206,180]:[232,226,204])):[160,115,70],R,8));}}],
 bottom:'planks',side:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y%4===0?[120,86,50]:x%8===3?[170,124,76]:[156,112,68],R,12));}]});
xb('bell','Bell',{hardness:5,tool:'pickaxe',sound:'stone',model:'bell',opaque:false,ao:false},{all:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const hl=x>3&&x<6;P(x,y,vary(hl?[255,236,140]:y>12?[176,128,30]:[232,186,58],R,10));}}]});
// The Ocean Update (990-1001, section 65): kelp and seagrass (aquatic plants: they always sit in
// water and count as water for swimming and water faces), four reef corals as blocks and fans,
// dead coral and the wet sponge.
const XAQUA={...XPLANT,aquatic:true,placeAny:true};
xb('kelp','Kelp',{...XAQUA,sound:'grass'},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);for(const [cx,ph,c] of [[5,0,[52,120,44]],[10,2.1,[68,140,52]],[8,4,[40,104,38]]])for(let y=0;y<16;y++){const x=Math.round(cx+Math.sin(y*.55+ph)*1.6);P(x,y,vary(c,R,14));P(x+1,y,vary([c[0]*.8,c[1]*.8,c[2]*.8],R,10));if(y%5===2)P(x+2,y,vary(c,R,10));}}]);
xb('seagrass','Seagrass',{...XAQUA,sound:'grass',drop:0,plantHeight:.75},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);for(let k=0;k<7;k++){const x0=1+k*2+(R()*2|0),h=6+(R()*9|0);for(let j=0;j<h;j++){const x=Math.round(x0+Math.sin(j*.4+k)*.8);P(x,15-j,vary(k%2?[70,150,60]:[50,128,48],R,14));}}}]);
const CORALS=[['azure',[56,110,222],[150,200,255]],['rose',[214,84,150],[255,170,210]],['amber',[230,186,48],[255,236,140]],['violet',[148,76,204],[210,160,255]]];
for(const [c,col,hi] of CORALS)xb(c+'_coral_block',dyeLabel(c)+' Coral Block',{...XSTONE,hardness:1.5,coral:c},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.12?hi:r>.86?[col[0]*.6,col[1]*.6,col[2]*.6]:vary(col,R,16));}for(let i=0;i<10;i++){const x=R()*16|0,y=R()*16|0;P(x,y,[col[0]*.45,col[1]*.45,col[2]*.45]);}}]);
for(const [c,col,hi] of CORALS)xb(c+'_coral',dyeLabel(c)+' Coral',{...XAQUA,coral:c,drop:0},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);
 const br=(x,y,dx,len)=>{for(let k=0;k<len;k++){P(Math.round(x),Math.round(y),k===len-1?hi:vary(col,R,12));x+=dx;y-=1;if(R()<.3)dx=-dx*.8;}};br(8,15,0,7);br(8,11,.7,5);br(8,11,-.7,5);br(8,8,.5,4);br(8,8,-.5,5);}]);
xb('dead_coral_block','Dead Coral Block',{...XSTONE,hardness:1.5},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.15?[160,154,148]:r>.85?[96,92,88]:vary([128,122,116],R,12));}}]);
xb('wet_sponge','Wet Sponge',{hardness:.6,sound:'grass',tool:'hoe'},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary([160,150,50],R,16));for(let i=0;i<14;i++){const x=R()*15|0,y=R()*15|0;P(x,y,[96,88,24]);P(x+1,y,[110,100,30]);}for(let i=0;i<8;i++)P(R()*16|0,R()*16|0,[180,200,220]);}]);
// The Outer Realm (1002-1012): ground, flora and fungus blocks for its four biomes, and the arena's heart pedestals.
const XREALM={...XSTONE,hardness:2.2};
xb('prismstone','Prismstone',XREALM,['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const f=((x+y*2)%7===0)||((x*3-y)%11===0);P(x,y,vary(f?[236,214,250]:(x>>2)+(y>>2)&1?[196,170,222]:[178,152,210],R,12));}}]);
xb('prism_shard','Prism Shard',{...XPLANT,placeAny:true,sound:'glass',light:7},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);for(const [cx,h,w] of [[8,13,2],[4,8,1],[12,9,1]])for(let j=0;j<h;j++){const ww=Math.max(0,Math.round(w*(1-j/h)+.4));for(let k=-ww;k<=ww;k++)P(cx+k,15-j,j>h-3?[255,240,255]:k===-ww?[250,200,255]:vary([214,150,250],R,14));}}]);
xb('glowcap_turf','Glowcap Turf',{hardness:.8,sound:'grass',tool:'shovel'},{top:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.07?[120,255,220]:vary(r<.5?[34,104,100]:[26,86,92],R,14));}}],bottom:'end_stone',side:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=4+Math.round(Math.sin(x*1.3)*1.2);P(x,y,y<d?vary(R()<.08?[120,255,220]:[30,96,96],R,14):vary([219,222,158],R,14));}}]});
xb('glowcap_cap','Glowcap Cap',{hardness:1,sound:'wood',tool:'axe',light:12},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const s=((x-4)**2+(y-5)**2<5)||((x-11)**2+(y-10)**2<6)||((x-12)**2+(y-3)**2<3);P(x,y,s?[200,255,236]:vary([40,190,190],R,22));}}]);
xb('glowcap_sprout','Glowcap Sprout',{...XPLANT,placeAny:true,light:7},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);for(const [cx,h,r] of [[8,10,3],[4,6,2],[12,7,2]]){for(let j=0;j<h;j++)P(cx,15-j,[170,210,190]);for(let k=-r;k<=r;k++){P(cx+k,15-h,vary([60,220,210],R,16));if(Math.abs(k)<r)P(cx+k,14-h,[180,255,240]);}}}]);
xb('cinder_slate','Cinder Slate',XREALM,['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const crack=Math.abs(Math.sin(x*.9+y*.4)+Math.sin(y*1.3-x*.2))<.12;P(x,y,crack?[255,120,40]:vary(y%5===0?[44,38,40]:[62,54,56],R,12));}}]);
xb('emberbloom','Emberbloom',{...XPLANT,placeAny:true,light:9},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);for(let j=0;j<9;j++)P(8,15-j,[60,40,40]);P(7,11,[80,50,40]);P(6,10,[80,50,40]);for(const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,-1],[1,1],[-1,1],[0,-2],[2,0],[-2,0]])P(8+dx,5+dy,Math.abs(dx)+Math.abs(dy)>1?[255,90,30]:[255,200,80]);P(8,5,[255,250,200]);}]);
xb('rimeglass','Rimeglass',{hardness:.8,sound:'glass',tool:'pickaxe'},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const f=(x+y)%9===0||(x-y+16)%13===0;P(x,y,f?[240,255,255]:vary(x<2||y<2?[200,240,250]:[150,206,236],R,10));}}]);
xb('frostfern','Frostfern',{...XPLANT,placeAny:true},['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[0,0,0],0);for(const [cx,h,lean] of [[8,13,0],[4,9,-.25],[12,10,.25]])for(let j=0;j<h;j++){const x=Math.round(cx+lean*j);P(x,15-j,vary([170,220,236],R,12));if(j%2&&j>1){P(x-1,15-j,[220,245,255]);P(x+1,14-j,[200,236,250]);}}}]);
xb('realm_pedestal','Heart Pedestal',{hardness:-1,sound:'stone'},{top:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=Math.min(x,y,15-x,15-y),d=Math.hypot(x-7.5,y-7.5);P(x,y,d<3.5?[16,10,24]:d<4.6?[120,90,150]:vary(e<2?[60,50,70]:[96,84,108],R,10));}}],bottom:'obsidian',side:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y<3||y>12?[60,50,70]:(x%5===2?[130,100,160]:[90,78,102]),R,10));}]});
xb('realm_pedestal_lit','Kindled Pedestal',{hardness:-1,sound:'stone',light:15,drop:0},{top:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=Math.min(x,y,15-x,15-y),d=Math.hypot(x-7.5,y-7.5);P(x,y,d<3.5?[255,240,255]:d<4.6?[230,140,255]:vary(e<2?[60,50,70]:[96,84,108],R,10));}}],bottom:'obsidian',side:['fn',(P,R)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,vary(y<3||y>12?[60,50,70]:(x%5===2?[240,170,255]:[90,78,102]),R,10));}]});
// Deep Dark + redstone expansion (append-only block IDs 1013-1023).
// Keep all earlier block IDs stable: existing saved chunks store these numeric IDs.
defBlock(1013,'sculk',{label:'Sculk',tex:{all:'sculk'},hardness:.6,sound:'stone',tool:'hoe',needsTool:false});
defBlock(1014,'sculk_sensor',{label:'Sculk Sensor',tex:{all:'sculk_sensor'},hardness:1.5,sound:'stone',light:3,model:'cube',redstoneComponent:'sculk_sensor'});
defBlock(1015,'sculk_shrieker',{label:'Sculk Shrieker',tex:{all:'sculk_shrieker'},hardness:3,sound:'stone',redstoneComponent:'sculk_shrieker'});
defBlock(1016,'sculk_catalyst',{label:'Sculk Catalyst',tex:{all:'sculk_catalyst'},hardness:3,sound:'stone',light:6});
defBlock(1017,'reinforced_deepslate',{label:'Reinforced Deepslate',tex:{all:'reinforced_deepslate'},hardness:-1,sound:'stone',tool:'pickaxe',needsTool:true});
defBlock(1018,'ancient_city_bricks',{label:'Deepslate City Bricks',tex:{all:'ancient_city_bricks'},hardness:3.5,sound:'stone',tool:'pickaxe',needsTool:true});
defBlock(1019,'comparator',{label:'Redstone Comparator',tex:{all:'comparator'},hardness:0,sound:'stone',model:'repeater',facing:0,opaque:false,ao:false,redstoneComponent:'comparator'});
defBlock(1020,'observer',{label:'Observer',tex:{all:'observer'},hardness:3,sound:'stone',tool:'pickaxe',needsTool:true,redstoneComponent:'observer'});
defBlock(1021,'dropper',{label:'Dropper',tex:{all:'dropper'},hardness:3.5,sound:'stone',tool:'pickaxe',needsTool:true,container:'dispenser',facing:0,redstoneComponent:'dropper'});
defBlock(1022,'daylight_detector',{label:'Daylight Detector',tex:{all:'daylight_detector'},hardness:.2,sound:'wood',tool:'axe',opaque:false,ao:false,redstoneComponent:'daylight_detector'});
defBlock(1023,'tripwire_hook',{label:'Tripwire Hook',tex:{all:'tripwire_hook'},hardness:.4,sound:'wood',tool:'axe',opaque:false,ao:false,model:'lever',redstoneComponent:'tripwire_hook'});
// Minecart track family. These IDs live above the original item range so block and item
// registries remain disjoint; the sparse range is intentional and serialized to mesh workers.
for(const [id,name,label,tex,drop] of [
 [1400,'rail','Rail','rail',1251],[1401,'powered_rail','Powered Rail','powered_rail',1252],
 [1402,'detector_rail','Detector Rail','detector_rail',1253],[1403,'activator_rail','Activator Rail','activator_rail',1254]
])defBlock(id,name,{label,tex:{all:tex},solid:false,opaque:false,ao:false,cutout:true,model:'rail',hardness:.7,sound:'metal',tool:'pickaxe',drop,rail:true,railKind:name});
if(extId>BLOCK_ID_LIMIT)throw Error('Block id space exhausted');
const BLOCK_COUNT = BLOCKS.length;
const LEAVES = new Set([8,30,39,41]);

// Non-block items (ids >= 256)
const ITEMS = {};
function defItem(id, name, o){ ITEMS[id] = Object.assign({id,name,label:name,icon:name,stack:64},o); B[name]=id; }
defItem(256,'stick',{label:'Stick'});
defItem(257,'coal',{label:'Coal'});
defItem(264,'diamond',{label:'Diamond'});
defItem(267,'iron_ingot',{label:'Iron Ingot'});
defItem(268,'apple',{label:'Apple',food:4});
defItem(269,'gold_ingot',{label:'Gold Ingot'});
defItem(272,'bread',{label:'Bread',food:5});
defItem(273,'redstone',{label:'Redstone Dust'});
// Entity loot and breeding ingredients (stable item IDs).
for(const [id,name,label,food] of [[274,'wheat','Wheat',0],[275,'seeds','Wheat Seeds',0],[276,'leather','Leather',0],[277,'feather','Feather',0],[280,'raw_pork','Raw Pork',3],[281,'cooked_pork','Cooked Pork',8],[282,'raw_beef','Raw Beef',3],[283,'cooked_beef','Cooked Beef',8],[284,'raw_chicken','Raw Chicken',2],[285,'cooked_chicken','Cooked Chicken',6]]) defItem(id,name,{label,food});
for(const [id,name,label] of [[286,'bone','Bone'],[287,'gunpowder','Gunpowder'],[288,'arrow','Arrow'],[289,'rotten_flesh','Rotten Flesh'],[290,'string','String'],[292,'flint','Flint']])defItem(id,name,{label});
defItem(291,'bow',{label:'Bow',stack:1});ITEMS[B.rotten_flesh].food=2;
// Tools: 4 materials x 5 kinds, ids 300+
const TOOL_MATS = [['wooden','Wooden',1,2],['stone','Stone',2,4],['iron','Iron',3,6],['diamond','Diamond',4,8],['golden','Golden',1,12]];
const TOOL_KINDS = [['pickaxe','Pickaxe'],['axe','Axe'],['shovel','Shovel'],['sword','Sword'],['hoe','Hoe']];
TOOL_MATS.forEach(([m,ml,tier,speed],mi)=>TOOL_KINDS.forEach(([k,kl],ki)=>{
  defItem(300+mi*5+ki, m+'_'+k, {label:ml+' '+kl, tool:k, tier, speed: k==='sword'?1.5:speed, stack:1, durability:({wooden:59,stone:131,iron:250,diamond:1561,golden:32})[m], material:m});
}));
ITEMS[B.bow].durability=384;
defItem(293,'iron_nugget',{label:'Iron Nugget'});defItem(294,'gold_nugget',{label:'Gold Nugget'});
const ARMOR_MATS=[['leather',B.leather,[1,3,2,1],55],['iron',B.iron_ingot,[2,6,5,2],165],['golden',B.gold_ingot,[2,5,3,1],77],['diamond',B.diamond,[3,8,6,3],363]];
ARMOR_MATS.forEach(([m,ingredient,points,dur],mi)=>['helmet','chestplate','leggings','boots'].forEach((kind,slot)=>defItem(330+mi*4+slot,m+'_'+kind,{label:m[0].toUpperCase()+m.slice(1)+' '+kind,armor:slot,defense:points[slot],durability:Math.round(dur*[1,1.45,1.36,1.18][slot]),stack:1})));
defItem(295,'carrot',{label:'Carrot',food:3});defItem(296,'potato',{label:'Potato',food:1});defItem(297,'baked_potato',{label:'Baked Potato',food:5});defItem(298,'bone_meal',{label:'Bone Meal'});defItem(299,'paper',{label:'Paper'});
defItem(346,'bucket',{label:'Bucket',stack:16});defItem(347,'water_bucket',{label:'Water Bucket',stack:1});defItem(348,'lava_bucket',{label:'Lava Bucket',stack:1});
defItem(350,'raw_copper',{label:'Raw Copper'});defItem(351,'copper_ingot',{label:'Copper Ingot'});defItem(352,'lapis',{label:'Lapis Lazuli'});defItem(353,'emerald',{label:'Emerald'});
defItem(349,'flint_and_steel',{label:'Flint and Steel',icon:'flint',durability:64,stack:1});
for(const [id,name,label,icon,effect] of [[354,'glass_bottle','Glass Bottle','bottle_empty',null],[355,'water_bottle','Water Bottle','bottle_water',null],[356,'awkward_potion','Awkward Potion','bottle_water',null],[357,'sugar','Sugar','sugar',null],[358,'blaze_powder','Blaze Powder','blaze_powder',null],[360,'golden_apple','Golden Apple','golden_apple',null],[361,'speed_potion','Potion of Speed','potion_speed','speed'],[362,'strength_potion','Potion of Strength','potion_strength','strength'],[363,'healing_potion','Potion of Healing','potion_healing','healing'],[364,'night_vision_potion','Potion of Night Vision','potion_night','night_vision'],[365,'fire_resistance_potion','Potion of Fire Resistance','potion_fire','fire_resistance'],[368,'blaze_rod','Blaze Rod','stick',null],[369,'magma_cream','Magma Cream','raw_copper',null],[371,'book','Book','book',null],[373,'slime_ball','Slime Ball','seeds',null],[374,'nether_wart','Nether Wart','raw_beef',null]])defItem(id,name,{label,icon,effect,stack:id>=354&&id<=356||effect?1:64,bottle:id>=354&&id<=356||!!effect});
defItem(367,'nether_quartz',{label:'Nether Quartz'});
for(const [id,name,label,icon,food,stack,durability] of [[375,'raw_mutton','Raw Mutton','raw_beef',2,64,0],[376,'cooked_mutton','Cooked Mutton','cooked_beef',6,64,0],[377,'shears','Shears','shears',0,1,238],[378,'fishing_rod','Fishing Rod','fishing_rod',0,1,64],[379,'milk_bucket','Milk Bucket','milk_bucket',0,1,0],[380,'egg','Egg','egg',0,16,0],[381,'raw_fish','Raw Fish','raw_fish',2,64,0],[382,'cooked_fish','Cooked Fish','cooked_fish',5,64,0],[383,'saddle','Saddle','leather',0,1,0],[384,'shield','Shield','shield',0,1,336]])defItem(id,name,{label,icon,food,stack,durability});
defItem(391,'eye_of_ender',{label:'Eye of Ender'});defItem(392,'starwing_heart',{label:'Starwing Heart',stack:1});
defItem(389,'glowstone_dust',{label:'Glowstone Dust'});defItem(390,'brick',{label:'Brick'});BLOCKS[B.glowstone].drop=B.glowstone_dust;
defItem(385,'dispenser_mechanism',{label:'Dispenser Mechanism',icon:'bow'});defItem(386,'repair_kit',{label:'Repair Kit',icon:'iron_ingot',stack:1,durability:32});defItem(387,'map',{label:'Explorer Map',icon:'paper',stack:1});defItem(388,'compass',{label:'Compass',icon:'redstone',stack:1});
// Caves and Cliffs items (ids 420-511; 256-511 never hold blocks).
DYES.forEach(([c],i)=>defItem(420+i,c+'_dye',{label:dyeLabel(c)+' Dye',icon:c+'_dye'}));
for(const [id,name,label,o] of [[436,'clay_ball','Clay Ball'],[437,'nether_brick','Nether Brick'],[438,'prismarine_shard','Prismarine Shard'],[439,'prismarine_crystals','Prismarine Crystals'],[440,'amethyst_shard','Amethyst Shard'],
  [441,'melon_slice','Melon Slice',{food:2}],[442,'pumpkin_pie','Pumpkin Pie',{food:8}],[443,'golden_carrot','Golden Carrot',{food:6}],[444,'cookie','Cookie',{food:2}],[445,'bowl','Bowl'],[446,'mushroom_stew','Mushroom Stew',{food:6,stack:1}],
  [447,'spyglass','Spyglass',{stack:1}],[448,'clock','Clock',{stack:1}],[449,'glow_berries','Glow Berries',{food:2,places:B.cave_vines}],[450,'raw_iron','Raw Iron'],[451,'raw_gold','Raw Gold']])defItem(id,name,Object.assign({label},o));
// Uranium chain (section 47): raw ore -> yellowcake (furnace) -> enriched + depleted (enrichment table).
// 452 is the boat (section 46), so raw uranium is 456.
for(const [id,name,label] of [[456,'raw_uranium','Raw Uranium'],[453,'yellowcake','Yellowcake'],[454,'enriched_uranium','Enriched Uranium'],[455,'depleted_uranium','Depleted Uranium']])defItem(id,name,{label});
BLOCKS[B.uranium_ore].drop=BLOCKS[B.deepslate_uranium_ore].drop=B.raw_uranium;
BLOCKS[B.clay].drop=B.clay_ball;BLOCKS[B.clay].dropCount=[4,4];BLOCKS[B.melon].dropCount=[3,7];BLOCKS[B.amethyst_cluster].dropCount=[2,4];BLOCKS[B.deepslate_iron_ore].drop=B.raw_iron;BLOCKS[B.deepslate_gold_ore].drop=B.raw_gold;BLOCKS[B.melon].drop=B.melon_slice;BLOCKS[B.amethyst_cluster].drop=B.amethyst_shard;BLOCKS[B.cave_vines].drop=B.glow_berries;
// Nether Update items: netherite (tools are tier 5; armor carries armorMat because its ids sit
// outside the 330+ armor block), fire charges.
BLOCKS[B.nether_gold_ore].drop=B.gold_nugget;
defItem(457,'netherite_scrap',{label:'Netherite Scrap'});defItem(458,'netherite_ingot',{label:'Netherite Ingot'});
TOOL_KINDS.forEach(([k,kl],ki)=>defItem(459+ki,'netherite_'+k,{label:'Netherite '+kl,tool:k,tier:5,speed:k==='sword'?1.5:9,stack:1,durability:2031,material:'netherite'}));
['helmet','chestplate','leggings','boots'].forEach((kind,slot)=>defItem(464+slot,'netherite_'+kind,{label:'Netherite '+kind[0].toUpperCase()+kind.slice(1),armor:slot,defense:[3,8,6,3][slot],durability:[407,592,555,481][slot],stack:1,armorMat:'netherite'}));
defItem(468,'fire_charge',{label:'Fire Charge'});
// The Atomic Age (section 57): materials, nuclear parts, weapons, ammunition and protective gear.
// Guns are durable single items; the rounds in the magazine ride in the stack's metadata (en.mag).
for(const [id,name,label,o] of [[469,'steel_blend','Carbon Steel Blend'],[470,'steel_ingot','Steel Ingot'],[471,'lead_ingot','Lead Ingot'],[472,'brass_casing','Brass Casings'],
  [473,'gun_barrel','Gun Barrel'],[474,'receiver','Firing Mechanism'],[475,'gun_stock','Gun Stock'],[476,'scope','Rifle Scope'],[477,'weapons_grade_uranium','Weapons-Grade Uranium'],
  [479,'nuclear_warhead','Nuclear Warhead',{stack:1}],[480,'icbm','ICBM',{stack:1}],[481,'launch_key','Launch Key',{stack:1}],[482,'fuel_rod','Uranium Fuel Rod',{stack:16}],[483,'reactor_core',"Hezmas' Reactor Core",{stack:1}],
  [484,'rad_away','Rad-Away',{stack:16}],[485,'geiger_counter','Geiger Counter',{stack:1}],
  [486,'pistol','Viper Pistol',{stack:1,durability:700}],[487,'smg','Hornet SMG',{stack:1,durability:900}],[488,'assault_rifle','AR-7 Assault Rifle',{stack:1,durability:1100}],[489,'shotgun','Thunder-12 Shotgun',{stack:1,durability:600}],
  [490,'sniper_rifle','Longshot Sniper Rifle',{stack:1,durability:500}],[491,'rpg','RPG-9 Launcher',{stack:1,durability:150}],[492,'minigun','Buzzsaw Minigun',{stack:1,durability:3000}],[493,'cherenkov_lance','Cherenkov Lance',{stack:1,durability:1500}],
  [494,'frag_grenade','Frag Grenade',{stack:16}],[495,'pistol_ammo','9mm Rounds'],[496,'rifle_ammo','5.56 Rifle Rounds'],[497,'shotgun_shells','12-Gauge Shells'],[498,'heavy_rounds','.50 BMG Rounds'],[499,'du_rounds','DU Penetrator Rounds'],
  [500,'rocket','RPG Rocket',{stack:16}],[501,'uranium_cell','Uranium Cell']])defItem(id,name,Object.assign({label},o));
['helmet','chestplate','leggings','boots'].forEach((kind,slot)=>{
 defItem(502+slot,'hazmat_'+kind,{label:'Hazmat '+['Hood','Suit','Trousers','Boots'][slot],armor:slot,defense:[1,2,2,1][slot],durability:[180,240,220,200][slot],stack:1,armorMat:'hazmat'});
 defItem(506+slot,'combat_'+kind,{label:'Combat '+['Helmet','Vest','Trousers','Boots'][slot],armor:slot,defense:[2,7,5,2][slot],durability:[300,420,390,330][slot],stack:1,armorMat:'combat'});});
const isBlockId =(id)=> id>0 && !!BLOCKS[id];
const itemDef = (id)=> BLOCKS[id] || ITEMS[id];
const itemLabel = (id)=> { const d=itemDef(id); return d ? d.label : '?'; };
const maxStack = (id)=> BLOCKS[id] ? 64 : (ITEMS[id].stack||64);
function makeStack(id,count=1,source=null){const st={id,count},max=ITEMS[id]?.durability;if(max)st.d=source?.d??max;if(source?.en)st.en={...source.en};return st;}
function stacksMatch(a,b){return !!a&&!!b&&a.id===b.id&&(a.d??null)===(b.d??null)&&JSON.stringify(a.en||{})===JSON.stringify(b.en||{});}
function packStack(st){return st?[st.id,st.count,st.d??null,st.en||null]:0;}
function unpackStack(st){return st?makeStack(st[0],st[1],{d:st[2]??undefined,en:st[3]||undefined}):null;}
