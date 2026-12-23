import {T,W,H,AR,px,lerp,sm,ramp,out,out5,inn,rnd,relief,particles,heaven,glow,sprite,shafts,frost,beam,shade} from './engine.js'
import {assets,gold,line,wipe,shake,add2,onScreen,EMBER,SNOW,DAWN,clip,cue} from './kit.js'
import {Gear} from './gear.js'
import {Dragon} from './dragon.js'
import {Bell,Title} from './solid.js'
export {assets}
const dragon=new Dragon(),bell=new Bell(),title=new Title(),gear=new Gear()
const PORT=6.5,BELL=11,TOLL=13,SKULL=16,ROAR=18.4,HERO=20.2,L0=24,L4=28,LP=32,MO=36,DA=44,OT=52,UL=60,WO=64,LO=72,RA=74,CL=82,HIT=CL+4.5,TE=90,TI=95
export const LENGTH=104
const ART={1:['龙哥','重装战士'],9:['茉莉','破晓弓手'],8:['大柒','霜语法师'],2:['卓行','逐潮射手'],3:['皓文','疾袭斗士'],4:['崔敏','潮汐祭司'],7:['好帅','吟游诗人'],10:['璇儿','海歌者'],11:['乔乔','誓约守卫'],12:['小曹','赤锋战士'],13:['萌萌','苗疆蛊灵师']}
const FACE={1:[.56,.17],2:[.41,.26],3:[.585,.21],4:[.525,.17],7:[.62,.25],8:[.55,.26],9:[.49,.24],10:[.58,.24],11:[.5,.2],12:[.48,.25],13:[.52,.3]}
const TONE={2:[.7,1.4,2.8],3:[.5,2.6,1.6],4:[.6,2,2.4],7:[2.6,1.4,.8],10:[2.2,1.2,2.2],11:[2.8,1.1,1.2],12:[3,1.2,.35],13:[1.6,1.3,2.8]}
// id, where the face is on screen (x, y), width of the painting on screen, light, row. Drawn back to front.
const ROW=[[4,.212,.185,.24,.60,3],[2,.322,.135,.23,.60,3],[3,.700,.105,.23,.60,3],[7,.815,.175,.25,.60,3],[10,.050,.35,.28,.66,2],[13,.948,.36,.26,.68,2],[11,.158,.395,.32,.76,1.6],[12,.862,.375,.31,.80,1.6],[9,.300,.395,.41,.92,.8],[1,.492,.245,.55,1.0,0],[8,.722,.430,.40,.94,.4]]
const inn2=v=>{v=px(v);return v*v*(1.7-.7*v)}
const tracks={}
/** Turns a curve over 0..1 into one measured in units of length. */
function track(key,P){
 if(tracks[key])return tracks[key];const n=700,at=[0],p=[P(0)];for(let i=1;i<=n;i++){p.push(P(i/n));at.push(at[i-1]+Math.hypot(...p[i].map((v,j)=>v-p[i-1][j])))}
 const f=s=>{if(s<=0){const d=p[0].map((v,j)=>(p[1][j]-v)/at[1]);return p[0].map((v,j)=>v+d[j]*s)}let a=0,b=n;while(b-a>1){const m=a+b>>1;at[m]<=s?a=m:b=m}const k=(s-at[a])/(at[b]-at[a]);return p[a].map((v,j)=>lerp(v,p[b][j],k))};f.L=at[n];return tracks[key]=f
}
/** A stretch of filmed play. */
const COUNT={longge1:72,longge2:126,moli1:78,moli2:108,daqi1:78,daqi2:117,raid7:270,raid3:90,raid6:90,raid4:90}
const play=(at,len,n,from=0,{speed=1,text}={})=>({at,len,ready:(e,u)=>cue(e,n,(from+Math.max(0,u)*speed)*30,COUNT[n]||51),draw(e,u,t,to){
 const s=shake(u,0,.006,.3);clip(e,to,n,{zoom:1.02+.035*u/len,x:.5+s[0],y:.5+s[1]});particles(e,to,'pl',220,{...EMBER,t:t%20,near:3.4,size:.005,gain:.5})
 if(text){const on=Math.min(ramp(u,text[1],text[1]+.3),ramp(-u,-text[1]-text[2],-text[1]-text[2]+.4));if(on>0)shade(e,to,{x:text[3]||.5,y:.89,w:.26,h:.12,k:.80*on});wipe(e);line(e,text[0],u-text[1],{len:text[2],size:46,y:H*.88,x:W*(text[3]||.5)});e.letters(to,1.1)}}})
