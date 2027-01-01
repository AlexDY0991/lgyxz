// Shared stage for four support heroes. Every path is a presentation of
// a received stamp. Only a continuing aid effect follows a moving friend.
import {S} from './core.js'
import {tau,up,right,sat,ease,add,unit,cross,mix,dir,pos,joint} from './skill-shapes.js'
const {sin,cos,PI}=Math
const front=[0,S,Math.sqrt(1-S*S)],rise=[0,front[2],-S]
const white=0xfff6d1,gold=0xffb343,bronze=0x9a4819,mint=0x71ffda,violet=0xb482ff
const rose=0xff8a97,red=0xcd1544,peach=0xffdbad
const lift=(p,h)=>add(p,up,h)
const local=(p,u,v)=>(x,y,z=0)=>add(add(add(p,u,x),v,y),front,z)
function stroke(batch,path,n,width,c,d=c,alpha=1){
 let p=path(0),last
 for(let j=1;j<=n;j++){
  const q=path(j/n),side=unit(cross(add(q,p,-1),front))
  const a=add(q,side,width),b=add(q,side,-width)
  if(!last)last=[add(p,side,width),add(p,side,-width)]
  batch.quad(last[0],a,b,last[1],c,d,alpha)
  last=[a,b];p=q
 }
}
function glint(l,p,r,c){
 for(const v of [rise,right]){
  const side=cross(front,v)
  l.quad(add(p,v,r),add(p,side,r*.19),add(p,v,-r),add(p,side,-r*.19),c,white)
 }
}
function friends(e,frame,visit){
 for(const id of e.links||[e.ally]){
  if(id==null||id===frame.me.id)continue
  const ally=frame.units.find(u=>u.id===id)
  if(ally&&!ally.dead)visit(pos(ally))
 }
}
function bridge(l,p,q,t,c,h,z=1){
 const path=u=>lift(mix(p,q,u),sin(PI*u)*h)
 stroke(l,path,16,.56*z,c,white,.68*z)
 for(let i=0;i<3;i++)glint(l,path((t*1.65+i/3)%1),2.3*z,c)
}

// A petal has a central fold, two curved faces and a pale rolled lip.
function petal(b,p,a,h,w,lean){
 const f=dir(a),s=dir(a+PI/2)
 const tones=[0x8c143d,0xb21c4a,0xdd305c,0xe74969,0xf3677d,0xff8d96,0xffaeaa,0xffc0ad,0xffdfbf]
 let prev
 for(let i=0;i<=8;i++){
  const u=i/8,span=w*(.03+sin(u*PI)**.56*(.48+.81*u))
  const o=lift(add(p,f,h*(lean*u-.6*u*u)),h*u)
  const side=d=>lift(add(add(o,s,d*span),f,-span*.28*d*d),-span*.14*d*d)
  const row=[side(-1),side(-.92),o,side(.92),side(1)]
  if(i){
   for(let j=0;j<4;j++){
    const bright=j===0||j===3?3:j===2?1:0
    b.quad(prev[j],prev[j+1],row[j+1],row[j],tones[Math.min(8,i+bright-1)],tones[Math.min(8,i+bright)])
   }
  }
  prev=row
 }
}
function garden({body:b,light:l},e,o,growth,spin){
 const k=e.age/e.life,t=e.age,thorn=e.way
 const scale=growth*sat((1-k)*4),n=spin?14:thorn?9:7
 const r=(spin?e.r*ease(k*3)*.87:thorn?25:19)*scale
 const a0=spin?k*3.6:.22*sin(t*4)
 if(thorn){
  const stem=u=>lift(add(o,dir(u*tau+a0),r),scale*(7+3*sin(5*u*tau+t*4)))
  stroke(b,stem,54,1.55*scale,0x391831,0x9e3656)
  stroke(l,u=>lift(stem(u),1.25*scale),54,.41*scale,red,gold)
  for(let i=0;i<n;i++){
   const u=i/n,a=u*tau+a0,base=stem(u)
   const f=dir(a),v=dir(a+1.57),h=scale*(spin?17:25+6*sin(t*5+i*4))
   const mid=lift(add(add(base,f,h*.25),v,h*.24),h*.46)
   const tip=lift(add(base,f,h*.68),h)
   const curve=u=>mix(mix(base,mid,u),mix(mid,tip,u),u)
   band(b,curve,10,x=>h*.164*(1-x)**.79,0x461025,0xf53541)
   for(const d of [-1,1]){
    const x=d<0?.29:.49,p=curve(x)
    b.point(p,lift(add(p,v,h*.34*d),h*.3),h*.087,0x951633,0xff9346)
   }
   stroke(l,x=>curve(.47+.53*x),6,.4*scale,red,gold)
   if(i%2)glint(l,tip,scale*(2+sin(t*9+i)),gold)
  }
 }else{
  for(let i=0;i<n;i++){
   const a=a0+tau*i/n,base=add(o,dir(a),r*.84)
   const h=(spin?14:cos(a)>.48?13+5*sin(4*a):30+5*cos(4*a))*scale
   petal(b,base,a,h,(spin?5:9.6)*scale,spin?1.16:1.13-.57*ease(t*1.8)+.11*sin(i*3+t*4))
   if(!spin)petal(b,add(o,dir(a+.45),r*.96),a+.45,13*scale,7.6*scale,1.62)
   const bud=lift(add(o,dir(a+t),r*1.32),(12+7*sin(i*4+t*4))*scale)
   glint(l,bud,scale*(1.7+sin(t*8+i)),peach)
  }
  stroke(l,u=>lift(add(o,dir(u*tau),r*.8),2),42,scale*.83,rose,peach,.64)
 }
}

