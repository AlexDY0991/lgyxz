import * as T from 'three'
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js'
import {U,S,clamp} from './core.js'
import {impact} from './stone-drop.js'

// The crown and pavilion share a narrow girdle. Rotate alternate rings so
// the crown is made of triangular facets, not a stack of flat cylinders.
function cut(soul){
 const n=soul?6:8,points=[]
 const rings=soul?
  [[-1.57,0],[-.73,.64],[-.52,.69],[.61,.66],[.84,.59],[1.59,0]]:
  [[-.92,0],[-.42,.63,.5],[-.06,1],[.045,1],[.36,.78,.5],[.56,.387]]
 for(const [y,r,offset=0] of rings){
  for(let i=0;i<(r?n:1);i++){
   const a=(i+offset)*Math.PI*2/n
   points.push(new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r))
  }
 }
 const geo=new ConvexGeometry(points),{normal,position}=geo.attributes
 // Derive the interior ray intersection planes from the cut itself.
 const planes=[]
 for(let i=0;i<position.count;i+=3){
  const v=new T.Vector3().fromBufferAttribute(normal,i)
  const plane=new T.Vector4(v.x,v.y,v.z,v.dot(new T.Vector3().fromBufferAttribute(position,i)))
  if(!planes.some(p=>p.clone().sub(plane).lengthSq()<1e-9))planes.push(plane)
 }
 return {geo,planes}
}

const vertexShader=`
 varying vec3 pos,facet,world;
 varying mat3 axes;
 void main(){
  pos=position;
  facet=normal;
  axes=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
  vec4 w=modelMatrix*vec4(pos,1.);
  world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
 }`

// Trace a refracted ray through the actual back facets, including internal
// reflection. No transparent sorting, per-drop render target or scene copy.
const fragmentShader=`
 varying vec3 pos,facet,world;
 varying mat3 axes;
 uniform vec4 planes[FACES];
 uniform sampler2D sky;
 uniform vec3 key,source,tint,absorb,flashPos,flash;
 uniform float strength;
 uniform bool simple;
 vec3 sampleLight(vec3 d){
  vec2 uv=vec2(atan(d.z,d.x)*.159155+.5,asin(clamp(d.y,-1.,1.))*.31831+.5);
  vec3 env=texture2D(sky,uv).rgb;
  // Small, bright openings above darker walls. A narrow highlight should
  // sweep over the stone instead of bleaching the entire upper hemisphere.
  float band=sin(12.*d.x+6.*d.y-4.*d.z);
  env*=.21+1.35*smoothstep(.24,.92,band);
  env+=vec3(3.,3.4,4.)*smoothstep(.94,1.,band)*max(.0,d.y);
  float sun=pow(max(0.,dot(source,d)),64.);
  float rim=pow(max(0.,dot(d,normalize(vec3(.8,.5,-.3)))),28.);
  return env*strength+key*sun*7.+vec3(.64,.79,1.)*rim*3.;
 }
 void main(){
  vec3 eye=normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)-.14*axes*pos);
  vec3 N=normalize(axes*facet);
  vec3 R=reflect(-eye,N);
  vec3 ray=refract(-eye*axes,facet,.60);
  vec3 p=pos,fire=vec3(0.);
  float path=0.;
  for(int b=0;b<3;b++){
   float travel=9.;
   vec3 hit=vec3(0.);
   for(int i=0;i<FACES;i++){
    vec4 plane=planes[i];
    float den=dot(plane.xyz,ray);
    if(den>.0001){
     float t=(plane.w-dot(plane.xyz,p))/den;
     if(t<travel){travel=t;hit=plane.xyz;}
    }
   }
   path+=travel;
   p+=ray*travel;
   vec3 transmitted=refract(ray,-hit,1.66667);
   bool outside=dot(transmitted,transmitted)>.01;
   ray=reflect(ray,hit);
   if(outside||b==2||simple){
    vec3 d=axes*(outside?transmitted:ray);
    // The dark lower hemisphere picks up a narrow reflected horizon.
    vec3 bounced=sampleLight(d)+vec3(.75,.58,.34)*exp(-abs(d.y)*13.);
    fire=(bounced+.045)*exp(-absorb*path*.58)*2.6;
    break;
   }
  }
  float fresnel=pow(1.-clamp(dot(N,eye),0.,1.),4.);
  vec3 spot=flashPos-world;
  float glint=pow(max(0.,dot(R,normalize(spot))),13.);
  vec3 reflected=sampleLight(R)+flash*(.38+glint*5.)/(1.+dot(spot,spot));
  vec3 col=fire+tint*(.035+.11*max(N.y,0.))+reflected*(.085+.83*fresnel);
  col+=key*.055*pow(max(dot(N,source),0.),4.);
  gl_FragColor=vec4(col/(1.+col*.36),1.);
  #include <colorspace_fragment>
 }`

