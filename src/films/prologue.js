/** 序章《第十三声》: the dusk that will not end, the bell, the dragon, the friends. */
import {heroes} from '../core.js'
import {sweep,motes,glowAt,shade,vert,poly,px,out,sin,PI,smooth} from '../film.js'
import {textFace} from '../ink.js'
import {either} from '../tongue.js'

const BEAT=.4878,CARD=3*BEAT                    // 123 beats a minute, as in m2
// The first six shots are moving pictures (public/film, made from the same
// paintings); each keeps its painted version for when the video cannot load.
const A=0,B=5.6,C=11.2,TOLL=C+3.9,D=17.1,E=22.1,EYE=E+1.2,F=27.7,ROAR=F+3.5,HUSH=F+5.05,G=HUSH+1.9,SOLO=G+5*CARD,WALL=SOLO+5*BEAT,END=WALL+5.4
const face={1:[.56,.17],2:[.41,.26],3:[.585,.21],4:[.525,.17],7:[.62,.25],8:[.55,.26],9:[.49,.24],10:[.58,.24],11:[.5,.2],12:[.48,.25],13:[.52,.3]}
// 茉莉 and 大柒 come last of the pairs, right before 龙哥.
const pairs=[[2,13],[12,3],[10,4],[7,11],[9,8]]
const NIGHT={gain:[.5,.62,.98],lift:[.008,.014,.035]}

/** A portrait in a slanted window that slams in from its own side. */
const panel=(id,side,wait)=>({art:'hero'+id,wait,take:.36,sway:1.15,fire:.3,bloom:.2,expo:.94,face:face[id],phase:id*3,
 slide:(k,all)=>{
  const mid=side*.247+.5,x=mid+side*(1-k)*.55
  return {mid:[x,.5],box:[x-.235,x+.235,.13,.002],cam:[face[id][0]+side*.02*(all-.5),face[id][1]+.095,1.52-.12*all],off:[side*(.026-.052*all),0],dolly:.06+.16*all}
 }})
const plate=(g,u,film,id,side,wait)=>{
 const k=out(px((u-wait)/.36));if(k<=0)return
 const {W,H}=film,h=heroes[id-1],x=W*(.5+side*.247+side*(1-k)*.55),slant=y=>-.13*(y/H-.5)*W
 for(const s of [-1,1]){const e=x+s*.235*W;poly(g,[e+slant(0)-1,0,e+slant(0)+1,0,e+slant(H)+1,H,e+slant(H)-1,H],vert(g,0,H,'#8d6a3a','#ffe9b8','#8d6a3a'))}
 const y=H*.79,q=px((u-wait-.12)/.3),size=H*.105,nx=x+slant(y)
 g.save();g.globalAlpha=q
 g.translate(nx,y+size*.1);g.scale(1,.3);const f=g.createRadialGradient(0,0,0,0,0,W*.19);f.addColorStop(0,'#05070cd8');f.addColorStop(.55,'#05070c8a');f.addColorStop(1,'#05070c00');g.fillStyle=f;g.fillRect(-W*.19,-W*.19,W*.38,W*.38);g.scale(1,1/.3);g.translate(-nx,-y-size*.1)
 g.textAlign='center';g.textBaseline='middle';g.shadowColor='#000';g.shadowBlur=10
 g.font='600 '+size+'px '+textFace;g.letterSpacing=size*.18+'px';g.fillStyle=vert(g,y-size/2,size,'#fffaf0','#f0d6a2');g.fillText(h.name,nx+size*.09+side*(1-q)*30,y-size*.04)
 g.font='600 '+size*.32+'px '+textFace;g.letterSpacing=size*.16+'px';g.fillStyle=h.color;g.fillText(h.role,nx+size*.08-side*(1-q)*30,y+size*.68);g.restore()
}
const pairShot=([l,r],i)=>({at:G+i*CARD,len:CARD+.02,ease:k=>k,panels:[panel(l,-1,0),panel(r,1,BEAT)],
 over(g,u,film){plate(g,u,film,l,-1,0);plate(g,u,film,r,1,BEAT);motes(g,u+i*9,film.W,film.H,{n:26,c:[heroes[l-1].color,heroes[r-1].color],rise:.2,seed:i,a:.8})}})

