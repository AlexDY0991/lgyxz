/**
 * Ultimates with a picture of their own, drawn over the shared rings and
 * bursts of sorcery.js. Coordinates are map units around the event; `floor`
 * passes lie under the actors, the others over them. `kit` lends the brushes.
 */
import {S,U,lerp} from './core.js'
import {tau,PI,sin,cos,px,out,wrap,glowAt as light,shade as col,line,arc,star,poly,dot} from './ink.js'

/** Keys whose repeated bursts keep quiet: the storm itself is the picture. */
export const calm=new Set(['H08R','H13R'])
const swell=(k,a,b)=>px(k/a)*px((1-k)/b)

/** 永冬风暴: driving snow over a ring of ice that grows, then shatters. */
function storm(g,t,k,P,R,floor,low,{r}){
 const on=swell(k,.07,.12)
 if(floor){
  g.save();g.scale(1,S)
  const h=g.createRadialGradient(0,0,0,0,0,R)
  h.addColorStop(0,col('#dff4ff',.1*on));h.addColorStop(.75,col(P[0],.2*on));h.addColorStop(1,col(P[0],0))
  dot(g,0,0,R,h)
  // Frost feathers creeping out from the centre.
  for(let i=0;i<(low?9:15);i++){
   const a=i*tau/15+r(i)*.3,L=R*(.6+.38*r(i+3))*out(px(t*1.7))
   line(g,[0,0,cos(a)*L,sin(a)*L],col(P[1],.34*on),.5)
   for(let j=1;j<5;j++){
    const d=L*j/5,w=L*.13*(1-j/6)
    for(const s of [-1,1])line(g,[cos(a)*d,sin(a)*d,cos(a)*d+cos(a+s*.8)*w,sin(a)*d+sin(a+s*.8)*w],col(P[2],.32*on),.3)
   }
  }
  g.restore();return
 }
 // Crystals round the rim, back row first so the near ones overlap.
 const n=low?9:14,list=Array.from({length:n},(_,i)=>i*tau/n+r(i+40)*.25).sort((a,b)=>sin(a)-sin(b))
 for(const [i,a] of list.entries()){
  const rise=out(px((t-.12-r(i)*.5)*3.4))*px((1-k)*11),d=R*(.8+.17*r(i+9)),x=cos(a)*d,y=sin(a)*d*S
  if(rise<=0)continue
  const h=(15+15*r(i+17))*rise,w=2.6+2*r(i+23),lean=cos(a)*h*.24
  light(g,P[0],x,y-h*.3,w*4.2,.34)
  poly(g,[x-w,y,x+lean-w*.2,y-h*.82,x+lean,y-h,x+w*.1,y+1],col(P[1],.62))
  poly(g,[x+w*.1,y+1,x+lean,y-h,x+lean+w*.4,y-h*.74,x+w,y-.4],col(P[0],.72))
  line(g,[x+w*.1,y,x+lean,y-h],col(P[2],.85),.34)
 }
 g.save();g.globalAlpha*=on
 // Two sheets of wind, then the snow they carry.
 for(let j=0;j<(low?3:6);j++){
  const f=wrap(t*.75+j/6,1),y=(r(j+60)*1.5-.75)*R*S-16,x=lerp(R*1.15,-R*1.15,f),a=sin(f*PI)
  g.save();g.translate(x,y);g.scale(1,.16);light(g,P[1],0,0,R*.62,.2*a);g.restore()
 }
 for(let i=0;i<(low?46:125);i++){
  const f=wrap(r(i)+t*(1.15+.8*r(i+7)),1),a=r(i+11)*tau,d=Math.sqrt(r(i+19))*R
  const h=(1-f)*62,x=cos(a)*d+(1-f)*30-8,y=sin(a)*d*S-h,s=.35+.6*r(i+29),b=px(f*6)*px((1-f)*9)
  line(g,[x,y,x+2.3*s,y-5.2*s],col(i%4?P[1]:P[2],.72*b),.34+.4*s)
  if(i%9===0)star(g,x,y,1.5*s+.6,col(P[2],.85*b),t*2+i)
 }
 g.restore()
}

