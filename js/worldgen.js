(function (root) {
  'use strict';

const CS = 16, CH = 128, SEA = 62;
// Keep the generator self-contained: this file also executes in dedicated Workers,
// which do not inherit helpers declared by the main window.
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

/* ---- Simplex noise (2D + 3D), after Stefan Gustavson's public-domain reference ---- */
function makeNoise(seed){
  const r = mulberry32(seed);
  const p = new Uint8Array(256); for(let i=0;i<256;i++) p[i]=i;
  for(let i=255;i>0;i--){ const j=(r()*(i+1))|0; const t=p[i]; p[i]=p[j]; p[j]=t; }
  const perm = new Uint8Array(512), pm12 = new Uint8Array(512);
  for(let i=0;i<512;i++){ perm[i]=p[i&255]; pm12[i]=perm[i]%12; }
  const g = new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]);
  const F2=0.5*(Math.sqrt(3)-1), G2=(3-Math.sqrt(3))/6, F3=1/3, G3=1/6;
  function n2(xin,yin){
    let n0=0,n1=0,n2=0;
    const s=(xin+yin)*F2, i=Math.floor(xin+s), j=Math.floor(yin+s);
    const t=(i+j)*G2, x0=xin-(i-t), y0=yin-(j-t);
    const i1 = x0>y0?1:0, j1 = x0>y0?0:1;
    const x1=x0-i1+G2, y1=y0-j1+G2, x2=x0-1+2*G2, y2=y0-1+2*G2;
    const ii=i&255, jj=j&255;
    let t0=0.5-x0*x0-y0*y0; if(t0>=0){ const gi=pm12[ii+perm[jj]]*3; t0*=t0; n0=t0*t0*(g[gi]*x0+g[gi+1]*y0); }
    let t1=0.5-x1*x1-y1*y1; if(t1>=0){ const gi=pm12[ii+i1+perm[jj+j1]]*3; t1*=t1; n1=t1*t1*(g[gi]*x1+g[gi+1]*y1); }
    let t2=0.5-x2*x2-y2*y2; if(t2>=0){ const gi=pm12[ii+1+perm[jj+1]]*3; t2*=t2; n2=t2*t2*(g[gi]*x2+g[gi+1]*y2); }
    return 70*(n0+n1+n2);
  }
  function n3(xin,yin,zin){
    const s=(xin+yin+zin)*F3, i=Math.floor(xin+s), j=Math.floor(yin+s), k=Math.floor(zin+s);
    const t=(i+j+k)*G3, x0=xin-(i-t), y0=yin-(j-t), z0=zin-(k-t);
    let i1,j1,k1,i2,j2,k2;
    if(x0>=y0){ if(y0>=z0){i1=1;j1=0;k1=0;i2=1;j2=1;k2=0;} else if(x0>=z0){i1=1;j1=0;k1=0;i2=1;j2=0;k2=1;} else {i1=0;j1=0;k1=1;i2=1;j2=0;k2=1;} }
    else { if(y0<z0){i1=0;j1=0;k1=1;i2=0;j2=1;k2=1;} else if(x0<z0){i1=0;j1=1;k1=0;i2=0;j2=1;k2=1;} else {i1=0;j1=1;k1=0;i2=1;j2=1;k2=0;} }
    const x1=x0-i1+G3,y1=y0-j1+G3,z1=z0-k1+G3,x2=x0-i2+2*G3,y2=y0-j2+2*G3,z2=z0-k2+2*G3,x3=x0-1+3*G3,y3=y0-1+3*G3,z3=z0-1+3*G3;
    const ii=i&255,jj=j&255,kk=k&255; let n=0;
    let t0=0.6-x0*x0-y0*y0-z0*z0; if(t0>0){const gi=pm12[ii+perm[jj+perm[kk]]]*3; t0*=t0; n+=t0*t0*(g[gi]*x0+g[gi+1]*y0+g[gi+2]*z0);}
    let t1=0.6-x1*x1-y1*y1-z1*z1; if(t1>0){const gi=pm12[ii+i1+perm[jj+j1+perm[kk+k1]]]*3; t1*=t1; n+=t1*t1*(g[gi]*x1+g[gi+1]*y1+g[gi+2]*z1);}
    let t2=0.6-x2*x2-y2*y2-z2*z2; if(t2>0){const gi=pm12[ii+i2+perm[jj+j2+perm[kk+k2]]]*3; t2*=t2; n+=t2*t2*(g[gi]*x2+g[gi+1]*y2+g[gi+2]*z2);}
    let t3=0.6-x3*x3-y3*y3-z3*z3; if(t3>0){const gi=pm12[ii+1+perm[jj+1+perm[kk+1]]]*3; t3*=t3; n+=t3*t3*(g[gi]*x3+g[gi+1]*y3+g[gi+2]*z3);}
    return 32*n;
  }
  function fbm2(x,y,oct){ let a=1,f=1,s=0,m=0; for(let o=0;o<oct;o++){ s+=a*n2(x*f,y*f); m+=a; a*=0.5; f*=2; } return s/m; }
  return {n2,n3,fbm2};
}