const nudge={9:-.055,3:-.005,12:-.01}
// Everyone in full: 龙哥 in the middle and widest, 茉莉 and 大柒 at his sides.
// Newcomers go at either end; the outer ones share what is left of their side.
const order=[2,10,7,11,9,1,8,13,4,12,3],MID=order.indexOf(1),wide=i=>[.156,.114][Math.abs(i-MID)]??.3008/((i<MID?MID:order.length-1-MID)-1)
const left=order.map((_,i)=>order.slice(0,i).reduce((a,_,j)=>a+wide(j),.007))
const wall=order.map((id,i)=>{
 const w=wide(i),x=left[i]+w/2,far=Math.abs(i-MID),zoom=[1.62,1.86][far]??2.12
 return {art:'hero'+id,crown:true,wait:far*.07,take:.5,sway:1,bloom:.2,face:face[id],phase:id*3,
  slide:(k,all)=>{const z=zoom-.08*all;return {mid:[x,.5+(i%2?1:-1)*(1-k)*1.1],box:[x-w/2+.0015,x+w/2-.0015,.07,.0012],cam:[face[id][0]+(nudge[id]||0),face[id][1]+.075*z,z],off:[.014-.028*all,0],dolly:.1,gain:far?far>1?[.84,.84,.9]:[.95,.95,.97]:[1.05,1.05,1.05]}}}
})

