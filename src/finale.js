// One short, local R flourish. No extra pass: all solid facets and emission
// share the two skill buffers. The field and its damage stamps own gameplay.
import {U} from './core.js'
import {tau,up,right,sat,ease,add,unit,cross,mix,dir,pos,joint} from './skill-shapes.js'
import {front,rise,stroke,glint,petal,moth,lantern,note,friends,bridge,shell} from './support-depth.js'
const {sin,cos,PI}=Math
const gold=0xffb83b,mint=0x65ffdf,white=0xfff9da,ice=0x8adfff,red=0xfc3b0a
const lift=(o,h)=>add(o,up,h)
const plane=(o,k)=>(x,y,z=0)=>add(add(add(o,right,x*k),rise,y*k),front,z*k)
const line=(l,p,q,w,c)=>stroke(l,u=>mix(p,q,u),1,w,c,white,.78)

// Hinged feather plates fan open behind the shoulders. The offensive
// silhouette has a continuous dark membrane and hooked copper ribs.
function wings({body:b,light:l},o,k,t,fire){
 const spread=ease(t*3.7),at=plane(add(o,front,-13),k)
 for(const side of [-1,1]){
  const p=(x,y,z)=>at(side*x,y*.69,z)
  const c=fire?red:gold,d=fire?0x671218:0x125061
  const root=p(3,0,0),elbow=p(19+14*spread,24+4*sin(6*t),-3)
  let prev
  for(let i=0;i<7;i++){
   const u=i/6,a=.83-u*(.6+spread*.92)
   const start=mix(elbow,root,.71*u)
   const r=k*(44-17*u)*(.55+.45*spread)
   const end=add(add(add(start,right,side*r*cos(a)),rise,r*sin(a)*.78),front,k*(-10+23*u*u))
   const mid=mix(start,end,.37),top=add(mid,rise,5*k),low=add(mid,rise,-6*k)
   if(fire&&prev){
    const scallop=lift(mix(prev,end,.5),9*k)
    b.tri(start,prev,scallop,0x3b1626,d,red)
    b.tri(start,scallop,end,d,red,d)
   }
   b.tri(start,top,end,d,c,white)
   b.tri(start,end,low,d,c,d)
   b.point(start,end,(fire?1:2)*k,d,fire?gold:mint,4)
   line(l,top,end,.61*k,c)
   if(i%2===0)glint(l,end,k*(2.5+sin(13*t+i)),c)
   prev=end
  }
  b.point(root,elbow,5*k,d,gold)
  b.point(elbow,p(38,41,-4),3*k,c,white)
  glint(l,elbow,6*k,c)
 }
}
function sunbow({body:b,light:l},o,k,t,s){
 const at=plane(o,k),c=s?mint:gold,d=s?0x12505d:0x8c3419
 const arc=(u,h=0)=>at(51*sin(u),8+18*cos(u)+3*cos(3*u)+h,-6*cos(u))
 let prior
 for(let j=0;j<=36;j++){
  const u=(j/36-.5)*3.6,w=(1.44+2.85*sin(u*2)**2)*(.26+.74*sin(PI*j/36)**.4)
  const row=[arc(u,-w),add(arc(u),front,w*k),arc(u,w)]
  if(prior){
   b.quad(prior[0],row[0],row[1],prior[1],d,c)
   b.quad(prior[1],row[1],row[2],prior[2],white,d)
   line(l,prior[2],row[2],.46*k,c)
  }
  if(j%6===0){
   b.point(row[1],arc(u,8),2.5*k,d,c)
   glint(l,row[1],2.9*k,c)
  }
  prior=row
 }
 const draw=at(0,1+5*ease(t*2.8),0)
 for(const side of [-1,1])line(l,draw,arc(side*1.8),.48*k,c)
 for(let i=s?-2:0;i<=(s?2:0);i++){
  const a=i*.43*ease(5*t),v=add([sin(a),0,0],rise,cos(a))
  const base=add(draw,right,i*5*k),tip=add(base,v,(s?41:48)*k),neck=add(tip,v,-13*k)
  b.point(base,tip,1.35*k,d,white)
  for(const sign of [-1,1]){
   const barb=add(neck,cross(front,v),sign*6*k)
   b.tri(tip,barb,add(neck,v,5*k),white,c,d)
   line(l,tip,barb,.62*k,c)
  }
  glint(l,tip,4*k,c)
 }
}
function winter({body:b,light:l},o,k,t,s){
 const at=plane(o,k),c=s?0xb18cff:ice
 for(let j=0;j<6;j++){
  const a=j*tau/6+t*(s?-1.08:.54)
  const p=(x,y)=>at(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),-10+5*sin(2*a))
  const root=p(13,0),tip=p(s?34:41,0)
  b.point(root,tip,(s?6:3)*k,s?0x48178c:0x2350c4,ice,6,.54)
  for(const d of [-1,1]){
   const fork=p(s?21:32,d*(s?12:8))
   b.point(p(s?29:23,0),fork,1.9*k,c,white)
   if(s)line(l,fork,p(15,0),.58*k,c)
  }
  glint(l,tip,3*k,c)
 }
}
function city({body:b,light:l},o,k,t,s){
 const r=(s?4:3.5)*U
 for(let i=0;i<14;i++){
  const a=i*tau/14+.13,v=dir(a),h=(15+6*(1-v[2])+5*(i%2))*k
  const p=add(o,v,r*.92)
  if(!s)petal(b,p,a,h,k*13,.28+.42*ease(t*2))
  else{
   const tip=lift(add(p,v,9*k),h)
   b.point(p,tip,k*6,0x630c32,0xff6971,5,.19)
   b.point(mix(p,tip,.31),lift(add(p,dir(a+1.32),12*k),h*.67),3*k,0xbb1840,gold)
   glint(l,tip,k*3,0xff873e)
  }
  stroke(l,u=>lift(add(o,dir(a+u*tau/14),r*.92),k*(5+8*sin(PI*u))),5,k*.54,0xff6982,gold,.76)
 }
}
function moon(ctx,o,k,t,s){
 const {body:b,light:l}=ctx,at=plane(o,k)
 const c=s?gold:mint
 let prev
 for(let i=0;i<=36;i++){
  const a=i/36*4.45-2.75,w=11*sin(i*PI/36)
  const edge=r=>at(-r*cos(a),r*sin(a),-7)
  const row=[edge(38),add(edge(38-w*.45),front,3*k),edge(38-w)]
  if(prev){
   b.quad(prev[0],row[0],row[1],prev[1],white,c)
   b.quad(prev[1],row[1],row[2],prev[2],c,s?0xb83b16:0x295cb9)
   line(l,prev[0],row[0],.72*k,c)
  }
  prev=row
 }
 const center=at(3,3*sin(t*6),0)
 if(s)lantern(ctx,center,1.42*k,t)
 else moth(ctx,center,1.75*k,t*.53,1.2)
 for(let i=0;i<6;i++){
  const a=i*tau/6+t*2
  glint(l,at(43*cos(a),44*sin(a),4),k*(2+sin(a)*1.2),c)
 }
}
function concert(ctx,o,k,t,s){
 const {body:b,light:l}=ctx,c=s?0xc988ff:mint
 for(let j=-6;j<=6;j++){
  const u=j/6,a=u*1.33,base=add(o,dir(PI+a),42)
  const h=k*(19+17*Math.abs(u)+11*sin(6*t+u*5)**2)
  const tip=lift(base,h)
  b.point(base,tip,k*(s?2.9:1.6),s?0x522798:0x116571,c,6,.78)
  line(l,tip,lift(tip,k*(6+6*sin(t*11+j))),.8*k,c)
  if(j%3===0)note(ctx,lift(tip,4*k),.69*k,.36*sin(j+t*3),gold)
 }
 for(let j=0;j<3;j++)stroke(l,u=>lift(add(o,dir(PI+u*2.72-1.36),43),k*(12+4*j+6*sin(u*7+t*5))),28,.51*k,c,white,.68)
}

