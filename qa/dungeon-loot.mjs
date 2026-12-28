import assert from 'node:assert/strict'
import {dungeons,playable} from '../src/core.js'
import {dropInfo,catalog,sources,collection,comparison} from '../src/ui/dungeon-loot.js'
import {SET_SLOT,SLOTS,PITY,SETS,affixLines,makeItem} from '../src/gear.js'
const v={app:{},profile:{dry:{},xp:0,hero:1}}
for(const [i,d] of dungeons.entries()){
 const {set,practice}=dropInfo(v,i),labels=new Set()
 for(const slot of SET_SLOT[i])for(const hero of playable){
  const profile={...v.profile,hero},before=JSON.stringify(profile)
  const {sets,loose,mats}=catalog({...v,profile},i,0,slot)
  assert.equal(JSON.stringify(profile),before)
  assert(sets.length>=2)
  assert.equal(loose.length,7)
  assert.equal(mats.length,2)
  for(const q of [...sets,...loose,...mats]){
   if(!q.t||q.t.set>=0)labels.add(q.name)
   labels.add(q.label)
   assert(q.icon)
   if(q.t){
    assert.equal(q.stats.length,q.t.rank===4?4:3)
    assert(q.stats.every(([k,s])=>k&&s.startsWith('+')&&!s.includes('NaN')))
    if(q.t.set>=0)assert.equal(q.t.slot,slot)
   }
  }
 }
 const text=[...labels].join(' ')
 for(const k of SET_SLOT[i])assert(set.includes(SLOTS[k]))
 assert.equal(text.includes('长弓'),SET_SLOT[i].includes(0))
 if(i===2)assert(text.includes('潮钟树甲')&&!text.includes('潮钟风靴'))
 for(const name of [...SLOTS,'强化石','洗炼石'])assert(text.includes(name))
 assert.equal(practice.includes('演练无掉落'),d.id[0]==='M')
 assert(!text.includes('宝石'))
 assert.equal(text.includes('潮钟'),i<7)
 assert.equal(text.includes('陨火'),i>=4&&i<=6)
 assert.equal(text.includes('踏雪'),[7,8].includes(i))
 assert.equal(text.includes('流沙'),i>=9)
 v.profile.dry[d.id]=PITY
 assert(dropInfo(v,i).set.includes('本次保底'))
 delete v.profile.dry[d.id]
}
assert.match(dropInfo(v,2,5).main,/传说 52%/)
assert.match(dropInfo(v,2,5).set,/13%/)
v.app.scout=true
assert(catalog(v,2,0,2).mats.some(q=>q.name==='月长石'&&q.help.includes('20 级')))
assert.deepEqual(sources(2,0,'gem')[0],['尾王','×3'])
v.app.online=true
assert(!catalog(v,2,0,2).mats.some(q=>q.name==='月长石'))
console.log('PASS dungeon loot, set pools, echo, pity, gem gate')

const p={hero:1,xp:0,equip:Array(7).fill(0),bag:[],up:Array(7).fill(12)}
const add=(k,slot,page=0)=>{
 const item={...makeItem(4,slot,1,()=>.6,k,1),uid:p.bag.length+1,page}
 p.bag.push(item)
 return item
}
const chest=add(0,2)
add(0,2);add(0,4,2);add(1,0)
p.equip[2]=chest.uid
add(0,3)
const before=JSON.stringify(p)
assert.deepEqual(collection(p,0).map(x=>[x.slot,x.owned,x.equipped]),[[0,false,false],[2,true,true],[3,true,false],[4,false,false]])
assert.deepEqual(collection(p,0)[1].places.map(d=>d.id),['M1','M3','M4'])
for(const [k] of SETS.entries())for(const {slot,places} of collection(p,k)){
 assert(places.length)
 for(const d of places){
  const i=dungeons.indexOf(d)
  assert(SET_SLOT[i].includes(slot))
  assert(catalog({...v,profile:p},i,0,slot).sets.some(q=>q.t.set===k))
 }
}
const {sets,loose}=catalog({...v,profile:p},2,0,2)
const test=comparison(p,sets[0]),base=affixLines(chest)
assert.deepEqual(test.pairs.map(r=>r.a),base.fixed)
assert(test.pairs.every(r=>r.matched))
assert.deepEqual(test.extra,base.extra)
assert(comparison(p,sets[1]).error)
assert.equal(comparison(p,loose[0]).current,undefined)
assert(comparison(p,loose[0]).pairs.every(r=>!r.a&&r.b))
for(const q of [loose[2],sets[3]]){
 const {pairs}=comparison(p,q)
 assert.deepEqual(pairs.map(r=>r.a).sort(),[...base.fixed].sort())
 assert.deepEqual(pairs.map(r=>r.b).filter(Boolean).sort(),q.stats.map(l=>l.join('  ')).sort())
}
assert.equal(JSON.stringify(p),before)
console.log('PASS slot ownership, sources, base affixes, empty slots, wear restrictions, unchanged bag')

const {inspectGear}=await import('../src/ui/gear-view.js')
const {level,price,required}=await import('../src/loot.js')
const {itemTier}=await import('../src/gear.js')
for(const hero of playable)for(const lv of [1,10,20])for(const rank of [1,2]){
 const profile={...p,hero,xp:required(lv)}
 for(let slot=0;slot<SLOTS.length;slot++)for(const pattern of [0,1]){
  const shop=inspectGear(profile,{item:{rank,slot},source:'shop',pattern})
  const sample=makeItem(rank,slot,lv,()=>pattern?.78:.22,-1,hero)
  assert.equal(shop.t.alt,pattern)
  assert.equal(shop.t.lv,itemTier(level(profile)))
  assert.equal(shop.t.kind,sample.kind)
  assert.equal(shop.t.armor,sample.armor)
  assert.deepEqual(shop.t.fx.map(([k])=>k),sample.fx.map(([k])=>k))
  assert.equal(shop.pairs.filter(r=>r.b).length,2)
  assert.deepEqual(shop.price,price(rank-1,lv))
  assert.deepEqual(shop.bonus,['随机附加 '+rank+' 条'])
 }
}
for(const source of ['loot','bag','bank']){
 const view=inspectGear(p,{item:chest,source})
 assert.equal(view.same,source==='bag')
 assert.deepEqual(view.bonus,base.extra)
 assert.equal(view.price,null)
}
assert.equal(JSON.stringify(p),before)
console.log('PASS 924 merchant previews and read-only comparison across bag, bank, rewards')
