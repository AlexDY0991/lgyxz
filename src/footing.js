// Body weight on top of the authored pose. Work in the pelvis frame:
// solve the two links to the old ankle, then undo the turn at the boot.
// No changes to the controller, collision shape or combat clock.
import {Vector3,Quaternion} from 'three'
const upper=new Vector3(),lower=new Vector3(),axis=new Vector3(),pole=new Vector3()
const target=new Vector3(),knee=new Vector3(),shift=new Vector3()
const rotate=new Quaternion(),shin=new Quaternion(),boot=new Quaternion()
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const beat=(p,peak,end)=>ease(p/peak)*(1-ease((p-peak)/(end-peak)))

function support(thigh,calf,foot){
 shin.copy(thigh.quaternion).multiply(calf.quaternion)
 boot.copy(shin).multiply(foot.quaternion)
 upper.copy(calf.position).applyQuaternion(thigh.quaternion)
 lower.copy(foot.position).applyQuaternion(shin)
 const a=upper.length(),b=lower.length()
 target.addVectors(upper,lower).sub(shift)
 const length=target.length()
 if(!length||!a||!b)return
 axis.copy(target).divideScalar(length)
 // Keep the knee on its original side of the leg. The authored angle
 // matters here: boots and skirted bodies have different bind poses.
 pole.crossVectors(lower,upper).cross(axis)
 if(pole.lengthSq()<1e-10){
  pole.set(0,0,1).applyQuaternion(thigh.quaternion)
  pole.addScaledVector(axis,-pole.dot(axis))
 }
 pole.normalize()
 const d=Math.min(a+b,Math.max(Math.abs(a-b)+1e-6,length))
 const along=(a*a-b*b+d*d)/(2*d)
 knee.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 target.copy(axis).multiplyScalar(d).sub(knee)
 rotate.setFromUnitVectors(upper.normalize(),knee.normalize())
 thigh.quaternion.premultiply(rotate)
 rotate.setFromUnitVectors(lower.normalize(),target.normalize())
 shin.premultiply(rotate)
 calf.quaternion.copy(thigh.quaternion).invert().multiply(shin)
 foot.quaternion.copy(shin).invert().multiply(boot)
}

// Limit the horizontal travel before either leg would have to stretch.
// Intersect the requested path with each ankle's reach sphere.
function reach(thigh,calf,foot,drop,travel){
 shin.copy(thigh.quaternion).multiply(calf.quaternion)
 upper.copy(calf.position).applyQuaternion(thigh.quaternion)
 lower.copy(foot.position).applyQuaternion(shin)
 const radius=calf.position.length()+foot.position.length()
 target.addVectors(upper,lower).sub(drop)
 const a=travel.lengthSq(),b=target.dot(travel),c=target.lengthSq()-radius*radius
 if(a-2*b+c<=0||a<1e-10)return 1
 return clamp((b+Math.sqrt(Math.max(0,b*b-a*c)))/a)
}

export function transfer(b,x,y,z){
 const root=b.hips
 rotate.copy(root.quaternion).invert()
 axis.set(0,y,0).applyQuaternion(rotate)
 shift.set(x,0,z).applyQuaternion(rotate)
 const scale=Math.min(reach(b.thighL,b.calfL,b.footL,axis,shift),reach(b.thighR,b.calfR,b.footR,axis,shift))
 root.position.x+=x*scale;root.position.y+=y;root.position.z+=z*scale
 shift.multiplyScalar(scale).add(axis)
 support(b.thighL,b.calfL,b.footL)
 support(b.thighR,b.calfR,b.footR)
}

export function footing(b,id,leg){
 let moving=0,time=1,strength=0,side=1,speed=0
 const mass=id===1||id===12?1.12:id===11?.97:.86
 return (v,dt,phase,action,p,blocked)=>{
  const was=speed
  speed=v
  if(blocked||dt>.16||action==='dodge'||action==='impact'){
   time=1;moving=0;speed=0
   return
  }
  time+=dt
  if(v>=28){
   moving=Math.min(.3,moving+dt)
   time=1
  }else if(v<12){
   if(moving>=.12&&was>=12){
    time=0
    strength=mass*ease(moving/.24)
    side=Math.sin(phase*Math.PI*2)>0?1:-1
   }
   moving=0
  }
  const third=action==='attack3',reverse=action==='attack2'
  const strike=(id===1||id===11||id===12)&&(third||reverse||action==='attack')
  if(!strike&&time>=.39)return
  // A fast plant, momentum in the shoulders, then a slower recovery.
  const stop=strength*beat(time,.093,.34)*(strike?1-ease(p*5):1)
  const lag=strength*beat(time,.145,.39)*(strike?1-ease(p*5):1)
  const impact=third?.4:.13/.38
  const load=strike?beat(p,impact*.54,impact):0
  const drive=strike?beat(p-impact*.54,impact*.46,.96-impact*.54):0
  const power=third?1:reverse?.68:.56
  const hand=reverse?-1:1
  const sink=.146*stop+power*(.079*load+.127*drive)
  const press=power*(.162*drive-.104*load)
  if(sink>0)transfer(b,leg*(side*.061*stop+hand*power*(.048*drive-.056*load)),-leg*sink,leg*(.137*stop+press))
  b.chest.rotation.x+=.31*lag+power*(.18*drive-.14*load)
  b.chest.rotation.z-=side*.122*stop+hand*power*(.105*drive-.084*load)
  b.neck.rotation.x-=.2*lag+.088*drive
  if(b.mantle){
   b.mantle.rotation.x+=.26*stop-.2*lag
   b.hem.rotation.x+=.32*lag+.16*drive
  }
 }
}
