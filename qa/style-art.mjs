// Exercise both the combat payload and the visual branch that consumes it.
import assert from 'node:assert/strict'
import {sequence} from './peiran-sequence.mjs'
import {styleArt,styleBeat,styleLife} from '../src/style-art.js'
import {supportArt,supportLife} from '../src/support-art.js'
import {Game} from '../src/game.js'
import {seedRng} from '../src/core.js'
import {geared} from './runs.mjs'
import {makeActor,setFabric} from '../src/models.js'
import {rimed} from '../src/knack-art.js'
setFabric([])
const seen=[],poses=new Map(),silhouettes=new Map()
const pen=new Proxy({globalAlpha:1},{
 get:(o,k)=>k in o?o[k]:(...args)=>{
  if(k==='createLinearGradient'||k==='createRadialGradient')return {addColorStop(){}}
  for(const v of args)if(typeof v==='number')assert(Number.isFinite(v),String(k))
  seen.push(k)
 }
})
globalThis.document={createElement:()=>({getContext:()=>pen})}
globalThis.Path2D=class {}
for(const hero of [1,8,9,11,13,7,10])for(const i of [0,1,2,3])for(const way of [0,1]){
 const support=[11,13,7,10].includes(hero)
 const art=support?supportArt:styleArt,life=support?supportLife:styleLife
 const key='H'+String(hero).padStart(2,'0')+'QWER'[i],frames=sequence(way,i,0,{hero,count:i===3?108:46})
 const frame=frames[2],u=frame.me
 const events=frames.flatMap(f=>f.events).filter(e=>e.key===key||['H09K','H11K','H13K','H07F','H10K'].includes(e.key)||e.key==='H13P'&&e.way===1&&e.duration===.3)
 const list=type=>events.filter(e=>e.type===type)
 const [cast]=list('cast')
 assert(cast,key)
 for(const e of events)if(e.key===key)assert.equal(e.way,way,key)
 const beat={...cast,age:.14,life:life(cast)||.5}
 const accent=styleBeat([beat],{...u,pose:'Q'})
 assert(accent?.form,key)
 const actor=makeActor(hero)
 const sample=frames[5].me
 const input=styleBeat([beat],sample)
 actor.pose(sample.a,0,.25,.05,sample.pose,sample.phase,false,sample,0,[],false,null,null,input)
 actor.space.updateMatrixWorld(true)
 const data=actor.mesh.skeleton.bones.flatMap(b=>b.matrixWorld.elements)
 assert(data.every(Number.isFinite))
 if(!way)poses.set(key,data)
 else if(key!=='H09E')assert.notDeepEqual(data,poses.get(key),key+' pose')
 actor.dispose()
 assert(!styleBeat([beat],{...u,stun:true}))
 assert(!styleBeat([beat],{...u,pose:'dodge'}))
 if(key==='H01W'||key==='H08W'||key==='H09W'){
  const time=frames.find(f=>f.events.includes(list('burst')[0])).t-frame.t
  assert(Math.abs(time-styleLife(cast))<.04)
 }
 if(key==='H08W'&&way)assert.equal(cast.lockId,frame.units.find(v=>v.foe).id)
 if(key==='H08R'){
  assert.equal(list('burst').length,8)
  assert.equal(list('beam').length,way?8:0)
 }
 if(key==='H09Q')assert.equal(list(way?'bolt':'knack').length,way?5:1)
 if(key==='H09W')assert.equal(list('burst').length,way?4:1)
 if(support){
  const mate=frame.units.find(o=>o.player&&o.id!==u.id)
  assert(mate)
  if(key==='H11W'||key==='H10W')assert.equal(cast.ally,way?u.id:mate.id)
  if(['H07W','H07R','H10R'].includes(key))assert.deepEqual(cast.links,way?undefined:[u.id,mate.id])
  if(key==='H11E')assert.equal(list('burst').length,way?2:1)
  if(key==='H11R')assert.equal(list('knack').length,way?5:0)
  if(key==='H10W'&&way){
   const at=frames.find(f=>f.events.includes(list('burst')[0])).t
   assert(Math.abs(at-frame.t-supportLife(cast))<.04)
  }
  if(key==='H13Q'){
   assert.equal(list('knack').length,way?0:6)
   if(way)assert.equal(frames[8].events.filter(e=>e.key==='H13P').length,2)
  }
  if(key==='H13R'){
   const pulses=[...list('nova'),...list('burst')]
   assert.equal(pulses.length,5)
   for(const e of pulses)assert.deepEqual(e.links,way?[u.id,mate.id]:undefined)
  }
  if(key==='H07Q')assert.equal(list('bolt').length,way?5:1)
  if(key==='H07R')assert.equal(list('nova').length,way?2:1)
 }
 const v={actors:new Map(frame.units.map(q=>[q.id,q])),frame,me:u}
 assert.equal(art(pen,{...beat,way:undefined},v,false,false),false)
 for(const reduced of [true,false])for(const floor of [true,false]){
  seen.length=0
  for(const e of events)if(e.type!=='hit'){
   pen.globalAlpha=1
   const q={...e,age:.17,life:life(e)||.5,salt:17}
   assert(art(pen,q,{...v,reduced,risk:reduced},floor,reduced),key+' '+e.type)
  }
  if(!floor)assert(seen.length,key)
  if(!floor&&!reduced&&support){
   // Require different drawing commands even with all colours stripped.
   const shape=seen.join(',')
   if(!way)silhouettes.set(key,shape)
   else assert.notEqual(shape,silhouettes.get(key),key+' identical shapes')
  }
 }
}
// A real two-mage party. On the tenth chill, frost must remain.
const w=new Game({rng:seedRng(45),online:true,marks:false,swarm:false}),g=w.scene(7)
const [wind,lock]=[0,1].map(s=>{
 const d=geared(8,40,3);d.styles[7]=s
 const p=w.join(d);p.scene.leave(p);g.enter(p,{x:400,y:300+s*15});p.attackAt=1e8
 return p
})
g.mobs=[];g.clear=true
const foe=Object.assign(g.spawn('soldier',{x:455,y:300},'training'),{hp:1e8,mhp:1e8,stun:1e7,speed:0,aggro:wind.id})
const read=()=>w.snapshot(wind,false).units.find(u=>u.id===foe.id)
const tick=n=>{while(n--)w.tick()}
tick(1)
for(const p of [wind,lock])g.cast(p,0,{x:455,y:300,manual:true})
tick(8)
const both=read()
assert.equal(both.rime[0],1);assert.equal(both.cold,1)
rimed(pen,both,['#112233','#445566','#778899'],g.t)
g.cast(lock,3,{x:455,y:300,manual:true});tick(117)
assert.equal(read().cold,9)
lock.cool.H08Q=lock.busy=0;g.cast(lock,0,{x:455,y:300,manual:true});tick(9)
assert(!read().cold);assert.equal(read().rime[0],1)
assert(g.fxQueue.some(e=>e.key==='H08K'))
for(const p of [wind,lock]){
 p.even=true;g.fx('cast',p,{source:p.id,key:'H08Q'})
 assert(!('way' in g.fxQueue.at(-1)))
}
// Retaliation must be on the attacker, never on generic critical hits.
const d=geared(11,40,2);d.styles[10]=1
const tank=w.join(d);tank.scene.leave(tank);g.enter(tank,{x:422,y:312})
tank.attackAt=1e8
tank.invuln=0;w.flush();g.hurt(tank,foe,.2);tick(2)
const spikes=g.fxQueue.filter(e=>e.thorn)
assert.equal(spikes.length,1)
assert.equal(spikes[0].who,foe.id)
assert(supportArt(pen,{...spikes[0],age:.1,life:.31},{actors:new Map(),frame:{}},false,false))
g.fx('hit',foe,{hero:11,heavy:true,source:tank.id})
assert(!g.fxQueue.at(-1).thorn)
console.log('PASS 56 casts, distinct shapes, timing, motion, ally links, thorns, two mages, ten layers, duel fallback')
