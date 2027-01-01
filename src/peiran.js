// 裴燃. Cast events carry anticipation only. Each cut, turn, fissure and
// contact comes from a separate authoritative event, even on the last tick.
import {S} from './core.js'
import {tip} from './combat-strokes.js'
import {px,out,PI,tau,sin,cos,line,poly,shade,star,glowAt} from './ink.js'
const red='#e43316',fire='#ff7025',gold='#ffc65c',white='#fff3c6',iron='#c3d9ec'
const heat=[red,fire,gold,white],ash=['#79311e','#dd6425','#ffa741',white]
const noise=n=>.5+.5*sin(n*47.8+sin(n*23)*3.8)
const smooth=t=>px(t)**2*(3-2*px(t))
const active=e=>!e.mob&&e.way!=null&&/^H12[QWER]$/.test(e.key)
export function bladeLife(e){
 if(!active(e))return
 if(e.type==='cast'){
  if(e.key==='H12R'&&e.way&&e.fork===1)return 8.5
  if(e.key==='H12E')return e.way?(e.fork===1?4:3):1
  if(e.key==='H12W')return e.way&&e.fork===1?4:1.24
 }
 if(e.type==='slash')return e.way?.53:e.heavy?.42:.245
 if(e.type==='burst')return e.way?.54:.306
}
export function bindBlade(e,fx){
 if(!active(e))return
 for(let i=fx.length-1;i>=0;i--){
  const c=fx[i]
  if(c.source!==e.source||c.type!=='cast'||!active(c))continue
  if(e.type==='cast'){
   if(e.key!=='H12E')c.spent=true
   if(c.key===e.key&&c.key!=='H12R')c.stale=true
   continue
  }
  if(c.key!==e.key)continue
  if(e.type==='slash'||e.type==='burst'){
   e.index=c.beats||0;c.beats=e.index+1
   if(c.key==='H12R'&&c.way&&c.fork===1)c.life=c.age+8
   c.release=c.age
  }
  if(e.type==='hit'&&e.who!=null){
   if(e.key==='H12R'&&e.way&&e.fork===1)(c.marked??=new Set()).add(e.who)
   if(e.key==='H12W'&&e.way&&e.fork===1)(c.contacts??=new Set()).add(e.who)
  }
  break
 }
}
// Drive the existing captured clips. Freeze the weapon, never the camera,
// the enemy's telegraph or a teammate. Leave dodges and stuns alone.
export function bladeBeat(fx,u){
 if(u.dead||u.stun||u.stagger||u.pose==='dodge'||u.pose?.startsWith('attack'))return
 for(let i=fx.length-1;i>=0;i--){
  const c=fx[i]
  if(c.source!==u.id||c.type!=='cast')continue
  if(!active(c)||c.stale)return
  const t=c.age,s=c.key[3],heavy=c.way===1,ult=s==='R',spin=s==='W',dash=s==='E'
  const charge=heavy&&!spin&&!dash,wind=ult?.5:.3
  const n=c.beats||0,dt=t-(c.release??0)
  let clip='attack',phase,turn=0,bend=0,guard=0,weight=1
  if(dash){
   if(t>.41)return
   const d=sin(PI*px(t/.41))
   clip=heavy?'attack3':'attack2';phase=.12+.57*t/.41
   bend=(heavy?.44:.29)*d;guard=(heavy?.51:-.33)*d;turn=-.32*d;weight=d
  }else if(charge){
   clip='attack3'
   if(!n){
    if(t>wind+.14)return
    const k=smooth(t/(wind*.88))
    weight=smooth(t/.086);phase=.07+.215*k;turn=-.45*k;bend=-.23*k;guard=.58*k
   }else{
    // The pause begins at contact, including packet-delayed impacts.
    const hold=ult?.102:c.fork===1&&c.big?.118:.061
    if(dt>hold+.31)return
    const k=smooth((dt-hold)/.31)
    // At .38 the measured blade tip reaches the opponent. Later samples
    // already wrap the sword around the shoulder, losing the contact.
    weight=1-smooth((k-.61)/.39);phase=.38+.62*k
    bend=.43*(1-k);turn=.16*(1-k);guard=.25*(1-k)
   }
  }else if(spin){
   const span=heavy?.41:.22
   if(dt>span+.08)return
   const k=px(dt/span)
   phase=.19+.72*k;clip=heavy?'attack3':'attack2'
   turn=tau*(heavy?out(k):k);bend=.18*sin(PI*k);weight=1-smooth((k-.77)/.23)
  }else{
   const last=n===(ult?6:2)
   if(dt>(last?.31:.24))return
   clip=ult&&last?'attack3':n%2===0&&n?'attack2':'attack'
   const k=px(dt/(last?.31:.175))
   phase=n?.36+.64*k:.12+.21*px(t/.06)
   weight=n?1-smooth((k-.65)/.35):smooth(t/.05)
   turn=(n%2?1:-1)*.26*weight;bend=last?.23*weight:0
  }
  return {clip,phase,turn,bend,weight,guard,charged:charge}
 }
}

