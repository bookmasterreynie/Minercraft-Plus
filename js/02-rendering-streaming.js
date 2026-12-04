"use strict";

/* =========================================================================
   7. RENDERER, MATERIALS & SCENE
   ========================================================================= */
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance' });
function applyResolution(){ const r=CONFIG.resScale||1; renderer.setPixelRatio(r==='native'?Math.min(window.devicePixelRatio||1,2):r); renderer.setSize(innerWidth, innerHeight); }
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CONFIG.fov, innerWidth/innerHeight, 0.05, 1200);
scene.add(camera);
addEventListener('resize', ()=>{ applyResolution(); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); });

let atlasTex, waterTex;
const U = {   // shared uniforms
  uMap:{value:null}, uWater:{value:null}, uSky:{value:1}, uFogColor:{value:new THREE.Color(0x9cc8ff)}, uFog:{value:new THREE.Vector2(60,90)},
  uTime:{value:0}, uUnderwater:{value:0}, uSkyTint:{value:new THREE.Color(1,1,1)}, uGamma:{value:0.5},uNightVision:{value:0},uAmbient:{value:0},
  // shader pack (section 45)
  uSunDir:{value:new THREE.Vector3(0,1,0)}, uSunCol:{value:new THREE.Color(1,1,1)}, uSkyCol:{value:new THREE.Color(1,1,1)}, uSkyTop:{value:new THREE.Color()}, uSkyHor:{value:new THREE.Color()},
  uDay:{value:1}, uClipY:{value:-1e9}, uWaveMap:{value:null}, uShadowMap:{value:null}, uShadowVP:{value:new THREE.Matrix4()}, uShadowAmt:{value:0},
  uReflMap:{value:null}, uReflVP:{value:new THREE.Matrix4()}, uReflY:{value:-1e9},
  // Ultra only: sky-view LUT, pre-exposure, linear sun radiance, ambient cube, scene copy for refraction
  uSkyLut:{value:null}, uExposure:{value:1}, uSunRad:{value:new THREE.Vector3()}, uTrueSun:{value:new THREE.Vector3(0,1,0)}, uAtmo:{value:0}, uHazeK:{value:.0016},
  uAmb:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector3())}, uSceneCol:{value:null}, uSceneDep:{value:null}, uRefract:{value:0}, uScreen:{value:new THREE.Vector2(1,1)}, uNearFar:{value:new THREE.Vector2(.05,1200)},
  uBoom:{value:new THREE.Vector4()},   // explosion light: xyz position, w intensity (shader modes)
  uHand:{value:new THREE.Vector4(0,-1e4,0,0)},   // held light (torch in either hand): xyz position, w brightness 0..1 (section 59)
};
// Ultra shared GLSL: linear <-> gamma-encoded HDR, the sky-view LUT lookup and aerial perspective.
// Ultra writes pre-exposed linear HDR as pow(c,1/2.2) into a half-float target, so plain
// three.js materials (mobs, items) stay correct when the post pass decodes with pow(c,2.2).
const ULTRA_GLSL = `
uniform sampler2D uSkyLut; uniform float uExposure,uAtmo,uHazeK; uniform vec3 uSunRad,uTrueSun;
vec3 toLin(vec3 c){ return pow(max(c,0.0),vec3(2.2)); }
vec4 enc(vec3 c,float a){ return vec4(pow(max(c*uExposure,0.0),vec3(1.0/2.2)),a); }
vec3 skyL(vec3 d){ float el=asin(clamp(d.y,0.02,1.0)); vec2 uv=vec2(atan(d.z,d.x)*0.1591549+0.5,sqrt(el*0.6366198));
  vec3 e=min(texture2D(uSkyLut,uv).rgb,vec3(0.996)); return e/(1.0-e); }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash12(i),hash12(i+vec2(1.0,0.0)),f.x),mix(hash12(i+vec2(0.0,1.0)),hash12(i+vec2(1.0,1.0)),f.x),f.y); }
float hgPhase(float mu,float g){ float gg=g*g; return 0.0795775*(1.0-gg)/pow(1.0+gg-2.0*g*mu,1.5); }
// aerial perspective: height-weighted haze that fades distant terrain into the sky colour of that direction
vec3 aerialFog(vec3 c,vec3 wp,float dist,float edge,vec3 fogCol,float under){
  if(under>0.5||uAtmo<0.5) return mix(c,toLin(fogCol)/uExposure,edge);
  vec3 dir=(wp-cameraPosition)/max(dist,1e-3); vec3 sk=skyL(vec3(dir.x,max(dir.y,0.0),dir.z));
  float h=0.5*(wp.y+cameraPosition.y)-62.0, T=exp(-dist*uHazeK*exp(-max(h,0.0)/70.0));
  return mix(c*T+sk*(1.0-T),sk,edge);
}`;
const VERT = `
attribute vec3 aLight;attribute vec3 aTint;attribute vec2 aRep;varying vec3 vTint; varying vec2 vUv; varying vec2 vRep; varying vec3 vLight; varying float vFog;
uniform vec4 uHand; varying float vHand; varying float vEmis;
#ifdef SHADERS
varying vec3 vWorld; uniform float uTime;
#endif
#ifdef WAVE
uniform sampler2D uWaveMap;
#endif
void main(){vTint=aTint; vUv=uv; vRep=aRep; vEmis=step(3.5,aLight.x); vLight=vec3(aLight.x-4.0*vEmis,aLight.yz);
  // held light behaves like a moving block light: level 14 at the hand, one level less per block
  vHand=uHand.w*clamp((14.5-distance((modelMatrix*vec4(position,1.0)).xyz,uHand.xyz))/15.0,0.0,1.0);
#ifdef SHADERS
  vec4 w=modelMatrix*vec4(position,1.0);
#ifdef WAVE
  // grass, flowers and leaves sway; plants stay rooted at their bottom edge
  vec4 f=texture2D(uWaveMap,(floor(uv*vec2(16.0,64.0))+0.5)/vec2(16.0,64.0));
  float top=1.0-fract(uv.y*64.0+0.0004), amt=f.r*top*0.09+f.g*0.035;
  float ph=uTime*1.8+w.x*0.55+w.z*0.38;
  w.xz+=amt*vec2(sin(ph)+0.35*sin(ph*2.3+1.7),cos(ph*0.9)+0.3*sin(ph*1.9));
#endif
  vWorld=w.xyz; vec4 mv=viewMatrix*w;
#else
  vec4 mv=modelViewMatrix*vec4(position,1.0);
#endif
  vFog=length(mv.xyz); gl_Position=projectionMatrix*mv; }`;
