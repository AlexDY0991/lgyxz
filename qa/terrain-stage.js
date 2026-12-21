/** 3D terrain trial of 冷杉旧驿道 (zone 1). The same layout, camera angle and
 * actors as the game, but the ground is drawn live: tiled ground textures
 * blended by a mask made from the zone's own roads, floors and water, with
 * instanced grass, firs, rocks, a campfire light, shadows, fog and a grade.
 * Standalone: no server, no account. Built by qa/terrain.mjs. */
import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {makeActor,setFabric} from '../src/models.js'
import {loadBodies} from '../src/bodies.js'
import {zones,nav} from '../src/world.js'
import {S,U} from '../src/core.js'

const Z=zones[1],MW=900,MH=600
const wx=x=>x/U,wz=y=>y/(S*U),WW=wx(MW),WD=wz(MH)
let seed=7
const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const range=(a,b)=>a+(b-a)*rnd()
const GLSL_NOISE=`
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vnoise(p)*.55+vnoise(p*2.13)*.3+vnoise(p*4.37)*.15;}`

/** The ground mask, 2 px per map unit. R road, G walkable, B water, A the
 * worn ground either side of a road. Row 0 is map y 0. */
function groundMask(){
 const k=2,w=MW*k,h=MH*k
 const layer=(draw,blur)=>{
  const c=new OffscreenCanvas(w,h),g=c.getContext('2d')
  g.scale(k,k);g.fillStyle=g.strokeStyle='#fff';g.lineCap=g.lineJoin='round';draw(g)
  if(!blur)return g.getImageData(0,0,w,h).data
  const b=new OffscreenCanvas(w,h),f=b.getContext('2d')
  f.filter='blur('+blur*k+'px)';f.drawImage(c,0,0)
  return f.getImageData(0,0,w,h).data
 }
 const poly=(g,p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
 const strokes=(g,scale)=>{for(const [r,...p] of Z.ways){g.lineWidth=r*scale;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}}
 const road=layer(g=>strokes(g,1.25),3)
 const halo=layer(g=>strokes(g,2.3),9)
 const walk=layer(g=>{for(const p of Z.floors)poly(g,p);strokes(g,2)},7)
 const water=layer(g=>{for(const p of Z.water||[])poly(g,p)},2.5)
 const out=new Uint8Array(w*h*4)
 for(let i=0;i<w*h;i++){out[i*4]=road[i*4];out[i*4+1]=walk[i*4];out[i*4+2]=water[i*4];out[i*4+3]=halo[i*4]}
 const tex=new T.DataTexture(out,w,h,T.RGBAFormat);tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const at=(x,y)=>{const i=(Math.min(h-1,Math.max(0,Math.round(y*k)))*w+Math.min(w-1,Math.max(0,Math.round(x*k))))*4;return [out[i]/255,out[i+1]/255,out[i+2]/255,out[i+3]/255]}
 return {tex,at}
}

function groundMaterial(mask,tx,u){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{mask:{value:mask},tRoad:{value:tx.road},tDirt:{value:tx.dirt},tMeadow:{value:tx.meadow},tForest:{value:tx.forest},size:{value:new T.Vector2(WW,WD)},time:u.time})
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWorld;uniform sampler2D mask,tRoad,tDirt,tMeadow,tForest;uniform vec2 size;uniform float time;${GLSL_NOISE}
// Two samples at unrelated scales and angles, blended by noise, hide the tile.
vec3 tile(sampler2D t,vec2 p){
 vec2 q=mat2(.8,-.6,.6,.8)*p*.73+vec2(.37,.11);
 return mix(texture2D(t,p).rgb,texture2D(t,q).rgb,smoothstep(.35,.65,fbm(p*.45)));
}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}`)
   .replace('#include <map_fragment>',`
 vec4 sp=texture2D(mask,vWorld.xz/size);
 vec2 p=vWorld.xz/5.2;
 float n=fbm(vWorld.xz*.21),n2=fbm(vWorld.xz*.9+7.);
 vec3 forest=tile(tForest,p*1.15),meadow=tile(tMeadow,p),dirt=tile(tDirt,p*1.3);
 vec3 road=texture2D(tRoad,p*.85).rgb;
 float walk=smoothstep(.25,.75,sp.g+(n-.5)*.55);
 vec3 col=mix(forest,meadow,walk);
 col=mix(col,dirt,clamp(smoothstep(.45,.9,sp.a+(n2-.5)*.5)*walk*.85+smoothstep(.62,.9,n)*.3*walk,0.,1.));
 float r=smoothstep(.35,.62,sp.r+(n2-.5)*.32);
 col=mix(col,road,r);
 col=mix(col,dirt*.42,smoothstep(.05,.6,sp.b));
 col*=mix(.78,1.08,n);
 diffuseColor.rgb*=col;
 float rough=mix(.95,.72,r);
 // Stones stand out of the road: bump from the road texture's brightness.
 vec2 e=vec2(.004,0.);
 float h0=lum(texture2D(tRoad,p*.85).rgb),hx=lum(texture2D(tRoad,p*.85+e.xy).rgb),hz=lum(texture2D(tRoad,p*.85+e.yx).rgb);
 vec3 bump=vec3(h0-hx,0.,h0-hz)*r*5.;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz);')
 }
 return m
}

