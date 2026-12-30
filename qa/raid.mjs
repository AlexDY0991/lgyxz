import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {routes} from '../src/world.js'
import {seedRng,dungeonIds} from '../src/core.js'
import {readProfile} from '../src/saves.js'
import {build} from '../src/ranks.js'
import {geared} from './runs.mjs'

const tick=(w,n)=>{for(let i=0;i<n;i++)w.tick()}
function enter(id,n){
 const w=new Game({online:true,marks:false,rng:seedRng(17)})
 const team=[1,2,4,3,7].slice(0,n).map(h=>w.join(geared(h,20,2))),p=team[0]
 for(const q of team.slice(1)){
  w.partyOp(p,{act:'invite',id:q.id});w.partyOp(q,{act:'accept',party:p.party})
 }
 w.travel(p,routes[id][0])
 for(const q of team.slice(1))w.partyOp(q,{act:'ready'})
 assert.equal(p.scene.z.region,id)
 assert.deepEqual(p.scene.players,team)
 assert.equal(w.snapshot(p).locked,false)
 return {w,p,team}
}
const steps={11:['soundW','soundE','seat'],13:['gear','tuneL','tuneR'],12:['sunW','sunE'],14:['altarW','disc','altarN','altarE']}
for(const [id,hp,tough] of [['M1',[160875,209138,257400],135],['M2',[206250,268125,330000],155]]){
 const idx=dungeonIds.indexOf(id)
 let base
 for(const n of [3,1,2,4,5]){
  const {w,p,team}=enter(id,n),floor=p.scene
  const stats=floor.mobs.map(e=>[e.mhp,e.tough])
  assert(floor.mobs.some(e=>e.chief))
  if(n===3)base=stats
  if(n<=3)assert.deepEqual(stats,base)
  else assert(stats.every(([v],i)=>v>base[i][0]))
  if(n===1){
   w.disconnect(p);tick(w,30);assert.equal(floor.run.elapsed,0)
   w.resume(p);floor.down(p);tick(w,95);assert(!p.dead&&floor.run.elapsed>3)
  }
  if(n===5)w.returnHome(team.at(-1))
  for(const zone of routes[id].slice(0,-1)){
   const s=p.scene
   assert.equal(s.z.id,zone)
   for(const e of s.mobs.slice().sort((a,b)=>!!b.chief-!!a.chief))s.kill(e,p)
   tick(w,155)
   for(const k of steps[zone]||[]){
    const b=s.point(k)
    const user=k==='altarE'&&n>=4?team[1]:p
    user.x=b.x;user.y=b.y;s.mechanism(user,b);tick(w,75)
    if(k==='altarN')assert.equal(!!s.flags.altarN,n<4)
   }
   assert(s.ready(),zone+' ready');w.advance(s)
  }
  const s=p.scene
  for(const e of s.mobs)s.kill(e,p)
  s.summon(p)
  const extra=Math.max(0,n-3)
  assert.equal(s.boss.mhp,hp[extra]);assert.equal(s.boss.tough,tough+35*extra)
  if(n===2)w.returnHome(team[1])
  if(n===1||n===2){
   tick(w,95);assert(!s.bossActive||n===1)
   if(!s.bossActive)s.summon(p)
   assert.equal(s.boss.tough,tough)
  }
  const wins=p.data.wins[idx]
  s.kill(s.boss,p);s.victory()
  assert.equal(p.data.wins[idx],wins+1);assert.equal(p.rewards.picks.length,2);assert.equal(p.data.picks.at(-1).place,id);assert(p.data.runs[1]>=1)
  assert.equal(!!p.rewards.solo,n===1);assert.equal(p.rewards.entrants,n)
  assert.equal(readProfile(JSON.parse(JSON.stringify(p.data))).best[id+(n===1?'Solo':'')],p.rewards.seconds)
  if(n===1){w.send(p,{op:'retry'});assert.notEqual(p.scene.run,s.run);assert(p.scene.run.solo)}
 }
 const {boards}=build([], [true,false].map(solo=>({dungeon:idx,seconds:solo?99:80,team:[{name:'甲',...(solo?{solo}: {})}]})))
 assert.equal(boards['d'+idx][0].v,80);assert.equal(boards['solo'+idx][0].v,99)
 console.log('PASS',id,'1–5, floors, party loss, checkpoint, solo records, rewards')
}

// Resolve the real telegraph, including the hit and the checkpoint on failure.
for(const mode of ['hit','miss','duo','left']){
 const {w,p,team}=enter('M2',['duo','left'].includes(mode)?2:1)
 w.begin(team,7,false)
 const s=p.scene
 for(const e of s.mobs)s.kill(e,p)
 if(mode==='left')w.returnHome(team[1])
 tick(w,30)
 const old={x:p.x,y:p.y}
 p.y-=90
 tick(w,65)
 s.summon(p)
 const b=s.boss
 s.soak(b)
 const mark=b.cast.refs[0]
 if(s.run.solo){
  assert(mark.step&&!mark.follow);assert.equal(mark.y,old.y)
  assert.equal(s.players.length,1)
  if(mode==='hit')Object.assign(p,old)
 }else{
  assert.equal(mark.shape,'soak')
  if(mode==='duo')Object.assign(team[1],{x:p.x,y:p.y})
 }
 tick(w,68)
 if(mode==='hit'||mode==='duo'){
  assert.match(s.advice,/分摊成功/)
  assert(!p.dead&&p.hp<p.mhp)
  assert(b.tough<=b.mtough-28&&b.tough>0) // gear can boost stagger
 }else{
  assert(p.dead&&s.reviveAt)
  tick(w,93);assert(!p.dead&&!s.bossActive)
 }
}
console.log('PASS shadow, miss, real partner, no shadow after teammate leaves')

// SQLite restart: reject a repeated receipt and keep the two best times apart.
{
 const {Records}=await import('../src/records.js')
 const {mkdtempSync,rmSync}=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const dir=mkdtempSync(tmpdir()+'/raid-'),file=dir+'/state.sqlite'
 let db=new Records(file)
 try{
  const {w,p}=enter('M1',1),run=p.scene.run
  p.data.best.M1=40
  const last=w.scene(3,run)
  p.scene.leave(p);last.enter(p)
  run.elapsed=90;last.summon(p);last.kill(last.boss,p)
  const change={tag:'test.0',owner:'test',slot:0,profile:p.data,receipts:[{run:run.id,result:p.rewards}]}
  assert(db.commit([change]))
  db.addClear(run.id,2,90,[{name:p.data.name,hero:p.hero,lv:20,solo:run.solo}])
  db.close();db=new Records(file)
  assert(!db.commit([change]))
  const [saved]=db.allHeroes()
  assert.equal(saved.best.M1,40);assert.equal(saved.best.M1Solo,90)
  assert.equal(saved.wins[2],1)
  const {boards}=build([],db.clears())
  assert.equal(boards.solo2.length,1);assert.equal(boards.d2.length,0)
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
}
console.log('PASS SQLite restart, old team best, solo clear, duplicate receipt')
