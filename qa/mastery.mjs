/** Each hero's own 25-level skill: data, unlocking, slots, saves and what it
 * does in a fight, with the real combat code. What the eight do with theirs is
 * in kits.mjs. */
import assert from 'node:assert/strict'
import {Game,frameDt} from '../src/game.js'
import {MASTERY_LV,LEVEL_CAP,U,dir,dst,heroes,mastery,masteryOpen,playable,seedRng,skills,step} from '../src/core.js'
import {createProfile,legal,ownSkills,required,studied,studyHint} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {Playbill,decks} from '../src/playbill.js'
import {existsSync} from 'node:fs'

// Data, level, slots and saves.
const icons=new Set()
for(const n of playable){
 const h=heroes[n-1],m=h.mastery,own=ownSkills(n),p=createProfile(n,false,'专属')
 assert.equal(m.id,'H'+String(n).padStart(2,'0')+'X');assert.equal(skills[m.id],m)
 assert.ok(m.name&&m.detail&&(m.why||h.second)&&m.cd>0);assert.ok(m.detail.length<=78,m.name+' '+m.detail.length)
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
