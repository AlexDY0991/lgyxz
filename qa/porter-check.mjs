/** Separate traversal geometry from the encounter cost at each pack.
 * Start one healthy party of one per sample, never weaken the monsters. */
import assert from 'node:assert/strict'
import {step,dir,heroes,seedRng,U,dst} from '../src/core.js'
import {nav,zones,packLevels} from '../src/world.js'
import {follow} from '../src/nav.js'
import {at,live,expose} from '../src/combat.js'
import {Game} from '../src/game.js'
import {geared} from './runs.mjs'
const z=zones[40],g=nav(40),lv=packLevels(z)
const hero=11
let prev={x:z.spawn[0],y:z.spawn[1]}
for(const pack of z.packs){
 const path=g.path(prev,pack),walker=at(prev)
 let start=walker
 for(let i=0;path.length&&i<3000;i++){
  if(dst(walker,pack)>35)start=at(walker)
  follow(g,walker,path,2.8)
 }
 assert.ok(dst(walker,pack)<3,'route to '+pack.id)
 prev=pack
 if(pack.id!=='porter')continue
 const tier=[21,23,25,26,30].find(l=>l>=lv[pack.id])
 for(const up of [0,2])for(const offset of [0,1,2]){
  const w=new Game({online:true,rng:seedRng(747+hero+offset)})
  const p=w.join(geared(hero,tier,2,up))
  w.card(p,Date.now()+86400000)
  w.send(p,{op:'travel',zone:40});w.tick()
  const b=p.scene,group=b.mobs.filter(q=>q.group===pack.id)
  assert.equal(b.z.id,40);assert.ok(group.length,pack.id)
  b.leave(p);b.enter(p,start)
  const counters=[p,...group].map(unit=>{
   const log={hurt:0,heal:0}
   let hp=unit.hp
   Object.defineProperty(unit,'hp',{configurable:true,get:()=>hp,set:value=>{
    // A killing blow may briefly put hp below zero. Clamping to zero isn't healing.
    const change=Math.max(0,value)-Math.max(0,hp)
    if(change<0)log.hurt-=change
    else log.heal+=change
    hp=value
   }})
   return log
  })
  const sample=()=>[p,...group].map((u,i)=>[u.name,Math.round(u.hp),Math.round(counters[i].hurt),Math.round(counters[i].heal)])
  const startTime=b.t
  console.log(heroes[hero-1].name,'Lv',tier,'+',up,'seed',747+hero+offset,sample())
  for(let i=0;i<5400&&!p.dead;i++){
   if(i===2700)console.log('90s',sample())
   const m=group.find(live)
   if(!m)break
   if(i%5===0){
    const danger=p.roll>0&&!p.dash&&b.threats.find(h=>expose(p,h)&&h.end>b.t&&h.end-b.t<=.26)
    if(danger){
     const spot=step(p,danger.to?dir(danger,danger.to)+Math.PI/2:dir(danger,p)+.55,52)
     w.send(p,{op:'roll',...at(spot)})
    }else{
     if(p.lock!==m.id)w.send(p,{op:'go',id:m.id})
     if(dst(p,m)<p.stat.reach*U+m.radius+16){
      const slot=[0,1,2,3].find(j=>!(p.cool[p.book[j]]>b.t))
      if(slot!==undefined)w.send(p,{op:'cast',i:slot,...at(m)})
     }
    }
   }
   w.tick();w.flush()
  }
  console.log("end",+(b.t-startTime).toFixed(2),sample())
  console.log([pack.id,tier,heroes[hero-1].name,p.dead?'down':group.some(live)?'timeout':'clear',Math.floor(w.time)].join('\t'))
 }
}
