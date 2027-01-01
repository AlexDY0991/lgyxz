import {caveEvent,caveFloor} from './cave-stamps.js'
import {bindCue} from './fork-cues.js'
import {supportArt,supportLife} from './support-art.js'
import {styleArt,styleLife} from './style-art.js'
import {bladeArt,bladeLife,bindBlade} from './peiran.js'
import {spirits} from './apparitions.js'
import {contactStroke,locateContact,emberSeam,launchPoint} from './combat-strokes.js'
/**
 * Spell painting in projected map coordinates. The server supplies the actual
 * strike shape, timing and endpoints. Art has no access to saves or hit tests.
 * A stroke is a translucent ink wash with a separate hot leading edge.
 */
import { decal, painted, preloadDecals } from './decals.js'
import {plume} from './spindrift.js'
import {ultimate,calm,butterfly} from './ultimates.js'
import {knackArt,knackLife} from './knack-art.js'
import {wayFx,wayLife} from './wayside-art.js'
import {S,U,clamp,lerp,seedRng,manner} from './core.js'
import {tau,PI,sin,cos,px,out,wrap,makeCanvas,glowAt as light,shade as col,line,path,arc,star,poly,dot} from './ink.js'
const white='#fff6d8'
const sun=['#f95112','#ffb440','#fff5bd'], frost=['#2583f3','#73dcff','#efffff'],
 jade=['#04b994','#64f9be','#ecffd9'], sea=['#2469da','#5ee6ff','#e5fffa'],
 luna=['#3dbfbc','#85f3d8','#fcffd7'], night=['#6a35ef','#b286ff','#ffdefc'],
 lyre=['#df7226','#ffd071','#fff9d2'], blood=['#ea2a07','#ff7223','#ffeb93'],
 dawn=['#e09a12','#ffe08a','#fffbe6'], coral=['#e0507c','#ff9fc4','#e8fff9'], rose=['#c4263f','#ff8f9c','#fff0ea']
const other={F01:frost,F02:jade,F03:luna,F04:night,B01:jade,B02:night,B03:sea,B04:blood}
const gamut=[null,sun,frost,jade,sea,luna,night,lyre,frost,dawn,coral,rose,blood,['#9260ef','#7cf7da','#efffff']]
// Hero skills are keyed H01Q…H13R: the two digits pick the hero.
const heroOf=k=>typeof k==='string'&&/^[HK]\d\d/.test(k)?Number(k.slice(1,3)):0
// Monster strikes: each kind of attack reads differently at a glance.
const beasts={leap:['#7a2c12','#ff7a3c','#ffe0b8'],line:['#b45a08','#ffc247','#fff6c8'],rush:['#8a2f10','#ff8a3a','#ffe6c2'],
 fan:['#5a2fd8','#b58cff','#f4e8ff'],arc:['#1d6fd6','#7fe4ff','#f0ffff'],heal:jade,slash:['#a31c10','#ff5a34','#ffe1c0']}
export const hues=h=>gamut[manner(h)]||sun
function family(e){
 if(e.key==='H10P'&&e.type==='beam'&&e.mend)return jade
 if(e.mob)return beasts[e.mob]||beasts.slash
 if(typeof e.key==='string'&&e.key.startsWith('K08'))return sun
 return other[e.key]||gamut[manner(heroOf(e.key)||e.basic||e.hero)]||(e.c?[e.c,e.c,white]:sun)
}
const lengths={
 H01Q:.6,H01W:2,H01E:.64,H01R:5,H02Q:.58,H02W:1.3,H02E:.47,H02R:.93,
 H03Q:.65,H03W:.8,H03E:.53,H03R:.5,H04Q:.33,H04W:.78,H04E:3,H04R:1.55,
 H05Q:.62,H05W:.94,H05E:1.2,H05R:5,H06Q:.5,H06W:3,H06E:.93,H06R:6,
 H07Q:.56,H07W:3,H07E:.89,H07R:2.7,H08Q:.5,H08W:.9,H08E:1.2,H08R:4,H09Q:.5,H09W:.6,H09E:.47,H09R:6,
 H10Q:.56,H10W:.94,H10E:4,H10R:2.7,H11Q:.6,H11W:1.2,H11E:.64,H11R:5,
 H12Q:.6,H12W:.85,H12E:.5,H12R:2.3,H13Q:.65,H13W:2.5,H13E:1,H13R:4.5,H01X:3,H02X:6,H03X:.4,H04X:.7,H07X:1.4,H08X:5,H09X:.5,H10X:8,H11X:1.1,H12X:.9,H13X:6,K08Q:.5,K08W:.9,K08E:.6,K08R:5,K08X:1,F01:2,F02:1,F03:4,F04:.85,B01:.37,B02:1.52,B03:.66,B04:1.54
}
const lifespan=e=>{
 if(e.mob)return e.mob==='arc'?.78:e.mob==='rush'?.7:.56
 if(e.type==='cast')return lengths[e.key]
 if(e.type==='knack')return knackLife[e.key]||wayLife[e.key]
 if(e.type==='hit')return e.source?(e.crit?.43:.31):0
 if(!e.key&&!e.basic&&!e.echo)return 0
 switch(e.type){
  case 'nova':case 'burst':return e.type==='nova'?1.24:.91
  case 'slash':return e.basic?.38:e.key==='H03Q'?.43:.68
  case 'wave':return .77
  case 'rush':return e.basic?.36:.61
  case 'beam':return e.echo?.5:.72
  case 'bolt':return (e.duration||.26)+(e.basic?.13:.29)
 }
 return 0
}
const N=new Uint8Array(512)
const noise=seedRng(239)
for(let i=0;i<512;i++)N[i]=Math.round(noise()*255)
const r=i=>N[(i|0)&511]/255
const ramp=(a,b,v)=>px((v-a)/(b-a)), peak=(k,a=.12,b=.72)=>Math.min(ramp(0,a,k),ramp(1,b,k))
const shift=(g,x,y,sx=1,sy=sx,angle=0)=>{g.save();g.translate(x,y);if(angle)g.rotate(angle);if(sx!==1||sy!==1)g.scale(sx,sy)}
const fade=(g,a)=>{g.save();g.globalAlpha*=px(a)}
function wash(g,y,h,c,opacity=.5){
 let grad=g.createLinearGradient(0,y,0,y+h)
 for(let [p,a] of [[0,0],[.38,.16],[.71,.39],[.95,.95],[1,.3]])grad.addColorStop(p,col(c,opacity*a))
 return grad
}
function spur(g,x,y,a,len,w,c,opacity=1){
 const dx=cos(a),dy=sin(a)
 poly(g,[x-dy*w,y+dx*w,x+dx*len,y+dy*len,x+dy*w,y-dx*w,x-dx*len*.13,y-dy*len*.13],col(c,opacity))
}
function glint(g,x,y,l,sz,P,rot=0){
 shift(g,x,y,1,1,rot)
 light(g,P[0],0,0,sz*1.65,.58)
 light(g,P[1],0,0,l,.73,sz*.47)
 light(g,P[2],0,0,sz*.33,.91,sz*1.14)
 for(let j=0;j<4;j++)spur(g,0,0,j*PI/2,j%2?sz:l,sz*.066,P[2],.8)
 g.restore()
}
// A rough-edged curved ribbon instead of several uniform-width arcs.
function ribbon(g,pts,w,P,opacity=1,skew=.5,seed=0){
 const n=(pts.length>>1)-1
 if(n<1||w<=.01)return
 const a=[],b=[],edges=[]
 for(let i=0;i<=n;i++){
  const k=2*i,x=pts[k],y=pts[k+1],f=i/n,l=k?2:0,j=i<n?2:0
  const dx=pts[k+j]-pts[k-l],dy=pts[k+j+1]-pts[k-l+1],d=Math.hypot(dx,dy)||1
  const h=w*Math.pow(Math.max(0,sin(PI*f)),.61)*(.75+r(i+seed)*.34)/d
  a.push(x-dy*h*skew,y+dx*h*skew)
  b.unshift(x+dy*h*(1-skew),y-dx*h*(1-skew))
  if(i>0&&i<n)edges.push(x+dy*h*(.85-skew),y-dx*h*(.85-skew))
 }
 fade(g,opacity)
 poly(g,a.concat(b),col(P[0],.54))
 poly(g,pts.concat(b),col(P[1],.52))
 if(edges.length>3){
  line(g,edges,col(P[1],.46),Math.max(.28,w*.175))
  line(g,edges,col(P[2],.92),Math.max(.13,w*.066))
 }
 g.restore()
}
function curve(n,at){
 const path=[]
 for(let i=0;i<=n;i++)path.push(...at(i/n,i))
 return path
}
function stroke(g,radius,from,len,w,P,c=1,salt=0){
 const q=curve(Math.max(9,Math.floor(Math.abs(len)*9)),(f,i)=>{
  const a=from+len*f,d=radius+w*.076*sin(a*3.1+salt)+w*.06*r(i+salt)
  return [d*cos(a),d*sin(a)]
 })
 ribbon(g,q,w,P,c,.19,salt)
}
function chips(g,z,n,p,rad,P,fall=false,stretch=1){
 for(let i=0;i<n;i++){
  const j=z+i*9,f=px((p-r(j)*.13)*(.96+.46*r(j+1)))
  if(f<=0||f>=1)continue
  const angle=r(j+2)*tau,d=rad*(.18+.89*r(j+3))*out(f)
  const drift=fall?-f*(1-f)*(18+93*r(j+6)):0
  const x=cos(angle)*d,y=sin(angle)*d*S+drift
  const opacity=px(2.1*(1-f))*(.32+.68*r(j+4)),w=.2+r(j+5)*.9
  const rot=angle+PI+drift*.044,tail=(.76+9.32*(1-f))*w*stretch
  if(i%3===0)light(g,P[0],x,y,4.8*w,opacity*.78)
  spur(g,x,y,rot,tail,w*.47,i%4?P[1]:P[2],opacity)
  if(i%8===2)star(g,x,y,w*1.52,col(P[2],opacity),angle+f*4)
 }
}
// Forked current. Branches originate on their parent stroke.
function current(g,ax,ay,bx,by,amp,P,seed=0,n=12){
 const d=Math.hypot(ax-bx,ay-by)||1
 const q=curve(n,(f,i)=>{
  const h=(r(seed+i*7)-.5)*amp*sin(PI*f)*2/d
  return [lerp(ax,bx,f)+(ay-by)*h,lerp(ay,by,f)+(bx-ax)*h]
 })
 line(g,q,col(P[0],.35),1.47);line(g,q,col(P[1],.83),.52);line(g,q,col(P[2],.86),.23)
 for(let j=0;j<2;j++){
  const k=2*(Math.floor(n*(.35+.16*j))),x=q[k],y=q[k+1]
  line(g,[x,y,x+(bx-ax)*.08+amp*(j?1:-1),y+amp*.26,x+(bx-ax)*.24+amp*(j?.7:-1.2),y+amp*1.38],col(P[1],.7),.24)
 }
}
function flash(g,P,rad,k){
 light(g,P[0],0,-9,rad*1.16,.46*(1-k),rad*.83)
 light(g,P[1],0,-9,rad*.54,.67*(1-k),rad*.38)
}
function smash(g,e,P,k,low){
 const R=e.r,seed=e.salt,strong=e.type==='nova',radius=R*(.29+.71*out(px(k*1.8)))
 const rock=['H01R','H01W','B01','B04','H03R','F01'].includes(e.key)
 const f=peak(k,.048,.27),t=k*(strong?1.2:.85)
 shift(g,0,0,1,S)
 if(rock){
  g.save();g.globalCompositeOperation='source-over'
  for(let i=0;i<13;i++){
   g.save();g.rotate(i*2.38+seed)
   const d=R*(.5+rnd(i)*.54)*out(px(k*3.4))
   let q=curve(7,(x,j)=>[x*d,(rnd(i*18+j)-.5)*.2*d])
   line(g,q,col('#160e0d',.7*peak(k,.07,.42)),1.43)
   line(g,q,col(P[0],f*.97),.68)
   line(g,q.slice(0,10),col(P[2],f*.83),.3)
   g.restore()
  }
  g.restore()
 }
 function rnd(i){return r(seed+i)}
 if(!low||strong){
  light(g,P[0],0,0,radius*1.45,.44*f)
  for(let i=0;i<5;i++){
   const a=seed+i*tau/5
   stroke(g,radius*(.9+rnd(i)*.2),a+t*.69,1.7,radius*.14,P,f,i)
  }
  if(strong)arc(g,radius*1.014,col(P[1],f*.74),.42)
 }
 g.restore()
}

