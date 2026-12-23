/** Gear: affix counts per quality, slot pools, old-save migration, reroll,
 * salvage, dungeon rewards and the stats combat reads. */
import {strict as assert} from 'node:assert'
import {makeItem,PITY,setsFor,wearError,itemTier,STATS,SETS,sumGear,DROPS,rollRank,migrateGear,mitigation,foeHit,STR_ARM,INT_RES} from '../src/gear.js'
import {MAX_UP,upCost,createProfile,addItem,gearAction,bankAction,price,sellGold,settle,pityText,stats,required,pointsLeft} from '../src/loot.js'
import {readProfile,readBank} from '../src/saves.js'
import {seedRng,playable,dungeons} from '../src/core.js'
import {Game} from '../src/game.js'

const rng=seedRng(5)
const counts={0:[2,1,1],1:[2,1,1],2:[2,2,2],3:[3,1,2],4:[4,2,3]}
for(let k=0;k<400;k++){
 const rank=k%5,slot=k%7,t=makeItem(rank,slot,1+k%20,rng)
 const [f,lo,hi]=counts[rank]
 assert.equal(t.fx.length,f)
 assert.ok(t.ex.length>=lo&&t.ex.length<=hi,'extra count '+rank+' '+t.ex.length)
 for(const [s,v] of [...t.fx,...t.ex])assert.ok(STATS[s]&&v>0)
 // Armor pieces never roll offense on fixed lines; weapons never roll armor.
 if(slot===0)assert.ok(!t.fx.concat(t.ex).some(([s])=>['arm','res','hp'].includes(s)))
 if(slot===2)assert.ok(!t.fx.some(([s])=>['crit','cdmg','str','int'].includes(s)))
}
// Higher quality and level give bigger numbers.
const avg=(rank,lv)=>{let n=0;for(let i=0;i<200;i++)n+=makeItem(rank,2,lv,rng).fx[0][1];return n/200}
assert.ok(avg(4,20)>avg(2,20)&&avg(2,20)>avg(0,20)&&avg(2,20)>avg(2,1))
// Set pieces are orange and carry the set's main stat.
const s=makeItem(0,0,20,rng,1)
assert.equal(s.rank,4);assert.equal(s.set,1);assert.equal(s.fx[0][0],'int')

// Drop tables add up and mobs rarely drop orange.
for(const t of Object.values(DROPS))assert.ok(Math.abs(t.ranks.reduce((a,b)=>a+b)-1)<1e-9)
const mob=DROPS.mob,perKill=mob.ranks.map(p=>p*mob.chance)
assert.ok(perKill[0]>.033&&perKill[1]>.018)
assert.deepEqual(perKill.slice(2).map(x=>Math.round(x*1e6)),[7200,1620,180])
let orange=0;for(let i=0;i<100000;i++)if(rollRank(mob,rng)===4)orange++
assert.ok(orange>75&&orange<165,'orange '+orange)

// Strength makes attack power and armor, intelligence spell power and magic
// resistance; a class's skills use its own power. Set bonuses apply.
const w={rank:2,slot:0,lv:20,set:-1,fx:[['str',10]],ex:[]}
assert.equal(sumGear(1,20,[w],[]).add.power,10)
assert.equal(sumGear(4,20,[w],[]).add.power,0)
const sw=sumGear(4,20,[w],[]),bare=sumGear(4,20,[],[])
assert.equal(sw.atk-bare.atk,10);assert.equal(sw.mag,bare.mag);assert.equal(sw.arm-bare.arm,Math.round(10*STR_ARM))
const wi={...w,fx:[['int',20]]},si=sumGear(1,20,[wi],[])
assert.equal(si.mag-bare.mag,20);assert.equal(si.power,sumGear(1,20,[],[]).power,'intelligence does not raise a warrior\'s skills')
assert.equal(si.res-sumGear(1,20,[],[]).res,Math.round(20*INT_RES),'but it does give magic resistance')
const four=[0,2,3,4].map(slot=>({rank:4,slot,lv:20,set:0,fx:[['str',10]],ex:[]}))
const st=sumGear(1,20,four,[0,0,0,0,0,0,0])
assert.ok(Math.abs(st.add.power-43.2)<1e-9);assert.deepEqual(st.gear,['GA02'])
// Defense: more armor, less damage; higher foes see through more of it.
assert.ok(mitigation(100,10)>mitigation(50,10)&&mitigation(100,10)>mitigation(100,20))
assert.ok(foeHit(20)>foeHit(1))

// A new character wears seven white pieces.
const p=createProfile(4,false,'测试')
assert.equal(p.equip.filter(Boolean).length,7);assert.equal(p.up.length,7)
assert.ok(stats(p).hp>0)

