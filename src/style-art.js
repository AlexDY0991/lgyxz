// Authored in world units. The combat event supplies the endpoints, radius
// and contact time. No replay of a hit from a local particle timer.
import {secondRush} from './fork-cues.js'
import {launchPoint} from './combat-strokes.js'
import {S,U} from './core.js'
import {PI,tau,sin,cos,px,out,shade,line,arc,poly,star,dot,glowAt,lozenge} from './ink.js'
import {wash,spirits} from './apparitions.js'

const gold='#ffcc69',ivory='#fff4ca',ember='#ff5930',ice='#9aecff',violet='#a199ff',jade='#6fffe1'
const solid=g=>{g.save();g.globalCompositeOperation='source-over'}
function ring(g,r,c,a=1){
 g.save();g.scale(1,S)
 arc(g,r,shade(c,.48*a),.7)
 for(let i=0;i<6;i++){
  g.rotate(PI/3)
  arc(g,r-2,shade(c,.74*a),1,.14,.76)
  star(g,r,0,2.6,shade(c,a))
 }
 g.restore()
}
function plate(g,x,y,size,tilt=0){
 g.save();g.translate(x,y);g.rotate(tilt*.19);g.transform(.76,.22*tilt,0,1,0,0);g.scale(size,size)
 glowAt(g,gold,0,0,26,.52)
 solid(g)
 const bronze=wash(g,-11,-14,8,18,ivory,'#bf7123','#573627',gold,'#a54116')
 for(const d of [1,-1]){
  g.save();g.scale(d,1)
  poly(g,[0,-18,13,-12,11,6,7,13,0,19],bronze)
  poly(g,[0,-14,10,-10,8,5,0,15],wash(g,0,-12,8,12,d===1?'#583023':'#865233','#372934','#865733'))
  line(g,[0,-18,13,-12,11,6,7,13,0,19],gold,.8)
  line(g,[0,-11,8,-8,7,-4,4,-5,6,-6],gold,.87)
  line(g,[7,1,6,5,0,12],gold,.88)
  dot(g,11,-10,.97,ivory)
  g.restore()
 }
 lozenge(g,0,0,8,ivory,bronze);lozenge(g,0,0,5,gold,'#164c4e')
 g.restore();star(g,0,0,4,jade);star(g,-8,-14,3,ivory,.32);g.restore()
}
function dragon(g,x,y,angle,size,t){
 g.save();g.translate(x,y);g.rotate(angle);if(cos(angle)<0)g.scale(1,-1)
 g.scale(size,size)
 glowAt(g,ember,-5,0,45,.85)
 for(const d of [1,-1]){
  g.save();g.scale(1,d)
  const h=sin(9*t)*6
  poly(g,[13,-1,-15,9,-56,16+h,-33,15+h,-42,24+h,-12,13],shade(ember,.71))
  line(g,[8,0,-17,11,-32,14+h,-49,20+h],gold,.9)
  g.restore()
 }
 solid(g);g.scale(.28,.28);spirits[1](g,t);g.restore()
 star(g,6,-4,3.7,ivory);g.restore()
}
function rampart(g,e,v,floor,low,t,k){
 const {key,type,way:s,r,a}=e,c=s?ember:gold
 if(type==='slash'){
  const angle=PI/2-a,h=e.angle
  g.globalAlpha*=px((1-k)*1.7)
  if(floor){
   g.scale(1,S);g.rotate(angle)
   arc(g,r,c,2,-h,h);arc(g,r-4,ivory,.65,-h,h)
  }else{
   const u=out(px(k*3)),d=r*(.35+.56*u)
   if(s)dragon(g,d*sin(a),d*S*cos(a)-13,angle,.72,t)
   else for(let i=-1;i<=1;i++){
    const b=angle+i*.74
    plate(g,d*cos(b),d*S*sin(b)-11,i?.38:.6,-cos(b))
   }
  }
 }else if(type==='cast'&&(key==='H01W'||key==='H01R')){
  const big=key==='H01R',lift=.48+.52*out(px(t*5)),pulse=big?1+.24*px(1-t):1
  g.globalAlpha*=px((e.life-e.age)*6)
  if(floor){
   ring(g,(big?4.5:s?3.2:3)*U,c,big?.48:.33)
  }else if(big){
   // Leave the centre clear of the two wings. Fold back after the opening.
   const f=out(px(t*.95)),x=(49-16*f)*lift,y=-41+13*f
   g.globalAlpha*=1-.52*f
   for(const d of [-1,1]){
    if(s)dragon(g,d*x,y,d===1?-.35:PI+.35,lift*pulse*.81,t)
    else for(let i=low?0:2;i>=0;i--)plate(g,d*(x+i*12*pulse),y+i*7,pulse*lift*(.85-i*.2),-d)
   }
  }else{
   const x=sin(a)*22,y=cos(a)*S*22-14
   if(s)dragon(g,x,y,PI/2-a,.72*lift,t)
   else{
    plate(g,x,y,.91*lift,-sin(a))
   }
  }
 }else if(type==='burst'||type==='nova'){
  const u=out(px(k*2.2))
  g.globalAlpha*=px(1.35-1.65*k)
  if(floor)ring(g,r*u,c)
  else if(!s||type==='burst')for(let i=0,m=low?4:8;i<m;i++){
   const b=i*tau/m,x=cos(b)*r*u,y=sin(b)*r*S*u-7
   if(s)poly(g,[x*.6,y*.6,x-3,y,x+9*cos(b),y-18,x+2,y],ember)
   else{
    const h=sin(PI*px(k*1.4))*(i%2?17:27)
    poly(g,[x-4,y,x+cos(b)*6,y-h,x+5,y],wash(g,x,y,x,y-h,shade(gold,.14),ivory))
    star(g,x,y-h,3,gold)
   }
  }
 }else if(type==='rush'){
  const x=e.to.x-e.x,y=e.to.y-e.y,d=Math.atan2(y,x),u=1-(1-px(t/.25))**2
  g.globalAlpha*=px((1-k)*1.6)
  if(floor){
   g.rotate(d)
   const l=Math.hypot(x,y)
   for(const j of [-1,1]){
    poly(g,[0,7*j,l*u,13*j,l*u,5*j],shade(c,.4))
    line(g,[0,7*j,l*u,11*j],shade(c,.83),.82)
   }
  }else{
   const X=x*u+cos(d)*11,Y=y*u-14+sin(d)*11
   if(s)dragon(g,X,Y,d,.7,t)
   else plate(g,X,Y,.76,-cos(d))
  }
 }else if(type!=='cast')return false
 return true
}