function erupt(g,e,P,k,low){
 const R=e.r,z=e.salt,strong=e.type==='nova'
 const f=peak(k,.052,.25),h=strong?54:31
 if(!low)for(let i=0;i<(strong?20:10);i++){
  const j=z+i*17,th=2.403*i,rad=(.28+.73*r(j))*R*out(px(k*2))
  const x=cos(th)*rad,y=sin(th)*rad*S-10*k
  plume(g,x,y,R*(.22+r(j+5)*.36),R*(.19+.26*k),th+PI/2+turbulence(i,k),j,P[0],.83*peak(k,.09,.34)*(1-k))
 }
 function turbulence(i,k){return .41*sin(i+k*2.5)}
 const rock=['H01R','H01W','B01','B04','H03R','F01'].includes(e.key)
 // Repeated ticks stay low so the foes inside remain readable.
 const quiet=calm.has(e.key)&&!strong?.4:1
 flash(g,P,R*.81*quiet,k)
 fade(g,f*(quiet<1?.6:1))
 glint(g,0,-4,R*(quiet<1?.16:.4),h*(quiet<1?.2:.39),P,-.021)
 for(let i=0;i<(low?12:26);i++){
  const w=z+17*i,a=w*2.39,l=R*(.12+r(w)*.6),x=cos(a)*l,y=sin(a)*l*S
  const v=h*(.19+r(w+1)*1.15)*out(px(k*7))*(1-k)
  const b=r(w+2)*6.3+.51,u=x*(.2+r(w+3)*.33)+3*sin(a+k*7)
  if(i%4===0)light(g,P[0],x,y-v*.26,b*1.88,.56,v*.96)
  const grad=wash(g,y-v,v,i%3?P[0]:P[1],.67)
  poly(g,[x-b,y,x+u,y-v,x+b,y],grad)
  if(rock&&i%2===0){
   const px1=x*1.34,py1=y-v*.72
   g.save();g.globalCompositeOperation='source-over'
   poly(g,[px1,py1-b*.9,px1+b*.62,py1-b*.3,px1+b*.36,py1+b*.8,px1-b*.32,py1+b*.29],col('#241e1c',.84))
   line(g,[px1-b*.32,py1+b*.29,px1+b*.36,py1+b*.8,px1+b*.62,py1-b*.3],col(P[1],.83),.49)
   g.restore()
  }
 }
 g.restore()
 if(e.key==='H03R'||e.key==='B04'){
  fade(g,peak(k,.03,.17))
  for(let i=0;i<4;i++){
   current(g,0,0,cos(i*1.71)*R*1.02,-h*(.37+r(i)),12,P,z+i*8+Math.floor(k*17))
  }
  g.restore()
 }
 chips(g,z,low?23:strong?96:55,k,R*1.12,P,true,1.4)
}

