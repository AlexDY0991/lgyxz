/** Two things that must stay fair. A trade is never saved with only one of its
 * sides, even when somebody leaves the moment it is done. And a dungeon pays
 * those who had a part in it, not whoever stood by.
 *   node qa/fair.mjs */
import {strict as assert} from 'node:assert'
import {setTimeout as pause} from 'node:timers/promises'
import {Records} from '../src/records.js'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {addItem,touch} from '../src/loot.js'
import {Game} from '../src/game.js'
import {seedRng,dungeonIds} from '../src/core.js'
import {routes} from '../src/world.js'
import {geared} from './runs.mjs'

{// ---- The trade --------------------------------------------------------
 const books=[],commit=Records.prototype.commit
 Records.prototype.commit=function(list){books.push(list.map(e=>e.profile.name));return commit.call(this,list)}
 const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'}),w=host.world,log=console.log
 try{
  for(const way of ['断线','退出','掉线重连']){
   const [g1,g2]=await Promise.all(['卖家','买家'].map((n,i)=>new Guest(host.url,12,n+way).join()))
   const a=w.people.get(g1.id),b=w.people.get(g2.id)
   if(b.scene!==a.scene){b.scene.leave(b);a.scene.enter(b)}
   const t=addItem(a.data,4,0);t.lock=false;a.data.bless=3;b.data.bless=0;touch(a.data);b.data.gold=1000;touch(b.data)
   await pause(450)
   console.log=()=>{} // the ledger line of every trade
   const go=(p,c)=>w.tradeOp(p,c)
   go(b,{act:'ask',id:a.id});go(a,{act:'accept',id:b.id})
   assert(a.trade&&a.trade===b.trade,'trading')
   go(a,{act:'put',uid:t.uid});go(b,{act:'gold',amount:1000});go(a,{act:'mat',k:'bless',n:2})
   assert.equal(w.trades.get(a.trade).offer[a.id].mats.bless,2,'the stones are on the table')
   go(a,{act:'lock'});go(b,{act:'lock'});go(a,{act:'confirm'});go(b,{act:'confirm'})
   console.log=log
   assert.equal(a.data.gold>=1000,true,'paid');assert(b.data.bag.some(v=>v.rank===4),'handed over');assert.deepEqual([a.data.bless,b.data.bless],[1,2],'stones handed over')
   books.length=0
   if(way==='退出')w.people.get(g2.id)&&g2.send({op:'leave'});else g2.ws.terminate()
   await until(()=>books.some(l=>l.includes(b.data.name)),'saved '+way)
   assert(books.find(l=>l.includes(b.data.name)).includes(a.data.name),way+'：另一方没有一起存')
   g1.ws.terminate();await pause(60)
  }
 }finally{console.log=log;Records.prototype.commit=commit;await host.close()}
 console.log('PASS 交易后一方马上断线或退出，两边在同一次里存好')
}

{// ---- The share --------------------------------------------------------
 const tick=(w,n)=>{for(let i=0;i<n;i++)w.tick()}
 const last=routes.M1.at(-1),idx=dungeonIds.indexOf('M1')
 const run=part=>{
  const w=new Game({online:true,marks:false,rng:seedRng(5)})
  const team=[1,12,8].map(h=>w.join(geared(h,20,2))),[p,q,idle]=team
  for(const v of team.slice(1)){w.partyOp(p,{act:'invite',id:v.id});w.partyOp(v,{act:'accept',party:p.party})}
  w.travel(p,routes.M1[0]);for(const v of team.slice(1))w.partyOp(v,{act:'ready'})
  const s=p.scene;assert.equal(s.z.region,'M1')
  for(const v of team){v.x=p.x;v.y=p.y}
  // Ordinary foes: a share for whoever is near and at work.
  s.rng=()=>0;const got=()=>[...s.drops.values()]
  s.lend(q)
  if(part==='heal'){q.hp=q.mhp/2;s.heal(idle,q,50)}
  if(part==='guard')s.guard(idle,q,50,4)
  if(part==='self'){idle.hp=idle.mhp/2;s.heal(idle,idle,50)}
  const e=s.mobs.find(m=>!m.chief&&!m.elite);e.x=p.x;e.y=p.y;s.kill(e,p)
  const share=got().some(d=>d.team.includes(idle.id))
  const end=w.scene(last,s.run);for(const v of [...s.players]){s.leave(v);end.enter(v)}
  for(const m of end.mobs)end.kill(m,p)
  end.drops.clear();w.time+=60
  end.summon(p);end.lend(q)
  if(part==='heal'){q.hp=q.mhp/2;end.heal(idle,q,50)}
  if(part==='guard'){q.ward=null;end.guard(idle,q,50,4)}
  if(part==='self'){idle.hp=idle.mhp/2;end.heal(idle,idle,50)}
  if(part==='way')s.run.work={...s.run.work,[idle.id]:Math.ceil(s.run.fell/3)} // fell early in the last fight, did their bit before
  const gold=idle.data.gold;end.kill(end.boss,p);tick(w,2)
  return {share,wins:idle.data.wins[idx],gold:idle.data.gold-gold,idle:idle.rewards?.idle,rolls:[...end.drops.values()].some(d=>d.team.includes(idle.id)),mates:[p,q].map(v=>v.data.wins[idx])}
 }
 for(const part of ['none','self']){
  const r=run(part);assert.deepEqual(r,{share:false,wins:0,gold:0,idle:true,rolls:false,mates:[1,1]},part)
 }
 for(const part of ['heal','guard','way']){
  const r=run(part);assert.equal(r.wins,1,part);assert(r.gold>0&&!r.idle&&r.rolls,part);if(part!=='way')assert(r.share,part);assert.deepEqual(r.mates,[1,1])
 }
 console.log('PASS 站着不动没有掉落和通关奖励；治疗、加盾、之前出过力的照常有，其他队友不受影响')
}
process.exit(0)
