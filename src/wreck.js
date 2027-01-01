// Two fittings for the flooded hold. Keep the simulation's model and name
// in the snapshot. Wreck scribes on the open sea still use their own kit.
import {TorusGeometry,Quaternion,Euler} from 'three'
import {bone,piece,latheShell,link,curve,oval,lozenge,webbing,extrude,freezeParts} from './models.js'
import {dir} from './core.js'
import {walker} from './beasts.js'
const {PI,sin,cos}=Math,half=PI/2,Z=[0,0,0],sides=[-1,1]
const tar=0x181f25,iron=0x35434b,edge=0x81918b,rust=0x884730,brass=0xc4894b,salt=0xc7bb96
const sea=0x30535a,sleeve=0x486970,rope=0xa98057,red=0x8c3324,glint=0x68f5de
export function wreckRole(zone,e){
 if(!e.foe||e.dummy||e.player)return
 if(zone===75&&e.chief&&e.model==='warden')return 'ballast'
 if((zone===74||zone===75)&&e.model==='scribe.wreck'&&!e.chief&&!e.elite)return 'soaked'
}
const loop=(b,c,p,r,t,rot=Z,s=[1,1,1],k='metal',n=10)=>
 piece(b,new TorusGeometry(r,t,4,n),c,p,rot,s,k)
function cord(b,p,r,d,w,c=rope,tilt=0){
 loop(b,c,p,r,w,[half,0,tilt],[1,d/r,1],'leather',14)
}
function barnacles(b,x,y,z,size){
 for(let i=0;i<5;i++){
  const r=size*(1-i*.14),a=i*2.41,k=i?1.6*size:0
  const P=[x+cos(a)*k,y+sin(a)*k,z-.003*i]
  link(b,i%2?salt:0x938a75,P,[P[0],P[1]+r*.4,P[2]+r*.8],r,r*.59,'leather',5)
  lozenge(b,tar,[P[0],P[1]+r*.39,P[2]+r*.82],[r*.41,r*.34,r*.11])
 }
}
function rag(b,p,w,h,c,lean){
 webbing(b,c,(u,v)=>[p[0]+w*(u-.5)*(1-.2*v)+v*lean,
  p[1]-v*h*(1-.17*Math.abs(sin(u*8))),p[2]+.053*sin(v*3)+.015*cos(15*u+v)],6,4,'cloth')
}
function cuff(b,y,r,c,w=.06){
 latheShell(b,c,[[y-w,r*.96],[y-w*.7,r*1.05],[y,r]],'leather',10)
 cord(b,[0,y-w*.15,0],r,r,.009,brass)
}
function fist(b,r,c){
 oval(b,c,[0,-r*.3,0],[r,r*1.16,r*.87],Z,'leather',8)
 for(let j=0;j<4;j++)oval(b,j===3?iron:c,[(j-1.5)*r*.44,-r*.78,r*.5],[r*.25,r*.71,r*.48],[.3,0,.04*j],'leather',6)
}
function soaked(){
 const b=walker({hip:.61,waist:.13,neck:.545,nz:.143,arm:[.313,.367],reach:[.32,.34],shin:.273,leg:.127})
 const {root,hips,chest:h,head}=b
 // A double skin of waterlogged canvas, held together by the old sling.
 latheShell(h,sea,[[-.29,.264,.22],[-.13,.316,.235],[.035,.273,.211],[.17,.355,.285,.018],[.33,.377,.27,.031],[.46,.315,.185,.064],[.5,.197,.156,.1]],'sail',20,.049,.035)
 for(const s of sides){
  const k=s<0?'L':'R',a=b['arm'+k],f=b['fore'+k],leg=b['leg'+k],calf=b['calf'+k]
  latheShell(a,sleeve,[[-.36,.087],[-.29,.148],[-.12,.17],[.01,.145],[.084,.075],[.09,.008]],'sail',12,.069)
  cuff(a,-.24,.15,tar,.087)
  latheShell(f,sea,[[-.33,.096],[-.26,.103],[-.12,.122],[0,.084]],'cloth',10,.064)
  cuff(f,-.22,.106,0x603d31)
  fist(b['hand'+k],.083,0x4a6260)
  link(leg,tar,[0,.05,0],[0,-.3,0],.121,.094,'cloth')
  link(calf,0x483932,[0,0,0],[0,-.27,0],.102,.069,'leather')
  cuff(calf,-.05,.105,tar)
  oval(calf,tar,[0,-.258,.041],[.094,.083,.154],Z,'leather',8)
  rag(hips,[s*.215,.058,.17],.15,.345,s<0?sea:sleeve,s*.058)
  curve(h,rope,[[s*.17,.37,-.2],[s*.25,.487,.01],[s*.24,.397,.215],[s*.139,.311,.303],[s*.039,.221,.327],[-s*.18,.003,.196]],.022,'leather',14)
  for(let j=0;j<4;j++){
   const a=s*(.27+j*.42)
   lozenge(head,brass,[.209*sin(a),.027,.208*cos(a)],[.013,.02,.013])
  }
  rag(hips,[s*.123,.052,.22],.074,s<0?.269:.189,0x223d40,s*.037)
  for(let j=0;j<3;j++)rag(a,[s*(.075+j*.03),-.04,.118-j*.01],.051,.24+j*.047,j%2?0x49624d:0x233b34,s*.03)
 }
 for(let i=0;i<3;i++)cord(h,[0,-.006-i*.029,0],.301,.233,.018,i===1?0x725032:rope,.08)
 rag(hips,[.041,.093,.235],.126,.35,red,-.08)
 loop(h,brass,[.023,.009,.258],.066,.012)
 // A hollow raised collar; dark water tilts independently of the oilskin.
 latheShell(head,tar,[[-.142,.19],[-.04,.203],[.069,.218],[.068,.169],[-.083,.158]],'leather',16,.034)
 cord(head,[0,.07,0],.203,.20,.019,0x84725a)
 const pool=bone(head,'pool',0,.058,0)
 oval(pool,0x091e26,[0,-.03,0],[.181,.04,.177],Z,'metal',12)
 for(let i=0;i<3;i++)loop(pool,i?0x285654:0x3d5a58,[.026*i,.006,0],.046+i*.025,.006,[half,0,0],[1,.73,1],'metal')
 barnacles(h,-.196,.283,.259,.04)
 // Broken planks on one shoulder, bound with cord.
 for(let j=0;j<3;j++){
  const x=-.168+j*.105,end=[x+j*.113-.215,[.59,.791,.654][j],-.237]
  link(h,iron,[end[0],end[1]-.041,-.31],[end[0],end[1]-.046,-.174],.021,.018)
  rag(h,[end[0],end[1]-.04,-.282],.078,.311,j===1?red:0x364733,-.067)
  link(h,j%2?0x6d4a34:0x855e3e,[x,-.035,-.23],end,.079,.056,'leather',5)
  link(h,0xc59964,end,[end[0]+.07*(j-1),end[1]+.041+.037*j,end[2]-.003],.036,.002,'leather',4)
 }
 for(let i=0;i<3;i++)cord(h,[0,.14+i*.026,.006],.372,.316,.014,i===1?rope:0x77563a,-.27)
 return freezeParts(root)
}

