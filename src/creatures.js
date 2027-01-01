/** Creatures that are neither people nor one of the old beasts: each has its
 * own few bones and its own way of moving. Most wear a painted body (kings.js
 * says which file); `bones` are in that body's units. A few are made here in
 * code, in game units. `*` at the end of a bone's name makes a left and a right
 * one; give the right (+X). A bone is [parent, joint, tip, how wide it reaches]. */
import {BufferAttribute,Uint16BufferAttribute,Float32BufferAttribute,Vector3} from 'three'
import {bone,lozenge,oval,ring,link,curve,latheShell,row,freezeParts} from './models.js'
import {lock,wash,mantle} from './beasts.js'
import {Color} from 'three'
const PI=Math.PI,half=PI/2,TAU=2*PI,sin=Math.sin,cos=Math.cos,abs=Math.abs,O=[0,0,0]
const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x)),sides=['L','R']
/** The list of bones, left and right written out. */
function spread(w){
 if(w.list)return w.list
 const out=[],flip=p=>p&&[-p[0],p[1],p[2]]
 for(const [name,[from,at,to=at,wide=1]] of Object.entries(w.bones)){
  if(!name.endsWith('*'))out.push({name,from,at,to,wide,side:0})
  else for(const s of sides){const side=s==='R'?1:-1,n=name.slice(0,-1)+s,p=from.endsWith('*')?from.slice(0,-1)+s:from;out.push({name:n,from:p,at:side>0?at:flip(at),to:side>0?to:flip(to),wide,side})}
 }
 return w.list=out
}
/** The skeleton, and whatever is made in code to hang on it. */
export function creature(type,painted){
 const w=wild[type],k=painted?painted.k:1,root=bone(null,'base'),b={root},at={base:O}
 for(const o of spread(w)){
  const p=at[o.from||'base'];at[o.name]=o.at
  b[o.name]=bone(b[o.from]||root,o.name,(o.at[0]-p[0])*k,(o.at[1]-p[1])*k,(o.at[2]-p[2])*k)
 }
 if(w.craft)w.craft(b,k)
 else lozenge(b.hips,0x151515,O,[.004,.004,.004])
 return freezeParts(root)
}
/** Every point follows the bones it lies nearest to. */
export function skinNear(geometry,type,bones,k,smooth){
 const list=spread(wild[type]),id=Object.fromEntries(bones.map((b,i)=>[b.name,i])),pos=geometry.attributes.position,n=pos.count
 const idx=new Uint16Array(n*4),wt=new Float32Array(n*4),seg=list.filter(o=>o.wide>0).map(o=>{const d=[0,1,2].map(i=>o.to[i]-o.at[i]);return {...o,i:id[o.name],d,l:d.reduce((a,x)=>a+x*x,0)||1e-9}})
 for(let v=0;v<n;v++){
  const P=[pos.getX(v)/k,pos.getY(v)/k,pos.getZ(v)/k],near=[]
  for(const o of seg){
   if(o.side&&P[0]*o.side<-.012)continue
   const q=P.map((x,i)=>x-o.at[i]),t=sat((q[0]*o.d[0]+q[1]*o.d[1]+q[2]*o.d[2])/o.l)
   near.push([((q[0]-t*o.d[0])**2+(q[1]-t*o.d[1])**2+(q[2]-t*o.d[2])**2)/o.wide**2,o.i])
  }
  near.sort((a,b)=>a[0]-b[0]);near.length=Math.min(3,near.length)
  const first=near[0][0]+1e-5;let sum=0
  near.forEach(([d,i],j)=>{const g=(first/(d+1e-5))**3;if(g>.02){idx[4*v+j]=i;wt[4*v+j]=g;sum+=g}})
  for(let j=0;j<4;j++)wt[4*v+j]/=sum
 }
 smooth(geometry,idx,wt,bones.length)
 geometry.setAttribute('skinIndex',new Uint16BufferAttribute(idx,4));geometry.setAttribute('skinWeight',new Float32BufferAttribute(wt,4))
}
/** One frame: back to rest, then how this one lives, strikes and falls. */
export function stir(b,type,s){
 const w=wild[type],home=b.hips.userData.rest||={}
 for(const o of spread(w)){const j=b[o.name];(home[o.name]||=j.position.toArray());j.position.fromArray(home[o.name]);j.rotation.set(0,0,0);j.scale.setScalar(1)}
 s.w=s.windup;s.h=s.swing;s.slow=sin(s.sec*2.1);s.late=sin(s.sec*2.1-.9);s.alive=1-s.loss
 w.move(b,s)
}

/* ---- how they move ---- */
/** Walking legs in two sets that take turns; `swing` forward and back round Y. */
const scuttle=(b,s,names,lift=.3,stride=.34)=>names.forEach((n,i)=>{
 for(const k of sides){
  const a=s.gait*1.5+(i%2?PI:0)+(k==='L'?PI:0),m=s.move,side=k==='L'?-1:1
  b[n+k].rotation.y=side*stride*sin(a)*m;b[n+k].rotation.z=side*lift*Math.max(0,cos(a))*m
 }
})
/** Everything with feet sinks a little, tips over and lies still. */
const topple=(b,s,tip=1.35,drop=.1)=>{const t=ease(s.loss);b.hips.rotation.z+=tip*t;b.hips.position.y-=drop*t}
/** A body that keeps itself in the air: a slow rise and fall, and a last one. */
const float=(b,s,h=.07,down=.9)=>{b.hips.position.y+=h*s.slow*s.alive-down*ease(s.loss)}
/** A travelling bend through a row of bones. */
const wave=(b,names,f,axis='y')=>names.forEach((n,i)=>{b[n].rotation[axis]+=f(i)})
const four=(b,s,stride=.5)=>{
 for(const k of sides)for(const l of ['f','b']){
  const a=s.gait+(k==='L'?PI:0)+(l==='b'?PI*.85:0),m=s.move
  b['leg'+l+k].rotation.x+=-stride*sin(a)*m;if(b['shin'+l+k])b['shin'+l+k].rotation.x+=(l==='b'?-.9:.9)*stride*Math.max(0,cos(a))*m
 }
}

