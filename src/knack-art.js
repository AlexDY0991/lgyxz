/** 绝活, the picture: what each hero carries while it fills (worn), and the
 * blow it ends in (knackArt). Map units round the event, like ultimates.js;
 * `floor` passes lie under the actors. Bodies here are painted solid with a dark
 * edge, light goes on top, so they read as drawn things and not as glare. */
import {S} from './core.js'
import {tau,PI,sin,cos,px,out,wrap,glowAt as light,shade as col,line,arc,star,poly,dot} from './ink.js'
import {BEAT} from './knacks.js'
export const knackLife={full:.7,beat:.45,note:.6,freeze:.5,H01K:1.05,H01G:.62,H07K:.36,H07F:1,H08K:.62,H08S:.42,H09K:.85,H10K:1.5,H11K:1.15,H12K:.95,H13K:.8}
const solid=(g,fn)=>{g.save();g.globalCompositeOperation='source-over';fn();g.restore()}
const at=(g,x,y,a,k,fn)=>{g.save();g.translate(x,y);if(a)g.rotate(a);if(k!==1)g.scale(k,k);fn();g.restore()}
const NOTES=['#ff9fc8','#8fd8ff','#a6f3c4']

/** A moth seen from above and behind, wings beating. */
export function moth(g,x,y,s,P,beat,tilt=0,a=1){
 const w=.35+.65*Math.abs(beat)
 at(g,x,y,tilt,s,()=>{
  light(g,P[1],0,0,7,.4*a)
  solid(g,()=>{
   for(const d of [-1,1]){
    g.save();g.scale(d*w,1)
    for(const [c,k] of [['#173a45',1.16],[P[1],1]]){
     g.fillStyle=col(c,.95*a);g.beginPath()
     g.moveTo(.2,-.6);g.bezierCurveTo(2.2*k,-5.4*k,6.2*k,-4.6*k,5.2*k,-1);g.quadraticCurveTo(3.4,.4,.2,.3)
     g.bezierCurveTo(3.2*k,.4,4*k,3.8*k,2.2*k,4.6*k);g.quadraticCurveTo(.8,3,.2,.6);g.fill()
    }
    dot(g,3.6,-2.6,.8,col(P[2],a));dot(g,2,2.6,.5,col(P[2],.9*a));g.restore()
   }
   poly(g,[-.35,-1.6,.35,-1.6,.25,1.8,-.25,1.8],col('#10262d',a))
  })
 })
}
/** One camellia petal, two tones. */
function petal(g,x,y,s,a,flip=1,c='#ff6f86',o=1){
 at(g,x,y,a,s,()=>{
  g.scale(1,flip)
  g.fillStyle=col('#6d1630',o);g.beginPath();g.ellipse(0,0,2.7,1.75,0,0,tau);g.fill()
  g.fillStyle=col(c,o);g.beginPath();g.ellipse(0,-.1,2.35,1.4,0,0,tau);g.fill()
  g.fillStyle=col('#ffd3d6',.85*o);g.beginPath();g.ellipse(.6,-.45,1.1,.5,.2,0,tau);g.fill()
 })
}
export function glyph(g,x,y,s,c,tilt=0,o=1){
 at(g,x,y,tilt,s,()=>{
  light(g,c,0,-1,4.4,.5*o)
  solid(g,()=>{
   for(const [k,d] of [['#2b1430',.55],[c,0]]){
    g.fillStyle=col(k,o);g.beginPath();g.ellipse(0,0,1.3+d,.95+d,-.45,0,tau);g.fill()
    line(g,[1.05,-.2,1.05,-5.2],col(k,o),.55+d);poly(g,[.8-d*.5,-5.4-d,1.3,-5.4-d,3.5+d,-3.3,3+d,-1.9,2.4,-3.2,1.3,-3.8],col(k,o))
   }
  })
 })
}
/** Ice: a facetted spike from the ground, leaning out. */
function spike(g,x,y,h,w,lean,P,o=1){
 poly(g,[x-w-.6,y+.5,x+lean,y-h-1.2,x+w+.6,y+.5],col('#0f3a66',.75*o))
 poly(g,[x-w,y,x+lean-w*.1,y-h,x+w*.15,y+.6],col(P[2],.96*o))
 poly(g,[x+w*.15,y+.6,x+lean-w*.1,y-h,x+w,y],col(P[1],.92*o))
 line(g,[x+w*.15,y+.4,x+lean-w*.1,y-h],col('#ffffff',.9*o),.35)
}
/** The head of the dragon, facing right, about 26 units long. */
function dragonHead(g,t){
 const gold='#ffb233',dark='#7a1f0a',pale='#ffe7a0'
 for(const [i,s] of [[0,-1],[1,.35]]){
  // Whiskers and mane stream back along the neck.
  for(let j=0;j<4;j++){const y=-4+j*2.6,w=sin(t*16+j*1.7+i)*2;poly(g,[-2,y,-9-j%2*3,y-2+w*s,-19-j*2,y-3+w*1.6,-8,y+2.2],col(i?'#ff7a1e':'#c8330c',.95))}
 }
 const shape=(k,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(-6-k,-3);g.bezierCurveTo(-4,-8-k,3,-7.4-k,6,-5-k);g.lineTo(13.5+k,-3.9-k);g.quadraticCurveTo(17+k,-2.6,15+k,.2+k*.5);g.lineTo(6.5,1.1);g.lineTo(13+k*.6,4+k*.4);g.quadraticCurveTo(12,6.6+k,7,6+k);g.lineTo(-1,6+k);g.quadraticCurveTo(-7-k,4.4,-6-k,-3);g.fill()}
 shape(1.1,dark);shape(0,gold)
 poly(g,[-4,-1,4,-2.2,13.4,-1.6,6,.4,-3,3],col('#ff7d1a',.9));poly(g,[1,3.4,10,4.4,7,5.6,-1,5.4],pale)
 for(const k of [[1.2,dark],[0,pale]]){g.fillStyle=k[1];for(const [x,y] of [[0,-5.2],[-3.4,-3.6]]){g.beginPath();g.moveTo(x+1.6+k[0],y+k[0]*.6);g.quadraticCurveTo(x-6,y-5-k[0],x-15-k[0],y-4.4);g.quadraticCurveTo(x-7,y-1.6,x-2.4,y+1.6+k[0]*.4);g.fill()}}
 for(const x of [8.4,11,13.4])poly(g,[x-.8,-.6,x+.8,-.6,x,1.9],'#fffdf0')
 poly(g,[9,2.7,10.5,3.2,9.4,.9],'#fffdf0')
 poly(g,[3.4,-4.6,7.8,-3.6,4,-2.6],'#3b0c06');poly(g,[4.4,-4,6.9,-3.5,4.7,-3],'#fffbd0');light(g,'#ffef9a',5.4,-3.6,4,.9)
}
/** 龙啸: it goes the whole length of the line and through everything on it. */
function dragonRun(g,e,t,k,P,x,y,floor,low){
 const L=Math.hypot(x,y)||1,a=Math.atan2(y,x),flip=cos(a)<0?-1:1,q=out(px((t-.02)/.62))*1.16,fadeOut=px((1.05-t)/.34)
 g.save();if(!floor)g.translate(0,-15);g.rotate(a);g.scale(1,flip)
 if(floor){
  // The ground glows where it has passed.
  const X=Math.min(1,q)*L;g.globalAlpha*=fadeOut
  g.scale(1,S);light(g,P[0],X*.5,0,X*.56,.6,19)
  line(g,[0,0,X,0],col(P[0],.5),9);line(g,[4,0,X,0],col(P[1],.75),3.4);line(g,[8,0,X,0],col('#fff6d0',.8),1)
  for(let i=0;i<(low?5:10);i++){const u=(i+.5)/10*L;if(u<X)for(const s of [-1,1])line(g,[u,0,u-9,s*(8+i%3*4)],col(P[1],.5),.8)}
  g.restore();return
 }
 const N=low?16:28,body=.74,pts=[]
 for(let i=0;i<=N;i++){
  const f=q-i/N*body;if(f<0)break
  const u=i/N;pts.push([Math.min(f,1.16)*L,sin(f*11-t*9)*8*px(u*4+.15)*(1-u*.3),(i<2?5:6.8)*Math.pow(1-u,.55)])
 }
 g.globalAlpha*=fadeOut
 for(let i=2;i<pts.length;i+=3)light(g,P[0],pts[i][0],pts[i][1],20,.4)
 solid(g,()=>{
  if(pts.length>2){
   const edge=(k,s)=>pts.map(([X,Y,w])=>[X,Y+s*(w+k)]),flat=(k,lo=-1,hi=1)=>edge(k,lo).concat(edge(k,hi).reverse()).flat()
   poly(g,flat(1.3),'#7a1f0a')
   // Spines along the back, then the body, the belly, the scales.
   for(let i=1;i<pts.length-1;i+=1){const [X,Y,w]=pts[i];poly(g,[X+3.4,Y-w+.6,X-5.5,Y-w-5.2*(1-i/N),X-2.6,Y-w+.6],i%2?'#ff5a14':'#ffd45a')}
   poly(g,flat(0),'#ffa52a')
   poly(g,pts.map(([X,Y,w])=>[X,Y+w*.25]).concat(pts.map(([X,Y,w])=>[X,Y+w]).reverse()).flat(),'#ffe9ad')
   if(!low)for(let i=2;i<pts.length;i++){const [X,Y,w]=pts[i];if(w>1.6){g.save();g.translate(X,Y-w*.35);g.scale(1,.9);arc(g,w*.5,'#c8480f',.8,-1.2,1.2);g.restore()}}
  }
  if(pts.length){const [X,Y]=pts[0],[X2,Y2]=pts[Math.min(2,pts.length-1)];at(g,X+3,Y,Math.atan2(Y-Y2,X-X2||1)*.6,1.28,()=>dragonHead(g,t))}
 })
 if(pts.length){const [X,Y]=pts[0];light(g,'#ffe08a',X+14,Y,24,.6)}
 // Sparks shed from the tail.
 for(let i=0;i<(low?8:22);i++){const u=wrap(i*.618+t*.7,1),X=(q-body*.4-u*.5)*L;if(X>0&&X<L*1.05)star(g,X,sin(i*7)*13,1.1+i%3*.7,col(i%2?P[1]:P[2],1-u),t*4+i)}
 g.restore()
}
/** 龙反: the shield rings, two claws open outward. */
function counter(g,e,t,k,P,R,floor,low){
 const q=out(px(t/.26)),f=1-k,a=PI/2-(e.a||0)
 if(floor){g.save();g.scale(1,S);light(g,P[0],0,0,R*1.1,.6*f);arc(g,R*q,col(P[2],f),3.2*f+.4);arc(g,R*q*.8,col(P[1],.7*f),1.4);g.restore();return}
 g.save();g.translate(0,-14);light(g,P[1],0,0,30*q+8,f)
 solid(g,()=>{
  for(const s of [-1,1])for(let j=0;j<3;j++){
   const b=a+s*(.35+j*.34),r0=8,r1=R*(.95-j*.1)*q,m=(r0+r1)/2,c=b+s*.34*(1-q*.4)
   for(const [w,cc] of [[3.4,'#7a1f0a'],[2.2,j%2?'#ffc24a':'#ff8f24'],[.9,'#fff3c4']]){const d=w*f
    poly(g,[cos(b)*r0,sin(b)*r0*S,cos(c)*m-sin(c)*d,(sin(c)*m+cos(c)*d)*S,cos(b)*r1,sin(b)*r1*S,cos(c)*m+sin(c)*d,(sin(c)*m-cos(c)*d)*S],col(cc,f))}
  }
 })
 for(let i=0;i<(low?8:16);i++){const b=i/16*tau+.2,d=R*(.4+.75*q);star(g,cos(b)*d,sin(b)*d*S,1.6*f+.4,col(P[2],f),t*6+i)}
 g.restore()
}
/** One broad petal of the flower on the ground, root at 0, tip along +x. */
function broad(g,L,W,c0,c1,o){
 const h=g.createLinearGradient(0,0,L,0);h.addColorStop(0,col(c0,o));h.addColorStop(.55,col(c1,o));h.addColorStop(1,col('#ffd9dc',o))
 g.beginPath();g.moveTo(0,0);g.bezierCurveTo(L*.12,-W*1.05,L*.72,-W*1.25,L,-W*.34);g.quadraticCurveTo(L*.9,0,L,W*.34);g.bezierCurveTo(L*.72,W*1.25,L*.12,W*1.05,0,0)
 g.fillStyle=h;g.fill();g.strokeStyle=col('#4d0b22',.55*o);g.lineWidth=.9;g.stroke()
 for(const s of [-.4,0,.4])line(g,[L*.2,W*s*.4,L*.82,W*s*1.1],col('#7d1733',.4*o),.45)
}
/** 落英: a camellia opens on the ground and its petals go up. */
function bloomArt(g,e,t,k,P,R,floor,low){
 const f=px((1-k)/.6)
 if(floor){
  g.save();g.scale(1,S);light(g,P[0],0,0,R*1.2,.55*f)
  solid(g,()=>{for(const [n,r1,w,c0,c1,d,late] of [[6,1,.34,'#7a1230','#c22b4a',0,.1],[6,.74,.27,'#9c1a3c','#e8506a',.52,.05],[5,.48,.19,'#c22b4a','#ff8b99',.2,0]]){
   const o=out(px((t-late)/.32));if(o>.02)for(let i=0;i<n;i++)at(g,0,0,i/n*tau+d+t*.3,1,()=>broad(g,R*r1*o,R*w*o,c0,c1,.8*f))
  }
  for(let i=0;i<11;i++)dot(g,cos(i*2.4)*i*.55,sin(i*2.4)*i*.55,1.25,col(i%2?'#ffd34d':'#fff1b0',f))})
  arc(g,R*out(px(t/.26)),col('#ffe3e6',px(1-t/.42)),2.2);g.restore();return
 }
 light(g,P[1],0,-10,30,.7*px(1-t/.3))
 solid(g,()=>{for(let i=0;i<(low?18:46);i++){
  const u=px((t-i%6*.025)/(.7+i%4*.12));if(u<=0||u>=1)continue
  // Whirled up in two arms, then let go.
  const a=i%2*PI+i*.21+u*4.6,d=R*(.18+.95*((i*.618)%1))*out(u),z=(12+34*((i*.37)%1))*sin(u*PI*.85)+4
  petal(g,cos(a)*d,sin(a)*d*S-z,1.5+i%4*.35,a+u*7,.3+.7*Math.abs(sin(u*8+i)),i%3?'#ff6f86':'#ffa3ad',px((1-u)*3))
 }})
}
const jag=v=>{v=wrap(v,1);return v<.62?v/.62:(1-v)/.38}
const FLAME=[['#8f1a08',1],['#f2500f',.8],['#ffa126',.54],['#ffe894',.26]],WAVE=[['#2b3f96',1],['#5f9bea',.84],['#ff9fc8',.6],['#ffe9f4',.26]]
/** A wall along half a ring, of flame or of sea; `front` is the nearer half. */
function wall(g,R,H,t,front,o,low,coat=FLAME){
 const calm=coat===WAVE
 const a0=front?0:PI,n=low?32:56
 for(const [c,k] of coat){
  const base=[],top=[]
  for(let i=0;i<=n;i++){
   const a=a0+i/n*PI,h=H*k*(calm?.55+.45*sin(a*7+t*6)*cos(a*3-t*2):.22+.78*jag(a*2.6+t*1.7)*(.66+.34*sin(a*7-t*9)))*(calm?1:.75+.25*jag(a*5.3-t*3)),X=cos(a)*R,Y=sin(a)*R*S
   base.push(X,Y+1.5);top.unshift(X+sin(a*9+t*12)*1.4,Y-h)
  }
  const flip=[];for(let i=0;i<top.length;i+=2)flip.push(top[i],top[i+1])
  poly(g,base.concat(flip),col(c,o))
 }
}
/** 爆燃: it goes up in one ball, and the ring runs outward. */
function blaze(g,e,t,k,P,R,floor,low){
 const o=out(px(t/.3)),f=px((1-k)/.5),ball=px((t-.02)/.52)
 if(floor){
  g.save();g.scale(1,S);light(g,P[0],0,0,R*1.4*o,.85*f)
  solid(g,()=>{const h=g.createRadialGradient(0,0,0,0,0,R*o+.1);h.addColorStop(0,col('#120605',.8*f));h.addColorStop(.75,col('#2a0d07',.5*f));h.addColorStop(1,col('#2a0d07',0));dot(g,0,0,R*o,h)
   for(let i=0;i<11;i++){const a=i/11*tau+.3,r=R*(.62+.36*((i*.618)%1))*o,b=a+.12*(i%2?1:-1);line(g,[cos(a)*5,sin(a)*5,cos(b)*r*.5,sin(b)*r*.5,cos(a)*r,sin(a)*r],col('#ff5a14',.95*f),1.8*f+.3);line(g,[cos(a)*5,sin(a)*5,cos(b)*r*.5,sin(b)*r*.5],col('#ffe28a',.95*f),.7)}})
  g.restore()
  solid(g,()=>wall(g,R*.94*o,29*f*(1-.4*k)+1,t,false,Math.min(1,f*1.4),low));return
 }
 // Four coats of the same cloud: dark edge, orange, yellow, white heart.
 if(ball<1)solid(g,()=>{for(const [c,m,late] of [['#5c1206',1.12,0],['#ee4a0c',1,.06],['#ffa62b',.76,.14],['#fff0ac',.46,.24]]){
  const u=px((ball-late*.55)/(1-late*.55));for(let i=0;i<(low?8:13);i++){
   const a=i*2.4+.5,d=(3+R*.4*((i*.618)%1))*out(ball),z=12+30*ball*((i*.37)%1+.2),r=(11+7*((i*.77)%1))*m*Math.min(1,u*5)*(1-ball*ball*.85)
   if(r>.3)dot(g,cos(a)*d,sin(a)*d*S-z,r,col(c,px((1-ball)*4)))
  }
 }})
 solid(g,()=>wall(g,R*.94*o,27*f*(1-.4*k)+1,t+3,true,Math.min(1,f*1.4),low))
 light(g,P[1],0,-16,48,.85*px(1-t/.32))
 for(let i=0;i<(low?10:30);i++){const u=px((t-(i%6)*.02)/(.5+(i%5)*.09));if(u<=0||u>=1)continue;const a=i*2.4,d=R*1.3*((i*.618)%1)*out(u);dot(g,cos(a)*d,sin(a)*d*S-u*(30+i%7*6),1.5*(1-u)+.3,i%3?'#ff9a3c':'#fff0b8')}
}
/** 破晓: the first line of light over a hill. */
function daybreak(g,e,t,k,P,x,y,floor,low){
 const L=Math.hypot(x,y)||1,a=Math.atan2(y,x),q=out(px(t/.12)),f=px((1-k)/.7),w=px(t/.06)*(1-.75*px((t-.1)/.6))
 g.save();if(!floor)g.translate(0,-13);g.rotate(a)
 if(floor){
  g.scale(1,S);light(g,P[0],L*.5*q,0,L*.56*q,.75*f,26)
  line(g,[0,0,L*q,0],col(P[1],.55*f),13*w+1);line(g,[0,0,L*q,0],col('#ffffff',.6*f),3*w+.3)
  for(let i=1;i<12;i++){const X=i/12*L;if(X<L*q)line(g,[X,-(5+i%3*6)*f,X+7,0,X,(5+i%3*6)*f],col(P[1],.5*f),.9)}
  g.restore();return
 }
 poly(g,[0,-1,L*.1*q,-8*w,L*.86*q,-6*w,L*q,0,L*.86*q,6*w,L*.1*q,8*w,0,1],col(P[0],.8))
 poly(g,[0,0,L*.12*q,-4.6*w,L*.9*q,-3.2*w,L*q,0,L*.9*q,3.2*w,L*.12*q,4.6*w],col(P[1],.95))
 poly(g,[0,0,L*.16*q,-2*w,L*.92*q,-1.3*w,L*q,0,L*.92*q,1.3*w,L*.16*q,2*w],'#ffffff')
 for(let i=0;i<(low?6:14);i++){const X=wrap(i*.618+t*1.8,1)*L*q;star(g,X,sin(i*5)*9*f,(1.2+i%3)*f,col(P[2],f),i+t*5)}
 // The sun itself, half up, with its rays, where the bow is.
 g.rotate(-a);light(g,P[1],0,0,30,f)
 for(let i=0;i<9;i++){const b=a+PI+(i-4)*.36,l=(15+(i%2?5:12))*out(px(t/.2));poly(g,[cos(b-.05)*8,sin(b-.05)*8,cos(b)*l*1.35,sin(b)*l*1.35,cos(b+.05)*8,sin(b+.05)*8],col(P[1],.85*f))}
 g.restore()
}
/** Notes chasing somebody down: thrown high, falling on the beat. */
function chaser(g,e,t,k,P,x,y,floor){
 if(floor)return
 const q=px(t/(e.duration||.24)),h=26*sin(q*PI)*(1+.3*(e.i||0)),X=x*q,Y=y*q-13-h,c=[P[1],'#ffd98a','#ffffff'][(e.i||0)%3]
 if(q<1){
  for(let j=5;j>0;j--){const u=Math.max(0,q-j*.055);light(g,P[0],x*u,y*u-13-26*sin(u*PI)*(1+.3*(e.i||0)),6-j*.7,.5*(1-j/6))}
  glyph(g,X,Y,1.7,c,.3*sin(t*22+(e.i||0)));return
 }
 const u=px((t-(e.duration||.24))/.12);g.save();g.translate(x,y-12);arc(g,5+15*u,col(P[1],1-u),1.6);star(g,0,0,9*(1-u)+1,col('#ffffff',1-u),t*8);g.restore()
}
/** 满拍 and the songs: five lines of a staff, bent into rings. */
function staff(g,e,t,k,P,R,floor,low,c,kind){
 const f=px((1-k)/.6)
 if(floor){
  g.save();g.scale(1,S);light(g,c,0,0,R*1.05,.42*f)
  for(let i=0;i<5;i++){const r=R*out(px((t-i*.045)/.5))*(1-.07*i);if(r>2)arc(g,r,col(i===2?'#ffffff':c,.85*f),i===2?1.6:1.1)}
  g.restore();if(kind===0)solid(g,()=>wall(g,R*.95*out(px(t/.7)),17*sin(px(t/1.15)*PI)+.1,t+2,false,f,low,WAVE));return
 }
 const n=low?6:11,r=R*.9*out(px(t/.5))
 for(let i=0;i<n;i++){const a=i/n*tau+t*1.3,b=5*Math.abs(sin(t*5+i));glyph(g,cos(a)*r,sin(a)*r*S-7-b,1.25+(i%3)*.25,i%3?c:'#fff3d8',.25*sin(t*7+i),f)}
 if(kind===0)solid(g,()=>wall(g,R*.95*out(px(t/.7)),17*sin(px(t/1.15)*PI)+.1,t,true,f,low,WAVE))
 else for(let i=0;i<(low?8:20);i++){
  const u=wrap(i*.618+t*.7,1),a=i*2.4,d=R*.85*((i*.37)%1),X=cos(a)*d,Y=sin(a)*d*S-u*30,o=f*px((1-u)*3)
  if(kind===1){g.save();g.translate(X,Y);const z=2.4+i%4;arc(g,z,col('#bfeaff',o),.7);arc(g,z*.6,col('#ffffff',.9*o),.7,-2.4,-1.3);g.restore()}
  else solid(g,()=>petal(g,X,Y,1+i%3*.3,a+t*3,.8,i%2?'#a6f3c4':'#ffd0e2',o))
 }
}
function shards(g,e,t,k,P,R,floor,low,small){
 const o=out(px(t/.13)),f=px((1-k)/.55)
 if(floor){
  g.save();g.scale(1,S);light(g,P[0],0,0,R*1.1,.6*f)
  for(let i=0;i<6;i++){const a=i/6*tau+.2,r=R*o;line(g,[0,0,cos(a)*r,sin(a)*r],col(P[2],.8*f),1.1);for(const s of [-1,1])line(g,[cos(a)*r*.55,sin(a)*r*.55,cos(a+s*.3)*r*.8,sin(a+s*.3)*r*.8],col(P[1],.75*f),.8)}
  arc(g,R*o,col(P[1],.8*f),1.2);g.restore();return
 }
 solid(g,()=>{
  if(!small){
   const list=[[0,1,0,1.5]];for(let i=0;i<(low?6:12);i++){const a=i/(low?6:12)*tau+.35,d=R*(i%2?.62:.36);list.push([cos(a)*d,sin(a)*d*S,a,i%2?.72:1.1])}
   for(const [X,Y,a,z] of list.sort((p,q)=>p[1]-q[1]))spike(g,X,Y,(21+9*((a*3)%1))*z*o*px((k<.6?1:(1-k)/.4)),4.6*z,a?cos(a)*10*o*z:1,P,f)
  }
  for(let i=0;i<(low?6:small?9:18);i++){
   const a=i*2.4+.6,u=px(t/(.3+(i%4)*.06));if(u>=1)continue
   const d=R*(.35+.8*((i*.618)%1))*out(u),X=cos(a)*d,Y=sin(a)*d*S-9-16*u*(1-u)*2,z=(small?1.6:2.4)*(1-u*.6)
   at(g,X,Y,a+u*8,1,()=>{poly(g,[-z*1.4,0,0,-z*.8,z*1.6,0,0,z*.8],col('#0f3a66',.8));poly(g,[-z,0,0,-z*.5,z*1.2,0,0,z*.5],i%3?P[2]:P[1])})
  }
 })
 if(!small)light(g,P[2],0,-9,24,.8*px(1-t/.2))
}
/** One moth on its way: a loose curve out, then straight for the light. */
function diver(g,e,t,k,P,x,y,floor){
 if(floor)return
 const i=e.i||0,q=px(t/(e.duration||.4)),side=(i%2?1:-1)*(16+i*3)
 const pos=u=>{const b=sin(u*PI)*side*(1-u*.4),L=Math.hypot(x,y)||1;return [x*u*u*(3-2*u)-y/L*b,y*u*u*(3-2*u)+x/L*b*S-14-10*sin(u*PI)]}
 if(q<1){
  for(let j=1;j<7;j++){const [X,Y]=pos(Math.max(0,q-j*.05));light(g,j%2?P[0]:P[1],X,Y,5-j*.5,.55*(1-j/7))}
  const [X,Y]=pos(q),[X2,Y2]=pos(Math.min(1,q+.03));moth(g,X,Y,1.15,P,sin(t*34+i),Math.atan2(Y2-Y,X2-X)+PI/2);return
 }
 const u=px((t-(e.duration||.4))/.22);g.save();g.translate(x,y-12);light(g,P[1],0,0,18*(1-u),.9);arc(g,3+14*u,col(P[2],1-u),1.4)
 for(let j=0;j<6;j++){const a=j/6*tau+i;dot(g,cos(a)*15*u,sin(a)*11*u-4*u,.9*(1-u)+.2,P[1])}g.restore()
}
export function knackArt(g,e,P,t,k,x,y,floor,low){
 const R=e.r||40
 switch(e.key){
 case 'H01K':return dragonRun(g,e,t,k,P,x,y,floor,low)
 case 'H01G':return counter(g,e,t,k,P,R,floor,low)
 case 'H07K':return chaser(g,e,t,k,P,x,y,floor)
 case 'H07F':return staff(g,e,t,k,P,R,floor,low,P[1],3)
 case 'H08K':return shards(g,e,t,k,P,R,floor,low,false)
 case 'H08S':return shards(g,e,t,k,P,R,floor,low,true)
 case 'H09K':return daybreak(g,e,t,k,P,x,y,floor,low)
 case 'H10K':return staff(g,e,t,k,P,R,floor,low,NOTES[e.song||0],e.song||0)
 case 'H11K':return bloomArt(g,e,t,k,P,R,floor,low)
 case 'H12K':return blaze(g,e,t,k,P,R,floor,low)
 case 'H13K':return diver(g,e,t,k,P,x,y,floor)
 case 'beat':if(floor){g.save();g.scale(1,S);arc(g,10+22*out(k),col('#ffffff',1-k),2.4*(1-k)+.3);arc(g,10+15*out(k),col(P[1],1-k),1.6);g.restore()}return
 case 'note':if(!floor)glyph(g,0,-34-9*out(k),2.2*(1+.5*(1-px(k*3))),NOTES[e.i||0],0,1-k*k);return
 case 'freeze':if(!floor)solid(g,()=>{for(let i=0;i<5;i++){const a=i/5*tau+.5;spike(g,cos(a)*8,sin(a)*8*S+1,16*out(px(t/.16)),2.4,-cos(a)*4,P,1-k*k)}});else{g.save();g.scale(1,S);arc(g,12+8*k,col(P[2],1-k),1.5);g.restore()}return
 case 'full':
  if(floor){g.save();g.scale(1,S);light(g,P[1],0,0,30*(1-k)+6,.8*(1-k));arc(g,30*(1-out(k))+7,col(P[2],1-k),2);g.restore();return}
  for(let i=0;i<(low?5:10);i++){const a=i/10*tau,u=px(k*1.3-i%3*.08);if(u>0&&u<1)star(g,cos(a)*11*(1-u*.4),sin(a)*11*S-u*36,1.5+i%2,col(P[2],1-u),t*5+i)}
 }
}

