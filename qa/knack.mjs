/** 绝活 (src/knack.js): each hero fills one thing its own way and spends it in
 * one blow. Nobody else's way works, and duels do without. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,dst,step,heroes,U,debut} from '../src/core.js'
import {live,closest} from '../src/combat.js'
import {KNACKS,SONGS,BEAT,onBeat,knackSkill} from '../src/knacks.js'
import {geared} from './runs.mjs'

/** One hero on an emptied floor with `n` foes who neither move nor die. */
const start=(hero,n=1,away=30,o={})=>{
 const w=new Game({rng:seedRng(7),online:true,marks:false,swarm:false,...o}),p=w.join(geared(hero,16,2,1));w.begin([p],20,false)
 const g=p.scene;for(const m of g.mobs)m.gone=true;w.tick();p.stat.crit=0;p.invuln=0
 // Somewhere with room all round.
 p.x=356;p.y=452;assert.ok(g.grid.clear(p,{x:p.x+170,y:p.y}))
 const foes=Array.from({length:n},(_,i)=>{const v=g.spawn('moss',{x:p.x+away,y:p.y+(i-(n-1)/2)*14},'none');v.hp=v.mhp=1e7;v.stun=1e9;v.aggro=p.id;v.speed=0;v.elite=false;v.affix=null;return v})
 const seen=[],fx=g.fx;g.fx=function(t,at,d={}){if(t==='knack')seen.push(d.key);return fx.call(this,t,at,d)}
 const run=sec=>{for(let i=0;i<Math.round(sec*30);i++)w.tick()}
 const cast=(i,v=foes[0])=>{p.busy=0;p.cool[p.book[i]]=0;g.cast(p,i,{x:v.x,y:v.y,manual:true})}
 const swing=v=>{p.attackAt=p.busy=0;g.basic(p,v);const wait=p.attackAt;run(.6);return wait}
 p.attackAt=1e9
 return {w,p,g,foes,seen,run,cast,swing,count:k=>seen.filter(q=>q===k).length}
}
const lost=v=>v.mhp-v.hp

// Everyone of the first eight has one, told in the skill book.
for(const n of debut){const K=KNACKS[n],s=knackSkill(heroes[n-1],n);assert.ok(K?.name&&K.text.length>30&&K.text.length<72&&K.tip.length<=19,n);assert.equal(s.detail,K.text)}