function slash(g,e,P,k,t,floor,low){
 const R=e.r,a=PI*.5-e.a,jab=e.key==='H03Q',bell=e.key==='F04'||e.key==='H07E'
 const sgn=jab&&e.salt%2||e.flip?-1:1
 const span=e.angle||1,fin=out(px(k*(bell?1.37:1.65)))
 // After contact the leading edge carries on, but its wake clears the
 // target's face and shoulders in time to see the follow-through.
 const cut=!floor&&!e.mob&&(e.key==='H01Q'||e.basic===1||e.basic===11||e.basic===12)
 const taper=cut?out(ramp(.093,.32,t)):0
 const pos=a-sgn*span+sgn*span*2*fin,len=sgn*span*2*fin*(1-.73*taper)
 const fadeout=peak(k,.08,.41),z=e.salt
 const radius=(bell?.15+.83*fin:.67+.31*fin)*R
 shift(g,0,floor?0:-11+(jab?z%10-4:0),1,S)
 if(floor){
  const from=a-span
  if(e.heavy&&!low){
   const d=radius*.76,opacity=peak(k,.15,.32)
   light(g,P[0],cos(a)*d,sin(a)*d,R*.74,.34*opacity)
   stroke(g,R*(.74+.46*out(k)),from,2*span,R*.043,P,.59*opacity,z)
  }
  if(!e.basic){
   const h=g.createRadialGradient(0,0,0,0,0,R)
   for(let [p,v] of [[0,0],[.36,.07],[.83,.31],[.986,.16],[1,0]])h.addColorStop(p,col(P[0],fadeout*v))
   path(g,[0,0]);g.arc(0,0,R,from,from+2*span);g.closePath();g.fillStyle=h;g.fill()
   if(e.key==='H01Q')for(let i=0;i<(low?6:14);i++){
    const j=i*11+z,b=from+r(j)*2*span,d=R*(.57+r(j+1)*.48)*fin
    let q=curve(8,(f,l)=>{
     const angle=b+(r(j+l)-.5)*.15*f
     return [d*f*cos(angle),d*f*sin(angle)]
    })
    line(g,q,col(P[0],.8*fadeout),1)
    line(g,q.slice(6),col(P[2],.67*fadeout),.24)
   }
  }
  g.restore();return
 }
 fade(g,fadeout*(1-.56*taper))
 const edge=(e.basic?e.heavy?.15:.092:jab?.124:.164)*(1-.71*taper)
 if(!low&&!e.basic)for(let i=0;i<16;i++){
  const b=pos-len*r(z+i*17),x=radius*cos(b),y=radius*sin(b)
  plume(g,x,y,16+R*.23,8+R*.184,b+PI/2+t*.28,i,P[0],.62*(1-k))
 }
 if(bell){
  for(let i=0;i<4;i++){
   const k0=px(k*1.67-i*.145)
   if(!k0||k0===1)continue
   const l=R*(.09+.92*out(k0))
   stroke(g,l,a-span,2*span,l*.1,P,1-k0*.59,i)
   for(let b=-3;b<=3;b++){
    const u=a+b*span/3,d=l*(1.06-.066*Math.abs(b))
    if(e.key==='F04')spur(g,cos(u)*d,sin(u)*d,u,l*.18,1.89,P[1],.81)
    else light(g,P[0],cos(u)*d,sin(u)*d,l*.19,.56)
   }
  }
 }else{
  if(!low&&e.heavy){
   const tail=sgn*Math.min(Math.abs(len),span*.86)
   // A broad bevel catches light, then breaks into fine tangential sparks.
   stroke(g,radius*.948,pos-tail,tail,.21*R*(1-.83*taper),P,.55,z)
   light(g,P[1],radius*cos(pos),radius*sin(pos),R*.24,.74*(1-k))
   for(let i=0;i<7;i++){
    const j=z+i*13,b=pos-tail*r(j),d=radius*(1+r(j+1)*k*.39)
    spur(g,cos(b)*d,sin(b)*d,b+sgn*1.29,R*(.07+.21*r(j+2)),.51,P[2],1-k)
   }
  }
  stroke(g,radius,pos-len,len,edge*R,P,1,z)
  stroke(g,radius*1.053,pos-len*.82,len*.87,R*.032,P,.72,z+1)
  stroke(g,radius*.79,pos-len*.64,len*.61,R*.063,P,.43,z+17)
  if(!low)for(let j=0;j<(e.basic?8:22);j++){
   const idx=z+j*7,b=pos-len*r(idx),d=radius*(1-.35*r(idx+1))
   const x=cos(b)*d,y=sin(b)*d
   light(g,P[0],x,y,edge*R*(.5+r(idx+3)),.29)
   if(!e.basic)spur(g,x,y,b+sgn*PI/2,R*r(idx+4)*.31,r(idx)*1.2,P[1],.64)
  }
  glint(g,cos(pos)*radius,sin(pos)*radius,R*.29,R*.14,P,pos+PI*.5)
  if(jab)current(g,0,0,radius*cos(a),radius*sin(a),6,P,z+Math.floor(t*15))
 }
 for(let i=0;i<(low?8:e.basic?13:36);i++){
  const j=z+i*13,b=a-span+2*span*r(j),d=R*(.41+(.36+r(j+1)*.4)*out(k))
  const x=cos(b)*d,y=sin(b)*d-(1-k)*k*21*r(j+3)
  spur(g,x,y,b+PI,r(j+2)*R*.23,.22+.42*r(j+1),i%3?P[1]:P[2],.81)
 }
 g.restore();g.restore()
}
function missile(g,e,P,t,toX,toY,floor,low,vis){
 // The three ray sweeps resolve all pierced targets on the release
 // tick. Show the entire shaft then let the wake run out from the bow.
 const ray=e.key==='H02Q'||e.key==='H09Q'||e.key==='H09X'
 const z=e.salt,d=e.duration||.26,k=ray?1:px(t/d),fadeout=ray?ramp(.29,.042,t):ramp(d+.27,d,t)
 if(!fadeout)return
 const ball=e.ball,arrow=ray||e.basic===2||e.basic===9,music=e.key==='H07Q'||e.basic===7||e.basic===10
 // Fit the arc under the phone HUD. Landing point and .9 s timing
 // still belong to the original bolt event.
 const arch=ray?0:ball?34:e.arch||(!arrow&&music?13:arrow?2:7)
 const grip=!floor&&!ball&&launchPoint(e,vis)
 const dx=grip?.x||0,dy=grip?.y||0
 const pos=f=>[toX*f+dx*(1-f),toY*f+dy*(1-f)-(floor?0:14+arch*4*f*(1-f))]
 let [x,y]=pos(k)
 if(floor){light(g,P[0],x,y,ball?24:9,fadeout*.4,(ball?24:9)*S);return}
 const a=Math.atan2(toY-dy-arch*4*(1-2*k),toX-dx)
 const radi=ball?8:arrow?3.5:music?4.8:e.basic?2.4:5
 fade(g,fadeout)
 const frost=e.key==='H08Q'||e.basic===8
 const tide=e.key==='H04Q'||e.basic===4||e.basic===10
 if((frost||tide)&&!low){
  // One solid crystal and its broken wake, or a curling translucent crest.
  const wake=curve(19,f=>pos(px(k-(1-f)*(frost?.39:.62)*fadeout)))
  const water=['#148c84','#5af5d1','#edfff8']
  ribbon(g,wake,radi*(frost?.82:1.58),tide?water:P,.74,.58,z)
  shift(g,x,y,1,1,a)
  if(k<.33)g.scale(.27+2.21*k,.5+1.51*k)
  light(g,frost?'#4bbaff':'#3effd2',0,0,16,.65)
  g.globalCompositeOperation='source-over'
  if(frost){
   for(let j=0;j<6;j++){
    const w=j?1.4:3.7,l=j?3.8:10
    g.save()
    if(j){g.translate(-9-j*2.5,(j%2?1:-1)*(2+4*r(z+j)));g.rotate(.92*sin(j+t*17))}
    poly(g,[-l,0,-l*.3,-w,l,0,-l*.3,w],col('#154d99',.94))
    poly(g,[-l,0,-l*.3,-w,l,0,-l*.22,.21*w],col('#84dbff',.98))
    poly(g,[-l*.3,-w,l,0,-l*.19,-w*.18],col('#faffff',.99))
    g.restore()
   }
  }else{
   for(let j=0;j<2;j++){
    g.save();g.scale(1,j?-.78:1)
    g.beginPath();g.moveTo(-31,3);g.bezierCurveTo(-14,3,-12,-13,2,-7)
    g.bezierCurveTo(9,-4,6,3,1,3);g.bezierCurveTo(6,-8,-10,3,-31,3)
    g.fillStyle=col(j?'#27bca6':'#87ffe0',.76);g.fill()
    g.strokeStyle='#ebfffd';g.lineWidth=.46;g.stroke();g.restore()
   }
   for(let j=0;j<8;j++){
    const f=(r(z+j)+t*2)%1
    dot(g,-4-f*29,(j%2?1:-1)*(6+5*sin(PI*f)),1.3*(1-f),'#c1fff2')
   }
  }
  g.restore();g.restore();return
 }
 const trail=curve(17,f=>pos(px(k-(1-f)*(ball?.47:arrow?.95:.72)*fadeout)))
 ribbon(g,trail,radi*1.57,P,.94,.5,z)
 if(!low&&!e.basic)for(let j of [-1,1]){
  const q=curve(16,(f,i)=>{
   const v=px(k-(1-f)*.84*(ray?fadeout:1)),[ax,ay]=pos(v)
   const w=sin(f*PI)*j*radi*(.84+.84*sin(v*8+t*17))
   return [ax+sin(a)*w,ay-cos(a)*w]
  })
  ribbon(g,q,radi*.37,P,.91)
 }
 shift(g,x,y,1,1,a)
 light(g,P[0],0,0,radi*4.7,.85)
 if(arrow){
  if(k<.32)g.scale(.3+2.18*k,.58+1.31*k)
  poly(g,[-18,0,-4,-1,-10,-4,5,0,-10,4,-4,1],col(P[1],.87))
  poly(g,[-23,0,-4,-.6,-7,-2,5,0,-7,2,-4,.6],col(P[2],.94))
  for(let s of [-1,1])for(let j=0;j<4;j++){
   const v=-7-j*2.3;spur(g,v,0,s*2.54,6-j*.65,.7,P[1],.82)
  }
 }else if(ball){
  g.save();g.globalCompositeOperation='source-over'
  g.rotate(-a);g.scale(.22,.22);spirits[2](g,t)
  g.restore();light(g,'#85cbff',0,0,16,.46)
 }else if(music){g.rotate(-a);note(g,0,2,radi*.79,P,t)}
 else {glint(g,0,0,radi*2.4,radi,P,-a*.57);dot(g,0,0,radi*.55,P[2])}
 g.restore()
 if(!low)for(let j=0;j<(e.basic?9:22);j++){
  const q=z+j*11,f=px(k-r(q)*.44),[x,y]=pos(f),u=(k-f)*radi*4.1
  dot(g,x+sin(j)*u,y+cos(9*j)*u,r(q+6)*.61,col(ball&&j%2?sun[1]:P[2],.83))
 }
 g.restore()
}

function channel(g,e,P,k,t,x,y,floor,low){
 const len=Math.hypot(x,y),dir=Math.atan2(y,x)
 if(len<1)return
 const beam=e.type==='beam',rush=e.type==='rush',z=e.salt,ghost=e.key==='H06E'
 // These have their own cast trails. Keep the rush's floor contact only.
 if(!floor&&(e.key==='H04X'||e.key==='H03X'))return
 if(e.key==='H02X'){
  if(!floor){
   shift(g,0,-13,1,1,dir)
   g.globalAlpha*=peak(k,.04,.21)
   const pos=len*out(px(k*5))
   line(g,[0,0,pos,0],P[1],.78)
   for(const side of [-1,1]){
    const q=curve(low?5:10,f=>[pos*f,side*sin(f*PI)*6*(1-k)])
    ribbon(g,q,1.6,P,.9)
    line(g,[pos-13,side*5,pos,0],P[2],1.35)
   }
   glint(g,pos,0,12,6,P,.22)
   g.restore()
  }
  return
 }
 const f=peak(k,.04,.29),w=beam?6:e.basic?5:e.r*.58
 const pos=beam?len:len*(1-(1-px(t/(e.basic?.28:.25)))**2)
 shift(g,0,floor?0:-12,1,1,dir)
 if(floor){
  if(!beam)for(let sign of [1,-1]){
   const q=curve(16,(p,i)=>[p*pos,sign*(w*.8+r(z+i)*3)])
   ribbon(g,q,3.57,P,.7*f)
  }
  light(g,P[0],pos*.5,0,pos*.63,.27*f,w*1.8)
  g.restore();return
 }
 fade(g,f)
 light(g,P[0],pos*.5,0,pos*.77,.68,w*1.85)
 ribbon(g,[0,0,pos*.16,.2,pos*.51,0,pos*.87,-.29,pos,0],w*1.24,P,.83)
 if(beam)line(g,[0,0,len,0],col(P[2],.87),.82*(1-k)+.14)
 for(let j=0;j<(low?2:4);j++){
  const q=curve(14,(p,i)=>{
   const v=PI*p,spiral=cos(p*10+j*PI/2-t*11)
   return [p*pos,sin(v)*w*(spiral*(.67+.57*r(z+j))+.36*(r(i+z)-.5))]
  })
  ribbon(g,q,w*(j%2?.21:.38),P,.91,.37,z+j)
 }
 if(e.key==='H03E')for(let j=0;j<2;j++)current(g,0,0,pos,j?2:-3,w*1.73,P,z+Math.floor(t*22)+j*37,18)
 if(ghost){
  for(let h of [0,len])glint(g,h,0,23,12,night,-dir-.73)
 }else if(rush&&!e.basic){
  stroke(g,w*1.57,-1.4,3,w*.74,P,.84,z)
  for(let i=0;i<2;i++){
   g.save();g.translate(pos,0);stroke(g,w*(1.35+i*.43),-1.47,2.94,w*.67,P,i?.48:1,z+i);g.restore()
  }
 }
 glint(g,pos,0,w*1.46,w*1.27,P,PI/2)
 if(!low)for(let i=0;i<24;i++){
  const j=z+i*7,v=wrap(r(j)+k,1)*pos,h=(r(j+1)-.5)*w*3.5
  spur(g,v,h,PI,len*.126*r(j+3),.2+r(j+2)*.33,P[i%2+1],.65*sin(PI*v/Math.max(pos,1)))
 }
 g.restore();g.restore()
}
// The crest rolls over in screen space and leaves an aerated wake on the ground.
function breaker(g,e,P,t,x,y,floor,low){
 const k=px(t/.77),p=out(px(k*1.32)),b=peak(k,.15,.69)
 const R=e.r,z=e.salt,l=Math.hypot(x,y/S)||1
 const vx=x/l,vy=y/l/S
 const pos=(i,u,h=0)=>[x*i-vy*u,y*i+vx*S*u-h]
 const height=R*(.66+.49*sin(PI*k))
 fade(g,b)
 if(floor){
  for(let i=0;i<(low?6:18);i++){
   const j=z+i*21,side=R*(2*r(j)-1),u=r(j+1)*.54
   const trail=curve(8,(f,h)=>pos(px(p-(1-f)*(.8-u)),side+R*.16*(r(j+h)-.5)))
   ribbon(g,trail,2+r(j+3)*7,P,.32+r(j+2)*.32)
  }
 }else{
  for(let j=0;j<6;j++){
   const at=p-.026*j,lo=curve(24,f=>pos(at,(2*f-1)*R))
   const crest=curve(24,(f,i)=>{
    const h=sin(PI*f)**.51*height
    return pos(at+.04*sin(f*9+t*5),R*(1-2*f),h*(.8-.09*j+r(z+i)*.13+.22*sin(f*15-t*7)))
   })
   poly(g,lo.concat(crest),col(j>1?P[0]:P[1],.135))
   ribbon(g,crest,j?1.9:5.5,P,j?.27:.9)
  }
  for(let j=0;j<(low?24:72);j++){
   const q=z+j*7,side=R*(1-2*r(q)),s=wrap(r(q+3)+t*1.6,1)
   const h=(1-(side/R)**2)*height*(.45+.55*r(q+1)+sin(PI*s)*.81)
   const [X,Y]=pos(p+.09*s-r(q+4)*.21,side*(1+s*.21),h)
   if(j%5===0)light(g,P[0],X,Y,R*.6,.56)
   if(j%3===0&&!low)plume(g,X,Y,16,14,k*2+j,j,j%2?P[1]:P[2],.65*(1-s))
   spur(g,X,Y,-1.2+s*PI,(2.3+6*r(q+6))*(1-s),.49+r(q+2),P[2],.81*(1-s))
  }
 }
 g.restore()
}
function note(g,x,y,size,P,t){
 shift(g,x,y,size,size,.19+.13*sin(t*3+y))
 light(g,P[0],0,-.4,3.4,.87)
 g.beginPath();g.ellipse(0,0,1,.65,-.48,0,tau);g.fillStyle=col(P[1],.94);g.fill()
 line(g,[.79,-.14,.79,-3.73,2,-2.87,2.19,-2.36],P[2],.26)
 line(g,[.94,-3.11,1.78,-2.76,2.19,-2.36],P[1],.31)
 g.restore()
}

