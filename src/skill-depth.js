import {caveStrike,dragAnchor} from './cave-contact.js'
import {activeDepth} from './active-depth.js'
// Local skill silhouettes. Map x,z and model height are in the same units.
// Two bounded draws, independent of the number of links, shards and trails.
import * as T from 'three'
import {U} from './core.js'
import {arrowProgress} from './battle-light.js'

import {tau,up,right,sat,ease,add,unit,cross,mix,dir,pos,joint} from './skill-shapes.js'
import {finale} from './finale.js'
import {supportDepth,fourthMoth} from './support-depth.js'

const {sin,cos,PI}=Math
const white=0xfff5cc,gold=0xffb637,bronze=0x8b421b,red=0xff4116,ice=0x9eefff
const palette=new Map()
class Batch{
 constructor(scene,glow){
  const geo=new T.BufferGeometry()
  const attr=n=>new T.BufferAttribute(new Float32Array(n*12288),n).setUsage(T.DynamicDrawUsage)
  this.xyz=attr(3);this.rgb=attr(4)
  geo.setAttribute('position',this.xyz);geo.setAttribute('color',this.rgb)
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:glow,
   depthWrite:!glow,blending:glow?T.AdditiveBlending:T.NormalBlending})
  mat.forceSinglePass=true
  const mesh=this.mesh=new T.Mesh(geo,mat)
  mesh.visible=false;mesh.frustumCulled=false;mesh.scale.setScalar(1/U)
  mesh.renderOrder=glow?3:0;scene.add(mesh)
  this.n=0
 }
 vertex(p,c,a){
  let rgb=palette.get(c)
  if(!rgb)palette.set(c,rgb=new T.Color(c))
  this.xyz.setXYZ(this.n,p[0],p[1],p[2])
  this.rgb.setXYZW(this.n++,rgb.r,rgb.g,rgb.b,a)
 }
 tri(p,q,r,c,d=c,f=c,a=1){
  if(this.n+3>this.xyz.count){this.overflow=true;return}
  this.vertex(p,c,a);this.vertex(q,d,a);this.vertex(r,f,a)
 }
 quad(p,q,r,s,c,d=c,a=1){
  this.tri(p,q,r,c,c,d,a);this.tri(r,s,p,d,d,c,a)
 }
 // Each side has its own bevel, with a darker return towards the root.
 point(p,q,w,c,d=white,n=5,neck=.32){
  const axis=unit(add(q,p,-1)),u=unit(cross(axis,Math.abs(axis[1])>.9?right:up)),v=cross(u,axis)
  const mid=mix(p,q,neck),at=t=>add(add(mid,u,w*cos(t)),v,w*sin(t))
  let last=at(0)
  for(let i=1;i<=n;i++){
   const next=at(i*tau/n),edge=i%2?c:d
   this.tri(last,next,p,edge,c,c);this.tri(last,next,q,edge,i%2?c:d,d)
   last=next
  }
 }
 end(){
  this.mesh.visible=this.n>0
  this.mesh.geometry.setDrawRange(0,this.n)
  if(this.n)for(const a of [this.xyz,this.rgb]){
   a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true
  }
 }
}

