/** Client-only impact marks. No extra textures, lights or network timers. */
import {S,U,clamp} from './core.js'
import {themeFor,hot} from './regions.js'
import {polygon} from './nav.js'
import {PI,tau,cos,sin,out,px,line,dot,poly,arc,star,glowAt,shade} from './ink.js'

export const lean=v=>v.reduced||v.view?.strained||v.view?.quality==='low'
export const particleLimit=v=>v.reduced?64:lean(v)?116:v.frame?.threats?.length?180:300

function nearest(x,y,a,b,u,v){
 const dx=u-a,dy=(v-b)/S
 const f=clamp(((x-a)*dx+(y-b)/S*dy)/(dx*dx+dy*dy||1),0,1)
 return {x:a+dx*f,y:b+dy*f*S,d:Math.hypot(x-a-dx*f,(y-b)/S-dy*f)}
}
function deck(z,x,y){
 const covers=([a,b,u,v,w])=>nearest(x,y,a,b,u,v).d<w/2
 return z.bridges?.some(covers)||z.walkways?.some(covers)
}
export function surface(z,x,y){
 if(hot(z))return 'cinder'
 if(z.water?.some(p=>polygon(x,y,p)))return deck(z,x,y)?'stone':'water'
 return themeFor(z).surface||(z.mood==='ice'?'frost':'stone')
}

// Most water is out of bounds. A nearby blow can disturb the water,
// but leave the impact itself at the actor's feet.
export function shore(z,{x,y},reach){
 if(!z.water?.length||hot(z)||deck(z,x,y))return null
 let best=null
 for(const p of z.water){
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   const q=nearest(x,y,p[i],p[i+1],p[j],p[j+1])
   if(q.d>=reach||!q.d)continue
   // Painted banks extend past the water mask. Leave room for the rocks
   // and the expanding outer ring, skipping narrow channels.
   const u=q.x+22*(q.x-x)/q.d,v=q.y+22*(q.y-y)/q.d
   if(polygon(u,v,p)&&!deck(z,u,v)){best={x:u,y:v};reach=q.d}
  }
 }
 return best
}

