// Confirmed casts only. Keep the current world, actor animations and HUD live.
const linked=new Set(['H04X','H10X','H11X'])
export function castView(state,f,events,now,blocked){
 const p=f.me
 const stop=()=>{state.active=null;return null}
 if(blocked||p.dead||p.stun||p.dash||p.pose==='dodge'||f.threats?.length||f.boss||f.duel||f.trial||f.pk?.on||f.pk?.busy)return stop()
 if(!state.active&&!(now<state.next)){
  const event=events.find(e=>e.type==='cast'&&e.source===p.id&&(/^H\d\dR$/.test(e.key)||linked.has(e.key)))
  if(!event)return null
  const pair=linked.has(event.key)
  const heavy=event.key==='H12R'&&event.way===1
  const lens=event.way==null?null:heavy?cleave:lenses[event.key]
  const dx=(event.to?.x??p.x)-p.x,dy=(event.to?.y??p.y)-p.y
  const span=Math.max(85,Math.hypot(dx,dy))
  if(pair&&(event.ally==null||event.ally===p.id))return null
  state.active={start:now,id:p.id,scene:f.scene,zone:f.zone,ally:pair?event.ally:null,
   aim:/^H(02|08|13)R$/.test(event.key)?event.to:null,lens,vector:[dx/span,dy/span],
   echo:event.key==='H07R'||event.key==='H12R'&&!event.way}
 }
 const shot=state.active
 if(!shot)return null
 const t=(now-shot.start)/700
 if(t<0||t>=1||shot.id!==p.id||shot.scene!==f.scene||shot.zone!==f.zone)return stop()
 const q=shot.ally==null?p:f.units.find(u=>u.id===shot.ally&&u.player&&!u.foe&&!u.dead)
 if(!q||Math.hypot(q.x-p.x,q.y-p.y)>58)return stop()
 state.next=shot.start+15000
 if(shot.lens)return signature(shot,p,t)
 const u=Math.min(1,t/.32,(1-t)/.54),k=u*u*(3-2*u)
 if(shot.aim){
  const dx=shot.aim.x-p.x,dy=shot.aim.y-p.y
  const pan=k*Math.min(.32,32/(Math.hypot(dx,dy)||1))
  return {x:p.x+dx*pan,y:p.y+dy*pan,zoom:1+k*.19}
 }
 return {x:p.x+(q.x-p.x)*k*.5,y:p.y+(q.y-p.y)*k*.5,zoom:1+k*(p===q?.32:.23)}
}

// 700 ms including the return. Keep the original 15 s gate and leave the
// ground plane fixed. Signed offsets are map units, never display pixels.
function signature(shot,p,t){
 const [peak,zoom,lift,reach]=shot.lens
 const pulse=(at,end=1)=>{
  const u=Math.max(0,Math.min(1,t/at,(end-t)/(end-at)))
  return u*u*(3-2*u)
 }
 const k=pulse(peak)
 const [dx,dy]=shot.vector
 const second=shot.echo?pulse(.7)*t*(1-k):0
 return {x:p.x+dx*reach*k,y:p.y+(dy*reach-lift)*k,zoom:1+zoom*k+second*.11}
}
// Peak time, magnification, lift and travel towards the aim point.
const cleave=[.69,.32,0,14]
const lenses={
 H07R:[.26,.22,9,0],H08R:[.44,.17,5,32],H09R:[.52,.24,16,0],
 H10R:[.49,.16,14,0],H11R:[.23,.13,5,0],H12R:[.31,.27,0,12],H13R:[.56,.16,10,33]
}
