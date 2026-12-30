/** 第三卷 · 第四声和第五声: eight short films for levels 31 to 40.
 *   snow      the first time on the ridge: an evening that never ended
 *   inn       the innkeeper who takes hours for a bed
 *   mute      the fourth keeper, who once said no and was not heard
 *   thaw      afterwards: the bell speaks, the snow stops, the sand appears
 *   dune      the first time in the desert: the sun that will not set
 *   peddler   the man who buys other people's yesterdays
 *   sands     the fifth keeper turns the glass once more
 *   eighth    afterwards: the last grain, and the page that was torn out
 * No bell is heard before `thaw`: up here they are all buried. */
import {motes,glowAt,shade,px,out,sin,cos,PI,tau,smooth,sweep} from '../film.js'
import {lit,veil,stand,ripple,disc,title} from './isles.js'

const rnd=(i,n)=>{const s=sin(i*127.1+n*311.7)*43758.5453;return s-Math.floor(s)}
/** Snow in three depths. t may run slower than the film, or stand still. */
const snowfall=(g,t,W,H,{n=150,wind=.05,fall=.17,a=.85,seed=0}={})=>{
 g.save();g.fillStyle='#eef5ff'
 for(let i=0;i<n;i++){
  const near=rnd(i,seed+1)**3,v=.55+.6*rnd(i,seed+2)+near*1.6,x=((rnd(i,seed+3)+wind*v*t+.012*sin(t*(.6+rnd(i,4))+i))%1+1)%1,y=((rnd(i,seed+5)+fall*v*t)%1+1)%1,r=H*(.0016+.0024*rnd(i,seed+6)+near*.010)
  g.globalAlpha=a*(near>.4?.24:.75);g.beginPath();g.ellipse(x*W,y*H,r*(1+Math.abs(wind)*2.4),r,Math.atan2(fall,wind)*.3,0,tau);g.fill()
 }
 g.restore()
}
/** Sand that streams over the ground from left to right. */
const sandblow=(g,t,W,H,{n=46,a=.34,top=.35,c='#ffd9a0',speed=1}={})=>{
 g.save();g.lineCap='round'
 for(let i=0;i<n;i++){const y=top+(1-top)*rnd(i,1),v=(.25+.5*rnd(i,2))*speed*(.5+y),x=((rnd(i,3)+v*t)%1.3)-.15,l=(.05+.10*rnd(i,4))*W,Y=(y+.012*sin(t*1.7+i))*H;const e=g.createLinearGradient(x*W-l,0,x*W,0);e.addColorStop(0,shade(c,0));e.addColorStop(.7,shade(c,a*rnd(i,5)));e.addColorStop(1,shade(c,0));g.strokeStyle=e;g.lineWidth=H*(.0014+.0036*rnd(i,6)*y);g.beginPath();g.moveTo(x*W-l,Y);g.quadraticCurveTo(x*W-l/2,Y-H*.006,x*W,Y);g.stroke()}
 g.restore()
}
/** A ring that closes instead of opening: sound being taken away. */
const hush=(g,film,u,v,d,s,wide=.5)=>{
 g.save()
 for(let i=0;i<3;i++){const q=px((s-i*.22)/1.6);if(q<=0||q>=1)continue
  const [x,y,k]=film.place(u,v,d),r=(1-smooth(q))*wide*k;g.beginPath();g.ellipse(x,y,r,r*.42,0,0,tau);g.strokeStyle=shade('#bfe6ff',.55*sin(q*PI));g.lineWidth=film.H*.004;g.stroke()}
 g.restore()
}
const lamp=(g,film,u,v,d,size,a,c='#ff9a3c')=>{if(a<=0)return;const [x,y,k]=film.place(u,v,d);g.save();g.globalCompositeOperation='lighter';glowAt(g,c,x,y,k*size,a*.75);glowAt(g,'#ffe6b4',x,y,k*size*.3,a);g.restore()}