// Fletching cut into the shaft, two metal facets on the broadhead.
function arrow(g,x,y,a,z,rain){
 g.save();g.translate(x,y);g.rotate(a);g.scale(z,z)
 const c=rain?jade:gold
 glowAt(g,c,-10,0,28,.79,12)
 solid(g)
 const metal=wash(g,-18,-6,-14,7,ivory,c,rain?'#206973':'#8b461c',ivory)
 for(const d of [-1,1]){
  g.save();g.scale(1,d)
  poly(g,[-61,0,-51,5,-34,5,-39,0],metal)
  for(let j=0;j<3;j++)line(g,[-53+j*5,0,-48+j*5,4.8],ivory,.6)
  poly(g,[-45,0,-41,1.45,-10,1,0,0],d>0?c:ivory)
  poly(g,[0,0,-21,8,-14,2,-25,3,-14,0],metal)
  line(g,[-21,8,0,0],ivory,.77)
  g.restore()
 }
 g.restore();star(g,-10,0,3.8,ivory);g.restore()
}
function piercing(g,e,v,k,heavy,floor,low){
 const grip=!floor&&launchPoint(e,v),ox=grip?.x||0,oy=grip?.y||0
 const x=e.to.x-e.x-ox,y=e.to.y-e.y-oy
 const d=Math.atan2(y,x),l=Math.hypot(x,y)
 g.translate(ox,floor?0:oy-14);g.rotate(d)
 const c=heavy?gold:jade,w=heavy?5:1.55
 g.globalAlpha*=px(1.34-k*1.62)
 if(floor){if(!low)glowAt(g,c,l*.5,0,l*.6,.36,w*3);return}
 // Damage is instantaneous. Light the full corridor on frame zero.
 poly(g,[4,0,l*.54,w,l,0,l*.54,-w],shade(c,.39))
 line(g,[3,0,l,0],shade(ivory,.84),w*.34)
 const head=l*(.36+.64*out(px(k*2.4)))
 if(heavy&&!low)for(let j=0;j<4;j++){
  const u=px(k*2.6-.15*j),x=head*(1-.16*j),h=16*sin(u*PI)
  line(g,[x-11,-h,x,0,x-11,h],shade(gold,1-u),1.3)
 }
 g.globalAlpha*=px((.7-k)*3)
 arrow(g,head,0,0,heavy?1.12:.5,!heavy)
}
function bow(g,e,v,floor,low,t,k){
 const {key,type,way:s,to}=e,c=s?jade:gold
 if(type==='bolt'||key==='H09K'){
  piercing(g,e,v,k,!s,floor,low)
 }else if(key==='H09W'&&(type==='cast'||type==='burst')){
  const aiming=type==='cast',r=aiming?(s?4.2:3.5)*U:e.r
  if(aiming)g.translate(to.x-e.x,to.y-e.y)
  if(!aiming)g.globalAlpha*=px(1-k*1.32)
  if(floor)ring(g,aiming?r:r*out(px(k*3)),c)
  else{
   const m=s?low?3:7:1
   for(let i=0;i<m;i++){
    const a=i*2.4+(e.silent?e.salt:0),h=aiming?(1-k)*(99+9*(i%3)):0
    const x=(i?.64*r*cos(a):0),y=(i?.61*r*S*sin(a):0)
    arrow(g,x+h*.28,y-h,PI/2+.27,s?.49:1.27,s)
    if(!aiming)star(g,x,y,(s?7:15)*(1-k),ivory)
   }
  }
 }else if(type==='rush'){
  const x=to.x-e.x,y=to.y-e.y
  g.globalAlpha*=1-k
  // This retreat deals no damage. Shed feathers, never arrowheads.
  if(floor)glowAt(g,c,x*.5,y*.5,32,.34,9)
  else for(let j=0;j<(s?3:1);j++){
   const p=px(t/.29-j*.16),z=s?.72:1
   g.save();g.translate(x*p,y*p-12+sin(j*4)*10)
   g.rotate(Math.atan2(y,x)+.4*cos(j*3+t*6));g.scale(z,z)
   poly(g,[0,0,-7,-5,-17,-6,-12,-3,-23,-5,-34,0,-17,5,-13,3,-15,6,-8,5],shade(c,.65))
   line(g,[4,0,-12,-1,-34,0],ivory,1)
   g.restore()
  }
 }else if(key==='H09R'&&type==='cast'){
  const f=out(px(t)),open=1+.52*(1-f)
  g.globalAlpha*=(1-.42*f)*px((e.life-t)*4)
  if(floor)ring(g,36+10*(1-f),c)
  else{
   g.translate(0,-35+9*f)
   glowAt(g,c,0,0,28,.5)
   arc(g,12,c,1,PI,2*PI)
   for(let j=s?-2:0;j<=(s?2:0);j++){
    const a=j*.56*out(px(t*5))-PI/2,l=(s?21:30)*open
    arrow(g,cos(a)*l,sin(a)*l,a,(s?.34:.58)*open,s)
   }
  }
 }else if(type!=='cast'&&type!=='nova')return false
 return true
}

