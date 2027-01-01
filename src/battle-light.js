/** One transient light shared by the floor and the skinned meshes.
 * Resolve a batch before drawing so a weaker spell cannot take the
 * position of another player's flash while inheriting its intensity. */
import {lampProgress} from './cave-contact.js'
import {S,clamp} from './core.js'

export function flare(e,me){
 const own=me!=null&&me===e.source
 const strike=own&&e.type==='hit'&&(e.heavy||e.crit)
 if(!(Number.isFinite(e.flash)&&e.flash>0||strike)||!Number.isFinite(e.x)||!Number.isFinite(e.y))return null
 // A landed strike takes priority over its own simultaneous area flash.
 if(strike&&e.hero&&e.way!=null&&Number.isFinite(e.a)){
  const blade=[1,11,12].includes(e.hero),r=blade?7:3
  return {x:e.x-r*Math.sin(e.a),y:e.y-r*S*Math.cos(e.a),height:blade?.62:1.12,
   c:e.c||'#ffd39c',rank:4,power:blade?.56:.43,radius:blade?44:37}
 }
 const power=clamp(e.flash||(e.heavy?.41:.31),.08,.85)
 const rank=own?3:e.fracture||e.mob||e.source==null?2:1
 return {ally:rank===1,x:e.x,y:e.y,c:e.c||'#ffd39c',power,rank,radius:clamp((e.r||18)*1.45,32,76)}
}

export function brighter(a,b){
 if(!b)return a
 if(!a||b.rank>a.rank||b.rank===a.rank&&b.power>=a.power)return b
 return a
}

export function fadeLight(a,dt){
 if(!a)return null
 if(a.rank===4&&dt>0)a.rank=3
 a.power*=Math.exp(-dt*6.8)
 if(a.power<.055)a.rank=0
 return a.power>.003?a:null
}

export function lightLevel(a,warning,low,reduced){
 if(!a||reduced)return 0
 return a.power*(a.ally?.47:1)*(warning?.45:1)*(low?.72:1)
}

// Move the contact shadow away from a near light without sliding the feet.
// x,z are local coordinates on the mesh's horizontal plane.
export function contact(a,e,level,extent,offset){
 offset.x=offset.z=0
 if(!level||e.dead||e.lift>0)return
 const dx=e.x-a.x,dz=(e.y-a.y)/S,d=Math.hypot(dx,dz)
 if(d<1||d>=a.radius)return
 const shift=.16*extent*level*Math.sin(Math.PI*d/a.radius)/d
 offset.x=dx*shift;offset.z=dz*shift
}

export function airBudget(view,reduced,danger){
 if(reduced)return 0
 const n=view.strained?24:view.quality==='low'?40:view.quality==='high'?228:122
 return danger?Math.ceil(n*.4):n
}

// Borrow the existing point light for one local projectile. Sample the very
// same age as the painted bolt. The floor receives the light underneath
// the projectile, the model light rises and falls with the arc.
const hues={2:'#80d5ff',4:'#44e6c9',7:'#f59aff',8:'#68caff',9:'#ffd26d',10:'#48decf',13:'#c599ff'}
export function passingLight(fx,me,blocked){
 if(blocked||me==null)return null
 for(let i=fx.length-1;i>=0;i--){
  const e=fx[i]
  if(e.mob==='beam'&&e.type==='wave'&&e.to&&e.age<.51){
   const k=lampProgress(e.age)
   return {x:e.x+(e.to.x-e.x)*k,y:e.y+(e.to.y-e.y)*k,c:'#ffad4d',
    height:.49,rank:2,radius:37,power:.69*Math.min(1,(.51-e.age)*7)}
  }
  if(e.source===me&&e.to&&e.age<.3&&!e.mob&&!e.silent&&
   (e.type==='knack'&&e.key==='H09K'||e.type==='bolt'&&e.key==='H09Q'&&e.way===1)){
   const k=arrowProgress(e.age),x=e.x+(e.to.x-e.x)*k,y=e.y+(e.to.y-e.y)*k
   if(Number.isFinite(x+y))return {x,y,c:e.way?'#5affd7':'#ffb433',height:1,rank:3,radius:46,power:.53*(1-e.age/.3)}
  }
  if(e.type!=='bolt'||e.source!==me||!e.to||e.silent||e.mob)continue
  const id=e.basic||Number(e.key?.slice(1,3)),c=hues[id]
  if(!c)continue
  const ray=['H02Q','H09Q','H09X'].includes(e.key),d=ray?0:e.duration||.26
  const t=e.age
  if(!Number.isFinite(t)||t<0||t>=d+.19)continue
  const f=d?Math.min(1,t/d):1,fade=1-Math.max(0,t-d)/.19
  const arch=e.ball?34:e.arch||(id===9||id===2?2:id===7||id===10?13:7)
  const y=e.y+f*(e.to.y-e.y),x=e.x+f*(e.to.x-e.x)
  if(!Number.isFinite(x+y))continue
  const height=.86+arch*4*f*(1-f)/24
  return {x,y,c,height,rank:3,radius:(e.basic?34:45)+f*9,
   power:(e.basic?.29:.43)*(.8+.36*f**4)*fade**2}
 }
 return null
}

// The hit is instant. Only the arrowhead and its light travel down the lit path.
export const arrowProgress=t=>.32+.68*(1-Math.max(0,1-t/.23)**2)
