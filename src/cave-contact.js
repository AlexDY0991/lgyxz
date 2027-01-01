// The two elite attacks resolve all at once. The moving light and the foam
// are an afterglow, not a moving hazard. Nothing here creates world objects.
import {Vector3,Quaternion} from 'three'
import {U} from './core.js'
import {tau,up,right,sat,ease,add,unit,cross,mix,dir,pos} from './skill-shapes.js'
const {sin,cos,PI}=Math
const amber=0xffa338,cream=0xffefb7,ember=0xda4510,foam=0xbffff8
const lift=(p,h)=>add(p,up,h)
const flick=i=>.5+.5*sin(i*41.87+2.4*sin(i*13))

// Faded elliptical pool in the floor plane. No new lights or textures.
function pool(l,o,f,s,a,b,c,alpha){
 const at=t=>add(add(o,f,a*cos(t)),s,b*sin(t))
 let prev=at(0)
 for(let i=1;i<=20;i++){
  const q=at(tau*i/20)
  l.tri(o,prev,q,c,0x120502,0x120502,alpha)
  prev=q
 }
}
function oil({body:b,light:l},e,k){
 const start=pos(e,.68),end=pos(e.to,.68),f=unit(add(end,start,-1)),s=cross(up,f)
 const r=e.r,u=lampProgress(e.age),z=sat((1-k)*2.4),p=mix(start,end,u)
 // Amber footprints overlap like soft pools of light under smoke.
 for(let i=0;i<=9;i++){
  const h=i/9,fade=sat(1-(u-h)*2.35)
  if(h>u||!fade)continue
  pool(l,mix(start,end,h),f,s,16,r*.96,amber,fade*z*.66)
 }
 pool(l,p,f,s,19,r,cream,.78*z)
 pool(l,start,f,s,15,13,amber,1.28*(1-k))
 for(let i=0;i<18;i++){
  const j=17*i+e.salt,w=(k*3+flick(j))%1,h=Math.max(0,u-w*.31)
  const o=add(mix(start,end,h),s,r*(flick(j+1)*1.62-.81))
  const q=lift(o,w*w*13),tip=lift(add(q,f,-3*z),z*(1-w)*(4+10*flick(j+2)))
  l.point(q,tip,2.6*z*(1-w),ember,amber,4)
  if(i%3===0)b.point(q,mix(q,tip,.74),1.18*z*(1-w),amber,cream,4)
 }
}

function splinter(b,p,f,w,a){
 const s=cross(f,up),v=add([0,sin(a),0],f,cos(a))
 const at=(x,y,h)=>lift(add(add(p,v,x*w),s,y*w),h*w)
 const x=at(-3,.7,0),y=at(-2.1,-.6,0),z=at(3,.2,0),m=at(.5,0,.86)
 b.tri(x,y,z,0x5c2b1b,0xb6632c,0xf6cd82)
 b.tri(x,m,z,0x843e1e,0xffcd8e,0xe2974a)
 b.tri(y,m,z,0x482223,0x824026,0xbf743f)
}

// A tumbling parcel with two pale straps. Small, unlit, no pickup pillar.
function parcel(b,p,w,a,cloth){
 const x=[cos(a),sin(a),0],y=[-sin(a),cos(a),0],s=cross(x,y)
 const at=(u,v,r)=>add(add(add(p,x,u*w),y,v*w),s,r*w)
 const row=(u,z)=>[at(u,-z,-z),at(u,z,-z),at(u,z,z),at(u,-z,z)]
 let last
 for(const [u,z,c] of [[-1.36,.79],[-1.15,1,0x62311d],[-.83,1,cloth],[-.58,1,0xffd18a],[.58,1,cloth],[.83,1,0xffd18a],[1.15,1,cloth],[1.36,.79,0x703521]]){
  const next=row(u,z)
  if(last)for(let i=0;i<4;i++){
   const j=(i+1)%4
   b.quad(last[i],last[j],next[j],next[i],i===3?0x492325:c,c)
  }
  if(z<1)b.quad(...next,0x683824,0xb87245)
  last=next
 }
}

