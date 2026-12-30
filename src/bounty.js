/** Presentation clips only. Authoritative casts, hazards and damage stay in
 * encounters. A rehearsal may sample any phase, in any order. Local x is
 * forward, y goes across the lane. A red floor is the proposed footprint. */
import {S,shape} from './core.js'
import {line,poly,arc,dot,star,glowAt,shade,px,PI,tau,sin,cos} from './ink.js'

export const studies={
 pincers:['crab','iron','合钳','wedge'],
 tide:['crab','iron','退潮震','ring'],
 fork:['elk','wind','分风角','fork'],
 grove:['elk','wind','听风林','grove'],
 beacon:['ray','ray','引灯照','lane'],
 eddy:['ray','ray','双潮眼','pools'],
 shards:['wyrm','wing','折晶扇','fan'],
 ridge:['wyrm','wing','裂脊','ridge']
}
const ease=x=>px(x)**2*(3-2*px(x))
const step=(p,a,b)=>ease((p-a)/(b-a))
export function study(u){
 const q=u?.study
 if(!q||!u.foe||u.player||u.dead||u.stagger||u.stun||u.cast||u.pose||!Number.isFinite(q.p)||q.p<=0||q.p>=1)return
 if(Object.hasOwn(studies,q.id)&&studies[q.id][0]===shape(u.model))return q
}
export function perform(b,{id,p},reduced=false){
 // Anticipation, recoil and release all return to the unmodified rig.
 const gain=reduced?.38:1
 const load=step(p,0,.4)*(1-step(p,.43,.57))*gain
 const hit=step(p,.42,.57)*(1-step(p,.6,.97))*gain
 const lag=step(p,.52,.67)*(1-step(p,.67,1))*gain
 const root=b.hips,head=b.neck.rotation,body=b.chest.rotation
 if(id==='pincers'||id==='tide'){
  const snap=id==='pincers'
  for(const s of [-1,1]){
   const side=s<0?'L':'R',claw=b['arm'+side].rotation
   claw.y+=s*(snap?.8*load-.66*hit:.36*load+.45*hit)
   claw.x-=snap?.32*load+.22*hit:1.31*load-.41*hit
   claw.z+=s*(snap?.26*load:.55*load-.36*hit)
   b['thumb'+side].rotation.y+=s*(.68*load-.23*hit)
  }
  root.position.y+=(snap?-.07:.2)*load-.11*hit
  body.x-=.28*load-.27*hit
 }else if(id==='fork'||id==='grove'){
  const rear=id==='grove'
  root.rotation.x+=rear?-.57*load+.22*hit:.24*load-.12*hit
  root.position.y+=rear?.25*load-.068*hit:-.083*load
  head.x+=rear?-.35*load+.63*hit:.71*load-.54*hit
  head.y+=rear?.18*lag:-.58*load+.56*hit
  b.mane.rotation.z+=.47*load-.62*lag
  b.chime.rotation.x+=.82*load-1.11*lag
  for(const s of ['L','R']){
   b['thighf'+s].rotation.x-=rear?1.03*load+.22*hit:.27*load
   b['calff'+s].rotation.x+=rear?1.51*load+.5*hit:.48*load
   b['thighb'+s].rotation.x+=rear?.52*load:.14*hit
  }
 }else if(id==='beacon'||id==='eddy'){
  const roll=id==='eddy'
  root.position.y+=.41*load-.34*hit
  body.z+=roll?-.82*load+.94*hit:.16*lag
  body.x+=roll?.26*load-.39*hit:-.54*load+.58*hit
  b.lure.rotation.x-=.9*load-1.23*lag
  b.tail.rotation.x+=.86*load-.75*lag
  for(const s of [-1,1])b[s<0?'finL':'finR'].rotation.z+=s*(roll?.99*load-.62*hit:.65*load-1.02*hit)
 }else{
  const spread=id==='shards'
  body.x-=.24*load-.29*hit
  head.x-=spread?.56*load-.32*hit:.18*load-.61*hit
  b.jaw.rotation.x+=.42*load+.84*hit
  b.tail2.rotation.y+=.65*load-.94*lag
  root.position.y+=spread?-.13*load:.38*load-.18*hit
  for(const s of [-1,1]){
   const k=s<0?'L':'R'
   b['wing'+k].rotation.z+=s*(spread?.82*load-.85*hit:-.62*load+.72*hit)
   b['span'+k].rotation.y-=s*(.74*load-.61*lag)
   b['thighf'+k].rotation.x-=spread?.22*load:.93*load
   b['calff'+k].rotation.x+=spread?.41*load:1.55*load
  }
 }
}
const colors={crab:['#ee7c42','#ffe3a9'],elk:['#79ebc3','#eaffce'],ray:['#4fcbee','#fff0ac'],wyrm:['#81acff','#f2fcff']}
const stripes={fork:[-.45,.45],lane:[0],fan:[-.82,-.41,0,.41,.82],ridge:[0]}
const pools={grove:[[35,-30],[59,0],[35,30]],pools:[[45,-23],[45,23]]}
function circle(g,x,y,r){
 g.moveTo(x+r,y);g.arc(x,y,r,0,tau)
}
function outline(g,kind){
 g.beginPath()
 if(kind==='wedge'){
  g.moveTo(0,0);g.arc(0,0,61,-.8,.8);g.closePath()
 }else if(kind==='ring'){
  circle(g,0,0,64);circle(g,0,0,31)
 }else if(pools[kind]){
  for(const [x,y] of pools[kind])circle(g,x,y,kind==='pools'?20:14)
 }else for(const a of stripes[kind]){
  g.save();g.rotate(a)
  const w=kind==='lane'?11:kind==='ridge'?15:kind==='fan'?4:7
  g.rect(kind==='fan'?21:16,-w,kind==='fan'?57:62,w*2)
  g.restore()
 }
}
function crest(g,r,a,b,width,c,edge){
 const path=[]
 for(let i=0;i<=24;i++){
  const t=i/24,f=a+(b-a)*t
  path.push(r*cos(f),r*sin(f))
 }
 const inner=[]
 for(let i=24;i>=0;i--){
  const t=i/24,f=a+(b-a)*t,h=r-width*sin(PI*t)
  inner.push(h*cos(f),h*sin(f))
 }
 poly(g,path.concat(inner),shade(c,.76))
 line(g,path,edge,.66)
}
function burst(g,kind,t,c,edge,low){
 const f=1-t,d=1-f**3
 if(kind==='wedge'){
  for(const s of [-1,1]){
   g.save();g.scale(1,s);g.translate(30,27*f)
   crest(g,29,-1.74,.27+1.1*d,7*f+2,c,edge);g.restore()
  }
  star(g,53,0,9*f,edge,PI/2)
 }else if(kind==='ring'){
  for(let i=0;i<9;i++)crest(g,31+d*33,i*tau/9+t*.28,i*tau/9+.63+t*.28,5*f+1,c,edge)
  arc(g,30+d*26,shade(c,.72),1.3*f)
 }else if(pools[kind]){
  for(const [x,y] of pools[kind]){
   g.save();g.translate(x,y)
   const r=(kind==='pools'?20:14)*(.52+.48*d)
   for(let i=0;i<3;i++)crest(g,r-i*3.5,t*4+i*2,t*4+i*2+3,3.4,c,edge)
   star(g,0,0,7*f,edge,t*2);g.restore()
  }
 }else for(const a of stripes[kind]){
  g.save();g.rotate(a)
  const x=20+d*53
  if(kind==='ridge'){
   for(let j=0;j<7;j++){
    const k=px((x-14-j*8)/17)
    if(!k)continue
    const X=19+j*8,Y=(j%2?1:-1)*4
    poly(g,[X-6,Y,X+10*k,Y-12*k,X+5,Y+6*k],c)
    poly(g,[X-6,Y,X+10*k,Y-12*k,X,Y+1],edge)
   }
  }else if(kind==='lane'){
   glowAt(g,c,47,0,44,.89,13)
   poly(g,[15,0,28,-7*f,83,0,28,7*f],c)
   line(g,[14,0,82,0],edge,1.85);star(g,74,0,8*f,edge,PI*.5)
  }else if(kind==='fork'){
   g.translate(x-14,0)
   crest(g,15,-1.43,1.43,5,c,edge)
   for(const s of [-1,1])line(g,[-20,4*s,7,6*s,13,2*s],shade(edge,.74),.75)
  }else{
   poly(g,[18,0,x,-3.6,x+10,0,x,3.6],c)
   poly(g,[x-12,0,x,-3.6,x+10,0],edge)
  }
  g.restore()
 }
 if(!low)for(let i=0;i<19;i++){
  const a=kind==='ring'?i*2.4:sin(i*17)*.89,r=17+d*(21+25*sin(i*7.3))
  dot(g,r*cos(a),r*sin(a),(.3+.49*(i%3))*f,edge)
 }
}
export function warning(v,g,u,q){
 const [family,,,kind]=studies[q.id],p=q.p,[x,y]=v.screen(u)
 const [c,edge]=colors[family],low=v.reduced||v.view.strained||v.view.quality==='low'
 g.save();g.translate(x,y);g.scale(v.scale,v.scale*S);g.rotate(PI/2-u.a)
 if(p<.55){
  const t=p/.55
  outline(g,kind)
  g.fillStyle=shade('#8f0b16',.2+.31*t);g.fill('evenodd')
  g.strokeStyle='#4a0d11';g.lineWidth=1.38;g.stroke()
  g.strokeStyle='#ffb47b';g.lineWidth=.61;g.stroke()
  g.save();g.clip('evenodd')
  g.beginPath();g.arc(0,0,84*t,0,tau)
  g.fillStyle=shade('#ff472d',.23);g.fill()
  arc(g,84*t,'#ffe8ae',.85);g.restore()
 }else{
  const t=(p-.55)/.45
  g.globalAlpha*=1-step(t,.37,1)
  g.globalCompositeOperation='lighter'
  burst(g,kind,low?.56:t,c,edge,low)
 }
 g.restore()
}