/** 断岳: the blade lands, and the ground opens along its line. */
function sunder(g,e,t,k,P,floor,low,{r,plume}){
 const a=PI/2-(e.a||0),L=5.4*U,z=e.salt,open=out(px((t-.1)*4.6)),fade=px((1-k)*2.4)
 if(t<.1)return
 const jag=i=>(r(z+i*5)-.5)*8*sin(PI*Math.min(1,i/11)),reach=L*open
 const crack=Array.from({length:13},(_,i)=>[reach*i/12,jag(i)])
 g.save()
 if(floor){
  g.scale(1,S);g.rotate(a);g.save();g.globalCompositeOperation='source-over'
  const flat=crack.flat(),lips=[...flat]
  for(let i=12;i>=0;i--)lips.push(crack[i][0],crack[i][1]+10*sin(PI*(i+.6)/12.6)*(.7+.6*r(z+i))+.4)
  poly(g,lips,col('#140806',.86*fade))
  for(let i=2;i<12;i+=2)for(const s of [-1,1]){
   if(low&&s>0)continue
   const [x,y]=crack[i],l=(9+19*r(z+i*7+s))*open,v=y+(s>0?7:0)
   // Side cracks taper: a wedge, not a twig.
   poly(g,[x-2.4,v,x+l*.5,v+s*l*.36,x+l*1.05,v+s*l*.62,x+l*.42,v+s*l*.5,x+2.4,v],col('#170a07',.84*fade))
  }
  g.restore()
  // Heat left in the cut, dying last.
  const hot=px((1-k)*1.7)
  light(g,P[0],reach*.55,2,reach*.6,.5*hot,15)
  line(g,crack.flatMap(([x,y],i)=>[x,y+5*sin(PI*i/12)]),col(P[0],.95*hot),4.4)
  line(g,crack.flatMap(([x,y],i)=>[x,y+5*sin(PI*i/12)]),col(P[1],.95*hot),1.9)
  line(g,crack.flatMap(([x,y],i)=>[x,y+5*sin(PI*i/12)]),col(P[2],.9*hot),.6)
  g.restore();return
 }
 for(let i=1;i<(low?8:13);i++){
  const f=i/13,born=.1+f*.2,q=px((t-born)/.62)
  if(q<=0||q>=1)continue
  const d=L*f,X=cos(a)*d-sin(a)*jag(i),Y=(sin(a)*d+cos(a)*jag(i))*S,h=(19+22*r(z+i))*out(px(q*4))*(1-q*q)
  light(g,P[0],X,Y-h*.4,13,.62*(1-q),h*1.1)
  if(!low)plume(g,X,Y-h*.5,19,17+12*q,r(i)*PI,z+i,i%2?P[0]:P[1],.8*(1-q))
  g.save();g.globalAlpha*=.8
  // Quenched iron: orange flakes spin edge-on, then cool to red.
  // Fast sparks leave a tapered trail tangent to their ballistic arc.
  const life=1-q
  for(const side of [-1,1]){
   const seed=z+i*17+side*3,w=1.1+1.6*r(seed),heat=px(1-q*1.32)
   const dx=-sin(a)*side*(11+19*r(seed+2)),dy=cos(a)*S*side*19
   const H=21+r(seed+4)*28,u=X+q*dx,v=Y+dy*q-4*H*q*life
   g.save();g.translate(u,v);g.rotate(side*q*6+i)
   g.scale(.28+.72*Math.abs(cos(q*11+i)),1)
   g.globalCompositeOperation='source-over'
   poly(g,[-w,.7*w,-.6*w,-2.3*w,.94*w,-.3*w,.3*w,1.8*w],col(heat>.52?'#ff9220':'#b63213',px(life*3)))
   poly(g,[-.6*w,-2.3*w,.94*w,-.3*w,0,.7*w],col('#fff3b1',heat))
   g.restore()
   for(let j=0;j<(low?1:3);j++){
    const vx=dx*(1.3+r(seed+10+j)),vy=dy+15*sin(seed+j),rise=H*(.57+r(seed+5+j))
    const x=X+vx*q,y=Y+vy*q-4*rise*q*life
    g.save();g.translate(x,y);g.rotate(Math.atan2(vy-4*rise*(1-2*q),vx))
    poly(g,[-(5+8*r(seed+j))*life,0,0,-.52,.85,0,0,.52],col('#ff6814',life))
    line(g,[-3*life,0,.75,0],col('#fff7b4',life),.55);g.restore()
   }
  }
  g.restore()
 }
 // The falling edge itself: one bright vertical cut.
 if(t<.34){
  const q=(t-.1)/.24,x=cos(a)*L*.42,y=sin(a)*L*.42*S
  g.globalAlpha*=1-q;light(g,P[1],x,y-14,40,.7,46)
  poly(g,[x-3.2,y-62,x+1,y-66,x+4.5*(1-q),y-8,x,y+6],col(P[2],.95))
 }
 g.restore()
}