// A cutout silhouette is cached, the flight feathers are drawn separately.
// The spines and membranes fold on different beats as the shield expires.
let pinion
function wingCanvas(){
 if(pinion)return pinion
 const s=makeCanvas(720,610),g=s.getContext('2d')
 g.scale(8,8);g.translate(0,55)
 const main=g.createLinearGradient(14,3,51,-35)
 for(let [k,c] of [[0,'#f7842a'],[.36,'#c3341770'],[.72,'#ff741d8f'],[1,'#ffc459cc']])main.addColorStop(k,c)
 const mem=new Path2D('M2 0 Q14 -2 26 -31 Q36 -37 67 -48 L56 -39 L81 -46 Q65 -34 49 -19 Q39 -23 36 -8 Q25 -14 22 1 Q13 -2 10 10 Z')
 g.fillStyle=main;g.fill(mem);g.strokeStyle='#ffbb46';g.lineWidth=.41;g.stroke(mem)
 g.save();g.clip(mem)
 for(let j=0;j<500;j++){
  const f=r(j*13),x=r(j)*80,y=r(j*31)*61-50
  line(g,[x,y,x+f*2,y-f*2.5],col(j%4?'#ff841c':'#fff8c8',f*.48),.19)
 }
 g.restore()
 for(let d of ['M1 0 Q14 -4 25 -34 Q37 -36 72 -51 Q36 -31 29 -29 Q16 -1 1 4 Z',
  'M26 -31 Q38 -32 79 -45 L55 -37 Z','M26 -31 Q37 -31 53 -19 L47 -21 Z',
  'M26 -31 Q31 -21 36 -8 L29 -18 Z','M26 -31 L22 0 L20 -10 Z',
  'M22 -27 L28 -44 L29 -31 Z','M12 -11 L14 -26 L18 -19 Z','M7 -5 L7 -18 L11 -9 Z']){
  const p=new Path2D(d);g.fillStyle='#ffb032';g.fill(p);g.strokeStyle='#fff9ba';g.lineWidth=.55;g.stroke(p)
 }
 for(let j=0;j<16;j++){
  const x=5+j*1.65,y=-3-j*1.96
  poly(g,[x,y,x+1,y+2,x+4,y-3,x+1,y-.5],j%2?'#ffec82':'#ff8030')
 }
 return pinion=s
}
function dragon(g,t,k,low){
 const power=out(px(t*3.95))*px((1-k)*9),whip=sin(t*4.2)*.061
 const f=.52+.11*sin(4*t)+.35*(1-px(t*1.28))+.45*px((k-.74)*4.3)
 if(power<=0)return
 for(let sign of [-1,1]){
  shift(g,sign*3,-16,sign*power,.57+.43*power)
  g.rotate(whip+.64*(1-power))
  fade(g,f)
  light(g,sun[0],28,-20,42,.39)
  g.drawImage(wingCanvas(),0,-55,90,76.25)
  for(let j=0;j<7;j++){
   const x=38+j*4.41,y=-12-j*3.43
   const end=x+16+6*sin(t*4+j)
   const q=curve(9,f=>[lerp(x,end,f),lerp(y,y-11+2*sin(j+t*3.1),f)-sin(f*PI)*1.35])
   ribbon(g,q,3.91-j*.32,sun,.78,.4,22)
  }
  glint(g,26,-31,13,6,sun,1.14)
  if(!low)for(let j=0;j<8;j++)plume(g,11+j*7,-6-j*4+sin(t*7+j)*2,16,10,2.6,j,'#ff7728',.46)
  if(!low)for(let j=0;j<31;j++){
   const b=wrap(r(j)+t*(.41+.58*r(j*7)),1),x=14+55*r(j*5)+b*11,y=-x*.6-3+b*21
   spur(g,x,y,2.13,r(j+5)*6,1.03*r(j+1),sun[j%3],(1-b)*.91)
  }
  g.restore();g.restore()
 }
}
function shield(g,P,t,hex=false){
 const a=sin(t*3)*.32
 shift(g,0,-13,.84,1,a)
 light(g,P[0],0,0,24,.55)
 const shape=hex?[0,-17,14,-8.5,14,8,0,17,-14,8,-14,-8.5]:[0,-16,6,-12,13,-10,11,3,7,10,0,18,-7,10,-11,3,-13,-10,-6,-12]
 for(let z of [1,.87]){
  g.save();g.scale(z,z)
  path(g,shape,true);g.fillStyle=col(P[0],.14);g.fill()
  g.strokeStyle=col(P[2],.86);g.lineWidth=.47;g.stroke();g.restore()
 }
 for(let i of [-1,1]){
  poly(g,[0,10,i*7,-5,i*2,-2,0,-11],col(P[1],.68))
  spur(g,i*3,-1,-PI/2+i*.86,8,.56,P[2])
 }
 glint(g,0,-2,6,9,P)
 g.restore()
}
function wheel(g,P,R,t,N,eye=true){
 shift(g,0,0,1,S)
 arc(g,R,col(P[1],.62),.28)
 const f=g.createRadialGradient(0,0,R*.67,0,0,R)
 f.addColorStop(0,col(P[0],0));f.addColorStop(.92,col(P[0],.15));f.addColorStop(.988,col(P[1],.25));f.addColorStop(1,col(P[2],.07))
 dot(g,0,0,R,f)
 g.rotate(t)
 for(let j=0;j<N;j++){
  const span=tau/N
  g.rotate(span)
  arc(g,R*.927,col(P[1],.5),.44,.02,span-.02)
  line(g,[.78*R,0,.87*R,-R*.029,.99*R,0,.87*R,R*.029,.78*R,0],col(P[2],.66),.23)
  if(j%2===0)light(g,P[0],R,0,R*.21,.74)
  if(eye){
   const angle=span*.5,X=R*cos(angle),Y=R*sin(angle)
   line(g,[R*.92,0,X*.53,Y*.53,R*.92*cos(span),R*.92*sin(span)],col(P[1],.48),.24)
   star(g,X*.57,Y*.57,R*.043,col(P[2],.92),angle)
   line(g,[R*.57,0,X*.84,Y*.84,R*.57*cos(span),R*.57*sin(span)],col(P[1],.36),.18)
  }
 }
 g.restore()
}

