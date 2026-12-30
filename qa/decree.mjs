/** 本周钟令 (src/decree.js): the calendar, who may go, what a clear books and
 * pays, the boards of the week, and what each rule does to a fight.
 * Run: node qa/decree.mjs */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,dst,step,dungeonIds,dungeons} from '../src/core.js'
import {routes,closed,levels} from '../src/world.js'
import {live} from '../src/combat.js'
import {level} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {build,entry} from '../src/ranks.js'
import {weekOf,TOWER} from '../src/trial-calendar.js'
import {LAWS,WEEKLY,DECREE_LV,decreeOf,decreeNow,decreeFor,weekStart,weekDone,climbOf,climbed,book,weekView,WEEK_TOP} from '../src/decree.js'
import {geared,play} from './runs.mjs'

// Monday to Monday, Beijing time; every rule and pairing comes round.
{
 const w=2900,from=weekStart(w)
 assert.equal(weekOf(from),w);assert.equal(weekOf(from-1),w-1);assert.equal(weekOf(weekStart(w+1)-1),w)
 const d=new Date(from+8*36e5);assert.equal(d.getUTCDay(),1);assert.equal(d.getUTCHours(),0)
 const seen=new Set(),pairs=new Set()
 for(let i=0;i<56;i++){
  const d=decreeOf(w+i);seen.add(d.law.id+d.solo+d.raid);pairs.add(d.solo);pairs.add(d.raid)
  assert.ok(!closed.has(d.solo)&&!closed.has(d.raid)&&d.solo[0]==='S'&&d.raid[0]==='M')
  assert.ok(Math.min(levels[d.solo],levels[d.raid])<=DECREE_LV,'one of the two is there for everybody')
  assert.notEqual(d.law.id,decreeOf(w+i+1).law.id)
 }
 assert.equal(seen.size,56);assert.deepEqual([...pairs].sort(),dungeonIds.filter(id=>!closed.has(id)).sort())
}
const at=(law,id)=>{for(let w=2900;;w++){const d=decreeOf(w);if((!law||d.law.id===law)&&(!id||d.solo===id||d.raid===id))return w}}
const world=(week,o={})=>{const w=new Game({rng:seedRng(5),online:true,...o});w.clock=weekStart(week)+36e5;w.now=()=>w.clock;return w}
const join=(w,h,lv)=>{const d=geared(h,lv,3,5);d.trial=false;d.card=9e15;d.name='试'+h+lv;return w.join(d)}
// Who may go, and what a call carries.
{
 const w=world(at('','S2')),d=decreeNow(w.now()),low=join(w,12,DECREE_LV-1),p=join(w,9,30)
 assert.equal(decreeFor('S2',DECREE_LV-1,w.now()),null);assert.ok(decreeFor('S2',DECREE_LV,w.now()));assert.equal(decreeFor('S1',40,w.now()),null)
 const go=(p,echo,id='S2',more={})=>{w.returnHome(p);w.tick();p.canTravel=0;w.send(p,{op:'travel',zone:routes[id][0],echo,...more});return p.scene}
 let g=go(p,WEEKLY);assert.equal(g.run.week,d.week);assert.equal(g.law,d.law.id);assert.equal(g.echo,0)
 g=go(p,0);assert.equal(g.run.week,undefined);assert.equal(g.law,'')
 g=go(low,WEEKLY);assert.equal(g.run.week,undefined,'too low: an ordinary run')
 g=go(p,WEEKLY,'S1');assert.equal(g.run.week,undefined,'not this week')
 // Another go after the week has turned is an ordinary one.
 g=go(p,WEEKLY);g.clear=true;w.clock+=7*864e5;p.canTravel=0;w.send(p,{op:'retry'});assert.notEqual(p.scene,g);assert.equal(p.scene.run.week,undefined)
}
// Booking: the best time, one pay each, a chest for both.
{
 const w=at('edge'),d=decreeOf(w),p={}
 assert.equal(book(p,w,'S9',100,true,30),null);const a=book(p,w,d.solo,300.4,true,30);assert.ok(a.gold&&!a.chest);assert.deepEqual(Object.keys(a).sort(),['chest','gold'],'coin and a look, never strength');assert.deepEqual(p.week,[w,300,0,1])
 assert.equal(book(p,w,d.solo,280,true,30),null);assert.equal(p.week[1],280);book(p,w,d.solo,100,false,30);assert.equal(p.week[1],280,'with company: not on the solo board')
 const b=book(p,w,d.raid,900,false,30);assert.ok(b.chest);assert.equal(p.week[3],7);assert.equal(book(p,w,d.raid,800,false,30),null);assert.equal(p.week[2],800)
 assert.deepEqual(weekDone(p,w+1),[w+1,0,0,0]);assert.ok(book(p,w+1,decreeOf(w+1).solo,50,true,30))
 climbed(p,w,7,300);climbed(p,w,6,100);assert.deepEqual(p.climb,[w,7,300]);climbed(p,w,7,250);assert.equal(p.climb[2],250);climbed(p,w,8,900);assert.deepEqual(climbOf(p,w),[w,8,900]);assert.deepEqual(climbOf(p,w+1),[w+1,0,0])
 const q=geared(9,30,2);q.week=[w,280,800,7];q.climb=[w,8,900];const back=readProfile(JSON.parse(JSON.stringify(q)));assert.deepEqual(back.week,q.week);assert.deepEqual(back.climb,q.climb)
 for(const bad of [[w,1,1],[w,-1,0,0],'x',[w,1,1,9]]){const c=JSON.parse(JSON.stringify(q));c.week=bad;assert.equal(readProfile(c).week,undefined)}
}
// The boards: this week's runs only, best per team, never on the plain ones.
{
 const w=at('burst'),d=decreeOf(w),now=weekStart(w)+9e6,i=dungeonIds.indexOf(d.solo),r=dungeonIds.indexOf(d.raid),old=decreeOf(w-1)
 const c=(dungeon,seconds,names,week,at=1,ai)=>({dungeon,seconds,at,team:names.map(name=>({name,hero:9,lv:30,...week?{week}:{},...ai?{ai}:{}}))})
 const chars=['甲','乙','丙'].map((name,k)=>{const p=geared(9,30,2);p.name=name;p.climb=[k===2?w-1:w,k===2?30:9,k?200:300];return entry(p)})
 const {boards,week}=build(chars,[c(i,300,['甲'],w),c(i,280,['甲'],w,2),c(i,250,['乙'],w),c(i,100,['乙','丙'],w),c(i,90,['丙'],w-1),c(i,310,['丙'],0),c(r,900,['甲','乙','丙'],w),c(r,800,['丙'],w,3,2),c(dungeonIds.indexOf(old.solo),70,['丙'],w-1)],now)
 assert.deepEqual(week.solo.map(r=>[r.v,r.team[0].name,r.rank]),[[250,'乙',1],[280,'甲',2]]);assert.deepEqual(week.raid.map(r=>r.v),[800,900]);assert.equal(week.raid[0].team[0].ai,2)
 assert.deepEqual(week.tower.map(r=>r.team[0].name),['乙','甲'],'the same floor: the quicker one');assert.equal(week.last.solo.v,70);assert.equal(week.last.raid,undefined)
 assert.deepEqual(boards['d'+i].map(r=>r.v),[310]);assert.equal(boards['d'+r].length,0)
 const v=weekView(week,'甲');assert.deepEqual(v.mine,{solo:{rank:2,v:280},raid:{rank:2,v:900},tower:{rank:2,v:9}});assert.ok(v.solo.length<=WEEK_TOP);assert.equal(weekView(null,'甲'),undefined)
}
// What the rules do, one at a time, on the same ground.
const field=(law,lv=30)=>{
 const w=world(at(law,'S3')),p=join(w,12,lv);w.tick();p.canTravel=0;w.send(p,{op:'travel',zone:routes.S3[0],echo:WEEKLY})
 const g=p.scene;assert.equal(g.law,law);g.mobs=[];g.threats=[];p.invuln=0;p.stat={...p.stat,crit:0,dodge:0,leech:0}
 const foe=(d=30,a=1)=>{const e=g.spawn('soldier',step(p,a,d),'x');e.stun=1e9;return e}
 return {w,p,g,foe,run:s=>{for(let i=0;i<s*30;i++)w.tick()}}
}
const dealt=(f,e=f.foe())=>{const h=e.hp;f.g.hit(f.p,e,.1);return h-e.hp},taken=f=>{f.p.hp=f.p.mhp;f.g.hurt(f.p,f.foe(),.2);return f.p.mhp-f.p.hp}
const plain=(()=>{const f=field('hurry');return {deal:dealt(f),take:taken(f),hp:f.foe().mhp}})()
const near=(a,b,say)=>assert.ok(Math.abs(a/b-1)<.04,say+': '+a+' / '+b)
{
 let f=field('edge');near(dealt(f),plain.deal*1.3,'both hit harder');near(taken(f),plain.take*1.3,'both hit harder')
 f=field('stand');near(f.foe().mhp,plain.hp*1.15,'thicker');f.p.footing=null;near(dealt(f),plain.deal,'moving');f.run(1.3);near(dealt(f),plain.deal*1.25,'standing');near(taken(f),plain.take*.85,'standing')
 f.p.x+=30;f.run(.1);near(dealt(f),plain.deal,'a step undoes it')
 f=field('chain');near(f.foe().mhp,plain.hp*1.2,'thicker');f.g.mobs=[];{const a=f.foe(30,1),b=f.foe(44,1.4),c=f.foe(300,1),n=dealt(f,a);near(b.mhp-b.hp,n*.3,'the next one feels it');assert.equal(c.hp,c.mhp);b.hp=1;dealt(f,a);assert.ok(b.dead)}
 f=field('burst');{const a=f.foe(200,1),b=f.g.spawn('soldier',a,'x'),far=f.foe(420,1);b.stun=1e9;f.g.kill(a,f.p);assert.ok(f.g.threats.length,'it is shown first');const hp=far.hp;f.run(1.2);assert.ok(b.hp<b.mhp*.75);assert.equal(far.hp,hp)}
 f=field('bitter');{const p=f.p;p.hp=1;f.g.kill(f.foe(200),p);near(p.hp,1+p.mhp*.03,'a breath for each');assert.equal(f.g.thin,.5)}
 f=field('picked');{const list=Array.from({length:20},()=>f.foe(200));assert.equal(list.filter(e=>e.picked&&e.affix).length,4);f.g.kill(list.find(e=>e.picked),f.p);near(dealt(f,list.find(e=>live(e)&&!e.affix)),plain.deal*1.25,'the banner');f.run(8.2);near(dealt(f,list.find(e=>live(e)&&!e.affix)),plain.deal,'and it falls')}
}
// The whole way: a weekly run is timed, paid, and leaves the old best alone.
{
 const week=at('rash','S2'),r=play(12,'S2',1,false,{lv:20,rank:2,up:3},0,{cardUntil:9e15,week})
 assert.ok(r.done);const free=play(12,'S2',1,false,{lv:20,rank:2,up:3},0,{cardUntil:9e15});assert.ok(free.done);assert.ok(r.battle<free.battle,'a thinner boss')
}
{
 // The tower stands under the rule for everybody and keeps the week's best.
 const w=world(at('edge')),p=join(w,12,36);w.tick();p.canTravel=0;w.send(p,{op:'travel',zone:TOWER,training:'solo'});const g=p.scene;assert.equal(g.law,'edge')
 for(let i=0;i<30*40&&(g.trial?.done||0)<3;i++){p.hp=p.mhp;if(p.offer)w.send(p,{op:'boon',i:0});for(const e of g.mobs)if(live(e))g.kill(e,p);w.tick()}
 assert.ok(g.trial.done>=3);const n=g.trial.done;w.returnHome(p);const c=climbOf(p.data,weekOf(w.now()));assert.equal(c[1],n);assert.ok(c[2]>0)
}
console.log('PASS weekly decree: calendar, entry, pay, boards, '+LAWS.length+' rules')
