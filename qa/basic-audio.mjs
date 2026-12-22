import {strict as assert} from 'node:assert'
import {Game} from '../src/game.js'
import {createProfile} from '../src/loot.js'
import {playable} from '../src/core.js'
import {Bells} from '../src/sound.js'

// Exercise actual world events without playing sound or opening an audio device.
function audible(e,self=true){
 const bells=new Bells()
 bells.active=true
 bells.ctx={currentTime:1}
 let played=false
 bells.voice=()=>{played=true}
 bells.tracks={cast:()=>{}}
 bells.cue(e.type,1,e,self)
 return played
}
for(const hero of playable)for(const crit of [0,1])for(const combo of [0,1,2]){
 const world=new Game(),p=world.join(createProfile(hero,false,'木桩'))
 world.detach(p)
 const scene=world.scene(8)
 scene.enter(p)
 const target=scene.mobs.find(o=>o.dummy)
 scene.fxQueue=[]
 p.x=target.x+10;p.y=target.y;p.stat.crit=crit
 p.comboAt=scene.t;p.combo=combo
 if(combo===2&&hero===12)p.stack=2
 if(combo===2&&hero===11)p.stack=5
 scene.basic(p,target)
 for(let j=0;j<11;j++)world.tick()
 const events=world.snapshot(p).events
 const label=JSON.stringify({hero,crit,combo})
 const swing=events.find(e=>e.basic===hero&&(e.type==='slash'||e.type==='bolt'))
 const hit=events.find(e=>e.type==='hit'&&e.crit===!!crit&&e.basic===hero)
 assert(swing&&hit,label)
 for(const self of [true,false]){
  assert(audible(swing,self)&&audible(hit,self),label)
 }
 assert(events.filter(e=>e.silent).every(e=>!audible(e)),label)
}
for(const e of [{type:'cast',hero:8,key:'H08Q'},{type:'rush',basic:8},{type:'hit'},{type:'hit',heavy:true,crit:true,key:'H01Q'}]){
 assert(audible(e),JSON.stringify(e))
}
// A nearby volley must not suppress the local player's frost shot or a skill.
const b=new Bells(),voices=[]
b.active=true;b.ctx={currentTime:1};b.voice=(...args)=>voices.push(args)
b.cue('bolt',1,{basic:8},false)
const nearby=voices.splice(0)
b.cue('bolt',1,{basic:8},false)
assert.equal(voices.length,0)
b.cue('bolt',1,{basic:8},true)
assert(nearby.length>0&&voices.length===nearby.length)
assert(voices.every(([hz,time,gain],i)=>time<.25&&gain>nearby[i][2]&&hz<2200))
voices.length=0
b.cue('bolt',1,{hero:8,key:'H08Q'},true)
assert(voices.length)
console.log('PASS',playable.length,'heroes, all combo stages, normal and critical hits, spells, dodge and incoming hits')
