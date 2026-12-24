/** Small helpers every scripted floor needs: who is there, what stands in
 * the way, and rings painted on the floor. Every function takes the scene. */
import {dst,step} from './core.js'
import {live,at,closest,inside} from './combat.js'

export const GOLD='#ffcb78',SKY='#77def6',RED='#f26041',PALE='#cfe0ff',MINT='#7fe9b1',FIRE='#ff9b5e',SAND='#e8bd74'
export const here=g=>g.players.filter(p=>live(p)&&!p.disconnected)
export const named=p=>p.alias||p.name
export const foes=(g,o,r)=>g.mobs.some(v=>live(v)&&!v.dummy&&dst(v,o)<r)
/** A place to stand on, painted on the floor. k: how full, n: heroes in it. */
export const mark=(g,o,r,c,more)=>({id:g.id(),source:0,start:g.t,end:g.t+1e6,shape:'mark',support:true,...at(o),r,c,k:0,...more})
export const keep=(g,h)=>{if(!g.threats.includes(h))g.threats.push(h);return h}
export const drop=(g,list)=>{g.threats=g.threats.filter(h=>!list.includes(h))}
export const spot=([x,y],more)=>({x,y,...more})
/** Nobody left to fight and nobody on the way. */
export const quiet=g=>!g.mobs.some(v=>live(v)&&!v.dummy)&&!(g.pendingWaves>0)
export const packUp=(g,id)=>g.groupAlive(id)||g.groupAlive(id+'+')
export const chiefOf=g=>g.mobs.find(v=>live(v)&&v.chief)
export const nearFoe=(g,p)=>closest(g.mobs.filter(v=>live(v)&&!v.dummy),p,Infinity)
export const crowd=g=>g.mobs.filter(v=>live(v)&&!v.dummy).length
export const pick=(g,list)=>list[Math.floor(g.rng()*list.length)]
export const shuffle=(g,list)=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(g.rng()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
/** A few more of them, from this side; never so many that it is a flood. */
export const wave=(g,o,kinds,most=9)=>{if(crowd(g)<most)g.addWave(o,kinds)}
/** The lieutenant walks in a moment after the task is done. */
export const call=(g,id,line,sec=2.6)=>g.after(sec,()=>{const p=closest(g.players,g.z.packs.find(b=>b.id===id),Infinity)||g.players[0];if(!p)return;g.wake(id,p);g.announce(line)})
/** Something comes over the whole floor: only the safe rings hold. */
export function sweepAll(g,sec,rings,ratio,c,after){
 const o=g.players[0]||spot(g.z.spawn),h={id:g.id(),source:0,start:g.t,end:g.t+sec,shape:'all',...at(o),r:229,safeList:rings,c}
 g.threats.push(h)
 g.after(sec,()=>{for(const p of here(g))if(!rings.some(s=>inside(p,s,s.r)))g.hurt(p,null,ratio,{dot:true});after?.()})
 return h
}
/** The three lines every task ends with: beat the lieutenant, then whoever is
 * left, then the way is open. null while the task itself is still to do. */
export function closing(s,p,g,done,after){
 const chief=chiefOf(s)
 if(chief)return g('击败 '+chief.name,'他倒下，门就开了',chief)
 if(!done)return null
 return s.flags[after]?g('击退增援','全部打倒后出口开启',nearFoe(s,p)):g('有人被惊动了','守着这一层的人来了',null)
}
/** Along a list of corners: where somebody is after walking this far. */
export function lengths(T){const far=[0];for(let i=1;i<T.length;i++)far.push(far[i-1]+dst(T[i-1],T[i]));return far}
export function along(T,far,d){
 let i=1;while(i<T.length-1&&d>far[i])i++
 const u=Math.max(0,Math.min(1,(d-far[i-1])/(far[i]-far[i-1]||1))),p=T[i-1],q=T[i]
 return {x:p.x+(q.x-p.x)*u,y:p.y+(q.y-p.y)*u}
}
export const rim=(o,a,r)=>step(o,a,r)
