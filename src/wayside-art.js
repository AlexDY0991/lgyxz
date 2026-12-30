/** 路上的事, the picture (rules: wayside.js). Map units round each thing, like
 * knack-art.js: things are painted solid with a dark edge, light goes on top.
 * `floor` passes lie under the actors. */
import {S} from './core.js'
import {tau,PI,sin,cos,px,out,wrap,glowAt as light,shade as col,line,arc,star,poly,dot,textFace,uiFace} from './ink.js'
import {moth,glyph} from './knack-art.js'
import {tr,span,english} from './tongue.js'
const GOLD='#ffd27a',CREAM='#fff2cc',INK='#1a130d'
/** Low, middle and high: each bell has its own colour, shape and height. */
const BELL=['#ff9f7a','#8fd8ff','#b8f29a']
export const wayLife={way:1.1,wayMoth:.7,wayCoins:.8,wayBell:.7,wayCatch:.8,wayMiss:.6,wayWord:1.6}
const solid=(g,fn)=>{g.save();g.globalCompositeOperation='source-over';fn();g.restore()}
const flat=(g,fn)=>{g.save();g.scale(1,S);fn();g.restore()}
const goldMoth=['#5a3a10','#ffc766',CREAM]

/** Small things 老沙 lays out, floating over their light. */
const wares={
 oil(g){poly(g,[-4,-3,4,-3,5.5,7,-5.5,7],INK);poly(g,[-3,-2,3,-2,4.3,6,-4.3,6],'#b9772c');poly(g,[-3.6,2,3.6,2,4.3,6,-4.3,6],'#f0b04c');poly(g,[-2,-8,2,-8,2,-2,-2,-2],INK);poly(g,[-1.1,-7,1.1,-7,1.1,-2,-1.1,-2],'#e8d2a4');dot(g,-1.6,2.6,.9,CREAM)},
 soup(g,t){g.fillStyle=INK;g.beginPath();g.ellipse(0,0,8.6,8,0,0,PI);g.fill();g.fillStyle='#b5563a';g.beginPath();g.ellipse(0,.4,7.4,6.6,0,0,PI);g.fill();g.fillStyle=INK;g.beginPath();g.ellipse(0,0,8.6,2.9,0,0,tau);g.fill();g.fillStyle='#f2c27a';g.beginPath();g.ellipse(0,0,7.2,2,0,0,tau);g.fill()
  for(let i=-1;i<2;i++){const u=wrap(t*.6+i*.37,1);line(g,[i*3,-3-u*8,i*3+sin(t*3+i)*1.4,-6-u*8],col('#fff6e4',.75*(1-u)),1.3)}},
 map(g){poly(g,[-8,-6,8,-7,8,6,-8,7],INK);poly(g,[-7,-5,7,-6,7,5,-7,6],'#e4cb96');line(g,[-5,3,-2,0,1,2,4,-3],'#8a5a30',1.1);line(g,[2.6,-4.4,5.4,-1.6],'#c2382c',1.5);line(g,[5.4,-4.4,2.6,-1.6],'#c2382c',1.5)}
}
/** Everything that lasts. o: {put(at,height,fn), units, low, still} */
export function wayArt(g,w,t,floor,o){
 const {put}=o,beat=.5+.5*sin(t*3)
 // Words nobody finished: the hero hears which way they come from.
 if(w.hush){
  const h=w.hush,near=px(1-(h.d-24)/400),dx=sin(h.a),dy=cos(h.a)
  if(floor&&o.me)put(o.me,0,()=>flat(g,()=>{
   const a=Math.atan2(dy,dx)
   for(let i=0;i<3;i++){const u=wrap(t*(.42+near*.55)+i/3,1);arc(g,15+u*17,col('#cfe4ff',(.16+.62*near)*(1-u)*Math.min(1,u*5)),1.1+1.5*near,a-.5-.16*near,a+.5+.16*near)}
  }))
  if(h.text)put(h,0,()=>{
   if(floor){light(g,'#a9c9ff',0,0,44,.32+.1*beat,44*S);flat(g,()=>{arc(g,24+1.5*sin(t*1.7),col('#dcebff',.5),1.1);arc(g,18,col('#dcebff',.24),.8)});return}
   for(let i=0;i<(o.low?4:9);i++){const u=wrap(t*.16+i*.111,1),a=i*2.4+t*.3;light(g,'#dbe9ff',cos(a)*(15-7*u),-4-u*40+sin(a)*4,2.6,.8*Math.min(1,u*6)*(1-u))}
  })
 }
 if(!w.kind)return
 if(w.job)return jobArt(g,w,t,floor,o)
 if(w.kind==='moth'){
  if(floor){put(w,0,()=>{light(g,GOLD,0,0,40,.5+.12*beat,40*S);flat(g,()=>arc(g,22+3*beat,col(GOLD,.6),1.3))});return}
  // Dust from its wings hangs where it has been.
  for(const [i,q] of (o.trail||[]).entries()){const k=i/(o.trail.length||1);put(q,20,()=>light(g,GOLD,sin(i*2.1)*3,cos(i*1.7)*3+(1-k)*9,2.4+2.6*k,.75*k))}
  put(w,w.dig?13+2*sin(t*1.6):25+4*sin(t*2.6),()=>{light(g,'#ffb347',0,0,30,.5+.1*beat);moth(g,0,0,2.5,goldMoth,sin(t*(w.dig?3.4:11)),.16*sin(t*1.4))})
 }
 if(w.kind==='rescue'&&w.on){
  if(floor){put(w,0,()=>flat(g,()=>{const c=w.hp>.45?GOLD:'#ff6b4a';arc(g,31,col('#0b0a0e',.5),5);arc(g,31,col(c,.95),3,-PI/2,-PI/2+tau*w.hp)}));return}
 }
 if(w.kind==='thief'){
  const u=o.units.find(q=>q.id===w.foe)||w
  if(floor)return put(u,0,()=>light(g,GOLD,0,0,26,.4+.12*beat,26*S))
  // A sack twice its own size, tied with a cord, coins showing at the neck.
  put({x:u.x-7*sin(u.a||0),y:u.y-7*cos(u.a||0)-1},13+1.6*Math.abs(sin(t*9)),()=>solid(g,()=>{
   g.rotate(.12*sin(t*9));g.scale(.66,.66)
   g.fillStyle=INK;g.beginPath();g.ellipse(0,0,11.6,11,0,0,tau);g.fill();poly(g,[-5.4,-8,5.4,-8,7.6,-16,-7.6,-16],INK)
   g.fillStyle='#9a6a3a';g.beginPath();g.ellipse(0,0,10.2,9.6,0,0,tau);g.fill();poly(g,[-4,-8,4,-8,6,-14.6,-6,-14.6],'#b5834c')
   g.fillStyle='#c4935a';g.beginPath();g.ellipse(-3,-2.6,5,4.4,-.5,0,tau);g.fill();line(g,[-5.4,-8.6,5.4,-8.6],'#5c2f1a',2.2)
   for(const [x,y] of [[-3.4,-15.4],[.4,-16.8],[3.8,-15.2]]){dot(g,x,y,2.5,INK);dot(g,x,y,1.8,'#ffd45e');dot(g,x-.5,y-.6,.6,'#fff6cf')}
   g.fillStyle='#ffe08a';g.font='700 8px '+textFace;g.textAlign='center';g.textBaseline='middle';star(g,0,1.2,5,'#6d4422')
  }))
 }
 if(w.kind==='voice'&&!w.turned){
  if(floor)return put(w,0,()=>{light(g,'#7a63d8',0,0,40,.5,40*S);flat(g,()=>{for(let i=0;i<2;i++){const u=wrap(t*.5+i/2,1);arc(g,8+u*34,col('#b9a6ff',.6*(1-u)),1.5)}})})
  // Cold smoke off the dark shape (its body is a unit of its own), and two lit eyes where a face should be.
  put(w,0,()=>{for(let i=0;i<(o.low?4:9);i++){const u=wrap(t*.5+i*.137,1),a=i*2.4;light(g,'#8f79ea',cos(a)*(9+5*u),-6-u*44+sin(a)*3,5*(1-u)+1.4,.55*Math.min(1,u*5)*(1-u))}})
 }
 if(w.kind==='bells')for(const [i,s] of w.spots.entries()){
  const hit=w.rung?.i===i,u=hit?px((t-(o.rungAt||t))/.5):1,c=BELL[i]
  if(floor)put(s,0,()=>{light(g,c,0,0,34,hit?.95*(1-u*.6):.3,34*S);flat(g,()=>{arc(g,19,col(c,hit?1:.6),hit?3:1.4);if(hit)arc(g,19+30*out(u),col(c,1-u),3*(1-u)+.4)})})
  else put(s,42,()=>{
   // One, two or three beads: the picture does not rest on colour alone.
   for(let j=0;j<=i;j++)solid(g,()=>{const x=(j-i/2)*7;dot(g,x,0,3.1,INK);dot(g,x,0,2.2,hit?'#ffffff':c)})
   if(hit){light(g,c,0,14,30,.9*(1-u));for(let j=0;j<4;j++){const a=j*1.57+.8;line(g,[cos(a)*(10+14*u),12+sin(a)*(10+14*u),cos(a)*(14+18*u),12+sin(a)*(14+18*u)],col(CREAM,1-u),1.8)}}
  })
 }
 if(w.kind==='star')for(const s of w.orbs||[]){
  const c=s.done?s.got?GOLD:'#7f8aa8':'#a8d8ff',k=s.k
  if(floor){if(s.done)continue;put(s,0,()=>{light(g,'#8fc6ff',0,0,42,.25+.5*k,42*S);flat(g,()=>{arc(g,30,col('#dff1ff',.9),1.8);arc(g,30+46*(1-k),col('#8fc6ff',.25+.6*k),2.4);rays(g,30,k,t)})});continue}
  if(s.done)continue
  // Down it comes, a long tail behind it.
  const e=k*k,h=430*(1-e),x=-150*(1-e)
  put(s,0,()=>{g.translate(x,-h-8);for(let i=0;i<(o.low?5:11);i++){const q=i/11;light(g,i<4?'#ffffff':c,-q*56*(1-e*.4),-q*158*(1-e*.4),9*(1-q)+2,.95*(1-q))}solid(g,()=>{star(g,0,0,12,'#3b5f8f',t*3);star(g,0,0,9,'#eaf6ff',t*3)});light(g,'#dff1ff',0,0,24,.9)})
 }
 if(w.kind==='peddler'){
  if(floor)return put(w,0,()=>light(g,'#ffb45e',0,0,64,.42+.06*beat,64*S))
 }
 if(w.kind==='friend'&&floor){const u=o.units.find(q=>q.id===w.ally);if(u)put(u,0,()=>flat(g,()=>{arc(g,16,col('#8fdcb4',.8),1.5);for(let i=0;i<3;i++)arc(g,20,col('#d8ffe8',.7),1.6,t+i*2.09,t+i*2.09+.6)}))}
}
/** Colour running across a shape: stops as [where, colour, …]. */
const fade=(g,x0,y0,x1,y1,...c)=>{const q=g.createLinearGradient(x0,y0,x1,y1);for(let i=0;i<c.length;i+=2)q.addColorStop(c[i],c[i+1]);return q}
const orb=(g,x,y,r,...c)=>{const q=g.createRadialGradient(x,y,.2,x,y,r);for(let i=0;i<c.length;i+=2)q.addColorStop(c[i],c[i+1]);return q}
const oval=(g,x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,tau);g.fill()}
/** A paper lamp, lit or not: painted by its own light, not by an outline. */
function lamp(g,t,lit,k=1){
 const f=.92+.05*sin(t*7)+.03*sin(t*17)
 if(lit){light(g,'#ff9d3a',0,2,44,.5*f);light(g,'#ffe2a0',0,3,17,.55*f)}
 solid(g,()=>{
  g.lineCap='round';line(g,[0,-18,0,-11],'#2b1c12',1.1);arc(g,1.7,'#3a2718',.9,0,tau,0,-19)
  oval(g,0,2,8.6,10.6,lit?orb(g,0,4.5,11.5,0,'#fff3c8',.28,'#ffd783',.62,'#f0993c',1,'#8f3f16'):orb(g,-2.4,-1,12,0,'#9d8768',.6,'#5e4a37',1,'#2c2019'))
  // Bamboo ribs show through the paper.
  for(const x of [1.2,3.9,6.6]){g.strokeStyle=lit?'#8c3f1452':'#1d140e70';g.lineWidth=.55;g.beginPath();g.ellipse(0,2,x,10.6,0,0,tau);g.stroke()}
  if(lit){oval(g,.3*sin(t*5),5.6,1.5,3.1*k+.8,'#fffbe6');oval(g,-3.4,-2,1.5,3.6,'#fff2cc38')}
  poly(g,[-4.6,-9.4,4.6,-9.4,3.4,-7.4,-3.4,-7.4],fade(g,-4.6,0,4.6,0,0,'#6b3b20',.35,'#a8683a',1,'#2e170c'))
  poly(g,[-3.4,11.2,3.4,11.2,4,13,-4,13],fade(g,-4,0,4,0,0,'#5a2f19',.35,'#a0602f',1,'#26130a'))
  g.save();g.translate(0,13);g.rotate(.12*sin(t*2.1));line(g,[0,0,0,3],'#6e1f16',.8);for(const x of [-.9,0,.9])line(g,[x*.4,3,x,8.6],x?'#8d2a1e':'#c4483a',.75);g.restore()
 })
}
/** What lies about to be found, each a hand's breadth across. */
const lost={
 矿灯:(g,t)=>{g.scale(.58,.58);lamp(g,t,true,.8)},
 小钟:g=>solid(g,()=>{
  arc(g,1.6,'#6f4a20',1,0,tau,0,-7.6);oval(g,0,6.1,1.4,1.5,'#4a2c12')
  g.fillStyle=fade(g,-5.6,0,5.6,0,0,'#5c3713',.22,'#c08a3c',.4,'#f3cf84',.56,'#b67a30',1,'#3f230c')
  g.beginPath();g.moveTo(-1.6,-6);g.bezierCurveTo(-3.8,-5,-3.1,0,-3.9,2.4);g.quadraticCurveTo(-4.5,4,-5.6,5);g.quadraticCurveTo(0,6.9,5.6,5);g.quadraticCurveTo(4.5,4,3.9,2.4);g.bezierCurveTo(3.1,0,3.8,-5,1.6,-6);g.quadraticCurveTo(0,-7,-1.6,-6);g.fill()
  g.strokeStyle='#4d2c0ea0';g.lineWidth=.5;for(const [y,x] of [[2.6,3.9],[-2.8,3.1]]){g.beginPath();g.moveTo(-x,y);g.quadraticCurveTo(0,y+1.3,x,y);g.stroke()}
  g.lineWidth=.45;g.strokeStyle='#4d2c0ec0';for(const y of [-1.4,0,1.4]){g.beginPath();g.moveTo(-.9,y);g.lineTo(1+.3*y,y+.2);g.stroke()}
 }),
 砖:g=>solid(g,()=>{
  poly(g,[-7.4,-1.6,-2.6,-4.6,7.6,-2.4,3,1],fade(g,-7,-3,7,1,0,'#c58a66',.5,'#b06a48',1,'#8d4f35'))
  poly(g,[-7.4,-1.6,3,1,3,5,-7.2,2.2],fade(g,-7,0,3,4,0,'#8f4c32',1,'#643020'));poly(g,[3,1,7.6,-2.4,7.4,1.4,3,5],'#4a2317')
  g.strokeStyle='#e8b58d80';g.lineWidth=.5;g.beginPath();g.moveTo(-7.4,-1.6);g.lineTo(3,1);g.lineTo(7.6,-2.4);g.stroke()
  for(const [x,y,r] of [[-3.6,-2,.6],[1.2,-2.4,.8],[-4.8,.9,.5],[-.6,2.3,.7],[4.4,-1.6,.5]])oval(g,x,y,r*1.4,r*.7,'#3d1c1270')
 }),
 失物:g=>solid(g,()=>{
  // A cloth bundle, tied at the neck.
  g.fillStyle=orb(g,-2.4,-1.4,10,0,'#c9a479',.45,'#8d6644',1,'#38241a');g.beginPath();g.moveTo(-1.5,-3.8);g.bezierCurveTo(-8.8,-1.8,-7.4,6.4,-2.8,6.6);g.quadraticCurveTo(1,7.2,4,6.2);g.bezierCurveTo(8,4.6,6.8,-2.2,1.5,-3.8);g.fill()
  g.fillStyle=fade(g,-5,-8,5,-4,0,'#b48c62',1,'#5b3d29');g.beginPath();g.moveTo(-1.4,-3.6);g.quadraticCurveTo(-3,-6.6,-6,-7);g.quadraticCurveTo(-2.4,-8.2,0,-5.4);g.quadraticCurveTo(2.6,-8.4,5.8,-6.4);g.quadraticCurveTo(2.8,-6,1.4,-3.6);g.fill()
  g.strokeStyle='#33201578';g.lineWidth=.55;for(const x of [-4,-1,2.4]){g.beginPath();g.moveTo(x*.2,-3.2);g.quadraticCurveTo(x*.9,-1,x,3.4);g.stroke()}
  line(g,[-1.7,-3.8,1.7,-3.8],'#6d2a20',1.3)
 })
}
/** 差事 (jobs.js): prints, a glint in the grass, lamps, and two answers. */
function jobArt(g,w,t,floor,o){
 const {put}=o,beat=.5+.5*sin(t*3)
 if(w.picks){
  for(const [i,q] of w.picks.entries())if(floor)put(q,0,()=>{light(g,i?'#9fc8ff':GOLD,0,0,48,.42+.16*beat,48*S);flat(g,()=>{arc(g,24+2*beat,col(i?'#cfe4ff':GOLD,.95),2.4);arc(g,17,col('#ffffff',.4),1)})})
   else put(q,7+1.6*sin(t*2+i*2),()=>star(g,0,0,6.4+beat,i?'#cfe4ff':GOLD,t*.6))
  return
 }
 if(w.kind==='track'&&floor){
  // Every other foot, pressed in dark, its rim still catching the light.
  for(let i=1;i<w.steps.length;i++){
   const a=w.steps[i-1],b=w.steps[i],d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(2,Math.round(d/15)),last=i===w.steps.length-1
   for(let j=1;j<=n;j++){
    const k=j/n,side=(i*7+j)%2?1:-1,at={x:a.x+(b.x-a.x)*k-Math.cos(b.a)*side*4,y:a.y+(b.y-a.y)*k+Math.sin(b.a)*side*4},v=last?1:.5
    put(at,0,()=>flat(g,()=>{
     g.rotate(-b.a);g.scale(1.4,1.4);if(last)light(g,'#cfe0f2',0,0,8,.22+.16*sin(t*3-j*.5))
     g.globalCompositeOperation='source-over';g.globalAlpha=v
     // Sole and heel, sunk into the ground: dark inside, one edge lit.
     for(const [y,rx,ry] of [[1.2,1.75,2.9],[-3.3,1.35,1.45]]){
      g.fillStyle='#1a120c80';g.beginPath();g.ellipse(0,y,rx+.5,ry+.5,0,0,tau);g.fill()
      g.fillStyle='#140e0ab0';g.beginPath();g.ellipse(0,y,rx,ry,0,0,tau);g.fill()
      g.strokeStyle=last?'#eef4ffb8':'#f2e6d070';g.lineWidth=.5;g.beginPath();g.ellipse(0,y,rx+.3,ry+.3,0,-.5,1.7);g.stroke()
     }
     g.globalAlpha=1
    }))
   }
  }
  put(w,0,()=>flat(g,()=>arc(g,20+3*beat,col('#cfe0f2',.7),1.6)));return
 }
 if(w.kind==='dig'){
  if(floor)put(w,0,()=>{light(g,GOLD,0,0,40,.4+.12*beat,40*S);flat(g,()=>{for(const [s,c] of [[5,'#1a0f0a'],[3,'#d8452e']]){line(g,[-11,-11,11,11],c,s);line(g,[-11,11,11,-11],c,s)}arc(g,21+2*beat,col(GOLD,.7),1.4)})})
  return
 }
 if(w.kind==='find')for(const [i,q] of (w.items||[]).entries()){
  if(o.me&&Math.hypot(q.x-o.me.x,q.y-o.me.y)>240)continue
  if(floor)put(q,0,()=>{light(g,GOLD,0,0,26,.45+.15*sin(t*2.4+i),26*S);flat(g,()=>arc(g,12,col(GOLD,.7),1.2))})
  else put(q,10+1.4*sin(t*2+i),()=>{
   light(g,'#ffcf7a',0,0,15,.5);g.rotate(.16*sin(t*1.3+i));(lost[w.what]||lost.失物)(g,t+i)
   // Now and then a gleam runs over it.
   const k=sin(wrap(t*.45+i*.31,1)*PI*3);if(wrap(t*.45+i*.31,1)<.34){g.globalCompositeOperation='lighter';star(g,3.4,3.2,4.6*k,'#fff6d8',.4)}
  })
 }
 if(w.kind==='hold'||w.kind==='escort'){
  if(floor)return put(w,0,()=>{light(g,'#ffb45e',0,0,w.lit?74:24,.5+.08*beat,(w.lit?74:24)*S);flat(g,()=>{const c=w.hp>.45?GOLD:'#ff6b4a';arc(g,26,col('#0b0a0e',.4),3.4);if(w.lit)arc(g,26,col(c,.85),2,-PI/2,-PI/2+tau*w.hp);else arc(g,26+4*beat,col(GOLD,.7),1.6)})})
  put(w,24+(w.kind==='escort'?3.4*sin(t*2.2):1.4*sin(t*1.6)),()=>{g.rotate(.09*sin(t*(w.move?3.2:1.3)));lamp(g,t,w.lit,w.hp)})
 }
}
function rays(g,r,k,t){for(let i=0;i<8;i++){const a=i*PI/4+t*.4;line(g,[cos(a)*(r+3),sin(a)*(r+3),cos(a)*(r+8),sin(a)*(r+8)],col('#dff1ff',.3+.6*k),1.5)}}
/** 老沙's goods, over the three places where they can be bought. */
export function wareArt(g,b,t,put,floor){
 if(!wares[b.ware])return
 if(floor)return put(b,0,()=>{light(g,GOLD,0,0,24,.5,24*S);flat(g,()=>arc(g,13,col(GOLD,.7),1.2))})
 put(b,19+1.8*sin(t*2+b.x),()=>{light(g,'#ffcf7a',0,0,19,.55);solid(g,()=>{g.scale(1.25,1.25);wares[b.ware](g,t)})})
}
/** What happens once. */
export function wayFx(g,e,t,k,floor,low){
 const r=out(k),a=1-k
 switch(e.key){
 case 'way':if(floor)flat(g,()=>{arc(g,10+70*r,col(e.c||GOLD,a),3*a+.4);arc(g,10+46*r,col('#ffffff',.7*a),1.6)});return
 case 'wayMoth':if(!floor)for(let i=0;i<10;i++){const q=i*2.4;light(g,GOLD,cos(q)*(6+26*r),-20+sin(q)*(4+16*r)-8*r,4*a+1,a)}return
 case 'wayCoins':if(!floor)solid(g,()=>{const n=low?4:4+3*(e.n||1);for(let i=0;i<n;i++){const q=i*2.399,v=14+i%4*6,x=cos(q)*v*k*1.4,y=sin(q)*v*k*.6-34*k*(1-k)*2.6-8,w=.35+.65*Math.abs(sin(t*14+i));g.globalAlpha*=1;g.fillStyle=col(INK,Math.min(1,a*2));g.beginPath();g.ellipse(x,y,3.4*w+.6,3.6,0,0,tau);g.fill();g.fillStyle=col('#ffd45e',Math.min(1,a*2));g.beginPath();g.ellipse(x,y,2.6*w,2.8,0,0,tau);g.fill()}});return
 case 'wayCatch':
  if(floor)flat(g,()=>{light(g,GOLD,0,0,60*r+10,.8*a);arc(g,30+34*r,col(GOLD,a),4*a+.4);arc(g,30*(1-.4*r),col('#ffffff',a),2)})
  else{for(let i=0;i<12;i++){const q=i*tau/12+.2,d=14+34*r;solid(g,()=>star(g,cos(q)*d,-12+sin(q)*d*S-14*r,5*a+.6,i%2?GOLD:CREAM,q))}light(g,'#fff4cf',0,-14,40*(1-.4*k),a)}
  return
 case 'wayMiss':if(floor)flat(g,()=>arc(g,8+20*r,col('#8fa3c8',.6*a),1.4));else for(let i=0;i<6;i++)light(g,'#9fb4d8',(i-2.5)*4*(1+r),-6*r*(1+i%3),2.4*a+.4,.7*a);return
 case 'wayWord':
  if(floor)flat(g,()=>{for(let i=0;i<3;i++){const u=px(k*1.5-i*.18);if(u>0&&u<1)arc(g,8+62*out(u),col('#dcebff',.9*(1-u)),2.4*(1-u)+.4)}light(g,'#cfe2ff',0,0,70,.6*a)})
  else for(let i=0;i<(low?8:20);i++){const q=i*2.399,u=px(k*1.2-i*.012);light(g,i%3?'#dcebff':GOLD,cos(q)*(5+i%5*5)*(1+u*.6),-46*u-6+sin(q)*6,3.2*(1-u)+.6,1-u)}
  return
 }
}

