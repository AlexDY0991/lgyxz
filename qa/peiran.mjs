/** Exercise real combat and pose inputs. No saves or network. */
import assert from 'node:assert/strict'
import {sequence,FPS} from './peiran-sequence.mjs'
import {bladeArt,bladeLife,bladeBeat,bindBlade} from '../src/peiran.js'
import {makeActor,setFabric} from '../src/models.js'
import {tip} from '../src/combat-strokes.js'
import {Combat} from '../src/combat.js'
setFabric([])
const actor=makeActor(12)
const pen=new Proxy({globalAlpha:1},{
 get:(o,k)=>k in o?o[k]:(...args)=>{
  if(k==='createRadialGradient')return {addColorStop(){}}
  for(const n of args)if(typeof n==='number')assert(Number.isFinite(n),String(k))
 }
})
globalThis.document={createElement:()=>({getContext:()=>pen})}
const all=[]
for(const way of [0,1])for(let i=0;i<4;i++)for(const fork of [0,1,2]){
 const key='H12'+'QWER'[i],frames=sequence(way,i,fork,{elite:fork===1})
 const events=frames.flatMap(f=>f.events.filter(e=>e.key===key))
 const cast=events.find(e=>e.type==='cast')
 assert(cast,key)
 for(const e of events){
  assert.equal(e.way,way)
  assert.equal(e.fork||0,fork)
 }
 const type=['slash','burst','rush','slash'][i]
 const strikes=events.filter(e=>e.type===type)
 const count=way?1:[2,fork===1?5:3,1,6][i]
 assert.equal(strikes.length,count,key)
 const start=frames.find(f=>f.events.includes(cast)).t
 const times=frames.filter(f=>f.events.some(e=>e.type===type&&e.key===key)).map(f=>f.t-start)
 const first=way?[.3,0,0,.5][i]:i===2?0:.06
 for(const [j,t] of times.entries())assert(Math.abs(t-first-j*[.16,.22,0,.12][i])<.071,key+' '+times)
 assert.equal(events.some(e=>e.type==='wave'),!!(way&&fork===2&&i===0))
 let fx=[],measured=0
 for(const frame of frames){
  const u=frame.me
  for(const e of frame.events)if(e.key===key||e.key==='H12K'){
   const q={...e,life:bladeLife(e)||.58,age:0,salt:17}
   bindBlade(q,fx);fx.push(q)
  }
  const v={actors:new Map(frame.units.map(q=>[q.id,q])),view:{actors:new Map()},frame,spells:{fx}}
  const b=bladeBeat(fx,u)
  if(b){
   assert(b.phase>=0&&b.phase<=1)
   assert(!bladeBeat(fx,{...u,dead:true}))
   assert(!bladeBeat(fx,{...u,pose:'dodge'}))
   assert(!bladeBeat(fx,{...u,stun:true}))
   measured++
  }
  actor.pose(u.a,0,frame.t,1/FPS,u.pose,u.phase,false,u,0,[],false,null,null,b)
  actor.space.updateMatrixWorld(true)
  if(way&&(i===0||i===3)&&frame.events.includes(strikes[0])){
   const end=tip(actor.space.getObjectByName('heldL'),1.21)
   assert(end.x>30,'at impact the blade still reaches toward the target')
   assert(b.bend>.25)
  }
  for(const bone of actor.mesh.skeleton.bones)assert(bone.matrixWorld.elements.every(Number.isFinite))
  for(const e of fx){
   for(const floor of [true,false])for(const low of [false,true]){
    pen.globalAlpha=1;v.risk=low
    assert(bladeArt(pen,e,v,floor,low),key+' '+e.type)
   }
   e.age+=1/FPS
  }
  fx=fx.filter(e=>e.age<e.life)
 }
 assert(measured>0)
 if(way&&fork===1&&i===3){
  const c=fx.find(e=>e.type==='cast')
  assert.equal(c.marked.size,1)
  const id=[...c.marked][0]
  const actors=new Map([[id,{id,dead:true}],[c.source,frames[0].me]])
  bladeArt(pen,c,{actors,frame:frames[0]},false,true)
  assert.equal(c.marked.size,0)
 }
 all.push(key)
}
actor.dispose()
const dashes=sequence(0,2,1,{again:true}).flatMap(f=>f.events.filter(e=>e.type==='rush'))
assert.deepEqual(dashes.map(e=>!!e.again),[false,true])
for(const duel of [false,true]){
 const p={hero:12,id:7,style:0,duel,hp:3,mhp:10,fork:[0,0,0,0,2]}
 const g={players:[p],fxQueue:[]}
 for(const props of [{basic:12},{key:'H12P'},{key:'H12Q'}])Combat.prototype.fx.call(g,'slash',{x:1,y:1},{source:7,...props})
 const [basic,third,q]=g.fxQueue
 assert.equal(basic.blood,!duel||undefined)
 assert.equal(third.fork,duel?undefined:2)
 assert.equal(q.way,duel?undefined:0)
}
console.log('PASS',all.length,'blade style / fork cases, live hit cadence, finite bones and curves, mark cleanup, second rush, low HP and duel isolation')
