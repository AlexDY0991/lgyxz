/** One transient light shared by the floor and the skinned meshes.
 * Resolve a batch before drawing so a weaker spell cannot take the
 * position of another player's flash while inheriting its intensity. */
import {S,clamp} from './core.js'

export function flare(e,me){
 const own=me!=null&&me===e.source
 const strike=own&&e.type==='hit'&&(e.heavy||e.crit)
 if(!(Number.isFinite(e.flash)&&e.flash>0||strike)||!Number.isFinite(e.x)||!Number.isFinite(e.y))return null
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
