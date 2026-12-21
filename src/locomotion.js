import {Euler,Quaternion,Vector3} from 'three'
// In-place retargeting. Contact times & relative reach measured on the Mixamo
// Pro Sword and Shield walk/run cycles. Refit for our short greaves and boots.
// One stride, 16 periodic samples in hundredths of leg length or radians.
// ankle travel, clearance, pitch, pelvis compression, counter-swing.
const walk=[
 [38,42,38,26,14,3,-7,-17,-26,-35,-42,-40,-28,-13,6,25],
 [3,2,0,0,0,0,1,2,4,6,9,13,18,16,10,4],
 [-20,-22,-6,0,0,-1,2,6,12,26,48,88,83,53,31,5],
 [-6,-8,-10,-10,-8,-6,-4,-4,-6,-8,-10,-10,-8,-5,-4,-4],
 [25,22,20,17,13,7,4,2,1,1,4,10,15,20,24,26]]
const run=[
 [41,24,4,-15,-33,-48,-61,-69,-69,-56,-39,-26,-12,3,19,36],
 [3,0,0,0,1,5,13,24,37,45,46,39,29,23,18,10],
 [-17,-2,0,0,11,42,71,103,117,95,90,117,101,75,49,8],
 [-6,-9,-12,-12,-9,-7,-5,-5,-7,-10,-12,-12,-9,-6,-4,-4],
 [66,52,26,6,-7,-26,-38,-37,-27,-11,9,30,52,66,66,66]]
const mix=(a,b,w)=>a+(b-a)*w
const unit=x=>Math.max(0,Math.min(x,1))
const smooth=x=>unit(x)**2*(3-2*unit(x))
const acos=x=>Math.acos(Math.min(1,Math.max(-1,x)))
function sample(a,x){
 const i=Math.floor(x),t=x-i,p=a[(i+15)&15],q=a[i&15],r=a[(i+1)&15],s=a[(i+2)&15]
 return .01*(q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p))))
}
// Left/right carry, forward lean, lift, idle breathing rate, stance offset.
// Weapon arm is L on our rigs. IDs 5/6 are reserved by old saves.
const gait={
 1:[.58,.32,.16,.84,2.05,.16],2:[.91,.39,.14,1,2.28,.18],
 3:[.64,.7,.23,1.13,2.85,.21],4:[.26,.68,.08,.86,1.87,.09],
 7:[.22,.58,.1,.94,2.58,.1],8:[.23,.53,.09,.9,1.98,.12],
 9:[.87,.34,.17,1.05,2.41,.21],10:[.3,.67,.09,.96,2.14,.1],
 11:[.72,.29,.13,.94,2.2,.18],12:[.72,1,.21,1.08,2.62,.2],
 13:[.62,.83,.12,1.09,2.73,.11]
}
export function footwork(b,id){
 const [weapon,free,lean,lift,rate,stance]=gait[id]||gait[4]
 const upper=-b.calfL.position.y,lower=Math.hypot(b.footL.position.y,b.footL.position.z)
 const length=upper+lower,sole=b.mantle?.102:.086,offset=Math.atan2(b.footL.position.z,-b.footL.position.y)
 const legs=[-1,1].map(s=>{
  const k=s<0?'L':'R'
  return {s,thigh:b['thigh'+k],shin:b['calf'+k],foot:b['foot'+k]}
 })
 let frame=0,weight=0,running=0,brake=0
 const read=(i,x)=>mix(sample(walk[i],x),sample(run[i],x),running)
 return {
  rate,lean,weapon,free,arm:0,sway:0,brake:0,move:0,
  step(speed,dt,scale){
   const v=Math.min(110,Math.max(0,speed)),previous=weight
   weight=mix(weight,smooth(v/20),1-Math.exp(-dt*(v?18:14)))
   running=mix(running,smooth((v-26)/34),1-Math.exp(-dt*17))
   // Advance by world distance, never by render-frame count. No root motion
   // goes back to the server. Cap cadence on dashes and very short legs.
   frame=(frame+16*dt*Math.min(2.28,v/(17.5*scale*length*mix(1.76,3.08,running))))%16
   brake=(brake+Math.max(0,previous-weight))*Math.exp(-dt*9)
   this.move=weight
   this.brake=brake
   this.sway=weight*Math.sin(frame*Math.PI/8+.48)
   this.arm=(read(4,frame)-read(4,frame+8))*.5*weight
   return weight*(length*read(3,frame)+.046)-brake*.06
  },
  plant(turn,loss){
   const hips=b.hips
   for(const {s,thigh,shin,foot} of legs){
    const x=frame+(s>0?8:0),pitch=read(2,x)*weight*.83
    // Keep a planted ankle in world height even as the hips settle on a hit.
    const clearance=Math.max(0,read(1,x)*length*lift*weight,.158*Math.sin(pitch),-.06*Math.sin(pitch))
    const y=Math.max(.08,hips.position.y+thigh.position.y+thigh.position.x*hips.rotation.z-sole-clearance)
    const z=length*mix(-s*stance,read(0,x),weight)+thigh.position.x*hips.rotation.y
    const d=Math.max(Math.abs(upper-lower)+.001,Math.min(length-.001,Math.hypot(y,z)))
    const hip=Math.atan2(-z,y)-acos((upper*upper+d*d-lower*lower)/(2*upper*d))
    const knee=Math.PI-acos((upper*upper+lower*lower-d*d)/(2*upper*lower))
    thigh.rotation.set(mix(hip-hips.rotation.x,-.28,loss),s*(.11-.074*weight),s*(.13-.074*weight)-.08*turn)
    shin.rotation.set(mix(knee+offset,.48,loss),0,0)
    foot.rotation.set(mix(pitch-hip-knee-offset,0,loss),.066*s,-.06*s)
   }
  }
 }
}
// Pull back, make contact on the server's damage beat, then follow through.
export function strike(phase,heavy){
 const hit=heavy?.2/.5:.13/.38,load=hit*.56
 if(phase<load)return -.42*smooth(phase/load)
 if(phase<hit)return mix(-.42,1.1,smooth((phase-load)/(hit-load)))
 return 1.1*(1-smooth((phase-hit)/(1-hit)))
}