const FRAG_COMMON = `
uniform float uSky; uniform vec3 uFogColor; uniform vec2 uFog; uniform vec3 uSkyTint; uniform float uGamma;uniform float uNightVision;uniform float uAmbient;
varying vec3 vTint;varying vec2 vUv; varying vec2 vRep; varying vec3 vLight; varying float vFog; varying float vHand; uniform vec4 uHand; varying float vEmis;
// greedy quads repeat their tile once per block (vRep counts blocks); ordinary quads have vRep = -1
vec2 atlasUv(){ return vRep.x<-0.5?vUv:vUv+(fract(vRep)*0.996+0.002)*vec2(0.0625,0.015625); }
vec3 lightColor(){
  float s=vLight.y*uSky, b=max(vLight.z,vHand);
  s = mix(s/(4.0-3.0*s), s, uGamma); b = mix(b/(4.0-3.0*b), b, max(uGamma,0.65));   // block light keeps more of its reach than sky light
  vec3 c = max(uSkyTint*s, vec3(1.0,0.9,0.72)*b*1.04);
  return mix(max(c, vec3(max(uAmbient,mix(.06,.72,uNightVision)))) * vLight.x, vec3(0.88+0.12*vLight.x), vEmis);
}
#ifdef SHADERS
#include <packing>
uniform vec3 uSunDir,uSunCol,uSkyCol; uniform float uDay,uClipY,uUnderwater; varying vec3 vWorld;
#ifdef ULTRA
${ULTRA_GLSL}
#endif
#ifdef SHADOWS
uniform sampler2D uShadowMap; uniform mat4 uShadowVP; uniform float uShadowAmt;
#ifdef ULTRA
// 12-tap Poisson PCF with slope-scaled bias: crisp contact shadows that stay clean when the sun is low
float sunShadow(vec3 N){
  float nl=clamp(dot(N,uSunDir),0.0,1.0);
  vec4 sc=uShadowVP*vec4(vWorld+N*(0.035+0.07*(1.0-nl)),1.0); vec3 p=sc.xyz/sc.w*0.5+0.5;
  if(p.x<0.0||p.y<0.0||p.x>1.0||p.y>1.0||p.z>1.0) return 1.0;
#ifdef LITE
  // Fancy: same filter shape on a 1024² map with 6 of the 12 taps
  float lit=0.0, t=1.3/1024.0, bias=0.0004+0.0009*(1.0-nl);
  vec2 k[6]; k[0]=vec2(-0.326,-0.406); k[1]=vec2(-0.696,0.457); k[2]=vec2(0.962,-0.195); k[3]=vec2(0.519,0.767); k[4]=vec2(0.185,-0.893); k[5]=vec2(-0.792,-0.598);
  for(int i=0;i<6;i++) lit+=step(p.z-bias,unpackRGBAToDepth(texture2D(uShadowMap,p.xy+k[i]*t)));
  float edge=smoothstep(0.0,0.08,min(min(p.x,p.y),min(1.0-p.x,1.0-p.y)));
  return mix(1.0,lit/6.0,uShadowAmt*edge);
#else
  float lit=0.0, t=1.3/2048.0, bias=0.00025+0.0006*(1.0-nl);
  vec2 k[12]; k[0]=vec2(-0.326,-0.406); k[1]=vec2(-0.840,-0.074); k[2]=vec2(-0.696,0.457); k[3]=vec2(-0.203,0.621); k[4]=vec2(0.962,-0.195); k[5]=vec2(0.473,-0.480);
  k[6]=vec2(0.519,0.767); k[7]=vec2(0.185,-0.893); k[8]=vec2(0.507,0.064); k[9]=vec2(0.896,0.412); k[10]=vec2(-0.322,-0.933); k[11]=vec2(-0.792,-0.598);
  for(int i=0;i<12;i++) lit+=step(p.z-bias,unpackRGBAToDepth(texture2D(uShadowMap,p.xy+k[i]*t)));
  float edge=smoothstep(0.0,0.08,min(min(p.x,p.y),min(1.0-p.x,1.0-p.y)));
  return mix(1.0,lit/12.0,uShadowAmt*edge);
#endif
}
#else
float sunShadow(vec3 N){
  vec4 sc=uShadowVP*vec4(vWorld+N*0.06,1.0); vec3 p=sc.xyz/sc.w*0.5+0.5;
  if(p.x<0.0||p.y<0.0||p.x>1.0||p.y>1.0||p.z>1.0) return 1.0;
  float lit=0.0, t=1.0/2048.0;
  for(int i=0;i<5;i++){ vec2 o=i==0?vec2(0.0):i==1?vec2(t,0.0):i==2?vec2(-t,0.0):i==3?vec2(0.0,t):vec2(0.0,-t);
    lit+=step(p.z-0.0012,unpackRGBAToDepth(texture2D(uShadowMap,p.xy+o))); }
  float edge=smoothstep(0.0,0.08,min(min(p.x,p.y),min(1.0-p.x,1.0-p.y)));
  return mix(1.0,lit/5.0,uShadowAmt*edge);
}
#endif
#endif
float handFacing(vec3 N){ vec3 d=uHand.xyz-vWorld; return clamp(dot(N,d*inversesqrt(dot(d,d)+1e-4))*0.5+0.5,0.0,1.0); }
// Directional sun/moon light with soft sky ambient and warm torch light. vLight.x carries
// face shade times AO; dividing out the face shade leaves the AO term.
vec3 shadeLight(bool plant){
  vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  float fs=N.y>0.5?1.0:N.y<-0.5?0.5:abs(N.x)>0.5?0.6:0.8, ao=clamp(vLight.x/fs,0.0,1.0);
  float s=vLight.y, b=max(vLight.z,vHand*(plant?1.0:0.8+0.2*handFacing(N))); s=mix(s/(4.0-3.0*s),s,uGamma);
  float nl=plant?0.3+0.6*abs(dot(N,uSunDir)):max(dot(N,uSunDir),0.0), sh=1.0;
#ifdef SHADOWS
  sh=sunShadow(plant?vec3(0.0,1.0,0.0):N);
#endif
  vec3 c=uSkyCol*s*(0.56+0.22*N.y)+uSunCol*nl*sh*smoothstep(0.55,0.95,vLight.y)+vec3(1.0,0.82,0.6)*mix(b/(4.0-3.0*b),b,max(uGamma,0.65))*1.0;
  return mix(max(c,vec3(max(uAmbient,mix(.06,.72,uNightVision))))*ao, vec3(0.9+0.1*fs), vEmis);
}
#ifdef ULTRA
uniform vec3 uAmb[6]; uniform vec4 uBoom;
vec3 ambCube(vec3 N){ vec3 n=N*N; return n.x*(N.x>0.0?uAmb[0]:uAmb[1])+n.y*(N.y>0.0?uAmb[2]:uAmb[3])+n.z*(N.z>0.0?uAmb[4]:uAmb[5]); }
// Physically based shading in linear light: albedo x (sun radiance x N.L x shadow + sky
// ambient cube x sky visibility x AO + blackbody torch light). Plants get wrap lighting and
// sunlight glowing through them when backlit.
vec3 shadeUltra(bool plant){
  vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  float fs=N.y>0.5?1.0:N.y<-0.5?0.5:abs(N.x)>0.5?0.6:0.8, ao=clamp(vLight.x/fs,0.0,1.0);
  float s=vLight.y, b=vLight.z, skyVis=s*(0.12+0.88*s)*(0.4+0.6*s);
  vec3 V=normalize(cameraPosition-vWorld), L=uSunDir;
  // held torch: a soft warm point light that falls off like block light and wraps round corners a little
  vec3 handL=vec3(0.0);
  if(uHand.w>0.001){ vec3 hd=uHand.xyz-vWorld; float hl=length(hd), hf=plant?0.75:clamp(dot(N,hd/max(hl,1e-3))*0.75+0.25,0.0,1.0);
    float reach=smoothstep(14.0,2.0,hl); handL=vec3(1.0,0.52,0.2)*uHand.w*reach*reach*hf*2.2/(1.0+hl*hl*0.06)/pow(uExposure,0.7)*mix(1.0,ao,0.6);
    b=max(b,vHand*0.85); }
  float nl=plant?0.45+0.4*abs(dot(N,L)):max(dot(N,L),0.0), sh=1.0;
#ifdef SHADOWS
  sh=sunShadow(plant?vec3(0.0,1.0,0.0):N);
#endif
  float sunVis=sh*smoothstep(0.55,0.95,s);
  vec3 direct=uSunRad*nl*sunVis*mix(1.0,ao,0.35);
  if(plant) direct+=uSunRad*sunVis*pow(max(dot(-V,L),0.0),6.0)*1.6;
  vec3 amb=ambCube(plant?normalize(N+vec3(0.0,1.0,0.0)):N)*skyVis*ao;
  vec3 torch=vec3(1.0,0.5,0.18)*(pow(b,2.0)*1.2+b*0.06)/pow(uExposure,0.7)*ao+handL;   // gentler falloff: torchlight carries ~10 blocks
  if(uBoom.w>0.001){ vec3 bd=uBoom.xyz-vWorld; float bl=dot(bd,bd); torch+=vec3(1.0,0.6,0.28)*uBoom.w*(plant?0.7:max(dot(N,bd*inversesqrt(bl+1e-4)),0.0)*0.85+0.15)*30.0/pow(uExposure,0.6)/(1.0+bl*0.18); }
  vec3 floorL=vec3(max(uAmbient*0.25,mix(0.0028,0.35,uNightVision)))/uExposure;
  return mix(max(direct+amb+torch,floorL*ao), vec3(1.25+0.25*fs)/pow(uExposure,0.7), vEmis);
}
#endif
#endif`;
function makeMaterials(){
  atlasTex = new THREE.CanvasTexture(atlasCanvas);
  atlasTex.magFilter=THREE.NearestFilter; atlasTex.minFilter=THREE.NearestFilter; atlasTex.generateMipmaps=false; atlasTex.flipY=false;
  const wc=document.createElement('canvas'); wc.width=wc.height=32; const wg=wc.getContext('2d'); const wi=wg.createImageData(32,32); const r=mulberry32(77);
  for(let y=0;y<32;y++) for(let x=0;x<32;x++){ const w=Math.sin(x*0.39+Math.sin(y*0.3)*2)*0.5+Math.sin(y*0.39+x*0.1)*0.5; const n=(r()-0.5)*0.25; const o=(y*32+x)*4;
    wi.data[o]=50+w*12+n*20; wi.data[o+1]=106+w*20+n*20; wi.data[o+2]=222+w*18+n*20; wi.data[o+3]=255; }
  wg.putImageData(wi,0,0);
  waterTex = new THREE.CanvasTexture(wc); waterTex.wrapS=waterTex.wrapT=THREE.RepeatWrapping; waterTex.magFilter=THREE.NearestFilter; waterTex.minFilter=THREE.NearestFilter; waterTex.generateMipmaps=false;
  U.uMap.value=atlasTex; U.uWater.value=waterTex;
  window.MAT_SOLID = new THREE.ShaderMaterial({ uniforms:U, vertexShader:VERT, extensions:{derivatives:true}, fragmentShader: FRAG_COMMON + `
    uniform sampler2D uMap;
    void main(){
    #ifdef ULTRA
      if(vWorld.y<uClipY) discard;
      { vec3 cu=toLin(texture2D(uMap,atlasUv()).rgb*vTint)*shadeUltra(false);
        gl_FragColor=enc(aerialFog(cu,vWorld,vFog,smoothstep(uFog.x,uFog.y,vFog),uFogColor,uUnderwater),1.0); return; }
    #endif
    #ifdef SHADERS
      if(vWorld.y<uClipY) discard;
      vec4 t=texture2D(uMap,atlasUv()); vec3 c=t.rgb*vTint*shadeLight(false);
    #else
      vec4 t=texture2D(uMap,atlasUv()); vec3 c=t.rgb*vTint*lightColor();
    #endif
      float f=smoothstep(uFog.x,uFog.y,vFog); gl_FragColor=vec4(mix(c,uFogColor,f),1.0); }` });
  // alpha-tested blocks (leaves, plants, glass, torches) get their own shader so opaque terrain keeps early depth rejection
  window.MAT_CUT = new THREE.ShaderMaterial({ uniforms:U, vertexShader:VERT, extensions:{derivatives:true}, fragmentShader: FRAG_COMMON + `
    uniform sampler2D uMap;
    void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<0.5) discard;
    #ifdef ULTRA
      if(vWorld.y<uClipY) discard;
      vec3 cu=toLin(t.rgb*vTint)*shadeUltra(true);
      gl_FragColor=enc(aerialFog(cu,vWorld,vFog,smoothstep(uFog.x,uFog.y,vFog),uFogColor,uUnderwater),1.0); return;
    #endif
    #ifdef SHADERS
      if(vWorld.y<uClipY) discard;
      vec3 c=t.rgb*vTint*shadeLight(true);
    #else
      vec3 c=t.rgb*vTint*lightColor();
    #endif
      float f=smoothstep(uFog.x,uFog.y,vFog); gl_FragColor=vec4(mix(c,uFogColor,f),1.0); }` });
  window.MAT_WATER = new THREE.ShaderMaterial({ uniforms:U, vertexShader:VERT, transparent:true, side:THREE.DoubleSide, depthWrite:false, extensions:{derivatives:true}, fragmentShader: FRAG_COMMON + `
    uniform sampler2D uWater; uniform sampler2D uLava; uniform float uTime;
    // molten lava: a fine layer drifting one way over a coarse layer drifting the other, plus a slow heat pulse; it lights itself
    float lvn(vec2 p);
    vec3 lavaCol(vec2 p){ vec3 a=texture2D(uLava,p+vec2(uTime*0.035,uTime*0.022)).rgb, b=texture2D(uLava,p*0.37+vec2(0.31-uTime*0.012,0.17+uTime*0.017)).rgb;
      vec3 c=mix(max(a,b*0.92)*0.62+a*0.38,vec3(0.93,0.42,0.08),0.22); float pulse=0.94+0.08*sin(uTime*1.4+p.x*0.9+p.y*0.6)*sin(uTime*0.73+p.y*1.3);
      // large slow features in world space: cooling crust rafts drift over brighter hot channels
      vec2 q=p*0.11+vec2(uTime*0.011,-uTime*0.008); float big=lvn(q)*0.65+lvn(q*2.3+vec2(3.1,1.7))*0.35;
      float crust=smoothstep(0.56,0.76,big), hot=smoothstep(0.42,0.2,big);
      c=mix(c,c*vec3(0.34,0.17,0.12)+vec3(0.07,0.016,0.0),crust*0.85); c=mix(c,min(c*1.22+vec3(0.08,0.06,0.0),vec3(1.0)),hot*0.6);
      return c*pulse; }
    float lvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
      float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
      return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
    #ifdef SHADERS
    uniform vec3 uSkyTop,uSkyHor; uniform sampler2D uReflMap; uniform mat4 uReflVP; uniform float uReflY;
    // Moving water: layered travelling waves give a rippling normal; fresnel blends a
    // deep blue-green body with reflections of the sky (or the world, on Ultra) and a sun glint.
    vec3 waveNormal(vec2 p){ float t=uTime; vec2 g=vec2(0.0);
      g+=vec2(0.8,0.6)*0.10*cos(dot(vec2(0.8,0.6),p)*1.3+t*1.6); g+=vec2(-0.5,0.85)*0.07*cos(dot(vec2(-0.5,0.85),p)*2.1+t*2.2);
      g+=vec2(0.95,-0.3)*0.05*cos(dot(vec2(0.95,-0.3),p)*3.7+t*3.1); g+=vec2(-0.2,-0.98)*0.035*cos(dot(vec2(-0.2,-0.98),p)*6.3+t*4.0);
      return normalize(vec3(-g.x,1.0,-g.y)); }
    #endif
    #ifdef ULTRA
    uniform sampler2D uSceneCol,uSceneDep; uniform float uRefract; uniform vec2 uScreen,uNearFar;
    float linZ(float d){ float z=d*2.0-1.0; return 2.0*uNearFar.x*uNearFar.y/(uNearFar.y+uNearFar.x-z*(uNearFar.y-uNearFar.x)); }
    // Sum of travelling waves with deep-water dispersion (w = sqrt(g k)): a slow swell, wind
    // chop and fine ripples. Short waves fade with distance so far water stays calm, not noisy.
    vec2 wv(vec2 p,vec2 d,float k,float a,float t){ return d*(a*k*cos(dot(d,p)*k+t*sqrt(9.8*k)*0.55)); }
    vec3 waveNormalU(vec2 p,float dist){ float t=uTime, f1=1.0/(1.0+dist*0.02), f2=1.0/(1.0+dist*0.06); vec2 g=vec2(0.0);
      g+=wv(p,vec2(0.80,0.60),0.55,0.120,t); g+=wv(p,vec2(-0.45,0.89),0.90,0.070,t); g+=wv(p,vec2(0.97,-0.24),1.45,0.045,t);
      g+=f1*(wv(p,vec2(-0.20,-0.98),2.6,0.022,t)+wv(p,vec2(0.62,-0.78),3.7,0.016,t)+wv(p,vec2(-0.90,0.43),5.3,0.010,t));
      vec2 q=p*2.2+vec2(t*0.35,t*0.22); float e=0.08, n0=vnoise(q);
      g+=f2*0.10*vec2(vnoise(q+vec2(e,0.0))-n0,vnoise(q+vec2(0.0,e))-n0)/e*0.35;
      return normalize(vec3(-g.x,1.0,-g.y)); }
    #endif
    void main(){
    #ifdef ULTRA
      if(vLight.x<=1.5){
        vec3 V=normalize(cameraPosition-vWorld), N0=normalize(cross(dFdx(vWorld),dFdy(vWorld))); if(dot(N0,V)<0.0)N0=-N0;
        bool top=abs(N0.y)>0.5, under=uUnderwater>0.5; float dist=length(cameraPosition-vWorld);
        vec3 N=top?waveNormalU(vWorld.xz,dist):N0; if(top&&under)N=-N;
        if(dot(N,V)<0.05) N=normalize(N+V*(0.05-dot(N,V)));
        float NV=max(dot(N,V),0.0), s=vLight.y, skyVis=s*s*(0.35+0.65*s);
        vec3 L=uSunDir; float sh=1.0;
    #ifdef SHADOWS
        sh=sunShadow(vec3(0.0,1.0,0.0));
    #endif
        float sunVis=sh*smoothstep(0.55,0.95,s);
        // sky + world reflection
        vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 refl=skyL(R)*mix(0.25,1.0,skyVis);
    #ifdef REFLECT
        if(top&&!under&&abs(vWorld.y-uReflY)<0.3){ vec4 pr=uReflVP*vec4(vWorld,1.0); vec2 ruv=pr.xy/pr.w*0.5+0.5+N.xz*0.045/(1.0+dist*0.02);
          if(ruv.x>0.0&&ruv.y>0.0&&ruv.x<1.0&&ruv.y<1.0){ float ef=smoothstep(0.0,0.04,min(min(ruv.x,ruv.y),min(1.0-ruv.x,1.0-ruv.y))); refl=mix(refl,toLin(texture2D(uReflMap,ruv).rgb)/uExposure,ef); } }
    #endif
        float F=0.02+0.98*pow(1.0-NV,5.0);
        // light reaching the water column, and the colour water scatters back (blue-green)
        vec3 Lin=uSunRad*max(L.y,0.0)*sunVis+uAmb[2]*skyVis;
        vec3 sigma=vec3(0.42,0.085,0.05), scatCol=vec3(0.010,0.075,0.10);
        vec3 body=Lin*scatCol;
        vec3 c; float alpha=1.0;
        if(uRefract>0.5){
          vec2 suv=gl_FragCoord.xy/uScreen; float zw=linZ(gl_FragCoord.z), zs=linZ(texture2D(uSceneDep,suv).r);
          float thick=max(zs-zw,0.0); vec2 off=N.xz*0.05*clamp(thick*0.6,0.0,1.0)/(1.0+zw*0.05);
          vec2 ruv=suv+off; float zr=linZ(texture2D(uSceneDep,ruv).r); if(zr<zw){ ruv=suv; } else thick=zr-zw;
          float path=thick*dist/max(zw,1e-3); if(under) path=0.0;
          vec3 T=exp(-sigma*path); vec3 bg=toLin(texture2D(uSceneCol,ruv).rgb)/uExposure;
          vec3 refr=bg*T+body*(1.0-T);
          // shoreline foam where the water gets shallow
          float depthV=thick*dist/max(zw,1e-3)*NV, fn=vnoise(vWorld.xz*3.1+vec2(uTime*0.4,-uTime*0.3))*0.6+vnoise(vWorld.xz*7.3-uTime*0.6)*0.4;
          float foam=top&&!under?smoothstep(0.6,0.85,fn+0.62-depthV*0.75)*(1.0-smoothstep(0.15,1.2,depthV))*0.8:0.0;
          if(under){ float tir=smoothstep(0.62,0.7,1.0-NV*NV); c=mix(bg*vec3(0.75,0.92,0.98),body*0.6,max(tir,F)); }
          else c=mix(refr,refl,F);
          c=mix(c,(uSunRad*max(L.y,0.0)*sunVis+uAmb[2]*skyVis)*0.75,foam); F*=1.0-foam;
        } else { c=mix(body,refl,F); alpha=mix(0.62,1.0,F); }
        // sun glints: a tight mirror lobe plus a broader sparkle lobe (normalised Blinn-Phong)
        vec3 H=normalize(L+V); float NH=max(dot(N,H),0.0), NL=max(dot(N,L),0.0);
        float FH=0.02+0.98*pow(1.0-max(dot(H,V),0.0),5.0);
        if(!under) c+=uSunRad*3.14159*sunVis*FH*NL*(pow(NH,2400.0)*96.0+pow(NH,180.0)*7.5);
        float edge=smoothstep(uFog.x,uFog.y,vFog);
        gl_FragColor=enc(aerialFog(c,vWorld,vFog,edge,uFogColor,uUnderwater),max(alpha,edge)); return; }
      vec3 lb=lavaCol(vUv); vec3 lc=toLin(lb)*mix(1.0,vLight.x-2.0,0.25)*(1.05+0.95*dot(lb,vec3(0.2,0.6,0.2)))/pow(uExposure,0.7);   // HDR enough for bloom without blowing out to white
      gl_FragColor=enc(aerialFog(lc,vWorld,vFog,smoothstep(uFog.x,uFog.y,vFog),uFogColor,uUnderwater),1.0); return;
    #endif
    #ifdef SHADERS
      if(vLight.x<=1.5){
        vec3 V=normalize(cameraPosition-vWorld), N0=normalize(cross(dFdx(vWorld),dFdy(vWorld))); if(dot(N0,V)<0.0)N0=-N0;
        bool top=N0.y>0.5; vec3 N=top?waveNormal(vWorld.xz):N0;
        float F=0.03+0.97*pow(1.0-max(dot(N,V),0.0),5.0); if(top&&uUnderwater>0.5)F=0.15;
        vec3 R=reflect(-V,N); R.y=abs(R.y);
        vec3 refl=mix(uSkyHor,uSkyTop,pow(R.y,0.5))*1.05;
        #ifdef REFLECT
        if(top&&abs(vWorld.y-uReflY)<0.3){ vec4 pr=uReflVP*vec4(vWorld,1.0); vec2 ruv=pr.xy/pr.w*0.5+0.5+N.xz*0.04; if(ruv.x>0.0&&ruv.y>0.0&&ruv.x<1.0&&ruv.y<1.0)refl=texture2D(uReflMap,ruv).rgb; }
        #endif
        float s=vLight.y; vec3 body=vec3(0.06,0.21,0.34)*(uSkyCol*s*0.9+vec3(0.06))+vec3(0.02,0.05,0.07)*texture2D(uWater,vUv*0.25+uTime*0.01).b;
        vec3 c=mix(body,refl*max(s,0.15),F)+(top?uSunCol*pow(max(dot(R,uSunDir),0.0),260.0)*3.5*s:vec3(0.0));
        float f=smoothstep(uFog.x,uFog.y,vFog); gl_FragColor=vec4(mix(c,uFogColor,f),mix(mix(0.5,0.95,F),1.0,f)); return; }
    #endif
      vec2 uv=vUv*0.5 + vec2(uTime*0.02, uTime*0.035); bool lava=vLight.x>1.5;vec3 c=lava?min(lavaCol(vUv)*mix(1.0,vLight.x-2.0,0.2)*1.12,vec3(1.0)):texture2D(uWater,uv).rgb*lightColor(); float f=smoothstep(uFog.x,uFog.y,vFog); gl_FragColor=vec4(mix(c,uFogColor,f), lava?1.0:mix(0.62,1.0,f)); }` });
}
const chunkGroup = new THREE.Group(); scene.add(chunkGroup);
function attachMeshes(ch){
  if(ch.solidGeo){ if(!ch.mesh){ ch.mesh=new THREE.Mesh(ch.solidGeo, MAT_SOLID); ch.mesh.layers.enable(1); ch.mesh.position.set(ch.cx*16,0,ch.cz*16); ch.mesh.matrixAutoUpdate=false; ch.mesh.updateMatrix(); chunkGroup.add(ch.mesh);} else ch.mesh.geometry=ch.solidGeo; }
  else if(ch.mesh){ chunkGroup.remove(ch.mesh); ch.mesh=null; }
  if(ch.waterGeo){ if(!ch.water){ ch.water=new THREE.Mesh(ch.waterGeo, MAT_WATER); ch.water.position.set(ch.cx*16,0,ch.cz*16); ch.water.matrixAutoUpdate=false; ch.water.updateMatrix(); ch.water.renderOrder=1; chunkGroup.add(ch.water);} else ch.water.geometry=ch.waterGeo; }
  else if(ch.water){ chunkGroup.remove(ch.water); ch.water=null; }
  if(ch.cutGeo){ if(!ch.cut){ ch.cut=new THREE.Mesh(ch.cutGeo, MAT_CUT); ch.cut.layers.enable(1); ch.cut.position.set(ch.cx*16,0,ch.cz*16); ch.cut.matrixAutoUpdate=false; ch.cut.updateMatrix(); ch.cut.visible=ch.mesh?ch.mesh.visible:true; chunkGroup.add(ch.cut);} else ch.cut.geometry=ch.cutGeo; }
  else if(ch.cut){ chunkGroup.remove(ch.cut); ch.cut=null; }
}
function disposeChunk(ch){
  if(ch.mesh){ chunkGroup.remove(ch.mesh); } if(ch.water){ chunkGroup.remove(ch.water); } if(ch.cut){ chunkGroup.remove(ch.cut); }
  if(ch.solidGeo) ch.solidGeo.dispose(); if(ch.waterGeo) ch.waterGeo.dispose(); if(ch.cutGeo) ch.cutGeo.dispose();
  ch.mesh=ch.water=ch.cut=ch.solidGeo=ch.waterGeo=ch.cutGeo=null;
}

