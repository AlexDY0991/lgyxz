/** 首领时刻: the three beats of a boss fight. It steps forward (meet), it turns
 * at half health (turn), it falls (fell). The world never stops for them: only
 * the camera leans over, and only the picture slows down. Whoever moves or
 * strikes while the boss steps forward has the camera back at once. */
import {clamp} from './core.js'
export const BEATS={meet:2350,turn:2300,fell:3300}
const soft=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
/** The light over the fight. Below half health the place grows darker, each in
 * its own colour; when the boss falls it brightens past what it was, and settles. */
const dusk={4:[.86,.72,.6],6:[.68,.73,.9],3:[.68,.76,.88],7:[.68,.58,.78],5:[.7,.76,.92]}
// `mood` marks a tone given here, on a frame that may well be drawn twice.
function weather(state,f,now){
 const dt=Math.min(.1,Math.max(0,(now-(state.seen||now))/1000));state.seen=now
 if(state.zone!==f.zone||state.scene!==f.scene){state.zone=f.zone;state.scene=f.scene;state.dim=state.glow=0}
 const boss=f.boss&&f.units.find(u=>u.id===f.boss),low=!!boss&&boss.hp<boss.mhp*.5
 state.dim+=((low?1:0)-state.dim)*(1-Math.exp(-dt*(low?1.5:3.4)))
 if(state.beat?.beat==='fell'&&now-state.beat.at<700)state.glow=1
 else state.glow*=Math.exp(-dt*1.1)
 if(state.dim<.01&&state.glow<.02||f.tone&&!f.mood||f.duel||f.trial)return undefined
 return (dusk[f.zone]||[.72,.68,.84]).map((v,i)=>(1+(v-1)*state.dim)*(1+state.glow*[.3,.24,.12][i]))
}
/** Reads this frame's events. Returns {near,slow}; `state.beat` is what the
 * card (ui/bosscard.js) draws. `focus` is where the camera would look anyway. */
export function spotlight(state,f,events,now,focus,{motion=true,busy=false}={}){
 for(const e of events)if(e.type==='beat'&&BEATS[e.beat])state.beat={beat:e.beat,kind:e.kind,name:e.name,x:e.x,y:e.y,at:now,scene:f.scene,zone:f.zone,gone:0,rings:0}
 const tone=weather(state,f,now),s=state.beat
 if(!s)return {tone}
 const t=now-s.at,long=BEATS[s.beat]
 if(t>=long||t<0||s.zone!==f.zone||s.scene!==f.scene){state.beat=null;return {tone}}
 // At half health the marks on the floor matter more than any camera.
 if(s.beat==='turn'||!motion||f.me.dead)return {tone}
 if(s.beat==='meet'&&!s.gone&&(busy&&t>160||f.threats?.length))s.gone=now
 if(s.gone&&now-s.gone>520){state.beat=null;return {tone}}
 // It breaks twice more after the blow, wider each time.
 const fx=[]
 if(s.beat==='fell')for(const [i,after] of [420,1150].entries())if(t>=after&&s.rings<=i){s.rings=i+1;fx.push({type:'nova',x:s.x,y:s.y,c:i?'#fff0c8':'#ffd68a',r:i?150:96,flash:i?.7:.45,shake:i?1.1:.7,silent:true})}
 const slow=s.beat==='fell'?.24+.76*soft((t-850)/800):1
 const end=s.beat==='meet'?1900:2500
 let k=soft(t/(s.beat==='meet'?520:260))*soft((end-t)/650)
 if(s.gone)k*=soft(1-(now-s.gone)/300)
 if(k<=0)return {slow,tone,fx}
 const x=focus.x+(focus.dx||0),y=focus.y+(focus.dy||0),far=s.beat==='meet'?.86:.62
 return {slow,tone,fx,near:{x:x+(s.x-x)*k*far,y:y+(s.y-y)*k*far,zoom:1+k*(s.beat==='meet'?.34:.42)}}
}