function crate({body:b,light:l},e,k){
 const o=pos(e,1),z=sat((1-k)*2.75),u=ease(k*1.7)
 const r=19+(e.r-19)*u
 // Ripples rise outside the dry centre only.
 for(let i=0;i<56;i++){
  const a=tau*i/56,d=tau*(i+1)/56
  const top=t=>lift(add(o,dir(t),r),z*(3+2*sin(t*12+k*14)+1.4*sin(t*19)))
  const base=t=>add(o,dir(t),Math.max(19,r-10*z))
  l.quad(base(a),base(d),top(d),top(a),0x033650,0x5fe8f8,.34*z)
  l.quad(top(a),top(d),lift(top(d),z),lift(top(a),z),foam,foam,z*.67)
  if(i%2)continue
  const f=dir(a),p=add(o,f,r),h=sin(PI*k)*(3+20*flick(i))
  const q=lift(p,h)
  l.point(lift(add(p,f,-4*z),h*.32),q,1.07*z,0x18718b,foam,4)
  b.point(q,lift(q,z*3),.85*z,0x57cddf,foam,4)
 }
 for(let i=0;i<19;i++){
  const f=dir(i*2.2+e.salt),v=sat(k*(1+flick(i+3)*.35)),h=4*v*(1-v)
  if(v===1)continue
  const w=sat((1-v)*5),p=lift(add(o,f,(23+(e.r-23)*flick(i))*ease(v)),(15+29*flick(i+1))*h+2)
  if(i%5===0)parcel(b,p,w*2.67,i+v*8,i%2?0xa73022:0x256362)
  else splinter(b,p,f,w*(1.05+flick(i+2)),i+10*v)
 }
}

export function lampProgress(t){return sat((t-.045)/.33)}
export function caveStrike(ctx,e){
 const k=sat(e.age/e.life)
 if(e.mob==='crate'&&e.type==='burst')crate(ctx,e,k)
 else if(e.mob==='beam'&&e.type==='wave'&&e.to)oil(ctx,e,k)
 else if(e.mob==='fork'||e.mob==='pour')lane(ctx,e,k)
 else if(e.mob==='slips'||e.mob==='gaze')openFan(ctx,e,k)
 else if(e.mob==='gong'||e.mob==='breach'||e.mob==='inhale')tidal(ctx,e,k)
 else return false
 return true
}

// Correct the chain as a single pendulum after foot placement. The body,
// wrist and individual link lengths stay fixed. Use the lower of both
// flukes and the crown, never a fixed offset from the monster's feet.
const pivot=new Vector3(),tip=new Vector3(),v=new Vector3(),dest=new Vector3()
const spin=new Quaternion(),basis=new Quaternion(),inverse=new Quaternion(),identity=new Quaternion()
function lowest(bone){
 bone.updateWorldMatrix(true,false)
 tip.set(0,-.79,0).applyMatrix4(bone.matrixWorld)
 for(const s of [-1,1]){
  v.set(s*.43,-.44,0).applyMatrix4(bone.matrixWorld)
  if(v.y<tip.y)tip.copy(v)
 }
 return tip
}
export function seatAnchor(actor,u,dt){
 const bone=actor.anchorBone??=actor.space.getObjectByName('anchor')
 const chain=actor.chainBone??=actor.space.getObjectByName('tether')
 const moving=!u.dead&&!u.stun&&!u.stagger&&u.speed>0
 const k=actor.dragWeight=u.pose||u.dead?0:(actor.dragWeight||0)+
  ((moving?1:0)-(actor.dragWeight||0))*(1-Math.exp(-dt*19))
 if(!chain||!bone||k<.001)return
 chain.getWorldPosition(pivot)
 chain.parent.getWorldQuaternion(basis)
 for(let i=0;i<2;i++){
  lowest(bone)
  if(Math.abs(tip.y)<.012)break
  v.subVectors(tip,pivot)
  const length=v.length(),reach=Math.hypot(v.x,v.z)
  if(reach<.001||length<=pivot.y)break
  const ratio=Math.sqrt(length*length-pivot.y*pivot.y)/reach
  dest.set(v.x*ratio,-pivot.y,v.z*ratio)
  spin.setFromUnitVectors(v.normalize(),dest.normalize())
  spin.multiply(basis).premultiply(inverse.copy(basis).invert())
  if(k<.999)spin.slerp(identity,1-k)
  chain.quaternion.premultiply(spin)
 }
}
export function dragAnchor({body:b,light:l},actor,u,t){
 if(u.dead||u.stun||u.stagger||!actor.group.visible||!(u.speed>0||u.pose==='slam'))return
 const bone=actor.anchorBone
 if(!bone)return
 lowest(bone)
 if(Math.abs(tip.y*U)>3)return
 const o=[tip.x*U,1,tip.z*U]
 const a=u.a+PI
 for(let i=0;i<15;i++){
  const f=dir(a+1.6*sin(i*13)),k=(t*3.5+flick(i))%1,w=1-k
  const p=lift(add(o,f,k*(10+21*flick(i+5))),k*w*(13+25*flick(i+3)))
  if(i%4===0)splinter(b,p,f,w*1.6,t*16+i)
  else l.point(mix(p,o,.56*w),p,1.1*w,ember,cream,4)
 }
 pool(l,o,right,[0,0,1],10,7,amber,.69)
 return o
}