function gale(g,t,k,P,R,low){
 const z=wrap(t*1.39,1),v=1-.79*out(k)
 shift(g,0,-3,1,S)
 for(let j=0;j<5;j++){
  const a=j*tau/5+t*5.3
  const q=curve(24,f=>{
   const th=a+f*3.25,d=R*(1-.78*f)*(.21+v)
   return [d*cos(th),d*sin(th)-30*(1-f)**2]
  })
  ribbon(g,q,6.9,P,.86,.24,j)
 }
 for(let j=0;j<(low?13:42);j++){
  const a=wrap(r(j)+z,1),b=j*2.41+t*8,l=R*(1-a)
  const x=cos(b)*l,y=sin(b)*l-13*(1-a)
  light(g,P[0],x,y,11,.62)
  spur(g,x,y,b+1.38,5*r(j+3),.74,P[2],.81)
 }
 g.restore()
}
function wolf(g,x,y,s,P,t,dir){
 shift(g,x,y,s*dir,s,.21*dir)
 light(g,P[0],0,0,34,.91,16)
 // A bounding wolf with a wind-swept tail and an open jaw.
 const head=new Path2D('M-25 -4 Q-14 -10 -9 -5 L-1 -7 L-6 -14 L4 -10 L3 -17 L9 -11 L14 -10 L18 -7 L23 -6 L20 -3 L15 -2 L19 0 L12 0 L8 -1 L5 1 L12 4 L16 4 L18 6 L8 6 L1 4 L-5 3 L-12 5 L-23 9 L-17 4 L-11 1 L-17 -2 Q-21 -3 -25 -4 Z')
 g.fillStyle=col('#6830ca',.63);g.strokeStyle=col(P[1],.91);g.lineWidth=.51;g.fill(head);g.stroke(head)
 poly(g,[5,-10,10,-8,9,-6,16,-4,10,-3,4,1,1,-4],col(P[1],.62))
 line(g,[-18,-5,-7,-4,2,-7,7,-4],col(P[2],.63),.47)
 glint(g,12,-7,5,2,P,-.1)
 for(let j=0;j<4;j++)ribbon(g,curve(9,f=>[-43+45*f,j*2+4.1*sin(f*5+t+j*.66)-6]),2.47,P,.79)
 g.restore()
}
function sanctuary(g,k,t,P,R,low){
 const cycle=wrap(t-.11,1),pulse=1-cycle
 const wave=sin(t*2)
 shift(g,0,-52-wave*2)
 light(g,P[0],0,0,39,.41)
 // Crescent with a thin, luminous outside limb.
 g.save();g.rotate(-.34+wave*.08)
 g.beginPath();g.moveTo(7,-11);g.bezierCurveTo(-18,-21,-19,20,7,12)
 g.bezierCurveTo(-9,10,-9,-8,7,-11)
 g.fillStyle=col(P[2],.98);g.fill()
 arc(g,16,col(P[1],.56),.25,.46,5.69)
 star(g,5,1,5.7,col(white,.9),t*.37)
 g.restore()
 g.restore()
 for(let i=0;i<6;i++){
  const a=t*.36+tau*i/6,x=R*.83*cos(a),y=R*.83*sin(a)*S,h=54+17*pulse
  const f=wash(g,y-h,h,P[1],.23+.21*pulse)
  poly(g,[x-3,y,x-1,y-h,x+3,y-h,x+2,y],f)
  light(g,P[0],x,y-11,10,.26,h*.77)
  glint(g,x,y,5+pulse*5,7+pulse*4,P,-.036)
  if(!low){
   const b=a+PI/3
   g.save();g.beginPath();g.moveTo(x,y-25)
   g.quadraticCurveTo(R*cos(a+PI/6),R*S*sin(a+PI/6)-76-pulse*9,R*.83*cos(b),R*.83*S*sin(b)-25)
   g.strokeStyle=col(P[1],.52);g.lineWidth=.36;g.stroke();g.restore()
  }
 }
 if(!low)for(let i=0;i<36;i++){
  const q=r(i),f=wrap(r(i+7)+t*(.28+q*.36),1),a=2.4*i+t*.23
  const x=R*q*cos(a),y=R*q*S*sin(a)-f*48
  star(g,x,y,(.5+r(i+9))*1.6,col(P[2],peak(f)),PI*.5+f*.44)
 }
}
function eclipse(g,t,k,P,low){
 const f=out(px(t*2.1)),y=-71+67*px((t-1.12)/.39)**2,rad=(19+3*sin(k*PI))*f
 if(rad<.1)return
 shift(g,0,y)
 light(g,P[0],0,0,rad*3,.87)
 light(g,P[1],0,0,rad*3.7,.67,rad*.26)
 for(let j=0;j<(low?20:60);j++){
  const a=j*2.44+t*.46,q=wrap(r(j)+t*.79,1)
  spur(g,rad*cos(a),rad*sin(a),a+.27*(1-q),rad*r(j+1)*1.22*(1-q),.67+r(j+14),P[1],.76*(1-q))
 }
 for(let j=0;j<4;j++)stroke(g,rad*(1.06+j*.105),j*1.67+t*(j%2?-2:2),2.33,rad*.27,P,.94,j+12)
 g.save();g.globalCompositeOperation='source-over'
 const dark=g.createRadialGradient(0,0,0,0,0,rad)
 dark.addColorStop(0,'#130b10');dark.addColorStop(.8,'#1c0a13');dark.addColorStop(.975,'#712311');dark.addColorStop(1,'#ffd99d')
 dot(g,0,0,rad,dark);g.restore()
 arc(g,rad,col(P[2],.93),.55)
 glint(g,rad*cos(t*3),rad*sin(t*3),15,7,P,t*.57)
 g.restore()
}
function bell(g,t,P,lantern=false){
 shift(g,0,-27+sin(t*4)*2,1,1,lantern?0:.23*sin(t*11))
 light(g,P[0],0,0,23,.84)
 let q=lantern?[0,-9,5,-4,4,5,0,9,-4,5,-5,-4]:[0,-8,4,-6,5,3,8,6,-8,6,-5,3,-4,-6]
 path(g,q,true);g.fillStyle=col(P[0],.5);g.fill();g.strokeStyle=P[2];g.lineWidth=.51;g.stroke()
 glint(g,0,0,7,9,P)
 if(!lantern)dot(g,0,7,2.45,P[1])
 g.restore()
}