function snow(g,r,t,low){
 g.save();g.scale(1,S);g.rotate(t*.64)
 for(let j=0;j<6;j++){
  g.rotate(PI/3)
  poly(g,[r*.13,0,r*.61,-2,r,0,r*.61,2],shade(ice,.58))
  line(g,[.48*r,-.17*r,.66*r,0,.48*r,.17*r],ice,1.1)
  if(!low)line(g,[.61*r,-.1*r,.73*r,0,.61*r,.1*r],ice,.6)
 }
 g.restore()
}
function chain(g,x,y,low){
 const l=Math.hypot(x,y),n=Math.max(1,Math.ceil(l/(low?12:8)))
 g.save();g.rotate(Math.atan2(y,x))
 line(g,[0,0,l,0],violet,1)
 solid(g)
 for(let j=0;j<n;j++){
  const X=(j+.5)*l/n,w=l/n*.64,h=j%2?1.15:3
  const shape=[X-w,0,X,-h,X+w,0,X,h,X-w,0]
  line(g,shape,'#474490',1.94)
  line(g,shape,j%2?violet:ice,1.09)
 }
 g.restore();g.restore()
}
function winter(g,e,v,floor,low,t,k){
 const {key,type,way:s,to}=e
 if(type==='beam'||type==='bolt'){
  if(floor)return true
  const grip=launchPoint(e,v),ox=grip?.x||0,oy=grip?.y||0
  const x=to.x-e.x-ox,y=to.y-e.y-oy,u=type==='beam'?1:px(t/.2)
  g.globalAlpha*=1-px((t-.16)*4);g.translate(ox,oy-14)
  if(s)chain(g,x*u,y*u,low)
  else line(g,[0,0,x*u,y*u],ice,2)
  glowAt(g,s?violet:ice,x*u,y*u,19,.77)
  star(g,x*u,y*u,8,'#f3ffff',t*6)
 }else if(type==='cast'&&key==='H08W'){
  const q=s?v.actors.get(e.lockId):to
  if(!q||q.dead)return true
  g.translate(q.x-e.x,q.y-e.y)
  if(!s){if(floor)snow(g,3.2*U*k,t,low)}
  else if(!floor){
   const x=33-19*k
   for(const j of [-1,1]){
    g.save();g.translate(-x,-13-j*9);chain(g,2*x,j*17,low);g.restore()
   }
  }
 }else if(type==='cast'&&(key==='H08E'||key==='H08R')){
  const guard=key==='H08E'
  if(!guard&&v.me?.id===e.source&&!v.me.hold)return true
  const r=(guard?24:32)*(.7+.3*out(px(t*5)))
  g.globalAlpha*=px((e.life-t)*3)
  if(floor){
   if(s)ring(g,r,violet)
   else snow(g,r,t,low)
  }else if(guard||t<.9){
   if(!guard)g.globalAlpha*=px((.9-t)*3)
   for(let j=0;j<6;j++){
    const a=j*PI/3+t*2,x=r*cos(a),y=r*S*sin(a)-13
    if(s)lozenge(g,x,y,5,ice,'#433172')
    else star(g,x,y,6,ice,t)
   }
  }
 }else if(type==='burst'){
  const r=e.r,u=out(px(k*2.8))
  g.globalAlpha*=px((1-k)*1.8)
  if(floor){
   ring(g,r*u,s?violet:ice)
   if(!s)snow(g,r*u,t,low)
  }else if(s){
   for(const j of [-1,1]){
    const w=r*(.86-.36*u)
    g.save();g.translate(-w,-12-j*10);chain(g,2*w,j*20,low);g.restore()
    star(g,j*w,-2,6,ice,t)
   }
  }else{
   const n=low?6:14
   for(let j=0;j<n;j++){
    const a=j*tau/n+t*1.32,x=cos(a)*r*u,y=sin(a)*r*u*S
    const h=(13+13*sin(j*42)**2)*sin(k*PI)
    solid(g)
    poly(g,[x-4,y,x+h*.26,y-h,x+3,y],wash(g,x-3,y,x+2,y,'#3760a9',ice,'#80a9ef'))
    g.restore()
    star(g,x+h*.26,y-h,2.3,ice,t)
    if(!low)star(g,x*.83,y-38*(1-k),2+j%3,ice,a)
   }
  }
 }else if(type!=='cast')return false
 return true
}

