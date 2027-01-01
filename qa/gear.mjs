/** Gear: affix counts per quality, slot pools, old-save migration, reroll,
 * salvage, dungeon rewards and the stats combat reads. */
import {strict as assert} from 'node:assert'
import {SET_SLOT,makeItem,setsFor,wearError,itemTier,STATS,SETS,sumGear,DROPS,rerollGold,rollRank,migrateGear,mitigation,foeHit,STR_ARM,INT_RES} from '../src/gear.js'
import {MAX_UP,upCost,createProfile,addItem,gearAction,bankAction,price,sellGold,salvage,settle,stats,runsLeft,better,required} from '../src/loot.js'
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
// 祝福 is the common find, 灵魂 the rare one, and big game gives more of both.
for(const [a,b] of [[DROPS.mob,DROPS.elite],[DROPS.elite,DROPS.chief]])for(const k of ['bless','soul','stone'])assert.ok(a[k]<b[k]);assert.ok(mob.bless>5*mob.soul)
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
p.stone=5;p.gold=2000
let changed=false
for(let i=0;i<3;i++){const before=JSON.stringify(t.ex);gearAction(p,{op:'reroll',uid:t.uid});changed||=before!==JSON.stringify(t.ex)}
assert.ok(changed);assert.equal(JSON.stringify(t.fx),fixed);assert.equal(p.stone,2);assert.equal(p.gold,2000-3*rerollGold(t))
// Salvage gives coin, the ore of its level from 20 on, and half its 祝福 back.
{const g=p.gold,want=salvage(t);assert.equal(want.ore1,undefined);gearAction(p,{op:'dismantle',uid:t.uid});assert.equal(p.gold,g+want.gold);assert.ok(want.gold<sellGold(t))
 for(const [lv,key] of [[20,'ore1'],[30,'ore1'],[35,'ore2'],[40,'ore3']])assert.equal(salvage({rank:4,lv,set:-1,up:0})[key],3)
 assert.equal(salvage({rank:3,lv:20,set:-1,up:6}).bless,3);assert.equal(salvage({rank:3,lv:20,set:-1,up:9}).bless,3)}