export function imprint(v,e){
 if(!v.zone||v.reduced)return
 const own=e.source!=null&&e.source===v.me?.id
 const heavy=e.type==='hit'&&(e.crit||e.heavy)
 if(!heavy&&!e.fracture&&e.type!=='death'&&!['arc','leap','rush'].includes(e.mob))return
 const priority=own||e.big||e.fracture
 const list=v.marks,small=lean(v)
 if(small&&!priority)return
 const at=e.mob==='rush'&&e.to||e
 // A volley landing on one spot needs only one spray. Reserve the last
 // slots for a break or for the player even when allies hit first.
 const max=small?5:12
 if(!priority&&list.length>=max-3)return
 if(heavy&&list.some(m=>m.age<.15&&Math.hypot(m.x-at.x,m.y-at.y)<13))return
 const push=(kind,point,r)=>{
  while(list.length>=max){
   const i=list.findIndex(q=>!q.priority)
   list.splice(i<0?0:i,1)
  }
  list.push({x:point.x,y:point.y,kind,age:0,priority,r,
   angle:Number.isFinite(e.a)?PI/2-e.a:(point.x+point.y)*.31,duration:kind==='frost'?1.14:kind==='water'?.78:.61})
 }
 const kind=surface(v.zone,at.x,at.y),r=clamp(e.r||16,13,32)
 if(kind==='stone'&&priority){
  const water=shore(v.zone,at,r+8)
  if(water)push('water',water,Math.min(11,r*.65))
 }
 push(kind,at,r)
}
export function groundMarks(v,g,dt){
 const list=v.marks
 if(!list.length)return
 if(v.reduced){list.length=0;return}
 const s=v.scale,small=lean(v),threat=v.frame.threats?.length
 if(small&&list.length>5)list.splice(0,list.length-5)
 let alive=0
 for(const m of list){
  const k=px(m.age/m.duration)
  m.age+=dt
  if(k>=1)continue
  list[alive++]=m
  const [x,y]=v.screen(m),r=m.r*s
  if(x<-2*r||y<-2*r||x>v.W+2*r||y>v.H+2*r)continue
  const u=out(k),f=1-k
  g.save();g.translate(x,y);g.scale(r,r*S);g.rotate(m.angle)
  g.globalAlpha=f*(threat?.38:.87)
  if(m.kind==='water'){
   for(let i=0;i<3;i++){
    const d=u*1.4-i*.23
    if(d>0){
     arc(g,d,'#204866',.055,-2.8,1.5)
     arc(g,d+.025,'#b4f3ff',.025,-2.78,1.35)
     arc(g,d,'#86eaff',.02,1.7,2.9)
    }
   }
  }else{
   const frost=m.kind==='frost',cinder=m.kind==='cinder'
   const tint=frost?'#b3f3ff':cinder?'#ffb962':'#dbc2a0'
   const n=small?4:frost?6:8
   for(let i=0;i<n;i++){
    const a=i*tau/n,d=(.78+.21*sin(i*13+m.x))*out(px(k*3.8))
    g.save();g.rotate(a)
    if(m.kind==='sand'){
     arc(g,d*.77,'#9c6644',.08,-.25,.29)
     arc(g,d*.86,'#fcd589',.04,-.21,.21)
    }else if(frost){
     line(g,[.1,.02,d*.54,.08,d,.02],'#346288',.047)
     poly(g,[.16,0,d*.54,.06,d,0,d*.53,-.025],shade('#76dcff',.55))
     line(g,[.1,0,d*.54,.06,d,0],'#edfdff',.022)
     for(const q of [-1,1])line(g,[d*.56,.06,d*.76,.16*q],tint,.023)
    }else{
     line(g,[.16,0,.43*d,.08,.65*d,0,d,.1],'#211c25',.061)
     line(g,[.16,.03,.43*d,.11,.65*d,.03,d,.13],shade(tint,cinder?.92:.52),.022)
    }
    g.restore()
   }
  }
  g.restore()
  for(let i=0;i<(small?3:7);i++){
   const a=m.angle+(i-3)*.8,d=r*u*(.55+.56*cos(i*7.7)),lift=r*(.32+.34*(i%3))*sin(k*PI)
   const X=x+cos(a)*d,Y=y+sin(a)*d*S-lift,w=clamp(r*.071,1.3,5)*f
   g.save();g.translate(X,Y);g.rotate(a+u*4)
   g.globalAlpha=threat?.4:.92
   const c=m.kind==='water'?'#c4f7ff':m.kind==='frost'?'#82dfff':m.kind==='cinder'?'#ffae4b':'#b49a77'
   poly(g,[-w,0,0,-w*.84,w*1.6,0,0,w],m.kind==='stone'?'#3a3336':c)
   poly(g,[-w,0,0,-w*.84,w*1.6,0],m.kind==='stone'?c:'#fff4db')
   g.restore()
  }
 }
 list.length=alive
}

// A fractured crest opens into beveled splinters. A death sheds smaller,
// upward-drifting embers instead. Both fade without drawing a false hazard.
export function finishMark(g,e,s,k,small,reduced){
 const death=e.type==='death',c=e.c,u=out(k),f=1-k
 const r=clamp(e.r||20,16,death?40:32)*s
 const n=small?5:death?9:12
 g.translate(0,-s*(death?8:13))
 glowAt(g,c,0,0,r*(.55+u*.42),f*f*.62)
 if(reduced){star(g,0,0,r*.48,shade(c,.85*f),.32);return}
 if(!death){
  for(let j=0;j<4;j++){
   const a=PI*.25+j*PI/2
   arc(g,r*(.34+.46*u),shade('#dcfcff',f),2.6*f+.3,a+.13+u*.38,a+1.42)
  }
 }
 for(let j=0;j<n;j++){
  const b=j*tau/n+e.seed,d=r*(.16+u*(.76+.26*sin(j*8.3))),w=r*f*(death?.046:.075)
  const X=d*cos(b),Y=d*sin(b)*S-r*(death?k*1.5:sin(PI*k)*.33)
  g.save();g.translate(X,Y);g.rotate(death?b+u*3:b)
  poly(g,[-w*2,0,0,-w,3*w,0,.32*w,w],shade(c,.75))
  poly(g,[-w*2,0,0,-w,3*w,0],'#f3ffff')
  g.restore()
 }
}

