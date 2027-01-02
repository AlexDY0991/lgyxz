import {dst} from './core.js'
import {glowAt,star,px} from './ink.js'

export const impact=.32
const gems={
 bless:{tone:'#ffda83',ink:'#40200d',fire:'#ff941f',rim:'#fff6b1'},
 soul:{tone:'#dcc3ff',ink:'#251644',fire:'#965bff',rim:'#e9edff',soul:true}
}

// A glass edge, without the descending half-frequency knock of a bell.
// Keep the sustained energy in the upper midrange, the bright overtones short.
export function ringStone(bells,kind,delay=0){
 const strike=(hz,at,gain)=>{
  const mode=(ratio,duration,level,rise=.0015)=>bells.voice(hz*ratio,duration,gain*level,at,'sine',hz*ratio,rise)
  bells.voice(6400,.031,.036*gain,at,'wind',4800,.0009)
  mode(1,1.52,.149)
  mode(1.0021,1.15,.043,.006)
  mode(1.996,.44,.057)
  mode(2.617,.19,.023)
  mode(3.07,.092,.012)
 }
 if(kind==='bless')strike(2240,delay,1)
 else if(kind==='soul'){strike(1990,delay,.84);strike(2650,delay+.165,.74)}
}

// A short metallic edge for equipment. Keep the higher glass register for gems.
export function ringGear(bells,rank){
 const bright=rank===4,hz=bright?1510:1160
 bells.voice(4200,.038,.024,0,'wind',2200,.001)
 bells.voice(hz,bright?.83:.42,.073,0,'sine',hz*.998,.002)
 bells.voice(hz*1.68,.21,.026,.003,'sine',hz*1.67,.001)
 if(bright)bells.voice(hz*1.004,.7,.033,.016,'sine',hz*1.003,.008)
}

// Consume only the owner's existing snapshots and loot events. No new
// reward messages, inventory inference, or timers that outlive a scene.
export class StoneDrops{
 constructor(){this.reset()}
 reset(){
  this.frame=null;this.live=new Map();this.recent=new Map()
  this.gear=new Map();this.last={};this.trails=[];this.handled=new Set()
 }
 step(f,queue,bells,now,enabled,beat){
  this.handled.clear()
  const prev=this.frame
  const fresh=prev&&prev.zone===f.zone&&prev.scene===f.scene&&prev.me.id===f.me.id&&f.t>=prev.t&&f.t-prev.t<1
  if(!fresh)this.reset()
  const ring=(s)=>{
   if(!s.ready)return
   s.ready=false
   const kind=s.drop.item.material
   if(!enabled||now-this.last[kind]<450||dst(f.me,s.drop)>205)return
   const last=this.last[kind==='bless'?'soul':'bless']
   ringStone(bells,kind,Math.max(0,((last??-Infinity)+110-now)/1000))
   this.last[kind]=now
  }
  if(this.frame!==f){
   this.frame=f;this.at=now
   for(const [id,t] of this.recent)if(f.t-t>2)this.recent.delete(id)
   const next=new Map(),gear=new Map()
   for(const d of f.drops||[]){
    const kind=d.item.material
    if(!kind&&d.item.rank>=3){
     if(this.gear.has(d.id))gear.set(d.id,this.gear.get(d.id))
     else if(fresh&&enabled&&f.t-d.start<.46&&!this.recent.has(d.id)){
      const show=beat?.beat==='fell'?beat.at+1500:0
      gear.set(d.id,{drop:d,show})
     }
     this.recent.set(d.id,f.t)
     continue
    }
    if(kind!=='bless'&&kind!=='soul')continue
    const ready=fresh&&enabled&&f.t-d.start<.55&&!this.recent.has(d.id)
    const wait=beat?.beat==='fell'?Math.max(0,beat.at+1500-now):0
    next.set(d.id,this.live.get(d.id)||{drop:d,ready,show:ready&&wait?now+wait:0,gem:gems[kind]})
    this.recent.set(d.id,f.t)
   }
   for(const ev of queue){
    if(ev.type!=='loot'||ev.source!==f.me.id||!ev.to)continue
    // The receipt names its drop. Never put a flight on anything else, or
    // on a stone that merely went out of sight.
    if(!fresh)continue
    const s=this.live.get(ev.drop)
    if(!s||next.has(s.drop.id))continue
    ring(s)
    if(enabled){
     this.handled.add(ev)
     this.trails.push({ev,gem:s.gem,start:now})
    }
   }
   this.live=next;this.gear=gear
  }
  this.trails=this.trails.filter(t=>enabled&&now-t.start<460)
  for(const s of this.live.values()){
   s.age=Math.min(f.t-s.drop.start+Math.min(.12,(now-this.at)/1000),s.show?(now-s.show)/1000:Infinity)
   if(!enabled)s.ready=false
   if(s.age>=impact)ring(s)
  }
  // One accent per cluster, with gems taking priority. Receipts still
  // trigger the original pickup sound even if auto-loot beat the fall.
  let rank=0
  for(const [id,{drop,show}] of this.gear){
   if(enabled&&(f.t-drop.start<.46||show&&now<show+460))continue
   this.gear.delete(id)
   if(enabled&&dst(f.me,drop)<=205)rank=Math.max(rank,drop.item.rank)
  }
  if(rank&&['bless','soul','gear'].every(k=>!(now-this.last[k]<480))){
   ringGear(bells,rank);this.last.gear=now
  }
  this.now=now
 }
 landed(s,motion){return !motion||s.age>=impact}
 flights(g,pos,danger,big){
  for(const t of this.trails) returning(g,t.gem,pos(t.ev.x,t.ev.y),pos(t.ev.to.x,t.ev.to.y),(this.now-t.start)/460,danger,big)
 }
}

function returning(g,gem,from,to,k,danger,big){
 g.save()
 g.globalCompositeOperation='lighter'
 const size=big?1:.72
 if(danger)g.globalAlpha*=.26
 for(let i=6;i>=0;i--){
  const q=px(k-i*.029),p=q*q*(3-2*q)
  const x=from[0]+p*(to[0]-from[0]),y=from[1]+p*(to[1]-from[1])-size*(34+p*28+74*Math.sin(q*Math.PI))
  const r=(1-i/7)*px((1-k)*5)*size
  glowAt(g,gem.fire,x,y,25*r,.72)
  star(g,x,y,r*14,gem.rim,k*2.4)
 }
 g.restore()
}
