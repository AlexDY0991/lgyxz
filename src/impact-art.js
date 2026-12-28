/** Client-only impact marks. No extra textures, lights or network timers. */
import {S,clamp} from './core.js'
import {themeFor,hot} from './regions.js'
import {polygon} from './nav.js'
import {PI,tau,cos,sin,out,px,line,poly,arc,star,glowAt,shade} from './ink.js'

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