// Each moth takes one stamped route. The front and hind wings share a
// hinge, while the hind wing has a long swallowtail and a gold eyespot.
function moth({body:b,light:l},o,size,t,tilt){
 const axis=add([cos(tilt),0,0],rise,sin(tilt)),side=cross(front,axis)
 const flap=.43+.67*sin(t*22)
 for(const s of [-1,1]){
  const wing=add([side[0]*s*cos(flap),side[1]*s*cos(flap),side[2]*s*cos(flap)],front,sin(flap))
  const at=(x,y,z=0)=>add(add(add(o,axis,x*size),wing,y*size),front,z*size)
  const outline=[[2,0],[8,4],[10,10],[9,15],[4,13],[0,9],[-1,5],[-3,10],[-7,10],[-14,13],[-8,5],[-4,1]]
  const colors=[0x85ffed,0x50e4da,0x73ffd4,0xc6fff1,0x45dac0,0x3165cc,0xabccff,0xa882ff,0x9acfff,0x565ac1,0x513691,0x473977]
  const edge=outline.map(([x,y])=>at(x,y,-.012*y*y))
  for(let i=1;i<edge.length;i++){
   const upper=i<=6,base=upper?0x103577:0x2b1558
   const p=edge[i-1],q=edge[i],center=at(upper?1:-3,1)
   b.tri(center,p,q,base,colors[i-1],colors[i])
   stroke(l,u=>mix(p,q,u),1,.35*size,mint,white,.75)
  }
  const eye=at(-4.8,6,.54)
  b.point(eye,add(eye,front,2*size),2.15*size,0x151031,0x31134f)
  glint(l,add(eye,front,2.15*size),1.72*size,gold)
  stroke(l,u=>at(4+5*u,2*u*u),4,.3*size,mint)
 }
 b.point(add(o,axis,-5*size),add(o,axis,6*size),1.22*size,0x29153b,white)
}
function lantern({body:b,light:l},o,size,t){
 const at=(a,h,r)=>lift(add(o,dir(a+.25*sin(t*5)),size*r),size*h)
 for(let i=0;i<10;i++){
  const a=i*tau/10,next=a+tau/10
  for(const d of [-1,1]){
   const q=at(a,0,8),p=at(a,d*8,5.1)
   b.quad(q,at(next,0,8),at(next,d*8,5.1),p,i%2?0xff9243:0xffcc64,0xc43716)
   b.quad(p,at(next,d*8,5.1),at(next,d*10,5.5),at(a,d*10,5.5),bronze,gold)
   b.tri(at(a,d*10,5.5),at(next,d*10,5.5),at(0,d*11,0),bronze,gold,0x842416)
   stroke(l,u=>mix(p,q,u),1,.28*size,gold)
  }
 }
 stroke(b,u=>add(lift(o,(10+6*sin(PI*u))*size),right,4*size*cos(PI*u)),10,.52*size,bronze,gold)
 const knot=lift(o,-13*size)
 b.point(lift(o,-10*size),knot,1.82*size,bronze,gold)
 for(let i=-1;i<=1;i++){
  const tail=add(lift(knot,-9*size),right,(4*sin(t*9)+i*2)*size)
  b.point(knot,tail,1.04*size,red,0xf25521,4,.84)
 }
 glint(l,add(o,front,9*size),6.4*size,white)
 l.point(lift(o,-13*size),lift(o,13*size),11*size,0x702208,0x913610,6,.5)
}
function flight(ctx,e,actor){
 const t=e.age,i=e.i||0,f=i%2?1:-1,returning=e.key==='H13P'
 const lamp=returning||e.key==='H13Q'&&e.way
 const p=e.mount??=returning?pos(e,17):joint(actor,'heldL',.53,pos(e,19)),q=pos(e.to,17)
 const d=e.duration||.2,u=sat(t/d)
 const w=unit(cross(up,add(q,p,-1)))
 const path=x=>{
  const h=sin(PI*x)
  const drift=lamp?0:f*(17+5*i+sin(PI*2*x+i)*5)
  return lift(add(mix(p,q,x),w,drift*h),h*(lamp?26:19+4*(i%3)))
 }
 const o=path(u),z=(.22+.78*ease(t*9))*sat(1-(t-d)/.13)
 if(!z)return
 if(lamp){
  bridge(ctx.light,p,q,t,gold,26,z)
  lantern(ctx,o,z,t)
 }else{
  stroke(ctx.light,x=>path(Math.max(0,u-.26*x)),10,.43*z,0x4c7bee,mint,.48)
  moth(ctx,o,z*(.63+.14*sin(PI*u)),t+i,Math.atan2(p[2]-q[2],q[0]-p[0])+f*.43*cos(PI*u)+.16*sin(t*8+i))
 }
}
function moonGuard(ctx,p,z,t,way){
 if(way)lantern(ctx,lift(p,43+3*sin(t*5)),z,t)
 else for(let i=0;i<3;i++){
  const a=i*tau/3+t*4
  moth(ctx,lift(add(p,dir(a),23*z),19+6*sin(a*2)),.76*z,t+i,a)
 }
}