function mooring(b){
 // Old sea iron: brown and dull, like the chain painted on the floor beside it.
 const iron=0x45403b,edge=0x6f6860,brass=0x6b5138,rust=0x633d2a
 // The shank, stock, palms and flukes stay on the last articulated link.
 const anchor=bone(b,'anchor',0,-.128,0)
 loop(anchor,brass,Z,.079,.018)
 link(anchor,iron,[0,.018,0],[0,-.786,0],.061,.085,'metal',7)
 link(anchor,edge,[0,-.17,.052],[0,-.71,.068],.012,.022)
 link(anchor,0x4b382a,[-.31,-.207,0],[.31,-.207,0],.048,.048,'leather')
 for(const s of sides){
  link(anchor,brass,[s*.22,-.207,0],[s*.282,-.207,0],.054,.055)
  const blade=[[0,-.807],[.133,-.792],[.313,-.668],[.389,-.729],[.438,-.425],[.208,-.549],[.287,-.588],[.12,-.69],[0,-.708]]
  extrude(anchor,iron,blade.map(([x,y])=>[x*s,y]),.088,[0,0,-.044],Z,'metal',.017)
  curve(anchor,edge,[[0,-.783,.056],[s*.186,-.733,.055],[s*.326,-.608,.054],[s*.432,-.444,.051]],.012,'metal',7)
  lozenge(anchor,brass,[s*.346,-.584,.065],[.033,.045,.015])
 }
 cuff(anchor,-.28,.075,rust,.082)
 barnacles(anchor,-.053,-.735,.066,.037)
}
function ballast(){
 const b=walker({hip:.87,waist:.18,neck:.742,nz:.13,arm:[.46,.55],reach:[.457,.47]})
 const {root,hips,chest:h,head}=b
 // Seven interlocked slabs. Their bottoms are independent
 // of the trunk's twist, so the stone cannot turn with the shoulders.
 const shoe=bone(root,'keel')
 for(let i=0;i<7;i++){
  const a=i*2*PI/7,x=sin(a)*.427,z=cos(a)*.381,r=.701+.087*cos(i*4)
  const slab=bone(shoe,'slab'+i,x,0,z)
  slab.rotation.y=a
  const c=[0x455160,0x495656,0x46505b,0x333e48][i%4]
  extrude(slab,c,[[-.228,.06],[-.16,r],[.123,r+.094],[.211,.159],[.157,.014],[-.16,.019]],.283,[0,0,-.137],Z,'leather',.036)
  for(let j=0;j<2;j++)link(slab,j?iron:edge,[-.131+j*.192,r-.075,.177],[-.17+j*.198,.183,.177],.014,.022,'metal',4)
  if(i%2===0)barnacles(slab,.071,.228,.188,.045)
 }
 for(let j=0;j<2;j++){
  const y=.398+j*.32
  cord(shoe,[0,y,0],.607,.574,.046,tar)
  cord(shoe,[0,y+.047,0],.605,.565,.012,brass)
 }
 for(let i=0;i<28;i++){
  const a=i*PI/14
  loop(shoe,i%3?iron:rust,[.66*sin(a),.49+.119*cos(2*a+.44),.61*cos(a)],.068,.018,[0,a,0,'YXZ'],[1.52,i%2?.55:1,1])
 }
 // Waist cloth over stone, exposed shoulder under the mooring collar.
 latheShell(hips,0x303f45,[[-.24,.568,.501],[.044,.502,.389],[.248,.393,.344]],'sail',20,.068,.098)
 for(let i=-2;i<=2;i++)rag(hips,[i*.178,.102,.439-i*i*.03],.224,.42-.041*Math.abs(i),i===0?red:sea,i*.05)
 latheShell(h,0x68726b,[[-.158,.414,.331],[.103,.435,.319],[.346,.53,.336],[.56,.574,.298],[.676,.413,.204],[.731,.216,.17]],'skin',18)
 for(const s of sides){
  const k=s<0?'L':'R',a=b['arm'+k],f=b['fore'+k]
  oval(h,0x737b71,[s*.226,.443,.244],[.258,.16,.119],[.13,0,s*.12],'skin')
  oval(a,0x626e65,[s*.071,-.15,0],[.192,.331,.184],[0,0,s*.16],'skin')
  link(a,0x626e65,[0,-.1,0],[0,-.46,0],.176,.13,'skin')
  cuff(a,-.21,.193,red,.106)
  oval(f,0x444d4d,[0,-.185,.01],[.165,.3,.155],Z,'leather')
  for(let j=0;j<4;j++)cuff(f,-.06-j*.093,.169-j*.009,j%2?tar:0x68523b,.093)
  fist(b['hand'+k],.146,iron)
  curve(h,0x402923,[[s*.35,.5,-.262],[s*.349,.716,0],[s*.332,.567,.29],[-s*.27,.06,.32]],.063,'leather',12)
  for(let i=0;i<7;i++){
   const u=i/6
   loop(h,i%2?iron:brass,[s*(.33-.47*u),.605-.481*u,.326+.093*sin(PI*u)],.052,.014,[0,0,-s*.75],[i%2?.55:1,1.43,1])
  }
  const shoulder=bone(a,'cap'+k,0,.06,0)
  shoulder.rotation.z=-s*.24
  for(let j=0;j<(s<0?4:2);j++){
   const sc=1-j*.094
   latheShell(shoulder,j%2?0x354447:iron,[[0,.32],[.088,.31],[.135,.206],[.143,.01]].map(([y,r])=>[y+j*.061-.123,r*sc]),'metal',10)
   cord(shoulder,[0,j*.061-.123,0],.32*sc,.32*sc,.017,j%2?rust:brass)
  }
  barnacles(shoulder,.048,.016,.285,.058)
 }
 // A bronze hawse-hole, hanging red seal and a torn flag behind the slab.
 loop(b.armL,brass,[-.14,.202,.035],.181,.046,[.15,.62,-.12])
 for(let j=0;j<3;j++)rag(h,[-.31+j*.087,.554,-.337],.143,.805-j*.092,j%2?rust:red,-.22)
 for(let i=0;i<4;i++)cord(h,[0,.006+i*.038,0],.465,.371,.027,i===1?rope:0x755539,-.087)
 loop(h,brass,[0,.105,.404],.129,.026)
 lozenge(h,0x4fb4a0,[0,.106,.402],[.061,.091,.039],Z,'glow')
 // Oxidised funerary mask under a broken lamellar helm.
 oval(head,tar,[0,.146,.025],[.205,.254,.197],Z,'hair',12)
 for(const s of sides){
  lozenge(head,brass,[s*.108,.132,.155],[.112,.144,.061],[.07,s*.426,0])
  link(head,tar,[.019*s,.202,.229],[s*.165,.24,.184],.041,.033)
  link(head,glint,[s*.045,.207,.259],[s*.144,.232,.218],.017,.009,'glow')
  link(head,0xbd8851,[s*.012,.24,.232],[s*.195,.31,.136],.043,.018)
  for(let j=0;j<4;j++)link(head,j%2?tar:0x334146,[s*(.03+j*.036),.093,.178-j*.011],[s*(.019+j*.029),-.185+j*.033,.263-j*.018],.051,.007,'hair',6)
  rag(head,[s*.192,.244,.044],.107,.327,red,s*.042)
 }
 lozenge(head,brass,[0,.165,.237],[.047,.11,.053])
 latheShell(head,iron,[[.266,.258],[.325,.229],[.424,.147],[.471,.023]],'metal',12)
 cord(head,[0,.283,0],.255,.251,.021,brass)
 lozenge(head,brass,[0,.371,.184],[.044,.124,.042])
 for(const s of sides){
  curve(head,0xba8c54,[[s*.195,.29,.161],[s*.101,.431,.107],[s*.018,.474,0],[s*.144,.4,-.109],[s*.17,.28,-.19]],.012,'metal',9)
  for(let j=0;j<3;j++){
   const a=(j*.397+.37)*s
   lozenge(head,brass,[sin(a)*.237,.328,cos(a)*.237],[.019,.023,.019])
  }
 }
 const chain=bone(b.handR,'tether')
 let joint=chain
 for(let j=0;j<7;j++){
  joint=bone(joint,'chain'+j,0,j?-.115:0,0)
  loop(joint,j%2?0x696762:0x45403b,[0,-.046,0],.063,.017,[0,j%2?1.24:0,0],[.8,1.42,1])
 }
 mooring(joint)
 return freezeParts(root)
}
export const wreckBodies={soaked,ballast}

