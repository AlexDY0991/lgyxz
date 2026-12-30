/** 第二卷 · 坠星群岛: four short films for levels 21 to 30.
 *   ebb       the first time on the islands: the sea of clouds drains away
 *   watch     up on the watch tower: the man who will not let the night end
 *   keeper    the clock face: whoever strikes the thirteenth
 *   dawn      afterwards: the tide comes in, and a fourteenth stroke answers
 * Who the keeper is stays unsaid here, in words and in pictures (until 60). */
import {playable,heroes} from '../core.js'
import {sweep,motes,glowAt,shade,vert,px,out,sin,cos,PI,tau,smooth} from '../film.js'
import {textFace} from '../ink.js'

export const NIGHT={gain:[.72,.82,1.06],lift:[.004,.010,.026]}
/** Black at both ends, and a dip to black at every cut listed. */
export const veil=(length,cuts=[],into=1.2,outof=1.3)=>t=>{
 if(t<into)return {a:1-smooth(t/into),c:'#000000'}
 if(t>length-outof)return {a:smooth((t-length+outof)/(outof-.1)),c:'#000000'}
 for(const at of cuts)if(Math.abs(t-at)<.45)return {a:1-Math.abs(t-at)/.45,c:'#000000'}
}
/** A light he carries, at a share of his picture. */
export const lit=(g,at,u,v,c,r,a)=>{if(!at)return;g.save();g.globalCompositeOperation='lighter';glowAt(g,c,at[0]+at[2]*u,at[1]+at[3]*v,at[3]*r,a);g.restore()}
/** A painted figure (public/film*.webp), feet on a point of the painting. He
 * is drawn larger than a man would be there: this is his entrance. */
const LARGE={filmhost:.98,filmkeeper:1.24,filmkeeperface:1.06,filmmute:1.14,filmpeddler:1.08,filmsands:1.18}
export const stand=(g,film,key,u,v,d,tall,{a=1,feet=.92,dark=.35}={})=>{
 const im=film.cast?.get(key);if(!im||a<=0)return null
 const [x,y,s]=film.place(u,v,d),h=tall*s*(LARGE[key]||1.3),w=h*im.width/im.height
 g.save();g.globalAlpha=a*.62
 // His own shadow keeps him on the floor.
 g.translate(x,y);g.scale(1,.34);const r=w*.52,f=g.createRadialGradient(0,0,0,0,0,r);f.addColorStop(0,'#000000d0');f.addColorStop(1,'#00000000');g.fillStyle=f;g.fillRect(-r,-r,r*2,r*2);g.restore()
 g.save();g.globalAlpha=a;g.filter='brightness('+(1.12-dark*.72)+')';g.drawImage(im,x-w/2,y-h*feet,w,h);g.restore()
 return [x-w/2,y-h*feet,w,h]
}
/** Rings of sound that open on the floor round a point of the painting. */
export const ripple=(g,film,u,v,d,s,{wide=.5,c='#ffd38c',n=3,flat=.42}={})=>{
 if(s<=0||s>2)return
 const [x,y,k]=film.place(u,v,d);g.save();g.globalCompositeOperation='lighter'
 for(let i=0;i<n;i++){const q=px((s-i*.15)/1.4);if(q<=0||q>=1)continue
  g.beginPath();g.ellipse(x,y,out(q)*wide*k,out(q)*wide*k*flat,0,0,tau);const a=.42*(1-q)**1.4;for(const [w,b] of [[.022,.16],[.009,.35],[.0028,1]]){g.strokeStyle=shade(c,a*b);g.lineWidth=film.H*w*(1-.6*q);g.stroke()}}
 g.restore()
}
/** The sun of the old books: a disc with rays, which leaps a little at a stroke. */
export const disc=(g,x,y,r,t,beat=0,cold=0)=>{
 g.save();g.globalCompositeOperation='lighter'
 glowAt(g,'#ff7030',x,y,r*(5.6+1.6*beat),(.6+.3*beat)*(1-.72*cold));glowAt(g,'#ffcf86',x,y,r*2.4,.8-.5*cold)
 for(let i=0;i<24;i++){const a=i*tau/24+t*.05,l=r*(i%2?1.75:2.25)*(1+.25*beat);g.beginPath();g.moveTo(x+cos(a-.05)*r*1.15,y+sin(a-.05)*r*1.15);g.lineTo(x+cos(a)*l,y+sin(a)*l);g.lineTo(x+cos(a+.05)*r*1.15,y+sin(a+.05)*r*1.15);g.fillStyle=shade('#ffd98a',.55*(1-.8*cold));g.fill()}
 g.globalCompositeOperation='source-over';g.beginPath();g.arc(x,y,r,0,tau);const d=g.createRadialGradient(x-r*.2,y-r*.2,r*.1,x,y,r);d.addColorStop(0,cold>.5?'#f3e4c8':'#fffbe6');d.addColorStop(1,cold>.5?'#a08a68':'#ffc65c');g.fillStyle=d;g.fill();g.restore()
}
/** The gold name a film ends on. */
export const title=(at,len,text,by)=>({at,len,text,by,size:.12,y:.83,gap:.4,pace:.06,gold:true,glow:'#ff9a3c'})

