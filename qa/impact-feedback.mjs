import assert from 'node:assert/strict'
import {monsterMotion} from '../src/impact.js'
import {surface,shore,imprint,groundMarks,particleLimit} from '../src/impact-art.js'
import {Details} from '../src/weather.js'
import {zones,nav} from '../src/world.js'
import {Game} from '../src/game.js'
import {seedRng,step} from '../src/core.js'
import {geared} from './runs.mjs'

const ranks=[{},{elite:true},{boss:true}]
for(const u of [...ranks,{chief:true}]){
 assert.deepEqual(monsterMotion('wind',0,u),[0,0])
 assert.deepEqual(monsterMotion('wind',1,u),[0,1])
 assert.deepEqual(monsterMotion('slam',0,u),[0,1])
 assert.deepEqual(monsterMotion('slam',1,u),[0,0])
 let prev=0
 for(let i=0;i<=100;i++){
  const [brace,drive]=monsterMotion('wind',i/100,u)
  assert.ok(brace>=0&&drive>=prev&&drive<=1);prev=drive
 }
}
for(const [pose,t] of [['wind',.9],['slam',.6]]){
 const [a,b,c]=ranks.map(u=>monsterMotion(pose,t,u)[1])
 assert.ok(a<b&&b<c)
}
const zone={water:[[0,0,100,0,100,60,0,60]],bridges:[[-30,30,130,30,10]]}
assert.equal(surface(zone,10,30),'stone')
assert.equal(surface(zone,10,8),'water')
assert.equal(surface(zones[52],773,2086),'frost')
assert.equal(surface(zones[7],293,519),'cinder')
assert.equal(shore(zone,{x:-7,y:30},20),null)
assert.equal(shore(zone,{x:-30,y:8},20),null)
assert.equal(surface(zones[11],346,348),'stone') // parapet
assert.equal(shore(zones[11],{x:378,y:377},26),null)
const at=nav(11).nearest(330,415),water=shore(zones[11],at,26)
assert.equal(surface(zones[11],water.x,water.y),'water')
const v=Object.assign(Object.create(Details.prototype),{marks:[],me:{id:3},frame:{},zone:zones[11],view:{},fx:[],particles:[],spells:{add(){return false}}})
const hit={...at,type:'hit',source:3,heavy:true,r:19}
imprint(v,hit);imprint(v,hit)
assert.deepEqual(v.marks.map(m=>m.kind),['water','stone'])
v.zone=zones[1]
for(let i=0;i<35;i++)imprint(v,{...hit,x:20*i})
assert.equal(v.marks.length,12)
assert.equal(particleLimit(v),300)
v.frame.threats=[{}];assert.equal(particleLimit(v),180)
v.view.strained=true;assert.equal(particleLimit(v),116)
v.screen=()=>[-1e4,-1e4];v.scale=1
groundMarks(v,null,2);assert.equal(v.marks.length,5)
groundMarks(v,null,0);assert.equal(v.marks.length,0)
imprint(v,{...hit,source:4});assert.equal(v.marks.length,0)
v.reduced=true;imprint(v,hit);assert.equal(v.marks.length,0);assert.equal(particleLimit(v),64)
const n={type:'number',x:30,y:40,who:10,source:3,text:'12'}
v.event(n);v.event({...n,style:'crit'});v.event({...n,style:'ult'})
assert.equal(v.fx[0].style,'crit');assert.equal(v.fx[0].text,'36');assert.equal(v.fx[0].count,3)
v.event({...n,who:11});v.event({...n,source:2})
v.fx[0].t=.23;v.event(n)
assert.equal(v.fx.length,4)
const world=new Game({online:true,rng:seedRng(3)}),p=world.join(geared(12,20,2)),g=p.scene
g.mobs=[];const m=g.spawn('iron',step(p,1,20),'mob');m.hp=m.mhp=1e6
p.stat.crit=0
g.hit(p,m,1,{seen:new Set(),ult:true,key:'H12R'},'skill')
g.hit(p,m,1,null,'crit')
const styles=g.fxQueue.filter(e=>e.type==='number'&&e.source===p.id&&e.who===m.id).map(e=>e.style)
assert.deepEqual(styles,['ult','crit'])
g.fracture(p,m,5)
assert.equal(m.stagger,g.t+5)
assert.ok(g.fxQueue.some(e=>e.type==='break'&&e.fracture&&e.who===m.id))
console.log('PASS attack phases, real shore, decks, surface budgets, damage grouping, ultimate and fracture')