/* ---- Terrain generator ---- */
function makeGen(seed, B, version=1,dimension='overworld',features={}){
  features=features||{};
  if(dimension==='nether')return version>=10?makeNether10(seed,B,version):makeNetherGen(seed,B,version);
  if(dimension==='end')return version>=2?makeEnd2(seed,B):makeEndGen(seed,B);
  if(dimension==='groundzero')return makeZeroGen(seed,B);
  if(dimension==='outerend')return version>=2?makeRealmGen2(seed,B):makeRealmGen(seed,B);
  if(dimension==='tesseract')return makeTesseractGen(seed,B,version);
  const N = makeNoise(seed), N2 = makeNoise(seed+101), N3 = makeNoise(seed+202);
  const smooth = (a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
  const CHEESE=.36;   // generator 4 cavern threshold: lower = bigger caves

  // Biomes: 0 plains/forest, 1 desert, 2 taiga, 3 snowy tundra, 4 blossom grove
  const BIOME_NAMES = ['Plains','Desert','Taiga','Snowy Tundra','Blossom Grove','Ocean','Deep Ocean','River','Swamp','Jungle','Savanna','Badlands','Dark Forest','Mushroom Fields','Frozen Peaks'];
  function climate(x,z){ return N2.fbm2(x/1000, z/1000, 2) + 0.05*N2.n2(x/40, z/40); }
  function biomeAt(x,z){
    const t=climate(x,z);
    if(version>=2){
      const cont=N.fbm2(x/420,z/420,3),moist=N3.n2(x/720+19,z/720-61);
      if(N2.n2(x/420+900,z/420-100)>.74&&cont<.05)return 13;
      if(cont<-.36)return 6;if(cont<-.18)return 5;
      if(version>=5?riverDist(x,z)<.042&&cont>=-.18:Math.abs(N3.n2(x/550+70,z/550-35))<.022)return 7;
      if(mountainAt(x,z)>.6&&t<-.1)return 14;
      if(cont<-.06&&t>-.1&&t<.3&&moist>.1)return 8;
      if(t>.15&&moist>.35)return 9;
      if(version>=12){
        // Generator 12: badlands only in the hottest, driest pockets; a narrower savanna belt,
        // so plains and oak/birch forest take most of the temperate land.
        if(t>.38&&moist<-.34&&N3.n2(x/520-210,z/520+77)>.15)return 11;
        if(t>.25&&t<.37&&moist<.25)return 10;
        if(t>.2&&t<.4&&moist<.45)return 0;
      }else{
      if(t>.32&&moist<-.15)return 11;
      if(t>.2&&t<.4)return 10;}
      if(moist>.45&&t>-.2&&t<.22)return 12;
    }
    if(t>0.32) return 1; if(t<-0.44) return 3; if(t<-0.2) return 2;
    if(N3.n2(x/340+40, z/340-90)>0.5 && t>-0.1 && t<0.22) return 4;
    return 0;
  }
  function mountainAt(x,z){ return smooth(0.18, 0.55, N.fbm2(x/650+300, z/650-120, 2)); }
  // Generator 5 river distance field: a domain-warped noise ridge, so rivers meander.
  function riverDist(x,z){ return Math.abs(N3.n2((x+N2.n2(x/160,z/160)*36)/620+70,(z+N2.n2(x/160+40,z/160-40)*36)/620-35)); }
  function heightAt(x,z){
    if(version>=3){
      const cont=N.fbm2(x/420,z/420,3),t=climate(x,z),dry=smooth(.24,.40,t);
      const hillMask=smooth(-.1,.6,N.n2(x/300+50,z/300-80));
      const hills=N.fbm2(x/120,z/120,3),m=mountainAt(x,z)*(1-dry*.65);
      const ridge=1-Math.abs(N3.n2(x/190,z/190));
      let h=SEA+5+cont*13+hills*(4+hillMask*12)*(1-dry*.6)+m*(12+ridge*ridge*39);
      // Continuous continental shelf and broad river banks avoid biome cliffs.
      const ocean=smooth(-.08,-.36,cont),bed=SEA-9-Math.max(0,-cont-.18)*55;
      h=h*(1-ocean)+bed*ocean;
      let channel;
      if(version>=5){
        // Generator 5 rivers: a wide meandering channel set in a broad valley with
        // low grassy and sandy banks, instead of a narrow cut between steep walls.
        const r=riverDist(x,z),land=1-ocean;   // rivers cut full valleys through hills and mountains too
        const valley=(1-smooth(.05,.2,r))*land;           // pulls the land down to the banks
        h=h*(1-valley)+Math.min(h,SEA+1.5+N2.n2(x/45,z/45)*1.4+smooth(.05,.2,r)*6)*valley;
        const core=(1-smooth(.036,.058,r))*land,bed=SEA-2-3.5*(1-smooth(0,.035,r))+N2.n2(x/23,z/23)*.8;
        h=h*(1-core)+bed*core;channel=valley;
      }else{
        const river=1-smooth(.014,.075,Math.abs(N3.n2(x/550+70,z/550-35)));
        channel=river*(1-ocean)*(1-m*.85);h=h*(1-channel)+(SEA-4)*channel;
      }
      const moisture=N3.n2(x/720+19,z/720-61),swamp=smooth(.1,.3,moisture)*(1-smooth(-.1,.02,cont))*smooth(-.16,-.06,cont)*(1-ocean);
      h=h*(1-swamp)+(SEA+.5+N2.n2(x/90,z/90))*swamp;
      if(version>=4){
        // Caves & Cliffs: terraced highlands. Heights snap toward 6-block steps
        // where the cliff mask is strong, leaving sheer stone faces between flat shelves.
        const mask=smooth(.05,.45,N2.n2(x/240-40,z/240+90))*smooth(SEA+6,SEA+14,h)*(1-ocean)*(1-channel)*(1-swamp);
        if(mask>0){const step=6+3*smooth(.2,.8,N3.n2(x/400+11,z/400-23)),f=h/step,base=Math.floor(f),frac=f-base;h=h*(1-mask)+(base+smooth(.62,.86,frac))*step*mask;}
        h+=m*ridge*7;
      }
      if(h>102)h=102+16*(1-Math.exp(-(h-102)/16));
      return Math.max(5,Math.min(CH-10,Math.floor(h)));
    }
    const t = climate(x,z);
    const desert = smooth(0.24, 0.40, t), cold = smooth(-0.15, -0.45, t);
    const cont = N.fbm2(x/420, z/420, 3);
    const hillMask = smooth(-0.1, 0.6, N.n2(x/260+50, z/260-80));
    const hills = N.fbm2(x/95, z/95, 4);
    const detail = N.n2(x/22, z/22);
    let hg = SEA + 4 + cont*10 + hills*(5 + hillMask*(18 + cold*8)) + detail*1.4;
    // ridged mountains: sharp crests, exposed stone and snow caps
    const m = mountainAt(x,z)*(1-desert*0.8);
    if(m>0){ const r = 1-Math.abs(N3.n2(x/140, z/140)), r2 = 1-Math.abs(N2.n2(x/55+7, z/55)); hg += m*(r*r*44 + r2*r2*10 + 6); }
    const hd = SEA + 4 + cont*6 + N3.fbm2(x/60, z/60, 2)*4 + detail*0.6; // gentle dunes
    let h = hg*(1-desert) + hd*desert;
    if(version>=2){const b=biomeAt(x,z);if(b===5)h=SEA-7-Math.abs(cont)*24;if(b===6)h=SEA-24-Math.abs(cont)*32;if(b===7)h=SEA-3+N2.n2(x/40,z/40);if(b===8)h=SEA+1+N2.n2(x/70,z/70)*2;if(b===11)h=Math.floor(h/4)*4;if(b===14)h+=10;}
    return Math.max(4, Math.min(CH-10, Math.floor(h)));
  }

  // ---- Generator 7 villages: a central well, gravel roads radiating out, houses facing the
  // roads, crop farms, animal pens and lamp posts, in a style that suits the biome. The
  // layout is planned once per 384-block cell from world coordinates (own RNG), so every
  // chunk agrees on it; each chunk only draws the pieces that overlap it.
  const villageCache=new Map(),VCELL=384;
  const VSTYLE={
    oak:{wall:B.planks,corner:B.log,floor:B.planks,found:B.cobblestone,stairs:B.oak_stairs,roof:B.planks,path:B.gravel},
    spruce:{wall:B.spruce_planks,corner:B.spruce_log,floor:B.spruce_planks,found:B.cobblestone,stairs:B.spruce_stairs,roof:B.spruce_planks,path:B.gravel},
    acacia:{wall:B.acacia_planks,corner:B.acacia_log,floor:B.acacia_planks,found:B.terracotta,stairs:B.acacia_stairs,roof:B.acacia_planks,path:B.coarse_dirt},
    sand:{wall:B.sandstone,corner:B.cut_sandstone,floor:B.smooth_sandstone,found:B.sandstone,roof:B.smooth_sandstone,trim:B.cut_sandstone,path:B.smooth_sandstone,flat:true},
  };
  function villageAt(gx,gz){
    const key=gx+','+gz;if(villageCache.has(key))return villageCache.get(key);
    const r=mulberry32(seed^Math.imul(gx,73856093)^Math.imul(gz,19349663)^0x7177a9e);let v=null;
    // up to three candidate sites per cell; the first suitable one hosts the village
    if(r()<.7)for(let tries=0;tries<3&&!v;tries++){
      const cx=Math.floor(gx*VCELL+80+r()*(VCELL-160)),cz=Math.floor(gz*VCELL+80+r()*(VCELL-160)),h0=heightAt(cx,cz),b=biomeAt(cx,cz);
      const style=b===1?'sand':b===2||b===3?'spruce':b===10?'acacia':b===0||b===4?'oak':null;
      let lo=h0,hi=h0;for(let k=0;k<8;k++){const a=k/8*Math.PI*2,h=heightAt(cx+Math.cos(a)*22,cz+Math.sin(a)*22);lo=Math.min(lo,h);hi=Math.max(hi,h);}
      if(style&&h0>SEA+2&&h0<SEA+36&&hi-lo<=14&&lo>SEA-2)v=planVillage(cx,cz,style,r);
    }
    villageCache.set(key,v);return v;
  }
  function planVillage(cx,cz,style,r){
    const S=[],roads=[],rects=[];
    const free=(x0,z0,x1,z1)=>rects.every(q=>x1<q[0]-1||x0>q[2]+1||z1<q[1]-1||z0>q[3]+1);
    const flat=(x0,z0,x1,z1)=>{const c=heightAt((x0+x1)>>1,(z0+z1)>>1);for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]]){const h=heightAt(x,z);if(h<=SEA||Math.abs(h-c)>3)return -1;}return c;};
    const add=(type,x0,z0,x1,z1,face,extra)=>{if(!free(x0,z0,x1,z1))return false;const y=flat(x0,z0,x1,z1);if(y<0)return false;rects.push([x0,z0,x1,z1]);S.push({type,x0,z0,x1,z1,face,y,seed:(r()*1e9)|0,...extra});return true;};
    add('well',cx-2,cz-2,cx+2,cz+2,0);
    const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
    for(let k=0;k<4;k++){
      if(k>1&&r()<.2)continue;const [dx,dz]=DIRS[k],len=24+Math.floor(r()*26);
      // a 3-wide road from the well outward
      const ax0=dx?cx+dx*3:cx-1,az0=dz?cz+dz*3:cz-1,ax1=dx?cx+dx*len:cx+1,az1=dz?cz+dz*len:cz+1;
      const road=[Math.min(ax0,ax1),Math.min(az0,az1),Math.max(ax0,ax1),Math.max(az0,az1)];roads.push(road);rects.push(road);
      let side=r()<.5?1:-1;
      for(let t=6;t<len-3;t+=4+Math.floor(r()*4)){
        side=-side;const px=-dz*side,pz=dx*side;        // perpendicular toward this side of the road
        const roll=r(),type=roll<.32?'house':roll<.52?'farm':roll<.62?'bighouse':roll<.7?'pen':roll<.76?'smithy':roll<.8?'library':'house';
        const [w,dd]=type==='farm'?[9,7]:type==='bighouse'?[9,7]:type==='pen'?[7,7]:type==='smithy'||type==='library'?[7,7]:[5+2*((r()*2)|0),5];
        // along-road extent w, depth dd away from the road; door faces the road
        const along=Math.floor(t-w/2),gap=2+((r()*2)|0);
        const ux=cx+dx*along,uz=cz+dz*along;               // start corner along the road centre line
        const n0=2+gap,n1=n0+dd-1;                            // distance from road centre line
        const xA=ux+px*n0,zA=uz+pz*n0,xB=ux+dx*(w-1)+px*n1,zB=uz+dz*(w-1)+pz*n1;
        const x0=Math.min(xA,xB),x1=Math.max(xA,xB),z0=Math.min(zA,zB),z1=Math.max(zA,zB);
        const face=px===1?3:px===-1?1:pz===1?0:2,toward=(face+2)%4;  // wall facing the road
        if(add(type,x0,z0,x1,z1,toward)){
          // a short path from the door to the road
          const mx=(x0+x1)>>1,mz=(z0+z1)>>1,ex=toward===3?x1+1:toward===1?x0-1:mx,ez=toward===0?z1+1:toward===2?z0-1:mz;
          roads.push([Math.min(ex,ex-px*(gap)),Math.min(ez,ez-pz*(gap)),Math.max(ex,ex-px*(gap)),Math.max(ez,ez-pz*(gap))]);
        }
        if(r()<.45){const lx=cx+dx*(t+2)-px*3,lz=cz+dz*(t+2)-pz*3;add('lamp',lx,lz,lx,lz,0);}
      }
    }
    return {cx,cz,style,S,roads,x0:cx-80,z0:cz-80,x1:cx+80,z1:cz+80};
  }
  function drawVillages(d,ox,oz,I){
    const gx0=Math.floor((ox-90)/VCELL),gx1=Math.floor((ox+16+90)/VCELL),gz0=Math.floor((oz-90)/VCELL),gz1=Math.floor((oz+16+90)/VCELL);
    for(let gz=gz0;gz<=gz1;gz++)for(let gx=gx0;gx<=gx1;gx++){
      const v=villageAt(gx,gz);if(!v||v.x1<ox||v.x0>ox+15||v.z1<oz||v.z0>oz+15)continue;
      const st=VSTYLE[v.style],inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16;
      const set=(x,y,z,id)=>{if(y>0&&y<CH&&inC(x,z))d[I(x-ox,y,z-oz)]=id;};
      const get=(x,y,z)=>inC(x,z)&&y>=0&&y<CH?d[I(x-ox,y,z-oz)]:-1;
      const soft=id=>id===0||id===B.tall_grass||id===B.dandelion||id===B.poppy||id===B.fern||id===B.dead_bush||id===B.pink_petals||id===B.water||id===B.leaves||id===B.spruce_leaves||id===B.birch_leaves||BLOCKS_PLANT(id);
      // roads: replace the ground with path blocks; plank bridges over water
      for(const [x0,z0,x1,z1] of v.roads)for(let z=Math.max(z0,oz);z<=Math.min(z1,oz+15);z++)for(let x=Math.max(x0,ox);x<=Math.min(x1,ox+15);x++){
        const h=heightAt(x,z);
        if(h<SEA){set(x,SEA,z,st.floor);continue;}
        let y=h;while(y>1&&soft(get(x,y,z)))y--;
        const top=get(x,y,z);if(top===B.water){set(x,y,z,st.floor);continue;}
        set(x,y,z,(x*7+z*13)%5===0&&st.path===B.gravel?B.coarse_dirt:st.path);for(let k=1;k<4;k++)if(soft(get(x,y+k,z))&&get(x,y+k,z)!==B.water)set(x,y+k,z,0);
      }
      for(const s of v.S){if(s.x1+2<ox||s.x0-2>ox+15||s.z1+2<oz||s.z0-2>oz+15)continue;buildStructure(s,st,set,get);}
    }
  }
  function BLOCKS_PLANT(id){return id===B.cornflower||id===B.allium||id===B.azure_bluet||id===B.oxeye_daisy||id===B.red_tulip||id===B.orange_tulip||id===B.white_tulip||id===B.pink_tulip||id===B.lily_of_the_valley||id===B.blue_orchid||id===B.pumpkin||id===B.melon||id===B.log||id===B.spruce_log||id===B.birch_log||id===B.cactus||id===B.sugar_cane||id===B.acacia_leaves||id===B.acacia_log||id===B.dark_leaves||id===B.jungle_leaves||id===B.cherry_leaves||id===B.cherry_log;}
  function buildStructure(s,st,set,get){
    const {x0,z0,x1,z1,y}=s,rr=mulberry32(s.seed),face=s.face,fd=[[0,1],[-1,0],[0,-1],[1,0]][face];
    const clear=(top)=>{for(let z=z0-1;z<=z1+1;z++)for(let x=x0-1;x<=x1+1;x++){const edge=x<x0||x>x1||z<z0||z>z1;for(let yy=y+1;yy<=y+top;yy++){const id=get(x,yy,z);if(!edge||id!==-1&&(id===0||BLOCKS_PLANT(id)||id===B.leaves||id===B.spruce_leaves||id===B.birch_leaves||id===B.tall_grass||id===B.fern))set(x,yy,z,0);}}};
    const found=(x,z,id)=>{for(let yy=y-1;yy>y-7;yy--){const g=get(x,yy,z);if(g!==0&&g!==B.water&&g!==B.tall_grass&&g!==-1&&!BLOCKS_PLANT(g))break;set(x,yy,z,id);}};
    const door=(x,z)=>{set(x,y+1,z,B.door+face);set(x,y+2,z,B.door_top+face);set(x+fd[0],y,z+fd[1],st.path);set(x+fd[0],y+1,z+fd[1],0);set(x+fd[0],y+2,z+fd[1],0);};
    if(s.type==='lamp'){clear(4);set(x0,y,z0,st.found);set(x0,y+1,z0,B.fence);set(x0,y+2,z0,B.fence);set(x0,y+3,z0,B.torch);return;}
    if(s.type==='well'){clear(4);
      // cobblestone rim around a 3x3 pool, fence posts at the corners holding a slab roof
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){found(x,z,B.cobblestone);const rim=x===x0||x===x1||z===z0||z===z1,corner=(x===x0||x===x1)&&(z===z0||z===z1);
        if(rim){set(x,y,z,B.cobblestone);set(x,y+1,z,corner?B.fence:B.cobblestone_slab);if(corner)set(x,y+2,z,B.fence);}
        else{set(x,y,z,B.water);set(x,y-1,z,B.water);set(x,y-2,z,B.water);set(x,y-3,z,B.cobblestone);}
        set(x,y+3,z,B.cobblestone_slab);}
      if(version>=14)set(x0+2,y+4,z0+2,B.bell);   // generator 14: the village bell on the well roof
      return;}
    if(s.type==='farm'){clear(4);const lx=x1-x0>=z1-z0,crop=[B.wheat_crop_0,B.carrot_crop_0,B.potato_crop_0][(rr()*3)|0];
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){found(x,z,B.dirt);const ring=x===x0||x===x1||z===z0||z===z1,mid=lx?z===((z0+z1)>>1):x===((x0+x1)>>1);
        if(ring)set(x,y,z,st.corner);else if(mid)set(x,y,z,B.water);else{set(x,y,z,B.farmland_wet);set(x,y+1,z,crop+3+((rr()*5)|0));}}
      if(rr()<.5){set(x0,y+1,z0,B.hay_bale);}return;}
    if(s.type==='pen'){clear(4);const gx=(x0+x1)>>1,gz=(z0+z1)>>1,gxx=face===3?x1:face===1?x0:gx,gzz=face===0?z1:face===2?z0:gz;
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){found(x,z,B.dirt);set(x,y,z,B.grass);const ring=x===x0||x===x1||z===z0||z===z1;if(ring)set(x,y+1,z,x===gxx&&z===gzz?B.fence_gate+(face%2===0?0:1):B.fence);}
      set(x0+1,y+1,z0+1,B.hay_bale);set(x0+1,y+2,z0+1,B.hay_bale);set(x0+2,y+1,z0+1,B.hay_bale);return;}
    // houses, the big house, the smithy and the library
    const H=s.type==='bighouse'||s.type==='library'?5:4,big=s.type!=='house';clear(H+7);
    const wall=s.type==='smithy'?B.cobblestone:st.wall,corner=s.type==='smithy'&&!st.flat?st.corner:st.corner;
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){found(x,z,st.found);set(x,y,z,s.type==='smithy'&&!st.flat?B.cobblestone:st.floor);
      const ex=x===x0||x===x1,ez=z===z0||z===z1;if(!ex&&!ez){for(let k=1;k<=H;k++)set(x,y+k,z,0);continue;}
      for(let k=1;k<=H;k++){let id=ex&&ez?corner:wall;const along=ex?z-z0:x-x0,span=ex?z1-z0:x1-x0;
        if(!(ex&&ez)&&k===2&&along>0&&along<span&&along%2===0&&span>2)id=st.flat?0:B.glass_pane;
        if(!(ex&&ez)&&k===H&&!st.flat)id=st.corner;set(x,y+k,z,id);}}
    // door in the middle of the wall that faces the road
    const mx=(x0+x1)>>1,mz=(z0+z1)>>1;door(face===3?x1:face===1?x0:mx,face===0?z1:face===2?z0:mz);
    // roof: flat with a trim for desert houses, otherwise a stair gable along the long side
    if(st.flat){for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const e=x===x0||x===x1||z===z0||z===z1;set(x,y+H+1,z,e?st.trim:st.roof);if(e&&(x+z)%2===0)set(x,y+H+2,z,st.trim);}}
    else{const alongX=x1-x0>=z1-z0;
      for(let k=0;;k++){const a=(alongX?z0:x0)-1+k,b=(alongX?z1:x1)+1-k,yy=y+H+1+k;if(a>b)break;
        for(let t=(alongX?x0:z0)-1;t<=(alongX?x1:z1)+1;t++){
          const put=(q,id)=>alongX?set(t,yy,q,id):set(q,yy,t,id);
          if(a===b){put(a,st.roof);continue;}
          put(a,st.stairs+(alongX?0:3));put(b,st.stairs+(alongX?2:1));
          const endT=t===(alongX?x0:z0)||t===(alongX?x1:z1);if(endT)for(let q=a+1;q<b;q++)put(q,st.roof);
        }}}
    // furniture
    const inX0=x0+1,inX1=x1-1,inZ0=z0+1,inZ1=z1-1,back=(face+2)%4,bd=[[0,1],[-1,0],[0,-1],[1,0]][back];
    const bx=back===3?inX1:back===1?inX0:inX0,bz=back===0?inZ1:back===2?inZ0:inZ0;
    // bed against the back wall, its head toward the wall
    const hx=bx,hz=bz,fx=hx-bd[0],fz=hz-bd[1];set(fx,y+1,fz,B.bed+back);set(hx,y+1,hz,B.bed_head+back);
    const ox2=back===1||back===3?bx:inX1,oz2=back===0||back===2?bz:inZ1;
    if(s.type==='smithy'){set(ox2,y+1,oz2,B.furnace+face);set(inX1,y+1,inZ0,B.chest+face);set(inX0,y+1,inZ1,version>=14?B.anvil:B.crafting_table);}
    else if(s.type==='library'){// bookshelves two high along the back wall, a reading table in the middle
      for(let q=(back%2===0?inX0:inZ0);q<=(back%2===0?inX1:inZ1);q++){const x=back%2===0?q:bx,z=back%2===0?bz:q;if(get(x,y+1,z)===0||get(x,y+1,z)===B.bed+back||get(x,y+1,z)===B.bed_head+back){set(x,y+1,z,B.bookshelf);set(x,y+2,z,B.bookshelf);}}
      set(mx,y+1,mz,version>=14?B.lectern:B.crafting_table);set(inX0===mx?inX1:inX0,y+1,mz,B.chest+face);}
    else{set(ox2,y+1,oz2,B.crafting_table);if(big)set(back%2===0?inX1:(back===3?inX0:inX1),y+1,back%2===0?(back===0?inZ0:inZ1):inZ1,B.chest+face);}
    // a torch inside on the wall opposite the door
    const tx=back===3?inX1:back===1?inX0:mx,tz=back===0?inZ1:back===2?inZ0:mz;if(get(tx,y+3,tz)===0)set(tx,y+3,tz,B.wall_torch+face);
  }
  // Generator 15: deterministic large Overworld landmarks, planned per 448-block cell.
  const GSC=version>=16?320:448,grandPlans=new Map();
  function grandPlan(rx,rz){
    const key=rx+','+rz;if(grandPlans.has(key))return grandPlans.get(key);
    const R=mulberry32((seed^Math.imul(rx,0x6c8e9cf5)^Math.imul(rz,0x4cf5ad43)^0x15a91)>>>0);let p=null;
    if(R()<(version>=16?.90:.78)){const x=rx*GSC+48+Math.floor(R()*(GSC-96)),z=rz*GSC+48+Math.floor(R()*(GSC-96)),b=biomeAt(x,z),h=heightAt(x,z);
      if(h>SEA+3&&h<92&&![5,6,7,8,13].includes(b)){
        const r=R(),type=version>=16
          ?(r<.17?'overworld_fortress':r<.33?'prison_camp':r<.49?'watchtower':r<.62?'ruined_tower':r<.75?'shrine':r<.88?'mountain_keep':'sky_bridge')
          :(r<.23?'overworld_fortress':r<.47?'prison_camp':r<.70?'watchtower':r<.87?'ruined_tower':'shrine');
        const radius=type==='overworld_fortress'?19:type==='prison_camp'?18:type==='watchtower'?7:type==='ruined_tower'?9:type==='mountain_keep'?23:type==='sky_bridge'?25:12;
        const height=type==='mountain_keep'?42:type==='sky_bridge'?31:30;
        p={type,x,z,y:h+1,seed:(R()*4294967296)>>>0,box:[x-radius,h-2,z-radius,x+radius,h+height,z+radius]};}}
    grandPlans.set(key,p);return p;
  }
  function grandNear(x0,z0,x1,z1){const out=[];for(let rz=Math.floor(z0/GSC)-1;rz<=Math.floor(z1/GSC)+1;rz++)for(let rx=Math.floor(x0/GSC)-1;rx<=Math.floor(x1/GSC)+1;rx++){const p=grandPlan(rx,rz);if(p&&p.box[0]<=x1&&p.box[3]>=x0&&p.box[2]<=z1&&p.box[5]>=z0)out.push(p);}return out;}
  function grandStructureAt(x,y,z){if(version<15)return null;for(const p of grandNear(x,z,x,z)){const b=p.box;if(x>=b[0]&&x<=b[3]&&z>=b[2]&&z<=b[5]&&y>=b[1]&&y<=b[4])return p.type;}return null;}
  function nearestGrand(x,z,type){let best=null,bd=1e30,rx=Math.floor(x/GSC),rz=Math.floor(z/GSC);for(let r=0;r<=8;r++){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const p=grandPlan(rx+dx,rz+dz);if(!p||type&&p.type!==type)continue;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;best=p;}}if(best&&r>=2)break;}return best&&{type:best.type,x:best.x,y:best.y,z:best.z};}
  function drawGrandStructures15(d,ox,oz,I){
    if(version<15)return;const inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16;
    const set=(x,y,z,id)=>{if(inC(x,z)&&y>0&&y<CH-1)d[I(x-ox,y,z-oz)]=id;};
    for(const p of grandNear(ox,oz,ox+15,oz+15)){
      const {x:cx,z:cz,y:Y,type}=p,R=mulberry32(p.seed),stone=B.stone_bricks,rough=B.cobblestone,wood=B.planks,log=B.log,glass=B.glass,fence=B.fence;
      const floor=(rx,rz,mat=rough)=>{for(let dz=-rz;dz<=rz;dz++)for(let dx=-rx;dx<=rx;dx++){const x=cx+dx,z=cz+dz;if(!inC(x,z))continue;const gy=Math.min(Y-1,heightAt(x,z));for(let yy=Math.max(2,gy-5);yy<Y;yy++)set(x,yy,z,rough);set(x,Y,z,mat);}};
      const clear=(rx,rz,h)=>{for(let dz=-rz;dz<=rz;dz++)for(let dx=-rx;dx<=rx;dx++)for(let y=Y+1;y<=Y+h;y++)set(cx+dx,y,cz+dz,0);};
      if(type==='mountain_keep'){
        floor(22,22);clear(21,21,40);
        // Broad outer curtain wall and four high corner towers.
        for(let dz=-20;dz<=20;dz++)for(let dx=-20;dx<=20;dx++){
          const edge=Math.abs(dx)===20||Math.abs(dz)===20;
          if(edge)for(let y=Y+1;y<=Y+8;y++)set(cx+dx,y,cz+dz,(y===Y+8||y===Y+1)?stone:(Math.abs(dx+dz)%7===0?fence:stone));
        }
        for(const [tx,tz] of [[-17,-17],[17,-17],[-17,17],[17,17]]){
          for(let y=Y+1;y<=Y+24;y++)for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
            const edge=Math.abs(dx)===3||Math.abs(dz)===3;
            set(cx+tx+dx,y,cz+tz+dz,edge?((Math.abs(dx)===3&&Math.abs(dz)===3)?log:stone):0);
          }
          for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)if(Math.abs(dx)===4||Math.abs(dz)===4)set(cx+tx+dx,Y+25,cz+tz+dz,fence);
          set(cx+tx,Y+26,cz+tz,B.torch);
        }
        // Central keep, gatehouse, battlements and a beacon roof.
        for(let y=Y+1;y<=Y+29;y++)for(let dx=-8;dx<=8;dx++)for(let dz=-8;dz<=8;dz++){
          const edge=Math.abs(dx)===8||Math.abs(dz)===8;
          let id=edge?stone:0;
          if(y===Y+1||y===Y+15||y===Y+29)id=(edge||Math.abs(dx)<=2&&Math.abs(dz)<=2)?stone:id;
          if(edge&&y%5===0)id=wood;
          if(edge&&y>=Y+4&&y<=Y+9&&(dx===8||dx===-8)&&Math.abs(dz)<=2)id=glass;
          if(dx===0&&dz===8&&y<=Y+5)id=0;
          set(cx+dx,y,cz+dz,id);
        }
        for(let dx=-10;dx<=10;dx++)for(let dz=-10;dz<=10;dz++)if(Math.abs(dx)===10||Math.abs(dz)===10)set(cx+dx,Y+30,cz+dz,fence);
        for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)set(cx+dx,Y+30,cz+dz,B.glowstone);
        set(cx,Y+1,cz,B.chest);set(cx-3,Y+1,cz-3,B.torch);set(cx+3,Y+1,cz+3,B.torch);
      }else if(type==='sky_bridge'){
        // Two cliff-top towers joined by a raised, railed bridge.
        floor(25,8);
        const towers=[cx-18,cx+18];
        for(const tx of towers){
          for(let y=Y+1;y<=Y+23;y++)for(let dx=-5;dx<=5;dx++)for(let dz=-5;dz<=5;dz++){
            const edge=Math.abs(dx)===5||Math.abs(dz)===5;
            set(tx+dx,y,cz+dz,edge?stone:0);
            if(edge&&y%7===0)set(tx+dx,y,cz+dz,wood);
          }
          for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++)if(Math.abs(dx)===6||Math.abs(dz)===6)set(tx+dx,Y+24,cz+dz,fence);
          set(tx,Y+25,cz,B.glowstone);set(tx,Y+1,cz,B.chest);
        }
        const bx0=cx-18,bx1=cx+18;
        for(let x=bx0;x<=bx1;x++)for(let dz=-2;dz<=2;dz++){
          set(x,Y+12,cz+dz,wood);
          if(Math.abs(dz)===2)for(let y=Y+13;y<=Y+15;y++)set(x,y,cz+dz,y===Y+15?fence:stone);
          if((x-bx0)%8===0&&dz===0)set(x,Y+13,cz,B.torch);
        }
        for(let x=bx0+3;x<bx1;x+=6)for(let y=Y+13;y<=Y+18;y++)set(x,y,cz,log);
      }else if(type==='watchtower'){
        floor(7,7);clear(5,5,25);
        for(let y=Y+1;y<=Y+22;y++)for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
          const edge=Math.abs(dx)===3||Math.abs(dz)===3;let id=edge?stone:0;
          if(edge&&y%6===0)id=wood;if(edge&&y%6>=2&&y%6<=4&&(((Math.abs(dx)===3)&&dz===0)||((Math.abs(dz)===3)&&dx===0)))id=glass;
          if(Math.abs(dx)===3&&Math.abs(dz)===3)id=log;
          if(y===Y+1||y===Y+8||y===Y+15||y===Y+22)id=(Math.abs(dx)<=2&&Math.abs(dz)<=2)?wood:(edge?stone:id);
          set(cx+dx,y,cz+dz,id);
        }
        for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)if(Math.abs(dx)===4||Math.abs(dz)===4)set(cx+dx,Y+23,cz+dz,fence);
        set(cx,Y+2,cz+3,0);set(cx,Y+3,cz+3,0);set(cx,Y+9,cz,B.torch);set(cx,Y+16,cz,B.torch);set(cx,Y+24,cz,B.torch);set(cx+1,Y+1,cz+1,B.chest);
      }else if(type==='overworld_fortress'){
        floor(18,18);clear(17,17,26);
        for(let dz=-17;dz<=17;dz++)for(let dx=-17;dx<=17;dx++){const edge=Math.abs(dx)===17||Math.abs(dz)===17;
          if(edge)for(let y=Y+1;y<=Y+7;y++)set(cx+dx,y,cz+dz,y===Y+7?stone:((y===Y+3&&(dx+dz)%5===0)?fence:stone));
          if(edge&&Math.abs(dx)===17&&Math.abs(dz)===17)for(let y=Y+1;y<=Y+15;y++)set(cx+dx,y,cz+dz,log);}
        for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++)for(let y=Y+1;y<=Y+17;y++){const edge=Math.abs(dx)===6||Math.abs(dz)===6;let id=edge?stone:0;
          if(y===Y+1||y===Y+17)id=stone;if(edge&&y>Y+3&&y<Y+7&&(dx===6||dx===-6)&&Math.abs(dz)<=1)id=glass;if(dx===0&&dz===6&&y<=Y+4)id=0;set(cx+dx,y,cz+dz,id);}
        for(let dx=-8;dx<=8;dx++)for(let dz=-8;dz<=8;dz++)if(Math.abs(dx)===8||Math.abs(dz)===8)set(cx+dx,Y+18,cz+dz,fence);
        set(cx,Y+1,cz,B.chest);set(cx-2,Y+1,cz-2,B.torch);set(cx+2,Y+1,cz+2,B.torch);
      }else if(type==='prison_camp'){
        floor(17,14);clear(16,13,15);
        for(let dz=-13;dz<=13;dz++)for(let dx=-16;dx<=16;dx++)if(Math.abs(dx)===16||Math.abs(dz)===13){const gate=dz===13&&Math.abs(dx)<=2;for(let y=Y+1;y<=Y+5;y++)set(cx+dx,y,cz+dz,gate?0:(y===Y+1||y===Y+5?stone:fence));}
        for(const [tx,tz] of [[-14,-11],[14,-11],[-14,11],[14,11]]){
          for(let y=Y+1;y<=Y+11;y++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)set(cx+tx+dx,y,cz+tz+dz,(Math.abs(dx)===2||Math.abs(dz)===2)?stone:0);
          for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)if(Math.abs(dx)===3||Math.abs(dz)===3)set(cx+tx+dx,Y+12,cz+tz+dz,fence);set(cx+tx,Y+10,cz+tz,B.torch);}
        for(let i=-1;i<=1;i++){const bx=cx+i*8,bz=cz-2;for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let y=Y+1;y<=Y+5;y++){const edge=Math.abs(dx)===3||Math.abs(dz)===3;set(bx+dx,y,bz+dz,edge?(y===Y+1?stone:fence):0);}set(bx,Y+1,bz,B.chest);}
        for(let dx=-4;dx<=4;dx++)for(let dz=-3;dz<=3;dz++)for(let y=Y+1;y<=Y+6;y++){const edge=Math.abs(dx)===4||Math.abs(dz)===3;set(cx+dx,y,cz+dz,edge?stone:0);if(y===Y+6)set(cx+dx,y,cz+dz,wood);}
        set(cx,Y+1,cz+2,B.torch);set(cx,Y+1,cz-2,B.chest);
      }else if(type==='ruined_tower'){
        floor(9,9);clear(8,8,23);
        for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++){const edge=Math.abs(dx)===6||Math.abs(dz)===6,h=Y+5+Math.floor(R()*13);
          if(edge)for(let y=Y+1;y<=h;y++)if(R()>.12||y<Y+4)set(cx+dx,y,cz+dz,(Math.abs(dx)===6&&Math.abs(dz)===6)?rough:stone);
          if(edge&&Math.abs(dx)<5&&Math.abs(dz)<5&&R()<.06)set(cx+dx,Y+1+((R()*5)|0),cz+dz,glass);}
        for(let i=0;i<20;i++){const dx=(R()*17|0)-8,dz=(R()*17|0)-8;if(Math.abs(dx)>6||Math.abs(dz)>6)set(cx+dx,Y+1,cz+dz,rough);}set(cx,Y+1,cz,B.chest);set(cx,Y+2,cz,B.torch);
      }else{
        floor(12,12);clear(11,11,16);
        for(let dx=-9;dx<=9;dx++)for(let dz=-9;dz<=9;dz++)if(Math.abs(dx)===9||Math.abs(dz)===9)for(let y=Y+1;y<=Y+4;y++)set(cx+dx,y,cz+dz,stone);
        for(const [dx,dz] of [[-7,-7],[7,-7],[-7,7],[7,7]])for(let y=Y+1;y<=Y+12;y++)set(cx+dx,y,cz+dz,y===Y+12?B.glowstone:stone);
        for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)set(cx+dx,Y+5,cz+dz,wood);set(cx,Y+6,cz,B.glowstone);set(cx+2,Y+6,cz,B.chest);
      }
    }
  }
  // Generator 17: underground Ancient Cities, planned on a deterministic 1024-block grid.
  // Each grid cell can contain at most one city; all chunk workers derive the same plan.
  const ACELL=1024,ancientPlans=new Map();
  function ancientPlan(gx,gz){
    const key=gx+','+gz;if(ancientPlans.has(key))return ancientPlans.get(key);
    const R=mulberry32((seed^Math.imul(gx,0x2c1b3c6d)^Math.imul(gz,0x297a2d39)^0x17ac1e)>>>0);let p=null;
    if(R()<.46){const x=gx*ACELL+120+Math.floor(R()*(ACELL-240)),z=gz*ACELL+120+Math.floor(R()*(ACELL-240)),y=23+Math.floor(R()*22),h=heightAt(x,z),b=biomeAt(x,z);
      if(h>y+22&&![5,6,7,8,13].includes(b))p={type:'ancient_city',x,z,y,seed:(R()*4294967296)>>>0,box:[x-25,y-3,z-25,x+25,y+12,z+25]};}
    ancientPlans.set(key,p);return p;
  }
  function ancientNear(x0,z0,x1,z1){const out=[];for(let gz=Math.floor(z0/ACELL)-1;gz<=Math.floor(z1/ACELL)+1;gz++)for(let gx=Math.floor(x0/ACELL)-1;gx<=Math.floor(x1/ACELL)+1;gx++){const p=ancientPlan(gx,gz);if(p&&p.box[0]<=x1&&p.box[3]>=x0&&p.box[2]<=z1&&p.box[5]>=z0)out.push(p);}return out;}
  function ancientStructureAt(x,y,z){if(version<17||features.deepDark===false)return null;for(const p of ancientNear(x,z,x,z)){const b=p.box;if(x>=b[0]&&x<=b[3]&&z>=b[2]&&z<=b[5]&&y>=b[1]&&y<=b[4])return 'ancient_city';}return null;}
  function nearestAncientCity(x,z){let best=null,bd=1e30,gx=Math.floor(x/ACELL),gz=Math.floor(z/ACELL);for(let r=0;r<=8;r++){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const p=ancientPlan(gx+dx,gz+dz);if(!p)continue;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;best=p;}}if(best&&r>=2)break;}return best&&{type:'ancient_city',x:best.x,y:best.y,z:best.z};}
  function drawAncientCities(d,ox,oz,I){
    const inside=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16;
    const set=(x,y,z,id)=>{if(inside(x,z)&&y>1&&y<CH-1)d[I(x-ox,y,z-oz)]=id;};
    for(const p of ancientNear(ox,oz,ox+15,oz+15)){
      const {x:cx,z:cz,y:Y}=p,R=mulberry32(p.seed),wall=B.ancient_city_bricks||B.deepslate_bricks||B.deepslate,sculk=B.sculk||B.deepslate;
      // Irregular buried plaza, roof, perimeter, and branching streets.
      for(let dz=-23;dz<=23;dz++)for(let dx=-23;dx<=23;dx++){
        const r=Math.hypot(dx,dz),x=cx+dx,z=cz+dz;if(!inside(x,z)||r>23)continue;
        const floor=Y-2+Math.floor(R()*2),rim=r>20.5||Math.abs(dx)===22||Math.abs(dz)===22;
        set(x,floor,z,wall);set(x,floor+1,z,0);set(x,floor+2,z,0);set(x,floor+3,z,0);
        if(rim){for(let yy=Y-1;yy<=Y+7;yy++)set(x,yy,z,wall);}
        if((Math.abs(dx)<2||Math.abs(dz)<2)&&r<20)set(x,Y-1,z,wall);
        if(R()<.018&&r<19)set(x,Y-1,z,sculk);
      }
      // Four ruined towers and a central reinforced vault.
      for(const [tx,tz] of [[-14,-14],[14,-14],[-14,14],[14,14]]){
        for(let yy=Y;yy<=Y+8;yy++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
          const edge=Math.abs(dx)===2||Math.abs(dz)===2;set(cx+tx+dx,yy,cz+tz+dz,edge?wall:0);
        }
        set(cx+tx,Y+1,cz+tz,B.sculk_catalyst||sculk);
      }
      for(let yy=Y-1;yy<=Y+9;yy++)for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){
        const edge=Math.abs(dx)===4||Math.abs(dz)===4;set(cx+dx,yy,cz+dz,yy===Y-1||yy===Y+9||edge?B.reinforced_deepslate:0);
      }
      set(cx,Y,cz,B.sculk_shrieker||sculk);set(cx+2,Y,cz,B.sculk_sensor||sculk);set(cx-2,Y,cz,B.sculk_sensor||sculk);set(cx,Y,cz+2,B.sculk_catalyst||sculk);
      // Scattered sculk veins and soul-lit route markers.
      for(let n=0;n<28;n++){const dx=(R()*35-17)|0,dz=(R()*35-17)|0,x=cx+dx,z=cz+dz;if(!inside(x,z))continue;set(x,Y-1,z,sculk);if(R()<.18)set(x,Y,z,B.sculk_sensor||sculk);}
      for(const [dx,dz] of [[0,-19],[0,19],[-19,0],[19,0]])set(cx+dx,Y+1,cz+dz,B.soul_lantern||B.lantern||B.torch);
    }
  }
  // Generator 18 strongholds: deterministic underground complexes, one candidate per broad region.
  const SH_CELL=960;
  function strongholdPlan(gx,gz){
    const R=mulberry32((seed ^ Math.imul(gx+731,0x45d9f3b) ^ Math.imul(gz-419,0x119de1f3))>>>0);
    if(R()<.62)return null;
    const x=Math.floor((gx+.5)*SH_CELL+(R()-.5)*260),z=Math.floor((gz+.5)*SH_CELL+(R()-.5)*260);
    const y=clamp(Math.floor(heightAt(x,z)-32-(R()*10)),8,34);
    return {type:'stronghold',x,y,z,seed:Math.floor(R()*0xffffffff)>>>0,gx,gz};
  }
  function strongholdNear(x0,z0,x1,z1){const out=[];for(let gz=Math.floor(z0/SH_CELL)-1;gz<=Math.floor(z1/SH_CELL)+1;gz++)for(let gx=Math.floor(x0/SH_CELL)-1;gx<=Math.floor(x1/SH_CELL)+1;gx++){const p=strongholdPlan(gx,gz);if(p&&p.x>=x0-22&&p.x<=x1+22&&p.z>=z0-22&&p.z<=z1+22)out.push(p);}return out;}
  function strongholdAt(x,y,z){if(version<18)return null;for(const p of strongholdNear(x,z,x,z)){const dx=x-p.x,dz=z-p.z;if(Math.abs(dx)<=21&&Math.abs(dz)<=21&&y>=p.y-2&&y<=p.y+9)return 'stronghold';}return null;}
  function drawStrongholds(d,ox,oz,I){
    if(version<18)return;const inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16;
    const set=(x,y,z,id)=>{if(inC(x,z)&&y>1&&y<CH-1)d[I(x-ox,y,z-oz)]=id;};
    for(const p of strongholdNear(ox,oz,ox+15,oz+15)){
      const {x:cx,z:cz,y:Y}=p,R=mulberry32(p.seed),wall=B.stone_bricks,floor=B.cracked_stone_bricks||B.stone_bricks,trim=B.mossy_stone_bricks||B.stone_bricks;
      // Buried 43x43 footprint: halls, four chambers, a library, and a central end portal room.
      for(let dz=-21;dz<=21;dz++)for(let dx=-21;dx<=21;dx++){
        const x=cx+dx,z=cz+dz,ax=Math.abs(dx),az=Math.abs(dz),outer=ax===21||az===21;
        const corridor=(Math.abs(dx)<=2&&az<=19)||(Math.abs(dz)<=2&&ax<=19);
        const central=ax<=7&&az<=7,roomN=ax<=6&&dz>=10&&dz<=20,roomS=ax<=6&&dz<=-10&&dz>=-20,roomE=dx>=10&&dx<=20&&az<=6,roomW=dx<=-10&&dx>=-20&&az<=6;
        const room=roomN||roomS||roomE||roomW;
        const inRoom=central||room||corridor;
        if(!inRoom&&!outer)continue;
        set(x,Y-1,z,wall);set(x,Y,z,floor);set(x,Y+7,z,wall);
        for(let yy=Y+1;yy<=Y+6;yy++){
          let id=0;
          if(outer)id=wall;
          if(corridor&&(Math.abs(dx)===2||Math.abs(dz)===2))id=wall;
          if(central&&(ax===7||az===7))id=wall;
          if(room&&((roomN||roomS)?ax===6:az===6))id=wall;
          if((dx*7+dz*11+yy)%37===0&&id===wall)id=trim;
          set(x,yy,z,id);
        }
        if((ax===2&&az>4&&az<19)||(az===2&&ax>4&&ax<19))if(Y%2===0)set(x,Y+5,z,B.torch);
        if((dx===0&&dz===0)&&Y+1<CH)set(x,Y+1,z,B.chest);
      }
      // Portal chamber; active-looking frame blocks remain inert until the player completes the frame.
      for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){
        if(Math.abs(dx)===5||Math.abs(dz)===5)for(let yy=Y+1;yy<=Y+6;yy++)set(cx+dx,yy,cz+dz,wall);
        if(Math.abs(dx)<=2&&Math.abs(dz)<=2)set(cx+dx,Y,cz+dz,B.obsidian);
      }
      for(const [dx,dz] of [[-2,-2],[0,-2],[2,-2],[-2,0],[2,0],[-2,2],[0,2],[2,2]])set(cx+dx,Y+1,cz+dz,B.star_glass||B.obsidian);
      // A few libraries with shelves and treasure alcoves.
      for(let dz=12;dz<=17;dz++)for(let dx=-4;dx<=4;dx++)if(Math.abs(dx)===4&&dz%2===0)set(cx+dx,Y+1,cz+dz,B.bookshelf);
      if(R()<.6)set(cx-15,Y+1,cz+15,B.chest);if(R()<.6)set(cx+15,Y+1,cz-15,B.chest);
      for(const [dx,dz] of [[-18,-18],[18,-18],[-18,18],[18,18]])set(cx+dx,Y+1,cz+dz,B.torch);
    }
  }
  function genChunk(cx, cz){
    const d = version>=4 ? new Uint16Array(CS*CS*CH) : new Uint8Array(CS*CS*CH);
    const ox = cx*CS, oz = cz*CS;
    const R = mulberry32((seed ^ Math.imul(cx,73856093) ^ Math.imul(cz,19349663))>>>0);
    const hm = new Int16Array(256), bio = new Uint8Array(256);
    const I = (x,y,z)=> x + (z<<4) + (y<<8);
    // padded height map (18x18) so slope can be measured at chunk edges
    const ph = new Int16Array(18*18);
    for(let z=-1;z<17;z++) for(let x=-1;x<17;x++) ph[(x+1)+(z+1)*18]=heightAt(ox+x,oz+z);

    // --- columns: stone, surface layers, water
    for(let z=0;z<16;z++) for(let x=0;x<16;x++){
      const wx=ox+x, wz=oz+z, pi=(x+1)+(z+1)*18, h=ph[pi], b=biomeAt(wx,wz);
      hm[x+z*16]=h; bio[x+z*16]=b;
      const slope = Math.max(Math.abs(ph[pi+1]-ph[pi-1]), Math.abs(ph[pi+18]-ph[pi-18]));
      const steep = slope>=4 || (slope>=3 && h>SEA+36);
      const snowLine = SEA+44 + ((N3.n2(wx/18,wz/18)*4)|0);
      const beach = h<=SEA+1 && h>=SEA-2 && N3.n2(wx/70,wz/70)>-0.35;
      const bed = 1 + ((R()*3)|0);
      for(let y=0;y<=h;y++){
        let id = B.stone;
        if(y<bed) id = B.bedrock;
        else if(y>h-4){
          const top = y===h;
          if(h<SEA-1){ id = (N3.n2(wx/30,wz/30)>0.25) ? B.gravel : (b===1||N3.n2(wx/50+9,wz/50)>-0.1 ? B.sand : B.dirt); }
          else if(b===1 || (beach && b<2)){ id = B.sand; }
          else if(h>=snowLine){ id = top ? (steep ? (R()<0.5?B.snow:B.stone) : B.snow) : (steep?B.stone:B.dirt); if(!top && y>h-2 && !steep) id=B.snow; }
          else if(steep && h>SEA+6){ id = (top && R()<0.08) ? B.gravel : B.stone; }
          else if(b===3){ id = top ? B.grass_snow : B.dirt; }
          else if(b===2){ id = top ? B.grass_taiga : B.dirt; }
          else { id = top ? B.grass : B.dirt; }
        } else if(y>h-8 && b===1) id = B.sandstone;
        if(version>=2&&y>bed){
        if(b===11&&y>h-15)id=[B.terracotta,B.orange_terracotta,B.red_terracotta,B.yellow_terracotta][Math.floor(y/3)%4];
        if(y===h&&b===13)id=B.mycelium;
        if(y===h&&b===8)id=B.mud;
        if(y===h&&b===14)id=B.snow;
        if(y>h-4&&(b===5||b===6||b===7))id=(b===6||N3.n2(wx/25,wz/25)>.2)?B.gravel:B.sand;
      }
      d[I(x,y,z)] = id;
      }
      for(let y=h+1;y<=SEA;y++) d[I(x,y,z)] = (y===SEA && b===3) ? B.ice : B.water;
    }

    // Generator 3: connected region nodes and curved capsule tunnels. Every
    // path uses world coordinates and its own seed, so chunks agree exactly.
    if(version>=3){
      const node=(gx,gz,layer)=>{
        const r=mulberry32(seed^Math.imul(gx,374761393)^Math.imul(gz,668265263)^Math.imul(layer+1,1274126177));
        return {x:gx*64+32+(r()-.5)*26,z:gz*64+32+(r()-.5)*26,y:(layer?43:18)+(r()-.5)*(layer?16:12),r:r()};
      };
      function hollow(wx,wy,wz,rx,ry,entrance=false){
        if(wx+rx<ox||wx-rx>=ox+16||wz+rx<oz||wz-rx>=oz+16)return;
        const x0=Math.max(0,Math.floor(wx-rx)-ox),x1=Math.min(15,Math.ceil(wx+rx)-ox),z0=Math.max(0,Math.floor(wz-rx)-oz),z1=Math.min(15,Math.ceil(wz+rx)-oz);
        for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
          const h=hm[x+z*16],wet=h<=SEA+3,roof=wet?h-5:entrance?h+2:h-5;
          const horizontal=((ox+x+.5-wx)**2+(oz+z+.5-wz)**2)/(rx*rx);if(horizontal>=1)continue;
          const extent=ry*Math.sqrt(1-horizontal);
          for(let y=Math.max(4,Math.ceil(wy-extent-.5));y<=Math.min(CH-2,roof,Math.floor(wy+extent-.5));y++){
            const i=I(x,y,z),id=d[i];if(id===B.bedrock||id===B.water||id===B.ice)continue;
            d[i]=y<8?B.lava:0;
          }
        }
      }
      // Generator 6: stone around a cave mouth is studded with coal, so torches are at hand.
      function lineCoal(wx,wy,wz,r,p){
        if(version>=8)p*=.6;   // generator 8: 40% less coal around cave mouths
        const R2=(r+1.5)**2,x0=Math.max(0,Math.floor(wx-r-1.5)-ox),x1=Math.min(15,Math.ceil(wx+r+1.5)-ox),z0=Math.max(0,Math.floor(wz-r-1.5)-oz),z1=Math.min(15,Math.ceil(wz+r+1.5)-oz);
        for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)for(let y=Math.max(2,Math.floor(wy-r-1.5));y<=Math.min(CH-2,wy+r+1.5);y++){
          const gx=ox+x,gz=oz+z,dd=(gx+.5-wx)**2+(y+.5-wy)**2+(gz+.5-wz)**2;if(dd>R2)continue;const i=I(x,y,z);if(d[i]!==B.stone)continue;
          let h=(Math.imul(gx,374761393)^Math.imul(y,668265263)^Math.imul(gz,1274126177)^seed)>>>0;h=Math.imul(h^(h>>>13),1103515245)>>>0;if(h/4294967296<p)d[i]=B.coal_ore;}
      }
      function passage(a,b,salt,entrance=false,scale=1,coal=0){
        const r=mulberry32(seed^salt),phase=r()*Math.PI*2,bend=(r()-.5)*14,vertical=(r()-.5)*10,width=(1.65+r()*.9)*scale;
        const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),steps=Math.ceil(length/1.4),dx=b.x-a.x,dz=b.z-a.z,norm=Math.hypot(dx,dz)||1;
        for(let k=0;k<=steps;k++){
          const t=k/steps,envelope=Math.sin(t*Math.PI),wave=Math.sin(t*Math.PI*2+phase)*envelope;
          const x=a.x+dx*t+dz/norm*bend*wave,z=a.z+dz*t-dx/norm*bend*wave,y=a.y+(b.y-a.y)*t+vertical*wave;
          const radius=width+Math.sin(t*9+phase)*.25;hollow(x,y,z,radius,radius*.85,entrance);if(coal&&k%2===0)lineCoal(x,y,z,radius,coal);
        }
      }
      const gx0=Math.floor(ox/64),gz0=Math.floor(oz/64);
      for(let gz=gz0-2;gz<=gz0+1;gz++)for(let gx=gx0-2;gx<=gx0+1;gx++){
        const salt=Math.imul(gx,73856093)^Math.imul(gz,19349663),r=mulberry32(seed^salt^0x714a);
        for(let layer=0;layer<2;layer++){
          const a=node(gx,gz,layer);
          for(const [dx,dz,k] of [[1,0,103],[0,1,207]])if(r()<.88)passage(a,node(gx+dx,gz+dz,layer),salt^(layer*4099+k));
          if(a.r<.32)hollow(a.x,a.y,a.z,4+a.r*9,2.8+a.r*6);
          if(layer===0&&a.r<.12){const basin={x:a.x+8,y:9,z:a.z+5};passage(a,basin,salt^0x981);hollow(basin.x,basin.y,basin.z,4.5,4);}
        }
        const upper=node(gx,gz,1);
        if(r()<.45)passage(node(gx,gz,0),upper,salt^0x513); // winding shafts connect levels
        if(r()<.16){
          const x=upper.x+45,z=upper.z-36,h=heightAt(x,z);
          if(h>SEA+4&&h<CH-12)passage(upper,{x,y:h+1,z},salt^0x813,true);
        }
        if(r()<.035){
          // Rare dry ravine: a coherent curved cleft, rather than noise pinholes.
          // (Generator 7 drops it: the straight open slot looked like an unnatural channel.)
          if(version<7)for(let k=0;k<=24;k++){const x=upper.x+k-12,z=upper.z+Math.sin(k/12)*4,h=heightAt(x,z);if(h>SEA+5)hollow(x,h-8,z,1.8,10,true);}
        }
        if(version>=5){
          // Generator 5: cave openings. Most cells get a sloping mouth from the surface
          // down into the tunnel network (sometimes two), and a few get a wide winding
          // sinkhole to the lower level. Own RNG, so every older layer is untouched.
          const e=mulberry32(seed^salt^0x5ca7e),low=node(gx,gz,0);
          for(let k=0;k<2;k++){if(e()>(version>=12?(k?.36:.8):(k?.5:.92)))continue;   // generator 12: about a quarter fewer mouths
            const a=e()*Math.PI*2,dist=14+e()*22,sx=upper.x+Math.cos(a)*dist,sz=upper.z+Math.sin(a)*dist,h=heightAt(sx,sz);
            if(h<=SEA+(version>=7?7:3)||h>=CH-12)continue;
            const mid={x:(sx+upper.x)/2+(e()-.5)*10,y:Math.max(upper.y+4,h-14),z:(sz+upper.z)/2+(e()-.5)*10};
            if(version>=7){
              // Generator 7: a deep round pit marks the mouth; below it the throat runs as a
              // proper tunnel under the ground, so no open slot or water channel cuts the land.
              hollow(sx,h-1,sz,5,5,true);lineCoal(sx,h-2,sz,5,.16);
              passage({x:sx,y:h-5,z:sz},mid,salt^(0x6e01+k*977),false,1.6,.2);passage(mid,upper,salt^(0x6e02+k*977),false,1.3,.1);
            }else if(version>=6){
              // Generator 6: wide, obvious mouths — a sunken bowl at the surface, a broad
              // sloping throat lined with coal, then a roomier tunnel down to the network.
              hollow(sx,h,sz,5.2,3.6,true);lineCoal(sx,h-1,sz,5.2,.16);
              passage({x:sx,y:h,z:sz},mid,salt^(0x6e01+k*977),true,1.75,.2);passage(mid,upper,salt^(0x6e02+k*977),false,1.3,.1);
            }else{passage({x:sx,y:h+1,z:sz},mid,salt^(0x6e01+k*977),true);passage(mid,upper,salt^(0x6e02+k*977));}
          }
          if(e()<(version>=12?.16:.2)){const x=low.x+(e()-.5)*30,z=low.z+(e()-.5)*30,h=heightAt(x,z);
            if(h>SEA+4&&h<CH-12){const r0=2.6+e()*1.8;
              for(let y=h+1;y>low.y;y-=2){const t=(h+1-y)/(h+1-low.y);hollow(x+Math.sin(y/7)*3,y,z+Math.cos(y/9)*3,r0*(1-t*.35)+.6,2.4,true);}
              passage({x,y:low.y+2,z},low,salt^0x6e77);}}
        }
      }
    }else{
    // --- caves: two crossing 3D noise fields = tunnels, plus caverns. Sampled on a
    //     4-block lattice and trilinearly interpolated to keep generation cheap.
    const LX=5, LY=33, cave = new Float32Array(LX*LX*LY);
    for(let y=0;y<LY;y++) for(let z=0;z<LX;z++) for(let x=0;x<LX;x++){
      const wx=ox+x*4, wy=y*4, wz=oz+z*4;
      const a=N.n3(wx/42, wy/26, wz/42), b2=N2.n3(wx/42, wy/26, wz/42);
      let v = a*a + b2*b2;                       // small near tunnel centres
      const big = N3.n3(wx/80, wy/40, wz/80);
      if(wy<44) v = Math.min(v, (0.62-big)*0.06); // caverns low down
      cave[x+z*LX+y*LX*LX]=v;
    }
    for(let z=0;z<16;z++) for(let x=0;x<16;x++){
      const h = hm[x+z*16], wet = h<SEA+3;
      const top = wet ? h-4 : h+1;
      const gx=x>>2, gz=z>>2, fx=(x&3)/4, fz=(z&3)/4;
      for(let y=4;y<=top && y<CH-1;y++){
        const gy=y>>2, fy=(y&3)/4;
        const c=(xx,yy,zz)=>cave[(gx+xx)+(gz+zz)*LX+(gy+yy)*LX*LX];
        const v = (((c(0,0,0)*(1-fx)+c(1,0,0)*fx)*(1-fz) + (c(0,0,1)*(1-fx)+c(1,0,1)*fx)*fz)*(1-fy)
                 + ((c(0,1,0)*(1-fx)+c(1,1,0)*fx)*(1-fz) + (c(0,1,1)*(1-fx)+c(1,1,1)*fx)*fz)*fy);
        const thr = 0.010 + (y<20?0.004:0);
        if(v<thr){
          const i=I(x,y,z), id=d[i];
          if(id!==B.water && id!==B.bedrock && id!==B.ice) d[i]=version>=2&&y<10&&B.lava?B.lava:0;
        }
      }
      // grass under a carved surface turns to dirt (cave openings look natural)
      for(let y=h;y>h-3&&y>0;y--) if(d[I(x,y,z)]===B.dirt && d[I(x,y+1,z)]===0 && y===h) d[I(x,y,z)]=B.grass;
    }

    }

    if(version>=4){
      // Caves & Cliffs: huge "cheese" caverns with stone pillars, clustered by a
      // regional mask and kept well below the surface. Sampled on a 4-block lattice.
      const LX=5,LY=17,cv=new Float32Array(LX*LX*LY);
      for(let y=0;y<LY;y++)for(let z=0;z<LX;z++)for(let x=0;x<LX;x++){const wx=ox+x*4,wy=y*4,wz=oz+z*4;
        cv[x+z*LX+y*LX*LX]=N.n3(wx/70,wy/30,wz/70)*.72+N2.n3(wx/26+50,wy/17,wz/26-50)*.28+N3.n2(wx/300+31,wz/300-17)*.32;}
      for(let z=0;z<16;z++)for(let x=0;x<16;x++){
        const roof=Math.min(hm[x+z*16]-10,62),gx=x>>2,gz=z>>2,fx=(x&3)/4,fz=(z&3)/4;
        for(let y=5;y<=roof;y++){
          const gy=y>>2,fy=(y&3)/4,c=(xx,yy,zz)=>cv[(gx+xx)+(gz+zz)*LX+(gy+yy)*LX*LX];
          const v=(((c(0,0,0)*(1-fx)+c(1,0,0)*fx)*(1-fz)+(c(0,0,1)*(1-fx)+c(1,0,1)*fx)*fz)*(1-fy)+((c(0,1,0)*(1-fx)+c(1,1,0)*fx)*(1-fz)+(c(0,1,1)*(1-fx)+c(1,1,1)*fx)*fz)*fy);
          if(v>CHEESE+(y<12?(12-y)*.03:0)+(y>roof-6?(y-roof+6)*.05:0)){const i=I(x,y,z),id=d[i];if(id!==B.bedrock&&id!==B.water&&id!==B.ice&&id!==B.lava)d[i]=y<=7?B.lava:0;}
        }
      }
    }
    // --- ores: short random-walk veins inside stone
    function vein(id, count, size, ymin, ymax){
      for(let n=0;n<count;n++){
        let x=(R()*16)|0, y=ymin+((R()*(ymax-ymin))|0), z=(R()*16)|0;
        const len = 1+((R()*size)|0);
        for(let k=0;k<len;k++){
          if(x>=0&&x<16&&z>=0&&z<16&&y>0&&y<CH){ const i=I(x,y,z); if(d[i]===B.stone) d[i]=id; }
          const dir=(R()*6)|0; if(dir===0)x++; else if(dir===1)x--; else if(dir===2)y++; else if(dir===3)y--; else if(dir===4)z++; else z--;
        }
      }
    }
    vein(B.coal_ore, 18, 10, 6, 100);
    vein(B.iron_ore, 10, 7, 4, 58);
    vein(B.gold_ore, 2, 6, 4, 30);
    vein(B.redstone_ore, 4, 7, 2, 16);
    vein(B.diamond_ore, 1, 5, 2, 15);
    vein(B.gravel, 3, 14, 10, 90);

    if(version>=2){
      vein(B.copper_ore,12,10,6,80);vein(B.lapis_ore,4,7,5,34);if(mountainAt(ox,oz)>.3)vein(B.emerald_ore,3,3,10,65);
      // Narrow, twisting ravines: carve dry columns only, preserving bedrock.
      for(let z=0;z<16;z++)for(let x=0;x<16;x++){const wx=ox+x,wz=oz+z,h=hm[x+z*16];if(h<=SEA+2)continue;
        if(version<3&&N2.n2(wx/1500+70,wz/1500-130)>.58&&Math.abs(N3.n2(wx/110,wz/110))<.032)for(let y=18;y<=h+1;y++)d[I(x,y,z)]=y<10?B.lava:0;
      }
    }
    if(version>=4)cavesAndCliffs();
    function cavesAndCliffs(){
      const SOLID=new Set([B.stone,B.deepslate,B.tuff,B.granite,B.diorite,B.andesite,B.dirt,B.gravel,B.calcite]);
      function blob(id,count,rad,ymin,ymax,repl){
        for(let n=0;n<count;n++){const cx=R()*16,cy=ymin+R()*(ymax-ymin),cz=R()*16,r=rad*(.6+R()*.6);
          for(let y=Math.max(1,Math.floor(cy-r));y<=Math.min(CH-2,cy+r);y++)for(let z=Math.max(0,Math.floor(cz-r));z<=Math.min(15,cz+r);z++)for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(15,cx+r);x++){
            if((x+.5-cx)**2+(y+.5-cy)**2*1.4+(z+.5-cz)**2<r*r){const i=I(x,y,z);if(repl.has(d[i]))d[i]=id;}}}
      }
      const STONE=new Set([B.stone]);
      blob(B.granite,2,4.5,10,95,STONE);blob(B.diorite,2,4.5,10,95,STONE);blob(B.andesite,2,4.5,10,95,STONE);blob(B.tuff,2,3.5,3,24,STONE);
      // Richer ores so the new caves are worth exploring.
      vein(B.coal_ore,8,12,40,110);vein(B.iron_ore,10,8,4,72);vein(B.copper_ore,6,12,20,82);vein(B.gold_ore,3,7,3,34);
      vein(B.redstone_ore,4,8,2,18);vein(B.lapis_ore,3,7,4,34);vein(B.diamond_ore,2,6,2,16);
      // Rare large ore veins: long ribbons of iron (low) or copper (higher) with raw-ore blocks.
      if(R()<.07){const iron=R()<.5,ore=iron?B.iron_ore:B.copper_ore,raw=iron?B.raw_iron_block:B.raw_copper_block,fill=iron?B.tuff:B.granite;
        let x=R()*16,y=iron?10+R()*24:30+R()*26,z=R()*16;const dx=(R()-.5)*.7,dz=(R()-.5)*.7;
        for(let k=0;k<70;k++){for(const [ax,ay,az] of [[0,0,0],[1,0,0],[0,1,0],[0,0,1]]){const xx=Math.floor(x)+ax,yy=Math.floor(y)+ay,zz=Math.floor(z)+az;
            if(xx<0||xx>15||zz<0||zz>15||yy<2||yy>CH-2)continue;const i=I(xx,yy,zz);if(d[i]!==B.stone)continue;const r=R();d[i]=r<.05?raw:r<.62?ore:fill;}
          x+=dx+(R()-.5)*.9;z+=dz+(R()-.5)*.9;y+=(R()-.5)*.8;}}
      // Deepslate replaces stone (and its ores) below y≈16, with a dithered boundary.
      const DEEP={[B.stone]:B.deepslate,[B.coal_ore]:B.deepslate_coal_ore,[B.iron_ore]:B.deepslate_iron_ore,[B.gold_ore]:B.deepslate_gold_ore,[B.diamond_ore]:B.deepslate_diamond_ore,[B.redstone_ore]:B.deepslate_redstone_ore,[B.copper_ore]:B.deepslate_copper_ore,[B.lapis_ore]:B.deepslate_lapis_ore,[B.emerald_ore]:B.deepslate_emerald_ore,[B.granite]:B.deepslate,[B.diorite]:B.deepslate,[B.andesite]:B.deepslate};
      for(let z=0;z<16;z++)for(let x=0;x<16;x++){const top=15+Math.floor(N2.n2((ox+x)/22,(oz+z)/22)*3);
        for(let y=1;y<=top+3;y++){const i=I(x,y,z),to=DEEP[d[i]];if(to&&(y<top||R()<(top+4-y)/5))d[i]=to;}}
      // Geodes: smooth basalt, calcite and amethyst shells around a hollow lined with clusters.
      if(R()<.022){const gx=5+R()*6,gz=5+R()*6,gy=10+R()*28,surf=hm[Math.floor(gx)+Math.floor(gz)*16];
        if(gy+6<surf-4){for(let y=Math.floor(gy-5);y<=gy+5;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){
            const dd=Math.hypot(x+.5-gx,(y+.5-gy)*1.1,z+.5-gz)+N3.n3((ox+x)/4,y/4,(oz+z)/4)*.45;if(dd>=4.9)continue;const i=I(x,y,z);if(d[i]===B.bedrock||d[i]===B.water)continue;
            d[i]=dd>4.2?B.smooth_basalt:dd>3.4?B.calcite:dd>2.6?(R()<.12?B.budding_amethyst:B.amethyst_block):0;}
          for(let y=Math.floor(gy-3);y<=gy+3;y++)for(let z=1;z<15;z++)for(let x=1;x<15;x++){const i=I(x,y,z);if(d[i]!==0)continue;
            if((d[i-256]===B.amethyst_block||d[i-256]===B.budding_amethyst)&&R()<.3)d[i]=B.amethyst_cluster;}}}
      // Cave biomes: lush caves (moss, clay, azaleas, glowing vines) and dripstone caves;
      // elsewhere a little glow lichen marks the way.
      const lush=N2.n2(ox/230+5,oz/230-7)>.36,drip=!lush&&N3.n2(ox/250-3,oz/250+11)>.36;
      for(let z=0;z<16;z++)for(let x=0;x<16;x++){const h=hm[x+z*16];
        for(let y=6;y<Math.min(h-4,CH-2);y++){const i=I(x,y,z);if(d[i]!==0)continue;const below=d[i-256],above=d[i+256];
          if(SOLID.has(below)){
            if(lush){d[i-256]=R()<.12?B.clay:B.moss_block;const r=R();if(r<.2)d[i]=B.moss_carpet;else if(r<.26)d[i]=B.azalea;else if(r<.29)d[i]=B.flowering_azalea;}
            else if(drip){d[i-256]=B.dripstone_block;if(R()<.15)d[i]=B.pointed_dripstone;}
            else if(R()<.01)d[i]=B.glow_lichen;
          }else if(SOLID.has(above)){
            if(lush){d[i+256]=B.moss_block;if(R()<.11){const len=1+((R()*3)|0);for(let k=0;k<len&&y-k>5&&d[i-k*256]===0;k++)d[i-k*256]=B.cave_vines;}else if(R()<.05)d[i]=B.hanging_roots;}
            else if(drip&&R()<.6)d[i+256]=B.dripstone_block;
          }}}
    }
    // --- vegetation (kept inside the chunk so generation stays per-chunk)
    const forest = N3.n2(ox/180, oz/180);
    function setIfAir(x,y,z,id){ if(x<0||x>15||z<0||z>15||y>=CH) return; const i=I(x,y,z); if(d[i]===0||d[i]===B.tall_grass) d[i]=id; }
    function oak(x,y,z){
      const th = 4+((R()*3)|0);
      for(let k=1;k<=2;k++) for(let dz=-2;dz<=2;dz++) for(let dx=-2;dx<=2;dx++){
        if(Math.abs(dx)===2&&Math.abs(dz)===2&&R()<0.5) continue;
        setIfAir(x+dx, y+th-3+k, z+dz, B.leaves);
      }
      for(let k=3;k<=4;k++) for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){
        if(k===4 && dx!==0 && dz!==0) continue;
        if(k===3 && Math.abs(dx)===1&&Math.abs(dz)===1&&R()<0.4) continue;
        setIfAir(x+dx, y+th-3+k, z+dz, B.leaves);
      }
      for(let k=1;k<=th;k++) d[I(x,y+k,z)] = B.log;
      d[I(x,y,z)] = B.dirt;
    }
    function spruce(x,y,z){
      const th = 6+((R()*4)|0);
      let r=1;
      for(let k=th+1;k>=2;k--){
        const rr = k>th ? 0 : r;
        for(let dz=-rr;dz<=rr;dz++) for(let dx=-rr;dx<=rr;dx++){
          if(rr>0 && Math.abs(dx)===rr && Math.abs(dz)===rr) continue;
          setIfAir(x+dx,y+k,z+dz,B.spruce_leaves);
        }
        r = (r===1 && k<th) ? 2 : 1;
      }
      for(let k=1;k<=th;k++) d[I(x,y+k,z)] = B.spruce_log;
      d[I(x,y,z)] = B.dirt;
    }
    function birch(x,y,z){
      const th = 5+((R()*3)|0);
      for(let k=1;k<=2;k++) for(let dz=-2;dz<=2;dz++) for(let dx=-2;dx<=2;dx++){
        if(Math.abs(dx)===2&&Math.abs(dz)===2&&R()<0.6) continue;
        setIfAir(x+dx, y+th-3+k, z+dz, B.birch_leaves);
      }
      for(let k=3;k<=4;k++) for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){
        if(k===4 && dx!==0 && dz!==0) continue;
        setIfAir(x+dx, y+th-3+k, z+dz, B.birch_leaves);
      }
      for(let k=1;k<=th;k++) d[I(x,y+k,z)] = B.birch_log;
      d[I(x,y,z)] = B.dirt;
    }
    function cherry(x,y,z){
      const th = 4+((R()*3)|0);
      // trunk plus a short angled branch, then a wide flat canopy
      for(let k=1;k<=th;k++) d[I(x,y+k,z)] = B.cherry_log;
      const bx = R()<0.5?1:-1;
      d[I(x+bx,y+th-1,z)] = B.cherry_log; d[I(x+bx*2,y+th,z)] = B.cherry_log;
      const cy=y+th+1;
      for(let dy=-1;dy<=1;dy++){ const rr = dy===1?2:3;
        for(let dz=-rr;dz<=rr;dz++) for(let dx=-rr;dx<=rr;dx++){
          if(dx*dx+dz*dz > rr*rr+1) continue; if(dy===-1 && R()<0.35) continue;
          setIfAir(x+dx+(dy<1?0:bx), cy+dy, z+dz, B.cherry_leaves);
        } }
      d[I(x,y,z)] = B.dirt;
    }
    function broadTree(x,y,z,log,leaves,tall=5){
      for(let k=tall-2;k<=tall+1;k++)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+Math.abs(dz)<4)setIfAir(x+dx,y+k,z+dz,leaves);
      for(let k=1;k<=tall;k++)d[I(x,y+k,z)]=log;d[I(x,y,z)]=B.dirt;
    }
    // Generator 12 trees: real silhouettes instead of leaf boxes. Origins sit 5..10 into the
    // chunk, so a canopy reaching 5 blocks never gets cut off at the chunk edge.
    function setLog(x,y,z,id){if(x<0||x>15||z<0||z>15||y<=0||y>=CH)return;const i=I(x,y,z),o=d[i];if(o===0||o===B.tall_grass||o===B.leaves||o===B.acacia_leaves||o===B.jungle_leaves||o===B.dark_leaves||o===B.vine)d[i]=id;}
    // a flat, ragged canopy pad: full disc of radius r, ragged rim, optional smaller cap on top
    function pad(x,y,z,r,leaves,cap){
      for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){const q=dx*dx+dz*dz;if(q>r*r+1)continue;if(q>(r-1)*(r-1)+1&&R()<.3)continue;setIfAir(x+dx,y,z+dz,leaves);}
      if(cap)for(let dz=-cap;dz<=cap;dz++)for(let dx=-cap;dx<=cap;dx++){const q=dx*dx+dz*dz;if(q>cap*cap)continue;if(q===cap*cap&&R()<.5)continue;setIfAir(x+dx,y+1,z+dz,leaves);}
    }
    // acacia: a short trunk that forks and leans out, each limb ending in a wide flat umbrella
    function acacia(x,y,z){
      const th=2+((R()*2)|0),a=(R()*4)|0,dx=[1,0,-1,0][a],dz=[0,1,0,-1][a];
      for(let k=1;k<=th;k++)setLog(x,y+k,z,B.acacia_log);
      let px=x,py=y+th,pz=z;const lean=2+((R()*2)|0);
      for(let k=0;k<lean;k++){px+=dx;py++;pz+=dz;setLog(px,py,pz,B.acacia_log);if(R()<.5){py++;setLog(px,py,pz,B.acacia_log);}}
      py++;setLog(px,py,pz,B.acacia_log);pad(px,py+1,pz,3,B.acacia_leaves,2);
      if(R()<.7){// a second, lower limb the other way
        let qx=x,qy=y+th-((R()*2)|0),qz=z;const ex=-dx+(R()<.5?dz:0),ez=-dz+(R()<.5?dx:0);
        for(let k=0;k<2;k++){qx+=Math.sign(ex);qy++;qz+=Math.sign(ez);setLog(qx,qy,qz,B.acacia_log);}
        qy++;setLog(qx,qy,qz,B.acacia_log);pad(qx,qy+1,qz,2,B.acacia_leaves,1);}
      d[I(x,y,z)]=B.dirt;
    }
    // jungle: tall trunk, a domed crown, side boughs with their own tufts, vines hanging down
    function jungle(x,y,z){
      const th=8+((R()*5)|0);for(let k=1;k<=th;k++)setLog(x,y+k,z,B.jungle_log);
      for(let k=-2;k<=1;k++){const r=k===1?1:k===0?2:3;pad(x,y+th+k,z,r,B.jungle_leaves,0);}
      for(let b=0;b<2;b++){const a=R()*6.283,bx=Math.round(Math.cos(a)*2),bz=Math.round(Math.sin(a)*2),by=y+th-3-((R()*3)|0);
        setLog(x+Math.sign(bx),by,z+Math.sign(bz),B.jungle_log);setLog(x+bx,by+1,z+bz,B.jungle_log);pad(x+bx,by+2,z+bz,2,B.jungle_leaves,1);}
      for(let n=0;n<10;n++){const vx=x+((R()*7)|0)-3,vz=z+((R()*7)|0)-3;if(vx<0||vx>15||vz<0||vz>15)continue;
        for(let vy=y+th+1;vy>y+th-6;vy--){const i=I(vx,vy,vz);if(d[i]===B.jungle_leaves&&d[I(vx,vy-1,vz)]===0){const len=1+((R()*4)|0);for(let k=1;k<=len&&d[I(vx,vy-k,vz)]===0;k++)d[I(vx,vy-k,vz)]=B.vine;break;}}}
      d[I(x,y,z)]=B.dirt;
    }
    // dark oak: a thick 2x2 trunk with root flares and a broad, heavy, rounded crown
    function darkOak(x,y,z){
      const th=5+((R()*3)|0),log=B.dark_oak_log||B.log;
      for(let k=1;k<=th;k++)for(const [ax,az] of [[0,0],[1,0],[0,1],[1,1]])setLog(x+ax,y+k,z+az,log);
      for(const [ax,az] of [[-1,0],[2,1],[1,-1],[0,2]])if(R()<.45)setLog(x+ax,y+1,z+az,log);
      const cx=x+.5,cz=z+.5;
      for(let k=-1;k<=2;k++){const r=k===2?2.2:k===-1?3.4:4.2;
        for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){const q=Math.hypot(x+dx-cx,z+dz-cz);if(q>r||(q>r-1&&R()<.25))continue;setIfAir(x+dx,y+th+k,z+dz,B.dark_leaves);}}
      for(const [ax,az] of [[0,0],[1,0],[0,1],[1,1]])setLog(x+ax,y+th+1,z+az,log);
      for(let k=0;k<=th;k++)for(const [ax,az] of [[0,0],[1,0],[0,1],[1,1]])if(k===0)d[I(x+ax,y,z+az)]=B.dirt;
    }
    // huge mushroom: a pale stem under a domed cap whose rim curls down
    function hugeMushroom(x,y,z){
      const th=4+((R()*3)|0);for(let k=1;k<=th;k++)setLog(x,y+k,z,B.mushroom_stem);
      for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const q=dx*dx+dz*dz;if(q>10)continue;
        if(q<=5)setIfAir(x+dx,y+th+1,z+dz,B.mushroom_cap);else{setIfAir(x+dx,y+th,z+dz,B.mushroom_cap);if(q>=8)setIfAir(x+dx,y+th-1,z+dz,B.mushroom_cap);}
        if(q<=2)setIfAir(x+dx,y+th+2,z+dz,B.mushroom_cap);}
      d[I(x,y,z)]=B.dirt;
    }
    const tries = 3 + Math.max(0, Math.floor((forest+0.1)*12));
    for(let n=0;n<tries;n++){
      let x=3+((R()*10)|0), z=3+((R()*10)|0);
      if(version>=12){const bb=bio[x+z*16];if(bb===9||bb===10||bb===12||bb===13){x=Math.min(10,Math.max(5,x));z=Math.min(10,Math.max(5,z));}}
      const h=hm[x+z*16], b=bio[x+z*16];
      if(h<=SEA || h>CH-14) continue;
      const top = d[I(x,h,z)];
      if(version>=12&&(b===9||b===10||b===12||b===13)){
        if(b===9&&top===B.grass)jungle(x,h,z);else if(b===10&&top===B.grass&&R()<.3)acacia(x,h,z);
        else if(b===12&&top===B.grass){if(R()<.7)darkOak(x,h,z);else oak(x,h,z);}else if(b===13&&top===B.mycelium&&R()<.4)hugeMushroom(x,h,z);
        continue;}
      if(b===0 && top===B.grass && (forest>-0.1 || R()<0.25)){ if(R()<0.22) birch(x,h,z); else oak(x,h,z); }
      else if(b===4 && top===B.grass && R()<0.45) cherry(x,h,z);
      else if(b===2 && top===B.grass_taiga) spruce(x,h,z);
      else if(b===3 && top===B.grass_snow && R()<0.25) spruce(x,h,z);
      else if(version>=2&&b===9&&top===B.grass)broadTree(x,h,z,B.jungle_log,B.jungle_leaves,7);
      else if(version>=2&&b===10&&top===B.grass&&R()<.35)broadTree(x,h,z,B.acacia_log,B.acacia_leaves,5);
      else if(version>=2&&b===12&&top===B.grass)broadTree(x,h,z,B.log,B.dark_leaves,6);
      else if(version>=2&&b===13&&top===B.mycelium&&R()<.4)broadTree(x,h,z,B.mushroom_stem,B.mushroom_cap,4);
      else if(b===1 && top===B.sand && R()<0.18){ const ch=1+((R()*3)|0); for(let k=1;k<=ch;k++) setIfAir(x,h+k,z,B.cactus); }
    }
    for(let z=0;z<16;z++) for(let x=0;x<16;x++){
      const h=hm[x+z*16]; if(h<=SEA||h>=CH-2) continue;
      const top=d[I(x,h,z)], above=d[I(x,h+1,z)];
      if(above!==0) continue;
      if(top===B.grass || top===B.grass_taiga){
        const r=R(), fl = N3.n2((ox+x)/12,(oz+z)/12), b=bio[x+z*16];
        if(b!==2 && fl>0.55 && r<0.25) d[I(x,h+1,z)] = (fl>0.7?B.poppy:B.dandelion);
        else if(r<(b===4?0.08:0.16)) d[I(x,h+1,z)] = B.tall_grass;
        else if(b===4 && r<0.2) d[I(x,h+1,z)] = B.pink_petals;
      } else if(top===B.sand && bio[x+z*16]===1 && R()<0.006) d[I(x,h+1,z)] = B.dead_bush;
    }
    if(version>=2&&B.sugar_cane)for(let z=1;z<15;z++)for(let x=1;x<15;x++){
      const y=hm[x+z*16];if(y<SEA-1||y>SEA+1||R()>.06||d[I(x,y+1,z)]!==0)continue;
      const below=d[I(x,y,z)];if(below!==B.sand&&below!==B.grass&&below!==B.dirt)continue;
      if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>d[I(x+dx,y,z+dz)]===B.water))for(let h=1;h<=2&&y+h<CH;h++)d[I(x,y+h,z)]=B.sugar_cane;
    }
    if(version>=2){
      // Swamp water plants and hanging original vines.
      for(let z=1;z<15;z++)for(let x=1;x<15;x++){
        const h=hm[x+z*16],b=bio[x+z*16];
        if(b===8&&h<SEA&&d[I(x,SEA,z)]===B.water&&R()<.035)setIfAir(x,SEA+1,z,B.lily_pad);
        if((b===8||b===9)&&R()<.05)for(let y=h+7;y>h+2;y--)if(d[I(x,y,z)]===0&&[d[I(x-1,y,z)],d[I(x+1,y,z)],d[I(x,y,z-1)],d[I(x,y,z+1)]].some(id=>id===B.leaves||id===B.jungle_leaves)){d[I(x,y,z)]=B.vine;break;}
        if(b===13&&d[I(x,h+1,z)]===0&&R()<.08)d[I(x,h+1,z)]=R()<.5?B.red_mushroom:B.brown_mushroom;
      }
      // Dungeons: enclosed rooms with a central spawner and deterministic chest.
      if(R()<.035){const cy=14+((R()*24)|0);for(let y=cy;y<=cy+4;y++)for(let z=4;z<=11;z++)for(let x=4;x<=11;x++)d[I(x,y,z)]=(y===cy||y===cy+4||x===4||x===11||z===4||z===11)?(R()<.3?B.stone_bricks:B.cobblestone):0;
        d[I(8,cy+1,8)]=B.spawner;d[I(5,cy+1,5)]=B.chest;
      }
      // Tiny villages are two original cottages and a connecting gravel path.
      const vb=bio[8+8*16],vh=hm[8+8*16];
      if((vb===0||vb===10)&&vh>SEA+2&&vh<SEA+24&&R()<.018&&version<7){   // generator 7 builds full villages instead
        for(const hx of [2,9]){const hz=5,hy=vh+1;for(let y=hy-1;y<=hy+4;y++)for(let z=hz;z<hz+5;z++)for(let x=hx;x<hx+5;x++){
          const edge=x===hx||x===hx+4||z===hz||z===hz+4;let id=0;if(y===hy-1)id=B.cobblestone;else if(y===hy+4)id=B.planks;else if(edge)id=y===hy+2&&x===hx+2?B.glass:B.planks;d[I(x,y,z)]=id;
        }
        d[I(hx+2,hy,hz)]=B.door+2;d[I(hx+2,hy+1,hz)]=B.door_top+2;d[I(hx+1,hy,hz+3)]=B.chest;d[I(hx+3,hy,hz+2)]=B.bed;d[I(hx+3,hy,hz+3)]=B.bed_head;d[I(hx+1,hy,hz+1)]=B.torch;
       }
       for(let z=2;z<5;z++)for(let x=2;x<14;x++){d[I(x,vh,z)]=B.gravel;for(let y=vh+1;y<vh+4;y++)d[I(x,y,z)]=0;}
      }
      if(vb===1&&R()<.025){const hy=vh+1;for(let z=5;z<10;z++)for(let x=5;x<10;x++)d[I(x,hy-1,z)]=B.sandstone;for(let z=6;z<9;z++)for(let x=6;x<9;x++)d[I(x,hy,z)]=B.water;for(const x of [5,9])for(const z of [5,9])for(let y=hy;y<hy+4;y++)d[I(x,y,z)]=B.sandstone;for(let z=5;z<10;z++)for(let x=5;x<10;x++)d[I(x,hy+4,z)]=B.sandstone;}
    }
    if(version>=4){
      // Meadow flowers, ferns, podzol and coarse dirt, red sand, pumpkins and melons.
      const FLOWERS=[B.cornflower,B.allium,B.azure_bluet,B.oxeye_daisy,B.red_tulip,B.orange_tulip,B.white_tulip,B.pink_tulip,B.lily_of_the_valley];
      for(let z=0;z<16;z++)for(let x=0;x<16;x++){const h=hm[x+z*16],b=bio[x+z*16],wx=ox+x,wz=oz+z;if(h<=SEA||h>=CH-2)continue;
        const i=I(x,h,z),top=d[i],up=d[i+256];
        if((up===B.dandelion||up===B.poppy)&&R()<.55)d[i+256]=b===8?B.blue_orchid:FLOWERS[Math.floor((N3.n2(wx/9,wz/9)+1)*4.5)%FLOWERS.length];
        if(b===2&&up===B.tall_grass&&R()<.45)d[i+256]=B.fern;
        if(top===B.grass_taiga&&N2.n2(wx/26,wz/26)>.3)d[i]=B.podzol;
        if(b===10&&top===B.grass&&N2.n2(wx/18+4,wz/18)>.4)d[i]=B.coarse_dirt;
        if(b===11&&(top===B.sand||top===B.terracotta))d[i]=B.red_sand;
        if(up===0&&(top===B.grass||top===B.grass_taiga)&&R()<(b===9?.012:.0025))d[i+256]=b===9?B.melon:B.pumpkin;
      }
    }
    if(version>=9&&features.atomicAge!==false){
      // Uranium: short veins a little rarer than iron, y 4-52, in stone or deepslate. Its own
      // random stream keeps every other feature identical to generator 8.
      const U9=mulberry32((seed^Math.imul(cx,0x2c1b3c6d)^Math.imul(cz,0x297a2d39)^0x2350b)>>>0);
      for(let n=0;n<19;n++){let x=(U9()*16)|0,y=4+((U9()*48)|0),z=(U9()*16)|0;const len=1+((U9()*6)|0);
        for(let k=0;k<len;k++){
          if(x>=0&&x<16&&z>=0&&z<16&&y>0&&y<CH){const i=I(x,y,z);if(d[i]===B.stone)d[i]=B.uranium_ore;else if(d[i]===B.deepslate)d[i]=B.deepslate_uranium_ore;}
          const dir=(U9()*6)|0;if(dir===0)x++;else if(dir===1)x--;else if(dir===2)y++;else if(dir===3)y--;else if(dir===4)z++;else z--;}}
    }
    if(version>=12&&features.atomicAge!==false){
      // Generator 12: uranium you can see. Stone that faces a cave (walls, floors, ceilings)
      // between y 5 and 50 sometimes carries a small glowing patch. Own stream.
      const U12=mulberry32((seed^Math.imul(cx,0x51ed27)^Math.imul(cz,0x2545f491)^0x12a7e)>>>0);
      for(let y=5;y<=50;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){const i=I(x,y,z),id=d[i];if(id!==B.stone&&id!==B.deepslate)continue;
        if(!(d[i+256]===0||d[i-256]===0||(x<15&&d[i+1]===0)||(x>0&&d[i-1]===0)||(z<15&&d[i+16]===0)||(z>0&&d[i-16]===0)))continue;
        if(U12()>.0075)continue;
        let px=x,py=y,pz=z;const n=2+((U12()*4)|0);
        for(let k=0;k<n;k++){if(px>=0&&px<16&&pz>=0&&pz<16&&py>1&&py<CH){const j=I(px,py,pz);if(d[j]===B.stone)d[j]=B.uranium_ore;else if(d[j]===B.deepslate)d[j]=B.deepslate_uranium_ore;}
          const dir=(U12()*6)|0;if(dir===0)px++;else if(dir===1)px--;else if(dir===2)py++;else if(dir===3)py--;else if(dir===4)pz++;else pz--;}}
    }
    if(version>=7)drawVillages(d,ox,oz,I);
    if(version>=10)drawRuinedPortals(d,ox,oz,I);
    if(version>=11&&features.atomicAge!==false)drawSilos(d,ox,oz,I);
    if(version>=14){drawOcean14(d,ox,oz,I,bio);drawWrecks(d,ox,oz,I);drawTemples(d,ox,oz,I);}
    if(version>=15)drawGrandStructures15(d,ox,oz,I);
    if(version>=17&&features.deepDark!==false)drawAncientCities(d,ox,oz,I);
    if(version>=18)drawStrongholds(d,ox,oz,I);
    return d;
  }
  // Generator 10: ruined Nether portals, one chance per 320-block cell. Each is planned from world
  // coordinates with its own random stream: a cracked obsidian frame (some crying obsidian),
  // netherrack and magma scorched into the ground around it, a gold block and a loot chest.
  const RPC=320,rpPlans=new Map();
  function ruinedPortalAt(gx,gz){
    const key=gx+','+gz;if(rpPlans.has(key))return rpPlans.get(key);
    const R=mulberry32((seed^Math.imul(gx,0x5bd1e995)^Math.imul(gz,0x1b873593)^0x7a11)>>>0);let p=null;
    if(R()<.6){const x=gx*RPC+40+Math.floor(R()*240),z=gz*RPC+40+Math.floor(R()*240),h=heightAt(x,z);
      if(h>SEA+1&&h<CH-12){p={x,z,y:h+1-Math.floor(R()*2),axis:R()<.5?0:1,seed:(R()*4294967296)>>>0};}}
    rpPlans.set(key,p);return p;
  }
  function drawRuinedPortals(d,ox,oz,I){
    for(let gz=Math.floor((oz-8)/RPC);gz<=Math.floor((oz+24)/RPC);gz++)for(let gx=Math.floor((ox-8)/RPC);gx<=Math.floor((ox+24)/RPC);gx++){
      const p=ruinedPortalAt(gx,gz);if(!p||p.x+7<ox||p.x-7>ox+15||p.z+7<oz||p.z-7>oz+15)continue;
      const R=mulberry32(p.seed),inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16,set=(x,y,z,id)=>{if(inC(x,z)&&y>0&&y<CH)d[I(x-ox,y,z-oz)]=id;};
      const top=(x,z)=>{let y=Math.min(CH-2,heightAt(x,z)+1);while(y>1&&(d[I(x-ox,y,z-oz)]===0||rpSoft(d[I(x-ox,y,z-oz)])))y--;return y;};
      for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++){const r=Math.hypot(dx,dz),x=p.x+dx,z=p.z+dz,v=R();if(r>6||!inC(x,z))continue;
        const y=top(x,z),id=d[I(x-ox,y,z-oz)];if(id===B.water||id===B.lava)continue;
        if(v<(1-r/7)*.8)set(x,y,z,v<.06?B.magma_block:B.netherrack);else if(v>.97&&r>2)set(x,y+1,z,B.obsidian);
        for(let k=1;k<=2;k++)if(rpSoft(d[I(x-ox,y+k,z-oz)]))set(x,y+k,z,0);}
      for(let h=0;h<5;h++)for(let w=0;w<4;w++){const x=p.x+(p.axis===0?w-1:0),z=p.z+(p.axis===1?w-1:0),y=p.y+h,edge=h===0||h===4||w===0||w===3,v=R();
        if(!edge){set(x,y,z,0);continue;}const corner=(h===0||h===4)&&(w===0||w===3);
        set(x,y,z,corner&&v<.5||v<.18?(h===0?B.netherrack:0):v<.3?B.crying_obsidian:B.obsidian);}
      const sx=p.x+(p.axis===0?3:2),sz=p.z+(p.axis===0?2:3);if(inC(sx,sz)){const y=top(sx,sz);set(sx,y+1,sz,B.chest+((R()*4)|0));}
      const gx2=p.x+(p.axis===0?-3:-2),gz2=p.z+(p.axis===0?-2:-3);if(inC(gx2,gz2))set(gx2,top(gx2,gz2)+1,gz2,B.gold_block);
    }
  }
  const rpSoft=id=>id===B.tall_grass||id===B.dandelion||id===B.poppy||id===B.fern||id===B.dead_bush||(id>=B.cornflower&&id<=B.pink_tulip);
  // Generator 11: ICBM missile silos, one chance per 448-block cell on open, fairly flat land. A
  // fenced concrete compound with hatch doors over a deep launch shaft (missile on its pad), a
  // bunker hut with a ladder down to the control room, a radar mast and sandbag nests. Planned
  // from world coordinates with its own random stream, so every chunk agrees.
  const SC=448,siloPlans=new Map(),SILO_BIOMES=[0,1,2,3,4,10,11];
  function siloAt(gx,gz){
    const key=gx+','+gz;if(siloPlans.has(key))return siloPlans.get(key);
    const R=mulberry32((seed^Math.imul(gx,0x632be5ab)^Math.imul(gz,0x85157af5)^0x51105)>>>0);let p=null;
    if(R()<.62)for(let t=0;t<5&&!p;t++){const x=gx*SC+64+Math.floor(R()*320),z=gz*SC+64+Math.floor(R()*320),h=heightAt(x,z);
      if(h<=SEA+2||h>=SEA+34||!SILO_BIOMES.includes(biomeAt(x,z)))continue;
      let ok=true;for(const [dx,dz] of [[-12,-12],[12,-12],[-12,12],[12,12],[0,13],[13,0],[0,-13],[-13,0],[10,-9]]){const hh=heightAt(x+dx,z+dz);if(Math.abs(hh-h)>5||hh<=SEA){ok=false;break;}}
      if(!ok)continue;const D=Math.min(36,h-8);if(D<22)continue;
      p={x,z,y:h,floor:h-D,ctrl:h-D+12,seed:(R()*4294967296)>>>0};}
    siloPlans.set(key,p);return p;
  }
  function drawSilos(d,ox,oz,I){
    for(let gz=Math.floor((oz-20)/SC);gz<=Math.floor((oz+36)/SC);gz++)for(let gx=Math.floor((ox-20)/SC);gx<=Math.floor((ox+36)/SC);gx++){
      const p=siloAt(gx,gz);if(!p||p.x+(version>=13?28:16)<ox||p.x-16>ox+15||p.z+16<oz||p.z-16>oz+15)continue;
      const inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16,set=(x,y,z,id)=>{if(inC(x,z)&&y>0&&y<CH)d[I(x-ox,y,z-oz)]=id;},get=(x,y,z)=>inC(x,z)&&y>=0&&y<CH?d[I(x-ox,y,z-oz)]:-1;
      const cx=p.x,cz=p.z,y0=p.y,yF=p.floor,yC=p.ctrl,R=mulberry32(p.seed),RC=B.reinforced_concrete;
      // the compound: a concrete pad over packed ground, trees and plants cleared above it
      for(let dz=-13;dz<=13;dz++)for(let dx=-13;dx<=13;dx++){const x=cx+dx,z=cz+dz;if(!inC(x,z))continue;const m=Math.max(Math.abs(dx),Math.abs(dz));
        for(let y=y0+1;y<=y0+14;y++)set(x,y,z,0);
        set(x,y0,z,m===13?B.gravel:(dx%4===0||dz%4===0)?B.light_gray_concrete:B.gray_concrete);
        for(let y=y0-1;y>=y0-3;y--)set(x,y,z,m===13?B.dirt:B.stone);
        for(let y=y0-4,k=0;k<8&&y>1;k++,y--){const v=get(x,y,z);if(v===0||v===B.water||v===B.lava)set(x,y,z,B.stone);}
        if(m===12){const gate=dz===12&&Math.abs(dx)<=1;if(!gate){set(x,y0+1,z,B.chain_link_fence);set(x,y0+2,z,B.chain_link_fence);}
          if(Math.abs(dx)===12&&Math.abs(dz)===12){for(let y=y0+1;y<=y0+3;y++)set(x,y,z,B.steel_block);set(x,y0+4,z,B.warning_light);}}
      }
      // launch shaft: 7x7 well lined with reinforced concrete, warning lights, grate catwalks, a pad on the floor
      for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,z=cz+dz;if(!inC(x,z))continue;const m=Math.max(Math.abs(dx),Math.abs(dz));
        set(x,y0,z,m<=3?B.silo_hatch:B.hazard_block);
        for(let y=yF-2;y<y0;y++){
          if(y<yF)set(x,y,z,y===yF-1?(m===2?B.hazard_block:B.steel_plating):RC);
          else if(m===4)set(x,y,z,(dx===0||dz===0)&&(y-yF)%8===4?B.warning_light:RC);
          else set(x,y,z,(m===3&&(y===yC-1||y===yF+26&&y<y0-3))?B.metal_grate:0);}
      }
      set(cx,yF,cz,B.launch_pad);
      // control room east of the shaft: consoles, the launch console, ammo crates and lockers
      const big=version>=13;
      if(big){
        // generator 13: a hall big enough to fight the Juggernaut in. 20 x 21 inside, 6 high, with
        // concrete pillars and crate stacks to duck behind, a balcony along the east wall over the consoles
        const X0=cx+5,X1=cx+26,Z0=cz-15,Z1=cz+7,YT=yC+6;
        for(let z=Z0;z<=Z1;z++)for(let x=X0;x<=X1;x++)for(let y=yC-1;y<=YT;y++){
          const shell=x===X0||x===X1||z===Z0||z===Z1||y===yC-1||y===YT,inner=x>X0&&x<X1&&z>Z0&&z<Z1;
          set(x,y,z,!shell?0:y===yC-1?(inner?((x+z)%6===0?B.hazard_block:B.steel_plating):RC):y===YT&&inner&&(x-cx)%4===1&&(z-cz)%4===1?B.sea_lantern:RC);}
        for(const [px,pz] of [[cx+11,cz-10],[cx+11,cz+2],[cx+18,cz-10],[cx+18,cz+2]])for(let y=yC;y<YT;y++)for(const [dx,dz] of [[0,0],[1,0],[0,1],[1,1]])set(px+dx,y,pz+dz,y===yC+3&&dx===0&&dz===0?B.warning_light:RC);
        for(const [x,z,h] of [[cx+15,cz-4,2],[cx+15,cz-5,1],[cx+8,cz-1,1],[cx+21,cz-13,2],[cx+22,cz-13,1],[cx+21,cz+5,2],[cx+9,cz+5,1],[cx+14,cz+5,2]])for(let y=yC;y<yC+h;y++)set(x,y,z,B.ammo_crate);
        for(let z=cz-7;z<=cz-1;z++)set(cx+16+(z===cz-4||z===cz-5?-1:0),yC,z,z===cz-4||z===cz-5?0:B.sandbags);
        // east balcony: consoles under it, a grate walkway on top reached by ladders
        for(let z=Z0+1;z<Z1;z++){set(X1-2,yC+3,z,B.metal_grate);set(X1-1,yC+3,z,B.metal_grate);}
        for(const z of [Z0+1,Z1-1])for(let y=yC;y<yC+3;y++)set(X1-3,y,z,B.ladder+1);for(const z of [Z0+1,Z1-1])set(X1-3,yC+3,z,0);
        for(const z of [Z0+1,Z1-1])for(let y=yC;y<yC+3;y++)set(X1-2,y,z,B.steel_plating);
      }else{
        for(let z=cz-11;z<=cz+3;z++)for(let x=cx+5;x<=cx+14;x++)for(let y=yC-1;y<=yC+4;y++){
          const shell=x===cx+5||x===cx+14||z===cz-11||z===cz+3||y===yC-1||y===yC+4;
          set(x,y,z,!shell?0:y===yC-1?(x>cx+5&&x<cx+14&&z>cz-11&&z<cz+3?B.steel_plating:RC):y===yC+4&&(x-cx)%3===0&&(z-cz)%4===0&&x>cx+5&&x<cx+14&&z>cz-11&&z<cz+3?B.sea_lantern:RC);}
        for(const dz of [-2,-1,1,2])for(const x of [cx+4,cx+5])for(const y of [yC+1,yC+2])set(x,y,cz+dz,B.glass);
        for(const x of [cx+4,cx+5])for(const y of [yC,yC+1])set(x,y,cz,0);
        set(cx+5,yC+2,cz,B.warning_light);
        for(let z=cz-9;z<=cz-3;z++)set(cx+13,yC,z,B.control_console+1);
        set(cx+13,yC,cz-1,B.launch_console+1);set(cx+13,yC+1,cz-1,B.hazard_block);
        for(let z=cz-9;z<=cz-3;z+=2)set(cx+12,yC,z,B.stone_stairs+3);
        set(cx+6,yC,cz-10,B.ammo_crate);set(cx+7,yC,cz-10,B.ammo_crate);set(cx+6,yC,cz+2,B.chest+2);set(cx+7,yC,cz+2,B.ammo_crate);
        for(const [x,z] of [[cx+9,cz-2],[cx+10,cz-2]]){set(x,yC,z,B.steel_plating);}
      }
      if(big){const E=cx+25;for(let z=cz-9;z<=cz-3;z++)set(E,yC,z,B.control_console+1);set(E,yC,cz-1,B.launch_console+1);set(E,yC+1,cz-1,B.hazard_block);
        for(let z=cz-9;z<=cz-3;z+=2)set(E-1,yC,z,B.stone_stairs+3);set(cx+6,yC,cz-14,B.ammo_crate);set(cx+7,yC,cz-14,B.ammo_crate);set(cx+6,yC,cz+6,B.chest+2);set(cx+7,yC,cz+6,B.ammo_crate);}
      // ladder well from the surface hut down into the room
      const lx=cx+9,lz=cz-9;
      for(let y=yC;y<=y0;y++){
        if(y>=yC+(big?6:4)){for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dx||dz)set(lx+dx,y,lz+dz,y===y0?B.gray_concrete:RC);}
        else set(lx+1,y,lz,B.steel_plating);
        set(lx,y,lz,B.ladder+1);}
      // the hut over the ladder
      for(let z=cz-11;z<=cz-7;z++)for(let x=cx+7;x<=cx+11;x++)for(let y=y0+1;y<=y0+4;y++){const wall=x===cx+7||x===cx+11||z===cz-11||z===cz-7||y===y0+4;
        set(x,y,z,wall?(y===y0+4?B.steel_plating:RC):0);}
      set(lx,y0+1,cz-7,0);set(lx,y0+2,cz-7,0);set(lx+1,y0+3,cz-7,B.warning_light);set(lx,y0+1,lz,0);
      // radar mast, sandbag nests and a supply cache on the pad
      for(let y=y0+1;y<=y0+9;y++)set(cx-9,y,cz-9,B.steel_block);set(cx-9,y0+10,cz-9,B.warning_light);
      for(let k=-2;k<=2;k++){set(cx-9+k,y0+8,cz-9,B.steel_plating);set(cx-9,y0+8,cz-9+k,B.steel_plating);}
      for(const [nx,nz] of [[cx-8,cz+8],[cx+8,cz+8]])for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dx||dz)set(nx+dx,y0+1,nz+dz,dz===1&&dx===0?0:B.sandbags);
      set(cx-8,y0+1,cz+8,B.ammo_crate);
      if(R()<.5)set(cx+8,y0+1,cz+8,B.ammo_crate);
    }
  }
  function nearestSilo(x,z){let best=null,bd=1e18;const gx=Math.floor(x/SC),gz=Math.floor(z/SC);for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const p=siloAt(gx+dx,gz+dz);if(!p)continue;const dd=(p.x-x)**2+(p.z-z)**2;if(dd<bd){bd=dd;best=p;}}return best&&{type:'silo',x:best.x,y:best.y,z:best.z,floor:best.floor,ctrl:best.ctrl};}
  function overworldStructureAt(x,y,z){if(version<10)return null;
    if(version>=11&&features.atomicAge!==false){const s=siloAt(Math.floor(x/SC),Math.floor(z/SC));if(s&&x-s.x>=-15&&x-s.x<=(version>=13?27:15)&&Math.abs(z-s.z)<=15&&y>=s.floor-2&&y<=s.y+14)return 'silo';}
    const p=ruinedPortalAt(Math.floor(x/RPC),Math.floor(z/RPC));return p&&Math.abs(x-p.x)<=7&&Math.abs(z-p.z)<=7&&Math.abs(y-p.y)<=8?'ruined_portal':null;}
  function nearestRuinedPortal(x,z){let best=null,bd=1e18;const gx=Math.floor(x/RPC),gz=Math.floor(z/RPC);for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const p=ruinedPortalAt(gx+dx,gz+dz);if(!p)continue;const dd=(p.x-x)**2+(p.z-z)**2;if(dd<bd){bd=dd;best=p;}}return best&&{type:'ruined_portal',x:best.x,y:best.y,z:best.z};}
  // ---- Generator 14, the Ocean Update. Ocean floors get life: kelp forests and seagrass in temperate
  // water, coral reefs in warm water, sparse seagrass in cold water. Shipwrecks (one chance per
  // 176-block cell) carry a map chest whose treasure map points at a chest buried near a beach, and
  // deep oceans hold prismarine temples (512-block cells) guarded by Deepwatchers, with a gold core
  // and sponge rooms. Every plan uses world coordinates and its own random stream.
  const CORAL_B=['azure','rose','amber','violet'].map(c=>B[c+'_coral_block']),CORAL_F=['azure','rose','amber','violet'].map(c=>B[c+'_coral']);
  function drawOcean14(d,ox,oz,I,bio){
    const O=mulberry32((seed^Math.imul(ox,0x3c6ef372)^Math.imul(oz,0x1b873593)^0x0cea14)>>>0);
    for(let z=0;z<16;z++)for(let x=0;x<16;x++){
      const b=bio[x+z*16];if(b!==5&&b!==6&&b!==7)continue;
      let y=SEA;while(y>1&&(d[I(x,y,z)]===B.water||d[I(x,y,z)]===0))y--;
      if(d[I(x,y+1,z)]!==B.water)continue;const depth=SEA-y;if(depth<2)continue;
      const fl=d[I(x,y,z)];if(fl!==B.sand&&fl!==B.gravel&&fl!==B.dirt&&fl!==B.clay)continue;
      const wx=ox+x,wz=oz+z,t=climate(wx,wz),r=O();
      if(t>.22&&b!==7&&depth>=3&&depth<=18){   // warm: coral reef
        const n=N2.n2(wx/11+300,wz/11-120);
        if(n>.02){const c=Math.floor((N3.n2(wx/7,wz/7)+1)*2.2)%4,hgt=1+(r<.5?1:0)+(n>.35?1:0);let top=y;
          for(let k=1;k<=hgt&&y+k<SEA-1;k++){d[I(x,y+k,z)]=CORAL_B[(c+(k>1&&O()<.3?1:0))%4];top=y+k;}
          if(top+1<SEA&&O()<.55)d[I(x,top+1,z)]=CORAL_F[(c+(O()<.4?2:0))%4];continue;}
        if(r<.4)d[I(x,y+1,z)]=O()<.55?B.seagrass:CORAL_F[(O()*4)|0];continue;}
      if(t>-.3){   // temperate: kelp forests and seagrass meadows
        if(b!==7&&depth>=4&&N3.n2(wx/38+77,wz/38-15)>.0&&r<.55){const len=Math.max(1,Math.floor((depth-2)*(.35+O()*.65)));for(let k=1;k<=len;k++)d[I(x,y+k,z)]=B.kelp;continue;}
        if(r<.32)d[I(x,y+1,z)]=B.seagrass;continue;}
      if(r<.07)d[I(x,y+1,z)]=B.seagrass;   // cold water: a few tufts
    }
  }
  const WC=176,wreckPlans=new Map();
  function wreckAt(gx,gz){
    const key=gx+','+gz;if(wreckPlans.has(key))return wreckPlans.get(key);
    const R=mulberry32((seed^Math.imul(gx,0x2f6b3a1d)^Math.imul(gz,0x6a09e667)^0x5417)>>>0);let p=null;
    if(R()<.55)for(let t=0;t<4&&!p;t++){const x=gx*WC+24+Math.floor(R()*(WC-48)),z=gz*WC+24+Math.floor(R()*(WC-48)),h=heightAt(x,z),b=biomeAt(x,z);
      if((b!==5&&b!==6)||h>SEA-6||h<SEA-34)continue;const axis=R()<.5?0:1,dir=R()<.5?1:-1;
      let ok=true;for(const u of [-9,9]){const hh=heightAt(x+(axis?0:u),z+(axis?u:0));if(Math.abs(hh-h)>4||hh>SEA-4){ok=false;break;}}if(!ok)continue;
      p={x,z,y:h,axis,dir,broken:R()<.45,seed:(R()*4294967296)>>>0,t:null};
      for(let k=0;k<32&&!p.t;k++){const a=R()*6.283,r=26+R()*70,tx=Math.floor(x+Math.cos(a)*r),tz=Math.floor(z+Math.sin(a)*r),th=heightAt(tx,tz);if(th>=SEA-1&&th<=SEA+3)p.t={x:tx,y:th-2,z:tz};}
      if(!p.t){const tx=x+40,tz=z+12;p.t={x:tx,y:heightAt(tx,tz)-2,z:tz};}}
    wreckPlans.set(key,p);return p;
  }
  function wreckCells(fn){return (u,v)=>fn(u,v);}
  function drawWrecks(d,ox,oz,I){
    for(let gz=Math.floor((oz-12)/WC);gz<=Math.floor((oz+28)/WC);gz++)for(let gx=Math.floor((ox-12)/WC);gx<=Math.floor((ox+28)/WC);gx++){
      const p=wreckAt(gx,gz);if(!p||p.x+12<ox||p.x-12>ox+15||p.z+12<oz||p.z-12>oz+15)continue;
      const inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16,R=mulberry32(p.seed);
      const at=(u,v)=>p.axis?[p.x+v,p.z+u*p.dir]:[p.x+u*p.dir,p.z+v];
      const set=(u,yy,v,id)=>{const [x,z]=at(u,v);if(inC(x,z)&&yy>0&&yy<CH)d[I(x-ox,yy,z-oz)]=id;},get=(u,yy,v)=>{const [x,z]=at(u,v);return inC(x,z)?d[I(x-ox,yy,z-oz)]:-1;};
      const W=yy=>yy<=SEA?B.water:0,yF=p.y,hull=B.spruce_planks,trim=B.dark_oak_planks||B.spruce_planks,face=p.axis?(p.dir>0?0:2):(p.dir>0?3:1);
      const half=u=>u<-5?Math.max(0,3-Math.ceil((-5-u)*.8)):u>7?2:3;
      // clear the water column over the wreck (kelp, seagrass) and bed it on sand
      for(let u=-10;u<=10;u++)for(let v=-4;v<=4;v++){for(let yy=yF+1;yy<=yF+9;yy++)if(get(u,yy,v)!==-1)set(u,yy,v,W(yy));
        for(let yy=yF-1;yy>=yF-5;yy--){const g=get(u,yy,v);if(g===B.water||g===0||g===B.kelp||g===B.seagrass)set(u,yy,v,B.sand);else break;}}
      for(let u=-9;u<=9;u++){const hw=half(u),gap=p.broken&&u>=-2&&u<=1;
        for(let v=-hw;v<=hw;v++){const r=R();
          set(u,yF,v,gap&&r<.35?B.sand:hull);
          if(Math.abs(v)===hw||u===-9||u===9)for(let yy=yF+1;yy<=yF+3;yy++){if(gap&&R()<.6)continue;set(u,yy,v,yy===yF+3?trim:hull);}
          if(!(gap)&&!(u===0&&Math.abs(v)<=1)&&(!p.broken||u>0||R()<.7))set(u,yF+4,v,B.spruce_slab||hull);}}
      // stern cabin with a door toward the deck
      for(let u=5;u<=8;u++)for(let v=-2;v<=2;v++){const edge=u===5||u===8||Math.abs(v)===2;for(let yy=yF+5;yy<=yF+6;yy++)set(u,yy,v,edge?(u===5&&v===0?W(yy):hull):W(yy));set(u,yF+7,v,trim);}
      // mast: standing, or snapped with the top lying on the seabed beside the hull
      const mh=p.broken?4:9;for(let k=1;k<=mh;k++)set(-1,yF+k,0,B.spruce_log||B.log);
      if(p.broken)for(let k=0;k<5;k++)set(-3-k,yF+1,5,B.spruce_log||B.log);else for(let v=-3;v<=3;v++)set(-1,yF+7,v,B.spruce_planks);
      // chests: maps and treasure in the stern, supplies in the bow
      set(7,yF+1,0,B.chest+face);set(-4,yF+1,1,B.chest+face);set(6,yF+1,-2,B.barrel||hull);
    }
    // the treasure each wreck's map points at: a chest under two blocks of beach sand
    for(let gz=Math.floor((oz-120)/WC);gz<=Math.floor((oz+136)/WC);gz++)for(let gx=Math.floor((ox-120)/WC);gx<=Math.floor((ox+136)/WC);gx++){
      const p=wreckAt(gx,gz);if(!p||!p.t)continue;const t=p.t;if(t.x<ox||t.x>=ox+16||t.z<oz||t.z>=oz+16||t.y<3)continue;
      const lx=t.x-ox,lz=t.z-oz;d[I(lx,t.y,lz)]=B.chest;for(let yy=t.y+1;yy<=t.y+2;yy++){const g=d[I(lx,yy,lz)];if(g===0||g===B.water||g===B.grass||g===B.dirt)d[I(lx,yy,lz)]=B.sand;}
    }
  }
  const TC=512,templePlans=new Map();
  function templeAt(gx,gz){
    const key=gx+','+gz;if(templePlans.has(key))return templePlans.get(key);
    const R=mulberry32((seed^Math.imul(gx,0x4cf5ad43)^Math.imul(gz,0x2545f491)^0x7e3a1)>>>0);let p=null;
    if(R()<.6)for(let t=0;t<8&&!p;t++){const x=gx*TC+48+Math.floor(R()*(TC-96)),z=gz*TC+48+Math.floor(R()*(TC-96));if(biomeAt(x,z)!==6)continue;const h=heightAt(x,z);if(h>SEA-20)continue;
      let ok=true,lo=h;for(const [dx,dz] of [[-11,-11],[11,-11],[-11,11],[11,11],[0,11],[11,0],[-11,0],[0,-11]]){const hh=heightAt(x+dx,z+dz);if(hh>SEA-18){ok=false;break;}lo=Math.min(lo,hh);}
      if(ok)p={x,z,y:Math.min(h,lo+2),seed:(R()*4294967296)>>>0};}
    templePlans.set(key,p);return p;
  }
  const TIER=[[11,1,4],[8,6,9],[5,11,13],[2,15,16]];   // half size, first and last wall layer above the floor
  function templeBlock(p,dx,yy,dz,R){   // what the temple puts at an offset: a block id, null = water inside, undefined = outside
    const ax=Math.abs(dx),az=Math.abs(dz),m=Math.max(ax,az),ry=yy-p.y;if(m>11||ry<0||ry>17)return undefined;
    const PB=B.prismarine_bricks,PR=B.prismarine,DP=B.dark_prismarine,SL=B.sea_lantern;
    if(ry===0)return m<=2?DP:(ax+az)%5===0?DP:PB;
    if(ry===17)return m===0?SL:undefined;
    if(m<=2&&ry>=15)return DP;                                                    // the capstone
    for(let i=0;i<4;i++){const [s,a,b]=TIER[i];if(m===s&&ry>=a&&ry<=b){            // walls
      if(i===0&&Math.min(ax,az)<=1&&ry<=3)return null;                             // entrances on all four sides
      if(i===0&&Math.min(ax,az)===0&&ry===4)return SL;
      return ry===b?DP:ax===az?PB:((dx*7+dz*13+ry*5)&7)<2?PR:PB;}}
    for(let i=0;i<3;i++){const [s,,b]=TIER[i];if(ry===b+1&&m<=s&&m>=TIER[i+1][0])return ax===az&&m===s?SL:(ax+az+ry)%3===0?PR:PB;}   // terraces
    if(!TIER.some(([s,,b])=>m<=s&&ry<=b+1))return undefined;
    // inside: sponge rooms in two corners (5x5, a door toward the middle, wet sponges on the ceiling)
    for(const [cx,cz] of [[7,7],[-7,-7]]){const ex=Math.abs(dx-cx),ez=Math.abs(dz-cz);if(ex<=2&&ez<=2&&ry>=1&&ry<=4){
      if(ex===2||ez===2)return ry<=2&&dz===cz&&dx===cx-Math.sign(cx)*2?null:PB;if(ry===4)return B.wet_sponge;return ry===3&&(ex+ez)%2===0&&R()<.35?B.wet_sponge:null;}}
    if(ry>=1&&ry<=2&&dx>=0&&dx<=1&&dz>=0&&dz<=1)return B.gold_block;                // a 2x2x2 gold core...
    if(ry>=1&&ry<=3&&dx>=-1&&dx<=2&&dz>=-1&&dz<=2)return DP;                         // ...wrapped in dark prismarine
    if(ry>=1&&ry<=4&&ax===5&&az===5)return ry===4?SL:PR;                             // pillars
    if(ry===4&&ax===az&&m===10)return SL;
    return null;
  }
  function drawTemples(d,ox,oz,I){
    for(let gz=Math.floor((oz-12)/TC);gz<=Math.floor((oz+28)/TC);gz++)for(let gx=Math.floor((ox-12)/TC);gx<=Math.floor((ox+28)/TC);gx++){
      const p=templeAt(gx,gz);if(!p||p.x+11<ox||p.x-11>ox+15||p.z+11<oz||p.z-11>oz+15)continue;const R=mulberry32(p.seed);
      for(let dz=-11;dz<=11;dz++)for(let dx=-11;dx<=11;dx++){const x=p.x+dx,z=p.z+dz;if(x<ox||x>=ox+16||z<oz||z>=oz+16)continue;const lx=x-ox,lz=z-oz;
        for(let yy=p.y-1;yy>Math.max(1,p.y-14);yy--){const g=d[I(lx,yy,lz)];if(g!==B.water&&g!==0&&g!==B.kelp&&g!==B.seagrass)break;d[I(lx,yy,lz)]=B.prismarine;}
        for(let yy=p.y;yy<=p.y+17;yy++){const v=templeBlock(p,dx,yy,dz,R);if(v===undefined){if(yy>p.y&&(d[I(lx,yy,lz)]===B.kelp||d[I(lx,yy,lz)]===B.seagrass||CORAL_F.includes(d[I(lx,yy,lz)])))d[I(lx,yy,lz)]=B.water;continue;}d[I(lx,yy,lz)]=v===null?(yy<=SEA?B.water:0):v;}}
    }
  }
  function nearestPlan(x,z,cell,fn,r=3){let best=null,bd=1e18;const gx=Math.floor(x/cell),gz=Math.floor(z/cell);for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){const p=fn(gx+dx,gz+dz);if(!p)continue;const dd=(p.x-x)**2+(p.z-z)**2;if(dd<bd){bd=dd;best=p;}}return best;}
  function oceanStructureAt(x,y,z){
    const t=templeAt(Math.floor(x/TC),Math.floor(z/TC));if(t&&Math.abs(x-t.x)<=11&&Math.abs(z-t.z)<=11&&y>=t.y-1&&y<=t.y+18)return 'temple';
    for(let gz=Math.floor((z-12)/WC);gz<=Math.floor((z+12)/WC);gz++)for(let gx=Math.floor((x-12)/WC);gx<=Math.floor((x+12)/WC);gx++){const w=wreckAt(gx,gz);if(!w)continue;
      const du=w.axis?(z-w.z):(x-w.x),dv=w.axis?(x-w.x):(z-w.z);if(Math.abs(du)<=10&&Math.abs(dv)<=5&&y>=w.y-1&&y<=w.y+9)return 'shipwreck';}
    for(let gz=Math.floor((z-120)/WC);gz<=Math.floor((z+120)/WC);gz++)for(let gx=Math.floor((x-120)/WC);gx<=Math.floor((x+120)/WC);gx++){const w=wreckAt(gx,gz);if(w?.t&&w.t.x===x&&w.t.z===z&&Math.abs(w.t.y-y)<=1)return 'buried_treasure';}
    return null;
  }
  // buildPiece lets living villages (section 54) grow new pieces in the same styles; it only draws through set/get
  return {genChunk, heightAt, biomeAt, mountainAt, BIOME_NAMES, villageAt:version>=7?villageAt:()=>null, VCELL,buildPiece:(s,style,set,get)=>buildStructure(s,VSTYLE[style],set,get),structureAt:(x,y,z)=>(version>=18&&strongholdAt(x,y,z))||(version>=17&&features.deepDark!==false&&ancientStructureAt(x,y,z))||(version>=15&&grandStructureAt(x,y,z))||(version>=14&&oceanStructureAt(x,y,z))||overworldStructureAt(x,y,z),wreckAt:version>=14?(x,z)=>nearestPlan(x,z,WC,wreckAt,1):()=>null,templeAt:version>=14?(x,z)=>{const t=templeAt(Math.floor(x/TC),Math.floor(z/TC));return t&&Math.abs(x-t.x)<=40&&Math.abs(z-t.z)<=40?t:null;}:()=>null,
    nearestStructure:(x,z,t)=>t==='stronghold'&&version>=18?(()=>{let best=null,bd=1e30,gx=Math.floor(x/SH_CELL),gz=Math.floor(z/SH_CELL);for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){const p=strongholdPlan(gx+dx,gz+dz);if(!p)continue;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;best=p;}}return best?{type:'stronghold',x:best.x,y:best.y,z:best.z}:null;})():t==='ancient_city'&&version>=17&&features.deepDark!==false?nearestAncientCity(x,z):version>=15&&(!t||['overworld_fortress','prison_camp','watchtower','ruined_tower','shrine','mountain_keep','sky_bridge'].includes(t))?(nearestGrand(x,z,t)||null):version>=14&&(t==='temple'||t==='shipwreck'||t==='buried_treasure')?(()=>{const p=t==='temple'?nearestPlan(x,z,TC,templeAt,2):nearestPlan(x,z,WC,wreckAt,4);if(!p)return null;return t==='buried_treasure'?{type:t,x:p.t.x,y:p.t.y,z:p.t.z}:{type:t,x:p.x,y:p.y,z:p.z};})():t==='silo'?(version>=11&&features.atomicAge!==false?nearestSilo(x,z):null):version>=10&&(!t||t==='ruined_portal')?nearestRuinedPortal(x,z):null,siloAt:version>=11&&features.atomicAge!==false?(x,z)=>{const s=siloAt(Math.floor(x/SC),Math.floor(z/SC));return s&&Math.abs(x-s.x)<=40&&Math.abs(z-s.z)<=40?(version>=13?{...s,big:1}:s):null;}:()=>null};
}

