/** Independent of the browser: real bones, an instrumented 2D target, and
 * the same charge, break and counterattack as the review movie. */
import assert from 'node:assert/strict'
import {makeShard} from '../src/shard.js'
import {makeActor,setFabric} from '../src/models.js'
import {weaponPaths} from '../src/combat-strokes.js'
import {duel} from './stag-reel.mjs'

for(let i=0;i<5;i++){
 const a=makeShard('shard'+i)
 let parts=0
 for(const [pose,dead] of [['wind',false],['',true],['',false]]){
  a.pose(.17,25,1,.033,pose,.74,dead,{},.05)
  a.space.updateMatrixWorld(true)
  a.space.traverse(o=>{
   if(!o.isMesh)return
   assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
   assert.ok(o.matrixWorld.elements.every(Number.isFinite))
   parts++
  })
 }
 assert.equal(parts,12)
 a.dispose()
}
console.log('PASS five shared shard geometries, three poses, four meshes')

const {frames}=duel(),poses=frames.map(({frame:f})=>f.me.pose)
assert.ok(poses.includes('attack3'))
setFabric([])
const a=makeActor(1)
a.group={visible:true}
const u={id:1,model:1,kind:1,pose:'attack'}
let calls=0,depth=0
const draw=(...values)=>{
 for(const v of values)if(typeof v==='number')assert.ok(Number.isFinite(v))
 calls++
}
const g={save(){depth++},restore(){depth--},stroke:draw,fill:draw,moveTo:draw,lineTo:draw,beginPath:draw,closePath:draw}
const view={quality:'high',actors:new Map([[1,a]])}
const v={time:1,scale:2,view,frame:{units:[u]},me:u,screen:q=>[q.x*2,q.y*2]}
for(let i=0;i<24;i++){
 a.pose(.5,0,1,.01,'attack',i/24,false,u,0,[])
 a.space.updateMatrixWorld(true)
 weaponPaths(v,g)
 v.time+=.01
}
assert.equal(depth,0)
assert.ok(calls>0&&a.inkHistory.path.length<=10)
calls=0
v.reduced=true;weaponPaths(v,g)
v.reduced=false;view.quality='low';weaponPaths(v,g)
view.quality='high';view.strained=true;weaponPaths(v,g)
view.strained=false;v.time+=.3;weaponPaths(v,g)
assert.equal(calls,0)
assert.equal(a.inkHistory.path.length,1)
u.dead=true;weaponPaths(v,g)
assert.equal(a.inkHistory,null)
a.dispose()
console.log('PASS local trails, quality, reduced motion, discontinuity, death and staged encounter')
