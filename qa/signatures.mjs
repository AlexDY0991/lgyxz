import assert from 'node:assert/strict'
import {takes} from './signature-takes.mjs'
import {Playbill} from '../src/playbill.js'
import {playable} from '../src/core.js'
import {SpellLayer} from '../src/sorcery.js'
import {imminent,clearance} from '../src/telegraph.js'
import {counterMark,dialTicks} from '../src/time-art.js'

const layer=new SpellLayer(),casts=new Set()
for(const {key,frames} of takes()){
 const events=frames.flatMap(f=>f.events)
 const beat=events.filter(q=>q.beat)
 if(key.startsWith('H')){
  const cast=events.find(q=>q.type==='cast'&&q.key===key)
  assert(layer.add(cast))
  casts.add(key)
  if(key==='H09X'){
   assert(frames.some(f=>f.me.charge>.85))
   assert.equal(frames.at(-1).me.charge,undefined)
   assert(events.some(e=>e.type==='bolt'))
  }
  continue
 }
 assert.deepEqual(beat.map(q=>q.beat),[key])
 if(key==='rewind'){
  assert(frames.every(({me})=>me.x===beat[0].x&&me.y===beat[0].y))
 }else if(key==='counter'){
  assert(beat[0].personal)
  const state=frames[5],me=state.me
  const screen=()=>{throw Error('expired mark')}
  for(const actor of [{...me,dead:true},frames.at(-1).me])counterMark({frame:state,me:actor,screen})
  counterMark({frame:{t:me.status.counterUntil},me,screen})
  assert.throws(()=>counterMark({frame:state,me,screen}),/expired mark/)
 }else if(key==='rift'){
  const a=frames[9],b=frames[36],ring=b.threats[0]
  assert.equal(imminent(a.threats,a.me).shape,'circle')
  assert.equal(imminent(b.threats,b.me),null)
  assert.equal(imminent(b.threats,{...b.me,x:b.me.x+50}),ring)
  const {r,inner}=clearance(ring,b.me)
  for(const quick of [true,false])for(const f of [0,.35,1]){
   const g={beginPath(){},rotate(){},moveTo:check,lineTo:check,stroke(){}}
   function check(x,y){assert(x>=inner&&Math.hypot(x,y)<=r)}
   dialTicks(g,r,inner,f,quick)
  }
 }
}
assert.equal(casts.size,playable.length)
for(const [key,support] of [['H10E','heal'],['H11R','guard']])
 assert.equal(new Playbill(key).advance(.5).fields[0].support,support)
for(const key of ['H01X','H02X','H07X','H10X','H12X']){
 layer.clear()
 const e={type:'cast',hero:+key.slice(1,3),key,source:1,ally:2}
 layer.add(e);layer.add({...e,source:3});layer.add(e)
 assert.equal(layer.fx.length,2)
 if(key==='H02X'){layer.add({...e,ally:4});assert.equal(layer.fx.length,3)}
 if(key==='H12X'){
  layer.add({...e,type:'slash'})
  assert.deepEqual(layer.fx.filter(q=>q.type==='cast').map(q=>q.source),[3])
 }
}
console.log('PASS signatures, cast replacement, support, rewind, counter window and rift clearance')
