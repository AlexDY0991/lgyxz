import { strict as assert } from 'node:assert'
import { zones,nav } from '../src/world.js'
import { follow } from '../src/nav.js'
import { dst,seedRng } from '../src/core.js'

let total=0, failures=0
const rnd=seedRng(1312)
for(let z of Object.values(zones)){
 let g=nav(z.id),worst=0,issues=0,tries=0
 const spawn={x:z.spawn[0],y:z.spawn[1]}
 const points=z.points.concat(z.packs)
 let fr=spawn
 const walk=(fr,p)=>{
  assert(g.open(fr.x,fr.y)&&g.open(p.x,p.y),'Off floor '+z.id+' '+p.id)
  let path=g.path(fr,p),walker={...fr},moves=0
  // Steps, not a promise of speed: the far end of a large map is 110 s away.
  for(;path.length&&moves<(z.big?3000:1800);moves++)if(follow(g,walker,path,2.8)===0&&path.length)break
  if(dst(walker,p)>3){
   if(issues<2)console.log('Stuck',z.id,p.id,walker.x,walker.y,path[0])
   issues++
  }
  worst=Math.max(worst,moves);tries++
 }
 for(let p of points){walk(spawn,p);walk(fr,p);fr=p}
 for(let i=0;i<48;i++){
  const p=g.nearest(rnd()*900,rnd()*600)
  walk(fr,p);fr=p
 }
 console.log(z.id,z.name,g.count+' cells',tries+' routes',issues+' issues',Math.round(worst*2.8/61)+'s')
 total+=tries;failures+=issues
}
console.log(total+' navigation tests, '+failures+' failures')
assert.equal(failures,0)
