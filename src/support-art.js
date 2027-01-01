// The four supporting heroes. Draw under and over the characters separately.
// A link is only painted for the allies named by the room, never proximity.
import {S,U} from './core.js'
import {PI,tau,sin,cos,px,out,shade,glowAt,arc,poly,line,dot,star} from './ink.js'
import {spirits,wash} from './apparitions.js'

const cream='#fff5d7',gold='#ffca61',rose='#ffacb1',ruby='#ff4044',aqua='#7ffff0',blue='#73bdff',purple='#c694ff'
function place(g,x,y,a=0,z=1){
 g.save();g.translate(x,y);g.rotate(a);g.scale(z,z)
}
function body(g){g.save();g.globalCompositeOperation='source-over'}
function rim(g,r,c,start=0,end=tau){
 g.save();g.scale(1,S)
 arc(g,r,shade(c,.72),.84,start,end)
 arc(g,r-3,shade(c,.33),1.3,start,end)
 g.restore()
}
function stream(g,x,y,h,t,c,n=1){
 // A quadratic ribbon with a bright pulse, passing behind the recipient.
 for(let j=0;j<n;j++){
  const a=h+(j-(n-1)/2)*12
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(x*.5,y*.5-a,x,y)
  g.strokeStyle=shade(c,n===1?.83:.58);g.lineWidth=n===1?1.6:.81;g.stroke()
  const k=(t*1.65+j/n)%1
  star(g,k*x,k*y-2*a*k*(1-k),3,cream,t)
 }
}
function spirit(g,id,x,y,z,t){
 place(g,x,y,0,z);body(g);spirits[id](g,t);g.restore();g.restore()
}
function allies(g,e,v,fn){
 const p=v.actors.get(e.source)
 if(!p||p.dead)return
 for(const id of e.links||[e.ally]){
  const q=v.actors.get(id)
  if(q&&!q.dead&&q.id!==p.id)fn(q.x-p.x,q.y-p.y)
 }
}
function near(g,p,e){g.translate(p.x-e.x,p.y-e.y)}
// Raised, cupped camellia petals. The large petals fold in from the sides.
function petal(g,x,y,a,z){
 place(g,x,y,a,z);body(g);g.scale(.72,1)
 g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-10,-5,-14,-26,-2,-22)
 g.bezierCurveTo(12,-30,14,-9,0,0)
 g.fillStyle=wash(g,-4,-23,6,-2,'#ffefc2','#ff96a5','#cc315d','#721f4b');g.fill()
 g.strokeStyle='#ffcdad';g.lineWidth=.66;g.stroke()
 g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-4,-14,4,-19)
 g.strokeStyle='#ffdfa8a6';g.stroke()
 for(const d of [-1,1]){
  g.beginPath();g.moveTo(0,-1);g.quadraticCurveTo(d*10,-13,d*5,-20)
  g.strokeStyle='#ffdcbb6b';g.lineWidth=.43;g.stroke()
 }
 g.restore();g.restore()
}
function cradle(g,t,z,low){
 const fold=out(px(t*3))
 place(g,0,0,0,z)
 glowAt(g,rose,0,-8,30,.31)
 for(const d of [-1,1]){
  if(!low)petal(g,17*d,0,d*(.93-.96*fold),1.04)
  petal(g,6*d,3,d*(1.43-.55*fold),.84)
 }
 petal(g,0,5,0,.4)
 g.restore()
}
// Blackthorn: asymmetric barbs with a dark spine and a cut red facet.
function thorn(g,x,y,a,z){
 place(g,x,y,a,z);body(g)
 g.beginPath();g.moveTo(-5,2);g.quadraticCurveTo(0,-6,-6,-16)
 g.lineTo(-1,-13);g.quadraticCurveTo(-2,-25,6,-32)
 g.quadraticCurveTo(2,-25,4,-16);g.lineTo(10,-21);g.quadraticCurveTo(3,-11,5,-1)
 g.fillStyle=wash(g,-4,-6,4,-22,'#362039','#721d3f','#b31943','#ff743b');g.fill()
 g.strokeStyle='#ff9565';g.lineWidth=.53;g.stroke()
 poly(g,[-4,-1,-1,-10,-5,-15,0,-12,2,-25,1,-9],ruby)
 poly(g,[6,-32,3,-22,1,-19],gold)
 g.restore();star(g,6,-32,2.7,cream);g.restore()
}
function hedge(g,r,k,low,spines){
 const count=low?6:12
 for(let i=0;i<count;i++){
  const a=i*tau/count+(spines?-.39:.26)*k,z=(i%2?.61:.88)*(.45+.55*sin(k*PI))
  const x=cos(a)*r,y=sin(a)*r*S
  if(spines)thorn(g,x,y,cos(a)*.72,z)
  else petal(g,x,y,-cos(a)*.52,z)
 }
}
function garden(g,e,v,p,floor,low,t,k){
 const {key,type,way:s,to,r}=e,c=s?ruby:rose
 if(e.thorn){
  if(!floor)for(const d of [-1,1])thorn(g,d*6,-1,d*.41,.84*out(px(5*k)))
  return
 }
 if(type==='cast'){
  if(key==='H11W'){
   near(g,p,e)
   if(floor){
    rim(g,26,c)
    if(!s)allies(g,e,v,(x,y)=>rimAt(g,x,y,23,rose))
   }else if(s)hedge(g,29,k,low,true)
   else{
    allies(g,e,v,(x,y)=>{
     place(g,0,-12);stream(g,x,y,22,t,rose);g.restore()
     place(g,x,y);cradle(g,t,.94,low);g.restore()
    })
    cradle(g,t,.86,low)
   }
  }else if(key==='H11R'){
   if(s)near(g,p,e)
   const radius=(s?4:3.5)*U
   if(floor){
    if(!s){
     g.globalAlpha*=.37;g.scale(1,S)
     spirit(g,11,0,0,.67,t)
    }else rim(g,radius,ruby)
   }else{
    g.globalAlpha*=s?.48:.78
    hedge(g,radius*.94,k,low,s)
   }
  }
 }else if(type==='rush'){
  const x=to.x-e.x,y=to.y-e.y,d=Math.atan2(y,x),u=1-(1-px(t/.25))**2
  if(floor){
   g.rotate(d)
   const l=Math.hypot(x,y)*u
   for(const j of [-1,1])poly(g,[0,6*j,l,13*j,l,3*j],shade(c,.42))
  }else{
   for(let j=0;j<(low?3:5);j++){
    const h=u*(1-j*.18),side=j%2?-1:1
    const X=x*h+side*8*sin(d),Y=y*h-3-side*9*cos(d)
    if(s)thorn(g,X,Y,d+PI*.5,.85-.09*j)
    else petal(g,X,Y,d+PI*.5+side*.36,1-.12*j)
   }
  }
 }else{
  const u=out(px(3*k))
  if(floor)rim(g,r*u,c)
  else if(type==='nova'&&!s)cradle(g,t,.82,low)
  else hedge(g,r*u,k,low,s)
 }
}
function rimAt(g,x,y,r,c){place(g,x,y);rim(g,r,c);g.restore()}