/** A plane bent into low mounds wherever nobody walks, so the forest rises. */
function groundMesh(mask,material){
 const g=new T.PlaneGeometry(WW,WD,220,220);g.rotateX(-Math.PI/2);g.translate(WW/2,0,WD/2)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),[,walk,water]=mask.at(x*U,z*S*U)
  const mound=(1-walk)*(Math.sin(x*.7)*Math.cos(z*.53)*.5+.6)*.55
  pos.setY(i,mound-water*.35)
 }
 g.computeVertexNormals()
 const m=new T.Mesh(g,material);m.receiveShadow=true;return m
}

function grass(mask,u,count){
 const blades=[]
 for(let i=0;i<7;i++){
  const h=range(.22,.46),w=range(.028,.05),a=range(0,Math.PI*2),lean=range(-.12,.12),ox=range(-.14,.14),oz=range(-.14,.14)
  const g=new T.BufferGeometry()
  const p=[-w,0,0, w,0,0, lean*.5,h*.55,w*.3, lean,h,0]
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex([0,1,2,1,3,2,0,2,3])
  g.rotateY(a);g.translate(ox,0,oz)
  const base=new T.Color(0x1f2a12),tip=new T.Color().setHSL(range(.14,.24),range(.35,.5),range(.3,.42))
  const c=[];for(const y of [0,0,.55,1]){const k=new T.Color().lerpColors(base,tip,y);c.push(k.r,k.g,k.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(Array(12).fill(0).map((_,j)=>j%3===1?1:0),3))
  blades.push(g)
 }
 const geo=mergeGeometries(blades)
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9})
 mat.onBeforeCompile=s=>{
  s.uniforms.time=u.time
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float time;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
 float sway=sin(time*1.7+ip.x*.41+ip.z*.29)*.6+sin(time*3.1+ip.x*1.3)*.25;
 float bend=position.y*position.y*1.6;
 transformed.x+=sway*bend*.35;transformed.z+=sway*bend*.12;`)
 }
 const mesh=new T.InstancedMesh(geo,mat,count),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
 let n=0,tries=0
 while(n<count&&tries<count*30){
  tries++
  const x=range(0,MW),y=range(0,MH),[road,walk,water]=mask.at(x,y)
  // Thick at the edge of the clearing, thin on worn ground, none on stone.
  // None in the campfire ring, on rocks or round the fire's light.
  if(Z.holes.some(([hx,hy,rx,ry])=>((x-hx)/(rx+8))**2+((y-hy)/(ry+8))**2<1))continue
  const want=water>.1||road>.25?0:walk>.85?.5:walk>.2?1:.35
  if(rnd()>want)continue
  const s=range(.7,1.35)*(walk>.85?.75:1)
  m.compose(new T.Vector3(wx(x),walk<.5?.25*(1-walk):0,wz(y)),q.setFromEuler(e.set(0,range(0,6.28),0)),new T.Vector3(s,s*range(.8,1.3),s))
  mesh.setMatrixAt(n++,m)
 }
 mesh.count=n;mesh.receiveShadow=true;mesh.frustumCulled=false
 return mesh
}

function firGeometry(){
 const parts=[]
 const paint=(g,c0,c1,jit)=>{const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const k=new T.Color().lerpColors(c0,c1,Math.min(1,Math.max(0,p.getY(i)/5)));k.offsetHSL(0,0,(Math.sin(i*12.9898)*43758.5453%1)*jit);c.push(k.r,k.g,k.b)};g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}
 parts.push(paint(new T.CylinderGeometry(.08,.15,1.5,7).translate(0,.75,0),new T.Color(0x24180f),new T.Color(0x3b2a1c),0))
 const tiers=6
 for(let i=0;i<tiers;i++){
  const r=1.25*(1-i/tiers*.8),h=1.25-i*.08,y=.85+i*.66
  const g=new T.ConeGeometry(r,h,14,3,true).translate(0,y+h/2,0)
  const p=g.attributes.position,n=new T.Vector3()
  // Ragged, drooping hem; soft "puffy" normals that point away from the
  // trunk, so the crown reads as a mass of needles, not a faceted cone.
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j),a=Math.atan2(z,x),rr=Math.hypot(x,z)/r
   const k=1+Math.sin(a*7+i*1.7)*.1+Math.sin(a*13+i)*.05
   p.setX(j,x*k);p.setZ(j,z*k);p.setY(j,p.getY(j)-rr*rr*.22)
  }
  const nn=[]
  for(let j=0;j<p.count;j++){n.set(p.getX(j),(p.getY(j)-y-h*.35)*.8,p.getZ(j)).normalize();n.y=n.y*.6+.4;n.normalize();nn.push(n.x,n.y,n.z)}
  g.setAttribute('normal',new T.Float32BufferAttribute(nn,3))
  parts.push(paint(g,new T.Color(0x102018),new T.Color(0x56703f),.06))
 }
 return mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g))
}

function forest(mask,u){
 const geo=firGeometry(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
 mat.onBeforeCompile=s=>{
  s.uniforms.time=u.time
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float time;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
 float sw=sin(time*.9+ip.x*.3+ip.z*.2)*.5+sin(time*1.7+ip.z*.7)*.2;
 transformed.x+=sw*max(0.,position.y-1.)*.025;`)
 }
 const spots=[]
 for(let gy=0;gy<MH;gy+=30)for(let gx=0;gx<MW;gx+=30){
  const x=gx+range(-11,11),y=gy+range(-11,11),[,walk,water]=mask.at(x,y)
  if(walk>.08||water>.05||rnd()<.15)continue
  // Keep the side facing the camera clear: no tall tree just south of a path.
  let near=0
  for(const d of [25,50,75,100])near=Math.max(near,mask.at(x,y-d)[1])
  if(near>.3)continue
  spots.push([x,y])
 }
 const mesh=new T.InstancedMesh(geo,mat,spots.length),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
 spots.forEach(([x,y],i)=>{
  const s=range(.8,1.5)
  m.compose(new T.Vector3(wx(x),.2,wz(y)),q.setFromEuler(e.set(range(-.04,.04),range(0,6.28),range(-.04,.04))),new T.Vector3(s,s*range(.9,1.3),s))
  mesh.setMatrixAt(i,m)
 })
 mesh.castShadow=true;mesh.receiveShadow=true
 return mesh
}

