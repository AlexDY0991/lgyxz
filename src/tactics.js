/** Server-side decisions only. Use projected world distances and never ask
 * the pathfinder to route around a wall for an optional reposition. */
import {dir,dst,step,raidRole} from './core.js'
import {seatOf} from './styles.js'

const interest=(entry,t)=>entry?entry.value*2**((entry.t-t)/6):0
export function credit(mob,hero,damage,t){
 // Scripted minigames (including the Rift) keep their original aggro rules.
 if(mob.scene.play){
  mob.threat.set(hero.id,(mob.threat.get(hero.id)||0)+damage)
  return
 }
 const value=interest(mob.threat.get(hero.id),t)+damage
 mob.threat.set(hero.id,{value,t})
}

// Keep the current target unless another participant has a clear lead.
// Damage from a player who stopped attacking loses half its weight in 6s.
export function focus(g,e,current,live){
 if(g.play){
  let best=null,high=-1
  for(const p of g.players)if(live(p)){
   const score=((e.threat.get(p.id)||0)*.32+76)/(35+dst(p,e))+(raidRole(seatOf(p))==='坦克'?.8:0)
   if(score>high){high=score;best=p}
  }
  return best
 }
 if(current&&g.t<e.reconsider)return current
 e.reconsider=g.t+.5
 let best=null,high=-1
 for(const p of g.players){
  if(!live(p))continue
  const d=dst(e,p),entry=e.threat.get(p.id)
  if(!e.boss&&p!==current&&(!entry||g.t-entry.t>8||d>145||!g.grid.clear(e,p)))continue
  const tank=raidRole(seatOf(p))==='坦克'
  const score=(76+interest(entry,g.t))*(tank?1.55:1)/(95+d)
  const weighted=p===current?score*1.22:score
  if(weighted>high){high=weighted;best=p}
 }
 if(best!==current)e.reconsider=g.t+1.6
 return best
}

const brawler=e=>e.style==='slash'||e.style==='leap'||e.style==='fan'
function valid(g,e,target,q){
 return (e.free||dst(q,e.home)<232)&&g.grid.clear(e,q)&&g.grid.clear(q,target)
}

// Inside a column keep the direct route. Outside attackers take a free shoulder
// on the way in. Reserve the destination so a third foe takes the other side.
export function shoulder(g,e,target,d,reach){
 if(!brawler(e)||d>80||d<15||!g.grid.clear(e,target))return null
 if(e.lane?.id===target.id&&g.t<e.lane.until){
  const q=e.lane.point
  return q&&dst(q,target)<reach&&valid(g,e,target,q)?q:null
 }
 const lane=e.lane={id:target.id,until:g.t+.55,point:null}
 const peers=[],r=Math.min(reach-4,26),angle=dir(target,e)
 let left=false,right=false
 for(const m of g.mobs){
  if(m===e||m.aggro!==target.id||m.dead||m.gone||!brawler(m)||dst(m,target)>82)continue
  const delta=Math.sin(dir(target,m)-angle)
  if(Math.abs(delta)<.02?m.id<e.id:delta<0)left=true
  else right=true
  const point=m.lane?.id===target.id&&g.t<m.lane.until&&m.lane.point
  if(point)peers.push(point)
  else if(dst(m,target)<reach)peers.push(m)
  else peers.push(step(target,dir(target,m),r))
 }
 if(!peers.length||left&&right)return null
 const front=step(target,angle,r)
 const space=q=>peers.reduce((a,m)=>Math.min(a,dst(q,m)),40)
 let score=space(front)
 if(score>=19)return null
 const side=left?1:-1
 for(const offset of [.86,1.35,.5]){
  const q=step(target,angle+side*offset,r),room=space(q)-Math.abs(offset)*3
  if(room<score+2||!valid(g,e,target,q))continue
  lane.point=q;score=room
 }
 return lane.point
}

// Prefer a full stride away. At a wall try a diagonal, then a shorter step.
// The whole segment and the next shot must both have line of sight.
export function retreat(g,e,target){
 const a=dir(target,e),d=dst(e,target)
 for(const r of [32,18]){
  for(const offset of [0,.68,-.68,1.26,-1.26,1.57,-1.57]){
   const q=step(e,a+offset,r)
   if(dst(q,target)>d+4&&valid(g,e,target,q))return q
  }
 }
 return null
}
