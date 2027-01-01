/** 守夜战 and 回响之塔: who gets in, waves and floors, the bell, blessings,
 * what is paid and how often, and the way home. */
import {strict as assert} from 'node:assert'
import {createProfile,required,level,stats,guide} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {seedRng,U,dst} from '../src/core.js'
import {live,setHero} from '../src/combat.js'
import {Game,frameDt} from '../src/game.js'
import {VIGIL,TOWER,WAVES,FULL,TRIAL_LV,trialMax,weekOf,towerOf,vigilOf,vigilPay,floorPay,floorKind,nightHp,climbHp} from '../src/vigil.js'
import {dayOf} from '../src/quests.js'
import {BOONS} from '../src/boons.js'
import {lift} from './lift.mjs'

lift(import.meta.url,40)
let clock=Date.UTC(2027,2,3,4)
const world=(n=1,lv=35,online=false)=>{
 const g=new Game({rng:seedRng(n+lv),now:()=>clock,online}),crew=[]
 for(let i=0;i<n;i++){const d=createProfile([1,4,9,2,5][i],false,'守夜'+i);d.xp=required(lv);d.card=9e15;d.gold=0;d.potions=1;d.quest=127;d.tasks=guide.map(s=>s.id);crew.push(g.join(d))}
 return {g,crew,p:crew[0]}
}
const party=(g,crew)=>{g.send(crew[0],{op:'party',act:'create'});for(const q of crew.slice(1)){g.send(crew[0],{op:'party',act:'invite',id:q.id});g.send(q,{op:'party',act:'accept',party:crew[0].party})}}
const run=(g,sec,each)=>{for(let i=0;i<sec/frameDt;i++){each?.(i);g.tick();g.flush()}}
const clear=s=>{for(const v of [...s.mobs])if(live(v))s.kill(v,s.players[0])}
const until=(g,ok,most=60,each)=>{for(let i=0;i<most/frameDt;i++){if(ok())return true;each?.(i);g.tick();g.flush()}return ok()}
const choose=(g,s)=>{for(const q of s.players)if(q.offer)g.send(q,{op:'boon',i:0})}

// ---- Getting in: level, crowd, and never as an ordinary dungeon floor.
{const {g,p}=world(1,TRIAL_LV-1);g.send(p,{op:'travel',zone:VIGIL});assert.ok(!p.scene.z.trial);assert.match(p.mail.at(-1).text,/31 级/)}
{const {g,p}=world();g.send(p,{op:'travel',zone:TOWER});assert.equal(p.scene.z.id,TOWER);const f=g.snapshot(p);assert.equal(f.trial.n,0);assert.ok(!f.mail.some(m=>/undefined/.test(m.text||'')))}
assert.equal(trialMax(TOWER),2);assert.equal(trialMax(VIGIL),5)
{ // Three may not climb, three may keep the bell.
 const {g,crew,p}=world(3,35,true);party(g,crew);g.send(p,{op:'travel',zone:TOWER});assert.match(p.mail.at(-1).text,/回响之塔最多 2 人/)
 run(g,.4);g.send(p,{op:'travel',zone:VIGIL});for(const q of crew.slice(1))g.send(q,{op:'party',act:'ready'})
 run(g,1);assert.ok(crew.every(q=>q.scene.z.id===VIGIL&&q.scene===p.scene),'all three go together')
}

