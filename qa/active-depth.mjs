import assert from 'node:assert/strict'
import * as T from 'three'
import {sequence,FPS} from './peiran-sequence.mjs'
import {SpellLayer,sharedContacts} from '../src/sorcery.js'
import {SkillDepth} from '../src/skill-depth.js'
import {passingLight} from '../src/battle-light.js'
import {dragAnchor,seatAnchor} from '../src/cave-contact.js'
import {U} from '../src/core.js'

const scene=new T.Scene(),renderer=new SkillDepth(scene),spells=new SpellLayer()
const group=new T.Group(),space=new T.Group()
const view={actors:new Map(),detail:{spells}}
const skills=[[1,0],[1,2],[9,1],[9,2],[8,2],[12,1],[12,2],[11,0],[13,1],[7,2],[10,1]]
let peak=0
function check(){
 assert.equal(scene.children.length,2)
 for(const mesh of scene.children){
  const n=mesh.geometry.drawRange.count
  assert(n<=12288&&n%3===0)
  peak=Math.max(peak,n)
  for(const a of Object.values(mesh.geometry.attributes))
   assert(a.array.subarray(0,n*a.itemSize).every(Number.isFinite))
 }
}
for(const [hero,i] of skills)for(const fork of [0,1,2]){
 const signatures=[]
 const key='H'+String(hero).padStart(2,'0')+'QWE'[i]
 for(const way of [0,1]){
  spells.clear()
  const frames=sequence(way,i,fork,{hero,count:hero===9&&i===1?60:30})
  const me=frames[0].me
  view.actors.set(me.id,{group,space})
  const signature=[],pulses=new Set()
  for(const f of frames){
   for(const e of f.events)if(e.key===key&&e.type!=='hit')spells.add(e)
   renderer.paint(view,f,false)
   const active=spells.fx.filter(e=>e.depth)
   if(active.length){
    check()
    assert(!renderer.body.overflow&&!renderer.light.overflow)
    signature.push(renderer.body.n,renderer.light.n,...renderer.body.xyz.array.slice(renderer.body.n*3-9,renderer.body.n*3))
    if(hero===12&&i===1||hero===9&&i===1)
     for(const q of active)if(q.type==='burst')pulses.add(q)
    renderer.paint(view,f,true)
    assert(!spells.fx.some(e=>e.depth)&&!scene.children.some(m=>m.visible))
    renderer.paint(view,{...f,me:{...f.me,id:99}},false)
    assert(!spells.fx.some(e=>e.depth))
   }
   spells.fx=spells.fx.filter(e=>(e.age+=1/FPS)<e.life)
  }
  assert(signature.length>6,key+' '+way+' '+fork)
  if(hero===12&&i===1)assert.equal(pulses.size,way?1:fork===1?5:3)
  if(hero===9&&i===1)assert.equal(pulses.size,way?fork===1?6:4:fork===2?4:1)
  signatures.push(signature)
 }
 assert.notDeepEqual(...signatures,key)
}
const f=sequence(0,1,2,{hero:10,count:3})[2]
const bubble=f.events.find(e=>e.key==='H10W'&&e.type==='cast')
const friend=f.units.find(q=>q.id===bubble.ally)
assert.notEqual(friend.id,f.me.id)
spells.clear();spells.add(bubble)
const take=()=>{
 renderer.paint(view,f,false)
 return renderer.body.xyz.array.slice(0,renderer.body.n*3)
}
const before=take()
friend.x+=20
assert.notDeepEqual(before,take())
friend.dead=true
assert.equal(take().length,0)