// 红绫 buys gear: less than she asks for the same piece, never what is locked or worn.
{
 for(const lv of [1,8,12,15,20,25,30,45,60])for(const tier of [0,1])assert(sellGold({rank:tier+1,lv:itemTier(lv),set:-1})<price(tier,lv),'no profit in buying to sell')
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

// Dungeon clears. From level 20 two a week pay in full: a purple or better, a
// choice of two set pieces, 祝福 and perhaps a 灵魂; the third pays coin only.
const q=createProfile(1,false,'刷本');q.card=9e15;q.xp=required(20)
let souls=0,low=0
for(let week=1;week<=300;week++){
 const i=2+week%2,g=settle(q,i,{rng,week})
 assert.equal(g.stone,DROPS.raid.stone*(i<2?0:1)||DROPS.solo.stone);assert.equal(g.bless,2);souls+=g.soul
 if(g.prize.rank<3)low++
 assert.equal(g.picks.length,2);assert.ok(g.picks.every(t=>t.set>=0&&SET_SLOT[i].includes(t.slot)&&!wearError(1,20,t)));assert.equal(g.left,1)
 assert.equal(settle(q,i,{rng,week}).left,0);const w=q.wins[i],third=settle(q,i,{rng,week})
 assert.ok(third.spent&&!third.prize&&!third.picks&&!third.bless&&third.gold<g.gold*.2&&third.xp<g.xp*.2);assert.equal(q.wins[i],w+1)
 assert.equal(runsLeft(q,week),0);assert.equal(runsLeft(q,week+1),2)
 assert.ok(q.picks.length<=6);q.bag.length=0;q.equip.fill(0);q.xp=required(20)
}
assert.equal(low,0);assert.ok(souls>70&&souls<140,'souls '+souls)
assert.equal(q.stone+q.bless+q.soul,0,'materials fall to the ground, they are not put in the bag')
{
 // Every hero finishes one set from the four dungeons by choosing, and what is chosen stays theirs.
 for(const h of playable){
  const p=createProfile(h,false,'选件');p.xp=required(20);p.bag.length=0;p.equip.fill(0)
  for(let k=0;k<4;k++){
   const g=settle(p,k,{rng,week:1+(k>>1)});assert.equal(p.picks.length,1)
   const saved=readProfile(JSON.parse(JSON.stringify(p)));assert.deepEqual(saved.picks,p.picks,'the offer waits in the save')
   assert.equal(gearAction(p,{op:'pick',i:2}),undefined);assert.match(gearAction(p,{op:'pick',i:0}),/绑定自用/);assert.equal(p.picks.length,0);assert.equal(gearAction(p,{op:'pick',i:0}),undefined,'one of the two, once')
   const t=p.bag.at(-1);assert.ok(t.bind&&t.set>=0&&!wearError(h,20,t))
  }
  assert.equal(new Set(p.bag.map(t=>t.set)).size,1,'hero '+h+': the first of the two goes on with the set begun');assert.equal(new Set(p.bag.map(t=>t.slot)).size,4)
 }
 // Below level 20 nothing is counted, and only the first clear offers a piece.
 const young=createProfile(1,false,'新人');young.xp=required(12)
 for(let k=0;k<5;k++){const g=settle(young,0,{rng,week:7});assert.equal(!!g.picks,k===0);assert.ok(g.prize&&!g.spent);assert.equal(young.runs?.[1]||0,0)}
}

// Enhancement belongs to the piece. Six steps cannot fail; the last three ask
// for a 灵魂, and a miss goes back to +6, never lower and never broken.
{
 const p=createProfile(1,false,'工匠');p.xp=required(20);p.gold=1e6
 const t=addItem(p,3,0,-1,rng,20);p.equip[0]=t.uid;assert.equal(MAX_UP,9)
 for(let k=1;k<=MAX_UP;k++){
  const [bless,soul,chance]=upCost(k)
  assert.match(gearAction(p,{op:'upgrade',i:0,target:k===1?5:k-1}),/等级已变化/)
  p.bless=p.soul=0;const poor=structuredClone(p);assert.match(gearAction(p,{op:'upgrade',i:0}),k<=6?/祝福之石/:/灵魂之石/);assert.deepEqual(p,poor)
  p.bless=bless;p.soul=soul
  if(k<=6){assert.deepEqual([bless,soul,chance],[1,0,100])}
  else{
   assert.deepEqual([bless,soul,chance],[0,1,[80,60,40][k-7]])
   const gold=p.gold;assert.match(gearAction(p,{op:'upgrade',i:0},()=>.999),/没有成.*\+6/);assert.equal(t.up,6);assert.equal(p.gold,gold,'never gold');assert.equal(p.soul,0)
   t.up=k-1;p.soul=1
  }
  const gold=p.gold;gearAction(p,{op:'upgrade',uid:t.uid,target:k},()=>0);assert.equal(t.up,k);assert.equal(p.gold,gold);assert.equal(p.bless+p.soul,0);assert.equal(p.up[0],k)
 }
 assert.match(gearAction(p,{op:'upgrade',i:0}),/顶级/);assert.equal(readProfile(JSON.parse(JSON.stringify(p))).bag.find(x=>x.uid===t.uid).up,9)
 // It leaves with the piece; a fresh one of the same kind is judged as if raised as far.
 const plain=addItem(p,4,0,-1,()=>.9,20);assert.ok(better(p,plain));gearAction(p,{op:'equip',uid:plain.uid});assert.equal(p.up[0],0);gearAction(p,{op:'equip',uid:t.uid});assert.equal(p.up[0],9)
}
// 老铁 makes the slot that is asked for; 红绫 trades 祝福, one dear one a day.
{
 const p=createProfile(4,false,'打造');p.card=9e15;p.xp=required(35);p.gold=1e6;p.bag.length=0;p.equip.fill(0);const now=1.8e12
 assert.match(gearAction(p,{op:'craft',i:2,ore:'ore2'}),/40 份霜纹银/);p.ore2=40;assert.match(gearAction(p,{op:'craft',i:2,ore:'ore2'}),/1 颗祝福/);p.bless=1
 const gold=p.gold;assert.match(gearAction(p,{op:'craft',i:2,ore:'ore2'},rng),/老铁打好了/);const t=p.bag.at(-1);assert.deepEqual([t.rank,t.slot,t.lv,wearError(4,35,t)],[4,2,30,'']);assert.equal(p.gold,gold-3000);assert.equal(p.ore2+p.bless,0)
 p.xp=required(40);for(const k of ['ore1','ore3']){p[k]=40;p.bless=1;gearAction(p,{op:'craft',i:0,ore:k},rng)}assert.deepEqual(p.bag.slice(-2).map(t=>t.lv),[30,40],'only the ore of the sands goes past thirty')
 assert.match(gearAction(p,{op:'blessBuy'},rng,now),/买到/);assert.match(gearAction(p,{op:'blessBuy'},rng,now),/卖完/);assert.match(gearAction(p,{op:'blessBuy'},rng,now+864e5),/买到/)
 const g=p.gold;assert.match(gearAction(p,{op:'blessSell',n:2}),/×2/);assert.equal(p.gold-g,1000);assert.equal(p.bless,0);assert.equal(gearAction(p,{op:'blessSell',n:1}),'祝福之石不够')
}
// The rework of 2026-12: slot enhancement moves onto what is worn, never for less; 星尘 and 强化石 become 祝福.
{
 const p=createProfile(9,false,'旧强化');p.xp=required(20);p.bag.length=0;for(let s=0;s<7;s++)p.equip[s]=addItem(p,3,s,-1,rng,20).uid
 const old=JSON.parse(JSON.stringify(p));delete old.forgeV;old.up=[15,9,7,6,3,0,13];old.dust=200;old.forgeStone=9;delete old.bless
 for(const t of old.bag){delete t.up;if(t.armor)t.armor='布甲'}
 const back=readProfile(old),at=s=>back.bag.find(t=>t.uid===back.equip[s])
 assert.deepEqual([0,1,2,3,4,5,6].map(s=>at(s).up||0),[9,8,7,6,3,0,9]);assert.equal(back.bless,3+1+2);assert.ok(!('dust' in back)&&!('forgeStone' in back))
 assert.equal(at(2).armor,'皮甲','黎晓 wears leather now');assert.equal(wearError(9,20,at(2)),'')
 assert.deepEqual(readProfile(JSON.parse(JSON.stringify(back))),back,'converted once')
}

// An old save converts: six-slot gear, relics gone, upgrades kept on the piece worn.
const old=JSON.parse(JSON.stringify(createProfile(1,false,'旧档')))
delete old.gearV;delete old.forgeV;delete old.stone
old.serial=3;old.up=[1,2,3,0,0,4];old.dust=0
old.bag=[{uid:1,rank:2,slot:1,key:null,lv:12,aff:0,lock:false,page:0},{uid:2,rank:3,slot:4,key:'GA05',lv:20,aff:1,lock:true,page:0},{uid:3,rank:4,slot:6,key:'GR01',lv:20,aff:-1,lock:true,page:0}]
old.equip=[0,1,0,0,2,0,3];old.sets=old.sets.map(()=>[null,null])
const m=readProfile(old)
assert.equal(m.bag.length,2)
assert.deepEqual(m.up,[0,0,2,0,0,0,0],'on the piece worn');assert.ok(m.bless>=1,'steps of an empty slot come back as 祝福')
assert.equal(m.equip[2],1);assert.equal(m.equip[6],2)
assert.equal(m.bag[0].rank,3);assert.equal(m.bag[1].rank,4)
assert.equal(migrateGear(m),m)
// And reads back unchanged.
assert.deepEqual(readProfile(JSON.parse(JSON.stringify(m))).bag,m.bag)

// Cape colours are retired: every colour bought is paid back once, in full.
{
 const cloth=(v={})=>({...JSON.parse(JSON.stringify(createProfile(9,false,'换色'))),gold:300,dust:7,...v})
 const back=readProfile(cloth({dye:2,dyes:[0,2,3]}))
 assert.deepEqual([back.gold,back.dye,back.dyes,back.refund],[1500,0,[0],[1200]])
 const again=readProfile(JSON.parse(JSON.stringify(back)))
 assert.deepEqual([again.gold,again.refund],[1500,[1200]],'paid once, still to be announced')
 // Repeats and damaged lists neither pay twice nor lock anybody out.
 assert.equal(readProfile(cloth({dyes:[0,1,1,1]})).gold,900)
 for(const v of [{dye:0,dyes:[0]},{dye:9,dyes:'x'},{dye:undefined,dyes:undefined}]){
  const p=readProfile(cloth(v));assert.equal(p.gold,300);assert.ok(!('refund' in p))
 }
 // An old page may still ask to buy one: nothing is charged.
 assert.match(gearAction(back,{op:'dye',i:1}),/已取消/);assert.deepEqual([back.gold,back.dye],[1500,0])
}

// Levels make the skills stronger by themselves; points of old saves are dropped.
const sk=createProfile(2,false,'技能')
assert.deepEqual(stats(sk).rank,[0,0,0,0]);sk.xp=required(12);sk.gold=5000
assert.equal(stats(sk).pts.reduce((a,b)=>a+b),11);assert.deepEqual(stats(sk).pts,[4,3,3,1])
assert.ok(gearAction(sk,{op:'skillUp',i:0}).includes('刷新'));gearAction(sk,{op:'skillReset'});assert.equal(sk.gold,5000)
const bad=JSON.parse(JSON.stringify(sk));bad.pts=[9,9,9,4]
assert.ok(!('pts' in readProfile(bad)));assert.deepEqual(stats(readProfile(bad)).pts,[4,3,3,1])
// Salvage by chosen qualities, many at once, locks, sort, bank in bulk.
{
 const q=createProfile(1,false,'批量'),r2=seedRng(11),made=[]
 for(let i=0;i<15;i++)made.push(addItem(q,i%5,i%7,-1,r2,10))
 made[3].lock=true // purple, locked
 const n0=q.bag.length,d0=q.gold
 assert.match(gearAction(q,{op:'salvage',ranks:[3]}),/拆解 2 件/,'two unlocked purples')
 assert.equal(q.bag.length,n0-2);assert.ok(q.gold>d0)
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
 const two=bank.items.slice(0,2).map(t=>t.uid),dd=q.gold
 assert.match(bankAction(q,bank,{op:'bankDismantle',uids:[two[0]]}),/拆解仓库里 1 件/);assert.ok(q.gold>dd)
 assert.match(bankAction(q,bank,{op:'withdrawMany',uids:bank.items.map(t=>t.uid)}),/取出 \d+ 件/);assert.equal(bank.items.length,0)
 assert.match(bankAction(q,bank,{op:'bankGold',amount:0})||'',/^$/)
 q.gold=777;bankAction(q,bank,{op:'bankGold',amount:345});assert.equal(bank.gold,345);assert.equal(q.gold,432)
}
console.log('Gear: qualities, slot affixes, sets, drops, reroll, salvage, bulk actions, rewards, old-save migration and skill points PASS')
{ // 十六流派: what a piece is for, and two sets of clothes.
 const {suits,worth}=await import('../src/gear.js'),{waiting,suitOf,kept}=await import('../src/loot.js')
 const piece=(...fx)=>({rank:3,slot:5,lv:20,set:-1,required:1,fx:[['str',6],...fx],ex:[]})
 assert.equal(suits(12,piece(['crit',3],['haste',2.5])),0);assert.equal(suits(12,piece(['cdmg',10],['brk',8])),1);assert.equal(suits(12,piece(['hp',70],['dodge',2.5])),-1)
 assert.equal(suits(11,piece(['leech',1.2],['arm',25])),1);assert.equal(suits(11,piece(['heal',5],['hp',70])),0);assert.equal(suits(2,piece(['crit',3])),-1,'one kit only')
 assert.ok(worth(12,piece(['cdmg',10],['brk',8]),0,1)>worth(12,piece(['cdmg',10],['brk',8]),0,0)*1.3)
 const p=createProfile(12,false,'两套');p.xp=required(20);for(const t of p.bag)Object.assign(t,{lock:false})
 const first=p.equip.slice(),amulet=addItem(p,3,5,-1,()=>.5,20);amulet.fx=[['str',14],['cdmg',20],['brk',16]];amulet.ex=[]
 assert.ok(waiting(p,1).includes(amulet))
 assert.match(gearAction(p,{op:'style',i:1}),/已换成/);assert.deepEqual(p.equip,first,'nothing remembered yet, nothing moved')
 gearAction(p,{op:'equip',uid:amulet.uid});gearAction(p,{op:'style',i:0,gear:true});assert.deepEqual(p.equip,first,'back in the first kit’s clothes')
 assert.ok(kept(p,amulet));const n=p.bag.length;gearAction(p,{op:'sell',uids:[amulet.uid]});assert.equal(p.bag.length,n,'not sold by the handful');assert.equal(suitOf(p,1)[5],amulet)
 gearAction(p,{op:'style',i:1});assert.deepEqual(p.equip,first,'skills alone');gearAction(p,{op:'style',i:0,gear:true})
 const {readProfile}=await import('../src/saves.js'),q=readProfile(structuredClone(p));assert.deepEqual(q.suits,p.suits);const old=structuredClone(p);delete old.suits;assert.deepEqual(readProfile(old).suits,[null,null])
}
console.log('PASS gear: what suits which kit, two sets of clothes, and nothing of them lost in bulk')