/** What a hero carries while it fills. `mine`: the player's own. Whatever goes
 * round is drawn under the actor while it is behind, over it while in front. */
export function worn(g,u,P,t,now,floor,low,mine){
 const n=u.knack||0,h=u.kind,on=n>0
 switch(h){
 case 7:{
  if(!floor||!mine||u.speed===undefined)return
  // The ring closes on the beat; four beads count the ones caught.
  const f=wrap(now/BEAT,1),near=f>.72||f<.24,c=near?'#fff0c8':P[1]
  g.save();g.scale(1,S)
  arc(g,11,col(c,near?.95:.5),near?1.8:.9);arc(g,11+20*(1-f),col(c,.18+.62*f),.7+1.5*f)
  for(let i=0;i<4;i++){const a=-PI/2+(i-1.5)*.42+PI;dot(g,cos(a)*16,-sin(a)*16,i<n?1.9:1.1,i<n?'#ffe08a':col('#ffffff',.35))}
  g.restore();return
 }
 case 1:for(let i=0;i<n;i++){
  const a=t*(n>2?4.4:2.6)+i/3*tau;if(sin(a)<0!==floor)continue
  const p=b=>[cos(b)*14,sin(b)*14*S-13+sin(b*2+i)*3]
  for(let j=7;j>0;j--){const [X,Y]=p(a-j*.13);light(g,j%2?P[0]:P[1],X,Y,4.6-j*.45,.6*(1-j/8))}
  const [X,Y]=p(a);solid(g,()=>{dot(g,X,Y,2.5,'#7a1f0a');dot(g,X,Y,1.9,'#ffb233');dot(g,X-.4,Y-.5,.8,'#fffbe0')})
 }return
 case 9:if(on&&floor)for(let i=0;i<5;i++){
  // Rays behind her head, one more with every shot from afar.
  const a=-PI/2+(i-2)*.5,lit=i<n,r0=7.4,r1=lit?n>4?15+sin(t*8+i)*1.4:12.6:9.4,X=cos(a),Y=sin(a)
  poly(g,[X*r0-Y*1,Y*r0+X*1-27,X*r1,Y*r1-27,X*r0+Y*1,Y*r0-X*1-27],col(lit?'#ffe39a':'#ffffff',lit?.95:.22))
  if(lit)light(g,P[1],X*11,Y*11-27,5,.5)
 }return
 case 10:for(let i=0;i<3;i++)if(u.notes>>i&1){const a=t*1.4+i/3*tau;if(sin(a)<0!==floor)continue;glyph(g,cos(a)*12,sin(a)*12*S-24+sin(t*3+i)*1.6,1.25,NOTES[i],.2*sin(t*4+i))}return
 case 11:if(on)solid(g,()=>{for(let i=0;i<n;i++){const a=t*(n>4?3.4:1.7)+i/5*tau;if(sin(a)<0!==floor)continue;petal(g,cos(a)*13,sin(a)*13*S-12+sin(t*2+i*2)*2,1.15,a+PI/2+t,.5+.5*Math.abs(sin(t*2.4+i)),i%2?'#ff6f86':'#ffa3ad')}});return
 case 12:{
  const q=n/100;if(q<.12)return
  if(floor){g.save();g.scale(1,S);light(g,P[0],0,0,12+10*q,.5*q);g.restore();if(n>=100)solid(g,()=>wall(g,11,11,t+2,false,.85,true));return}
  if(n>=100)solid(g,()=>wall(g,11,11,t,true,.85,true))
  for(let i=0;i<Math.round((low?5:11)*q);i++){const v=wrap(i*.618+t*(.6+i%3*.15),1);dot(g,sin(i*7)*10,2-v*32,1.1*(1-v)+.25,i%3?'#ff9a3c':'#ffe9a8')}
  return
 }
 case 13:for(let i=0;i<n;i++){const a=t*(.9+i%2*.35)*(i%2?1:-1)+i/6*tau;if(sin(a)<0!==floor)continue;const r=12+i%3*3.5;moth(g,cos(a)*r,sin(a)*r*S-17-i%3*4+sin(t*3+i)*2,.62,P,sin(t*17+i*1.9),cos(a+PI/2)*.5,mine?1:.8)}return
 }
}
/** Frost on a foe: spikes round its feet, one for each layer. */
export function rimed(g,u,P,t){
 const [n,need,solidly]=u.rime,R=(u.radius||8)+2,m=need>3?8:3
 solid(g,()=>{
  for(let i=0;i<n;i++){const a=i/m*tau+.7+(u.id||0);spike(g,cos(a)*R,sin(a)*R*S+1,(solidly?17:m>3?6+n*.7:7+n*1.6)*(1-.12*(i%2)),solidly?3:1.9,cos(a)*2.4,P,solidly?.95:.85)}
 })
 if(solidly)light(g,P[1],0,-10,20,.35+.1*sin(t*9))
}
