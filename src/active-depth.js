import {U} from './core.js'
// Secondary skills share the same two meshes as the ultimates. Take ranges
// from attacks, direction from the actual dash, protection from live units.
import {tau,up,right,sat,ease,add,unit,cross,mix,dir,pos} from './skill-shapes.js'
import {front,rise,stroke,glint,petal,moth,lantern,note,bridge,shell} from './support-depth.js'
import {secondRush} from './fork-cues.js'
const {sin,cos,PI}=Math
const white=0xfff8dc,gold=0xffc453,fire=0xff561c,mint=0x61ffdb,ice=0xa2eeff,violet=0xbf89ff
const lift=(p,h)=>add(p,up,h)

// Curved rim with a bright cutting edge and a translucent trailing face.
function rim(ctx,path,n,w,c,d,z){
 let a,b
 for(let i=0;i<=n;i++){
  const u=i/n,p=path(u,0),q=path(u,w*z*sin(PI*u)**.58)
  if(i){
   const m=mix(a,b,.18),r=mix(p,q,.18)
   ctx.body.quad(a,p,r,m,white,c)
   ctx.light.quad(m,r,q,b,c,d,.71*z)
  }
  a=p;b=q
 }
}

function fan(ctx,e,k,z){
 const {body:b,light:l}=ctx,music=e.key==='H07E',s=e.way,t=e.age
 const o=pos(e),r=e.r*(.38+.62*ease(k*2.65)),c=music?s?violet:mint:s?fire:gold
 const at=(u,d=0,h=0)=>lift(add(o,dir(e.a+e.angle*(u*2-1)),r-d),h)
 if(music){
  // A chord opens into a staff, a solo breaks the staff at the rest.
  for(let i=-2;i<=2;i++){
   const path=u=>at(u,Math.abs(i)*2+4*sin(PI*u),15+i*4*z+(s?sin(3*tau*u+15*t)*9:sin(PI*u)*6)*z)
   stroke(l,path,32,i?.53*z:1.1*z,c,white,.85*z)
   if(!s||!i)note(ctx,path(.5+.18*i),z*(s?1.55:.69),i*.24,c)
  }
  if(s)for(const d of [-1,1]){
   const p=at(.5+.11*d,9,18)
   b.point(lift(p,-10*z),lift(p,12*z),2.6*z,0x5725a2,c)
  }
 }else{
  const path=(u,d)=>at(u,d,10+8*sin(PI*u)+z*(s?13*(u-.5):0))
  rim(ctx,path,36,15,c,0x793010,z)
  if(s){
   // Three staggered dragon claws.
   for(let j=-1;j<=1;j++){
    const u=.5+.2*j
    rim(ctx,(v,d)=>at(u+.11*(v-.5),z*(31*(1-v)+d),z*(6+24*sin(PI*v)+9*v)),14,9,fire,gold,z)
    glint(l,at(u+.055,0,15*z),5*z,gold)
   }
  }else for(let j=-1;j<=1;j++){
   const u=.5+j*.29,p=at(u,5,17),w=(j?8:12)*z
   const side=dir(e.a+2*e.angle*(u-.5)+PI/2)
   const face=(x,y,d)=>add(lift(add(p,side,x*w),y*w),dir(e.a),d*w)
   const outline=[[0,1.34],[1,.78],[.8,-.5],[0,-1.42],[-.8,-.5],[-1,.78]]
   for(let i=0;i<6;i++){
    const [x,y]=outline[i],[X,Y]=outline[(i+1)%6]
    const a=face(x,y,0),q=face(X,Y,0),m=face(x*.8,y*.8,.12),n=face(X*.8,Y*.8,.12)
    b.quad(a,q,n,m,gold,white)
    b.tri(m,n,face(0,0,.48),0x263648,0x542e1e,i%2?gold:0xe37c23)
   }
   glint(l,face(0,0,.55),w*.48,mint)
  }
 }
}

