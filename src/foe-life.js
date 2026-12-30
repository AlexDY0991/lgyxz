// Read the target chosen by the encounter. A flanker can keep watching
// its prey independently of the direction its feet are travelling.
const families={
 hound:'pack',wolf:'pack',elk:'pack',wyrm:'pack',
 soldier:'guard',mirror:'guard',acolyte:'guard',scribe:'guard',warden:'guard',bare:'guard',
 moth:'wing',ray:'wing',wisp:'wing',moss:'bud',crab:'claw'
}
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const between=(t,a,b)=>ease((t-a)/(b-a))
const beat=(t,a,b,c)=>between(t,a,b)*(1-between(t,b,c))
const signed=a=>Math.atan2(Math.sin(a),Math.cos(a))
const sides=['L','R']

export function attention(type){
 const family=families[type]
 if(!family)return null
 let alert=false,elapsed=1,look=0,hurt=0,ready=0,last
 return (b,u,sec,dt,yaw,bearing,move,blocked,loss)=>{
  // Never carry a reaction across an actor reuse, stun, attack or a cut.
  if(blocked||!u?.foe||u.boss||u.dummy||u.player||u.stagger||u.stun||u.cast||dt>.18||dt<0){
   last=u?.id;alert=!!u?.aggressive;look=ready=hurt=0;elapsed=1
   return 0
  }
  if(loss>0){
   fall(b,family,loss)
   alert=false;look=ready=hurt=0;elapsed=1;last=null
   return 0
  }
  if(last!==u.id){
   last=u.id;alert=false;look=ready=hurt=0;elapsed=1
  }
  if(u.aggressive&&!alert)elapsed=0
  alert=!!u.aggressive
  elapsed=alert?Math.min(1,elapsed+dt):1
  ready+=((alert?1:0)-ready)*(1-Math.exp(-dt*(alert?16:8)))
  const wound=u.mhp>0?ease((.38-u.hp/u.mhp)/.23):0
  hurt+=(wound-hurt)*(1-Math.exp(-dt*11))
  const offset=alert&&Number.isFinite(bearing)?signed(bearing-yaw):0
  const desired=Math.max(-.94,Math.min(.94,offset))*(1-between(Math.abs(offset),2.2,3.14))
  look+=(desired-look)*(1-Math.exp(-dt*23))
  if(!alert&&ready<.001&&hurt<.001)return 0
  const start=beat(elapsed,0,.105,.39),late=beat(elapsed,.055,.22,.51)
  const breath=Math.sin(sec*6.7)*hurt
  const side=u.id%2?1:-1
  const neck=b.neck.rotation,chest=b.chest.rotation,hips=b.hips
  neck.y+=look*.78
  chest.y+=look*.22*(1-.54*move)
  if(family==='pack'){
   // Ears go up, then the shoulders settle into a lower pursuit.
   neck.x+=-.46*start-.18*ready+.51*hurt+.082*breath
   neck.z+=side*.21*hurt
   chest.x+=.23*ready-.32*start+.14*hurt
   hips.position.y+=.052*start-.062*ready-.063*hurt
   hips.rotation.z+=side*.102*hurt
   b.tail.rotation.x+=.59*ready-.93*hurt
   b.tail.rotation.y+=look*.59+.39*side*hurt
   if(type==='wyrm'){
    const spread=.58*start-.25*late-.43*hurt
    b.wingL.rotation.z-=spread
    b.wingR.rotation.z+=spread
    b.jaw.rotation.x+=.52*start+.18*ready+.24*hurt+.1*breath
   }
   if(b.mandible){
    b.earL.rotation.x+=.48*start-.73*hurt
    b.earR.rotation.x+=.64*late-.52*hurt
    b.earL.rotation.z+=.38*late
    b.earR.rotation.z-=.38*start
    b.mandible.rotation.x+=.49*start+.14*ready+.21*hurt+.13*breath
   }
   for(const k of sides){
    const limp=(k==='L'?side:-side)*hurt
    const knee=.13*ready+.24*late+.18*hurt+.15*limp
    b['thighf'+k].rotation.x-=knee
    b['calff'+k].rotation.x+=1.86*knee
    b['pawf'+k].rotation.x-=.86*knee
   }
  }else if(family==='guard'){
   // Bring the haft across the chest. The cloth follows the hand.
   const raise=.62*ready+.39*late-.91*hurt
   b.armR.rotation.x-=raise
   b.armR.rotation.z+=.29*ready+.34*start
   b.foreR.rotation.x-=.38*start+.25*ready-.31*hurt
   b.armL.rotation.x-=.34*ready+.77*hurt
   b.foreL.rotation.x-=1.04*hurt+.24*late
   b.armL.rotation.z+=.46*hurt-.34*start
   neck.x+=-.29*start+.16*ready+.31*hurt
   chest.x+=-.18*start+.42*hurt+.079*breath
   chest.z+=.24*hurt-.12*late
   hips.position.y-=.063*late+.081*hurt
   for(const s of sides){
    const bend=.19*late+(s==='L'?.12:.35)*hurt
    b['thigh'+s].rotation.x-=bend
    b['calf'+s].rotation.x+=1.72*bend
   }
   if(b.clapper)b.clapper.rotation.x+=.38*start-.61*late+.18*breath
   if(b.crest){
    b.crest.rotation.x-=.41*late+.16*breath
    b.scarf.rotation.z+=.55*late
    b.beltBell.rotation.x+=.47*start-.41*late
   }
  }else if(family==='wing'){
   // One wing struggles to keep the animal aloft at low health.
   hips.position.y+=.27*start-.11*late-.36*hurt+.084*breath
   chest.z+=.39*look+side*(.24*hurt+.105*breath)
   chest.x-=.32*start-.15*hurt
   const flare=.62*start-.21*late
   b.finL.rotation.z-=flare
   b.finR.rotation.z+=flare
   const fin=side>0?b.finR:b.finL
   fin.rotation.z=fin.rotation.z*(1-.61*hurt)-side*.4*hurt
   b.tail.rotation.y-=.68*look
  }else if(family==='bud'){
   const squint=.32*start-.28*late+.25*hurt+.046*breath
   chest.y+=.37*look
   b.chest.scale.y*=1-squint
   b.chest.scale.x*=1+.43*squint
   b.chest.scale.z*=1+.43*squint
   b.cap.rotation.z+=side*(.3*late+.52*hurt)
   b.bud.rotation.x+=.66*start-.8*late+.94*hurt
   b.armL.rotation.z-=.72*late;b.armR.rotation.z+=.72*late
  }else{
   b.armL.rotation.x-=.71*start+.38*ready-.87*hurt
   b.armR.rotation.x-=.68*late+.38*ready
   b.thumbL.rotation.y+=.49*late
   b.thumbR.rotation.y-=.49*start
   chest.z+=side*.16*hurt
  }
  return start
 }
}