const sets={1:rampart,8:winter,9:bow}
export function styleLife(e){
 if(e.way==null)return
 if(e.type==='cast'){
  if(e.key==='H01W')return e.way?1:2
  if(e.key==='H08W')return e.way?.6:.9
  if(e.key==='H09W')return .5
 }
 if(e.type==='burst'&&e.key==='H09W')return .4
 if(e.type==='burst'&&e.key==='H08R')return .5
}
export function styleArt(g,e,v,floor,low){
 const heavy=e.key==='H09K'&&e.type==='knack'
 if(e.type==='hit'||(!heavy&&(e.way==null||!/^H0[189][QWER]$/.test(e.key))))return false
 if(e.depth&&!floor){
  // Let the persistent buff take over as the opening geometry folds away.
  if(e.type!=='cast'||!e.key.endsWith('R')||e.age<=.94)return true
  g.globalAlpha*=px((e.age-.94)/.26)
 }
 const fn=sets[e.key[2]],u=v.actors.get(e.source)
 if(e.type==='cast'){
  if(!u||u.dead)return true
  if(['H01W','H01R','H08E','H08R','H09R'].includes(e.key))g.translate(u.x-e.x,u.y-e.y)
 }
 const risk=v.frame.threats?.length||v.risk
 if(!floor&&!risk&&!v.reduced&&e.to&&secondRush(e,v.frame)){
  const x=e.to.x-e.x,y=e.to.y-e.y,c=e.key==='H01E'?ember:jade
  const u=out(px(e.age/.26))
  g.save();g.translate(x*u,y*u-10);g.rotate(Math.atan2(y,x))
  for(const j of [0,1]){
   const d=7-j*10
   line(g,[d-7,-10,d,0,d-7,10],shade(c,px(1-e.age/.37)),2.35)
  }
  g.restore()
 }
 if(risk)g.globalAlpha*=floor?.26:.48
 // In a crowded warning, compact allied damage accents as well as casts.
 // Keep the actual contact and endpoints. The warning owns the ground.
 if(risk)low=true
 if(risk&&v.crowded&&u?.player&&!u.foe&&e.source!==v.me?.id&&e.type!=='cast'){
  if(!floor){
   const x=e.to?e.to.x-e.x:0,y=e.to?e.to.y-e.y:0
   const c=e.key[2]==='8'?ice:e.key[2]==='1'&&e.way?ember:gold
   if(e.to)line(g,[0,-12,x,y-12],c,.7)
   star(g,x,y-12,6,c)
  }
  return true
 }
 const t=v.reduced?Math.min(.21,e.life*.45):e.age
 return fn(g,e,v,floor,low,t,t/e.life)
}

