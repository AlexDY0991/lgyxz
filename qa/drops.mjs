import assert from 'node:assert/strict'
import {ground} from '../src/ui/drops.js'
import {Game} from '../src/game.js'
import {playable,seedRng,step} from '../src/core.js'
import {addItem,active} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {geared} from './runs.mjs'
import {decks} from '../src/playbill.js'
import {Records} from '../src/records.js'
import {GEMS_OPEN} from '../src/gems.js'
// One more pile for each hero of level 20 once gems are open.
const GEM=GEMS_OPEN?1:0

assert.deepEqual(playable,[1,2,3,4,7,8,9,10,11,12,13])
assert.ok(!decks.flat().some(key=>/^H0[56]/.test(key)))
for(const [old,next] of [[5,4],[6,13]]){
 const p=geared(old,20,3,3)
 p.books[old-1][1]='B02'
 p.sets[old-1][1]={ids:active(p).slice(),equip:p.equip.slice()}
 const db=new Records(':memory:')
 db.create('test',0,p)
 assert.equal(db.roster('test')[0].hero,next)
 const q=db.loadHero('test',0)
 assert.equal(q.hero,next)
 assert.deepEqual(active(q),q.sets[next-1][1].ids)
 assert.equal(active(q)[1],'B02')
 assert.equal(q.xp,p.xp);assert.equal(q.name,p.name)
 assert.deepEqual(q.bag,p.bag);assert.deepEqual(q.equip,p.equip)
 assert.deepEqual(readProfile(structuredClone(q)),q)
 db.close()
}
const w=new Game({online:true,rng:seedRng(15)})
const a=w.join(geared(4,20,2)),b=w.join(geared(1,20,2)),outsider=w.join(geared(13,20,2))
const g=a.scene
g.mobs=[]
const use=(p,d)=>w.send(p,{op:'use',id:d.id})
const vote=(p,d,choice='need')=>w.send(p,{op:'lootVote',id:d.id,choice,value:100})
const bag=p=>p.data.bag.length
const monster=()=>g.spawn('moss',step(a,1,10),'mob')
const drop=(rank,crew=[a,b])=>{
 const source=monster()
 g.gearDrop(a,source,crew,rank,20)
 return [...g.drops.values()].at(-1)
}
const tick=n=>{for(let i=0;i<n;i++)w.tick()}
// Force one actual hunting roll. XP/gold are immediate, equipment is not.
const coins=a.data.gold
g.rng=()=>0;g.kill(monster(),a);g.rng=w.rng
assert.ok(a.data.gold>coins);assert.equal(bag(a),7)
assert.deepEqual(w.snapshot(a).drops.map(d=>d.item.material||'gear').sort(),['bless','gear','soul','stone'],'level 20 on the mainland: no ore, no map')
assert.equal(a.data.stone,0)
const stone=w.snapshot(a).drops.find(d=>d.item.material==='stone')
use(outsider,stone);assert.equal(outsider.data.stone,0)
use(a,stone);use(a,stone);assert.equal(a.data.stone,1);assert.equal(bag(a),7)
assert.equal(w.snapshot(outsider).drops.length,0)
const solo=[...g.drops.values()].find(d=>!d.item.material)
use(outsider,solo);assert.equal(bag(outsider),7)
{const at={x:a.x,y:a.y};for(const d of [...g.drops.values()]){a.x=d.x;a.y=d.y;w.send(a,{op:'use'});use(a,d);tick(9)}Object.assign(a,at)}assert.equal(bag(a),8);assert.equal(w.snapshot(a).drops.length,0,'one press, one thing, nearest first')
const orange=drop(4)
assert.ok(!orange.rolling);use(a,orange);assert.equal(bag(a),9)
w.send(a,{op:'party',act:'invite',id:b.id})
w.send(b,{op:'party',act:'accept',party:b.invites[0].party})
g.rng=()=>0
g.loot(a,{...a,elite:true},[a,b]);g.rng=w.rng
const forge=w.snapshot(a).drops.find(d=>d.item.material==='bless')
assert.ok(forge&&!forge.rolling);assert.equal(a.data.bless,1)
assert.ok(!w.snapshot(b).drops.some(d=>d.item.material))
use(b,forge);use(a,forge);use(a,forge)
assert.equal(b.data.bless,0);assert.equal(a.data.bless,2)
assert.equal(bag(a),9)
const blue=drop(2)
use(b,blue);use(a,blue)
assert.equal(bag(b),8);assert.equal(bag(a),9)
const purple=drop(3)
assert.equal(w.snapshot(b).rolls.length,1)
// Render the actual rolling drop at the new card location. A label
// beneath the buttons could otherwise turn a pickup into a vote.
for(const pad of [true,false]){
 const frame=w.snapshot(b),labels=[],blank=()=>{}
 const canvas=new Proxy({globalAlpha:1,createLinearGradient:()=>({addColorStop:blank}),createRadialGradient:()=>({addColorStop:blank})},{get:(g,k)=>g[k]??blank})
 const engine={screen:(x,y)=>x===frame.me.x&&y===frame.me.y?[850,450]:[1490,260]}
 const view={g:canvas,app:{pad,engine,settings:{motion:false}},scale:1,W:1704,H:786,safeR:0,
  artIcon:blank,rect:blank,center:blank,action:(id,name,x,y,w,h)=>{if(id===purple.id)labels.push([y,h])}}
 globalThis.document={createElement:()=>({getContext:()=>canvas})}
 try{ground(view,frame)}finally{delete globalThis.document}
 assert.equal(labels.length,1)
 if(pad)assert.ok(labels[0][0]>=379||labels[0][0]+labels[0][1]<=235)
}
assert.equal(w.snapshot(outsider).rolls.length,0)
use(b,purple);vote(outsider,purple);vote(a,purple);vote(a,purple,'pass')
assert.equal(bag(b),8);assert.equal(w.snapshot(a).rolls[0].choice,'need')
const random=w.rng
let dice=[.03,.92,.1]
w.rng=()=>dice.shift()
vote(b,purple)
w.rng=random
assert.equal(bag(b),9);assert.equal(bag(a),9)
assert.ok(b.lootResult.line.includes('93 点'))
assert.deepEqual(b.data.bag.at(-1).fx,purple.item.fx)
vote(b,purple);use(a,purple)
assert.equal(bag(b),9);assert.equal(bag(a),9)
const tie=drop(4)
w.rng=()=>.5;vote(a,tie);vote(b,tie);w.rng=random
assert.equal(bag(a)+bag(b),19)
assert.match(a.lootResult.line,/同点/)
const passed=drop(3)
vote(a,passed,'pass');vote(b,passed,'pass')
assert.ok(!passed.rolling)
use(outsider,passed);assert.equal(bag(outsider),7)
use(a,passed);assert.equal(bag(a)+bag(b),20)
while(bag(b)<36)addItem(b.data,1,1)
const slow=drop(4)
vote(b,slow);w.disconnect(a);w.time+=31;tick(1)
assert.equal(bag(b),37);assert.equal(b.data.bag.at(-1).page,2)
w.resume(a);vote(a,slow);assert.equal(bag(b),37)
const expires=drop(2)
w.time+=301;tick(30);assert.ok(!g.drops.has(expires.id))
// Lieutenants drop personal materials only in real runs; 祝福 and 灵魂 wait at the end of a dungeon.
const testHost=new Game({online:true,rng:seedRng(4)}),hero=testHost.join(geared(1,20,2))
testHost.begin([hero],4,false)
const stage=hero.scene
stage.rng=()=>0
stage.chiefDown({...hero,lv:20,tags:new Map([[hero.id,stage.t]])})
assert.deepEqual([...stage.drops.values()].filter(d=>d.item.material).map(d=>d.item.material),['stone',...GEMS_OPEN?['gem']:[]])
assert.equal(hero.data.stone+hero.data.bless+hero.data.soul,0)
stage.run.training=true
stage.chiefDown({...hero,lv:20,tags:new Map([[hero.id,stage.t]])})
assert.equal(stage.drops.size,2+GEM)
// The healer's direct heal, shield and sustained group ultimate.
g.mobs=[]
const hurt=()=>{b.hp=b.mhp/4;a.hp=a.mhp/4}
hurt()
g.cast(a,1,b);assert.ok(b.hp>b.mhp/4)
tick(12);g.cast(a,2,b);assert.ok(b.shield>0)
tick(12);hurt();g.cast(a,3,b);assert.ok(a.hp>a.mhp/4&&b.hp>b.mhp/4)
const last=b.hp;tick(34);assert.ok(b.hp>last)
// Real boss settlement, including the separate set roll, must never auto-equip or auto-loot. What is offered as a choice waits on its own page.
for(const crew of [[a],[a,b]]){
 w.begin(crew,4,false)
 const scene=a.scene
 scene.mobs=[];scene.summon(a);scene.rng=()=>0
 const gems=GEM*crew.filter(q=>q.stat.lv>=20).length
 const before=bag(a),gold=a.data.gold,stones=a.data.stone,blessed=a.data.bless
 for(const q of crew)scene.lend(q) // whoever stands by is paid nothing (qa/fair.mjs)
 scene.kill(scene.boss,a)
 assert.equal(bag(a),before);assert.ok(a.data.gold>gold)
 assert.equal(scene.drops.size,crew.length*4+2+gems)
 assert.equal(a.data.stone,stones);assert.equal(a.data.bless,blessed)
 const mats=[...scene.drops.values()].filter(d=>d.item.material&&d.team.includes(a.id))
 assert.deepEqual(mats.map(d=>[d.item.material,d.item.count]),[['stone',2],['bless',5],['soul',1],...GEM&&a.stat.lv>=20?[['gem',2]]:[]])
 assert.equal(w.snapshot(a).rolls.length,crew.length===1?0:2)
 scene.kill(scene.boss,a);assert.equal(scene.drops.size,crew.length*4+2+gems)
}
// The choice of two is everybody's own; only the plain pieces are thrown for.
{
 w.begin([a,b],4,false)
 const scene=a.scene;scene.mobs=[];scene.summon(a);a.data.picks=[];b.data.picks=[]
 for(const q of [a,b])scene.lend(q)
 scene.kill(scene.boss,a)
 assert.ok(![...scene.drops.values()].some(d=>d.item.set>=0));for(const q of [a,b])assert.ok(q.rewards.spent||q.data.picks.length===1&&q.data.picks[0].place===scene.z.region)
 assert.ok([...scene.drops.values()].some(d=>d.rolling&&d.team.length===2))
}
console.log('PASS retired saves, healer, ground loot, boss, party dice, ties, timeouts, overflow, ownership')
