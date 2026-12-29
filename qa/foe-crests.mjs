/** Phase art shares the original single skin. Live and late-joining viewers
 * see the same final pose, including when motion is reduced. */
import assert from 'node:assert/strict'
import {makeActor} from '../src/models.js'
import {beasts} from '../src/encounters.js'
const bosses=['stag','curator','warden','wyrm','whale']
const others=['hound','wind','bee','iron','soldier','scribe','moth','ray','drake','anchor','frostwolf','burier']
const sample=a=>a.mesh.skeleton.bones.filter(b=>b.name.startsWith('crest')).flatMap(b=>[...b.scale.toArray(),...b.quaternion.toArray()])
function pose(a,hp,boss,reduced=false,dt=.016){
 a.pose(0,0,1,dt,'',0,0,{hp,mhp:100,boss},0,[],reduced)
 a.space.updateMatrixWorld(true)
 assert(a.mesh.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
 return sample(a)
}
for(const key of [...bosses,...others]){
 const model=beasts[key][1],a=makeActor(model),b=makeActor(model)
 assert.equal(a.mesh.geometry,b.mesh.geometry)
 assert.notEqual(a.mesh.skeleton,b.mesh.skeleton)
 assert.equal(a.mesh.geometry.groups.length,0)
 assert(Object.values(a.mesh.geometry.attributes).every(attr=>attr.array.every(Number.isFinite)))
 const high=pose(a,50,true)
 assert.deepEqual(pose(a,12,false),high)
 if(bosses.includes(key)){
  assert.equal(high.length,14)
  const low=pose(b,49,true)
  assert.notDeepEqual(low,high)
  assert.deepEqual(sample(a),high)
  const turn=pose(a,49,true)
  assert.notDeepEqual(turn,high)
  assert.notDeepEqual(turn,low)
  assert(pose(a,49,true,false,1).every((x,i)=>Math.abs(x-low[i])<.00001))
  assert.deepEqual(pose(a,50,true,true),high)
  assert.deepEqual(pose(a,49,true,true),low)
 }
 a.dispose();b.dispose()
}
console.log('5 phase silhouettes, 8 field models, non-boss/coat reuse, instancing and reduced motion OK')