// Sample the player's posed boots before the ground pass. Keep at most
// three short scuffs, anchored on the map even during a camera push.
export function footfalls(v,g,dt){
 const p=v.me,a=v.view?.actors?.get(p?.id)
 if(!p?.player||!a?.space||p.dead||p.dash||p.pose==='dodge'||p.lift>0||p.trail||
   lean(v)||v.frame.threats?.length||v.apparition||dt>.16){
  v.boots=null;return false
 }
 let state=v.boots
 if(state?.a!==a){
  const left=a.space.getObjectByName('footL'),right=a.space.getObjectByName('footR')
  if(!left||!right)return false
  state=v.boots={a,steps:[],speed:0,run:0,feet:[{joint:left},{joint:right}]}
 }
 const speed=p.speed||0
 const brake=speed<12&&state.speed>=12&&state.run>.12
 state.run=speed>=28?state.run+dt:speed<12?0:state.run
 state.speed=speed
 const s=v.scale
 let low=null
 for(const foot of state.feet){
  const point=foot.joint.localToWorld(v.joint.set(0,0,.076))
  foot.x=point.x*U;foot.y=point.z*U*S;foot.h=point.y
  if(!low||foot.h<low.h)low=foot
  const press=px((.23-foot.h)/.14)
  if(press>0){
   const [x,y]=v.screen(foot)
   g.save();g.translate(x,y);g.scale(s,s*S);g.rotate(PI/2-p.a)
   g.scale(1,.55);dot(g,0,0,3.1,shade('#130e18',press*.34));g.restore()
  }
  foot.land=speed>26&&foot.up&&foot.h<.153
  if(foot.h>.205)foot.up=true
  if(foot.land)foot.up=false
 }
 if(brake||low.land){
  if(state.steps.length===3)state.steps.shift()
  state.steps.push({x:low.x,y:low.y,a:PI/2-p.a,age:0,brake,kind:v.yule?'frost':surface(v.zone,low.x,low.y)})
 }
 for(const m of state.steps){
  m.age+=dt
  const k=px(m.age/(m.brake?.39:.235)),f=1-k
  if(!f)continue
  const [x,y]=v.screen(m),water=m.kind==='water'
  const tint=water?'#a3ebff':m.kind==='frost'?'#e2f6ff':m.kind==='cinder'?'#ffaf60':m.kind==='sand'?'#ffd490':'#d9bf99'
  g.save();g.translate(x,y);g.scale(s,s*S);g.rotate(m.a)
  const d=out(k)*(m.brake?16:8)
  if(water)arc(g,d,tint,f*.74,.32,5.69)
  else{
   // Raked edges and a soft dust fan behind the planted sole.
   for(const side of [-1,1]){
    const r=side*(1.2+d*.26)
    if(m.brake){
     poly(g,[1,side,-d,r*.68,-d*.4,r*.9],shade('#231d20',f*.58))
     line(g,[0,side,-d*.44,r*.81,-d*1.12,r*.7],shade(tint,f*.72),.42)
    }
    for(let i=0;i<4;i++){
     const u=.32+i*.215
     dot(g,-d*u,r*u*(1+.33*sin(4*i)),(.8+i*.61)*(.55+k),shade(tint,f*f*.43))
     dot(g,-d*(u+.23),r*(u+.42),(.32+i*.11)*f,shade(tint,.86*f))
    }
   }
  }
  g.restore()
 }
 while(state.steps[0]?.age>=.39)state.steps.shift()
 return true
}