// 龙魂: raising the shield at somebody is worth one, a blow it stops another;
// the dragon goes through everybody on the line.
{
 const {p,g,foes,count,run,cast}=start(1,3,40);foes.forEach((v,i)=>{v.x=p.x+40+i*45;v.y=p.y})
 cast(1);assert.equal(p.knack,1);run(.7)
 g.hurt(p,foes[0],.1);assert.equal(p.knack,2);g.hurt(p,foes[0],.1);assert.equal(p.knack,2,'one a moment, not one a pebble')
 run(.5);g.hurt(p,foes[0],.1);assert.equal(p.knack,3);assert.equal(count('full'),1);run(2)
 const before=foes.map(lost);p.x=foes[0].x-40;cast(0);assert.equal(p.knack,0);assert.equal(count('H01K'),1);run(1)
 foes.forEach((v,i)=>assert.ok(lost(v)>before[i],'the dragon passed '+i))
}
// Stopped in the very moment it goes up: nothing lost, an answer at once.
{
 const {p,g,foes,count,run,cast}=start(1,1,28);p.hp=p.mhp
 cast(1);run(.1);const hp=p.hp,was=lost(foes[0]);g.hurt(p,foes[0],.5);g.hurt(p,foes[0],.5)
 assert.equal(p.hp,hp);assert.equal(count('H01G'),1);assert.ok(lost(foes[0])>was);assert.equal(p.knack,3)
 // Late is an ordinary block.
 const b=start(1,1,28);b.p.hp=b.p.mhp;b.cast(1);b.run(.8);b.g.hurt(b.p,b.foes[0],.5);assert.equal(b.count('H01G'),0);assert.ok(b.p.hp<b.p.mhp)
}
// 踩点: on the ring notes fly and the count goes up; off it, nothing is lost.
{
 const {w,p,g,foes,count,run,cast}=start(7,3)
 const until=ok=>{for(let i=0;i<60&&onBeat(g.t)!==ok;i++)run(1/30)}
 for(let i=1;i<4;i++){until(false);until(true);cast(0);assert.equal(p.knack,i);run(.5)}
 assert.ok(count('H07K')>=6);until(true);until(false);cast(0);assert.equal(p.knack,3,'a miss costs nothing')
 // A slow line brings the press in late: it counts by the ring that was on the screen.
 run(.4);until(true);until(false);const late=g.t;assert.ok(onBeat(late-.2)&&!onBeat(late))
 p.busy=0;p.cool[p.book[0]]=0;w.send(p,{op:'cast',i:0,x:foes[0].x,y:foes[0].y,seen:late-.2,buffer:true})
 assert.equal(p.knack,0);run(.4);assert.equal(count('H07F'),1);assert.ok(p.state.song>g.t)
 // The ring a player sees is a moment late, so the window leans that way.
 assert.ok(onBeat(BEAT*5)&&onBeat(BEAT*5+.3)&&onBeat(BEAT*5-.08)&&!onBeat(BEAT*5+.5)&&!onBeat(BEAT*5-.3))
}
// 结霜: three freeze, the next one breaks; a boss cracks at eight.
{
 const {w,p,g,foes,count,run}=start(8,2,60),[v,o]=foes;p.engaged=0
 const poke=()=>g.hit(p,v,.05,null,'basic')
 v.stun=0;poke();poke();assert.equal(v.rime.n,2);assert.deepEqual(w.snapshot(p).units.find(u=>u.id===v.id).rime,[2,3,0])
 poke();assert.ok(v.rime.solid>g.t&&v.stun>g.t);assert.equal(count('H08K'),0)
 const was=lost(o);poke();assert.equal(count('H08K'),1);assert.ok(lost(o)>was,'the splinters reach the next one')
 const e=start(8,1,60);e.foes[0].elite=true;for(let i=0;i<7;i++)e.g.hit(e.p,e.foes[0],.05,null,'basic');assert.equal(e.count('H08K'),0);e.g.hit(e.p,e.foes[0],.05,null,'basic');assert.equal(e.count('H08K'),1);assert.equal(e.count('freeze'),0)
 // It runs on by itself from one that falls to the next.
 const c=start(8,5,60);c.foes.forEach(q=>{q.hp=1;q.shard=true;q.model='shard0';q.fadeAt=1e9});c.g.hit(c.p,c.foes[0],1,null,'basic');c.run(.8);assert.ok(c.foes.every(q=>q.dead),'one after another')
}
// 晨光: from afar only; a blow taken costs one; it goes through the line.
{
 const {p,g,foes,count,run,cast,swing}=start(9,2,5.5*U);foes[1].x+=60;foes.forEach(v=>v.y=p.y)
 for(let i=0;i<3;i++)swing(foes[0]);assert.equal(p.knack,3)
 g.hurt(p,foes[0],.05);assert.equal(p.knack,2)
 p.x+=2.6*U;swing(foes[0]);assert.equal(p.knack,2,'too close to count');p.x-=2.6*U
 for(let i=0;i<3;i++)swing(foes[0]);assert.equal(p.knack,5);g.hurt(p,foes[0],.05);assert.equal(p.knack,5,'once full it stays')
 const was=lost(foes[1]);cast(0);assert.equal(p.knack,0);run(.6);assert.equal(count('H09K'),1);assert.ok(lost(foes[1])>was)
}
// 成歌: three different notes in any order; the last names the song.
for(const last of [0,1,2]){
 const {p,g,foes,count,run,cast}=start(10,1,50),rest=[0,1,2].filter(i=>i!==last)
 cast(rest[0]);cast(rest[0]);assert.equal(p.knack,1,'the same note twice is one note');cast(rest[1]);assert.equal(p.knack,2)
 run(5);p.hp=p.mhp*.4;p.shield=0;p.ward=null;const said=[],fx=g.fx;g.fx=function(t,at,d={}){if(d.style==='word')said.push(d.text);return fx.call(this,t,at,d)}
 cast(last);assert.equal(p.knack,0);run(.5);assert.equal(count('H10K'),1);assert.ok(said.includes(SONGS[last]))
 if(last===1)assert.ok(p.shield>p.stat.power*.5);if(last===2)assert.ok(p.hp>p.mhp*.4+p.stat.power*.5)
}
// 花瓣: from skills that land and from blows, even ones a ward takes whole.
{
 const {p,g,foes,count,cast,run,swing}=start(11,3,26)
 cast(0);run(.5);assert.equal(p.stack,1);p.shield=1e6;p.ward={owner:p,end:1e9,c:'#fff'}
 for(let i=0;i<4;i++){g.hurt(p,foes[0],.05);run(.2)}
 assert.equal(p.stack,5);assert.equal(p.knack,5);const was=foes.map(lost);p.x=foes[1].x-20;swing(foes[1]);assert.equal(count('H11K'),1);assert.equal(p.stack,0)
 foes.forEach((v,i)=>assert.ok(lost(v)>was[i]));assert.ok(foes.every(v=>v.taunt===p.id))
}
// 刀热: hotter is faster, rest cools, and the burst is ready again at once.
{
 const {p,g,foes,count,cast,run,swing}=start(12,1,22);p.x=foes[0].x-20
 const cold=(()=>{const t=g.t;return swing(foes[0])-t})();for(let i=0;i<30&&p.knack<99;i++)swing(foes[0]);assert.ok(p.knack>90)
 p.knack=100;p.combo=0;p.comboAt=-9;const t=g.t,hot=swing(foes[0])-t;assert.ok(hot<cold*.9,hot+' '+cold)
 cast(0);assert.ok(p.knack<20);assert.ok(p.cool[p.book[0]]-g.t<=.71);run(.5);assert.equal(count('H12K'),1)
 p.knack=60;run(6);assert.equal(p.knack,0)
}
// 养蛾: only marked foes feed them, and six go at once.
{
 const {p,g,foes,count,cast,run,swing}=start(13,2,60);for(const q of g.pets)g.removePet(q);p.companionAt=1e9
 swing(foes[0]);assert.equal(p.knack,0);cast(0);run(.5)
 for(let i=0;i<30&&p.knack<6;i++){for(const v of foes)v.butterflyMarks=new Map([[p.id,1e9]]);swing(foes[0])}
 assert.equal(p.knack,6);p.hp=p.mhp*.5;const hp=p.hp;cast(0);assert.equal(p.knack,0);assert.equal(count('H13K'),6);assert.ok(p.hp>hp);run(1)
}
// Seen by everybody, gone in the next place, and no part of a duel.
{
 const {w,p,g,foes,count,cast,run}=start(1,1);p.knack=3;assert.equal(w.snapshot(p).units.find(u=>u.id===p.id).knack,3)
 p.side=0;p.duel={phase:'fight',sides:[[p],[]],kind:'arena'};cast(0);run(.3);assert.equal(count('H01K'),0);assert.equal(p.knack,0);p.duel=null
 p.knack=2;w.scene(8).enter(p);assert.equal(p.knack,0)
}
console.log('绝活通过：8 人各有一种攒法和一次爆发，别的打法攒不到，竞技场不生效。')
