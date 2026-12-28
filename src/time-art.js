/** Timing marks use game state or confirmed events. None predict a hit. */
import {S} from './core.js'
import {PI,tau,px,out,arc,poly,line,star,glowAt,shade,cos,sin,dot} from './ink.js'
const cream='#fff3cb',gold='#ffc06a',mint='#89ffe0',ink='#122032'

// Clock hands leave two short afterimages. The origin never travels back to
// the previous cast because rewind restores a cooldown, not a position.
export function timeStroke(g,e,k,quick,reduced){
 const f=px((1-k)*2.6),u=reduced?.62:out(k)
 g.globalAlpha*=f
 if(e.beat==='rewind'){
  const r=31-12*u
  g.translate(0,-14);g.scale(1,.84)
  arc(g,r,shade(mint,.71),.68)
  for(let i=0;i<12;i++){
   g.rotate(tau/12)
   const d=i%3?2:4.5
   line(g,[r-d,0,r+1,0],i%3?mint:cream,.87)
  }
  const turn=-tau*1.18*u
  for(let j=quick?0:2;j>=0;j--){
   const a=turn+.38*j,c=j?shade(mint,.32/j):cream
   const x=r*cos(a),y=r*sin(a)
   line(g,[x*.32,y*.32,x,y],c,j?.79:1.35)
   arc(g,r+3,c,j?.64:1.28,a,a+.92)
   if(!j){glowAt(g,mint,x,y,11,.68);star(g,x,y,3.5,cream,a)}
  }
  g.rotate(turn)
  poly(g,[r+3,-4,r,1,r+6,1],cream)
 }else if(e.beat==='counter'){
  g.translate(0,-13);g.rotate(-.68)
  const d=9+16*u
  for(const s of [-1,1]){
   poly(g,[s*3,0,s*9,-1.3,s*d,0,s*9,1.3],cream)
   line(g,[s*d*.5,3,s*d,3],gold,.67)
  }
  star(g,0,0,9*f,cream);glowAt(g,gold,0,0,12,.8)
 }else if(e.beat==='rift'){
  // Only the old rim flashes. A follow-up may already have a safe centre.
  g.scale(1,S)
  for(let i=0;i<8;i++){
   g.rotate(PI/4)
   arc(g,e.r,shade('#efd6ff',.65),.84,-.28*(1-u),.28*(1-u))
  }
 }
}

export function counterMark(vis,g){
 const p=vis.me,t=vis.frame.t
 if(!p||p.dead||!(p.status?.counterUntil>t))return
 const f=px((p.status.counterUntil-t)/1.5),s=Math.min(1.55,Math.max(.85,vis.scale*.56))
 const [x,y]=vis.screen(p,30)
 g.save();g.translate(x,y);g.scale(s,s)
 for(const side of [-1,1]){
  g.scale(side,1)
  const points=[6,-4,12,0,6,4]
  line(g,points,ink,4);line(g,points,gold,2)
  g.scale(side,1)
 }
 line(g,[-6,0,6,0],ink,3.8);line(g,[-6*f,0,6*f,0],cream,1.8)
 g.restore()
}

export function supportFloor(g,r,mode,quick){
 const heal=mode==='heal',color=heal?mint:'#ffbc87'
 dot(g,0,0,r,shade(color,.075))
 arc(g,r,ink,3);arc(g,r,color,1.4)
 for(let i=0;i<4;i++){
  g.rotate(PI/2)
  if(!quick)arc(g,r*.91,shade(color,.74),1.3,-.52,.52)
  g.save();g.translate(.79*r,0);g.rotate(-(i+1)*PI/2);g.scale(1,1/S)
  const w=Math.min(9,r*.083)
  dot(g,0,0,w*1.42,shade(ink,.84))
  if(heal){
   line(g,[-w,0,w,0],mint,w*.6);line(g,[0,-w,0,w],mint,w*.6)
  }else{
   poly(g,[-w,-w*.73,0,-w,w,-w*.73,w*.77,w*.4,0,w,-w*.77,w*.4],color)
   line(g,[0,-w*.62,0,w*.52],ink,Math.max(1,w*.2))
  }
  g.restore()
 }
}

// One notch for the disc, two for the follow-up. The moving marks stay
// inside the dangerous band, including on the last five floors.
export function dialTicks(g,r,inner,f,quick){
 const w=r-inner,run=quick?1:out(f),d=inner+w*((inner?.80:.90)-.58*run)
 const n=quick?8:16
 for(let j=0;j<n;j++){
  g.rotate(tau/n)
  line(g,[r-2,0,r-Math.min(w*.21,j%2?6:12),0],cream,1.4)
  if(j%2)continue
  for(let i=0;i<(inner?2:1);i++){
   const x=d+i*w*.105,h=Math.min(5,w*.064)
   line(g,[x+h,-h,x-h,0,x+h,h],shade(cream,.92),1.6)
  }
 }
}

// Anchor the break symbol next to the actual bar, clear of the two
// selection arrows. Casts without a ground telegraph can also be broken.
export function interruptMark(vis,g,u,x,y,half){
 if(!u.foe||!u.cast?.blue||u.dead||u.gone||u.stagger||u.cast.end<=vis.warnTime)return
 const d=9,offset=half+15
 x+=x+offset+12<vis.W?offset:-offset
 y=Math.max(12,y)
 g.save();g.translate(x,y)
 for(const s of [-1,1]){
  const p=[s*d,-5,s*3,-5,s*3,5,s*d,5]
  line(g,p,ink,4.4);line(g,p,'#92eeff',2.1)
 }
 line(g,[-2,7,2,-7],ink,4);line(g,[-2,7,2,-7],cream,1.6);g.restore()
}