/* Tesseract: four W-axis slices of a 4D hypercube. Each phase changes terrain,
   materials, bridges and gravity; moving time changes the actual world geometry. */
function makeTesseractGen(seed,B,version=1){
 const phase=((version-1)%4+4)%4;
 const names=['The Past · W−','The Present · W0','The Future · W+','The Echo · W∞'];
 const palettes=[
  {floor:B.purpur_block,frame:B.end_stone,gate:B.amethyst_block,accent:B.glowstone},
  {floor:B.copper_block||B.purpur_block,frame:B.amethyst_block,gate:B.copper_block||B.glass,accent:B.sea_lantern},
  {floor:B.amethyst_block,frame:B.purpur_block,gate:B.sea_lantern,accent:B.glowstone},
  {floor:B.blackstone,frame:B.obsidian,gate:B.cracked_nether_bricks||B.nether_bricks,accent:B.soul_lantern}
 ];
 const pal=palettes[phase],gates=[{x:0,z:-24,y:62,phase:0},{x:24,z:0,y:68,phase:1},{x:0,z:24,y:74,phase:2},{x:-24,z:0,y:68,phase:3}];
 const phaseSeed=(seed^Math.imul(phase+1,0x45d9f3b))>>>0;
 function genChunk(cx,cz){
  const d=new Uint16Array(16*16*128),I=(x,y,z)=>x+(z<<4)+(y<<8),ox=cx*16,oz=cz*16;
  const set=(x,y,z,id)=>{if(id!==undefined&&id!==null&&x>=ox&&x<ox+16&&z>=oz&&z<oz+16&&y>0&&y<127)d[I(x-ox,y,z-oz)]=id;};
  const line=(a,b,id)=>{const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),Math.abs(b[2]-a[2]));for(let i=0;i<=n;i++){const t=n?i/n:0;set(Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),Math.round(a[2]+(b[2]-a[2])*t),id);}};
  // Shared arrival nexus. Its architecture shifts colour and substance with W.
  for(let z=oz;z<oz+16;z++)for(let x=ox;x<ox+16;x++){
   const r=Math.hypot(x+.5,z+.5);
   if(r<19)set(x,60,z,r<13?pal.floor:pal.frame);
   if(r<6)set(x,59,z,B.obsidian);
   if(r<4&&Math.abs(x)<4&&Math.abs(z)<4)set(x,61,z,B.glass);
   if(r>16&&r<18&&((x+z+phase)&3)===0)set(x,61,z,pal.accent);
  }
  // Project a tesseract: an outer cube, an inner cube, and corresponding-vertex links.
  const cube=(h,yc,id)=>{const v=[];for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1])v.push([sx*h,yc+sy*h,sz*h]);
   for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){const a=v[i],b=v[j],diff=(a[0]!==b[0]?1:0)+(a[1]!==b[1]?1:0)+(a[2]!==b[2]?1:0);if(diff===1)line(a,b,id);}return v;};
  const outer=cube(14,78,pal.frame),inner=cube(7,78,pal.gate);
  for(let i=0;i<outer.length;i++)line(outer[i],inner[i],phase===3?pal.accent:B.glass);
  // Temporal anchor towers rotate and change altitude across the fourth axis.
  for(let k=0;k<4;k++){
   const a=k*Math.PI/2+phase*.19,x=Math.round(Math.cos(a)*34),z=Math.round(Math.sin(a)*34),y=42+phase*5+k*3;
   for(let h=0;h<11;h++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)if(Math.abs(dx)===2||Math.abs(dz)===2)set(x+dx,y+h,z+dz,h===0||h===10?pal.frame:pal.gate);
   set(x,y+11,z,pal.accent);
  }
  // Four chronogates, one native to each W slice.
  for(const g of gates){
   for(let dz=-7;dz<=7;dz++)for(let dx=-7;dx<=7;dx++)if(dx*dx+dz*dz<=49){set(g.x+dx,g.y,g.z+dz,dx*dx+dz*dz<30?pal.floor:pal.frame);if(Math.abs(dx)<=1&&Math.abs(dz)<=1)set(g.x+dx,g.y+1,g.z+dz,B.glass);}
   for(let y=g.y+1;y<=g.y+11;y++){set(g.x-5,y,g.z,pal.frame);set(g.x+5,y,g.z,pal.frame);}
   for(let y=g.y+7;y<=g.y+11;y++){set(g.x-5,y,g.z-2,pal.gate);set(g.x+5,y,g.z+2,pal.gate);}
   set(g.x,g.y+11,g.z,g.phase===phase?pal.accent:pal.frame);
  }
  // Walkways fold in a different direction in each slice.
  for(let gateIndex=0;gateIndex<4;gateIndex++){
   const g=gates[(gateIndex+phase)%4],steps=18;
   for(let i=1;i<steps;i++){const t=i/steps,x=Math.round(g.x*t),z=Math.round(g.z*t),y=Math.round(60+(g.y-60)*t+Math.sin(t*Math.PI*2+phase)*4);
    for(let w=-1;w<=1;w++)set(x+(gateIndex%2?w:0),y,z+(gateIndex%2?0:w),(i+gateIndex+phase)%4===0?pal.accent:pal.floor);}
  }
  // Floating islands are deterministic but occupy different W-slices.
  for(let rz=Math.floor(oz/64)-1;rz<=Math.floor((oz+15)/64)+1;rz++)for(let rx=Math.floor(ox/64)-1;rx<=Math.floor((ox+15)/64)+1;rx++){
   const R=mulberry32((phaseSeed^Math.imul(rx,0x45d9f3b)^Math.imul(rz,0x119de1f3)^0x4d)>>>0);if(R()>.68)continue;
   const x=rx*64+16+Math.floor(R()*32),z=rz*64+16+Math.floor(R()*32),y=26+Math.floor(R()*66),rad=2+Math.floor(R()*6);
   for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){const dd=dx*dx+dz*dz;if(dd<=rad*rad)set(x+dx,y-Math.floor(Math.sqrt(rad*rad-dd)*.5),z+dz,dd<rad*rad*.55?pal.frame:pal.floor);}
   if(R()<.75)set(x,y+1,z,pal.accent);
  }
  return d;
 }
 const structureAt=(x,y,z)=>{for(const g of gates)if(Math.hypot(x-g.x,z-g.z)<8&&Math.abs(y-g.y)<14)return 'time_gate';if(Math.hypot(x,z)<19&&Math.abs(y-60)<3)return 'time_nexus';if(Math.abs(x)<=15&&Math.abs(z)<=15&&Math.abs(y-78)<=15)return 'tesseract_hypercube';return null;};
 const nearestStructure=(x,z,type)=>{const opts=type==='time_nexus'?[{x:0,y:60,z:0,type:'time_nexus'}]:type==='tesseract_hypercube'?[{x:0,y:78,z:0,type:'tesseract_hypercube'}]:gates.map(g=>({...g,type:'time_gate'}));opts.sort((a,b)=>((a.x-x)**2+(a.z-z)**2)-((b.x-x)**2+(b.z-z)**2));const p=opts[0];return p?{type:p.type,x:p.x,y:p.y,z:p.z,phase:p.phase}:null;};
 return {genChunk,heightAt:(x,z)=>Math.hypot(x,z)<19?60:42,biomeAt:()=>phase,mountainAt:()=>0,BIOME_NAMES:names,structureAt,nearestStructure,tesseractGates:gates,phase};
}

