import assert from 'node:assert/strict'
import {Playbill} from '../src/playbill.js'
import {castView} from '../src/cast-view.js'

function take(key){
 const b=new Playbill(key)
 for(let i=0;i<25;i++){
  const f=b.advance(.05)
  if(f.events.some(e=>e.type==='cast'&&e.key===key))return f
 }
 assert.fail('Missing cast '+key)
}
const solo=take('H01R'),pair=take('H10X')
for(const f of [solo,pair]){
 const s={},p=f.me
 const start=castView(s,f,f.events,0)
 assert.equal(start.zoom,1)
 const peak=castView(s,f,[],250)
 assert.equal(peak.zoom,f===solo?1.32:1.23)
 const q=f.units.find(u=>u.id===s.active.ally)||p
 assert.equal(peak.x,(p.x+q.x)/2)
 assert.equal(peak.y,(p.y+q.y)/2)
 assert(castView(s,f,[],690).zoom<1.002)
 assert.equal(castView(s,f,[],700),null)
 assert.equal(castView(s,f,f.events,14999),null)
 assert(castView(s,f,f.events,15000))
}
for(const patch of [{boss:1},{trial:{}},{duel:{}},{pk:{busy:1}},{pk:{on:true}},{threats:[{}]},{scene:-1},{zone:14},{units:[]},
 ...[{dead:true},{stun:true},{dash:1},{pose:'dodge'}].map(x=>({me:{...pair.me,...x}}))]){
 const state={}
 assert(castView(state,pair,pair.events,0))
 assert.equal(castView(state,{...pair,...patch},[],150),null)
 assert.equal(castView(state,pair,[],270),null)
}
for(const patch of [{source:999},{type:'hit'},{key:'H01Q'},{key:'H01X'},{ally:pair.id},{ally:null}]){
 const events=pair.events.map(e=>e.type==='cast'?{...e,...patch}:e)
 assert.equal(castView({},pair,events,0),null)
}
const dash=take('H11X')
assert(dash.me.dash)
assert.equal(castView({},dash,dash.events,0),null)
const far=take('H04X')
assert.equal(castView({},far,far.events,0),null)
for(const flag of ['dead','foe']){
 const units=pair.units.map(u=>u===pair.me?u:{...u,[flag]:true})
 assert.equal(castView({},{...pair,units},pair.events,0),null)
}
const state={}
assert(castView(state,pair,pair.events,0))
assert.equal(castView(state,pair,[],100,true),null)
assert.equal(castView({},solo,solo.events,0,true),null)
console.log('PASS gameplay cast camera • real solo & paired casts, cancellation, safety and cooldown')
