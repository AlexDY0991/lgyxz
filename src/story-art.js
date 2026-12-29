/** What a story leaves on the ground: footprints in the sand. Drawn on the
 * floor canvas, so people walk over them. */
import {S} from './core.js'

const oval=(g,x,y,rx,ry)=>{g.moveTo(x+rx,y);g.ellipse(x,y,rx,ry,0,0,Math.PI*2)}
/** One shoe: the ball and the heel. `cut`: a corner of the sole is missing. */
function sole(g,cut){
 g.beginPath();oval(g,0,-1.5,1.55,2.35);oval(g,0,2.75,1.18,1.45)
 if(cut){g.moveTo(-1.8,-4.2);g.lineTo(-.1,-3.9);g.lineTo(-1.7,-1.5);g.closePath()}
}
/** prints: [x, y, facing, side, size, light 0–1, '#colour', cut]. */
export function footprints(g,vis,list){
 if(!list?.length)return
 const s=vis.scale,W=vis.W,H=vis.H
 for(const [X,Y,a,side,size,lit,c,cut] of list){
  const [x,y]=vis.screen({x:X,y:Y});if(x<-20||y<-20||x>W+20||y>H+20)continue
  g.save();g.translate(x,y);g.scale(s,s*S);g.rotate(Math.PI-a);g.translate(side*2.3,0);g.scale(size*side,size)
  // The far wall of the print catches the light, the near one is in shade.
  g.save();g.translate(.35,.75);sole(g,cut);g.fillStyle='rgba(255,240,214,.16)';g.fill('evenodd');g.restore()
  sole(g,cut);g.fillStyle='rgba(20,17,30,.46)';g.fill('evenodd')
  if(lit>.01){
   g.globalCompositeOperation='lighter';g.globalAlpha=lit;g.shadowColor=c;g.shadowBlur=9*lit;g.fillStyle=c;sole(g,cut);g.fill('evenodd')
  }
  g.restore()
 }
}

const METAL=[[0,'#5b3a1c'],[.24,'#e8bd6c'],[.46,'#fff0c0'],[.62,'#c98f42'],[1,'#4a2d17']]
/** One small bronze bell, hanging from (0,0), nine units tall. */
export function bell(g,lit=0,swing=0){
 g.save();g.rotate(swing)
 const m=g.createLinearGradient(-4.4,0,4.4,0);for(const [k,c] of METAL)m.addColorStop(k,c)
 g.strokeStyle='#7a5228';g.lineWidth=.8;g.beginPath();g.arc(0,.9,1.1,0,Math.PI*2);g.stroke()
 g.fillStyle='#3a2414';g.beginPath();g.arc(-swing*4,9.3,1.05,0,Math.PI*2);g.fill()
 g.beginPath();g.moveTo(-1.6,2);g.quadraticCurveTo(0,1.2,1.6,2);g.bezierCurveTo(3.2,3.1,2.7,6,4.3,8.4);g.quadraticCurveTo(0,9.6,-4.3,8.4);g.bezierCurveTo(-2.7,6,-3.2,3.1,-1.6,2);g.closePath()
 g.fillStyle=m;g.fill();g.strokeStyle='rgba(40,22,10,.75)';g.lineWidth=.45;g.stroke()
 g.strokeStyle='rgba(70,40,16,.8)';g.lineWidth=.4;g.beginPath();g.moveTo(-3,6.3);g.quadraticCurveTo(0,7,3,6.3);g.stroke()
 if(lit>.01){g.globalCompositeOperation='lighter';g.globalAlpha*=lit;g.fillStyle='rgba(255,214,130,.5)';g.fill();g.beginPath();g.ellipse(0,5,7,7.5,0,0,Math.PI*2);const r=g.createRadialGradient(0,5,0,0,5,8);r.addColorStop(0,'rgba(255,220,140,.75)');r.addColorStop(1,'rgba(255,180,80,0)');g.fillStyle=r;g.fill()}
 g.restore()
}
/** What hangs and lies about in a story. bells: {x,y,h,lit,size,swing,k};
 * chains: {a:[x,y,h],b:[x,y,h],sag,k,hot}. h is the height above the ground. */
export function storyThings(g,vis,f,t){
 const s=vis.scale
 for(const c of f.chains||[]){
  if(c.k<=0)continue
  const [x0,y0]=vis.screen({x:c.a[0],y:c.a[1]},c.a[2]),[x1,y1]=vis.screen({x:c.b[0],y:c.b[1]},c.b[2]),d=Math.hypot(x1-x0,y1-y0),n=Math.max(4,Math.round(d/(3.4*s)))
  const at=i=>{const k=i/n;return [x0+(x1-x0)*k,y0+(y1-y0)*k+Math.sin(k*Math.PI)*(c.sag||8)*s+Math.sin(t*2.1+k*7)*.5*s]}
  g.save();g.globalAlpha=c.k;g.lineCap='round'
  for(let i=0;i<n;i++){
   const [ax,ay]=at(i),[bx,by]=at(i+1),a=Math.atan2(by-ay,bx-ax),r=Math.hypot(bx-ax,by-ay)
   g.save();g.translate((ax+bx)/2,(ay+by)/2);g.rotate(a)
   g.lineWidth=(i%2?1.5:.95)*s;g.strokeStyle='rgba(18,14,20,.85)';g.beginPath();g.ellipse(0,.4*s,r*.62,(i%2?.4:1.35)*s,0,0,Math.PI*2);g.stroke()
   g.lineWidth=(i%2?.9:.55)*s;g.strokeStyle=c.hot?'#ffb45e':i%2?'#8f8573':'#c0ad86';g.beginPath();g.ellipse(0,0,r*.62,(i%2?.4:1.35)*s,0,0,Math.PI*2);g.stroke();g.restore()
  }
  g.restore()
 }
 for(const b of f.bells||[]){
  const [x,y]=vis.screen(b,b.h||0);if(x<-60||y<-60||x>vis.W+60||y>vis.H+60)continue
  g.save();g.translate(x,y);g.globalAlpha=b.k??1;g.scale(s*(b.size||1),s*(b.size||1));if(!b.h)g.translate(0,-9);bell(g,b.lit||0,(b.swing||0)*Math.sin(t*5.2+b.x));g.restore()
 }
}
