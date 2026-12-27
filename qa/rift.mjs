import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {startHost} from '../server.mjs'
import {Records,digest} from '../src/records.js'
import {Guest,until} from './rooms.mjs'
import {createSecret,readProfile} from '../src/saves.js'
import assert from 'node:assert/strict'
import {Game,frameDt} from '../src/game.js'
import {heroes,playable,seedRng,step} from '../src/core.js'
import {active} from '../src/loot.js'
import {live} from '../src/combat.js'
import {RIFT,ROOMS,riftPay} from '../src/vigil.js'
import {geared} from './runs.mjs'
const start=(n=1,lv=20,h=1)=>{
 const w=new Game({online:true,rng:seedRng(81)})
 const team=[h,4,9,3].slice(0,n).map(hero=>w.join(geared(hero,lv,4,10))),p=team[0]
 const send=(q,op,more)=>w.send(q,{op,...more})
 const tick=(frames=1)=>{while(frames-->0){w.tick();w.flush()}}
 if(n>1){
  send(p,'party',{act:'create'})
  for(const q of team.slice(1)){
   send(p,'party',{act:'invite',id:q.id});send(q,'party',{act:'accept',party:p.party})
  }
 }
 send(p,'travel',{zone:RIFT,echo:5})
 for(const q of team.slice(1))send(q,'party',{act:'ready'})
 if(n>3||lv<20){assert.notEqual(p.scene.z.id,RIFT);return}
 tick()
 const g=p.scene
 assert.equal(g.z.id,RIFT);assert.equal(g.players.length,n);assert(!g.echo)
 assert.deepEqual(w.snapshot(p).trial.offer,['steady','surge','shelter'])
 return {w,team,p,g,tick,send}
}
start(1,19);start(4)
for(const hero of playable){
 const {p,g,send,tick}=start(1,20,hero)
 const old=structuredClone(p.data.books)
 send(p,'boon',{i:'1'});send(p,'boon',{i:'map'});assert(p.offer)
 send(p,'boon',{i:1});send(p,'boon',{i:2})
 assert.equal(p.book[1],heroes[hero-1].mastery.id)
 assert.equal(p.book[2],'T01');assert(!p.boons.shelter)
 send(p,'gear',{action:{op:'book',ids:active(p.data)}});assert(p.loan)
 assert.deepEqual(readProfile(structuredClone(p.data)).books,old)
 tick(10);send(p,'return');assert(!p.loan&&!p.boons&&!p.stat.bless)
 assert.deepEqual(p.book,active(p.data));assert.deepEqual(p.data.books,old)
}
for(const i of [1,2]){
 const {p,g,send,tick}=start()
 send(p,'boon',{i});tick(Math.ceil(3.3/frameDt))
 const v=g.mobs[0];Object.assign(p,step(v,1,26))
 const cast=i=>send(p,'cast',{i,x:v.x,y:v.y,manual:true})
 cast(1);tick(16)
 assert(p.state.rewindUntil>g.t)
 const shield=p.shield,hp=v.hp
 cast(2)
 assert.equal(p.cool[p.book[1]],g.t);assert.equal(p.cool.T01,g.t+30)
 if(i===2)assert(p.shield>shield)
 else assert(v.hp<hp)
 const gold=p.data.gold
 p.shield=0;p.hp=1;p.invuln=0;g.hurt(p,null,99999,{must:true})
 assert(g.clear);assert(!p.loan&&!p.boons&&!p.stat.bless)
 assert.equal(p.data.gold,gold)
}
{
 const {p,tick}=start()
 tick(Math.ceil(29/frameDt))
 assert(p.boons.steady&&!p.loan&&!p.offer)
}
// Stacked marks hit each player at most once and always use the entry size.
for(const n of [1,2,3]){
 const {w,team,p,g,tick,send}=start(n),s=g.trial
 const before=team.map(q=>[q.data.gold,q.data.dust,q.data.forgeStone])
 team.forEach(q=>send(q,'boon',{i:0}))
 tick(Math.ceil(3.3/frameDt))
 const strike=()=>{
  for(const q of team)Object.assign(q,{x:440,y:370,invuln:0})
  s.nextPulse=g.t;tick()
  assert.equal(s.pulse.marks.length,n)
  s.pulse.end=g.t;tick()
 }
 strike();assert.equal(s.cracks,n)
 w.disconnect(p);w.resume(p)
 assert.equal(w.snapshot(p).trial.limit,n*2+1)
 strike();assert.equal(s.cracks,n*2);assert(!g.clear)
 strike();assert(g.clear);assert.equal(s.why,'时裂达到上限')
 assert.deepEqual(team.map(q=>[q.data.gold,q.data.dust,q.data.forgeStone]),before)
 if(n===1){send(p,'retry');tick();assert.equal(p.scene.trial.cracks,0)}
}
{
 const {p,g,tick,send}=start(),s=g.trial
 send(p,'boon',{i:0});tick(Math.ceil(3.3/frameDt))
 s.n=11
 for(const offset of [0,55,140]){
  Object.assign(p,{x:440,y:370,invuln:g.t+1})
  s.nextPulse=g.t;tick();s.pulse.end=g.t;tick()
  assert(s.pulse.ring)
  p.invuln=0;p.x=440+offset;s.pulse.end=g.t;tick()
  assert.equal(s.cracks,offset===0?0:1)
 }
}
{
 const {team,g,send,tick}=start(3),s=g.trial
 team.forEach(q=>send(q,'boon',{i:0}))
 tick(Math.ceil(3.3/frameDt))
 s.n=11;s.nextPulse=g.t
 team.forEach((q,i)=>Object.assign(q,{x:[300,365,540][i],y:370,invuln:g.t+1}))
 tick();assert.equal(s.pulse.marks.length,3)
 s.pulse.end=g.t;tick()
 assert(s.pulse.ring);assert.equal(s.pulse.marks.length,2)
 const [a,b]=s.pulse.marks
 assert(Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.inner)
}
console.log('PASS Rift stacked hits, shared thresholds, reconnect, no failure pay, reset, dodge and ring boundaries')
for(const n of [1,2,3]){
 const {w,team,p,g,tick,send}=start(n)
 const purse=q=>[q.data.gold,q.data.dust,q.data.forgeStone,q.data.xp]
 const expected=team.map(q=>{const [a,b,c,x]=purse(q);return [a+riftPay.gold,b+riftPay.dust,c+riftPay.forge,x]})
 const kinds=new Set()
 for(let floor=1;floor<=ROOMS;floor++){
  assert.equal(g.trial.phase,'pick')
  team.forEach((q,i)=>send(q,'boon',{i:floor===1?(i+1)%3:0}))
  if(floor===1){w.disconnect(p);w.resume(p);assert.equal(w.snapshot(p).me.book[2],'T01')}
  tick(Math.ceil(3.3/frameDt))
  assert.equal(g.trial.phase,'fight');assert.equal(g.trial.n,floor)
  if(floor===1){
   g.trial.nextPulse=g.t;tick()
   for(const q of team)q.invuln=0
   g.trial.pulse.end=g.t;tick()
  }
  assert.equal(g.trial.cracks,n)
  if(floor%5===0){assert.equal(g.trial.kind,'boss');assert.equal(kinds.size,4);kinds.clear()}
  else kinds.add(g.trial.kind)
  for(let t=0;t<55/frameDt&&g.trial.phase==='fight';t++){
   // Exercise all 15 settlements independently of the movement pilot in runs.mjs.
   for(const q of team)q.invuln=g.t+1
   for(const v of [...g.mobs])if(live(v))g.kill(v,p)
   tick()
  }
 }
 assert(g.clear);tick(50)
 for(const q of team){
  assert.equal(w.snapshot(q).trial.over.n,ROOMS)
  assert(!q.loan&&!q.offer&&!q.stat.bless&&!q.boons)
  assert.deepEqual(q.book,active(q.data));assert(!q.data.tower&&!q.data.vigil)
 }
 assert.deepEqual(team.map(purse),expected)
 if(n===1){
  send(p,'retry');tick();assert.notEqual(p.scene,g);assert.equal(p.scene.z.id,RIFT);assert(p.offer)
 }
 for(const q of team)send(q,'return')
 assert.deepEqual(team.map(purse),expected)
 assert(team.every(q=>!q.scene.z.dungeon))
}
console.log('PASS Rift level gate, 1–3 players, cap, all signatures, both Rewinds, timeout, resume, failure, 15 floors, payout, retry and exit')