function guard({body:b,light:l},e,me,actor){
 const t=e.age,k=(.36+.64*ease(t*4))*sat((e.life-t)*5)
 const f=dir(e.a),base=pos(me,18)
 const hand=joint(actor,'heldR',0,base)
 const o=add(add(mix(base,hand,.36),f,18+sin(t*6)),[0,0,1],9*k)
 // Turn the convex face slightly toward the camera when viewed edge-on.
 const a=Math.atan2(f[0]*.49,Math.abs(f[2])+.67),side=dir(a+PI/2),front=dir(a)
 const at=(x,y,z)=>add(add(add(o,side,x*k),up,y*k),front,z*k*.67)
 const rim=[[0,24],[14,16],[15,6],[11,-8],[0,-23],[-11,-8],[-15,6],[-14,16]]
 const ring=(s,z)=>rim.map(([x,y])=>at(x*s,y*s,z))
 let prev=ring(.96,-3)
 for(const [s,z,c,d] of [[1,0,bronze,gold],[.9,2,white,gold],[.79,1,bronze,0x64321b],[.74,2,gold,white],[.42,5,0x132135,0x296071],[.34,6,white,gold],[0,10,0x047779,0xa4ffee]]){
  const row=ring(s,z)
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   b.quad(prev[i],prev[j],row[j],row[i],i%2?c:d,d)
  }
  prev=row
 }
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const y=9-j*7,x=10-j
   b.point(at(s*x,y,1),at(s*(22-j*3),y+11,0),3*k,bronze,gold)
   b.point(at(s*x,y,3),at(s*x,y,5),1.25*k,gold,white)
  }
  const y=12-30*(t%1)
  l.point(at(0,23,2),at(s*14,13,3),1*k,gold,white)
  l.point(at(s*6,y,6),at(s*6,y+7,7),k,ice)
 }
 l.point(at(0,-10,10),at(0,11,10),2*k,0x044645,0x23e2dd)
}
function wyrm({body:b,light:l},e,me){
 const t=e.age,k=ease(.28+t*4)*sat((1-t)*4),o=pos(me,17)
 const a=e.a-.95+ease(t*3)*.95+.2*sin(t*6)
 // The dragon coils up from behind, turning its head towards the attack.
 const at=u=>add(add(add(o,dir(a-u*4.6),k*(22+5*sin(5*u))),up,k*(12+6*sin(t*8-u*8)-21*u)),[0,0,1],k*21*(1-u)**3)
 let prev,p=at(0)
 for(let i=0;i<=32;i++){
  const u=i/32,q=at(u),w=k*(1-u*.99)
  const across=dir(a-u*4.6)
  const row=Array.from({length:8},(_,j)=>add(add(q,across,w*5*cos(j*PI/4)),up,w*6*sin(j*PI/4)))
  if(i){
   for(let j=0;j<8;j++){
    const h=(j+1)%8
    const c=[0xac2512,0xff6e13,0xb8380c,0x8d1810,0x581420,bronze,gold,0x9f2913][j]
    b.quad(prev[j],prev[h],row[h],row[j],c,j===6?white:c)
   }
   if(i%2){
    b.point(prev[2],add(mix(p,q,2.8),up,12*w),2.4*w,red,gold)
    b.tri(prev[1],prev[7],add(mix(p,q,1.7),across,w*6.4),bronze,red,gold)
   }
   l.quad(prev[7],row[7],add(row[7],up,-5*w),add(prev[7],up,-5*w),0xff4f0d,0x630300,.52)
  }
  prev=row;p=q
 }
 const f=dir(a-.48),side=dir(a-.48+PI/2),nose=at(0)
 const head=(x,y,z)=>add(add(add(nose,side,k*x),up,k*y),f,k*z)
 b.point(head(0,0,-11),head(0,2,18),8*k,0x5a1212,0xd04a13,7,.42)
 b.point(head(0,-3,-2),head(0,-6,18),2.9*k,bronze,gold)
 b.point(head(0,1,6),head(0,2,21),4*k,0x722010,gold,6,.69)
 l.point(head(0,-3,7),head(0,-3,23),2.2*k,red,gold)
 for(const s of [-1,1]){
  b.point(head(s*3,3,1),head(s*8,17,-18),2.4*k,bronze,white)
  b.point(head(s*5,9,-7),head(s*10,10,-21),1.3*k,gold,white)
  for(let i=0;i<4;i++)b.point(head(s*4,4-i*2,1),head(s*(7+i),9-i*5,-17-i*1.6),2.6*k,0x9d190c,gold)
  b.point(head(s*9,6,-6),head(s*5,4,10),2.6*k,bronze,gold)
  b.point(head(s*8,3,1),head(s*6,2,8),1.38*k,0x52ffff,white)
  b.point(head(s*3,0,15),head(s*3,-4,14),1.05*k,white,white)
  let p=head(s*3,0,16)
  for(let i=1;i<=16;i++){
   const q=head(s*(3+i),-i*.48+sin(i*.48+t*7)*3,16-i*i*.17)
   l.quad(p,q,add(q,up,.67*k),add(p,up,.67*k),gold,white)
   p=q
  }
 }
}
function arrow({body:b,light:l},e,actor){
 const heavy=e.key==='H09K',c=heavy?gold:0x43ffcb,d=heavy?bronze:0x08746c
 const start=e.mount??=joint(actor,'heldR',0,pos(e,18)),end=pos(e.to,16)
 const v=add(end,start,-1),len=Math.hypot(...v),f=unit(v),side=unit(cross(f,up)),vertical=cross(side,f)
 const h=arrowProgress(e.age)*len,w=(heavy?1:.5)*sat((.36-e.age)*9)*sat(len/43)
 if(!w)return
 const at=(x,y=0,z=0)=>add(add(add(start,f,Math.max(0,x)),vertical,w*y),side,w*z)
 // A fine ray immediately identifies the complete damage corridor.
 l.quad(at(0,-.5),at(len,-.5),at(len,.5),at(0,.5),c,white,.74)
 b.point(at(h-56*w),at(h-9*w),1.45*w,d,white,5,.76)
 b.point(at(h-18*w),at(h),2*w,d,white)
 for(const s of [-1,1]){
  const tip=at(h),barb=at(h-25*w,s*10),shaft=at(h-16*w)
  for(const j of [-1,1]){
   const ridge=at(h-15*w,s*3,3*j)
   b.tri(tip,barb,ridge,white,c,d)
   b.tri(shaft,ridge,barb,c,d,d)
   b.tri(tip,ridge,shaft,white,c,white)
   l.tri(tip,barb,at(h-19*w,s*9),white,c,c,.88)
  }
  for(let j=0;j<3;j++){
   const x=h-(37+5*j)*w
   b.point(at(x-10*w,s*(7-j)),at(x),2*w,d,c)
  }
  let p,q
  for(let j=0;j<=26;j++){
   const u=j/26,a=u*8+e.age*22,r=s*(heavy?11:6)*sin(PI*u)
   const x=h-u*Math.min(h,130*w),a1=at(x,r*cos(a),r*sin(a)),a2=add(a1,vertical,s*w*(1-u)*3)
   if(j)l.quad(p,a1,a2,q,c,white,(1-u)*.92)
   p=a1;q=a2
  }
 }
 l.point(start,at(h-18*w),w*4,d,c,5,.86)
}

