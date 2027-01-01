import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {seedRng} from '../src/core.js'
import {makeActor} from '../src/models.js'
import {wreckRole,wreckSwing} from '../src/wreck.js'
import {wreckFloor} from '../src/wreck-cues.js'
import {clearance} from '../src/telegraph.js'
import {expose} from '../src/combat.js'

const w=new Game({preview:true,rng:seedRng(246)}),d=createProfile(1,false,'龙骁')
d.xp=required(24);d.card=1e15
const p=w.join(d,'龙骁')
w.travel(p,75)
const g=p.scene,b=g.mobs.find(u=>u.sig==='ballast')
p.x=b.x+60;p.y=b.y;p.hp=p.mhp=1e8
const frame=()=>w.snapshot(p)
const boss=f=>f.units.find(u=>u.id===b.id)
const sailor=frame().units.find(u=>u.model==='scribe.wreck'&&!u.elite)
assert.equal(wreckRole(75,boss(frame())),'ballast')
for(const zone of [74,75])assert.equal(wreckRole(zone,sailor),'soaked')
for(const zone of [43,73,76])for(const u of [sailor,boss(frame())])assert(!wreckRole(zone,u))
for(const flag of ['elite','chief','dummy','player'])assert(!wreckRole(75,{...sailor,[flag]:true}))
assert(!wreckRole(75,{...boss(frame()),chief:false}))

for(const type of ['soaked','ballast']){
 const a=makeActor(type),geo=a.mesh.geometry,bones=a.mesh.skeleton.bones
 assert(geo.index.count/3<=(type==='soaked'?8000:16000))
 assert.equal(bones.length,type==='soaked'?15:33)
 for(const buf of Object.values(geo.attributes))assert(buf.array.every(Number.isFinite))
 for(let i=0;i<geo.attributes.position.count;i++){
  const weights=geo.attributes.skinWeight.array.subarray(i*4,i*4+4)
  assert(Math.abs(weights.reduce((x,y)=>x+y)-1)<1e-5)
 }
 const tip=type==='soaked'?'pool':'anchor'
 const poses=new Set()
 for(const reduced of [false,true])for(const shape of ['line','ring']){
  for(const pose of ['','wind','slam','stagger','death',''])for(let j=0;j<=12;j++){
   const u={id:1,foe:true,pose,phase:j/12,dead:pose==='death',stagger:pose==='stagger'}
   const marks=pose==='wind'?[{source:1,shape}]:[]
   a.pose(.3,pose?0:30,j/20,1/20,pose,u.phase,u.dead,u,0,marks,reduced)
   a.space.updateMatrixWorld(true)
   for(const bone of bones)assert(bone.matrixWorld.elements.every(Number.isFinite))
   if(!reduced&&pose==='wind'&&j===12)poses.add(bones.find(q=>q.name===tip).matrixWorld.elements.join())
  }
 }
 if(type==='ballast'){
  assert.equal(poses.size,2)
  const root=bones.find(q=>q.name==='base')
  const lane={source:1,x:0,y:0,to:{x:130,y:0},shape:'line'}
  for(const pose of ['wind','slam','']){
   a.pose(-1,0,2,.05,pose,.5,false,{id:1,foe:true,pose},0,pose==='wind'?[lane]:[])
   if(pose)assert(Math.abs(root.rotation.y+a.space.rotation.y-Math.PI/2)<.001)
   else assert.equal(root.rotation.y,0)
  }
 }
 a.dispose()
}
let drawn=0
const pen=new Proxy({},{get:(_,method)=>(...args)=>{
 if(method==='fill'||method==='stroke')drawn++
 for(const arg of args)if(typeof arg==='number')assert(Number.isFinite(arg))
}})
const v={view:{quality:'high',actors:new Map()},screen:o=>[426+o.x-b.x,196+o.y-b.y],scale:2,W:852,H:392,me:p,time:1}
const body={...sailor,x:b.x,y:b.y,dead:true}
v.frame={zone:75,units:[body],threats:[]}
v.view.actors.set(body.id,{fellAt:.5})
wreckFloor(v,pen)
assert(drawn>0)
drawn=0;v.reduced=true;wreckFloor(v,pen);assert.equal(drawn,0)
v.reduced=false;v.time=2;wreckFloor(v,pen);assert.equal(drawn,0)
function show(){
 const f=frame(),u=boss(f)
 v.frame={...f,units:[u]};v.warnTime=f.t
 wreckFloor(v,pen)
 return u
}
function start(shape){
 Object.assign(b,{sigAt:0,attackAt:0,stagger:0})
 assert(g.signature(b,p))
 const u=show(),h=v.lastAnchor
 assert.equal(u.pose,'wind');assert.equal(h.shape,shape)
 assert(!wreckSwing(u,[{...h,source:-1}]))
 for(const flag of ['dead','stun','stagger'])assert(!wreckSwing({...u,[flag]:true},[h]))
 return h
}
const h=start('ring'),{r,inner}=clearance(h,p)
for(const [n,danger] of [[inner-.1,false],[inner+.1,true],[r-.1,true],[r+.1,false]])
 assert.equal(expose({radius:p.radius,x:h.x+n,y:h.y},h),danger)
g.cancel(b);show();assert.equal(v.lastAnchor,null)
for(const shape of ['line','ring']){
 b.mad=true
 const shot=start(shape)
 assert(shot.end-shot.start<(shape==='line'?1.45:1.9))
 while(g.t<shot.end+.03)w.tick(1/30)
 assert.equal(show().pose,'slam')
 assert.equal(v.lastAnchor.id,shot.id)
 while(g.t<shot.end+.51)w.tick(1/30)
 show();assert.equal(v.lastAnchor,null)
}
// 点货的: one on each floor. His crate goes over a head close beside him and
// catches the ring further out; whoever stands off beyond it is safe.
for(const zone of [74,75]){
 w.travel(p,zone);const q=p.scene.mobs.filter(u=>u.kind==='tally');assert.equal(q.length,1)
 assert(q[0].elite&&!q[0].affix&&q[0].model==='tally')
}
const c=p.scene.mobs.find(u=>u.kind==='tally'),hits=away=>{
 const at=p.scene.grid.nearest(c.x-away,c.y);p.x=at.x;p.y=at.y;p.route=null
 Object.assign(c,{aggro:p.id,cast:null,attackAt:0,stagger:0,tauntEnd:0});p.scene.threats.length=0
 p.scene.strikeWind(c,1.4,'砸箱',false,[{shape:'ring',x:c.x,y:c.y,r:62,inner:19}],()=>{})
 return expose(p,p.scene.threats.find(h=>h.source===c.id&&h.shape==='ring'))
}
assert(!hits(10));assert(hits(40));assert(!hits(84))
p.scene.cancel(c);p.x=c.x-25;p.y=c.y;p.scene.threats.length=0;Object.assign(c,{aggro:p.id,attackAt:0,step:0})
for(let i=0;i<150&&!p.scene.threats.some(h=>h.source===c.id&&h.shape==='ring');i++)w.tick(1/30)
assert(p.scene.threats.some(h=>h.source===c.id&&h.shape==='ring'&&h.inner===19),'他没有砸箱子')
console.log('PASS hold identities, two skinned rigs, clearance, cancelled cast, accelerated live line and ring, release and cleanup')
