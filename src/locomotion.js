import {Euler,Quaternion,Vector3} from 'three'
const mix=(a,b,w)=>a+(b-a)*w
const unit=x=>Math.max(0,Math.min(x,1))
const smooth=x=>unit(x)**2*(3-2*unit(x))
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
const thumb=new Vector3(0,0,1),shaft=new Vector3(),limb=new Quaternion(),spare=new Vector3()
/** Painted bodies have real fists: turn the wrist until the fist runs along
 * the shaft, then put the shaft inside it. */
function wrap(b,k,want){
 const hand=b['hand'+k],held=b['held'+k],palm=hand.userData.palm
 if(!palm)return
 limb.copy(b['arm'+k].quaternion).multiply(b['fore'+k].quaternion).invert()
 shaft.set(0,1,0).applyQuaternion(want).applyQuaternion(limb)
 hand.quaternion.setFromUnitVectors(thumb,shaft)
 return ()=>held.position.fromArray(palm).sub(spare.set(0,0,b.upperString?.02*held.scale.z:0).applyQuaternion(held.quaternion))
}
function grip(b,k,x,y,z){
 const held=b['held'+k],seat=wrap(b,k,target.setFromEuler(rotation.set(x,y,z,'YXZ')))
 held.quaternion.copy(b['arm'+k].quaternion).multiply(b['fore'+k].quaternion)
  .multiply(b['hand'+k].quaternion).invert()
  .multiply(target)
 seat?.()
}
export function weaponPose(b,id,action,phase,move,arm,swing,guard,ult,sec,reduced=false){
 const {armL:l,armR:r,foreL:el,foreR:er,chest,neck}=b
 const cast=Math.max(0,swing,guard),load=Math.max(0,-swing),reverse=action==='attack2'?-1:1
 const lift=action==='attack3'?load*2:0
 const breath=Math.sin(sec*2.13)
 // The server has already launched the projectile at phase zero. At
 // release the wrist leaves the string, not the other way round.
 const shot=!reduced&&(action==='shot'||action==='Q')
 const brace=shot?1-smooth((phase-.28)/.72):0
 const snap=shot?smooth(phase/.14)*(1-smooth((phase-.14)/.49)):0
 if(id===2||id===9){
  const aim=shot?brace:action==='shot'?smooth(phase/.21)*(1-smooth((phase-.38)/.62)):cast,tilt=id===9?.38:-.44
  chest.rotation.y=-.26-.87*aim+.14*b.hips.rotation.y+.15*snap
  chest.rotation.x-=.11*brace
  chest.rotation.z+=(id===9?.12:-.17)*snap
  r.rotation.set(-.4-1.03*aim-.32*arm,-.22+.51*aim,.27+.47*aim)
  er.rotation.set(-.85+.72*aim,0,0)
  // Keep Zhuo Hang's idle bow clear of the forearm. Both arches return
  // to the same shooting plane as the string reaches full draw.
  grip(b,'R',.15-.28*aim,-.24+1.37*aim+(id===2?.62*(1-aim):0),tilt*(1-.78*aim)+(id===2?.055*aim:0))
  const release=smooth((phase-(action==='shot'?.28:.48))/.12),draw=aim*(1-release)
  l.rotation.x=-.14+.8*arm*(1-aim)-.46*aim
  l.rotation.z=-.25-.79*aim
  el.rotation.set(-.91-1.19*aim,.54*aim,.67*aim)
  if(shot){
   // Counterbalanced release. The bow arm holds the shot line as
   // the drawing elbow travels back and the string settles.
   const free=smooth(phase/.17)
   l.rotation.y-=.68*free*brace
   l.rotation.x+=.42*snap
   el.rotation.x-=.29*snap
   r.rotation.x-=.13*snap
   drawBow(b,brace*(1-smooth(phase/.105))-.046*Math.sin(phase*39)*snap,aim*(1-free))
  }else drawBow(b,draw,aim)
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
 if(shot&&id!==2&&id!==9&&id!==3){
  const flick=brace-.63*snap
  if(id===8){
   // Send the ice from a high wrist and let the rod dip into the recoil.
   l.rotation.x-=1.14*flick;el.rotation.x+=.68*flick
   r.rotation.z+=.68*brace
   chest.rotation.x+=.22*snap-.12*brace
  }else if(id===4||id===10){
   const side=id===4?1:-1
   chest.rotation.y+=side*(.57*brace-.87*snap)
   chest.rotation.z+=side*.23*snap
   r.rotation.x-=1.24*brace;er.rotation.x+=.48*brace
   l.rotation.z-=.58*brace
  }else if(id===7){
   r.rotation.y+=.82*flick;er.rotation.x-=.34*brace
   chest.rotation.z+=.14*snap
  }else if(id===13){
   l.rotation.x-=1.17*flick;el.rotation.x+=.52*brace
   r.rotation.z+=.72*brace;chest.rotation.y-=.37*brace
  }
 }
 neck.rotation.y=-.73*chest.rotation.y
}

const down=new Vector3(0,-1,0),nock=new Vector3(),pole=new Vector3(),fore=new Vector3()
const upperQ=new Quaternion(),lowerQ=new Quaternion(),reach=new Vector3()
// The bowstring runs from the two limb tips to a shared nock. During the
// draw, solve shoulder and elbow against that point in the chest frame.
function drawBow(b,draw,aim){
 const pull=.39*draw,angle=Math.atan2(pull,.68)
 b.upperString.rotation.x=angle
 b.lowerString.rotation.x=-angle
 b.upperString.scale.y=b.lowerString.scale.y=Math.hypot(.68,pull)/.68
 if(aim<=0)return
 const a=b.armL,f=b.foreL
 nock.set(0,0,-.307-pull).multiply(b.heldR.scale)
 for(const bone of [b.heldR,b.handR,b.foreR,b.armR])nock.applyQuaternion(bone.quaternion).add(bone.position)
 nock.sub(a.position)
 // The string is pulled by the fingers, not by the wrist.
 const palm=b.handL.userData.palm
 reach.copy(b.handL.position);if(palm)reach.add(spare.fromArray(palm))
 const u=-f.position.y,l=reach.length(),d=Math.min(u+l-.001,Math.max(.02,nock.length()))
 const along=(u*u+d*d-l*l)/(2*d)
 nock.normalize()
 pole.set(-1,.2,-.7);pole.addScaledVector(nock,-pole.dot(nock)).normalize()
 pole.multiplyScalar(Math.sqrt(Math.max(0,u*u-along*along))).addScaledVector(nock,along)
 fore.copy(nock).multiplyScalar(d).sub(pole)
 upperQ.setFromUnitVectors(down,pole.normalize())
 lowerQ.setFromUnitVectors(reach.normalize(),fore.normalize()).premultiply(target.copy(upperQ).invert())
 const blend=smooth(aim/.83)
 a.quaternion.slerp(upperQ,blend)
 f.quaternion.slerp(lowerQ,blend)
 if(palm)b.handL.quaternion.slerp(upperQ.identity(),blend)
}
