import {Playbill} from '../src/playbill.js'
import {heroes,playable,seedRng,step} from '../src/core.js'
import {Game} from '../src/game.js'
import {geared} from './runs.mjs'
import {RIFT} from '../src/vigil.js'
import assert from 'node:assert/strict'

export function* takes(){
 for(const id of playable){
  const hero=heroes[id-1],key=hero.mastery.id,d=new Playbill(key)
  const samples={1:10,2:8,3:4,4:5,7:8,8:10,9:21,10:11,11:7,12:5,13:9}
  let fired=false
  const frames=[]
  for(let i=0;i<(id===9?32:18);i++){
   const f=d.advance(i?1/15:.4)
   fired||=f.events.some(e=>e.key===key&&e.type==='cast')
   frames.push(structuredClone(f))
  }
  assert(fired,key)
  yield {key,frames,title:hero.name+'    /    '+hero.mastery.name,at:samples[id],focus:{x:430,y:297,width:id===4?298:id===8?322:239}}
 }
 const w=new Game({online:true,rng:seedRng(81)}),p=w.join(geared(1,20,4,10))
 w.send(p,{op:'travel',zone:RIFT});w.tick();w.flush()
 w.send(p,{op:'boon',i:2})
 const g=p.scene
 for(let n=0;n<101;n++){w.tick();w.flush()}
 const next=()=>{
  w.tick();w.tick()
  const f=structuredClone(w.snapshot(p));w.flush()
  f.points=[];f.fields=[];f.units=[f.me]
  // Isolate the trial pulse from the absent mobs' unrelated cones.
  f.threats=f.threats.filter(h=>h.rift)
  f.events=f.events.filter(e=>e.beat||e.source===p.id)
  return f
 }
 Object.assign(p,{x:440,y:337,attackAt:Infinity,invuln:g.t+10})
 g.trial.nextPulse=g.t+10
 w.send(p,{op:'cast',i:1,x:490,y:314,manual:true})
 for(let n=0;n<12;n++)next()
 w.send(p,{op:'cast',i:2,manual:true})
 assert(p.cool.T01>g.t)
 const focus={x:440,y:337,width:228}
 yield {key:'rewind',title:'回刻    /    重置专属技',focus,at:4,frames:Array.from({length:15},next)}
 g.trial.n=11;g.trial.nextPulse=g.t
 const frames=Array.from({length:46},next)
 assert(frames[9].threats.some(h=>h.rift&&h.shape==='circle'))
 assert(frames[36].threats.some(h=>h.rift&&h.shape==='ring'))
 yield {key:'rift',title:'时间裂隙    /    内圈与外环',at:36,frames,focus:{...focus,width:322}}
 const d=new Playbill('H01R'),a=d.actor,b=a.scene
 b.pending=[];b.mobs=[];a.invuln=0
 const m=b.spawn('soldier',step(a,1.6,32),'test')
 d.world.send(a,{op:'roll',x:a.x+60,y:a.y})
 const reply=[]
 for(let n=0;n<22;n++){
  if(n===1)b.hurt(a,m,.1)
  if(n===12){a.attackAt=0;b.basic(a,m);a.attackAt=Infinity}
  reply.push(structuredClone(d.advance(1/15)))
 }
 assert(reply[5].me.status.counterUntil&&!reply.at(-1).me.status.counterUntil)
 yield {key:'counter',title:'精准闪避    /    反击',at:14,frames:reply,focus:{x:431,y:301,width:192}}
}