// ---------------------------------------------------------------- 云海退潮
// 柳行歌 sings three lines while the sun moves one notch at every stroke; at the
// third stroke it does not move. Then the clouds drain and the islands are there.
const EA=0,EB=8.2,EC=14.2,EEND=20.6,STROKES=[1.5,3.9,6.3],SEAT=[.285,.475,.235,.25]
const seat=i=>{const a=PI+i/12*PI;return [SEAT[0]+cos(a)*SEAT[2],SEAT[1]+sin(a)*SEAT[3]]}
const sunAt=t=>3+out(px((t-STROKES[0])/.7))+out(px((t-STROKES[1])/.7))
const daylight=t=>{const k=smooth(px((t-STROKES[2])/.9));return k}
export const ebb={
 title:'云海退潮',part:'第二卷',length:EEND,music:'p0',
 frame:t=>px(t/1.2),flash:veil(EEND,[EB,EC]),
 jolts:[{at:STROKES[2],len:.9,power:.004},{at:EC+2.6,len:.8,power:.003}],
 shots:[
  {at:EA,len:EB,ease:k=>k,art:'land40_0_0',cam:sweep([.38,.37,.72],[.40,.36,.64]),off:sweep([-.012,.01],[.012,-.008]),dolly:sweep(0,.16),bloom:.16,
   gain:t=>{const k=daylight(t);return [.80-.42*k,.68-.24*k,.60-.02*k]},lift:t=>{const k=daylight(t);return [.012-.008*k,.008,.010+.02*k]},sat:t=>1.05-.3*daylight(t),
   fog:[.60,.46,.36,.45],shock:{at:STROKES[2],power:.9,from:[.32,.36]},
   over(g,u,f){
    const now=sunAt(u),cold=daylight(u),k=smooth(px((u-.3)/1.2))
    g.save();g.globalAlpha=k
    // Twelve places in the sky, one for every stroke of the day.
    g.beginPath();for(let i=0;i<=48;i++){const [x,y]=f.place(...seat(i/4),0);i?g.lineTo(x,y):g.moveTo(x,y)}
    g.strokeStyle=shade('#ffe9bd',.34-.16*cold);g.lineWidth=Math.max(1,f.H*.003);g.stroke()
    for(let i=0;i<=12;i++){const [x,y]=f.place(...seat(i),0),lit=i<=now+.02;g.beginPath();g.arc(x,y,f.H*(lit?.0088:.0068),0,tau);g.fillStyle=lit?shade('#fff1c9',1-.5*cold):shade('#5b4a34',.75);g.fill();g.strokeStyle=shade('#ffe9bd',.7);g.lineWidth=1;g.stroke()}
    const [x,y]=f.place(...seat(now),0),r=f.H*.044;let beat=0;for(const s of STROKES)if(u>s)beat=Math.max(beat,1-(u-s)/.9)
    disc(g,x,y,r,u,beat,cold)
    g.restore()
    for(const s of STROKES)if(u>s&&u<s+1.3){const q=(u-s)/1.3;g.save();g.globalCompositeOperation='lighter';g.beginPath();g.arc(x,y,r*(1.4+out(q)*7),0,tau);g.strokeStyle=shade(s===STROKES[2]?'#a9c8ff':'#ffe0a0',.5*(1-q)**1.5);g.lineWidth=(1-q)*6+1;g.stroke();g.restore()}
    motes(g,u,f.W,f.H,{n:34,c:['#ffe0a4','#ffc27c'],rise:.02,drift:.04,a:.55*(1-.6*cold)})
   }},
  // The whole archipelago, under cloud; then the cloud runs out like a tide.
  {at:EB,len:EC-EB,art:'map40',cam:sweep([.36,.72,.56],[.52,.46,.92]),off:sweep([-.014,.02],[.01,-.016]),dolly:sweep(.05,.2),water:.45,bloom:.28,gain:[.96,.91,.90],
   fog:t=>{const k=smooth(px((t-EB-.3)/4.6));return [.80,.80,.84,5.2*(1-k)**1.6+.35]},
   over(g,u,f){motes(g,u+20,f.W,f.H,{n:30,c:['#ffe7bb','#cfe4ff'],rise:.015,drift:.05,a:.5,seed:3})}},
  // One tower that is on no map.
  {at:EC,len:EEND-EC,art:'land40_3_0',cam:sweep([.42,.64,.72],[.345,.33,.58]),off:sweep([.02,.012],[-.016,-.008]),dolly:sweep(0,.26),water:.3,fire:1.1,bloom:.42,gain:[.86,.93,1.05],lift:[.004,.012,.024],
   fog:sweep([.55,.66,.80,1.1],[.42,.54,.70,.5]),shock:{at:EC+2.6,power:1.1,from:[.42,.42]},
   over(g,u,f){ripple(g,f,.30,.40,.9,u-2.6,{wide:.42,flat:.8});motes(g,u+40,f.W,f.H,{n:40,c:['#cfe4ff','#ffe2ae'],rise:-.012,drift:.03,a:.55,seed:5})}}
 ],
 captions:[
  {at:STROKES[0]-.1,len:2.2,by:'柳行歌 唱',text:'钟敲一下，太阳走一格。'},
  {at:STROKES[1]-.1,len:2.2,by:'柳行歌 唱',text:'敲满十二下，就过完一天。'},
  {at:STROKES[2]-.1,len:1.75,by:'柳行歌 唱',text:'有个人，多敲了一下。'},
  {at:EB+1.1,len:2.1,text:'那天早上，云海退了。'},
  {at:EB+3.4,len:2.3,text:'底下，是一片沉了很久的岛。'},
  {at:EC+.5,len:2.0,text:'有一座钟楼，地图上没有。'},
  title(EC+2.7,3.4,'坠星群岛')
 ],
 score(s,t,b){
  s.wind(t,8.6,.13,300,520,{flat:true});s.pad(t+.2,6.4,[110,164.8,220,277.2],.045)
  s.toll(t+STROKES[0],.24,110);s.toll(t+STROKES[1],.24,110);s.boom(t+STROKES[2],.3);s.toll(t+STROKES[2],.34,82)
  s.pad(t+STROKES[2]+.1,3,[82.4,98,123.5],.045)
  s.wind(t+EB-.6,6.6,.3,760,220,{flat:true});s.pad(t+EB,6.4,[98,146.8,196,246.9,293.7],.045);s.rise(t+EB+.2,2.8,.07)
  if(b.music)s.music(b.music,t+EB,0,EEND-EB,.5,3)
  s.wind(t+EC-.2,6.4,.16,260,620,{flat:true});s.toll(t+EC+2.6,.42);s.boom(t+EC+2.6,.26)
 }
}