// Reroll spends stones and gold and changes only the extra lines.
const t=addItem(p,3,1,-1,rng,10)
const fixed=JSON.stringify(t.fx)
assert.match(gearAction(p,{op:'reroll',uid:t.uid}),/洗炼石/)
p.stone=5;p.gold=500
let changed=false
for(let i=0;i<3;i++){const before=JSON.stringify(t.ex);gearAction(p,{op:'reroll',uid:t.uid});changed||=before!==JSON.stringify(t.ex)}
assert.ok(changed);assert.equal(JSON.stringify(t.fx),fixed);assert.equal(p.stone,1)
// Salvage gives stardust by quality.
const dust=p.dust;gearAction(p,{op:'dismantle',uid:t.uid});assert.equal(p.dust,dust+8)

// 红绫 buys gear: less than she asks for the same piece, never what is locked or worn.
{
 for(const lv of [1,8,12,15,20,25,30,45,60])for(const tier of [0,1])assert(sellGold({rank:tier+1,lv:itemTier(lv),set:-1})<price(tier,lv)[0],'no profit in buying to sell')
 const s=createProfile(1,false,'卖家');s.gold=0
 const a=addItem(s,2,1,-1,()=>.5,20),b=addItem(s,3,2,-1,()=>.5,20),c=addItem(s,1,3,-1,()=>.5,20);b.lock=true;s.equip[3]=c.uid
 assert.match(gearAction(s,{op:'sell',uids:[a.uid,b.uid,c.uid]}),/卖给红绫.*2 件上锁或使用中未卖/)
 assert.equal(s.gold,sellGold(a));assert(!s.bag.includes(a)&&s.bag.includes(b)&&s.bag.includes(c))
 assert.equal(gearAction(s,{op:'sell',uids:[a.uid]}),undefined,'sold once');assert.equal(s.gold,sellGold(a))
 const w=new Game({online:true}),p=w.join(s);b.lock=false
 assert.equal(p.scene.z.id,1);w.send(p,{op:'gear',action:{op:'sell',uids:[b.uid]}});assert(s.bag.some(t=>t.uid===b.uid),'only in port')
 p.scene.leave(p);w.scene(8).enter(p);assert.equal(p.scene.z.id,8);const g0=p.data.gold;w.send(p,{op:'gear',action:{op:'sell',uids:[b.uid]}});assert.equal(p.data.gold-g0,sellGold(b))
 const bank=readBank(null),k=addItem(s,3,2,-1,()=>.5,20);bankAction(s,bank,{op:'depositMany',uids:[k.uid]})
 const g1=s.gold;assert.match(bankAction(s,bank,{op:'bankSell',uids:bank.items.map(t=>t.uid)}),/卖出仓库里 1 件/);assert.equal(s.gold-g1,sellGold(k));assert.equal(bank.items.length,0)
}

// Dungeon clears: purple or better, plus stones; raids sometimes drop set pieces.
const q=createProfile(1,false,'刷本')
let sets=0,low=0
for(let i=0;i<300;i++){
 const g=settle(q,2+i%2,rng)
 assert.equal(g.stone,2);assert.ok([0,3].includes(g.forgeStone))
 if(g.prize.rank<3)low++
 if(g.rel){sets++;assert.equal(g.rel.set>=0,true);assert.ok([2,0].includes(g.rel.slot))}
 q.bag.length=0
}
assert.equal(low,0);assert.ok(sets>10&&sets<60,'sets '+sets);assert.equal(q.stone,0);assert.equal(q.forgeStone,0)