// Independent choices cross a real socket, while borrowed skills stay off disk.
const dir=mkdtempSync(join(tmpdir(),'longge-rift-')),file=join(dir,'world.sqlite')
let host
try{
 const keys=[1,4,9].map(()=>createSecret()),db=new Records(file)
 for(const [i,h] of [1,4,9].entries())assert(db.create(digest(keys[i]),0,geared(h,20,2,4)))
 db.close()
 const launch=()=>startHost({file,host:'127.0.0.1',port:0})
 host=await launch()
 const team=await Promise.all(keys.map(k=>new Guest(host.url,1,'',k).join()))
 const [leader,second,last]=team
 leader.party('create')
 await until(()=>leader.frame.me.party,'create')
 for(const q of [second,last]){
  leader.party('invite',{name:q.profile.name})
  await until(()=>q.frame.invites?.length,'invite')
  q.party('accept',{party:q.frame.invites[0].party})
  await until(()=>q.frame.me.party===leader.frame.me.party,'joined')
 }
 leader.send({op:'travel',zone:RIFT})
 await until(()=>team.every(q=>q.frame.prep?.id===RIFT),'call')
 for(const q of [second,last])q.party('ready')
 await until(()=>team.every(q=>q.frame.zone===RIFT&&q.frame.trial?.offer?.length===3),'entered')
 team.forEach((q,i)=>q.send({op:'boon',i}))
 await until(()=>second.frame.trial.have.surge&&last.frame.trial.have.shelter&&leader.frame.trial.have.steady,'choices')
 const book=active(last.profile),id=last.id
 assert(!leader.frame.me.book.includes('T01'));assert(!book.includes('T01'))
 last.cut()
 await until(()=>leader.frame.peers.find(a=>a.id===id)?.away,'away')
 await last.resume()
 assert.equal(last.id,id);assert.equal(last.frame.scene,leader.frame.scene)
 assert.equal(last.frame.me.book[2],'T01');assert.deepEqual(active(last.profile),book)
 await host.close();host=await launch()
 const back=await new Guest(host.url,9,'',keys[2]).join()
 assert.notEqual(back.frame.zone,RIFT);assert.deepEqual(back.frame.me.book,book)
 console.log('PASS Rift WebSocket trio, separate skills, reconnect and SQLite restart')
}finally{await host?.close();rmSync(dir,{recursive:true,force:true})}