// Each ice seam is a separate line stamp. Sand is granular, settling into
// small ridges in the very same lane. Its later pulse is a new event.
function lane({body:b,light:l},e,k){
 const from=pos(e),to=pos(e.to),s=cross(unit(add(to,from,-1)),up)
 const sand=e.mob==='pour',z=sat((1-k)*2.3)
 for(let i=0;i<(sand?44:16);i++){
  const j=i+e.salt,f=flick(j),v=sat(k*1.85-i%5*.11)
  const p=add(mix(from,to,sand?(i*.38+ease(v)*.24)%1:(i+.5)/16),s,(f-.5)*e.r*1.45)
  if(sand){
   const q=lift(p,22*flick(j+2)*sin(v*PI))
   b.point(q,lift(q,4*z),z*(1+flick(j+3)),0xa34b1b,0xfbd687,4)
   if(i%4===0)l.point(p,q,1.2*z,0xbe4810,amber,3)
  }else{
   const q=lift(add(p,s,4*(f-.5)),(5+18*flick(j+1))*z*ease(v*2))
   b.point(p,q,z*(2+f),0x284a9e,0xafffff,5,.18)
   l.point(p,q,z*2.3,0x0755a4,0x96eaff,3)
  }
 }
}

function openFan({body:b,light:l},e,k){
 const lamp=e.mob==='gaze',o=pos(e,1),z=sat((1-k)*2.7)
 if(lamp)pool(l,o,right,[0,0,1],32,32,amber,.9*z)
 for(let j=-6;j<=6;j++){
  const a=e.a+e.angle*j/6,f=dir(a),s=dir(a+PI/2)
  const p=add(o,f,e.r*(.87+.096*sin(j*7)))
  if(lamp){
   const q=lift(o,28)
   l.tri(q,p,add(p,s,8),amber,0xffb740,cream,z*.33)
   const spark=lift(mix(o,p,(k+.17*j+2)%1),3+flick(j)*19)
   l.point(spark,lift(spark,4*z),1.35*z,amber,cream,4)
  }else{
   const q=lift(mix(o,p,ease(k*3)),4+14*sin(PI*k))
   const tip=lift(add(q,f,-11*z),z*(14+9*flick(j)))
   b.point(q,tip,2.75*z,0x876042,0xfff0c9,5,.78)
   for(const sign of [-1,1]){
    const knob=add(tip,s,sign*1.9*z)
    b.point(lift(knob,-4*z),lift(knob,z*2),2.2*z,0xb0896c,0xfffae3)
   }
   l.point(mix(o,q,.57),q,1.15*z,0x285797,foam,3)
  }
 }
}

function tidal({body:b,light:l},e,k){
 const o=pos(e,1),z=sat((1-k)*2.6),breaks=e.mob==='breach',gong=e.mob==='gong'
 for(let j=0;j<(breaks?12:24);j++){
  const a=j*tau/(breaks?12:24),f=dir(a+k*.37),s=dir(a+k*.37+PI/2)
  if(breaks){
   const p=add(o,f,e.r*(.23+.46*flick(j))*ease(k*4))
   const h=z*ease(.18+k*5)*(12+29*flick(j+4))
   const q=lift(add(p,f,h*.34),h)
   b.point(p,q,z*6,0x334698,0xb9faff,5,.26)
   l.point(p,q,z*5,0x16518f,foam,3)
  }else if(gong){
   const r=24+(e.r-24)*ease(k*1.54),p=add(o,f,r),h=z*(5+6*sin(PI*k))
   const q=lift(p,h)
   b.point(p,q,z*1.3,0xab5d18,cream,4)
   l.quad(p,add(p,s,8),add(q,s,8),q,amber,cream,z*.38)
  }else{
   const at=v=>lift(add(o,dir(a+v*.46),e.r-(e.r-46)*v),18*v+7*sin(PI*v))
   const v=sat(k*1.36-(j%3)*.13),q=at(v)
   l.point(at(Math.max(0,v-.22)),q,2*z,0x2377ac,foam,4,.78)
   b.point(q,add(q,s,z*5),1.36*z,0x548aca,foam,4)
  }
 }
}