const mixv=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k))
export const shots=[
 {at:0,len:PORT+.1,draw(e,u,t,to){
  const k=sm(u/7),beat=Math.exp(-((u-2.05)%2+2)%2*3)
  heaven(e,to,{t:u+30,tilt:lerp(-.08,.13,sm(u/4.6)),height:lerp(1.18,1.42,k),fov:lerp(.92,.74,k),sunP:[0,.27],burn:.25*beat,yaw:lerp(.05,0,k)})
  particles(e,to,'s1',500,{...EMBER,t:u+9,gain:.8*ramp(u,1,3)})
  wipe(e);line(e,'天，早就该亮了。',u-2.1,{len:3.6,size:46,y:H*.83});e.letters(to,1.1)}},
 {at:PORT,len:BELL-PORT+.05,fade:.5,need:['land08'],draw(e,u,t,to){
  const k=sm(u/4.8),bolt=Math.max(0,Math.exp(-Math.max(0,u-2.55)*7)*(u>2.55)+.7*Math.exp(-Math.max(0,u-2.85)*6)*(u>2.85)),cam=mixv([.56,.44,.70],[.44,.27,.50],k)
  relief(e,'land08',to,{t:u+4,cam,dolly:lerp(0,.26,k),off:[lerp(.014,-.012,k),0],amb:.20+3.2*bolt,tint:[.56,.72,1.18],water:.9,night:3.4,contrast:1.12,fog:[.05,.085,.17,.55],lights:[{x:.75,y:.0,z:.5,r:.6,c:[.35,.6,1.3],k:.5+3*bolt},{x:.17,y:.55,z:.1,r:.1,c:[2.2,1.1,.35],k:1.4}]})
  particles(e,to,'rain',2600,{c0:[.38,.62,1.1],c1:[.6,.85,1.2],vel:[.10,1.3,0],size:.0036,near:1.15,stretch:4,swirl:0,t:u+3,twinkle:.3,gain:.55+.9*bolt})
  particles(e,to,'drops',260,{c0:[.5,.8,1.4],c1:[.9,1.1,1.4],vel:[.01,.22,0],size:.010,near:3,swirl:.01,t:u,gain:.9})
  wipe(e);line(e,'海水倒流，钟楼停摆。',u-.8,{len:3.4,size:46,y:H*.83});e.letters(to,1.1)}},
 {at:SKULL,len:HERO-SKULL,need:['land26'],draw(e,u,t,to){
  const k=u/4.2,r=u-(ROAR-SKULL),s=add2(shake(u,ROAR-SKULL,.013,1.9),shake(u,1.05,.004,.5)),eye=u<1?0:px((u-1)/.1)*(1+.6*Math.exp(-(u-1)*4)+.12*Math.sin(u*9))
  const cam=mixv([.47,.30,.44],[.41,.225,.24],out(k*.9));cam[0]+=s[0];cam[1]+=s[1]
  const v={cam,dolly:lerp(0,.3,k),off:[lerp(-.014,.01,k),0]}
  relief(e,'land26',to,{...v,t:u+4,amb:.42+.5*eye*(r>0?1.4:.35),tint:[1.1,.8,.82],fire:2.6+(r>0?4:0),contrast:1.12,fog:[.10,.028,.03,.5],lights:[{x:.4065,y:.231,z:.42,r:.05,c:[4,1.4,.3],k:eye*2.2},{x:.30,y:.44,z:.3,r:.25,c:[2.4,.7,.2],k:1.1+(r>0?2*Math.exp(-r):0)},{x:.6,y:.02,z:.4,r:.4,c:[.6,.35,.7],k:.7}]})
  const p=onScreen([.4065,.231],v,1.5,.75);glow(e,to,{x:p[0],y:p[1],r:.013,c:[9,4,1],k:eye*1.4});glow(e,to,{x:p[0],y:p[1],r:.10,c:[1.8,.5,.1],k:eye*.55,ray:.6,t:u})
  particles(e,to,'s4',1400,{...EMBER,t:u*(r>0?1:1)+(r>0?r*r*.8:0)+20,vel:[.10,.16,0],gain:1.1})
  if(r>0)particles(e,to,'roar',900,{...EMBER,burst:2.1,org:[p[0]*2-1,1-p[1]*2,0],life:2,t:r,size:.009,stretch:2.4,gain:2,seed:4})
  wipe(e);line(e,'有东西，吞掉了黎明。',u-.35,{len:2.4,size:46,y:H*.83});e.letters(to,1.1)}},
 {at:HERO,len:L0-HERO,need:['land15','b:land15'],draw(e,u,t,to){
  const k=sm(u/3.9),w=lerp(.80,.66,k),cam=[lerp(.60,.63,k),lerp(.47,.45,k),w],L=ramp(u,.3,2.2)
  relief(e,'land15',to,{art:'b_land15',cam,dolly:.0,amb:.16+.75*L,tint:[1,.95,1.1],blur:.6,fog:[.10,.13,.2,.5],t:u,lights:[{x:.6,y:.13,z:.35,r:.4,c:[1.7,1.2,.6],k:.5*L}]})
  glow(e,to,{x:.46,y:.12,r:.30,c:[1.5,.85,.35],k:.24*L,ray:1.0,t:u})
  relief(e,'land15',to,{cut:true,cam:[cam[0]+.012*k,cam[1]-.004,w*lerp(.97,.86,k)],amb:.10+.5*L,sway:1.6,face:[.80,.42],t:u,gold:1,edge:.0,lights:[{x:.60,y:.12,z:.5,r:.7,c:[2.4,1.6,.75],k:2.4*L},{x:1.02,y:.35,z:.2,r:.35,c:[2.2,.6,.25],k:.9*L}]})
  particles(e,to,'s5',700,{...EMBER,t:u+3,gain:L})
  wipe(e);line(e,'而有人，应声而来。',u-1.1,{len:2.6,size:46,y:H*.83,x:W*.33});e.letters(to,1.1)}},

 // The bell. Nobody pulls the rope.
 {at:BELL,len:SKULL-BELL,open:e=>bell.open(e),draw(e,u,t,to){
  const q=t-TOLL,k=sm(u/5),hit=q>0?Math.exp(-q*1.6):0,s=shake(t,TOLL,.05,1.6)
  bell.pivot.rotation.z=q<-.55?.05*Math.sin(u*2.2):lerp(.05*Math.sin(1.45*2.2),0,0)+.21*Math.sin((q+.55)*2.9)*Math.exp(-Math.max(0,q)*.12)*sm((q+.55)/.4)
  bell.clap.rotation.z=-bell.pivot.rotation.z*1.9;bell.hang.rotation.y=.35
  bell.key.intensity=1.6+7*hit;bell.back.intensity=2.2+2*hit;bell.scene.environmentIntensity=.42+.55*hit
  const z=lerp(7.4,8.7,k)-1.1*Math.exp(-Math.max(0,q)*3)*(q>0);bell.cam.position.set(lerp(-1.6,.8,k)+s[0]*4,lerp(-2.1,-1.3,k)+s[1]*4,z);bell.cam.lookAt(0,lerp(1.05,.85,k),0)
  e.pass('hall',`varying vec2 vUv;uniform float t,h;${NZ}void main(){vec2 p=vec2(vUv.x-.5,1.-vUv.y);float a=0.;for(int i=0;i<4;i++){float f=float(i),x=(p.x-(-.24+f*.17))/(.05+p.y*(.13+.02*f))+p.y*(.7-f*.45);a+=exp(-x*x)*(.55+.45*vn(vec2(f*7.+t*.12,p.y*2.-t*.05)));}a*=smoothstep(1.15,0.,p.y);float d=fbm(p*vec2(5.,3.)+vec2(t*.05,-t*.03));vec3 c=mix(vec3(.012,.018,.034),vec3(.13,.21,.36),a*(.35+d*.9));c+=vec3(.30,.13,.04)*h*(.25+.8*a)*(.5+d);gl_FragColor=vec4(c,1.);}`,{t:u,h:hit},to)
  e.solid(bell.scene,bell.cam,to)
  if(q>0)for(let i=0;i<3;i++){const v=q-i*.16;if(v>0)glow(e,to,{x:.5,y:.60,ring:.12+out(v/1.8)*1.25,w:.008+.03*v,c:[2.6,1.4,.5],k:.5*Math.exp(-v*2.3),sy:.62,t:u+i})}
  particles(e,to,'dust',900,{c0:[.6,.8,1.2],c1:[1.2,.9,.55],vel:[.012,-.02,0],size:.0042,near:2.6,t:u+(q>0?1.2*(1-Math.exp(-q*2)):0),gain:.55+1.4*hit})
  wipe(e);line(e,'第十三声钟鸣',q-.25,{len:2.55,size:92,gap:.38,pace:.06,font:'Brush',y:H*.80,gradient:gold(e.g,0,92),glowC:'#ff9a3c',big:.5});e.letters(to,1.3)}},
 // 龙哥, one detail at a time: shield, shoulder, stone, eyes.
 ...[
  {cam:[[.185,.70,.46],[.20,.655,.42]],l:[[-.05,.55],[.42,.80]],amb:.10},
  {cam:[[.66,.36,.58],[.62,.335,.50]],l:[[.95,.18],[.45,.40]],amb:.10},
  {cam:[[.42,.33,.50],[.42,.345,.42]],l:[[.15,.25],[.62,.36]],amb:.11},
  {cam:[[.55,.20,.62],[.56,.19,.55]],l:[[.98,.05],[.34,.16]],amb:.26,face:true}
 ].map((m,i)=>({at:L0+i,len:1.0,sub:v=>v<.14?8:1,need:['big:hero1'],draw(e,u,t,to){
  const k=out(u/1.1)*.7+u*.3,cam=mixv(...m.cam,k),s=shake(u,0,.012,.35);cam[0]+=s[0]+.05*(1-out5(u/.22))*(i%2?-1:1);cam[1]+=s[1]
  const L=mixv(...m.l,sm(u/.95))
  relief(e,'hero1',to,{art:'big_hero1',cam,dolly:m.face?.015:.05+.05*k,off:[(m.face?.002:.006)*(k-.5)*(i%2?1:-1),0],amb:m.amb+(m.face?.24*sm((u-.2)/.5):.10*u),t,gold:1,fire:.5,sway:0,contrast:1.12,tint:[1.05,.92,.9],lights:[{x:L[0],y:L[1],z:.30,r:.20,c:[2.7,1.7,.8],k:m.face?.8:2.0},{x:1-L[0],y:.9,z:.2,r:.3,c:[1.6,.35,.15],k:.7}]})
  particles(e,to,'mac',420,{...EMBER,t:u+i*7,vel:[.05,.16,0],near:3.2,gain:1.1})}})),
 // And whole, with the dragon behind him.
 {at:L4,len:LP-L4,sub:v=>v<.12?5:1,open:e=>dragon.open(e),need:['hero1','b:hero1','fx:fxwings','fx:fxquake'],draw(e,u,t,to){
  const k=u/4,s=add2(shake(u,0,.012,.6),shake(u,.55,.006,.5)),w=lerp(2.02,1.84,out(k*.8)+.2*k),mid=[.5/w-.022+s[0],.5+s[1]],cam=[.5,.365,w],wing=out((u-.45)/.5)
  relief(e,'hero1',to,{art:'b_hero1',cam:[.5,.30,.86-.05*k],mid:[.5+s[0],.5],blur:3.4,amb:.085+.05*wing,tint:[1.1,.55,.5],t,fire:.3,contrast:1.25})
  glow(e,to,{x:.30,y:.42,r:.36,c:[1.3,.40,.09],k:.16+.22*wing,ray:1,t:u})
  const c=dcam(30,[0,.2,11],[0,.1,0]);dragon.pose(q=>{const a=q*.40;return [-2.15+Math.cos(a)*3.0,-2.6+q*.17+.35*Math.sin(q*.5),-3.4+Math.sin(a)*2.6]},10.5+u*3.1,{t:u*1.2+2,size:.92,len:25,power:.32,fade:.55,rim:[.9,.35,.12]})
  e.solid(dragon.scene,c,to,ramp(u,.05,.5))
  if(u>.45)sprite(e,to,'fxwings',{x:.285,y:.42-.02*wing,w:.40+.34*wing,k:1.15*(1+1.6*Math.exp(-(u-.45)*4)),reveal:wing,warp:.012,t:u,c:[1.25,.8,.42],sy:1.1})
  relief(e,'hero1',to,{cut:true,cam,mid,dolly:.10,off:[lerp(-.010,.012,k),0],amb:.72,sway:.7,face:FACE[1],t,gold:1,fire:.5,contrast:1.06,border:[0,.10,0,.04],lights:[{x:lerp(.1,1.1,sm(u/3.2)),y:.12,z:.42,r:.4,c:[2.4,1.5,.7],k:1.0},{x:.95,y:.45,z:.12,r:.35,c:[2.8,1.1,.3],k:.9*wing},{x:0,y:.6,z:.15,r:.3,c:[2.4,.7,.2],k:.7}]})
  particles(e,to,'hero',1000,{...EMBER,t:u+3,vel:[.05,.2,0],gain:1.2})
  if(u>.45)particles(e,to,'wingb',700,{...EMBER,burst:1.7,org:[-.42,.12,0],t:u-.45,life:1.7,size:.008,stretch:2,gain:2})
  wipe(e);name(e,1,u-.35,.765);line(e,'站我身后，路我来开。',u-.75,{len:3.15,size:36,x:W*.765,y:H*.80,pace:.055,gap:.16});e.letters(to,1.25)}},

 play(LP,1.8,'longge1',.35),play(LP+1.8,2.2,'longge2',.4,{speed:1.15,text:['龙翼护阵！',.0,2.1]}),
 // 茉莉: a drawn bow, then daybreak.
 {at:MO,len:1.02,sub:u=>u<.12?3:1,need:['big:hero9'],draw(e,u,t,to){
  const cam=mixv([.42,.315,.70],[.45,.30,.62],out(u));relief(e,'hero9',to,{art:'big_hero9',cam,dolly:.16*u,off:[lerp(-.01,.012,u),0],amb:.34+.25*u,tint:[1.05,.95,.9],contrast:1.18,t,sway:.8,face:FACE[9],gold:1,lights:[{x:lerp(.2,.95,u),y:.42,z:.25,r:.25,c:[3,2.2,1.1],k:1.2}]})
  const p=onScreen([.36,.375],{cam},.75),q=onScreen([1,.50],{cam},.75);beam(e,to,{a:p,b:q,w:.0045,c:[3,2.3,1.1],k:.55+.6*u,t:u});particles(e,to,'mo1',420,{...DAWN,t:u,gain:1.1})}},
 {at:MO+1,len:2.5,sub:u=>u<.12?3:1,need:['hero9','b:hero9'],draw(e,u,t,to){
  const w=lerp(2.02,1.86,out(u/2.6)),mid=[1.026-.5/w,.5],cam=[.5,.35,w],fire=ramp(u,1.95,2.12)
  relief(e,'hero9',to,{art:'b_hero9',cam:[.5,.30,.9-.04*u],blur:3.2,amb:.30,tint:[.95,.86,1.0],contrast:1.3,t})
  const v={cam,mid,dolly:.09,off:[lerp(.010,-.012,u/2.5),0],t,face:FACE[9],gold:1,contrast:1.14};relief(e,'hero9',to,{...v,cut:2,amb:.55,border:[.30,0,0,0],sway:.7})
  glow(e,to,{x:.70,y:.22,r:.30,c:[2.2,1.5,.7],k:.30+.25*u/2.5,ray:1.2,t:u})
  relief(e,'hero9',to,{...v,cut:1,amb:.74,sway:.8,border:[.13,0,0,0],lights:[{x:lerp(-.1,1.1,sm(u/2.2)),y:.1,z:.4,r:.4,c:[2.4,1.8,1],k:.8}]})
  const a=onScreen([.36,.375],{cam,mid},.75),b=onScreen([.97,.50],{cam,mid},.75);if(fire<=0)beam(e,to,{a,b,w:.0045,c:[3,2.2,1],k:.6+.5*Math.sin(u*9)*.2+.8*ramp(u,1.2,1.95),t:u})
  else beam(e,to,{a:[b[0]-.5,b[1]-.12],b:[1.3,b[1]+.09],w:.012,c:[4,3,1.5],k:2,t:u})
  particles(e,to,'mo2',1000,{...DAWN,t:u+2,gain:1.2})
  wipe(e);name(e,9,u-.15,.265);line(e,'天亮之前，我会守住这里。',u-.4,{len:2.1,size:36,x:W*.265,y:H*.80,pace:.045,gap:.16});e.letters(to,1.2)}},
 play(MO+3.5,1.8,'moli1',.3),play(MO+5.3,2.7,'moli2',.25,{speed:1.15,text:['破晓之光，照彻黑暗！',.0,2.6]}),
 // 大柒: breath, then winter.
 {at:DA,len:1.02,sub:u=>u<.12?3:1,need:['big:hero8'],draw(e,u,t,to){
  const cam=mixv([.30,.275,.62],[.42,.25,.60],sm(u*.9));relief(e,'hero8',to,{art:'big_hero8',cam,dolly:.16*u,off:[lerp(.01,-.012,u),0],amb:.40+.2*u,tint:[.8,.95,1.25],contrast:1.16,t,sway:.7,face:FACE[8],lights:[{x:.22,y:.26,z:.22,r:.16,c:[1.2,2,3.4],k:.8+.5*u}]})
  const p=onScreen([.215,.27],{cam},.75,.4);glow(e,to,{x:p[0],y:p[1],r:.10+.05*u,c:[.8,1.5,2.8],k:.5+.4*u,ray:1,t:u});particles(e,to,'da1',700,{...SNOW,shape:2,size:.011,spin:1,t:u,gain:.9});frost(e,to,{k:.30*(1-u*.5),t:u})}},
 {at:DA+1,len:2.5,sub:u=>u<.12?3:1,need:['hero8','b:hero8'],draw(e,u,t,to){
  const w=lerp(2.02,1.86,out(u/2.6)),mid=[.5/w-.022,.5],cam=[.5,.35,w],ice=ramp(u,1.55,2.45)
  relief(e,'hero8',to,{art:'b_hero8',cam:[.5,.30,.9-.04*u],blur:3,amb:.42,tint:[.8,.95,1.3],contrast:1.2,t})
  const v={cam,mid,dolly:.09,off:[lerp(-.010,.012,u/2.5),0],t,face:FACE[8],contrast:1.12};relief(e,'hero8',to,{...v,cut:2,amb:.62,tint:[.9,1,1.2],border:[0,.30,0,0],sway:.7})
  const p=onScreen([.215,.27],v,.75,.4);glow(e,to,{x:p[0],y:p[1],r:.13,c:[.7,1.4,2.8],k:.55,ray:1,t:u})
  relief(e,'hero8',to,{...v,cut:1,amb:.82,tint:[.95,1,1.12],sway:.8,border:[0,.04,0,0],lights:[{x:lerp(1.1,0,sm(u/2.2)),y:.1,z:.4,r:.4,c:[1.1,1.7,2.6],k:.7}]})
  particles(e,to,'da2',1500,{...SNOW,vel:[-.16-.3*ice,-.12,0],stretch:.5,near:1.15,t:u+2,gain:.6});particles(e,to,'da3',140,{...SNOW,shape:2,size:.022,spin:1,near:1.4,vel:[-.08,-.09,0],t:u,gain:.9})
  wipe(e);name(e,8,u-.15,.74,{c:'#a9dcff'});line(e,'风停了，该下雪了。',u-.5,{len:1.9,size:36,x:W*.74,y:H*.80,pace:.055,gap:.16});e.letters(to,1.2)
  if(ice>0)frost(e,to,{k:ice*1.05,t:u,shatter:ramp(u,2.38,2.5)})}},
 play(DA+3.5,1.8,'daqi1',.25),play(DA+5.3,2.7,'daqi2',.25,{speed:1.2,text:['永冬，降临！',.0,2.2,.68]}),
 // The others, a beat each.
 ...[2,3,4,7,10,11,12,13].map((id,i)=>({at:OT+i,len:1.0,sub:v=>v<.16?9:1,need:['hero'+id],draw(e,u,t,to){
  const f=FACE[id],side=i%2?1:-1,c=TONE[id],k=out5(u/.24),x=f[0]+side*(-.15+.03*u)+side*.35*(1-k),w=lerp(1.02,.92,u)
  relief(e,'hero'+id,to,{cam:[x,f[1]+.075-.012*u,w],dolly:.10+.12*u,off:[side*lerp(-.012,.014,u),0],amb:.72,contrast:1.14,sway:1,face:f,t,gold:id===12||id===13?.6:.8,fire:.4,lights:[{x:lerp(-.1,1.1,side>0?u:1-u),y:.12,z:.35,r:.35,c,k:.9}]})
  particles(e,to,'ot',600,{t:u+i*3,c0:c,c1:c.map(v=>v*.6+.3),vel:[side*-.10,id===4||id===10?.10:.05,0],near:3,size:id===11?.016:.007,shape:id===11?1:0,spin:id===11?1:0,gain:id===11?.55:1})
  shade(e,to,{x:side>0?.20:.80,y:.50,w:.20,h:.30,k:.55*ramp(u,.05,.25)});wipe(e);name(e,id,u-.1,side>0?.20:.80,{size:200,y:H*.46,c:'#ffe2b0'});e.letters(to,1.2)}})),
 ...['u2','u3','u4','u7','u10','u11','u12','u13'].map((n,i)=>play(UL+i*.5,.5,n,[.55,.55,.35,.45,.45,.4,.45,.5][i],{speed:1.5})),
 // Four places nobody comes back from alone.
 ...[['land04','棘冠兽穴','raid4',[[.50,.60,.8],[.62,.36,.60]],[1,.9,.75]],['land06','倒影书库','raid6',[[.5,.62,.82],[.5,.36,.58]],[.85,.95,1.25]],['land03','逆潮钟庭','raid3',[[.5,.60,.82],[.47,.32,.60]],[.85,1,1.2]],['land07','黑日王座','raid7',[[.45,.60,.8],[.60,.32,.56]],[1.1,.85,.8]]].flatMap(([art,n,c,cam,tint],i)=>[
  {at:WO+i*2,len:1.1,sub:v=>v<.12?3:1,need:[art],draw(e,u,t,to){const k=out(u/1.2)*.6+u*.35;relief(e,art,to,{cam:mixv(...cam,k),dolly:.34*k,off:[lerp(-.02,.02,k)*(i%2?-1:1),0],amb:.95,tint,contrast:1.22,fire:1.8,water:.8,t,fog:[.06,.06,.09,.5]});particles(e,to,'wo',500,{...(i===1||i===2?SNOW:EMBER),t:u+i*5,gain:.8})
   wipe(e);line(e,n,u-.05,{len:1.3,size:176,gap:.14,pace:.035,take:.25,font:'Brush',y:H*.52,gradient:gold(e.g,0,176),big:.7});e.letters(to,1.2)}},
  play(WO+i*2+1.05,.95,c,[.75,.5,.55,.2][i],{speed:1.7})]),
 {at:LO,len:RA-LO,sub:u=>u<.12?3:1,open:e=>gear.open(e),draw(e,u,t,to){
  e.pass('dusk',`varying vec2 vUv;void main(){float r=length((vUv-.5)*vec2(1.6,1.));gl_FragColor=vec4(mix(vec3(.10,.045,.02),vec3(.004,.003,.006),smoothstep(0.,.8,r)),1.);}`,{},to)
  gear.pose(u);e.solid(gear.scene,gear.cam,to);particles(e,to,'gear',700,{...EMBER,t:u,vel:[.1,.1,0]})
  glow(e,to,{x:.5,y:.5,r:.5,c:[0,0,0],k:0})
  e.pass('shade',`varying vec2 vUv;void main(){float y=(vUv.y-.47)*3.1;gl_FragColor=vec4(0.,0.,0.,.30+.60*exp(-y*y*y*y));}`,{},to,'over')
  wipe(e);[['11','位英雄'],['63','项技能'],['228','款装备']].forEach(([n,l],i)=>{const q=u-.1-i*.25,x=W*(.24+.26*i),z=out5(q/.3),g=e.g;if(q<=0)return;g.save();g.globalAlpha=z;g.translate(x,H*.47);g.scale(2-z,2-z);g.textAlign='center';g.textBaseline='middle';g.shadowColor='#000';g.shadowBlur=20;g.font='190px Cinzel';g.fillStyle=gold(g,0,190);g.fillText(n,0,0);g.font='40px SongB';g.letterSpacing='12px';g.fillStyle='#ffe2b0';g.fillText(l,6,130);g.restore()});e.letters(to,1.2)}},
 play(RA,3,'raid7',.5,{text:['一个人，挡不住黑日。',.4,2.4]}),play(RA+3,3,'raid7',3.7),play(RA+6,2.02,'raid7',6.7,{text:['那就，一起上。',.15,1.8]}),
 // The dragon goes for the sun.
 {at:CL,len:TE-CL,open:e=>dragon.open(e),sub:u=>u>1&&u<4.6?2:1,draw(e,u,t,to){
  const h=u-(HIT-CL),dawn=h>.75?sm((h-.75)/1.2):0,s=add2(shake(u,HIT-CL,.02,1.2),shake(u,1.05,.008,.8)),tilt=lerp(.10,.13,sm(u/4)),fov=lerp(.80,.72,sm(u/4.4)),sunY=.30
  heaven(e,to,{t:u*1.3+70,dawn,tilt:tilt+s[1],yaw:s[0],height:1.42,fov,sunP:[0,sunY],burn:.3+(h>0?2.2*Math.exp(-h*1.5):.25*sm(u/4)),crack:h>0?px(h/.75):0,fast:.6})
  if(u>1&&h<.12){const cam=new T.PerspectiveCamera(2*Math.atan(fov/2)*57.2958,AR,.1,200);cam.position.set(0,0,0);cam.updateMatrixWorld();cam.setViewOffset(W,H,s[0]*W,s[1]*H,W,H)
   const D=25,aim=[0,(sunY-tilt)*D,-D],P=k=>{const r=(1-k)**1.15,a=-1.9+k*6.3;return [aim[0]*k+Math.cos(a)*7.2*r,aim[1]*k-6.4*(1-k)**1.6+Math.sin(a)*2.9*r,-7.5-(D-7.5)*k**1.25]}
   dragon.pose(track('sun',P),track('sun',P).L*(.04+.96*inn2((u-1)/3.5))+.01,{size:1.25,len:26,t:u*1.6,power:.55,fade:1,up:[0,1,.2]});e.solid(dragon.scene,cam,to,1)}
  if(h>-.1)glow(e,to,{x:.5,y:.5-(sunY-tilt)/fov,r:.10+.5*px(h/.8),c:[5,2.6,.9],k:h<0?.6:.12+(.5+1.6*px(h/.75))*(1-dawn)**3,ray:1.4,t:u})
  if(h>0)particles(e,to,'crash',2600,{c0:[4,2,.7],c1:[3,1,.25],burst:2.6,org:[0,(sunY-tilt)/fov*2,0],t:h,life:3.4,size:.008,stretch:2.4,gain:1.8})
  particles(e,to,'cl',800,{...(dawn>0?DAWN:EMBER),t:u+6,vel:[.04,.12,0]})
  if(dawn>0)e.pass('hush',`varying vec2 vUv;uniform float k;void main(){vec2 d=(vUv-vec2(.5,.45))*vec2(1.5,3.4);gl_FragColor=vec4(vec3(.05,.012,.0)*k*exp(-dot(d,d)*1.6),.62*k*exp(-dot(d,d)*1.6));}`,{k:dawn},to,'over')
  wipe(e);line(e,'天不亮——',u-.45,{len:2.3,size:76,font:'Brush',gap:.3,y:H*.80,gradient:gold(e.g,0,76)});line(e,'就把它打亮',h-1.1,{len:2.3,size:190,font:'Brush',gap:.12,pace:.07,take:.3,big:.9,y:H*.55,gradient:gold(e.g,0,190,['#ffffff','#fff0c4','#ffc861','#fff7dd','#d98f3a']),glowC:'#7a3208'});e.letters(to,1.35)}},
 // Daybreak. 龙哥 in the middle, 茉莉 and 大柒 beside him, everyone else at their backs.
 {at:TE,len:TI-TE+.35,need:['hero1','hero2','hero3','hero4','hero7','hero8','hero9','hero10','hero11','hero12','hero13'],draw(e,u,t,to){
  const k=u/5.3;heaven(e,to,{t:u*.8+90,dawn:1,tilt:.20-.03*k,height:1.5,fov:.86,sunP:[0,.38],fast:.25})
  const put=([id,fx,fy,w,amb,z],i)=>{const q=out((u-.05-z*.02)/.7),cy=.36,x=fx-(FACE[id][0]-.5)*w,y=fy-(FACE[id][1]-cy)*w*AR/.75,px1=x+(fx-.5)*(.05*(1-q)+.045*k*(1-z/4));relief(e,'hero'+id,to,{cut:true,cam:[.5,cy,1/w],mid:[px1,y+.10*(1-q)-.006*k*(3-z)],amb:amb*(.75+.25*q),tint:z>1?[1.05,.95,.98]:[1.06,1,.97],alpha:q,sway:.6,face:FACE[id],t,gold:.7,contrast:1.1,border:[.06,.06,0,.12],edge:z>0?.55:.35,sun:[(.5-fx)*1.2,-1],lights:[{x:lerp(-.1,1.1,(.5-fx)*.6+.5),y:-.05,z:.3,r:.45,c:[2.4,1.6,.8],k:.55}]})}
  ROW.forEach(put);
  e.pass('mist',`varying vec2 vUv;uniform float t;${NZ}void main(){float y=vUv.y;float f=fbm(vec2(vUv.x*4.+t*.05,y*3.-t*.02));float a=smoothstep(.34,.0,y+(.5-f)*.22);gl_FragColor=vec4(mix(vec3(.62,.36,.22),vec3(1.5,.95,.55),f)*a*.8,a*.86);}`,{t:u},to,'over')
  particles(e,to,'te',1100,{...DAWN,t:u+3,gain:1.1})
  wipe(e);line(e,'天亮之前，并肩一战。',u-1.3,{len:3.2,size:54,font:'SongB',y:H*.905,fill:'#43190a',glowC:'#ffeec6',gap:.4});e.letters(to,1.3)}},
 {at:TI,len:LENGTH-TI,mix:u=>sm(u/.35),sub:u=>u<2.2?2:1,open:async e=>{title.open(e);await dragon.open(e)},draw(e,u,t,to){
  heaven(e,to,{t:u*.6+140,dawn:1,tilt:.12,height:1.35,fov:.8,sunP:[0,.035],burn:.15,fast:.3,yaw:.02*Math.sin(u*.3)})
  e.pass('dim',`varying vec2 vUv;uniform float k;void main(){gl_FragColor=vec4(.004,.010,.034,k);}`,{k:.73},to,'over')
  const c=dcam(30,[0,.1,11],[0,.1,0]);dragon.pose(q=>{const a=q*.36+1.2;return [Math.cos(a)*5.4,1.05+Math.sin(a*.5+u*.1)*1.15,-3.4+Math.sin(a)*2.6]},8+u*2.6,{t:u+4,size:.85,len:25,power:.32,fade:.55,rim:[.9,.35,.12]});if(u>1.6)e.solid(dragon.scene,c,to,sm((u-1.6)/1.3))
  let hit=0;title.ch.forEach((g,i)=>{const v=u-.28-i*.5,k=px(v/.22),z=v<0?-99:lerp(4.2,0,k**2.2);g.position.set(g.userData.x,.10,z);g.visible=v>=0;g.rotation.set(v<0?0:.5*(1-k),(i-1.5)*-.03,0);if(v>=.22)hit=Math.max(hit,Math.exp(-(v-.22)*5))})
  const s=[.02*hit*Math.sin(u*80),.02*hit*Math.sin(u*67)];title.glow.value=.42*hit+.35*Math.exp(-Math.max(0,u-2.2)*.9)*(u>2.2)+.03;title.sweep.value=-4+(u-3.1)*3.2;title.cam.position.set(Math.sin((u-4)*.10)*.75+s[0],.05+s[1],lerp(5.9,5.25,sm(u/8)));title.cam.lookAt(0,.02,0);title.key.intensity=3.4;title.scene.environmentIntensity=1.55;e.solid(title.scene,title.cam,to)
  for(let i=0;i<4;i++){const v=u-.5-i*.5;if(v>0&&v<1.6)particles(e,to,'t'+i,420,{c0:[4,2,.7],c1:[3,1,.25],burst:1.5,org:[(i-1.5)*.43,.05,0],t:v,life:1.6,size:.007,stretch:2,gain:1.6*(1-v/1.6),seed:i})}
  particles(e,to,'ti',700,{...EMBER,t:u+3})
  wipe(e);const g=e.g,q=out((u-2.5)/.9);if(q>0){g.save();g.globalAlpha=q;g.textAlign='center';g.textBaseline='middle';g.font='44px Cinzel';g.letterSpacing=lerp(38,19,q)+'px';g.shadowColor='#000';g.shadowBlur=14;g.fillStyle=gold(g,H*.755,44);g.fillText('LEGENDS OF LONGGE',W/2+9,H*.755);g.restore()}
  line(e,'持续制作中 · 敬请期待',u-3.6,{len:9,size:30,y:H*.865,gap:.42,pace:.05});e.letters(to,1.2)}},
]
const NZ=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`
const dcam=(fov,p,l)=>{const c=new T.PerspectiveCamera(fov,AR,.1,200);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld();return c}
/** A hero's name in brushwork, struck down character by character. */
function name(e,id,u,x,{size=270,y=H*.43,len=9,c='#ffcf8a'}={}){
 const [n,r]=ART[id],g=e.g;if(u<0)return
 for(const [i,ch] of [...n].entries()){const k=out5((u-i*.13)/.3);if(k<=0)continue;const cx=x*W+(i-(n.length-1)/2)*size*1.02;g.save();g.globalAlpha=sm(k*1.4)*px((len-u)/.25);g.translate(cx,y);const z=1+1.1*(1-k);g.scale(z,z);g.rotate((1-k)*.1*(i?1:-1));g.font=size+'px Brush';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#000';g.shadowBlur=26;g.fillStyle=gold(g,0,size);g.fillText(ch,0,0);g.shadowBlur=0;g.restore()}
 const q=out((u-.45)/.5);if(q>0){g.save();g.globalAlpha=q*px((len-u)/.25);g.font=size*.135+'px SongB';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#000';g.shadowBlur=10;g.fillStyle=c;g.letterSpacing=size*.075+'px';g.fillText(r,x*W+size*.037,y+size*.72);const lw=size*1.02*q;g.fillRect(x*W-lw-size*.42,y+size*.715,lw*.55,2);g.fillRect(x*W+lw*.45+size*.42,y+size*.715,lw*.55,2);g.restore()}
}
export function post(t,on){
 const p={}
 if(t<1.6)p.black=1-sm(t/1.6)
 if(t>=PORT-.1&&t<BELL){p.lift=[.0,.008,.02];p.gain=[.95,1,1.08]}
 if(t>=TOLL&&t<TOLL+.6){p.flash=.35*(1-(t-TOLL)/.6)**2;p.zoom=.45*Math.exp(-(t-TOLL)*5)}
 if(t>=BELL-.12&&t<BELL+.35)p.black=t<BELL?1:1-(t-BELL)/.35
 if(t>ROAR&&t<ROAR+1.6){const u=t-ROAR;p.zoom=.8*Math.exp(-u*2.2);p.ca=.004*Math.exp(-u)}
 if(t>=HERO-.12&&t<HERO)p.black=1
 if(t>=HERO&&t<HERO+.8)p.black=1-sm((t-HERO)/.8)
 for(let i=0;i<5;i++){const u=t-L0-i;if(u>=0&&u<.3){p.flash=(i===4?1.15:.5)*(1-u/.3)**2;p.zoom=(i===4?1:.5)*(1-u/.3)**2}}
 for(const c of CUTS){const u=t-c;if(u>=0&&u<.26){const k=(1-u/.26)**2;p.flash=Math.max(p.flash||0,.40*k);p.zoom=Math.max(p.zoom||0,.45*k)}}
 if(t>=MO&&t<MO+8){p.gain=[1.03,1.0,.96];p.flashC=[1,.92,.7]}
 if(t>=DA&&t<DA+8){p.gain=[.95,1,1.07];p.flashC=[.75,.9,1.1];p.streakC=[.45,.7,1.1]}
 for(const c of [MO+3.5,DA+3.5]){const u=t-c;if(u>-.12&&u<.4)p.flash=1.5*(u<0?1+u/.12:(1-u/.4)**2)}
 if(t>=HIT&&t<HIT+2.2){const u=t-HIT;p.zoom=Math.max(.7*Math.exp(-u*5),u>.6?.9*Math.exp(-Math.abs(u-.75)*4):0);p.flash=.8*Math.exp(-u*7)+1.7*Math.exp(-(((u-.78)/.17)**2));p.ca=.004*Math.exp(-u)}
 if(t>=HIT+1&&t<TE)p.expo=lerp(1,.80,sm(t-HIT-1));if(t>=TE&&t<TI){p.expo=.92;if(t<TE+.5)p.flash=1.1*(1-(t-TE)/.5)**2}
 if(t>=TI&&t<TI+2.4){for(let i=0;i<4;i++){const u=t-TI-.5-i*.5;if(u>=0&&u<.25)p.flash=.35*(1-u/.25)**2}}
 if(t>LENGTH-1.3)p.black=sm((t-LENGTH+1.3)/1.2)
 return p
}
const CUTS=[LP,LP+1.8,MO,MO+1,MO+5.3,DA,DA+1,DA+5.3,...Array.from({length:8},(_,i)=>OT+i),...Array.from({length:8},(_,i)=>UL+i*.5),...Array.from({length:8},(_,i)=>WO+i*1.0),LO,RA,RA+3,RA+6]