// A polished, tapered band with a raised central ridge.
function band(b,path,n,width,c,d){
 let prev
 for(let i=0;i<=n;i++){
  const t=i/n,o=path(t),w=width(t)
  const side=unit(cross(add(path(t+.001),o,-1),front))
  const row=[add(o,side,w),add(o,front,w*.82),add(o,side,-w)]
  if(i){
   b.quad(prev[0],row[0],row[1],prev[1],c,d)
   b.quad(prev[2],row[2],row[1],prev[1],d,white)
  }
  prev=row
 }
}
function lyre({body:b,light:l},o,t,z){
 const a=sin(t*5)*.46,side=add([cos(a),0,0],front,sin(a))
 const frame=local(o,side,rise),at=(x,y,h=0)=>frame(x*z,y*z,h*z)
 for(const s of [-1,1]){
  band(b,u=>at(s*(17*sin(u*2.48)+1.5*sin(6*u)),14-30*cos(u*PI/2)-2,2*sin(u*PI)),23,u=>z*(2.8-.98*u),bronze,gold)
  band(b,u=>at(s*(10+7*u+1.5*sin(PI*u)),12+8*u,0),8,u=>z*3*sin(PI*u),bronze,gold)
  for(let i=0;i<3;i++){
   const p=at(s*(11+i),11-i*4,0),q=at(s*(24-i*2),18-i*4,0)
   b.point(p,q,z*1.68,0xa16433,white)
  }
 }
 band(b,u=>at((u-.5)*28,11),1,()=>z*1.15,bronze,gold)
 for(let i=-3;i<=3;i++){
  const x=i*3.3,rush=sin(17*t-1.4*i)
  const path=u=>at(x+sin(PI*u)*rush*1.2,10-u*(24-3*(i/3)**2),1.2)
  // Let the light follow the plucked string, keeping air between adjacent strings.
  stroke(l,path,10,z*1.22,0x714ab4,0x8b49f9,.13+.08*rush)
  stroke(l,path,10,z*(.34+.17*rush),0x7944ff,0xffcbee,.82)
  if(rush>.37)glint(l,path((t*2.6+i*.2+1)%1),z*3.6,white)
  b.point(at(x,10),at(x,13.6),z*1.18,bronze,gold)
 }
 b.point(at(0,-22,4),at(0,-8,4),z*4,0x3c195f,violet,6,.51)
 glint(l,at(0,-15,8),4.6*z,white)
}
function note({body:b,light:l},p,z,a,c){
 const x=add([cos(a),0,0],rise,sin(a)),y=cross(front,x)
 const f=local(p,x,y),at=(i,j,k=0)=>f(i*z,j*z,k*z)
 b.point(at(-5,-1),at(4,1),z*3.45,bronze,c,8,.53)
 band(b,u=>at(3,14*u),1,()=>.75*z,bronze,c)
 band(b,u=>at(3+6*u,14-7*u*u),6,u=>z*(1-u)*2.55,bronze,c)
 glint(l,at(-1,1,3),z*2.5,c)
}
function phrase(ctx,p,q,t,z,links){
 const path=x=>lift(mix(p,q,x),sin(PI*x)*(links?36:19)+4*sin(t*6-7*x))
 for(let i=0;i<4;i++){
  stroke(ctx.light,u=>lift(path(u),i*4*z),17,.4*z,0x1ca6ad,mint,.61)
 }
 for(let j=0;j<3;j++){
  const u=(.17+j/3+t*1.27)%1
  note(ctx,lift(path(u),z*5),z*(.48+.43*sin(u*PI)),.36*cos(PI*u),j%2?mint:gold)
 }
}
function music(ctx,e,frame,z){
 const t=e.age,s=e.way
 if(e.type==='cast'){
  const o=pos(frame.me)
  if(s)lyre(ctx,lift(o,65+4*sin(t*6)),t,z)
  else{
   // With three or more recipients, leave one pulse at each player's
   // shoulder. Multiple full staves crossing the party hide the ground.
   const compact=(e.links?.filter(id=>id!==frame.me.id).length||0)>=3
   friends(e,frame,q=>{
    if(!compact)return phrase(ctx,lift(o,13),lift(q,13),t,z,true)
    const path=u=>lift(mix(o,q,u),16+10*sin(PI*u))
    stroke(ctx.light,path,10,.51*z,0x17978d,mint,.53)
    glint(ctx.light,path((t*1.6)%1),z*2.25,mint)
    note(ctx,lift(q,33+2*sin(7*t)),.72*z,-.22,mint)
   })
   const path=u=>lift(add(o,dir(u*tau+t*2.7),z*25),24+10*sin(u*tau+t*4))
   stroke(ctx.light,path,40,.48*z,0x1ca6ad,mint,.62)
   for(let i=0;i<3;i++)note(ctx,path(i/3),z,.35*sin(t*3+i),i?mint:gold)
  }
 }else{
  const p=pos(e,15),q=pos(e.to,15)
  if(!s)phrase(ctx,p,q,t,z,false)
  else{
   const r=ease(t/.15)*23
   if(Math.hypot(...add(p,q,-1))>15)stroke(ctx.light,u=>mix(p,q,u),1,.92*z,violet,white)
   for(let i=0;i<8;i++){
    const a=t*4+i*tau/8,base=add(q,dir(a),r)
    ctx.body.point(lift(base,-11),lift(base,18*z),1.9*z,0x6d33ac,violet)
   }
   note(ctx,lift(q,15+20*t),z*1.28,-.46,gold)
  }
 }
}

