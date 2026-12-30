import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {Game} from '../src/game.js'
import {playable} from '../src/core.js'
import {createProfile,addItem,stats} from '../src/loot.js'
import {TIERS,itemTier} from '../src/gear.js'
import {readProfile,createSecret} from '../src/saves.js'
import {packLivery,unpackLivery,appearance,pattern,lookSlots,sample} from '../src/livery.js'
import {Records,digest} from '../src/records.js'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {geared} from './runs.mjs'

const command=action=>({op:'gear',action})
const pin=(slot,pattern)=>({op:'pin',slot,pattern})
const print=t=>({op:'imprint',slot:t.slot,uid:t.uid,pattern:pattern(t),consume:true})
const load=d=>readProfile(structuredClone(d))
for(const slot of lookSlots){
 for(const k of [...Array(28).keys()].filter(k=>itemTier(TIERS[k>>1])===TIERS[k>>1]).concat([...Array.from({length:12},(_,i)=>32+i)])){
  assert.equal(pattern(sample(slot,k)),k)
  const pair=[k,k];assert.deepEqual(unpackLivery(packLivery(pair)),pair)
 }
}
for(const h of playable){
 const g=new Game(),a=g.join(geared(h,20,4,10)),p=a.data
 const send=c=>g.send(a,command(c)),seen=()=>g.snapshot(a).me.livery||0
 const reject=c=>{const before=structuredClone(p);send(c);assert.deepEqual(p,before)}
 const original=appearance(p)
 assert.equal(seen(),original)
 send({op:'preset',i:0})
 for(let slot=0;slot<7;slot++){
  const item=addItem(p,2,slot,-1,()=>.32,15)
  send({op:'equip',uid:item.uid})
  assert.equal(seen(),appearance(p))
  assert.equal(seen()!==original,lookSlots.includes(slot))
  reject(print(item))
  send({op:'load',i:0});assert.equal(seen(),original)
  if(!lookSlots.includes(slot)){reject(print(item));continue}
  const uid=item.uid,c=print(item),i=lookSlots.indexOf(slot)
  reject(pin(slot,c.pattern))
  reject({...c,consume:false});reject({...c,pattern:55});reject({...c,uid:uid+.5});reject({...c,slot:1})
  a.trade=1;g.trades.set(1,{offer:{[a.id]:{items:[uid]}}})
  reject(c);a.trade=0;g.trades.clear()
  item.lock=true;reject(c);item.lock=false
  item.page=2;reject(c);item.page=0
  const other=slot===0?'kind':'armor',was=item[other]
  item[other]='不兼容';reject(c);item[other]=was
  send({op:'equip',uid});send({op:'preset',i:1});send({op:'load',i:0});reject(c)
  send({op:'clear',i:1})
  a.lastHit=a.scene.t;reject(c);a.lastHit=-45
  const before=stats(p),bag=p.bag.slice(),hp=--a.hp,rev=p.v
  send(c);assert.equal(p.v,rev+1);assert.equal(a.hp,hp)
  assert.deepEqual(p.bag,bag.filter(t=>t.uid!==uid));assert.deepEqual(stats(p),before)
  reject(c);assert.equal(seen(),original)
  assert.deepEqual(load(p).prints[i],[c.pattern])
  const duplicate=addItem(p,3,slot,-1,()=>.32,15)
  reject(print(duplicate))
  send(pin(slot,c.pattern));const pinned=seen()
  assert.notEqual(pinned,original);assert.equal(appearance(load(p)),pinned)
  const swap=addItem(p,2,slot,-1,()=>.84,8)
  send({op:'equip',uid:swap.uid});assert.equal(seen(),pinned)
  send({op:'load',i:0});assert.equal(seen(),pinned)
  send(pin(slot,null));assert.equal(seen(),original);assert(!p.pins)
 }
 for(const value of [0,37,41,true,NaN,'8',-1,null,{}])reject({op:'livery',value})
 assert.deepEqual(load(p).prints,p.prints)
}
const old=createProfile(1,false,'旧档')
for(let n=0;n<42;n++){
 const migrated=load({...old,livery:n})
 assert.equal(appearance(migrated),0);assert(!migrated.prints&&!migrated.pins)
}
const refund=load({...old,dye:1,dyes:[0,1,2,2]})
assert.deepEqual([refund.gold,refund.refund],[1200,[1200]]);assert.equal(load(refund).gold,1200)
const bad=load({...old,prints:[[-2,0,0,42.2,null],true],pins:[1,3]})
assert.deepEqual(bad.prints,[[0],[]]);assert(!bad.pins)
console.log('PASS 11 heroes, 2 slots, patterns, auto gear, presets, pins, protected items, duplicate and legacy save checks')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chime-looks-')),file=path.join(dir,'test.sqlite')
let host
try{
 const launch=()=>startHost({file,host:'127.0.0.1',port:0})
 const key=createSecret(),d=createProfile(1,false,'试装一'),db=new Records(file)
 const spare=addItem(d,1,0,-1,()=>.74,1),coat=addItem(d,1,2,-1,()=>.32,1)
 assert(db.create(digest(key),0,d));db.close()
 host=await launch()
 const p=await new Guest(host.url,1,'',key).join(),q=await new Guest(host.url,1,'试装二').join()
 for(const g of [p,q]){g.send({op:'travel',zone:8});await until(()=>g.frame.zone===8,'port')}
 p.party('create');await until(()=>p.frame.me.party,'party')
 p.party('invite',{name:q.profile.name});await until(()=>q.frame.invites?.length,'invite')
 q.party('accept',{party:q.frame.invites[0].party});await until(()=>q.frame.me.party===p.frame.me.party,'paired')
 const seen=(g,id)=>g.frame.units.find(x=>x.id===id)?.livery
 const base=stats(p.profile)
 for(const t of [spare,coat]){
  p.send(command(print(t)));p.send(command(print(t)))
  await until(()=>!p.profile.bag.some(v=>v.uid===t.uid),'sacrifice')
  p.send(command(pin(t.slot,pattern(t))))
 }
 await until(()=>seen(q,p.id)===65&&!seen(p,q.id),'independent looks')
 assert.deepEqual(stats(p.profile),base)
 await host.close();host=await launch()
 const back=await new Guest(host.url,1,'',key).join()
 assert.equal(back.frame.me.livery,65);assert.deepEqual(back.profile.prints,[[1],[1]])
 assert.equal(back.profile.bag.length,7);assert.deepEqual(stats(back.profile),base)
 for(const slot of lookSlots)back.send(command(pin(slot,null)))
 await until(()=>!back.profile.pins&&!back.frame.me.livery,'follow')
 await host.close();host=await launch()
 const reset=await new Guest(host.url,1,'',key).join()
 assert(!reset.frame.me.livery);assert.deepEqual(reset.profile.prints,[[1],[1]])
 console.log('PASS WebSocket visibility, consumption, SQLite restart, unpin and collection persistence')
}finally{await host?.close();fs.rmSync(dir,{recursive:true,force:true})}