/** 曙光领域: a low sun rises behind her and walks with her. */
function dawnfield(g,t,k,P,R,floor,low,{r}){
 const on=swell(k,.05,.13),first=px(1-t/.9)
 g.save()
 if(floor){
  g.globalAlpha*=on;g.scale(1,S)
  const h=g.createRadialGradient(0,0,0,0,0,R)
  h.addColorStop(0,col(P[1],.2));h.addColorStop(.7,col(P[0],.1));h.addColorStop(1,col(P[0],0))
  dot(g,0,0,R,h);arc(g,R*out(px(t*3)),col(P[1],.62),.8);arc(g,R*.94*out(px(t*3)),col(P[2],.3),.4)
  // Long and short rays, turning like a slow sundial.
  g.rotate(t*.22)
  for(let i=0;i<24;i++){
   const a=i*tau/24,l=R*(i%2?.8:.93)*out(px(t*2.6)),w=i%2?.012:.026
   poly(g,[cos(a)*R*.42,sin(a)*R*.42,cos(a-w)*l*.8,sin(a-w)*l*.8,cos(a)*l,sin(a)*l,cos(a+w)*l*.8,sin(a+w)*l*.8],col(P[1],i%2?.3:.48))
  }
  g.restore();return
 }
 g.globalAlpha*=on
 // Shafts of light: tall at the first breath, then a faint colonnade.
 for(let i=0;i<(low?5:8);i++){
  const a=i*tau/8+t*.16,x=cos(a)*R*.86,y=sin(a)*R*.86*S,h=36+62*first+6*sin(t*2+i)
  const f=g.createLinearGradient(0,y-h,0,y);f.addColorStop(0,col(P[1],0));f.addColorStop(1,col(P[1],.2+.45*first))
  poly(g,[x-3.2,y-h,x+3.2,y-h,x+2,y,x-2,y],f)
  light(g,P[1],x,y,6,.42)
 }
 if(first>0){light(g,P[1],0,-16,34*(1.5-first),.6*first);arc(g,46*(1.1-first),col(P[2],.7*first),1.2)}
 for(let i=0;i<(low?12:32);i++){
  const f=wrap(r(i)+t*(.3+.3*r(i+5)),1),a=i*2.4+t*.3,d=R*.88*Math.sqrt(r(i+13))
  const x=cos(a)*d,y=sin(a)*d*S-f*42
  star(g,x,y,(.8+1.3*r(i+3))*sin(PI*f),col(i%3?P[1]:P[2],.85*sin(PI*f)),t+i)
 }
 g.restore()
}

