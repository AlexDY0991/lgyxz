/** Exercise the scene objects and the cuts without needing a GPU. */
import assert from 'node:assert/strict'
import * as T from 'three'
import {StoneStage} from '../src/stone-cut.js'
import {U,S} from '../src/core.js'

const models=new StoneStage()
const stage={
 scene:new T.Scene(),detail:{reduced:false},sun:new T.DirectionalLight(),spark:new T.PointLight(),
 contacts:new T.MeshBasicMaterial(),plane:new T.PlaneGeometry(1,1),
 x:0,y:0,W:852,H:392,scale:3,stones:{live:new Map()}
}
const add=(id,soul,x=60,y=45)=>stage.stones.live.set(id,{drop:{origin:{x:50,y:50},x,y},age:0,gem:{soul}})
add(1,false);add(2,true);add(3,true,800,780)
const draw=(age,danger=false,low=false)=>{
 for(const s of stage.stones.live.values())s.age=age
 models.paint(stage,danger,low)
 stage.scene.updateMatrixWorld()
}
draw(0)
assert.equal(stage.scene.children.length,2)
const [gold,violet]=models.pools.map(pool=>pool[0])
assert.equal(gold.stone.children.length,1)
assert.equal(violet.stone.children.length,3)
assert.equal(gold.root.position.x,50/U)
const first=gold.stone.position.y
draw(.16)
assert(gold.stone.position.y>first+2)
draw(.32)
assert.equal(gold.root.position.x,60/U)
assert.equal(gold.root.position.z,45/(S*U))
const start=gold.stone.quaternion.clone()
draw(1)
assert(start.angleTo(gold.stone.quaternion)>.4)
for(const {geo,mat} of models.cuts){
 const pos=geo.attributes.position,planes=mat.uniforms.planes.value
 assert(mat.depthTest&&mat.depthWrite&&!mat.transparent)
 assert.equal(planes.length,mat.defines.FACES)
 console.log("facet planes",planes.length)
 assert(planes.length>=12&&planes.length<=72)
 geo.computeBoundingBox()
 const span=geo.boundingBox.getSize(new T.Vector3())
 assert(Math.min(...span.toArray())>1)
 for(let i=0;i<pos.count;i++){
  const p=new T.Vector3().fromBufferAttribute(pos,i)
  const ds=planes.map(n=>n.x*p.x+n.y*p.y+n.z*p.z-n.w)
  assert(Math.abs(Math.max(...ds))<1e-5)
 }
}
draw(1,true)
assert(!gold.light.visible&&!violet.light.visible)
stage.detail.reduced=true
draw(.05,false,true)
const still=violet.stone.matrixWorld.clone()
draw(.76,false,true)
assert(still.equals(violet.stone.matrixWorld))
assert(models.cuts.every(c=>c.mat.uniforms.simple.value))
for(let i=4;i<24;i++)add(i,false)
draw(1)
assert.equal(stage.scene.children.length,22)
stage.stones.live.clear()
draw(1)
assert(stage.scene.children.length<=8&&stage.scene.children.every(q=>!q.visible))
add(1,false)
draw(2)
assert.equal(models.pools[0][0],gold)
assert(gold.root.visible)
console.log('PASS solid facets, plane bounds, camera culling, animation, reduced motion, danger and pooling',models.cuts.map(c=>c.geo.attributes.position.count/3))
