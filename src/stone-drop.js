import {dst} from './core.js'
import {drawCut,returning} from './stone-cut.js'

const impact=.32
const gems={
 bless:{tone:'#ffda83',ink:'#40200d',fire:'#ff941f',rim:'#fff6b1'},
 soul:{tone:'#dcc3ff',ink:'#251644',fire:'#965bff',rim:'#e9edff',soul:true}
}

// A hard contact followed by slightly detuned crystal modes. The second,
// smaller stone in the violet cluster answers after the initial strike.
export function ringStone(bells,kind,delay=0){
 const strike=(hz,at,gain)=>{
  const mode=(ratio,duration,level,rise=.002)=>bells.voice(hz*ratio,duration,gain*level,at,'sine',hz*ratio,rise)
  bells.voice(3800,.056,.088*gain,at,'wind',1230,.001)
  bells.voice(hz*.52,.16,.115*gain,at,'sine',hz*.42,.002)
  mode(1,1.96,.19)
  mode(1.003,1.28,.069,.008)
  mode(1.503,1.03,.056)
  mode(2.372,.53,.037)
  mode(3.113,.175,.017)
 }
 if(kind==='bless')strike(1318,delay,1)
 else if(kind==='soul'){strike(784,delay,.86);strike(1175,delay+.165,.79)}
}

// Consume only the owner's existing snapshots and loot events. No new
// reward messages, inventory inference, or timers that outlive a scene.
export class StoneDrops{
 constructor(){this.reset()}
 reset(){
  this.frame=null;this.live=new Map();this.recent=new Map()
  this.last={};this.trails=[];this.handled=new Set()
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
   const next=new Map()
   for(const d of f.drops||[]){
    const kind=d.item.material
    if(kind!=='bless'&&kind!=='soul')continue
    const ready=fresh&&enabled&&f.t-d.start<.55&&!this.recent.has(d.id)
    const wait=beat?.beat==='fell'?Math.max(0,beat.at+1500-now):0
    next.set(d.id,this.live.get(d.id)||{drop:d,ready,show:ready&&wait?now+wait:0,gem:gems[kind]})
    this.recent.set(d.id,f.t)
   }
   for(const ev of queue){
    if(ev.type!=='loot'||ev.source!==f.me.id||!ev.to)continue
    // The receipt has no item ID. Never substitute a flight on an
    // ambiguous pile or just because a drop went out of sight.
    if(!fresh)continue
    const matches=(prev.drops||[]).filter(d=>d.x===ev.x&&d.y===ev.y)
    if(matches.length!==1)continue
    const s=this.live.get(matches[0].id)
    if(!s||next.has(s.drop.id))continue
    ring(s)
    if(enabled){
     this.handled.add(ev)
     this.trails.push({ev,gem:s.gem,start:now})
    }
   }
   this.live=next
  }
  this.trails=this.trails.filter(t=>enabled&&now-t.start<460)
  for(const s of this.live.values()){
   s.age=Math.min(f.t-s.drop.start+Math.min(.12,(now-this.at)/1000),s.show?(now-s.show)/1000:Infinity)
   if(!enabled)s.ready=false
   if(s.age>=impact)ring(s)
  }
  this.now=now
 }
 draw(g,s,x,y,ox,oy,motion,danger,low,dock,big){
  const age=Math.max(0,s.age),k=motion?Math.min(1,age/impact):1
  const u=ox+(x-ox)*k,v=oy+(y-oy)*k-(danger?32:79)*Math.sin(Math.PI*k)
  if(!dock||k<1)drawCut(g,s.gem,u,v,motion?age-impact:2,motion,danger,low,big?1:.72)
  return k===1
 }
 flights(g,pos,danger,big){
  for(const t of this.trails) returning(g,t.gem,pos(t.ev.x,t.ev.y),pos(t.ev.to.x,t.ev.to.y),(this.now-t.start)/460,danger,big)
 }
}