const camellia=(g,x,y,s,P,open,turn)=>{
 g.save();g.translate(x,y);g.scale(s*open,s*open*.62);g.rotate(turn)
 g.globalCompositeOperation='source-over'
 for(let ringN=0;ringN<3;ringN++){
  const n=6-ringN,d=1.05-ringN*.33,w=.66-ringN*.14
  for(let i=0;i<n;i++){
   g.save();g.rotate(i*tau/n+ringN*.6)
   g.beginPath();g.ellipse(d*.62,0,d*.62,w*.62,0,0,tau);g.fillStyle=ringN===0?col(P[0],.95):ringN===1?col('#dc4a62',.96):col(P[1],.98);g.fill()
   g.strokeStyle=col('#ffdfe0',.42);g.lineWidth=.05;g.stroke();g.restore()
  }
 }
 for(let i=0;i<7;i++)dot(g,cos(i*.9)*.17,sin(i*.9)*.17,.085,'#ffd873')
 g.restore()
}
/** 不落花城: a hedge of camellias round the keep, petals circling inside. */
function garden(g,t,k,P,R,floor,low,{r}){
 const on=swell(k,.05,.1)
 g.save()
 if(floor){
  g.globalAlpha*=on;g.scale(1,S)
  const h=g.createRadialGradient(0,0,R*.3,0,0,R);h.addColorStop(0,col(P[0],.07));h.addColorStop(.9,col(P[0],.25));h.addColorStop(1,col(P[0],0))
  dot(g,0,0,R,h);arc(g,R*.98,col(P[1],.75),1);arc(g,R*.9,col(P[2],.28),.4)
  // A five-petalled seal.
  g.rotate(-t*.12)
  for(let i=0;i<5;i++){
   g.rotate(tau/5);g.beginPath();g.moveTo(0,0)
   g.bezierCurveTo(R*.3,-R*.36,R*.78,-R*.3,R*.8,0);g.bezierCurveTo(R*.78,R*.3,R*.3,R*.36,0,0)
   g.strokeStyle=col(P[1],.4);g.lineWidth=.5;g.stroke()
  }
  g.restore();return
 }
 const n=low?9:13,ringOf=Array.from({length:n},(_,i)=>i*tau/n).sort((a,b)=>sin(a)-sin(b))
 for(const a of ringOf){
  const i=Math.round(a/tau*n),grow=out(px((t-.05-r(i)*.3)*3.2))*px((1-k)*12)
  if(grow<=0)continue
  const x=cos(a)*R*.95,y=sin(a)*R*.95*S,h=7+5*r(i+4)
  light(g,P[0],x,y-h*.5,10,.42*grow)
  g.save();g.globalCompositeOperation='source-over'
  line(g,[x,y,x+sin(t*1.6+i)*.8,y-h*grow],col('#2f5b3c',.95),1.3)
  for(const s of [-1,1])poly(g,[x,y-h*.35*grow,x+s*4.6*grow,y-h*.72*grow,x+s*1.4*grow,y-h*.15*grow],col(s>0?'#3f7a4c':'#2c5e3c',.95))
  g.restore()
  camellia(g,x+sin(t*1.6+i)*.8,y-h*grow,3.6+1.3*r(i+8),P,grow,i)
 }
 g.globalAlpha*=on;g.globalCompositeOperation='source-over'
 for(let i=0;i<(low?14:38);i++){
  const f=wrap(r(i)+t*(.16+.14*r(i+3)),1),a=r(i+6)*tau+t*(.9+.5*r(i+2)),d=R*(.35+.6*r(i+9))
  const x=cos(a)*d,y=sin(a)*d*S-4-f*34,s=1.1+1.1*r(i+12),b=sin(PI*f)
  g.save();g.translate(x,y);g.rotate(a*2+t*2);g.scale(1,.35+.6*Math.abs(sin(t*3+i)))
  g.beginPath();g.ellipse(0,0,s*1.5,s*.85,0,0,tau);g.fillStyle=col(i%3?P[1]:P[0],.92*b);g.fill();g.restore()
 }
 g.restore()
}

/** Bubbles and a curl of tide under 苏音's encore. */
function tide(g,t,k,P,R,floor,low,{r}){
 if(floor)return
 const on=swell(k,.05,.4)
 g.save();g.globalAlpha*=on
 for(let i=0;i<(low?10:26);i++){
  const f=wrap(r(i)+t*(.34+.3*r(i+5)),1),a=i*2.4,d=R*(.15+.8*Math.sqrt(r(i+7))),s=1.2+2.6*r(i+3)
  const x=cos(a)*d+sin(t*3+i)*2,y=sin(a)*d*S-f*58,b=sin(PI*f)
  g.save();g.translate(x,y);arc(g,s,col('#9ff0ff',.75*b),.45);arc(g,s*.72,col('#ffffff',.8*b),.5,3.6,4.7);light(g,'#6fd9ff',0,0,s*1.7,.24*b);g.restore()
 }
 g.restore()
}