// The guarantee: twelve clears without a set piece of one's own, and the next has one.
{
 const never=()=>.999,name=dungeons[3].id
 for(const h of playable){
  const p=createProfile(h,false,'保底');p.xp=required(20)
  for(let k=1;k<=PITY;k++){const g=settle(p,3,never);assert.equal(g.rel,null);assert.equal(p.dry[name],k)}
  assert.match(pityText(p,3),/下次必出/);assert.equal(readProfile(JSON.parse(JSON.stringify(p))).dry[name],PITY,'the count is saved')
  assert.equal(pityText(p,2),'套装保底：已打 0 / 12 次','each dungeon counts for itself')
  const g=settle(p,3,rng),mine=setsFor(h,20)
  assert.ok(g.pity&&g.rel.slot===0&&mine.includes(g.rel.set)&&!wearError(h,20,g.rel),'a piece hero '+h+' can wear');assert.equal(p.dry[name],0)
  // The four dungeons finish one and the same set.
  p.bag.length=0;p.equip.fill(0);g.rel.uid=++p.serial;g.rel.page=0;p.bag.push(g.rel)
  for(const i of [0,1,2]){p.dry[dungeons[i].id]=PITY;const t=settle(p,i,rng).rel;assert.equal(t.set,g.rel.set);t.uid=++p.serial;t.page=0;p.bag.push(t)}
  assert.equal(new Set(p.bag.map(t=>t.slot)).size,4);assert.ok(readProfile(JSON.parse(JSON.stringify(p))))
 }
 // Alone a lucky piece starts the count again; in a team it goes to the dice, so the count runs on.
 const lucky=(alone)=>{const p=createProfile(1,false,'运气');p.xp=required(20);for(;;){p.dry[name]=5;const g=settle(p,3,rng,0,alone);if(g.rel&&setsFor(1,20).includes(g.rel.set)&&!wearError(1,20,g.rel))return p.dry[name]}}
 assert.equal(lucky(true),0);assert.equal(lucky(false),6)
 for(const bad of [-1,13,1.5,'x'])assert.equal(readProfile({...createProfile(1,false,'坏档'),dry:{[name]:bad}}).dry[name],undefined)
 const old=createProfile(1,false,'老档');delete old.dry;assert.deepEqual(readProfile(old).dry,{})
}

// Old saves start with no forge stones. Attempts are atomic, even on failure.
const smith=createProfile(1,false,'工匠'),attempt={op:'upgrade',i:0}
delete smith.forgeStone
const smithSave=readProfile(smith)
assert.equal(smithSave.forgeStone,0);assert.equal(MAX_UP,15)
smithSave.gold=100000;smithSave.dust=500
for(let k=1;k<=MAX_UP;k++){
 const [g,d,n,chance]=upCost(k)
 assert.match(gearAction(smithSave,{...attempt,target:k-1}),/等级已变化/)
 if(k<=7){assert.equal(chance,100);assert.equal(n,0)}
 else{
  assert.equal(chance,[80,80,80,60,60,50,50,40][k-8])
  assert.ok(chance>0&&chance<=upCost(k-1)[3]&&n>upCost(k-1)[2])
  const snapshot=structuredClone(smithSave)
  assert.match(gearAction(smithSave,attempt),/强化石/)
  assert.deepEqual(smithSave,snapshot)
  smithSave.forgeStone=2*n
  assert.match(gearAction(smithSave,attempt,()=>.999),/失败/)
  assert.equal(smithSave.up[0],k-1);assert.equal(smithSave.forgeStone,n)
  assert.equal(smithSave.gold,snapshot.gold-g);assert.equal(smithSave.dust,snapshot.dust-d)
  assert.ok(smithSave.v>snapshot.v)
 }
 gearAction(smithSave,attempt,()=>0)
 assert.equal(smithSave.up[0],k);assert.equal(smithSave.forgeStone,0)
}
const top=structuredClone(smithSave)
assert.match(gearAction(smithSave,attempt),/顶级/)
assert.deepEqual(readProfile(smithSave),top)

// An old save converts: six-slot gear, relics to stardust, upgrades kept.
const old=JSON.parse(JSON.stringify(createProfile(1,false,'旧档')))
delete old.gearV;delete old.stone
old.serial=3;old.up=[1,2,3,0,0,4];old.dust=0
old.bag=[{uid:1,rank:2,slot:1,key:null,lv:12,aff:0,lock:false,page:0},{uid:2,rank:3,slot:4,key:'GA05',lv:20,aff:1,lock:true,page:0},{uid:3,rank:4,slot:6,key:'GR01',lv:20,aff:-1,lock:true,page:0}]
old.equip=[0,1,0,0,2,0,3];old.sets=old.sets.map(()=>[null,null])
const m=readProfile(old)
assert.equal(m.bag.length,2);assert.equal(m.dust,12)
assert.deepEqual(m.up,[0,4,2,3,0,1,0])
assert.equal(m.equip[2],1);assert.equal(m.equip[6],2)
assert.equal(m.bag[0].rank,3);assert.equal(m.bag[1].rank,4)
assert.equal(migrateGear(m),m)
// And reads back unchanged.
assert.deepEqual(readProfile(JSON.parse(JSON.stringify(m))).bag,m.bag)

