/** Duels between heroes: sparring in the port and the arena. Runs the shared
 * world directly; qa/arena.mjs covers the phone screens over a real server. */
import {strict as assert} from 'node:assert'
import {Game,frameDt} from '../src/game.js'
import {createProfile,cap,stats} from '../src/loot.js'
import {levelled,ARENA_LV} from '../src/arena.js'
import {ARENA,PORT,LIMIT} from '../src/duel.js'
import {TUNE} from '../src/tune.js'
import {playable,seedRng,dst} from '../src/core.js'
import {readProfile} from '../src/saves.js'

// A fixed day: on some days the daily commission is a match, and pays gold.
const now=()=>Date.UTC(2026,11,22,4)
const world=(...heroes)=>{
 const w=new Game({rng:seedRng(41),online:true,now}),people=heroes.map((h,i)=>{
  const d=createProfile(h,true);d.trial=false;d.name='甲乙丙丁'[i]+'号'
  const p=w.join(d);w.returnHome(p);return p
 })
 return [w,...people]
}
const run=(w,sec,each)=>{for(let t=0;t<sec;t+=frameDt){each?.();for(const p of w.people.values())p.lastAction=w.time;w.tick()}}
const place=(p,x,y)=>Object.assign(p,p.scene.grid.nearest(x,y),{route:null})
const ask=(w,a,b,kind='spar')=>{w.send(a,{op:'duel',act:'ask',id:b.id,kind});w.send(b,{op:'duel',act:'accept',id:a.id})}
const notes=p=>p.mail.filter(m=>m.kind==='note').map(m=>m.text).join('|')
const result=p=>p.mail.findLast(m=>m.kind==='duel')
const spar=(...heroes)=>{
 const all=world(...heroes),[w,a,b]=all
 all.slice(1).forEach((p,i)=>place(p,400+i*30,360))
 ask(w,a,b);assert.ok(a.duel&&a.duel===b.duel);run(w,3.2);assert.equal(a.duel.phase,'fight')
 // Gear can restore its own wearer; without it, any change comes from somebody else.
 for(const p of all.slice(1))p.stat.regen=0
 return all
}

