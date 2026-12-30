import assert from 'node:assert/strict'
import {SpellLayer} from '../src/sorcery.js'
import {weaponJoint} from '../src/combat-strokes.js'
import {setFabric} from '../src/models.js'
import {playable} from '../src/core.js'
import {finishView,bindPhase,respond,substance,contactSound} from '../src/strike-response.js'
import {makeActor} from '../src/models.js'
import {beasts} from '../src/encounters.js'
for(const third of [true,false]){
 let prev=0
 for(let i=0;i<=1000;i++){
  const t=i/1000,p=bindPhase(t,third)
  assert(p>=prev-1e-9&&p<=t+1e-9)
  if(t<.34||t>=.85)assert.equal(p,t)
  prev=p
 }
 const at=third?.4:.13/.38
 assert.equal(bindPhase(at+.075,third),at)
}
const dummy=(yaw,bearing,u={},age=.075,reverse=false)=>{
 const angles=()=>({x:0,y:0,z:0})
 const b={hips:{rotation:angles(),position:angles()},chest:{rotation:angles()},neck:{rotation:angles()}}
 respond(b,{a:bearing,w:2,age,reverse},yaw,u)
 return b.chest.rotation
}
const L=dummy(0,-Math.PI/2),R=dummy(0,Math.PI/2)
assert(L.z>0&&L.z===-R.z)
assert(Math.abs(dummy(.8,.8+Math.PI/2).z-R.z)<1e-8)
assert(dummy(0,0).x>0&&dummy(0,Math.PI).x<0)
assert(dummy(0,0,{boss:true}).x<dummy(0,0,{elite:true}).x)
assert(dummy(0,0,{},.075,true).y<0)
assert(dummy(0,0,{},.26).x<0)
assert.equal(dummy(0,0,{},.35).x,0)
const types=new Set(Object.values(beasts).map(m=>m[1]))
for(const model of types){
 const a=makeActor(model),u={foe:true,model,id:1}
 const pose=(blow,reduced=false)=>{
  a.pose(.23,0,.1,0,'',0,0,u,0,[],reduced,blow)
  a.space.updateMatrixWorld(true)
  return a.mesh.skeleton.bones.flatMap(b=>b.matrixWorld.elements)
 }
 const base=pose(),k={w:2,age:.08,a:2.2}
 for(let j=0;j<5;j++)assert(pose(k).every(Number.isFinite))
 const reset=pose(null)
 assert(reset.every((v,i)=>Math.abs(base[i]-v)<1e-6),model+' retained bend')
 assert.deepEqual(pose(k,true),reset)
 a.dispose()
}
const sounds=new Set()
for(const model of ['soldier','hound','crab','mirror','elk']){
 const list=[],bells={active:true,ctx:{currentTime:0},gates:{},voice(...args){list.push(args)}}
 for(let i=0;i<17;i++)contactSound(bells,{heavy:true},model,.85)
 assert.equal(list.length,2)
 for(const [f,t,g,offset,,end] of list)assert(f>0&&t<.4&&g>0&&g<.4&&offset>=0&&end>0)
 sounds.add(JSON.stringify(list))
 bells.ctx.currentTime=.13
 contactSound(bells,{silent:true},model,1)
 bells.active=false;contactSound(bells,{},model,1)
 assert.equal(list.length,2)
}
assert.equal(sounds.size,5)
assert.equal(substance('wyrm.ice'),'glass')
console.log('PASS',types.size,'foe rigs, reset, reduced motion, direction, phase and five gated impact sounds')

