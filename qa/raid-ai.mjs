/** Official AI raids use normal progression, but only for real participants. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {routes} from '../src/world.js'
import {seedRng,dungeonIds,dst} from '../src/core.js'
import {readProfile} from '../src/saves.js'
import {build} from '../src/ranks.js'
import {geared} from './runs.mjs'

function setup(n=1,online=true){
 const receipts=[]
 const w=new Game({online,marks:false,rng:seedRng(13),paid:(p,run,result)=>receipts.push({p,run,result})})
 const team=[1,4,2].slice(0,n).map(h=>w.join(geared(h,20,3))),[p,q]=team
 for(const other of team.slice(1)){
  w.partyOp(p,{act:'invite',id:other.id});w.partyOp(other,{act:'accept',party:p.party})
 }
 return {w,p,q,team,receipts}
}
function enter(region,n,ai,online=true){
 const state=setup(n,online),{w,p,q}=state,zone=routes[region][0]
 w.send(p,{op:'travel',zone,ai})
 if(q){
  assert.equal(w.snapshot(q).prep.ai,ai)
  assert(!p.scene.run)
  w.send(q,{op:'party',act:'ready'})
 }
 const s=p.scene,bots=s.players.filter(m=>m.bot)
 assert.equal(s.z.id,zone);assert(!s.run.training&&!s.run.solo)
 assert.equal(s.run.size,n+ai);assert.equal(s.run.ai,ai)
 assert.equal(bots.length,ai);assert(bots.every(b=>!w.people.has(b.id)&&b.stat.lv===20))
 assert.equal(new Set(s.players.map(m=>m.hero)).size,n+ai)
 return {...state,s,bots}
}
function tick(w,n){for(let i=0;i<n;i++)w.tick()}

for(const id of ['M1','M2']){
 const idx=dungeonIds.indexOf(id)
 for(const [n,ai,online] of [[1,1,true],[1,2,false],[2,1,true]]){
  const {w,p,q,team,s,bots,receipts}=enter(id,n,ai,online)
  const origin=s.z.id,run=s.run
  w.disconnect(q||p);tick(w,30);assert.equal(run.elapsed,0)
  w.resume(q||p);tick(w,5);assert(run.elapsed>0)
  w.travel(bots[0],8);assert.equal(bots[0].scene,s)
  // Bring the original roster to the last floor. Full routes run in qa/runs.mjs.
  const last=w.scene(routes[id].at(-1),run)
  for(const a of [...s.players]){s.leave(a);last.enter(a)}
  for(const e of last.mobs)last.kill(e,bots[0])
  last.drops.clear()
  last.summon(p)
  assert.equal(last.boss.mhp,id==='M1'?160875:206250)
  p.data.best[id]=64;p.data.best[id+'Solo']=93
  run.elapsed=150;for(const u of last.players)last.lend(u);last.kill(last.boss,bots[0]);last.victory()
  assert.equal(receipts.length,n)
  assert(team.every(u=>u.data.wins[idx]===1&&u.rewards.ai===ai&&u.rewards.entrants===n+ai))
  assert(bots.every(b=>!b.data.wins[idx]&&!b.rewards&&!b.data.best[id+'AI']))
  assert.equal(p.rewards.picks.length,2);assert.equal(p.data.picks.length,1)
  const loot=[...last.drops.values()]
  assert(loot.every(d=>d.team.every(i=>team.some(u=>u.id===i))))
  assert.equal(loot.filter(d=>d.item.material==='stone').length,n)
  assert.equal(loot.filter(d=>!d.item.material).length,2+n)
  const guaranteed=loot.find(d=>d.item===p.rewards.prize)
  assert(guaranteed.team.includes(p.id)&&guaranteed.team.every(i=>team.some(u=>u.id===i)),'never a bot\'s')
  for(const bot of bots){
   w.distribution.pickup(last,bot,guaranteed)
   for(const [key,r] of w.distribution.pending){w.distribution.vote(bot,key,'need');assert(!r.votes.has(bot.id))}
  }
  assert(last.drops.has(guaranteed.id))
  const best=readProfile(JSON.parse(JSON.stringify(p.data))).best
  assert.deepEqual([best[id],best[id+'Solo'],best[id+'AI']],[64,93,150])
  if(!q){
   w.send(p,{op:'retry'})
   assert.equal(p.scene.z.id,origin);assert.equal(p.scene.run.ai,ai)
   assert(!p.scene.run.solo&&!p.scene.run.training)
  }
 }
 const {boards}=build([], [{dungeon:idx,seconds:150,team:[{name:'甲',ai:2}]}])
 assert.equal(boards['ai'+idx].length,1)
 assert.equal(boards['d'+idx].length+boards['solo'+idx].length,0)
 console.log('PASS',id,'formal AI, solo and duo, disconnect, loot, pity, retry, best and boards')
}
{
 const {w,p,s,bots}=enter('M2',1,2),[a,b]=bots
 const last=w.scene(7,s.run)
 for(const u of [...s.players]){s.leave(u);last.enter(u)}
 for(const e of last.mobs)last.kill(e,p)
 const [x,y]=last.z.spawn
 Object.assign(p,{x,y:y-85});Object.assign(a,{x:x+66,y:y-85})
 Object.assign(b,{x:x-54,y:y-85})
 last.threats.push({x:a.x-2,y:a.y,r:18,shape:'circle',end:last.t+.2})
 last.botInput(a,1/30);assert(a.dash&&a.roll===1,'dodge a real telegraph')
 last.threats=[];a.dash=null
 last.down(p);tick(w,30)
 assert.equal(bots.filter(q=>q.hold?.rescue===p.id).length,1)
 tick(w,80);assert(!p.dead,'channelled rescue')
 last.summon(p)
 last.boss.round=0;Object.assign(a,{x:p.x+72,y:p.y})
 last.soak(last.boss)
 const h=last.boss.cast.refs[0];assert.equal(h.shape,'soak');assert.equal(h.follow,p.id)
 assert(dst(a,p)>32);tick(w,68);assert.match(last.advice,/分摊成功/)
 for(const u of last.players)last.down(u)
 tick(w,94);assert(last.players.every(u=>!u.dead)&&!last.bossActive)
 w.returnHome(p);tick(w,1);assert(!w.scenes.has(last))
 console.log('PASS dodge, rescue without duplicate channels, dragon breath, wipe and cleanup')
}
for(const [n,zone,ai] of [[1,24,3],[1,26,-1],[1,24,1.5],[1,24,'2'],[2,26,2],[3,24,1],[1,20,1]]){
 const {w,p}=setup(n)
 w.send(p,{op:'travel',zone,ai});assert(!p.scene.run&&!w.partyOf(p)?.prep)
}
{
 const {w,p}=setup(1,false)
 w.send(p,{op:'travel',zone:24,bots:2});assert(p.scene.run.solo&&p.scene.players.length===1)
 w.send(p,{op:'travel',zone:24,training:true,bots:4});assert(p.scene.run.training&&p.scene.players.length===5)
}
console.log('PASS no overfill, no implicit AI, original offline practice')
// Roster changes while an assisted rally is waiting must not produce a
// four-person party, silently remove the selected AI, or start on its own.
{
 const {w,p,q}=setup(2)
 w.travel(q,24,false,2,0,1)
 assert(!w.partyOf(p).prep)
 w.travel(p,24,false,2,0,1)
 const third=w.join(geared(2,20,3))
 w.partyOp(p,{act:'invite',id:third.id});w.partyOp(third,{act:'accept',party:p.party})
 for(const u of [q,third])w.partyOp(u,{act:'ready'})
 assert(!w.partyOf(p).prep&&!p.scene.run)
}
{
 const {w,p}=setup(2)
 w.travel(p,26,false,2,0,1)
 w.partyOf(p).prep.until=-1
 w.tick()
 assert(!p.scene.run&&!w.partyOf(p).prep)
}
{
 const w=new Game({online:true}),p=w.join(geared(4,19,3))
 w.send(p,{op:'travel',zone:24,ai:2});assert(!p.scene.run)
}
console.log('PASS leader, level, consent, roster change and timeout guards')
// The later raids need three heroes on the floor: helpers make up the
// difference, and never less than that.
for(const id of ['M3','M4','M5','M6']){
 const zone=routes[id][0],idx=dungeonIds.indexOf(id)
 const team=n=>{
  const w=new Game({online:true,marks:false,rng:seedRng(13),paid:()=>{}}),list=[1,10,9].slice(0,n).map(h=>w.join(geared(h,40,3)))
  for(const q of list){w.card(q,Date.now()+9e9);if(q!==list[0]){w.partyOp(list[0],{act:'invite',id:q.id});w.partyOp(q,{act:'accept',party:list[0].party})}}
  return {w,list,p:list[0]}
 }
 for(const [n,ai,ok] of [[1,2,1],[1,1,0],[1,0,0],[1,3,0],[2,1,1],[2,2,0],[2,0,0],[3,1,0]]){
  const {w,p,list}=team(n)
  w.send(p,{op:'travel',zone,ai,...n<2?{training:'solo'}:{}})
  for(const q of list.slice(1))w.send(q,{op:'party',act:'ready'})
  assert.equal(!!p.scene.run,!!ok,[id,n,ai].join())
  if(!ok)continue
  const s=p.scene,bots=s.players.filter(q=>q.bot)
  assert.equal(s.players.length,3);assert.equal(bots.length,ai);assert(!s.run.training&&!s.run.solo)
  const last=w.scene(routes[id].at(-1),s.run)
  for(const a of [...s.players]){s.leave(a);last.enter(a)}
  for(const e of last.mobs)last.kill(e,bots[0])
  last.summon(p);s.run.elapsed=150;for(const u of last.players)last.lend(u);last.kill(last.boss,bots[0]);last.victory()
  assert(list.every(u=>u.data.wins[idx]===1&&u.rewards.ai===ai&&u.rewards.entrants===3))
  const best=readProfile(JSON.parse(JSON.stringify(p.data))).best
  assert.equal(best[id+'AI'],150);assert.equal(best[id],undefined)
 }
 // Leaving a half-human team ends nothing for the one who stays.
 const {w,p,list:[,q]}=team(2)
 w.send(p,{op:'travel',zone,ai:1});w.send(q,{op:'party',act:'ready'})
 const s=p.scene;w.returnHome(q);tick(w,30);assert.equal(p.scene,s);assert(s.run.elapsed>0)
 w.returnHome(p);tick(w,1);assert(!w.scenes.has(s))
 const {boards}=build([],[{dungeon:idx,seconds:150,team:[{name:'甲',ai:2}]}])
 assert.equal(boards['ai'+idx].length,1);assert.equal(boards['d'+idx].length,0);assert.equal(boards['solo'+idx],undefined)
}
console.log('PASS later raids fill to three, pay, rank apart')
