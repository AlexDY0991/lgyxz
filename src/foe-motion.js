import {Quaternion,Vector3} from 'three'

/** They all hold a pole in the right hand and cut with it the same way. */
const poles=new Set(['soldier','mirror','acolyte'])
// Poses use the simulation's wind/impact phases. Read shapes rather than
// translated cast names. A ring and a sweep can share the same skeleton.
export function formFor(type,u,marks){
 if(!u?.foe||u.dummy||u.dead||u.stagger||u.player)return ''
 // Another coat, the same body: 'wyrm.ice' fights like 'wyrm'.
 type=String(type).split('.')[0]
 const own=h=>h.source===u.id
 if(poles.has(type))return marks?.some(h=>own(h)&&h.shape==='cone')?'cut':''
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
const up=new Vector3(0,1,0),aim=new Vector3(),parent=new Quaternion(),grip=new Quaternion(),still=new Quaternion()
function staff(b,a,h,arc=2.51){
 const mix=Math.min(1,a+h)
 if(!mix)return
 parent.copy(b.hips.quaternion).multiply(b.chest.quaternion).multiply(b.armR.quaternion).multiply(b.foreR.quaternion)
 const pitch=-.46+arc*h/mix
 aim.set(.19+.17*h,Math.cos(pitch),Math.sin(pitch)).normalize()
 grip.setFromUnitVectors(up,aim).premultiply(parent.invert())
 b.handR.quaternion.slerp(grip,mix)
 // The weapon leans away from the face at rest and lies true in a stroke.
 b.stave?.quaternion.slerp(still,mix)
}

// Read the model tag carried by each snapshot, including when a pooled
// actor is reused for a different outfit. Never infer identity from text.
const regalia={
 scribe:['brush','writ','scroll','pages'],
 'scribe.glass':['veil','edict','scroll','pages'],
 'scribe.tide':['tide','fork','scroll'],
 'scribe.wreck':['reedHat','fork','chimes'],
 'scribe.vigil':['reedHat','edict','tablet'],
 'scribe.seal':['veil','tablet','chimes','edict'],
 'scribe.rime':['reedHat','writ','chimes','brush'],
 'scribe.ice':['tide','writ','brush','pages'],
 'scribe.night':['chimes','veil','fork','scroll']
}
const patrol={
 'soldier.mine':['pick','pack','pitLamp'],'soldier.echo':['visor','pennon'],
 'soldier.ice':['spines','wrap'],'soldier.night':['visor','shadeHat'],
 'soldier.sand':['wrap','shadeHat'],'soldier.bazaar':['pennon','shadeHat','pack']
}
const gear=[...new Set(Object.values(patrol).flat())]
const pieces=[...new Set(Object.values(regalia).flat())]
function dressScribe(b,model){
 const active=regalia[model]||regalia.scribe
 for(const key of pieces)b[key].scale.setScalar(active.includes(key)?1:.0001)
}

/** Hangs straight down from a hand, whatever the arm above it is doing. */
const plumb=(b,n,side,swing=0,tilt=0)=>b[n].rotation.set(-b['arm'+side].rotation.x-b['fore'+side].rotation.x-b['hand'+side].rotation.x-b.chest.rotation.x-b.hips.rotation.x+swing,0,tilt)
/** up: 0 to 1 while it winds up, back to 0 as it comes down; down: the blow. */
const strokes=(s,quick=.15,hold=.45)=>({up:s.action==='wind'?s.ease(s.phase/.85):s.action==='slam'?1-s.ease(s.phase/quick):0,down:s.action==='slam'?s.ease(s.phase/quick)*(1-s.ease((s.phase-hold)/(1-hold))):0})
/** The people of the seven caves: one stroke each, and how they stand. */
const CELLAR={
 // Over both shoulders for the slips, then flung open.
 carver(b,s){
  const {up,down}=strokes(s);b.chest.rotation.y*=1-s.aim;b.chest.rotation.x+=.1-.16*up+.3*down;b.neck.rotation.x+=.14*(1-s.aim);b.neck.rotation.y+=.1*s.slow
  for(const k of ['L','R']){const e=k==='L'?-1:1;b['arm'+k].rotation.set(-.3-2.2*up-1.05*down,-e*.5*up,e*(.16+.1*up+1.05*down));b['fore'+k].rotation.set(-.65-1.35*up+.45*down,0,0)}
  b.crate.rotation.set(.04*s.late-.1*up+.25*down,0,.04*s.slow-.08*s.turn);b.crate.scale.set(1+.1*up,1+.06*up,1);b.stave.rotation.set(.5-.9*up,0,.3)
 },
 // Both fists on the iron, straight up and straight down.
 icecutter(b,s){
  const {up,down}=strokes(s,.13,.5);b.chest.rotation.y*=1-s.aim;b.chest.rotation.x+=.06-.2*up+.55*down;b.hips.position.y+=.05*up-.13*down
  b.armR.rotation.set(-.75-1.5*up-.3*down,0,.1-.12*(up+down));b.foreR.rotation.set(-.75+.1*up+.25*down,0,-.1*(up+down))
  b.armL.rotation.set(b.armL.rotation.x*(1-up-down)-2.1*up-1.15*down,.1*(up+down),.2-.1*(up+down));b.foreL.rotation.set(-.3-.5*up-.15*down,0,.35*(up+down))
  plumb(b,'stave','R',.06*s.late*(1-s.aim)-.05*s.move,.05*s.slow*(1-s.aim))
 },
 // The lamp goes round on its ring.
 drownling(b,s){
  const {up,down}=strokes(s,.3,.55);b.chest.rotation.y=b.chest.rotation.y*(1-s.aim)+.6*up-.75*down;b.chest.rotation.x+=.14;b.neck.rotation.z+=.2*(1-s.aim)+.06*s.late;b.neck.rotation.x+=.2
  b.armR.rotation.set(-.5-.75*up-.95*down,0,.3+.6*up-.2*down);b.foreR.rotation.set(-.35,0,0);b.armL.rotation.x-=.1;b.armL.rotation.z-=.08
  plumb(b,'oil','R',.14*s.late*s.alive-.12*s.move-.3*up+.8*down,.1*s.slow-.2*s.turn+.4*up-.5*down)
 },
 // The lamp under his sleeve, then all at once in your face.
 prior(b,s){
  const {up,down}=strokes(s,.1,.6);b.chest.rotation.y*=1-s.aim;b.chest.rotation.x+=.08+.1*up-.08*down;b.neck.rotation.x+=.1-.1*down
  b.armR.rotation.set(-.7-.15*up-.95*down,-.55*up,.12-.2*up+.06*down);b.foreR.rotation.set(-.55-1*up+.45*down,0,0)
  b.armL.rotation.set(-.15-1*up-.2*down,.6*up,-.14-.35*down);b.foreL.rotation.set(-.3-1*up,0,0)
  for(const n of ['thighL','thighR'])b[n].rotation.x*=.65
  plumb(b,'oil','R',.1*s.late*s.alive-.1*s.move+.35*down,.07*s.slow-.2*s.turn);plumb(b,'bell','L',.16*s.late-.2*s.move+.3*down,.12*s.slow-.3*s.turn)
 },
 // He has hardly any joints left: what moves, moves whole.
 scholar(b,s){
  const {up,down}=strokes(s,.17,.5);b.chest.rotation.y*=1-.7*s.aim;b.chest.rotation.x+=-.06-.14*up+.42*down;b.chest.rotation.z+=.05*Math.sin(s.gait)*s.move
  for(const n of ['thighL','thighR','calfL','calfR'])b[n].rotation.x*=.45
  b.armR.rotation.set(-.12-2.3*up-.65*down,0,.14+.1*up);b.foreR.rotation.set(-.12-.2*up,0,0);b.armL.rotation.set(-.75,.5,-.05);b.foreL.rotation.set(-1.25,0,0);b.neck.rotation.x=.22-.1*up
 },
 // Once on the gong; then he looks who is still here.
 nightwatch(b,s){
  const {up,down}=strokes(s,.1,.4);b.chest.rotation.y=b.chest.rotation.y*(1-s.aim)-.3*up+.25*down;b.chest.rotation.x+=.1;b.neck.rotation.y+=.35*Math.sin(s.sec*.7)*(1-s.aim)
  b.armL.rotation.set(-1.05-.3*s.aim,.2*s.aim,-.18);b.foreL.rotation.set(-.45,0,0)
  b.armR.rotation.set(-.35-.5*up-1.05*down,0,.25+1.1*up-.2*down);b.foreR.rotation.set(-.45-.7*up+.05*down,0,-.5*down);b.stave.rotation.set(1.5+.35*up-.25*down,0,-.2)
  plumb(b,'bell','L',.07*s.late*s.alive-.08*s.move+.5*down*Math.cos(s.phase*26),.08*s.slow-.2*s.turn)
 },
 // He bows, and what he has carried all day runs out over his head.
 mender(b,s){
  const {up,down}=strokes(s,.16,.6);b.chest.rotation.y*=1-s.aim;b.chest.rotation.x+=.14-.26*up+1.02*down;b.hips.position.y-=.05*up+.1*down;b.neck.rotation.x+=-.1-.55*down
  for(const k of ['L','R']){const e=k==='L'?-1:1;b['arm'+k].rotation.set(-.55-.9*up-.1*down,0,e*(.12+.35*up+.25*down));b['fore'+k].rotation.set(-1.15-.6*up+.7*down,0,0)}
  b.crate.rotation.set(.03*s.late-.03*s.move-.12*up+.34*down,0,.03*s.slow-.06*s.turn);b.crate.position.y=(b.crate.userData.home?.[1]??(b.crate.userData.home=b.crate.position.toArray())[1])+.03*Math.abs(Math.sin(s.gait))*s.move
 },
 // Bronze that goes by the quarter: still, then there at once.
 hourman(b,s){
  const {up,down}=strokes(s,.1,.5),tick=Math.floor(s.sec*1.6),snap=Math.min(1,(s.sec*1.6-tick)*7),turn=(tick%2?1:-1)*(snap*2-1)
  b.chest.rotation.y=b.chest.rotation.y*(1-s.aim)*.4+.16*turn*(1-s.aim)+.5*up-.55*down;b.chest.rotation.x=.02+.16*down;b.neck.rotation.set(0,-.3*turn*(1-s.aim),0)
  const step=Math.round(up*4)/4;b.armR.rotation.set(-1.5*step-1.5*down,0,.16+1.35*step-.9*down);b.foreR.rotation.set(-.1,0,0);b.armL.rotation.set(-.3*Math.round(Math.sin(s.gait)*2)/2*s.move+.5*down,0,-.16);b.foreL.rotation.set(-.25,0,0)
 },
 // Somebody else has always moved him. The strings are cut; he goes on.
 puppet(b,s){
  const {up,down}=strokes(s,.14,.45),jerk=Math.sin(s.sec*3.1)*Math.sin(s.sec*7.3)*s.alive;b.chest.rotation.y=b.chest.rotation.y*(1-s.aim)+.5*up-.5*down;b.hips.position.y+=.06*Math.abs(Math.sin(s.gait))*s.move+.12*up;b.hips.rotation.z+=.07*jerk
  b.neck.rotation.set(.24-.3*up+.2*down,.15*jerk,.34+.16*jerk-.5*up)
  for(const k of ['L','R']){const e=k==='L'?-1:1,q=Math.sin(s.gait*.5+(e<0?2:0))*s.move;b['arm'+k].rotation.set(-.35-.5*q-1.15*up*(e>0?1.5:.7)+.1*down,0,e*(.5+.25*q+.9*up-.3*down));b['fore'+k].rotation.set(-1.3+.35*jerk*e+.25*up+1.1*down,0,0);b['hand'+k].rotation.x+=.7*up-.3}
 },
 backward(b,s){b.neck.rotation.y+=.5*(1-s.aim)*Math.sin(s.sec*.9);b.armL.rotation.z-=.1;b.armR.rotation.z+=.1}
}
/** How each kind carries itself between blows: what hops, what floats, and
 * what trails half a beat behind the rest. Runs before the strike poses. */
export function habit(b,type,{sec,gait,move,turn,windup,swing,loss,unit,dt=0,action='',phase=0}){
 // The generic torso swing sweeps across the target. Keep charges and
 // flying casts facing down the warning lane through release.
 const aim=Math.min(1,Math.max(0,windup+swing))
 if(type==='crab'||type==='elk'||type==='moth'||type==='ray')b.chest.rotation.y*=1-aim
 const alive=1-loss,slow=Math.sin(sec*2.1),late=Math.sin(sec*2.1-.9)
 if(b.stave)b.stave.rotation.set(-.2,0,-.4)
 if(type==='curator'||type==='scribe'||type==='mirror'){
  b.stave.position.set(.02,-.045,.076)
  b.stave.rotation.x=.13
 }
 if(b.wound){
  // What breaks at half strength stays broken, and throbs before each blow.
  const open=unit?.boss&&unit.hp<unit.mhp*.5?1:0,w=b.wound.userData
  w.open=(w.open||0)+(open-(w.open||0))*Math.min(1,dt*3)
  b.wound.scale.setScalar(Math.max(.001,w.open*(1+.05*Math.sin(sec*5)+.1*windup)))
 }
 if(type==='whale'){
  b.chest.rotation.y*=1-.89*aim
  b.pagoda.rotation.set(-.067*Math.sin(1.65*sec)-.08*move,.028*late,-.04*slow)
  b.seaBell.rotation.set(.33*slow+.24*windup-.52*swing,0,.22*late-.53*turn)
  b.finL.rotation.z+=.19*windup-.29*swing;b.finR.rotation.z=-b.finL.rotation.z
 }else if(type==='host'||type==='buyer'||type==='bare'||type==='mute'||type==='sands'){
  b.armR.rotation.z+=.71*windup
  b.armR.rotation.x+=.93*windup
  b.foreR.rotation.x+=.42*windup
  staff(b,windup,Math.max(0,swing),type==='host'?2:1.66)
  if(type==='host'){
   b.armL.rotation.x+=1.51*windup+1.36*swing
   b.ledger.rotation.set(-.42-.24*windup,.18,.15*slow)
   b.folioL.rotation.y=.37+.25*windup+.14*slow
   b.folioR.rotation.y=-.39+.13*late
  }else if(type==='buyer'){
   b.rack.rotation.x=-.16+.06*slow+.12*windup
   for(let i=0;i<3;i++)b['row'+i].rotation.x=.21*Math.sin(3*sec+i*.6)+.38*move+.54*windup-.68*swing
  }else if(type==='mute'){
   b.snowBell.rotation.x=-.15+.07*late+.21*windup-.27*swing
   b.chest.rotation.x+=.123
  }else if(type==='sands'){
   b.glass.rotation.z=.12*late+Math.PI*(windup+swing)
  }
 }else if(type==='tally'&&b.crate){
  // Over his head, down in front of him, and slowly back where it was.
  const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
  const up=action==='wind'?ease(phase/.9):action==='slam'?1-ease((phase-.5)/.5):0
  const down=action==='slam'?ease(phase/.16)*(1-ease((phase-.42)/.45)):0
  const [x,y,z]=b.crate.userData.home||[0,0,0],lag=.05*late*alive-.06*move*Math.abs(Math.sin(gait))
  b.crate.rotation.set(lag+1.5*up+1.35*down,0,.03*slow*alive-.08*turn)
  b.crate.position.set(x,y+.16*up-.62*down,z+.05*up+.34*down)
  b.chest.rotation.y*=1-aim;b.chest.rotation.x+=.1-.22*up+.55*down
  for(const s of ['L','R']){const k=s==='L'?-1:1;b['arm'+s].rotation.set(-.2-2.35*up+1.1*down,0,k*(.24-.1*up));b['fore'+s].rotation.set(-.25-.5*up+.35*down,0,0)}
 }else if(type==='lamplighter'&&b.oil){
  // He lifts the lamp to look at you, then puts it down hard on the floor.
  const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
  const up=action==='wind'?ease(phase/.85):action==='slam'?1-ease(phase/.14):0
  const down=action==='slam'?ease(phase/.14)*(1-ease((phase-.5)/.42)):0
  b.chest.rotation.y*=1-aim;b.chest.rotation.x+=.16-.2*up+.72*down;b.neck.rotation.x+=-.1-.15*up-.2*down
  b.hips.position.y-=.12*down
  b.armR.rotation.set(-.55-1.75*up-.55*down,0,.14+.1*up-.1*down);b.foreR.rotation.set(-.45+.25*up+.35*down,0,0)
  b.armL.rotation.x+=.25*up-.5*down
  b.oil.rotation.set(-b.armR.rotation.x-b.foreR.rotation.x-b.handR.rotation.x-b.chest.rotation.x+.12*late*alive-.1*move,0,.08*slow-.2*turn)
 }else if(CELLAR[type])CELLAR[type](b,{sec,gait,move,turn,windup,swing,loss,aim,alive,slow,late,action,phase,ease:t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}})
 else if(type==='delver'||type==='suit'||type==='listener'||type==='taxer'){
  // One long tool over the shoulder, and something heavy that lags behind.
  b.chest.rotation.y*=1-.6*aim
  b.armR.rotation.x+=1.02*windup;b.armR.rotation.z+=.6*windup+.1*swing;b.foreR.rotation.x+=.47*windup
  b.stave.rotation.set(.12,0,-.3)
  staff(b,windup,Math.max(0,swing),type==='delver'||type==='suit'?2.2:1.9)
  if(type==='delver'){
   // The arm that is ore does not bend much.
   b.foreL.rotation.x*=.45;b.armL.rotation.x+=1.6*windup+1.1*swing;b.neck.rotation.x+=.1+.03*slow
  }else if(type==='suit'){
   // The hat is balanced on nothing much.
   b.neck.rotation.z+=.07*late-.1*turn;b.neck.rotation.x+=.05*slow+.16*swing;b.armL.rotation.x+=1.1*windup+.8*swing
  }else if(type==='listener'){
   b.armL.rotation.x+=-.45+1.3*windup+1*swing;b.foreL.rotation.x-=.35;b.neck.rotation.z+=.2*(1-aim);b.neck.rotation.y+=.2*(1-aim)
   b.bell.rotation.set(-b.armL.rotation.x-b.foreL.rotation.x-b.handL.rotation.x+.1*late+.5*swing,0,.09*slow-.3*turn)
  }else{
   b.neck.rotation.x-=.06;b.armL.rotation.x+=1.7*windup+1.2*swing
   b.pan.rotation.set(.12*late-.6*swing,0,.14*slow-.3*turn);b.steelyard.rotation.set(-.1*late+.7*swing,0,.1*late)
  }
 }else if(type==='headless'){
  // Two palms and nothing else: apart on the breath, together on the blow.
  b.chest.rotation.y*=1-.9*aim
  for(const side of ['L','R']){
   const s=side==='L'?-1:1,arm=b['arm'+side].rotation
   arm.x+=1.15*windup+.15*swing;arm.y-=s*(.35*windup-.1*swing);arm.z+=s*(1.05*windup-.5*Math.max(0,swing));b['fore'+side].rotation.x-=.25*aim
  }
 }else if(type==='pourer'){
  // He never stops: one glass tips while the other fills, then they meet.
  const tip=Math.sin(sec*.55)*(1-aim)
  b.hips.rotation.y*=.4;b.chest.rotation.y*=1-.8*aim
  // Small steps: the robe reaches the floor.
  for(const n of ['thighL','thighR','calfL','calfR'])b[n].rotation.x*=.5
  for(const side of ['L','R']){
   const s=side==='L'?-1:1,arm=b['arm'+side].rotation
   arm.x+=-.3-.2*s*tip+1.25*windup+.45*swing;arm.y-=s*.12;arm.z+=s*(.12+.5*windup-.45*Math.max(0,swing));b['fore'+side].rotation.x-=.35
   b['bulb'+side].rotation.set(-arm.x-b['fore'+side].rotation.x-b['hand'+side].rotation.x+.9*Math.max(0,-s*tip)+1.3*windup*(s<0?1:.2),0,s*.15)
  }
 }else if(type==='watch'||type==='keeper'||type==='judge'){
  for(const side of ['L','R']){
   const s=side==='L'?-1:1
   b['train'+side].rotation.set(-.17*move-.039*late-.17*swing,0,s*(.034*slow+.17*windup))
  }
  b.stave.rotation.set(.143,0,-.39)
  // Draw the weapon outside the headdress. The opposite arm braces the
  // gong, counterweight or edict instead of raising both hands overhead.
  b.armR.rotation.x+=1.02*windup
  b.armR.rotation.z+=.79*windup+.11*swing
  b.foreR.rotation.x+=.47*windup
  b.armL.rotation.x+=1.62*windup+1.28*swing
  b.foreL.rotation.x+=.37*windup-.39*swing
  b.armL.rotation.z-=.31*windup+.28*swing
  b.chest.rotation.y*=1-.61*aim
  staff(b,windup,Math.max(0,swing),type==='judge'?1.32:type==='watch'?1.73:2.1)
  if(type==='watch'){
   b.gong.rotation.set(-.32-.26*windup+.31*swing,.27*late,0)
   b.hook.rotation.set(.31*late+.32*move+.27*swing,.13*slow,.28+.19*slow)
   b.hat.rotation.set(.11*slow+.23*windup,.11*late,-.14*turn)
  }else if(type==='keeper'){
   b.dial.rotation.z=.071*late
   b.needle.rotation.z=-sec*.38-.68*windup
   b.weight.rotation.set(.19+.23*late+.47*swing,0,.13*slow-.23*turn)
  }else{
   b.bench.rotation.set(-.144*windup+.27*swing,.103*late,.061*slow)
   for(let i=0;i<7;i++)b['seat'+i].rotation.y=.18*Math.sin(sec*1.37-i*.74)-.12*(i-3)
   const tilt=.19*late+.33*windup-.48*swing
   b.beam.rotation.z=tilt+.13
   b.panL.rotation.z=b.panR.rotation.z=-tilt
   b.decree.rotation.z=-.27+.14*late
  }
 }else if(type==='moss'){
  // It has hardly any legs, so it hops, and everything on it lands late.
  const hop=Math.abs(Math.sin(gait*.5)),air=hop*move*alive
  const flat=(.06*slow*(1-move)-.12*(1-hop)*move+.1*air-.16*windup+.13*swing)*alive-.55*loss
  b.hips.position.y+=.34*air-.1*windup+.42*Math.max(0,swing)*alive
  b.chest.scale.set(1-flat*.55,1+flat,1-flat*.55)
  b.chest.rotation.y*=.35;b.chest.rotation.x=-.1*move+.32*swing-.3*windup
  // The cap stores the spring. Keep the floor planted until launch.
  b.chest.scale.x+=.24*windup;b.chest.scale.z+=.2*windup
  b.chest.scale.y-=.17*windup
  b.chest.rotation.z+=.19*windup-.1*swing
  // It bursts flat where it stands instead of sinking through the floor.
  b.hips.position.y+=.52*loss;b.hips.rotation.x*=1-loss
  b.cap.rotation.set(-.12*move+.1*late,0,.09*slow-.2*turn);b.bud.rotation.set(-.35*move+.12*late-.4*windup,0,.2*slow)
  for(const s of ['L','R']){const k=s==='L'?-1:1;b['arm'+s].rotation.set(-.2-1.1*windup+.9*swing,0,k*(.3+.55*air+.5*windup));b['thigh'+s].rotation.x=.5*air-.1;b['calf'+s].rotation.x=.3*air}
 }else if(type==='hound'){
  // Crouch like a stalking animal. The front paws rake out on release.
  b.hips.position.y-=.11*windup
  b.chest.rotation.x+=.32*windup-.32*swing
  b.neck.rotation.x-=.36*windup+.1*swing
  for(const side of ['L','R']){
   b['thighf'+side].rotation.x-=.35*windup+.76*swing
   b['calff'+side].rotation.x+=.46*windup+.12*swing
   b['thighb'+side].rotation.x+=.32*windup+.31*swing
   b['calfb'+side].rotation.x-=.84*windup
  }
  // Fold the ears before a pounce and prick one to listen at rest.
  const fold=(.38*windup+.19*move+.5*loss)
  b.earL.rotation.set(-fold-.13*late,.19*turn,.09+.08*slow)
  b.earR.rotation.set(-fold-.09*slow,.16*turn,-.1+.07*late)
  b.tail.rotation.x=-.12+.09*late-.36*windup
  b.mandible.rotation.x=.046+.29*windup+.042*(1+slow)+.135*move+.17*windup+.37*Math.max(0,swing)
 }else if(type==='soldier'){
  for(const k of gear)b[k].scale.setScalar(patrol[unit?.model]?.includes(k)?1:.0001)
  b.glaive.scale.setScalar(unit?.model==='soldier.mine'?.0001:1)
  if(unit?.model==='soldier.mine'||unit?.model==='soldier.sand'||unit?.model==='soldier.night'||unit?.model==='soldier.bazaar')b.crest.scale.setScalar(.0001)
  else b.crest.scale.setScalar(1)
  b.pennon.rotation.x=.26*slow+.48*move-.24*windup
  // The cracked bell lags behind the belt, then swings forward on release.
  b.beltBell.rotation.set(-.17-.36*move*Math.sin(gait-.6)-.54*swing,.16*slow,.19*late-.3*turn)
  b.crest.rotation.set(-.09*late+.22*move-.26*windup+.32*swing,.17*slow-.32*turn,0)
  b.cord.rotation.set(.19*late+.62*move+.11*windup,.12*slow,.086*late+.21*move-.24*turn)
  for(let i=0;i<10;i++){const a=i*Math.PI/5;b['lappet'+i].rotation.x=-.29-move*(.12+.16*Math.sin(gait+a))-.09*windup}
  b.neck.rotation.z+=(.048*Math.sin(gait)*move+.016*slow)*alive;b.neck.rotation.x+=.05*Math.cos(gait*2)*move
  b.scarf.rotation.set(-.15-.62*move-.1*late,.12*slow,.16*late-.25*turn)
 }else if(type==='mirror'){
  // Never a hurried step. The head tilts, as if looking for its best side.
  b.neck.rotation.z+=(.16*Math.sin(sec*.9)*(1-move)-.12*windup)*alive;b.neck.rotation.y+=.22*Math.sin(sec*.9-.6)*(1-move)*alive
  b.knot.rotation.set(-.22*late+.48*move,.09*slow,.27*slow-.41*turn)
  b.tails.rotation.set(-.08-.45*move-.06*late-.2*windup,0,.07*slow-.2*turn)
 }else if(type==='scribe'){
  dressScribe(b,unit?.model)
  b.tide.rotation.set(.13*late-.19*windup,0,.07*slow)
  b.chimes.rotation.z=.18*late-.25*turn
  b.tablet.rotation.z=-.31+.13*late-.2*swing
  b.hips.position.y+=(.07*slow+.05*windup)*alive;b.hips.rotation.x+=.12*move;b.hips.rotation.y*=.3
  b.chest.rotation.y*=1-.83*aim
  b.scroll.rotation.set(-.69+.17*late-.28*windup,.19,-.089*slow)
  b.scroll.scale.y*=.86+.11*slow+.34*windup-.15*swing
  b.pages.rotation.set(.06*late,.4*Math.sin(sec*.8)+(windup+swing)*1.4,.1*slow);b.pages.position.y=.28+.05*late+.16*windup-.5*loss
 }else if(type==='acolyte'){
  b.tail.rotation.set(.1*late-.2*move,.3*Math.sin(gait-.8)*move+.18*slow-.5*turn,0)
  for(const side of ['L','R']){
   const sign=side==='L'?-1:1
   b['flap'+side].rotation.set(.16*Math.sin(gait+.6)*move*sign-.061*slow,0,sign*(.13*move+.057*late))
  }
 }else if(type==='stag'){
  // Brace low, then carry the antlers forward down the charge lane.
  b.chest.rotation.y*=1-.95*aim
  b.hips.position.z=-.21*windup+.066*swing
  b.hips.rotation.x+=.145*windup-.082*swing
  b.neck.rotation.x+=.79*windup-.09*swing-.081*slow
  b.neck.rotation.y*=1-aim
  b.shrine.rotation.set(-.52*windup+.33*swing+.12*late,0,.091*slow-.32*turn)
  for(const side of ['L','R']){
   const sign=side==='L'?-1:1
   b['silk'+side].rotation.set(.24*move+.23*late+.85*swing,.21*slow,sign*(.23+.12*late+.31*windup))
   b['thighf'+side].rotation.x+=.38*windup-.54*swing
   b['calff'+side].rotation.x-=.24*windup-.26*swing
  }
  for(const s of ['L','R']){const k=s==='L'?-1:1;b['bell'+s].rotation.set(.3*Math.sin(gait-.7)*move+.16*late-.5*windup+.6*swing,0,.12*slow*k-.4*turn)}
 }else if(type==='wyrm'){
  // The outer half of each wing and the end of the tail follow half a beat late.
  const beat=Math.sin(sec*2.55-.9)
  for(const s of ['L','R']){const k=s==='L'?-1:1;b['span'+s].rotation.set(0,k*(.16*windup-.3*Math.max(0,swing)-.8*loss),k*(.2*beat-.1*windup+.2*Math.max(0,swing)-.5*loss))}
  b.tail2.rotation.set(.1*late,(.3*Math.sin(gait-.9)*move+.3*Math.sin(sec*1.4-.8)-.5*swing)*alive,0)
 }else if(type==='warden'){
  for(const side of ['L','R']){
   const sign=side==='L'?-1:1
   b['sash'+side].rotation.set(-.14*move-.16*slow-.27*swing,.17*turn,sign*(.14*late+.1*windup))
  }
  // Hung from nothing, it still sways, and the clapper keeps the other time.
  b.hips.rotation.z+=.05*slow*alive;b.clapper.rotation.set((.3*Math.sin(gait*.7-.8)*move+.5*windup-1.1*swing)*alive,0,(.24*Math.sin(sec*2.1-1.3)-.6*turn)*alive)
 }else if(type==='crab'){
  // Sideways feet: one set lifts while the other stands.
  const s=Math.sin(gait*2);b.legA.rotation.set(0,.24*s*move,.05*Math.max(0,s)*move);b.legB.rotation.set(0,-.24*s*move,-.05*Math.max(0,-s)*move)
  b.hips.position.y+=(.03*Math.abs(s)*move+.058*windup)*alive
  b.neck.rotation.set(0,.1*slow*(1-aim),0);b.chest.rotation.x=.046*windup-.07*swing
  for(const side of ['L','R']){
   const arm=b['arm'+side]
   arm.rotation.y=arm.rotation.y*(1-aim)+(side==='L'?-1:1)*(.48*windup-.26*swing)
   arm.rotation.x=-.43*windup+.14*swing
   arm.rotation.z=0
  }
  const pinch=(.065*slow-.44*windup+.25*swing)*alive
  b.thumbL.rotation.y=-pinch;b.thumbR.rotation.y=pinch
 }else if(type==='moth'){
  // Fold the forewings over the silk, then fan them out as the volley fires.
  b.finL.rotation.z=b.finL.rotation.z*(1-.83*aim)-.92*windup+.15*swing
  b.finR.rotation.z=-b.finL.rotation.z
  b.chest.rotation.x-=.32*swing
 }else if(type==='ray'){
  b.finL.rotation.z+=.37*windup-.42*swing
  b.finR.rotation.z=-b.finL.rotation.z
  b.lure.rotation.set((.21*late+.36*windup-.54*swing)*alive,0,(.11*slow-.48*turn)*alive)
 }else if(type==='wisp')b.chest.rotation.z+=.09*Math.sin(sec*3.1)*alive
 else if(type==='elk'){
  b.chime.rotation.set((.28*Math.sin(gait-.62)*move+.52*windup-.6*swing)*alive,0,(.08*late-.41*turn)*alive)
  b.mane.rotation.set(-.1*move-.05*late,.1*Math.sin(sec*1.7)-.3*turn,.05*slow)
 }else if(type==='curator'){
  b.chest.rotation.y*=1-.8*aim
  // The free hand points the way; it never covers the face.
  b.armL.rotation.x+=1.15*windup+.3*swing
  for(const side of ['L','R']){
   const s=side==='L'?-1:1,volume=b['volume'+side]
   volume.rotation.set(-.37-.17*windup+.11*late,-s*.51,s*(.31+.08*slow+.14*swing))
   volume.position.y=.298+s*.042*late+.092*windup
   volume.position.z=.053+.187*swing
   b['stole'+side].rotation.set(-.15*move-.031*late-.264*swing,0,s*(.061*slow+.21*windup))
  }
  const open=1+.03*slow+.16*windup-.1*Math.max(0,swing)
  b.fan.scale.set(open*(b.sleeveL?.86:1),open*(b.sleeveL?.86:1),1);b.fan.rotation.set(-.1*move-.16*windup+.2*swing+.5*loss,0,.03*late)
 }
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
   // Raise the pole high above the free shoulder before a cleave.
   b.armR.rotation.z+=.49*w
   b.chest.rotation.y+=.34*w
   b.armL.rotation.z-=.54*w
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
 if(type==='stag'){
  b.neck.rotation.x+=.61*drop+.16*flinch
  b.hips.rotation.z-=.13*drop
  for(const side of ['L','R']){
   b['thighf'+side].rotation.x-=.49*drop
   b['calff'+side].rotation.x+=1.22*drop
  }
  if(loss>0){
   // Foreknees meet the ground first. Flex the hocks later, then let
   // the bell and mask follow, keeping the antler crown above the ribs.
   const ease=(a,d)=>{
    const t=Math.max(0,Math.min(1,(loss-a)/d))
    return t*t*(3-2*t)
   }
   const fore=ease(.045,.46),rear=ease(.32,.48),bow=ease(.51,.42)
   const settle=Math.sin(Math.PI*ease(.68,.32))
   const pitch=.4*fore-.34*rear
   b.hips.position.y+=.7*loss-.23*fore-.174*rear-.016*settle
   b.hips.rotation.x+=pitch-1.17*loss
   b.hips.rotation.z+=.024*fore-.15*loss
   b.hips.rotation.y-=.52*fore
   b.neck.rotation.y+=.37*fore+.18*bow
   b.neck.rotation.z+=.25*fore
   b.neck.rotation.x+=.14*bow-.8*pitch+.047*settle
   b.shrine.rotation.x+=.18*Math.sin(loss*10)*(1-loss)-.24*bow
   for(const side of ['L','R']){
    const hock=ease(.15,.51)+.066*Math.sin(Math.PI*ease(.19,.34))
    const knee=side==='L'?fore:ease(.06,.455)
    b['thighf'+side].rotation.x-=.57*knee+pitch
    b['calff'+side].rotation.x+=2.25*knee
    b['pawf'+side].rotation.x-=1.55*knee
    b['thighb'+side].rotation.x+=1.45*hock-pitch
    b['calfb'+side].rotation.x-=3.04*hock
    b['pawb'+side].rotation.x+=1.5*hock
   }
  }
 }else if(type==='warden'||poles.has(type)){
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
