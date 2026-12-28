import {Quaternion,Vector3} from 'three'

// Poses use the simulation's wind/impact phases. Read shapes rather than
// translated cast names. A ring and a sweep can share the same skeleton.
export function formFor(type,u,marks){
 if(!u?.foe||u.dummy||u.dead||u.stagger||u.player)return ''
 const own=h=>h.source===u.id
 if(type==='soldier')return marks?.some(h=>own(h)&&h.shape==='cone')?'cut':''
 if(type==='wisp')return marks?.some(h=>own(h)&&h.shape==='line')?'needle':''
 if(type==='warden'){
  if(marks?.some(h=>own(h)&&h.shape==='cone'))return 'sweep'
  if(u.boss&&marks?.some(h=>own(h)&&h.shape==='ring'))return 'pound'
 }
 if(type==='wyrm'){
  if(u.boss){
   if(marks?.some(h=>own(h)&&(h.shape==='soak'||h.step)))return 'breath'
   if(marks?.some(h=>own(h)&&h.shape==='cone')){
    return marks.some(h=>own(h)&&h.shape==='circle')?'breath':'snap'
   }
  }else if(marks?.some(h=>own(h)&&h.shape==='cone'))return 'fan'
  else if(marks?.some(h=>own(h)&&h.impact==='line'))return 'pierce'
 }
 return ''
}

const smooth=(p,a,b)=>{
 const x=Math.min(1,Math.max(0,(p-a)/(b-a)))
 return x*x*(3-2*x)
}
// Express the pole axis in the actor's forward frame. A wrist bend alone
// would turn the tip skyward when the shoulder rotates through the strike.
const up=new Vector3(0,1,0),aim=new Vector3(),parent=new Quaternion(),grip=new Quaternion()
function staff(b,a,h){
 const mix=Math.min(1,a+h)
 if(!mix)return
 parent.copy(b.hips.quaternion).multiply(b.chest.quaternion).multiply(b.armR.quaternion).multiply(b.foreR.quaternion)
 const pitch=-.46+2.51*h/mix
 aim.set(.19+.17*h,Math.cos(pitch),Math.sin(pitch)).normalize()
 grip.setFromUnitVectors(up,aim).premultiply(parent.invert())
 b.handR.quaternion.slerp(grip,mix)
}

