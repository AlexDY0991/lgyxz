/** Test the room simulation, including the same telegraphs clients receive. */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {dir,dst,step,seedRng,frameDt} from '../src/core.js'
import {expose} from '../src/combat.js'
import {credit} from '../src/tactics.js'
import {geared} from './runs.mjs'

function arena(zone=7,heroes=[1]){
 const w=new Game({online:true,rng:seedRng(13)})
 const team=heroes.map(h=>w.join(geared(h,20,4,10))),[p]=team
 w.begin(team,zone,false)
 const g=p.scene,[x,y]=g.z.center
 g.mobs=[];g.pending=[];g.fxQueue=[]
 for(const q of team)Object.assign(q,{x,y})
 const enemy=(kind,at)=>{
  const m=g.spawn(kind,at,'test')
  m.aggro=p.id
  return m
 }
 const advance=t=>{g.t=t;g.drainActions()}
 return {w,g,p,team,enemy,advance}
}
{
 const {g,p,enemy,advance}=arena()
 const pack=[-.19,0,.19].map(a=>enemy('soldier',step(p,1.55+a,66)))
 const angles=()=>pack.map(m=>dir(p,m))
 const starts=angles()
 for(let i=1;i<=51;i++){
  advance(i*frameDt)
  for(const m of pack){
   const was={x:m.x,y:m.y}
   g.tickMob(m,frameDt)
   assert(g.grid.clear(was,m)&&dst(m,was)<=31*frameDt+.001)
  }
  g.separate()
 }
 const [l,c,r]=angles()
 assert(pack.every(m=>m.cast?.name==='劈击'))
 assert(l<starts[0]-.4&&Math.abs(c-starts[1])<.07&&r>starts[2]+.4)
 console.log('PASS melee spread',Math.round((r-l)*180/Math.PI),'degrees')
}
{
 const {g,p,enemy,advance}=arena()
 Object.assign(p,{x:567,y:277})
 const m=enemy('bee',{x:595,y:277}),before=dst(p,m)
 assert(!g.grid.clear(m,step(m,dir(p,m),32)))
 for(let i=1;i<=32;i++){
  advance(i*frameDt);g.tickMob(m,frameDt)
  assert(g.grid.open(m.x,m.y)&&g.grid.clear(m,p))
 }
 assert(Math.abs(m.y-277)>4&&dst(m,p)>before+20)
 assert.equal(m.cast.name,'针雨')
 const lock=JSON.stringify(m.cast.refs);p.y+=8
 g.tickMob(m,frameDt);assert.equal(JSON.stringify(m.cast.refs),lock)
 console.log('PASS diagonal retreat at wall, locked shot on original clock')
}
for(const [kind,name,shape,time,wait] of [
 ['wing','碎晶扇浪','line',1.16,1.7],['siren','坠星','line',1.45,2.25],
 ['anchor','蓄势冲撞','cone',1.39,2.1],['soldier','劈击','cone',.72,1.6]
]){
 const {g,p,enemy,advance}=arena()
 const m=enemy(kind,step(p,1.5,kind==='soldier'?23:48))
 m.elite=true;m.mtough=m.tough=70;m.attackAt=0
 g.tickMob(m,frameDt)
 assert.equal(m.cast.name,name)
 advance(time)
 if(m.dash){advance(time+.4);g.tickMob(m,frameDt)}
 advance(time+wait)
 g.tickMob(m,frameDt)
 assert.equal(m.cast.refs[0].shape,shape)
 assert.match(m.cast.name,/^追击/)
 assert(Math.abs(m.cast.end-g.t-time)<1e-5)
 advance(m.cast.end)
 assert.equal(g.threats.length,0)
 assert.equal(g.fxQueue.filter(f=>f.mob).at(-1).mob,shape==='line'?'line':'slash')
 assert(m.openUntil>g.t&&m.openUntil<=m.attackAt)
 p.stat.brk=0
 g.stagger(p,m,10);assert.equal(m.tough,55)
 advance(m.openUntil+.01);g.stagger(p,m,10);assert.equal(m.tough,45)
 assert.equal(m.step,2)
}
for(const which of ['first','between','second','wipe']){
 const {g,p,enemy,advance}=arena()
 const m=enemy('siren',step(p,1.5,58))
 m.attackAt=0;g.tickMob(m,frameDt)
 if(which!=='first')advance(m.cast.end)
 if(which==='second'){advance(m.attackAt);g.tickMob(m,frameDt)}
 if(which==='wipe')g.resetBoss()
 else if(which==='between')g.fracture(p,m)
 else g.stagger(p,m,0,true)
 advance(10)
 assert(!m.chain&&!m.cast&&!m.openUntil&&!g.threats.length)
 assert.equal(g.fxQueue.filter(f=>f.mob).length,which==='first'?0:1)
}
console.log('PASS elite pairs, interrupts, stagger multiplier and wipe')
for(const boss of [false,true]){
 const {g,p,team,enemy,advance}=arena(7,[2,1,4])
 const [,tank,heal]=team
 const m=enemy(boss?'wyrm':'soldier',step(p,1,24))
 m.boss=boss;m.attackAt=100
 credit(m,p,1000,0);credit(m,tank,1000,0)
 const test=(t,q)=>{advance(t);g.tickMob(m,frameDt);assert.equal(m.aggro,q.id)}
 test(0,tank)
 credit(m,p,1600,.1)
 test(.2,tank);test(1.65,p)
 credit(m,tank,700,12)
 test(12,tank)
 m.taunt=heal.id;m.tauntEnd=14
 test(13,boss?tank:heal)
 tank.dead=true;heal.disconnected=true;test(13.2,p)
}
console.log('PASS role weighting, hold, decay, taunt, boss immunity and invalid targets')
for(const id of [3,7]){
 const {g,w,p,advance}=arena(id)
 g.summon(p)
 const b=g.boss
 Object.assign(p,step(b,1.1,55))
 b.step=1;b.attackAt=0
 g.tickMob(b,frameDt);assert.equal(b.cast.name,'横扫')
 // Past the breath it takes at half health (qa/beats.mjs has that).
 g.cancel(b);b.step=1;b.hp=b.mhp*.49;b.turned=true
 g.tickMob(b,frameDt)
 assert.equal(b.cast.end,1.22)
 assert.equal(b.step,2);assert.equal(b.round,0)
 const marks=w.snapshot(p).threats
 assert.deepEqual(marks.map(h=>h.cue),id===3?['line','line']:['cone','circle'])
 assert(marks.every(h=>expose(p,h)))
 const safe=step(p,dir(b,p)+(id===3?.785:2.8),id===3?42:55)
 assert(g.grid.clear(p,safe)&&!marks.some(h=>expose(safe,h)))
 let calls=0
 g.hurt=(victim,from,n)=>{assert.equal(victim,p);assert.equal(n,.205);calls++}
 advance(1.21);assert.equal(calls,0);advance(1.22);assert.equal(calls,1)
 assert.equal(g.threats.length,0)
 advance(b.attackAt);g.tickMob(b,frameDt)
 assert.equal(b.cast.name,id===3?'逆潮 · 校音':'熄灭日坛')
}
console.log('PASS one damage roll at overlaps, reachable exits, next mechanics preserved')
{
 const {g,p,enemy}=arena()
 for(const a of [1.35,1.55,1.75]){
  const m=enemy('acolyte',step(p,a,66));m.group='adds'
 }
 for(const m of g.mobs){
  const before=dir(p,m)
  g.tickMob(m,frameDt)
  assert(!m.lane&&Math.abs(dir(p,m)-before)<1e-6)
 }
 const b=enemy('wyrm',step(p,1,105))
 Object.assign(b,{boss:true,mhp:100,hp:49,attackAt:0,step:1,turned:true})
 g.tickMob(b,frameDt)
 assert.equal(b.cast.refs[0].r,37)
 assert.equal(b.cast.refs[0].shape,'circle')
 assert.equal(b.cast.refs[1].shape,'cone')
}
console.log('PASS altar carriers keep direct approach, ranged blast keeps its radius')