// ------------------------------------------------------------ 雪停过的傍晚
const SB=6.2,SC=12.4,SEND=20
export const snow={
 title:'雪停过的傍晚',part:'第三卷',length:SEND,
 frame:t=>px(t/1.2),flash:veil(SEND,[SB,SC]),jolts:[{at:SC+3.2,len:1,power:.004}],
 shots:[
  {at:0,len:SB,ease:k=>k,art:'land52_3_0',cam:sweep([.60,.52,.62],[.40,.36,.78]),off:sweep([.014,.008],[-.014,-.006]),dolly:sweep(.02,.20),fire:.9,bloom:.34,gain:[.94,.94,1.02],fog:[.42,.50,.66,.55],
   over(g,u,f){snowfall(g,u,f.W,f.H,{wind:.07})}},
  {at:SB,len:SC-SB,art:'map52',cam:sweep([.20,.70,.46],[.46,.48,.88]),off:sweep([-.014,.014],[.012,-.012]),dolly:sweep(.05,.2),fire:.7,bloom:.28,gain:[.88,.90,1.02],fog:t=>[.50,.57,.72,.9-.35*smooth(px((t-SB)/5))],
   over(g,u,f){snowfall(g,u+30,f.W,f.H,{wind:.03,n:190,seed:20})}},
  {at:SC,len:SEND-SC,art:'map52',cam:sweep([.795,.215,.34],[.755,.235,.50]),off:sweep([.012,-.012],[-.012,.012]),dolly:sweep(.2,.02),fire:.6,bloom:.34,gain:[.82,.90,1.08],lift:[.002,.008,.02],fog:[.42,.52,.72,.7],
   over(g,u,f){
    // The bell in the ice tries, and all that comes of it is a shudder.
    const s=u-3.2;if(s>0&&s<1.4){const [x,y,k]=f.place(.79,.235,.5);g.save();g.globalCompositeOperation='lighter';glowAt(g,'#9fd4ff',x,y,k*.07,.6*(1-s/1.4));g.restore()}
    snowfall(g,u+60,f.W,f.H,{wind:.045,n:170,seed:40})
   }}
 ],
 captions:[
  {at:.9,len:2.3,text:'这里的傍晚，停了很多年。'},
  {at:3.6,len:2.1,text:'雪一直下，没有停过。'},
  {at:SB+.9,len:2.2,text:'灯都亮着，没有人出门。'},
  {at:SB+3.4,len:2.3,text:'谁也想不起，昨天是什么样。'},
  {at:SC+.7,len:2.6,text:'有人把一口钟，埋进了雪里。'},
  title(SC+3.8,3.5,'霜钟雪岭')
 ],
 score(s,t){
  s.wind(t,7,.26,420,260,{flat:true});s.wind(t+.5,6,.10,1500,900,{flat:true});s.pad(t+.2,6.2,[98,146.8,174.6,233.1],.042)
  s.wind(t+SB-.3,6.8,.24,260,460,{flat:true});s.pad(t+SB-.1,6.4,[87.3,130.8,174.6,207.7],.045)
  for(const [i,f] of [698,622,523,466].entries())s.tone(t+SB+1+i*1.15,f,2,.028,{attack:.01,type:'triangle'})
  s.wind(t+SC-.3,8,.3,220,340,{flat:true});s.pad(t+SC-.1,7.6,[73.4,110,146.8,174.6],.05)
  s.boom(t+SC+3.2,.5);s.wind(t+SC+3.2,.5,.2,500,120,{attack:.01})   // struck, and it does not ring
 }
}

// ---------------------------------------------------------------- 雪夜掌柜
const NB=5.6,NEND=14.6,STOVES=[[.135,.500,.62],[.497,.283,.40],[.858,.535,.62]]
export const inn={
 title:'雪夜掌柜',part:'雪下驿站',length:NEND,cast:['filmhost'],
 frame:t=>px(t/1.2),flash:veil(NEND,[NB]),jolts:[{at:NB+6.1,len:.8,power:.004}],
 shots:[
  {at:0,len:NB,ease:k=>k,art:'land54',cam:sweep([.32,.74,.46],[.70,.30,.50]),off:sweep([-.014,.01],[.014,-.01]),dolly:sweep(.02,.22),bloom:.2,gain:[.80,.86,1.06],lift:[.002,.006,.018],fog:[.46,.55,.72,1.1],
   over(g,u,f){lamp(g,f,.93,.07,.3,.10,.7*smooth(px((u-1.5)/2.2))*(.9+.1*sin(u*9)));snowfall(g,u*1.6,f.W,f.H,{wind:.24,fall:.13,n:230,a:.95})}},
  {at:NB,len:NEND-NB,art:'land56',cam:sweep([.5,.46,.96],[.455,.44,.60]),off:sweep([0,.014],[0,-.012]),dolly:sweep(0,.18),fire:t=>.2+1.0*px((t-NB-.6)/2.4),bloom:t=>.14+.28*px((t-NB-.6)/2.4),
   gain:t=>{const k=px((t-NB-.4)/2.6);return [.34+.62*k,.42+.46*k,.66+.32*k]},fog:[.24,.30,.44,.45],
   over(g,u,f){
    for(const [i,[x,y,d]] of STOVES.entries())lamp(g,f,x,y,d,.085,px((u-.6-i*.7)/.4)*(.8+.12*sin(u*8+i*2)))
    const at=stand(g,f,'filmhost',.415,.535,.55,.20,{a:smooth(px((u-1.2)/1.3)),feet:.845,dark:.42-.2*px((u-1.2)/3)})
    lit(g,at,.239,.154,'#a9d8ff',.2,(.34+.05*sin(u*3))*px((u-1.6)/1.2));lit(g,at,.606,.402,'#ffb877',.24,.2*px((u-1.6)/1.2))
    snowfall(g,u+20,f.W,f.H,{wind:.03,fall:.10,n:90,a:.6})
   }}
 ],
 captions:[
  {at:.8,len:2.1,text:'风雪路走到头，有一盏灯。'},
  {at:3.2,len:1.9,text:'是一家不打烊的客栈。'},
  {at:NB+1.7,len:1.8,by:'掌柜',text:'外头雪大，进来坐。'},
  {at:NB+3.8,len:2.1,by:'掌柜',text:'住店不收钱，只收时辰。'},
  title(NB+6.1,2.7,'雪夜掌柜')
 ],
 score(s,t){
  s.wind(t,6.2,.42,380,680,{flat:true});s.wind(t,6,.16,1600,1100,{flat:true});s.pad(t+.2,5.4,[73.4,110,146.8],.04)
  s.wind(t+NB-.2,9,.09,220,320,{flat:true});s.pad(t+NB-.1,8.8,[110,164.8,220,261.6],.045)
  for(let i=0;i<3;i++)s.wind(t+NB+.6+i*.7,.7,.14,900,320,{attack:.02})                      // three stoves catch
  for(let i=0;i<9;i++)s.tone(t+NB+3.7+i*.19,1300+90*(i%3),.06,.055,{attack:.002,type:'triangle'})   // beads of the abacus
  s.boom(t+NB+6.1,.45);s.pad(t+NB+6.1,2.6,[55,82.4,130.8],.05)
 }
}

