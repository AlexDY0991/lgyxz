/** What the great ones of the main story do. Every move is a picture on the
 * ground first and a blow after it, so it can be read, and dodged. */
import {dir,dst,step} from '../core.js'
import {ray} from '../combat.js'
import {disk,bar,fan,ring} from '../encounters.js'

/** Runs a straight line. Something solid in the way (posts) stops it cold. */
export const charge=({posts=()=>[],crash=()=>{},len=170,r=17,time=1.3,harm=.16,rest=1.5,name='冲撞'}={})=>(g,e,p)=>{
 const a=dir(e,p),to=step(e,a,Math.min(dst(e,p)+64,len))
 g.strikeWind(e,time,name,false,[bar(e,to,r,{cue:'rush'})],h=>{
  g.harmful(e,h,harm,{physical:true,stun:.35})
  const hit=posts().filter(b=>dst(e,b)>14&&ray(b,e,to)<r+13).sort((u,v)=>dst(e,u)-dst(e,v))[0]
  const loc={x:e.x,y:e.y},goal=hit?step(e,a,Math.max(6,dst(e,hit)-16)):to
  g.grid.move(loc,goal.x-e.x,goal.y-e.y,false)
  g.impel(e,loc,dst(e,loc),.32,.06)
  if(hit)g.after(.34,()=>{if(!e.dead)crash(hit,e)},e)
 },rest)
}
/** Down for a while, and soft. */
export function topple(g,e,sec=3.2){
 g.cancel(e);e.stagger=g.t+sec;e.attackAt=g.t+sec+.8
 g.fx('nova',e,{c:'#ffd08a',r:56,flash:.35,shake:.7});g.fx('number',e,{text:'破绽',style:'word',c:'#ffd08a'})
}
export const slam=({r=36,time=1.15,harm=.14,rest=1.1,name='重踏'}={})=>(g,e,p)=>
 g.strikeWind(e,time,name,false,[disk(p,r,{follow:p.id,freeze:g.t+time*.6})],h=>g.harmful(e,h,harm,{physical:true}),rest)
export const sweep=({r=84,angle=1.05,time=1.1,harm=.14,rest=1.1,name='横扫'}={})=>(g,e,p)=>
 g.strikeWind(e,time,name,false,[fan(e,p,r,angle)],h=>g.harmful(e,h,harm,{physical:true}),rest)
/** Safe only right beside it. */
export const halo=({r=120,inner=38,time=1.7,harm=.16,rest=1.3,name='回环'}={})=>(g,e)=>
 g.strikeWind(e,time,name,false,[ring(e,r,inner)],h=>g.harmful(e,h,harm),rest)
/** Several places at once, one of them under the hero. */
export const rain=({n=5,r=27,spread=92,time=1.4,harm=.12,rest=1.2,name='坠落'}={})=>(g,e,p)=>{
 const marks=[disk(p,r)]
 for(let i=0;i<n-1;i++)marks.push(disk(step(p,i/(n-1)*6.283+g.world.rng(),46+g.world.rng()*(spread-46)),r))
 g.strikeWind(e,time,name,false,marks,h=>g.harmful(e,h,harm),rest)
}
/** Lines out of itself, like the spokes of a wheel; the gaps are safe. */
export const spokes=({n=5,len=170,r=12,time=1.5,harm=.14,rest=1.2,name='裂光'}={})=>(g,e,p)=>{
 const a=dir(e,p);g.strikeWind(e,time,name,false,Array.from({length:n},(_,i)=>bar(e,step(e,a+i/n*6.283,len),r)),h=>g.harmful(e,h,harm),rest)
}
/** Breath over half the ground, first one side and then the other. */
export const breath=({r=190,angle=1.25,time=1.5,harm=.17,rest=1.6,name='吐息'}={})=>(g,e,p)=>
 g.strikeWind(e,time,name,false,[fan(e,p,r,angle)],h=>{
  g.harmful(e,h,harm);const a=dir(e,p)
  g.after(.25,()=>{if(!e.dead&&!(e.stagger>g.t)&&!g.world.lines)g.strikeWind(e,1.15,name,false,[fan(e,step(e,a+1.9,60),r,angle)],q=>g.harmful(e,q,harm),rest)},e)
 },2.4)