/* ---- made in code ---- */
const many=(n,f)=>Object.fromEntries(Array.from({length:n},(_,i)=>f(i)).flat())
const TENT=8
/** 灯笼水母: an old ship's lantern with something living in it. */
function jelly(b){
 const IRON=0x4b4038,BRASS=0x8c6a3c,skin=new Color(0x7fa39f),lip=new Color(0xd9cba6),bell=new Color()
 // The bell swells out under the lantern's hood.
 mantle(b.chest,'sail',12,24,(i,x,z,a)=>{
  const t=i/12,r=.05+.33*sin(half*Math.min(1,t*1.25))-.05*sat((t-.8)/.2),y=.3-.42*t*t-.03*t,rib=1+.045*cos(a*8)*t
  return [x*r*rib,y-.035*abs(sin(a*4))*sat((t-.75)*4),z*r*rib,bell.copy(skin).lerp(lip,sat(t*t*.8+.16*cos(a*8)*t)).multiplyScalar(.8+.3*t)]
 })
 oval(b.chest,0xffc46a,[0,.02,0],[.1,.13,.1],O,'glow',10);oval(b.chest,0xffe7b0,[0,-.01,0],[.05,.075,.05],O,'glow',8)
 for(let i=0;i<6;i++){const a=(i+.5)*TAU/6+.3;oval(b.chest,0xffb85e,[sin(a)*.3,.03,cos(a)*.3],[.05,.1,.05],[0,a,0],'glow',8);oval(b.chest,0xffe2a6,[sin(a)*.325,.02,cos(a)*.325],[.026,.056,.026],[0,a,0],'glow',6)}
 latheShell(b.neck,IRON,[[.34,.012],[.3,.05],[.25,.17],[.21,.3],[.19,.315],[.18,.29]],'metal',18)
 wash(oval(b.neck,BRASS,[0,.34,0],[.045,.05,.045],O,'metal',8),0xc79a5b);ring(b.neck,IRON,[0,.43,0],.055,.012)
 for(let i=0;i<6;i++){const a=i*TAU/6+.3;curve(b.neck,IRON,[[sin(a)*.3,.2,cos(a)*.3],[sin(a)*.385,.02,cos(a)*.385],[sin(a)*.37,-.16,cos(a)*.37]],.012,'metal',6)}
 ring(b.neck,IRON,[0,-.16,0],.375,.016,[half,0,0]);ring(b.neck,BRASS,[0,.19,0],.31,.014,[half,0,0])
 for(let i=0;i<5;i++)oval(b.neck,0xb9ae95,[.3*sin(i*1.3+.5),.2-.02*i,.3*cos(i*1.3+.5)],[.026,.018,.026],O,'leather',6)
 for(let i=0;i<TENT;i++)for(const [n,l,w] of [['a',.24,.034],['b',.26,.025],['c',.26,.016]]){
  lock(b[n+i],0x8fb0a8,0xd8c9a4,[O,[.02*sin(i+l*9),-l*.5,.015],[0,-l-.02,0]],[w,w*.95,n==='c'?.002:w*.72],1,5,'sail')
  if(n==='c')oval(b[n+i],0xffcf86,[0,-l,0],[.022,.03,.022],O,'glow',6)
 }
}
/** 冰针虫: when it stands still it is only a clump of icicles. */
const PIN=[.34,.1,-.16,-.42]
function icepin(b){
 const deep=0x7ba3b9,pale=0xf2fbff,core=0xb4d6e4
 const spike=(n,p,d,l,w,c=core)=>lock(b[n],c,pale,[p,[p[0]+d[0]*l*.45,p[1]+d[1]*l*.45,p[2]+d[2]*l*.45],[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l]],[w,w*.66,.002],.8,5,'mesh')
 const seg=['neck','chest','hips','tail']
 seg.forEach((n,i)=>{
  const w=[.1,.14,.13,.09][i]
  lock(b[n],deep,core,[[0,0,.17],[0,.02,.06],[0,.02,-.08],[0,0,-.2]],[w*.5,w,w,w*.55],.85,8,'mesh')
  for(let j=0;j<9;j++){const x=(j%3-1)*.62+.13*sin(j*5+i),z=.13-.036*j;spike(n,[x*w,.06,z],[x*.75,.95,-.38+.1*sin(j*3)],.2+.24*abs(sin(j*2.1+i)),.042,j%2?deep:core)}
 })
 for(const s of [-1,1]){oval(b.neck,0xbff2ff,[s*.035,.03,.17],[.011,.011,.009],O,'glow',6);spike('neck',[s*.03,-.02,.18],[s*.35,-.5,.8],.11,.012)}
 spike('tail',[0,.01,-.18],[0,.25,-.97],.42,.06)
 PIN.forEach((z,i)=>{for(const k of sides){
  const s=k==='L'?-1:1,n='leg'+i+k,knee=[s*.25,.2,.03-.03*i],foot=[s*.44,-.36,.07-.05*i]
  lock(b[n],deep,core,[O,knee],[.036,.028],1,5,'mesh');lock(b[n],core,pale,[knee,foot],[.034,.002],1,5,'mesh')
  spike(n,knee,[s*.4,.8,-.2],.15,.024)
 }})
}
/** 掉下来没灭的星: a shell of star iron round a fire that will not go out. */
function ember(b){
 const iron=new Color(0x2a2524),warm=new Color(0x7c4a2c),ash=new Color(0x8f8a84),hot=new Color(),seed=[]
 for(let i=0;i<15;i++){const y=1-2*(i+.5)/15,a=i*2.39996,r=Math.sqrt(1-y*y);seed.push([r*cos(a),y,r*sin(a),.86+.22*abs(sin(i*7.3))])}
 const crust=(x,y,z)=>{let p=9,q=9,h=1;for(const [a,c,d,e] of seed){const l=Math.hypot(x-a,y-c,z-d);if(l<p){q=p;p=l;h=e}else if(l<q)q=l}return [sat((q-p)*3.4),h]}
 oval(b.chest,0xff8a35,O,[.372,.372,.372],O,'glow',18)
 mantle(b.chest,'metal',34,46,(i,x,z)=>{
  const p=PI*i/34,y=cos(p),s=Math.max(.001,sin(p)),[c,h]=crust(x*s,y,z*s),n=.02*sin(17*x*s+9*y)*cos(13*z*s-11*y),r=.3+.17*Math.sqrt(c)*h+n*c
  return [x*s*r,y*r,z*s*r,hot.copy(warm).lerp(iron,sat(c*1.5)).lerp(ash,.4*sat(c*c-.35+n*9)).multiplyScalar(.85+6*n*c)]
 })
 for(let i=0;i<9;i++){const [x,y,z,h]=seed[(i*4)%15];lock(b.chest,0x3a312d,0xb9aca0,[[x*.38,y*.38,z*.38],[x*.47*h,y*.47*h,z*.47*h],[x*.56+.03*sin(i),y*.56,z*.56]],[.06,.035,.003],.8,5,'metal')}
}