/* Original Nether generator: self-contained, deterministic worker code. */
function makeNetherGen(seed,B,version=2){
 const N=makeNoise(seed^0x672ab),SEA=30;
 const heightAt=(x,z)=>version>=3?Math.floor(35+N.fbm2(x/120,z/120,3)*17+N.n2(x/50+70,z/50-20)*3):Math.floor(39+N.fbm2(x/90,z/90,3)*13);
 function genChunk(cx,cz){
  const d=version>=4?new Uint16Array(16*16*128):new Uint8Array(16*16*128),R=mulberry32(seed^Math.imul(cx,73856093)^Math.imul(cz,19349663)),I=(x,y,z)=>x+(z<<4)+(y<<8);
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const wx=cx*16+x,wz=cz*16+z,h=heightAt(wx,wz);
   for(let y=0;y<128;y++){
    let id=0;if(y<2||y>125)id=B.bedrock;else if(y<=h||y>(version>=3?87+N.n2(wx/95,wz/95)*14:99+N.n2(wx/60,wz/60)*12))id=B.netherrack;
    if(version>=3&&y>h&&y<99&&N.n2(wx/65+20,wz/65-40)>.58&&N.n3(wx/50,y/65,wz/50)>.2)id=B.netherrack;
    if(id===B.netherrack&&y>h-3&&y<=h&&N.n2(wx/45,wz/45)>.25)id=B.soul_sand;
    if(y>5&&y<h-4&&N.n3(wx/26,y/19,wz/26)>.37)id=0;
    if(!id&&y<=SEA)id=B.lava;d[I(x,y,z)]=id;
   }
   if(d[I(x,h,z)]===B.soul_sand&&(version<3||h>SEA)&&R()<.06)d[I(x,h+1,z)]=B.nether_wart_block||0;
   if(version>=3&&h>SEA+1&&N.n2(wx/23+50,wz/23-90)>.68&&R()<.035)d[I(x,h+1,z)]=B.glowstone;
  }
  for(let n=0;n<16;n++){let x=(R()*16)|0,y=8+((R()*105)|0),z=(R()*16)|0;for(let k=0;k<8;k++){if(x>=0&&x<16&&z>=0&&z<16&&y>1&&y<126&&d[I(x,y,z)]===B.netherrack)d[I(x,y,z)]=B.nether_quartz_ore;x+=R()<.5?1:-1;y+=R()<.5?1:-1;}}
  for(let n=0;n<8;n++){const x=2+((R()*12)|0),z=2+((R()*12)|0);for(let y=123;y>60;y--)if(d[I(x,y,z)]===0&&d[I(x,y+1,z)]===B.netherrack){for(let dy=0;dy<3;dy++)d[I(x,y-dy,z)]=B.glowstone;break;}}
  if(version>=4){
   // Blackstone pockets with gilded veins, basalt columns and magma along the lava sea.
   for(let n=0;n<3;n++){const cx=R()*16,cy=10+R()*80,cz=R()*16,r=3+R()*3;
    for(let y=Math.max(2,Math.floor(cy-r));y<=Math.min(124,cy+r);y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++)if((x+.5-cx)**2+(y+.5-cy)**2+(z+.5-cz)**2<r*r){const i=I(x,y,z);if(d[i]===B.netherrack)d[i]=R()<.05?B.gilded_blackstone:B.blackstone;}}
   if(R()<.35){const x=2+((R()*12)|0),z=2+((R()*12)|0);for(let y=SEA+1;y<110;y++)if(d[I(x,y,z)]===0&&d[I(x,y-1,z)]===B.netherrack){const t=3+((R()*6)|0);for(let k=0;k<t&&d[I(x,y+k,z)]===0;k++)d[I(x,y+k,z)]=B.basalt;break;}}
   for(let z=0;z<16;z++)for(let x=0;x<16;x++)for(let y=SEA-1;y<=SEA+2;y++){const i=I(x,y,z);if(d[i]===B.netherrack&&(d[i-256]===B.lava||d[i-1]===B.lava||d[i+1]===B.lava)&&R()<.35)d[i]=B.magma_block;}
  }
  return d;
 }
 return {genChunk,heightAt,biomeAt:()=>0,mountainAt:()=>0,BIOME_NAMES:['Ember Barrens']};
}