// ---------------------------------------------------------------- 哑钟守
const MB=6.4,MEND=17,TREES=[[.185,.29,.3],[.50,.15,.2],[.695,.27,.3],[.485,.42,.5],[.13,.50,.5],[.915,.47,.5],[.575,.75,.8]]
export const mute={
 title:'哑钟守',part:'第四座钟楼',length:MEND,cast:['filmmute'],
 frame:t=>px(t/1.2),flash:veil(MEND,[MB]),jolts:[{at:MB+7.3,len:1,power:.006}],
 shots:[
  {at:0,len:MB,ease:k=>k,art:'land59',cam:sweep([.62,.30,.46],[.44,.44,.62]),off:sweep([.014,.008],[-.014,-.008]),dolly:sweep(.02,.24),fire:.7,sway:.4,bloom:.32,gain:[.86,.92,1.06],fog:[.30,.38,.54,.5],
   over(g,u,f){
    // Every branch glints with little bells that swing and say nothing.
    g.save();g.globalCompositeOperation='lighter'
    for(const [i,[x,y,d]] of TREES.entries())for(let j=0;j<7;j++){const a=rnd(i*9+j,1)*tau,r=.012+.045*rnd(i*9+j,2),[X,Y,k]=f.place(x+cos(a)*r*.8+.0022*sin(u*2.1+j+i),y+sin(a)*r,d);glowAt(g,'#bfe0ff',X,Y,k*.007,.35+.45*Math.max(0,sin(u*1.7+j*1.9+i)));}
    g.restore();snowfall(g,u,f.W,f.H,{wind:.05,n:120})
   }},
  {at:MB,len:MEND-MB,art:'land60',cam:sweep([.5,.44,.92],[.495,.47,.60]),off:sweep([0,.014],[0,-.012]),dolly:sweep(0,.18),fire:.5,bloom:.28,gain:t=>{const k=px((t-MB-7.3)/.5);return [.62-.14*k,.74-.10*k,1.04-.04*k]},lift:[.002,.006,.018],fog:[.20,.28,.42,.6],
   over(g,u,f){
    // When his name comes up the snow hangs still: nobody makes a sound.
    const hold=7.3,still=u<hold?u:hold+(u-hold)*.04
    const at=stand(g,f,'filmmute',.489,.565,.6,.24,{a:smooth(px((u-.5)/1.6)),feet:.86,dark:.44-.14*px((u-1)/5)})
    lit(g,at,.259,.352,'#a9e4ff',.17,(.4+.06*sin(u*2.4))*px((u-1.4)/1.2))
    hush(g,f,.489,.55,.6,u-hold+.9,.52);snowfall(g,still+40,f.W,f.H,{wind:.03,fall:.12,n:150,seed:9})
   }}
 ],
 captions:[
  {at:.9,len:2.2,text:'树上挂着的，都是名字。'},
  {at:3.6,len:2.3,text:'风再大，也没有一口出声。'},
  {at:MB+1.3,len:2.1,text:'很久以前，他说过一句“不”。'},
  {at:MB+4.0,len:2.3,text:'声音太小，没有人听见。'},
  title(MB+7.4,2.9,'哑钟守')
 ],
 score(s,t){
  s.wind(t,6.6,.28,320,520,{flat:true});s.pad(t+.2,6.2,[92.5,138.6,185,220],.042)
  s.wind(t+MB-.2,7.2,.26,260,180,{flat:true});s.pad(t+MB-.1,7.1,[69.3,103.8,138.6,164.8],.05);for(let i=0;i<5;i++)s.heart(t+MB+1.4+i*1.15,.2)
  s.rise(t+MB+5.6,1.6,.14);s.tone(t+MB+7.3,58,2.6,.3,{to:40,attack:.02})                      // and then nothing
 }
}

