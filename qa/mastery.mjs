/** Each hero's own 25-level skill: data, unlocking, slots, saves and what it
 * does in a fight, with the real combat code. */
import assert from 'node:assert/strict'
import {Game,frameDt} from '../src/game.js'
import {MASTERY_LV,LEVEL_CAP,U,dir,dst,heroes,mastery,masteryOpen,playable,seedRng,skills,step} from '../src/core.js'
import {createProfile,legal,ownSkills,required,studied,studyHint} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {CHARGE} from '../src/combat.js'
import {Playbill,decks} from '../src/playbill.js'
import {existsSync} from 'node:fs'

// Data, level, slots and saves.
const icons=new Set()
for(const n of playable){
 const h=heroes[n-1],m=h.mastery,own=ownSkills(n),p=createProfile(n,false,'专属')
 assert.equal(m.id,'H'+String(n).padStart(2,'0')+'X');assert.equal(skills[m.id],m)
 assert.ok(m.name&&m.detail&&m.why&&m.cd>0);assert.ok(m.detail.length<=78,m.name+' '+m.detail.length)
 assert.ok(existsSync('public/'+m.icon+'.webp'),m.icon);icons.add(m.icon)
 assert.equal(mastery(h).length,+masteryOpen);assert.equal(mastery(h,true).length,1)
 assert.equal(decks[playable.indexOf(n)].includes(m.id),masteryOpen)
 p.xp=required(Math.min(MASTERY_LV-1,LEVEL_CAP))
 assert.ok(!studied(p,m.id));assert.equal(studyHint(p,m.id),MASTERY_LV+' 级解锁')
 for(let i=0;i<3;i++){
  const ids=own.slice();ids[i]=m.id
  assert.ok(!legal(p,n,ids),'locked');assert.ok(legal(p,n,ids,true),'practice')
 }
 assert.ok(!legal(p,n,[own[0],own[1],own[2],m.id],true),'never in the last slot')
 const other=heroes[playable[(playable.indexOf(n)+1)%playable.length]-1].mastery.id
 assert.ok(!legal(p,n,[other,own[1],own[2],own[3]],true),'nobody else’s')
 if(masteryOpen){
  p.xp=required(MASTERY_LV);p.books[n-1]=[m.id,...own.slice(1)]
  assert.deepEqual(readProfile(structuredClone(p)).books[n-1],p.books[n-1])
 }
}
assert.equal(icons.size,playable.length)

/** A quiet stage: the hero, an optional friend and one foe that never acts. */
function stage(hero,mateHero=0,gap=60){
 const w=new Game({rng:seedRng(7)}),p=w.join(createProfile(hero,true)),b=w.scene(7)
 p.scene.leave(p);b.enter(p,{x:441,y:294});b.clear=true;b.mobs=[];b.pets=[]
 p.book[0]=heroes[hero-1].mastery.id;p.stat.gear=[];p.stat.rank=[0,0,0,0];p.stat.crit=0;p.stat.leech=0;p.stat.dodge=0;p.attackAt=1e9;p.invuln=0
 const v=b.spawn('dummy',step(p,1.6,gap),'training');v.attackAt=1e9
 let q=null
 if(mateHero){
  q=w.join(createProfile(mateHero,true));q.scene.leave(q);b.enter(q,step(p,-1.6,70));q.stat.gear=[];q.stat.crit=0;q.stat.dodge=0;q.attackAt=1e9;q.invuln=0
 }
 const seen=[],run=sec=>{for(let i=0;i<sec/frameDt;i++){w.tick();seen.push(...b.fxQueue);w.flush()}}
 const cast=(aim=v)=>w.send(p,{op:'cast',i:0,x:aim.x,y:aim.y,manual:true})
 const dealt=()=>seen.filter(e=>e.type==='number'&&e.source===p.id&&/^\d+$/.test(e.text)).reduce((a,e)=>a+Number(e.text),0)/p.stat.power
 run(.1);seen.length=0
 return {w,p,q,b,v,run,cast,seen,dealt}
}
const close=(a,b,tol,name)=>assert.ok(Math.abs(a-b)<=tol,name+': '+a+' ≠ '+b)
const bite=(s,u,ratio=.3)=>{u.hp=u.mhp;u.shield=0;u.ward=null;s.v.dummy=false;s.b.hurt(u,s.v,ratio);s.v.dummy=true;return u.mhp-u.hp}