/* Generator 10 Nether: five biomes (Nether Wastes, Crimson Forest, Warped Forest, Soul Sand
   Valley, Basalt Deltas) carved from 3D noise caverns sampled on a 4x4x4 grid, a lava sea at
   y 31, huge fungi, basalt pillars, fossils, ores, Nether Fortresses and Bastion Remnants.
   Anything that crosses a chunk edge (fungi, structures) is planned from world coordinates,
   so every chunk agrees on it whatever order chunks are generated in. */
function makeNether10(seed,B,version=10){
 const N=makeNoise(seed^0x6e7210),NB=makeNoise(seed^0x51ed27),ND=makeNoise(seed^0x2545f4),LAVA=31,CH=128,REG=256;
 const BIOME_NAMES=['Nether Wastes','Crimson Forest','Warped Forest','Soul Sand Valley','Basalt Deltas'];
 const CEN=[[0,0],[.27,.05],[-.27,.05],[.03,.27],[-.02,-.27]];
 // per biome: floor base, floor amplitude, ceiling base, roughness, openness
 const PAR=[[30,12,94,1.1,.14],[34,7,98,.8,.27],[34,7,98,.8,.27],[32,6,100,.75,.3],[30,12,92,1.4,.06]];
 const hash=(x,z,s)=>{let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1)^Math.imul(s|0,0x9e3779b1)^seed;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296;};
 const climate=(x,z)=>[NB.fbm2(x/330,z/330,2)+NB.n2(x/26,z/26)*.025,NB.fbm2(x/330+417,z/330-251,2)+NB.n2(x/26+90,z/26)*.025];
 function biomeAt(x,z){const [a,b]=climate(x,z);let best=0,bd=1e9;for(let i=0;i<5;i++){const d=(a-CEN[i][0])**2+(b-CEN[i][1])**2-(i===0?.07:0);if(d<bd){bd=d;best=i;}}return best;}
 function params(x,z){const [a,b]=climate(x,z),o=[0,0,0,0,0];let ws=0;
  for(let i=0;i<5;i++){const w=Math.exp(-((a-CEN[i][0])**2+(b-CEN[i][1])**2-(i===0?.07:0))/.006);ws+=w;for(let k=0;k<5;k++)o[k]+=PAR[i][k]*w;}
  for(let k=0;k<5;k++)o[k]/=ws;return o;}
 // density at a grid corner (world x,z multiples of 4, y multiple of 4); > 0 is solid
 function corner(x,y,z,p){
  const fl=p[0]+N.n2(x/72,z/72)*p[1]+N.n2(x/23+50,z/23)*p[1]*.25,ce=p[2]+N.n2(x/61+30,z/61-80)*7;
  let v=(N.n3(x/86,y/46,z/86)*.65+ND.n3(x/31,y/19,z/31)*.35)*p[3]-p[4];
  if(y<fl)v+=(fl-y)/13;if(y>ce)v+=(y-ce)/12;if(y<6)v+=(6-y)*.5;if(y>CH-10)v+=(y-CH+10)*.5;return v;
 }
 const GY=33;   // corners at y = 0,4,...,128
 const cornerCache=new Map();
 function cornerCol(gx,gz){const key=gx+','+gz;let c=cornerCache.get(key);if(c)return c;if(cornerCache.size>8192)cornerCache.clear();c=cornerColRaw(gx,gz);cornerCache.set(key,c);return c;}
 function cornerColRaw(gx,gz){const x=gx*4,z=gz*4,p=params(x,z),c=new Float32Array(GY);for(let j=0;j<GY;j++)c[j]=corner(x,j*4,z,p);return c;}
 const tri=(a,b,c,d,fx,fz)=>{const t0=a+(b-a)*fx,t1=c+(d-c)*fx;return t0+(t1-t0)*fz;};
 // density of one world column, interpolated exactly as genChunk does
 const colCache=new Map();
 function columnSolid(wx,wz){
  const key=wx+','+wz;let s=colCache.get(key);if(s)return s;if(colCache.size>4096)colCache.clear();
  const gx=Math.floor(wx/4),gz=Math.floor(wz/4),fx=(wx-gx*4)/4,fz=(wz-gz*4)/4,c00=cornerCol(gx,gz),c10=cornerCol(gx+1,gz),c01=cornerCol(gx,gz+1),c11=cornerCol(gx+1,gz+1);
  s=new Uint8Array(CH);
  for(let y=0;y<CH;y++){const j=y>>2,fy=(y&3)/4,lo=tri(c00[j],c10[j],c01[j],c11[j],fx,fz),hi=tri(c00[j+1],c10[j+1],c01[j+1],c11[j+1],fx,fz);s[y]=lo+(hi-lo)*fy>0?1:0;}
  colCache.set(key,s);return s;
 }
 function floorIn(s,lo,hi,clear){for(let y=Math.max(lo,2);y<hi;y++){if(!s[y-1]||s[y])continue;let ok=true;for(let k=1;k<clear;k++)if(s[y+k]){ok=false;break;}if(ok)return y;}return -1;}

 /* ---------------- structures ---------------- */
 const plans=new Map();
 function planRegion(rx,rz){
  const key=rx+','+rz;if(plans.has(key))return plans.get(key);
  const R=mulberry32((seed^Math.imul(rx,0x1f1f1f1f)^Math.imul(rz,0x2e3a5c7b)^0xf047)>>>0),x=rx*REG+56+Math.floor(R()*144),z=rz*REG+56+Math.floor(R()*144);
  const b=biomeAt(x,z),roll=R();let p;
  if(version>=16&&b!==4&&roll<.20){
   const s=columnSolid(x,z);let y=floorIn(s,LAVA+1,80,4);if(y<0)y=LAVA+4;y=Math.max(LAVA+3,Math.min(72,y));
   p={type:'bastion',x,z,y,H:11};p.box=[x-12,y-2,z-12,x+12,y+19,z+12];
  }else if(version>=16&&b!==4&&roll<.28){
   const s=columnSolid(x,z);let y=floorIn(s,LAVA+2,82,4);if(y<0)y=LAVA+5;y=Math.max(LAVA+3,Math.min(78,y));
   p={type:'nether_hut',x,z,y,H:7};p.box=[x-9,y-2,z-8,x+9,y+11,z+8];
  }else if(version>=16&&roll>=.28&&roll<.43){
   const s=columnSolid(x,z);let y=floorIn(s,LAVA+1,88,4);if(y<0)y=LAVA+5;y=Math.max(LAVA+3,Math.min(80,y));
   p={type:'nether_watchtower',x,z,y,H:8};p.box=[x-9,y-2,z-9,x+9,y+32,z+9];
  }else if(version>=16&&roll>=.43&&roll<.59){
   const s=columnSolid(x,z);let y=floorIn(s,LAVA+1,84,5);if(y<0)y=LAVA+5;y=Math.max(LAVA+3,Math.min(78,y));
   p={type:'soul_forge',x,z,y,H:15};p.box=[x-17,y-2,z-17,x+17,y+21,z+17];
  }else if(version>=16&&roll>=.59&&roll<.75){
   const s=columnSolid(x,z);let y=floorIn(s,LAVA+1,84,5);if(y<0)y=LAVA+5;y=Math.max(LAVA+3,Math.min(78,y));
   p={type:'piglin_prison',x,z,y,H:14};p.box=[x-16,y-2,z-16,x+16,y+16,z+16];
  }else if(version<16&&b!==4&&roll<.5){
   const s=columnSolid(x,z);let y=floorIn(s,LAVA+1,80,4);if(y<0)y=LAVA+4;y=Math.max(LAVA+3,Math.min(72,y));
   p={type:'bastion',x,z,y,H:11};p.box=[x-12,y-2,z-12,x+12,y+19,z+12];
  }else if(version>=15&&version<16&&b!==4&&roll<.64){
   const s=columnSolid(x,z);let y=floorIn(s,LAVA+2,82,4);if(y<0)y=LAVA+5;y=Math.max(LAVA+3,Math.min(78,y));
   p={type:'nether_hut',x,z,y,H:7};p.box=[x-9,y-2,z-8,x+9,y+11,z+8];
  }else{
   const y0=46+Math.floor(R()*16),S=22,nodes=new Map(),edges=[],k=(i,j)=>i+','+j;
   nodes.set(k(0,0),{i:0,j:0,type:'cross'});
   const want=7+Math.floor(R()*6),D=[[1,0],[-1,0],[0,1],[0,-1]];
   for(let it=0;it<300&&nodes.size<want;it++){const list=[...nodes.values()],n=list[Math.floor(R()*list.length)],d=D[Math.floor(R()*4)],i=n.i+d[0],j=n.j+d[1];
    if(Math.abs(i)>3||Math.abs(j)>3)continue;const has=nodes.get(k(i,j));
    if(!has){nodes.set(k(i,j),{i,j,type:'cross'});edges.push({a:n,b:nodes.get(k(i,j)),corridor:R()<.45,chest:R()<.5});}
    else if(R()<.15&&!edges.some(e=>e.a===n&&e.b===has||e.a===has&&e.b===n))edges.push({a:n,b:has,corridor:R()<.45,chest:R()<.5});}
   const rest=[...nodes.values()].slice(1);for(const t of ['blaze','blaze','wart']){if(!rest.length)break;rest.splice(Math.floor(R()*rest.length),1)[0].type=t;}
   for(const n of nodes.values()){n.x=x+n.i*S;n.z=z+n.j*S;n.chest=R()<.3;n.open=[0,0,0,0];}
   for(const e of edges){const dx=e.b.i-e.a.i,dz=e.b.j-e.a.j;e.a.open[dx>0?0:dx<0?1:dz>0?2:3]=1;e.b.open[dx>0?1:dx<0?0:dz>0?3:2]=1;}
   let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const n of nodes.values()){x0=Math.min(x0,n.x-5);z0=Math.min(z0,n.z-5);x1=Math.max(x1,n.x+5);z1=Math.max(z1,n.z+5);}
   p={type:'fortress',x,z,y:y0,nodes:[...nodes.values()],edges,box:[x0,y0-1,z0,x1,y0+7,z1]};
  }
  plans.set(key,p);return p;
 }
 function structuresNear(x0,z0,x1,z1){const out=[];for(let rz=Math.floor(z0/REG)-1;rz<=Math.floor(z1/REG)+1;rz++)for(let rx=Math.floor(x0/REG)-1;rx<=Math.floor(x1/REG)+1;rx++){const p=planRegion(rx,rz);if(p.box[0]<=x1&&p.box[3]>=x0&&p.box[2]<=z1&&p.box[5]>=z0)out.push(p);}return out;}
 function structureAt(x,y,z){
  for(const p of structuresNear(x,z,x,z)){const b=p.box;if(x<b[0]||x>b[3]||z<b[2]||z>b[5]||y<b[1]-4||y>b[4])continue;
   if(p.type==='bastion'||p.type==='nether_hut'||p.type==='nether_watchtower'||p.type==='soul_forge'||p.type==='piglin_prison')return p.type;
   for(const n of p.nodes)if(Math.abs(x-n.x)<=5&&Math.abs(z-n.z)<=5)return 'fortress';
   for(const e of p.edges){const xa=Math.min(e.a.x,e.b.x),xb=Math.max(e.a.x,e.b.x),za=Math.min(e.a.z,e.b.z),zb=Math.max(e.a.z,e.b.z);if(x>=xa-3&&x<=xb+3&&z>=za-3&&z<=zb+3)return 'fortress';}}
  return null;
 }
 function nearestStructure(x,z,type){let best=null,bd=1e18;const rx=Math.floor(x/REG),rz=Math.floor(z/REG);
  for(let r=0;r<=6;r++){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const p=planRegion(rx+dx,rz+dz);if(type&&p.type!==type)continue;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;best=p;}}if(best&&r>=2)break;}
  return best&&{type:best.type,x:best.x,y:best.y,z:best.z};}

 function drawStructures(d,ox,oz,I){
  const inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16;
  const set=(x,y,z,id)=>{if(y>0&&y<CH-1&&inC(x,z))d[I(x-ox,y,z-oz)]=id;};
  const get=(x,y,z)=>inC(x,z)&&y>=0&&y<CH?d[I(x-ox,y,z-oz)]:-1;
  const pillar=(x,y,z,id)=>{if(!inC(x,z))return;for(let k=0;k<60&&y>1;k++,y--){const v=get(x,y,z);if(v!==0&&v!==B.lava&&k>0)break;set(x,y,z,id);}};
  for(const p of structuresNear(ox,oz,ox+15,oz+15)){
   if(p.type==='nether_hut'){
    const bx=p.x,bz=p.z,by=p.y,NB=B.nether_bricks,BS=B.blackstone,BA=B.basalt,F=B.nether_brick_fence;
    for(let dz=-7;dz<=7;dz++)for(let dx=-8;dx<=8;dx++){const x=bx+dx,z=bz+dz;if(!inC(x,z))continue;
     for(let yy=by-1,k=0;k<36&&yy>1;k++,yy--){const v=get(x,yy,z);if(v!==0&&v!==B.lava&&k>2)break;set(x,yy,z,k<2?BS:BA);}
     set(x,by,z,BS);for(let y=by+1;y<=by+6;y++){const edge=Math.abs(dx)===8||Math.abs(dz)===7;let id=edge?NB:0;if(edge&&y===by+4&&Math.abs(dx)<7&&Math.abs(dz)<6)id=F;if(dx===0&&dz===7&&y<=by+3)id=0;set(x,y,z,id);}
     if(by+7<CH)set(x,by+7,z,(Math.abs(dx)===8||Math.abs(dz)===7)?BS:NB);
    }
    for(const [dx,dz] of [[-7,-6],[7,-6],[-7,6],[7,6]])for(let y=by+1;y<=by+9;y++)set(bx+dx,y,bz+dz,BA);
    set(bx,by+1,bz,B.soul_torch);set(bx-3,by+1,bz-2,B.chest+1);set(bx+3,by+1,bz-2,B.chest+1);set(bx,by+1,bz+3,B.magma_block);set(bx,by+2,bz+3,B.lava);continue;
   }
   if(p.type==='nether_watchtower'||p.type==='soul_forge'||p.type==='piglin_prison'){
    const bx=p.x,bz=p.z,by=p.y,NB=B.nether_bricks,BS=B.blackstone,BA=B.basalt,F=B.nether_brick_fence,SO=B.soul_torch;
    if(p.type==='nether_watchtower'){
     // A 30-block lookout with a beacon cage and balconies on three levels.
     for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++)if(inC(bx+dx,bz+dz)){
      set(bx+dx,by,bz+dz,BS);
      const edge=Math.abs(dx)===6||Math.abs(dz)===6,corner=Math.abs(dx)===6&&Math.abs(dz)===6;
      for(let y=by+1;y<=by+29;y++){
       let id=0;if(corner)id=BA;else if(edge)id=(y%7===0?NB:BS);
       if(edge&&Math.abs(dx)+Math.abs(dz)===6&&y%6>=2&&y%6<=4)id=F;
       set(bx+dx,y,bz+dz,id);
      }
      if(Math.abs(dx)===7||Math.abs(dz)===7)for(let y of [by+8,by+16,by+24])set(bx+dx,y,bz+dz,F);
     }
     for(const y of [by+8,by+16,by+24])for(let dx=-8;dx<=8;dx++)for(let dz=-8;dz<=8;dz++)if(Math.abs(dx)===8||Math.abs(dz)===8)set(bx+dx,y,bz+dz,NB);
     for(let y=by+1;y<=by+29;y++)set(bx,y,bz, y%3===0?SO:NB);
     for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)set(bx+dx,by+30,bz+dz,(Math.abs(dx)===2||Math.abs(dz)===2)?F:B.glowstone);
     set(bx,by+1,bz,B.chest+1);
    }else if(p.type==='soul_forge'){
     // Broad forge hall, double smokestacks, lava crucible and a soul-lit roofline.
     for(let dz=-15;dz<=15;dz++)for(let dx=-15;dx<=15;dx++){
      if(!inC(bx+dx,bz+dz))continue;const m=Math.max(Math.abs(dx),Math.abs(dz));
      set(bx+dx,by,bz+dz,m===15?BA:BS);
      for(let y=by+1;y<=by+12;y++)set(bx+dx,y,bz+dz,m===12?NB:0);
      if(m===12)for(let y=by+1;y<=by+12;y++)if((dx+dz)%5===0)set(bx+dx,y,bz+dz,F);
      if(m===12&&((dx+dz)%4===0))set(bx+dx,by+13,bz+dz,NB);
     }
     for(let dx=-5;dx<=5;dx++)for(let dz=-5;dz<=5;dz++){
      const m=Math.max(Math.abs(dx),Math.abs(dz));set(bx+dx,by+1,bz+dz,m===5?NB:BS);
      if(m===5)for(let y=by+2;y<=by+10;y++)set(bx+dx,y,bz+dz,NB);
     }
     for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)set(bx+dx,by+2,bz+dz,dx===0&&dz===0?B.lava:B.magma_block);
     for(const [dx,dz] of [[-9,-9],[9,-9],[-9,9],[9,9]]){
      for(let y=by+1;y<=by+23;y++)set(bx+dx,y,bz+dz,BA);
      for(let y=by+19;y<=by+23;y++)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(Math.abs(a)===2||Math.abs(b)===2)set(bx+dx+a,y,bz+dz+b,NB);
      set(bx+dx,by+24,bz+dz,SO);
     }
     set(bx,by+3,bz+7,B.chest+2);set(bx,by+3,bz-7,B.chest+1);set(bx,by+2,bz,B.spawner);
    }else{
     // Walled detention yard: four corner towers, barred cells and a central guard post.
     for(let dz=-15;dz<=15;dz++)for(let dx=-15;dx<=15;dx++){
      if(!inC(bx+dx,bz+dz))continue;const edge=Math.abs(dx)===15||Math.abs(dz)===15;
      set(bx+dx,by,bz+dz,BS);
      if(edge)for(let y=by+1;y<=by+8;y++)set(bx+dx,y,bz+dz,(y===by+1||y===by+8)?NB:F);
     }
     for(const [tx,tz] of [[-12,-12],[12,-12],[-12,12],[12,12]]){
      for(let y=by+1;y<=by+15;y++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)set(bx+tx+dx,y,bz+tz+dz,(Math.abs(dx)===2||Math.abs(dz)===2)?(y%4===0?NB:BA):0);
      for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)if(Math.abs(dx)===3||Math.abs(dz)===3)set(bx+tx+dx,by+16,bz+tz+dz,F);
      set(bx+tx,by+15,bz+tz,SO);
     }
     for(let cell=-1;cell<=1;cell++){
      const cx=bx+cell*8,cz=bz-2;
      for(let dx=-3;dx<=3;dx++)for(let dz=-4;dz<=4;dz++){
       const edge=Math.abs(dx)===3||Math.abs(dz)===4;
       for(let y=by+1;y<=by+6;y++)set(cx+dx,y,cz+dz,edge?(y===by+1||y===by+6?NB:F):0);
      }
      set(cx,by+1,cz+3,B.chest+1);
     }
     for(let dx=-4;dx<=4;dx++)for(let dz=-3;dz<=3;dz++)for(let y=by+1;y<=by+7;y++)set(bx+dx,y,bz+dz,(Math.abs(dx)===4||Math.abs(dz)===3||y===by+7)?NB:0);
     set(bx,by+1,bz,SO);set(bx,by+1,bz+2,B.spawner);
    }
    continue;
   }
   if(p.type==='fortress'){
    const y0=p.y,NB=B.nether_bricks,F=B.nether_brick_fence;
    for(const n of p.nodes){if(n.x+5<ox||n.x-5>ox+15||n.z+5<oz||n.z-5>oz+15)continue;
     const tall=n.type==='blaze'?2:0;
     for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const x=n.x+dx,z=n.z+dz;if(!inC(x,z))continue;
      const edge=Math.abs(dx)===4||Math.abs(dz)===4;set(x,y0,z,NB);set(x,y0+6+tall,z,NB);
      if((Math.abs(dx)===4&&Math.abs(dz)===4)||(dx===0&&dz===0)||(Math.abs(dx)===4&&dz===0)||(Math.abs(dz)===4&&dx===0))pillar(x,y0-1,z,NB);
      for(let y=y0+1;y<=y0+5+tall;y++){
       if(!edge){set(x,y,z,0);continue;}
       const side=dx===4?0:dx===-4?1:dz===4?2:3,lat=side<2?dz:dx,cornerPost=Math.abs(dx)===4&&Math.abs(dz)===4;
       if(!cornerPost&&n.open[side]&&Math.abs(lat)<=1&&y<=y0+3)set(x,y,z,0);
       else if(!cornerPost&&Math.abs(lat)===2&&(y===y0+2||y===y0+3))set(x,y,z,F);
       else set(x,y,z,NB);}}
     if(n.type==='blaze'){set(n.x,y0+1,n.z,B.spawner);for(const [a,b] of [[-2,-2],[2,-2],[-2,2],[2,2]])for(let y=y0+1;y<=y0+2;y++)set(n.x+a,y,n.z+b,F);}
     else if(n.type==='wart'){for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){if(Math.abs(dz)<2)continue;set(n.x+dx,y0,n.z+dz,B.soul_sand);if(hash(n.x+dx,n.z+dz,7)<.85)set(n.x+dx,y0+1,n.z+dz,B.nether_wart_block);}
      set(n.x+3,y0+1,n.z,B.chest+1);}
     else if(n.chest)set(n.x+3,y0+1,n.z+3,B.chest+((hash(n.x,n.z,3)*4)|0));
    }
    for(const e of p.edges){
     const alongX=e.a.z===e.b.z,a0=alongX?Math.min(e.a.x,e.b.x)+5:Math.min(e.a.z,e.b.z)+5,a1=alongX?Math.max(e.a.x,e.b.x)-5:Math.max(e.a.z,e.b.z)-5,c=alongX?e.a.z:e.a.x;
     for(let a=a0;a<=a1;a++)for(let l=-2;l<=2;l++){const x=alongX?a:c+l,z=alongX?c+l:a;if(!inC(x,z))continue;
      set(x,y0,z,NB);const rail=Math.abs(l)===2,step=(a-a0)%7===3;
      if(rail&&step)pillar(x,y0-1,z,NB);if(step&&!rail){set(x,y0-1,z,NB);}
      if(e.corridor){set(x,y0+5,z,NB);for(let y=y0+1;y<=y0+4;y++)set(x,y,z,rail?((y===y0+2||y===y0+3)&&(a-a0)%4===1?F:NB):0);}
      else for(let y=y0+1;y<=y0+4;y++)set(x,y,z,rail&&y===y0+1?F:0);}
     if(e.chest&&e.corridor){const m=(a0+a1)>>1;set(alongX?m:c+1,y0+1,alongX?c+1:m,B.chest+(alongX?1:3));}
    }
   }else{
    const {x:bx,z:bz,y:by,H}=p;if(bx+H<ox||bx-H>ox+15||bz+H<oz||bz-H>oz+15)continue;
    const wallMat=(x,y,z)=>{const r=hash(x*7+y,z*13-y,11);return r<.55?B.polished_blackstone_bricks:r<.75?B.cracked_polished_blackstone_bricks:r<.9?B.blackstone:r<.96?B.polished_blackstone:B.gilded_blackstone;};
    for(let dz=-H;dz<=H;dz++)for(let dx=-H;dx<=H;dx++){const x=bx+dx,z=bz+dz;if(!inC(x,z))continue;
     const m=Math.max(Math.abs(dx),Math.abs(dz)),tower=Math.abs(dx)>=H-2&&Math.abs(dz)>=H-2;
     for(let y=by-1,k=0;k<40&&y>1;k++,y--){const v=get(x,y,z);if(v!==0&&v!==B.lava&&k>2)break;set(x,y,z,hash(x,z+y,5)<.8?B.blackstone:B.basalt);}
     set(x,by,z,hash(x,z,9)<.04?B.gilded_blackstone:B.polished_blackstone_bricks);
     for(let y=by+1;y<=by+18;y++){let id=0;
      if(tower){id=y<=by+16?(Math.abs(dx)===H-1&&Math.abs(dz)===H-1?B.basalt:wallMat(x,y,z)):y===by+17&&(dx+dz)%2===0?B.polished_blackstone:0;
       if(y<=by+16&&Math.abs(dx)===H-1&&Math.abs(dz)===H-1)id=B.basalt;}
      else if(m===H)id=y<=by+14?wallMat(x,y,z):y===by+15&&(dx+dz)%2===0?B.polished_blackstone:0;
      else if((y===by+5||y===by+10)&&m>2)id=B.polished_blackstone;
      else if((y===by+6||y===by+11)&&m===3)id=B.blackstone_slab;
      if(m===H&&!tower&&Math.min(Math.abs(dx),Math.abs(dz))<=1&&y<=by+3)id=0;   // gates
      set(x,y,z,id);}
    }
    // ramps: ground -> floor 2 along the west wall, floor 2 -> floor 3 along the east wall
    for(let s=0;s<5;s++)for(const w of [1,2]){const x1=bx-H+w+2,z1=bz-H+3+s,x2=bx+H-w-2,z2=bz+H-3-s;
     set(x1,by+1+s,z1,B.polished_blackstone);for(let y=by+2+s;y<=by+4+s;y++)if(y!==by+5||s<4)set(x1,y,z1,0);
     set(x2,by+6+s,z2,B.polished_blackstone);for(let y=by+7+s;y<=by+9+s;y++)if(y!==by+10||s<4)set(x2,y,z2,0);}
    // treasure: gold dais under the main chest, lava wells either side, more chests upstairs
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)set(bx+dx,by,bz+dz,dx||dz?B.gold_block:B.gilded_blackstone);
    set(bx,by+1,bz,B.chest+2);for(const sx of [-6,6]){set(bx+sx,by,bz,B.lava);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])set(bx+sx+a,by,bz+b,B.magma_block);}
    set(bx+H-3,by+6,bz-H+3,B.chest+1);set(bx-H+3,by+11,bz+H-3,B.chest+3);set(bx-4,by+11,bz-4,B.gold_block);set(bx+4,by+6,bz+4,B.gold_block);
    for(const [a,b,y] of [[H-2,3,by+1],[-H+2,-3,by+1],[3,H-2,by+6],[-3,-H+2,by+11]])set(bx+a,y,bz+b,B.soul_torch);
   }
  }
 }

 /* ---------------- terrain ---------------- */
 function genChunk(cx,cz){
  const d=new Uint16Array(16*16*CH),I=(x,y,z)=>x+(z<<4)+(y<<8),ox=cx*16,oz=cz*16,gx0=cx*4,gz0=cz*4;
  const R=mulberry32((seed^Math.imul(cx,73856093)^Math.imul(cz,19349663)^0x10a7)>>>0);
  const G=[];for(let k=0;k<=4;k++)for(let i=0;i<=4;i++)G[k*5+i]=cornerCol(gx0+i,gz0+k);
  const NR=B.netherrack,biome=new Uint8Array(256);
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const i=x>>2,k=z>>2,fx=(x&3)/4,fz=(z&3)/4,c00=G[k*5+i],c10=G[k*5+i+1],c01=G[(k+1)*5+i],c11=G[(k+1)*5+i+1],wx=ox+x,wz=oz+z;
   biome[x+(z<<4)]=biomeAt(wx,wz);
   for(let y=0;y<CH;y++){const j=y>>2,fy=(y&3)/4,lo=tri(c00[j],c10[j],c01[j],c11[j],fx,fz),hi=tri(c00[j+1],c10[j+1],c01[j+1],c11[j+1],fx,fz);
    let id=lo+(hi-lo)*fy>0?NR:y<=LAVA?B.lava:0;
    if(y===0||y===CH-1||y<4&&hash(wx,wz,y)<(4-y)/5||y>CH-5&&hash(wx,wz,y)<(y-CH+5)/5)id=B.bedrock;
    d[I(x,y,z)]=id;}
  }
  // surface materials
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const b=biome[x+(z<<4)],wx=ox+x,wz=oz+z,soul=ND.n2(wx/9,wz/9)>0,patch=ND.n2(wx/40+9,wz/40)>.42,shore=ND.n2(wx/14,wz/14)>.3;
   let depth=99,ceil=99;
   for(let y=CH-2;y>0;y--){const i=I(x,y,z),id=d[i];if(id!==NR){depth=99;continue;}
    const up=d[i+256];depth=up===0||up===B.lava?0:depth+1;
    if(b===1||b===2){if(depth===0&&up===0)d[i]=b===1?B.crimson_nylium:B.warped_nylium;}
    else if(b===3){if(depth<4)d[i]=soul?B.soul_soil:B.soul_sand;}
    else if(b===4){if(depth<3)d[i]=ND.n3(wx/7,y/7,wz/7)>0?B.basalt:B.blackstone;}
    else if(depth<3){if(y>=LAVA-3&&y<=LAVA+3&&shore)d[i]=B.gravel;else if(patch)d[i]=B.soul_sand;}
   }
   if(b===4)for(let y=1;y<CH-2;y++){const i=I(x,y,z);if(d[i]===NR&&d[i-256]===0)ceil=0;if(d[i]===NR&&ceil<3){d[i]=B.blackstone;ceil++;}else if(d[i]!==NR)ceil=99;}
  }
  // ores (generator 4 Nether ores plus gold and ancient debris)
  const vein=(id,count,len,ylo,yhi)=>{for(let n=0;n<count;n++){let x=(R()*16)|0,y=ylo+((R()*(yhi-ylo))|0),z=(R()*16)|0;for(let k=0;k<len;k++){if(x>=0&&x<16&&z>=0&&z<16&&y>1&&y<CH-2){const i=I(x,y,z);if(d[i]===NR||d[i]===B.blackstone&&id===B.nether_gold_ore)d[i]=id;}const r=(R()*6)|0;if(r===0)x++;else if(r===1)x--;else if(r===2)y++;else if(r===3)y--;else if(r===4)z++;else z--;}}};
  vein(B.nether_quartz_ore,14,10,10,118);vein(B.nether_gold_ore,biome[136]===4?16:9,6,10,118);
  for(let n=0;n<2;n++){if(n&&R()<.5)continue;const x=1+((R()*14)|0),z=1+((R()*14)|0),y=n?8+((R()*110)|0):8+((R()*16)|0),i=I(x,y,z);
   if(d[i]===NR&&[1,-1,16,-16,256,-256].every(o=>d[i+o]!==0&&d[i+o]!==B.lava))d[i]=B.ancient_debris;}
  for(let z=0;z<16;z++)for(let x=0;x<16;x++)for(let y=LAVA-4;y<=LAVA+3;y++){const i=I(x,y,z);if((d[i]===NR||d[i]===B.blackstone||d[i]===B.basalt)&&(d[i+256]===B.lava||x&&d[i-1]===B.lava||x<15&&d[i+1]===B.lava)&&R()<.3)d[i]=B.magma_block;}
  // glowstone clusters hanging from ceilings (not in valleys or deltas)
  for(let n=0;n<5;n++){const x=2+((R()*12)|0),z=2+((R()*12)|0),b=biome[x+(z<<4)];if(b===3||b===4)continue;
   for(let y=120;y>LAVA+8;y--)if(d[I(x,y,z)]===0&&d[I(x,y+1,z)]!==0&&d[I(x,y+1,z)]!==B.bedrock){let px=x,py=y,pz=z;for(let k=0;k<22;k++){if(px>=0&&px<16&&pz>=0&&pz<16&&py>LAVA&&d[I(px,py,pz)]===0)d[I(px,py,pz)]=B.glowstone;const r=(R()*5)|0;if(r===0)px++;else if(r===1)px--;else if(r===2)pz++;else if(r===3)pz--;else py--;if(R()<.3)py++;}break;}}
  // floor and ceiling decoration
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){const b=biome[x+(z<<4)];
   for(let y=LAVA+1;y<CH-3;y++){const i=I(x,y,z);if(d[i]!==0)continue;const below=d[i-256],above=d[i+256];
    if(below===B.crimson_nylium){const r=R();if(r<.1)d[i]=B.crimson_roots;else if(r<.13)d[i]=B.crimson_fungus;else if(r<.133)d[i]=B.warped_fungus;}
    else if(below===B.warped_nylium){const r=R();if(r<.1)d[i]=B.warped_roots;else if(r<.17)d[i]=B.nether_sprouts;else if(r<.2)d[i]=B.warped_fungus;else if(r<.203)d[i]=B.crimson_fungus;
     else if(r<.215){const len=1+((R()*9)|0);for(let k=0;k<len&&d[i+k*256]===0&&y+k<CH-3;k++)d[i+k*256]=B.twisting_vines;}}
    else if(b===4&&(below===B.basalt||below===B.blackstone)&&R()<.03)d[i-256]=B.magma_block;
    if(above!==0&&above!==B.bedrock&&above!==B.glowstone&&b===1&&R()<.07){const len=1+((R()*8)|0);for(let k=0;k<len&&d[i-k*256]===0&&y-k>LAVA+1;k++)d[i-k*256]=B.weeping_vines;}
   }
  }
  // basalt pillars (valleys reach the ceiling), delta lava pools, valley fossils
  const pillars=biome[136]===4?4+((R()*2)|0):biome[136]===3?1+((R()*2)|0):0;
  for(let n=0;n<pillars;n++){const x=(R()*16)|0,z=(R()*16)|0,b=biome[x+(z<<4)];if(b<3)continue;
   for(let y=LAVA+1;y<100;y++)if(d[I(x,y,z)]===0&&d[I(x,y-1,z)]!==0&&d[I(x,y-1,z)]!==B.lava){const h=b===3?60:3+((R()*12)|0);for(let k=0;k<h&&d[I(x,y+k,z)]===0;k++)d[I(x,y+k,z)]=B.basalt;break;}}
  for(let z=1;z<15;z++)for(let x=1;x<15;x++){if(biome[x+(z<<4)]!==4||ND.n2((ox+x)/5,(oz+z)/5)<.5)continue;
   for(let y=LAVA+2;y<90;y++){const i=I(x,y,z);if(d[i]!==0)continue;const f=d[i-256];if(f===B.basalt||f===B.blackstone||f===B.magma_block){if([1,-1,16,-16].every(o=>{const v=d[i-256+o];return v!==0&&v!==B.lava&&BLOCKS_SOLIDISH(v);})&&d[i-512]!==0)d[i-256]=B.lava;}break;}}
  if(biome[136]===3&&R()<.12){const len=6+((R()*5)|0),x0=2+((R()*(13-len))|0),z0=5+((R()*6)|0);let fy=-1;
   for(let y=LAVA+1;y<90;y++)if(d[I(x0,y,z0)]===0&&d[I(x0,y-1,z0)]!==0){fy=y;break;}
   if(fy>0){const sy=fy+2+((R()*2)|0);for(let x=x0;x<x0+len;x++){d[I(x,sy,z0)]=B.bone_block;if((x-x0)%2===0)for(const s of [-1,1])for(let k=0;k<3;k++){const zz=z0+s*(1+(k>0?1:0)),yy=sy-k;if(zz>=0&&zz<16&&yy>1)d[I(x,yy,zz)]=B.bone_block;}}}}
  // huge fungi from this and the eight neighbouring chunks
  for(let ncz=cz-1;ncz<=cz+1;ncz++)for(let ncx=cx-1;ncx<=cx+1;ncx++)for(let n=0;n<6;n++){
   const hx=ncx*16+((hash(ncx,ncz,n*3+1)*16)|0),hz=ncz*16+((hash(ncx,ncz,n*3+2)*16)|0);
   if(hx+4<ox||hx-4>ox+15||hz+4<oz||hz-4>oz+15)continue;const fb=biomeAt(hx,hz);if(fb!==1&&fb!==2)continue;
   if(hash(ncx,ncz,n*3+3)>(fb===1?.75:.6))continue;
   const H=5+((hash(hx,hz,21)*9)|0),s=columnSolid(hx,hz),y=floorIn(s,LAVA+2,96,H+3);if(y<0)continue;
   const stem=fb===1?B.crimson_stem:B.warped_stem,wart=fb===1?B.wart_block:B.warped_wart_block,r=H>9?3:2,capH=2+Math.floor(H/4);
   const put=(x,yy,z,id,force)=>{if(x<ox||x>ox+15||z<oz||z>oz+15||yy<1||yy>=CH-2)return;const i=I(x-ox,yy,z-oz),v=d[i];if(force||v===0||v===B.crimson_roots||v===B.warped_roots||v===B.nether_sprouts||v===B.crimson_fungus||v===B.warped_fungus||v===B.weeping_vines||v===B.twisting_vines)d[i]=id;};
   for(let k=0;k<H;k++)put(hx,y+k,hz,stem,true);
   for(let l=0;l<=capH;l++){const yy=y+H-l,rad=l===0?r-1:r;
    for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++){const m=Math.max(Math.abs(dx),Math.abs(dz));if(l>0&&Math.abs(dx)===rad&&Math.abs(dz)===rad)continue;
     if(l<=1||m===rad)put(hx+dx,yy,hz+dz,wart);
     else if(m===rad-1&&hash(hx+dx,hz+dz,yy)<.13)put(hx+dx,yy,hz+dz,B.shroomlight);}
    if(l===capH&&fb===1)for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++)if(Math.max(Math.abs(dx),Math.abs(dz))===rad&&!(Math.abs(dx)===rad&&Math.abs(dz)===rad)&&hash(hx+dx,hz+dz,99)<.3){const len=1+((hash(hx+dx,hz+dz,98)*4)|0);for(let k=1;k<=len;k++)put(hx+dx,yy-k,hz+dz,B.weeping_vines);}
   }
  }
  drawStructures(d,ox,oz,I);
  return d;
 }
 function BLOCKS_SOLIDISH(v){return v!==B.weeping_vines&&v!==B.twisting_vines&&v!==B.crimson_roots&&v!==B.warped_roots&&v!==B.nether_sprouts&&v!==B.crimson_fungus&&v!==B.warped_fungus;}
 function heightAt(x,z){const s=columnSolid(x,z),y=floorIn(s,LAVA+1,100,2);return y<0?LAVA+1:y-1;}
 return {genChunk,heightAt,biomeAt,mountainAt:()=>0,BIOME_NAMES,structureAt,nearestStructure,floorAt:(x,z,lo,hi,clear)=>floorIn(columnSolid(x,z),lo,hi,clear||2)};
}