// ---------------------------------------------------------------- 钟响雪停
const TB=6.8,TC=13.4,TEND=21.4,RING=2.8
export const thaw={
 title:'钟响雪停',part:'第四座钟楼',length:TEND,music:'p0',
 frame:t=>px(t/1.2),flash:t=>t>=RING&&t<RING+.6?{a:.5*(1-(t-RING)/.6),c:'#e8f4ff'}:veil(TEND,[TB,TC],1.2,1.6)(t),jolts:[{at:RING,len:1.3,power:.008},{at:TC+3.6,len:.8,power:.003}],
 shots:[
  {at:0,len:TB,ease:k=>k,art:'land60',cam:sweep([.5,.30,.62],[.5,.25,.44]),off:sweep([0,.012],[0,-.012]),dolly:sweep(0,.2),fire:.8,bloom:t=>.26+.3*Math.exp(-Math.max(0,t-RING))*px((t-RING+.1)*9),gain:t=>{const k=smooth(px((t-RING)/3));return [.68+.24*k,.80+.14*k,1.06]},fog:[.24,.32,.46,.5],shock:{at:RING,power:1.7,from:[.5,.5]},
   over(g,u,f){
    // Everyone's hands at once; then each flake stops where it is.
    for(let i=0;i<8;i++){const a=PI*(.08+.84*i/7);lamp(g,f,.5-cos(a)*.17,.30+sin(a)*.09,.5,.018,px((u-.3-i*.22)/.3)*(1-px((u-RING)/1.4)),i%2?'#ffb25c':'#8fd0ff')}
    ripple(g,f,.505,.235,.4,u-RING,{wide:.6,c:'#cfeaff',flat:.6});ripple(g,f,.505,.235,.4,u-RING-1.5,{wide:.6,c:'#ffe0a8',flat:.6})
    const s=u-RING,go=s<0?u:RING+(1-Math.exp(-s*1.6))/1.6;snowfall(g,go,f.W,f.H,{wind:.06,n:170,a:.9-.25*px((u-RING-2)/2)})
   }},
  {at:TB,len:TC-TB,art:'map52',cam:sweep([.62,.30,.56],[.5,.5,.94]),off:sweep([.012,-.012],[-.012,.012]),dolly:sweep(.18,.02),fire:.8,water:.6,bloom:.34,rays:sweep(0,.05),light:[.2,.05],
   gain:t=>{const k=smooth(px((t-TB-.8)/4.2));return [.74+.38*k,.80+.20*k,1.05-.13*k]},lift:t=>{const k=smooth(px((t-TB-.8)/4.2));return [.020*k,.012*k,.012*(1-k)]},fog:t=>[.62,.62,.68,.8*(1-px((t-TB)/5))+.1],
   over(g,u,f){ripple(g,f,.79,.17,.5,u-.9,{wide:.5,c:'#ffe6b8'});motes(g,u,f.W,f.H,{n:70,c:['#ffffff','#ffe9c0'],rise:.05,drift:.02,a:.8,seed:21})}},
  {at:TC,len:TEND-TC,art:'map53',cam:sweep([.42,.60,.60],[.55,.44,.94]),off:sweep([-.012,.014],[.012,-.012]),dolly:sweep(.04,.2),bloom:.32,gain:[1.0,.94,.88],fog:t=>{const k=smooth(px((t-TC-.2)/3.4));return [.92,.93,.97,4.6*(1-k)**1.5+.2]},shock:{at:TC+3.6,power:.8,from:[.75,.75]},
   over(g,u,f){sandblow(g,u,f.W,f.H,{a:.3*px((u-2)/2)});motes(g,u+30,f.W,f.H,{n:40,c:['#ffe0a4','#ffc27c'],rise:.03,drift:.06,a:.6*px((u-1.5)/2)})}}
 ],
 captions:[
  {at:.5,len:2.0,text:'他始终没有开口。'},
  {at:RING+.8,len:2.5,text:'大家替他，敲出了那一声。'},
  {at:TB+.9,len:1.8,text:'雪停了。'},
  {at:TB+3.2,len:2.6,text:'停了很多年的傍晚，过去了。'},
  {at:TC+.8,len:2.5,text:'南边的雪化开，露出一片沙。'},
  title(TC+3.8,3.4,'第四声')
 ],
 score(s,t,b){
  s.wind(t,3.2,.26,260,420,{flat:true});s.pad(t+.1,3,[69.3,103.8,138.6],.04);s.rise(t+.7,2,.16)
  s.boom(t+RING,.55);s.toll(t+RING,.62,104);s.toll(t+RING+1.5,.3,104);s.pad(t+RING+.2,4.4,[104,155.6,207.7,261.6],.045)
  s.pad(t+TB-.1,6.8,[103.8,155.6,207.7,261.6,311.1],.05);if(b.music)s.music(b.music,t+TB,0,TEND-TB,.5,3)
  s.wind(t+TC-.4,5,.28,900,260,{flat:true});s.wind(t+TC+2,6,.14,300,420,{flat:true});s.toll(t+TC+3.8,.34,104);s.boom(t+TC+3.8,.25)
 }
}

// ---------------------------------------------------------------- 沙海日落
const DB=6.6,DC=12.6,DEND=20.4
export const dune={
 title:'沙海日落',part:'第三卷',length:DEND,
 frame:t=>px(t/1.2),flash:veil(DEND,[DB,DC]),jolts:[{at:DC+3.9,len:.8,power:.003}],
 shots:[
  // The sun comes down to the edge, touches it, and stays.
  {at:0,len:DB,ease:k=>k,art:'land53_0_0',cam:sweep([.56,.34,.62],[.64,.36,.72]),off:sweep([-.014,.01],[.014,-.008]),dolly:sweep(0,.18),bloom:.34,rays:.03,light:[.6,.18],gain:[1.0,.95,.90],fog:[.86,.56,.34,.3],
   over(g,u,f){const [x,y]=f.place(.604,.105+.065*out(px((u-.2)/2.6)),0);disc(g,x,y,f.H*.046,u*.25,Math.max(0,1-Math.abs(u-2.9)/.5)*.7,.12);sandblow(g,u,f.W,f.H,{top:.5});motes(g,u,f.W,f.H,{n:40,c:['#ffe0a4','#ffc27c'],rise:.02,drift:.05,a:.6})}},
  {at:DB,len:DC-DB,art:'land53_3_1',cam:sweep([.30,.66,.52],[.52,.70,.62]),off:sweep([-.016,.008],[.016,-.008]),dolly:sweep(.02,.24),bloom:.34,gain:[1.0,.93,.88],fog:[.84,.58,.36,.4],
   over(g,u,f){
    // One grain at a time, and never the last.
    g.save();g.globalCompositeOperation='lighter';for(const [x,y,d] of [[.16,.64,.8],[.42,.60,.8]])for(let i=0;i<9;i++){const q=((u*.9+i/9)%1),[X,Y,k]=f.place(x,y+.075*q*q,d);glowAt(g,'#ffdf9c',X,Y,k*.006,.8*(1-q))}g.restore()
    sandblow(g,u+9,f.W,f.H,{top:.3,a:.4});motes(g,u+14,f.W,f.H,{n:30,c:['#ffe0a4'],rise:.01,drift:.07,a:.5,seed:2})
   }},
  {at:DC,len:DEND-DC,art:'map53',cam:sweep([.36,.44,.48],[.52,.48,.96]),off:sweep([-.012,-.012],[.012,.012]),dolly:sweep(.22,.02),fire:.8,bloom:.3,gain:[1.0,.92,.88],lift:[.012,.004,.006],fog:sweep([.80,.54,.34,.8],[.72,.48,.36,.25]),shock:{at:DC+3.9,power:.8,from:[.7,.78]},
   over(g,u,f){sandblow(g,u+20,f.W,f.H,{top:.2,a:.22,speed:.6});motes(g,u+40,f.W,f.H,{n:44,c:['#ffe0a4','#ff9f5c'],rise:.03,drift:.05,a:.6,seed:7})}}
 ],
 captions:[
  {at:.9,len:2.2,text:'太阳落到这里，就不走了。'},
  {at:3.6,len:2.2,text:'影子，也停在原地。'},
  {at:DB+.9,len:2.0,text:'沙漏翻过来，又翻过去。'},
  {at:DB+3.3,len:2.1,text:'谁也说不清，今天是哪天。'},
  {at:DC+.9,len:2.5,text:'集市上最贵的，是时辰。'},
  title(DC+4.0,3.2,'沉日沙海')
 ],
 score(s,t){
  s.wind(t,7,.2,240,420,{flat:true});s.pad(t+.2,6.6,[82.4,123.5,164.8,196,246.9],.045);s.boom(t+2.9,.3)
  for(const [i,f] of [659,698,659,587,523,494].entries())s.tone(t+DB+.5+i*.85,f,1.5,.036,{attack:.02,type:'triangle'})
  s.wind(t+DB-.2,6.6,.3,1400,800,{flat:true});s.pad(t+DB-.1,6.3,[82.4,123.5,174.6,207.7],.042)
  s.wind(t+DC-.3,8,.22,260,520,{flat:true});s.pad(t+DC-.1,7.8,[73.4,110,146.8,185,220],.05);for(let i=0;i<12;i++)s.heart(t+DC+.4+i*.55,.12);s.boom(t+DC+4,.45)
 }
}