/** Low shrubs and ferns along the edge of the clearing and in the brush. */
function shrubs(mask){
 const parts=[]
 for(let i=0;i<5;i++){const g=new T.IcosahedronGeometry(range(.22,.38),1).translate(range(-.3,.3),range(.12,.28),range(-.3,.3));parts.push(g.toNonIndexed())}
 const geo=mergeGeometries(parts),p=geo.attributes.position,c=[],nn=[],n=new T.Vector3()
 for(let i=0;i<p.count;i++){const k=new T.Color().setHSL(range(.2,.28),.4,range(.14,.26));c.push(k.r,k.g,k.b);n.set(p.getX(i),p.getY(i)*.6+.2,p.getZ(i)).normalize();nn.push(n.x,n.y,n.z)}
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3))
 const spots=[]
 for(let i=0;i<9000&&spots.length<700;i++){
  const x=range(0,MW),y=range(0,MH),[road,walk,water]=mask.at(x,y)
  if(road>.1||water>.1)continue
  const edge=walk>.05&&walk<.55
  if(edge&&rnd()<.6||!edge&&walk<.05&&rnd()<.04)spots.push([x,y])
 }
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),spots.length),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
 spots.forEach(([x,y],i)=>{const s=range(.7,1.4);m.compose(new T.Vector3(wx(x),.05,wz(y)),q.setFromEuler(e.set(0,range(0,6.28),0)),new T.Vector3(s,s*range(.6,1),s));mesh.setMatrixAt(i,m)})
 mesh.castShadow=true;mesh.receiveShadow=true
 return mesh
}