// Alternate the planes of the links, so the chain twists as it tightens.
function chain({body:b,light:l},path,n,w,t){
 let prev=path(0)
 for(let i=0;i<n;i++){
  const next=path((i+1)/n),f=unit(add(next,prev,-1)),s=unit(cross(f,up)),a=(i%2)*1.29+t*4
  const y=add([0,cos(a),0],s,sin(a))
  const ring=(v,k)=>add(mix(prev,next,.5+(.52+k*.12)*cos(v)),y,w*(2.4+k)*sin(v))
  let p=ring(0,0),q=ring(0,1)
  for(let j=1;j<=8;j++){
   const u=ring(j*PI/4,0),v=ring(j*PI/4,1)
   b.quad(p,u,v,q,0x6045bc,j<=4?0xf3ffff:0xba9bff)
   p=u;q=v
  }
  l.point(prev,next,w*2.3,0x4b2277,0x884dea,3)
  prev=next
 }
}
function frost(ctx,e,actor){
 const {body:b,light:l}=ctx,t=e.age,k=t/e.life,o=pos(e),u=ease(k*3.4),fade=sat((1-k)*2.6)
 if(e.type!=='burst'){
  const p=e.mount??=joint(actor,'heldL',.86,pos(e,20)),q=mix(p,pos(e.to,17),e.type==='bolt'?sat(t/.2):1)
  const w=sat((.44-t)*5),n=Math.ceil(Math.hypot(...add(p,q,-1))/9)
  if(!n||!w)return
  if(e.way)chain(ctx,x=>add(mix(p,q,x),up,-sin(x*PI)*6*w),Math.min(n,24),w,t)
  else{
   l.point(p,q,1.6*w,0x287dd2,ice)
   b.point(mix(p,q,.63),q,3*w,0x2168aa,ice)
  }
  return
 }
 if(e.pulse===2){
  for(let i=0;i<6;i++){
   const v=dir(i*tau/6+.4),p=add(o,v,e.r*(1-u*.73))
   l.point(add(p,up,33*fade),p,2.1*fade,0x2974ca,ice)
  }
 }
 if(e.way){
  const r=e.r*(.96-.42*u)
  for(const s of [-1,1]){
   const at=x=>add(add(o,dir(tau*x+t*s*3),r),up,16+s*10*sin(tau*x))
   chain(ctx,at,Math.min(22,Math.ceil(r*.7)),1.32*fade,t)
   const p=at(.09*s)
   b.point(add(p,up,-8*fade),add(p,up,10*fade),4*fade,0x5038af,0xeeffff)
  }
 }else{
  for(let i=0;i<12;i++){
   const a=i*tau/12,f=dir(a),v=dir(a+PI/2)
   const h=(i%2?16:31)*ease(k*5-i%3*.18)*fade
   const root=add(o,f,e.r*u*.68),tip=add(add(root,f,.36*h),up,h)
   b.point(root,tip,h*.16,0x123f93,0xa8ebff,6,.32)
   b.point(add(root,v,4),add(add(root,v,8),up,h*.6),h*.1,0x295692,ice)
   l.point(root,tip,h*.21,0x0b2343,0x2861a7)
   const spark=add(add(root,f,13*k),up,(16+6*(i%4))*sin(k*PI))
   b.point(spark,add(spark,v,5*fade),1.4*fade,ice,white)
  }
 }
}