// Give each silhouette its own support point instead of pitching the
// whole body forward. Subtract only the generic fall already in the rig.
function fall(b,f,t){
 const first=between(t,0,.57),last=between(t,.26,1),bounce=beat(t,.6,.79,1)
 const hips=b.hips,chest=b.chest.rotation,neck=b.neck.rotation
 hips.rotation.x-=1.17*t*(f==='bud'?1-t:1)
 hips.rotation.z-=.15*t
 hips.position.y+=.7*t
 if(f==='pack'){
  hips.position.y-=.16*first+.29*last
  hips.rotation.x+=.29*(first-last)
  hips.rotation.z+=1.36*last
  neck.x+=.48*first-.26*last
  neck.y-=.42*last
  b.tail.rotation.y+=.52*first-.79*last
  for(const s of sides){
   b['thighf'+s].rotation.x-=.8*first
   b['calff'+s].rotation.x+=1.56*first
   b['thighb'+s].rotation.x+=.82*last
   b['calfb'+s].rotation.x-=1.58*last
  }
 }else if(f==='guard'){
  hips.position.y-=.33*first+.19*last
  hips.rotation.x+=.39*last
  chest.x+=.68*last
  chest.z-=.37*last
  neck.x+=.46*first
  b.armR.rotation.x-=.63*first-.48*last
  for(const s of sides){
   const knee=s==='R'?first:last
   b['thigh'+s].rotation.x-=.91*knee
   b['calf'+s].rotation.x+=2.12*knee
  }
 }else if(f==='wing'){
  hips.position.y-=.89*between(t,.08,.9)-.06*bounce
  chest.z+=.8*first-.44*last
  chest.x+=.34*last
  b.finL.rotation.z=b.finL.rotation.z*(1-first)-1.13*first+.35*last
  b.finR.rotation.z=b.finR.rotation.z*(1-last)+1.23*last-.26*bounce
 }else if(f==='bud'){
  // The cap's normal collapse already compensates .52 of the drop.
  hips.position.y-=.69*t
  b.cap.rotation.z+=.68*first-.21*bounce
  b.bud.rotation.x+=1.13*last
  b.chest.scale.y*=1-.41*last
 }else{
  hips.rotation.z+=1.46*last
  hips.position.y-=.13*last
  b.armL.rotation.x-=1.1*first
  b.armR.rotation.x-=1.37*last
 }
}
