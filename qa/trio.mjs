/** Three against three: finding six, bots for the empty places, rounds, falls,
 * dropping out and leaving. Runs the shared world directly; the phone screens
 * over a real server are in qa/trio-phone.mjs. */
import {strict as assert} from 'node:assert'
import {Game,frameDt} from '../src/game.js'
import makeTrio,{WAIT,LIMIT,REST,FIELD,SIZE} from '../src/trio.js'
import {levelled,ARENA_LV,TRIO_OPEN} from '../src/arena.js'
import {createProfile} from '../src/loot.js'
import {live} from '../src/combat.js'
import {readProfile} from '../src/saves.js'
import {playable,heroes,seedRng,dst,LEVEL_CAP} from '../src/core.js'

const now=()=>Date.UTC(2026,11,22,4)
const world=(...hs)=>{
 const w=new Game({rng:seedRng(17),online:true,now,trio:makeTrio}),people=hs.map((h,i)=>{const d=createProfile(h,true);d.trial=false;d.name='队员'+i;return w.join(d)})
 return [w,...people]
}
const run=(w,sec,each)=>{for(let t=0;t<sec;t+=frameDt){each?.();for(const p of w.people.values())if(!p.disconnected)p.lastAction=w.time;w.tick();for(const p of w.people.values())(p.got??=[]).push(...p.mail||[]);w.flush()}}
const op=(w,p,act,more)=>w.send(p,{op:'duel',kind:'trio',act,...more})
const party=(w,lead,...rest)=>{for(const q of rest){w.partyOp(lead,{act:'invite',id:q.id});w.partyOp(q,{act:'accept',party:lead.party})}}
// Mail goes out with every flush; what was sent is kept in p.got.
const letters=p=>[...p.got||[],...p.mail]
const said=p=>{const s=letters(p).filter(m=>m.kind==='note').map(m=>m.text).join('|');p.got=(p.got||[]).filter(m=>m.kind!=='note');p.mail=p.mail.filter(m=>m.kind!=='note');return s}
const result=p=>letters(p).findLast(m=>m.kind==='duel')
const place=(p,x,y)=>Object.assign(p,p.scene.grid.nearest(x,y),{route:null})
const still=d=>{for(const p of d.sides.flat())p.attackAt=p.thinkAt=1e9}
const jobs=s=>s.map(p=>heroes[p.hero-1].job.replace('增益','治疗')).sort().join()
const fell=p=>{p.hp=1;p.scene.down(p)}