// Two crossing cuts travel in opposite directions. The heavy blade travels
// in a vertical plane and throws out stone along the actual forward vector.
function cut({body:b,light:l},e,actor){
 const k=e.age/e.life,h=e.way||e.key==='H12R'&&e.heavy,flip=e.flip?-1:1,sweep=ease(k*1.86)
 const base=pos(e),f=dir(e.a),side=dir(e.a+PI/2),fade=sat((1-k)*2)
 const weapon=joint(actor,'heldL',1.21,pos(e,20))
 const end=h?.82+.18*ease(k*5):.45+.55*sweep
 const edge=(u,r)=>{
  if(h){
   const a=u*2.06
   return add(add(base,f,r*(.16+.79*sin(a-.43))),up,2+.81*r*cos(a-.49))
  }
  return add(add(base,dir(e.a+flip*(u*2-1)*e.angle),r),up,19+flip*(u-.5)*24)
 }
 let prev
 for(let j=0;j<=36;j++){
  const v=j/36,u=end*v+k*(h?.92:.5)*(1-v),r=e.r*(.79+.18*sin(u*PI))
  const w=(h?16:9)*sin(PI*v)**.66*fade
  const row=[-1.38,-.75,-.16,0,.12,.48,.54].map(x=>edge(u,r+x*w))
  if(prev){
   l.quad(prev[0],row[0],row[1],prev[1],0x4c0909,red,fade*.44)
   // Dense cutting edge, transparent falloff on the back of a heavy blade.
   if(h)l.quad(prev[1],row[1],row[2],prev[2],0x752416,gold,.61*fade)
   else b.quad(prev[1],row[1],row[2],prev[2],0xa81026,red)
   b.quad(prev[2],row[2],row[3],prev[3],gold,white)
   l.quad(prev[3],row[3],row[4],prev[4],white,red,fade)
   l.quad(prev[5],row[5],row[6],prev[6],red,gold,fade*.78)
  }
  prev=row
 }
 const contact=edge(end,e.r*(.79+.18*sin(end*PI)))
 l.point(weapon,contact,1.5*fade,0x942614,gold)
 if(h)for(let i=0;i<16;i++){
  const u=sat(k*1.5-i%4*.085),z=sin(u*PI)*(10+i%5*4)
  const p=add(add(add(base,f,e.r*(.25+.7*i/16)),side,(i%2?1:-1)*(3+u*22)),up,z)
  const w=sin(u*PI)*(1.6+i%4*.6)
  b.point(add(p,f,-w),add(add(p,f,w),up,w*1.4),w,0x21151e,0x9f4623,4)
  l.point(add(add(p,up,-z*.8),side,cos(i)*4),p,w*.24,0xa62b15,gold,3)
 }
}