/* Original End generator: a floating end-stone island over the void, eight
   obsidian pillars crowned with glowing crystals, scattered outer islets and
   a small obsidian arrival platform at (100, 48, 0). */
function makeEndGen(seed,B){
 const N=makeNoise(seed^0x3e9d1),r=mulberry32((seed^0x51ab)>>>0),pillars=[];
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2+r()*.25;pillars.push({x:Math.round(Math.cos(a)*30),z:Math.round(Math.sin(a)*30),r:2+((r()*2)|0),top:74+((r()*5)|0)*4});}
 function mainCol(x,z){const d=Math.hypot(x,z),edge=58+N.n2(x/40,z/40)*9;if(d>edge)return null;const t=1-d/edge;return {top:Math.floor(56+N.n2(x/30,z/30)*2+t*3),bottom:Math.floor(56-Math.pow(t,.7)*34)};}
 function outerCol(x,z){const d=Math.hypot(x,z);if(d<220)return null;const v=N.fbm2(x/90,z/90,3);if(v<.33)return null;const t=(v-.33)/.67;return {top:Math.floor(52+N.n2(x/50,z/50)*6+t*6),bottom:Math.floor(52-t*24)};}
 function heightAt(x,z){const c=mainCol(x,z)||outerCol(x,z);return c?c.top:0;}
 function genChunk(cx,cz){
  const d=new Uint8Array(16*16*128),I=(x,y,z)=>x+(z<<4)+(y<<8);
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const wx=cx*16+x,wz=cz*16+z,col=mainCol(wx,wz)||outerCol(wx,wz);
   if(col)for(let y=Math.max(1,col.bottom);y<=col.top;y++)d[I(x,y,z)]=B.end_stone;
   for(const p of pillars){const dd=Math.hypot(wx-p.x,wz-p.z);if(dd>p.r+.5)continue;for(let y=(col?col.top-2:40);y<=p.top;y++)d[I(x,y,z)]=B.obsidian;if(wx===p.x&&wz===p.z)d[I(x,p.top+1,z)]=B.star_glass;}
   if(wx>=98&&wx<=102&&wz>=-2&&wz<=2)d[I(x,48,z)]=B.obsidian;
  }
  return d;
 }
 return {genChunk,heightAt,biomeAt:()=>0,mountainAt:()=>0,BIOME_NAMES:['The End'],pillars};
}

