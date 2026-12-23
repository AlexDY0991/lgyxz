import {T,W,H,AR,px,lerp,sm,ramp,out,out5,rnd,relief,particles,glow,sprite,shafts} from './engine.js'
const UP=new Set('hero1 hero2 hero3 hero4 hero7 hero8 hero9 hero10 hero11 hero12 hero13 land15 land08 land07 land26 land27 land03 map30'.split(' '))
/** What a name in a shot's `need` list stands for: [texture, address, options]. */
export const assets=n=>{
 const raw={srgb:false,mips:true}
 if(n.startsWith('fx:'))return [[n.slice(3),'/public/'+n.slice(3)+'.webp']]
 if(n.startsWith('b:')){const k=n.slice(2);return [['b_'+k,'/cache/art/b_'+k+'.jpg']]}
 if(n.startsWith('big:')){const k=n.slice(4);return [['big_'+k,'/cache/art/big_'+k+'.jpg'],['d_'+k,'/cache/art/d_'+k+'.png',raw],['m_'+k,'/cache/art/m_'+k+'.png',raw]]}
 const l=[[n,UP.has(n)?'/cache/art/'+n+'.jpg':'/public/'+n+'.webp'],['d_'+n,'/cache/art/d_'+n+'.png',raw]]
 if(n.startsWith('hero')||n==='land15')l.push(['m_'+n,'/cache/art/m_'+n+'.png',raw])
 return l
}
export const gold=(g,y,s,stops=['#fffbe9','#ffe3a0','#d99a45','#fff0c0','#a8642a'])=>{const l=g.createLinearGradient(0,y-s*.55,0,y+s*.55);stops.forEach((c,i)=>l.addColorStop(i/(stops.length-1),c));return l}
/** Letters arrive one by one out of a glow; `u` is time since the line began. */
export function line(e,text,u,o={}){
 const {x=W/2,y=H*.86,size=38,gap=.34,pace=.07,len=9,font='Song',fill='#f4ead6',align='center',glowC='',take=.55,rise=.18,big=0,gradient=null}=o
 if(u<0||u>len)return
 const g=e.g,end=px((len-u)/.45),ch=[...text];g.save();g.font=size+'px '+font;g.textBaseline='middle';g.textAlign='left'
 const w=ch.map(c=>g.measureText(c).width),full=w.reduce((a,b)=>a+b,0)+size*gap*(ch.length-1);let at=align==='center'?x-full/2:align==='right'?x-full:x
 for(const [i,c] of ch.entries()){
  const k=out((u-i*pace)/take);
  if(k>0){const z=1+big*(1-k);g.save();g.globalAlpha=sm(k)*end;g.translate(at+w[i]/2,y+(1-k)*size*rise);g.scale(z,z);g.shadowColor=glowC||'#000c';g.shadowBlur=size*(glowC?.5+(1-k)*.9:.35);g.fillStyle=gradient||fill;g.fillText(c,-w[i]/2,0);if(glowC)g.fillText(c,-w[i]/2,0);g.restore()}
  at+=w[i]+size*gap}
 g.restore();return full
}
export const wipe=e=>e.g.clearRect(0,0,W,H)
/** A decaying shake, the same every time. */
export const shake=(t,at,power=.01,len=.8)=>{const u=t-at;if(u<0||u>len)return [0,0];const k=power*(1-u/len)**2;return [k*Math.sin(u*73+1),k*Math.sin(u*91+4)*1.4]}
export const add2=(...v)=>v.reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0])
/** Where a point of a painting lands on the screen (for lights placed on it). */
export const onScreen=(p,{cam,mid=[.5,.5],off=[0,0],dolly=0},ratio,z=.6)=>{const b=[0,1].map(i=>cam[i]+(p[i]-cam[i]+off[i]*(z-.45))*(1+dolly*(z-.45)));return [mid[0]+(b[0]-cam[0])/cam[2],mid[1]+(b[1]-cam[1])/(cam[2]*ratio)*AR]}
export const EMBER={c0:[3.2,1.5,.45],c1:[2.6,.7,.15],vel:[.03,.09,0],size:.0055,near:2.4,stretch:.5}
export const SNOW={c0:[.8,1.15,1.8],c1:[1.2,1.4,1.7],vel:[-.06,-.10,0],size:.007,near:2.6,swirl:.03}
export const DAWN={c0:[2.6,1.9,.8],c1:[2.2,1.3,.5],vel:[.05,.045,0],size:.0055,near:2.4}
/** Real play, filmed frame by frame. Highlights are opened up again so they bloom. */
export function clip(e,target,name,{k=1.05,hot=2.2,zoom=1,x=.5,y=.5,sat=1.1,alpha=1}={}){
 const a=e.tex.get('clip:'+name);if(!a)return
 e.pass('clip',`varying vec2 vUv;uniform sampler2D a;uniform float k,hot,zoom,ar,sat,al;uniform vec2 p;void main(){vec2 u=(vec2(vUv.x,1.-vUv.y)-.5)*vec2(1.,ar)/zoom+p;vec3 c=pow(texture2D(a,u).rgb,vec3(2.2));float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b));float yl=smoothstep(.25,.9,min(c.r,c.g)-c.b);c=mix(c,vec3(c.r,c.g*.66,c.b+.03),yl);c*=k*(1.+hot*smoothstep(.35,1.,m)*(.35+.65*smoothstep(.1,.6,m-n)));float l=dot(c,vec3(.3,.6,.1));c=max(mix(vec3(l),c,sat),0.);gl_FragColor=vec4(c*al,al);}`,{a,k,hot,zoom,ar:a.image.width/a.image.height/AR,sat,al:alpha,p:[x,y]},target,'over')
}
const stills=new Map()
export async function cue(e,name,frame,count){
 const i=Math.max(0,Math.min(count-1,Math.floor(frame))),u='/cache/play/'+name+'/'+String(i).padStart(4,'0')+'.jpg'
 if(stills.get(name)===u)return;stills.set(name,u);e.tex.get('clip:'+name)?.dispose();await e.load('clip:'+name,u,{srgb:false,mips:false})
}