// Soft ribs, metal caps and a freely swinging tassel. The flame rises,
// whereas the moon moths spiral down from their individual launch points.
function luna(g,x,y,z,t,tilt){
 place(g,x,y,tilt,z)
 glowAt(g,'#719cff',0,0,15,.67)
 body(g)
 for(const d of [-1,1]){
  g.save();g.scale(d*(.31+.69*Math.abs(sin(t))),1)
  g.beginPath();g.moveTo(0,-1)
  g.bezierCurveTo(1,-4,6,-6,9,-6)
  g.quadraticCurveTo(8,-1,5,.3)
  g.bezierCurveTo(9,3,3,5,6,9)
  g.quadraticCurveTo(1,6,0,1)
  g.fillStyle=wash(g,1,1,8,-2,'#362267','#476dd2','#40dbdf','#deffed');g.fill()
  g.strokeStyle='#c4fff4';g.lineWidth=.32;g.stroke()
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(4,-1,8,-5)
  g.moveTo(0,0);g.quadraticCurveTo(4,2,4,5);g.stroke()
  dot(g,4,1,1.3,'#25245f');dot(g,4,1,.72,gold)
  g.restore()
 }
 poly(g,[0,-3,.65,0,0,4,-.65,0],cream)
 g.restore();g.restore()
}
function lamp(g,x,y,z,t){
 place(g,x,y,.09*sin(8*t),z)
 glowAt(g,'#ff973e',0,0,28,.94)
 body(g)
 g.beginPath();g.ellipse(0,0,8,10,0,0,tau)
 g.fillStyle=wash(g,-8,0,8,0,'#ac3321','#ff9827','#fff9ae','#ff9827','#b93516');g.fill()
 g.strokeStyle='#ffe1a1';g.lineWidth=.65;g.stroke()
 for(const d of [-1,1]){
  g.beginPath();g.moveTo(2*d,-9);g.quadraticCurveTo(7*d,0,2*d,9)
  g.strokeStyle='#b43d24';g.stroke()
  poly(g,[-5,8*d,5,8*d,6,11*d,-6,11*d],wash(g,-5,0,6,0,'#993a1b',cream,'#bb4f23'))
 }
 g.translate(0,10);g.rotate(.28*sin(t*10))
 line(g,[0,0,0,8],gold,1)
 poly(g,[0,3,-2,11,0,10,2,11],'#ff5236')
 g.restore();star(g,0,0,5,cream);g.restore()
}
function flight(g,x,y,k,i,low){
 const f=i%2?1:-1,h=22+7*(i%3),side=sin(PI*k)*f*(14+i*3)
 const X=x*k-side*.5,Y=y*k-13-4*h*k*(1-k)+side*.72
 if(!low)glowAt(g,purple,X,Y,17,.52)
 luna(g,X,Y,1.13+.22*sin(PI*k),13*k+i,Math.atan2(y,x)+PI*.5+f*.5)
}
function moon(g,e,v,p,floor,low,t,k){
 const {type,key,to,way:s}=e,c=s?gold:aqua
 if(type==='cast'){
  if(key!=='H13E'||floor)return
  near(g,p,e)
  const guard=(x,y)=>{
   if(s)lamp(g,x,y-37,1,t)
   else for(let j=0;j<3;j++){
    const a=t*5+tau*j/3
    luna(g,x+cos(a)*22,y-16+sin(a)*17,1.28,t*18+j,a)
   }
  }
  allies(g,e,v,(x,y)=>{
   place(g,0,-14);stream(g,x,y,26,t,c);g.restore();guard(x,y)
  })
  guard(0,0)
 }else if(type==='knack'||type==='bolt'){
  if(floor)return
  const u=px(t/(e.duration||.2)),x=to.x-e.x,y=to.y-e.y
  if(s&&key!=='H13W'&&key!=='H13K'){
   place(g,0,-13)
   stream(g,x,y,33,t,gold)
   lamp(g,x*u,y*u-66*u*(1-u),.87,t)
   g.restore()
  }else{
   g.globalAlpha*=px(1-(t-(e.duration||.2))/.11)
   flight(g,x,y,u,e.i||0,low)
  }
 }else{
  if(floor){rim(g,e.r,c);return}
  if(key==='H13Q'){
   // Six separate H13K flights, or two H13P returns, already carry the action.
   glowAt(g,c,0,-8,26,.47)
   return
  }
  const r=e.r*(s?.77:.95)*(1-.65*k),n=low?3:s?4:7
  if(s){
   if(key==='H13R'&&p){
    place(g,p.x-e.x,p.y-e.y-12)
    allies(g,e,v,(x,y)=>{stream(g,x,y,25,t,gold);lamp(g,x,y-15,.85,t)})
    g.restore()
   }
   if(key==='H13W')lamp(g,0,-34,1.06,t)
   for(let i=0;i<n;i++){
    const a=i*tau/n+t
    const X=r*cos(a),Y=r*S*sin(a)
    if(key==='H13R')lamp(g,X,Y-10-k*33,.69,t+i)
    else{
     place(g,X,Y-9)
     arc(g,8,gold,1.47,0,PI*1.7)
     star(g,0,0,5,cream);g.restore()
    }
    if(!low)for(let j=1;j<=5;j++)dot(g,X+sin(j+t*6)*3,Y-7*j,1.36-j*.18,gold)
   }
  }else{
   for(let i=0;i<n;i++){
    const a=i*tau/n+k*3
    if(!low)for(let j=1;j<=5;j++){
     const b=a-.1*j
     dot(g,r*cos(b),r*S*sin(b)-16-12*sin(2*b+t*4),1.7-j*.24,aqua)
    }
    luna(g,r*cos(a),r*S*sin(a)-16-12*sin(2*a+t*4),1.48,18*t+i,a+.6)
   }
  }
 }
}