// ---------------------------------------------------------------- 收钟人
const PB=5.6,PEND=15.2
export const peddler={
 title:'收钟人',part:'沙漏集市',length:PEND,cast:['filmpeddler'],
 frame:t=>px(t/1.2),flash:veil(PEND,[PB]),jolts:[{at:PB+6.6,len:.8,power:.004}],
 shots:[
  {at:0,len:PB,ease:k=>k,art:'land53_1_1',cam:sweep([.74,.56,.42],[.62,.50,.60]),off:sweep([.014,.01],[-.014,-.01]),dolly:sweep(.02,.22),fire:1.1,bloom:.46,gain:[.44,.42,.66],lift:[.010,.006,.022],fog:[.20,.18,.32,.6],
   over(g,u,f){for(let i=0;i<26;i++)lamp(g,f,.44+.5*rnd(i,1),.22+.62*rnd(i,2),.6,.012+.012*rnd(i,3),px((u-.2-rnd(i,4)*2.4)/.4)*(.6+.2*sin(u*5+i)),['#ff9a3c','#ffc46a','#6fd0b4'][i%3]);motes(g,u,f.W,f.H,{n:44,c:['#ffb364','#7fe0c0'],rise:.04,drift:.02,a:.6})}},
  {at:PB,len:PEND-PB,art:'land63',cam:sweep([.5,.40,.94],[.495,.44,.58]),off:sweep([0,.014],[0,-.012]),dolly:sweep(0,.18),fire:.9,bloom:.36,gain:t=>{const k=smooth(px((t-PB-.2)/2.6));return [.36+.62*k,.36+.54*k,.42+.50*k]},fog:[.18,.14,.16,.4],
   over(g,u,f){
    const at=stand(g,f,'filmpeddler',.489,.545,.6,.215,{a:smooth(px((u-.6)/1.4)),feet:.85,dark:.46-.18*px((u-1)/4)})
    if(at){g.save();g.globalCompositeOperation='lighter'
     // The rack on his back: each little bell has a yesterday in it.
     for(let i=0;i<7;i++){const x=at[0]+at[2]*[.331,.408,.579,.34,.582,.682,.676][i],y=at[1]+at[3]*[.075,.068,.051,.175,.154,.149,.279][i];glowAt(g,i%2?'#7fe0c0':'#ffcf86',x+sin(u*2+i)*at[2]*.004,y,at[3]*.05,(.35+.5*Math.max(0,sin(u*2.3+i*1.7)))*px((u-1.6)/1))}
     g.restore()}
    motes(g,u+20,f.W,f.H,{n:40,c:['#ffcf8a','#7fe0c0'],rise:.03,drift:.02,a:.5,seed:3})
   }}
 ],
 captions:[
  {at:.8,len:2.0,text:'入了夜，集市才开张。'},
  {at:3.1,len:2.0,text:'有人专收别人的小钟。'},
  {at:PB+1.8,len:2.0,by:'收钟人',text:'丢掉的昨天，我都要。'},
  {at:PB+4.1,len:2.2,by:'收钟人',text:'你身上，还有一刻钟。'},
  title(PB+6.6,2.8,'收钟人')
 ],
 score(s,t){
  s.wind(t,6,.1,300,480,{flat:true});s.pad(t+.1,5.8,[98,146.8,196,233.1],.04)
  for(let i=0;i<12;i++){s.tone(t+.5+i*.4,[330,349,392,349][i%4],.35,.05,{attack:.004,type:'triangle'});if(i%2)s.tone(t+.5+i*.4,92,.16,.12,{to:60,attack:.004})}
  s.wind(t+PB-.2,9.6,.1,200,300,{flat:true});s.pad(t+PB-.1,9.4,[73.4,110,155.6,185],.048)
  for(let i=0;i<14;i++)s.tone(t+PB+1.6+i*.31+.05*rnd(i,1),[1568,1865,2093,2489,2794][i*3%5],.9,.02,{attack:.003})
  s.boom(t+PB+6.6,.45);s.pad(t+PB+6.6,2.8,[55,82.4,116.5],.05)
 }
}