// Seating: the oldest group always, then most people, then evenly.
{
 const [w]=world(1),{seat}=w.duels.trio,g=(...n)=>n.map((k,i)=>({who:Array(k).fill(i)})),sizes=(...n)=>{const s=seat(g(...n));return s.sides.map(v=>v.reduce((a,q)=>a+q.who.length,0)).sort().join('')+':'+s.total}
 assert.equal(sizes(1),'01:1');assert.equal(sizes(1,1),'11:2');assert.equal(sizes(2),'02:2');assert.equal(sizes(2,1),'12:3');assert.equal(sizes(1,2,3),'33:6');assert.equal(sizes(3,3),'33:6')
 assert.equal(sizes(2,2),'22:4');assert.equal(sizes(2,2,2),'22:4');assert.equal(sizes(2,2,2,1,1),'33:6');assert.equal(sizes(1,1,1,1,1,1),'33:6');assert.equal(sizes(3,2,2,1),'33:6')
 assert.ok(seat(g(2,3,3)).sides.flat().some(q=>q.who[0]===0),'the oldest never waits behind others')
}
// Six people: at once, nobody but people, everyone ranked.
{
 const [w,...all]=world(1,2,4,3,8,11);all.slice(0,5).forEach(p=>op(w,p,'queue'));run(w,1)
 assert.equal(w.snapshot(all[0]).trio.found,5);assert.ok(!all[0].duel);op(w,all[5],'queue');run(w,.1)
 const d=all[0].duel;assert.ok(all.every(p=>p.duel===d&&p.scene.z.id===FIELD&&p.ranked));assert.deepEqual(d.sides.map(s=>s.length),[3,3]);assert.ok(!w.snapshot(all[0]).trio)
 // Equal terms, whatever one owns; nothing to drink.
 for(const p of all){assert.equal(p.stat,levelled(p.hero,true));assert.equal(w.snapshot(p).me.lv,ARENA_LV);assert.equal(w.snapshot(p).me.potion,0)}
 // What one is sent: own side first, foes marked, friends not.
 const [a]=d.sides[1],f=w.snapshot(a),foe=id=>!!f.units.find(u=>u.id===id).foe
 assert.deepEqual(f.duel.teams,[d.sides[1].map(p=>p.id),d.sides[0].map(p=>p.id)]);assert.ok(f.duel.teams[1].every(foe)&&!f.duel.teams[0].some(foe));assert.equal(f.duel.kind,'arena')
 // Before the bell nothing lands.
 assert.equal(d.phase,'ready');w.send(a,{op:'cast',i:0,x:d.sides[0][0].x,y:d.sides[0][0].y,manual:true});assert.ok(!a.cool[a.book[0]])
 run(w,3.2);assert.equal(d.phase,'fight')
 // A round: whoever falls stays down and cannot act or be helped up; the last one loses it.
 still(d);const [x,y,z]=d.sides[0]
 fell(x);assert.ok(x.dead&&!live(x));w.send(x,{op:'use'});w.send(x,{op:'use',id:y.id});w.send(y,{op:'use',id:x.id});run(w,1,()=>{still(d);place(y,x.x+8,x.y)});assert.ok(!w.snapshot(y).interact,'no button to help somebody up');assert.ok(!/救援|复活|入口/.test(said(x)+said(y)));run(w,2,()=>still(d));assert.ok(x.dead);assert.equal(d.phase,'fight')
 fell(y);assert.equal(d.phase,'fight');fell(z);assert.equal(d.phase,'rest');assert.deepEqual(d.wins,[0,1])
 assert.deepEqual(w.snapshot(x).duel.wins,[0,1]);assert.equal(w.snapshot(x).duel.last,false);assert.equal(w.snapshot(a).duel.last,true)
 const hp=a.hp;a.scene.hit(z,a,1);assert.equal(a.hp,hp,'nothing lands between rounds')
 a.cool[a.book[3]]=1e9;run(w,REST+.2);assert.equal(d.phase,'ready');assert.equal(d.round,2)
 for(const p of all)assert.ok(!p.dead&&p.hp===p.mhp&&!p.cool[p.book[3]]&&(p.hero===8||!p.shield))  // 温雪 puts up her own ice shield
 assert.ok(dst(x,a)>250,'back at both ends')
 run(w,3.2);still(d);for(const p of d.sides[1])fell(p);run(w,REST+3.4);assert.deepEqual(d.wins,[1,1]);assert.equal(d.round,3);assert.equal(d.phase,'fight')
 still(d);for(const p of d.sides[0])fell(p);assert.equal(d.phase,'over');assert.equal(d.winner,1)
 assert.equal(result(a).win,true);assert.equal(result(x).win,false);assert.deepEqual(result(x).wins,[1,2]);assert.deepEqual(result(a).wins,[2,1])
 assert.equal(result(x).rows.flat().length,6);assert.equal(result(x).rows[0].filter(q=>q.me).length,1);assert.equal(result(x).rows[0][0].falls,2)
 // Going back oneself, then the rest are sent back after a while.
 op(w,a,'yield');assert.ok(!a.duel&&!a.even&&!a.dead);assert.equal(a.scene.z.id,1);assert.equal(d.phase,'over')
 run(w,26);assert.ok(all.every(p=>!p.duel&&p.scene.z.id===1&&p.hp===p.mhp));assert.ok(![...w.scenes].some(g=>g.z.arena)&&!w.duels.list.size)
 for(const p of all)assert.deepEqual([p.data.counts.trio,p.data.counts.trioWin||0],[1,d.sides[1].includes(p)?1:0])
 assert.equal(readProfile(JSON.parse(JSON.stringify(a.data))).counts.trioWin,1,'the record is saved');assert.ok(!a.data.counts.arena)
}
// Two alone wait twenty seconds, then face each other, two bots each.
for(let s=0;s<6;s++){
 const [w,a,b]=world(playable[s],playable[s+4]);w.rng=seedRng(s+3)
 op(w,a,'queue');run(w,5);op(w,b,'queue');run(w,WAIT-5.5);assert.ok(!a.duel,'not before twenty seconds');run(w,1)
 const d=a.duel;assert.ok(d&&d===b.duel&&a.side!==b.side)
 for(const side of d.sides){assert.equal(jobs(side),['坦克','治疗','输出'].sort().join());assert.equal(new Set(side.map(p=>p.hero)).size,3);assert.ok(side.filter(p=>p.bot).every(p=>p.name==='机器人 '+heroes[p.hero-1].name))}
 assert.ok(!a.ranked&&!b.ranked)
}
// Parties stay together; only the leader starts; four are too many; one may cancel for all.
{
 const [w,a,b,c,e]=world(1,2,3,4);party(w,a,b);said(a)
 op(w,b,'queue');assert.match(said(b),/由队长开始/);assert.ok(!w.duels.trio.line.length)
 op(w,a,'queue');op(w,a,'queue');assert.equal(w.duels.trio.line.length,1);assert.match(said(b),/队长开始了/);assert.equal(w.snapshot(b).trio.with,2)
 op(w,b,'unqueue');assert.match(said(a),/取消了 3v3 匹配/);assert.ok(!w.snapshot(a).trio)
 op(w,a,'queue');op(w,c,'queue');run(w,WAIT+.5);assert.ok(a.side===b.side&&a.duel===c.duel&&c.side!==a.side);w.remove(c)
 const [w2,...four]=world(1,2,3,4);party(w2,...four);op(w2,four[0],'queue');assert.match(said(four[0]),/最多 3 人一起，队伍现在有 4 人/);assert.ok(!w2.duels.trio.line.length)
 // Somebody busy is named; one queue at a time; a disconnect cancels the group.
 const [w3,p,q,r]=world(1,2,3);party(w3,p,q);w3.travel(q,20,'solo');op(w3,p,'queue');assert.match(said(p),/队员1 先离开当前副本/)
 w3.send(r,{op:'duel',act:'queue'});op(w3,r,'queue');assert.equal(w3.duels.queue.length,0);w3.send(r,{op:'duel',act:'queue'});assert.ok(!w3.snapshot(r).trio&&w3.duels.queue.length===1)
 w3.returnHome(q);op(w3,p,'queue');w3.disconnect(q);run(w3,.1);assert.ok(!w3.snapshot(p).trio);assert.match(said(p),/离开了，3v3 匹配已取消/)
}
// Every hero's skills: friends are never hurt, foes never healed, and friends can be helped.
let helped=0
assert.deepEqual([WAIT,LIMIT],[20,90],'as the page and the notice say')
for(const h of playable){
 const [w,a]=world(h);op(w,a,'coach');const d=a.duel;run(w,3.2)
 const [,m]=d.sides[0],[f,,o]=d.sides[1],g=a.scene,aid=new Set();for(const p of [...d.sides[0].slice(2),o])place(p,p.side?690:160,330)
 const ids=l=>l.map(p=>p.id).join();assert.equal(ids(g.friends(a)),ids(d.sides[0]));assert.ok(d.sides[1].every(p=>g.foes(a).includes(p)))
 f.hp=100;f.shield=0;g.heal(a,f,300);g.guard(a,f,300,5);assert.ok(f.hp===100&&!f.shield,'a foe takes no help')
 let wrong=0 // a foe may mend itself by its own habit; what counts is who did it
 for(const k of ['heal','guard']){const was=g[k];g[k]=function(o,p,...r){if(o===a&&p===m)aid.add(k);if(o===a&&d.sides[1].includes(p))wrong++;return was.call(this,o,p,...r)}}
 for(let i=0;i<4;i++)for(const to of [m,f]){
  for(const p of d.sides.flat())Object.assign(p,{hp:p.mhp*.5,shield:0,ward:null,state:{},cool:{},stun:0,slow:0,input:{},thinkAt:1e9,attackAt:1e9,eyeAt:1e9,lock:0,engaged:0})
  const step=()=>{for(const p of d.sides.flat()){p.thinkAt=p.attackAt=1e9;if(p.bot)p.stun=1e9}}
  place(a,400,300);place(m,425,300);place(f,440,312);a.busy=0;a.hold=null;a.dash=null
  w.send(a,{op:'cast',i,x:to.x,y:to.y,manual:true})
  run(w,1.5,()=>{step();assert.ok(m.hp>=m.mhp*.5-1,'hero '+h+' hurts a friend')});assert.ok(!wrong,'hero '+h+' helps a foe')
 }
 if(heroes[h-1].job==='治疗')assert.ok(aid.size,heroes[h-1].name+' helps the one next to them')
 helped+=aid.size>0
}
assert.ok(helped>=5,'heroes who heal or shield a friend '+helped)
// Time: more left standing, then more health, then nobody.
{
 const late=(set,expect,why)=>{
  const [w,a]=world(4);op(w,a,'coach');const d=a.duel;run(w,3.2);set(d)
  run(w,LIMIT+.2,()=>{still(d);for(const p of d.sides.flat())p.input={}});assert.equal(d.last,expect,why);assert.equal(d.why,'时间到');return [w,d]
 }
 late(d=>{fell(d.sides[0][1]);for(const p of d.sides[1])p.hp=p.mhp*.2},1,'three stand against two')
 late(d=>{d.sides[1][0].hp*=.5},0,'more health left')
 const [w,d]=late(()=>{},-1,'even');assert.deepEqual(d.wins,[0,0]);run(w,REST+3.4);assert.equal(d.round,2);assert.equal(d.phase,'fight')
}
// Dropping out: the hero plays on by itself, and comes back to its player.
{
 const [w,a,b]=world(2,1);op(w,a,'queue');op(w,b,'queue');run(w,WAIT+3.6);const d=a.duel;w.disconnect(a)
 const at={x:a.x,y:a.y};run(w,4);assert.ok(live(a)&&dst(a,at)>20,'it fights on');assert.ok(w.snapshot(b).units.find(u=>u.id===a.id).away)
 w.resume(a);assert.ok(a.duel===d);const p={x:a.x,y:a.y};run(w,.5,()=>{a.attackAt=1e9});assert.ok(dst(a,p)<40&&!a.input.mx,'the player has it again')
 // Gone for a minute, or logged off: a bot of the same hero takes over with the same health.
 a.hp=Math.round(a.mhp*.4);const side=a.side,hp=a.hp;w.remove(a);run(w,.04)
 const q=d.sides[side].find(p=>p.hero===2&&p.bot);assert.ok(q&&q.hp<=hp+30&&q.scene===d.scene&&!d.sides[side].includes(a));assert.equal(d.sides[side].length,SIZE)
 // Leaving on purpose: home at once, a loss, the others play on.
 run(w,REST+3.5);op(w,b,'yield');assert.ok(!b.duel&&!b.dead);assert.equal(b.scene.z.id,1);assert.equal(result(b).win,false);assert.equal(b.stat.lv,LEVEL_CAP);assert.match(said(b),/机器人接替了你/)
 run(w,.1);assert.ok(!w.duels.list.size,'with nobody left the match ends')
}
// Against people only: leaving counts as a loss, and the others are still ranked.
{
 const [w,...all]=world(1,2,4,3,8,11);all.forEach(p=>op(w,p,'queue'));run(w,4);const [x]=all,d=x.duel;op(w,x,'yield')
 assert.deepEqual([x.data.counts.trio,x.data.counts.trioWin||0],[1,0]);assert.equal(d.sides.flat().filter(p=>p.bot).length,1);assert.ok(all.slice(1).every(p=>p.ranked))
}
// Bots alone finish a match in good time, never leave the ground, walk round the pillars.
{
 const w=new Game({rng:seedRng(8),trio:makeTrio}),a=w.join(createProfile(4));op(w,a,'coach',{hard:true});const d=a.duel;assert.ok(d.hard)
 run(w,3.1);still(d);const [q]=d.sides[1],[m]=d.sides[0];for(const p of d.sides.flat())if(p!==q)place(p,p.side?690:160,330)
 place(q,430,175);place(m,430,236);q.stat={...q.stat,reach:2.5};let near=99;run(w,3,()=>{for(const p of d.sides.flat())if(p!==q){p.stun=1e9;p.thinkAt=1e9};q.eye=m.id;q.eyeAt=1e9;near=Math.min(near,dst(q,m))});assert.ok(near<45,'round the pillar '+near)
 const w2=new Game({rng:seedRng(8),trio:makeTrio}),b=w2.join(createProfile(4));op(w2,b,'coach');const e=b.duel;let n=0
 while(e.phase!=='over'&&n++<400)run(w2,1,()=>{for(const p of e.sides.flat())assert.ok(p.scene.grid.open(p.x,p.y))})
 assert.ok(n<300&&Math.max(...e.wins)===2);assert.ok(e.sides[1].every(p=>p.sum.dealt>0));assert.ok(result(b)&&!b.data.counts.trio&&b.deeds.length===1,'practice counts for the daily goal only')
 // Straight on from the table.
 op(w2,b,'coach');assert.ok(b.duel&&b.duel!==e);assert.equal(b.duel.round,1);run(w2,1);assert.equal([...w2.duels.list].length,1)
}
// Without this part (a browser before the page is opened) nothing happens; 1v1 cannot be asked for in the middle of it.
{
 const w=new Game({rng:seedRng(8)}),a=w.join(createProfile(4));op(w,a,'coach');assert.ok(!a.duel);w.duels.join(makeTrio);op(w,a,'coach');assert.equal(!!a.duel,TRIO_OPEN)
}
console.log('Three against three PASS')