/* The Shattered Halo (End generator 2): Minercraft's own End. A broken ring of pitted end stone
   hangs round a raised central dais; four crooked land bridges cross the void between them and
   the underside drips with long stone spikes. Eight twisted obsidian spires banded with crying
   obsidian carry the Starwing's crystals. Stepping-stone islets lead from the arrival platform to
   the ring, shards of rock float in the middle distance, and the far islands grow amethyst spires
   and crying-obsidian obelisks. Generator 1 (makeEndGen) stays as it was for Ends already built. */
function makeEnd2(seed,B){
 const N=makeNoise(seed^0x3e9d2),N2=makeNoise(seed^0x7a11c),r=mulberry32((seed^0x51ac)>>>0),pillars=[],bridges=[];
 const hash=(x,z,s)=>{let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1)^Math.imul(s|0,0x9e3779b1)^seed;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296;};
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.2+r()*.25,rad=31+r()*5;pillars.push({x:Math.round(Math.cos(a)*rad),z:Math.round(Math.sin(a)*rad),r:2+((r()*2)|0),top:74+((r()*4)|0)*3,tw:r()*6.28});}
 for(let i=0;i<4;i++)bridges.push(i/4*Math.PI*2+Math.PI/4+(r()-.5)*.5);
 const steps=[];for(let i=0;i<7;i++)steps.push({x:94-i*6,z:((r()*3)|0)-1,y:48+Math.min(i,5),r:2.2+r()*.8});   // one-block rises, gaps a sprint-jump can clear
 const RIN=22,DAIS=11;
 function ringEdge(x,z){return {inner:RIN+N.n2(x/18,z/18)*3,outer:58+N.n2(x/26,z/26)*6+N2.n2(x/60,z/60)*5};}
 function mainCol(x,z){
  const d=Math.hypot(x,z);
  if(d<DAIS+N.n2(x/7,z/7)*1.2){const t=1-d/(DAIS+1);return {top:60+(d<4?1:0),bottom:Math.floor(52-Math.pow(t,.6)*18-(hash(x,z,11)<.12?hash(x,z,12)*10:0)),dais:true};}
  const E=ringEdge(x,z);
  if(d>E.inner&&d<E.outer){const t=Math.min(d-E.inner,E.outer-d)/((E.outer-E.inner)/2),terr=Math.floor((N2.n2(x/20,z/20)*.5+.5)*3);
   const spike=hash(x>>1,z>>1,3)<.16?Math.pow(hash(x>>1,z>>1,4),2)*20*Math.min(1,t*1.6):0;
   return {top:Math.floor(53+terr+Math.min(1,t*2)*2),bottom:Math.floor(50-Math.pow(t,.8)*20-spike)};}
  if(d>=DAIS-1&&d<=E.inner+1){const a=Math.atan2(z,x);for(const ba of bridges){let da=a-(ba+Math.sin(d*.18+ba)*.12);da=Math.atan2(Math.sin(da),Math.cos(da));const w=1.8+N.n2(x/6,z/6)*.6;
   if(Math.abs(da*d)<w){const k=(d-DAIS)/(E.inner-DAIS),top=Math.round(60+(54-60)*Math.max(0,Math.min(1,k)));return {top,bottom:top-2-(Math.abs(da*d)<w-1?1:0)};}}}
  return null;}
 function islet(x,z){
  for(const s of steps){const d=Math.hypot(x-s.x,z-s.z);if(d<s.r+.4)return {top:s.y,bottom:Math.floor(s.y-1-(s.r-d)*1.6)};}
  const d0=Math.hypot(x,z);if(d0<72||d0>205)return null;
  const C=26,gx=Math.floor(x/C),gz=Math.floor(z/C);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const cx=gx+dx,cz=gz+dz;if(hash(cx,cz,21)>.42)continue;
   const ix=cx*C+4+hash(cx,cz,22)*(C-8),iz=cz*C+4+hash(cx,cz,23)*(C-8),ir=2+hash(cx,cz,24)*4,iy=Math.floor(50+hash(cx,cz,25)*22);
   if(Math.hypot(ix,iz)<72||Math.hypot(ix-100,iz)<12)continue;const d=Math.hypot(x-ix,z-iz)+N.n2(x/4,z/4)*.8;
   if(d<ir){const t=1-d/ir;return {top:iy+(t>.6?1:0),bottom:Math.floor(iy-1-Math.pow(t,.7)*ir*2.2)};}}
  return null;}
 function outerCol(x,z){const d=Math.hypot(x,z);if(d<220)return null;const v=N.fbm2(x/90,z/90,3);if(v<.33)return null;const t=(v-.33)/.67;return {top:Math.floor(52+N.n2(x/50,z/50)*6+t*6),bottom:Math.floor(52-t*24),outer:true};}
 function colAt(x,z){return mainCol(x,z)||islet(x,z)||outerCol(x,z);}
 function heightAt(x,z){const c=colAt(x,z);return c?c.top:0;}
 function genChunk(cx,cz){
  const d=new Uint16Array(16*16*128),I=(x,y,z)=>x+(z<<4)+(y<<8),ES=B.end_stone,CRY=B.crying_obsidian||B.obsidian,AM=B.amethyst_block||B.star_glass,PU=B.purpur_block||ES;
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const wx=cx*16+x,wz=cz*16+z,col=colAt(wx,wz);
   if(col){for(let y=Math.max(1,col.bottom);y<=col.top;y++)d[I(x,y,z)]=ES;
    const h=hash(wx,wz,31);
    if(!col.dais&&h<.02)d[I(x,col.top,z)]=CRY;   // glints of crying obsidian in the crust
    if(col.dais&&Math.hypot(wx,wz)>8.5&&Math.hypot(wx,wz)<10)d[I(x,col.top,z)]=PU;   // a purpur ring round the dais
    if(col.outer&&h>.996){const n=2+((hash(wx,wz,32)*4)|0);for(let k=1;k<=n;k++)d[I(x,col.top+k,z)]=AM;}   // amethyst spires on the far islands
    if(col.outer){const ox=Math.floor(wx/40),oz=Math.floor(wz/40);if(hash(ox,oz,33)<.25){const px=ox*40+20,pz=oz*40+20;if(Math.abs(wx-px)<=1&&Math.abs(wz-pz)<=1&&colAt(px,pz)){const n=6+((hash(ox,oz,34)*6)|0);for(let k=1;k<=n;k++)d[I(x,col.top+k,z)]=(k%3===0?CRY:B.obsidian);}}}}
   for(const p of pillars){const dd=Math.hypot(wx-p.x,wz-p.z);if(dd>p.r+2.5)continue;const base=col?col.top-2:40;
    for(let y=base;y<=p.top;y++){const t=(y-base)/Math.max(1,p.top-base),ox=Math.cos(p.tw+y*.35)*(1-t)*1.3,oz=Math.sin(p.tw+y*.35)*(1-t)*1.3,rr=p.r*(1-.42*t)+.55;
     if(Math.hypot(wx-p.x-ox,wz-p.z-oz)<=rr)d[I(x,y,z)]=(y%5===0?CRY:B.obsidian);}
    if(wx===p.x&&wz===p.z)d[I(x,p.top+1,z)]=B.star_glass;}
   if(wx>=98&&wx<=102&&wz>=-2&&wz<=2)d[I(x,48,z)]=B.obsidian;
  }
  return d;
 }
 return {genChunk,heightAt,biomeAt:()=>0,mountainAt:()=>0,BIOME_NAMES:['The End'],pillars,endGen:2};
}

/* The Outer Realm (realm generator 1), reached through the gateway that opens in the End once the
   Starwing falls. A floating continent around a central hub holding the ruined Heart Arena; four huge
   biomes fan out from it as noise-warped sectors: the Prism Barrens (east), the Glowcap Jungle (south),
   the Ashen Rift (west) and the Rimeglass Expanse (north). Void rifts and lakes cut the continent and
   islets drift above it. Arrival is on the hub, south of the arena, beside the return gateway. */
// The gateway arch (shared by the End's gateway and the realm's return gate): cells [dx,dy,dz,id] round a
// 5-wide, 7-tall opening in the x-y plane, standing on a 9×5 dais at dy=0. Opening cells are listed as 0.
function realmGatewayCells(B){
 const out=[],OB=B.obsidian,CR=B.crying_obsidian||OB,PU=B.purpur_pillar||B.purpur_block||OB,AM=B.amethyst_block||CR,BR=B.end_stone_bricks||OB;
 for(let dz=-2;dz<=2;dz++)for(let dx=-4;dx<=4;dx++)out.push([dx,0,dz,Math.abs(dx)===4||Math.abs(dz)===2?B.polished_blackstone_bricks||BR:BR]);
 for(let dy=1;dy<=9;dy++)for(let dx=-4;dx<=4;dx++){const ax=Math.abs(dx);let id=-1;
  if(ax<=2&&dy<=7)id=0;
  else if(ax===3&&dy<=8)id=dy%3===0?CR:OB;
  else if(dy===8&&ax<=2)id=ax===0?AM:CR;
  else if(dy===9&&ax<=3)id=ax===0?AM:OB;
  else if(ax===4&&dy<=6)id=dy===6?AM:PU;
  if(id>=0)out.push([dx,dy,0,id]);}
 for(const s of [-1,1]){out.push([3*s,1,-1,OB],[3*s,1,1,OB],[3*s,2,-1,CR],[3*s,2,1,CR]);}   // buttresses
 out.push([0,10,0,AM]);
 return out;}
function makeRealmGen(seed,B){
 const N=makeNoise(seed^0x4ea1b),N2=makeNoise(seed^0x19c3f),N3=makeNoise(seed^0x7d02e),TAU=Math.PI*2;
 const hash=(x,z,s)=>{let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1)^Math.imul(s|0,0x9e3779b1)^seed;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296;};
 const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
 const HUB=44,MOAT=60,AY=60,ARENA=24;
 const BIOME_NAMES=['Prism Barrens','Glowcap Jungle','Ashen Rift','Rimeglass Expanse'];
 const statues=[],pedestals=[];for(let i=0;i<4;i++){const a=i*TAU/4,c=Math.cos(a),s=Math.sin(a);statues.push({b:i,x:Math.round(c*16),z:Math.round(s*16),y:AY+1,a});pedestals.push({b:i,x:Math.round(c*12),z:Math.round(s*12),y:AY+1});}
 const arrival={x:.5,y:AY+1,z:34.5},gate={x:0,y:AY,z:39};
 function sector(x,z){const a=Math.atan2(z,x)+N.n2(x/320,z/320)*.55+N2.n2(x/90,z/90)*.1,s=a/(TAU/4)+.5,fl=Math.floor(s);return {i:((fl%4)+4)%4,f:s-fl};}
 function hb(i,x,z){
  if(i===0){const t=N2.n2(x/70,z/70)*.5+.5;return 62+Math.floor(t*5)*3+N3.n2(x/11,z/11)*.8;}   // terraced mesas
  if(i===1)return 61+N2.fbm2(x/60,z/60,3)*6+N3.n2(x/14,z/14)*1.5;                            // rolling jungle hills
  if(i===2){const r=1-Math.abs(N2.n2(x/45,z/45));return 56+r*r*16+N3.n2(x/9,z/9)*2;}          // jagged ash ridges
  return 61+N2.n2(x/110,z/110)*4+Math.max(0,N3.n2(x/20,z/20))*3;}                              // wind-smoothed snowfields
 function biomeAt(x,z){return Math.hypot(x,z)<MOAT?-1:sector(x,z).i;}
 function colAt(x,z){
  const d=Math.hypot(x,z);
  if(d<HUB+N.n2(x/12,z/12)*2){const t=d/HUB;return {top:AY,bottom:Math.floor(AY-5-Math.pow(1-t,.55)*26-(hash(x>>1,z>>1,3)<.15?hash(x>>1,z>>1,4)*8:0)),b:-1,hub:true,d};}
  if(d<MOAT+N.n2(x/16,z/16)*3){for(let i=0;i<4;i++){const a=i*TAU/4,c=Math.cos(a),s=Math.sin(a),pr=x*c+z*s,pp=Math.abs(-x*s+z*c),w=2.6+N2.n2(x/7,z/7)*.5;
    if(pr>0&&pp<w)return {top:AY,bottom:AY-2-(pp<w-1.2?2:0),b:-1,bridge:true,d};}return null;}
  const S=sector(x,z);let h=hb(S.i,x,z);const bd=Math.min(S.f,1-S.f)*(TAU/4)*d;
  if(bd<14){const j=(S.f<.5?S.i+3:S.i+1)%4,w=.5-.5*bd/14;h=h*(1-w)+hb(j,x,z)*w;}
  h=AY+(h-AY)*smooth(MOAT,MOAT+30,d);
  let m=(d-MOAT-N2.n2(x/20,z/20)*3)/6;
  if(d>MOAT+24){const rv=Math.abs(N3.n2(x/140,z/140)+N.n2(x/37,z/37)*.12);m=Math.min(m,(rv-.045)*14);const lk=N.fbm2(x/260+40,z/260,3);m=Math.min(m,(lk+.42)*5);}
  if(m<=0)return null;
  const th=Math.min(1,m),top=Math.floor(h-(1-th)*2);
  return {top,bottom:Math.floor(top-3-th*(14+N3.n2(x/25,z/25)*7)-(hash(x>>1,z>>1,5)<.12?hash(x>>1,z>>1,6)*12*th:0)),b:S.i,d};}
 function heightAt(x,z){const c=colAt(x,z);return c?c.top:0;}
 const TOP=[B.prismstone,B.glowcap_turf,B.cinder_slate,B.snow],SUB=[B.prismstone,B.end_stone,B.blackstone,B.packed_ice],BODY=[B.end_stone,B.end_stone,B.basalt,B.end_stone];
 const FLORA=[B.prism_shard,B.glowcap_sprout,B.emberbloom,B.frostfern],FLORA_P=[.045,.1,.035,.06];
 function islet(gx,gz){const C=48;if(hash(gx,gz,41)>.34)return null;const x=gx*C+8+hash(gx,gz,42)*(C-16),z=gz*C+8+hash(gx,gz,43)*(C-16);if(Math.hypot(x,z)<MOAT+10)return null;
  return {x,z,y:Math.floor(80+hash(gx,gz,44)*18),r:3+hash(gx,gz,45)*5,b:sector(x,z).i};}
 function genChunk(cx,cz){
  const d=new Uint16Array(16*16*128),I=(x,y,z)=>x+(z<<4)+(y<<8),ox=cx*16,oz=cz*16;
  const inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16,set=(x,y,z,id)=>{if(inC(x,z)&&y>0&&y<CH)d[I(x-ox,y,z-oz)]=id;},get=(x,y,z)=>inC(x,z)&&y>=0&&y<CH?d[I(x-ox,y,z-oz)]:-1;
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const wx=ox+x,wz=oz+z,col=colAt(wx,wz);if(!col)continue;
   const v=hash(wx,wz,7),n=N2.n2(wx/9,wz/9),b=col.b;
   for(let y=Math.max(1,col.bottom);y<=col.top;y++){let id;
    if(b<0)id=y===col.top?B.end_stone:y>col.top-3?B.end_stone:(hash(wx,y,wz)<.04?B.obsidian:B.end_stone);
    else id=y===col.top?TOP[b]:y>col.top-4?SUB[b]:BODY[b];
    d[I(x,y,z)]=id;}
   const T=col.top;
   if(b===0){if(n>.55)d[I(x,T,z)]=B.amethyst_block;else if(n<-.6)d[I(x,T,z)]=B.purpur_block;}
   else if(b===1){if(n>.5)d[I(x,T,z)]=B.moss_block;}
   else if(b===2){if(T<59&&n<.1)d[I(x,T,z)]=B.magma_block;else if(n>.45)d[I(x,T,z)]=B.smooth_basalt||B.basalt;else if(v>.985)d[I(x,T,z)]=B.crying_obsidian;}
   else if(b===3){if(n>.5)d[I(x,T,z)]=B.blue_ice;else if(n<-.5)d[I(x,T,z)]=B.rimeglass;}
   if(b>=0&&v<FLORA_P[b]&&T+1<CH&&d[I(x,T,z)]===TOP[b]||b===1&&v<FLORA_P[1]&&d[I(x,T,z)]===B.moss_block)d[I(x,T+1,z)]=FLORA[b];
   // the hub: the Heart Arena's paved floor, broken rings and the outer terrace
   if(col.hub){const r=col.d,an=Math.atan2(wz,wx);
    if(r<ARENA){d[I(x,T,z)]=r<3?(hash(wx,wz,8)<.3?B.crying_obsidian:B.obsidian):Math.floor(r)%6===0?B.polished_blackstone_bricks:hash(wx,wz,9)<.14?B.end_stone:B.end_stone_bricks;}
    if(r>=ARENA-2&&r<ARENA){const seg=Math.floor((an+Math.PI)/TAU*40),gap=[0,1,2,3].some(i=>{let da=an-i*TAU/4;da=Math.atan2(Math.sin(da),Math.cos(da));return Math.abs(da)*r<3;}),hw=gap?0:hash(seg,0,10)<.2?0:1+Math.floor(hash(seg,1,11)*6);
     for(let k=1;k<=hw;k++)d[I(x,T+k,z)]=k===hw&&hw>3?B.purpur_block:B.end_stone_bricks;}
    for(let k=0;k<12;k++){const a=k*TAU/12+TAU/24,px=Math.cos(a)*28,pz=Math.sin(a)*28;if(Math.hypot(wx+.5-px,wz+.5-pz)<1.3){const ph=hash(k,2,12)<.3?2:5+Math.floor(hash(k,3,13)*7);for(let y=1;y<=ph;y++)d[I(x,T+y,z)]=y===ph&&ph>4?B.purpur_block:B.purpur_pillar;}}}
  }
  if(Math.abs(cx)<=3&&Math.abs(cz)<=3){
   // statues: a 3×3 plinth with a tall figure of each biome's stone, and a heart pedestal in front of each
   const SM=[B.amethyst_block,B.glowcap_cap,B.gilded_blackstone||B.blackstone,B.packed_ice];
   for(const s of statues){const tx=-Math.sin(s.a),tz=Math.cos(s.a),P=(u,y,id)=>set(Math.round(s.x+tx*u),y,Math.round(s.z+tz*u),id);
    for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++)set(s.x+u,AY+1,s.z+w,B.polished_blackstone_bricks);
    for(let y=AY+2;y<=AY+4;y++){P(-1,y,SM[s.b]);P(1,y,SM[s.b]);}
    for(let y=AY+5;y<=AY+7;y++)for(let u=-1;u<=1;u++)P(u,y,B.obsidian);
    for(let y=AY+3;y<=AY+7;y++){P(-2,y,SM[s.b]);P(2,y,SM[s.b]);}
    for(let u=-1;u<=1;u++){P(u,AY+8,SM[s.b]);P(u,AY+9,u===0?B.crying_obsidian:SM[s.b]);}}
   for(const p of pedestals){for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++)set(p.x+u,AY,p.z+w,B.obsidian);set(p.x,AY+1,p.z,B.realm_pedestal);}
   for(const [dx,dy,dz,id] of realmGatewayCells(B))set(gate.x+dx,gate.y+dy,gate.z+dz,id);
  }
  // biome features, planned per cell from world coordinates so neighbouring chunks agree
  const C=20,g0x=Math.floor((ox-9)/C),g1x=Math.floor((ox+24)/C),g0z=Math.floor((oz-9)/C),g1z=Math.floor((oz+24)/C);
  for(let gz=g0z;gz<=g1z;gz++)for(let gx=g0x;gx<=g1x;gx++){
   const fx=Math.floor(gx*C+3+hash(gx,gz,21)*(C-6)),fz=Math.floor(gz*C+3+hash(gx,gz,22)*(C-6)),col=colAt(fx,fz);if(!col||col.b<0||col.top<col.bottom+3)continue;
   const h1=hash(gx,gz,23),h2=hash(gx,gz,24),h3=hash(gx,gz,25),base=col.top;
   if(col.b===0&&h1<.5){   // crystal spire: a twisting purpur shaft banded with amethyst
    const H=8+Math.floor(h2*18),R0=1.2+h3*1.8;
    for(let y=0;y<H;y++){const t=y/H,rr=R0*(1-t*.8)+.35,ox2=Math.cos(h2*9+y*.3)*t*1.2,oz2=Math.sin(h2*9+y*.3)*t*1.2,id=t>.82?B.amethyst_block:(y%4===0?B.amethyst_block:B.purpur_block);
     for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)if(Math.hypot(dx-ox2,dz-oz2)<=rr)set(fx+dx,base+y,fz+dz,id);}}
   else if(col.b===1&&h1<.62){   // giant glowcap: a pale stem under a glowing dome with shroomlight gills
    const H=6+Math.floor(h2*10),CR=3+Math.floor(h3*3.5),thick=h3>.5;
    for(let y=1;y<=H;y++)for(let dz=0;dz<=(thick?1:0);dz++)for(let dx=0;dx<=(thick?1:0);dx++)set(fx+dx,base+y,fz+dz,B.warped_stem);
    const cy=base+H,ccx=fx+(thick?.5:0),ccz=fz+(thick?.5:0);
    for(let dy=0;dy<=Math.ceil(CR*.6);dy++)for(let dz=-CR-1;dz<=CR+1;dz++)for(let dx=-CR-1;dx<=CR+1;dx++){const x=Math.round(ccx+dx),z=Math.round(ccz+dz),e=Math.hypot(x-ccx,z-ccz)/CR,top=1-Math.pow(dy/(CR*.6+.01),2);
     if(e<=Math.sqrt(Math.max(0,top))+.08&&e>Math.sqrt(Math.max(0,top))-.5-(dy===0?1:0)){if(get(x,cy+dy,z)===0||!inC(x,z))set(x,cy+dy,z,dy===0&&e>.6&&hash(x,z,26)<.35?B.shroomlight:B.glowcap_cap);}}}
   else if(col.b===2&&h1<.55){   // basalt organ: a cluster of hexagonal columns, sometimes round a magma vent
    const n=3+Math.floor(h2*5);for(let k=0;k<n;k++){const a=k/n*TAU+h3*3,rr=k===0?0:1.5+hash(gx*7+k,gz,27)*2.5,px=Math.round(fx+Math.cos(a)*rr),pz=Math.round(fz+Math.sin(a)*rr),H=3+Math.floor(hash(gx,gz*7+k,28)*12);
     for(let y=0;y<H;y++){set(px,base+y,pz,y===H-1&&k%2?B.polished_basalt||B.basalt:B.basalt);if(k===0&&h3<.4)set(px,base,pz,B.magma_block);}}
    if(h3<.25)for(let y=1;y<=4;y++)set(fx,base+y,fz,y===4?B.crying_obsidian:B.obsidian);}
   else if(col.b===3&&h1<.42){   // ice spike: packed ice wrapped in rimeglass, banded with blue ice
    const H=10+Math.floor(h2*h2*28),R0=1.4+h3*2.2;
    for(let y=-2;y<H;y++){const t=Math.max(0,y)/H,rr=R0*Math.pow(1-t,1.3)+.3;for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const dd=Math.hypot(dx,dz);if(dd<=rr)set(fx+dx,base+y,fz+dz,dd>rr-1?(y%7===3?B.blue_ice:B.rimeglass):B.packed_ice);}}}
  }
  // floating islets
  const IC=48,i0x=Math.floor((ox-9)/IC),i1x=Math.floor((ox+24)/IC),i0z=Math.floor((oz-9)/IC),i1z=Math.floor((oz+24)/IC);
  for(let gz=i0z;gz<=i1z;gz++)for(let gx=i0x;gx<=i1x;gx++){const s=islet(gx,gz);if(!s)continue;
   for(let dz=-9;dz<=9;dz++)for(let dx=-9;dx<=9;dx++){const x=Math.floor(s.x)+dx,z=Math.floor(s.z)+dz;if(!inC(x,z))continue;const dd=Math.hypot(x-s.x,z-s.z)+N.n2(x/4,z/4)*.9;if(dd>=s.r)continue;
    const t=1-dd/s.r,bot=Math.floor(s.y-1-Math.pow(t,.7)*s.r*2);for(let y=bot;y<=s.y;y++)set(x,y,z,y===s.y?TOP[s.b]:y>s.y-3?SUB[s.b]:BODY[s.b]);
    if(hash(x,z,46)<FLORA_P[s.b]*1.5)set(x,s.y+1,z,FLORA[s.b]);}}
  return d;
 }
 return {genChunk,heightAt,biomeAt,mountainAt:()=>0,BIOME_NAMES,statues,pedestals,arrival,gate,realmGen:1,colAt};
}

/* Realm generator 2: a high floating Heart Arena, accessible by four broad stair-bridges.
   Version 1 is intentionally preserved byte-for-byte for deterministic legacy-world tests. */