// Authored upper-body poses for the game's own grips. Keep long props
// upright in chest space independently of elbow flexion.
const rotation=new Euler(),target=new Quaternion()
function grip(b,k,x,y,z){
 const held=b['held'+k]
 held.quaternion.copy(b['arm'+k].quaternion).multiply(b['fore'+k].quaternion)
  .multiply(b['hand'+k].quaternion).invert()
  .multiply(target.setFromEuler(rotation.set(x,y,z,'YXZ')))
}
export function weaponPose(b,id,action,phase,move,arm,swing,guard,ult,sec){
 const {armL:l,armR:r,foreL:el,foreR:er,chest,neck}=b
 const cast=Math.max(0,swing,guard),load=Math.max(0,-swing),reverse=action==='attack2'?-1:1
 const lift=action==='attack3'?load*2:0
 const breath=Math.sin(sec*2.13)
 if(id===1||id===11||id===12){
  const blade=id===12,shield=id===11
  const reach=blade?1.28:shield?1.06:.88
  chest.rotation.y=.13-1.68*b.hips.rotation.y+reverse*(.86*cast-.65*load)-.38*guard
  l.rotation.set(-.19+.52*arm*(1-cast)-reach*cast-.79*load-1.12*lift,.02+.43*swing*reverse,-.3-.34*load-.19*cast)
  el.rotation.x=-.87+.22*cast-.42*load-.18*move
  grip(b,'L',.24+.12*arm+1.46*cast-.81*load-.8*lift,reverse*(.69*cast-.34*load),.18-.57*cast*reverse)
  if(!blade){
   r.rotation.set(-.33-.24*arm-.55*guard+.16*cast,-.21-.4*guard,.31-.25*guard)
   er.rotation.set(-1.03+.17*move-.24*guard,0,-.09)
   grip(b,'R',-.08,.44-.42*guard,.06+.13*guard)
  }else{
   r.rotation.x=-.35-arm+.56*cast-.72*load
   r.rotation.z=.28+.62*cast
  }
 }else if(id===2||id===9){
  const aim=action==='shot'?smooth(phase/.21)*(1-smooth((phase-.38)/.62)):cast,tilt=id===9?.38:-.19
  chest.rotation.y=-.26-.87*aim+.14*b.hips.rotation.y
  r.rotation.set(-.4-1.03*aim-.32*arm,-.22+.51*aim,.27+.47*aim)
  er.rotation.set(-.85+.72*aim,0,0)
  grip(b,'R',.15-.28*aim,-.24+1.37*aim,tilt*(1-.78*aim))
  const release=smooth((phase-(action==='shot'?.28:.48))/.12),draw=aim*(1-release)
  l.rotation.x=-.14+.8*arm*(1-aim)-.46*aim
  l.rotation.z=-.25-.79*aim
  el.rotation.set(-.91-1.19*aim,.54*aim,.67*aim)
  drawBow(b,draw,aim)
 }else if(id===3){
  // Alternate lead and rear fist, with a high double guard.
  const jab=reverse===1?cast:0,cross=reverse===-1?cast:0
  chest.rotation.y=.14+.97*reverse*swing
  l.rotation.set(-.28+.4*arm-1.3*jab-.23*guard,.26,-.31-.48*lift)
  r.rotation.set(-.32-.4*arm-1.26*cross-.22*guard,-.23,.29)
  el.rotation.x=-1.86+1.71*jab-.4*guard
  er.rotation.x=-1.85+1.7*cross-.42*guard
 }else if(id===7){
  // Lyre held across the chest, right hand brushes the strings.
  chest.rotation.y=.11*breath+.24*cast
  l.rotation.set(-.19+.08*arm-.28*ult,.58,-.09)
  el.rotation.x=-1.27
  r.rotation.set(-.11-.34*cast,-.97,.07)
  er.rotation.set(-1.44-.38*cast,0,.17+.24*Math.sin(phase*12)*cast)
  grip(b,'L',.11,-.18,.23+.14*cast)
 }else if(id===13){
  const flick=Math.sin(phase*16)*cast
  chest.rotation.y=.19*breath+.48*cast
  l.rotation.x=-.36+.52*arm-.94*cast
  el.rotation.x=-1.18-.44*cast+.32*flick
  r.rotation.z=.29+.86*cast
  grip(b,'L',.13+.21*arm+.73*flick,.05,.24+.35*cast)
 }else if(id===4||id===8||id===10){
  const frost=id===8,tide=id===10
  chest.rotation.y=.11*breath+(frost?.51:tide?-.4:.21)*cast
  l.rotation.set(-.24+.19*arm-(frost?1.06:.57)*cast,.19,-.36-(tide?.58:.16)*cast)
  el.rotation.x=-1.08+.36*cast
  r.rotation.x=-.24-.55*arm-(tide?.67:1.32)*cast
  r.rotation.z=.22+(tide?.92:frost?.22:.63)*cast
  er.rotation.x=-.69-.32*move-(frost?.16:.49)*cast
  grip(b,'L',.12+.11*arm+(frost?1.06:tide?.42:.19)*cast,.13,.19+(tide?.43:.07)*cast)
 }
 neck.rotation.y=-.73*chest.rotation.y
}