// The centre starts first. Shoulders follow, then the forearm or wing tips.
// Both sides of the wind -> slam boundary have exactly the same pose.
export function strikePose(b,form,action,p,reduced){
 const heavy=form==='pound'||form==='sweep'||form==='breath'
 const wind=action==='wind'
 const start=heavy?.69:form==='cut'?.74:.77
 const drive=wind?smooth(p,start,1):1-smooth(p,heavy?.23:.06,1)
 const lead=wind?smooth(p,start-.09,.96):1-smooth(p,.04,.93)
 const brace=wind?smooth(p,0,heavy?.38:.48)*(1-lead):0
 const pull=wind?smooth(p,.13,heavy?.61:.67)*(1-drive):0
 const follow=wind||reduced?0:Math.sin(Math.PI*p)*(1-p)
 const force=reduced?.65:1
 const a=brace*force,w=pull*force,h=drive*force,q=lead*force
 const {hips,chest,neck}=b
 if(form==='cut'||form==='sweep'){
  // The pole is in handR. The free hand counterbalances instead of mirroring it.
  const s=form==='sweep'?1.23:.78
  hips.position.y-=.046*a+.055*q
  hips.rotation.y+=.17*(a-q)
  chest.rotation.y+=s*(.54*a-.64*q)
  chest.rotation.x+=-.12*a+.25*q
  chest.rotation.z+=-.16*a+.15*h
  neck.rotation.y+=s*(-.48*a+.54*q)
  b.armR.rotation.x-=1.96*w+1.21*h
  b.armR.rotation.z+=.68*w-.36*h
  b.armR.rotation.y+=.42*w-(form==='cut'?.08:.46)*h
  b.foreR.rotation.x+=-.57*w+.42*h
  b.handR.rotation.x+=.58*w+.86*h+.29*follow
  b.armL.rotation.x+=-.58*a+.58*h
  b.armL.rotation.z-=.33*a+.42*h
  b.foreL.rotation.x-=.44*a
  if(form==='cut'){
   staff(b,w,h)
   for(const side of ['L','R']){
    const flex=.22*a+.27*q
    b['thigh'+side].rotation.x-=flex
    b['calf'+side].rotation.x+=flex*1.9
   }
  }
 }else if(form==='pound'){
  // Floating construct. Raise the core, then drive both fists down alongside it.
  hips.position.y+=.20*a-.31*q-.018*follow
  chest.rotation.x+=-.23*a+.54*q
  chest.rotation.y+=.32*a
  neck.rotation.x+=.24*a-.28*q
  for(const s of [-1,1]){
   const side=s<0?'L':'R'
   const arm=b['arm'+side],fore=b['fore'+side]
   arm.rotation.x-=w*(2.20+.18*s)+(.86-.12*s)*h
   arm.rotation.z+=s*(.72*w+.09*h)
   fore.rotation.x+=-.46*w+.43*h
   b['hand'+side].rotation.x-=.51*h
  }
 }else if(form==='needle'){
  // Pull back in the air, level the head along the line, curl the stinger.
  hips.position.y+=.18*a-.13*q
  hips.position.z+=-.16*a+.21*q-.067*follow
  hips.rotation.x+=-.46*a+.46*q
  neck.rotation.x+=.31*a-.23*h
  b.tail.rotation.x-=.71*w+1.45*h-.29*follow
  b.tail.rotation.y*=1-Math.max(a,h)
  b.finL.rotation.z+=-.53*w+.51*h
  b.finR.rotation.z=-b.finL.rotation.z
 }else{
  const breath=form==='breath',fan=form==='fan',bite=form==='snap'
  // On the existing straight follow-up, crouch and take a short second
  // hop. Keep the actor root, shadow centre and attack origin fixed.
  const rise=form==='pierce'&&wind&&!reduced?smooth(p,.23,.58)*(1-smooth(p,.66,.98)):0
  const lift=fan?.105:form==='pierce'?-.064:.008
  hips.position.y+=lift*a-.008*q+.32*rise
  chest.rotation.x+=-(breath?.26:.12)*a+.095*q
  neck.rotation.x+=-(breath?.64:.37)*w+.26*h+.17*follow
  b.jaw.rotation.x=(breath?.78:bite?.59:.39)*h+.21*w
  b.tail.rotation.y+=.37*a-.47*q-.22*follow
  for(const s of [-1,1]){
   const side=s<0?'L':'R',wing=b['wing'+side]
   // Fan spreads wide then beats down. A piercing follow-up keeps wings swept.
   const fold=breath?.95:fan?.33:.61
   wing.rotation.y+=s*(fold*w+(form==='pierce'?.9:-.19)*h)
   wing.rotation.z+=s*((fan?.57:-.22)*w-(fan?.64:.27)*h+.24*follow)
   wing.rotation.x-=.31*w-.28*h+.43*rise
   const bend=.19*a+.29*q
   b['thighf'+side].rotation.x-=bend
   b['calff'+side].rotation.x+=1.6*bend
   b['pawf'+side].rotation.x-=.6*bend
  }
 }
}

// Added after the normal hit reaction. A broken guard buckles but stays
// upright. A dead creature folds and stops beating its wings before sinking.
export function collapse(b,type,broken,loss,flinch){
 const drop=broken*(1-loss),fold=drop*.62+loss
 if(type==='warden'||type==='soldier'){
  b.armR.rotation.x+=.57*drop-.33*flinch
  b.armL.rotation.x+=.21*drop+.14*flinch
  b.foreR.rotation.x+=.42*drop
  b.handR.rotation.x+=.92*drop+.72*loss
  b.chest.rotation.z-=.46*loss
  if(type==='warden')b.hips.position.y-=.12*drop
 }else if(type==='wyrm'){
  b.wingR.rotation.x+=(-.81-b.wingR.rotation.x)*loss
  b.wingL.rotation.x=b.wingR.rotation.x
  b.wingR.rotation.z+=(-.21-b.wingR.rotation.z)*loss
  b.wingL.rotation.z=-b.wingR.rotation.z
  b.wingR.rotation.y+=1.03*fold
  b.wingL.rotation.y-=1.03*fold
  b.wingR.rotation.z-=.49*fold+.23*flinch
  b.wingL.rotation.z+=.49*fold+.23*flinch
  b.neck.rotation.x+=.28*drop
  b.tail.rotation.y*=1-loss
  b.hips.rotation.x-=.84*loss
  b.hips.position.y+=.29*loss
  b.chest.rotation.z+=.54*loss
 }else if(type==='wisp'){
  b.hips.position.y-=.27*fold
  b.hips.rotation.z+=.94*loss
  b.finL.rotation.z=b.finL.rotation.z*(1-fold)+.87*fold
  b.finR.rotation.z=-b.finL.rotation.z
 }
}
