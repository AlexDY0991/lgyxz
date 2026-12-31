/** 流派 (src/styles.js, stylecast.js): eight friends, two ways each with the
 * same four buttons. Replaces the test of 绝活: the owner had the filling bars
 * taken out (2026-12-31), what they hit for went into the skills. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,dst,step,heroes,U,debut,jobOf,raidRole,raidAllies,skills} from '../src/core.js'
import {STYLES,STYLE_LV,OWN_LV,ownLv,way,seatOf,seatOfSave,styleOfSave} from '../src/styles.js'
import {styleCast,heft,moths} from '../src/stylecast.js'
import {TALK,styleText} from '../src/styletalk.js'
import {level,required,stats} from '../src/loot.js'
import {geared} from './runs.mjs'

/** One hero on an emptied floor with `n` foes who neither move nor die. */
const start=(hero,style=0,n=1,away=30,lv=16)=>{
 const w=new Game({rng:seedRng(7),online:true,marks:false,swarm:false}),d=geared(hero,lv,2,1);d.styles[hero-1]=style
 const p=w.join(d);w.card(p,w.now()+1e9);w.begin([p],20,false)
 const g=p.scene;for(const m of g.mobs)m.gone=true;w.tick();p.stat.crit=0;p.invuln=0
 p.x=356;p.y=452
 const foes=Array.from({length:n},(_,i)=>{const v=g.spawn('moss',{x:p.x+away,y:p.y+(i-(n-1)/2)*14},'none');v.hp=v.mhp=1e7;v.stun=1e9;v.aggro=p.id;v.speed=0;v.elite=false;v.affix=null;return v})
 const seen=[],fx=g.fx;g.fx=function(t,at,d={}){if(t==='knack')seen.push(d.key);return fx.call(this,t,at,d)}
 const run=sec=>{for(let i=0;i<Math.round(sec*30);i++)w.tick()}
 const cast=(i,v=foes[0])=>{p.busy=0;p.cool[p.book[i]]=0;g.cast(p,i,{x:v.x,y:v.y,manual:true})}
 const swing=v=>{p.attackAt=p.busy=0;g.basic(p,v);const wait=p.attackAt-g.t;run(.6);return wait}
 p.attackAt=1e9
 return {w,p,g,foes,seen,run,cast,swing,count:k=>seen.filter(q=>q===k).length}
}
const lost=v=>v.mhp-v.hp

// Every one of the eight has two, told in words: when, how hard, what it does.
for(const n of debut){
 assert.equal(STYLES[n].length,2);assert.equal(TALK[n].length,2)
 for(const i of [0,1]){
  const t=TALK[n][i];assert.ok(t.use.length<=16&&t.ease.length<=10&&t.on.length>20,n+' '+i)
  for(const id of Object.keys(t))if(id[0]==='H')assert.ok(skills[id]&&(heroes[n-1].skills.some(s=>s.id===id)||heroes[n-1].mastery.id===id),id)
  assert.equal(styleText(n,i,heroes[n-1].passiveSkill.id),t.on)
 }
 assert.deepEqual(heroes[n-1].skills.map(s=>ownLv(s.id)),OWN_LV)
}
assert.equal(ownLv('B02'),1)

