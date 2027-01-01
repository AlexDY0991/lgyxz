/** Real player commands with deterministic room ticks. */
import {plainOf} from '../src/kits.js'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,frameDt,step,dst,U,playable} from '../src/core.js'
import {geared} from './runs.mjs'
import {candidates,nearestEnemy} from '../src/touch.js'
import {RIFT} from '../src/boons.js'

function room(hero=1){
 const w=new Game({online:true,rng:seedRng(13)}),p=w.join(geared(hero,20,2))
 w.begin([p],7,false)
 const g=p.scene
 g.mobs=[];g.pending=[];g.fxQueue=[]
 Object.assign(p,{x:445,y:277,invuln:0})
 const m=g.spawn('soldier',step(p,1.55,32),'test')
 m.hp=m.mhp=1e6
 const tick=n=>{for(let j=0;j<n;j++){g.t+=frameDt;g.drainActions();g.tickPlayer(p,frameDt)}}
 const send=c=>w.send(p,c)
 const cast=(i=0)=>send({op:'cast',i,x:m.x,y:m.y,buffer:true})
 const casts=()=>g.fxQueue.filter(e=>e.type==='cast'&&e.source===p.id)
 const roll=()=>send({op:'roll',x:p.x+60,y:p.y})
 return {p,w,g,m,tick,send,cast,casts,roll}
}
for(const hero of playable){
 const {p,g,m,tick,cast,casts}=room(hero)
 p.busy=.18
 for(let i=0;i<6;i++)cast()
 assert.equal(casts().length,0)
 tick(5);assert.equal(casts().length,0)
 tick(3);assert.equal(casts().length,1);assert.equal(casts()[0].key,p.book[0])
 assert(p.cool[p.book[0]]>g.t)
 assert(!p.buffer&&m.hp>0)
}
{
 const {g,m,p,tick,cast,casts}=room()
 g.basic(p,m);cast();cast(1)
 tick(3);assert.equal(casts().length,0)
 tick(2);assert.equal(casts().length,1);assert.equal(casts()[0].key,p.book[1])
 assert.equal(p.cool[p.book[0]],undefined);assert(m.hp<m.mhp)
}
for(const reason of ['stop','menu','stun','hold','disconnect','down','roll','slot','expire','ground']){
 const {g,m,p,w,tick,send,cast,casts,roll}=room()
 p.busy=.17;cast();assert(p.buffer)
 if(reason==='stop')send({op:'stop'})
 if(reason==='menu')send({op:'input',cancel:true})
 if(reason==='stun')p.stun=.15
 if(reason==='hold')p.hold={until:.12}
 if(reason==='disconnect'){w.disconnect(p);w.resume(p)}
 if(reason==='down'){g.down(p);g.revive(p)}
 if(reason==='roll')roll()
 if(reason==='slot')p.book[0]=p.book[1]
 if(reason==='expire')g.t=1
 if(reason==='ground')send({op:'go',x:m.x,y:m.y})
 tick(15);assert(!p.buffer,reason);assert.equal(casts().length,0,reason)
}
{
 const {p,tick,cast,casts,roll}=room()
 p.cool[p.book[0]]=.21;cast();assert(!p.buffer)
 tick(1);cast();assert(p.buffer)
 tick(5);assert.equal(casts().length,0)
 tick(1);assert.equal(casts().length,1)
 roll();tick(3);cast(1);assert(p.buffer)
 tick(4);assert.equal(casts().length,1)
 tick(2);assert.equal(casts().length,2)
}
console.log('PASS queued casts on 11 heroes, last valid slot, cooldown, dash and 10 cancellation paths')
for(const phase of ['early','cut','late','arrow']){
 const {p,g,m,tick,roll}=room(phase==='arrow'?2:11)
 p.state.keen=true;p.combo=2;p.comboAt=0;p.stack=5
 g.basic(p,m)
 const due=p.attackAt
 tick(phase==='late'?7:phase==='cut'?4:1)
 roll();tick(10)
 assert.equal(p.roll,1);assert.equal(p.attackAt,due)
 if(phase==='early'){
  assert.equal(m.hp,m.mhp);assert(p.state.keen);assert.equal(p.stack,5);assert.equal(p.combo,2)
 }else assert(m.hp<m.mhp,phase)
}
function dodge(t,mode='mob'){
 const s=room(),{g,m,p,roll}=s
 roll();g.t=t
 if(mode==='rift')g.z={...g.z,id:RIFT}
 g.hurt(p,mode==='player'?p:m,.1,{dot:mode==='dot',must:mode==='must'})
 return s
}
for(const mode of ['player','rift','dot','must'])assert(!dodge(.1,mode).p.state.counterUntil)
assert(!dodge(.18).p.state.counterUntil)
{
 const {g,m,p,tick}=dodge(.1);p.state.vowed=false;p.cool.pass=1e9 // 说到做到 is measured in kits.mjs
 const until=p.state.counterUntil
 assert.equal(until,1.6)
 g.hurt(p,m,.12);assert.equal(p.state.counterUntil,until)
 assert.equal(g.fxQueue.filter(e=>e.text==='精准闪避 · 反击').length,1)
 tick(6)
 const ratios=[],hit=g.hit.bind(g)
 p.stat.crit=0
 g.hit=(a,b,n,...rest)=>{ratios.push(n);return hit(a,b,n,...rest)}
 g.basic(p,m);tick(5);assert.equal(ratios[0],plainOf(g,p,.42,false)*1.2);assert(!p.state.counterUntil)
 tick(16);g.basic(p,m);tick(5);assert.equal(ratios[1],plainOf(g,p,.42,false))
}
// A missile already in flight cannot take a later bonus. A fresh bolt
// must land before the window closes, and missing cannot spend it.
for(const phase of ['inFlight','expired','miss','hit']){
 const {p,g,m,roll,tick}=room(2)
 p.stat.crit=0
 const ratios=[],hit=g.hit.bind(g)
 g.hit=(a,b,n,...rest)=>{ratios.push(n);return hit(a,b,n,...rest)}
 if(phase==='inFlight')g.basic(p,m)
 roll();tick(1);g.hurt(p,m,.1)
 const until=p.state.counterUntil
 assert(until>g.t)
 tick(9)
 if(phase==='expired')g.t=until-.03
 if(phase!=='inFlight')g.basic(p,m)
 if(phase==='miss')m.dead=true
 tick(6)
 assert.deepEqual(ratios,phase==='miss'?[]:[phase==='hit'?.56*1.2:.56],phase)
 assert.equal(p.state.counterUntil,phase==='hit'?undefined:until,phase)
}
console.log('PASS roll before/after commitment, launched bolt, preserved finisher, PvE counter once')
{
 const {g,p,w,m,send,tick}=room()
 const b=g.spawn('soldier',step(p,-1.5,47),'test')
 b.aggro=p.id
 const frame=w.snapshot(p)
 assert.equal(nearestEnemy(frame).id,b.id)
 const view={screen:(x,y)=>[x,y],W:450,H:300}
 assert.deepEqual(candidates(frame,view).map(u=>u.id),[b.id])
 send({op:'go',id:m.id,select:true});assert.equal(p.lock,0)
 send({op:'input',mx:1,my:0,attack:true,ax:b.x,ay:b.y});tick(1)
 assert.equal(p.target,m.id);assert.equal(w.snapshot(p).me.lock,m.id)
 m.dead=true;tick(1);assert.equal(p.pin,0)
 send({op:'go',id:b.id,pin:true});send({op:'stop'})
 assert(!p.lock&&!p.pin)
}
{
 const {g,m,p,send,tick}=room()
 Object.assign(m,step(p,1.5,p.stat.reach*U+m.radius-2),{speed:31})
 send({op:'go',id:m.id,pin:true})
 const x=p.x;tick(1);assert(p.x>x)
 // A narrow obstacle within normal melee reach. The hero must route around
 // it rather than stopping or hitting straight through.
 let pair
 for(let y=110;y<490&&!pair;y+=6)for(let x=200;x<670&&!pair;x+=6){
  const a={x,y},b=step(a,1.3,43)
  if(g.grid.open(x,y)&&g.grid.open(b.x,b.y)&&!g.grid.clear(a,b)&&g.grid.path(a,b)?.length)pair=[a,b]
 }
 assert(pair)
 Object.assign(p,pair[0],{attackAt:0});Object.assign(m,pair[1])
 const start={x:p.x,y:p.y}
 tick(1);assert(dst(p,start)>0);assert.equal(p.attackAt,0)
}
console.log('PASS manual target while moving, live viewport, dead targets, moving reach and wall routing')