// An upper-body accent on the real cast. Later attacks, rolls and stuns win.
export function styleBeat(fx,u){
 const support=[7,10,11,13].includes(u.model)
 if(!support&&!sets[u.model]||u.dead||u.stun||u.stagger||u.pose==='dodge'||u.pose?.startsWith('attack'))return
 for(let i=fx.length-1;i>=0;i--){
  const c=fx[i]
  if(c.source!==u.id||c.type!=='cast')continue
  if(c.way==null||!/^H(0[1789]|1[013])[QWER]$/.test(c.key)||+c.key.slice(1,3)!==u.model)return
  const brace=c.key==='H01W',s=c.way,t=c.age
  const duration=brace?c.life:Math.min(c.life,c.key[3]==='R'?.68:.43)
  if(t>=duration)return
  const w=px(t/.08)*px((duration-t)/.16),pull=sin(t/duration*PI)*w
  if(support){
   // Opening embrace / pluck / gathering a flame / bracing into the surf.
   const accent=sin(t/duration*tau)*w
   switch(u.model){
   case 11:return {form:true,brace:!s&&c.key==='H11W'?w:0,bend:(s?.36:-.13)*pull,turn:s?.59*accent:-.28*pull,arm:(s?.42:-.28)*pull}
   case 13:return {form:true,bend:(s?-.24:.19)*pull,turn:(s?.22:-.42)*pull,arm:s?-.46*pull:.38*accent}
   case 7:return {form:true,bend:(s?.29:-.2)*pull,turn:s?.46*accent:-.26*pull,arm:s?.38*sin(3*PI*t/duration)*w:-.46*pull}
   case 10:return {form:true,bend:s?-.4*accent:-.21*pull,turn:(s?.44:-.3)*pull,arm:(s?.38:-.55)*pull}
   }
  }
  if(u.model===1)return {form:true,brace:brace?w:0,bend:(s?.31:-.09)*w,turn:(s?-.32:.12)*pull,arm:0}
  if(u.model===9)return {form:true,bend:(s?.18:-.22)*pull,turn:s?.43*sin(t/duration*tau)*w:-.29*pull,arm:(s?.22:-.19)*pull}
  return {form:true,bend:(s?.22:-.17)*pull,turn:(s?.27:-.26)*pull,arm:(s?.28:-.48)*pull}
 }
}
