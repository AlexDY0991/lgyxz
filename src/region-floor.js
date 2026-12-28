import {arc,line,poly,dot,star,glowAt,tau,cos,sin} from './ink.js'

// Each axle on land13 is painted in a different perspective. Keep chains,
// sockets and teeth in the painting, turning just the brass escapement.
const axles=[[268,307,28,.55,-.14],[486,309,21,.63,.19],[542,418,31,.79,-.13]]
function wheel(g,t,r,speed){
 const metal=g.createLinearGradient(-r,-r,r,r)
 for(const [n,c] of [[0,'#573128'],[.26,'#cc9a5f'],[.44,'#61422d'],[.66,'#36706b'],[.85,'#a67849'],[1,'#392626']])metal.addColorStop(n,c)
 dot(g,0,0,r,'#09131bd9')
 arc(g,r,metal,2.6)
 g.rotate(t*speed)
 for(let i=0;i<24;i++){
  g.rotate(tau/24)
  if(i%3===0){
   line(g,[r*.18,0,r*.84,0],metal,2.8)
   line(g,[r*.28,-1,r*.74,-1],'#ffe6a477',.42)
  }
  g.fillStyle=metal;g.fillRect(r*.8,-1.1,r*.12,2.2)
 }
 arc(g,r*.78,metal,1.9)
 dot(g,0,0,r*.28,metal);dot(g,0,0,r*.18,'#182527')
 arc(g,r*.18,'#dfb06b',.6)
 dot(g,0,0,r*.08,metal)
}
function dial(g,t){
 // The foreshortened minute track was drawn around (443,308) on land69.
 for(let j=0;j<60;j++){
  const long=j%5===0
  line(g,[long?118:124,0,129,0],long?'#e3b175bf':'#ceba998c',long?1.1:.52)
  if(long)poly(g,[112,0,115,-1.8,118,0,115,1.8],'#ffe3a7be')
  g.rotate(tau/60)
 }
 for(const [r,a,c] of [[107,-.23*t,'#8edfff'],[68,.34*t+2,'#f5ca87']]){
  for(let i=0;i<3;i++){
   const b=a+i*tau/3,x=r*cos(b),y=r*sin(b)
   arc(g,r,c+'46',.62,b-.71,b+.71)
   arc(g,r,c+'aa',.83,b-.19,b+.19)
   glowAt(g,c,x,y,16,.47);star(g,x,y,4.2,'#fff8e7dc',b)
  }
 }
}
export function regionFloor(g,view){
 const s=view.scale,t=view.clock,id=view.zone.id
 if(id===13){
  for(const [x,y,r,h,speed] of axles){
   const [u,v]=view.screen(x,y)
   if(u<-s*r||v<-s*r||u>view.detail.W+s*r||v>view.detail.H+s*r)continue
   g.save();g.translate(u,v);g.scale(s,h*s);wheel(g,t,r,speed);g.restore()
  }
 }else if(id===70){
  g.save();g.translate(...view.screen(443,308));g.scale(s,s*.68);dial(g,t);g.restore()
 }else if(id===8&&!view.yule){
  for(const [x,y] of [[260,210],[450,170],[438,322],[536,289],[242,431],[161,337]]){
   const [u,v]=view.screen(x,y)
   glowAt(g,'#ffb657',u,v,s*18,.44+.06*sin(t*3+x))
  }
 }
}
