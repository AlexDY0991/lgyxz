/** Every clear-all dungeon floor must end: kill whatever is standing, again
 * and again, and the exit has to open with the floor's lieutenant beaten
 * exactly once. Reinforcements may come, but they never bring him back. */
import {Game,frameDt} from '../src/game.js'
import {seedRng} from '../src/core.js'
import {zones,routes} from '../src/world.js'
import {geared} from './runs.mjs'
import {strict as assert} from 'node:assert'

let floors=0
for(const [region,list] of Object.entries(routes)){
 if(region[0]==='P')continue
 for(const id of list){
  const z=zones[id]
  if(!z.sweep)continue
  // Start a run, then put the hero straight onto this floor of it.
  const w=new Game({rng:seedRng(7+id),online:true,marks:false})
  const p=w.join(geared(1,20,2))
  w.send(p,{op:'travel',zone:list[0]})
  let g=p.scene
  if(g.z.id!==id){const next=w.scene(id,g.run);g.leave(p);next.enter(p);w.scenes.delete(g);g=next}
  assert.equal(p.scene.z.id,id,'entered '+z.name)
  let kills=0,chiefs=0
  for(let i=0;i<120/frameDt&&!g.ready();i++){
   for(const e of g.mobs.filter(v=>!v.dead&&!v.dummy)){if(e.chief)chiefs++;g.kill(e,p);kills++}
   p.hp=p.mhp;w.tick()
  }
  // A wipe while reinforcements are on the way must not lock the exit.
  if(!floors){
   const h=new Game({rng:seedRng(3),online:true,marks:false}),q=h.join(geared(1,20,2))
   h.send(q,{op:'travel',zone:id});const s=q.scene
   const first=s.mobs.find(v=>!v.chief&&!v.dummy)
   for(const e of s.mobs.filter(v=>v.group===first.group))s.kill(e,q)
   assert.ok(s.pendingWaves>0,'a wave is on the way')
   s.wipe('测试');s.resetBoss()
   for(let i=0;i<120/frameDt&&!s.ready();i++){for(const e of s.mobs.filter(v=>!v.dead&&!v.dummy))s.kill(e,q);q.hp=q.mhp;h.tick()}
   assert.ok(s.ready(),'exit opens after a wipe during reinforcements')
  }
  const total=z.packs.reduce((n,k)=>n+k.enemies.length,0)
  assert.ok(g.ready(),z.name+': exit never opened ('+kills+' kills)')
  assert.equal(chiefs,z.packs.filter(k=>k.chief).length,z.name+': lieutenant came back')
  assert.ok(kills<=total*2,z.name+': '+kills+' kills for '+total+' foes')
  floors++
 }
}
console.log('Dungeon floors:',floors,'clear-all floors end, lieutenants fall once, reinforcements are finite PASS')