// Ensemble: a long undulating staff and voices sharing a phrase.
// Solo: strings pulled sharply upward, struck separately on each bolt.
function note(g,x,y,z,c,tilt){
 place(g,x,y,tilt,z)
 glowAt(g,c,0,-2,7,.52)
 body(g)
 const metal=wash(g,-2,0,2,-6,'#53609b',c,cream,c)
 g.fillStyle=metal
 g.beginPath();g.ellipse(0,0,1.86,1.13,-.53,0,tau);g.fill()
 g.beginPath();g.moveTo(1.15,0);g.lineTo(1.15,-8)
 g.bezierCurveTo(2,-6,6,-6,4,-2)
 g.quadraticCurveTo(4,-4,1.95,-5);g.lineTo(1.72,0);g.fill()
 g.restore();star(g,1,-6,1.32,cream);g.restore()
}
function strings(g,x,y,z,t,low){
 place(g,x,y,0,z)
 glowAt(g,purple,0,-9,22,.66,41)
 for(let j=-2;j<=2;j++){
  const h=24+22*sin(t*16+j*1.7)**2,x=j*7
  poly(g,[x-2,0,x,-h,x+2,0,x,6],j%2?purple:gold)
  if(!low)star(g,x,-h,3,cream)
 }
 g.restore()
}
function phrase(g,x,y,t,low){
 stream(g,x,y,31,t,aqua,low?1:4)
 for(let j=0;j<(low?1:3);j++){
  const k=(t*.76+j/3)%1
  note(g,x*k,y*k-62*k*(1-k),1.43,j===1?gold:aqua,-.22)
 }
}
function music(g,e,v,p,floor,low,t,k){
 const {key,type,way:s,to,r}=e
 if(type==='cast'){
  if(key!=='H07W'&&key!=='H07R')return
  near(g,p,e)
  if(s){
   if(floor){rim(g,24,purple);return}
   const y=-40-8*out(px(t*4))
   glowAt(g,purple,0,y,33,.56)
   if(low)strings(g,0,-12,.66,t,true)
   else spirit(g,7,0,y,key==='H07R'?.31:.21,t)
   return
  }
  if(floor)rim(g,24,aqua)
  else{
   g.translate(0,-13)
   allies(g,e,v,(x,y)=>{
    phrase(g,x,y,t,low)
    note(g,x,y-20,1.85,gold,.16)
   })
   for(let j=0;j<3;j++){
    const a=t*3+j*tau/3
    note(g,26*cos(a),15*sin(a)-6,1.67,aqua,.24*sin(a))
   }
  }
 }else if(type==='bolt'){
  if(floor)return
  const x=to.x-e.x,y=to.y-e.y
  g.translate(0,-14)
  if(!s)phrase(g,x,y,t,low)
  else{
   line(g,[0,0,x,y],shade(purple,.71),1.7)
   strings(g,x,y+7,.61,t,low)
   note(g,x,y-8,1.94,gold,-.26)
  }
 }else if(type==='slash'){
  g.scale(1,S);g.rotate(PI/2-e.a)
  if(floor){arc(g,r,s?purple:aqua,1,-e.angle,e.angle);return}
  const f=out(px(k*3))
  for(let j=-2;j<=2;j++){
   const a=e.angle*j*.45
   if(s){
    const x=r*f
    place(g,0,0,a)
    poly(g,[5,0,x*.64,-4,x,0,x*.64,4],purple)
    line(g,[14,0,x,0],cream,1);g.restore()
   }else{
    arc(g,f*r-4*(j+2),aqua,.86,-e.angle,e.angle)
    place(g,r*f*cos(a),r*f*sin(a),e.a-PI/2)
    note(g,0,0,2.46,gold,-.3);g.restore()
   }
  }
 }else if(type==='nova'){
  const w=r*out(px(k*2.4))
  if(floor){rim(g,w,s?purple:aqua);return}
  if(s){
   // A resonating line of vertical strings, interrupted by the bodies.
   const count=low?15:38
   if(e.pulse===3){
    g.save();g.scale(1,S);arc(g,w*.64,shade(gold,1-k),1.3);g.restore()
   }
   for(let j=0;j<count;j++){
    const a=j*tau/count+(e.silent?.17:0),x=w*cos(a),y=w*S*sin(a)
    const h=(6+27*sin(t*13+a*5)**4)*sin(PI*k)
    poly(g,[x-1.6,y,x,y-h,x+1.6,y,x,y+5],j%3?purple:gold)
    if(j%3===0)star(g,x,y-h,3,cream)
   }
  }else{
   const radius=w*.88
   for(let j=0;j<(low?2:4);j++){
    const path=[]
    for(let i=0;i<=48;i++){
     const a=tau*i/48
     path.push(radius*cos(a),radius*S*sin(a)+9*sin(3*a-t*5)+j*3-9)
    }
    line(g,path,shade(aqua,.63),.73)
   }
   for(let j=0;j<(low?4:9);j++){
    const a=j*tau/(low?4:9)+t
    note(g,radius*cos(a),radius*S*sin(a)+9*sin(3*a-t*5)-3,2.26,j%2?gold:aqua,a*.1)
   }
  }
 }
}