export const prologue={
 title:'第十三声',length:END,music:'m2',scene:'film1',
 frame:t=>px(t/1.2),
 flash(t){
  if(t<1.6)return {a:1-smooth(t/1.6),c:'#000000'}
  if(t>END-1.3)return {a:smooth((t-END+1.3)/1.2),c:'#000000'}
  if(t>B-.45&&t<B+.55)return {a:1-Math.abs(t-B)/.5,c:'#000000'}
  if(t>=TOLL&&t<TOLL+.5)return {a:.55*(1-(t-TOLL)/.5)}
  if(t>D-.2&&t<D+.6)return {a:t<D?1+(t-D)/.2:1-(t-D)/.6,c:'#000000'}
  if(t>=HUSH-.09&&t<HUSH)return {a:1,c:'#ffb978'}
  for(let i=0;i<5;i++)for(const w of [0,BEAT]){const u=t-G-i*CARD-w;if(u>=0&&u<.16)return {a:(w?.22:.5)*(1-u/.16)}}
  for(const s of [SOLO,WALL]){const u=t-s;if(u>=0&&u<.4)return {a:.85*(1-u/.4)}}
 },
 jolts:[{at:TOLL,len:1.1,power:.007},{at:EYE,len:.7,power:.003},{at:ROAR,len:1.6,power:.008},{at:SOLO,len:.5,power:.008},{at:WALL+.3,len:.5,power:.006},
  ...pairs.flatMap((_,i)=>[{at:G+i*CARD+.08,len:.25,power:.004},{at:G+i*CARD+BEAT+.08,len:.25,power:.004}])],
 shots:[
  // The old high road under a sunset three days long.
  {at:A,len:B,clip:'field',art:'map30',cam:sweep([.44,.62,.74],[.5,.4,.52]),off:sweep([-.01,.024],[.01,-.02]),dolly:sweep(0,.2),fire:.6,water:.8,bloom:.4,sat:.82,
   gain:[1.08,.84,.76],lift:[.045,.02,.045],fog:sweep([.60,.40,.36,.95],[.50,.32,.32,.5]),
   over(g,u,f){motes(g,u,f.W,f.H,{n:44,c:['#ffcf8a','#ff9d5c'],rise:.03,drift:.05,a:.7})}},
  // The port: every clock at midnight.
  {at:B,len:C-B,clip:'port',art:'land08',cam:sweep([.47,.3,.52],[.43,.185,.2]),off:sweep([.012,.012],[-.008,-.008]),dolly:sweep(0,.2),fire:2.6,water:1,bloom:.34,...NIGHT,sat:.92,
   fog:[.10,.15,.27,.85],over(g,u,f){motes(g,u+20,f.W,f.H,{n:30,c:['#9fc4ff','#ffd9a0'],rise:.02,drift:.03,a:.45,seed:3})}},
  // The belfry. Nobody pulls the rope.
  {at:C,len:D-C,clip:'belfry',art:'land03',wall:'filmbelfry',patch:[.31,0,.265,.23995],cam:sweep([.445,.24,.56],[.443,.1,.35]),off:sweep([-.012,.008],[.01,-.004]),dolly:sweep(0,.2),fire:1.3,bloom:.4,rays:.16,light:[.45,-.02],
   swing:t=>t<TOLL-.5?.04*px((t-C)/2):.04+.16*px((t-TOLL+.5)/.5)*Math.exp(-Math.max(0,t-TOLL)*.35),shock:{at:TOLL,power:1.5,from:[.5,.36]},
   gain:[.86,.95,1.05],fog:[.32,.42,.48,.4],over(g,u,f){
    motes(g,u+40,f.W,f.H,{n:46,c:['#cfe4ff','#ffe2ae'],rise:-.012,drift:.015,a:.6,seed:5})
    const s=C+u-TOLL;if(s>0&&s<1.4)for(let i=0;i<3;i++){const q=px((s-i*.13)/1.1);if(q>0&&q<1){g.save();g.globalCompositeOperation='lighter';g.beginPath();g.ellipse(f.W/2,f.H*.36,out(q)*f.W*.62,out(q)*f.W*.4,0,0,7);g.strokeStyle=shade('#ffd38c',.42*(1-q)**1.5);g.lineWidth=(1-q)*9+1;g.stroke();g.restore()}}
   }},
  // Look up.
  {at:D,len:E-D+.1,clip:'eclipse',art:'land27',cam:sweep([.19,.075,.17],[.31,.25,.56]),off:sweep([.012,.012],[-.012,-.01]),dolly:sweep(.12,0),fire:1.6,bloom:.5,sun:[.1785,.0685],gain:[1.12,.92,.86],
   fog:[.12,.04,.05,.5],over(g,u,f){motes(g,u+60,f.W,f.H,{n:60,rise:.05,a:.85,seed:7})}},
  // Old bones, and one of them is not dead.
  {at:E,len:F-E,clip:'dragon',art:'land26',cam:sweep([.46,.29,.42],[.41,.222,.19]),off:sweep([-.012,.008],[.01,-.006]),dolly:sweep(0,.24),fire:1.5,bloom:.35,
   gain:[1.2,1.14,1.12],fog:[.08,.05,.07,.35],eyeAt:[.4065,.231],eye:t=>{const u=t-EYE;return u<0?0:px(u/.12)*(u<.5?1.6-u:1.1+.14*sin(t*5))},
   over(g,u,f){motes(g,u+80,f.W,f.H,{n:70,rise:.08,a:.9,seed:9})}},
  // The throne unfolds its wings.
  {at:F,len:HUSH-F,clip:'throne',ease:k=>k*k,art:'land07',cam:sweep([.6,.3,.72],[.607,.16,.42]),off:sweep([0,.014],[0,-.01]),dolly:sweep(0,.34),fire:sweep(1.6,3.4),bloom:sweep(.45,1.1),
   gain:[1.1,.84,.78],roll:sweep(0,.045),fog:[.14,.05,.05,.4],over(g,u,f){motes(g,u*2.4+99,f.W,f.H,{n:90,rise:.22,size:1.3,seed:11})}},
  ...pairs.map(pairShot),
  // 龙哥 alone, the shield toward us.
  {at:SOLO,len:WALL-SOLO,ease:k=>1-(1-k)**2,panels:[
    {art:'hero1',cam:[.5,.45,1.2],blur:4.6,gain:[.34,.26,.26],bloom:.2,off:[0,0]},
    {art:'hero1',wait:0,take:.3,sway:1.1,fire:.6,bloom:.3,face:face[1],slide:(k,all)=>({mid:[.36-.06*(1-k),.5],box:[-.2,.76,.13,.05],cam:[.53,.255+.03*all,1.3-.14*all],off:[-.026+.052*all,.01],dolly:.08+.2*all})}],
   over(g,u,f){
    const {W,H}=f,q=px((u-.2)/.4),s=H*either(.2,.15),x=W*.795
    motes(g,u+5,W,H,{n:60,rise:.2,a:1,seed:21})
    g.save();g.globalAlpha=q;g.textAlign='center';g.textBaseline='middle';g.shadowColor='#000';g.shadowBlur=16;g.font='600 '+s+'px '+textFace;g.letterSpacing=s*.12+'px'
    g.fillStyle=vert(g,H*.4,s,'#fffaf0','#efc987');g.fillText('龙哥',x+s*.06+(1-out(q))*60,H*.46)
    g.font='600 '+s*either(.21,.3)+'px '+textFace;g.letterSpacing=s*.09+'px';g.fillStyle=heroes[0].color;g.fillText(heroes[0].role,x+s*.05,H*.61);g.restore()
   }},
  // Everyone, and the name.
  {at:WALL,len:END-WALL,ease:k=>k,panels:wall,over(g,u,f){
    const {W,H}=f,q=smooth(px((u-1.1)/1))
    // The name sits below the faces, on its own shade.
    const low=g.createLinearGradient(0,H*.44,0,H*.8);low.addColorStop(0,'rgba(6,6,10,0)');low.addColorStop(1,'rgba(6,6,10,'+.9*q+')');g.fillStyle=low;g.fillRect(0,H*.44,W,H*.56)
    motes(g,u+30,W,H,{n:60,rise:.09,a:.9*q,seed:31})
    if(q<=0)return
    const name=either('龙哥传说','Legends of Longge'),s=H*either(.2,.125)*(1.14-.14*out(px((u-1.1)/2.6))),y=H*.765
    glowAt(g,'#ffb45e',W/2,y,W*.32*q,.3*q,H*.2)
    g.save();g.globalAlpha=q;g.textAlign='center';g.textBaseline='middle';g.font='800 '+s+'px '+textFace;g.letterSpacing=s*.08+'px'
    g.shadowColor='#0a0806';g.shadowBlur=s*.3;g.shadowOffsetY=5;g.fillStyle='#201811';g.fillText(name,W/2+s*.04,y+2)
    g.shadowBlur=0;g.shadowOffsetY=0;g.lineWidth=s*.012;g.strokeStyle='#392a1b';g.strokeText(name,W/2+s*.04,y+1)
    g.fillStyle=vert(g,y-.46*s,.97*s,'#fcf2d3','#d8bd85','#ffefc5','#d3ad6d','#957546');g.fillText(name,W/2+s*.04,y);g.restore()
    // A light runs along the letters once.
    const r=px((u-2)/1.1);if(r>0&&r<1)glowAt(g,'#fff3cf',W*(.25+.5*r),y,s*.5,.5*sin(r*PI),s*.8)
  }}
 ],
 captions:[
  {at:1.5,len:3.8,text:'暮色停在钟鸣原野，已经三天。'},
  {at:B+.7,len:4.2,text:'云冠港的大钟，再没走过一格。'},
  {at:C+.5,len:2.3,text:'可是今夜，风里传来——'},
  {at:TOLL+.35,len:2.6,text:'第十三声钟鸣',size:.125,y:.78,gap:.42,pace:.05,gold:true,glow:'#ff9a3c'},
  {at:D+.6,len:3.7,text:'那是守钟人的警告：抬头，看天。'},
  {at:E+1.6,len:3.5,text:'有巨龙，吞掉了清晨。'},
  {at:HUSH+.1,len:1.78,pace:.05,text:'而有人，应声而来。',y:.5,size:.075}
 ],
 score(s,t,buffers){
  s.wind(t,7.5,.24,240,520,{flat:true});s.pad(t+.1,7.4,[73.4,110,146.8,174.6],.05);s.toll(t+.5,.07,92)
  s.wind(t+B-1,7.5,.16,420,260,{flat:true});s.pad(t+B-.3,6.9,[65.4,98,155.6,196],.05)
  for(let i=0;i<5;i++)s.tone(t+B+.9+i*.9,1900,.07,.09,{attack:.002,type:'triangle'})      // a clock, then none
  s.wind(t+C,3.4,.2,200,900,{flat:true});s.pad(t+C-.4,3.8,[61.7,92.5,123.5],.045);s.rise(t+TOLL-2.2,2.15,.2);s.toll(t+TOLL,.42);s.boom(t+TOLL,.4);s.toll(t+D+1.2,.16,92)
  s.pad(t+D-.4,6,[58.3,87.3,116.5,138.6],.055);for(let i=0;i<10;i++)s.heart(t+D+.7+i*1.02,.26+.03*i)
  s.wind(t+E,5,.2,160,420,{flat:true});s.boom(t+EYE,.45);s.tone(t+EYE,622,2.4,.04,{to:587});s.tone(t+EYE,46,2.2,.2,{type:'sawtooth',to:40,attack:.2})
  s.boom(t+F+.05,.4);s.pad(t+F-.2,4,[55,82.4,110,130.8],.05);s.rise(t+ROAR-1.6,1.6,.2);s.roar(t+ROAR,buffers.scene?.45:.85);s.boom(t+ROAR,.5);
  if(buffers.scene)s.music(buffers.scene,t,0,HUSH-.03,.95,.06);s.rise(t+HUSH-1.5,1.45,.3);s.boom(t+HUSH-.05,.5)
  s.wind(t+HUSH+.1,2,.1,300,700);s.heart(t+HUSH+.75,.4);s.rise(t+G-1,.98,.2)
  if(buffers.music)s.music(buffers.music,t+G,.21+BEAT*8,END-G,1.25,2.4)
  for(let i=0;i<5;i++){s.slash(t+G+i*CARD-.05,.24);s.boom(t+G+i*CARD,.3);s.slash(t+G+i*CARD+BEAT-.05,.2)}
  s.boom(t+SOLO,.5);s.slash(t+SOLO,.3);s.boom(t+WALL,.45);s.slash(t+WALL+.12,.26);s.toll(t+WALL+1.15,.28)
 }
}
export const marks={A,B,C,TOLL,D,E,F,HUSH,G,SOLO,WALL,END}