function realmGatewayCellsV2(B){
 const out=[],OB=B.obsidian,CR=B.crying_obsidian||OB,PU=B.purpur_pillar||B.purpur_block||OB,
  AM=B.amethyst_block||CR,BR=B.end_stone_bricks||OB,GL=B.gold_block||B.gilded_blackstone||PU,
  PR=B.prismstone||B.purpur_block||BR;
 const put=(x,y,z,id)=>out.push([x,y,z,id]);
 // A wide, layered dais with a lit inner course.
 for(let z=-3;z<=3;z++)for(let x=-6;x<=6;x++){
  const edge=Math.abs(x)===6||Math.abs(z)===3;
  put(x,0,z,edge?(B.polished_blackstone_bricks||BR):((Math.abs(x)+Math.abs(z))%4===0?PR:BR));
  if((Math.abs(x)===5||Math.abs(z)===2)&&((x+z)&1)===0)put(x,1,z,PU);
 }
 // The portal aperture remains five blocks wide and seven high.
 for(let y=1;y<=11;y++)for(let x=-6;x<=6;x++){
  const a=Math.abs(x);let id=0;
  if(a>=5&&y<=8)id=(y%3===0?CR:OB);
  else if(a===4&&y<=9)id=(y%2?PU:AM);
  else if(y===8&&a<=3)id=a===0?AM:CR;
  else if(y===9&&a<=4)id=a===0?GL:(a===1?AM:PU);
  else if(y===10&&a<=3)id=a===0?AM:(a===2?GL:CR);
  else if(y===11&&a<=2)id=a===0?GL:AM;
  if(id&&!(a<=2&&y<=7))put(x,y,0,id);
 }
 // Deep buttresses behind the columns and the crown, giving the frame a real silhouette.
 for(const side of [-1,1]){
  for(let y=1;y<=9;y++)for(let dz=-2;dz<=2;dz++){
   put(side*5,y,dz, y%3===0?AM:OB);
   if(Math.abs(dz)===2&&y%2===0)put(side*4,y,dz,CR);
  }
  for(let y=2;y<=8;y+=2){put(side*6,y,0,AM);put(side*6,y,1,GL);}
  put(side*5,10,0,PU);put(side*4,11,0,AM);put(side*6,9,0,GL);
 }
 for(let x=-4;x<=4;x++){
  put(x,10,0,Math.abs(x)===4?OB:(x%2===0?AM:PU));
  put(x,10,1,CR);
  if(Math.abs(x)<=2)put(x,11,0,x===0?GL:AM);
 }
 // Crystal finials and paired rune blocks.
 for(const x of [-6,6])for(const z of [-2,2]){put(x,9,z,AM);put(x,10,z,GL);put(x,11,z,AM);}
 for(const x of [-3,3])for(const y of [2,4,6])put(x,y,-1,y===4?GL:AM);
 put(0,12,0,AM);put(0,11,-1,GL);put(0,11,1,CR);
 return out;
}
function makeRealmGen2(seed,B){
 const base=makeRealmGen(seed,B),CH=128,AY=86,TAU=Math.PI*2;
 const pick=(...names)=>{for(const n of names)if(Number.isInteger(B[n])&&B[n]>0)return B[n];return B.end_stone;};
 const STONE=pick('prismstone','purpur_block','end_stone_bricks'),DARK=pick('crying_obsidian','obsidian'),CRYSTAL=pick('amethyst_block','star_glass'),GOLD=pick('gold_block','gilded_blackstone','purpur_block'),
  FLOOR=pick('end_stone_bricks','purpur_block'),ACCENT=pick('purpur_pillar','purpur_block'),LIGHT=pick('shroomlight','sea_lantern','glowstone'),
  ICE=pick('rimeglass','blue_ice','packed_ice'),MOSS=pick('glowcap_turf','moss_block','end_stone'),ASH=pick('cinder_slate','basalt','blackstone');
 const hash=(x,z,s=0)=>{let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1)^Math.imul(s|0,0x9e3779b1)^seed;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296;};
 const statues=base.statues.map((s,i)=>{const a=i*TAU/4;return {b:i,x:Math.round(Math.cos(a)*25),z:Math.round(Math.sin(a)*25),y:AY+1,a};});
 const pedestals=base.pedestals.map(p=>({...p,y:AY+1}));
 const arrival={x:.5,y:62,z:57.5},gate={x:0,y:60,z:68};
 const cells=realmGatewayCellsV2(B);
 function genChunk(cx,cz){
  const d=base.genChunk(cx,cz),ox=cx*16,oz=cz*16,I=(x,y,z)=>x+(z<<4)+(y<<8),inside=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16,
   set=(x,y,z,id)=>{if(inside(x,z)&&y>0&&y<CH)d[I(x-ox,y,z-oz)]=id;},get=(x,y,z)=>inside(x,z)&&y>=0&&y<CH?d[I(x-ox,y,z-oz)]:0;
  // Remove the old block-built statues and move the interactive heart plinths up to the arena.
  for(const old of base.statues)for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)for(let y=62;y<=72;y++)set(old.x+dx,y,old.z+dz,0);
  for(const p of base.pedestals)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)for(let y=60;y<=63;y++)set(p.x+dx,y,p.z+dz,0);
  // A broad, level sky island with a deep faceted underside. The outer edge is broken into terraces.
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const wx=ox+x,wz=oz+z,r=Math.hypot(wx+.5,wz+.5),edgeNoise=(hash(wx>>1,wz>>1,81)-.5)*2;
   const radius=33+edgeNoise*1.5;if(r>radius)continue;
   const top=AY+(r>29&&edgeNoise>.35?1:0),thick=Math.max(3,Math.round((1-r/radius)*17+2));
   const bottom=top-thick;
   for(let y=bottom;y<=top;y++){
    let id;
    if(y===top){
     const ring=Math.abs(r-24)<1.1||Math.abs(r-30)<.7;
     if(r<21)id=(Math.floor(wx+wz)%11===0?ACCENT:FLOOR);
     else if(ring)id=(Math.floor(wx+wz)%2===0?GOLD:CRYSTAL);
     else id=FLOOR;
    }else if(y>=top-2)id=STONE;
    else if(y<bottom+2)id=DARK;
    else id=(hash(wx,y+wz,82)>.76?CRYSTAL:STONE);
    set(wx,y,wz,id);
   }
   // Tapered dark crystal teeth hang beneath the island, with deterministic lengths.
   if(r>12&&hash(wx,wz,83)<.045){const n=2+Math.floor(hash(wx,wz,84)*7);for(let k=1;k<=n;k++)set(wx,bottom-k,wz,k===n?CRYSTAL:DARK);}
  }
  // A raised lip around the Heart Arena, with four gate-like openings aligned to the bridges.
  for(let a=0;a<360;a+=2){const ang=a*Math.PI/180,x=Math.round(Math.cos(ang)*23),z=Math.round(Math.sin(ang)*23),gap=[0,90,180,270].some(v=>Math.abs(Math.atan2(Math.sin(ang-v*Math.PI/180),Math.cos(ang-v*Math.PI/180)))<.10);if(gap)continue;
   set(x,AY+1,z,ACCENT);if(a%8===0)set(x,AY+2,z,CRYSTAL);
  }
  // Four wide, stepped sky-bridges climb from the old hub to the arena. Each is built from world coordinates.
  for(let dir=0;dir<4;dir++){const a=dir*Math.PI/2,ux=Math.round(Math.cos(a)),uz=Math.round(Math.sin(a)),px=-uz,pz=ux;
   for(let r=25;r<=58;r++){
    const y=AY-Math.floor((r-25)*26/33);
    for(let w=-2;w<=2;w++){
     const x=ux*r+px*w,z=uz*r+pz*w;
     set(x,y,z,Math.abs(w)===2?ACCENT:(w===0?FLOOR:STONE));
     if(Math.abs(w)===2){set(x,y+1,z,CRYSTAL);if(r%5===0){set(x,y+2,z,GOLD);set(x,y+3,z,LIGHT);}}
     else if(w===0&&r%4===0)set(x,y+1,z,ACCENT);
    }
    if(r%6===0){const x=ux*r,z=uz*r;set(x,y-1,z,DARK);}
   }
  }
  // A broad lower landing terrace connects the four stair-bridges and gives the return gate a clear approach.
  for(let z=58;z<=80;z++)for(let x=-12;x<=12;x++){
   const edge=Math.max(Math.abs(x)/12,(z-58)/22),id=edge>.88?ACCENT:(Math.abs(x)%5===0&&z%4===0?GOLD:FLOOR);
   set(x,60,z,id);if(edge>.82)set(x,61,z,CRYSTAL);
   if(edge<.72){set(x,59,z,STONE);if((x+z)%7===0)set(x,58,z,DARK);}
  }
  // Relocated heart pedestals: three-layer plinths at the four inner compass points.
  for(const p of pedestals){for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
    const ring=Math.max(Math.abs(dx),Math.abs(dz));set(p.x+dx,AY,p.z+dz,ring===2?ACCENT:FLOOR);
    if(ring===2)set(p.x+dx,AY+1,p.z+dz,CRYSTAL);
   }
   set(p.x,AY+1,p.z,B.realm_pedestal);
  }
  // Remove the obsolete gate in the old hub before installing the new gateway on the landing terrace.
  for(let dz=-3;dz<=3;dz++)for(let dx=-6;dx<=6;dx++)for(let y=60;y<=73;y++)set(base.gate.x+dx,y,base.gate.z+dz,0);
  for(let dz=-3;dz<=3;dz++)for(let dx=-6;dx<=6;dx++)for(let y=60;y<=73;y++)set(gate.x+dx,y,gate.z+dz,0);
  for(const [dx,dy,dz,id] of cells)set(gate.x+dx,gate.y+dy,gate.z+dz,id);
  // Add four biome-specific landmarks to the existing biome terrain, using grid cells so chunk borders agree.
  const SC=92,gx0=Math.floor((ox-70)/SC),gx1=Math.floor((ox+15)/SC),gz0=Math.floor((oz-70)/SC),gz1=Math.floor((oz+15)/SC);
  for(let gz=gz0;gz<=gz1;gz++)for(let gx=gx0;gx<=gx1;gx++){
   const sx=gx*SC+24+Math.floor(hash(gx,gz,91)*44),sz=gz*SC+24+Math.floor(hash(gx,gz,92)*44),r=Math.hypot(sx,sz),b=base.biomeAt(sx,sz);
   if(b<0||r<92||hash(gx,gz,93)>.67)continue;
   const floor=base.heightAt(sx,sz);if(!floor)continue;const v=hash(gx,gz,94),setS=(x,y,z,id)=>set(x,y,z,id);
   if(b===0){ // Prism observatory: octagonal plinth, crystal telescope and four buttress spires.
    for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++)if(Math.max(Math.abs(dx),Math.abs(dz))<=6)setS(sx+dx,floor+1,sz+dz,(Math.abs(dx)===6||Math.abs(dz)===6)?ACCENT:FLOOR);
    for(let k=0;k<4;k++){const a=k*Math.PI/2;for(let y=1;y<=11;y++){const q=y/11,xx=Math.round(Math.cos(a)*(4-q*1.5)),zz=Math.round(Math.sin(a)*(4-q*1.5));setS(sx+xx,floor+y,sz+zz,y%3===0?GOLD:CRYSTAL);}}
    for(let y=1;y<=15;y++)setS(sx,floor+y,sz,y>11?CRYSTAL:ACCENT);setS(sx,floor+16,sz,LIGHT);
    for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if(Math.abs(x)+Math.abs(z)===3)setS(sx+x,floor+4,sz+z,CRYSTAL);
   }else if(b===1){ // Glowcap cathedral: giant layered cap, luminous gills and four hanging lantern vines.
    const rad=7+Math.floor(v*3),stem=10+Math.floor(hash(gx,gz,95)*6);
    for(let y=1;y<=stem;y++)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)setS(sx+dx,floor+y,sz+dz,pick('warped_stem','mushroom_stem','end_stone'));
    for(let y=-2;y<=2;y++)for(let dz=-rad;dz<=rad;dz++)for(let dx=-rad;dx<=rad;dx++)if((dx*dx+dz*dz)/(rad*rad)+(y*y/7)<=1)setS(sx+dx,floor+stem+y,sz+dz,y===-2?LIGHT:pick('glowcap_cap','shroomlight','mushroom_block'));
    for(let k=0;k<4;k++){const a=k*Math.PI/2;for(let y=0;y<9;y++)setS(sx+Math.round(Math.cos(a)*rad*.72),floor+stem-3-y,sz+Math.round(Math.sin(a)*rad*.72),y%3===0?LIGHT:pick('glowcap_vine','vine','warped_wart_block'));}
   }else if(b===2){ // Ashen bastion: basalt buttresses, broken arch and ember crown.
    for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++)if(Math.abs(dx)===6||Math.abs(dz)===6)setS(sx+dx,floor+1,sz+dz,ASH);
    for(const x of [-5,5])for(const z of [-5,5])for(let y=1;y<=17;y++)setS(sx+x,floor+y,sz+z,y>14?CRYSTAL:ASH);
    for(let x=-4;x<=4;x++){const y=11+Math.round(3*Math.sqrt(Math.max(0,1-(x/4)**2)));setS(sx+x,floor+y,sz-5,ACCENT);}
    for(let y=1;y<=8;y++)setS(sx,floor+y,sz, y%2?DARK:pick('magma_block','crying_obsidian','blackstone'));
   }else if(b===3){ // Rimeglass archive: an ice nave with ribbed roof and a floating crown.
    for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++)if(Math.abs(dx)===6||Math.abs(dz)===6)setS(sx+dx,floor+1,sz+dz,ICE);
    for(let x=-5;x<=5;x+=5)for(let z=-5;z<=5;z+=10)for(let y=1;y<=12;y++)setS(sx+x,floor+y,sz+z,y>9?CRYSTAL:ICE);
    for(let x=-5;x<=5;x++)setS(sx+x,floor+13-Math.floor(Math.abs(x)*.6),sz,CRYSTAL);
    for(let y=1;y<=8;y++)setS(sx,floor+y,sz,LIGHT);
   }
   // A surrounding ring of waystones identifies the landmark from a distance.
   for(let k=0;k<8;k++){const a=k*Math.PI/4,x=sx+Math.round(Math.cos(a)*9),z=sz+Math.round(Math.sin(a)*9);for(let y=1;y<=3;y++)setS(x,floor+y,z,y===3?CRYSTAL:ACCENT);}
  }
  // Decorative sky-islets orbit the main arena, each with a biome-coloured beacon.
  for(let k=0;k<4;k++){const a=k*Math.PI/2+.45,x=Math.round(Math.cos(a)*40),z=Math.round(Math.sin(a)*40),r=Math.hypot(wxChunkCenter(cx)-x,wzChunkCenter(cz)-z);if(r>12)continue;
   for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const dd=Math.hypot(dx,dz);if(dd>4)continue;const top=95+Math.floor(hash(k,0,96)*4),bot=top-1-Math.floor((1-dd/4)*5);for(let y=bot;y<=top;y++)set(x+dx,y,z+dz,y===top?CRYSTAL:DARK);}
   set(x,101,z,LIGHT);
  }
  return d;
 }
 function wxChunkCenter(c){return c*16+8;}
 function wzChunkCenter(c){return c*16+8;}
 function heightAt(x,z){
  const r=Math.hypot(x,z);
  if(r<=32)return AY;
  if(r>=25&&r<=58&&(Math.abs(x)<=2.6||Math.abs(z)<=2.6))return AY-Math.floor((r-25)*26/33);
  if(Math.abs(x)<=12&&z>=58&&z<=80)return 60;
  return base.heightAt(x,z);
 }
 return {...base,genChunk,heightAt,statues,pedestals,arrival,gate,realmGen:2,arena:{x:0,y:AY,z:0,r:23},statueY:AY+1,BIOME_NAMES:base.BIOME_NAMES.map((n,i)=>['Prism Barrens','Glowcap Wilds','Ashen Riftlands','Rimeglass Crown'][i]||n)};
}

/* Ground Zero (the Atomic Age boss dimension, reached through a Fission Gate): an abandoned
   atomic test site. Wind-blown desert flats pocked with glassed craters, a "doom town" of blasted
   houses, steel test towers, half-buried bunkers and pools of glowing sludge. At the origin is the
   proving-ground arena where Hezmas waits: a concrete disc with cover pillars and five green-lit
   fallout shelters. Travellers arrive on a platform 150 blocks south, beside a return gate. */
function makeZeroGen(seed,B){
 const N=makeNoise(seed^0x6e7a0),N2=makeNoise(seed^0x31f5d),AY=50,AR=48,AZ=150;
 const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
 const hash=(x,z,s)=>{let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1)^Math.imul(s|0,0x9e3779b1)^seed;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296;};
 const CC=72,craterCache=new Map();
 function craterIn(gx,gz){const k=gx+','+gz;if(craterCache.has(k))return craterCache.get(k);let c=null;
  if(hash(gx,gz,7)<.62){const x=gx*CC+12+hash(gx,gz,8)*48,z=gz*CC+12+hash(gx,gz,9)*48,r=6+hash(gx,gz,10)*11;
   if(Math.hypot(x,z)>AR+r+26&&Math.hypot(x,z-AZ)>r+28)c={x,z,r};}
  craterCache.set(k,c);return c;}
 function craterAt(x,z){const gx=Math.floor(x/CC),gz=Math.floor(z/CC);let best=null,bd=1e9;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const c=craterIn(gx+dx,gz+dz);if(!c)continue;const d=Math.hypot(x-c.x,z-c.z)/c.r;if(d<1.5&&d<bd){bd=d;best=c;}}return best?[best,bd]:null;}
 function rawH(x,z){return AY+N.fbm2(x/110,z/110,3)*7+N2.n2(x/30,z/30)*1.3;}
 const AYA=Math.round(rawH(0,AZ));
 function heightF(x,z){
  let h=rawH(x,z);const r=Math.hypot(x,z);
  h=h+(AY-h)*(1-smooth(AR+4,AR+34,r));
  const ra=Math.hypot(x,z-AZ);h=h+(AYA-h)*(1-smooth(8,22,ra));
  const c=craterAt(x,z);if(c){const [k,d]=c;if(d<1)h-=(1-d*d)*k.r*.45;else h+=Math.max(0,1-Math.abs(d-1.15)/.2)*1.6;}
  return h;}
 function heightAt(x,z){return Math.max(4,Math.min(CH-12,Math.floor(heightF(x,z))));}
 const SH=[];for(let k=0;k<5;k++){const a=k/5*Math.PI*2+Math.PI/10;SH.push({x:Math.round(Math.cos(a)*30),z:Math.round(Math.sin(a)*30)});}
 const PIL=[];for(let k=0;k<8;k++){const a=k/8*Math.PI*2+Math.PI/8;PIL.push({x:Math.round(Math.cos(a)*17),z:Math.round(Math.sin(a)*17)});}
 const SCELL=56;
 function siteIn(gx,gz){const x=gx*SCELL+10+Math.floor(hash(gx,gz,21)*36),z=gz*SCELL+10+Math.floor(hash(gx,gz,22)*36);
  if(Math.hypot(x,z)<AR+26||Math.hypot(x,z-AZ)<26||Math.abs(x)<6&&z>0&&z<AZ+10)return null;const c=craterAt(x,z);if(c&&c[1]<1.4)return null;
  const t=hash(gx,gz,23);return {x,z,type:t<.34?'house':t<.5?'tower':t<.68?'bunker':t<.84?'sludge':'wreck',s:(hash(gx,gz,24)*4294967296)>>>0};}
 function genChunk(cx,cz){
  const d=new Uint16Array(16*16*128),I=(x,y,z)=>x+(z<<4)+(y<<8),ox=cx*16,oz=cz*16;
  const inC=(x,z)=>x>=ox&&x<ox+16&&z>=oz&&z<oz+16,set=(x,y,z,id)=>{if(inC(x,z)&&y>0&&y<CH)d[I(x-ox,y,z-oz)]=id;},get=(x,y,z)=>inC(x,z)&&y>=0&&y<CH?d[I(x-ox,y,z-oz)]:-1;
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const wx=ox+x,wz=oz+z,h=heightAt(wx,wz),r=Math.hypot(wx,wz),c=craterAt(wx,wz),n=N2.n2(wx/24,wz/24),v=hash(wx,wz,3);
   for(let y=0;y<=h;y++){let id=y<1+(v<.5?1:0)?B.bedrock:B.stone;
    if(y>h-6&&y<h-1)id=n>.2?B.terracotta:B.sandstone;
    if(y>=h-1)id=n>.38?B.scorched_earth:n<-.45?B.red_sand:B.sand;
    if(c&&c[1]<1.05&&y>=h-2)id=y===h&&c[1]<.62?B.trinitite:B.fused_rock;
    if(r<AR&&y>=h-1)id=y<h?B.stone:r>AR-2.5?B.hazard_block:((Math.abs(wx)%8===0||Math.abs(wz)%8===0)?B.cracked_concrete:B.reinforced_concrete);
    d[I(x,y,z)]=id;}
   if(r>=AR&&!(c&&c[1]<1.05)){const t=d[I(x,h,z)];if((t===B.sand||t===B.red_sand)&&v<.012)d[I(x,h+1,z)]=B.dead_bush;else if(t===B.scorched_earth&&v<.05)d[I(x,h+1,z)]=B.ash_layer;
    else if(t===B.sand&&v>.9993){for(let k=1;k<=3+((v*1e5)|0)%3;k++)d[I(x,h+k,z)]=B.charred_log;}}
   if(Math.abs(wx)<=1&&wz>AR&&wz<AZ-5&&r>=AR)d[I(x,h,z)]=wx===0?B.light_gray_concrete:B.gray_concrete;
  }
  // the arena: shelters, cover pillars, light posts and the command dais
  if(Math.abs(ox+8)<AR+24&&Math.abs(oz+8)<AR+24){
   for(const s of SH){const ax=Math.abs(s.x)>Math.abs(s.z),dx0=ax?-Math.sign(s.x)*2:0,dz0=ax?0:-Math.sign(s.z)*2;
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)for(let y=AY+1;y<=AY+4;y++){const wall=Math.abs(dx)===2||Math.abs(dz)===2||y===AY+4;set(s.x+dx,y,s.z+dz,wall?B.reinforced_concrete:0);}
    set(s.x+dx0,AY+1,s.z+dz0,0);set(s.x+dx0,AY+2,s.z+dz0,0);set(s.x,AY+5,s.z,B.verdant_froglight);set(s.x+dx0,AY+3,s.z+dz0,B.verdant_froglight);
    const ux=Math.sign(dx0),uz=Math.sign(dz0),px=uz?1:0,pz=ux?1:0;for(const sg of [-1,1])set(s.x+3*ux+px*sg*2,AY+1,s.z+3*uz+pz*sg*2,B.sandbags);}
   for(const p of PIL)for(let dz=0;dz<=1;dz++)for(let dx=0;dx<=1;dx++){for(let y=AY+1;y<=AY+5;y++)set(p.x+dx,y,p.z+dz,B.cracked_concrete);set(p.x+dx,AY+6,p.z+dz,B.steel_plating);}
   for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=Math.round(Math.cos(a)*(AR-1)),z=Math.round(Math.sin(a)*(AR-1));for(let y=AY+1;y<=AY+3;y++)set(x,y,z,B.steel_block);set(x,AY+4,z,B.warning_light);}
   for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)set(dx,AY,dz,Math.max(Math.abs(dx),Math.abs(dz))===3?B.hazard_block:B.steel_plating);
  }
  // arrival platform and the return gate
  if(Math.abs(ox+8)<20&&Math.abs(oz+8-AZ)<20){
   for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){const x=dx,z=AZ+dz;set(x,AYA,z,Math.max(Math.abs(dx),Math.abs(dz))===5?B.hazard_block:B.reinforced_concrete);for(let y=AYA-1;y>AYA-5;y--)if(get(x,y,z)===0)set(x,y,z,B.stone);for(let y=AYA+1;y<AYA+9;y++)set(x,y,z,0);}
   for(let h=0;h<5;h++)for(let w=0;w<4;w++){const edge=h===0||h===4||w===0||w===3;set(w-1,AYA+1+h,AZ+5,edge?B.lead_block:B.fission_gate);}
   set(-4,AYA+1,AZ-4,B.ammo_crate);set(4,AYA+1,AZ-4,B.warning_light);set(-4,AYA+1,AZ+4,B.warning_light);
  }
  // test-site ruins
  for(let gz=Math.floor((oz-20)/SCELL);gz<=Math.floor((oz+36)/SCELL);gz++)for(let gx=Math.floor((ox-20)/SCELL);gx<=Math.floor((ox+36)/SCELL);gx++){
   const s=siteIn(gx,gz);if(!s||s.x+12<ox||s.x-12>ox+15||s.z+12<oz||s.z-12>oz+15)continue;const R=mulberry32(s.s),y=heightAt(s.x,s.z);
   if(s.type==='house'){const W=3+((R()*2)|0),D=2+((R()*2)|0),mat=[B.planks,B.bricks,B.white_concrete,B.spruce_planks][(R()*4)|0];
    for(let dz=-D-1;dz<=D+1;dz++)for(let dx=-W-1;dx<=W+1;dx++){set(s.x+dx,y,s.z+dz,B.cobblestone);for(let k=1;k<=6;k++)set(s.x+dx,y+k,s.z+dz,0);}
    for(let dz=-D;dz<=D;dz++)for(let dx=-W;dx<=W;dx++){const wall=Math.abs(dx)===W||Math.abs(dz)===D;if(!wall){if(R()<.15)set(s.x+dx,y+1,s.z+dz,B.ash_layer);continue;}
     const corner=Math.abs(dx)===W&&Math.abs(dz)===D,top=2+((R()*3)|0)-(dx>0?1:0);
     for(let k=1;k<=top;k++){let id=corner?B.charred_log:mat;if(k===2&&!corner&&R()<.3)id=R()<.5?B.glass:0;if(R()<.12)id=0;set(s.x+dx,y+k,s.z+dz,id);}}
    for(let n=0;n<5;n++)set(s.x+((R()*14)|0)-7,y+1,s.z+((R()*14)|0)-7,R()<.5?B.charred_log:mat);}
   else if(s.type==='tower'){const H=12+((R()*6)|0);
    for(let k=1;k<=H;k++)for(const [dx,dz] of [[-2,-2],[2,-2],[-2,2],[2,2]])set(s.x+dx,y+k,s.z+dz,B.steel_block);
    for(let k=4;k<H;k+=4)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)===2||Math.abs(dz)===2)set(s.x+dx,y+k,s.z+dz,B.metal_grate);
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){set(s.x+dx,y+H+1,s.z+dz,B.steel_plating);for(let k=2;k<=4;k++)if(Math.abs(dx)===2||Math.abs(dz)===2)set(s.x+dx,y+H+k,s.z+dz,k===3&&dx===0?B.glass:B.steel_plating);set(s.x+dx,y+H+5,s.z+dz,B.steel_plating);}
    set(s.x,y+H+6,s.z,B.warning_light);set(s.x,y+H+2,s.z,B.ammo_crate);}
   else if(s.type==='bunker'){
    for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)for(let k=-1;k<=3;k++){const wall=Math.abs(dx)===3||Math.abs(dz)===3||k===3||k===-1;set(s.x+dx,y+k,s.z+dz,wall?(R()<.2?B.cracked_concrete:B.reinforced_concrete):0);}
    set(s.x,y,s.z+3,0);set(s.x,y+1,s.z+3,0);for(const dx of [-2,-1,1,2])set(s.x+dx,y+1,s.z+4,B.sandbags);
    set(s.x-2,y,s.z-2,B.ammo_crate);set(s.x+2,y+2,s.z-2,B.warning_light);}
   else if(s.type==='sludge'){const r=3+R()*4;
    for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++){const dd=Math.hypot(dx,dz)+N2.n2((s.x+dx)/5,(s.z+dz)/5)*1.5,x=s.x+dx,z=s.z+dz,h=heightAt(x,z);
     if(dd<r){set(x,h,z,B.radioactive_sludge);set(x,h+1,z,0);}else if(dd<r+2&&R()<.4)set(x,h,z,B.cracked_concrete);}}
   else{for(let n=0;n<14;n++){const x=s.x+((R()*10)|0)-5,z=s.z+((R()*10)|0)-5,h=heightAt(x,z);set(x,h+1,z,[B.steel_plating,B.hazard_block,B.steel_block,B.charred_log][(R()*4)|0]);if(R()<.4)set(x,h+2,z,B.steel_plating);}}
  }
  return d;
 }
 function structureAt(x,y,z){const r=Math.hypot(x,z);return r<AR+2&&y>=AY-1&&y<AY+40?'arena':null;}
 return {genChunk,heightAt,biomeAt:()=>0,mountainAt:()=>0,BIOME_NAMES:['Ground Zero'],structureAt,arrival:{x:.5,y:AYA+1,z:AZ+.5},arena:{x:0,y:AY,z:0,r:AR},shelters:SH,pillars:PIL,nearestStructure:()=>null};
}
// Expose a small API on the page and start the same file as a dedicated
// worker when the browser loads it in a WorkerGlobalScope.
root.MinerCraftWorldgen = { makeGen, makeNoise, realmGatewayCells, realmGatewayCellsV2 };
if (typeof root.importScripts === 'function') {
  let gen = null;
  const postWorkerError = (phase, error, message = {}) => {
    root.postMessage({
      type: 'worker-error', phase,
      message: String(error?.message || error || 'Unknown terrain worker error'),
      stack: String(error?.stack || '').slice(0, 4000),
      cx: Number.isInteger(message.cx) ? message.cx : null,
      cz: Number.isInteger(message.cz) ? message.cz : null,
    });
  };
  root.onmessage = (event) => {
    const message = event.data || {};
    if (message.type === 'init') {
      try {
        gen = makeGen(message.seed, message.B, message.version || 1, message.dimension || 'overworld', message.features || {});
        root.postMessage({ type: 'ready' });
      } catch (error) {
        gen = null;
        postWorkerError('initialization', error);
      }
      return;
    }
    if (message.type === 'gen' && gen) {
      try {
        const data = gen.genChunk(message.cx, message.cz);
        root.postMessage({ type: 'chunk', cx: message.cx, cz: message.cz, data }, [data.buffer]);
      } catch (error) {
        postWorkerError('generation', error, message);
      }
    }
  };
}

})(typeof self !== 'undefined' ? self : globalThis);