function dash(ctx,e,frame,k,z){
 const {body:b,light:l}=ctx,{key,way:s}=e,p=pos(e),q=pos(e.to)
 const v=add(q,p,-1),d=Math.hypot(...v)
 if(d<1)return false
 const f=unit(v),side=cross(up,f),here=add(pos(frame.me),p,-1)
 const h=Math.min(d,Math.max(0,here[0]*f[0]+here[2]*f[2]))
 const at=(x,y,r=0)=>lift(add(add(p,f,x),side,r),y)
 const archer=key==='H09E',flower=key==='H11Q',blade=key==='H12E'
 const c=archer?s?mint:gold:flower?0xff899a:s||blade?fire:gold
 const n=archer?s?3:1:flower?7:blade&&!s?5:2
 for(let j=0;j<n;j++){
  const a=(j-(n-1)/2),x=h*(1-(j+.32)/n*.85),r=a*(archer?14:5)
  if(archer){
   // A non-damaging backstep sheds split vanes, never arrowheads.
   const scale=(s?.78:1.12)*z
   const feather=(u,y=0)=>at(x-31*u*scale,14+8*sin(PI*u)+a*6+y*scale,r+9*sin(u*4+k*6+j))
   for(let i=0;i<12;i++)for(const sign of [-1,1]){
    const u=i/12,w=sign*6*sin(PI*u)**.6
    b.quad(feather(u),feather(u+1/12),feather(u+.16,w),feather(u+.09,w*.91),s?0x11757a:0xb05d17,c)
   }
   stroke(l,u=>feather(u),16,.77*scale,c,white)
  }else if(flower){
   const u=at(x,5+4*sin(j+8*k),r+sin(j*4)*8)
   if(!s)petal(b,u,j*2.4,18*z,7*z,1.27)
   else{
    const tip=lift(add(u,f,-12*z),18*z)
    b.point(u,tip,4*z,0x611035,0xff5371)
    b.point(mix(u,tip,.46),add(tip,side,8*z),2*z,0x91133c,white)
   }
  }else{
   const y=blade&&!s?a*5:0
   rim(ctx,(u,w)=>at(h*u,14+y+z*sin(u*PI)*(blade&&!s?(e.again?-8:8):7)-w,
    (n===2?a*2*(19-11*u):a*4)*(1-u*.6)),20,n===2?8:4,c,0x730928,z)
  }
 }
 if(flower&&s&&e.age>.26){
  const pull=sat((e.age-.26)/.25)
  for(let j=0;j<6;j++){
   const a=j*tau/6
   const path=u=>lift(add(q,dir(a+.3*u),18+(1-pull)*(48-45*u)),2+9*sin(u*PI))
   stroke(l,path,9,1.4*z,c,white,z)
  }
 }else if(!archer&&!flower&&(!blade||s)){
  const high=blade?18:24
  rim(ctx,(u,w)=>at(h+z*(18*sin(u*PI)-w),high+10*z*sin(PI*u),z*(u-.5)*46),24,13,c,0x903118,z)
  if(!blade)for(const sign of [-1,1]){
   // Guarded charge locks two rows of brass plates. Breakthrough
   // unfurls a serrated flame fin outwards on either side.
   for(let j=0;j<5;j++){
    const x=h-j*7*z,r=sign*z*(14+1.5*j),w=(1-j*.13)*z
    if(s){
     const end=at(x-20*w,22+14*w,r+sign*17*w)
     b.tri(at(x+6*w,17,r),at(x-16*w,8,r),end,0x9a0920,fire,gold)
     l.point(at(x,13,r),end,3*w,fire,white)
    }else{
     const edge=(i,y)=>at(x+i*z,18+w*y,r+sign*(3-i)*z)
     b.quad(edge(4,-13),edge(-4,-9),edge(-4,9),edge(4,13),0x1b3949,0x997032)
     b.quad(edge(4,13),edge(-4,9),edge(-4,12),edge(4,16),gold,white)
     glint(l,edge(0,3),2.6*z,mint)
    }
   }
  }
  for(let i=-2;i<=2;i++){
   const base=at(h+4,9,i*z*8)
   b.point(base,add(lift(base,(high+3-i*i*2)*z),f,(blade?-12:s?15:3)*z),3.2*z,s?0x9a2014:0x805327,c)
  }
 }
 if(secondRush(e,frame))for(const i of [0,1])for(const sign of [-1,1])
  l.point(at(h+6-i*11,17,sign*11),at(h+16-i*11,17),1.7*z,c,white)
 return true
}

function rain({body:b,light:l},e,k,z){
 const falling=e.type==='cast',s=e.way,o=pos(falling?e.to:e),c=s?mint:gold
 const r=falling?(s?4.2:3.5)*U:e.r,h=falling?(1-k)*90:0
 for(let i=0;i<(s?7:1);i++){
  const a=i*2.4+(e.silent?e.salt:0)
  const foot=add(o,dir(a),i?r*.62:0)
  const p=add(lift(foot,h),right,h*.25),w=(s?.62:1.25)*z
  const at=(y,x=0)=>add(lift(p,w*y),right,w*(x+.25*y))
  b.point(at(0),at(15),4.1*w,s?0x086770:0xaa4812,c,5,.68)
  b.point(at(9),at(44),1.25*w,0x68412a,white,4)
  for(const d of [-1,1])b.point(at(29),at(46,d*6),2.2*w,c,white)
  l.point(at(0),at(50),1.8*w,c,white)
  if(!falling)glint(l,at(3),10*w,c)
 }
}

function whirlwind(ctx,e,k,z){
 const o=pos(e),s=e.way
 for(let j=0;j<(s?1:2);j++){
  const path=(u,w)=>{
   const a=(s?3:6)*k+j*PI+u*(s?tau:3.98)
   return lift(add(o,dir(a),e.r*(s?.66+.34*ease(k*4):.74+.26*u)-w),s?6+7*sin(a*2):16+(u-.5)*23)
  }
  rim(ctx,path,40,s?21:10,s?gold:fire,0x8a071a,z)
  glint(ctx.light,path(.95,0),7*z,gold)
 }
 if(s)for(let i=0;i<14;i++){
  const f=dir(i*2.4),p=add(o,f,e.r*(.4+.57*ease(k*3)))
  ctx.body.point(p,add(lift(p,z*(8+20*sin(PI*k))),f,z*9),z*(3+i%3),0x3a2022,0xd86528)
 }
}

