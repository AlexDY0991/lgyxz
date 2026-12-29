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
  if(pair&&(event.ally==null||event.ally===p.id))return null
  state.active={start:now,id:p.id,scene:f.scene,zone:f.zone,ally:pair?event.ally:null,aim:/^H(02|08|13)R$/.test(event.key)?event.to:null}
 }
 const shot=state.active
 if(!shot)return null
 const t=(now-shot.start)/700
 if(t<0||t>=1||shot.id!==p.id||shot.scene!==f.scene||shot.zone!==f.zone)return stop()
 const q=shot.ally==null?p:f.units.find(u=>u.id===shot.ally&&u.player&&!u.foe&&!u.dead)
 if(!q||Math.hypot(q.x-p.x,q.y-p.y)>58)return stop()
 state.next=shot.start+15000
 const u=Math.min(1,t/.32,(1-t)/.54),k=u*u*(3-2*u)
 if(shot.aim){
  const dx=shot.aim.x-p.x,dy=shot.aim.y-p.y
  const pan=k*Math.min(.32,32/(Math.hypot(dx,dy)||1))
  return {x:p.x+dx*pan,y:p.y+dy*pan,zoom:1+k*.19}
 }
 return {x:p.x+(q.x-p.x)*k*.5,y:p.y+(q.y-p.y)*k*.5,zoom:1+k*(p===q?.32:.23)}
}