// ---------------------------------------------------------------- 更夫
const WA=0,WB=6.2,WC=13.4,WEND=20,GONGS=[WB+.7,WB+1.7,WB+2.7,WB+3.7,WB+4.7]
// The five lanterns of 更楼 in the painting (src/world.js, zone 43), and depth.
const LAMPS=[[.1955,.413,.55],[.3535,.172,.42],[.6575,.187,.42],[.8080,.413,.55],[.4790,.648,.95]]
const lampsLit=t=>GONGS.reduce((n,at)=>n+px((t-at)/.5),0)/5
export const watch={
 title:'更夫',part:'失钟镇',length:WEND,cast:['filmwatch'],
 frame:t=>px(t/1.2),flash:veil(WEND,[WB,WC]),
 jolts:GONGS.map(at=>({at,len:.3,power:.002})),
 shots:[
  // Supper time, in every house at once.
  {at:WA,len:WB,art:'land41',cam:sweep([.70,.70,.44],[.50,.42,.56]),off:sweep([.016,.012],[-.012,-.01]),dolly:sweep(0,.2),fire:1.1,water:.9,bloom:.46,gain:[1.04,.96,.98],
   fog:[.16,.24,.34,.55],over(g,u,f){motes(g,u,f.W,f.H,{n:40,c:['#ffcf8a','#ffb364'],rise:.035,drift:.02,a:.6})}},
  // Five strokes, five lanterns.
  {at:WB,len:WC-WB+.02,art:'land43',cam:sweep([.5,.36,1],[.5,.27,.74]),off:sweep([0,.014],[0,-.01]),dolly:sweep(0,.18),fire:t=>.2+1.1*lampsLit(t),water:.6,shore:.12,bloom:t=>.12+.36*lampsLit(t),
   gain:t=>{const k=lampsLit(t);return [.20+.84*k,.27+.67*k,.46+.52*k]},lift:[.002,.006,.016],fog:[.10,.16,.26,.6],
   over(g,u,f){
    const t=u+WB,at=stand(g,f,'filmwatch',.455,.33,.5,.135,{a:smooth(px((u-.2)/1.1)),dark:.6-.25*lampsLit(t)})
    lit(g,at,.825,.318,'#ff9a3c',.3,.34*px((u-.8)/1))
    g.save();g.globalCompositeOperation='lighter'
    for(const [i,[x,y,d]] of LAMPS.entries()){const s=t-GONGS[i];if(s<=0)continue;const [X,Y,k]=f.place(x,y,d),a=px(s/.35)*(1+.7*Math.exp(-s*3))*(.62+.05*sin(t*7+i*2));glowAt(g,'#ff9a3c',X,Y,k*.105,a*.8);glowAt(g,'#ffe2a6',X,Y,k*.036,a)}
    g.restore();for(const at of GONGS)ripple(g,f,.5,.30,.5,t-at,{wide:.34,n:1,c:'#ffc987'})
    motes(g,u+30,f.W,f.H,{n:34,c:['#ffcf8a','#9fc4ff'],rise:.02,drift:.02,a:.5,seed:4})
   }},
  // He speaks, and behind him the wave has not come down.
  {at:WC,len:WEND-WC,art:'land43',cam:sweep([.5,.25,.62],[.485,.215,.50]),off:sweep([.008,.01],[-.008,-.008]),dolly:sweep(.02,.24),fire:1.2,water:1,shore:.12,bloom:.42,gain:[.94,.93,1.02],fog:[.10,.16,.26,.5],
   over(g,u,f){
    const at=stand(g,f,'filmwatch',.455,.33,.5,.14,{dark:.34})
    lit(g,at,.825,.318,'#ff9a3c',.42,.42+.04*sin(u*8))
    motes(g,u+50,f.W,f.H,{n:40,c:['#9fc4ff','#ffcf8a'],rise:.03,drift:.02,a:.55,seed:6})
   }}
 ],
 captions:[
  {at:.9,len:2.3,text:'家家亮着灯，饭刚端上桌。'},
  {at:3.5,len:2.3,text:'这一晚，已经过了很多年。'},
  {at:WB+1.2,len:2.6,text:'有人每晚上楼，敲同一面锣。'},
  {at:WC+.5,len:1.8,by:'更夫',text:'别告诉他们。'},
  {at:WC+2.4,len:2.1,by:'更夫',text:'他们以为，明天会来。'},
  title(WC+4.55,1.95,'无名更夫')
 ],
 score(s,t){
  const gong=(at,v)=>{for(const [m,a,sec] of [[1,.5,3.4],[1.47,.34,2.8],[2.09,.26,2.1],[2.56,.18,1.5],[3.9,.1,.8]])s.tone(at,138*m,sec,v*a,{attack:.012,to:136*m});s.wind(at,.16,v*.6,2400,700,{attack:.003})}
  s.wind(t,6.6,.1,240,420,{flat:true});s.pad(t+.1,6.3,[130.8,196,261.6,329.6],.04)
  for(const at of [1.3,1.62,4.1,4.42])s.tone(t+at,760,.13,.11,{attack:.002,type:'triangle',to:610})     // the night clapper
  s.pad(t+WB-.2,7.4,[65.4,98,130.8,155.6],.045);for(const [i,at] of GONGS.entries())gong(t+at,.30+.03*i)
  s.wind(t+WC-.3,6.8,.24,150,380,{flat:true});s.pad(t+WC-.2,6.6,[58.3,87.3,116.5,138.6],.05);for(let i=0;i<5;i++)s.heart(t+WC+.4+i*1.0,.22)
  s.boom(t+WC+4.6,.42);gong(t+WC+4.6,.5)
 }
}