// A scalloped valve opens behind an iridescent pearl. The spiral of
// bubbles and the pearl are anchored at the cast point of a healing spring.
function shell({body:b,light:l},o,t,z){
 const a=sin(t*5)*.26,at=local(o,add([cos(a),0,0],front,sin(a)),rise)
 for(let i=-4;i<=4;i++){
  const u=i*.305,h=z*(25-Math.abs(i)*1.65)
  const path=v=>at(h*v*sin(u),h*v*cos(u),4*z*(1-v*v))
  band(b,path,7,v=>z*5.35*sin(PI*v)**.42*v**.44,0xb54163,0xffb49a)
  stroke(l,x=>add(path(x),front,z*.56),6,z*.39,peach,white)
 }
 const p=at(0,z*(8+2*sin(t*6)),z*10)
 // Curved latitude strips give the pearl a round, pale edge.
 let prev
 for(let i=0;i<=7;i++){
  const u=PI*i/7,row=[]
  for(let j=0;j<=12;j++){
   const v=tau*j/12
   row.push(lift(add(p,dir(v),7*z*sin(u)),7*z*cos(u)))
   if(i&&j)b.quad(prev[j-1],prev[j],row[j],row[j-1],i<3?0xdafff9:mint,i<4?mint:0x278893)
  }
  prev=row
 }
 glint(l,add(add(add(p,front,z*7),rise,z*2),right,-2*z),z*3.2,white)
 for(let i=0;i<9;i++){
  const u=(t*1.4+i*.38)%1,v=i*2.4+t
  const q=lift(add(o,dir(v),z*(19+7*sin(u*5))),u*32)
  b.point(q,lift(q,4*z),z*1.4,0x26c5ad,white)
 }
}
function breaker({body:b,light:l},p,f,z,t){
 const side=cross(up,f)
 // The lip turns forward, then down. The two ends break earlier.
 const profile=[[-41,0],[-23,5],[-13,17],[-7,32],[2,40],[14,42],[25,36],[29,25],[22,20]]
 const colors=[0x103b74,0x1254a1,0x0978b0,0x10acbd,0x69e5e1,0xb3fcf5,0xf3ffff,0x92e9f2,0x44a6cf]
 const at=(u,i)=>{
  const [x,h]=profile[i],s=z*(1-.78*u*u+.05*sin(13*u+t*13))
  return lift(add(add(p,f,s*x-4*u*u*z),side,u*z*19),h*s)
 }
 let prev
 for(let j=0;j<=24;j++){
  const u=j/12-1,row=profile.map((_,i)=>at(u,i))
  if(j){
   for(let i=1;i<row.length;i++){
    b.quad(prev[i-1],row[i-1],row[i],prev[i],colors[i-1],colors[i])
   }
   if(j%3===0)for(let i=1;i<6;i++){
    const q=add(row[i],f,-.42),p=add(row[i-1],f,-.42)
    l.quad(p,q,add(q,side,z*.54),add(p,side,z*.54),0x2785bc,mint,.72)
   }
  }
  if(j%3===0){
   const curl=x=>lift(add(row[2],f,z*(28*x-13)),z*(11*sin(PI*x)-10*x))
   stroke(l,curl,7,.39*z,0x2380ba,mint,.56)
  }
  const d=(t*2.6+j*.31)%1,h=sin(d*PI)
  const foam=lift(add(row[5],f,z*(20*d-6)),z*h*(6+3*(j%4)))
  b.point(foam,add(foam,f,z*3),z*(.55+.76*h),0x85dfff,0xf1ffff)
  b.point(lift(row[6],z*sin(j*5+t*11)),row[5],z*(1.7+sin(j)*.87),0x7ae3f9,0xf5ffff)
  if(j%2===0){
   const splash=lift(add(row[0],side,sin(j*2)*z*8),z*(1+2*h))
   l.point(splash,add(splash,f,z*(12+4*sin(j))),1.2*z,0x38a1ea,mint)
  }
  if(j%4===0)glint(l,lift(foam,3),z*2.9,white)
  prev=row
 }
}
function ocean(ctx,e,z){
 const t=e.age,k=t/e.life,to=pos(e.to),start=pos(e)
 if(e.type==='wave'){
  const f=unit(add(to,start,-1)),u=ease(k*1.45),o=mix(start,to,u)
  if(e.returning){
   // Two smaller streams fold back along the actual reverse sweep.
   for(const s of [-1,1]){
    const path=v=>lift(add(mix(start,o,v),cross(f,up),s*z*(6+14*sin(PI*v))),4+14*z*sin(PI*v))
    stroke(ctx.light,path,18,.91*z,e.way?0x409aff:mint,white,.8)
    glint(ctx.light,path(.84),4*z,gold)
   }
  }
  if(e.way)breaker(ctx,o,f,z,t)
  else shell(ctx,lift(o,2),t,z)
  for(let i=-1;i<=1;i++){
   const path=v=>lift(add(mix(start,o,v),cross(f,up),z*(8*i+4*sin(v*9-t*12))),2+3*sin(PI*v))
   stroke(ctx.light,path,22,(i?.35:.54)*z,e.way?0x4d9eff:mint,white,.44)
  }
 }else{
  const beat=(t+.85)%1
  const size=z*(.66+.34*sin(PI*beat))
  if(e.way)for(const s of [-1,1])breaker(ctx,add(to,right,s*26),[-s,0,0],size*.86,t)
  else shell(ctx,to,t,size*1.22)
 }
}

