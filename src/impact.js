/** How a blow feels on this player's own screen: how long the struck body
 * holds, how far the camera is pushed, how the phone buzzes. Nothing here
 * changes damage, timing or positions, and only blows this player deals or
 * takes count, so a crowded fight stays calm. */
import {clamp} from './core.js'

/** 0 none · 1 light · 2 heavy or crit · 3 ultimate · 4 a kill · 5 a big kill */
export function weigh(e,me){
 if(me==null||e.source!==me)return 0
 if(e.type==='death')return e.big?5:e.small?1:4
 if(e.type!=='hit')return 0
 if(e.heavy&&/R$/.test(e.key||''))return 3
 return e.heavy||e.crit?2:1
}
// Seconds the struck body holds its pose; push of the camera in map units.
export const HOLD=[0,.035,.075,.1,0,0],PUSH=[0,0,1.5,2.4,.9,3.2]
/** White-hot on contact, then back to the usual ember glow. */
export const GLOW=[0,.34,.62,.8,0,0]

/** Phone vibration. Browsers on Android have navigator.vibrate; the iOS app
 * offers a message handler; Safari on iPhone has neither. */
const ios=()=>globalThis.webkit?.messageHandlers?.haptic
export const canBuzz=()=>!!(ios()||globalThis.navigator?.vibrate)
const beats={light:12,medium:22,heavy:[34],kill:[14,26,20],big:[40,40,70],hurt:[45]}
const rank={light:0,medium:1,kill:2,hurt:3,heavy:3,big:4}
export class Buzz{
 constructor(now=()=>performance.now()){this.now=now;this.until=0;this.level=-1}
 /** A stronger beat may cut a weaker one short, never the other way round. */
 play(kind){
  const t=this.now(),level=rank[kind]
  if(t<this.until&&level<=this.level)return false
  const beat=beats[kind],length=Array.isArray(beat)?beat.reduce((a,b)=>a+b,0):beat
  // Leave quiet after every beat: a constant buzz is noise, not feedback.
  this.until=t+Math.max(90,length*2.2);this.level=level
  const app=ios()
  try{app?app.postMessage(kind):globalThis.navigator?.vibrate?.(beat)}catch{}
  return true
 }
 feel(e,me){
  if(me==null)return
  // Taking a hard blow, a guard breaking, a boss falling anywhere near.
  if(e.type==='hit'&&e.who===me&&e.source!==me)return e.shake>=.8?this.play('hurt'):undefined
  const w=weigh(e,me)
  if(w===5)return this.play('big')
  if(w===4)return this.play('kill')
  if(w===3)return this.play('heavy')
  if(w===2)return this.play('medium')
  if(e.type==='cast'&&e.source===me&&/R$/.test(e.key||''))return this.play('medium')
 }
}
/** True while the picture cannot keep up; waits for a clear recovery. */
export const strained=(was,fps)=>was?fps<50:fps<37
export const recoil=(age,span)=>(1-clamp(age/span,0,1))**2

// The last part of a wind-up drives the weapon into the release pose.
// The first frame of slam is the damage beat, followed by a short overshoot.
const smooth=x=>x*x*(3-2*x)
export function monsterMotion(action,phase,unit){
 // Larger bodies brace earlier, transfer their weight over a longer part
 // of the wind-up and take longer to straighten. Release stays at phase 1.
 const rank=unit?.boss?2:unit?.elite||unit?.chief?1:0
 if(action==='wind'){
  const travel=.13+rank*.05
  const drive=smooth(clamp(1-(1-phase)/travel,0,1))
  return [smooth(Math.min(phase/(.7-.09*rank),1))*(1-drive),drive]
 }
 if(action==='slam'){
  const settle=phase**(1+.26*rank)
  return [0,(1+(.13-.035*rank)*Math.sin(Math.PI*Math.min(1,phase/.28)))*(1-smooth(settle))]
 }
 return [0,0]
}

// Extrapolate only the progress paint, not the geometry, lock or expiry.
// clockOff is in seconds. RTT is measured in milliseconds.
export const warningTime=(frameTime,now,clockOff,rtt=0)=>
 frameTime+clamp(now/1000+clockOff-frameTime+rtt*.0005,0,.18)
