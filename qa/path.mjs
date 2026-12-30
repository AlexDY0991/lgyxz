import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { Grid,follow } from '../src/nav.js'
import '../src/lands.js'
import { zones,nav } from '../src/world.js'
import { dst,seedRng,MW,MH,code } from '../src/core.js'

// Small steps, long dashes and path smoothing must all respect solid corners.
const corner=new Grid({id:'corner',spawn:[13,13],w:36,h:36,floors:[[0,0,36,0,36,36,0,36]],
 block:[[15,12,18,12,18,15,15,15],[12,15,15,15,15,18,12,18]]})
for(const sign of [-1,1]){
 const a={x:15-1.5*sign,y:15-1.5*sign},b={x:15+1.5*sign,y:15+1.5*sign}
 assert(!corner.clear(a,b)&&corner.path(a,b).length>1)
 for(const slide of [true,false]){
  const unit={...a}
  corner.move(unit,sign*9,sign*9,slide)
  assert.equal(corner.key(unit.x,unit.y),corner.key(a.x,a.y))
 }
}
// The blocked cell is clipped for just 0.1 units between samples.
assert(!corner.clear({x:14.7,y:14.6},{x:15.7,y:15.6}))

// Find diagonally touching walls in each actual map. Test both directions
// with player sliding and with the straight movement used for knockback.
let cornerChecks=0
function checkCorners(g){
 const {W,cells}=g
 for(let i=W;i<cells.length;i++){
  if(!cells[i]||cells[i-W])continue
  for(const side of [-1,1]){
   const j=i-W+side
   if(!cells[j]||cells[i+side])continue
   for(const [from,to] of [[i,j],[j,i]]){
    const a=g.center(from),b=g.center(to)
    assert(!g.clear(a,b),'clear through corner in zone '+g.limit)
    for(const slide of [true,false]){
     const unit={...a}
     g.move(unit,b.x-a.x,b.y-a.y,slide)
     assert.notEqual(g.key(unit.x,unit.y),to,'crossed corner in zone '+g.limit)
     cornerChecks++
    }
   }
  }
 }
}
let total=0, failures=0
const rnd=seedRng(1312)
for(let z of Object.values(zones)){
 let g=nav(z.id),worst=0,issues=0,tries=0
 checkCorners(g)
 const art=code(z.art||z.id)
 const check=k=>assert(existsSync(new URL('../public/'+k+'.webp',import.meta.url)),z.id+' missing '+k)
 if(z.base)assert.equal(art,code(zones[z.base].art||z.base),'base plate for '+z.id)
 check('map'+art)
 if(!z.big)check('land'+art)
 else for(let c=0;c<g.MW/MW;c++)for(let r=0;r<g.MH/MH;r++)check('land'+art+'_'+c+'_'+r)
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
 // Retain the historical samples and also cover the full extent of tiled maps.
 const wide=seedRng(1312+z.id)
 for(let i=0;i<(z.big?96:48);i++){
  const p=i<48?g.nearest(rnd()*MW,rnd()*MH):g.nearest(wide()*g.MW,wide()*g.MH)
  walk(fr,p);fr=p
 }
 console.log(z.id,z.name,g.count+' cells',tries+' routes',issues+' issues',Math.round(worst*2.8/61)+'s')
 total+=tries;failures+=issues
}
console.log(cornerChecks+' diagonal movement checks')
console.log(total+' navigation tests, '+failures+' failures')
assert.equal(failures,0)