// ---------------------------------------------------------------- 第八守钟人
const KA=0,KB=5.4,COUNT=KB+.9,GAP=.46,KC=COUNT+GAP*12+.35,KEND=KC+6.6
// The thirteen places of the clock face (src/world.js, zone 47), as shares.
const NOTCHES=[[446,190],[533,206],[617,231],[668,261],[688,313],[643,374],[530,415],[351,415],[247,375],[205,315],[226,262],[281,227],[354,208]].map(([x,y])=>[x/900,y/600])
const mark=(g,film,i,a,c='#ffc46a',big=1)=>{const [x,y]=NOTCHES[i],[X,Y,k]=film.place(x,y,.3+y*.6);g.save();g.globalCompositeOperation='lighter';glowAt(g,c,X,Y,k*.052*big,a,k*.026*big);glowAt(g,'#fff3cf',X,Y,k*.017*big,a,k*.010*big);g.restore()}
// Where each name rises, by its place in the list; none near another.
const CALLED=[[.83,.30],[.13,.24],[.73,.44],[.28,.40],[.90,.52],[.10,.52],[.70,.22],[.21,.62],[.80,.64],[.37,.70],[.94,.20]]
export const keeper={
 title:'第八守钟人',part:'第八座钟楼',length:KEND,cast:['filmkeeper','filmkeeperface'],
 frame:t=>px(t/1.2),
 flash:t=>t>=KC-.12&&t<KC+.55?{a:t<KC?1+(t-KC)/.12:.85*(1-(t-KC)/.55),c:'#ffe3b0'}:veil(KEND,[KB])(t),
 jolts:[{at:KC,len:1.4,power:.009}],
 shots:[
  // A wave that has not fallen for many years. Nothing in this shot moves but us.
  {at:KA,len:KB,ease:k=>k,art:'land47',cam:sweep([.16,.14,.34],[.45,.135,.44]),off:sweep([-.012,.004],[.012,-.004]),dolly:sweep(0,.22),bloom:.44,...NIGHT,fog:[.08,.13,.22,.35],
   over(g,u,f){motes(g,8,f.W,f.H,{n:80,c:['#cfe4ff','#9fc4ff'],rise:.05,size:.9,a:.75,seed:12})}},
  {at:KB,len:KC-KB,art:'land47',cam:sweep([.5,.40,.94],[.5,.43,.62]),off:sweep([0,.014],[0,-.012]),dolly:sweep(0,.16),fire:.8,bloom:.36,...NIGHT,fog:[.08,.13,.22,.5],
   over(g,u,f){
    const n=(u+KB-COUNT)/GAP
    for(let i=0;i<12;i++)if(n>i){const s=(n-i)*GAP;mark(g,f,i,.55+.45*Math.exp(-s*4),'#ffc46a',1+.7*Math.exp(-s*5));if(s<.9)ripple(g,f,.5,.505,.6,s*1.6,{wide:.2,n:1})}
    const at=stand(g,f,'filmkeeper',.5,.55,.62,.19,{a:smooth(px((u-.1)/1)),feet:.885,dark:.4})
    lit(g,at,.58,.291,'#7fc4ff',.16,.45*px((u-.8)/1))
    motes(g,u+60,f.W,f.H,{n:40,c:['#cfe4ff','#ffe2ae'],rise:.01,drift:.01,a:.5,seed:14})
   }},
  // The thirteenth. The names of everybody we know go up like sparks.
  {at:KC,len:KEND-KC,ease:k=>1-(1-k)**2,art:'land47',cam:sweep([.5,.465,.70],[.5,.455,.60]),off:sweep([0,-.01],[0,.01]),dolly:sweep(.24,.06),fire:1.5,water:1,shore:.14,bloom:.42,gain:[.92,.88,.98],lift:[.012,.008,.018],fog:[.18,.12,.12,.35],
   shock:{at:KC,power:1.6,from:[.5,.55]},
   over(g,u,f){
    for(let i=0;i<13;i++)mark(g,f,i,i===12?1:.6*px(1-u/2.6),i===12?'#ff8a3c':'#ffc46a',i===12?1.7+.12*sin(u*5):1)
    ripple(g,f,.5,.505,.6,u,{wide:.62})
    g.save();g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ff9a3c'
    for(const [i,id] of playable.entries()){
     const s=u-.5-i*.17,q=px(s/2.9);if(s<=0||q>=1)continue
     const [nx,ny]=CALLED[i],x=f.W*nx,y=f.H*(ny+.20-.24*out(q)),size=f.H*(.046+.011*(i%3))
     g.globalAlpha=sin(q*PI)*.85;g.shadowBlur=size*.6;g.font='600 '+size+'px '+textFace;g.fillStyle='#ffe2ad';g.fillText(heroes[id-1].name,x,y)
    }
    g.restore()
    const at=stand(g,f,'filmkeeperface',.5,.55,.62,.19,{feet:.885,dark:.5})
    lit(g,at,.5,.32,'#ff9a3c',.8,.24*Math.exp(-u*.6)+.05);lit(g,at,.579,.301,'#7fc4ff',.16,.5+.1*sin(u*3))
    motes(g,u*1.6+80,f.W,f.H,{n:80,rise:.16,size:1.1,a:.9,seed:16})
   }}
 ],
 captions:[
  {at:.9,len:1.9,text:'浪，停在半空。'},
  {at:3.0,len:2.1,text:'它停在这里，很多年了。'},
  {at:KB+1.1,len:2.4,text:'楼上的人，每晚都在数钟。'},
  {at:KB+3.8,len:2.2,text:'一下，又一下。他不敢停。'},
  {at:KC+.6,len:2.3,text:'第十三下，他开始点名。'},
  title(KC+3.3,3,'第八守钟人')
 ],
 score(s,t){
  s.pad(t+.2,5.4,[61.7,92.5,123.5,185],.04);s.tone(t+.3,1480,5,.012,{flat:true});s.tone(t+.3,1487,5,.012,{flat:true})   // held breath
  s.wind(t+KB-.2,KC-KB,.12,180,320,{flat:true});s.pad(t+KB-.2,KC-KB+.2,[55,82.4,110,130.8],.05)
  for(let i=0;i<12;i++)s.toll(t+COUNT+i*GAP,.10+.012*i,92);s.rise(t+KC-2.4,2.35,.28)
  s.boom(t+KC,.6);s.toll(t+KC,.5,69);s.wind(t+KC+.1,6,.34,160,520,{flat:true});s.pad(t+KC+.2,6.2,[51.9,77.8,103.8,123.5],.055)
  for(let i=0;i<11;i++)s.tone(t+KC+.5+i*.17,[523,622,784,932][i%4],1.6,.022,{attack:.02,type:'triangle'})
  s.boom(t+KC+3.3,.42);s.toll(t+KC+3.3,.28,46)
 }
}

