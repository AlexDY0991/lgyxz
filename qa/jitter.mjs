/** What a bad line does to the picture: snapshots of somebody walking at an even
 * pace arrive late, in bursts or with gaps, and the walk on the screen has to
 * stay a walk. Given another wire.js, prints how that one does. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {seedRng} from '../src/core.js'
const {Wire}=await import(process.argv[2]?pathToFileURL(path.resolve(process.argv[2])):'../src/wire.js')
const PACE=60,STEP=1/15
/** Sent times to arrival times. TCP keeps the order: nothing overtakes. */
const lines={
 steady:()=>.06,
 wifi:r=>.06+r()*.05,
 // One packet in fourteen is lost and asked for again.
 mobile:r=>.09+r()*.07+(r()<.07?.26:0),
 // Now and then nothing for half a second.
 gaps:(r,i)=>.08+r()*.03+(i%60===30?.55:0)
}
export function run(kind,fps=60){
 const r=seedRng(5),late=lines[kind],sent=[];let free=0
 for(let i=0;i<450;i++){const t=i*STEP;free=Math.max(free,t+late(r,i));sent.push({t,at:free})}
 const w=Object.create(Wire.prototype);Object.assign(w,{online:true,ui:{paused:false},frame:null})
 const real=performance.now;let clock=0;performance.now=()=>clock*1000
 let k=0,was=null,own=0,frozen=0,worst=0,back=0,behind=0,n=0
 try{
  for(let f=0;f<30*fps;f++){
   clock=f/fps
   while(k<sent.length&&sent[k].at<=clock){
    const now=clock;clock=sent[k].at
    const t=100+sent[k].t,u={id:2,x:sent[k].t*PACE,y:0,a:0},me={id:1,x:sent[k].t*PACE,y:0,a:0}
    w.frame={id:1,t,zone:1,scene:1,units:[me,u],me};w.remember(w.frame,!k);k++;clock=now
   }
   if(!w.frame)continue
   const v=w.buffered(clock*1000),x=v.units.find(u=>u.id===2).x
   if(clock>5&&was!==null){
    const d=(x-was)*fps/PACE // 1 is an even walk
    if(d<.1)frozen+=1/fps
    if(d<-.01)back++
    worst=Math.max(worst,(x-was)/PACE);behind+=clock-x/PACE;own+=clock-v.me.x/PACE;n++
   }
   was=x
  }
 }finally{performance.now=real}
 return {kind,frozen:+(frozen/25*100).toFixed(1),leap:Math.round(worst*1000),back,behind:Math.round(behind/n*1000),own:Math.round(own/n*1000)}
}
const out=Object.keys(lines).map(k=>run(k));for(const o of out)console.log(o.kind.padEnd(7),'stands still',o.frozen+'%','| longest leap',o.leap,'ms | behind',o.behind,'ms (own hero',o.own+') | back',o.back)
if(!process.argv[2]){
 const [steady,wifi,mobile,gaps]=out
 for(const o of out)assert.equal(o.back,0,o.kind+' runs back')
 assert.ok(steady.frozen<.5&&wifi.frozen<.5&&steady.behind<200,'a good line stays quick')
 assert.ok(mobile.frozen<3&&mobile.leap<=60,'a phone on the move still sees a walk')
 assert.ok(gaps.leap<=60,'a gap is caught up with, not leapt over')
 for(const o of out)assert.ok(o.own<270,o.kind+': the own hero waits for nobody '+o.own)
 // A phone that draws three pictures a second must not fall further and further behind.
 for(const k of ['steady','mobile']){const o=run(k,3);assert.ok(o.behind<700&&o.own<450&&!o.back,'a slow phone keeps up: '+JSON.stringify(o))}
 console.log('PASS late, lost and bunched snapshots')
}
