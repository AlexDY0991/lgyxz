/** A reproducible first pass through the three 21–30 dungeons. Each launch
 * hero leads once. Use ordinary party members for raids, never GM stats. */
import assert from 'node:assert/strict'
import {lift} from './lift.mjs'
import {debut,heroes,seedRng,JOINS,dst,U} from '../src/core.js'
import {at,live} from '../src/combat.js'
import {Game} from '../src/game.js'
import {geared,play} from './runs.mjs'
lift(import.meta.url,30)
// The live cap now exceeds the free tier. Exercise both sides of the
// gate using the in-memory host only. No purchase or stored profile.
const cardUntil=Date.now()+86400000
const launch=debut.filter(id=>!JOINS[id])
console.log('cap 30',debut.length,'available, original roster',launch.length)
const cases=process.argv.slice(2).filter(x=>['S3','M3','M4','isles'].includes(x))
for(const area of cases.length?cases:['isles','S3','M3','M4']){
 for(const [i,hero] of launch.entries()){
  const name=heroes[hero-1].name
  if(area==='isles'){
   const w=new Game({online:true,rng:seedRng(222+hero)}),p=w.join(geared(hero,21,2,3))
   w.send(p,{op:'travel',zone:40});w.tick()
   assert.notEqual(p.scene.z.id,40,name+' reached the islands without a card')
   // A denied travel request still starts the normal travel cooldown.
   while(w.time<p.canTravel)w.tick()
   w.card(p,cardUntil)
   w.send(p,{op:'travel',zone:40});w.tick()
   const reached=p.scene.z.id===40
   // Walk up to the first pack from the landing. Remember the original
   // spawns, so a respawn cannot make the check endless.
   const g=p.scene,pack=g.mobs.filter(q=>q.group==='first')
   let cleared=false
   for(let n=0;reached&&pack.length&&n<2700&&!p.dead;n++){
    const target=pack.find(live)
    if(!target){cleared=true;break}
    if(n%5===0){
     if(p.lock!==target.id)w.send(p,{op:'go',id:target.id})
     if(dst(p,target)<p.stat.reach*U+target.radius+16){
      const i=[0,1,2].find(k=>!(p.cool[p.book[k]]>g.t))
      if(i!==undefined)w.send(p,{op:'cast',i,...at(target)})
     }
    }
    w.tick();w.flush()
   }
   console.log(area,name,reached?'ENTER':'BLOCKED',pack.length,cleared?'PACK_CLEAR':'CHECK',Math.floor(w.time))
   if(!reached||!cleared)process.exitCode=1
   continue
  }
  const solo=area==='S3',team=solo?[hero]:[hero,...launch.slice(i+1),...launch.slice(0,i)].slice(0,7)
  const r=play(hero,area,team.length,false,{lv:solo?26:30,rank:3,up:4},0,{team,cardUntil})
  console.log(area,name,r.done?'CLEAR':'FAILED',r.seconds,r.battle,r.deaths,r.ending,r.guide)
  if(!r.done)process.exitCode=1
 }
}