function jewel(stage,soul){
 const {geo,planes}=cut(soul)
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,defines:{FACES:planes.length},uniforms:{
  planes:{value:planes},sky:{value:stage.scene.environment},
  source:{value:new T.Vector3()},key:{value:new T.Color()},strength:{value:1},simple:{value:false},
  flashPos:{value:stage.spark.position},flash:{value:new T.Color()},
  absorb:{value:soul?new T.Vector3(1.38,2.9,.12):new T.Vector3(.05,1.36,4.42)},
  tint:{value:new T.Color(soul?0x7434ff:0xff800a)}
 }})
 return {geo,mat}
}

// Project light onto the floor in world space. The footprint spreads as
// the stone rises. Its depth test keeps the light behind boots and bodies.
function spill(soul){
 return new T.ShaderMaterial({
  uniforms:{light:{value:new T.Color(soul?0xb48aff:0xffb236)},time:{value:0},energy:{value:0}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 at;
   void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 at;uniform vec3 light;uniform float time,energy;
   void main(){
    float r=length(at),a=atan(at.y,at.x);
    float l=cos(7.*a+time+.6*sin(4.*a-time*1.3));
    float hot=exp(-13.*r*r)*(.32+.24*pow(abs(l),7.));
    float edge=.29*exp(-56.*abs(r-.24-.09*l-.11*sin(3.*a)))*smoothstep(.18,.84,l);
    gl_FragColor=vec4(light,energy*(hot+edge));
    #include <colorspace_fragment>
   }`
 })
}

function body(stage,cut,soul){
 const root=new T.Group(),stone=new T.Group()
 const mesh=new T.Mesh(cut.geo,cut.mat)
 mesh.castShadow=true
 stone.add(mesh)
 if(soul)for(const side of [-1,1]){
  const shard=mesh.clone()
  shard.scale.setScalar(side<0?.51:.44)
  shard.rotation.set(.26,side*.71,-side*.49)
  shard.position.set(side*.68,-.55,side*.26)
  stone.add(shard)
 }
 const shade=new T.Mesh(stage.plane,stage.contacts)
 const light=new T.Mesh(stage.plane,spill(soul))
 for(const floor of [light,shade])floor.rotation.x=-Math.PI*.5
 light.position.y=.027;shade.position.y=.021;light.renderOrder=2
 root.add(stone,shade,light)
 stage.scene.add(root)
 return {root,stone,shade,light}
}

export function poseStone(item,soul,age,motion,danger,low){
 const {stone,light,shade}=item
 const t=motion?age-impact:1,k=Math.min(1,Math.max(0,1+t/impact))
 const jump=4*k*(1-k)
 const bounce=t>0&&t<.26?Math.sin(t/.26*Math.PI):0
 const settle=t<0?0:Math.exp(-6*t)
 const float=motion&&!low?.072*Math.sin(3.1*t):0
 stone.position.y=(soul?1.64:1.03)+float+jump*(danger?1.25:3.7)+bounce*.69
 const turn=motion?1.38*t:0
 stone.rotation.set((soul?-.08:-.27)+jump*1.8+.16*Math.sin(turn*1.9),
   turn+.4+jump*.9,(soul?-.19:.14)+.15*Math.sin(turn*2.4)-.34*bounce,'ZXY')
 shade.scale.setScalar(2.35+jump*.66)
 light.visible=!danger&&!low
 light.scale.setScalar(5.6+settle*1.2)
 light.material.uniforms.time.value=turn*4
 light.material.uniforms.energy.value=(1-jump*.82)*(.8+settle*1.65)
 return k
}

export class StoneStage{
 constructor(){this.pools=[[],[]];this.cuts=[]}
 paint(stage,danger,low){
  const used=[0,0],motion=!stage.detail.reduced
  for(const s of stage.stones.live.values()){
   const {x,y,origin}=s.drop
   if(s.age<0||x<stage.x-60||y<stage.y-60||x>stage.x+stage.W/stage.scale+60||y>stage.y+stage.H/stage.scale+60)continue
   const idx=s.gem.soul?1:0,pool=this.pools[idx]
   const cut=this.cuts[idx]??=jewel(stage,idx)
   if(!used[idx]){
    const u=cut.mat.uniforms
    u.source.value.subVectors(stage.sun.position,stage.sun.target.position).normalize()
    u.key.value.copy(stage.sun.color).multiplyScalar(stage.sun.intensity*.38)
    u.strength.value=stage.scene.environmentIntensity*.58
    u.flash.value.copy(stage.spark.color).multiplyScalar(stage.spark.intensity)
    u.simple.value=low
   }
   const item=pool[used[idx]++]??=body(stage,cut,idx)
   item.root.visible=true
   const k=poseStone(item,idx,s.age,motion,danger,low)
   item.root.position.set((origin.x+(x-origin.x)*k)/U,0,(origin.y+(y-origin.y)*k)/(U*S))
   item.root.scale.setScalar((idx?.32:.40)*(danger?.7:1)*clamp(3.1/stage.scale,.76,1.23))
  }
  for(let i=0;i<2;i++){
   const pool=this.pools[i]
   for(let j=used[i];j<pool.length;j++)pool[j].root.visible=false
   // Reuse typical piles; release excess objects after exceptional drops.
   while(pool.length>Math.max(4,used[i])){
    const item=pool.pop()
    item.root.removeFromParent()
    item.light.material.dispose()
   }
  }
 }
}
