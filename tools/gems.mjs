/** Paints the six gem icons (public/g52 to g57.webp) by tracing light through
 * cut stones: a convex solid made of planes, refraction, up to nine inner
 * bounces, colour from the way travelled inside, a dark room with a few lamps.
 *   node tools/gems.mjs [sheet.jpg] */
import sharp from 'sharp';import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
const SIZE=170,W=SIZE*2,{sin,cos,PI,max,min,exp,hypot,sqrt,abs}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=hypot(...a);return a.map(v=>v/l)}
const at=(az,up,d)=>[cos(az)*cos(up),sin(az)*cos(up),sin(up),d]
const ring=(n,up,d,turn=0)=>Array.from({length:n},(_,i)=>at((i+turn)*2*PI/n,up*PI/180,d))
// Stretch a solid: planes n·x<=d turn with the inverse scale.
const stretch=(list,x,y,z=1)=>list.map(([a,b,c,d])=>{const n=[a/x,b/y,c/z],l=hypot(...n);return [n[0]/l,n[1]/l,n[2]/l,d/l]})
const brilliant=n=>[[0,0,1,.36],...ring(n,56,.615),...ring(n,68,.52,.5),...ring(n*2,48,.70,.5),...ring(n*2,0,1),...ring(n,-49,.66),...ring(n*2,-47,.695,.25)]
const step=(n,turn=0)=>[[0,0,1,.4],...[[62,.70],[46,.86],[28,.965],[0,1],[-32,.93],[-48,.80],[-62,.68]].flatMap(([u,d])=>ring(n,u,d,turn))]
const cuts={
 ruby:{solid:stretch([...brilliant(8),...ring(4,0,.93,.5)],1.04,.96),tint:[.06,2.5,2.1],glow:'#c8281e',tilt:[-.62,.30,.2]},
 topaz:{solid:stretch(step(6,.5),1,1.02),tint:[.05,.50,3.0],glow:'#c8861e',tilt:[-.66,-.24,.0]},
 amethyst:{solid:stretch([...ring(6,0,.56),...ring(6,38,.74),...ring(6,-38,.74),...ring(6,14,.665,.5),...ring(6,-14,.665,.5)],1,1,1),tint:[.55,1.75,.10],glow:'#8a3fe0',tilt:[-1.25,.16,.36]},
 sapphire:{solid:brilliant(8),tint:[2.1,.95,.06],glow:'#1f5fd8',tilt:[-.70,-.22,.1]},
 emerald:{solid:stretch([...step(4,.5),...ring(4,0,1.17),...ring(4,46,.99),...ring(4,-40,.95)],1.06,.80),tint:[2.2,.14,1.35],glow:'#16924c',tilt:[-.60,.26,-.32]},
 moonstone:{tint:[.32,.22,.10],glow:'#7f9fe0',tilt:[0,0,0]}
}
const turned=([a,b,c],p)=>{let [x,y,z]=p;[y,z]=[y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)];[x,z]=[x*cos(b)+z*sin(b),-x*sin(b)+z*cos(b)];return [x*cos(c)-y*sin(c),x*sin(c)+y*cos(c),z]}
const lamps=[[[-.45,.75,.62],60,7],[[.75,.35,.55],110,5.5],[[.1,.98,-.1],26,2.4],[[-.95,-.05,.3],70,2.6],[[.35,-.72,.55],40,1.5],[[-.2,.25,.95],220,5],[[.6,-.1,-.8],18,1.2],[[-.5,.5,-.75],22,1.4]].map(([v,k,p])=>[norm(v),k,p])
const room=d=>{let s=.09+.24*max(0,d[1])+.10*max(0,d[2]);for(const [v,k,p] of lamps){const c=dot(d,v);if(c>0)s+=p*exp((c-1)*k)}return s}
const fresnel=(c,n)=>{const r=((1-n)/(1+n))**2;return r+(1-r)*(1-c)**5}
const refract=(d,n,eta)=>{const c=-dot(d,n),k=1-eta*eta*(1-c*c);return k<0?null:d.map((v,i)=>eta*v+(eta*c-sqrt(k))*n[i])}
const mirror=(d,n)=>{const c=2*dot(d,n);return d.map((v,i)=>v-c*n[i])}
function hit(S,o,d){let near=-1e9,far=1e9,a=null,b=null;for(const p of S){const v=dot(d,p),h=p[3]-dot(o,p);if(abs(v)<1e-9){if(h<0)return null;continue}const t=h/v;if(v<0){if(t>near){near=t;a=p}}else if(t<far){far=t;b=p}}return near<far?{near,far,a,b}:null}
function shine(S,tint,o,d,ch){
 const h=hit(S,o,d);if(!h||h.near<0)return null
 const n=h.a.slice(0,3),index=[1.745,1.76,1.785][ch],c=-dot(d,n),f=fresnel(c,index);let out=.3*f*room(mirror(d,n)),w=1-f
 let q=o.map((v,i)=>v+d[i]*h.near),r=refract(d,n,1/index);if(!r)return out
 for(let i=0;i<9&&w>.01;i++){
  const e=hit(S,q,r),far=e?e.far:0,m=e?.b||n;q=q.map((v,j)=>v+r[j]*far);w*=exp(-tint[ch]*far*.62)
  const back=m.slice(0,3).map(v=>-v),go=refract(r,back,index),k=go?fresnel(min(1,dot(r,m)),index):1
  if(go){out+=w*(1-k)*room(go);w*=k}
  r=mirror(r,back)
 }
 return out
}
// A polished dome with a sheet of blue light that floats inside it.
function dome(x,y,ch){
 const rx=.98,ry=.80,q=(x/rx)**2+(y/ry)**2;if(q>1)return null
 const z=sqrt(1-q),n=norm([x/rx**2,y/ry**2,z/.62**2]),f=fresnel(n[2],1.53),base=[.34,.40,.52][ch]*(.35+.75*max(0,dot(n,norm([-.4,.6,.7]))))
 const sheet=exp(-(((x*.86+y*.5+.02)/.30)**2)-((y*.86-x*.5+.06)/.62)**2)*[.42,.78,1.5][ch],rim=(1-z)**2.2*[.5,.62,.9][ch]*max(0,.5-y*.7)
 return base+sheet+rim+f*room(mirror([0,0,-1],n))*1.1+.9*exp(-(((x+.36)/.17)**2+((y-.36)/.09)**2))
}
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255)
function paint(name){
 const {solid,tint,glow,tilt}=cuts[name],S=solid?.map(p=>[...turned(tilt,p),p[3]]),light=new Float32Array(W*W*3),mask=new Float32Array(W*W),N=3,zoom={amethyst:1.6,moonstone:1.24,topaz:1.68,emerald:1.86}[name]||1.52
 for(let j=0;j<W;j++)for(let i=0;i<W;i++)for(let s=0;s<N*N;s++){
  const x=((i+(s%N+.5)/N)/W*2-1)*zoom,y=-((j+((s/N|0)+.5)/N)/W*2-1)*zoom;let on=false
  for(let ch=0;ch<3;ch++){const v=S?shine(S,tint,[x,y,6],norm([-x*.05,-y*.05,-1]),ch):dome(x,y,ch);if(v!==null){light[(j*W+i)*3+ch]+=v/N/N;on=true}}
  if(on)mask[j*W+i]+=1/N/N
 }
 let seed=[...name].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0;return ((seed^seed>>>13)>>>0)/4294967296}
 const g=hex(glow),grid=Array.from({length:33*33},rnd),soft=(x,y)=>{const a=x|0,b=y|0,u=x-a,v=y-b,q=(i,j)=>grid[(j&31)*33+(i&31)],k=u*u*(3-2*u),l=v*v*(3-2*v);return (q(a,b)*(1-k)+q(a+1,b)*k)*(1-l)+(q(a,b+1)*(1-k)+q(a+1,b+1)*k)*l}
 const smoke=(x,y)=>soft(x,y)*.5+soft(x*2.1+7,y*2.1)*.3+soft(x*4.3,y*4.3+9)*.2,sparks=Array.from({length:26},()=>[rnd()*W,rnd()*W,.6+rnd()*1.5,rnd()])
 const out=Buffer.alloc(W*W*3),over=new Float32Array(W*W*3)
 for(let j=0;j<W;j++)for(let i=0;i<W;i++){
  const x=i/W*2-1,y=j/W*2-1,r=hypot(x,y),m=mask[j*W+i],sm=smoke(i/W*6,j/W*6),back=exp(-((r/.78)**2))*(.10+.62*sm*sm)+.012
  let spark=0;for(const [a,b,s,k] of sparks)spark+=(.3+k)*exp(-((i-a)**2+(j-b)**2)/(2*s*s))
  for(let ch=0;ch<3;ch++)over[(j*W+i)*3+ch]=(1-m)*(back*g[ch]+spark*(g[ch]*.8+.2)*(1-r*.4))+light[(j*W+i)*3+ch]*(ch===0&&name==='sapphire'?.9:1)
 }
 // Bright facets bleed a little light, as in the painted icons.
 const bleed=new Float32Array(W*W*3),R=13,ker=Array.from({length:2*R+1},(_,i)=>exp(-((i-R)**2)/50)),sum=ker.reduce((a,b)=>a+b),tmp=new Float32Array(W*W*3)
 for(const [from,to,dx,dy] of [[over,tmp,1,0],[tmp,bleed,0,1]])for(let j=0;j<W;j++)for(let i=0;i<W;i++)for(let ch=0;ch<3;ch++){let a=0;for(let k=-R;k<=R;k++){const u=min(W-1,max(0,i+k*dx)),v=min(W-1,max(0,j+k*dy)),q=from[(v*W+u)*3+ch];a+=(from===over?max(0,q-.55):q)*ker[k+R]}to[(j*W+i)*3+ch]=a/sum}
 for(let i=0;i<out.length;i++){const v=over[i]+bleed[i]*.55;out[i]=255*(1-exp(-v*1.7))**(1/1.42)}
 return out
}
if(isMainThread){
 const names=Object.keys(cuts),made=await Promise.all(names.map(name=>new Promise((y,n)=>new Worker(new URL(import.meta.url),{workerData:name}).once('message',y).once('error',n))))
 const files=await Promise.all(made.map(async(b,i)=>{const f='public/g'+(52+i)+'.webp';await sharp(Buffer.from(b),{raw:{width:W,height:W,channels:3}}).resize(SIZE,SIZE).sharpen(.6).webp({quality:88}).toFile(f);return f}))
 if(process.argv[2])await sharp({create:{width:200*files.length,height:200,channels:3,background:'#111'}}).composite(await Promise.all(files.map(async(f,i)=>({input:await sharp(f).resize(196,196).toBuffer(),left:i*200,top:2})))).jpeg({quality:92}).toFile(process.argv[2])
}else parentPort.postMessage(paint(workerData))