// ---- The tower: floors, choices, and pay for every fifth.
{
 const {g,p}=world();g.send(p,{op:'travel',zone:TOWER});const s=p.scene
 assert.ok(until(g,()=>s.trial?.phase==='fight',8));assert.equal(s.trial.n,1);assert.equal(s.trial.kind,'clear')
 assert.equal(p.usedRevive,true);const seen=new Set()
 for(let n=1;n<=10;n++){
  assert.ok(until(g,()=>s.trial.n===n&&s.trial.phase==='fight',12),'floor '+n);seen.add(s.trial.kind);p.invuln=1e9
  if(n%5===0)assert.equal(s.trial.kind,'boss')
  assert.ok(until(g,()=>s.trial.phase==='pick',45,()=>{p.invuln=1e9;if(s.trial.kind!=='hold')clear(s)}),'floor '+n+' '+s.trial.kind)
  assert.equal(p.offer.length,3);const f=g.snapshot(p);assert.deepEqual(f.trial.offer,p.offer);assert.ok(p.offer.every(k=>BOONS[k]))
  const k=p.offer[0],had=p.boons[k]||0;choose(g,s);assert.equal(p.boons[k],had+1);assert.equal(p.offer,null);g.send(p,{op:'boon',i:0});assert.equal(p.boons[k],had+1,'one each time')
 }
 assert.ok(seen.size>=3)
 assert.equal(p.data.tower[1],10);assert.equal(p.data.tower[3],10);const a=floorPay(5),b=floorPay(10);assert.equal(p.data.gold,a.gold+b.gold);assert.equal(p.data.bless,a.bless+b.bless)
 assert.ok(p.stat.bless,'blessings count');const strong=p.stat.power
 // Falling ends it; the result waits on the screen; F does nothing more.
 until(g,()=>s.trial.phase==='fight',10);p.invuln=0;p.boons.again=0;p.hp=1;p.shield=0;s.hurt(p,null,9,{must:true})
 assert.equal(s.trial.phase,'over');assert.ok(s.clear);const v=g.snapshot(p).trial.over;assert.equal(v.n,10);assert.ok(v.best);assert.ok(p.data.gold>a.gold+b.gold);assert.ok(v.items.length===1)
 const gold=p.data.gold;run(g,3);assert.equal(p.data.gold,gold,'paid once')
 // Again: floors already paid this week pay no second time.
 g.time+=1;g.send(p,{op:'retry'});const s2=p.scene;assert.ok(s2!==s&&s2.z.id===TOWER);assert.deepEqual(p.boons||{},{},'blessings are gone')
 for(let n=1;n<=5;n++){until(g,()=>s2.trial?.n===n&&s2.trial.phase==='fight',12);until(g,()=>s2.trial.phase==='pick',45,()=>{p.invuln=1e9;if(s2.trial.kind!=='hold')clear(s2)});choose(g,s2)}
 assert.equal(p.data.gold,gold,'floor 5 was paid already')
 g.send(p,{op:'return'});assert.ok(!p.scene.z.dungeon);assert.equal(p.boons,null);assert.equal(stats(p.data).power,p.stat.power);assert.ok(!p.stat.bless)
 assert.ok(p.data.gold>gold,'the climb itself is paid on leaving')
 const saved=readProfile(JSON.parse(JSON.stringify(p.data)));assert.deepEqual(saved.tower,p.data.tower)
 clock+=7*864e5;assert.deepEqual(towerOf(p.data,clock),[weekOf(clock),0,10,0],'a new week, the best stays')
}
{ // The thief that gets away brings two more; the hold ends by the clock.
 const {g,p}=world();g.send(p,{op:'travel',zone:TOWER});const s=p.scene;until(g,()=>s.trial?.phase==='fight',8)
 assert.equal(floorKind(5,'',Math.random),'boss');const r=seedRng(1);let last='clear';for(let n=2;n<90;n++){const k=floorKind(n,last,r);assert.ok(n%5?k!==last&&k!=='boss':k==='boss');last=k}
 clear(s);s.trial.kind='thief';const v=s.spawn('buyer',{x:440,y:300},'trial');Object.assign(v,{affix:'hoard',free:true,home:{x:440,y:370}});s.trial.thief=v.id;s.trial.end=s.t+2;s.trial.phase='fight'
 p.invuln=1e9;run(g,3);assert.equal(s.trial.kind,'chase');assert.ok(s.mobs.filter(live).length>=2);clear(s);run(g,.2);assert.equal(s.trial.phase,'pick')
}