{// 都到我身后: behind the wall yes, before it no, and it ends.
 const s=stage(1,9),free=bite(s,s.q);s.cast();s.run(.1)
 close(bite(s,s.q)/free,.55,.02,'behind the shield')
 Object.assign(s.q,step(s.p,dir(s.p,s.v),50));close(bite(s,s.q)/free,1,.02,'in front of it')
 Object.assign(s.q,step(s.p,-1.6,60));s.run(3.1);close(bite(s,s.q)/free,1,.02,'after it')
}
{// 空位: the whole party gains.
 const s=stage(2,9),hit=()=>{s.seen.length=0;s.b.hit(s.q,s.v,1,null,'followup');return +s.b.fxQueue.filter(e=>e.type==='number').at(-1).text/s.q.stat.power}
 const plain=hit();s.w.flush();s.cast();s.run(.1);close(hit()/plain,1.12,.02,'a friend on the mark')
 s.run(6.2);close(hit()/plain,1,.02,'mark gone')
}
{// 再来一次: lands behind, harder and sooner on a broken foe.
 const s=stage(3,0,110),side=dir(s.v,s.p);s.cast();s.run(.5)
 assert.ok(dst(s.p,s.v)<40);assert.ok(Math.cos(dir(s.v,s.p)-side)<-.7,'behind the foe');close(s.dealt(),1.7,.1,'plain')
 const cold=s.p.cool.H03X;const r=stage(3,0,110);r.v.stagger=1e9;r.cast();r.run(.5)
 close(r.dealt(),2.6*1.25,.12,'broken');assert.ok(r.p.cool.H03X<cold-3)
}
{// 拉你一把 carries a friend over and shields the ride; alone it heals her.
 const s=stage(4,9);Object.assign(s.q,s.b.grid.nearest(...Object.values(step(s.p,-1.6,140))));s.q.hp=s.q.mhp*.3
 const hp=s.q.hp;s.cast(s.q);s.run(.1);assert.ok(s.q.hp>hp);assert.ok(s.q.invuln>s.b.t);s.run(.5);assert.ok(dst(s.p,s.q)<30)
 const a=stage(4);a.p.hp=a.p.mhp*.3;const at=a.p.hp;a.cast();a.run(.1);assert.ok(a.p.hp>at)
}
{// 换个调: fast song, then slow song, for the friend too.
 const s=stage(7,12),free=bite(s,s.q),pace=()=>{s.q.attackAt=0;s.q.busy=0;s.q.comboAt=-9;s.b.basic(s.q,Object.assign(s.v,step(s.q,0,20)));const d=s.q.attackAt-s.b.t;s.q.attackAt=1e9;return d}
 const slow=pace();s.cast();s.run(.2);close(pace()/slow,.87,.01,'fast song');close(bite(s,s.q)/free,1,.02,'no guard yet')
 s.p.cool={};s.run(.3);s.cast();s.run(.2);close(pace()/slow,1,.01,'slow song');close(bite(s,s.q)/free,.88,.02,'softer blows')
 Object.assign(s.q,step(s.p,0,260));close(bite(s,s.q)/free,1,.02,'out of hearing')
}
{// 冰桥 quickens friends on it and slows foes.
 const s=stage(8,9);s.v.dummy=false;s.v.mhp=s.v.hp=1e7;s.cast();s.run(.2);Object.assign(s.q,step(s.p,1.6,40));s.run(.2)
 assert.ok(s.q.state.wind>s.b.t);assert.ok(s.v.slowUntil>s.b.t);s.run(5.4);assert.ok(!(s.q.state.wind>s.b.t))
}
{// 晨星箭: a tap, a full draw, a stun; the wait counts from the shot.
 const tap=stage(9);tap.cast();tap.run(.4);assert.equal(tap.dealt(),0);tap.cast();tap.run(.1)
 close(tap.dealt(),1.2+2.2*.4/CHARGE,.25,'early');assert.ok(tap.p.cool.H09X>tap.b.t+5)
 const full=stage(9);full.cast();full.w.send(full.p,{op:'cast',i:0,x:full.v.x,y:full.v.y});full.run(CHARGE+.2);close(full.dealt(),3.4,.15,'full')
 const held=stage(9);held.cast();held.run(.4);held.p.stun=held.b.t+.5;held.run(2);assert.equal(held.dealt(),0);assert.ok(!held.p.state.charge)
 const cut=stage(9);let stopped=0;cut.b.cancel=()=>stopped++;cut.v.cast={blue:true,refs:[]};cut.cast();cut.run(CHARGE+.2);assert.equal(stopped,1,'a full draw interrupts')
}
{// 合唱: half of any healing crosses over, both ways, and does not echo on.
 const s=stage(10,9);s.cast(s.q);s.run(.2)
 for(const [a,b] of [[s.p,s.q],[s.q,s.p]]){a.hp=b.hp=100;s.b.heal(null,a,200);assert.equal(Math.round(a.hp),300);assert.equal(Math.round(b.hp),200)}
 s.run(8.2);s.p.hp=s.q.hp=100;s.b.heal(null,s.p,200);assert.ok(s.q.hp<150,'the song is over')
}
{// 替你挡: one heavy blow moves over, halved; small ones do not spend it.
 const s=stage(11,9);s.cast(s.q);s.run(.5);assert.ok(dst(s.p,s.q)<30)
 s.p.hp=s.p.mhp;assert.ok(bite(s,s.q,.02)>0);assert.ok(s.q.state.vow)
 assert.equal(bite(s,s.q,.6),0);assert.ok(s.p.hp<s.p.mhp);assert.ok(bite(s,s.q,.6)>0,'only once')
}
{// 收刀: catches a blow and answers at once; unanswered it still cuts.
 const s=stage(12,0,30);s.cast();s.run(.2);assert.equal(bite(s,s.p),0);s.run(.1);close(s.dealt(),3,.15,'answer');assert.ok(s.p.cool.H12X-s.b.t<7)
 const a=stage(12,0,30);a.cast();a.run(1.2);close(a.dealt(),1.4,.15,'unanswered')
}
{// 引路蝶 eats at one foe and mends the weakest near it.
 const s=stage(13,9);s.b.pets=[];s.p.companionAt=1e9;s.q.hp=s.q.mhp*.3;const hp=s.q.hp;s.cast();s.run(6.5)
 close(s.dealt(),3,.4,'six bites');assert.ok(s.q.hp>hp+s.p.stat.power)
}
{// Nothing to mark: told so, and ready again at once.
 const s=stage(2,0,60);s.b.mobs=[];s.cast();s.run(.1);assert.ok(s.p.cool.H02X<s.b.t+1)
}
// Every one has a rehearsal of its own.
for(const n of playable){
 const key=heroes[n-1].mastery.id,d=new Playbill(key),events=[]
 assert.equal(d.key,key)
 while(d.time<d.duration)events.push(...d.advance(1/30).events)
 assert.ok(events.some(e=>e.type==='cast'&&e.key===key),key)
}
console.log('PASS '+playable.length+' own skills: unlock, slots, saves, effects, rehearsals')
