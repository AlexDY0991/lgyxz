/** People of the towns as solid, moving bodies. Every one of them was a flat
 * picture; now the picture is raised into a body (relief.js, from the numbers in
 * folk.json) and hung on bones, so that they breathe, shift their weight, let
 * their keys and lanterns swing and walk. The faces stay the painter's.
 *
 * All numbers are points of the 384 x 576 picture: x, y down, and z towards
 * whoever looks at it. */
import * as T from 'three'
import {cel} from './toon.js'
import {NPC_HEIGHT} from './npcs.js'
import RELIEF from './folk.json' with {type:'json'}
import {relief} from './relief.js'
const GROUND=562,K=NPC_HEIGHT/540,MID=192
const PEOPLE=Object.fromEntries(Object.entries(RELIEF).map(([art,o])=>[art,relief(o,{K,MID,GROUND})]))
const halos=new Map()
function halo(color){
 if(halos.has(color))return halos.get(color)
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),a=g.createRadialGradient(32,32,1,32,32,31)
 a.addColorStop(0,`rgba(${color},.6)`);a.addColorStop(.25,`rgba(${color},.2)`);a.addColorStop(1,`rgba(${color},0)`);g.fillStyle=a;g.fillRect(0,0,64,64)
 const m=new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 // Tested against the scene as if it hung a little nearer, so that the body
 // carrying the light does not cut it in half and a pillar in front still does.
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
  vec4 near=projectionMatrix*(mvPosition+vec4(0.,0.,.7,0.));gl_Position.z=near.z/near.w*gl_Position.w;`)}
 halos.set(color,m);return m
}
export const solid=art=>!!PEOPLE[art]
const built=new Map(),skins=new Map()
function prepare(art){
 if(!built.has(art)){const image=skins.get(art)?.map.image;if(!image)return null;built.set(art,PEOPLE[art].shell(image))}
 return built.get(art)
}
function skin(art,link){
 if(!skins.has(art)){
  const q={};q.ready=new Promise(done=>{q.map=new T.TextureLoader().load(link('folk'+art.slice(3)),done,undefined,()=>{q.lost=true;skins.delete(art);done(null)})})
  q.map.colorSpace=T.SRGBColorSpace;q.map.anisotropy=8;skins.set(art,q)
 }
 return skins.get(art)
}
/** Paint and body, both before anybody has to look at them. */
export const askSkin=(art,link)=>skin(art,link).ready.then(v=>{if(v)prepare(art);return v})
export const raised=art=>built.has(art)
/** One person. `pose(dt,t,{yaw,moving,pace})`: yaw is where the body faces,
 * around the upright, 0 = at you; it only ever strays a little from there. */
export function makeFolk(art,link){
 const p=PEOPLE[art],paint=skin(art,link),geometry=prepare(art)||new T.BufferGeometry(),bones={},list=[],rest={}
 for(const [name,at] of Object.entries(p.bones)){
  const b=new T.Bone(),[parent,x,y,z]=at,up=parent&&p.bones[parent].slice(1);b.name=name
  b.position.set((x-(up?up[0]:MID))*K,((up?up[1]:GROUND)-y)*K,(z-(up?up[2]:0))*K);if(parent)bones[parent].add(b)
  bones[name]=b;list.push(b);rest[name]=b.position.clone()
 }
 const flame={value:1},material=new T.MeshStandardMaterial({map:paint.map,roughness:.86,metalness:0,side:T.DoubleSide})
 material.onBeforeCompile=s=>{
  s.uniforms.flame=flame
  s.vertexShader='attribute vec3 glow;varying vec3 vGlow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGlow=glow;')
  s.fragmentShader='uniform float flame;varying vec3 vGlow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*flame*vGlow;')
  cel(s)
  // The paint already has its light and shade in it: full sun must not bleach
  // it, and night must not grey it.
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{
   vec3 W=vec3(.3,.59,.11);float P=max(.02,dot(diffuseColor.rgb,W)),L=dot(max(outgoingLight-totalEmissiveRadiance,vec3(0.)),W)/P;
   float k=L<1.?L:1.+.34*(1.-exp(-(L-1.)*1.4));vec3 kept=diffuseColor.rgb*k;
   kept=mix(vec3(dot(kept,W)),kept,1.12);
   outgoingLight=mix(outgoingLight*k/max(L,.01),kept,.6)+totalEmissiveRadiance*.8;
  }
  #include <opaque_fragment>`)
 }
 material.customProgramCacheKey=()=>'townsfolk'
 // Edges are the picture's own, hair and fringes too.
 material.alphaTest=.42;material.alphaToCoverage=true
 const mesh=new T.SkinnedMesh(geometry,material),space=new T.Group()
 mesh.add(bones.base);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(list));mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;space.add(mesh)
 if(!geometry.index)paint.ready.then(()=>{const g=prepare(art);if(g)mesh.geometry=g})
 bones.neck.scale.setScalar(p.head);const halos=[]
 // The warm air round a light that is carried about.
 for(const [on,x,y,z,size,color] of p.lamps){
  const at=p.bones[on],glow=new T.Sprite(halo(color));glow.position.set((x-at[1])*K,(at[2]-y)*K,(z-at[3])*K);glow.scale.setScalar(size);glow.renderOrder=3;bones[on].add(glow);halos.push([glow,size])
 }
 let yaw=null,stride=0,go=0,own=Math.random()*9
 const turn=(n,x=0,y=0,z=0)=>bones[n]?.rotation.set(x,y,z)
 const pose=(dt,t,{yaw:want=0,moving=false,pace=62}={})=>{
  t+=own;const near=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
  if(yaw===null)yaw=want;yaw+=near(yaw,want)*(1-Math.exp(-dt*(moving?9:3.2)))
  go+=((moving?1:0)-go)*(1-Math.exp(-dt*8));stride+=dt*pace*.145*(moving?1:.4)
  const head=.05*Math.sin(t*.31)
  const breath=Math.sin(t*1.75),sway=Math.sin(t*.62)*(1-go),s=Math.sin(stride),c=Math.cos(stride)
  space.rotation.y=yaw
  bones.hips.position.copy(rest.hips);bones.hips.position.y+=.022*Math.abs(c)*go-.012*go;bones.hips.position.x+=.014*sway
  turn('hips',.03*go,.07*s*go,.012*sway);turn('chest',.045*go+.012*breath,-.12*s*go+.03*Math.sin(t*.47)*(1-go),-.02*sway)
  turn('neck',(p.tilt)-.03*go-.014*breath+.03*Math.sin(t*.53),head*.72,.035*Math.sin(t*.39)*(1-go));bones.chest.rotation.y+=head*.2
  for(const [k,d] of [['R',1],['L',-1]]){
   const q=d*s,lift=Math.max(0,d*c)
   turn('thigh'+k,-.26*q*go,0,-.014*sway);turn('calf'+k,(.1+.5*lift)*go,0,0);turn('foot'+k,(.12*q-.16*lift)*go,0,0)
   turn('skirt'+k,Math.min(.1,-.34*q)*go+.012*breath,0,-d*(.03*go+.006*breath))
  }
  p.act({turn,bones,rest,t,go,s,c,breath,sway,dt})
  flame.value=1+.09*Math.sin(t*7.3)+.07*Math.sin(t*11.9+1)
  for(const [g,size] of halos)g.scale.setScalar(size*(.92+.1*flame.value+.03*Math.sin(t*2.3)))
 }
 return {skin:paint,space,mesh,material,bones,pose,height:NPC_HEIGHT,dispose(){material.dispose()}}
}
