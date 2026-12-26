import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {routes} from '../src/world.js'
import {seedRng,dungeonIds} from '../src/core.js'
import {readProfile} from '../src/saves.js'
import {build} from '../src/ranks.js'
import {geared} from './runs.mjs'

const tick=(w,n)=>{for(let i=0;i<n;i++)w.tick()}
function enter(id,n){
 const w=new Game({online:true,rng:seedRng(17)})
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
const steps={11:['soundW','soundE','seat'],13:['gear','tuneL','tuneR']}
for(const [id,hp,tough] of [['M1',[160875,209138,257400],135]]){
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
   p.disconnected=false;floor.down(p);tick(w,95);assert(!p.dead&&floor.run.elapsed>3)
  }
  if(n===5)w.returnHome(team.at(-1))
  for(const zone of routes[id].slice(0,-1)){
   const s=p.scene
   assert.equal(s.z.id,zone)
   for(const e of s.mobs.slice().sort((a,b)=>!!b.chief-!!a.chief))s.kill(e,p)
   tick(w,155)
   for(const k of steps[zone]||[]){
    const b=s.point(k)
    p.x=b.x;p.y=b.y;s.mechanism(p,b);tick(w,75)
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
  p.data.dry[id]=12
  const wins=p.data.wins[idx]
  s.kill(s.boss,p);s.victory()
  assert.equal(p.data.wins[idx],wins+1);assert(p.rewards.pity&&p.rewards.rel)
  assert.equal(p.data.dry[id],0);assert.equal(!!p.rewards.solo,n===1)
  assert.equal(readProfile(JSON.parse(JSON.stringify(p.data))).best[id+(n===1?'Solo':'')],p.rewards.seconds)
  if(n===1){w.travel(p,routes[id][0]);assert.notEqual(p.scene.run,s.run)}
 }
 const {boards}=build([], [true,false].map(solo=>({dungeon:idx,seconds:solo?99:80,team:[{name:'甲',...(solo?{solo}: {})}]})))
 assert.equal(boards['d'+idx][0].v,80);assert.equal(boards['solo'+idx][0].v,99)
 console.log('PASS',id,'1–5, floors, party loss, checkpoint, solo records, rewards')
}
