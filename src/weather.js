import {wreckFloor} from './wreck-cues.js'
import {study,warning as studyWarning} from './bounty.js'
import {FightLabels} from './fight-labels.js'
import {backdrop,wake} from './ultimate-stage.js'
import {release,weaponPaths} from './combat-strokes.js'
/**
 * Ground geometry is projected onto a transparent pass under the animated
 * meshes. Motion, sparks and labels are drawn above them. Gameplay and art
 * use the same circles, capsules and cones, including their lock times.
 */
import {wayArt,wareArt,wayWords} from './wayside-art.js'
import {timeStroke,counterMark,supportFloor,interruptMark} from './time-art.js'
import {Vector3} from 'three'
import {regionFloor} from './region-floor.js'
import {footprints,storyThings} from './story-art.js'
import {hot} from './regions.js'
import {airBudget} from './battle-light.js'
import {footfalls,imprint,groundMarks,finishMark,lean,particleLimit} from './impact-art.js'
import {tr,span,own,either} from './tongue.js'
import {briarRims} from './briar.js'
import {drawStrike,foreground,imminent} from './telegraph.js'
import {SpellLayer,hues} from './sorcery.js'
import {rimed} from './knack-art.js'
import {NPCS} from './npcs.js'
import {AURA} from './loot.js'
import {handAt,affixes} from './signs.js'
import {S,U,clamp,lerp,dir,dst,seedRng,heroes,shape} from './core.js'
import {crownOf,CROWNS} from './hunts.js'
import {sink,casing,tau,PI,sin,cos,wrap,px,out,GOLD,FIRE,MINT,ICE,LILAC,textFace,uiFace,makeCanvas,shade,glowAt,cloudLayer,path,poly,line,arc,star,lozenge,dot,rune} from './ink.js'
import {stature} from './toon.js'
const rnd=Math.random
const life={number:1.04,hit:.26,cast:.32,slash:.35,bolt:.324,beam:.34,burst:.48,break:.55,smoke:.88,
 nova:.82,heal:.52,ward:.53,rise:1.17,shine:.75,shatter:.37,rush:.28,wings:.99,death:.68,
 meteor:.79,firework:1.98,loot:1.08,click:.47,fall:.8,ping:2.3,wave:.52}