const lamp={type:'wave',mob:'beam',x:20,y:32,to:{x:97,y:120},r:12}
const box={type:'burst',mob:'crate',x:11,y:27,r:62}
for(const cue of [lamp,box]){
 spells.clear();spells.add(cue)
 for(let i=0;i<11;i++){
  const e=spells.fx[0];e.age=.05*i
  renderer.paint(view,f,false)
  assert(e.depth&&renderer.body.n>0&&renderer.light.n>0)
  if(cue===lamp){
   const a=passingLight([e],f.me.id,false)
   assert(Math.abs((a.x-20)*88-(a.y-32)*77)<1e-6&&a.x>=20&&a.x<=97)
   assert(!passingLight([e],f.me.id,true))
  }
  check()
  renderer.paint(view,f,true)
  assert(!e.depth&&!renderer.body.n&&!renderer.light.n)
 }
}
spells.clear()
for(let i=0;i<20;i++)spells.add(box)
renderer.paint(view,f,false)
assert(spells.fx.some(q=>q.depth)&&spells.fx.some(q=>!q.depth))
check()

const chain=new T.Bone(),bone=new T.Bone()
space.add(chain);chain.add(bone);chain.name='tether';bone.name='anchor'
chain.position.y=1.15;chain.rotation.z=1.27;bone.position.y=-.82
const actor={group,space},u={a:.4,speed:30}
const hand=chain.getWorldPosition(new T.Vector3())
seatAnchor(actor,u,.4)
assert(hand.equals(chain.getWorldPosition(new T.Vector3())))
assert(Math.abs(bone.position.y+.82)<1e-8)
renderer.body.n=renderer.light.n=0
assert(dragAnchor(renderer,actor,u,1))
for(const patch of [{dead:true},{stun:true},{stagger:1},{speed:0}])
 assert(!dragAnchor(renderer,actor,{...u,...patch},1))
chain.position.y+=20/U
assert(!dragAnchor(renderer,actor,u,1))
const contacts=new Map(),vis={me:{id:1},actors:new Map([1,2,3,4].map(id=>[id,{player:true,foe:id===4}]))}
const hit=(source,who,age=0)=>({type:'hit',source,who,age,hero:1})
const hits=[hit(2,8),hit(1,8),hit(3,8),{...hit(2,9),crit:true},hit(3,9),hit(4,10),hit(2,11,.2),hit(3,11)]
sharedContacts(hits,vis,contacts)
assert.deepEqual([...contacts.values()],[hits[1],hits[3],hits[7]])
console.log('PASS 11 skills × 2 ways × 3 choices, real pulses, follow, cave contact, crowd and fallback. Peak per batch',peak)

// The encounter protocol intentionally reuses beam/crate/fan/rush. Assert
// the mapping against the real generated attacks rather than mock names.
const {pack,scenes}=await import('./cave-samples.mjs')
const {caveFloor,caveEvent}=await import('../src/cave-stamps.js')
const types={icecutter:'fork',mender:'pour',carver:'slips',prior:'gaze',nightwatch:'gong',breach:'breach',inhale:'inhale'}
// ink.glow caches a tiny offscreen radial brush. WebGL output is checked in the reel.
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
for(const [kind,name] of Object.entries(types)){
 const {events,marks}=pack(kind),zone=scenes[kind]
 spells.clear()
 if(kind==='icecutter')assert.equal(marks.length,3)
 if(kind==='inhale'||kind==='nightwatch')assert.equal(marks[0].inner,kind==='inhale'?46:24)
 for(const e of events){
  assert.equal(caveEvent(e,72),e)
  assert.equal(caveEvent({...e,r:e.r+1},zone).mob,e.mob)
  spells.add(e,zone)
  const q=spells.fx.at(-1)
  assert.equal(q.mob,name)
  q.age=.17
  let strokes=0
  const pen=new Proxy({globalAlpha:1},{get:(obj,key)=>key==='globalAlpha'?obj.globalAlpha:(...args)=>{
   if(key==='stroke')strokes++
   for(const n of args)if(typeof n==='number')assert(Number.isFinite(n))
  }})
  caveFloor(pen,q,.2,(q.to?.x??q.x)-q.x,(q.to?.y??q.y)-q.y,true)
  assert(strokes>0)
 }
 renderer.paint(view,f,false)
 assert(spells.fx.every(q=>q.depth)&&renderer.light.n)
 check()
 renderer.paint(view,f,true)
 assert(!renderer.body.n&&!renderer.light.n)
}
console.log('PASS 7 cave attack cues including all three fissures, inner rings, map guards and compact layer')
delete globalThis.document
