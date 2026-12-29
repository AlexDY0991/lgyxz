/** 碎影 and 连斩. A pack that wakes spills the shadows it carries: small, quick,
 * gone in a blow or two, worth nothing by themselves. They are there so that a
 * wide skill has something to be wide for. Whoever keeps cutting keeps the
 * count going, and every tenth cut rings a bell that throws the rest back.
 *
 * They never hold anything up: a door, a wave or a quest counts the pack, not
 * its shadows, and they fall apart when the last of the pack does. */
import {U,S,dst,dir,step,clamp} from './core.js'
import {live,closest,animate} from './combat.js'
import {TUNE} from './tune.js'
import {bands} from './world.js'

export const SHADE='shard',RUSH=5,RING=10,REACH=5.6*U
/** Colour of the shadows' edge, by the kind of place. */
export const TINTS=['#ffb35c','#7fdcff','#b79aff','#9be08a','#ff7f6a']
const tintOf=z=>({R1:3,R2:1,R3:0})[z.region]??(z.mood==='sea'?1:z.mood==='snow'?1:z.mood==='sun'?0:2)
const flock=g=>g.mobs.filter(v=>v.shard&&live(v))

/** How many a pack carries. None where the fight is scripted by itself. */
export function brood(g,pack){
 const z=g.z
 if(!g.world.swarm||z.trial||z.id===8||pack.id==='first')return 0
 if(z.dungeon)return (z.party?3+Math.min(5,Math.max(g.size,TUNE.raidMin)):TUNE.brood)+(pack.chief?1:0)-(pack.id.endsWith('+')?2:0)
 return bands[z.id]?TUNE.broodField:0
}
/** The pack has seen somebody: out they come, in a ring round their carrier. */
export function spill(g,e,target){
 const all=flock(g),n=Math.min(e.nest,60-all.length,TUNE.broodMax-all.filter(v=>v.aggro===target?.id).length)
 e.nest=0
 if(n<=0||!target)return
 g.fx('nova',e,{c:TINTS[tintOf(g.z)],r:24,flash:.16,silent:true})
 for(let i=0;i<n;i++){
  const a=dir(e,target)+(i-(n-1)/2)*(5/n)+(g.rng()-.5)*.4,r=20+g.rng()*16
  const v=g.spawn('shade',e,e.group+'~');v.shard=true;v.model=SHADE+tintOf(g.z);v.lv=e.lv
  v.aggro=target.id;v.radius=4;v.turn=g.rng()<.5?-1:1;v.biteAt=g.t+1.1+g.rng()*1.2;v.pace=39+g.rng()*13
  g.impel(v,step(e,a,r+4),r,.34+g.rng()*.12,.9)
 }
}
/** 首领时刻, the fight's side of src/spotlight.js: a boss steps forward, turns
 * at half health, falls. */
export const beat=(g,e,name)=>{if(!g.trial)g.fx('beat',e,{beat:name,kind:e.kind,name:e.name})}
/** Half its health gone: it holds its breath for a moment, and where nothing
 * else hangs on who is hit, it spills shadows as a pack does. */
