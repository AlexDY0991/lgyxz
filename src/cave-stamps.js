// Older servers send a shared picture name for several cave attacks. Decode
// only the known combinations of cave, shape and size, on the client. A
// missed telegraph or an interrupted cast cannot fabricate an impact.
import {S} from './core.js'
import {sin,cos,PI,arc,line,shade,poly,dot,glowAt,px,out} from './ink.js'
export function caveEvent(e,z){
 if(!z||z<76||z>87)return e
 let mob
 if(e.type==='wave'&&e.to&&e.mob==='beam'){
  if((z===78||z===79)&&e.r===10)mob='fork'
  if(z>=86&&e.r===13)mob='pour'
 }else if(e.type==='slash'&&e.mob==='fan'&&Number.isFinite(e.a)){
  if(z<=77&&e.r===92)mob='slips'
  if(z>=80&&z<=82&&e.r===112)mob='gaze'
 }else if(e.type==='burst'){
  if(z>=83&&z<=85&&e.mob==='crate'&&e.r===78)mob='gong'
  if(z===79&&e.mob==='rush'&&e.source==null&&!e.key){
   if(e.r===40)mob='breach'
   if(e.r===128)mob='inhale'
  }
 }
 return mob?{...e,mob}:e
}

// Draw the contact on the map plane even when depth geometry is disabled.
// Leave pre-impact marks, hit timing and movement to the encounter.
export function caveFloor(g,e,k,x,y,low){
 const f=1-k,u=out(px(k*1.6)),r=e.r
 g.scale(1,S)
 switch(e.mob){
 case 'fork':case 'pour':{
  const d=Math.hypot(x,y/S),ice=e.mob==='fork'
  g.rotate(Math.atan2(y/S,x))
  if(ice){
   let a=0,b=0
   for(let j=1;j<=11;j++){
    const X=d*j/11,Y=j===11?0:sin(4*j+e.salt)*4
    line(g,[a,b,X,Y],shade('#58bfff',f*.46),5)
    line(g,[a,b,X,Y],shade('#efffff',f),1.3)
    if(j%2)line(g,[X,Y,X+5,Y>0?-r:r],shade('#8ce6ff',f),.88)
    a=X;b=Y
   }
  }else{
   for(let j=0;j<7;j++){
    const y=(j-3)*3
    line(g,[0,0,d*.4,y+sin(j+k*12)*3,d,y],shade(j%2?'#d38435':'#fff0a0',f*.53),2)
   }
   for(let j=0;j<(low?12:38);j++)dot(g,((j*.37+k)%1)*d,r*sin(j*17)*.89,.9,shade('#ffe499',f))
  }
  break
 }
 case 'slips':case 'gaze':{
  const lamp=e.mob==='gaze',a=PI/2-e.a
  g.rotate(a)
  for(let j=-8;j<=8;j++){
   const b=e.angle*j/8,c=lamp?'#ffca61':'#c4ecfa'
   const at=d=>[cos(b)*d*r,sin(b)*d*r]
   if(lamp)poly(g,[0,0,...at(.96),cos(b+.08)*r,sin(b+.08)*r],shade(c,.19*f))
   line(g,[...at(.18+.51*k),...at(.98)],shade(c,f*(j%2?.38:.69)),lamp?1.2:1.68)
  }
  arc(g,r,shade(lamp?'#ffe7a2':'#faffef',f*.8),1.3,-e.angle,e.angle)
  break
 }
 case 'gong':case 'inhale':{
  const gong=e.mob==='gong',inner=gong?24:46,c=gong?'#ffbc49':'#91eeff'
  for(const d of [r,inner])arc(g,d,shade(c,f*.72),1)
  for(let j=0;j<3;j++){
   const v=px(k*1.76-j*.21)
   if(!v||v===1)continue
   const d=inner+(r-inner)*(gong?v:1-v)
   arc(g,d,shade(c,(1-v)*.9),j===0?2.4:1.25)
  }
  break
 }
 case 'breach':
  glowAt(g,'#53bdff',0,0,r,.58*f)
  for(let i=0;i<(low?5:10);i++){
   const a=i*2.4
   line(g,[0,0,cos(a)*r*.53,sin(a)*r*.53,cos(a+.25)*r*u,sin(a+.25)*r*u],shade('#e3ffff',f),1.5)
  }
  arc(g,r,shade('#71d6ff',f),1.15)
 }
}
