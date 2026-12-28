/** Check the exact attachment bones, resource sharing and notification rules. */
import assert from 'node:assert/strict'
import {makeActor,setFabric} from '../src/models.js'
import {Base} from '../src/ui/base.js'
import {beacon} from '../src/ui/drops.js'
import {playable} from '../src/core.js'
import {packLivery} from '../src/livery.js'
setFabric([])
for(const h of playable){
 const dress=(w,c)=>makeActor(h,packLivery([w,c]))
 const a=dress(10,0),b=dress(10,10),c=dress(10,32),d=dress(11,11)
 const kit=v=>v.space.getObjectByName('pauldrons')
 assert(!kit(a))
 assert.equal(a.mesh.geometry,b.mesh.geometry)
 assert.equal(kit(b).geometry,kit(c).geometry)
 assert.notEqual(kit(b).geometry,kit(d).geometry)
 for(const v of [b,d]){
  const armor=kit(v)
  assert.equal(armor.skeleton,v.mesh.skeleton)
  const idx=armor.geometry.attributes.skinIndex
  assert(idx.count<3000)
  const bones=new Set()
  for(let j=0;j<idx.count;j++)bones.add(armor.skeleton.bones[idx.getX(j)].name)
  assert.deepEqual([...bones].sort(),['armL','armR'])
  assert(armor.geometry.attributes.position.array.every(Number.isFinite))
  assert(v.mesh.geometry.attributes.position.array.every(Number.isFinite))
  if([2,9].includes(h))for(const [name,s] of [['lowerString',-1],['upperString',1]])
   assert.deepEqual(v.space.getObjectByName(name).position.toArray(),[0,.68*s,-.307])
 }
 for(const v of [a,b,c,d])v.dispose()
}
const panel={notes:[],time:4,notice:Base.prototype.notice}
const receipt=()=>panel.notice('材料 ×2','g15','loot',2)
receipt();panel.time+=.4;receipt();panel.time+=.4;receipt()
assert.equal(panel.notes.length,1)
assert.equal(panel.notes[0].text,'材料 ×6')
panel.time+=.6;receipt()
assert.equal(panel.notes.length,2)
panel.notice('待取区 ×1','','loot')
receipt()
assert.deepEqual(panel.notes.slice(-2).map(n=>n.text),['待取区 ×1','材料 ×2'])
for(const rank of [3,4]){
 const light=(age,motion=true,danger=false,material=false)=>beacon(rank,age,motion,danger,material)
 assert.equal(light(.63).flash,1)
 for(const age of [0,.45,.81,2,45])assert.equal(light(age).flash,0)
 assert.equal(light(.63,false).flash,0)
 assert.equal(light(.63,true,false,true).flash,0)
 const muted=light(.63,true,true)
 assert.equal(muted.flash,0)
 assert(muted.height<light(2).height&&muted.alpha<light(2).alpha)
}
assert.equal(beacon(2,.63,true,false,false).flash,0)
console.log('PASS 11 shoulder bindings, bow nocks, shared geometry, receipts and rare drop light')