const down=new Vector3(0,-1,0),nock=new Vector3(),pole=new Vector3(),fore=new Vector3()
const upperQ=new Quaternion(),lowerQ=new Quaternion()
// The bowstring runs from the two limb tips to a shared nock. During the
// draw, solve shoulder and elbow against that point in the chest frame.
function drawBow(b,draw,aim){
 const pull=.39*draw,angle=Math.atan2(pull,.68)
 b.upperString.rotation.x=angle
 b.lowerString.rotation.x=-angle
 b.upperString.scale.y=b.lowerString.scale.y=Math.hypot(.68,pull)/.68
 if(aim<=0)return
 const a=b.armL,f=b.foreL
 nock.set(0,0,-.307-pull)
 for(const bone of [b.heldR,b.handR,b.foreR,b.armR])nock.applyQuaternion(bone.quaternion).add(bone.position)
 nock.sub(a.position)
 const u=-f.position.y,l=-b.handL.position.y,d=Math.min(u+l-.001,Math.max(.02,nock.length()))
 const along=(u*u+d*d-l*l)/(2*d)
 nock.normalize()
 pole.set(-1,.2,-.7);pole.addScaledVector(nock,-pole.dot(nock)).normalize()
 pole.multiplyScalar(Math.sqrt(Math.max(0,u*u-along*along))).addScaledVector(nock,along)
 fore.copy(nock).multiplyScalar(d).sub(pole)
 upperQ.setFromUnitVectors(down,pole.normalize())
 lowerQ.setFromUnitVectors(down,fore.normalize()).premultiply(target.copy(upperQ).invert())
 const blend=smooth(aim/.83)
 a.quaternion.slerp(upperQ,blend)
 f.quaternion.slerp(lowerQ,blend)
}