const targeted=new Set(['H13W','H13R','H02R','H04W','H05R','H06W','H06R','H08W','H08R','H09W','H10E','F03','B04'])
const moving=new Set(['H01W','H01R','H03W','H04E','H05W','H05E','H07W','H08E','H09R','H10W','H11W','F01','H02X','H04X','H07X','H10X','H11X','H12X','H13X'])
const kit={r,plume,shield,ribbon,curve,glint,note}
// The first third of a second comes from the caster's weapon, even when
// the sustained part of the spell lives on another unit. Keep faces clear.
function flourish(g,e,P,t,low){
 const h=heroOf(e.key),v=t/.4,u=out(v),f=(1-v)**1.25
 if(!h||v>=1)return
 const a=Math.atan2(S*cos(e.a),sin(e.a)),d=9+13*u
 shift(g,0,-13,1,1,a)
 g.globalAlpha*=f
 light(g,P[0],d,0,17,.72)
 switch(h){
 case 1: // interlocking bronze plates
  for(const s of [-1,1]){
   const w=13*u
   poly(g,[d-8,0,d-10,w*s,d+2,w*.72*s,d+5,0],col(P[0],.52))
   line(g,[d-10,w*s,d+2,w*.72*s,d+5,0],P[2],1.2)
  }
  break
 case 2: // paired fletching behind a frost shaft
  spur(g,d-5,0,0,23*u,1.4,P[2])
  for(const s of [-1,1])for(let i=0;i<(low?1:3);i++){
   const x=d-i*5
   poly(g,[x,0,x-8,s*(8-i),x-5,s*(9-i),x+5,0],P[i%2+1])
  }
  break
 case 3: // two knuckles breaking the air
  for(const s of [-1,1]){
   const x=d+(s>0?6:0)
   line(g,[0,s*9,x*.68,s*4,x-4,s*8,x+7,s*3],P[1],2)
   spur(g,x+6,s*3,-s*.33,9,1.6,P[2])
  }
  break
 case 4: // curling tide
  for(const s of [-1,1]){
   shift(g,d-3,s*(6+5*u),1,s)
   arc(g,7,P[1],2,-1.9,2.6);arc(g,4,P[2],1,1.5,5.3)
   dot(g,9,-3,1.5,P[2]);g.restore()
  }
  break
 case 7: // vibrating strings
  for(let i=-1;i<=1;i++){
   const y=i*5
   line(g,[2,y,d,y+sin(t*32+i)*4,d+13,y],P[i+1],1)
  }
  shift(g,d+5,-5,1,1,-a);note(g,0,0,2.8,P,t);g.restore()
  break
 case 8: // fractured ice
  for(let i=-1;i<=1;i++){
   shift(g,d-4*Math.abs(i),i*9*u,1,1,i*.52)
   poly(g,[-6,0,1,-4,13,0,0,4],P[0]);poly(g,[-6,0,1,-4,13,0],P[2])
   g.restore()
  }
  break
 case 9: // sunlight caught on the bow
  arc(g,d,P[1],1.5,-1.1,1.1)
  star(g,d,0,11,P[2],0);spur(g,d,0,0,21*u,1,P[1]);break
 case 10: // a string of coral bubbles
  for(let i=0;i<(low?3:6);i++){
   shift(g,d+5*cos(i*2.4),sin(i*2.4)*14*u)
   const R=2+i%3
   arc(g,R,P[1],1);arc(g,R*.68,P[2],.8,-2.6,-1);g.restore()
  }
  break
 case 11: // camellia petals folding over the guard
  g.translate(d,0)
  for(let i=0;i<5;i++){
   g.rotate(tau/5)
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(5,-12,17,0,9,3);g.closePath()
   g.fillStyle=col(P[1],.62);g.fill();g.strokeStyle=P[2];g.lineWidth=.62;g.stroke()
  }
  break
 case 12:
  for(const s of [-1,1])spur(g,d,s*2,s*.55,26*u,2.1,P[s>0?1:2])
  arc(g,d,P[1],1.3,-1.3,1.3);break
 case 13:
  for(const s of [-1,1])butterfly(g,d,s*11*u,.45+.55*Math.abs(sin(t*19)),P,s+1)
  break
 }
 g.restore()
}
function summon(g,e,P,t,k,x,y,floor,low,vis){
 const a=PI/2-e.a,z=e.salt,id=e.key
 const atTarget=id!=='H10X'&&(targeted.has(id)||moving.has(id)),pulse=out(px(t*4))
 const R=id==='H02R'?U*3.25:id==='H08W'?U*3.2:id==='H09W'||id==='H11R'?U*3.5:id==='H04W'||id==='H10E'||id==='H13W'?U*3:id==='H04E'||id==='F02'||id==='F03'?U*3:U*4
 const life=peak(k,.073,.87)
 if(floor){
  if(atTarget)g.translate(x,y)
  if(ultimate(g,e,t,k,P,true,low,kit,x,y))return
  switch(id){
  case 'H01R':case 'H01W':case 'F01':case 'H03W':case 'H08E':case 'H11W':case 'H11X':{
   const big=id==='H01R',size=(big?U*4.5:U*3)*pulse
   fade(g,life*(.51+.42*px(1-2*t)+.39*px((k-.75)*4)))
   if(id==='H01W'||id==='H03W'){
    g.scale(1,S);stroke(g,24,a-1.5,3,6,P,.92,z)
   }else if(size>1)wheel(g,P,size,t*.35,8,big)
   g.restore();break
  }
  case 'H05R':case 'H06R':case 'B04':case 'H02R':case 'F03':case 'F02':case 'H08W':case 'H08R':case 'H09W':case 'H09R':case 'H11R':case 'H13W':case 'H13R':
   if(pulse>.01){
    fade(g,life)
    wheel(g,P,R*pulse,t*(id==='H05R'?.27:-.45),id==='H06R'?5:8)
    const step=id==='B04'||id==='H02R'||id==='H08W'||id==='H09W'?1-k:wrap(t-.12,1)
    g.scale(1,S)
    arc(g,R*step,col(P[2],.86*(id==='H02R'||id==='B04'||id==='H08W'||id==='H09W'?1:1-step)),.59)
    if(id==='H02R'){
     const L=1.5*U
     arc(g,L,col(sun[1],.95),.43)
     line(g,[-L,0,L,0],col(sun[1],.51),.42)
     line(g,[0,L,0,-L],col(sun[1],.51),.42)
    }
    g.restore()
   }
   break
  case 'H03R':case 'B01':
   shift(g,x,y,1,S)
   stroke(g,U*3*pulse,t*6,5.8,8,P,.88,z);g.restore();break
  case 'H07R':case 'H10R':
   if(pulse>.01){fade(g,peak(k,.09,.37));wheel(g,P,6*U*pulse,t*.49,12,false);g.restore()}
   break
  case 'H04E':
   g.scale(1,S);stroke(g,R*.9,t*2,5.9,6.7,P,life*.74,z);break
  }
  return
 }
 if(id[0]==='H'){
  if(!id.endsWith('X')&&t<.4&&!vis.reduced&&(!low||e.source===vis.me?.id))flourish(g,e,P,t,low)
 }else if(t<.42){
  const v=t/.42
  light(g,P[0],0,-13,26,.61*(1-v))
  for(let j=0;j<6;j++){
   const u=tau*j/6+t*2,d=14*(1-v)
   spur(g,d*cos(u),d*sin(u)-12,u,8*(1-v),.73,P[2],.78*(1-v))
  }
 }
 // White water closes towards the rescuer, ending at the ally's live position.
 if(id==='H04X'&&Math.hypot(x,y)>6){
  for(const side of [-1,1]){
   const q=curve(low?5:12,v=>[x*v,y*v-10+side*8*sin(v*PI)*cos(8*v+9*t)])
   ribbon(g,q,3,P,life,.5,z)
  }
 }
 if(atTarget)g.translate(x,y)
 if(ultimate(g,e,t,k,P,false,low,kit,x,y))return
 switch(id){
 case 'H09X':{
  // Brief fletching at the start. The bow itself follows live charge.
  const actor=vis.actors.get(e.source)
  if(actor?.charge===undefined)break
  shift(g,actor.x-e.x,actor.y-e.y-16,1,1,Math.atan2(S*cos(actor.a),sin(actor.a)))
  const d=16*(1-out(k))
  for(const s of [-1,1])line(g,[-d-5,s*(8+d*.5),-d+2,s*3,-d+6,s*3],col(P[2],life),1.1)
  g.restore();break
 }
 case 'H03X':{
  // Two forearm trails close on the foe as the back strike lands.
  const u=px(t/.17),start=px(u-.57+k*.36)
  for(const side of [-1,1]){
   const q=curve(low?4:8,v=>{
    const l=lerp(start,u,v)
    return [x*l,y*l-13+side*9*sin(l*PI)]
   })
   ribbon(g,q,2.3,P,life*.72,.4,z)
   if(t>=.17)line(g,[x+side*16,y-18,x+side*9,y-13,x+side*16,y-8],col(P[2],1-k),1.4)
  }
  break
 }
 case 'H04X':
  fade(g,life)
  for(const sign of [-1,1]){
   const q=curve(low?6:14,v=>[sign*16*sin(PI*v),-34*v+5-6*k])
   ribbon(g,q,5,P,.89,.4,z)
  }
  // The crest closes around the ally being pulled, not the initial point.
  for(const s of [-1,1]){
   shift(g,s*11,-12,1,s)
   arc(g,7+4*(1-k),P[1],1.4,-1.32,2.53)
   arc(g,4+2*(1-k),P[2],.85,1,4.2)
   g.restore()
  }
  glint(g,0,-28-k*7,8,6,P)
  g.restore();break
 case 'H13X':{
  const beat=wrap(t+.6,1),pulse=sin(PI*beat)
  fade(g,life)
  for(const s of [-1,1]){
   const u=vis.reduced?0:t*2.35
   const d=16+7*pulse
   butterfly(g,s*d*cos(u),-20+s*11*sin(u*2),vis.reduced?1:.45+.54*Math.abs(sin(t*8)),P,s>0?1:0)
   if(!low)star(g,s*14*cos(u-.42),-20+s*10*sin((u-.42)*2),2,P[1],u)
  }
  g.restore();break
 }
 case 'H13R':case 'H13W':{
  fade(g,life)
  for(let j=0;j<(low?5:12);j++){
   const u=t*2+j*2.4,r=R*(.4+.6*(j%5)/4)
   const x=r*cos(u),y=S*r*sin(u)-17+8*sin(t*5+j),w=.35+.65*Math.abs(sin(t*9+j))
   butterfly(g,x,y,w,P,j)
  }
  g.restore();break
 }
 case 'H01R':if(!painted('fxwings'))dragon(g,t,k,low);break
 case 'H01W':case 'H03W':case 'F01':case 'H08E':case 'H11W':case 'H11X':{
  fade(g,life)
  if(id==='H11X'){
   for(const s of [-1,1]){
    shift(g,0,-9,s,1)
    for(let j=0;j<(low?2:3);j++){
     const d=15-j*5
     poly(g,[6,0,17,-d*.5,24-j*3,-d-6,19-j*2,-d,12,0],col(P[1],.65))
     line(g,[7,1,16,-d*.5,24-j*3,-d-6],P[2],.66)
    }
    g.restore()
   }
  }
  if(id!=='F01'&&id!=='H08E')g.translate(14*cos(a),14*S*sin(a))
  shield(g,P,t,id==='F01'||id==='H08E')
  if(id==='H03W')for(let j=0;j<2;j++){
   const v=j*PI+t*6
   current(g,0,-13,22*cos(v),-12+20*sin(v),8,P,Math.floor(t*19)+j)
  }
  g.restore();break
 }
 case 'H02W':case 'B02':case 'H06W':{
  fade(g,life)
  for(let sign of [-1,1]){
   shift(g,sign*10,-14,sign,1)
   light(g,P[0],0,0,11,.72,26)
   const h=.8+.18*sin(t*4)
   line(g,[0,16,6*h,9,7,-12,1,-20,-5,-14,-6,-6,-2,4],col(P[1],.71),.59)
   poly(g,[0,16,6*h,9,7,-12,1,-20,-2,-4],col(P[0],.37))
   for(let j=0;j<6;j++)star(g,r(j)*9,-18+wrap(j*13+t*17,34),1.1,col(P[2],.86),t)
   g.restore()
  }
  g.restore();break
 }
 case 'H03R':case 'B01':{
  const v=1-(1-k)**2
  const q=curve(16,f=>[x*v*f,y*v*f-11-sin(k*f*PI)*(id==='B01'?15:31)])
  ribbon(g,q,6,P,1,.32,z)
  if(id==='H03R')current(g,0,-11,q.at(-2),q.at(-1),6,P,z+Math.floor(t*19))
  else for(let j of [-1,1]){
   line(g,[x+j*6,y-2,x+j*13,y-13*px(k*2),x+j*16,y-29*k],col(P[1],life),1.28)
   line(g,[x+j*12,y-12*k,x+j*23,y-21*k],col(P[1],life),.99)
  }
  break
 }
 case 'H04W':gale(g,t,k,P,R,low);break
 case 'H07X':{
  const slow=vis.actors.get(e.source)?.tune===2
  if(slow)P=night
  const count=slow?2:4,spin=vis.reduced?0:t*(slow?-1.24:3.15)
  fade(g,life);g.scale(1,S)
  for(let i=0;i<count;i++){
   const b=i*tau/count+spin,r=slow?38:29+i%2*6
   for(let j=0;j<(low?1:3);j++)arc(g,r+2.1*j,col(P[1],.72-.16*j),.78,b-(slow?1.82:.86),b)
   shift(g,r*cos(b),r*sin(b)-12,1,1/S)
   note(g,0,0,slow?3.7:2.8,P,t)
   g.restore()
  }
  g.restore();break
 }
 case 'H04E':case 'H07W':{
  fade(g,life)
  for(let j=0;j<4;j++){
   const b=j*PI*.5+t*2.8
   const q=curve(14,f=>[R*.79*cos(b+f*2),R*.79*S*sin(b+f*2)-j*5-f*6])
   ribbon(g,q,id==='H04E'?6.3:2.6,P,.69,.35,z+j)
   if(id!=='H04E')note(g,q.at(-2),q.at(-1),2.89,P,t)
   else light(g,P[0],q.at(-2),q.at(-1),18,.36)
  }
  g.restore();break
 }
 case 'H05W':case 'H05E':case 'H10W':{
  fade(g,life)
  if(id==='H05W'||id==='H10W')shield(g,id==='H10W'?coral:lyre,t,true)
  else{
   const f=wash(g,-71,71,P[1],.38)
   poly(g,[-15,0,-6,-71,9,-71,15,0],f)
   light(g,P[0],0,-15,17,.53,39)
   for(let j=0;j<14;j++){
    const u=(j*2.399+t*2),h=wrap(j*11+t*37,43),x=cos(u)*15,y=sin(u)*S*15-h
    line(g,[x,y-2.25,x,y+2.25],P[2],.54);line(g,[x-1.8,y,x+1.8,y],P[2],.54)
   }
   glint(g,0,-31,15,7,P)
  }
  g.restore();break
 }
 case 'H05R':case 'H10E':
  fade(g,life);sanctuary(g,k,t,P,R,low);g.restore();break
 case 'H06Q':
  if(t>.16){
   fade(g,peak((t-.16)/.34))
   for(let i=-1;i<2;i++)ribbon(g,[x-17+i*6,y+3,x-4+i*6,y-13,x+18+i*6,y-29],5,P)
   g.restore()
  }
  break
 case 'H06R':{
  fade(g,life)
  const f=wrap(t+.77,1),s=PI*.74*Math.floor(t+.77)
  const v=(f-.5)*R*2.3,b=cos(s),h=sin(s)
  for(let i of [-1,1]){
   const side=R*.49*i
   const q=curve(12,p=>[b*v*p-h*side,(h*v*p+b*side)*S-12-7*sin(p*PI)])
   ribbon(g,q,7,P,.61,.58)
   wolf(g,b*v-h*side,(h*v+b*side)*S-14-9*sin(PI*f),.89*peak(f,.2,.79),P,t,b>=0?1:-1)
  }
  g.restore();break
 }
 case 'H07R':case 'H10R':{
  fade(g,peak(k,.051,.56))
  for(let j=0;j<5;j++){
   const angle=t*2+tau*j/5,d=(.35+.63*pulse)*6*U
   const q=curve(19,f=>{
    const a=angle-f*1.82
    return [d*cos(a),d*S*sin(a)-20-12*sin(f*5+t*3.8)-j*1.16]
   })
   ribbon(g,q,2.84,P,.82)
   note(g,q[0],q[1],4.1,P,t)
   note(g,q[14],q[15],2.19,P,t)
  }
  g.restore();break
 }
 case 'F02':case 'F03':fade(g,life);bell(g,t,P,id==='F03');g.restore();break
 case 'B04':eclipse(g,t,k,P,low);break
 }
}

