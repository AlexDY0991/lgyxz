// Exercise both the combat payload and the visual branch that consumes it.
import assert from 'node:assert/strict'
import {sequence} from './peiran-sequence.mjs'
import {styleArt,styleBeat,styleLife} from '../src/style-art.js'
import {Game} from '../src/game.js'
import {seedRng} from '../src/core.js'
import {geared} from './runs.mjs'
import {makeActor,setFabric} from '../src/models.js'
import {rimed} from '../src/knack-art.js'
setFabric([])
const seen=[],poses=new Map()
const pen=new Proxy({globalAlpha:1},{
 get:(o,k)=>k in o?o[k]:(...args)=>{
  if(k==='createLinearGradient'||k==='createRadialGradient')return {addColorStop(){}}
  for(const v of args)if(typeof v==='number')assert(Number.isFinite(v),String(k))
  seen.push(k)
 }
})
globalThis.document={createElement:()=>({getContext:()=>pen})}
globalThis.Path2D=class {}
for(const hero of [1,8,9])for(const i of [0,1,2,3])for(const way of [0,1]){
 const key='H0'+hero+'QWER'[i],frames=sequence(way,i,0,{hero,count:i===3?108:46})
 const frame=frames[2],u=frame.me
 const events=frames.flatMap(f=>f.events).filter(e=>e.key===key||e.key==='H09K')
 const list=type=>events.filter(e=>e.type===type)
 const [cast]=list('cast')
 assert(cast,key)
 for(const e of events)if(e.key===key)assert.equal(e.way,way,key)
 const beat={...cast,age:.14,life:styleLife(cast)||.5}
 const accent=styleBeat([beat],{...u,pose:'Q'})
 assert(accent.form)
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
 const v={actors:new Map(frame.units.map(q=>[q.id,q])),frame,me:u}
 assert.equal(styleArt(pen,{...beat,way:undefined},v,false,false),false)
 for(const reduced of [true,false])for(const floor of [true,false]){
  seen.length=0
  for(const e of events)if(e.type!=='hit'){
   pen.globalAlpha=1
   const q={...e,age:.17,life:styleLife(e)||.5,salt:17}
   assert(styleArt(pen,q,{...v,reduced,risk:reduced},floor,reduced),key+' '+e.type)
  }
  if(!floor)assert(seen.length,key)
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
console.log('PASS 24 casts, timing, motion, two mages, ten layers, duel fallback')