function rock(r,flat=.62){
 const g=new T.IcosahedronGeometry(r,2),p=g.attributes.position,v=new T.Vector3()
 const o=range(0,100)
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+Math.sin(v.x*3.1+o)*.12+Math.sin(v.z*4.3+o*2)*.1+Math.sin(v.y*5+o)*.06;v.multiplyScalar(k);v.y*=flat;p.setXYZ(i,v.x,Math.max(v.y,-r*.15),v.z)}
 g.computeVertexNormals();return g
}
function stones(mask){
 const group=new T.Group(),mat=new T.MeshStandardMaterial({color:0x7d776d,roughness:.88})
 const moss=new T.MeshStandardMaterial({color:0x5b6a45,roughness:.95})
 for(const [x,y,rx] of Z.holes.slice(1)){
  const m=new T.Mesh(rock(rx/U*.95),rnd()<.5?mat:moss);m.position.set(wx(x),0,wz(y));m.rotation.y=range(0,6);m.castShadow=m.receiveShadow=true;group.add(m)
 }
 for(let i=0;i<90;i++){
  const x=range(0,MW),y=range(0,MH),[road,walk,water]=mask.at(x,y)
  if(road>.2||water>.2||walk>.7&&rnd()<.85)continue
  const m=new T.Mesh(rock(range(.12,.45)),rnd()<.6?mat:moss);m.position.set(wx(x),walk<.5?.18:0,wz(y));m.rotation.y=range(0,6);m.castShadow=m.receiveShadow=true;group.add(m)
 }
 return group
}

function campfire(u){
 const [x,y]=Z.fire[0],group=new T.Group();group.position.set(wx(x),0,wz(y))
 const stone=new T.MeshStandardMaterial({color:0x5e5850,roughness:.9}),wood=new T.MeshStandardMaterial({color:0x3a2416,roughness:.9})
 for(let i=0;i<9;i++){const a=i/9*6.28,m=new T.Mesh(rock(.16,.7),stone);m.position.set(Math.cos(a)*.55,0,Math.sin(a)*.55);m.castShadow=true;group.add(m)}
 for(let i=0;i<3;i++){const m=new T.Mesh(new T.CylinderGeometry(.06,.07,.9,6),wood);m.rotation.set(Math.PI/2-.35,0,i*2.1);m.position.y=.18;m.castShadow=true;group.add(m)}
 const light=new T.PointLight(0xff8a3a,26,14,1.6);light.position.set(0,.9,0);light.castShadow=false;group.add(light)
 // Flames: additive points rising and shrinking, recycled each loop.
 const N=70,pos=new Float32Array(N*3),life=new Float32Array(N)
 for(let i=0;i<N;i++)life[i]=rnd()
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('life',new T.BufferAttribute(life,1))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:u.time,scale:{value:1}},
  vertexShader:`attribute float life;uniform float time,scale;varying float k;
   void main(){float t=fract(life+time*.9);k=t;vec3 p=position;
    float a=life*91.;p+=vec3(sin(a)*.18*(1.-t)+sin(time*3.+a)*.05*t,t*1.25,cos(a)*.18*(1.-t));
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.-t*.7)*scale*20.;}`,
  fragmentShader:`varying float k;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=smoothstep(.5,0.,d)*(1.-k);
   vec3 c=mix(vec3(1.,.72,.3),vec3(.9,.2,.04),k);gl_FragColor=vec4(c*a*.9,a);}`})
 const flames=new T.Points(g,mat);flames.position.y=.12;flames.frustumCulled=false;group.add(flames)
 return {group,light,flames}
}

