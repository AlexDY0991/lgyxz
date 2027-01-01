import {castWeight} from './cast-weight.js'
// Baked on the game's own armour skeleton from measured Pro Sword & Shield
// poses. No source rig, root travel, FBX loader or independent combat clock.
// Clip channels: local pelvis offset (leg lengths), local bone quaternions,
// and two weapon orientations in actor space.
import {footing} from './footing.js'
import * as T from 'three'
import curves from './hero-motion.json' with {type:'json'}
const bones=['hips','chest','neck','thighL','calfL','footL','thighR','calfR','footR','armL','foreL','armR','foreR','blade','shield']
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const V=T.Vector3,Q=T.Quaternion
const library=new Map()
function clip(name){
 if(library.has(name))return library.get(name)
 const bytes=Uint8Array.from(atob(curves[name]),c=>c.charCodeAt(0)),data=new DataView(bytes.buffer)
 const stride=3+4*bones.length,n=data.byteLength/(2*stride)
 const times=Float32Array.from({length:n},(_,i)=>i/(n-1))
 const get=(i,j)=>data.getInt16(2*(i*stride+j),true)/24000
 const pos=[],tracks=[]
 for(let i=0;i<n;i++)pos.push(get(i,0),get(i,1),get(i,2))
 tracks.push(new T.VectorKeyframeTrack('.position',times,pos))
 bones.forEach((b,k)=>{
  const vals=[]
  for(let i=0;i<n;i++){
   const j=3+4*k
   vals.push(...new Q(get(i,j),get(i,j+1),get(i,j+2),get(i,j+3)).normalize().toArray())
  }
  tracks.push(new T.QuaternionKeyframeTrack(b+'.quaternion',times,vals))
 })
 const out=new T.AnimationClip(name,1,tracks)
 library.set(name,out)
 return out
}
// Contact times from combat.js. Preserve windup, strike and return on both
// sides of the authoritative damage event, including when a packet is late.
const hit={attack:[.13/.38,14/30],attack2:[.13/.38,25/47],attack3:[.2/.5,18/45]}
function attackTime(name,t){
 const [at,key]=hit[name]
 return t<=at?key*t/at:key+(1-key)*(t-at)/(1-at)
}
const X=new V(1,0,0)
export function motion(b,id,h0){
 const pole=id===1||id===11||id===12,shield=id===1||id===11
 const leg=-b.calfL.position.y-b.footL.position.y
 // Painted bodies stand on their own heels: ankle height above the sole.
 const heel=b.skirtFL?h0+b.thighL.position.y-leg:0,sole=heel||.097
 const root=new T.Object3D(),rig={}
 for(const name of bones){const bone=new T.Object3D();bone.name=name;root.add(bone);rig[name]=bone}
 const mixer=new T.AnimationMixer(root),actions=new Map()
 const toe=new V(),rotation=new Q(),rot=new T.Euler(),tmp=new Q(),ankle=new V()
 const balance=footing(b,id,leg)
 let velocity=0
 let cycle=0,run=0,move=0,guard=0,turn=1,hurt=1,flash=0,dead=0
 function layer(name,t,w){
  if(w<.0001)return
  let a=actions.get(name)
  if(!a){
   a=mixer.clipAction(clip(name)).setLoop(T.LoopOnce,1)
   a.paused=true;a.clampWhenFinished=true;a.play();actions.set(name,a)
  }
  a.time=Math.min(.999999,Math.max(0,t));a.setEffectiveWeight(w)
 }
 function grip(k,target){
  const item=b['held'+k]
  item.quaternion.copy(b.hips.quaternion).multiply(b.chest.quaternion)
   .multiply(b['arm'+k].quaternion).multiply(b['fore'+k].quaternion)
   .multiply(b['hand'+k].quaternion).invert().multiply(target)
 }
 function floor(){
  let min=Infinity
  for(const k of ['L','R']){
   const thigh=b['thigh'+k],calf=b['calf'+k],foot=b['foot'+k]
   ankle.copy(foot.position).applyQuaternion(calf.quaternion).add(calf.position).applyQuaternion(thigh.quaternion)
    .add(thigh.position).applyQuaternion(b.hips.quaternion)
   toe.set(0,heel?-heel:-.092,.201).applyQuaternion(foot.quaternion).applyQuaternion(calf.quaternion)
    .applyQuaternion(thigh.quaternion).applyQuaternion(b.hips.quaternion)
   min=Math.min(min,ankle.y+b.hips.position.y+Math.min(0,toe.y+sole))
  }
  b.hips.position.y+=Math.max(heel?-.3:-.045,Math.min(heel?.3:.16,(heel||.087)-min))
 }
 function step(speed,dt,scale){
  const v=Math.min(105,Math.max(0,speed))
  velocity=v
  const lerp=T.MathUtils.lerp
  move=lerp(move,smooth(v/18),1-Math.exp(-dt*19))
  run=lerp(run,smooth((v-27)/32),1-Math.exp(-dt*16))
  cycle=(cycle+dt*Math.min(2.06,v/(17.5*scale*leg*lerp(1.86,3.28,run))))%1
  this.move=move;this.sway=move*Math.sin(2*Math.PI*cycle+.48)
  this.arm=.48*move*Math.cos(2*Math.PI*cycle+.25)
 }
 function play(sec,dt,action,p,dying,unit,spin,reduced,blade){
  const lerp=T.MathUtils.lerp
  if(Math.abs(spin)>.78&&turn>=1)turn=0
  turn=Math.min(1,turn+dt/.32)
  const light=unit?.flash||0
  if(light>flash+.025||action==='impact'&&p===0)hurt=0
  flash=light;hurt=Math.min(1,hurt+dt/.32)
  dead=dying?Math.min(1,dead+dt/1.05):0
  const combo=Object.hasOwn(hit,action),bash=action==='guard'||action==='W'
  guard=lerp(guard,bash?1:0,1-Math.exp(-dt*19))
  const roll=action==='dodge'?Math.sin(Math.PI*p):0
  const skill=action==='R'||action==='Q'||action==='E',strike=combo||pole&&skill
  const key=combo?action:action==='R'?'attack3':'attack'
  // Weight budget always sums to one. Sample the mixer at the server phase.
  for(const a of actions.values())a.setEffectiveWeight(0)
  let left=1
  const add=(k,t,blend)=>{const w=clamp(blend)*left;layer(k,t,w);left-=w}
  if(dying)add('death',dead,smooth(dead*9))
  const form=!reduced&&!dying&&blade?.form?blade:null
  if(form?.brace&&shield)add('guard',.94,form.brace)
  if(reduced||dying||id!==12||blade?.form)blade=null
  const big=!blade&&action==='R'&&!dying&&!reduced
  const open=big?smooth(p*3.3)*smooth((1-p)*2.7):0
  if(big&&shield)add('guard',open,open*(id===1?.62:.94))
  // The ember blade reaches the ground by the end of the travelling fissure.
  if(blade)add(blade.clip,attackTime(blade.clip,blade.phase),blade.weight)
  else if(strike)add(key,attackTime(key,big&&id===12?p+.081*Math.sin(Math.PI*p):p),Math.min(smooth(p*9),smooth((1-p)*9)))
  if(shield)add('guard',guard,smooth(guard*2))
  if(hurt<1||action==='impact'){
   const t=action==='impact'?p:hurt
   add('impact',t,Math.sin(Math.PI*t)*.81)
  }
  if(turn<1)add('turn',turn,Math.sin(Math.PI*turn)*.87*(1-.5*move))
  layer('run',cycle,left*move*run)
  layer('walk',cycle,left*move*(1-run))
  layer('idle',sec/2.5%1,left*(1-move))
  mixer.update(0)
  const full=pole||dying
  const base=b.hips,offset=root.position
  base.position.set(offset.x*leg,h0+offset.y*leg+(b.mantle?0:.017),offset.z*leg)
  for(const name of bones){
   if(!b[name])continue
   if(full||/^(thigh|calf|foot|hips)/.test(name))b[name].quaternion.copy(rig[name].quaternion)
  }
  if(b.hairEnd&&!dying)for(const k of ['L','R']){
   // The borrowed idle is a wide sword stance; robes stand closer together.
   const close=.55*(1-move)
   b['thigh'+k].quaternion.slerp(rotation.identity(),close);b['calf'+k].quaternion.slerp(rotation,close);b['foot'+k].quaternion.slerp(rotation,close)
  }
  if(!full){
   // Keep both hands on the existing bow, lyre, bell or staff. Transfer
   // the gait through the pelvis, compensating its sideways sword stance.
   base.quaternion.slerp(rotation.identity(),.68*(1-move))
   b.chest.quaternion.premultiply(tmp.copy(base.quaternion).invert())
   b.chest.quaternion.slerp(rig.chest.quaternion,.38*move*(1-Math.sin(p*Math.PI)))
  }else{
   for(const k of ['L','R'])b['hand'+k].rotation.set(.14,0,0)
   if(shield&&!dying){
    // A long kite shield sits lower and further out than the round buckler.
    const ready=(1-guard)*(1-move)*(strike?1-Math.sin(Math.PI*p):1)
    b.armR.quaternion.slerp(tmp.setFromEuler(rot.set(-.21,-.16,.47)),ready*.79)
    b.foreR.quaternion.slerp(tmp.setFromEuler(rot.set(-.83,0,-.06)),ready*.72)
   }
   if(id===12&&!strike&&!dying)b.armR.rotation.x+=.38*move*Math.cos(cycle*2*Math.PI)
  }
  if(!full&&!reduced&&(action==='shot'||action==='Q')&&id!==3){
   const settle=(1-smooth((p-.16)/.84))*(1-move)
   const kick=Math.sin(Math.PI*Math.min(1,p/.52))*settle
   base.position.y-=.052*settle
   base.position.z-=.045*kick
   for(const side of ['L','R']){
    b['thigh'+side].rotation.x-=.22*settle
    b['calf'+side].rotation.x+=.42*settle
   }
  }
  if(b.mantle){
   // The cloth is long enough to drag. Keep the lower panel clear of
   // the boots and trail it along the ground as the wearer falls.
   b.mantle.rotation.x+=.22*guard
   b.hem.rotation.x+=.33*Math.sin(Math.PI*dead)
   b.mantle.rotation.x*=1-smooth((dead-.2)/.53)
  }
  if(dying&&!pole)for(const k of ['L','R']){
   // A long weapon held in a real fist falls flat instead of standing in the floor.
   if(!b['held'+k]||!b['hand'+k].userData.palm)continue
   tmp.copy(base.quaternion).multiply(b.chest.quaternion).multiply(b['arm'+k].quaternion).multiply(b['fore'+k].quaternion)
    .multiply(b['hand'+k].quaternion).multiply(b['held'+k].quaternion)
   grip(k,tmp.slerp(rotation.setFromEuler(rot.set(1.5,0,k==='L'?.5:-.5)),smooth(dead*1.5)))
  }
  // Add the accents after the mixer. Keep string, held props and hands
  // together, then solve the two armoured grips below, in actor space.
  if(open){
   const chest=b.chest.rotation,head=b.neck.rotation
   const pull=Math.sin(p*Math.PI*2)*open
   switch(id){
   case 1: // Drive the shield out and open the spear arm.
    b.armR.rotation.x-=.37*open;b.armL.rotation.z-=.56*open
    chest.x-=.23*open;chest.y+=.36*pull;break
   case 2:chest.x-=.34*open;chest.z+=.19*pull;break
   case 3:chest.x+=.36*open;b.armR.rotation.x-=.7*open;break
   case 4:chest.z-=.28*pull;b.armR.rotation.z+=.46*open;break
   case 7: // Pluck in two beats while the lyre stays against the chest.
    b.foreR.rotation.z+=.36*open*Math.sin(p*4*Math.PI)
    chest.z+=.18*pull;head.x+=.19*pull;break
   case 8:chest.x-=.23*open;b.armR.rotation.x-=.79*open;break
   case 9:chest.x-=.13*open;chest.z-=.35*pull;break
   case 10:chest.x-=.26*open;head.x-=.15*open;b.armR.rotation.z+=.35*open;break
   case 11:b.armR.rotation.x-=.39*open;chest.y-=.47*open;chest.z+=.19*open;break
   case 12:chest.x-=.39*pull;chest.y+=.46*pull;b.armL.rotation.x-=.36*pull;break
   case 13:chest.z+=.24*pull;b.armR.rotation.x-=.65*open;head.x-=.19*open;break
   }
  }
  if(blade){
   base.rotation.y+=blade.turn
   b.chest.rotation.x+=blade.bend
   b.neck.rotation.x-=blade.bend*.56
   b.armR.rotation.z+=blade.guard
  }
  if(form){
   b.chest.rotation.x+=form.bend
   b.chest.rotation.y+=form.turn
   b.neck.rotation.y-=form.turn*.58
   b.armR.rotation.z+=form.arm
   b.armL.rotation.z-=form.arm
  }
  if(!reduced&&!dying&&!unit?.stun&&!unit?.dash&&!unit?.stagger)castWeight(b,id,action,p,move,blade||form)
  if(!dying)floor()
  else base.position.y=Math.max(.28,base.position.y)
  balance(velocity,dt,cycle,action,p,reduced||dying||unit?.stun||unit?.dash||unit?.lift>0)
  if(roll>0){
   // The shield pack has no roll. Tuck into one forward rotation; the
   // server already supplies horizontal displacement and jump height.
   const fold=smooth(roll*1.7)
   base.position.y=lerp(base.position.y,.67+.36*Math.exp(-(((p-.394)/.126)**2)),fold)
   base.position.z*=1-fold
   base.quaternion.slerp(tmp.identity(),fold).premultiply(rotation.setFromAxisAngle(X,2*Math.PI*smooth(p)))
   b.chest.quaternion.slerp(tmp.setFromEuler(rot.set(.97,0,0)),fold)
   if(b.mantle){
    b.mantle.rotation.x*=1-fold
    b.hem.rotation.x-=fold*.39
   }
   b.neck.quaternion.slerp(tmp.setFromEuler(rot.set(.58,0,0)),fold)
   for(const k of ['L','R']){
    const s=k==='L'?-1:1
    b['thigh'+k].quaternion.slerp(tmp.setFromEuler(rot.set(-1.74,0,.19*s)),fold)
    b['calf'+k].quaternion.slerp(tmp.setFromEuler(rot.set(2.3,0,0)),fold)
    b['arm'+k].quaternion.slerp(tmp.setFromEuler(rot.set(-.82,0,.51*s)),fold)
    b['fore'+k].quaternion.slerp(tmp.setFromEuler(rot.set(-1.46,0,0)),fold)
   }
  }
  if(pole){
   const q=rig.blade.quaternion
   if(roll>0)q.slerp(tmp.setFromEuler(rot.set(0,0,1.54)),smooth(roll*2))
   if(blade)q.premultiply(tmp.setFromEuler(rot.set(blade.bend,blade.turn,0,'YXZ')))
   grip('L',q)
   if(shield)grip('R',rig.shield.quaternion)
  }
 }
 return {step,move:0,sway:0,arm:0,play,dispose(){mixer.stopAllAction();mixer.uncacheRoot(root)}}
}
