/** Telegraphs that resolve with Combat.expose. Never use this for stack,
 * support, light, or other mechanics that have their own rules. */
import {dialTicks} from './time-art.js'
import {S,dst} from './core.js'
import {expose} from './combat.js'
import {sink,PI,tau,px,shade,line,arc,poly,glowAt,star} from './ink.js'
const dark='#160f21',ivory='#fff4d9'
const progress=(h,t)=>px((t-h.start)/Math.max(.001,h.end-h.start))

export function imminent(list,me,skip=null){
 let next=null
 if(me&&!me.dead)for(const h of list||[]){
  if(h!==skip&&(h.cue||h.rift)&&(!next||h.end<next.end)&&expose(me,h))next=h
 }
 return next
}
export function clearance(h,me){
 // ray() treats a line of zero length as a point, without the normal margin.
 const margin=h.shape==='line'&&!dst(h,h.to)?0:me?.radius||0
 return {r:h.r+margin,inner:h.shape==='ring'?Math.max(0,h.inner-margin):0}
}
/** Outline in two tones. A dashed one keeps its dark line whole, so the shape
 * can be followed even where the ground has the colour of the dashes. */
function edge(g,c,w,dashes=null){
 g.strokeStyle=shade(dark,.8);g.lineWidth=w+2;g.stroke()
 if(dashes)g.setLineDash(dashes)
 g.strokeStyle=c;g.lineWidth=w;g.stroke()
 if(dashes){g.strokeStyle=shade(ivory,.5);g.lineWidth=w*.4;g.stroke()}
}
function capsule(g,len,r){
 g.beginPath()
 g.arc(len,0,r,-PI/2,PI/2)
 g.arc(0,0,r,PI/2,PI*1.5)
 g.closePath()
}
export function drawStrike(vis,h,g){
 const s=vis.scale,[x,y]=vis.screen(h),geo=clearance(h,vis.me)
 const r=geo.r*s,inner=geo.inner*s,rail=h.shape==='line'
 if(!rail&&(x+r<0||y+r<0||x-r>vis.W||y-r>vis.H))return
 const t=vis.warnTime,f=progress(h,t),hot=px(1-(h.end-t)/.32)
 const mine=h===vis.risk,c=h.c||'#ff6042',w=mine?2.1:1.4
 const quick=vis.reduced||vis.view.strained||vis.view.quality==='low'
 g.save();g.translate(x,y);g.scale(1,S);g.lineJoin='round'
 const held=h.follow&&(vis.frame.t<h.freeze)
 const dashes=held?[9,5]:null
 if(rail){
  const len=dst(h,h.to)*s
  g.rotate(Math.atan2((h.to.y-h.y)/S,h.to.x-h.x))
  capsule(g,len,r);sink(g,.22+.1*f)
  g.fillStyle=shade(c,.24+.14*f+.1*hot);g.fill();edge(g,c,held?w+.9:w,dashes)
  g.setLineDash([])
  // A single crossbar meets the end of the corridor at release.
  const nose=(len+2*r)*f-r
  const cross=Math.sqrt(Math.max(0,r*r-Math.max(0,-nose,nose-len)**2))
  line(g,[nose,-cross,nose,cross],shade(ivory,.9),2)
  const count=Math.max(1,Math.min(quick?4:9,Math.floor(len/32)))
  for(let i=0;i<count;i++){
   const a=len*(i+.5)/count,b=Math.min(r*.46,len*.36/count)
   line(g,[a-b,-b,a,0,a-b,b],shade(ivory,a<nose?.88:.36),h.cue==='rush'?3:1.6)
  }
  g.restore();return
 }
 const cone=h.shape==='cone',a=cone?PI/2-h.a-h.angle:-PI/2,b=cone?a+2*h.angle:a+tau
 g.beginPath()
 if(cone)g.moveTo(0,0)
 g.arc(0,0,r,a,b)
 if(inner){g.moveTo(inner,0);g.arc(0,0,inner,0,tau,true)}
 g.closePath();sink(g,.22+.1*f)
 if(quick)g.fillStyle=shade(c,.16+.15*f+.11*hot)
 else{
  const wash=g.createRadialGradient(0,0,inner,0,0,r)
  wash.addColorStop(0,shade(c,inner?.46:.09+.14*hot))
  wash.addColorStop(.68,shade(c,.16+.11*f))
  wash.addColorStop(1,shade(c,.46+.15*hot))
  g.fillStyle=wash
 }
 g.fill('evenodd');edge(g,c,held?w+.9:w,dashes);g.setLineDash([])
 // Keep the safe hole empty. Opposed clock hands meet on the outer rim.
 const span=(b-a)*f*.5
 for(const [l,u] of [[a,a+span],[b-span,b]])arc(g,r,ivory,1.8+hot,l,u)
 if(inner)arc(g,inner,'#93ffdb',1.6)
 if(h.rift)dialTicks(g,r,inner,f,quick)
 else if(!quick)arc(g,inner+(r-inner)*f,shade(c,.84),1.5,a,b)
 if(cone){
  g.rotate((a+b)/2)
  const d=r*.68,m=Math.min(10,d*h.angle*.6)
  line(g,[d-m,-m,d,0,d-m,m],shade(ivory,.76),2.1)
 }else{
  for(let i=0;i<4;i++){
   g.rotate(PI/2)
   const n=Math.min(9,(r-inner)*.33)
   poly(g,[r-1,-n*.45,r-1,n*.45,r-1-n,0],shade(ivory,.81))
  }
 }
 g.restore()
}
// Thin high-contrast marks above additive magic, including in reduced motion.
export function foreground(vis,g){
 const s=vis.scale,t=vis.warnTime
 g.save()
 for(const h of vis.frame.threats){
  // Keep the linked rings visible above allied magic. Do not turn solo
  // footprints or the three separate hour plates into a group call.
  if((h.share||h.shape==='soak')&&h.need>1&&t<h.end){
   const [x,y]=vis.screen(h),r=h.r*s
   g.save();g.translate(x,y+r*S)
   for(const dx of [-4,4]){
    g.save();g.translate(dx,0)
    arc(g,6,dark,5);arc(g,6,'#ffe69c',2.3);g.restore()
   }
   g.restore()
  }
  if(h.cue!=='arc'||h.end-t>.44)continue
  const [x,y]=vis.screen(h),u=px((h.end-t)/.44),v=vis.reduced?0:u*u*s
  const X=x+22*v,Y=y-112*v
  if(!vis.reduced)line(g,[X+8*s,Y-36*s,X,Y],shade(h.c,.8),3)
  glowAt(g,h.c,X,Y,16*s,.92);star(g,X,Y,5*s,ivory,0)
 }
 const h=vis.risk
 if(h){
  const [x,y]=vis.screen(vis.me),r=Math.min(34,Math.max(15,s*10)),k=progress(h,t)
  const c=h.c||'#ff6042'
  g.translate(x,y);g.scale(1,S)
  // The outer pair counts down the next hit. Use the same collision
  // test as the inner pair, leaving safe holes and support circles alone.
  const next=imminent(vis.frame.threats,vis.me,h)
  for(const side of [0,PI]){
   if(next){
    g.beginPath();g.arc(0,0,r+8,side-.78,side+.78);edge(g,next.c||'#ff6042',2.8)
    arc(g,r+8,ivory,1.6,side-.78,side-.78+1.56*progress(next,t))
   }
   g.beginPath();g.arc(0,0,r,side-.78,side+.78);edge(g,c,2.8)
   arc(g,r,ivory,1.6,side-.78,side-.78+1.56*k)
  }
  if(h.end-t<=.32){
   g.beginPath();g.moveTo(-5,r+10);g.lineTo(0,r+4);g.lineTo(5,r+10);edge(g,ivory,2)
  }
 }
 g.restore()
}