// Learnt at 10, kept in the save, changed for nothing, never in the middle of a fight.
{
 const {w,p,g,foes}=start(1,0,1,30,9),gold=p.data.gold
 w.scene(8).enter(p);w.send(p,{op:'gear',action:{op:'style',i:1}});assert.equal(styleOfSave(p.data),0,'nine is too young')
 p.data.xp=required(STYLE_LV);w.send(p,{op:'gear',action:{op:'style',i:1}})
 assert.equal(styleOfSave(p.data),1);assert.equal(p.style,1);assert.equal(way(p),1);assert.equal(p.data.gold,gold)
 w.send(p,{op:'gear',action:{op:'style',i:2}});assert.equal(p.style,1);w.send(p,{op:'gear',action:{op:'style',i:0}});assert.equal(p.style,0)
 const b=start(1,0,1);b.p.engaged=b.g.t+5;b.foes[0].aggro=b.p.id;b.g.hurt(b.p,b.foes[0],.05);b.w.send(b.p,{op:'gear',action:{op:'style',i:1}});assert.equal(b.p.style,0,'not with blood on the blade')
}
// The own skills come at 1, 1, 3 and 5; the practice hall lends them.
{
 const {p,cast}=start(12,0,1,20,2)
 assert.equal(level(p.data),2);cast(2);assert.ok(!(p.cool[p.book[2]]>0));cast(0);assert.ok(p.cool[p.book[0]]>0)
 p.loan=p.book.slice();cast(2);assert.ok(p.cool[p.book[2]]>0)
}
// Jobs follow the way: who is counted a tank or a healer, and who fills in.
{
 assert.equal(jobOf(1),'坦克');assert.equal(jobOf(101),'输出');assert.equal(jobOf(113),'治疗');assert.equal(jobOf(110),'输出')
 assert.equal(raidRole(101),'输出');assert.equal(raidRole(113),'治疗');assert.equal(raidRole(111),'坦克')
 const d=geared(13,20,2,1);d.styles[12]=1;assert.equal(seatOfSave(d),113);assert.equal(seatOf({hero:13,style:0}),13)
 const jobs=list=>list.map(h=>raidRole(h))
 assert.ok(jobs(raidAllies([101])).includes('坦克'),'a 破阵 needs somebody in front')
 assert.ok(jobs(raidAllies([13])).includes('治疗'));assert.ok(!jobs(raidAllies([113])).includes('治疗'))
}
// 龙骁: 守阵 keeps them on him, 破阵 breaks one; a shield in the very moment stops all.
{
 const a=start(1,0,3,40),b=start(1,1,3,40);for(const s of [a,b]){s.foes.forEach(v=>v.taunt=0);s.cast(1);s.run(.1)}
 assert.ok(a.foes.some(v=>v.taunt===a.p.id));assert.ok(b.foes.every(v=>v.taunt!==b.p.id))
 for(const s of [a,b]){const hp=s.p.hp;s.g.hurt(s.p,s.foes[0],.5);assert.equal(s.p.hp,hp);assert.equal(s.count('H01G'),1)}
 const c=start(1,1,2,30);c.cast(0);c.run(.5);assert.ok(lost(c.foes[0])>lost(c.foes[1])*1.5)
 const e=start(1,1,1,30);e.cast(3);e.run(5.3);assert.equal(e.count('H01K'),1)
}
// 顾山茶: 带刺 gives back what she takes, 花城 does not but covers the others.
{
 const a=start(11,0,2,26),b=start(11,1,2,26)
 for(const s of [a,b]){s.g.hurt(s.p,s.foes[0],.05);s.run(.2)}
 assert.equal(lost(a.foes[0]),0);assert.ok(lost(b.foes[0])>0)
 for(let i=0;i<6;i++){a.g.hurt(a.p,a.foes[0],.02);a.run(.2)}assert.equal(a.p.stack,5);a.swing(a.foes[0]);assert.equal(a.count('H11K'),1);assert.equal(a.p.stack,0)
}
// 裴燃: 快刀 gets faster and heals, 重刀 is slow and rides on its dash.
{
 const a=start(12,0,1,22),first=a.swing(a.foes[0]);for(let i=0;i<8;i++)a.swing(a.foes[0]);const hot=a.swing(a.foes[0]);assert.ok(hot<first*.8,hot+' '+first)
 a.run(4);const cold=a.swing(a.foes[0]);assert.ok(cold>hot*1.2,'rest cools it')
 a.foes[0].x=a.p.x+22;a.foes[0].y=a.p.y;a.p.hp=a.p.mhp*.5;a.p.engaged=a.g.t+9;const hp=a.p.hp;a.cast(1);a.run(.1);a.run(.7);assert.ok(a.p.hp>hp+a.p.mhp*.03,'every turn that lands heals')
 const one=dash=>{const b=start(12,1,1,22);if(dash)b.p.state.poise=b.g.t+3;b.cast(0);b.run(.6);return lost(b.foes[0])}
 assert.ok(Math.abs(one(true)/one(false)-1.35)<.05)
 const b=start(12,1,1,22);assert.ok(b.swing(b.foes[0])>first*1.1)
}
// 黎晓: 散雨 reaches the ones beside, 穿云 hurts one more and goes through a line.
{
 const a=start(9,0,3,90),b=start(9,1,3,90);for(const s of [a,b])for(let i=0;i<3;i++)s.swing(s.foes[1])
 assert.ok(lost(a.foes[1])>lost(b.foes[1])*1.15);assert.equal(lost(a.foes[0]),0);assert.ok(lost(b.foes[0])>0&&lost(b.foes[2])>0)
 const c=start(9,0,2,60);c.foes[1].x+=60;c.foes.forEach(v=>v.y=c.p.y);c.cast(0);c.run(.5);assert.equal(c.count('H09K'),1);assert.ok(lost(c.foes[0])>lost(c.foes[1])*1.5&&lost(c.foes[1])>0)
}
// 温雪: 风雪 freezes and shatters packs, 寒锁 piles cold on one.
{
 const {w,p,g,foes,count}=start(8,0,2,60),[v,o]=foes,poke=()=>g.hit(p,v,.05,null,'basic');v.stun=0
 poke();poke();assert.equal(v.rime.n,2);assert.deepEqual(w.snapshot(p).units.find(u=>u.id===v.id).rime,[2,3,0])
 poke();assert.ok(v.rime.solid>g.t&&v.stun>g.t);const was=lost(o);poke();assert.equal(count('H08K'),1);assert.ok(lost(o)>was)
 const c=start(8,0,5,60);c.foes.forEach(q=>{q.hp=1;q.shard=true;q.model='shard0';q.fadeAt=1e9});c.g.hit(c.p,c.foes[0],1,null,'basic');c.run(.8);assert.ok(c.foes.every(q=>q.dead),'one after another')
 const e=start(8,1,2,60),n=()=>{const h=lost(e.foes[0]);e.g.hit(e.p,e.foes[0],.05,null,'basic');return lost(e.foes[0])-h}
 let low=0,high=0;for(let i=0;i<6;i++){low+=n();e.foes[0].cold=null}for(let i=0;i<9;i++){const h=n();if(i>2)high+=h}
 assert.ok(high>low*1.1);assert.equal(e.count('H08K'),0);n();assert.equal(e.count('H08K'),1);assert.equal(e.foes[0].cold,null)
}
// 龙小月: three moths that bite, or one that heals.
{
 const a=start(13,0,3,60),b=start(13,1,3,60);for(const s of [a,b]){s.p.engaged=s.g.t+99;s.run(3)}
 assert.equal(a.g.pets.filter(q=>q.owner===a.p||q.owner===a.p.id).length,3);assert.equal(b.g.pets.filter(q=>q.owner===b.p||q.owner===b.p.id).length,1)
 a.cast(0);a.run(1);assert.equal(a.count('H13K'),6)
 b.p.hp=b.p.mhp*.4;const hp=b.p.hp;b.cast(0);b.run(.6);assert.ok(b.p.hp>hp+b.p.stat.power*.6)
}
// 柳行歌: 合奏 lifts whoever stands by, 独奏 only himself, and hits harder.
{
 const pair=style=>{
  const w=new Game({rng:seedRng(5),online:true,marks:false,swarm:false}),d=geared(7,16,2,1);d.styles[6]=style
  const a=w.join(d),b=w.join(geared(12,16,2,1));for(const q of [a,b])w.card(q,w.now()+1e9);w.begin([a,b],20,false);const g=a.scene;for(const m of g.mobs)m.gone=true;w.tick()
  Object.assign(a,{x:356,y:452});Object.assign(b,{x:372,y:452});b.stat.crit=0
  const v=g.spawn('moss',{x:392,y:452},'none');Object.assign(v,{hp:1e7,mhp:1e7,stun:1e9,speed:0})
  g.hit(b,v,1,null,'basic');a.busy=0;g.cast(a,3,{x:v.x,y:v.y,manual:true});return [lost(v),b.state.chorus>g.t]
 }
 const [x,all]=pair(0),[y,none]=pair(1);assert.ok(x>y*1.03,x+' '+y);assert.ok(all&&!none)
}
// 苏音: 愈歌 mends far more, 浪歌 hits far more.
{
 const sing=style=>{const s=start(10,style,1,50);s.p.hp=s.p.mhp*.3;const hp=s.p.hp;s.cast(0);s.run(.8);return [lost(s.foes[0]),s.p.hp-hp]}
 const [a,m]=sing(0),[b,n]=sing(1);assert.ok(b>a*1.4);assert.ok(m>n*1.8,m+' '+n)
}
// Nothing to fill any more, and a duel is fought with the plain moves.
{
 const {w,p}=start(1,1);assert.equal(w.snapshot(p).units.find(u=>u.id===p.id).knack,undefined)
 p.duel={phase:'fight',sides:[[p],[]],kind:'arena'};assert.equal(way(p),-1);assert.equal(styleCast(p.scene,p,p.book[0],{}),false)
 assert.equal(heft(p),1);assert.equal(moths(p),1)
}
console.log('流派通过：八人各两条，1/1/3/5/10 级学会，换打法免费，职责跟着流派走，决斗用原招式。')
