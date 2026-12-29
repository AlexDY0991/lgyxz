/** The body of a 碎影 (swarm.js): a drop of spilt night with two lit eyes,
 * a flame of a tail and three chips of a broken bell going round it. Dozens
 * can be on the screen, so all of them share one geometry and one set of
 * materials for each colour; only the body's own material is copied, since a
 * struck one flashes by itself. */
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const tints=[0xffb35c,0x7fdcff,0xb79aff,0x9be08a,0xff7f6a]
const kits=new Map()
let shape
function geometry(){
 if(shape)return shape
 // The drop, in rings from the floor to the tip of the tail.
 const ring=[[.02,0],[.24,.02],[.34,.09],[.35,.2],[.3,.33],[.225,.45],[.16,.57],[.105,.7],[.055,.85],[.004,1.04]].map(p=>new T.Vector2(...p))
 const drop=new T.LatheGeometry(ring,14),P=drop.attributes.position,c=[]
 for(let i=0;i<P.count;i++){
  const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=Math.max(0,y-.34)/.7
  // Lobes at the foot, the tail blown back.
  const a=Math.atan2(x,z),wave=1+(y<.16?.2*Math.cos(a*6):.1*k*Math.cos(a*4+y*9))
  P.setXYZ(i,x*wave+.07*Math.sin(k*5)*k,y,z*wave-.42*k*k)
  c.push(k)
 }
 drop.computeVertexNormals()
 // Slanted, and turned up a little: they are looked at from above.
 const eye=s=>{const g=new T.SphereGeometry(1,8,6);g.scale(.079,.031,.028);g.rotateZ(s*.5);g.rotateX(-.55);g.translate(s*.128,.345,.262);return g}
 // An old gilded bell split into three slivers, moulded into the brow.
 // The cracks share the lit eye mesh, including at full swarm density.
 const crack=i=>{
  const g=new T.OctahedronGeometry(.065)
  g.scale(.25,.93,.17);g.rotateZ(i*.65);g.rotateX(-.51)
  g.translate(i*.056,.472-.016*Math.abs(i),.219)
  return g
 }
 const eyes=mergeGeometries([eye(-1).toNonIndexed(),eye(1).toNonIndexed(),crack(-1),crack(0),crack(1)])
 const chip=i=>{const g=new T.OctahedronGeometry(.07),a=i*2.1;g.scale(.66,2.02,.39);g.rotateY(a*2);g.translate(.43*Math.sin(a),.3+.09*i,.43*Math.cos(a));return g}
 const chips=mergeGeometries([0,1,2].map(chip))
 return shape={drop,eyes,chips,lift:c}
}
function kit(n){
 if(kits.has(n))return kits.get(n)
 const {drop,lift}=geometry(),tint=new T.Color(tints[n]||tints[2]),night=new T.Color(0x07060f),body=drop.clone(),data=new Float32Array(lift.length*3)
 lift.forEach((k,i)=>night.clone().lerp(tint,Math.min(1,k*k*1.5)).toArray(data,i*3))
 body.setAttribute('color',new T.BufferAttribute(data,3))
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:0})
 const glow=new T.MeshBasicMaterial({color:tint.clone().lerp(new T.Color(0xffffff),.22),toneMapped:false})
 const rim=new T.MeshBasicMaterial({color:tint,side:T.BackSide,transparent:true,opacity:.44,depthWrite:false,toneMapped:false})
 const k={body,skin,glow,rim};kits.set(n,k);return k
}
export function makeShard(model){
 const k=kit(+model.slice(5)||0),{eyes,chips}=geometry()
 const space=new T.Group(),lean=new T.Group(),skin=k.skin.clone()
 const mesh=new T.Mesh(k.body,skin),rim=new T.Mesh(k.body,k.rim),eye=new T.Mesh(eyes,k.glow),orbit=new T.Mesh(chips,k.glow)
 rim.scale.set(1.052,1.021,1.052);rim.position.y=-.015;rim.renderOrder=-1
 lean.add(rim,mesh,eye);space.add(lean,orbit)
 let run=0
 const pose=(yaw,speed,sec,dt,action='',phase=0,dead,unit,flinch=0)=>{
  space.rotation.y=yaw
  run+=(Math.min(1,speed/40)-run)*(1-Math.exp(-dt*10))
  // It hops along; before a bite it sits down, then throws itself forward.
  const hop=Math.abs(Math.sin(sec*9.4)),wind=action==='wind'?phase:0
  const crouch=wind?Math.sin(Math.min(1,wind/.7)*Math.PI/2)*(wind<.7?1:Math.max(0,1-(wind-.7)/.12)):0,leap=wind>.7?Math.sin((wind-.7)/.3*Math.PI):0
  const s=1+.07*Math.sin(sec*5.1)*(1-run)+(hop-.5)*.2*run-.34*crouch+.24*leap
  const w=1/Math.sqrt(Math.max(.4,s))
  lean.scale.set(w,s,w);lean.position.set(0,.05+hop*.2*run+leap*.32,leap*.34)
  lean.rotation.x=.3*run+.5*leap-.22*crouch-flinch*.8
  eye.scale.y=Math.sin(sec*1.3+yaw)>.985?.12:1
  orbit.rotation.y=sec*2.4+1.5*leap;orbit.rotation.z=.33*Math.sin(sec*2.8)-.5*crouch;orbit.position.y=.05+.05*Math.sin(sec*3.3)+hop*.12*run
  if(dead){lean.scale.multiplyScalar(.01);orbit.scale.setScalar(.01)}else orbit.scale.setScalar(1)
 }
 return {space,pose,mesh,size:.74,inks:[rim],setScale(){},dispose(){skin.dispose();space.removeFromParent()}}
}