// ---------------------------------------------------------------- 沙时守
const HB=6,HEND=16.4,TURN=3.5
export const sands={
 title:'沙时守',part:'第五座钟楼',length:HEND,cast:['filmsands'],
 frame:t=>px(t/1.2),flash:t=>t>=TURN&&t<TURN+.45?{a:.4*(1-(t-TURN)/.45),c:'#ffe3b0'}:veil(HEND,[HB])(t),jolts:[{at:TURN,len:.7,power:.006},{at:HB+7.2,len:.9,power:.005}],
 shots:[
  {at:0,len:HB,ease:k=>k,art:'land67',cam:sweep([.5,.27,.40],[.5,.25,.30]),off:sweep([-.008,.006],[.008,-.006]),dolly:sweep(0,.2),bloom:.36,gain:[1.0,.92,.86],fog:[.80,.52,.32,.35],shock:{at:TURN,power:1.3,from:[.5,.45]},
   over(g,u,f){
    // The sand runs down; he turns the glass; the sand runs down again.
    const s=u<TURN?u:u-TURN,late=u<TURN?px((TURN-u)/1.2):1,[X,Y,k]=f.place(.4985,.245,.5);g.save();g.globalCompositeOperation='lighter'
    for(let i=0;i<14;i++){const q=(s*1.1+i/14)%1;glowAt(g,'#ffe0a0',X,Y+k*.035*q*q,k*.0042,.9*(1-q)*(rnd(i,1)<late?1:0))}
    g.restore();motes(g,u<TURN?u:2*TURN-u,f.W,f.H,{n:70,c:['#ffe0a4','#ffb364'],rise:-.09,drift:.02,a:.8})
   }},
  {at:HB,len:HEND-HB,art:'land67',cam:sweep([.5,.42,.96],[.455,.43,.58]),off:sweep([0,.014],[0,-.012]),dolly:sweep(0,.18),bloom:.38,rays:.03,light:[.2,.16],gain:[.96,.88,.82],fog:[.72,.46,.30,.4],
   over(g,u,f){
    const back=sin(u*.8)*.6;const at=stand(g,f,'filmsands',.425,.535,.6,.225,{a:smooth(px((u-.4)/1.4)),feet:.865,dark:.36});lit(g,at,.217,.295,'#ff9a3c',.16,.5*px((u-1.2)/1));lit(g,at,.597,.325,'#ffd27c',.22,.3*px((u-1.2)/1))
    for(const [x,y,d] of [[.075,.45,.6],[.94,.43,.6],[.4985,.25,.4]])lamp(g,f,x,y,d,.05,.5+.2*sin(u*2+x*9),'#ffb25c')
    sandblow(g,u+back,f.W,f.H,{top:.45,a:.3});motes(g,u+back*2+30,f.W,f.H,{n:50,c:['#ffe0a4','#ff9f5c'],rise:.03,drift:.04,a:.6,seed:4})
   }}
 ],
 captions:[
  {at:.8,len:2.3,text:'沙子快要漏完的时候，'},
  {at:TURN+.2,len:2.0,text:'他把沙漏翻了过去。'},
  {at:HB+1.1,len:2.5,text:'同一个时辰，过了很多年。'},
  {at:HB+4.6,len:1.9,by:'沙时守',text:'再等一等。'},
  title(HB+7.2,2.8,'沙时守')
 ],
 score(s,t){
  s.wind(t,TURN,.24,2600,2200,{flat:true});s.pad(t+.2,3.4,[82.4,123.5,164.8],.04);for(let i=0;i<8;i++)s.tone(t+.5+i*.38,1900-60*i,.05,.05,{attack:.002,type:'triangle'})
  s.boom(t+TURN,.5);s.rise(t+TURN-.5,.5,.2);s.wind(t+TURN+.2,2.6,.24,2200,2700,{flat:true})
  s.wind(t+HB-.2,10.4,.18,240,360,{flat:true});s.pad(t+HB-.1,10,[69.3,103.8,138.6,174.6,207.7],.05);for(let i=0;i<12;i++)s.tone(t+HB+.6+i*.5,i%2?1500:1750,.05,.045,{attack:.002,type:'triangle'})
  s.boom(t+HB+7.2,.5);s.tone(t+HB+7.2,116.5,3,.12,{to:58,attack:.02})
 }
}

