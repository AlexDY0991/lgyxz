import assert from 'node:assert/strict'
import {monsterMotion,warningTime} from '../src/impact.js'
import {imminent,clearance} from '../src/telegraph.js'
import {Game} from '../src/game.js'
import {seedRng,step,S} from '../src/core.js'
import {geared} from './runs.mjs'
import {expose} from '../src/combat.js'

const o={x:0,y:0},p={...o,radius:6}
const rail={...o,r:12,cue:'rush',shape:'line',to:{x:80,y:0},end:2}
const circle={...o,rift:true,r:36,shape:'circle',end:1}
const ring={...circle,shape:'ring',inner:32,r:98}
const cone={...o,r:62,shape:'cone',a:1.2,angle:.85,cue:'cone',end:3}
assert.deepEqual(clearance(ring,p),{r:104,inner:26})
assert.equal(imminent([rail,circle,cone],p),circle)
assert.equal(imminent([ring,{...circle,rift:false,step:true},{...circle,rift:false,support:true}],p),null)
assert.equal(imminent([rail],{...p,x:97}),rail)
assert.equal(imminent([rail],{...p,x:98}),null)
assert.equal(imminent([circle],{...p,dead:true}),null)
assert.equal(imminent([rail,circle,cone],p,circle),rail)
assert.equal(imminent([circle,ring,{...rail,support:true,cue:null}],p,circle),null)
let tests=0
for(const h of [rail,{...rail,to:o},circle,ring,cone]){
 const draw={...h,...clearance(h,p)}
 for(let x=-116;x<=116;x+=2)for(let y=-116;y<=116;y+=3){
  const q={x,y:y*S}
  assert.equal(expose({...q,radius:p.radius},h),expose(q,draw))
  tests++
 }
}
assert.equal(warningTime(9,12000,-3,200),9.1)
assert.equal(warningTime(9,11999,-3),9)
assert.equal(warningTime(9,13600,-3,500),9.18)
assert.deepEqual(monsterMotion('wind',1),monsterMotion('slam',0))
assert.deepEqual(monsterMotion('wind',0),[0,0])
assert.deepEqual(monsterMotion('slam',1),[0,0])
assert.deepEqual(monsterMotion('wind',.8),[1,0])
const world=new Game({online:true,rng:seedRng(65)}),player=world.join(geared(2,20,3)),g=player.scene
g.mobs=[]
for(const [kind,cue,duration] of [['moss','leap',.79],['soldier','cone',.72],['mirror','cone',1.16],['ray','arc',1.45],['iron','rush',1.39],['bee','line',1.02]]){
 const m=g.spawn(kind,step(player,1.4,15),'mob')
 m.aggro=player.id;m.attackAt=0;m.kiteAt=g.t+3.5
 g.tickMob(m,1/30)
 const h=m.cast?.refs[0]
 assert.equal(h?.cue,cue,kind);assert.equal(h.end-h.start,duration)
 assert.equal(imminent(g.threats,player),h)
 assert.equal(world.snapshot(player).threats.find(q=>q.id===h.id).cue,cue)
 const resolve=g.pending.find(q=>q.owner===m).fn
 g.cancel(m);assert.equal(imminent(g.threats,player),null)
 resolve();assert(!m.swing,'cancelled attack must not land')
 g.mobs=[]
}
console.log('PASS',tests,'geometry comparisons, 6 live wind-ups, cancellation, timing and motion')

// The stag can drop another patch before the first disappears. Count one
// foot marker, including at the exact edge, using a projected Y coordinate.
{
 const {briarRims}=await import('../src/briar.js')
 const v={W:852,H:392,scale:2,screen:p=>[p.x*2,p.y*2]}
 const f={type:'briar',damage:.047,x:110,y:100,r:31,start:1,end:7}
 const me={x:110,y:100+37*S,radius:6},arcs=[]
 const g=new Proxy({arc:(x,y,r)=>arcs.push(r)},{get:(o,k)=>o[k]??(()=>{})})
 const check=(t,fields,unit,want,radii)=>{
  arcs.length=0
  assert.equal(briarRims(v,g,{t,fields,me:unit}),want)
  assert.deepEqual(arcs,radii)
 }
 check(7,[f,{...f,y:109}],me,true,[62,62,12])
 check(1,[f],{...me,y:me.y+.01},false,[62])
 check(2,[f],{...me,dead:true},false,[62])
 check(7.01,[f],me,false,[])
 check(0,[f],me,false,[])
 check(6,[{...f,type:'sanctuary'},{...f,damage:0}],me,false,[])
 console.log('PASS briar edge, overlap, damage window and foot marker')
}
