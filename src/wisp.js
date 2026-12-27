// 拾光 • A local clockwork familiar. No combat entity, target, path or loot rights.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const gold=0xe4a84b,edge=0xffe8a7,ink=0x16333f,jade=0x188988
const tau=2*Math.PI
function pieces(group,bright=false){
 const parts=[]
 const add=(geometry,color,x,y,z,rz=0,rx=0)=>{
  const g=geometry.index?geometry.toNonIndexed():geometry
  g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z)
  const rgb=new Float32Array(g.attributes.position.count*3),c=new T.Color(color)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)
 }
 return {add,finish(){
  const mat=bright?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,metalness:.56,roughness:.32})
  const mesh=new T.Mesh(mergeGeometries(parts),mat)
  group.add(mesh)
  return mesh
 }}
}
export function lantern(){
 const space=new T.Group(),frame=pieces(space),light=pieces(space,true)
 const gem=(r,h)=>new T.OctahedronGeometry(1).scale(r,h,r)
 const ring=(r,t)=>new T.TorusGeometry(r,t,6,36)
 // Two brass rails, a dark enamel dial and twelve hour marks.
 frame.add(new T.CylinderGeometry(.292,.292,.16,32),ink,0,0,0,0,Math.PI/2)
 for(const [r,t,c,z] of [[.298,.026,gold,.07],[.24,.009,edge,.09],[.17,.017,gold,.106],[.29,.014,gold,-.073]])
  frame.add(ring(r,t),c,0,0,z)
 for(let i=0;i<12;i++){
  const a=i*tau/12
  frame.add(gem(.014,i%3?.02:.039),edge,-.209*Math.sin(a),.209*Math.cos(a),.095,a)
 }
 for(const s of [-1,1]){
  frame.add(gem(.111,.172),gold,0,s*.323,0)
  frame.add(gem(.062,.12),jade,0,s*.322,.066)
  frame.add(gem(.038,.08),edge,s*.07,.386,0,-s*.42)
  light.add(new T.CylinderGeometry(s===1?.107:.017,s===1?.017:.107,.12,6),0x76fff9,0,s*.06,.134)
 }
 frame.add(ring(.084,.019),gold,0,.49,0)
 light.add(gem(.049,.083),0xbafffc,0,-.478,.016)
 frame.finish();light.finish()
 const wing=new T.Group(),feathers=pieces(wing)
 for(let i=0;i<3;i++){
  const l=.52-i*.069
  for(const [y,r,c,z] of [[0,.094,gold,0],[.003,.073,i===0?jade:ink,.028],[.003,.02,edge,.071]]){
   const f=new T.Shape()
   f.moveTo(0,0);f.quadraticCurveTo(.15,r*1.8,l,r*1.48)
   f.quadraticCurveTo(l*.50,-r*1.17,0,0)
   feathers.add(new T.ExtrudeGeometry(f,{steps:1,depth:.028,bevelEnabled:false,curveSegments:6}),c,.03,.088-i*.09+y,z-i*.01,.23-i*.39)
  }
 }
 feathers.add(gem(.066,.105),gold,.044,0,.077)
 feathers.finish()
 const twin=wing.clone();twin.scale.x=-1
 wing.position.x=.266;twin.position.x=-.266;space.add(wing,twin)
 return {space,flap(t){
  const rise=Math.sin(t*6.2)*.29+.11
  wing.rotation.z=rise;twin.rotation.z=-rise
  wing.rotation.y=.2;twin.rotation.y=-.2
 }}
}
export function followLight(stage,me,dt,snap){
 if(!me?.wisp){
  stage.lightPet?.space.removeFromParent()
  return
 }
 const pet=stage.lightPet??=lantern(),o=pet.space
 const t=stage.detail.reduced?0:stage.clock,first=!o.parent
 if(first)stage.scene.add(o)
 const dest=stage.actors.get(me.id)?.group.position
 if(!dest){o.visible=false;return}
 o.visible=true
 // Keep it at shoulder height, offset to one side of the name and the floor cues.
 const x=dest.x+1.01,z=dest.z-.32
 const k=first||snap||Math.hypot(x-o.position.x,z-o.position.z)>1.7?1:1-Math.exp(-dt*7)
 o.position.x+=(x-o.position.x)*k;o.position.z+=(z-o.position.z)*k
 o.position.y=1.17+.075*Math.sin(t*3)
 o.rotation.set(-.57,-.2+.2*Math.sin(t*1.8),.05*Math.sin(t*3))
 o.scale.setScalar(.64)
 pet.flap(t)
}
