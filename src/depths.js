/** How a cave of the isles behaves (caves.js has the ground).
 *
 * It is dark. A hero sees as far as the lantern on their belt; the dead mine
 * lamps can be lit with F and burn for a while for everybody. Light is seen
 * from far off: something big comes to every lamp, and it carries more. */
import {dst,step} from './core.js'
import {live} from './combat.js'
import {MINE} from './caves.js'

/** Seconds a lamp burns, then rests; before it draws somebody; how far a
 * lantern and a lamp reach (what stands outside is not even sent). */
export const LAMP={burn:75,rest:45,lure:4,own:205,reach:235}
const mob=['miner','shard','spark','lantern']
const lit=(g,b)=>b.until>g.t
export const mine={
 use(g,p,b){
  if(!b.id.startsWith('lamp'))return false
  if(lit(g,b))return g.note(p,'这盏灯还亮着')
  if(g.t<(b.cold||0))return g.note(p,'灯油还没渗上来 · '+Math.ceil(b.cold-g.t)+' 秒后能再点')
  g.channel(p,'点灯',.8,()=>{
   if(lit(g,b)||g.t<(b.cold||0))return
   b.lit=true;b.until=g.t+LAMP.burn;b.cold=b.until+LAMP.rest;b.lure=g.t+LAMP.lure;b.by=p.id
   g.fx('rise',b,{c:'#ffcf73',r:26,flash:.2});g.fx('nova',b,{c:'#ffcf73',r:70,flash:.2})
   if(!g.players.some(q=>q.lampTold===g))g.announce('灯亮了 · 有东西看见了光','','learn')
   p.lampTold=g
  })
 },
 tick(g){
  for(const b of g.points){
   if(!b.until)continue
   if(b.lure&&g.t>=b.lure){b.lure=0;drawn(g,b)}
   if(g.t>=b.until){b.lit=false;b.until=0;g.fx('smoke',b,{c:'#8a8396',r:18})}
  }
  // What came for the light goes back into the dark once nobody fights it.
  for(const v of g.mobs)if(v.drawn&&live(v)){
   if(v.aggro)v.bored=0
   else if(!lit(g,v.drawn)&&g.t>(v.bored||=g.t+12)){g.fx('smoke',v,{c:'#8a8396',r:18});g.cancel(v);v.gone=true}
  }
 },
 show(g,p,b){
  if(b.id.startsWith('lamp'))return {lit:lit(g,b),spent:g.t<(b.cold||0),marked:false}
 },
 /** Whether this hero can make somebody out. */
 sees(g,p,u){
  if(u.player||u.aggro===p.id||dst(u,p)<LAMP.own)return true
  return g.points.some(b=>lit(g,b)&&dst(b,u)<LAMP.reach)
 }
}
function drawn(g,b){
 const who=g.players.find(p=>p.id===b.by&&live(p)&&dst(p,b)<420)||g.players.find(p=>live(p)&&dst(p,b)<420)
 if(!who||g.mobs.some(v=>live(v)&&v.group===b.id))return
 const traits=['rage','ward','split','swift','burst','leech'],a=g.rng()*6.28
 for(let i=0;i<3;i++){
  const e=g.spawn(i?mob[Math.floor(g.rng()*mob.length)]:g.rng()<.5?'miner':'shard',step(b,a+(i-1)*.5,120+14*i),b.id)
  if(!i)g.crown(e,g.rng()<.12?'hoard':traits[Math.floor(g.rng()*traits.length)])
  e.home=g.grid.nearest(b.x,b.y);e.aggro=who.id;e.drawn=b
  g.fx('smoke',e,{c:'#b48cff',r:24})
 }
}
export const deepPlays={[MINE]:mine}