/** 风雪路: how high the baskets stand over the points beside them. */
const BASKET={fire1:50,fire2:36,fire3:32}
export class Details {
 constructor(canvas){
  this.canvas=canvas;this.g=canvas.getContext('2d')
  this.spells=new SpellLayer();this.marks=[];this.joint=new Vector3()
  this.floor=makeCanvas(1024,640);this.f=this.floor.getContext('2d')
  this.time=0;this.dpr=1;this.particles=[];this.fx=[];this.stride=new Map()
  this.hidden=false;this.reduced=false;this.W=1280;this.H=720
 }
 reset(z){
  this.lastAnchor=null
  this.boots=null;this.marks.length=0;this.spells.clear();this.fx.length=0;this.particles.length=0;this.stride.clear();this.zone=z
  const r=seedRng(z.id+395)
  this.air=Array.from({length:228},()=>({x:r(),y:r(),z:.18+r()*.82,t:r()*tau,s:r()}))
 }
 resize(w,h,ratio){
  this.W=w;this.H=h;this.dpr=ratio
  this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio)
  this.g.setTransform(ratio,0,0,ratio,0,0)
  this.floorRatio=Math.min(1,ratio,1320/w)
  this.floor.width=Math.max(1,Math.floor(w*this.floorRatio));this.floor.height=Math.max(1,Math.floor(h*this.floorRatio))
  this.f.setTransform(this.floor.width/w,0,0,this.floor.height/h,0,0)
 }
 burst(where,n,c,speed=55,size=1,height=6,wide=1){
  n=Math.min(lean(this)?n>>1:n,particleLimit(this)-this.particles.length)
  for(let i=0;i<n;i++){
   const a=rnd()*tau,d=(.18+rnd()*.82)*speed
   this.particles.push({x:where.x,y:where.y,z:height,dx:sin(a)*d*wide,dy:cos(a)*d*S*wide,dz:d*(.13+rnd()),t:0,life:.23+rnd()*.48+.002*speed,radius:(.23+.54*rnd())*size,c:i%4===0?'#ffedbe':c,seed:rnd()})
  }
 }
 /** Pieces thrown the way a blow went, instead of evenly all round. */
 spray(o,n,c,speed){
  n=Math.min(lean(this)?n>>1:n,particleLimit(this)-this.particles.length)
  for(let i=0;i<n;i++){
   const a=o.a+(rnd()+rnd()-1)*.8,d=(.35+rnd()*.65)*speed
   this.particles.push({x:o.x,y:o.y,z:9+rnd()*8,dx:sin(a)*d,dy:cos(a)*d*S,dz:d*(.1+rnd()*.5),t:0,life:.35+rnd()*.4,radius:.45+.7*rnd(),c:i%3===0?'#ffedbe':c,seed:rnd()})
  }
 }
 event(o){
  if(!o.type||!Number.isFinite(o.x)||!Number.isFinite(o.y))return
  if(o.beat){
   this.fx.push({...o,type:'timing',t:0,duration:o.beat==='rewind'?.61:o.beat==='counter'?.31:.24})
   if(this.fx.length>148)this.fx.shift()
   if(o.type!=='number')return
  }
  imprint(this,o)
  if(this.spells.add(o,this.zone?.id))return
  const duration=o.duration||life[o.type]||.42,c=o.c||GOLD
  if(o.type==='number'&&this.hideText)return
  // Rapid hits from one source on one target fold into a single growing
  // number instead of a stack of small ones.
  if(o.type==='number'&&o.source!=null&&/^\d+$/.test(o.text)){
   const a=this.fx.find(q=>q.type==='number'&&q.who===o.who&&q.source===o.source&&q.t<.22&&/^\d+$/.test(q.text))
   if(a){
    a.text=String(+a.text+ +o.text);a.t=Math.min(a.t,.04);a.count=(a.count||1)+1
    a.x=o.x;a.y=o.y
    if(o.style==='crit'||o.style==='ult'&&a.style!=='crit'){a.style=o.style;a.c=o.c}
    return
   }
  }
  const recent=o.type==='number'?this.fx.filter(a=>a.type==='number'&&a.who===o.who&&a.t<.4).length:0
  this.fx.push({...o,c,t:0,duration,seed:rnd(),shift:recent%3*.62,dx:rnd()*9-4.5})
  if(this.fx.length>148)this.fx.shift()
  switch(o.type){
  case 'nova':case 'meteor':this.burst(o,38,c,85,1.35,5,1.16);break
  case 'shatter':case 'break':this.burst(o,21,c,59,1.14,15);break
  case 'hit':this.burst(o,7,c,27,.734,14)
   if((o.heavy||o.crit)&&o.a!=null&&o.source===this.me?.id)this.spray(o,o.heavy?13:9,c,o.heavy?120:92)
   break
  case 'burst':this.burst(o,14,c,46,.79,5);break
  case 'rise':case 'heal':this.burst(o,13,c,52,.8,0,.26);break
  case 'death':case 'fall':this.burst(o,o.small?9:24,c,o.small?62:45,o.small?.6:1,8)
   if(o.small)break
   if(o.a!=null)this.spray(o,o.big?34:15,c,o.big?150:105)
   break
  case 'firework':this.burst(o,78,c,124,1.31,54,.8);break
  }
 }
 prepare(view,frame,dt){
  this.time=view.clock;this.scale=view.scale
  this.actors=new Map(frame.units.map(u=>[u.id,u]))
  this.me=frame.me||frame.units[0];this.frame=frame
  this.screen=(p,h=0)=>view.screen(p.x,p.y-h)
  this.view=view
  const limit=particleLimit(this)
  if(this.particles.length>limit)this.particles.length=limit
  const g=this.f,w=this.W,h=this.H,sc=this.scale,t=this.time
  g.clearRect(0,0,w,h)
  // A painted lantern that has gone out: shade over the lamp and its pool of light.
  if(this.zone?.bulbs)for(const b of frame.points||[]){
   const p=this.zone.bulbs[b.id]
   if(!p||b.lit!==false)continue
   for(const [X,Y,r,flat,d] of [[p[0],p[1],p[2]*1.5,1,.93],[p[3],p[4],78,S,.72]]){
    const [x,y]=this.screen({x:X,y:Y}),R=r*sc
    g.save();g.translate(x,y);g.scale(1,flat)
    const q=g.createRadialGradient(0,0,R*.3,0,0,R);q.addColorStop(0,shade('#04070f',d));q.addColorStop(1,shade('#04070f',0))
    g.fillStyle=q;g.fillRect(-R,-R,2*R,2*R);g.restore()
   }
  }
  if(view.u.scenery.value)regionFloor(g,view)
  this.yule?.floor(this,g)
  footprints(g,this,frame.prints)
  for(const b of frame.points||[]){
   const [x,y]=this.screen(b)
   if(x<-150||y<-200||x>w+150||y>h+200||b.spent&&!b.marked)continue
   const chosen=b.marked||frame.objective?.id===b.id
   if(!b.lit&&!chosen&&b.kind!=='gate'&&b.kind!=='exit')continue
   const c=b.clear===false?'#846247':b.kind==='gate'||b.cold?ICE:GOLD
   g.save();g.translate(x,y);g.scale(1,S);g.globalCompositeOperation='lighter'
   glowAt(g,c,0,0,sc*(chosen?26:17),chosen?.26:.17)
   if(b.marked||b.kind==='boss'||b.kind==='exit'&&b.clear||b.kind==='gate'&&chosen)rune(g,sc*(b.marked?18:13.6),c,t*.32)
   if(b.portal)vortex(g,sc,t,b.id==='down'?'#b27cff':'#8fe3ff')
   g.restore()
  }
  for(const x of frame.fields||[])this.field(x,g,frame.t)
  const boots=footfalls(this,g,dt)
  groundMarks(this,g,dt)
  this.risk=imminent(frame.threats,this.me)
  backdrop(g,this,this.apparition)
  this.spells.draw(this,g,true)
  this.road(g,true)
  // Between two frames from the server the clock hands keep turning.
  if(frame.t!==this.beatT){this.beatT=frame.t;this.beatAt=t}
  const now=frame.t+Math.min(.15,t-this.beatAt)
  this.warnTime=this.liveTime??frame.t
  for(const u of frame.units)if(u.study){
   const clip=study(u)
   if(clip&&!frame.threats?.length)studyWarning(this,g,u,clip)
  }
  for(const x of frame.threats||[]){
   if(x.cue||x.rift)drawStrike(this,x,g)
   else this.warning(x,g,x.hand?now:frame.t)
  }
  if(frame.zone===74||frame.zone===75)wreckFloor(this,g)
  for(const u of frame.units){
   if(u.dead||u.gone)continue
   const [x,y]=this.screen(u)
   if(x<-110||x>w+110||y<-110||y>h+128)continue
   const me=u.id===this.me?.id
   if(u.speed>26&&!(me&&boots)){
    const last=this.stride.get(u.id)||0
    if(t-last>(u.speed>67?.112:.186)){
     this.stride.set(u.id,t);this.burst(u,u.trail?4:2,u.trail?ICE:this.yule?'#eef5ff':hot(this.zone)?FIRE:'#c9b395',8,.43,.11)
    }
   }
   if(u.glow)this.halo(g,u,x,y)
   // A champion stands in a ring of its trait's colour.
   if(u.affix){
    const c=affixes[u.affix]?.c||GOLD,r=sc*(u.radius||9)*1.25
    g.save();g.translate(x,y);g.scale(1,S);g.globalCompositeOperation='lighter'
    glowAt(g,c,0,0,r*1.7,.3);arc(g,r,shade(c,.85),1.6);arc(g,r*1.22,shade(c,.45),1,t*1.6,t*1.6+4.2);g.restore()
   }
   const hover=this.hover===u.id||this.me?.lock===u.id
   const rival=u.player&&u.foe
   if(u.boss||u.elite||me||hover||rival){
    const c=u.foe?u.stagger?ICE:'#ff7750':u.pet?LILAC:GOLD
    g.save();g.translate(x,y);g.scale(1,S)
    const r=sc*(u.radius||7)*(u.elite?1.44:1.17)
    if((hover||rival)&&!me){
     g.globalCompositeOperation='lighter'
     const selected=this.me.lock===u.id
     arc(g,r,selected?GOLD:shade(c,.98),selected?2.1:1.3);arc(g,r+4,shade(c,.47),.67)
     glowAt(g,c,0,0,r*1.21,.27)
    }else if(u.stagger||u.boss)glowAt(g,c,0,0,r*1.75,u.stagger?.31:.15)
    else if(me&&(frame.peers?.length>1||this.focusRing)){
     arc(g,r*1.32,shade(GOLD,.64),1.25)
     let ang=PI*.5-u.a
     arc(g,r*1.38,shade(GOLD,.9),2,ang-.3,ang+.3)
    }
    g.restore()
   }
  }
  for(const o of this.fx)if(o.type==='click'||o.type==='ping'){
   const f=px(o.t/o.duration),[x,y]=this.screen(o)
   g.save();g.translate(x,y);g.scale(1,S);g.globalAlpha=1-f
   const r=o.r*sc*(.3+.8*out(f))
   g.globalCompositeOperation='lighter'
   arc(g,r,o.c,1.55);arc(g,r*.75,shade(o.c,.61),.9);glowAt(g,o.c,0,0,r,.4)
   g.restore()
  }
  if(this.preview)this.previewArea(g)
 }
 /** Frost on foes. */
 carry(g){
  const f=this.frame
  if(f.hush||f.tale)return
  for(const u of f.units){
   if(u.dead||u.gone||!u.rime)continue
   const [x,y]=this.screen(u,(u.lift||0)*12)
   if(x<-60||x>this.W+60||y<-60||y>this.H+90)continue
   g.save();g.translate(x,y);g.scale(this.scale,this.scale);g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round'
   rimed(g,u,hues(8),this.time);g.restore()
  }
 }
 /** 路上的事: what happens beside the way (wayside-art.js). */
 road(g,floor){
  const f=this.frame,w=f.way
  if(!w||f.hush||f.tale){this.wayAt=null;return}
  const put=(o,h,fn)=>{
   const [x,y]=this.screen(o,h);if(x<-190||x>this.W+190||y<-190||y>this.H+470)return
   g.save();g.translate(x,y);g.scale(this.scale,this.scale);g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';fn();g.restore()
  }
  // Between two frames of the room things glide.
  let q=this.wayAt
  if(!q||q.id!==w.id||Math.hypot(q.x-w.x,q.y-w.y)>220)q=this.wayAt={id:w.id,x:w.x,y:w.y,trail:[]}
  if(floor){
   const k=1-Math.exp(-9*Math.min(.1,this.time-(q.t||this.time)));q.t=this.time;q.x+=(w.x-q.x)*k;q.y+=(w.y-q.y)*k
   const l=q.trail.at(-1);if(w.kind==='moth'&&(!l||Math.hypot(l.x-q.x,l.y-q.y)>9)){q.trail.push({x:q.x,y:q.y});if(q.trail.length>14)q.trail.shift()}
   if(w.rung&&q.rang!==w.rung.t){q.rang=w.rung.t;q.rungAt=this.time}
  }
  wayArt(g,{...w,x:q.x,y:q.y},this.time,floor,{put,units:f.units,me:this.me,trail:q.trail,rungAt:q.rungAt,low:this.reduced||this.view.quality==='low'||this.view.strained})
  if(w.kind==='peddler')for(const b of f.points||[])if(b.ware)wareArt(g,b,this.time,put,floor)
 }
 /** The ground under a fully forged hero: a frosted ring, or a burning seal. */
 halo(g,u,x,y){
  const c=AURA[u.glow].c,r=this.scale*9.4,t=this.reduced?0:this.time+u.id*.7,beat=.5+.5*sin(t*2.2)
  g.save();g.translate(x,y);g.scale(1,S);g.globalCompositeOperation='lighter'
  glowAt(g,c,0,0,r*(u.glow>1?1.95:1.6),(u.glow>1?.4:.28)+.08*beat)
  if(u.glow>1){rune(g,r*1.22,c,t*.5);arc(g,r*1.5,shade(c,.5),1.1)}
  else arc(g,r*1.16,shade(c,.6),1.2)
  for(let i=0;i<(u.glow>1?3:2);i++){const a=t*(u.glow>1?-1.1:.8)+i*tau/(u.glow>1?3:2);arc(g,r*(u.glow>1?1.5:1.16),shade(c,.95),2.2,a,a+.75)}
  g.restore()
 }
 /** Motes that rise around them, drawn over the body. */
 motes(g,u){
  const [x,y]=this.screen(u,u.lift?u.lift*U:0),s=this.scale,strong=u.glow>1,c=AURA[u.glow].c
  if(x<-60||x>this.W+60||y<-60||y>this.H+100)return
  glowAt(g,c,x,y-11*s,s*(strong?15:12),strong?.17:.11)
  if(this.reduced)return
  const n=this.view.quality==='low'?4:strong?13:7
  for(let i=0;i<n;i++){
   const f=wrap(this.time*(strong?.62:.38)+i*.618+u.id*.31,1),a=i*2.4+this.time*(strong?.9:.5),d=s*(6.6-2.6*f)
   const X=x+cos(a)*d,Y=y+sin(a)*d*S-s*f*(strong?30:24),k=sin(PI*f)
   dot(g,X,Y,s*(strong?.36:.27)*(1.1-.5*f),shade(i%3?c:'#fff4d6',k*.95));glowAt(g,c,X,Y,s*(strong?2.4:1.7),.42*k)
  }
 }
 previewArea(g){
  const d=this.preview,[x,y]=this.screen(this.me),[tx,ty]=this.screen(d),s=this.scale
  g.save();g.translate(x,y);g.scale(1,S);g.globalCompositeOperation='lighter'
  arc(g,d.range*s,shade(ICE,.41),.9)
  if(d.type==='spot'){
   g.translate(tx-x,(ty-y)/S);rune(g,s*d.r,ICE,this.time*.8)
  }else{
   g.rotate(Math.atan2((ty-y)/S,tx-x));g.fillStyle=shade(ICE,.09);g.strokeStyle=shade(ICE,.59);g.lineWidth=1
   if(d.type==='fan'){
    path(g,[0,0]);g.arc(0,0,d.r*s,-d.angle,d.angle);g.closePath();g.fill();g.stroke()
   }else{g.fillRect(0,-d.r*s,d.range*s,d.r*s*2);g.strokeRect(0,-d.r*s,d.range*s,d.r*s*2)}
  }
  g.restore()
 }
 warning(h,g,t){
  const [x,y]=this.screen(h),s=this.scale,r=h.r*s,c=h.c||'#ed6336'
  let f=px((t-h.start)/(h.end-h.start)),fast=px((f-.69)*3.32)
  const pulse=.86+.14*sin(this.time*10)
  if(h.shape==='all'){
   g.save();g.fillStyle=shade(c,.052+.085*f);g.fillRect(0,0,this.W,this.H)
   for(const spot of h.safeList||[h.safe]){
    if(!spot)continue
    const [u,v]=this.screen(spot),rad=(spot.r||h.safeR)*s
    g.save();g.translate(u,v);g.scale(1,S)
    dot(g,0,0,rad,shade('#143932',.43));rune(g,rad,MINT,this.time*.5);g.restore()
   }
   g.restore()
   // Out of sight, or under a thumb: an arrow beside the hero points the way.
   const me=this.me,near=me&&(h.safeList||[h.safe]).filter(Boolean).sort((a,b)=>dst(a,me)-dst(b,me))[0]
   if(near&&dst(near,me)>(near.r||h.safeR)){
    const [mx,my]=this.screen(me),[u,v]=this.screen(near),a=Math.atan2(v-my,u-mx),k=1+.14*sin(this.time*9),d=74*k
    g.save();g.translate(mx+cos(a)*d,my-12+sin(a)*d*.8);g.rotate(a);g.shadowColor='#04140f';g.shadowBlur=8
    poly(g,[17,0,-9,-13,-3,0,-9,13],MINT);g.restore()
   }
   return
  }
  if(h.hand)return this.clockHand(h,g,t)
  if(h.shape==='mark')return this.standing(h,g,f)
  if(h.shape==='light')return this.lightBeam(h,g)
  if(h.shape==='gauge')return this.sandLevel(h,g)
  if(h.shape==='shade'){
   g.save();g.translate(x,y);g.scale(1,S);const m=g.createRadialGradient(0,0,r*.3,0,0,r);m.addColorStop(0,'rgba(10,14,34,.72)');m.addColorStop(.8,'rgba(12,16,38,.6)');m.addColorStop(1,'rgba(12,16,38,0)')
   dot(g,0,0,r,m);g.setLineDash([9,7]);g.lineDashOffset=-this.time*14;arc(g,r*.93,shade('#a9b8ff',.85),2.2);g.restore();return
  }
  if(h.swing)this.pendulum(h,g,f)
  g.save();g.translate(x,y);g.scale(1,S)
  g.lineWidth=h.follow?1.61:1.19
  if(h.shape==='line'){
   const len=dst(h,h.to)*s
   g.rotate(Math.atan2((h.to.y-h.y)/S,h.to.x-h.x))
   const held=h.follow&&t<h.freeze
   if(held)g.setLineDash([6,5])
   const gradient=g.createLinearGradient(0,-r,0,r)
   for(let [j,a] of [[0,.37],[.18,.16],[.5,.084],[.82,.16],[1,.37]])gradient.addColorStop(j,shade(c,a*(.79+.56*f)))
   g.beginPath();g.rect(0,-r,len,2*r);sink(g,.24+.1*f);g.fillStyle=gradient;g.fill()
   g.fillStyle=shade(c,.147*f);g.fillRect(0,-r,len*f,2*r)
   g.beginPath();g.rect(0,-r,len,r*2);casing(g,shade(c,held?.88:1),held?1.9:1.6)
   g.setLineDash([])
   const ink=h.follow===this.me?.id?'#ffd283':c
   line(g,[0,0,len*f,0],shade(ink,.49+.36*fast),1.46+fast)
   for(let i=22;i<len;i+=Math.max(20,s*11)){
    const a=i+wrap(this.time*55,s*10)
    line(g,[a-r*.35,-r*.43,a,0,a-r*.35,r*.43],shade(ink,.58),1.46)
   }
   g.restore();return
  }
  const cone=h.shape==='cone',soak=h.shape==='soak'
  const lo=cone?PI/2-h.a-h.angle:-PI*.5,hi=cone?lo+2*h.angle:lo+tau
  const inner=h.shape==='ring'?h.inner*s:0
  const shape=(R,a=hi)=>{
   g.beginPath()
   if(cone)g.moveTo(0,0)
   g.arc(0,0,R,lo,a)
   if(inner>0)g.arc(0,0,inner,a,lo,true)
   g.closePath()
  }
  shape(r);sink(g,.22+.1*f)
  const grad=g.createRadialGradient(0,0,inner,0,0,r)
  grad.addColorStop(0,shade(c,.071+.16*fast));grad.addColorStop(.81,shade(c,.136+.12*f));grad.addColorStop(1,shade(c,.45))
  g.fillStyle=grad;g.fill();casing(g,shade(c,.95*pulse),1.6)
  const tR=inner+(r-inner)*f
  if(tR>=2){shape(tR);g.fillStyle=shade(c,.099);g.fill();arc(g,tR,shade(c,.59),1.19,lo,hi)}
  arc(g,r,shade('#fff0c9',.76),2.5,lo,lo+f*(hi-lo))
  if(soak){
   rune(g,r,c,-this.time,6)
   for(let i of [-1,1]){g.translate(i*r*.38,0);arc(g,r*.234,shade(c,.96),2.51);g.translate(-i*r*.38,0)}
  }
  if(inner)arc(g,inner,shade(MINT,.86),1.67)
  // 昨日之影: a pair of footprints, pointing the way the hero walked.
  if(h.step){
   g.rotate(-h.a);g.fillStyle=shade('#e6d6ff',.5+.45*f)
   for(const i of [-1,1]){g.beginPath();g.ellipse(i*r*.22,i*r*.2,r*.13,r*.27,0,0,tau);g.fill()}
  }
  g.restore()
 }
 /** A place to stand on: a lit ring that fills up, one bead for each hero in
  * it, and the sign that belongs there. Nothing here hurts. */
 standing(h,g,f){
  if(h.grain)return this.grain(h,g)
  const [x,y]=this.screen(h),s=this.scale,r=h.r*s,c=h.c,mine=this.me&&dst(this.me,h)<=h.r,k=h.end-h.start>1e5?h.k:f
  g.save();g.translate(x,y);g.scale(1,S)
  const grad=g.createRadialGradient(0,0,r*.2,0,0,r);grad.addColorStop(0,shade(c,h.on?.2:.06));grad.addColorStop(1,shade(c,h.on?.46:mine?.36:.24))
  dot(g,0,0,r,grad);arc(g,r,shade(c,.8+.15*sin(this.time*6)),h.on||mine?2.4:1.5);rune(g,r*.86,c,this.time*.4,6)
  if(k>0)arc(g,r*.93,shade('#fff3d0',.95),4,-PI/2,-PI/2+tau*Math.min(1,k))
  g.restore()
  g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='rgba(6,8,14,.85)';g.fillStyle='#fff3d6'
  const big=h.label||(h.pan||h.share?String(h.n||0)+(h.need?' / '+h.need:''):'')
  if(big){const n=clamp(r*(h.label?.9:.5),20,h.label?54:34);g.font='700 '+n+'px '+textFace;g.lineWidth=n*.16;g.strokeText(own(big),x,y);g.fillText(own(big),x,y)}
  else for(let i=0;i<(h.n||0);i++)dot(g,x+(i-((h.n||0)-1)/2)*12,y+r*S*.62,4.2,'#fff3d6')
  g.restore()
  if(h.bell)this.smallBell(g,x,y-4*s,(h.stall?9:6)*s,h.sway?sin(this.time*(6.5+h.sway)+h.x)*.34:0)
  if(h.past){ // 倒放: the shape you left standing there
   g.save();g.translate(x,y);g.globalAlpha=.62+.2*sin(this.time*8);g.fillStyle=shade(c,.85)
   g.beginPath();g.ellipse(0,-11*s,4.6*s,9*s,0,0,tau);g.fill();dot(g,0,-23*s,3.7*s,shade(c,.95));g.restore()
  }
 }
 /** A crystal of sand, waiting to be picked up. */
 grain(h,g){
  const [x,y]=this.screen(h),s=this.scale,b=y-(6+1.4*sin(this.time*3+h.x))*s,r=5.4*s
  g.save();g.save();g.translate(x,y);g.scale(1,S);dot(g,0,0,r*.8,'rgba(5,6,12,.4)');g.restore()
  g.shadowColor='#ffcf73';g.shadowBlur=11;poly(g,[x,b-r*1.3,x+r*.72,b,x,b+r,x-r*.72,b],'#ffe3a1');g.shadowBlur=0
  poly(g,[x,b-r*1.3,x+r*.72,b,x,b],'#d99a3d');poly(g,[x,b+r,x-r*.72,b,x,b],'#f6c66d');g.restore()
 }
 smallBell(g,x,y,r,tilt){
  g.save();g.translate(x,y-r*2.1);g.rotate(tilt)
  g.beginPath();g.moveTo(-r*.3,0);g.bezierCurveTo(-r*.95,r*.35,-r*.7,r*1.5,-r*1.12,r*1.95);g.lineTo(r*1.12,r*1.95);g.bezierCurveTo(r*.7,r*1.5,r*.95,r*.35,r*.3,0);g.closePath()
  const m=g.createLinearGradient(-r,0,r,0);m.addColorStop(0,'#8a5a22');m.addColorStop(.4,'#ffe09a');m.addColorStop(1,'#7a4a18');g.fillStyle=m;g.shadowColor='#1a0f06';g.shadowBlur=6;g.fill();g.shadowBlur=0
  line(g,[-r*1.02,r*1.62,r*1.02,r*1.62],'#6b4217',1.6);g.translate(0,-r*.18);arc(g,r*.24,'#ffe0a0',2);g.translate(0,r*.18);dot(g,0,r*2.12,r*.22,'#5b3512');g.restore()
 }
 /** 冰镜厅: the lamp's light from mirror to mirror; cut: it runs in a ring. */
 lightBeam(h,g){
  const [x,y]=this.screen(h),[u,v]=this.screen(h.to),s=this.scale,k=.75+.12*sin(this.time*5)
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round'
  for(const [w,a] of [[15,.1],[8,.2],[3.4,.62],[1.3,1]])line(g,[x,y,u,v],shade(w<2?'#ffffff':h.c,a*k),w*s*.62)
  const d=Math.hypot(u-x,v-y)||1,p=wrap(this.time*150*s/1.5,d)/d;glowAt(g,h.c,x+(u-x)*p,y+(v-y)*p,7*s,.7)
  glowAt(g,h.cut?FIRE:h.c,u,v,13*s,.55);g.restore()
 }
 /** 平沙厅: how the sand lies, on the wall where everybody can see it. */
 sandLevel(h,g){
  // Fixed near the top: wherever a hero stands, the wall can be read.
  const s=Math.max(1,Math.min(1.5,this.H/520)),x=this.W*(this.mobile?.46:.5),y=(this.mobile?46:118)*s,w=Math.min(118*s,this.W*.15),t=9*s,good=Math.abs(h.k)<h.band
  g.save();g.translate(x,y);g.lineJoin='round'
  g.fillStyle='rgba(16,11,8,.86)';g.strokeStyle='#8d6a3c';g.lineWidth=2;g.beginPath();g.roundRect(-w-6,-t-4,2*w+12,2*t+8,8);g.fill();g.stroke()
  g.fillStyle=shade(MINT,good?.62:.32);g.fillRect(-w*h.band,-t,2*w*h.band,2*t)
  g.fillStyle='#e3b566';g.beginPath();g.moveTo(-w,t);g.lineTo(-w,t*.35+h.k*t*1.1);g.lineTo(w,t*.35-h.k*t*1.1);g.lineTo(w,t);g.closePath();g.fill()
  const p=h.k*w;poly(g,[p-6*s,-t-7*s,p+6*s,-t-7*s,p,-t+3*s],good?MINT:'#ffb45c');line(g,[p,-t,p,t],good?'#eafff4':'#fff0cf',2.4)
  g.fillStyle='rgba(16,11,8,.8)';g.fillRect(-w,t+7,2*w,4);g.fillStyle=MINT;g.fillRect(-w,t+7,2*w*h.held,4);g.restore()
 }
 /** 走针: a long bronze hand on the dial. The pale fan lies ahead of it, on
  * the ground it is about to cross. */
 clockHand(h,g,t){
  const k=handAt(h,t),[x,y]=this.screen(h.hand),s=this.scale,len=dst(h.hand,k.to)*s,w=h.r*s,side=Math.sign(h.hand.w),wait=t<h.hand.at
  g.save();g.translate(x,y);g.scale(1,S);g.rotate(PI/2-k.a)
  if(!wait||wrap(this.time*2,1)<.6)for(let i=0;i<4;i++){
   g.fillStyle=shade('#ff8a4a',.1);g.beginPath();g.moveTo(0,0);g.arc(0,0,len*.98,side>0?-(.1+.1*i):0,side>0?0:.1+.1*i);g.closePath();g.fill()
  }
  g.fillStyle='rgba(6,8,14,.45)';g.fillRect(14*s,-w*.5+3*s,len-14*s,w)
  g.globalAlpha=wait?.55+.3*sin(this.time*9):1
  const blade=[10*s,-w*.35,len*.72,-w*.5,len*.76,-w*1.25,len*.86,-w*.6,len,0,len*.86,w*.6,len*.76,w*1.25,len*.72,w*.5,10*s,w*.35]
  const metal=g.createLinearGradient(0,-w,0,w);metal.addColorStop(0,'#fff0c0');metal.addColorStop(.45,'#d9a44e');metal.addColorStop(1,'#6b4517')
  g.shadowColor='#ffb648';g.shadowBlur=12;poly(g,blade,metal);g.shadowBlur=0
  line(g,[14*s,0,len*.95,0],'#fff6d8',1.3)
  dot(g,0,0,11*s,'#8a5f26');arc(g,11*s,'#ffe2a0',2);dot(g,0,0,4*s,'#ffe9b8')
  g.restore()
 }
 /** The pendulum's disc rides along its line just before it strikes. */
 pendulum(h,g,f){
  const k=px((f-.62)/.38),p={x:h.x+(h.to.x-h.x)*k*k*(3-2*k),y:h.y+(h.to.y-h.y)*k*k*(3-2*k)},[x,y]=this.screen(p),r=h.r*1.5*this.scale
  if(f<.5)return
  g.save();g.translate(x,y);g.save();g.scale(1,S);dot(g,0,0,r,'rgba(4,6,12,.5)');g.restore()
  const m=g.createRadialGradient(-r*.3,-r*1.6,r*.1,0,-r*1.2,r*1.1);m.addColorStop(0,'#ffe4a8');m.addColorStop(.5,'#b07a34');m.addColorStop(1,'#3b2510')
  g.translate(0,-r*1.2);line(g,[0,-r,0,-this.H],'#7a5a30',r*.16);dot(g,0,0,r,m);arc(g,r*.96,'#ffd98a',2);arc(g,r*.6,'#6b4517',2);dot(g,0,0,r*.16,'#ffe9b8')
  g.restore()
 }
 field(z,g,t){
  const [x,y]=this.screen(z),now=this.time,f=px((t-z.start)/(z.end-z.start)),s=this.scale,r=z.r*s,c=z.c
  if(x<-r*2||x>this.W+r*2||y<-r*2||y>this.H+r*2)return
  g.save();g.translate(x,y);g.scale(1,S);g.globalAlpha=px(1.8-f*1.7)
  if(z.to){
   g.rotate(Math.atan2((z.to.y-z.y)/S,z.to.x-z.x))
   if(z.bridge){
    // The spell draws the ice. These outer dotted rails mark the four
    // additional units that still grant speed to allies.
    const w=r+4*s,d=dst(z,z.to)*s
    g.setLineDash([4*s,3*s])
    for(const side of [-1,1])line(g,[0,w*side,d,w*side],shade(ICE,.78),1.35)
    g.restore();return
   }
   const d=dst(z,z.to)*s
   for(let j=0;j<9;j++){
    let h=sin(j*13.41+now)*r*.88,u=.34*d*cos(j*.8+now)
    line(g,[u,h,u+.68*d,h+sin(now+j)*r*.17],shade(c,.33),1+sin(j*1.9))
   }
   g.fillStyle=shade(c,.12);g.fillRect(0,-r,d,r*2);g.restore();return
  }
  if(z.support){
   supportFloor(g,r,z.support,lean(this));g.restore();return
  }
  if(z.type==='eclipse'||z.type==='ink')dot(g,0,0,r,shade('#1c0d21',.33+.34*f))
  else{glowAt(g,c,0,0,r*1.48,.21);dot(g,0,0,r,shade(c,.089))}
  rune(g,r,c,now*.33,z.type==='sanctuary'?12:8)
  if(z.type==='mute'){ // no skills in here
   dot(g,0,0,r,shade('#0b1626',.5));arc(g,r*.96,shade('#dcecff',.8),2.2);g.rotate(PI/4);line(g,[-r*.62,0,r*.62,0],shade('#dcecff',.5),r*.05);arc(g,r*.62,shade('#dcecff',.5),r*.05)
  }
  if(['sanctuary','pack','eclipse','lantern','shade'].includes(z.type)){
   g.globalCompositeOperation='lighter';rune(g,r*.74,c,-now*.39,6)
   for(let i=0;i<6;i++){g.rotate(PI/3);arc(g,r*.55,shade(c,.23),1.05,.12,2.32);line(g,[-.84*r,0,0,r*.84],shade(c,.25),.85)}
  }
  for(let j=0;j<12;j++){
   let a=j*2.41+now*(z.type==='vortex'?5:1.18),l=r*wrap(j*.412+now*(z.type==='vortex'?-.85:.11),1)
   const u=cos(a)*l,v=sin(a)*l
   if(z.type==='briar')poly(g,[u-2,v,u,v-8-j,u+4,v-1],shade(c,.67))
   else star(g,u,v,2.5+sin(now*3+j),shade(c,.73),a)
  }
  g.restore()
 }

 paint(view,frame,focus,dt){
  const g=this.g,s=this.scale,t=this.time,w=this.W,h=this.H
  g.clearRect(0,0,w,h)
  if(!this.reduced)this.atmosphere(g,view)
  g.save();g.globalCompositeOperation='lighter'
  const lit=(frame.points||[]).filter(b=>b.spent&&BASKET[b.id]).map(b=>[b.x,b.y-BASKET[b.id],24])
  for(const [x,y,r=14,,calm] of [...view.fires||this.zone.fire||[],...lit]){
   if(calm)continue
   const [u,v]=view.screen(x,y)
   if(u<-65||u>w+65||v<-60||v>h+136)continue
   glowAt(g,'#ff9735',u,v-3*s,s*r*.54,.19*sin(t*3+x)+.38)
   if(!this.reduced&&view.quality!=='low'){
    const pulse=.85+.11*sin(5*t+x)+.04*sin(11*t+y)
    glowAt(g,'#ed712c',u,v+2*s,r*s*1.74,.18*pulse,r*s*.63)
    glowAt(g,'#ffcd83',u,v-6*s,r*s*.39,.28*pulse,r*s*.64)
   }
   const n=r>25?14:6
   for(let j=0;j<n;j++){
    const f=wrap(.4*t+j*.657+x,1),dx=Math.sin(4*f+j+x)*f*6+f*6
    const a=u+s*(dx+sin(.4*j)*(n===14?5:1.5)),b=v-4*s-s*f*(n===14?34:17)
    dot(g,a,b,.45+.72*(1-f),shade('#ffb559',.8*(1-f)))
    if(j%2===0)glowAt(g,'#ff811f',a,b,s*1.53,.29*(1-f))
   }
  }
  for(const u of frame.units)if(u.glow&&!u.dead&&!u.gone)this.motes(g,u)
  for(const b of frame.points||[]){
   if(b.spent&&!b.marked||b.lit===false&&!b.marked||!['task','mechanism','boss','exit'].includes(b.kind))continue
   const y=b.id.startsWith('pole')?23:b.id.startsWith('altar')||b.id.startsWith('sun')?10:14
   const [u,v]=this.screen(b,y),c=b.cold?ICE:b.marked?GOLD:b.kind==='boss'?FIRE:b.id.startsWith('light')?ICE:GOLD
   if(b.kind!=='exit'||b.clear)glowAt(g,c,u,v,s*(b.marked?16:7),.45+.17*sin(t*4+b.x))
   if(b.marked){
    const grd=g.createLinearGradient(u,v,u,v-35*s)
    grd.addColorStop(0,shade(c,.38));grd.addColorStop(1,shade(c,0))
    g.fillStyle=grd;g.fillRect(u-.69*s,v-35*s,1.38*s,41*s)
    star(g,u,v,s*2.55,shade(c,.94),t*.81)
   }
  }
  for(const u of frame.units)if(!u.dead)this.actorGlow(g,u)
  for(const z of frame.fields||[]){
   if(['lantern','bell','eclipse','reflection'].includes(z.type)){
    const [x,y]=this.screen(z,14+1.4*sin(t*2))
    glowAt(g,z.c,x,y,s*15,.65)
    if(z.type!=='reflection')star(g,x,y,5*s,shade(z.c,.84),t)
    else for(let j=0;j<3;j++)glowAt(g,z.c,x+(j-1)*2*s,y,s*(5-j),.35,s*18)
   }
   if(z.type==='mist'||z.type==='frost'||z.type==='pack'){
    const [x,y]=this.screen(z,6),r=z.r*s
    g.globalAlpha=.24;g.drawImage(cloudLayer(0),x-r,y-r*S,2*r,2*r*S);g.globalAlpha=1
   }
  }
  for(const v of this.fx)if(v.type!=='number'){this.visual(g,v);v.t+=dt}
  weaponPaths(this,g)
  this.spells.draw(this,g,false,dt)
  this.carry(g);this.road(g,false)
  this.advanceParticles(g,dt);g.restore()
  wake(g,this.apparition)
  this.yule?.air(this,g)
  counterMark(this,g)
  briarRims(this,g,frame)
  if(frame.threats?.length)foreground(this,g)
  const party=!this.hidden&&(this.crowded||frame.units.filter(q=>q.player&&!q.foe&&!q.dead).length>=3)
  this.labels=party?new FightLabels(this.W,this.H):null
  if(this.labels){
   for(const [x,y,w,h] of this.shut||[])this.labels.hold(x+w/2,y+h/2,w,h)
   if(frame.boss)this.labels.hold(this.W/2,.09*this.H,this.W*.47,.18*this.H)
  }
  if(!this.hidden)this.names(g)
  let numbers=this.fx
  if(party&&!this.hideText){
   // Sum only other players' damage to one enemy in the same time
   // window. Healing, status text and the local player's totals stay separate.
   const merged=new Map()
   numbers=[]
   for(const e of this.fx)if(e.type==='number'){
    const source=this.actors.get(e.source),ally=e.source!==this.me.id&&source?.player&&!source.foe
    if(ally&&this.actors.get(e.who)?.foe&&/^\d+$/.test(e.text)){
     const prev=merged.get(e.who)
     if(prev&&Math.abs(prev.t-e.t)<.45){
      prev.text=String(+prev.text+ +e.text);prev.t=Math.min(prev.t,e.t)
     }else{
      const total={...e,team:true,style:'',c:'#d3ddea'}
      merged.set(e.who,total);numbers.push(total)
     }
     e.t+=dt
    }else numbers.push(e)
   }
   const priority=e=>e.source===this.me.id?0:e.team?2:1
   numbers.sort((a,b)=>priority(a)-priority(b)||a.t-b.t)
  }
  for(const v of numbers)if(v.type==='number'){
   if(!this.hidden&&!this.hideText)this.textHit(g,v)
   v.t+=dt
  }
  this.fx=this.fx.filter(o=>o.t<o.duration)
 }
 // Use the actual skinned pose after rendering, not a fixed screen offset.
 // At contact a few short, fading strokes leave the jaw or fists. They
 // never extend to the edge of a hazard or replace its floor silhouette.
 bossContact(g,u){
  const actor=this.view.actors.get(u.id),form=actor?.attackForm
  if(!actor?.group.visible||form!=='breath'&&form!=='pound')return
  const fire=form==='breath',wind=u.pose==='wind',p=u.phase||0,s=this.scale
  const power=wind?.54*px((p-.28)/.63):px(1-p*1.76)
  if(power<=0)return
  const tint=u.cast?.blue?ICE:fire?'#ff7831':ICE
  for(const name of fire?['jaw']:['handL','handR']){
   const bone=actor.space.getObjectByName(name)
   const point=this.joint.set(0,fire?.05:-.21,fire?.225:.06)
   point.applyMatrix4(bone.matrixWorld).project(this.view.cam)
   const x=(1+point.x)*this.W*.5,y=(1-point.y)*this.H*.5
   glowAt(g,tint,x,y,s*(fire?12:9),power*.91)
   glowAt(g,'#fff4ce',x,y,s*4.2,power*.85)
   if(wind||this.frame.threats?.length)continue
   for(let i=0;i<9;i++){
    const t=px(p*1.85+i*.042),angle=fire?u.a+.31*sin(7*i):i*2.4
    const length=s*(fire?23:14)*(.8+.2*cos(i*13))
    const dx=length*sin(angle),dy=length*cos(angle)*S+(fire?7*s:0)
    const l=fire?.42:.16,k=Math.max(0,t-l)
    const lift=fire?0:s*4*sin(PI*t)
    line(g,[x+k*dx,y+k*dy-lift,x+t*dx,y+t*dy-lift],shade(i%3?tint:'#fff9d9',.8*(1-t)),s*(fire?1.14:.46))
   }
  }
 }
 actorGlow(g,u){
  const h=this.time,s=this.scale,[x,y]=this.screen(u,13)
  if(x<-90||y<-120||x>this.W+120||y>this.H+100)return
  if(!u.shade&&(u.ward||u.block||u.invuln||u.double)){
   const c=u.double?LILAC:u.ward||u.block&&GOLD||ICE
   g.save();g.translate(x,y);g.scale(.88,1)
   const r=s*(15.8+.44*sin(h*3))
   const grd=g.createRadialGradient(0,0,r*.73,0,0,r)
   grd.addColorStop(0,shade(c,0));grd.addColorStop(1,shade(c,u.invuln?.13:.248))
   dot(g,0,0,r,grd)
   for(let j=0;j<3;j++)arc(g,r*(.98+j*.023),shade(c,.48),1.0,h+j*2.09,h+j*2.09+.917)
   g.restore()
  }
  const [fx,fy]=u.burn||u.ice?this.screen(u,0):[x,y]
  if(u.burn)for(let i=0;i<Math.min(6,2+u.burn);i++){ // 灼烧: small tongues, more with every layer
   const t=(h*1.5+i*.37+u.id*.13)%1,w=(u.radius||7)*s,X=fx+w*.95*sin(i*2.4+u.id),Y=fy-(1+17*t)*s,k=(1-t)*(3.1+.3*u.burn)*s
   if(!i)glowAt(g,FIRE,fx,fy-6*s,w*2.1,.2+.05*u.burn)
   g.beginPath();g.moveTo(X-k*.55,Y);g.quadraticCurveTo(X-k*.5,Y-k*.9,X+k*.12*sin(h*9+i),Y-k*2);g.quadraticCurveTo(X+k*.5,Y-k*.8,X+k*.55,Y);g.quadraticCurveTo(X,Y+k*.55,X-k*.55,Y)
   g.fillStyle=shade(i%2?'#ffb03d':'#ff6a2b',.9*(1-t*.6));g.fill()
  }
  if(u.ice){ // 冻住: a few crystals close round the feet
   const w=(u.radius||7)*s;glowAt(g,ICE,fx,fy-7*s,w*2.4,.34)
   for(let i=0;i<5;i++){const a=i*1.257+u.id,X=fx+w*1.15*sin(a),Y=fy+3.4*cos(a)*s,k=(7+3*((i*7+u.id)%3))*s,d=sin(a)*k*.28
    g.beginPath();g.moveTo(X-k*.24,Y);g.lineTo(X+d-k*.05,Y-k);g.lineTo(X+k*.24,Y);g.closePath();g.fillStyle=shade(i%2?'#c9f3ff':'#7fd4ff',.82);g.fill();g.strokeStyle='#1d3c66c0';g.lineWidth=Math.max(1,.28*s);g.stroke()}
  }
  if(u.chorus)glowAt(g,GOLD,x,y-4*s,11*s,.21)
  if(u.charge!==undefined&&u.model!==9){ // a blade drawn back, a last chord held: light gathers before them
   const f=px(u.charge),c=u.model===12?FIRE:GOLD,X=x+sin(u.a)*13*s,Y=y-(7+5*f)*s+cos(u.a)*8*s
   glowAt(g,c,X,Y,(7+15*f)*s,.25+.45*f);if(f>.25)star(g,X,Y,(2+5*f)*s,shade('#fff3d2',.5+.5*f),h*1.4)
  }else if(u.charge!==undefined){ // 晨星箭 follows the actual draw direction and release
   const f=px(u.charge),a=Math.atan2(S*cos(u.a),sin(u.a))
   g.save();g.translate(x,y-3*s);g.scale(s,s);g.rotate(a)
   if(u.id!==this.me?.id)g.globalAlpha*=this.risk?.24:.55
   const n=6-13*f,d=18+7*f
   for(const side of [-1,1]){
    line(g,[16,0,14,side*9,6,side*16,4,side*20],GOLD,1.18)
    line(g,[4,side*20,n,0],shade('#fff5cb',.81),.56)
    line(g,[n,0,n-4,side*2.3],GOLD,1)
   }
   line(g,[n,0,d,0],'#fff7e2',.93)
   glowAt(g,GOLD,d,0,6+8*f,.38+.33*f)
   star(g,d,0,3+5*f,'#fffee3',0);g.restore()
  }
  if(u.vow)for(let i=0;i<3;i++){const b=h*2+i*2.09;glowAt(g,'#ff8f9c',x+cos(b)*15*s,y+sin(b)*8*s,5*s,.8)}
  if(u.tune)for(let i=0;i<2;i++){ // 换个调: quick gold sparks, or a slow blue drift
   const b=h*(u.tune===1?3.4:1.1)+i*PI,c=u.tune===1?GOLD:LILAC
   glowAt(g,c,x+cos(b)*17*s,y+4*s+sin(b)*9*s,5*s,.7);star(g,x+cos(b)*17*s,y+4*s+sin(b)*9*s,2.4*s,shade(c,.95),b)
  }
  if(u.boss){
   if(!lean(this))this.bossContact(g,u)
   const c=({warden:ICE,whale:ICE,curator:LILAC,wyrm:FIRE,mute:ICE})[shape(u.model)]||GOLD
   glowAt(g,c,x,y-s*9,s*21,.103)
   if(u.cast)glowAt(g,u.cast.blue?ICE:c,x,y-s*6,s*(14+u.phase*13),.065+.28*u.phase)
  }
 }
 advanceParticles(g,dt){
  const s=this.scale
  for(let p of this.particles){
   p.x+=p.dx*dt;p.y+=p.dy*dt;p.z+=p.dz*dt;p.dz-=116*dt;p.t+=dt
   if(p.z<0&&p.dz<0){
    if(p.dz>-17){p.t=p.life;continue}
    p.z=0;p.dz*=-.22;p.dx*=.4;p.dy*=.4
   }
   const [x,y]=this.screen(p,p.z),f=px(1-p.t/p.life),r=p.radius*s*f
   if(r<=.08||x<0||x>this.W||y<-5||y>this.H)continue
   line(g,[x,y,x-.024*p.dx*s,y-.023*(p.dy-p.dz)*s],shade(p.c,f*.87),clamp(r*.7,.47,2.42))
   if(p.seed>.58)glowAt(g,p.c,x,y,r*4,f*.65)
  }
  this.particles=this.particles.filter(p=>p.t<p.life)
 }
 visual(g,e){
  if(e.type==='click')return
  const k=px(e.t/e.duration),p=out(k),fade=1-k
  let s=this.scale,[x,y]=this.screen(e),c=e.c,r=(e.r||12)*s,t=this.time
  if(!e.to&&(x<-r*2||x>this.W+r*2||y<-r*2||y>this.H+r*2))return
  g.save();g.globalAlpha=px(fade*1.6)
  switch(e.type){
  case 'timing':
   g.translate(x,y);g.scale(s,s)
   timeStroke(g,e,k,lean(this),this.reduced)
   break
  case 'slash':{
   g.translate(x,y-s*9);g.scale(1,S)
   const a=PI*.5-(e.a||0),len=(e.angle||1)*2.09,b=a-len*.48+len*p
   for(let i=0;i<7;i++){
    const d=r*(.62+.258*p-i*.051),u=Math.max(a-len*.48,b-len*(fade*.78+.12))
    arc(g,d,shade(c,.75-i*.088),s*(1.04+i*.135),u,b)
   }
   arc(g,r*(.62+.258*p),shade('#ffeebe',.85),1.47,b-len*.64*fade,b)
   glowAt(g,c,cos(b)*r*.812,sin(b)*r*.812,9*s,.63);break
  }
  case 'rush':case 'wave':case 'beam':case 'bolt':{
   if(!e.to)break
   const [tx,ty]=this.screen(e.to),d=Math.hypot(tx-x,ty-y)
   const start=e.type==='wave'||e.type==='rush'?5:14
   const interp=e.type==='bolt'?k:e.type==='wave'?p:1
   const pos=f=>[lerp(x,tx,f),lerp(y,ty,f)-s*(start+(e.arch||0)*4*f*(1-f))]
   let u=pos(interp),w=e.type==='wave'?r*.81:e.type==='rush'?r*.66:e.type==='beam'?s*1.25:2
   if(e.type==='bolt'){
    let points=[]
    for(let j=0;j<10;j++)points.push(...pos(px(interp-(9-j)*.025)))
    g.globalAlpha=1;line(g,points,c,e.ball?3.5:1.86)
    if(e.ball){
     g.save();g.translate(...u);g.rotate(t*4);dot(g,0,0,s*5,shade('#fa8b49',.83))
     for(let j=0;j<3;j++){g.rotate(tau/3);arc(g,s*4.17,shade(GOLD,.8),1.1,-1,.67)}
     line(g,[-3.54*s,-1*s,4*s,.94*s],GOLD,1.17);g.restore()
    }
    glowAt(g,c,...u,(e.ball?13:5)*s,.83);dot(g,...u,e.ball?s*2:1.45,'#fff4be')
   }else{
    const tail=pos(e.type==='wave'?px(interp-.36):0)
    if(d>1){
     const angle=Math.atan2(ty-y,tx-x)+PI/2,vx=cos(angle)*w,vy=sin(angle)*w
     for(let j=-4;j<=4;j++){
      let a=j/4
      line(g,[tail[0]+vx*a,tail[1]+vy*a,u[0]+vx*a,u[1]+vy*a],shade(c,.068+.1*(1-Math.abs(a))),Math.max(1.1,w*.34))
     }
     if(e.type==='wave'){
      line(g,[u[0]-vx,u[1]-vy,u[0]+vx,u[1]+vy],shade(c,.88),2.23)
      for(let j=-3;j<=3;j++)glowAt(g,c,u[0]+vx*j/3,u[1]+vy*j/3,6*s,.48)
     }else line(g,[...tail,...u],shade(c,.79),1.57)
    }
    glowAt(g,c,...u,9*s,.72)
   }
   break
  }
  case 'cast':case 'hit':case 'shatter':case 'heal':case 'ward':case 'shine':{
   y-=s*(e.type==='hit'?13:15)
   if(e.type==='hit'){star(g,x,y,r*(1-p)*.64,'#ffe3a9',e.seed*tau);line(g,[x-r*.73,y+r*.6,x+r*.95,y-r*.51],shade(c,.47*fade),1.06)}
   glowAt(g,c,x,y,r*(.57+p*.49),.61*fade);if(e.type==='ward'||e.type==='heal')glowAt(g,c,x,y-s*4,s*8,.47,s*22)
   break
  }
  case 'rise':case 'loot':case 'ping':case 'firework':{
   const to=e.to?this.screen(e.to,11):[x,y-s*27]
   const u=lerp(x,to[0],p),v=lerp(y,to[1],p)-sin(PI*k)*11*s
   // Rare gear already flared once on landing. Leave a quiet pickup trail.
   if(e.type==='loot'){
    if(this.frame.threats?.length)g.globalAlpha*=.18
    if(this.reduced)break
   }
   if(!e.rare)glowAt(g,c,x,y-14*s,10*s,.4,32*s)
   if(e.type!=='firework'){glowAt(g,c,u,v,8*s,.77);star(g,u,v,4*s,shade(c,.86),k*2)}
   break
  }
  case 'meteor':case 'burst':case 'break':case 'death':case 'nova':case 'fall':case 'wings':case 'smoke':{
   g.translate(x,y)
   if(e.fracture||e.type==='death'){
    g.save();g.scale(s,s);release(g,e,k,lean(this)||!!this.risk,this.reduced);g.restore()
    finishMark(g,e,s,k,lean(this),this.reduced);break
   }
   if(e.type==='smoke'){g.globalAlpha=.36*fade;g.drawImage(cloudLayer(1),-r,-r*1.5,r*2,r);break}
   if(e.type==='meteor'||e.type==='nova'||e.type==='break'){
    const wide=e.type==='meteor'?27:17
    glowAt(g,c,0,-s*13,s*wide,.6,s*51)
    for(let i=0;i<4;i++){
     let x=r*cos(e.seed+i)*.49
     poly(g,[x-2*s,0,x+3*s,0,x-s*2,-s*(45+sin(i+e.seed)*21)],shade(c,.291*fade))
    }
   }
   g.scale(1,S);glowAt(g,c,0,0,r*1.07,.47*fade)
   arc(g,r*(.18+.82*p),shade(c,fade),1.01+3.36*fade);arc(g,r*(.23+.68*p),shade(c,fade*.56),1)
   for(let j=0;j<15;j++){
    const a=j*2.4189+e.seed,u=cos(a)*r,v=sin(a)*r
    line(g,[u*p*.48,v*p*.48,u*(p+.107),v*(p+.096)],shade(c,fade*.34),.93)
   }
   break
  }
  }
  g.restore()
 }
 textHit(g,e){
  const f=px(e.t/e.duration),k=out(f),s=clamp(this.scale,2.2,5.5)
  const [x,y]=this.screen(e)
  if(x<-45||x>this.W+45||y<-65||y>this.H+145)return
  const word=e.style==='word'||e.style==='xp',critical=e.style==='crit'
  const mine=e.source!=null&&e.source===this.me?.id
  const numeric=e.source!=null&&/^\d+$/.test(e.text)
  const quiet=e.team||numeric&&!mine&&(lean(this)||this.frame?.threats?.length)
  const flash=this.reduced||quiet?0:sin(px(f/.32)*PI)
  const boost=critical?1.56:e.style==='ult'?1.24:word?1.06:1
  const size=clamp(this.W/108,12,16)*boost*(1+flash*(critical?.29:.15))*(quiet?.9:1)
  const tx=x+((e.dx||0)+(this.reduced?0:sin(e.seed*tau)*2.5*k))*s
  const ty=y-s*(word?33:22+(e.shift||0)*6)-k*34-f*16
  g.save();g.globalAlpha=px((1-f)*2.27)*(quiet?.57:1)
  g.font=(word?'500 ':'600 ')+size+'px '+(word?uiFace:'"Avenir Next",Georgia,serif')
  g.textAlign='center';g.lineJoin='round'
  g.strokeStyle='#241516';g.lineWidth=critical?3.4:2.4
  if(this.labels){
   const width=g.measureText(tr(e.text)).width+9+(critical?size*1.9:0)
   const suffix=mine&&e.count>1?Math.max(32,size*2.1):0
   const side=x<this.W/2?-1:1
   const at=this.labels.place(tx+(e.team?side*46:0),Math.max(this.H*.16+size*.5,ty-size*.38),width+suffix,size+5,side,e.team?2:mine?6:3)
   if(!at){g.restore();return}
   g.translate(at[0]-tx-suffix/2,at[1]-ty+size*.38)
  }
  let ink=e.c
  if(critical&&!quiet){
   ink=g.createLinearGradient(0,ty-size*.78,0,ty)
   ink.addColorStop(0,'#fff9d9');ink.addColorStop(.58,'#ffd16b');ink.addColorStop(1,'#ff922c')
  }
  const count=mine&&e.count>1
  const w=critical||count?g.measureText(e.text).width/2:0
  if(critical&&!quiet){
   const cx=tx-w-size*.42,cy=ty-size*.35
   star(g,cx,cy,size*.48,'#492415',.29)
   star(g,cx,cy,size*.37,'#ffc551',.29)
  }
  g.strokeText(e.text,tx,ty);g.fillStyle=ink;g.fillText(e.text,tx,ty)
  if(count){
   g.font='500 '+Math.max(11,size*.61)+'px '+uiFace;g.textAlign='left'
   g.lineWidth=2.7;g.fillStyle='#fff0ce'
   const badge=e.count+either('击',' hits')
   g.strokeText(badge,tx+w+3,ty);g.fillText(badge,tx+w+3,ty)
  }
  g.restore()
 }

 atmosphere(g,view){
  const s=this.scale,t=this.time,m=this.zone.mood,w=this.W,h=this.H,mode=m==='sun'?0:m==='fire'?1:m==='sea'?2:3
  const air=view.region.air,ash=mode===1&&!air,rain=mode===2&&air!=='cave'
  const sand=air==='sand',snow=air==='snow',rift=air==='rift'
  g.save()
  const danger=!!this.frame.threats?.length
  const density=airBudget(view,this.reduced,danger)
  if(!lean(this)){
   // Light shafts drift with the canopy. Keep their contrast below telegraphs.
   if(mode===0&&!this.yule&&!danger){
    g.save()
    g.globalCompositeOperation='lighter'
    for(let i=0;i<3;i++){
     const x=w*(.12+i*.39)+sin(t*.12+i)*w*.048-sin(view.x*.003)*w*.055
     const y=h*(.54+.18*sin(i+1.7)),width=w*(.063+.018*i)
     const sun=g.createLinearGradient(x,0,x-.39*y,y)
     sun.addColorStop(0,'rgba(255,219,144,.068)')
     sun.addColorStop(1,'rgba(230,217,169,0)')
     poly(g,[x-width*.3,0,x+width*.4,0,x-.39*y+width,y,x-.39*y-width,y],sun)
    }
    g.restore()
   }
   const shadeEdge=g.createRadialGradient(w*.5,h*.47,h*.29,w*.5,h*.47,Math.hypot(w,h)*.57)
   shadeEdge.addColorStop(0,'rgba(8,16,34,0)')
   shadeEdge.addColorStop(1,ash?'rgba(37,9,7,.25)':'rgba(5,16,34,.29)')
   g.fillStyle=shadeEdge;g.fillRect(0,0,w,h)
  }
  // Thin moving pockets of mist. Map-anchored parallax keeps the foreground
  // separate from distant haze without stretching the landscape illustration.
  const banks=lean(this)?0:danger?2:6
  for(let i=0;i<banks;i++){
   const q=this.air[i],width=w*(.28+q.z*.46),height=width*.39
   const x=wrap(q.x*w+sin(t*.048+i)*70-view.x*s*.21+t*8,w+width)-width
   const y=wrap(q.y*h+cos(t*.063+q.z)*65-view.y*s*.17,h+height)-height
   const edge=px(Math.abs((y+.5*height)/h-.48)*2)
   g.globalAlpha=(danger?.18:1)*(.27+edge)*(rain?.128:ash?.127:mode===3?.055:.079)*(.83+.17*cos(t*.4+i))
   g.drawImage(cloudLayer(sand?2:ash?1:0),x,y,width,height)
  }
  g.globalAlpha=1
  if(this.yule)this.yule.snow(this,g,view,density)
  else for(let i=0;i<density;i++){
   const q=this.air[i],d=.38+q.z*.87
   if(air&&(!view.u.scenery.value||i%2))continue
   const gust=sand||snow?sin(t*1.26+q.t)*32:0
   const x=wrap(q.x*w+sin(t*.44+q.t)*8-view.x*s*d+gust+t*(sand?156:snow?-31:rain?-143:ash?-32:14)*d,w+40)-20
   const y=wrap(q.y*h+cos(t*.65+q.t)*15-view.y*s*d+t*(snow?51:rift?(i%4?-22:22):rain?632:ash?-63:4)*d,h+42)-21
   const l=q.z*q.z,motion=px(.53+.56*sin(q.t+t*(q.s+.44)))
   if(sand){
    line(g,[x,y,x-13*d,y+1.1*d],shade('#ffe0a6',(.18+.24*l)*motion),.4+.86*l)
   }else if(snow){
    dot(g,x,y,.52+1.54*l,shade('#f3fbff',.26+.65*motion))
   }else if(rift){
    g.save();g.translate(x,y);g.scale(d,d)
    poly(g,[0,-3,1,0,0,3,-1,0],shade(i%4?'#93ddff':'#ffe3a2',.61*motion))
    g.restore()
   }else if(air==='night'){
    dot(g,x,y,.34+1.16*l,shade('#99faff',.86*motion))
    if(l>.48)glowAt(g,'#72deff',x,y,8,.42*motion)
   }else if(rain){
    if(i%10===0&&motion>.57){
     g.save();g.translate(x,y);g.scale(1,.478);arc(g,3+8*l,shade('#e0f3ff',.161*(1-l)),.88);g.restore()
    }else line(g,[x,y,x+4*d,y-16*d],shade('#d2e1e7',.061+.163*l),.38+.56*l)
   }else if(ash){
    if(i%6===0){
     g.save();g.translate(x,y);g.rotate(t+q.t)
     poly(g,[-1,-4*d,1,2,3,1,-2,3],shade('#231b1d',.63*l))
     g.restore()
    }else{
     dot(g,x,y,.36+1.53*l,shade(q.s>.63?'#ff9554':'#ffcd82',(.22+.72*l)*motion))
     if(i%3===0)glowAt(g,'#ef6225',x,y,3+7*l,.49*motion)
    }
   }else if(i<density*.68){
    if(mode===0&&i%12===0&&q.z>.25){
     g.save();g.translate(x,y);g.rotate(t*.78+q.t)
     poly(g,[0,-5*d,3*cos(t+q.t)*d,-1,1,0,-1,5*d,-2,0],shade(q.s>.53?'#c49041':'#b5a455',.24+.51*motion))
     g.restore()
    }else{
     dot(g,x,y,.32+1.07*l,shade(mode===0?'#ffe5ae':'#bcdbec',(.21+.59*l)*motion))
     if(l>.72)glowAt(g,mode===0?GOLD:ICE,x,y,6.86,.26*motion)
    }
   }
  }
  g.restore()
 }
 names(g){
  const s=this.scale,f=this.frame,t=this.time,W=this.W,H=this.H
  const size=clamp(12*W/1380,11,14)
  const text=(label,x,y,c,n=size,bold=500,face=uiFace)=>{
   g.save();g.font=bold+' '+n+'px '+face;g.textAlign='center';g.textBaseline='middle'
   g.strokeStyle='rgba(8,7,8,.86)';g.lineJoin='round';g.lineWidth=2.49
   g.shadowColor='#0d0907';g.shadowBlur=4;g.shadowOffsetY=1
   g.strokeText(label,x,y);g.fillStyle=c;g.fillText(label,x,y);g.restore()
  }
  // On a phone, names of places stay out from under the buttons and off each other.
  this.nearName=''
  const kept=[],room=(label,x,y,n)=>{
   if(!this.mobile)return true
   const w=span(label)*n*.55+4,q=[x-w,y-n*.7,2*w,n*1.4]
   if([...this.shut||[],...kept].some(k=>q[0]<k[0]+k[2]&&q[0]+q[2]>k[0]&&q[1]<k[1]+k[3]&&q[1]+q[3]>k[1]))return false
   kept.push(q);return true
  }
  if(f.tale)storyThings(g,this,f,t)
  // Loose lights of a story: a mote in the air over the ground they colour.
  for(const [x,y,r,k,c,look] of f.tale&&f.lights||[])if(c&&look){
   if(look===2){const [u,v]=this.screen({x,y}),[w]=this.screen({x:x+r*.74,y});g.save();g.translate(u,v);g.scale(1,S);arc(g,w-u,'rgba(205,216,255,'+.34*k+')',2.2);g.restore();continue}
   const [u,v]=this.screen({x,y},16+3*sin(t*2.4+x)),q='#'+c.map(n=>Math.min(255,Math.round(110+145*n)).toString(16).padStart(2,'0')).join('')
   g.save();g.globalCompositeOperation='lighter';glowAt(g,q,u,v,12*s,k*.6);dot(g,u,v,1.3*s,q);g.restore()
  }
  for(const b of f.points||[]){
   if(b.kind==='extra'){
    if(b.name&&!f.hush){const [x,y]=this.screen(b,53*(b.tall||1));text(b.name,x,y,'#f3e3c2',size,600,textFace)}
    continue
   }
   if(b.kind==='mechanism'&&/^lamp/.test(b.id)&&(!b.name||b.head&&b.lit)){
    if(b.lit){const [x,y]=b.head?this.screen({x:b.x+b.head[0],y:b.y+b.head[1]}):this.screen(b,30),r=(21+1.6*sin(t*7+b.x)+sin(t*11.3+b.y))*s;g.save();g.globalCompositeOperation='lighter';glowAt(g,'#ffc56a',x,y,r*1.7,.5);glowAt(g,'#fff0c2',x,y,r*.55,.6);g.restore()}
    continue
   }
   if(b.spent&&!b.repeat||b.kind==='mechanism'&&!b.marked&&!b.lit&&b.lit!==false)continue
   const [x,y]=this.screen(b),near=b.id===f.interact,hot=f.objective?.id===b.id||b.id===this.hotPoint||b.marked
   if(x<-45||x>W+45||y<1||y>H+46)continue
   if(b.kind==='mechanism'&&!hot&&!near)continue
   if(b.kind==='exit'&&!b.clear&&!near)continue
   const u=b.kind==='gate'||b.kind==='exit'||b.kind==='boss'||b.kind==='service',folk=b.kind==='service'&&NPCS[b.id]
   const Y=folk?this.screen(b,52)[1]:y-(u?6:b.kind==='chest'?13:21)*s
   const c=b.clear===false?'#b8aca0':b.cold?ICE:b.marked?GOLD:b.kind==='gate'?ICE:hot?GOLD:'#e6d5b7'
   const pos=Y-4+sin(t*2+b.x)*1.3
   g.save()
   if(b.tale&&!hot){
    // They have something new to tell: a page of 《八钟志》.
    const by=pos-(near?42:3),w=17,h=12
    g.shadowColor='#2c1d0a';g.shadowBlur=4
    poly(g,[x-w,by-h,x+w,by-h,x+w,by+h-3,x+5,by+h-3,x,by+h+5,x-5,by+h-3,x-w,by+h-3],'#f1e2bf');g.shadowBlur=0
    for(let i=-1;i<2;i++)dot(g,x+i*8,by-1.5,2.5,'#7a4a1c')
   }else if(!near){
    if(hot){
     g.shadowColor='#2c1d0a';g.shadowBlur=4
     lozenge(g,x,pos,6,c,'#4c361e')
     star(g,x,pos,3.5,'#ffeda4')
     line(g,[x-3,pos+8,x,pos+11,x+3,pos+8],shade(c,.93),1.26)
    }else{
     lozenge(g,x,pos,3.97,shade(c,.86),'#231910')
     if(u)dot(g,x,pos,1.1,c)
    }
   }
   g.restore()
   if(near||hot||u&&dst(b,this.me)<116){
    const tx=b.marked&&b.owner?(b.owner===this.me.id?'你的钟':this.actors.get(b.owner)?.name+'的钟'):folk?folk.name+'  ·  '+folk.role:b.name
    // Phones write the name over the action button instead.
    if(near&&this.mobile)this.nearName=tx
    else if(near&&(!b.marked||!b.owner)){
     const len=span(tx)*size+29
     const px=clamp(x,60,W-60),py=clamp(pos-12,36,H-97)
     g.save();g.font='500 '+size+'px '+uiFace
     const grad=g.createLinearGradient(px-len,0,px+len,0)
     grad.addColorStop(0,'rgba(8,8,8,0)');grad.addColorStop(.23,'rgba(8,8,8,.72)');grad.addColorStop(.78,'rgba(8,8,8,.72)');grad.addColorStop(1,'rgba(8,8,8,0)')
     g.fillStyle=grad;g.fillRect(px-len,py-14,len*2,28)
     g.strokeStyle=shade(c,.74);g.lineWidth=.85;g.strokeRect(px-len/2,py-8,16,16)
     text('F',px-len/2+8,py+.3,c,11,600,'Georgia,serif')
     text(tx,px+10,py,'#fff0cf',size+.4)
     g.restore()
    }else{
     const ty=Math.max(20,pos-(b.tale&&!hot?31:15))
     if(room(tx,x,ty,size+1))text(tx,x,ty,c,size+1,600,textFace)
    }
   }
  }
  if(this.labels)for(const boss of f.units)if(boss.boss&&!boss.dead&&!boss.gone){
   const [x,y]=this.screen(boss)
   this.labels.hold(x,y-28*s,Math.min(this.W*.2,52*s),52*s)
  }
  for(const u of f.units){
   if(u.gone||u.pet||u.shard||f.hush)continue
   const me=u.id===this.me.id,show=this.hover===u.id||this.me.lock===u.id
   if(u.dead){
    if(u.player&&!me&&!f.duel?.trio)text((this.mobile?'救援 ':'F  救援 ')+u.name,...this.screen(u,10),'#ffdd91',size+1)
    continue
   }
   const height=(({wolf:18,crab:16,hound:17,wisp:21,ray:21,elk:39,stag:47,warden:60,wyrm:62,curator:43,watch:42,keeper:47,judge:49,jar:36,whale:56,host:41,mute:50,buyer:44,bare:43,sands:52,delver:46,listener:47,headless:48,taxer:46,pourer:50,tally:33,suit:31,lamplighter:36,
    carver:36,icecutter:36,drownling:35,prior:37,scholar:35,nightwatch:35,mender:36,hourman:35,puppet:27,backward:35,
    beetle:17,hermit:20,otter:14,scorpion:22,sandcat:20,golden:24,camel:39,ropesnake:24,copyhand:30,candle:25,waterjar:25,snowman:27,ashmoth:33,blindfish:28,lampfish:33,underice:24,jelly:34,icepin:21,ember:27})[shape(u.model)]||29)*stature(u)
   const [x,y]=this.screen(u,(height+(u.lift||0)*12)*(u.scale||1))
   // A large boss can be standing inside the view with its head above it.
   // Clamp only the interrupt cue. Don't resurrect a bar or an offscreen cast.
   if(u.boss&&u.cast?.blue&&y<12){
    const [bx,by]=this.screen(u)
    if(bx>=0&&bx<=W&&by>=0&&by<=H)
     interruptMark(this,g,u,clamp(bx,14,W-14),Math.min(38,Math.max(12,by-24)),10)
    continue
   }
   if(x<-90||x>W+90||y<-50||y>H+10)continue
   const bub=this.bubbles?.get(u.id)
   if(bub){
    const left=bub.until-performance.now()
    if(left<=0)this.bubbles.delete(u.id)
    else{
     // Speech bubble over the speaker, fading in its last half second.
     g.save();g.globalAlpha=clamp(left/500,0,1)
     g.font='500 '+(size+1)+'px '+uiFace
     if(bub.font!==g.font){
      bub.font=g.font;bub.label=own(bub.text)
      if(g.measureText(bub.label).width>260){
       const chars=Array.from(bub.text)
       while(chars.length&&g.measureText(own(chars.join('')+'…')).width>260)chars.pop()
       bub.label=own(chars.join('')+'…')
      }
      bub.width=g.measureText(bub.label).width+18
     }
     const w=bub.width,bx=clamp(x,w/2+6,W-w/2-6),by=Math.max(30,y-30)
     g.fillStyle='rgba(14,12,11,.84)';g.strokeStyle='rgba(226,196,140,.55)';g.lineWidth=1
     g.beginPath();g.roundRect(bx-w/2,by-13,w,26,7);g.fill();g.stroke()
     g.beginPath();g.moveTo(x-5,by+13);g.lineTo(x,by+19);g.lineTo(x+5,by+13);g.closePath();g.fill()
     g.fillStyle='#f4e8d2';g.textAlign='center';g.textBaseline='middle'
     g.fillText(bub.label,bx,by+.5)
     g.restore()
    }
   }
   if(me){
    if((f.peers||[]).length>1){
     g.save();g.translate(x,y-2);poly(g,[-4,-4,4,-4,0,1],'#ffdb91');g.restore()
    }
    if(u.stack>0&&u.kind!==11&&u.kind!==12)for(let i=0;i<u.stack;i++)lozenge(g,x+(i-(u.stack-1)*.5)*9,y-6,3.25,'#ffeab1','#e8ab64')
    continue
   }
   if(u.boss){
    interruptMark(this,g,u,x,y,10)
    if(this.me.lock===u.id){
     g.save();g.translate(x,Math.max(13,y))
     poly(g,[-10,-10,0,-7,10,-10,0,2],'#28160b')
     poly(g,[-7,-8,0,-5,7,-8,0,0],GOLD);g.restore()
    }
    continue
   }
   // An idle foe shows only its name (unless names are switched off).
   const idle=u.foe&&!u.aggressive&&!u.elite&&u.hp===u.mhp&&!show
   if(idle&&this.hideNames&&!u.cast)continue
   const health=px(u.hp/u.mhp)
   const barW=Math.round((u.chief?118:u.elite?70:u.player?51:35)*clamp(s/4,.81,1.35))
   interruptMark(this,g,u,x,y,barW/2)
   let Y=Math.max(y,12),X=Math.floor(x-barW/2)
   if(!idle){
   this.labels?.hold(x,Y,barW+12,7)
   g.save();g.shadowColor='#020203';g.shadowBlur=4;g.shadowOffsetY=1
   g.fillStyle='#131111';g.fillRect(X-1,Y-2,barW+2,5)
   g.fillStyle=u.player&&!u.foe?'#3c5553':'#422325';g.fillRect(X,Y-1,barW,3)
   g.fillStyle=u.player&&!u.foe?'#73c8bb':u.elite?'#ec8d54':'#d05a44';g.fillRect(X,Y-1,barW*health,3)
   if(u.elite&&u.foe){
    // A split brass inlay, centered above the bar. The ends stay clear
    // for the two selection arrows. No reliance on red / green contrast.
    const top=Y-2
    poly(g,[x-13,top,x-4,top-1,x,top-5,x+4,top-1,x+13,top,x+5,top+2,x,top+5,x-5,top+2],'#362114')
    poly(g,[x-12,top,x-3,top,x,top-4,x+3,top,x+12,top,x+3,top+1,x,top+4,x-3,top+1],'#f9c273')
    lozenge(g,x,top,1.6,'#632e17')
   }
   if(u.id===this.me.lock){
    for(const side of [-1,1]){
     const edge=side<0?X:X+barW
     g.save();g.translate(edge,Y);g.scale(side,1)
     poly(g,[1,0,11,-6,9,0,11,6],'#301b0e')
     poly(g,[2,0,9,-4,7,0,9,4],GOLD)
     g.restore()
    }
   }
   if(u.cast){
    const k=px((this.warnTime-u.cast.start)/(u.cast.end-u.cast.start))
    g.fillStyle=u.cast.blue?ICE:'#ebba7e';g.fillRect(X,Y+4,k*barW,1.5)
   }
   g.restore()
   }
   // During overlapping strikes keep bars, cast progress and marked
   // targets, but clear ordinary enemy names from the warning area.
   const crowded=this.mobile&&(this.labels||f.threats?.length>1)
   if(crowded&&u.foe&&!u.player&&!u.elite&&!u.chief&&!show)continue
   const mine=this.me?.stat?.lv||1,tone=u.lv>mine+2?'#ff9a7a':u.lv<mine-2?'#a9a49a':u.affix?affixes[u.affix]?.c||GOLD:u.elite?GOLD:'#eee5d6'
   // On a phone an ordinary foe says its name only while it is the target.
   if(show||u.elite||!this.hideNames&&(u.player||u.foe&&!this.mobile||u.folk)){
    const label=(!crowded&&!f.tale&&u.lv&&!u.boss&&!f.duel?.trio?u.lv+'级 ':'')+u.name+(u.load?' · '+u.load:'')+(u.bot&&!f.tale&&!u.duel&&!f.duel?' · 随行':u.duel&&!u.foe&&!f.duel?' · 比试中':'')+(u.tint===2?' · 红名':'')
    const tx=x,ty=Y-11
    if(this.labels){
     g.save();g.font='500 '+size+'px '+uiFace
     const w=g.measureText(tr(label)).width+7;g.restore()
     // Omit only the caption if there is no space by its own bar.
     if(this.labels.boxes.some(b=>x-w/2<b[2]&&x+w/2>b[0]&&ty-size*.6<b[3]&&ty+size*.6>b[1]))continue
     this.labels.hold(tx,ty,w,size+3)
    }
    // 等级印记: one, two or three small lozenges over the last levels' names.
    const rank=u.player&&!u.bot&&!u.foe?crownOf(u.lv):0
    if(rank)for(let i=0;i<rank;i++){const cx=tx+(i-(rank-1)/2)*size*.95,cy=ty-size*1.05,c=CROWNS[rank-1][1];lozenge(g,cx,cy,size*.36,c,'#1a120c')}
    text(label,tx,ty,u.tint?u.tint===2?'#ff5a4e':'#ffae42':u.player?u.foe?f.pk?'#f6e3cf':'#ff9a7a':'#d8ebe5':tone,size)
   }
  }
  if(f.way&&!f.hush&&!f.tale)wayWords(g,f.way,t,{screen:(o,h)=>this.screen(o,h),W,size,phone:this.mobile})
 }
}

/** A layer portal: a slow spiral of light with motes falling in. */
function vortex(g,sc,t,c){
 const r=sc*21
 glowAt(g,c,0,0,r*1.5,.3)
 g.lineCap='round'
 for(let k=0;k<3;k++){
  g.beginPath()
  for(let i=0;i<=28;i++){
   const u=i/28,a=t*1.6+k*2.094+u*4.2,rad=r*(1-u*.85)
   const x=Math.cos(a)*rad,y=Math.sin(a)*rad
   i?g.lineTo(x,y):g.moveTo(x,y)
  }
  g.strokeStyle=c;g.globalAlpha=.5;g.lineWidth=sc*1.6;g.stroke()
 }
 for(let i=0;i<6;i++){
  const u=(t*.5+i/6)%1,a=i*1.7+t*.9,rad=r*(1.25-u)
  g.globalAlpha=u*.8;dotAt(g,Math.cos(a)*rad,Math.sin(a)*rad,sc*1.3,c)
 }
 g.globalAlpha=1
}
function dotAt(g,x,y,r,c){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill()}