// ---------------------------------------------------------------- 第八页
const FALL=3.4,YB=6.8,YC=9.8,YD=12.8,YE=19.6,YEND=29.4
/** A leaf of the old book, a little askew, drawn in the middle of the screen. */
const leaf=(g,W,H,a,draw)=>{
 const h=H*.62,w=h*1.36;g.save();g.globalAlpha=a;g.translate(W/2,H*.425);g.rotate(-.018)
 const edge=()=>{g.beginPath();g.moveTo(-w/2,-h/2);g.lineTo(w/2,-h/2+h*.006);g.lineTo(w/2-h*.004,h/2);for(let i=0;i<=22;i++)g.lineTo(-w/2+w*.02*(rnd(i,1)-.2),h/2-h*i/22);g.closePath()}
 g.shadowColor='#000000d0';g.shadowBlur=h*.09;g.shadowOffsetY=h*.02;const p=g.createLinearGradient(-w/2,-h/2,w/2,h/2);p.addColorStop(0,'#c9ae7c');p.addColorStop(.45,'#dcc696');p.addColorStop(1,'#a4854f');g.fillStyle=p;edge();g.fill()
 g.shadowColor='#0000';edge();g.clip()
 for(let i=0;i<60;i++){const x=(rnd(i,3)-.5)*w,y=(rnd(i,4)-.5)*h,r=h*(.01+.07*rnd(i,5)**3);g.fillStyle=shade('#6b4a22',.05+.05*rnd(i,6));g.beginPath();g.ellipse(x,y,r,r*.8,rnd(i,7)*3,0,tau);g.fill()}
 const v=g.createRadialGradient(0,0,h*.2,0,0,h*.75);v.addColorStop(0,'#5a3a1600');v.addColorStop(1,'#3a220cb8');g.fillStyle=v;g.fillRect(-w/2,-h/2,w,h)
 g.strokeStyle='#4a2f1455';g.lineWidth=h*.004;g.strokeRect(-w*.44,-h*.45,w*.88,h*.90)
 draw?.(w,h);g.restore()
}
/** A small bell in brown ink; lit, it is gold. */
const inkBell=(g,x,y,r,lit,ink=1)=>{
 g.save();g.translate(x,y);if(lit>0){g.save();g.globalCompositeOperation='lighter';glowAt(g,'#ff9a3c',0,0,r*2.6,.75*lit);g.restore()}
 g.beginPath();g.moveTo(-r*.92,r*.70);g.bezierCurveTo(-r*.60,r*.42,-r*.62,-r*.10,-r*.46,-r*.46);g.bezierCurveTo(-r*.30,-r*.82,r*.30,-r*.82,r*.46,-r*.46);g.bezierCurveTo(r*.62,-r*.10,r*.60,r*.42,r*.92,r*.70);g.closePath()
 g.globalAlpha*=ink;if(lit>0){g.fillStyle=shade('#ffd488',.85*lit);g.fill()}g.strokeStyle=lit>.5?'#7a4a14':'#4a2f14';g.lineWidth=r*.10;g.lineJoin='round';g.stroke();g.beginPath();g.arc(0,-r*.86,r*.15,0,tau);g.moveTo(r*.16,r*.84);g.arc(0,r*.84,r*.16,0,tau);g.stroke();g.restore()
}
export const eighth={
 title:'第八页',part:'第三卷',length:YEND,music:'p0',
 frame:t=>px(t/1.2),flash:t=>t>=FALL&&t<FALL+.6?{a:.5*(1-(t-FALL)/.6),c:'#ffe9c0'}:veil(YEND,[YB,YC,YD,YE],1.2,1.7)(t),jolts:[{at:FALL,len:1.2,power:.007},{at:YB+.7,len:.7,power:.003},{at:YC+.7,len:.7,power:.003},{at:YE+7,len:1,power:.004}],
 shots:[
  {at:0,len:YB,ease:k=>k,art:'land67',cam:sweep([.5,.29,.36],[.5,.33,.60]),off:sweep([.008,-.008],[-.008,.008]),dolly:sweep(.2,.02),bloom:.4,rays:t=>.02+.05*px((t-FALL)/2),light:[.2,.16],gain:t=>{const k=smooth(px((t-FALL)/2.4));return [.92+.10*k,.82+.16*k,.76+.18*k]},fog:[.80,.56,.36,.3],shock:{at:FALL,power:1.6,from:[.5,.45]},
   over(g,u,f){
    // The very last one. It takes its time.
    const q=px((u-1.2)/(FALL-1.2)),[X,Y,k]=f.place(.4985,.215+.085*q**3,.5);if(u<FALL+.5){g.save();g.globalCompositeOperation='lighter';glowAt(g,'#ffcf86',X,Y,k*.022,1-px((u-FALL)/.5));glowAt(g,'#ffffff',X,Y,k*.007,1-px((u-FALL)/.5));g.restore()}
    ripple(g,f,.4985,.30,.5,u-FALL,{wide:.6});motes(g,u,f.W,f.H,{n:60,c:['#ffe0a4','#fff0cc'],rise:.05*px((u-FALL)/1),drift:.02,a:.8})
   }},
  {at:YB,len:YC-YB,art:'map52',cam:sweep([.74,.24,.44],[.72,.26,.52]),dolly:sweep(0,.12),bloom:.36,gain:[1.08,1.0,.94],lift:[.016,.010,.004],fog:[.70,.68,.70,.3],
   over(g,u,f){ripple(g,f,.79,.17,.5,u-.7,{wide:.42,c:'#cfeaff'});motes(g,u,f.W,f.H,{n:40,c:['#ffffff','#ffe9c0'],rise:.05,a:.7})}},
  {at:YC,len:YD-YC,art:'map53',cam:sweep([.72,.24,.44],[.70,.26,.52]),dolly:sweep(0,.12),bloom:.36,gain:[1.06,.98,.92],fog:[.90,.74,.54,.3],
   over(g,u,f){ripple(g,f,.755,.12,.5,u-.7,{wide:.42});motes(g,u+9,f.W,f.H,{n:40,c:['#ffe0a4','#fff0cc'],rise:.05,a:.7})}},
  // The leaf that was torn out: one bell alone, then eight together.
  {at:YD,len:YE-YD,art:'land47',cam:sweep([.5,.45,.60],[.5,.45,.52]),dolly:.1,bloom:.2,blur:1,gain:[.24,.22,.26],fog:[.10,.08,.08,.4],
   over(g,u,f){
    leaf(g,f.W,f.H,smooth(px((u-.2)/.9)),(w,h)=>{
     const all=px((u-3.6)/.3);for(let i=0;i<8;i++){const a=-PI/2+i*tau/8,alone=i===0?px((u-1.4)/.4)*(1-px((u-3.1)/.4)):0;inkBell(g,cos(a)*w*.33,sin(a)*h*.33-h*.01,h*.072,Math.max(alone,all*px((u-3.6-i*.05)/.3)*(.85+.15*sin(u*3+i))))}
     g.globalCompositeOperation='lighter';glowAt(g,'#ff9a3c',0,-h*.02,h*.42,.34*all);g.globalCompositeOperation='source-over'
    });motes(g,u+20,f.W,f.H,{n:36,c:['#ffd9a0'],rise:.03,a:.55,seed:5})}},
  // And the roll that somebody left behind. One name has been called too often.
  {at:YE,len:YEND-YE,ease:k=>k,art:'land47',cam:sweep([.5,.45,.52],[.5,.45,.60]),dolly:.1,bloom:.14,blur:1,gain:[.18,.19,.26],fog:[.06,.07,.10,.4],
   over(g,u,f){
    leaf(g,f.W,f.H,smooth(px((u-.2)/.9)),(w,h)=>{
     const from=.6,row=8,col=22;g.lineCap='round'
     for(let i=0;i<row*col;i++){const s=u-from-i*.023;if(s<=0)continue
      // Tallies in fives, the way a shopkeeper counts.
      const x=-w*.40+w*.80*((i%col+.5)/col),y=-h*.36+h*.40*((i/col|0)/(row-1)),r=h*.017;g.strokeStyle=shade('#3b2410',.8*px(s/.2));g.lineWidth=h*.0042
      g.beginPath();for(const [a,b,c,d] of [[-1,-1,1,-1],[0,-1,0,1],[0,0,.8,0],[-.7,0,-.7,1],[-1,1,1,1]]){g.moveTo(x+a*r,y+b*r);g.lineTo(x+c*r,y+d*r)}g.stroke()}
     // The name itself: ink that ran, long ago, and no letter left of it.
     const k=smooth(px((u-4.6)/1.4));if(k>0)for(let i=0;i<44;i++){const x=(rnd(i,11)-.5)*w*.52,y=h*.24+(rnd(i,12)-.5)*h*.11+sin(x*.05)*h*.008,r=h*(.018+.036*rnd(i,13));g.fillStyle=shade('#23150a',.26*k);g.beginPath();g.ellipse(x,y,r*1.7,r*(.7+.4*rnd(i,14)),rnd(i,15)-.5,0,tau);g.fill();if(i%5===0){g.fillStyle=shade('#23150a',.38*k);g.fillRect(x-h*.003,y,h*.006,h*(.05+.11*rnd(i,16))*k)}}
    })
    const q=u-7;if(q>0){const [x,y]=[f.W/2,f.H*.57];g.save();g.globalCompositeOperation='lighter';glowAt(g,'#6f9cf0',x,y,f.H*.7,.22*Math.exp(-q*.8));g.restore()}
    motes(g,u+50,f.W,f.H,{n:30,c:['#9fc4ff'],rise:-.02,a:.45,seed:6})}}
 ],
 captions:[
  {at:.9,len:2.2,text:'最后一粒沙，落下去了。'},
  {at:YB+.6,len:2.0,text:'第四声。'},
  {at:YC+.6,len:2.0,text:'第五声。'},
  {at:YD+1.3,len:2.2,text:'一人敲第十三下，是借。'},
  {at:YD+4.0,len:2.3,text:'八人同敲，是还。'},
  {at:YE+1.2,len:2.6,text:'有个名字，被点了几千次。'},
  {at:YE+4.4,len:2.3,text:'墨迹糊住了，看不清。'},
  title(YE+7,2.7,'第八页')
 ],
 score(s,t,b){
  s.wind(t,FALL,.16,2400,1500,{flat:true});s.pad(t+.2,3.2,[82.4,123.5,164.8],.035);s.tone(t+FALL-.05,1980,1.4,.06,{attack:.003})
  s.boom(t+FALL,.5);s.toll(t+FALL,.6,116.5);s.pad(t+FALL+.2,3.6,[116.5,174.6,233.1,293.7],.045)
  s.toll(t+YB+.7,.46,104);s.toll(t+YC+.7,.46,116.5);s.pad(t+YB,6,[103.8,155.6,207.7,261.6],.045);if(b.music)s.music(b.music,t+YB,0,YE-YB,.45,3)
  s.toll(t+YD+1.4,.16,155.6);for(let i=0;i<8;i++)s.toll(t+YD+3.6+i*.05,.075,[92,104,116.5,138.6,155.6,185,207.7,233.1][i])
  s.wind(t+YE-.3,10,.2,160,240,{flat:true});s.pad(t+YE-.1,9.4,[55,82.4,110,130.8],.05);for(let i=0;i<34;i++)s.wind(t+YE+.7+i*.115,.09,.12,2600,1500,{attack:.01,q:2})
  for(let i=0;i<4;i++)s.heart(t+YE+4.2+i*.9,.22);s.boom(t+YE+7,.5);s.toll(t+YE+7,.24,46)
 }
}