/** One monster attack landing, in map units around the strike origin. */
function beast(g,e,P,k,t,x,y,floor,low){
 const z=e.salt,rr=i=>r(z+i),f=1-k
 // The entire corridor hits at release. The body and trailing needles
 // travel afterwards. A short pressure wave connects both ends immediately.
 if(!floor&&(e.mob==='rush'||e.mob==='line')&&t<.17){
  const len=Math.hypot(x,y),rush=e.mob==='rush',w=rush?e.r*.68:2
  shift(g,0,-5,1,1,Math.atan2(y,x))
  g.globalAlpha*=(1-t/.17)**2
  line(g,[0,0,len,0],P[2],rush?1.8:1)
  if(rush)for(const side of [-1,1]){
   const d=side*w*(.66+t*3)
   poly(g,[0,0,len*.31,d,len,0,len*.45,d*.41],col(P[1],.63))
   line(g,[len*.78,d,len,0],P[2],1.2)
  }
  g.restore()
 }
 switch(e.mob){
 case 'fork':case 'pour':case 'slips':case 'gaze':case 'gong':case 'breach':case 'inhale':
  if(floor)caveFloor(g,e,k,x,y,low)
  break
 case 'crate':{
  if(!floor)break
  shift(g,0,0,1,S)
  // Keep both edges of the ring legible even without particles.
  for(const radius of [19,e.r])arc(g,radius,col('#86e2ee',.84*f),1.24)
  if(!e.depth)arc(g,19+(e.r-19)*out(k),col('#a8ffff',f),2.2)
  g.restore();break
 }
 case 'beam':{
  if(!floor||!e.to)break
  const length=Math.hypot(x,y/S)
  shift(g,0,0,1,S);g.rotate(Math.atan2(y/S,x))
  for(let j=0;j<=10;j++)light(g,'#ff912e',length*j/10,0,14,.42*f,e.r)
  if(!e.depth)light(g,'#ffdc88',length*px((t-.045)/.33),0,21,f,e.r)
  g.restore();break
 }
 case 'leap':{ // a pounce: dust ring and three raking claw marks
  shift(g,0,0,1,S)
  if(floor){
   light(g,P[0],0,0,e.r*1.4,.5*f)
   arc(g,e.r*(.4+.7*out(k)),col(P[1],.7*f),.9)
  }else{
   g.rotate(e.a==null?rr(1)*tau:PI/2-e.a)
   for(let i=-1;i<=1;i++){
    const q=curve(8,(u)=>[(u-.5)*e.r*1.9,i*e.r*.32+sin(u*PI)*e.r*.18])
    const n=Math.max(2,Math.floor(q.length*px(k*4)/2))*2
    line(g,q.slice(0,n),col('#1a0a06',.75*f),2.1)
    line(g,q.slice(0,n),col(P[1],.95*f),1.05)
    line(g,q.slice(0,n),col(P[2],.9*f),.4)
   }
  }
  g.restore();break
 }
 case 'line':{ // a needle volley racing down the line
  if(floor){line(g,[0,0,x,y],col(P[0],.4*f),2.4);break}
  for(let i=0;i<(low?4:8);i++){
   const lag=rr(i)*.35,u=px((k-lag)/.45)
   if(u<=0||u>=1)continue
   const side=(rr(i+9)-.5)*5,len=.16
   const ax=x*u+(-y)*side/Math.hypot(x,y||1),ay=y*u+x*side/Math.hypot(x,y||1)
   const bx=ax-x*len,by=ay-y*len
   line(g,[bx,by-8,ax,ay-8],col(P[1],.85),.9);line(g,[bx*.5+ax*.5,by*.5+ay*.5-8,ax,ay-8],col(P[2],.95),.4)
   light(g,P[1],ax,ay-8,3.2,.7)
  }
  break
 }
 case 'rush':{ // a charge: skid marks, then the ground cracks where it stops
  if(floor){
   const d=Math.hypot(x,y)||1,nx=-y/d*5,ny=x/d*5,u=out(px(k*2.2))
   for(const s of [-1,1])line(g,[s*nx,s*ny,x*u+s*nx,y*u+s*ny],col(P[0],.55*f),1.6)
   if(k>.3){
    shift(g,x,y,1,S)
    for(let i=0;i<9;i++){
     g.save();g.rotate(i*.7+rr(i)*.5)
     const L=e.r*(1+rr(i+3))*out(px((k-.3)*3))
     const q=curve(5,(u,j)=>[u*L,(rr(i*7+j)-.5)*.3*L])
     line(g,q,col('#160d0a',.7*f),1.5);line(g,q,col(P[1],.9*f),.6)
     g.restore()
    }
    g.restore()
   }
  }else if(k>.3){
   g.translate(x,y-6);chips(g,z,low?6:12,(k-.3)/.7,e.r*1.7,P,true)
  }
  break
 }
 case 'fan':{ // crystal shards bursting out of the cone
  if(floor){
   shift(g,0,0,1,S,0)
   g.rotate(e.a!=null?Math.PI/2-e.a:0)
   g.beginPath();g.moveTo(0,0);g.arc(0,0,e.r*out(k),-(e.angle||.8),(e.angle||.8));g.closePath()
   g.fillStyle=col(P[0],.3*f);g.fill();g.restore();break
  }
  const base=e.a!=null?Math.PI/2-e.a:0
  for(let i=0;i<(low?6:11);i++){
   const a=base+(rr(i)-.5)*2*(e.angle||.8),d=e.r*out(px(k*1.6))*(.45+.6*rr(i+5))
   const sx=cos(a)*d,sy=sin(a)*d*S-8-6*sin(k*PI),s2=2.2+2.6*rr(i+2)
   shift(g,sx,sy,1,1,a+k*6*(rr(i+7)-.5))
   poly(g,[0,-s2,s2*.45,0,0,s2*1.3,-s2*.45,0],col(P[1],.85*f))
   poly(g,[0,-s2*.6,s2*.2,0,0,s2*.7,-s2*.2,0],col(P[2],.9*f))
   g.restore()
  }
  break
 }
 case 'arc':{ // The descent is drawn during wind-up. The crater starts on impact.
  const u=k
  if(floor){shift(g,0,0,1,S);light(g,P[0],0,0,e.r*1.5,.6*(1-u));arc(g,e.r*(.5+.8*out(u)),col(P[1],.8*(1-u)),1.3);arc(g,e.r*(.3+.5*out(u)),col(P[2],.6*(1-u)),.5);g.restore()}
  else{g.translate(0,-6);flash(g,P,e.r*.9,u);chips(g,z,low?6:12,u,e.r*1.4,P,true)}
  break
 }
 default:{ // blades and bites: one hot crescent and sparks
  if(floor)break
  shift(g,0,-8,1,S,e.a!=null?Math.PI/2-e.a:0)
  stroke(g,(e.r||30)*.75,-(e.angle||1)+k*.6,2*(e.angle||1)*out(px(k*2.4)),(e.r||30)*.32,P,f,z)
  g.restore()
  if(k>.2){g.translate(0,-8);chips(g,z,low?4:8,(k-.2)/.8,(e.r||30)*.9,P)}
 }
 }
}
// Direction and phase come from the confirmed strike. Replace a portion of
// the generic spark burst with a short, weapon-specific contact mark.
function contact(g,e,k,R,P){
 const f=1-k,u=out(k),h=e.hero,reach=R*(.28+.92*u)
 const a=Math.atan2(S*cos(e.a),sin(e.a))
 shift(g,0,0,1,1,a)
 if(h===2||h===9){
  // Shaft through the point of impact, two vanes peeling away behind.
  spur(g,-R*f,0,0,R*f+reach,1.45*f,P[2],.96)
  for(const s of [-1,1])spur(g,reach*.48,0,s*2.64,R*.55*f,1.75*f,P[1],.9)
 }else if(h===7||h===10){
  for(let i=-1;i<=1;i++){
   const x=reach*(.72+i*.21)
   g.beginPath();g.moveTo(x,-R*.62);g.quadraticCurveTo(x+R*.62*f,0,x,R*.62)
   g.strokeStyle=col(P[i+1],.81*f);g.lineWidth=1.35;g.stroke()
  }
 }else if(h===4||h===8||h===13){
  for(let i=0;i<5;i++){
   const phase=tau*i/5+u*.56
   shift(g,reach*cos(phase),reach*sin(phase),R*f*.27,R*f*.13,phase)
   poly(g,[-1,0,0,-1,1.5,0,0,1],P[1]);poly(g,[-1,0,0,-1,1.5,0],P[2])
   g.restore()
  }
 }else if(h===3||h===1||h===11){
  // The pressure front only occupies the side facing away from the attacker.
  arc(g,reach,col(P[1],f),2.4*f+.3,-1.13,1.13)
  for(const j of [-1,0,1])spur(g,0,0,j*.43,reach*(j?1.2:1.72),1.62*f,P[2],.84)
 }else{
  g.rotate(-.65)
  poly(g,[-R*f,0,0,-2*f,reach*1.55,0,0,2*f],P[2])
  spur(g,-R*.62*f,4,0,R*1.35*f,.9,P[1],.84)
 }
 g.restore()
}
function paint(g,e,vis,floor,low){
 // 合唱 runs from the singer wherever she walks, not from where she began.
 if(e.key==='H10X'&&e.type==='cast'){const q=vis.actors.get(e.source);if(q){e.x=q.x;e.y=q.y}}
 const h=vis.scale,[u,v]=vis.screen(e)
 const t=e.age,k=px(t/e.life),P=e.p
 if(u< -226*h||v< -226*h||u>vis.W+226*h||v>vis.H+292*h)return
 let to=e.to
 if(e.type==='cast'&&moving.has(e.key)){
  const actor=vis.actors.get(e.ally||e.source)
  if(actor?.dead)return
  if(actor)to=actor
 }
 const x=to?to.x-e.x:0,y=to?to.y-e.y:0
 const ally=!e.mob&&!!e.source&&e.source!==vis.me?.id&&!vis.actors.get(e.source)?.foe
 shift(g,u,v,h)
 const danger=vis.frame.threats?.length&&!floor&&!e.mob
 // Preserve the monster's attack, the local player and support aimed at
 // them. Thin out overlapping ally flourishes inside a live danger area.
 // Dawnfield already paints a moving sundial. Its separate opening
 // flare must leave the caster and the warning beneath their feet visible.
 const dawn=e.key==='H09R'&&!e.mob&&!vis.actors.get(e.source)?.foe
 const quietDawn=dawn&&(vis.reduced||vis.frame.threats?.length)
 if(quietDawn&&(e.type==='nova'||!floor&&e.type==='cast')){
  g.restore();return
 }
 const guard=ally&&e.ally===vis.me?.id
 let opacity=ally?(guard?.72:low?.31:.53):1
 if(ally&&!guard&&vis.risk)opacity*=.29
 else if(danger)opacity*=ally?.56:.84
 if(ally&&!guard&&vis.crowded)opacity*=floor?.52:.31
 if(vis.crowded&&!e.mob&&!floor&&!guard&&['burst','hit','nova'].includes(e.type))opacity*=ally?.46:.76
 if(dawn&&e.type==='nova')opacity*=floor?.52:.23
 if(e.depth&&e.type==='hit'&&!floor)opacity*=.64
 if(quietDawn&&floor)opacity*=.48
 g.globalAlpha=opacity*(vis.reduced?.72:1)
 if(e.mob){beast(g,e,P,k,t,x,y,floor,low);g.restore();return}
 if(e.key==='H13P'&&e.type==='bolt'&&!(e.way&&e.duration===.3)||e.key==='H03X'&&e.type==='slash')g.globalAlpha*=.58
 if(e.key==='H08P'&&e.type==='nova')g.globalAlpha*=floor?.61:.35
 if(e.key==='H08X'&&e.type==='wave')g.globalAlpha*=.52
 if(supportArt(g,e,vis,floor,low)||styleArt(g,e,vis,floor,low)||bladeArt(g,e,vis,floor,low)){g.restore();return}
 decal(g,e,k,t,x,y,floor)
 switch(e.type){
 case 'knack':if(wayLife[e.key])wayFx(g,e,t,k,floor,low);else knackArt(g,e,P,t,k,x,y,floor,low);break
 case 'cast':summon(g,e,P,t,k,x,y,floor,low,vis);break
 case 'hit':
  if(floor){
   const f=1-k,R=(e.r||13)*(e.heavy?2.1:1.6)*out(px(k*2.2)),a=PI*.5-(e.a||0)
   shift(g,0,0,1,S)
   light(g,P[0],0,0,R*1.1,.4*f);arc(g,R,col(P[1],.8*f),1.3*f+.2)
   // A scuff thrown the way the blow went.
   for(let i=0;i<5;i++)spur(g,cos(a+(i-2)*.24)*R*.5,sin(a+(i-2)*.24)*R*.5,a+(i-2)*.24,R*(.55+.5*r(e.salt+i)),1.1*f,P[1],.7*f)
   g.restore()
  }else{
   const radius=(e.r||13)*(e.crit?1.62:1)
   const local=!low&&!vis.crowded&&e.source===vis.me?.id&&e.hero&&Number.isFinite(e.a)&&vis.strokeBudget>0
   const spot=local&&!danger&&locateContact(e,vis)
   if(spot)g.translate(spot.x,spot.y)
   else g.translate(0,-12)
   fade(g,1-k)
   const accent=!low&&!ally&&e.hero&&Number.isFinite(e.a)&&(e.heavy||e.crit)
   if(local){
    vis.strokeBudget--
    if(e.hero===1||e.hero===11||e.hero===12)g.globalAlpha*=1-.79*out(ramp(.078,.223,t))
    contactStroke(g,e,k,P,vis)
   }else if(accent)contact(g,e,k,radius,P)
   if(!spot&&!low&&(e.crit||e.heavy)){
    const a=PI*.5-(e.a||0)
    for(let i=0;i<(accent?4:8);i++){
     const n=e.salt+i*11,b=a+(r(n)-.5)*1.95,d=radius*(.28+out(k)*(1+r(n+1)))
     const x=d*cos(b),y=S*d*sin(b)+k*k*radius*.6
     spur(g,x,y,b,radius*(.41-.29*k),.27+r(n+2)*.61,P[i%2+1],1-k)
    }
    if(k<.32)light(g,P[1],0,0,radius*1.23,.5*(1-k/.32))
   }
   if(spot){
    if(k<.45)glint(g,0,0,radius*(1-k*2),radius*.37,P,e.salt*.174)
   }else{
    glint(g,0,0,radius*(1-.4*k),radius*.57,P,e.salt*.174)
    chips(g,e.salt,low?6:accent?7:13,k,radius*1.29,P)
   }
   g.restore()
  }
  break
 case 'slash':
  if(e.key==='H12P'&&e.silent&&e.heavy){
   if(floor&&!low&&!vis.frame.threats?.length&&!vis.crowded&&e.source===vis.me?.id)emberSeam(g,e,k)
  }else slash(g,e,P,k,t,floor,low)
  break
 case 'bolt':missile(g,e,P,t,x,y,floor,low,vis);break
 case 'rush':case 'beam':channel(g,e,P,k,t,x,y,floor,low);break
 case 'wave':breaker(g,e,P,t,x,y,floor,low);break
 case 'nova':case 'burst':
  if(floor)smash(g,e,P,k,low)
  else{
   // The new silhouette already supplies the light. Spare the actor a
   // second opaque star while preserving the actual impact and floor radius.
   if(vis.apparition&&e.source===vis.me?.id&&e.key?.endsWith('R'))g.globalAlpha*=.46
   erupt(g,e,P,k,low)
  }
  break
 }
 g.restore()
}
// In a group, reserve each target's fresh impact for the local player.
// Otherwise keep the strongest allied hit in that 80 ms interval. Do not
// merge separate targets, enemy blows, numbers or status events.
export function sharedContacts(fx,vis,chosen){
 chosen.clear()
 for(const e of fx){
  if(e.type!=='hit'||e.who==null||!e.hero||e.mob||e.thorn)continue
  const own=e.source===vis.me?.id,u=vis.actors.get(e.source)
  if(!own&&(!u?.player||u.foe))continue
  const key=e.who,prev=chosen.get(key)
  if(!prev||e.age<prev.age-.08||Math.abs(e.age-prev.age)<=.08&&
   (own||prev.source!==vis.me?.id&&((e.crit?2:e.heavy?1:0)>=(prev.crit?2:prev.heavy?1:0))))chosen.set(key,e)
 }
}
export class SpellLayer{
 constructor(){this.fx=[];this.serial=0;this.casters=new Set();this.contacts=new Map();preloadDecals()}
 clear(){this.fx.length=0;this.contacts.clear()}
 add(e,zone){
  e=caveEvent(e,zone)
  const life=bladeLife(e)||styleLife(e)||supportLife(e)||lifespan(e)
  if(!life)return false
  const fx=this.fx
  // Recasting replaces the old link / stance, but not delayed damage.
  if(e.type==='cast'&&['H01X','H02X','H07X','H10X','H12X'].includes(e.key)){
   const i=fx.findIndex(q=>q.type==='cast'&&q.key===e.key&&q.source===e.source&&
    (e.key!=='H02X'||e.ally===q.ally))
   if(i>=0)fx.splice(i,1)
  }
  // The counter can release before the full stance expires.
  if(e.key==='H12X'&&e.type==='slash'){
   const i=fx.findIndex(q=>q.type==='cast'&&q.key===e.key&&q.source===e.source)
   if(i>=0)fx.splice(i,1)
  }
  if(fx.length>=100){
   const at=fx.findIndex(q=>q.type==='hit'||q.basic)
   fx.splice(Math.max(0,at),1)
  }
  const mark={...e,p:family(e),age:0,life,salt:(++this.serial*37)%511}
  bindBlade(mark,fx);bindCue(mark,fx)
  fx.push(mark)
  return true
 }
 draw(vis,g,floor,dt=0){
  if(!this.fx.length){vis.crowded=false;return}
  const low=vis.reduced||vis.view.quality==='low'||vis.view.strained||this.fx.length>25
  if(!floor)vis.strokeBudget=vis.risk?1:3
  let casts=0
  this.casters.clear()
  for(const e of this.fx)if(e.type==='cast'&&e.age<1){
   casts++
   const source=vis.actors.get(e.source)
   if(!e.mob&&source?.player&&!source.foe)this.casters.add(e.source)
  }
  vis.crowded=casts>=4||this.casters.size>=3
  if(vis.crowded)sharedContacts(this.fx,vis,this.contacts)
  const pressure=vis.risk&&this.casters.size>=6
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round'
  // Reserve hit slots for the local hero. Cull repeated ally impacts before
  // doing any drawing, but keep the timing of every event and all casts.
  const cap=low?7:19
  let mine=0,hits=0,extras=0
  if(!floor)for(const e of this.fx)if(e.type==='hit'&&e.source===vis.me?.id)mine++
  let shared=Math.max(0,cap-mine)
  for(const e of this.fx){
   const own=e.source===vis.me?.id
   let show=true
   if(e.type==='hit'){
    const winner=vis.crowded&&!own&&e.hero&&!e.mob&&!e.thorn&&this.contacts.get(e.who)
    const actor=winner&&vis.actors.get(e.source)
    if(winner&&winner!==e&&actor?.player&&!actor.foe&&Math.abs(winner.age-e.age)<=.08)show=false
    else if(floor)show=!low&&(e.heavy||e.crit)&&(own||!vis.risk)
    else if(own)show=hits++<cap
    else show=shared-- > 0
   }else if(low&&!own&&!e.mob&&e.basic)show=extras++<4
   if(show){
    const compact=!own&&vis.crowded&&!e.mob&&!vis.actors.get(e.source)?.foe&&e.ally!==vis.me?.id
    // During a raid warning, give other allied flourishes one small
    // coloured stroke at the caster's feet. The underlying fields, local
    // effects, support directed at us and hostile casts keep their layers.
    if(pressure&&compact&&e.type==='cast'&&vis.actors.get(e.source)?.player){
     if(floor){
      const [x,y]=vis.screen(vis.actors.get(e.source))
      shift(g,x,y,vis.scale,vis.scale*S)
      g.globalAlpha=peak(e.age/e.life)*.48
      arc(g,8,e.p[1],1.2,.25,PI-.25)
      g.restore()
     }
    }else paint(g,e,vis,floor,low||compact)
   }
   if(!floor)e.age+=dt
  }
  g.restore()
  if(!floor)this.fx=this.fx.filter(e=>e.age<e.life)
 }
}