// Cape colours are retired: every colour bought is paid back once, in full.
{
 const cloth=(v={})=>({...JSON.parse(JSON.stringify(createProfile(9,false,'换色'))),gold:300,dust:7,...v})
 const back=readProfile(cloth({dye:2,dyes:[0,2,3]}))
 assert.deepEqual([back.gold,back.dust,back.dye,back.dyes,back.refund],[1300,47,0,[0],[1000,40]])
 const again=readProfile(JSON.parse(JSON.stringify(back)))
 assert.deepEqual([again.gold,again.dust,again.refund],[1300,47,[1000,40]],'paid once, still to be announced')
 // Repeats and damaged lists neither pay twice nor lock anybody out.
 assert.equal(readProfile(cloth({dyes:[0,1,1,1]})).gold,800)
 for(const v of [{dye:0,dyes:[0]},{dye:9,dyes:'x'},{dye:undefined,dyes:undefined}]){
  const p=readProfile(cloth(v));assert.equal(p.gold,300);assert.ok(!('refund' in p))
 }
 // An old page may still ask to buy one: nothing is charged.
 assert.match(gearAction(back,{op:'dye',i:1}),/已取消/);assert.deepEqual([back.gold,back.dye],[1300,0])
}

// Skill points: one per level, caps of 10 and 5, reset refunds all.
const sk=createProfile(2,false,'技能')
assert.equal(pointsLeft(sk),0);assert.ok(gearAction(sk,{op:'skillUp',i:0}).includes('没有剩余'))
sk.xp=required(12);sk.gold=5000
assert.equal(pointsLeft(sk),11)
for(let n=0;n<11;n++)gearAction(sk,{op:'skillUp',i:n<9?0:3})
assert.deepEqual(sk.pts,[9,0,0,2]);assert.equal(pointsLeft(sk),0)
assert.equal(stats(sk).rank[0],9);assert.equal(stats(sk).rank[3],2)
sk.xp=required(20)
assert.ok(gearAction(sk,{op:'skillUp',i:0}).includes('最高'))
gearAction(sk,{op:'skillReset'});assert.deepEqual(sk.pts,[0,0,0,0]);assert.equal(sk.gold,5000-600)
const bad=JSON.parse(JSON.stringify(sk));bad.pts=[9,9,9,4]
assert.deepEqual(readProfile(bad).pts,[0,0,0,0])
// Salvage by chosen qualities, many at once, locks, sort, bank in bulk.
{
 const q=createProfile(1,false,'批量'),r2=seedRng(11),made=[]
 for(let i=0;i<15;i++)made.push(addItem(q,i%5,i%7,-1,r2,10))
 made[3].lock=true // purple, locked
 const n0=q.bag.length,d0=q.dust
 assert.match(gearAction(q,{op:'salvage',ranks:[3]}),/拆解 2 件/,'two unlocked purples')
 assert.equal(q.bag.length,n0-2);assert.equal(q.dust,d0+16)
 assert.ok(q.bag.includes(made[3]),'locked piece kept')
 const blues=q.bag.filter(t=>t.rank===2&&!q.equip.includes(t.uid)).map(t=>t.uid)
 assert.match(gearAction(q,{op:'dismantleMany',uids:[...blues,q.equip[0],made[3].uid]}),/拆解 3 件.*2 件上锁或使用中未拆/)
 gearAction(q,{op:'lockMany',uids:q.bag.map(t=>t.uid),lock:true});assert.ok(q.bag.every(t=>t.lock))
 gearAction(q,{op:'lockMany',uids:q.bag.map(t=>t.uid),lock:false})
 gearAction(q,{op:'sort'})
 for(let i=1;i<q.bag.length;i++){const a=q.bag[i-1],b=q.bag[i];assert.ok(a.slot<b.slot||a.slot===b.slot&&a.rank>=b.rank,'sorted by slot then quality')}
 const bank=readBank(null),free=q.bag.filter(t=>!q.equip.includes(t.uid)).map(t=>t.uid)
 assert.match(bankAction(q,bank,{op:'depositMany',uids:[...free,q.equip[1]]}),/存入仓库 \d+ 件 · 1 件未存/)
 assert.equal(bank.items.length,free.length)
 bankAction(q,bank,{op:'bankSort'})
 const two=bank.items.slice(0,2).map(t=>t.uid),dd=q.dust
 assert.match(bankAction(q,bank,{op:'bankDismantle',uids:[two[0]]}),/拆解仓库里 1 件/);assert.ok(q.dust>dd)
 assert.match(bankAction(q,bank,{op:'withdrawMany',uids:bank.items.map(t=>t.uid)}),/取出 \d+ 件/);assert.equal(bank.items.length,0)
 assert.match(bankAction(q,bank,{op:'bankGold',amount:0})||'',/^$/)
 q.gold=777;bankAction(q,bank,{op:'bankGold',amount:345});assert.equal(bank.gold,345);assert.equal(q.gold,432)
}
console.log('Gear: qualities, slot affixes, sets, drops, reroll, salvage, bulk actions, rewards, old-save migration and skill points PASS')