// Layered tapered ribbons. The narrow hot ridge and ragged dry strokes
// run along the same curve, so the split edge survives phone downsampling.
function ribbon(g,path,width,p,low){
 const n=low?12:24
 for(let j=0;j<(low?3:6);j++){
  const size=[1,.53,.105,.047,.03,.013][j]*width
  const offset=[0,.21,.41,-.66,.87,-1][j]*width
  const left=[],right=[]
  for(let i=0;i<=n;i++){
   const u=i/n,t=j<3?u:(.04*j+u*(1-.053*j))
   const w=sin(PI*u)**.78*(.53+.47*u)
   const z=offset*w+(j>2?.043*width*sin(i+j):0)
   left.push(...path(t,z+size*w))
   right.push(path(t,z-size*w))
  }
  g.beginPath();g.moveTo(left[0],left[1])
  for(let i=2;i<left.length;i+=2)g.lineTo(left[i],left[i+1])
  for(let i=n;i>=0;i--)g.lineTo(...right[i])
  g.fillStyle=shade(p[[0,1,3,1,2,1][j]],[.48,.75,1,.64,.77,.56][j]);g.fill()
 }
}
function sparks(g,k,r,low,seed=0){
 if(k>=1)return
 const u=out(k)
 for(let i=0;i<(low?5:18);i++){
  const a=noise(i+seed)*tau,x=r*u*cos(a)*(.31+.65*noise(i*7)),y=-r*u*(.16+.77*noise(i+14))+r*k*k*.92
  const l=.035+.129*noise(i*4)
  line(g,[x,y,x-x*l,y+(r*.69-r*k)*l],shade(i%3?gold:white,1-k),.34+.57*noise(i))
 }
}
function sweep(g,e,k,low,spin){
 const heavy=e.way===1
 const w=heavy?9.7:3.1
 const reach=e.r*(spin?.93:.91),start=spin?-.93:-e.angle
 const span=spin?tau*.92:2*e.angle
 const dir=e.flip?-1:1,lift=(e.index||0)%3-1
 g.translate(0,-11)
 const begin=start+span*.65*k*k,end=start+span*(.46+.54*out(px(k*3.7)))
 g.globalAlpha*=(1-k*k)
 const path=(t,z)=>{
  const a=(begin+(end-begin)*t)*dir+(spin?k*3.7:PI/2-e.a)
  const r=(reach+z)*(spin?1:.84+.16*sin(PI*t))
  return [r*cos(a),S*r*sin(a)+(spin?6*cos(a+lift):lift*(t-.5)*19)]
 }
 ribbon(g,path,w,heavy?ash:heat,low)
 const [x,y]=path(.81,0)
 glowAt(g,fire,x,y,heavy?31:17,.5)
 if(!low){
  for(let i=0;i<13;i++){
   const [a,b]=path(noise(i),w*(1.6+noise(i+16)*1.5)*k)
   line(g,[a,b,a*.94,b*.94-k*4],shade(i%2?gold:white,.67),.51)
  }
 }
}
// Fissure in projected coordinates, branching off the weapon axis.
function split(g,x,y,k,low,wide){
 const d=Math.hypot(x,y/S)
 g.save();g.scale(1,S);g.rotate(Math.atan2(y/S,x));g.globalAlpha*=1-k*k
 const len=d*out(px(k*4)),n=Math.ceil(len/5),w=wide?3.2:1.68
 const seed=Math.floor(x+y),points=[0,0]
 g.globalCompositeOperation='source-over'
 for(let i=1;i<=n;i++){
  const a=Math.min((i+.68*(noise(i+4)-.5))*5,len),b=w*(noise(i+seed)-.5)*2.1
  points.push(a,b)
  if(!low&&noise(i+51)>.63){
   const sign=noise(i*5)>.5?1:-1,q=(6+noise(9*i)*13)*sign
   poly(g,[a-w,b,a-5,q*.61,a+1,q,a-3,q*.56,a+w,b],'#210f0bda')
   line(g,[a,b,a-4,q*.56],shade(fire,.83),.67)
  }
 }
 line(g,points,'#271718ce',3.3*w)
 line(g,points,'#6a2e16',w*1.91)
 g.globalCompositeOperation='lighter'
 line(g,points,shade(fire,.88),w);line(g,points,gold,w*.29)
 for(let i=0;i<n;i+=3)glowAt(g,red,i*5,0,w*6,.27,w*3)
 g.restore()
}
// Loose plates. A hot chipped edge lifts out of the deck, then falls
// through its own shadow. No screen-space blast over the victim.
function stones(g,k,r,low,wheel){
 if(k>=1)return
 const n=low?6:wheel?22:31
 g.save();g.globalCompositeOperation='source-over';g.globalAlpha*=1-k*k
 for(let i=0;i<n;i++){
  const a=tau*i/n+noise(i)*.25,d=r*(wheel?.83+.26*noise(i+2):.34+.68*noise(i+2))
  const x=d*cos(a)*(.73+.37*k),y=d*S*sin(a)*(.73+.37*k)
  const h=(wheel?20:44)*(.19+.81*noise(i+99))*sin(PI*Math.sqrt(k))
  const w=(wheel?3:5)*(.32+.68*noise(7*i+2))
  g.save();g.translate(x,y)
  poly(g,[-w,0,0,-w*.32,w,0,0,w*.36],'#23171885')
  g.translate(0,-h);g.rotate(a+k*5)
  poly(g,[-w,0,-w*.46,-w*.79,w,-w*.4,w*.7,w*.44,-w*.36,w*.95],'#412723')
  poly(g,[-w,0,-w*.46,-w*.79,w,-w*.4,w*.43,0],i%3?'#99694a':gold)
  line(g,[-w,0,-w*.46,-w*.79,w,-w*.4],i%3?fire:white,.59)
  g.restore()
 }
 g.restore()
}
function flurry(g,e,k,low){
 const last=e.heavy,angle=[-.62,.42,-.31,1.04,.12,-.91][e.index%6]||0
 const x=sin(e.a)*(e.r-16),y=S*cos(e.a)*(e.r-16)-13
 g.translate(x,y);g.rotate(sin(e.a)<0?-angle:angle)
 const len=(last?54:38)*(1-.23*k),drift=(e.flip?-1:1)
 g.globalAlpha*=1-k*k
 ribbon(g,(t,z)=>[(2*t-1)*len*drift,z+12*(t-.42)**2],last?(e.fork===1?8:6):2.63,heat,low)
 glowAt(g,fire,0,0,len,.44,8)
 if(last)sparks(g,k,35,low,e.salt)
}
function cleave(g,e,k,low){
 const x=sin(e.a),y=S*cos(e.a),r=e.r,ult=e.key==='H12R'
 const h=ult?61:44
 g.globalAlpha*=1-k*k
 const end=px(.77+out(px(k*6))*.35)
 const path=(u,z)=>{
  const t=end*u+(1-u)*.74*k,a=t*1.97-.55
  return [x*(.14*r+.76*r*sin(a))+z*(.36+t),y*(.14*r+.76*r*sin(a))-h*cos(a)-3+z*(1-t)]
 }
 ribbon(g,path,(ult?14:10)*(1-.6*k),ash,low)
 const [X,Y]=path(.88,0)
 glowAt(g,fire,X,Y,38,.52)
 if(!low)sparks(g,k,38,false,4)
}
function edge(g,v,e,c,power,low){
 const a=v.view.actors?.get(e.source)
 if(!a?.group?.visible)return
 const bone=a.bladeGrip??=a.space.getObjectByName('heldL')
 if(!bone)return
 const x=tip(bone,.16),y=tip(bone,1.21)
 line(g,[x.x-e.x,x.y-e.y,y.x-e.x,y.y-e.y],shade(c,power),1.72)
 glowAt(g,c,y.x-e.x,y.y-e.y,low?9:16,.67*power)
}
function dashing(g,e,k,low,hero){
 const dx=e.to.x-e.x,dy=e.to.y-e.y,d=Math.hypot(dx,dy)
 if(d<1)return
 const h=e.way,dir=e.again?-1:1
 g.translate(0,-10);g.rotate(Math.atan2(dy,dx))
 if(h){
  // The leading edge follows the actual shoulder even if a wall
  // shortens the rush. A single bow wave breaks into hot chips.
  const travel=hero?px(((hero.x-e.x)*dx+(hero.y-e.y)*dy)/(d*d)):out(px(k*2.35))
  g.translate(d*travel,0)
  g.globalAlpha*=1-smooth((k-.29)/.62)
  const r=19+11*out(k)
  const bow=(t,z)=>{
   const a=(t-.5)*2.58
   return [(r+z)*cos(a)-7,(r+z*.6)*sin(a)]
  }
  ribbon(g,bow,6.9,ash,low)
  glowAt(g,gold,r-8,0,11,.63,26)
  for(const side of [-1,1]){
   const length=Math.min(42,d*travel+8)
   ribbon(g,(u,z)=>[7-length*u,side*(14+u*(9+7*k))+z],1.68,[red,fire,white,white],true)
   if(!low)for(let i=0;i<8;i++){
    const x=8-length*noise(i+8),y=side*(11+17*noise(i*3)+k*10)
    poly(g,[x-6,y+side*1.4,x,y-1,x+2,y,x,y+.63],i%3?gold:white)
   }
  }
  return
 }
 const n=low?2:5,end=out(px(k*2.35)),start=.81*k*k
 g.globalAlpha*=1-k
 for(let i=0;i<n;i++){
  const y=i-(n-1)/2
  ribbon(g,(u,z)=>[(start+(end-start)*u)*d,y*6*(1-u*.7)+dir*sin(PI*u)*8+z],
   i===2?3.5:1.35,e.again?[red,red,white,white]:heat,true)
 }
}
function mantle(g,t,c,low){
 for(const s of [-1,1]){
  ribbon(g,(u,z)=>[s*(7+5*sin(u*PI)+z+1.4*sin(u*7+t*9)),-2-26*u],1.5,[c,c,white,white],true)
  if(!low)glowAt(g,c,s*9,-14,8,.33,21)
 }
}
function cast(g,e,v,floor,low){
 const u=v.actors.get(e.source),t=e.age,s=e.key[3],h=e.way,f=e.fork
 if(!u||u.dead||u.stun||e.stale){e.stale=true;return}
 if(s==='R'&&e.marked&&!floor){
  for(const id of e.marked){
   const target=v.actors.get(id)
   if(!target||target.dead||target.gone){e.marked.delete(id);continue}
   const x=target.x-e.x,y=target.y-e.y-(target.boss?53:34)
   g.save();g.translate(x,y)
   g.globalAlpha*=px((e.life-t)*3)
   glowAt(g,red,0,0,11,.72)
   poly(g,[-5,-4,0,-1,5,-4,2,2,0,6,-2,2],gold)
   line(g,[-3,-6,0,-4,3,-6],white,.85)
   g.restore()
  }
 }
 if(h&&(s==='Q'||s==='R')&&!e.beats){
  const p=px(t/(s==='Q'?.3:.5))
  if(t>(s==='Q'?.41:.61))return
  if(!floor)edge(g,v,e,gold,p,low)
  g.translate(u.x-e.x,u.y-e.y)
  if(floor)glowAt(g,red,0,0,27,.55*p,18)
  else for(let i=0;i<(low?4:12);i++){
   const k=(p+noise(i))%1,a=tau*noise(i+5),r=10+(1-k)*36
   const x=cos(a)*r,y=sin(a)*r*S
   line(g,[x,y-13,.79*x,.79*y-13],shade(gold,k),.92)
  }
 }
 if(floor)return
 if(s==='E'&&f===1&&h&&!e.spent)edge(g,v,e,red,.86,low)
 g.translate(u.x-e.x,u.y-e.y)
 if(s==='E'&&f===2&&t<e.life){
  g.globalAlpha*=px((e.life-t)*5)
  mantle(g,t,h?iron:fire,low)
 }
 if(s==='W'&&h&&f===1&&e.contacts&&!e.spent){
  if(!e.big)for(const id of e.contacts){
   const q=v.actors.get(id)
   if(q?.chief||q?.boss||q?.elite)e.big=true
  }
  if(e.big&&t<.6)glowAt(g,gold,0,-12,24,.77*(1-t/.6))
 }
 if(s==='R'&&!h&&f===1&&t<.83)mantle(g,t,gold,true)
 if(s==='W'&&!h&&f===2&&t<.22){
  for(let i=0;i<4;i++){
   const a=i*PI/2+4*t,d=83-270*t
   line(g,[d*cos(a),d*S*sin(a),.66*d*cos(a+.17),.66*d*S*sin(a+.17)],shade(white,.74),1.1)
  }
 }
}
export function bladeArt(g,e,v,floor,low){
 const t=e.age,k=px(t/e.life),h=e.way,s=e.key?.[3],f=e.fork
 if(e.basic===12&&e.type==='slash'&&e.way!=null){
  if(!floor&&e.blood)edge(g,v,e,red,1-k,low)
  if(!floor&&!h&&f===1){g.globalAlpha*=.63;sweep(g,e,k,true,false);return true}
  return false
 }
 if(e.key==='H12P'&&e.type==='burst'&&h&&f===2){
  if(floor)for(let i=0;i<5;i++)split(g,e.r*cos(tau*i/5),e.r*S*sin(tau*i/5),k,true,false)
  else sparks(g,k,34,low)
  return true
 }
 if(e.key==='H12K'&&e.type==='knack'){
  const danger=v.risk||v.frame.threats?.length
  if(danger)g.globalAlpha*=.38
  if(floor){
   glowAt(g,fire,0,0,e.r,.68*(1-k),e.r*S)
   if(!danger&&!low)for(let j=0;j<7;j++){
    const a=j*tau/7+noise(j)*.54,d=e.r*(.37+.48*noise(j+4))
    split(g,d*cos(a),d*S*sin(a),k,true,false)
   }
  }else{
   stones(g,k,e.r,low||danger,false)
   sparks(g,k,52,low||danger,43)
  }
  return true
 }
 if(!active(e))return false
 if(e.depth&&!floor&&(e.type==='rush'||e.type==='burst'))return true
 const risk=v.frame.threats?.length||v.risk
 if(risk)g.globalAlpha*=floor?.23:.58
 low=low||!!risk
 if(e.type==='cast'){cast(g,e,v,floor,low);return true}
 if(e.type==='hit'){
  const u=v.actors.get(e.who),big=u&&(u.elite||u.boss||u.chief)
  if(u&&h&&s==='Q'&&f===1&&big&&!e.checked){
   const c=v.spells.fx.findLast(q=>q.type==='cast'&&q.source===e.source&&q.key===e.key)
   if(c)c.big=true
   e.checked=true
  }
  if(floor)return true
  g.translate(0,-12)
  if(!h&&s==='Q'&&f===2){
   const hero=v.actors.get(e.source)
   if(hero&&!hero.dead){
    const d=out(k),x=(hero.x-e.x)*d,y=(hero.y-e.y)*d-13*sin(PI*d)
    line(g,[x,y,x*.7,y*.7-4],shade('#ff2e35',1-k),1.9);glowAt(g,'#ff1c28',x,y,9,1-k)
   }
  }
  if(!h&&s==='Q'&&f===1){
   // Burn ticks have a who but no attack direction.
   glowAt(g,red,0,-k*9,15,1-k)
   for(let i=-1;i<2;i++)line(g,[3*i,3,5*i,-6-9*k+3*i],shade(fire,1-k),1.5)
  }
  if(s==='R'&&f===2&&u?.dead){
   if(h)ribbon(g,(p,z)=>[z+7*p,-105*p],7*(1-k),heat,low)
   else line(g,[-23,-3,19,1],shade(white,1-k),1.5)
  }
  if(h&&s==='W'&&f===2&&u&&!big&&!u.player){
   const hero=v.actors.get(e.source)
   if(hero)line(g,[0,0,(u.x-hero.x)*.41,(u.y-hero.y)*.41],shade(gold,1-k),1.3)
  }
  if(!low||h)sparks(g,k,h?32:19,low,e.salt)
  glowAt(g,h?gold:fire,0,0,h?23:14,.76*(1-k))
  if(k<.46)star(g,0,0,(h?15:9)*(1-k*2),white,(e.a||0)+.61)
  return true
 }
 if(e.type==='rush'){
  if(!floor)dashing(g,e,k,low,v.actors.get(e.source))
  else if(h)split(g,e.to.x-e.x,e.to.y-e.y,k,true,false)
  return true
 }
 if(e.type==='wave'&&e.to){
  if(floor)split(g,e.to.x-e.x,e.to.y-e.y,k,low,false)
  return true
 }
 if(e.type==='burst'){
  if(!floor){
   if(h)stones(g,k,e.r,low,true)
   sweep(g,e,k,low,true)
  }else if(h)glowAt(g,fire,0,0,e.r,.33*(1-k),e.r*S)
  return true
 }
 if(e.type==='slash'){
  if(e.depth&&!floor)return true
  if(h){
   if(floor)split(g,e.r*sin(e.a),S*e.r*cos(e.a),k,low,s==='R')
   else cleave(g,e,k,low)
  }else if(!floor){if(s==='R')flurry(g,e,k,low);else sweep(g,e,k,low,false)}
  return true
 }
 return false
}