// Loft a tapered whale along a moving arc. The back, belly and flukes
// share tangent frames so the tail follows the head through the dive.
function tide(ctx,o,k,t,s){
 const {body:b,light:l}=ctx
 const c=s?0x2865da:0x18c8c6,d=s?0x152361:0x075279
 const swim=u=>{
  const a=t*2.74-1.12-u*(s?1.43:1.21)
  return add(add(lift(o,10+k*(s?64:53)*cos(a)),right,69*sin(a)),front,-13+6*sin(a))
 }
 const at=(u,x=0,y=0)=>{
  const v=unit(cross(front,add(swim(u-.01),swim(u+.01),-1)))
  return add(add(swim(u),v,y*k),front,x*k)
 }
 // Colour across adjacent ribs. Keep identical colours on shared vertices.
 const skin=[d,c,ice,white,ice,c,d,d,ice,white,0xbcefff,0x438eca]
 let prev
 for(let j=0;j<=22;j++){
  const u=j/22,r=1+16*Math.sqrt(1-(u*2-1)**2)*(1-u)**1.34
  const row=Array.from({length:12},(_,i)=>at(u,r*cos(tau*i/12),r*sin(tau*i/12)))
  if(prev)for(let i=0;i<12;i++){
   const n=(i+1)%12
   b.quad(prev[i],row[i],row[n],prev[n],skin[i],skin[n])
  }
  prev=row
 }
 for(const sign of [-1,1]){
  const fin=at(.71,sign*17,-14)
  b.tri(at(.32,sign*8),fin,at(.5,sign*7),c,ice,d)
  const end=at(1.19,sign*12,sign*13)
  b.tri(at(.91),end,at(1.13),d,ice,c)
  line(l,at(.91),end,.76*k,mint)
 }
 b.tri(at(.38,0,8),at(.64,0,15),at(.57,0,5),c,ice,d)
 for(let j=0;j<9;j++){
  const u=.23+.046*j
  glint(l,at(u,11-6*u,3+sin(j*2.27)*2),k*(j%3===0?1.65:.78),mint)
 }
 const eye=at(.18,11,.3)
 b.point(eye,add(eye,front,2*k),2.2*k,d,white)
 glint(l,add(eye,front,2*k),2.3*k,gold)
 for(let j=0;j<3;j++)stroke(l,u=>at(.06+u*.44,10-u*2,-2-j*1.5),14,.41*k,mint,white,.82)
 for(let j=0;j<12;j++){
  const a=j*2.4,f=(j*.71+t*1.18)%1
  glint(l,lift(add(o,dir(a),44+12*f),38*f),2.6*k*(1-f),ice)
 }
}
function blades({body:b,light:l},e,actor,o,k){
 const f=dir(e.a),side=dir(e.a+PI/2)
 const h=e.way,t=e.age,origin=joint(actor,'heldL',.7,lift(o,22))
 if(h){
  // Close a pair of incandescent blades down onto the raising wrist.
  const u=sat(t/.5)
  for(const sign of [-1,1]){
   const start=add(add(origin,f,-13*k),side,sign*18*k*(1-u))
   const tip=add(lift(start,41*k),side,sign*(1-u)*29*k)
   b.point(start,tip,4*k,0x8f180c,gold,4,.61)
   line(l,origin,tip,1.1*k,red)
  }
 }else{
  for(let i=e.beats||0;i<6;i++){
   const a=e.a+PI+(i-2.5)*.52
   const p=lift(add(o,dir(a),33*k),24+7*cos(i))
   const q=add(lift(p,10*k),f,23*k)
   b.point(p,q,2.7*k,0x751715,gold,4,.37)
   line(l,p,q,.52*k,red)
  }
 }
}
export function finale(ctx,e,frame,actor,view){
 const {me}=frame,t=e.age,s=e.way,id=+e.key.slice(1,3)
 if(e.skipArt||e.spent||e.stale||!e.to||id!==me.model||me.stun||me.pose==='dodge'||frame.hush||frame.duel||frame.pk?.on||frame.trial||
    id===8&&!me.hold||id===12&&(s?e.beats:e.beats>=6))return false
 const end=id===12?(s?.55:.76):1.2
 if(t>=end)return false
 const k=(.18+.82*ease(t*3.75))*sat((end-t)/(id===12?.09:.32))
 const o=pos(me)
 // In landscape, reserve the top of the screen for the HUD. Scale only
 // airborne decorations, never the actual ground radius or aim location.
 const fit=(p,h,r)=>{
  if(!view?.screen)return k
  const top=(view.screen(p.x,p.y)[1]-view.H*.07)/view.scale
  return Math.min(k,Math.max(.22,(top-h*rise[1])/r))
 }
 switch(id){
  case 1:wings(ctx,lift(o,24),fit(me,24,50),t,s);break
  case 9:sunbow(ctx,lift(o,31),fit(me,31,58),t,s);break
  case 8:winter(ctx,lift(o,41),fit(me,41,44),t,s);break
  case 12:blades(ctx,e,actor,o,k);break
  case 11:city(ctx,s?o:pos(e),k,t,s);break
  case 13:moon(ctx,pos(e.to,38),fit(e.to,38,46),t,s);break
  case 7:concert(ctx,o,k,t,s);break
  case 10:tide(ctx,pos(e),k,t,s);break
  default:return false
 }
 if((id===7||id===10)&&!s)friends(e,frame,q=>{
  bridge(ctx.light,lift(o,19),lift(q,18),t,mint,18,k)
  if(id===10){
   if(e.links.length<=3)shell(ctx,lift(q,31),t,.68*k)
   else glint(ctx.light,lift(q,34),6*k,mint)
  }
 })
 return true
}