const spills=new Set([3,4,6,7])
export function halfway(g,e,target){
 e.turned=true;e.speed=0;e.attackAt=Math.max(e.attackAt,g.t)+1.3
 beat(g,e,'turn')
 g.fx('nova',e,{c:TINTS[tintOf(g.z)],r:74,flash:.4,shake:1.1,silent:true})
 if(spills.has(g.z.id)&&!g.trial){e.nest=brood(g,{id:'boss'});if(e.nest)spill(g,e,target)}
}
/** One shadow's turn: run in, circle, and nip when nobody else just did. */
export function tickShade(g,e,dt){
 const t=g.t
 if(!e.fadeAt&&!g.groupAlive(e.group.slice(0,-1)))e.fadeAt=t+.25+g.rng()*.9
 if(e.fadeAt&&t>=e.fadeAt)return fade(g,e)
 let p=g.players.find(q=>q.id===e.aggro&&live(q)&&!q.duel)
 if(!p||dst(p,e)>260)p=closest(g.players,e,260,q=>live(q)&&!q.duel)
 if(!p){e.speed=0;e.fadeAt??=t+.4+g.rng();return}
 e.aggro=p.id
 if(e.nip){
  if(t<e.nip)return
  e.nip=0;e.biteAt=t+1.6+g.rng()
  if(dst(e,p)<19&&!(p.invuln>t))g.hurt(p,e,TUNE.nip,{physical:true})
  return
 }
 const d=dst(e,p),slow=e.slowUntil>t?1-e.slow:1
 if(d>17){
  // Not all along one line: each comes in a little to its own side.
  const a=dir(p,e)+e.turn*clamp((d-17)/90,0,.7),to={x:p.x+Math.sin(a)*12,y:p.y+Math.cos(a)*12*S}
  g.chase(e,g.grid.clear(e,to)?to:p,e.pace*slow,dt,1);return
 }
 if(t>=e.biteAt&&!(p.nippedAt>t)){
  p.nippedAt=t+.36;e.nip=t+.44;e.a=dir(e,p);e.speed=0;animate(e,'wind',t,.44);return
 }
 const a=dir(p,e)+e.turn*1.1*dt,to={x:p.x+Math.sin(a)*16,y:p.y+Math.cos(a)*16*S}
 g.grid.move(e,to.x-e.x,to.y-e.y);e.a=dir(e,p);e.speed=14
}
/** It breaks. No loot, no experience, nothing counted but the cut itself. */
export function fade(g,e,by){
 if(e.dead)return
 g.cancel(e);e.dead=true;e.hp=0;e.deadAt=g.t-1.5;e.speed=0
 const note=by?.player?cut(g,by):undefined
 g.fx('death',e,{who:e.id,small:true,c:TINTS[+e.model.slice(SHADE.length)||0],r:12,note,...(by?.player?{source:by.id,a:dir(by,e)}:{silent:true})})
}
/** Counts one more for this hero and says which note of the ten it was. */
export function cut(g,p){
 if(!g.world.swarm||p.bot||p.duel||!p.player)return undefined
 const t=g.t,s=p.rush=p.rush?.until>t?p.rush:{n:0}
 s.n++;s.until=t+RUSH;p.bestRush=Math.max(p.bestRush||0,s.n)
 // For the page at the end of the trip: how many fell, and the longest run.
 if(g.run){const k=(g.run.cuts??={})[p.id]??={n:0,best:0};k.n++;k.best=Math.max(k.best,s.n)}
 const note=(s.n-1)%RING
 if(note===RING-1){const n=s.n;g.after(.18,()=>ring(g,p,n),p)}
 return note
}
/** 连斩钟鸣: harder the longer the run, up to the fiftieth cut. */
function ring(g,p,n){
 if(!live(p)||p.scene!==g)return
 const k=Math.min(5,n/RING),c='#ffd68a'
 g.fx('nova',p,{c,r:REACH,flash:.32,shake:.55,source:p.id,peal:k})
 g.fx('number',p,{text:'连斩 '+n+' · 钟鸣',c,style:'word',who:p.id})
 for(const v of g.foes(p).filter(v=>live(v)&&!v.dummy&&dst(v,p)<=REACH+v.radius)){
  g.hit(p,v,.7+.12*k,null,'mark')
  if(live(v)&&!v.boss&&!v.elite&&!v.player&&!v.cast&&!v.dash)g.impel(v,step(v,dir(p,v),20),16,.2,.12)
 }
 if(p.hp<p.mhp)g.heal(null,p,p.mhp*.03,true)
 for(const key of p.book.slice(0,3))if(p.cool[key]>g.t)p.cool[key]-=1
}
export const rushView=(g,p)=>p.rush?.until>g.t&&p.rush.n>2?{n:p.rush.n,left:Math.round((p.rush.until-g.t)*100)/100}:undefined