// ---- 守夜战: waves, the bell, ringing it, pay by the day.
{
 const {g,p}=world();g.send(p,{op:'travel',zone:VIGIL});const s=p.scene
 assert.ok(until(g,()=>s.trial?.phase==='fight',8));p.invuln=1e9
 assert.ok(s.trial.queue.length+s.mobs.length>=5)
 until(g,()=>s.mobs.some(v=>v.prey),6);const e=s.mobs.find(v=>v.prey);s.mobs.filter(v=>v!==e).forEach(v=>v.gone=true);s.trial.queue=[];p.x=750;p.y=335
 assert.ok(until(g,()=>s.trial.bell<100,25),'left alone it reaches the bell')
 // Not ready yet, then ready.
 const b=s.point('gongNight');s.trial.charge=3;s.play.use(s,p,b);assert.match(p.mail.at(-1).text,/再击败 11 只/)
 s.trial.charge=14;p.x=b.x;p.y=b.y+4;assert.ok(g.snapshot(p).points.find(q=>q.id==='gongNight').marked)
 const hp=e.hp;g.send(p,{op:'use',id:'gongNight'});run(g,1.2);assert.ok(e.hp<hp||e.dead);assert.equal(s.trial.charge<14,true);assert.ok(e.dead||e.stun>s.t)
 for(let n=s.trial.n+(s.trial.phase==='fight'?0:1);n<=WAVES;n++){ // the hero may have finished the first by himself
  assert.ok(until(g,()=>s.trial.n===n&&s.trial.phase==='fight',14),'wave '+n)
  assert.ok(until(g,()=>s.trial.phase!=='fight',60,()=>{p.invuln=1e9;s.trial.bell=100;clear(s)}),'wave '+n+' ends')
  assert.equal(s.trial.phase,n%2?'rest':'pick');choose(g,s)
 }
 until(g,()=>s.trial.phase==='fight',14);s.trial.bell=0;run(g,.2);assert.equal(s.trial.phase,'over')
 const o=g.snapshot(p).trial.over,pay=vigilPay(10,35,true);assert.equal(o.n,10);assert.equal(o.why,'钟碎了');assert.equal(p.data.gold,pay.gold);assert.equal(p.data.forgeStone,pay.forge);assert.equal(o.items.length,2)
 assert.deepEqual(p.data.vigil,[dayOf(clock),1,10,1])
 // The third run of a day pays less and gives no gear; tomorrow is new.
 p.data.vigil=[dayOf(clock),FULL,10,2];const bag=p.data.bag.length,gold=p.data.gold;g.time+=1;g.send(p,{op:'retry'});const s2=p.scene;until(g,()=>s2.trial?.phase==='fight',8);s2.trial.done=6;s2.trial.bell=0;run(g,.2)
 assert.equal(p.data.gold-gold,vigilPay(6,35,false).gold);assert.equal(p.data.bag.length,bag);assert.equal(p.data.vigil[2],10)
 clock+=864e5;assert.equal(vigilOf(p.data,clock)[1],0)
}
{ // Together: a fallen friend stands up after the wave, all fallen ends the night.
 const {g,crew,p}=world(2,35,true);party(g,crew);g.send(p,{op:'travel',zone:VIGIL});g.send(crew[1],{op:'party',act:'ready'});run(g,1)
 const s=p.scene,q=crew[1];until(g,()=>s.trial?.phase==='fight',8);p.invuln=1e9;q.invuln=0;s.hurt(q,null,9,{must:true});assert.ok(q.dead);assert.equal(s.trial.phase,'fight')
 until(g,()=>s.trial.phase!=='fight',60,()=>{s.trial.bell=100;p.invuln=1e9;clear(s)});assert.ok(!q.dead)
 until(g,()=>s.trial.phase==='fight',14);q.boons.again=1;for(const h of crew){h.invuln=0;s.hurt(h,null,9,{must:true})}
 assert.equal(s.trial.phase,'fight','one still rises');run(g,2);assert.ok(!q.dead);q.invuln=0;s.hurt(q,null,9,{must:true});assert.equal(s.trial.phase,'over')
}
{ // Whoever walks out keeps what was reached, and nothing hunts them there.
 const {g,p}=world();g.send(p,{op:'travel',zone:VIGIL});until(g,()=>p.scene.trial?.phase==='fight',8);p.scene.trial.done=3;g.send(p,{op:'return'});assert.ok(!p.scene.z.dungeon);assert.equal(p.data.gold,vigilPay(3,35,true).gold);assert.equal(p.data.vigil[1],1)
}
for(let n=2;n<40;n++){assert.ok(nightHp(n)>nightHp(n-1));assert.ok(climbHp(n)>climbHp(n-1))}
console.log('vigil ok')