function mirror(ctx,e,me,z){
 const {body:b,light:l}=ctx,o=pos(me,19),s=e.way,t=e.age,c=s?violet:ice
 for(let i=0;i<(s?6:3);i++){
  const a=t*(s?-3:2)+i*tau/(s?6:3),p=add(o,dir(a),22),side=dir(a+PI/2)
  const point=(x,y,d=0)=>lift(add(add(p,side,x*z),dir(a),d*z),y*z)
  if(s){
   b.point(point(0,-15),point(0,19),5*z,0x443b9b,c,6,.57)
   l.point(point(-4,0),point(4,0),1.4*z,c,white)
  }else for(let j=0;j<6;j++){
   const at=(j,r)=>point(10*r*sin(j*PI/3),17*r*cos(j*PI/3),2*r)
   b.quad(at(j,1),at(j+1,1),at(j+1,.86),at(j,.86),ice,0x326acc)
   l.tri(at(j,.86),at(j+1,.86),p,ice,0x2277ae,ice,.33)
   l.point(p,at(j,.65),.61*z,c,white,3)
  }
 }
 if(s)stroke(l,u=>lift(add(o,dir(u*tau),22),6*z*sin(6*(u*tau+3*t))),48,z,c,white,.77)
}

function chime(ctx,e,k,z){
 const {body:b,light:l}=ctx,t=e.age,s=e.way,o=pos(e,32+13*sin(PI*k)),c=s?gold:mint
 const at=(u,h,r)=>lift(add(o,dir(u*tau),z*r),z*h)
 if(s)lantern(ctx,o,z,t)
 else{
  for(let i=0;i<16;i++){
   const a=i/16,d=(i+1)/16
   for(const [h,r,y,w] of [[11,2,7,7],[7,7,-3,8],[-3,8,-7,12],[-7,12,-9,12]])
    b.quad(at(a,h,r),at(d,h,r),at(d,y,w),at(a,y,w),i%2?0x0b6878:0x24898f,h===-7?gold:mint)
  }
  b.point(o,at(0,-17,4*sin(t*14)),4*z,gold,white,6,.77)
  for(const j of [-1,1])moth(ctx,add(o,right,j*22),.65*z,t,j*.42)
 }
 for(const d of [-1,1])stroke(l,u=>lift(add(o,dir(tau*u),z*(15+25*k)),d*(12+5*sin(u*tau*3+t*9))*z),36,.83*z,c,white,.74*z)
}

function bubble(ctx,e,frame,z){
 const t=e.age,s=e.way,c=s?0x509cff:mint
 const q=frame.units.find(u=>u.id===e.ally&&!u.dead&&!u.gone)
 if(!q)return false
 const draw=u=>{
  const o=pos(u,18),r=z*(23+2*sin(t*8))
  const at=(a,d=0)=>add(add(add(o,right,r*cos(a)),rise,r*sin(a)),front,r*d)
  stroke(ctx.light,v=>at(tau*v),48,1.05*z,c,white,.88*z)
  stroke(ctx.light,v=>at(1.88+v*.86,.3),14,1.8*z,white,c,.94*z)
  glint(ctx.light,at(.55,.12),4*z,white)
  for(let i=0;i<36;i++){
   const a=tau*i/36,b=a+tau/36
   ctx.light.quad(at(a),at(b),mix(o,at(b,.96),.72),mix(o,at(a,.96),.72),c,0x061229,.24*z)
  }
  if(!s)shell(ctx,add(lift(o,-17),front,18),t,.65*z)
  else for(let i=0;i<3;i++){
   const a=t*4+i*tau/3,p=add(o,dir(a),r)
   ctx.body.point(p,lift(add(p,dir(a+.85),12*z),z*9),4*z,0x2254ac,ice)
  }
 }
 draw(q)
 if(q.id!==frame.me.id){
  bridge(ctx.light,pos(frame.me,17),pos(q,17),t,c,21*z,z)
  if(!s&&e.fork===2)draw(frame.me)
 }
 return true
}

export function activeDepth(ctx,e,frame){
 const {key,type,age:t}=e,k=sat(t/e.life),z=sat((1-k)*2.5)
 if(type==='rush'&&e.to&&['H01E','H09E','H11Q','H12E'].includes(key))return dash(ctx,e,frame,k,z)
 if(type==='slash'&&(key==='H01Q'||key==='H07E'))fan(ctx,e,k,z)
 else if(key==='H09W'&&(type==='cast'&&e.to||type==='burst'))rain(ctx,e,k,type==='cast'?1:z)
 else if(key==='H12W'&&type==='burst')whirlwind(ctx,e,k,z)
 else if(key==='H08E'&&type==='cast')mirror(ctx,e,frame.me,z*ease(.21+4*t))
 else if(key==='H13W'&&type==='burst')chime(ctx,e,k,z*ease(.18+6*t))
 else if(key==='H10W'&&type==='cast')return bubble(ctx,e,frame,z*ease(.24+5*t))
 else return false
 return true
}
