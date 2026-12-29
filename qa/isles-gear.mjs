/** Separate traversal geometry from the encounter cost at each pack.
 * Start one healthy party of one per sample, never weaken the monsters. */
import assert from 'node:assert/strict'
import {debut,JOINS,heroes,seedRng,U,dst} from '../src/core.js'
import {nav,zones,packLevels} from '../src/world.js'
import {follow} from '../src/nav.js'
import {at,live} from '../src/combat.js'
import {Game} from '../src/game.js'
import {geared} from './runs.mjs'
const z=zones[40],g=nav(40),lv=packLevels(z),roster=debut.filter(h=>!JOINS[h])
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
 const tier=[21,23,25,26,30].find(l=>l>=lv[pack.id])
 for(const hero of roster){
  const w=new Game({online:true,rng:seedRng(747+hero)})
  const p=w.join(geared(hero,tier,2,0))
  w.card(p,Date.now()+86400000)
  w.send(p,{op:'travel',zone:40});w.tick()
  const b=p.scene,group=b.mobs.filter(q=>q.group===pack.id)
  assert.equal(b.z.id,40);assert.ok(group.length,pack.id)
  b.leave(p);b.enter(p,start)
  for(let i=0;i<2700&&!p.dead;i++){
   const m=group.find(live)
   if(!m)break
   if(i%5===0){
    if(p.lock!==m.id)w.send(p,{op:'go',id:m.id})
    if(dst(p,m)<p.stat.reach*U+m.radius+16){
     const slot=[0,1,2,3].find(j=>!(p.cool[p.book[j]]>b.t))
     if(slot!==undefined)w.send(p,{op:'cast',i:slot,...at(m)})
    }
   }
   w.tick();w.flush()
  }
  console.log([pack.id,tier,heroes[hero-1].name,p.dead?'down':group.some(live)?'timeout':'clear',Math.floor(w.time)].join('\t'))
 }
}
