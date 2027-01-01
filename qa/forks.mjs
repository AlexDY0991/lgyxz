/** Skills that rise by themselves, and 天赋: when they open, what is kept, that
 * each one does what it says. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,U,step} from '../src/core.js'
import {setHero} from '../src/combat.js'
import {createProfile,gearAction,stats,required,skillRanks,SKILL_CAP} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {FORKED,forksAt,forksWait,readForks} from '../src/forks.js'
import {TIERS,TALENT_LV,noTalents,talentsWait} from '../src/talents.js'
import {geared} from './runs.mjs'

// Levels do what points did: one step a level, everything full at 32.
for(let lv=1;lv<=60;lv++)assert.equal(skillRanks(lv).reduce((a,b)=>a+b),Math.min(31,lv-1),'one step a level')
assert.deepEqual(skillRanks(32),SKILL_CAP);assert.deepEqual(skillRanks(1),[0,0,0,0])
for(let lv=2;lv<=60;lv++)skillRanks(lv).forEach((n,i)=>assert.ok(n>=skillRanks(lv-1)[i]))

const at=(lv,hero=12)=>{const p=createProfile(hero,false,'试招');p.xp=required(lv);return p}
{ // The choices of the old skills are put away while the sixteen kits are new:
 // nobody is asked, nothing is waiting, and an old save opens without them.
 assert.deepEqual(FORKED,[]);const p=at(40);p.forks={'12.0':[1,2,1,2,1]}
 assert.ok(!gearAction(p,{op:'fork',i:0,n:1}));assert.equal(forksWait(p,40),0);assert.deepEqual(forksAt(p,40),[0,0,0,0,0])
 assert.deepEqual(readForks(p.forks),{});assert.ok(readProfile(JSON.parse(JSON.stringify(p))))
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
{ // 天赋 at work, and a duel without any of it.
 {const {p,g}=fight(0,[0,0,0,0,0],1,[3,0,0,0]);p.invuln=0;p.hp=p.mhp*.36;g.hurt(p,null,0,{blow:p.mhp*.1});assert.ok(p.shield>0,'回气')}
 {const {p,g}=fight(0,[0,0,0,0,0],1,[1,0,0,0]);p.invuln=0;g.hurt(p,null,2,{must:true});assert.ok(!p.dead&&p.shield>0,'不倒');p.shield=0;g.hurt(p,null,2,{must:true});assert.ok(p.dead,'only once')}
 {const {p,g,v}=fight(0,[0,0,0,0,0],1,[0,0,0,1]),n=()=>lost(v,()=>g.hit(p,v,1));const a=n();v.hp=v.mhp*.6;assert.ok(Math.abs(a/n()-1.1)<.01,'先手')}
 {const {p,g,v}=fight(0,[0,0,0,0,0],1,[0,0,0,3]),n=()=>lost(v,()=>g.hit(p,v,1));const a=n();v.hp=v.mhp*.2;assert.ok(Math.abs(n()/a-1.1)<.01,'穷追')}
 {const {p,g}=fight(0,[0,0,0,0,0],1,[0,3,0,0]);g.dodge(p,{x:p.x+50,y:p.y});assert.ok(p.state.slip>g.t+1,'闪身')}
 {const {p,g,run}=fight(0,[0,0,0,0,0],1,[0,1,0,0]);for(const m of g.mobs)m.gone=true;p.engaged=0;run(.1);assert.ok(p.boost>1.1,'快步');p.engaged=g.t+5;run(.1);assert.ok(p.boost<1.01)}
 {const {p}=fight(0,[1,1,1,1,1]);p.even='duo';setHero(p);assert.equal(p.fork,null);assert.ok(!p.stat.tal)}
}

console.log('PASS talents: skills rise by level, one of three, each does its work, a duel has none')