setFabric([])
for(const id of playable){
 const a=makeActor(id),joint=weaponJoint(id)
 assert.ok(a.space.getObjectByName(joint),id+' missing weapon')
 if([1,11,12].includes(id))assert.equal(joint,'heldL')
 a.dispose()
}
const shot={id:1,x:42,y:11,start:3},focus={x:1,y:1}
const subject=()=>({clock:3.072,finisher:shot})
const f={me:{id:1,x:1,y:1}}
assert.ok(finishView(subject(),f,focus).zoom>1.08)
for(const change of [{boss:1},{tale:true},{peers:[{id:1},{id:2}]},{me:{...f.me,speed:55}},{threats:[{}]},{duel:true}]){
 const e=subject()
 assert.equal(finishView(e,{...f,...change},focus),null)
 assert.equal(finishView(e,f,focus),null)
}
assert.equal(finishView(subject(),f,focus,true),null)
assert.equal(finishView(subject(),f,{...focus,near:{}}),null)
assert.equal(finishView({...subject(),clock:3.35},f,focus),null)
console.log('PASS all weapon hands and third-strike camera exits')

// Observe where the actual canvas path places the arrowhead on release.
// No real WebGL context is needed to check timing and layer ownership.
function paint(event,{warning=false,reduced=false,foe=false,floor=false}={}){
 const layer=new SpellLayer(),me={id:1,player:true,x:0,y:0,foe}
 const vis={me,actors:new Map([[1,me]]),screen:()=>[50,50],scale:1,W:800,H:368,
  frame:{threats:warning?[{}]:[]},view:{quality:'high'},reduced}
 const shifts=[]
 let draws=0,depth=0
 const g=new Proxy({
  save(){depth++},restore(){depth--},translate(x,y){shifts.push(x)},
  fill(){draws++},stroke(){draws++},
  createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})
 },{get:(o,k)=>o[k]??(()=>{})})
 assert.ok(layer.add({source:1,x:0,y:0,a:0,r:24,...event}))
 globalThis.document={createElement:()=>({getContext:()=>g})}
 try{layer.draw(vis,g,floor,.05)}finally{delete globalThis.document}
 assert.equal(depth,0)
 return {shifts,draws}
}
const flight={type:'bolt',to:{x:138,y:0}}
for(const key of ['H02Q','H09Q','H09X'])assert.ok(paint({...flight,key}).shifts.includes(138))
for(const other of [{basic:9},{basic:2},{key:'H08Q'}])assert.ok(!paint({...flight,...other}).shifts.includes(138))
const dawn={key:'H09R',type:'nova'}
for(const opt of [{warning:true},{reduced:true}]){
 assert.equal(paint(dawn,opt).draws,0)
 assert.ok(paint({...dawn,type:'cast'},{...opt,floor:true}).draws>0)
}
assert.ok(paint(dawn).draws>0)
assert.ok(paint(dawn,{warning:true,foe:true}).draws>0)
console.log('PASS three instant rays, three moving projectiles, friendly Dawnfield and hostile warnings')

// The crown stays clear of the ground as the animal folds. Record bone
// heights in unscaled rig units so changing the boss scale cannot pass this.
for(const fps of [20,60]){
 const stag=makeActor('stag')
 const height=name=>stag.space.getObjectByName(name).matrixWorld.elements[13]/stag.size
 const sample=(t,dead)=>{
  stag.pose(-.53,0,t,1/fps,'',0,dead,{foe:true,boss:true,dead,hp:dead?0:100,mhp:100},0,[])
  stag.space.updateMatrixWorld(true)
 }
 sample(0,false)
 for(let i=1;i<=fps;i++){
  sample(i/fps,true)
  for(const part of ['pawfL','pawfR','pawbL','pawbR'])assert.ok(height(part)>0,part+' penetrated the floor')
  assert.ok(height('shrine')>height('hips')+.72)
  if(i===Math.round(fps*.45)){
   assert.ok(height('calffL')<height('calfbL')-.09)
   assert.ok(height('hips')>.435)
  }
 }
 assert.ok(height('hips')<.4&&height('hips')>.34)
 sample(1.1,false)
 assert.ok(height('hips')>.76)
 stag.dispose()
}
console.log('PASS stag kneel, crown height, feet and recovery at 20 and 60 fps')
