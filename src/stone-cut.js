// Tiny projected cuts in HUD units. Keep the silhouettes readable at 1/2
// scale without a second WebGL pass, texture downloads or point lights.
import {glowAt,star,poly,line,px,tau,shade,sin,cos} from './ink.js'

const honey=['#551508','#972f05','#de5805','#ff9612','#ffc237','#ffe56e','#fff9b8','#ffffff']
const iris=['#190934','#321467','#5624ae','#8549ff','#b088ff','#cfc1ff','#c4f6ff','#ffffff']

function crystal(g,gem,turn){
 const {soul,rim,ink}=gem,palette=soul?iris:honey
 const cut=soul?[[0,-34],[16,-10],[14,9],[0,24]]:[[0,-24],[15,-15],[20,-2],[15,13],[0,21]]
 const n=soul?6:8
 const rings=cut.map(([r,h],j)=>Array.from({length:n},(_,i)=>{
  const a=i*tau/n+turn+(j%2?.31:0)
  return [r*sin(a),h+r*.31*cos(a)]
 }))
 const face=([x,y],[u,v],[a,b],value)=>{
  if((u-x)*(b-y)<=(v-y)*(a-x))return
  const p=[x,y,u,v,a,b],fill=palette[Math.max(0,Math.min(7,value))]
  poly(g,p,fill)
  line(g,[...p,x,y],fill,.86)
  line(g,[x,y,u,v],shade(rim,.44),.78)
 }
 g.lineJoin='round'
 for(let j=1;j<rings.length;j++){
  const upper=rings[j-1],lower=rings[j]
  for(let i=0;i<n;i++){
   const a=(i+.5)*tau/n+turn,b=(i+1)%n
   const spec=Math.pow(Math.max(0,cos(a+.78)),12)
   const brightness=2+cos(a)*1.4+sin(a*3+j*2)*1.7+spec*4
   face(upper[i],upper[b],lower[i],Math.floor(brightness+(j===1?1:-1)))
   face(lower[b],lower[i],upper[b],Math.floor(brightness+cos(a*5+j)*2))
  }
 }
 if(soul){
  // Pale flame enclosed in a dark amethyst, with two separate blades.
  for(const sign of [-1,1]){
   const point=[sign*25,-9,sign*22,11,sign*6,24]
   poly(g,point,ink)
   poly(g,[sign*25,-9,sign*11,8,sign*6,24],palette[3])
   line(g,[sign*25,-9,sign*16,12,sign*6,24],palette[5],1.8)
  }
  poly(g,[-1,14,-7,4,2,-7,0,-18,7,-6,-1,4,4,7],rim)
 }else{
  // Gold setting, split claws and a sun trapped under the table.
  for(const sign of [-1,1]){
   const claw=[0,24,sign*18,15,sign*25,-4,sign*15,9,0,19]
   poly(g,claw,ink)
   line(g,claw,rim,1.5)
  }
  star(g,0,1,13,rim)
 }
 g.globalCompositeOperation='lighter'
 glowAt(g,gem.fire,0,2,14,.91,16)
 star(g,-9,-14,6+3*cos(turn*3),'#ffffff',.28)
}

export function drawCut(g,gem,x,y,t,motion,danger,low,size){
 const {rim,fire,soul}=gem
 const beat=motion&&t>=0&&!danger?px(1-t/.49):0
 const hop=motion&&t>0&&t<.25?sin(t*12.57)*9:0
 const turn=motion&&!low?t*.83+Math.min(t,0)*4+.24:.24
 const lift=39+hop+(motion?sin(3*t)*2:0)
 g.save();g.translate(x,y);g.scale(size,size)
 if(t>=0){
  glowAt(g,'#0b0517',0,0,40,.98,10)
  if(!danger){
   g.globalCompositeOperation='lighter'
   glowAt(g,fire,0,-1,68+beat*30,.94,17+beat*10)
   glowAt(g,rim,0,-2,30,.73,5)
   g.beginPath();g.ellipse(0,-2,28,7,0,0,tau)
   g.strokeStyle=shade(rim,.7);g.lineWidth=1.3;g.stroke()
   const radius=25+(1-beat)*47
   if(beat){
    g.beginPath();g.ellipse(0,0,radius,radius*.32,0,0,tau)
    g.strokeStyle=shade(rim,beat);g.lineWidth=beat*2.6;g.stroke()
    const h=170*beat
    glowAt(g,fire,0,-h*.44,24,beat*.83,h)
    poly(g,[-7,0,0,-h,7,0],shade(rim,beat*.75))
    star(g,0,-3,beat*50,rim,Math.PI/2)
    if(!low)for(const dir of [-1,1]){
     const dx=dir*(1-beat)*62,dy=-beat*(1-beat)*290
     if(soul)line(g,[dx,dy,dx*.75,dy*.84],shade(rim,beat*.7),1.5)
     star(g,dx,dy,9*beat,rim,dir*.3)
    }
   }
   if(!low&&motion)for(let i=1;i<12;i++){
    const k=(t*.63+i*.618)%1,a=i*2.4
    const u=sin(a+t*.51)*(24+beat*26),v=-k*(84+44*beat)
    star(g,u,v,sin(k*Math.PI)*(i%3?2:4),rim,.28)
   }
  }
 }
 g.globalCompositeOperation='source-over'
 g.translate(0,-lift)
 const scale=(danger?.77:1.19)*(1+.16*beat)
 g.scale(scale,scale)
 glowAt(g,gem.ink,0,0,39,.96,44)
 g.globalCompositeOperation='lighter'
 glowAt(g,fire,0,0,53,.83,62)
 g.globalCompositeOperation='source-over'
 crystal(g,gem,turn)
 if(beat)star(g,10,-18,beat*19,'#ffffff',-.21)
 g.restore()
}

export function returning(g,gem,from,to,k,danger,big){
 g.save()
 g.globalCompositeOperation='lighter'
 const size=big?1:.72
 if(danger)g.globalAlpha*=.26
 for(let i=6;i>=0;i--){
  const q=px(k-i*.029),p=q*q*(3-2*q)
  const x=from[0]+p*(to[0]-from[0]),y=from[1]+p*(to[1]-from[1])-size*(34+p*28+74*sin(q*Math.PI))
  const r=(1-i/7)*px((1-k)*5)*size
  glowAt(g,gem.fire,x,y,25*r,.72)
  star(g,x,y,r*14,gem.rim,k*2.4)
 }
 g.restore()
}
