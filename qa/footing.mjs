import assert from 'node:assert/strict'
import {Vector3,Quaternion} from 'three'
import {makeActor,setFabric} from '../src/models.js'
import {playable} from '../src/core.js'
import {footfalls} from '../src/impact-art.js'

setFabric([])
let peak=0,lean=0,cases=0
const pos=(a,k)=>a.space.getObjectByName(k).getWorldPosition(new Vector3())
const rot=(a,k)=>a.space.getObjectByName(k).getWorldQuaternion(new Quaternion()).normalize()
for(const id of playable){
 const normal=makeActor(id),original=makeActor(id)
 for(const fps of [20,60]){
  const dt=1/fps
  let t=0,depth=0
  const sample=(speed,pose='',phase=0)=>{
   t+=dt
   for(const a of [normal,original]){
    a.pose(.52,speed,t,dt,pose,phase,0,{},0,[],a===original)
    a.space.updateMatrixWorld(true)
   }
   const diff=k=>pos(normal,k).distanceTo(pos(original,k))
   const drop=pos(original,'hips').y-pos(normal,'hips').y
   for(const k of ['footL','footR']){
    peak=Math.max(peak,diff(k))
    assert(rot(original,k).angleTo(rot(normal,k))<1e-5)
   }
   assert.deepEqual(normal.space.position.toArray(),[0,0,0])
   cases++
   return drop
  }
  for(let i=0;i<fps*.55;i++)sample(58)
  for(let i=0;i<fps*.5;i++)depth=Math.max(depth,sample(0))
  assert(depth>.06&&depth<.18,id+' drop '+depth)
  assert.equal(sample(0),0)
  for(const action of ['attack','attack2','attack3']){
   const frames=Math.round(fps*(action==='attack3'?.5:.38))
   for(let i=0;i<=frames;i++){
    const drop=sample(0,action,i/frames)
    lean=Math.max(lean,drop)
    if(i===frames)assert.equal(drop,0)
   }
  }
  for(let i=0;i<fps*.4;i++)sample(54)
  assert.equal(sample(0,'dodge',.3),0)
  assert.equal(sample(0),0)
 }
 normal.dispose();original.dispose()
}
console.log('feet',peak,'drive',lean,'frames',cases)
assert(peak<.00001&&lean>.08)

// One local pair of boots, no timer-based dust while standing.
// Use the same floor pass as the renderer against a recording canvas.
const noop=()=>{}
const canvas=new Proxy({},{get:(_,key)=>noop})
const p={id:1,player:true,x:0,y:0,a:.8,speed:60}
const a=makeActor(12)
const v={frame:{},me:p,view:{actors:new Map([[1,a]])},zone:{id:53},scale:1,
 joint:new Vector3(),screen:q=>[q.x,q.y]}
const step=i=>{
 a.pose(p.a,p.speed,i/30,1/30)
 return footfalls(v,canvas,1/30)
}
let contacts=0,last=null
for(let i=0;i<90;i++){
 assert(step(i))
 const newest=v.boots.steps.at(-1)
 if(newest&&newest!==last){contacts++;last=newest}
 assert(v.boots.steps.length<=3)
}
assert(contacts>5&&contacts<18)
p.speed=0
step(90)
assert.equal(v.boots.steps.at(-1).brake,true)
assert.equal(v.boots.steps.at(-1).kind,'sand')
for(let i=91;i<109;i++)step(i)
assert.equal(v.boots.steps.length,0)
for(const [o,k,val] of [[v.frame,'threats',[{}]],[v,'reduced',true],[v.view,'quality','low'],[p,'dead',true],[p,'pose','dodge']]){
 o[k]=val;assert(!step(110));assert.equal(v.boots,null);delete o[k]
}
a.dispose()
console.log('PASS',playable.length,'heroes, 20/60 Hz, contact count',contacts,'brake, recovery, warning and low settings')
