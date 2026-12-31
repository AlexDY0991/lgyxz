// Ground pass only. The shared danger outline owns both safe boundaries.
// Decorations follow the original cast and never decide a hit.
import {S,dst} from './core.js'
import {line,poly,arc,dot,px,shade} from './ink.js'
import {clearance} from './telegraph.js'
import {wreckRole,wreckSwing} from './wreck.js'
const {PI,cos,sin}=Math,tau=2*PI
function wake(g,s,t,dead,cheap){
 if(dead){
  if(t>=1)return
  g.globalAlpha=1-t**5
  const r=(6+13*Math.sqrt(t))*s
  for(let j=0;j<3;j++){
   const size=r*(1-j*.24)
   g.beginPath()
   for(let i=0;i<38;i++){
    const a=i*tau/38,b=size*(1+.12*cos(5*a)+.08*sin(9*a))
    g.lineTo(cos(a)*b,sin(a)*b*.83)
   }
   g.fillStyle=['#305359a0','#122930e8','#061c23dc'][j];g.fill()
  }
  for(let i=0;i<6;i++){
   const a=i*.99+.08*cos(i*8)
   arc(g,r*(.73+.15*cos(i*3)+t*.44),'#abdcd9dc',Math.max(1,s*.44),a,a+.53)
   if(cheap)continue
   const rr=r*(.91+.12*sin(i*2.3))
   arc(g,rr,'#7cabaa9c',s*.52,a-.35,a)
   for(let j=0;j<4;j++){
    const d=a+j*.18,b=rr+sin(t*PI)*s*(1+j*1.6)
    dot(g,b*cos(d),b*sin(d),s*(1-.17*j),'#082430bc')
    dot(g,b*cos(d),b*sin(d)-s*.41,s*(.52-.11*j),'#c6efe2b0')
   }
  }
 }else if(!cheap){
  for(const side of [-1,1]){
   const d=(t*1.52+(side+1)*.27)%1
   g.save();g.translate(side*s*8,s*2)
   if(d<.42)line(g,[0,(d-.42)*20*s,0,(d-.42)*20*s-2*s],'#b4e1d3b0',1.3)
   else arc(g,(d-.42)*6*s,shade('#cdf7ef',1-d),1)
   g.restore()
  }
 }
}
function tow(g,s,h,me,p,hit,cheap){
 const c=clearance(h,me),r=(c.r+c.inner)*s*.5,w=(c.r-c.inner)*s
 if(!hit){
  const n=cheap?24:44,d=PI*r/n
  g.rotate(p*p*1.85)
  for(let j=0;j<n;j++){
   g.rotate(tau/n)
   g.beginPath();g.ellipse(r,0,Math.min(w*.13,d*(j%2?.26:.49)),d*1.24,0,0,tau)
   g.strokeStyle='#10283398';g.lineWidth=3.1;g.stroke()
   g.strokeStyle=j%2?'#a1cedb':'#decfa5';g.lineWidth=1.2;g.stroke()
  }
  return
 }
 g.globalAlpha=1-p*p
 g.rotate(1.85+p*tau)
 for(let i=0;i<3;i++){
  g.rotate(tau/3)
  const a=r+w*(.11-p*.23)
  arc(g,a,'#1737409c',s*6,-1.7,0)
  arc(g,a+s*2,'#afe2dfdd',s*1.6,-1.34,0)
  arc(g,a-s*3,'#dbfff4ab',s*.65,-.94,-.25)
  if(!cheap)for(let j=0;j<19;j++){
   const k=j*.09,b=a+sin(j*23)*w*.21
   dot(g,b*cos(k),-b*sin(k),(1+.71*sin(3*j))*s,'#e3fff4cc')
  }
 }
}
function fracture(g,s,h,p,hit,cheap){
 const length=dst(h,h.to)*s
 if(!length)return
 g.rotate(Math.atan2((h.to.y-h.y)/S,h.to.x-h.x))
 const n=36,k=length/n
 g.globalAlpha=hit?1-p*p:.46+p*.39
 const count=hit?Math.min(n,Math.ceil(n*p*4)+2):n
 const pts=[0,0]
 for(let j=1;j<=count;j++){
  const x=(j+(j===n?0:.45*sin(j*4.1)))*k
  const y=s*(2.9*sin(j*1.68)+1.84*cos(j*3.53)+1.24*sin(j*.39)),sign=sin(j*1.25)>0?-1:1
  pts.push(x,y)
  if(cos(j*3.77)>.41){
   const tip=x+(2+4*cos(j*7.2))*s,z=sign*(9+5*sin(j*4.61))*s
   poly(g,[x,y,tip,z,tip-1.3*s,z*.74,tip+(2+4*sin(j))*s,z*.67,x+(hit?3:1)*s,y],'#342122')
   if(!cheap&&hit){
    const h=y+sign*14*s*sin(p*PI)
    poly(g,[x,h,x-6*s,h+5*s*sign,x-3*s,h-s*sign],j%2?'#e4b57d':'#825234')
   }
  }
 }
 const lip=[]
 for(let i=0;i<pts.length;i+=2)lip.push(pts[i],pts[i+1]+s*(hit?2.5:.69)*(1.19+cos(i*1.89)))
 if(hit)line(g,lip,'#dea065',s*1.65)
 line(g,pts,'#231817',s*(hit?3:1.6))
 const fissure=pts.slice()
 for(let i=lip.length-2;i>=0;i-=2)fissure.push(lip[i],lip[i+1])
 poly(g,fissure,'#140e11')
 line(g,lip,hit?'#8a5236':'#ffcc8a',s*(hit?1:.53))
}
export function wreckFloor(v,g){
 const {units,zone,threats}=v.frame,s=v.scale
 const cheap=v.view.strained||v.view.quality==='low'||v.reduced
 let keep=null
 for(const u of units){
  const role=wreckRole(zone,u)
  if(!role||u.gone)continue
  if(role==='soaked'){
   const [x,y]=v.screen(u)
   if(x<-20*s||y<-20*s||x>v.W+20*s||y>v.H+20*s||v.reduced)continue
   const age=v.time-(v.view.actors.get(u.id)?.fellAt??NaN)
   if(u.dead&&!Number.isFinite(age))continue
   g.save();g.translate(x,y);g.scale(1,S)
   wake(g,s,u.dead?age/1.42:v.time+u.id*.37,u.dead,cheap)
   g.restore()
   continue
  }
  const h=wreckSwing(u,threats,v.lastAnchor)
  if(!h)continue
  keep=h
  const hit=u.pose==='slam'
  if(hit&&v.reduced)continue
  const p=hit?px(u.phase||0):px((v.warnTime-h.start)/Math.max(.001,h.end-h.start))
  const [x,y]=v.screen(h)
  g.save();g.translate(x,y);g.scale(1,S)
  if(h.shape==='ring')tow(g,s,h,v.me,v.reduced?0:p,hit,cheap)
  else fracture(g,s,h,p,hit,cheap)
  g.restore()
 }
 v.lastAnchor=keep
}
