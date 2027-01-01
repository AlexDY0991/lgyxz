/** Visual time and sound for confirmed hits. Nothing here writes a snapshot,
 * changes a collision radius or waits for an animation before accepting input. */
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
const surfaces={
 soldier:'metal',warden:'metal',watch:'metal',keeper:'metal',judge:'metal',dial:'metal',headless:'stone',delver:'stone',anchor:'metal',tally:'wood',suit:'metal',
 crab:'stone',jar:'stone',moss:'stone',stag:'wood',elk:'wood',thorn:'wood',
 beetle:'stone',hermit:'stone',scorpion:'stone',scholar:'stone',waterjar:'stone',hourman:'metal',puppet:'wood',ropesnake:'wood',camel:'wood',icepin:'glass',jelly:'glass',snowman:'glass',underice:'glass',otter:'glass',
 mirror:'glass',shard:'glass',wisp:'glass',ray:'glass',scribe:'wood',wyrm:'stone'
}
export function substance(model){
 const [body,coat]=String(model).split('.')
 if(coat==='ice'||coat==='glass')return 'glass'
 if(coat==='brass')return 'metal'
 if(coat==='root')return 'wood'
 return surfaces[body]||'hide'
}
// Keep a short contact on the sword edge. Return all borrowed animation
// time during follow-through so the next action can start at any moment.
export function bindPhase(p,third){
 const contact=third?.4:.13/.38
 if(p<=contact||p>=.85)return p
 const delay=third?.16:.144
 return contact+Math.max(0,p-contact-delay)*(.85-contact)/(.85-contact-delay)
}
// Return the animation hold, spine load, and directional displacement for
// confirmed local skills. Never extend a hold beyond the engine's old cap.
const weight={
 cut:{freeze:1,load:1.1,push:1},pierce:{freeze:.55,load:.7,push:1.25},
 spell:{freeze:.65,load:.73,push:.48},flurry:{freeze:.36,load:.68,push:.53}
}
export function contactWeight(e){
 if(e.way==null||e.type!=='hit'||!e.hero||!/^H(0[1789]|1[0123])[QWER]$/.test(e.key))return
 if(e.hero===9)return weight.pierce
 if(e.hero===12&&!e.way)return weight.flurry
 return [1,11,12].includes(e.hero)?weight.cut:weight.spell
}
// A compression wave reaches the head a beat after the chest. The smaller
// return lobe arrests the bend. Signed attack bearing is relative to the rig.
function pulse(t){
 return smooth(t/.22)*(1-smooth((t-.22)/.49))-.17*smooth((t-.54)/.2)*(1-smooth((t-.74)/.26))
}
export function respond(b,k,yaw,unit){
 const t=k.age/(k.w>1?.35:.265)
 if(t<0||t>=1)return
 const dx=Math.sin(k.a-yaw),dz=Math.cos(k.a-yaw)
 const power=(unit.boss?.2:unit.elite||unit.chief?.56:1)*(k.w>1?.47:.285)
 const load=power*(k.response?.load??1)
 const bend=pulse(t)*load,lag=pulse((t-.09)/.91)*load
 // Let the shoulder take the blow before a guard loses his weapon line.
 // A quadruped absorbs it with the far leg pair and unloads the near one.
 const catchUp=pulse((t-.17)/.83)*load
 if(b.pawfL){
  for(const s of [-1,1]){
   const side=s<0?'L':'R'
   for(const end of ['f','b']){
    const front=end==='f'?1:-1
    const load=catchUp*(.52+.73*dz*front+.41*dx*s)
    b['thigh'+end+side].rotation.x-=load
    b['calf'+end+side].rotation.x+=1.76*load
    b['paw'+end+side].rotation.x-=.76*load
   }
  }
  if(b.mandible){
   b.mandible.rotation.x+=.66*lag
   b.earL.rotation.x-=.88*catchUp;b.earR.rotation.x-=1.07*catchUp
  }
 }else if(b.foreL&&b.thighL){
  const lean=(Math.abs(dx)>.25?dx:k.reverse?-1:1)
  for(const s of [-1,1]){
   const side=s<0?'L':'R'
   const load=(.62+s*lean*.32)*Math.max(0,catchUp)
   b['thigh'+side].rotation.x-=load
   b['calf'+side].rotation.x+=1.62*load
   b['arm'+side].rotation.z+=s*catchUp*(1.1+.37*s*lean)
   b['arm'+side].rotation.x-=dz*(.74*bend-.95*catchUp)
   b['fore'+side].rotation.x+=.82*catchUp
  }
 }
 b.chest.rotation.x+=bend*dz
 b.chest.rotation.z-=bend*dx
 b.chest.rotation.y+=bend*(.61*dx+(k.reverse?-.35:.35)*dz)
 b.hips.position.y-=Math.max(0,bend)*.21
 b.hips.rotation.x+=dz*bend*.28
 b.hips.rotation.z-=dx*bend*.28
 if(b.neck){
  b.neck.rotation.x+=dz*(lag-.61*bend)
  b.neck.rotation.z-=dx*(lag-.61*bend)
 }
}
// A short, damped resonance above the game's existing thump. Tuned for
// small speakers. These two voices share one gate across all targets.
export function contactSound(bells,event,model,amount){
 if(!bells.active||!bells.ctx||event.silent||!amount||model==null)return
 const now=bells.ctx.currentTime
 if(bells.gates.surface>now)return
 bells.gates.surface=now+.095
 if([2,4,7,8,9,10,13].includes(event.basic||event.hero))amount*=.31
 const hard=event.crit||event.heavy
 const note=(hz,to,duration,gain,delay=0,type='wind')=>
  bells.voice(hz,duration,gain*amount*(hard?1.2:1),delay,type,to,.002)
 switch(substance(model)){
 case 'metal':
  note(2850,1440,.082,.145)
  note(hard?978:1289,hard?931:1223,.34,.052,.009,'sine');break
 case 'glass':
  note(3294,2907,.19,.033,0,'sine')
  note(1934,1230,.26,.041,.033,'triangle');break
 case 'stone':
  note(724,143,.16,.32)
  note(1372,320,.119,.19,.051);break
 case 'wood':
  note(412,287,.093,.113,0,'triangle')
  note(1788,624,.086,.15,.019);break
 default:
  note(384,87,.184,.32)
  note(173,63,.145,.123,.014,'sine')
 }
}

// One brief camera accent on the third blade contact. Drop the accent as
// soon as movement, a mechanic, or a more important camera takes ownership.
export function finishView(engine,frame,focus,blocked){
 const shot=engine.finisher
 if(!shot)return null
 const p=frame.me,t=(engine.clock-shot.start)/.345
 if(blocked||!p||p.dead||p.stun||p.dash||p.speed>8||p.pose==='dodge'||p.id!==shot.id||
    focus.near||frame.tale||frame.threats?.length||frame.boss||frame.duel||frame.trial||frame.pk?.on||
    frame.peers?.some(q=>q.id!==p.id)||t<0||t>=1||Math.hypot(shot.x-p.x,shot.y-p.y)>64){
  engine.finisher=null;return null
 }
 const f=smooth(t/.21)*(1-smooth((t-.21)/.79))
 return {x:focus.x+(shot.x-p.x)*.076*f,y:focus.y+(shot.y-p.y)*.076*f,zoom:1+.083*f}
}
