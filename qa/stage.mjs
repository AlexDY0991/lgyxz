/** What the tests of the snow and the sands share: a crew on one floor. */
import {strict as assert} from 'node:assert'
import {existsSync} from 'node:fs'
import {Game,frameDt} from '../src/game.js'
import {seedRng,dst} from '../src/core.js'
import {zones,nav} from '../src/world.js'
import {geared} from './runs.mjs'

export const world=(region,floor,heroes=[1,4,8],seed=5)=>{
 const w=new Game({rng:seedRng(seed),online:true,preview:true,marks:false});w.preview=true
 const crew=heroes.map(h=>w.join(geared(h,20,3,5))),g=w.scene(floor,{id:'t'+floor,region,seats:heroes.length,start:0})
 for(const p of crew){p.scene?.leave(p);g.enter(p)}
 return [w,crew,g]
}
export const run=(w,crew,sec,each)=>{
 const e=crew[0].scene.boss,still=e&&!e.dead&&{x:e.x,y:e.y}
 for(let i=0;i<sec/frameDt;i++){
  if(each?.()===false)return true
  for(const p of crew)if(!p.dead)p.hp=p.mhp
  // The boss does what the test asked for, and nothing between.
  if(still&&!e.dead){e.attackAt=crew[0].scene.t+1e6;if(e.hold!==false){e.x=still.x;e.y=still.y}}
  w.tick()
 }
 return false
}
export const sweep=g=>{g.calm=true;for(const m of g.mobs)if(!m.boss){m.dead=true;m.gone=true}}
export const adds=g=>{for(const m of g.mobs)if(!m.boss&&!m.chief){m.dead=true;m.gone=true}}
export const put=(p,b)=>{p.x=b.x;p.y=b.y;p.dash=null;p.route=null}
export const press=(w,crew,g,p,id,sec=1)=>{put(p,g.point(id));w.send(p,{op:'use',id});run(w,crew,sec)}
export const said=(p,out)=>out.push(...p.mail.splice(0).map(m=>m.text||''))
/** The one who guards the way out turns up, falls, and the way is open. */
export const closes=(w,crew,g,name)=>{
 assert(!g.ready(),'the way out waits for '+name)
 assert(run(w,crew,6,()=>!g.mobs.some(v=>v.chief&&!v.dead)),name+' turns up')
 const chief=g.mobs.find(v=>v.chief&&!v.dead);assert.equal(chief.name,name);g.kill(chief,crew[0]);sweep(g);assert(g.ready())
}
/** A boss fight that has just begun; each test calls the moves it wants to see. */
export const fight=(region,floor,heroes,seed)=>{
 const [w,crew,g]=world(region,floor,heroes,seed),[x,y]=g.z.center;sweep(g);for(const p of crew)put(p,{x,y:y+70})
 g.summon(crew[0]);const e=g.boss;run(w,crew,.1);g.cancel(e);e.pose='';e.mhp=e.hp=1e9;e.stagger=0;e.shell=0
 return [w,crew,g,e]
}
export const move=(g,k,target)=>{const e=g.boss;g.cancel(e);g.threats=g.threats.filter(h=>h.source!==e.id);e.stun=0;e.step=k+1;g.play.turn(g,e,target||g.players[0])}
/** Every point, pack and mark of these floors has its painting and can be walked to. */
export const reach=(floors,marks)=>{
 for(const id of floors){
  for(const k of ['land','map'])assert(existsSync(new URL('../public/'+k+id+'.webp',import.meta.url)),k+id)
  const z=zones[id],n=nav(id),from=n.nearest(...z.spawn),xy=list=>(list||[]).map(([x,y])=>({name:'mark',x,y}))
  for(const b of [...z.points,...z.packs,...marks.flatMap(k=>xy(Array.isArray(z[k]?.[0]?.[0])?z[k].flat():z[k]))])
   assert(dst(n.nearest(b.x,b.y),b)<9&&n.path(from,n.nearest(b.x,b.y))?.length,z.name+' '+(b.name||b.id)+' '+b.x+','+b.y)
 }
}