// A curled breaker with a separate receding edge and a spray of droplets.
function crest(g,x,y,z,d,t,low){
 place(g,x,y,0,z);g.scale(d,1);body(g);g.globalAlpha*=.82
 g.beginPath();g.moveTo(-50,2)
 g.bezierCurveTo(-23,1,-24,-34,4,-36)
 g.bezierCurveTo(20,-38,29,-27,23,-16)
 g.bezierCurveTo(16,-31,-3,-20,6,-9)
 g.quadraticCurveTo(15,0,34,3);g.quadraticCurveTo(-3,12,-50,2)
 g.fillStyle=wash(g,0,-36,-8,8,'#ecffff','#3de4ff','#2671cd','#262568cf','#4bade735');g.fill()
 g.strokeStyle='#a9fbff';g.lineWidth=.9;g.stroke()
 g.beginPath();g.moveTo(-30,-8);g.bezierCurveTo(-11,-20,-6,-48,24,-27)
 g.strokeStyle='#efffff';g.lineWidth=2;g.stroke()
 for(let i=0;i<3;i++){
  g.beginPath();g.moveTo(-32+i*7,2);g.quadraticCurveTo(-13,-4-i*6,-5,-23+i*4)
  g.lineWidth=.92;g.strokeStyle='#66eaff';g.stroke()
 }
 g.restore()
 for(let i=0;i<(low?4:12);i++){
  const k=(t*1.8+i*.618)%1
  dot(g,3+i*2+9*k,-35+sin(i*5)*4-11*sin(PI*k)+i*.76,(1-k)*2+.42,cream)
 }
 g.restore()
}
function shell(g,x,y,t,z){
 place(g,x,y,0,z);glowAt(g,aqua,0,-5,23,.84)
 body(g)
 for(let j=-3;j<=3;j++){
  g.save();g.rotate(j*.38)
  g.beginPath();g.moveTo(0,2);g.bezierCurveTo(-15,-23,-1,-30,4,-20)
  g.quadraticCurveTo(6,-12,0,2)
  g.fillStyle=wash(g,0,-24,-4,1,'#fffbd8','#ffb9bc','#c96594','#714775')
  g.fill();g.strokeStyle='#ffeabd';g.lineWidth=.8;g.stroke();g.restore()
 }
 dot(g,0,-6,7,'#397e96');dot(g,0,-7,6,'#a5ffed')
 g.restore();star(g,-2,-9,5,cream,t);g.restore()
}
function ocean(g,e,v,p,floor,low,t,k){
 const {key,type,way:s,to,r}=e
 if(type==='cast'){
  if(key==='H10W'){
   near(g,p,e)
   const q=v.actors.get(e.ally)
   if(!q||q.dead)return
   const x=q.x-p.x,y=q.y-p.y
   if(floor){rimAt(g,x,y,23,s?blue:aqua);return}
   if(!s&&(x||y)){place(g,0,-12);stream(g,x,y,25,t,aqua,2);g.restore()}
   place(g,x,y-12)
   const radius=21+(s?7*k:0)
   glowAt(g,s?blue:aqua,0,0,radius,.31)
   arc(g,radius,s?blue:aqua,.86)
   arc(g,radius-2,cream,1.7,3.55,4.42)
   if(s)crest(g,0,8,.63,1,t,low)
   else shell(g,0,16,t,.63)
   g.restore()
  }else if(key==='H10E'){
   const w=3*U
   g.translate(to.x-e.x,to.y-e.y)
   const beat=px(((t+.85)%1)*1.3)
   if(floor){rim(g,w*(.75+.25*beat),s?blue:aqua);return}
   if(s)for(const j of [-1,1])crest(g,j*31,8*j,.66+.24*sin(beat*PI),-j,t,low)
   else{
    shell(g,0,18,t,.96)
    for(let j=0;j<(low?4:10);j++){
     const a=j*2.4+t,f=(j*.64+t)%1
     dot(g,cos(a)*w*.75,sin(a)*w*S*.7-36*f,2*(1-f)+.45,aqua)
    }
   }
  }else if(key==='H10R'&&!s&&!floor){
   near(g,p,e)
   allies(g,e,v,(x,y)=>{
    place(g,0,-12);stream(g,x,y,26,t,aqua,2);g.restore()
    shell(g,x,y+7,t,.61)
   })
   shell(g,0,7,t,.74)
  }
 }else if(type==='wave'){
  const x=to.x-e.x,y=to.y-e.y
  if(floor){line(g,[0,0,x,y],shade(s?blue:aqua,.26),12);return}
  const u=out(px(k*1.83))
  if(s)crest(g,x*u,y*u,.94,x<0?-1:1,t,low)
  else{
   place(g,0,-10);stream(g,x,y,15,t,aqua,2);g.restore()
   shell(g,x*u,y*u,t,.72)
  }
 }else if(type==='knack'){
  if(!floor){
   const d=cos(PI*k)
   spirit(g,10,-52*d,-16-43*sin(PI*k),.39,t)
  }
 }else{
  const w=r*out(px(k*2.3))
  if(floor){rim(g,w,s?blue:aqua);return}
  if(s)for(const j of [-1,1])crest(g,j*w*.72,13,(type==='nova'?.94:.69),j,t,low)
  else for(let i=0;i<8;i++){
   const a=t+i*PI/4
   glowAt(g,aqua,w*cos(a),w*S*sin(a),16,.53)
   star(g,w*cos(a),w*S*sin(a),6,cream,t)
  }
 }
}

