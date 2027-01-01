/** 改法 and 天赋: when they open, what is kept, that each one does what it
 * says, and that none is worth much more than the other of its pair. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,U,step} from '../src/core.js'
import {setHero} from '../src/combat.js'
import {createProfile,gearAction,stats,required,skillRanks,SKILL_CAP} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {FORK_LV,FORKED,forksAt,forksOf,forksWait,readForks} from '../src/forks.js'
import {FORKS,forkLine} from '../src/forktalk.js'
import {STYLES} from '../src/styles.js'
import {TIERS,TALENT_LV,noTalents,talentsWait} from '../src/talents.js'
import {geared} from './runs.mjs'
import {bench} from './styles-bench.mjs'

// Levels do what points did: one step a level, everything full at 32.
for(let lv=1;lv<=60;lv++)assert.equal(skillRanks(lv).reduce((a,b)=>a+b),Math.min(31,lv-1),'one step a level')
assert.deepEqual(skillRanks(32),SKILL_CAP);assert.deepEqual(skillRanks(1),[0,0,0,0])
for(let lv=2;lv<=60;lv++)skillRanks(lv).forEach((n,i)=>assert.ok(n>=skillRanks(lv-1)[i]))

const at=(lv,hero=12)=>{const p=createProfile(hero,false,'试招');p.xp=required(lv);return p}
const say=(p,i,n)=>gearAction(p,{op:'fork',i,n})
{ // Opened by level, one of two, free, each way its own.
 const p=at(17);p.gold=0
 assert.match(say(p,1,1),/18 级/);assert.match(say(p,0,1),/已更换/);assert.equal(say(p,0,1),undefined,'already so')
 for(const bad of [[0,0],[0,3],[5,1],[-1,1],['x',1],[0,'1'],[0,null]])assert.ok(!/已更换/.test(say(p,...bad)||''))
 assert.deepEqual(forksOf(p),[1,0,0,0,0]);assert.equal(say(p,0,2)&&forksOf(p)[0],2);assert.equal(p.gold,0)
 assert.equal(forksWait(p,17),0);assert.equal(forksWait(p,40),4)
 gearAction(p,{op:'style',i:1});assert.deepEqual(forksOf(p),[0,0,0,0,0]);say(p,0,1)
 gearAction(p,{op:'style',i:0});assert.deepEqual(forksOf(p),[2,0,0,0,0]);assert.equal(forkLine(p,'H12Q',17)[0],FORKS['12.0'][0][1][0])
 assert.deepEqual(readProfile(JSON.parse(JSON.stringify(p))).forks,p.forks)
 assert.deepEqual(readForks({'12.0':[1,2,0,0,9],'99.0':[1,1,1,1,1],'12.1':[1,0,0,0,2]}),{'12.1':[1,0,0,0,2]})
 // A level taken back takes the choice out of the fight, not out of the save.
 assert.deepEqual(forksAt(p,11),[0,0,0,0,0]);assert.deepEqual(forksAt(p,12),[2,0,0,0,0])
 // Heroes who are not ready say so quietly.
 const q=at(40,2);assert.ok(!FORKED.includes(2)&&!say(q,0,1));assert.equal(forksWait(q,40),0)
}
{ // 天赋: one of three, changed at will; the old lists come back empty, points go nowhere.
 const p=at(30),pick=(i,n)=>gearAction(p,{op:'talent',i,n})
 assert.equal(talentsWait(p.talent,30),3);assert.match(pick(3,1),/35 级/);assert.match(pick(0,2),/温酒/);assert.match(pick(0,3),/回气/);assert.equal(pick(0,3),undefined)
 for(const bad of [[0,0],[0,4],[4,1],['x',1],[1,'2']])assert.ok(!/生效/.test(pick(...bad)||''))
 assert.deepEqual(p.talent,[3,0,0,0]);assert.equal(stats(p).tal.second,.2);assert.equal(stats(p).tal.stand,undefined)
 assert.deepEqual(readProfile(JSON.parse(JSON.stringify({...p,talent:Array(15).fill(2),pts:[9,9,9,4]}))).talent,noTalents())
 assert.match(gearAction(p,{op:'skillUp',i:0}),/刷新/)
 assert.equal(TIERS.length,TALENT_LV.length);for(const t of TIERS)assert.equal(t.list.length,3)
}
// Words for every choice, short enough to read.
for(const hero of FORKED)for(const s of [0,1]){
 const list=FORKS[hero+'.'+s];assert.equal(list.length,FORK_LV.length)
 for(const pair of list){assert.equal(pair.length,2);for(const [name,text] of pair)assert.ok(name.length===2&&text.length<=28&&!text.endsWith('。'),name+text)}
}

// ---- in a fight ------------------------------------------------------------
const fight=(style,fork,n=1,talent)=>{
 const w=new Game({rng:seedRng(5),online:true,marks:false,swarm:false}),d=geared(12,40,3,6,12) // no legendary powers to muddle the sums
 d.styles[11]=style;d.forks={['12.'+style]:fork};if(talent)d.talent=talent
 const p=w.join(d);w.card(p,w.now()+1e9);w.begin([p],20,false);const g=p.scene;for(const m of g.mobs)m.gone=true
 w.tick();Object.assign(p,{x:356,y:452});p.stat.crit=0
 const mob=(r,a=Math.PI/2,o={})=>Object.assign(g.spawn('moss',step(p,a,r*U),'none'),{hp:1e9,mhp:1e9,stun:1e9,aggro:p.id,lv:40,elite:false,affix:null,...o})
 const run=s=>{for(let i=0;i<s*30;i++){p.invuln=Math.max(p.invuln,0);w.tick();p.mail=[]}}
 const v=mob(2),cast=(i,o=v)=>{p.busy=0;p.cool[p.book[i]]=0;g.cast(p,i,{x:o.x,y:o.y,manual:true})}
 return {w,g,p,v,mob,run,cast}
}
const lost=(v,fn)=>{const a=v.hp;fn();return a-v.hp}
{ // 快刀.
 const burn=f=>{const t=fight(0,[f,0,0,0,0]);return lost(t.v,()=>{t.p.attackAt=1e9;t.cast(0);t.run(5)})};{const n=burn(1)/burn(2);assert.ok(n>1.2&&n<1.35,'余火 '+n)}
 {const t=fight(0,[2,0,0,0,0]);t.p.hp=t.p.mhp*.5;t.cast(0);t.run(.5);assert.ok(t.p.hp>t.p.mhp*.535,'饮血')}
 const spin=f=>{const t=fight(0,[0,f,0,0,0]);let n=0;const h=t.g.hit;t.g.hit=function(...a){if(a[3]?.key==='H12W')n++;return h.apply(this,a)};t.cast(1);t.run(1.4);return n};assert.equal(spin(1),5);assert.equal(spin(0),3)
 {const t=fight(0,[0,2,0,0,0]),far=t.mob(4.6,0),big=t.mob(4.6,2.6,{boss:true}),was={x:big.x,y:big.y};t.cast(1);t.run(.4);assert.ok(Math.hypot(far.x-t.p.x,far.y-t.p.y)<30,'卷风');assert.deepEqual({x:big.x,y:big.y},was,'a boss stays')}
 {const t=fight(0,[0,0,1,0,0]),{p,g}=t;t.cast(2);t.run(.5);assert.ok(!(p.cool.H12E>g.t),'连冲');g.cast(p,2,{x:p.x+50,y:p.y,manual:true});t.run(.5);assert.ok(p.cool.H12E>g.t+3,'only twice')
  t.run(12);t.cast(2);const due=p.state.dashCool;assert.ok(due>g.t+4);t.run(3.2);assert.equal(p.cool.H12E,due,'unused, it costs what it always did')}
 {const t=fight(0,[0,0,2,0,0]),{p,g}=t;t.cast(2);assert.equal(p.stack,2);t.run(.6);const hp=p.hp;g.hurt(p,t.v,.5,{});assert.ok(p.hp>=hp,'火影')}
 {const t=fight(0,[0,0,0,2,0]);t.v.hp=5;t.cast(3);t.run(1.2);assert.ok(t.v.dead);assert.ok(t.p.cool.H12R-t.g.t<15,'斩尽')}
 {const t=fight(0,[0,0,0,1,0]);t.cast(3);assert.ok(t.p.state.shell>t.g.t+.5,'入定')}
}
{ // 重刀.
 {const t=fight(1,[1,0,0,0,0]),o=fight(1,[2,0,0,0,0]);for(const q of [t,o]){Object.assign(q.v,{elite:true,tough:50,mtough:50});q.cast(0);q.run(.5)};assert.ok(t.v.tough<o.v.tough,'崩山')}
 {const t=fight(1,[2,0,0,0,0]),far=t.mob(8);assert.ok(lost(far,()=>{t.cast(0);t.run(.6)})>0,'裂地')}
 {const t=fight(1,[0,1,0,0,0]);t.cast(1);t.run(.1);assert.ok(!(t.p.state.poise>t.g.t),'not from common foes');t.v.elite=true;t.cast(1);t.run(.1);assert.ok(t.p.state.poise>t.g.t,'借力')}
 {const t=fight(1,[0,2,0,0,0]),d=()=>Math.hypot(t.v.x-t.p.x,t.v.y-t.p.y),was=d();t.v.stun=0;t.cast(1);t.run(.4);assert.ok(d()>was+15&&t.v.stun>t.g.t,'震开')}
 const after=f=>{const t=fight(1,[0,0,f,0,0]);t.cast(2,t.v);t.run(.5);Object.assign(t.p,{x:356,y:452});return lost(t.v,()=>{t.cast(0);t.run(.5)})};assert.ok(Math.abs(after(1)/after(2)-1.6/1.35)<.02,'沉肩')
 {const t=fight(1,[0,0,2,0,0]);t.cast(2);assert.ok(t.p.state.shell>t.g.t+2,'铁身')}
 {const t=fight(1,[0,0,0,1,0]);t.cast(3);t.run(.7);assert.ok(t.v.brittle>t.g.t,'压城')}
 {const t=fight(1,[0,0,0,2,0]);t.v.hp=5;t.cast(3);t.run(.8);assert.ok(t.v.dead&&t.p.cool.H12R-t.g.t<15,'开天')}
 {const t=fight(1,[0,0,0,0,1]),{p,g}=t;t.cast(3);t.run(.7);Object.assign(t.v,{elite:true,tough:1,mtough:50});g.stagger(p,t.v,5);assert.ok(p.cool.H12R<=g.t,'破军');p.cool.H12R=g.t+20;t.v.stagger=0;t.v.tough=1;g.stagger(p,t.v,5);assert.ok(p.cool.H12R>g.t,'not again at once')}
}
{ // 天赋 at work, and a duel without any of it.
 {const {p,g}=fight(0,[0,0,0,0,0],1,[3,0,0,0]);p.invuln=0;p.hp=p.mhp*.36;g.hurt(p,null,0,{blow:p.mhp*.1});assert.ok(p.shield>0,'回气')}
 {const {p,g}=fight(0,[0,0,0,0,0],1,[1,0,0,0]);p.invuln=0;g.hurt(p,null,2,{must:true});assert.ok(!p.dead&&p.shield>0,'不倒');p.shield=0;g.hurt(p,null,2,{must:true});assert.ok(p.dead,'only once')}
 {const {p,g,v}=fight(0,[0,0,0,0,0],1,[0,0,0,1]),n=()=>lost(v,()=>g.hit(p,v,1));const a=n();v.hp=v.mhp*.6;assert.ok(Math.abs(a/n()-1.1)<.01,'先手')}
 {const {p,g,v}=fight(0,[0,0,0,0,0],1,[0,0,0,3]),n=()=>lost(v,()=>g.hit(p,v,1));const a=n();v.hp=v.mhp*.2;assert.ok(Math.abs(n()/a-1.1)<.01,'穷追')}
 {const {p,g}=fight(0,[0,0,0,0,0],1,[0,3,0,0]);g.dodge(p,{x:p.x+50,y:p.y});assert.ok(p.state.slip>g.t+1,'闪身')}
 {const {p,g,run}=fight(0,[0,0,0,0,0],1,[0,1,0,0]);for(const m of g.mobs)m.gone=true;p.engaged=0;run(.1);assert.ok(p.boost>1.1,'快步');p.engaged=g.t+5;run(.1);assert.ok(p.boost<1.01)}
 {const {p}=fight(0,[1,1,1,1,1]);p.even='duo';setHero(p);assert.equal(p.fork,null);assert.ok(!p.stat.tal)}
}

// ---- what each is worth: on one foe, against the same hands without it ------
const mean=(s,o)=>{const l=[1,2,3].map(seed=>bench(12,{style:s,lv:40,rank:4,up:6,sec:60,seed,...o}));return l.reduce((a,b)=>a+b.dps,0)/l.length}
for(const s of [0,1]){
 const base=mean(s,{})
 for(let i=0;i<5;i++){
  const worth=[1,2].map(n=>{const fork=[0,0,0,0,0];fork[i]=n;return mean(s,{fork,hurt:s===0&&i===4&&n===2?.45:.7})/base})
  for(const [j,x] of worth.entries())assert.ok(x>.98&&x<1.115,FORKS['12.'+s][i][j][0]+' '+x.toFixed(3))
  assert.ok(Math.abs(worth[0]-worth[1])<.1,FORKS['12.'+s][i][0][0]+' / '+FORKS['12.'+s][i][1][0]+' '+worth)
 }
}
console.log('PASS forks: levels, one of two, saves, every choice does its work, none far ahead')