function waterMesh(u){
 const group=new T.Group()
 const mat=new T.MeshStandardMaterial({color:0x1d3a40,roughness:.08,metalness:.4,transparent:true,opacity:.86})
 mat.onBeforeCompile=s=>{
  s.uniforms.time=u.time
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float time;'+GLSL_NOISE)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec2 q=vW.xz*1.3;float a=fbm(q+vec2(time*.25,time*.1)),b=fbm(q*1.7-vec2(time*.18,-time*.22));
 normal=normalize(normal+(viewMatrix*vec4(a-.5,0.,b-.5,0.)).xyz*.55);`)
 }
 for(const p of Z.water||[]){
  // Drawn in (x, -z) and turned up, so the surface faces the sky.
  const shape=new T.Shape();for(let i=0;i<p.length;i+=2)(i?shape.lineTo:shape.moveTo).call(shape,wx(p[i]),-wz(p[i+1]))
  const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2)
  const m=new T.Mesh(g,mat);m.position.y=-.06;m.receiveShadow=true;group.add(m)
 }
 return group
}

const moods={
 dusk:{sun:0xffbb7a,sunI:2.6,sky:0x8ea7c9,ground:0x3d2f22,hemi:.75,fog:0x3a3a44,bg:0x2b2c34,fire:26,exp:1.05,sunPos:[-22,24,-14]},
 night:{sun:0x8fa8ff,sunI:.55,sky:0x3a4a78,ground:0x141016,hemi:.42,fog:0x141a28,bg:0x0e121c,fire:55,exp:1.25,sunPos:[18,30,-20]},
 day:{sun:0xfff1dc,sunI:3.4,sky:0xbfd6f2,ground:0x5a4a36,hemi:1.0,fog:0x9aa8b4,bg:0x8796a3,fire:12,exp:.95,sunPos:[-14,34,-10]},
}

async function start(){
 const canvas=document.querySelector('canvas'),status=document.getElementById('status')
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 const scene=new T.Scene()
 const pm=new T.PMREMGenerator(renderer),env=new RoomEnvironment()
 scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.22;env.dispose();pm.dispose()
 const u={time:{value:0}}
 const loader=new T.TextureLoader()
 const load=async k=>{const t=await loader.loadAsync(CHIME_FILES['ground:'+k]);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const [road,dirt,meadow,forestT]=await Promise.all(['road','dirt','meadow','forest'].map(load))
 setFabric(await Promise.all([0,1,2,3].map(i=>loader.loadAsync(CHIME_FILES['surface'+i]))))
 if(/[?&#]hd\b/.test(location.href))await loadBodies(true)
 const mask=groundMask()
 scene.add(groundMesh(mask,groundMaterial(mask.tex,{road,dirt,meadow,forest:forestT},u)))
 const grassMesh=grass(mask,u,60000);scene.add(grassMesh)
 scene.add(forest(mask,u),shrubs(mask),stones(mask),waterMesh(u))
 const fire=campfire(u);scene.add(fire.group)
 const hemi=new T.HemisphereLight(0,0,1);scene.add(hemi)
 const sun=new T.DirectionalLight(0xffffff,1);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:90});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.radius=3;sun.shadow.normalBias=.03
 scene.add(sun,sun.target)
 // The player's hero and the zone's packs, posed as in the game.
 const grid=nav(1),me={x:Z.spawn[0],y:Z.spawn[1],a:2.4,speed:0}
 const actors=[]
 const place=(type,x,y,a)=>{const v=makeActor(type);v.space.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(v.space);const e={v,x,y,a,speed:0};actors.push(e);return e}
 const hero=place(1,me.x,me.y,me.a)
 for(const p of Z.packs)p.enemies.forEach((t,i)=>place(t,p.x+Math.cos(i*2.1)*16,p.y+Math.sin(i*2.1)*10,range(0,6)))
 let mood='dusk',width=379,quality='high'
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
 const composer=new EffectComposer(renderer)
 composer.addPass(new RenderPass(scene,camera))
 const bloom=new UnrealBloomPass(new T.Vector2(256,256),.42,.5,.86);composer.addPass(bloom)
 const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},amount:{value:1}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float amount;varying vec2 vUv;
   void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=smoothstep(.85,.25,length(d*vec2(1.1,1.25)));
    float l=dot(c.rgb,vec3(.3,.59,.11));
    vec3 g=mix(c.rgb,c.rgb*vec3(.92,.97,1.08),smoothstep(.45,0.,l)*amount);
    g=mix(vec3(l),g,1.+.08*amount);
    gl_FragColor=vec4(g*mix(1.,v*.55+.45,amount),c.a);}`})
 composer.addPass(grade);composer.addPass(new OutputPass())
 const setMood=k=>{
  mood=k;const m=moods[k]
  sun.color.setHex(m.sun);sun.intensity=m.sunI;hemi.color.setHex(m.sky);hemi.groundColor.setHex(m.ground);hemi.intensity=m.hemi
  scene.fog=new T.Fog(m.fog,56,92);scene.background=new T.Color(m.bg);fire.light.intensity=m.fire;renderer.toneMappingExposure=m.exp
  sun.userData.offset=m.sunPos
 }
 setMood('dusk')
 const resize=()=>{
  const W=innerWidth,H=innerHeight
  renderer.setSize(W,H);composer.setSize(W,H)
  const ratio=quality==='high'?Math.min(2,devicePixelRatio):1;renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio)
 }
 addEventListener('resize',resize);resize()
 const keys=new Set()
 addEventListener('keydown',e=>keys.add(e.key.toLowerCase()));addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 const bind=(id,cb)=>document.getElementById(id).onclick=e=>{cb(e.target);e.target.blur()}
 bind('mood',b=>{const order=['dusk','night','day'],k=order[(order.indexOf(mood)+1)%3];setMood(k);b.textContent={dusk:'暮色',night:'夜晚',day:'白天'}[k]})
 bind('zoom',b=>{width=width===379?300:width===300?470:379;b.textContent={379:'镜头：同游戏',300:'镜头：近',470:'镜头：远'}[width]})
 bind('grassBtn',b=>{grassMesh.visible=!grassMesh.visible;b.textContent=grassMesh.visible?'草：开':'草：关'})
 bind('quality',b=>{quality=quality==='high'?'low':'high';renderer.shadowMap.type=quality==='high'?T.PCFShadowMap:T.BasicShadowMap;bloom.enabled=quality==='high';resize();b.textContent=quality==='high'?'画质：高':'画质：低'})
 let last=performance.now(),frames=0,fpsAt=last,clock=0
 function draw(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;u.time.value=clock
  // WASD, same pace and walls as the game.
  let mx=(keys.has('d')||keys.has('arrowright'))-(keys.has('a')||keys.has('arrowleft')),my=(keys.has('s')||keys.has('arrowdown'))-(keys.has('w')||keys.has('arrowup'))
  const len=Math.hypot(mx,my)
  if(len){const step=84*dt;grid.move(me,step*mx/len,step*my*S/len);me.a=Math.atan2(mx,my);me.speed=84}else me.speed=0
  hero.x=me.x;hero.y=me.y;hero.a=me.a;hero.speed=me.speed
  for(const e of actors){e.v.space.position.set(wx(e.x),0,wz(e.y));e.v.pose(e.a,e.speed,clock+e.x*.01,dt,'',0)}
  const fl=1+Math.sin(clock*13)*.08+Math.sin(clock*7.3)*.06;fire.light.intensity=moods[mood].fire*fl
  fire.flames.material.uniforms.scale.value=renderer.getPixelRatio()*(innerHeight/720)*(379/width)
  const W=innerWidth,H=innerHeight,vw=width,vh=vw*H/W
  const cx=Math.min(MW-vw/2,Math.max(vw/2,me.x)),cy=Math.min(MH-vh/2,Math.max(vh/2,me.y-9))
  const a=wx(cx),b=wz(cy)
  Object.assign(camera,{left:-vw/(2*U),right:vw/(2*U),top:vh/(2*U),bottom:-vh/(2*U)});camera.updateProjectionMatrix()
  camera.position.set(a,S*62,b+Math.sqrt(1-S*S)*62);camera.lookAt(a,0,b)
  const o=sun.userData.offset;sun.position.set(a+o[0],o[1],b+o[2]);sun.target.position.set(a,0,b)
  composer.render(dt)
  frames++
  if(now-fpsAt>1000){status.textContent=Math.round(frames*1000/(now-fpsAt))+' 帧/秒 · WASD 移动';frames=0;fpsAt=now}
  requestAnimationFrame(draw)
 }
 window.stage={me,setMood,set width(v){width=v},get width(){return width},renderer}
 requestAnimationFrame(draw)
}
start().catch(e=>{document.getElementById('status').textContent=e.message;console.error(e)})