const arts={H07:music,H10:ocean,H11:garden,H13:moon}
export function supportLife(e){
 if(e.way==null)return
 if(e.type==='cast'){
  if(e.key==='H10W')return e.way?1.1:1.35
  if(e.key==='H07W'||e.key==='H07R'||e.key==='H10R')return 1.55
  if(e.key==='H13E'||e.key==='H11W')return 1.55
 }
 // Fast thorns pulse every half second. Let each hedge clear before the next.
 if(e.key==='H11K'&&e.type==='knack'&&e.way===1)return .44
 if(e.key==='H11E'&&e.type==='burst')return e.way?.4:.69
 if(e.key==='H07Q'&&e.type==='bolt')return e.way?.24:.47
 if(e.key==='H07R'&&e.type==='nova')return e.way?.59:.95
}
export function supportArt(g,e,v,floor,low){
 const {key,type,way}=e
 // The passive is coral when it strikes, green when it mends (e.mend).
 // Keep the larger active wave readable.
 if(key==='H10K'&&type==='knack'&&v.spells?.fx.some(q=>q.depth&&q.key==='H10R'&&q.type==='cast'&&q.source===e.source))return true
 if(key==='H10P'&&type==='beam'&&e.source===v.me?.id&&
  v.spells?.fx.some(q=>q.depth&&(q.key==='H10Q'||q.key==='H10E'||q.key==='H10R'&&q.type==='cast')))g.globalAlpha*=.38
 if(type==='hit'&&!e.thorn)return false
 let fn=e.thorn?garden:null
 if(type==='knack'){
  if(key==='H13K')fn=moon
  if(key==='H10K')fn=ocean
  if(key==='H07F')return true // the second nova carries the full stroke
  if(key==='H11K'&&way===1)fn=garden
 }else if(way!=null&&key){
  if(/^H(07|10|11|13)[QWER]$/.test(key))fn=arts[key.slice(0,3)]
  if(key==='H13P'&&way&&e.duration===.3)fn=moon
 }
 if(!fn)return false
 if(e.depth&&!floor){
  // Let the persistent buff take over as the opening geometry folds away.
  if(e.type!=='cast'||!e.key.endsWith('R')||e.age<=.94)return true
  g.globalAlpha*=px((e.age-.94)/.26)
 }
 const p=v.actors.get(e.source)
 if(type==='cast'&&(!p||p.dead))return true
 const risk=v.risk||v.frame.threats?.length
 const local=e.source===v.me?.id
 if(risk){
  // Protect the floor underneath hostile telegraphs and cap combined cost.
  if(floor)return true
  low=true
  if(!local&&v.crowded){
   const q=v.actors.get(e.ally)
   if(q&&q.id===v.me?.id||e.links?.includes(v.me?.id))
    star(g,v.me.x-e.x,v.me.y-e.y-25,5,cream)
   return true
  }
  g.globalAlpha*=.44
 }
 const t=v.reduced?Math.min(.26,e.life*.56):e.age,k=t/e.life
 g.globalAlpha*=px((e.life-e.age)/Math.min(.31,.44*e.life))
 fn(g,e,v,p,floor,low,t,k)
 return true
}
