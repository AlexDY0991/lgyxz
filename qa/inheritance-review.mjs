// Executable examples for the proposed rule, NOT a server command. Only
// synthetic inventory data. Persistence/concurrency still require integration tests.
import assert from 'node:assert/strict'
import {makeItem, SETS, wearError, itemTier} from '../src/gear.js'
import {bankAction,createProfile,protectedBy,receiveItem,required} from '../src/loot.js'
import {swap} from '../src/trade.js'
import {itemOk,readBank,readProfile} from '../src/saves.js'
import {seedRng} from '../src/core.js'

const rng=seedRng(35), set=SETS.findIndex(s=>s.name==='赤霄')
const gear=(iid,uid,up)=>({
 ...makeItem(4,0,20,rng,set,12),iid,uid,up,page:0,rev:1,
 origin:'drop',nativeTier:20,ascended:false,transferred:false,market:true
})
const start=()=>({
 hero:12,level:20,revision:1,trade:false,peace:true,stones:2,freeStones:2,
 equip:[],sets:[],bag:[gear('a',1,9),gear('b',2,0),gear('c',3,0)],receipts:new Map()
})
// Intent comes from a preview. Authoritative state supplies all attributes.
const order={op:'test-1',from:'a',to:'b',srcRev:1,dstRev:1,revision:1,confirm:true}
function apply(p,o){
 const signature=JSON.stringify([o.from,o.to,o.srcRev,o.dstRev,o.revision,o.confirm])
 if(typeof o.op!=='string'||!o.op)return 'bad intent'
 const seen=p.receipts.get(o.op)
 if(seen)return signature===seen?'replay':'different intent'
 if(o.confirm!==true||o.revision!==p.revision||p.trade||!p.peace)return 'state'
 if(!Number.isSafeInteger(p.stones)||!Number.isSafeInteger(p.freeStones)||
    p.stones<1||p.freeStones<1||p.freeStones>p.stones)return 'stone'
 const one=id=>{
  const found=p.bag.filter(t=>t.iid===id)
  return typeof id==='string'&&id&&found.length===1?found[0]:null
 }
 const a=one(o.from),b=one(o.to)
 if(!a||!b||a===b||a.uid===b.uid||a.rev!==o.srcRev||b.rev!==o.dstRev)return 'identity'
 for(const t of [a,b]){
  if(t.page!==0||protectedBy(p,t)||t.reserved)return 'busy'
  if(t.origin!=='drop'||t.market!==true||t.transferred!==false||t.ascended!==false)return 'origin'
  if(!itemOk(t)||t.set<0||t.rank!==4||t.lv<20||t.lv!==itemTier(t.lv)||
     t.lv!==t.nativeTier||t.lv!==t.required||wearError(p.hero,p.level,t)||
     !SETS[t.set].heroes.includes(p.hero)||!(t.slot===0?t.kind:t.armor))return 'ineligible'
 }
 if(a.up!==9||b.up!==0)return 'level'
 if(['set','slot','kind','armor','lv','alt'].some(key=>a[key]!==b[key]))return 'different model'
 // Simulate one atomic transition in memory. Keep only the recipient's rolls.
 p.bag=p.bag.filter(t=>t!==a)
 b.up=9;b.transferred=true;b.rev++
 p.stones--;p.freeStones--;p.revision++
 p.receipts.set(o.op,signature)
 return 'ok'
}
let rejected=0
function deny(edit,expected){
 const p=start(),o={...order}
 edit(p,o,...p.bag)
 const before=structuredClone(p)
 assert.equal(apply(p,o),expected)
 assert.deepEqual(p,before)
 rejected++
}
deny((p,o)=>o.to=o.from,'identity')
deny((p,o)=>o.to='missing','identity')
deny((p,o,a,b)=>b.iid=a.iid,'identity')
deny((p,o,a,b)=>b.uid=a.uid,'identity')
deny((p,o)=>o.srcRev++,'identity')
deny((p,o)=>o.dstRev++,'identity')
deny(p=>p.revision++,'state')
deny(p=>p.trade=true,'state')
deny(p=>p.peace=false,'state')
deny((p,o)=>o.confirm=false,'state')
deny(p=>p.freeStones=0,'stone')
deny(p=>p.stones=0,'stone')
deny(p=>p.freeStones=.5,'stone')
deny((p,o,a)=>a.up=8,'level')
deny((p,o,a,b)=>b.up=1,'level')
deny((p,o,a)=>a.set=0,'different model')
deny((p,o,a)=>{a.nativeTier=a.lv=a.required=25;p.level=25},'different model')
deny((p,o,a)=>{delete a.kind;Object.assign(a,makeItem(4,2,20,rng,set,12))},'different model')
for(const i of [0,1]){
 const change=(patch,reason)=>deny(p=>Object.assign(p.bag[i],patch),reason)
 change({transferred:true},'origin')
 change({market:false},'origin')
 change({ascended:true},'origin')
 change({origin:'tutorial'},'origin')
 change({origin:'legacy'},'origin')
 change({origin:'trial'},'origin')
 change({origin:undefined},'origin')
 change({lock:true},'busy')
 change({reserved:true},'busy')
 change({page:2},'busy')
 change({nativeTier:15},'ineligible')
 change({kind:'长弓'},'ineligible')
 change({set:-1},'ineligible')
 change({rank:3},'ineligible')
 deny(p=>p.equip=[p.bag[i].uid],'busy')
 deny(p=>p.sets=[[{equip:[p.bag[i].uid]}]],'busy')
}
const p=start(),before=structuredClone(p.bag[1])
assert.equal(apply(p,order),'ok')
assert.equal(p.stones,1)
assert.equal(p.freeStones,1)
assert.deepEqual(p.bag.map(t=>t.iid),['b','c'])
assert.deepEqual(p.bag[0],{...before,up:9,rev:2,transferred:true})
assert.equal(p.bag.filter(t=>t.up===9).length,1)
const done=structuredClone(p)
assert.equal(apply(p,order),'replay')
assert.equal(apply(p,{...order,to:'c'}),'different intent')
assert.equal(apply(p,{...order,op:'test-2',to:'c'}),'state')
assert.deepEqual(p,done)
// A sale/bank move assigns a new local UID. The original IID and used flag remain.
// Run actual existing storage/transfer functions on disposable profiles.
// Passing arbitrary fields through JSON does NOT make them authenticated.
function profile(name){
 const hero=createProfile(12,false,name)
 hero.xp=required(20)
 return hero
}
const vendor=profile('卖家'),customer=profile('买家')
const listed=receiveItem(vendor,p.bag[0])
const store=readBank(null)
bankAction(vendor,store,{op:'deposit',uid:listed.uid})
assert.equal(store.items.length,1)
const restored=readBank(JSON.parse(JSON.stringify(store)))
bankAction(vendor,restored,{op:'withdraw',uid:restored.items[0].uid})
const relisted=vendor.bag.find(t=>t.iid==='b')
assert.notEqual(relisted.uid,listed.uid)
receiveItem(customer,p.bag[1])
receiveItem(customer,gear('spare',99,0))
assert.equal(swap(vendor,customer,{items:[relisted.uid],gold:0},{items:[],gold:0}),null)
assert(!vendor.bag.some(t=>t.iid==='b'))
const saved=readProfile(JSON.parse(JSON.stringify(customer)))
const bought=saved.bag.find(t=>t.iid==='b')
assert.notEqual(bought.uid,relisted.uid)
assert.deepEqual(bought,{...p.bag[0],uid:bought.uid})
const next={...start(),bag:saved.bag,equip:saved.equip,sets:saved.sets}
const acquired=structuredClone(next)
assert.equal(apply(next,{...order,op:'test-3',from:'b',to:'c',srcRev:2}),'origin')
assert.deepEqual(next,acquired)
console.log('PASS: '+rejected+' denials without mutation, conservation, roll preservation, replay, bank, trade, profile round trip')
