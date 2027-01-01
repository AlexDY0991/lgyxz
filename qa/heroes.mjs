import assert from 'node:assert/strict'
import {heroes,seedRng} from '../src/core.js'
import {armorOf,TIERS,makeItem,itemName,itemTier,mainStat} from '../src/gear.js'
import {addItem,bankAction,createProfile,gearAction,level,legal,required,settle,studied,better} from '../src/loot.js'
import {readBank,readProfile} from '../src/saves.js'
import {tradeable} from '../src/trade.js'
import {Playbill} from '../src/playbill.js'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const rng=seedRng(18)
const equip=(p,t)=>gearAction(p,{op:'equip',uid:t.uid})
for(const [i,h] of heroes.entries()){
 const n=i+1,p=createProfile(n,false,'测试'+n)
 for(const item of p.bag.slice(1,5))assert.equal(item.armor,armorOf(n))
 assert.equal(p.bag[0].fx[0][0],mainStat(n))
 assert.ok(h.electives.length>=2)
 for(const [j,k] of h.electives.entries()){
  const l=[8,15,20][j]
  p.xp=required(l-1);assert.ok(!studied(p,k))
  p.xp=required(l);assert.ok(studied(p,k))
 }
 p.xp=required(20)
 // A suggestion may ask for the skill of 25; everything else in it is there at 20.
 for(const [style,kit] of [h,h.second].entries())for(const b of kit?.builds||[]){p.xp=required(b.ids.some(k=>k.endsWith('X'))?25:20);assert.ok(legal(p,n,b.ids),h.name+style+b.name)}
 p.xp=required(20)
 for(let j=0;j<4;j++)settle(p,j,rng)
 assert.deepEqual(p.learn,[])
 assert.deepEqual(readProfile(structuredClone(p)).bag,p.bag)
}
assert.deepEqual([1,7,8,14,15,19,20].map(itemTier),[1,4,8,12,15,15,20])
const names=new Set()
for(const lv of TIERS)for(let s=1;s<=4;s++){
 const pieces=[1,12,13].map(h=>makeItem(2,s,lv,()=>.5,-1,h))
 pieces.forEach(t=>names.add(itemName(t)))
 const [a,b,c]=pieces.map(t=>t.fx[0][1])
 assert.ok(a>b&&b>c)
}
assert.equal(names.size,TIERS.filter(lv=>itemTier(lv)===lv).length*12,'one family for every tier still made')
const tank=createProfile(1,false,'重甲'),mage=createProfile(13,false,'布甲')
const bank=readBank(null),chest=addItem(tank,2,2,-1,rng,15)
assert.match(equip(tank,chest),/需 15/)
tank.xp=required(15)
assert.match(equip(tank,chest),/已装备/)
equip(tank,chest)
bankAction(tank,bank,{op:'deposit',uid:chest.uid})
bankAction(mage,bank,{op:'withdraw',uid:bank.items[0].uid})
const heavy=mage.bag.at(-1)
mage.xp=required(20)
assert.match(equip(mage,heavy),/仅可穿布甲/)
assert.ok(!better(mage,heavy))
gearAction(mage,{op:'preset',i:0})
const saved=mage.sets[12][0]
saved.equip[2]=heavy.uid
assert.match(gearAction(mage,{op:'load',i:0}),/仅可穿布甲/)
assert.ok(!tradeable(mage,heavy))
assert.throws(()=>readProfile(structuredClone(mage)))
const old=createProfile(2,false,'旧档')
old.books.length=old.sets.length=11
old.learn=['F01'];old.books[1][2]='F01'
for(const t of old.bag){delete t.armor;delete t.required}
for(let i=0;i<31;i++)addItem(old,1,2,-1,rng,8)
assert.equal(old.bag.at(-1).page,2)
old.bag.at(-1).page=1
const restored=readProfile(old)
assert.equal(restored.bag.at(-1).page,2)
assert.equal(restored.books.length,heroes.length)
assert.equal(restored.books[1][2],'F01')
assert.equal(restored.bag[2].armor,'布甲')
assert.equal(level(restored),1)

const run=(reel,n)=>{const events=[];for(let i=0;i<n;i++)events.push(...reel.advance(1/30).events);return events}
const combo=new Playbill('H12P');run(combo,110);assert.ok(combo.actor.stack>=5,'趁热 piles up')
const bell=new Playbill('H13W'),[enemy,elite,boss]=bell.actor.scene.mobs
Object.assign(elite,{elite:true,tough:35})
Object.assign(boss,{boss:true,tough:100})
run(bell,26)
assert.ok(enemy.stun>bell.time&&!elite.stun&&!boss.stun)
const cut=8*(1+bell.actor.stat.brk)
assert.equal(elite.tough,35-cut);assert.equal(boss.tough,100-cut)
run(bell,60);assert.ok(enemy.stun<=bell.time)
const moon=new Playbill('H13Q'),scene=moon.actor.scene
run(moon,25)
assert.ok(scene.mobs[0].print.until>moon.time&&scene.mobs[0].print.by===moon.actor.id)
// 蛾群, her first kit, flies four; they come back together.
run(moon,60);assert.equal(scene.pets.length,4)
for(const q of scene.pets.slice())scene.removePet(q)
run(moon,300);assert.equal(scene.pets.length,4)

const dir=mkdtempSync(join(tmpdir(),'chime-family-'))
let host
try{
 host=await startHost({port:0,host:'127.0.0.1',file:join(dir,'test.sqlite')})
 const [father,girl,boy]=await Promise.all([1,13,12].map(h=>new Guest(host.url,h,heroes[h-1].name).join()))
 assert.equal(boy.profile.hero,12)
 await until(()=>boy.frame.units.some(u=>u.model==='moon'&&u.owner===girl.id),'moon visible to another client')
 father.party('invite',{name:girl.profile.name})
 await until(()=>girl.frame.invites?.length,'invite')
 girl.party('accept',{party:girl.frame.invites[0].party})
 const bonded=g=>g.frame.me.stat.bonds?.some(b=>b.id==='family')
 await until(()=>bonded(father)&&bonded(girl),'father and daughter bonuses')
 assert.ok(!bonded(boy))
 girl.party('leave')
 await until(()=>!bonded(father)&&!bonded(girl),'bonuses expire')
}finally{
 if(host)await host.close()
 rmSync(dir,{recursive:true,force:true})
}
console.log('PASS class armor, studies, saves, companion, charm, multiplayer bond')