/* =========================================================================
   8. CHUNK STREAMING — generate around the player, mesh within budget, unload
   ========================================================================= */
let lastCenter = null, wanted = [], visTimer = 0;
const pendingLocal = [];   // main-thread generation fallback queue
function updateChunks(px, pz, budgetMs){
  const pcx=Math.floor(px/16), pcz=Math.floor(pz/16), R=CONFIG.renderDistance;
  const centerKey = pcx+','+pcz+','+R;
  if(centerKey!==lastCenter){
    lastCenter=centerKey; wanted=[]; visTimer=0;
    const RR=R+1;
    for(let dz=-RR;dz<=RR;dz++) for(let dx=-RR;dx<=RR;dx++){ const d2=dx*dx+dz*dz; if(d2<=(RR+0.5)*(RR+0.5)) wanted.push([pcx+dx,pcz+dz,d2]); }
    wanted.sort((a,b)=>a[2]-b[2]);
    for(const w of wanted) if(!world.get(w[0],w[1])) world.chunks.set(ckey(w[0],w[1]), new Chunk(w[0],w[1]));
    // unload far chunks
    for(const [k,c] of world.chunks){ const dx=c.cx-pcx, dz=c.cz-pcz; if(dx*dx+dz*dz > (R+2.5)*(R+2.5)){ disposeChunk(c); world.chunks.delete(k); } }
  }
  // request generation
  for(const w of wanted){
    const c=world.get(w[0],w[1]); if(!c||c.requested) continue;
    if(workers.length){
      let best=-1; for(let i=0;i<workers.length;i++) if(workerBusy[i]<2 && (best<0||workerBusy[i]<workerBusy[best])) best=i;
      if(best<0) break;
      c.requested=true; workerBusy[best]++; workers[best].postMessage({type:'gen',cx:c.cx,cz:c.cz});
    } else { c.requested=true; pendingLocal.push(c); }
  }
  visTimer-=1;if(visTimer<=0){visTimer=15;for(const c of world.chunks.values()){const visible=(c.cx-pcx)*(c.cx-pcx)+(c.cz-pcz)*(c.cz-pcz)<=(R+.5)*(R+.5);if(c.mesh)c.mesh.visible=visible;if(c.water)c.water.visible=visible;if(c.cut)c.cut.visible=visible;}}
  const t0=performance.now();
  while(pendingLocal.length && performance.now()-t0<budgetMs*0.5){ const c=pendingLocal.shift(); if(world.get(c.cx,c.cz)===c) onChunkData(c.cx,c.cz,gen.genChunk(c.cx,c.cz)); }
  // mesh: urgent (player edits) first, then nearest dirty chunks with all neighbours ready
  const R2=(R+0.5)*(R+0.5);
  let meshed=0;
  for(const c of world.chunks.values()) if((c.cx-pcx)*(c.cx-pcx)+(c.cz-pcz)*(c.cz-pcz)<=R2&&c.urgent && c.data && !c.meshPending && neighboursReady(c)){ if(meshed>0&&performance.now()-t0+meshStats.avg>budgetMs) break; if(!meshChunk(c))break;meshed++; }
  for(const w of wanted){
    if(w[2]>R2) break;
    const c=world.get(w[0],w[1]);
    if(!c||!c.data||!c.dirty||c.meshPending) continue;
    if(!neighboursReady(c)) continue;
    if((meshed>0 || performance.now()-t0>budgetMs) && performance.now()-t0 + meshStats.avg > budgetMs) break;
    if(!meshChunk(c))break; meshed++;
  }
}
function neighboursReady(c){
  for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){ const n=world.get(c.cx+dx,c.cz+dz); if(!n||!n.data) return false; }
  return true;
}