// ---------------------------------------------------------------- 第十四下
const DA=0,DB=7,DC=13.2,DD=20,TOLL14=DD+3.1,DEND=DD+8
/** The last child: a short coat, a tuft of hair, a lantern, one arm up. Only
 * a dark shape, with the lantern on one side of it and the sea on the other. */
const child=(g,x,y,h,t,a,lamp)=>{
 const wave=sin(t*5.4)*.38,sway=sin(t*2.7)*.008,at=(u,v)=>[x+(u+sway*-v*1.4)*h,y+v*h]
 const limb=(w0,w1,p,q)=>{const [ax,ay]=at(...p),[bx,by]=at(...q),n=Math.atan2(by-ay,bx-ax)+PI/2,c=cos(n)*h,s=sin(n)*h;g.beginPath();g.moveTo(ax+c*w0,ay+s*w0);g.lineTo(bx+c*w1,by+s*w1);g.arc(bx,by,w1*h,n,n+PI,true);g.lineTo(ax-c*w0,ay-s*w0);g.arc(ax,ay,w0*h,n+PI,n,true);g.fill()}
 const blob=(...p)=>{g.beginPath();g.moveTo(...at(...p[0]));for(const q of p.slice(1))g.bezierCurveTo(...at(q[0],q[1]),...at(q[2],q[3]),...at(q[4],q[5]));g.closePath();g.fill()}
 const body=()=>{
  limb(.062,.05,[-.055,-.25],[-.06,-.05]);limb(.062,.05,[.06,-.25],[.075,-.05])
  blob([-.125,0],[-.14,-.07,-.02,-.09,-.005,0]);blob([.02,0],[.02,-.09,.13,-.08,.15,0])
  // Coat, a little wider on the windward side.
  blob([-.085,-.655],[-.15,-.60,-.17,-.38,-.215,-.215],[-.10,-.165,.10,-.165,.225,-.225],[.18,-.38,.15,-.60,.085,-.655],[.03,-.69,-.03,-.69,-.085,-.655])
  limb(.052,.040,[-.105,-.60],[-.205,-.45]);limb(.040,.032,[-.205,-.45],[-.235,-.33])
  const e=[.205,-.735],w=[e[0]+.05+.13*sin(wave),e[1]-.17*cos(wave)];limb(.052,.042,[.095,-.60],e);limb(.042,.030,e,w);g.beginPath();g.arc(...at(...w),.036*h,0,tau);g.fill()
  limb(.045,.045,[0,-.67],[0,-.72]);g.beginPath();g.ellipse(...at(0,-.815),.112*h,.122*h,0,0,tau);g.fill()
  // Hair: a bowl of it, and the tuft.
  blob([-.125,-.80],[-.15,-.95,-.05,-.965,0,-.96],[.06,-.965,.15,-.94,.122,-.80],[.09,-.86,-.09,-.86,-.125,-.80]);blob([-.02,-.94],[-.06,-1.03,.04,-1.05,.055,-1.01],[.03,-1.0,.035,-.97,.03,-.94])
 }
 g.save();g.globalAlpha=a
 g.save();g.translate(x,y);g.scale(1,.3);const r=h*.42,s=g.createRadialGradient(0,0,0,0,0,r);s.addColorStop(0,'#000000c0');s.addColorStop(1,'#00000000');g.fillStyle=s;g.fillRect(-r,-r,2*r,2*r);g.restore()
 const edge=g.createLinearGradient(x-h*.25,0,x+h*.25,0);edge.addColorStop(0,'#d98a45');edge.addColorStop(.38,'#1a1614');edge.addColorStop(.6,'#1b2a3c');edge.addColorStop(1,'#7fb2e2')
 g.fillStyle=edge;body()
 g.translate(0,h*.008);g.scale(1,1);const deep=g.createLinearGradient(x-h*.22,0,x+h*.22,0);deep.addColorStop(0,'#3a2413');deep.addColorStop(.35,'#0b0b10');deep.addColorStop(1,'#0a121c');g.fillStyle=deep
 g.save();g.translate(x,y);g.scale(.965,.985);g.translate(-x,-y);body();g.restore()
 const [lx,ly]=at(-.24,-.235);g.fillStyle='#2a1a0c';g.fillRect(lx-h*.028,ly-h*.055,h*.056,h*.012);g.fillRect(lx-h*.028,ly+h*.043,h*.056,h*.012)
 g.globalCompositeOperation='lighter';g.globalAlpha=a*lamp;g.fillStyle='#ffcf86';g.beginPath();g.ellipse(lx,ly,h*.036,h*.046,0,0,tau);g.fill();g.globalAlpha=a;glowAt(g,'#ff9a3c',lx,ly,h*.72,lamp*.7);glowAt(g,'#ffe9b8',lx,ly,h*.15,lamp*.9);g.restore()
}
const flood=t=>t<DB?.16+.62*px((t-.6)/(DB-.6)):.70+.24*px((t-DB)/(DC-DB))
export const dawn={
 title:'第十四下',part:'第二卷',length:DEND,music:'p0',
 frame:t=>px(t/1.2),flash:t=>t>=TOLL14&&t<TOLL14+.5?{a:.4*(1-(t-TOLL14)/.5),c:'#ffe3b0'}:veil(DEND,[DB,DC,DD],1.2,1.6)(t),
 jolts:[{at:TOLL14,len:1.1,power:.005}],
 shots:[
  // The tide he held back for so long, and the lamps going under one by one.
  {at:DA,len:DB,ease:k=>k,art:'land41',cam:sweep([.42,.34,.62],[.55,.52,.72]),off:sweep([-.012,.012],[.012,-.01]),dolly:sweep(0,.18),fire:.7,water:1,bloom:.42,tide:flood,gain:[.98,.95,1.02],fog:[.14,.22,.34,.6],
   over(g,u,f){motes(g,u,f.W,f.H,{n:56,c:['#ffcf8a','#9fd0ff'],rise:.09,drift:.02,a:.75})}},
  // The last of them turns round and waves.
  {at:DB,len:DC-DB,art:'land41',cam:sweep([.805,.835,.30],[.79,.842,.25]),off:sweep([-.006,.004],[.006,-.004]),dolly:sweep(0,.12),fire:.8,water:1,bloom:.4,tide:flood,gain:[.72,.82,1.02],lift:[.004,.010,.022],fog:[.16,.26,.38,.55],
   over(g,u,f){
    const gone=smooth(px((u-4.1)/1.5)),[x,y,k]=f.place(.7655,.878,.62)
    child(g,x,y,k*.052,u,smooth(px(u/.6))*(1-gone),1-gone)
    // What is left of him goes up as light.
    g.save();g.globalCompositeOperation='lighter'
    for(let i=0;i<34;i++){const r=n=>{const s=sin(i*91.7+n*37.3)*9241.7;return s-Math.floor(s)},s=u-4.1-r(1)*1;if(s<=0)continue;const q=px(s/2.4);glowAt(g,i%3?'#ffd48c':'#a8d0ff',x+(r(2)-.5)*k*.04+sin(s*2+i)*k*.006,y-k*.052*r(3)-s*k*(.02+.03*r(4)),k*.0036*(1+r(5)),(1-q)*.95)}
    g.restore();motes(g,u+12,f.W,f.H,{n:30,c:['#a8d0ff','#ffd48c'],rise:.05,drift:.02,a:.5,seed:2})
   }},
  // Morning, and the arrow that says so.
  {at:DC,len:DD-DC,art:'land40_0_0',cam:sweep([.42,.40,.66],[.38,.34,.74]),off:sweep([.012,-.008],[-.012,.012]),dolly:sweep(.12,.02),bloom:sweep(.2,.26),rays:sweep(0,.05),light:[.10,.14],
   gain:t=>{const k=smooth(px((t-DC-.2)/4.2));return [.26+.70*k,.34+.50*k,.56+.18*k]},sat:.92,lift:[.006,.008,.018],fog:sweep([.26,.31,.46,1.3],[.70,.54,.40,.3]),
   over(g,u,f){
    const rise=smooth(px((u-.3)/4.6)),[sx,sy]=f.place(.15,.46-.23*rise,0);g.save();g.globalAlpha=rise;disc(g,sx,sy,f.H*.05,u);g.restore()
    const q=(u-3.2)/1.7;if(q>0&&q<1.25){
     const [ax,ay]=f.place(.80,.74,.5),[bx,by]=f.place(.24,.17,0),at=p=>[ax+(bx-ax)*p,ay+(by-ay)*p-sin(p*PI)*f.H*.12]
     g.save();g.globalCompositeOperation='lighter';g.lineCap='round'
     for(let i=0;i<30;i++){const p=q-i*.012;if(p<0||p>1)continue;const [x,y]=at(p),[z,w]=at(Math.max(0,p-.02));g.strokeStyle=shade('#ffe9a8',(1-i/30)**1.6);g.lineWidth=f.H*.009*(1-i/34);g.beginPath();g.moveTo(x,y);g.lineTo(z,w);g.stroke()}
     if(q<1){const [x,y]=at(q);glowAt(g,'#ffd27a',x,y,f.H*.13,1);glowAt(g,'#ffffff',x,y,f.H*.028,1)}else{const [x,y]=at(1);glowAt(g,'#fff0c0',x,y,f.H*.5*(q-1)*4,1-(q-1)*4)}
     g.restore()}
    motes(g,u+24,f.W,f.H,{n:44,c:['#ffe7b0','#ffc987'],rise:.03,drift:.04,a:.7*rise,seed:8})
   }},
  // The empty clock face. One place has not closed.
  {at:DD,len:DEND-DD,ease:k=>k,art:'land47',cam:sweep([.5,.42,.80],[.43,.35,.52]),off:sweep([.006,.012],[-.006,-.01]),dolly:sweep(0,.2),fire:.35,water:.6,shore:.14,bloom:.3,gain:[.58,.68,.92],lift:[.003,.008,.02],fog:[.10,.15,.24,.55],shock:{at:TOLL14,power:1.2,from:[.42,.34]},
   over(g,u,f){
    const t=u+DD;for(let i=0;i<12;i++)mark(g,f,i,.5*(1-smooth(px((u-.3-i*.13)/.6))))
    mark(g,f,12,(.55+.12*sin(u*2.4))*px(u/.8)+(t>TOLL14?.5*Math.exp(-(t-TOLL14)*1.2):0),'#ff9a3c',1.35+(t>TOLL14?1.6*Math.exp(-(t-TOLL14)*1.6):0))
    ripple(g,f,...NOTCHES[12],.5,t-TOLL14,{wide:.5});motes(g,u+70,f.W,f.H,{n:40,c:['#ffd9a0','#9fc4ff'],rise:.015,drift:.015,a:.5,seed:10})
   }}
 ],
 captions:[
  {at:.9,len:2.3,text:'潮水来了，没有人跑。'},
  {at:3.7,len:2.7,text:'他们关好门，互相道了别。'},
  {at:DB+1,len:3,text:'最后一个孩子，回头挥了挥手。'},
  {at:DC+.7,len:2.2,text:'天亮了，比从前都长。'},
  {at:DC+3.4,len:2.5,text:'黎晓射出今天的第一箭。'},
  {at:DD+.6,len:2.2,text:'可是有一格，没有合上。'},
  title(TOLL14+.2,3.3,'第十四下')
 ],
 score(s,t,b){
  s.wind(t,7.4,.36,150,520,{flat:true});s.wind(t+1.2,6,.16,900,380,{flat:true});s.pad(t+.2,7,[73.4,110,146.8,174.6,220],.045);s.boom(t+.7,.26)
  s.wind(t+DB-.3,6.6,.16,340,240,{flat:true});s.pad(t+DB-.1,6.5,[87.3,130.8,174.6,220,261.6],.042)
  for(const [i,f] of [659,784,880,784,659,587].entries())s.tone(t+DB+.9+i*.62,f,1.7,.045,{attack:.006,type:'triangle'})   // the tune that never got to its last line
  s.pad(t+DC-.2,7,[98,146.8,196,246.9,293.7],.05);s.rise(t+DC+.2,3.2,.08);s.slash(t+DC+3.15,.22);s.tone(t+DC+3.2,1174,2.4,.04,{to:1568,attack:.02})
  if(b.music)s.music(b.music,t+DC,0,DD-DC+.4,.55,2.4)
  s.wind(t+DD,7.4,.1,200,300,{flat:true});s.toll(t+TOLL14,.4,69);s.boom(t+TOLL14,.24);s.pad(t+TOLL14+.2,4.6,[69.3,103.8,138.6,207.7],.045)
 }
}
export const marks={ebb:{EA,EB,EC,STROKES},watch:{WA,WB,WC,GONGS},keeper:{KA,KB,KC,COUNT},dawn:{DA,DB,DC,DD,TOLL14}}
