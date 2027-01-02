/** 敲成了，还是碎了: the light on a piece that took a stone, and the shards of
 * one that did not. Drawn over the page, in its own units. */
import {glowAt,px,out,tau,star,shade} from '../ink.js'
import {seedRng} from '../core.js'
import {clamp} from '../core.js'
import {either} from '../tongue.js'
import {labelFace} from './type.js'
import {trim,vert,ivory} from './base.js'
import {LAND} from './anvil.js'
import {EDGE} from '../radiance.js'

const hue={bless:['#ffd27a','#fff3c8','#ff9d3c'],soul:['#b48cff','#efe6ff','#7a4dff']}
/** The last three steps look like more each time; the ninth is the gold flame. */
const step={7:EDGE[1],8:EDGE[2],9:EDGE[3]}
const ease=t=>t*t*(3-2*t)
const add=(g,f)=>{g.save();g.globalCompositeOperation='lighter';f();g.restore()}
function ring(g,x,y,r,c,w,a){if(a<=0||r<=0)return;g.save();g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();g.restore()}
/** A cut stone: six facets, lit from above. */
export function jewel(g,x,y,r,turn,c,a=1){
 g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(turn)
 const p=[[0,-1.2],[.78,-.42],[.62,.62],[0,1.15],[-.62,.62],[-.78,-.42]].map(([u,w])=>[u*r,w*r]),fill=[c[1],c[0],c[2],c[2],c[0],c[1]]
 for(let i=0;i<6;i++){const q=p[(i+1)%6];g.beginPath();g.moveTo(0,-r*.12);g.lineTo(...p[i]);g.lineTo(...q);g.closePath();g.fillStyle=fill[i];g.fill()}
 g.beginPath();g.moveTo(-r*.36,-r*.5);g.lineTo(r*.1,-r*.82);g.lineTo(r*.02,-r*.34);g.closePath();g.fillStyle='#ffffffd8';g.fill();g.restore()
}
function sound(v,s,late){
 const b=v.app.bells;if(!b)return
 const v1=(...a)=>b.voice(...a)
 if(!late){v1(5200,.05,.03,0,'wind',4200,.001);b.chime(s.stone==='bless'?880:740,.03);return}
 if(s.ok){
  v1(150,.4,.16,0,'sine',52,.004);v1(3100,.2,.05,0,'wind',900,.002)
  ;(s.up>=9?[523,659,784,1047,1319]:s.up>=7?[587,740,880,1175]:[784,1175]).forEach((hz,i)=>b.chime(hz,.045,.03+i*.075))
 }else{
  // Glass, then the light going out.
  for(const [i,hz] of [3900,2950,3400,2300].entries())v1(hz,.13,.04,i*.034,'sine',hz*.93,.001)
  v1(2600,.34,.13,0,'wind',420,.002);v1(210,.9,.09,.06,'sine',84,.02)
 }
}
// Only server receipts reach draw(). A failed +7 remains +6.
function result(v,s,mx,my,n,alpha){
 const g=v.g,w=248,h=78,x=clamp(mx-w/2,10,v.W-w-10)
 const y=my>n*.5+h+20?my-n*.5-h-8:my+n*.5+8
 const c=s.ok?'#ffe7a6':'#ffb1a1'
 const title=s.ok?either('强化成功','Enhanced'):'没有成'
 const level=s.was===s.up?either('保留 +','Kept +')+s.up:'+'+s.was+'   →   +'+s.up
 g.save();g.globalAlpha*=alpha
 trim(g,x,y,w,h,c,vert(g,y,h,s.ok?'#41301e':'#3b1823','#090d15'),7,1.6)
 v.center(title,x+w/2,y+22,22,c,.3,labelFace,600,w-18)
 v.center(level,x+w/2,y+54,28,ivory,.5,labelFace,600,w-18)
 g.restore()
}