/** Lines of at most `wide` pixels; Chinese breaks anywhere, English at spaces. */
function rows(g,s,wide){
 const bits=/\p{Script=Han}/u.test(s)?[...s]:s.split(/(?<= )/),list=[];let row=''
 for(const b of bits){if(row&&g.measureText(row+b).width>wide&&!/^[，。！？；：、—…”]/.test(b)){list.push(row.trim());row=''}row+=b}
 if(row.trim())list.push(row.trim());return list
}
/** Said in the world: a dark slip with a tail, over whoever speaks. */
function bubble(g,W,s,x,y,size,k,edge,phone,top){
 g.save();g.globalAlpha*=px(k*4);g.font='500 '+size+'px '+uiFace;g.textAlign='center';g.textBaseline='middle'
 const list=rows(g,tr(s),Math.min(phone?230:290,W*.36)),w=Math.max(...list.map(r=>g.measureText(r).width))+size*1.7,h=list.length*size*1.4+size*.9
 const X=Math.max(w/2+8,Math.min(W-w/2-8,x)),Y=Math.max(h/2+top,y-h/2-9)
 g.fillStyle='#130f16e8';g.strokeStyle=edge;g.lineWidth=1.2;g.beginPath();g.roundRect(X-w/2,Y-h/2,w,h,7)
 g.fill();g.stroke();poly(g,[x-6,Y+h/2-.6,x+6,Y+h/2-.6,x,Y+h/2+8],'#130f16e8');line(g,[x-6,Y+h/2,x,Y+h/2+8,x+6,Y+h/2],edge,1.2)
 g.fillStyle='#f6ead0';list.forEach((r,i)=>g.fillText(r,X,Y+(i-(list.length-1)/2)*size*1.4));g.restore()
}
/** The half that hangs in the air, then the whole of it. Drawn with the names. */
export function wayWords(g,w,t,{screen,W,size,phone}){
 const top=w.kind?phone?64:88:phone?34:48 // below the plaque of what is going on
 const big=Math.round(size*(phone?1.32:1.4))
 const free=(s,x,y,a,n,c)=>{
  g.save();g.globalAlpha*=a;g.font='600 '+n+'px '+textFace;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  const list=rows(g,tr(s),Math.min(phone?330:420,W*.5))
  const half=Math.max(...list.map(r=>g.measureText(r).width))/2;x=Math.max(half+12,Math.min(W-half-12,x));y=Math.max(top+list.length*n*.7,y)
  list.forEach((r,i)=>{const yy=y+(i-(list.length-1)/2)*n*1.4;g.strokeStyle='rgba(8,10,20,.82)';g.lineWidth=3.4;g.shadowColor='#0a1024';g.shadowBlur=6;g.strokeText(r,x,yy);g.shadowBlur=0;g.fillStyle=c;g.fillText(r,x,yy)})
  g.restore();return y+list.length*n*.7
 }
 if(w.hush?.text&&!w.spoke){const [x,y]=screen(w.hush,46);free(w.hush.text,x,y+2*sin(t*1.3),.62+.2*sin(t*2.1),big,'#dbe8ff')}
 if(w.spoke){
  const s=w.spoke,age=7-s.left,[x,y]=screen(s,62),a=px(s.left/1.2)
  const h=free(s.a,x,y-8*out(px(age/3)),a*.85,big,'#c8d8f4');if(age>.7)free(s.b,x,h+big*.9,a*px((age-.7)/.7),Math.round(big*1.16),'#ffe7b0')
 }
 if(w.say){const [x,y]=screen(w.say,58);bubble(g,W,w.say.text,x,y,size+1,Math.min(w.say.left,1),w.kind==='voice'?'#8f79ea':'#b98f57',phone,top)}
}