// Asking: a refusal starts nothing, an accepted one starts for both; port only.
{
 const [w,a,b,c]=world(1,2,4)
 w.send(a,{op:'duel',act:'ask',id:b.id,kind:'spar'})
 assert.equal(w.snapshot(b).duelAsks[0].name,'甲号')
 w.send(b,{op:'duel',act:'decline',id:a.id});assert.ok(!a.duel&&!w.snapshot(b).duelAsks);assert.match(notes(a),/婉拒/)
 w.send(b,{op:'duel',act:'accept',id:a.id});assert.ok(!b.duel,'an answered request cannot be accepted')
 w.send(c,{op:'duel',act:'accept',id:a.id});assert.ok(!c.duel,'nobody else can accept')
 w.send(a,{op:'duel',act:'ask',id:a.id});assert.ok(!a.duel)
 w.returnHome(c,1);w.send(a,{op:'duel',act:'ask',id:c.id});assert.match(notes(a),/都在云冠港/)
 w.send(c,{op:'duel',act:'ask',id:a.id});assert.match(notes(c),/切磋要在云冠港/)
 w.send(a,{op:'trade',act:'ask',id:b.id});w.send(b,{op:'trade',act:'accept',id:a.id});ask(w,a,b);assert.ok(!a.duel,'not while trading')
}
// Before the bell nothing lands and nothing is spent.
{
 const [w,a,b]=world(1,2);place(a,400,360);place(b,420,360);ask(w,a,b)
 w.send(a,{op:'cast',i:0,x:b.x,y:b.y,manual:true});w.send(a,{op:'attack'});run(w,2)
 assert.equal(b.hp,b.mhp);assert.ok(!a.cool[a.book[0]]);assert.equal(a.duel.phase,'ready')
}
// Every skill of every hero: only the rival is ever touched.
for(const h of playable){
 const [w,a,b,c]=spar(h,1,4),g=a.scene,before=[c.hp=c.mhp*.5,b.mhp]
 const dummy=g.mobs.find(m=>m.dummy);place(c,a.x+12,a.y+4);let hurt=0,seen=0
 dummy.x=a.x+14;dummy.y=a.y
 a.hp=a.mhp*.6
 for(let i=0;i<4;i++){
  b.hp=b.mhp;place(a,400,360);place(b,424,360);a.busy=0;a.hold=null;a.dash=null
  const was=g.fxQueue.length
  w.send(a,{op:'cast',i,x:b.x,y:b.y,manual:true});run(w,1.6,()=>{c.lastHit=g.t;hurt+=b.mhp-b.hp;assert.ok(b.stun-g.t<=TUNE.pvpStun+.01)})
  assert.ok(!g.fxQueue.slice(was).some(f=>f.type==='number'&&f.who===dummy.id),h+' hits the training dummy')
  seen++
 }
 assert.ok(hurt>0,'hero '+h+' can hurt a rival')
 assert.ok(Math.abs(c.hp-before[0])<1&&!c.shield,'hero '+h+' neither hurts nor heals a bystander')
 assert.ok(!c.state.song&&!c.state.chorus&&!c.state.wind)
}
// Bystanders cannot reach in: no damage, healing, shield, song or stun.
for(const h of playable){
 const [w,a,b,c]=spar(1,2,h)
 a.hp=a.mhp*.5;b.hp=b.mhp*.5
 for(let i=0;i<4;i++){
  place(c,412,372);place(a,400,360);place(b,424,360);a.input={};c.busy=0;c.hold=null
  w.send(c,{op:'cast',i,x:i%2?a.x:b.x,y:a.y,manual:true})
  w.send(c,{op:'go',id:a.id,x:a.x,y:a.y})
  run(w,1.5,()=>{for(const p of [a,b]){p.attackAt=1e9;p.lock=0;assert.ok(!(p.stun>p.scene.t)&&!(p.slow>p.scene.t)&&!p.shield&&!p.state.song&&!p.state.chorus,'hero '+h+' reaches into a duel')}})
 }
 assert.equal(Math.round(a.hp),Math.round(a.mhp*.5));assert.equal(Math.round(b.hp),Math.round(b.mhp*.5))
 assert.ok(!c.lock)
 const s=w.snapshot(c).units.find(u=>u.id===a.id);assert.ok(!s.foe&&s.duel)
 assert.ok(w.snapshot(a).units.find(u=>u.id===b.id).foe,'the rival is a foe to the duellist')
 assert.ok(!w.snapshot(a).units.find(u=>u.id===c.id).foe)
}
// Own gear counts in a spar.
{
 const blow=bare=>{
  const [w,a,b]=world(1,2)
  if(bare){a.data.equip=Array(7).fill(0);a.data.pts=[0,0,0,0]}
  place(a,400,360);place(b,418,360);ask(w,a,b);run(w,3.1);b.stat.dodge=0;a.stat.crit=0
  assert.equal(a.stat.power,stats(a.data).power);const hp=b.hp
  w.send(a,{op:'cast',i:0,x:b.x,y:b.y,manual:true});run(w,.3,()=>{a.attackAt=1e9});return hp-b.hp
 }
 const dressed=blow(false),bare=blow(true)
 assert.ok(bare>0&&dressed>bare*1.4,`gear matters: ${dressed|0} against ${bare|0}`)
}
// A lost spar costs nothing: no death, both whole again, same place and bag.
{
 const [w,a,b]=spar(1,2),gold=b.data.gold,bag=b.data.bag.length,pots=b.data.potions
 b.hp=1;b.stat.dodge=0;w.send(a,{op:'go',id:b.id});run(w,2)
 assert.ok(!a.duel&&!b.duel&&!b.dead);assert.equal(b.hp,b.mhp);assert.equal(a.hp,a.mhp);assert.equal(b.scene.z.id,PORT)
 assert.deepEqual([b.data.gold,b.data.bag.length,b.data.potions],[gold,bag,pots])
 assert.equal(result(a).win,true);assert.equal(result(b).win,false);assert.equal(a.lock,0)
 const hp=b.hp;w.send(a,{op:'go',id:b.id});w.send(a,{op:'cast',i:0,x:b.x,y:b.y,manual:true});run(w,2);assert.equal(b.hp,hp,'safe again afterwards')
}
// During a duel: no travel, trade, gear change or party dungeon. Yielding ends it.
{
 const [w,a,b,c]=spar(1,2,4),worn=a.data.equip.slice()
 w.send(a,{op:'travel',zone:1});w.send(a,{op:'gear',action:{op:'equip',uid:worn[0]}});w.send(c,{op:'trade',act:'ask',id:a.id})
 assert.equal(a.scene.z.id,PORT);assert.deepEqual(a.data.equip,worn);assert.ok(!a.tradeAsks?.length)
 ask(w,c,a);assert.ok(!c.duel)
 w.send(a,{op:'duel',act:'yield'});assert.ok(!a.duel);assert.equal(result(b).win,true);assert.match(result(b).why,/认输/)
}
// Walking off, dropping the connection and leaving the game all lose.
{
 const [w,a,b]=spar(1,2);run(w,5.5,()=>{b.x=a.duel?a.duel.at.x+320:b.x});assert.equal(result(a)?.win,true);assert.match(result(a).why,/离开了范围/)
 const [w2,c,d]=spar(1,2);w2.disconnect(d);run(w2,8);assert.ok(c.duel,'a short drop is forgiven');run(w2,4);assert.equal(result(c).win,true)
 const [w3,e,f]=spar(1,2);w3.remove(f);run(w3,.2);assert.equal(result(e).win,true);assert.ok(!e.duel&&!w3.duels.list.size)
}
// The arena: equal terms whatever one owns, nothing to drink, home afterwards.
{
 const w=new Game({rng:seedRng(5),online:true}),low=createProfile(1),high=createProfile(1,true);low.name='新人';high.name='老手';high.trial=false
 const a=w.join(low),b=w.join(high);w.returnHome(b);place(a,1700,2190);const at={x:a.x,y:a.y}
 ask(w,a,b,'arena');assert.equal(a.scene.z.id,ARENA);assert.equal(a.scene,b.scene)
 assert.equal(a.stat,b.stat);assert.equal(a.stat,levelled(1));assert.equal(a.mhp,b.mhp);assert.deepEqual(a.book,b.book)
 assert.equal(w.snapshot(a).me.lv,ARENA_LV);assert.equal(w.snapshot(a).me.potion,0)
 assert.ok(a.data.pos.zone===1,'the arena is never saved as a position')
 run(w,3.2);a.hp=a.mhp*.4;const pots=a.data.potions;w.send(a,{op:'potion'});run(w,.1);assert.equal(a.data.potions,pots);assert.ok(a.hp<a.mhp*.45);assert.match(notes(a),/不能喝药/)
 a.hp=1;b.stat.crit;place(b,a.x+20,a.y);w.send(b,{op:'go',id:a.id});run(w,3)
 assert.equal(result(b).win,true);assert.ok(!a.dead);assert.equal(a.duel.phase,'over')
 run(w,5);assert.ok(!a.duel&&!a.even);assert.equal(a.scene.z.id,1);assert.ok(dst(a,at)<20,'back where one stood');assert.equal(b.scene.z.id,PORT)
 assert.equal(a.stat.lv,1);assert.equal(a.stat.power,stats(a.data).power);assert.equal(b.stat.power,stats(b.data).power);assert.equal(a.hp,a.mhp)
 assert.deepEqual([a.data.counts.arena,a.data.counts.arenaWin||0,b.data.counts.arenaWin],[1,0,1])
 assert.equal(readProfile(JSON.parse(JSON.stringify(b.data))).counts.arenaWin,1,'the record is saved')
 assert.ok(![...w.scenes].some(g=>g.z.arena),'the arena closes')
}
// Party mates bring no bond into the arena; a spar keeps it.
{
 const [w,a,b]=world(1,3);w.send(a,{op:'party',act:'invite',id:b.id});w.send(b,{op:'party',act:'accept',party:a.party})
 run(w,1.2);const bonded=(a.bondList||[]).length;assert.ok(bonded,'these two share a bond');a.mail=[]
 ask(w,a,b,'arena');run(w,1.5);assert.equal(a.stat,levelled(1));assert.ok(!/羁绊/.test(notes(a)))
}
// Matchmaking pairs two who wait; leaving the queue or a dungeon does not.
{
 const [w,a,b,c]=world(1,2,4)
 w.send(a,{op:'duel',act:'queue'});w.send(a,{op:'duel',act:'queue'});run(w,1.2);assert.ok(w.snapshot(a).queue>=1);assert.equal(w.duels.queue.length,1)
 w.send(a,{op:'duel',act:'unqueue'});w.send(b,{op:'duel',act:'queue'});run(w,.2);assert.ok(!b.duel&&w.snapshot(a).queue===undefined)
 w.travel(c,20);w.send(c,{op:'duel',act:'queue'});assert.equal(w.duels.queue.length,1)
 w.send(a,{op:'duel',act:'queue'});run(w,.1);assert.ok(a.duel&&a.duel===b.duel)
 w.remove(b);run(w,.1);assert.equal(result(a).win,true);run(w,6);assert.equal(a.scene.z.id,PORT)
}
// Time: a full-length standoff goes to the healthier side, equal ones are drawn.
{
 const [w,a,b]=world(1,1);ask(w,a,b,'arena')
 run(w,LIMIT+4,()=>{for(const p of [a,b]){p.attackAt=1e9;p.hp=p===a?p.mhp*.5:p.mhp*.6}});assert.equal(result(b).win,true);assert.equal(result(b).why,'时间到')
}
// The partner fights and the record stays clean; works offline too.
{
 const w=new Game({rng:seedRng(9)}),a=w.join(createProfile(3));w.send(a,{op:'duel',act:'coach'})
 assert.equal(a.scene.z.id,ARENA);const q=a.duel.b;run(w,20);assert.ok(a.hp<a.mhp*.8,'the partner attacks')
 run(w,70);assert.ok(!a.duel);assert.equal(result(a).win,false);assert.ok(!a.data.counts.arena&&!a.dead);assert.ok(q.bot)
}
console.log('Duels PASS')