export function draw(v,s,age,{x,y,n},from){
 const g=v.g,mx=x+n/2,my=y+n/2,land=LAND[s.stone],soul=s.stone==='soul',c=hue[s.stone],win=s.ok&&s.up>=7?step[s.up]:c,after=age-land
 const rng=seedRng(s.seed+1),big=Math.max(n,86),motion=v.app.settings.motion
 if(!s.rang){s.rang=1;sound(v,s,false)}
 if(!s.rung&&(after>=0||!motion)){s.rung=1;sound(v,s,true);if(v.app.mobile&&v.app.settings.haptic)v.app.buzz?.play(s.ok?s.up>=7?'heavy':'medium':'hurt')}
 if(!motion){
  // Reduced motion: one steady light and the word, nothing flies.
  const a=px((1.6-age)*2)
  add(g,()=>glowAt(g,s.ok?win[0]:'#8a2f2a',mx,my,big,.5*a))
  result(v,s,mx,my,n,a);return
 }
 // The stone goes from its place to the piece.
 const fly=.3
 if(age<fly){
  const k=ease(age/fly),[fx,fy]=from||[mx,my-n*2],lift=-Math.min(150,Math.hypot(mx-fx,my-fy)*.32)
  const at=q=>[fx+(mx-fx)*q,fy+(my-fy)*q+lift*4*q*(1-q)]
  add(g,()=>{for(let i=8;i>0;i--){const q=k-i*.035;if(q>0){const [a,b]=at(q);glowAt(g,c[0],a,b,22*(1-i/10),.4*(1-i/9))}}const [a,b]=at(k);glowAt(g,c[0],a,b,46,.75)})
  jewel(g,...at(k),17,age*13,c);return
 }
 if(after<0){
  // A soul holds its breath over the piece: the light gathers, the piece shakes.
  const k=(age-fly)/(land-fly),shake=soul?Math.sin(age*74)*2.6*k:0
  add(g,()=>{
   glowAt(g,c[0],mx,my,big*(.55+.35*k),.35+.4*k)
   for(let i=0;i<16;i++){const a=i/16*tau+rng()*.3,q=px(k*1.25-rng()*.25),r=big*(1.25-q);glowAt(g,c[1],mx+Math.cos(a)*r,my+Math.sin(a)*r,5+3*q,.9*q)}
  })
  ring(g,mx,my,big*(1.05-.5*k),c[0],2,.7*k)
  jewel(g,mx+shake,my-n*.06,17+4*k,.12*Math.sin(age*40)*k,c);return
 }
 if(s.ok){
  const rank=Math.max(0,s.up-6),p=px(after/.9),fade=px((1.35-after)*1.6),punch=px(1-after/.2)
  add(g,()=>{
   // The pillar, taller and wider the higher the step.
   const w=n*(.34+.12*rank)*(1-p*.5),h=big*(1.5+.65*rank)*out(px(after/.22)),beam=g.createLinearGradient(0,my+n*.4,0,my-h)
   beam.addColorStop(0,shade(win[1],.5*(1-p)));beam.addColorStop(.35,shade(win[0],.34*(1-p)));beam.addColorStop(1,shade(win[0],0))
   g.fillStyle=beam;g.beginPath();g.moveTo(mx-w*.5,my+n*.45);g.lineTo(mx-w*.34,my-h);g.lineTo(mx+w*.34,my-h);g.lineTo(mx+w*.5,my+n*.45);g.closePath();g.fill()
   glowAt(g,win[0],mx,my,big*(1.15+.35*rank),.8*fade*(1-p*.6));glowAt(g,win[1],mx,my,big*(.5+punch*.7),.95*Math.max(punch,.35*(1-p)))
   if(rank){g.save();g.translate(mx,my);g.rotate(after*.35)
    for(let i=0;i<8+rank*4;i++){g.rotate(tau/(8+rank*4));const L=big*(1+.4*rank)*out(p)*(i%2?.72:1),q=g.createLinearGradient(0,0,0,-L);q.addColorStop(0,shade(win[0],.5*(1-p)));q.addColorStop(1,shade(win[0],0));g.fillStyle=q;g.beginPath();g.moveTo(-5,0);g.lineTo(0,-L);g.lineTo(5,0);g.closePath();g.fill()}
    g.restore()}
   for(let i=0;i<20+rank*14;i++){
    const a=rng()*tau,sp=big*(.6+rng()*(1.1+.35*rank)),q=out(px(after/(.55+rng()*.6))),up=rng()*big*.9*q*q,X=mx+Math.cos(a)*sp*q,Y=my+Math.sin(a)*sp*q*.8-up
    glowAt(g,i%3?win[0]:win[1],X,Y,3+rng()*6,(1-q)*1.4)
   }
   star?.(g,mx,my,big*(.5+.9*punch),shade(win[1],.8*punch))
  })
  for(let i=0;i<=Math.min(rank,2);i++){const q=px((after-i*.12)/.6);ring(g,mx,my,big*(.5+(.9+.25*rank)*out(q)),win[i%2],3.4*(1-q)+.6,(1-q)*.9)}
  g.save();g.globalAlpha=fade;g.strokeStyle=win[1];g.lineWidth=3;g.strokeRect(x-1,y-1,n+2,n+2);g.restore()
  result(v,s,mx,my,n,fade);return
 }
 // It broke: the piece jolts dark, the shards fall and go out.
 const fade=px((1.3-after)*1.6),jolt=after<.32?Math.sin(after*88)*(1-after/.32)*5:0
 g.save();g.globalAlpha=.62*fade;v.rect(x+jolt,y,n,n,'#050409');g.restore()
 add(g,()=>glowAt(g,'#d9c8ff',mx,my,big*.9,px(1-after/.12)));glowAt(g,'#1a0f22',mx,my,big*1.1,.5*fade)
 // The crack runs across the piece for a moment.
 g.save();g.globalAlpha=px(1-after/.75);g.strokeStyle='#e7dcff';g.lineWidth=2
 for(let i=0;i<5;i++){let a=i/5*tau+rng()*.7,X=mx,Y=my;g.beginPath();g.moveTo(X,Y);for(let j=0;j<4;j++){a+=(rng()-.5)*1.1;X+=Math.cos(a)*n*.15;Y+=Math.sin(a)*n*.15;g.lineTo(X,Y)}g.stroke()}
 g.restore()
 for(let i=0;i<20;i++){
  const a=-Math.PI/2+(rng()-.5)*4.6,sp=big*(1+rng()*1.7),r=3+rng()*7,X=mx+Math.cos(a)*sp*after,Y=my+Math.sin(a)*sp*after+big*3.1*after*after,spin=(rng()-.5)*16*after,dull=px(after*1.7)
  g.save();g.globalAlpha=px((1.05-after)*2);g.translate(X,Y);g.rotate(spin);g.fillStyle=dull>.55?i%2?'#6b6078':'#4a4356':i%2?c[1]:c[0];g.beginPath();g.moveTo(0,-r);g.lineTo(r*.7,r*.4);g.lineTo(-r*.5,r*.7);g.closePath();g.fill();g.restore()
 }
 result(v,s,mx,my,n,fade)
}