export function supportDepth(ctx,e,frame,actor){
 const {key,type,age:t,life}=e
 const z=(.29+.71*ease(t*4))*sat((life-t)/Math.min(.31,.44*life))
 if(type==='cast'&&(key==='H11W'||key==='H13E')){
  const o=pos(frame.me),flower=key==='H11W'
  const guard=p=>flower?garden(ctx,e,p,z,false):moonGuard(ctx,p,z,t,e.way)
  guard(o)
  if(!flower||!e.way)friends(e,frame,q=>{
   guard(q)
   bridge(ctx.light,lift(o,16),lift(q,16),t,flower?rose:e.way?gold:mint,24*z,z)
  })
 }else if(key==='H11E'&&type==='burst')garden(ctx,e,pos(e),1,true)
 else if(e.to&&(key==='H13K'&&type==='knack'||type==='bolt'&&
  (key==='H13Q'||key==='H13P'&&e.way===1&&e.duration===.3)))flight(ctx,e,actor)
 else if(key==='H07W'&&type==='cast'||key==='H07Q'&&type==='bolt'&&e.to)music(ctx,e,frame,z)
 else if(e.to&&(key==='H10Q'&&type==='wave'||key==='H10E'&&type==='cast'))ocean(ctx,e,z)
 else return false
 return true
}
export {front,rise,stroke,glint,petal,moth,lantern,note,friends,bridge,shell}

// Companion count comes from live units, not the six spell projectiles.
// Highlight the extra pet with a pair of golden motes, never draw a fake pet.
export function fourthMoth(ctx,frame){
 const p=frame.me
 if(p?.model!==13||!frame.units)return
 let count=0,last
 for(const q of frame.units)if(q.pet&&q.model==='moon'&&q.owner===p.id&&!q.dead&&!q.gone){
  count++
  if(!last||q.id>last.id)last=q
 }
 if(count!==4)return
 const t=frame.t||0
 for(const s of [-1,1]){
  const o=lift(add(pos(last),dir(t*3),s*8),12+s*2*sin(t*6))
  glint(ctx.light,o,2.4,gold)
 }
}
