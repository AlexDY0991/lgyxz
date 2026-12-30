import assert from 'node:assert/strict'
import {themeFor,hot} from '../src/regions.js'
import {zones,nav,closed} from '../src/world.js'
import {surface} from '../src/impact-art.js'
import {Game} from '../src/game.js'
import {createProfile} from '../src/loot.js'
import {readProfile} from '../src/saves.js'

for(const [key,ids] of Object.entries({
 field:[1],dusk:[112],night:[113],harbour:[8],tide:[3,11,13,24],
 throne:[7,12,14,25,26,27],snow:[52],sand:[53],rift:[70],base:[30,31,68,69]
})){
 for(const id of ids){
  const z=zones[id],theme=themeFor(z)
  assert.equal(theme.id,key)
  if(key!=='base'){
   assert.equal(theme.light.length,6)
   assert.equal(hot(z),key==='throne')
  }
 }
}
for(const [id,kind] of [[113,'stone'],[53,'sand'],[52,'frost'],[3,'stone'],[13,'stone'],[70,'stone'],[7,'cinder'],[25,'cinder']])
 assert.equal(surface(zones[id],...zones[id].spawn),kind)
const port=nav(8)
for(let y=1.5;y<600;y+=3)for(let x=1.5;x<900;x+=3){
 if(port.open(x,y))assert.equal(surface(zones[8],x,y),'stone','wet board '+x+' '+y)
}
assert.equal(surface(zones[8],664,424),'water')
for(const [x,y] of [[641,466],[685,306],[722,373]]){
 const a={x:590,y:372},b={x,y}
 assert(port.open(x,y)&&port.path(a,b).length&&port.path(b,a).length)
}
for(const [id,x,y] of [[8,643.5,436.5],[52,570,2030]]){
 const grid=nav(id),z=zones[id],start={x:z.spawn[0],y:z.spawn[1]}
 assert(!grid.open(x,y))
 for(const point of z.points){
  assert(grid.open(point.x,point.y)&&grid.path(start,point).length,id+' '+point.id)
 }
 const hero=createProfile(1,true,'旧营地')
 hero.pos={zone:id,x,y,m:1}
 if(id===52)assert.equal(new Game({online:true,preview:true}).join(readProfile(JSON.parse(JSON.stringify(hero)))).scene.z.id,closed.has('P4')?1:52)
 const game=new Game({online:id===8,preview:id===52})
 const back=game.join(readProfile(JSON.parse(JSON.stringify(hero))))
 assert.equal(back.scene.z.id,id)
 assert(grid.open(back.x,back.y)&&Math.hypot(back.x-x,back.y-y)<32)
}
console.log('PASS region lights, impact surfaces, dry quays, pier routes, snow camp and old coordinates')