/** A luminous butterfly; `open` 0..1 is how far the wings are spread. */
export function butterfly(g,x,y,open,P,i){
 g.save();g.translate(x,y);g.rotate(sin(i*2.1)*.5)
 light(g,P[i%2],0,0,9,.5)
 for(const s of [-1,1]){
  g.save();g.scale(s*open,1)
  g.beginPath();g.moveTo(0,.4);g.bezierCurveTo(1.6,-7.5,8.4,-8,7.6,-3.4);g.bezierCurveTo(7.2,-.8,3,.8,0,.8)
  g.bezierCurveTo(3.4,.8,6,2.6,4.7,5.2);g.bezierCurveTo(3.4,7.2,.9,4,0,1.4);g.closePath()
  g.fillStyle=col(P[i%2],.82);g.fill();g.strokeStyle=col(P[2],.9);g.lineWidth=.42;g.stroke()
  dot(g,4.9,-3.8,1.15,col(P[2],.85));dot(g,2.9,3.2,.7,col(P[2],.8));g.restore()
 }
 line(g,[0,-1.8,0,3.4],P[2],.8);g.restore()
}
/** 都到我身后: a planted tower shield, and the ground it shelters lit gold. */
function bulwark(g,e,t,k,P,floor,low,{shield}){
 const a=PI/2-e.a,on=out(px(t*5))*px((1-k)*6),R=6*U
 if(floor){
  g.save();g.scale(1,S);g.rotate(a+PI);g.globalAlpha*=on
  const h=g.createRadialGradient(0,0,0,0,0,R+1)
  h.addColorStop(0,col(P[1],.34));h.addColorStop(.8,col(P[0],.16));h.addColorStop(1,col(P[1],.3))
  g.beginPath();g.moveTo(0,0);g.arc(0,0,R,1.45-PI,PI-1.45);g.closePath();g.fillStyle=h;g.fill()
  // Match the planted six-unit shelter, including its protected base.
  const span=PI-1.45
  arc(g,R,col(P[2],.8),.7,-span,span)
  for(const s of [-1,1])line(g,[14*cos(span),s*14*sin(span),R*cos(span),s*R*sin(span)],col(P[1],.6),.6)
  arc(g,14,P[1],1,span,tau-span)
  for(let i=-4;i<=4;i++){
   const b=i*.35
   arc(g,R-3,col(P[1],.74),1.8,b-.13,b+.13)
   dot(g,(R-3)*cos(b),(R-3)*sin(b),.89,P[2])
  }
  // Chevrons walk outward: this way, behind me.
  for(let i=0;i<(low?1:2);i++){
   const d=R*(low?.46:wrap(i/2+t*.28,1)),w=d*.32
   line(g,[d-w*.35,-w,d,0,d-w*.35,w],col(P[2],.5*px(d/20)*px((R-d)/16)),.9)
  }
  g.restore();return
 }
 g.save();g.translate(23*cos(a),23*S*sin(a)-4-50*(1-out(px(t*6))));g.scale(1.3,1.42);g.globalAlpha*=on*(t<.35?1:.72)
 shield(g,P,t*.2,false);g.restore()
 if(t<.4)for(let i=0;i<(low?6:14);i++){
  const b=i*2.4,d=24*out(t/.4)
  dot(g,23*cos(a)+cos(b)*d,(23*sin(a)+sin(b)*d)*S-5*sin(t/.4*PI),1.3*(1-t/.4),col(P[1],.8))
 }
}
/** 空位: four corners closing on the marked foe, and a hoop over its head. */
function openShot(g,t,k,P,floor){
 const on=out(px(t*4))*px((1-k)*9),R=17+22*(1-out(px(t*3)))
 g.save();g.globalAlpha*=on
 if(floor){
  g.scale(1,S);g.rotate(t*.8)
  arc(g,R*.8,col(P[1],.35),.5)
  for(let i=0;i<4;i++){g.rotate(PI/2);arc(g,R,col(P[2],.95),1.5,-.42,.42);line(g,[R-5,0,R+3,0],col(P[1],.9),1)}
 }else{
  const y=-37-2*Math.abs(sin(t*3.4))
  light(g,P[0],0,y,13,.6);g.translate(0,y)
  // The two halves close as the six-second opening runs out.
  for(const s of [-1,1]){
   const x=s*(4+6*(1-k))
   line(g,[x,-5,s*3,0,x,5],P[1],1.4)
  }
  poly(g,[0,-5,2.4,0,0,6,-2.4,0],P[2])
 }
 g.restore()
}
/** 冰桥: a slab of ice racing out along the line, frost rising off its edges. */
function icebridge(g,t,k,P,x,y,floor,low,{r}){
 const go=out(px(t*3.2)),on=px((1-k)*7),L=Math.hypot(x,y/S)*go,a=Math.atan2(y/S,x),w=16
 g.save();g.globalAlpha*=on
 if(floor){
  g.scale(1,S);g.rotate(a);const top=[],low2=[]
  for(let i=0;i<=12;i++){const d=L*i/12;top.push(d,-w-3*r(i));low2.unshift(d,w+3*r(i+20))}
  const h=g.createLinearGradient(0,-w,0,w);h.addColorStop(0,col(P[2],.62));h.addColorStop(.25,col(P[1],.4));h.addColorStop(.75,col(P[0],.36));h.addColorStop(1,col(P[2],.5))
  poly(g,top.concat(low2),h)
  line(g,top,col(P[2],.95),1);line(g,low2,col(P[2],.8),.7)
  for(let i=0;i<9;i++){const d=L*(i+.4)/9,s=i%2?1:-1;line(g,[d,s*w,d+7*r(i),s*w*.3,d+16*r(i+3),-s*w*(.2+.5*r(i+6))],col(P[2],.6),.45)}
  // Direction of travel, with small lights running between the two rails.
  if(L>36)for(let i=0;i<3;i++){
   const f=low?(i+.55)/3:wrap(t*.31+i/3,1)
   const d=6+(L-12)*f
   line(g,[d-4,-6,d+2,0,d-4,6],col(P[2],.9*sin(f*PI)),1.6)
  }
 }else{
  const c=cos(a),s=sin(a)
  for(let i=0;i<(low?4:10);i++){
   const d=L*r(i+30),side=(i%2?1:-1)*(w+2),X=c*d-s*side,Y=(s*d+c*side)*S,h=(5+9*r(i+50))*go
   poly(g,[X-1.7,Y,X-.3,Y-h,X+1.9,Y+.5],col(P[i%3?1:2],.75))
   if(i%3===0){const f=wrap(t*.6+r(i),1);star(g,X,Y-22*f,1.5,col(P[2],.9*(1-f)),t+i)}
  }
 }
 g.restore()
}
/** 合唱: one song strung between two people, notes crossing both ways. */
function duet(g,t,k,P,x,y,floor,low,{ribbon,curve,note}){
 const on=px(t*3)*px((1-k)*9),d=Math.hypot(x,y)
 g.save();g.globalAlpha*=on
 if(floor)for(const [X,Y] of d>8?[[0,0],[x,y]]:[[0,0]]){g.save();g.translate(X,Y);g.scale(1,S);arc(g,13+sin(t*4),col(P[1],.75),1);arc(g,17,col(P[0],.4),.5,t,t+4.4);g.restore()}
 else if(d>8){
  const nx=-y/d,ny=x/d,at=(f,s)=>{const w=s*sin(f*PI*3+t*4)*5*sin(f*PI);return [x*f+nx*w,y*f+ny*w-16-9*sin(f*PI)]}
  for(const s of [-1,1])ribbon(g,curve(low?12:22,f=>at(f,s)),s>0?2.6:1.8,P,.85,.5,s+2)
  for(const s of [-1,1]){
   const f=low?.31:wrap(t*.42,1),q=at(s>0?f:1-f,s)
   note(g,q[0],q[1]-3,2.7,P,t+s)
   if(!low){
    const z=at(s>0?px(f-.09):px(1.09-f),s)
    star(g,z[0],z[1],2.6,P[2],t)
   }
  }
 }
 g.restore()
}
/** 收刀: a ring closing on the sheathed blade; when it shuts, the cut comes. */
function sheathe(g,t,k,P,floor,{glint}){
 g.save()
 if(floor){g.scale(1,S);arc(g,12+30*(1-k),col(P[1],.9),1.6);arc(g,12,col(P[2],.7),.6);light(g,P[0],0,0,30,.5*k)}
 else{
  g.translate(-12,-6);g.rotate(-.46)
  line(g,[0,0,16,0],'#9e281e',3.2)
  line(g,[0,-1,16,-1,28+6*k,0],P[2],.9)
  line(g,[16,-4,16,4],P[1],1.7)
  for(let i=0;i<3;i++)line(g,[2+i*4,-2,4+i*4,2],P[1],.85)
  glint(g,16+6*k,0,8+6*k,4+3*k,P,.46)
 }
 g.restore()
}
/** Draws the ultimate's own picture; true when the caller should stop there. */
export function ultimate(g,e,t,k,P,floor,low,kit,x=0,y=0){
 switch(e.key){
 case 'H08R':storm(g,t,k,P,4*U,floor,low,kit);return true
 case 'H09R':dawnfield(g,t,k,P,3.4*U,floor,low,kit);return true
 case 'H11R':garden(g,t,k,P,3.5*U,floor,low,kit);return true
 case 'H12R':sunder(g,e,t,k,P,floor,low,kit);return true
 case 'H01X':if(e.kit==='K01X')return true;bulwark(g,e,t,k,P,floor,low,kit);return true
 case 'H02X':openShot(g,t,k,P,floor);return true
 case 'H08X':icebridge(g,t,k,P,x,y,floor,low,kit);return true
 case 'H10X':duet(g,t,k,P,x,y,floor,low,kit);return true
 case 'H12X':sheathe(g,t,k,P,floor,kit);return true
 case 'H10R':tide(g,t,k,P,5*U,floor,low,kit);return false
 }
 return false
}