const round=(r,i,n,y)=>[r*sin(i*TAU/n),y,r*cos(i*TAU/n)]
/** Each kind: its bones, what is made here, and how it moves. s.w winds up
 * from 0 to 1, s.h is the blow, s.loss the fall. */
export const wild={
 jelly:{
  bones:{hips:['base',[0,1.02,0]],chest:['hips',[0,1.02,0]],neck:['chest',[0,1.06,0]],
   ...many(TENT,i=>[['a'+i,['chest',round(.22,i,TENT,.9)]],['b'+i,['a'+i,round(.22,i,TENT,.66)]],['c'+i,['b'+i,round(.22,i,TENT,.4)]]])},
  craft:jelly,
  move(b,s){
   // The bell closes, and the lantern over it is pushed up a little later.
   const beat=s.sec*(1.7+1.6*s.move),shut=.5+.5*sin(beat),push=Math.max(0,cos(beat))
   float(b,s,.03,.8);b.hips.position.y+=.09*push*s.alive+.12*s.w-.2*Math.max(0,s.h)
   b.hips.rotation.x+=.3*s.move+.25*s.w-.2*s.h+.9*s.loss;b.hips.rotation.z+=.06*s.slow-.3*s.turn+.5*s.loss
   const c=1-.14*shut*s.alive+.16*s.w-.24*s.h;b.chest.scale.set(c,1+.16*shut*s.alive-.14*s.w+.3*Math.max(0,s.h),c)
   b.neck.position.y+=.03*sin(beat-.7);b.neck.rotation.set(.05*s.late,.12*s.slow,.06*s.late)
   for(let i=0;i<TENT;i++){const a=i*TAU/TENT,o=.18+.1*shut+.5*s.w-.35*s.h-.1*s.loss;for(const [n,j] of [['a',0],['b',1],['c',2]]){const q=(j?.55:1)*o*(j===2?-.3:1)+.17*sin(beat-j*.8-i*.9);b[n+i].rotation.set(-q*cos(a)+(.25*s.move)*(j?.6:1),0,q*sin(a))}}
  }
 },
 icepin:{
  bones:{hips:['base',[0,.38,-.13]],chest:['hips',[0,.38,.13]],neck:['chest',[0,.38,.38]],tail:['hips',[0,.38,-.4]],
   'leg0*':['neck',[.05,.38,.36]],'leg1*':['chest',[.07,.38,.1]],'leg2*':['hips',[.07,.38,-.16]],'leg3*':['tail',[.05,.38,-.42]]},
  craft:icepin,
  move(b,s){
   // It goes stiff before it throws what grows on its back.
   scuttle(b,s,['leg0','leg1','leg2','leg3'],.34,.42);const live=s.alive
   b.hips.position.y+=.02*s.slow*live-.06*s.w;wave(b,['tail','chest','neck'],i=>.2*sin(s.gait*1.5-i*1.2)*s.move+.05*sin(s.sec*1.3-i))
   b.chest.rotation.x+=.34*s.w-.6*s.h;b.neck.rotation.x+=.3*s.w-.5*s.h;b.tail.rotation.x+=.4+.1*s.late+.5*s.w-.7*s.h
   const r=1+.1*s.w;b.hips.scale.set(r,r+.1*s.w-.16*Math.max(0,s.h),r)
   topple(b,s,1.5,.12);for(const k of sides)for(let i=0;i<4;i++)b['leg'+i+k].rotation.z+=(k==='L'?-1:1)*.9*ease(s.loss)
  }
 },
 ember:{
  bones:{hips:['base',[0,.5,0]],chest:['hips',[0,.5,0]],neck:['chest',[0,.5,0]]},
  craft:ember,
  move(b,s){
   // It rolls where it goes; before it comes for you it turns on the spot.
   const u=b.chest.userData;u.roll=(u.roll||0)+s.dt*(7.5*s.move+13*s.w+15*Math.max(0,s.h))*s.alive
   b.chest.rotation.set(u.roll,.3*s.slow*(1-s.move),.14*s.late)
   b.hips.position.y+=.1*abs(sin(s.gait*.7))*s.move+.3*Math.max(0,s.h)+.12*s.w-.16*ease(s.loss);b.hips.position.z-=.1*s.w
   const g=1+.02*sin(s.sec*4)+.05*s.w;b.hips.scale.set(g,g,g)
  }
 },
 beetle:{
  bones:{hips:['base',[0,.25,.12],[0,.3,-.38],2.2],chest:['hips',[0,.25,.18],,0],neck:['chest',[0,.22,.29],[0,.16,.4],.95],
   'leg0*':['hips',[.2,.18,.25],[.33,0,.33],.75],'leg1*':['hips',[.24,.18,.08],[.45,0,.06],.75],'leg2*':['hips',[.22,.17,-.12],[.38,.03,-.18],.75],'leg3*':['hips',[.14,.14,-.34],[.18,0,-.47],.75]},
  move(b,s){
   // It sits back on its heels, and the whole ore heap comes over its head.
   scuttle(b,s,['leg0','leg1','leg2','leg3']);b.hips.position.y+=.02*s.slow*s.alive-.1*s.w+.1*Math.max(0,s.h);b.hips.rotation.z+=.05*sin(s.gait*1.5)*s.move;b.hips.rotation.x+=-.3*s.w+.34*s.h
   b.neck.rotation.x+=.1*s.late*(1-s.move)-.35*s.w+.4*s.h;b.neck.rotation.y+=.2*sin(s.sec*.8)*(1-s.w)-.4*s.turn
   for(const k of sides)for(const i of [0,1])b['leg'+i+k].rotation.x+=.6*s.w-.3*s.h
   const t=ease(s.loss);b.hips.rotation.z+=2.7*t;b.hips.position.y+=.28*t;for(const k of sides)for(let i=0;i<4;i++)b['leg'+i+k].rotation.z+=(k==='L'?-.9:.9)*t
  }
 },
 hermit:{
  bones:{hips:['base',[0,.38,.08],[0,.42,-.25],2.4],chest:['hips',[0,.3,.12],,0],neck:['chest',[0,.26,.2],[0,.25,.3],.9],
   claw:['chest',[.13,.2,.24],[.07,.1,.44],1.05],nip:['chest',[-.11,.19,.21],[-.13,0,.27],.6],
   'leg0*':['hips',[.2,.22,.16],[.35,0,.23],.75],'leg1*':['hips',[.22,.22,.02],[.47,.03,.04],.75],'leg2*':['hips',[.15,.2,-.3],[.22,0,-.42],.75]},
  move(b,s){
   // Claw up like a shield, then down with everything behind it.
   scuttle(b,s,['leg0','leg1','leg2'],.34);b.hips.position.y+=.015*s.slow*s.alive-.07*s.w;b.hips.rotation.z+=.06*sin(s.gait*1.5)*s.move;b.hips.rotation.x+=-.18*s.w+.24*s.h
   b.claw.rotation.x+=-.1-.12*s.late*(1-s.w)-1.15*s.w+.5*s.h;b.claw.rotation.y+=-.25*s.w+.3*s.h;b.nip.rotation.x+=-.2*abs(sin(s.sec*2.6))*(1-s.w)-.5*s.w;b.neck.rotation.x+=.06*s.slow-.2*s.w
   topple(b,s,.5,.2);for(const k of sides)for(let i=0;i<3;i++)b['leg'+i+k].rotation.z+=(k==='L'?-.5:.5)*ease(s.loss)
  }
 },
 otter:{
  bones:{hips:['base',[0,.2,-.1],[0,.2,-.2],1.2],chest:['hips',[0,.2,.04],[0,.21,.17],1.2],neck:['chest',[0,.23,.24],[0,.26,.37],1],
   tail:['hips',[0,.19,-.27],[0,.15,-.44],1],tip:['tail',[0,.14,-.47],[0,.08,-.7],1],'legf*':['chest',[.08,.14,.19],[.11,0,.28],.85],'legb*':['hips',[.08,.14,-.14],[.11,0,-.11],.85]},
  move(b,s){
   // The back goes up and down like a wave, and before a rush it lies flat.
   const hop=s.gait*.9,m=s.move;b.hips.rotation.x+=.3*sin(hop)*m-.1*s.w;b.chest.rotation.x+=-.42*sin(hop+.9)*m+.22*s.w-.5*s.h;b.neck.rotation.x+=.24*sin(hop+1.6)*m-.3*s.w+.3*s.h+.05*s.slow
   b.hips.position.y+=.1*Math.max(0,sin(hop))*m-.07*s.w+.12*Math.max(0,s.h);b.neck.rotation.y+=-.5+.35*sin(s.sec*.9)*(1-m)*(1-s.w)
   b.tail.rotation.x+=-.25*sin(hop-.8)*m-.2*s.w+.4*s.h;b.tail.rotation.y+=.2*s.late-.5*s.turn;b.tip.rotation.y+=.28*sin(s.sec*2.1-1.6)-.5*s.turn;b.tip.rotation.x+=-.25*sin(hop-1.5)*m-.3*s.w
   for(const k of sides){const o=k==='L'?.35:0;b['legf'+k].rotation.x+=-.85*sin(hop+o)*m+.5*s.w-1*s.h;b['legb'+k].rotation.x+=.85*sin(hop+.7+o)*m-.35*s.w+.8*s.h}
   topple(b,s,1.5,.02)
  }
 },
 golden:{
  bones:{hips:['base',[0,.42,-.13],[0,.42,-.2],1.2],chest:['hips',[0,.42,0],[0,.4,.12],1.2],neck:['chest',[-.02,.48,.14],[0,.6,.19],1.1],head:['neck',[0,.62,.19],[.06,.7,.2],1.3],
   tail:['hips',[0,.42,-.24],[.05,.3,-.36],1],tip:['tail',[.06,.3,-.4],[.1,.5,-.52],1.4],
   'legf*':['chest',[.06,.3,.15],[.06,.17,.15],.7],'shinf*':['legf*',[.06,.16,.15],[.06,0,.17],.7],'legb*':['hips',[.1,.34,-.17],[.11,.2,-.21],.8],'shinb*':['legb*',[.115,.19,-.21],[.12,0,-.18],.7]},
  move(b,s){
   // It looks straight ahead only when it is about to leave.
   four(b,s,.75);const look=.5*sin(s.sec*.7)*(1-s.move)*(1-s.w);b.neck.rotation.y+=-.45+.4*look;b.head.rotation.y+=-.75+.6*look;b.neck.rotation.x+=.16*s.move-.25*s.w+.3*s.h+.03*s.slow
   b.hips.position.y+=.07*abs(sin(s.gait))*s.move-.14*s.w+.3*Math.max(0,s.h);b.hips.rotation.x+=.06*sin(s.gait*2)*s.move-.2*s.w+.2*s.h
   b.tail.rotation.y+=.3*s.late-.5*s.turn;b.tail.rotation.x+=.1*s.slow-.4*s.move-.3*s.w+.5*s.h;b.tip.rotation.y+=.35*sin(s.sec*2.1-1.7);b.tip.rotation.x+=.14*s.late
   topple(b,s,1.45,.35)
  }
 },
 camel:{
  bones:{hips:['base',[0,.65,-.12],[0,.65,-.22],1.7],chest:['hips',[0,.65,.05],[0,.65,.14],1.7],neck:['chest',[0,.63,.27],[0,.67,.4],1],bend:['neck',[0,.69,.42],[0,.84,.46],1],head:['bend',[0,.87,.46],[0,.86,.63],1.2],
   bell:['neck',[0,.49,.38],[0,.4,.38],.7],'lampf*':['chest',[.2,.74,.17],[.2,.63,.17],.55],'lampb*':['hips',[.2,.75,-.16],[.2,.64,-.16],.65],
   'legf*':['chest',[.11,.45,.2],[.14,.27,.2],.8],'shinf*':['legf*',[.14,.26,.2],[.16,0,.25],.8],'legb*':['hips',[.11,.45,-.26],[.13,.28,-.3],.8],'shinb*':['legb*',[.13,.27,-.31],[.16,0,-.27],.8]},
  move(b,s){
   // A long slow walk; the lamps and the bell are always a step behind it.
   four(b,s,.42);const m=s.move,sway=sin(s.gait);b.hips.rotation.z+=.06*sway*m;b.hips.position.y+=.03*cos(s.gait*2)*m-.06*s.w
   b.neck.rotation.x+=.1*sin(s.gait*2-.6)*m+.04*s.slow-.5*s.w+.75*s.h;b.bend.rotation.x+=.08*sin(s.gait*2-1.2)*m-.25*s.w+.25*s.h;b.head.rotation.x+=-.08*s.late+.45*s.w-.5*s.h;b.neck.rotation.y+=.25*sin(s.sec*.6)*(1-s.w)
   const lag=.09*s.late+.2*sin(s.gait-1)*m+.5*s.w-.9*s.h;b.bell.rotation.x+=lag*1.3;b.bell.rotation.z+=.1*s.slow
   for(const k of sides){b['lampf'+k].rotation.x+=lag;b['lampb'+k].rotation.x+=.1*s.slow+.2*sin(s.gait-1.6)*m+.4*s.w-.7*s.h;for(const l of ['lampf','lampb'])b[l+k].rotation.z+=(k==='L'?-1:1)*.06+.1*sway*m}
   for(const k of sides){b['legf'+k].rotation.x+=-.25*s.w+.2*s.h}
   topple(b,s,1.4,.55)
  }
 },
 ropesnake:{
  bones:{hips:['base',[-.05,.06,.24],[-.05,.06,-.05],1],chest:['hips',[-.05,.1,.34],[-.07,.26,.42],1],mid:['chest',[-.07,.3,.42],[-.09,.46,.41],1],neck:['mid',[-.1,.5,.39],[-.12,.72,.35],1.5],
   tail:['hips',[-.04,.06,-.09],[0,.06,-.22],1],tip:['tail',[0,.05,-.25],[.05,.04,-.42],1]},
  move(b,s){
   // It gathers itself up, and the hook flies out flat in front.
   const q=s.gait*.8+s.sec*.9,m=.35+s.move;b.hips.rotation.y+=.16*sin(q)*m;b.tail.rotation.y+=-.5*sin(q-.9)*m-.5*s.turn;b.tip.rotation.y+=-.7*sin(q-1.9)*m-.5*s.turn
   b.chest.rotation.x+=-.1+.06*s.slow-.5*s.w+1.05*s.h;b.mid.rotation.x+=.18+.07*s.late-.45*s.w+.35*s.h;b.neck.rotation.x+=.55+.1*sin(s.sec*2.1-1.6)+.5*s.w-.5*s.h
   b.chest.rotation.y+=.14*sin(s.sec*1.1);b.mid.rotation.z+=.12*sin(s.sec*1.3)*(1-s.w);b.neck.rotation.y+=.3*sin(s.sec*1.1-.8)*(1-s.w)
   const t=ease(s.loss);b.chest.rotation.x+=1.45*t;b.neck.rotation.x-=.5*t
  }
 },
 ashmoth:{
  bones:{hips:['base',[0,.24,-.03],[0,.05,-.04],1],chest:['hips',[0,.3,-.02],[0,.35,0],1],neck:['chest',[0,.38,.03],[0,.5,.05],.7],
   'wing*':['chest',[.07,.34,0],[.28,.47,0],1.6],'tip*':['wing*',[.3,.48,0],[.47,.6,0],1.6],'low*':['chest',[.07,.27,0],[.29,.12,0],1.5]},
  move(b,s){
   // Slow, ragged beats; then the wings close over whatever it is drinking.
   const q=s.sec*7+s.gait*.3,a=s.alive,beat=sin(q)*.55*(1-.5*s.w)*a;b.hips.position.y+=.95+.07*sin(q-1.2)*a+.08*s.slow+.16*s.w-.25*Math.max(0,s.h)-.86*ease(s.loss)
   b.hips.rotation.x+=.5+.2*s.move-.35*s.w+.5*s.h+.7*s.loss;b.hips.rotation.y+=.1*s.late;b.hips.rotation.z+=.08*s.slow-.3*s.turn
   for(const k of sides){const e=k==='L'?-1:1;b['wing'+k].rotation.y+=-e*(.1+beat+.5*s.w-.9*s.h-.7*s.loss);b['tip'+k].rotation.y+=-e*(.5*sin(q-.8)*.55*a+.2*s.w-.4*s.h);b['low'+k].rotation.y+=-e*(.05+.75*sin(q-.35)*.55*a+.4*s.w-.7*s.h);b['wing'+k].rotation.z+=e*.14*s.w}
   b.neck.rotation.x+=.1*s.late-.2*s.w
  }
 },
 copyhand:{
  bones:{hips:['base',[0,.1,0],[0,.28,-.02],1.7],chest:['hips',[0,.35,-.05],[.01,.6,-.17],1.3],bend:['chest',[.01,.68,-.19],[0,.95,-.1],1.3],neck:['bend',[0,1,0],[0,.9,.12],1.3],hand:['neck',[0,.94,.17],[.01,.5,.37],1]},
  move(b,s){
   // Always the same line, over and over; then it dips and writes you down.
   const write=sin(s.sec*3.3)*(1-s.w)*s.alive,m=s.move;b.hips.rotation.z+=.06*sin(s.gait)*m;b.hips.rotation.y+=.1*s.slow
   b.chest.rotation.x+=.05*s.slow+.12*m-.3*s.w+.42*s.h;b.bend.rotation.x+=.05*s.late-.34*s.w+.4*s.h;b.neck.rotation.x+=.05*write-.3*s.w+.1*s.h;b.neck.rotation.y+=.16*write
   b.hand.rotation.x+=.1*sin(s.sec*6.6)*(1-s.w)*s.alive-.75*s.w-.5*s.h;b.hand.rotation.z+=.16*write
   const t=ease(s.loss);b.chest.rotation.x+=.8*t;b.bend.rotation.x+=.7*t;b.hips.scale.set(1+.15*t,1-.3*t,1+.15*t)
  }
 },
 sandcat:{
  bones:{hips:['base',[0,.5,-.13],[0,.5,-.2],1.2],chest:['hips',[0,.5,0],[0,.5,.14],1.2],neck:['chest',[-.02,.62,.2],[0,.72,.22],1.1],head:['neck',[0,.74,.21],[.04,.85,.22],1.5],
   tail:['hips',[0,.55,-.29],[.05,.33,-.37],.9],tip:['tail',[.06,.31,-.38],[.24,.2,-.5],1.2],
   'legf*':['chest',[.08,.38,.17],[.1,.22,.18],.8],'shinf*':['legf*',[.1,.2,.18],[.12,0,.24],.8],'legb*':['hips',[.09,.42,-.18],[.1,.27,-.27],.85],'shinb*':['legb*',[.1,.25,-.28],[.11,0,-.23],.8]},
  move(b,s){
   // Flat to the sand, the hind end working; then it is simply there.
   four(b,s,.7);const w=s.w,h=s.h,look=.5*sin(s.sec*.7)*(1-s.move)*(1-w);b.neck.rotation.y+=-.5+.4*look;b.head.rotation.y+=-.8+.6*look;b.neck.rotation.x+=.3*s.move+.55*w-.1*h;b.head.rotation.x+=-.2*s.move-.35*w+.03*s.slow
   b.hips.position.y+=.03*sin(s.gait*2)*s.move-.24*w+.34*Math.max(0,h);b.hips.rotation.x+=.14*w-.25*h;b.hips.rotation.y+=.09*sin(s.sec*16)*w
   for(const k of sides){b['legf'+k].rotation.x+=-.75*w-1.1*h;b['shinf'+k].rotation.x+=.55*w;b['legb'+k].rotation.x+=-.6*w+1*h;b['shinb'+k].rotation.x+=1*w-.3*h}
   b.tail.rotation.x+=.5*s.move+.5*w+.7*h;b.tail.rotation.y+=.25*s.late-.5*s.turn;b.tip.rotation.y+=.4*sin(s.sec*2.1-1.6)
   topple(b,s,1.45,.1)
  }
 },
 candle:{
  bones:{hips:['base',[0,.22,0],[0,.42,0],1.5],chest:['hips',[0,.5,0],[0,.7,-.02],1.3],neck:['chest',[0,.79,.02],[0,.95,.08],1.5],
   'arm*':['chest',[.19,.72,0],[.29,.54,.01],.85],'fore*':['arm*',[.3,.52,.02],[.35,.34,.05],.9]},
  move(b,s){
   // It does not walk: it runs along the floor, and stands up again at the end.
   const {w,h,slow,late,move,alive}=s,q=sin(s.gait*.8);b.hips.scale.set(1+.03*slow*alive+.06*q*move,1-.035*slow*alive-.05*q*move,1+.03*slow*alive);b.hips.rotation.z+=.09*sin(s.gait*.4)*move;b.chest.rotation.x+=.12*move+.06*late-.22*w+.5*h;b.chest.rotation.z+=.05*sin(s.sec*1.3);b.neck.rotation.x+=.08*late-.3*w+.25*h;b.neck.rotation.z+=.08*sin(s.sec*1.3-.9)
   b.chest.rotation.y+=-.35*w+.55*h
   for(const k of sides){const e=k==='L'?-1:1,r=e>0;b['arm'+k].rotation.x+=-.3-.15*late*alive-(r?1.5:.3)*w-(r?1:.5)*h;b['arm'+k].rotation.z+=e*(.12*w+.05*slow);b['fore'+k].rotation.x+=-.35-.2*sin(s.sec*2.1-1.7)*alive-(r?.8:.2)*w+(r?.35:0)*h}
   // Dying, it goes into its own puddle.
   const t=ease(s.loss);b.hips.scale.set(1+.35*t,b.hips.scale.y*(1-.55*t),1+.35*t);b.chest.rotation.x+=.5*t;b.neck.rotation.x+=.5*t;b.chest.scale.setScalar(1-.1*t)
  }
 },
 underice:{
  bones:{hips:['base',[0,.17,-.12],[0,.19,.02],1.5],chest:['hips',[0,.17,.08],[0,.16,.2],1.5],neck:['chest',[0,.17,.24],[0,.16,.37],1.3],
   tail:['hips',[0,.12,-.28],[0,.07,-.42],1.3],tip:['tail',[0,.06,-.45],[0,.01,-.66],1.3],'fin*':['chest',[.1,.1,.17],[.17,.01,.28],.9],'paddle*':['hips',[.1,.08,-.12],[.16,.01,-.18],.8],'feel*':['neck',[.05,.15,.37],[.07,.02,.44],.5]},
  move(b,s){
   // On land it is all weight: it hauls itself along, and only the tail is quick.
   const q=s.gait*.5,m=s.move,w=s.w,h=s.h;b.hips.rotation.y+=.1*sin(q)*m;b.chest.rotation.y+=-.16*sin(q-.5)*m-.2*s.turn;b.neck.rotation.y+=.2*sin(q-1)*m+.16*sin(s.sec*.7)*(1-w)-.3*s.turn
   b.hips.position.y+=.012*s.slow*s.alive;b.hips.scale.set(1+.03*s.slow*s.alive+.06*w,1+.03*s.slow*s.alive+.08*w,1)
   b.chest.rotation.x+=-.5*w+.42*h+.03*s.late;b.neck.rotation.x+=-.35*w+.3*h+.05*s.slow
   b.tail.rotation.y+=.3*sin(s.sec*1.5-.8)+.3*sin(q-1.5)*m-.4*s.turn;b.tip.rotation.y+=.4*sin(s.sec*1.5-1.7);b.tail.rotation.x+=-.1*w+.25*h;b.tip.rotation.x+=-.2*w+.35*h
   for(const k of sides){const e=k==='L'?-1:1,step=sin(q+(e<0?PI:0))*m;b['fin'+k].rotation.y+=-.5*step*e;b['fin'+k].rotation.z+=e*(.12*Math.max(0,step)+.5*w-.3*h);b['paddle'+k].rotation.y+=.4*step*e;b['feel'+k].rotation.x+=.2*s.late-.5*w+.4*h;b['feel'+k].rotation.z+=e*(.12*sin(s.sec*1.3)+.3*w)}
   topple(b,s,.55,.02);b.neck.rotation.x+=.3*ease(s.loss)
  }
 },
 snowman:{
  bones:{hips:['base',[0,.18,0],[0,.34,0],1.7],chest:['hips',[0,.4,-.02],[0,.58,-.02],1.5],neck:['chest',[0,.66,0],[0,.8,-.02],1.5],scarf:['chest',[.05,.55,.17],[.02,.28,.2],.8],'arm*':['chest',[.21,.49,0],[.32,.37,0],.6],'fore*':['arm*',[.33,.36,.01],[.43,.17,.04],.8]},
  move(b,s){
   // It turns on the spot like somebody keeping watch, and hops like a sack.
   const {w,h,slow,late,move,alive,turn}=s,hop=abs(sin(s.gait*.6));b.hips.position.y+=.09*hop*move-.03*w;b.hips.scale.set(1+.07*(1-hop)*move+.05*w,1-.08*(1-hop)*move-.06*w+.02*slow*alive,1+.07*(1-hop)*move+.05*w)
   b.hips.rotation.z+=.1*sin(s.gait*.6)*move;b.chest.rotation.x+=-.28*w+.5*h+.02*slow;b.chest.rotation.y+=-.5*w+.7*h-.2*turn;b.neck.rotation.y+=.55*sin(s.sec*.6)*(1-w)*alive-.4*turn;b.neck.rotation.x+=.05*late-.1*w+.15*h
   b.scarf.rotation.x+=.1*late-.35*move-.3*w+.5*h;b.scarf.rotation.z+=.1*sin(s.sec*1.7)
   for(const k of sides){const e=k==='L'?-1:1,r=e>0;b['arm'+k].rotation.z+=e*(.15*hop*move+.06*late+(r?1.7:.3)*w-(r?.5:0)*h);b['arm'+k].rotation.x+=-(r?.5:.1)*w-(r?1.5:.3)*h;b['fore'+k].rotation.z+=e*(.08*sin(s.sec*2.1-1.8)+(r?.4:0)*w)}
   const t=ease(s.loss);b.hips.scale.set(1+.5*t,b.hips.scale.y*(1-.6*t),1+.5*t);b.neck.rotation.z+=.9*t;b.neck.position.x+=.12*t;b.chest.rotation.x+=.25*t
  }
 },
 scorpion:{
  bones:{hips:['base',[0,.18,-.1],[0,.2,-.3],1.5],chest:['hips',[0,.17,-.08],[0,.18,.1],1.4],neck:['chest',[0,.17,.12],[0,.16,.2],1.1],
   tail0:['hips',[0,.24,-.38],[0,.3,-.45],.6],tail1:['tail0',[0,.35,-.455],[0,.43,-.455],1],tail2:['tail1',[0,.455,-.45],[0,.54,-.41],1],tail3:['tail2',[0,.56,-.39],[0,.62,-.325],1],tail4:['tail3',[0,.64,-.3],[0,.66,-.17],1],glass:['tail4',[.03,.685,-.105],[.03,.38,-.105],1.3],
   'claw*':['chest',[.1,.13,.14],[.28,.16,.14],1],'nip*':['claw*',[.33,.16,.15],[.28,.05,.36],1.3],
   'legA*':['chest',[.13,.15,.02],[.4,.04,.1],1],'legB*':['hips',[.14,.15,-.1],[.44,.03,-.11],1],'legC*':['hips',[.13,.15,-.2],[.4,.04,-.3],1]},
  move(b,s){
   // The hourglass is the sting: it turns over on the way up and comes down full.
   const {w,h,slow,late}=s;scuttle(b,s,['legA','legB','legC'],.32,.36);b.hips.position.y+=.012*slow*s.alive-.03*w;b.hips.rotation.x+=-.08*w+.12*h
   const row=['tail0','tail1','tail2','tail3','tail4'];wave(b,row,i=>.05*sin(s.sec*1.6-i*.6)*s.alive+.03*sin(s.gait-i*.5)*s.move,'z');wave(b,row,i=>-.13*w+(i?.2:.34)*h,'x')
   b.glass.rotation.x+=.08*late+.12*s.move-.6*w-.95*h;b.glass.rotation.z+=.08*slow+PI*ease(w*1.3)*(1-h)
   for(const k of sides){const e=k==='L'?-1:1;b['claw'+k].rotation.y+=-e*(.1*slow+.45*w-.5*h);b['claw'+k].rotation.z+=e*.25*w;b['nip'+k].rotation.y+=e*(.12*late+.25*w-.35*h)}
   const t=ease(s.loss);b.hips.position.y-=.07*t;wave(b,row,i=>.5*t,'z');b.glass.rotation.x+=.5*t;for(const n of ['legA','legB','legC'])for(const k of sides)b[n+k].rotation.z+=(k==='L'?-1:1)*.5*t
  }
 },
 lampfish:{
  bones:{hips:['base',[0,.46,.02],[0,.46,-.08],1.5],chest:['hips',[0,.47,.06],[0,.48,.2],1.5],neck:['chest',[0,.47,.22],[0,.46,.38],1.3],lure:['neck',[0,.61,.29],[0,.605,.36],.5],
   tail0:['hips',[0,.46,-.13],[0,.38,-.26],1.2],tail1:['tail0',[0,.36,-.29],[0,.24,-.4],1.2],tail2:['tail1',[0,.22,-.42],[0,.04,-.53],1.2],'fin*':['chest',[.1,.43,.17],[.2,.25,.11],.9]},
  move(b,s){
   // It goes ahead of somebody who is not there, at walking pace.
   const {w,h,slow,late}=s;float(b,s,.07,.62);b.hips.position.y+=.18*s.alive+.1*w-.12*h
   b.chest.rotation.y+=.07*sin(s.sec*1.3)-.2*s.turn;b.neck.rotation.x+=-.22*w+.35*h;b.neck.rotation.y+=.1*sin(s.sec*1.3-.7)
   const sweep=1+.8*s.move;wave(b,['tail0','tail1','tail2'],i=>.16*sin(s.sec*1.7-i*.9)*sweep*s.alive+.3*s.turn);wave(b,['tail0','tail1','tail2'],i=>.06*sin(s.sec*1.2-i)-.16*w+.2*h,'x')
   b.lure.rotation.x+=.14*late-.5*w+1*h;b.lure.rotation.z+=.12*slow
   for(const k of sides){const e=k==='L'?-1:1;b['fin'+k].rotation.z+=e*(.18*sin(s.sec*2.1+.5)+.7*w-.35*h);b['fin'+k].rotation.x+=.2*sin(s.sec*2.1-.6)}
   b.hips.rotation.z+=1.2*ease(s.loss)
  }
 },
 blindfish:{
  bones:{hips:['base',[0,.22,0],[0,.22,-.08],1.4],chest:['hips',[0,.22,.05],[0,.22,.2],1.4],neck:['chest',[0,.22,.24],[0,.21,.44],1.4],
   tail0:['hips',[0,.22,-.13],[0,.23,-.28],1.2],tail1:['tail0',[0,.23,-.31],[0,.23,-.38],1.1],tail2:['tail1',[0,.23,-.4],[0,.22,-.56],1.5],'fin*':['chest',[.11,.18,.19],[.32,.03,.13],.9]},
  move(b,s){
   // No eyes: it holds still, turns its whole head to a footstep, then goes.
   const {w,h,late}=s;float(b,s,.05,.44);b.hips.position.y+=.42*s.alive+.08*w;b.hips.position.z+=-.14*w+.2*h
   const hark=Math.round(sin(s.sec*.9)*1.4)/1.4;b.neck.rotation.y+=.3*hark*(1-w)*(1-s.move)*s.alive-.3*s.turn;b.neck.rotation.z+=.2*hark*(1-w)*s.alive;b.neck.rotation.x+=-.38*w+.4*h;b.hips.rotation.x+=-.14*w+.1*h
   const beat=s.sec*3+s.gait*1.6,hard=.1+.16*s.move+.2*h;wave(b,['chest','tail0','tail1','tail2'],i=>hard*(i+.6)*.6*sin(beat-i*.9)*s.alive+.5*w*(i%2?-1:1)*.6)
   for(const k of sides){const e=k==='L'?-1:1;b['fin'+k].rotation.z+=e*(.14*late+.5*w-.3*h);b['fin'+k].rotation.y+=e*.2*sin(beat*.5)}
   b.hips.rotation.z+=1.45*ease(s.loss)
  }
 },
 waterjar:{
  bones:{hips:['base',[0,.34,0],[0,.5,0],4],chest:['hips',[0,.56,0],[0,.82,0],3],neck:['chest',[0,.96,-.02],[0,1.05,-.02],1.6],scarf:['chest',[.03,.87,.13],[.05,.66,.27],.5],
   'thigh*':['hips',[.17,.25,-.02],[.17,.2,.03],1],'calf*':['thigh*',[.17,.18,.03],[.17,.06,-.07],1],'foot*':['calf*',[.17,.04,-.06],[.21,.015,.08],1.2]},
  move(b,s){
   // All belly on two short legs: it slops when it stops, and the lid keeps time.
   const {w,h,slow,late,move}=s,g=s.gait*1.5,hop=abs(sin(g));b.hips.position.y+=.05*hop*move-.09*w;b.hips.rotation.z+=.15*sin(g)*move+.02*slow*s.alive;b.hips.rotation.x+=-.2*w+.55*h+.07*move
   b.chest.scale.set(1+.03*late*s.alive+.07*w,1-.05*w,1+.03*late*s.alive+.07*w);b.chest.rotation.y+=-.25*s.turn
   b.neck.position.y+=(.05*Math.max(0,sin(g*2-.8))*move+.02*Math.max(0,sin(s.sec*5))*(sin(s.sec*.7)>.6)*s.alive+.2*h)*1.3;b.neck.rotation.x+=-.3*h;b.neck.rotation.z+=.08*late*move
   b.scarf.rotation.x+=-.3*move+.07*late-.2*w;b.scarf.rotation.z+=.1*slow
   for(const k of sides){const a=g+(k==='L'?PI:0);b['thigh'+k].rotation.x=-.75*sin(a)*move-.35*w+.15*w;b['calf'+k].rotation.x=.7*Math.max(0,cos(a))*move+.35*w;b['foot'+k].rotation.x=-.25*Math.max(0,cos(a))*move-.1*w}
   const t=ease(s.loss);b.hips.rotation.x+=1.35*t;b.hips.position.y-=.02*t;b.hips.position.z+=.1*t;b.neck.position.y+=.35*t;b.neck.rotation.x+=.6*t
  }
 }
}