// One stamp per target per server tick. A shaft exits on the far side,
// a cleave chips the ground, magic breaks outwards in a ring.
function impact({body:b,light:l},e){
 const k=sat(e.age/.3),a=e.a||0,p=pos(e,15),f=dir(a)
 const id=e.hero,shaft=id===9,blade=id===12||id===1||id===11
 const c=id===8?ice:id===11?0xff7494:id===7?0xca91ff:id===10||id===13?0x49ffdc:shaft?e.way?0x56ffce:gold:red
 const w=(e.heavy?1.24:1)*(1-k),r=ease(k*1.7)
 if(shaft){
  const q=add(p,f,7+35*r)
  l.point(add(p,f,-18+37*k),q,2.4*w,c,white,4,.75)
 }else if(blade){
  const side=dir(a+PI/2),o=pos(e,.5)
  for(const s of [-1,1]){
   let last=o
   for(let i=1;i<=5;i++){
    const q=add(add(o,side,i*s*5*r),f,(i%2?i*4:i)*r)
    l.point(last,q,1.3*w,c,gold,3)
    last=q
   }
  }
 }
 for(let i=0;i<9;i++){
  const v=dir(a+(shaft?.37*sin(i*9):blade?sin(i*9)*1.7:i*tau/9))
  const q=add(add(p,v,(shaft?16+i*4:12+i*2)*r),up,shaft?cos(i)*9*r:k*(9+i%5*10)-38*k*k)
  if(q[1]<0)continue
  const tail=mix(p,q,.48+.52*k)
  if(blade&&e.heavy)b.point(add(q,up,-2*w),q,1.7*w,0x49232a,c,4)
  if(!blade&&!shaft)b.point(tail,q,1.8*w,0x32308d,c)
  l.point(tail,q,(shaft?.88:blade?1.2:1.72)*w,c,white,3)
 }
}

export class SkillDepth{
 constructor(scene){
  this.body=new Batch(scene,false);this.light=new Batch(scene,true)
  this.hits=new Map()
 }
 paint(view,frame,blocked){
  const {me}=frame,fx=view.detail.spells.fx,actor=view.actors.get(me?.id)
  const skip=blocked||!actor?.group.visible||me?.dead||fx.length>25
  const {body,light}=this
  body.n=light.n=0;this.hits.clear()
  for(const e of fx)e.depth=false
  // Reserve room for nearby hostile strikes before decorative local skills.
  if(!blocked&&fx.length<=25){
   if(view.zone?.id===75)for(const u of frame.units){
    const a=view.actors.get(u.id)
    if(a?.role==='ballast')dragAnchor(this,a,u,frame.t)
   }
   for(const e of fx)if(e.mob&&e.age<e.life){
    const n=body.n,m=light.n
    body.overflow=light.overflow=false
    if(!caveStrike(this,e))continue
    if(body.overflow||light.overflow){body.n=n;light.n=m}
    else e.depth=true
   }
  }
  for(const e of fx){
   if(skip||e.source!==me.id||e.mob||e.age>=e.life)continue
   const {key,type}=e
   const heavy=key==='H09K'&&type==='knack'
   if(!heavy&&e.way==null&&!(key==='H13K'&&type==='knack'))continue
   const n=body.n,m=light.n
   body.overflow=light.overflow=false
   if(type==='cast'&&/^H(0[1789]|1[0123])R$/.test(key)){
    if(!finale(this,e,frame,actor,view))continue
   }else if(key==='H01W'&&type==='cast')(e.way?wyrm:guard)(this,e,me,actor)
   else if((heavy||key==='H09Q'&&type==='bolt')&&e.to)arrow(this,e,actor)
   else if(/^H08[QWR]$/.test(key)&&(type==='burst'||(type==='beam'||type==='bolt')&&e.to))frost(this,e,actor)
   else if((key==='H12Q'||key==='H12R')&&type==='slash')cut(this,e,actor)
   else if(type==='hit'&&e.hero&&Number.isFinite(e.a)&&/^H(0[1789]|1[0123])[QWER]$/.test(key)&&e.age<.3){
    // The five arrows share a tick. Two cuts separated by 0.16s each get
    // their own contact, while a later burn (no hero) keeps its ember art.
    if(this.hits.get(e.who)===e.age)continue
    this.hits.set(e.who,e.age);impact(this,e)
   }else if(!supportDepth(this,e,frame,actor)&&!activeDepth(this,e,frame))continue
   // Never replace the original stroke with a partial mesh on overload.
   if(body.overflow||light.overflow){body.n=n;light.n=m}
   else e.depth=true
  }
  if(!skip&&light.n+24<=light.xyz.count)fourthMoth(this,frame)
  body.end();light.end()
 }
}
