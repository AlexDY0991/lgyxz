import assert from 'node:assert/strict'
import * as T from 'three'
import {sequence,FPS} from './peiran-sequence.mjs'
import {SpellLayer} from '../src/sorcery.js'
import {SkillDepth} from '../src/skill-depth.js'
import {arrowProgress,passingLight} from '../src/battle-light.js'
import {S,U} from '../src/core.js'

const scene=new T.Scene(),renderer=new SkillDepth(scene),spells=new SpellLayer()
const group=new T.Group(),space=new T.Group(),hand=new T.Group()
hand.name='heldR';hand.position.set(.5,1,0)
space.add(hand);group.add(space)
const arrays=scene.children.map(m=>m.geometry.attributes.position.array)
let peak=0,draws=0
for(const [hero,i] of [[1,1],[9,0],[8,0],[8,1],[8,3],[12,0]]){
 const shapes=[]
 for(const way of [0,1]){
  spells.clear()
  const frames=sequence(way,i,hero===12?2:0,{hero,count:hero===8&&i===3?86:40})
  const {me}=frames[0],view={actors:new Map([[me.id,{group,space}]]),detail:{spells}}
  group.position.set(me.x/U,0,me.y/(S*U))
  const shapesHere=new Set()
  for(const f of frames){
   for(const e of f.events)spells.add(e)
   renderer.paint(view,f,false)
   const chosen=spells.fx.filter(e=>e.depth&&e.type!=='hit')
   if(chosen.length){
    assert(!renderer.body.overflow&&!renderer.light.overflow)
    const n=renderer.body.n
    if(n)shapesHere.add(n+' '+arrays[0][0])
    if(hero===9){
     assert.equal(chosen.length,way?5:1)
     const shot=chosen[0]
     assert(Math.abs(shot.mount[0]-me.x-U/2)<.001)
     if(shot.age<.3){
      const light=passingLight([shot],me.id,false)
      assert(Math.abs(light.x-(shot.x+(shot.to.x-shot.x)*arrowProgress(shot.age)))<.001)
      assert.equal(passingLight([shot],me.id,true),null)
     }
    }
   }
   assert.equal(scene.children.length,2)
   for(const [index,m] of scene.children.entries()){
    const n=m.geometry.drawRange.count
    assert.equal(m.visible,n>0)
    assert.equal(arrays[index],m.geometry.attributes.position.array)
    assert.equal(n%3,0)
    if(n)draws++
    peak=Math.max(peak,n)
    for(const attr of Object.values(m.geometry.attributes))assert(attr.array.subarray(0,n*attr.itemSize).every(Number.isFinite))
   }
   for(const [blocked,player] of [[true,f.me],[false,{...f.me,dead:true}],[false,{...f.me,id:99}]]){
    renderer.paint(view,{me:player},blocked)
    assert(!scene.children.some(m=>m.visible))
    assert(!spells.fx.some(e=>e.depth))
   }
   spells.fx=spells.fx.filter(e=>(e.age+=1/FPS)<e.life)
  }
  assert(shapesHere.size>1,[hero,i,way].join('/'))
  shapes.push([...shapesHere])
 }
 assert.notDeepEqual(...shapes)
}
// A single stamp must either fit in full or retain its old painted layer.
spells.clear()
const view={actors:new Map([[1,{group,space}]]),detail:{spells}},frame={me:{id:1,x:416,y:306}}
const burst={type:'burst',key:'H08R',source:1,x:441,y:301,r:31.5,way:1}
const emit=e=>{spells.add(e);spells.fx.at(-1).age=.12}
const quick=sequence(0,0,1,{hero:12,count:40}).flatMap(f=>f.events.filter(e=>e.type==='hit'))
assert.equal(quick.length,3)
quick.forEach(emit)
spells.fx[0].age=.21
renderer.paint(view,frame,false)
assert.deepEqual(spells.fx.map(q=>q.depth),[true,true,false])
spells.clear()
emit(burst)
renderer.paint(view,frame,false)
const sizes=[renderer.body.n,renderer.light.n]
for(let i=1;i<25;i++)emit(burst)
renderer.paint(view,frame,false)
const used=spells.fx.filter(e=>e.depth).length
assert(used>0&&used<25)
assert.deepEqual([renderer.body.n,renderer.light.n],sizes.map(n=>n*used))
emit(burst)
renderer.paint(view,frame,false)
assert(!scene.children.some(m=>m.visible))
assert(!spells.fx.some(e=>e.depth))
spells.clear()
for(const e of [{...burst,way:undefined},{...burst,source:2},{...burst,mob:'arc'}])emit(e)
renderer.paint(view,frame,false)
assert(!spells.fx.some(e=>e.depth))
spells.clear()
renderer.paint({actors:new Map(),detail:{spells}},{},false)
assert(!scene.children.some(m=>m.visible))
console.log('PASS skill geometry, contact, fallback, fixed buffers, peak vertices per pass',peak,'draws',draws)
