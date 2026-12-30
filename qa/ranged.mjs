/** Render-layer regressions. No microphone, speakers or graphics driver needed. */
import assert from 'node:assert/strict'
import {Bells} from '../src/sound.js'
import {rangedCue,renderEffect,timbre} from '../src/ranged-audio.js'
import {passingLight} from '../src/battle-light.js'
import {bindPhase,finishView} from '../src/strike-response.js'
import {Game} from '../src/game.js'
import {seedRng,frameDt,step} from '../src/core.js'
import {geared} from './runs.mjs'

const families=new Set()
for(const hero of [2,4,7,8,9,10,13]){
 const key='H'+String(hero).padStart(2,'0')+'Q'
 const kind=timbre({key})
 assert.equal(kind,timbre({basic:hero}));families.add(kind)
 for(const hit of [true,false]){
  const data=renderEffect(kind,hit)
  const rms=Math.sqrt(data.reduce((a,v)=>a+v*v,0)/data.length)
  assert(rms>.022&&rms<.07&&data.every(v=>Math.abs(v)<.73))
  assert(Math.abs(data[0])<.001&&Math.abs(data.at(-1))<.001)
 }
}
assert.equal(families.size,7)
const b=new Bells(),plays=[],buffers=[]
let cast=0,fallback=0
b.active=true;b.ranged=rangedCue;b.tracks={cast:()=>cast++};b.voice=()=>fallback++
b.ctx={currentTime:1,
 createBuffer(n,size,rate){
  assert.equal(rate,24000);assert.equal(n,1)
  const sample=new Float32Array(size);buffers.push(sample)
  return {getChannelData:()=>sample}
 },
 createBufferSource(){return {connect(g){this.g=g},start(){plays.push(this.g.gain.value)},playbackRate:{}}},
 createGain(){return {gain:{},connect(){}}}
}
const cue=(type,self=true,extra={})=>b.cue(type,1,{key:'H08Q',source:self?1:2,...extra},self)
cue('bolt',false);cue('cast');cue('bolt');cue('burst')
for(let j=0;j<10;j++)cue('hit')
assert.equal(plays.length,3);assert.equal(cast,1);assert.equal(fallback,0)
assert.equal(buffers.length,2);assert(plays[0]<plays[1])
b.ctx.currentTime+=.4
cue('hit',true,{silent:true});b.active=false;cue('bolt');b.active=true
assert.equal(plays.length,3)
cue('bolt');assert.equal(buffers.length,2)
cue('slash',true,{key:'H12P',basic:12})
assert.ok(fallback>0)
b.ctx.currentTime+=.5
const start=plays.length
cue('cast',true,{key:'H07Q'})
for(let i=0;i<3;i++){b.ctx.currentTime+=.15;cue('bolt',true,{key:'H07Q'})}
assert.equal(plays.length,start+1)
console.log('PASS seven timbres, 14 finite envelopes, reuse, local/nearby, cast/bolt, burst/hit, voice and silence')

const event={type:'bolt',key:'H08Q',x:10,y:50,to:{x:110,y:20},duration:.2,source:7}
const beam=(age,q={},stop=false)=>passingLight([{...event,...q,age}],7,stop)
assert.equal(beam(0).x,10);assert.equal(beam(.1).x,60);assert.equal(beam(.2).y,20)
assert(beam(.1).height>beam(0).height&&beam(.25).power<beam(.2).power)
assert.equal(beam(0,{key:'H09Q'}).x,110)
for(const q of [{source:3},{mob:'fan'},{silent:true},{type:'hit'},{to:null},{to:{x:Infinity,y:1}}])assert.equal(beam(0,q),null)
assert.equal(beam(.4),null);assert.equal(beam(.12,{},true),null)
console.log('PASS moving light midpoint, height, rays, fade, hazard/low/reduced switch and ownership')

// Simulated room times, not touchscreen, GPU, OS or network latency.
let runs=0,maxDelay=0
for(const hero of [1,11,12]){
 const world=new Game({online:true,rng:seedRng(13)}),p=world.join(geared(hero,20,2))
 world.begin([p],7,false)
 const g=p.scene
 g.mobs=[];g.pending=[]
 Object.assign(p,{x:445,y:277,invuln:0})
 const m=g.spawn('soldier',step(p,1.55,32),'test')
 m.mhp=m.hp=1e7
 const tick=()=>{g.t+=frameDt;g.drainActions();g.tickPlayer(p,frameDt)}
 for(const combo of [0,1,2])for(const offset of [0,1,2,3,4,5,6,7,8,10,12]){
  Object.assign(p,{dash:null,busy:0,attackAt:0,roll:2,combo,comboAt:g.t,stun:0,x:445,y:277})
  const start=g.t
  g.basic(p,m)
  const due=p.attackAt
  assert.ok(due>start)
  for(let i=0;i<offset;i++)tick()
  const sent=g.t
  world.send(p,{op:'roll',x:p.x+60,y:p.y})
  if(!p.dash)tick()
  assert(p.dash&&p.pose==='dodge')
  assert.equal(p.attackAt,due)
  maxDelay=Math.max(maxDelay,p.lastDash-sent)
  const view={clock:sent,finisher:{id:p.id,x:m.x,y:m.y,start:sent-.07}}
  assert.equal(finishView(view,{me:p},p,false),null)
  assert.equal(view.finisher,null)
  for(let i=0;i<30;i++)tick()
  runs++
 }
}
assert.ok(maxDelay<=frameDt+1e-6)
for(const third of [false,true]){
 const base=third?.4:.13/.38,len=third?.5:.38
 let duration=0
 while(bindPhase(base+duration/len,third)===base)duration+=.0001
 console.log('Visual bind ms',third?'third':'light',Math.round(duration*1000))
}
console.log('PASS rolls',runs,'max simulation delay ms',maxDelay*1000)
