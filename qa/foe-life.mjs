import assert from 'node:assert/strict'
import {Playbill} from '../src/playbill.js'
import {beasts} from '../src/encounters.js'
import '../src/lands.js'
import {zones} from '../src/world.js'
import {makeActor} from '../src/models.js'
import {studies,study} from '../src/bounty.js'
import {islandKit} from '../src/isle-craft.js'
import {shape} from '../src/core.js'

const game=new Playbill('H01R'),p=game.actor,m=p.scene.mobs[0]
Object.assign(m,{dummy:false,aggro:p.id})
const visible=()=>game.world.snapshot(p).units.find(u=>u.id===m.id)
const gaze=()=>visible()?.gaze
assert.equal(gaze(),p.id)
m.aggro=999999
assert.equal(gaze(),undefined)
m.aggro=p.id;m.dummy=true
assert.equal(gaze(),undefined)

Object.assign(m,{dummy:false,model:'crab',kind:'shell',elite:true})
assert(!visible().geode)
m.kind='crystal'
assert(visible().geode)

const islands=new Set(Object.values(zones).filter(z=>z.id>=40&&z.id<=51).flatMap(z=>z.packs.flatMap(q=>q.enemies)))
assert.equal(islands.size,14)
const rig=a=>a.mesh.skeleton.bones.flatMap(b=>[...b.position,...b.quaternion,...b.scale])
function pose(a,u,bearing,reduced=false){
 const notice=a.pose(0,0,2,1/30,'',0,u.dead,u,0,[],reduced,null,bearing)
 assert(rig(a).every(Number.isFinite),u.model)
 return notice
}
const triangles=a=>(a.mesh.geometry.index||a.mesh.geometry.attributes.position).count/3
let max=0
for(const key of [...islands,'hound','moss','soldier','moth','wind','mirror','acolyte','scribe']){
 const model=beasts[key][1],grade=islands.has(key) ? (key==='crystal'?2:1) : 0
 const a=makeActor(model,0,grade)
 const u={id:1,foe:true,aggressive:true,hp:100,mhp:100,model}
 if(grade){
  assert(islandKit(shape(model),model,grade))
  assert(!islandKit(shape(model),model,0))
  max=Math.max(max,triangles(a))
  assert(triangles(a)<=8000,key)
 }
 const bone=k=>a.space.getObjectByName(k)
 assert(pose(a,u,.8)>0,key)
 for(let i=0;i<30;i++)pose(a,u,.8)
 const left=bone('neck').rotation.y
 for(let i=0;i<30;i++)pose(a,u,-.8)
 assert(left-bone('neck').rotation.y>.4,key)
 if(bone('tail'))assert(Math.abs(bone('tail').rotation.x)<2,key)
 const healthy=rig(a)
 u.hp=10
 for(let i=0;i<30;i++)pose(a,u,-.8)
 const wounded=rig(a)
 assert(healthy.some((v,i)=>Math.abs(v-wounded[i])>.05),key)
 for(const flag of ['cast','stun','stagger','dummy','boss'])assert.equal(pose(a,{...u,[flag]:true},1),0)
 assert.equal(pose(a,u,1,true),0)
 for(let i=0;i<15;i++)pose(a,{...u,dead:true},1)
 const fallen=bone('hips').position.y
 assert(pose(a,{...u,id:2,hp:100},0)>0)
 assert(bone('hips').position.y>fallen,key)
 a.dispose()
}
assert.notEqual(islandKit('crab','crab',1),islandKit('crab','crab',2))
for(const model of ['whale','judge']){
 const a=makeActor(model)
 assert(triangles(a)<=25000)
 console.log(model,triangles(a))
 a.dispose()
}
const poses=new Map()
assert.equal(Object.keys(studies).length,8)
for(const [id,[type,key]] of Object.entries(studies)){
 const model=beasts[key][1],a=makeActor(model)
 const u={id:5,model,foe:true,elite:true,hp:100,mhp:100}
 const sample=(p,reduced=false)=>{
  u.study={id,p}
  pose(a,u,0,reduced)
  return rig(a)
 }
 const idle=sample(0)
 const load=sample(.36)
 const reduced=sample(.36,true)
 const distance=x=>Math.hypot(...x.map((v,i)=>v-idle[i]))
 assert(distance(load)>distance(reduced)&&distance(reduced)>0,id)
 assert.deepEqual(sample(.36),load,id)
 assert.notDeepEqual(sample(.57),load,id)
 if(poses.has(type))assert.notDeepEqual(poses.get(type),load,id)
 poses.set(type,load)
 assert.deepEqual(sample(1),idle,id)
 u.study={id,p:.55}
 assert(study(u))
 for(const flag of ['dead','stun','stagger','cast','pose','player'])assert(!study({...u,[flag]:true}))
 for(const p of [0,1,-1,NaN,Infinity])assert(!study({...u,study:{id,p}}))
 assert(!study({...u,model:'moss'}))
 assert(!study({...u,study:{id:'constructor',p:.5}}))
 a.dispose()
}
assert.equal(poses.size,4)
console.log('PASS visible target, gaze, wounds, fall, reuse, 8 independently sampled clips, 14 island entries, max triangles',max)