// Source IDs, cast timing and geometry come from the same server snapshot.
// Keep just the last telegraph through release. A cancel has no slam pose.
export function wreckSwing(u,marks,previous){
 if(!u||u.dead||u.stagger||u.stun)return null
 if(u.pose==='wind'){
  const h=marks?.find(q=>q.source===u.id&&(q.shape==='ring'||q.shape==='line'))
  return h||null
 }
 return u.pose==='slam'&&previous?.source===u.id?previous:null
}
const ramp=(t,a,b)=>{const v=Math.min(1,Math.max(0,(t-a)/(b-a)));return v*v*(3-2*v)}
/** `worn`: the painted body (kings.js) is on and its joints sit elsewhere. The
 * sailor's feet are then already on the floor; only the fall is added. */
export function wreckMotion(type,worn=null){
 const grip=new Quaternion(),aim=new Euler()
 let mark=null
 return (b,u,action,phase,sec,gait,move,loss,flinch,reduced,marks,yaw)=>{
  const heavy=type==='ballast',breath=sin(sec*1.75),drop=ramp(loss,.02,.96)
  if(!heavy){
   const step=sin(gait*.73)*move
   if(worn)b.hips.position.y*=1-.87*drop
   else b.hips.position.y=.61+.013*breath-Math.abs(step)*.043-drop*.53
   b.hips.rotation.x=.07+.09*move+.53*drop
   b.chest.rotation.y-=.14*step
   b.neck.rotation.set(.14+.042*breath,.13*step,-.09*step)
   b.pool.rotation.y=reduced?0:sec*2.4
   b.pool.rotation.x=.02*breath
   b.base.scale.set(1+.23*drop,1-.935*drop,1+.38*drop)
   if(!action&&!u?.stagger){
    b.armL.rotation.z=-.36+.12*step;b.armR.rotation.z=.38+.1*step
    b.foreL.rotation.x=-.24;b.foreR.rotation.x=-.53+.19*breath
   }
   return
  }
  mark=wreckSwing(u,marks,mark)
  const winding=action==='wind',hit=action==='slam'
  // In a party the tank can still hold aggro while the fracture targets
  // the farthest ally. Turn the entire rig into that locked lane.
  const turn=mark?.shape==='line'&&mark.to?dir(mark,mark.to)-yaw:0
  b.base.rotation.y=Math.atan2(sin(turn),cos(turn))*(winding?ramp(phase,0,.18):1-ramp(phase,.67,1))
  const jab=!mark&&!u?.stagger&&!u?.stun&&!u?.dead
  const charge=mark?(winding?ramp(phase,0,.83):1-ramp(phase,0,.45)):jab&&winding ? .33*ramp(phase,0,1):0
  const impact=(mark||jab)&&hit?(mark?1:.64)*ramp(phase,0,.24)*(1-ramp(phase,.28,1)):0
  const spin=mark?.shape==='ring',sweep=spin?charge:0,lift=spin?0:charge,smash=spin?0:impact
  const w=reduced?0:sin(gait*.58)*move
  const stagger=u?.stagger?1:0
  b.keel.rotation.y=.057*w
  b.keel.position.y=.018*Math.abs(w)
  // Stone does not stretch: the painted trunk mostly leans out of its seat.
  b.hips.position.y=(worn?worn.rig.hips*worn.k:.87)+(worn?.3:1)*(.018*breath+.025*w+.14*lift-.185*smash-.19*stagger-.4*drop)
  b.hips.rotation.set(.076+.42*smash+.17*stagger+.74*drop,.1*w-.45*sweep,.037*w+.07*sweep)
  b.chest.rotation.x=.16+.026*breath-.25*lift+.35*smash-.17*flinch+.31*stagger
  b.chest.rotation.y=-.72*sweep+(spin?1.21*impact:0)+.095*w
  b.neck.rotation.x=-.18+.18*flinch-.16*lift+.27*stagger
  b.armR.rotation.set(-.22-.15*w-.92*sweep-2.43*lift-.9*impact,.12,.42+.32*sweep+.19*w)
  b.foreR.rotation.set(-.45-.33*lift,.07,-.064)
  b.armL.rotation.set(-.32+.16*w-1.27*sweep-2.11*lift-.66*impact,0,-.45-.28*sweep)
  b.foreL.rotation.x=-.59-.39*sweep
  // Solve in body space so the chain hangs under gravity even when the
  // shoulder twists, then let the last links and flukes follow the wrist.
  grip.copy(b.hips.quaternion)
  for(const joint of [b.chest,b.armR,b.foreR,b.handR])grip.multiply(joint.quaternion)
  const whip=spin&&hit&&!reduced?sin(PI*phase):0
  aim.set(-.21-.32*lift-.68*smash, .54-.15*w-1.75*sweep+(spin&&hit&&!reduced?2*PI*ramp(phase,0,.87):0)-1.63*smash,
   1.04+.46*sweep+.56*lift-.18*smash+.038*breath,'YXZ')
  b.tether.quaternion.setFromEuler(aim).premultiply(grip.invert())
  for(let i=0;i<7;i++){
   const drag=reduced?0:sin(sec*1.71-i*.32)*.028+.055*w
   b['chain'+i].rotation.set(.056*whip+drag,.057*whip,.03-.039*lift+.026*whip)
  }
  b.anchor.rotation.set(-.18+.1*w,.91+.095*breath,-.24+.16*whip)
  b.base.scale.y=1-.67*drop
 }
}

// Vertical run-off, traces of salt and a soaked hem. Sample the existing
// patina map in bind space so the stains move with cloth and stone.
export function brine(shader){
 shader.fragmentShader=shader.fragmentShader.replace(/float roughnessFactor=[^;]*;/,`
   vec2 warp=vec2(restPt.x+.6*restPt.z,restPt.y);
   float run=texture2D(surface3,warp*vec2(3.6,.39)+patina*.062).r;
   float crust=texture2D(surface3,warp*1.7).r;
   float rimY=restPt.y+run*.24+crust*.13;
   float wet=1.-smoothstep(.61,.91,rimY);
   float salt=1.-smoothstep(.009,.068,abs(rimY-.776));
   if(wisp<.5){
    diffuseColor.rgb*=clamp(.24+1.72*run+crust,.34,1.38)*mix(vec3(.90,.96,.91),vec3(.26,.43,.51),wet);
    diffuseColor.rgb+=vec3(.16,.16,.12)*(salt*.62+smoothstep(.40,.58,crust))*(1.-steel*.71);
   }
   $&
   roughnessFactor=mix(roughnessFactor,.29,.72*wet+.18*run);`)
}
