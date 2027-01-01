/** 十六套招式: what the two kits of each of the eight friends do. Words and
 * cooldowns are in design.json, the plan in docs/十六流派定稿.md, which hero
 * uses which kit in styles.js. Decided in the room, never on a screen.
 *
 * First kit H01Q…H01X, second K01Q…K01X. A kit may say how hard and how fast
 * it strikes (edge, pace, plain), what it takes (take), and what happens when
 * it lands, is hit or simply stands there (swing, land, hurt, tick). Lasting
 * ground, burning, thorns and moths strike with 'soft' or 'burn', which set
 * off no gear; a skill counts once for each foe. */
import {U,S,dst,dir,step,angleDist} from './core.js'
import {live,inside,unitsIn,closest,ray,at} from './combat.js'
import {STYLES} from './styles.js'
const FIRE='#ff9b5e',EMBER='#ff7a3c',MOON='#ffe4a2',DAWN='#ffd98a',ICE='#a8e6ff',MINT='#8ef6c9',ROSE='#ff9aa8',CORAL='#ff9fc0',LILAC='#dbbaff',GOLD='#ffd98a'
/** One number a kit, to hold it level with what docs/十六流派定稿.md asks for;
 * it scales all its damage. Measured by qa/kits-bench.mjs. */
export const LEVEL={H01:1,K01:1,H07:1,K07:1,H08:1,K08:1,H09:1,K09:1,H10:1,K10:1,H11:1,K11:1,H12:1,K12:1,H13:1,K13:1}
const word=(g,p,text,c=GOLD)=>g.fx('number',p,{text,c,style:'word',who:p.id,source:p.id})
const common=v=>!v.boss&&!v.elite&&!v.chief&&!v.player
const big=v=>!!(v.boss||v.elite||v.chief)
/** Shield blows weigh a share of the armour behind them. */
const plate=p=>p.stat.arm/p.stat.power
const near=(g,p,o,r)=>unitsIn(g.foes(p),o,r*U).sort((a,b)=>dst(a,o)-dst(b,o))
const beside=(g,p,v,r,n)=>near(g,p,v,r).filter(u=>u!==v).slice(0,n)
const team=(g,p,r=12)=>unitsIn(g.friends(p),p,r*U)
const hurtest=(g,p,r=10)=>team(g,p,r).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)
const foot=p=>p.speed>12
const ok=(p,key,t)=>!(p.cool[key]>t)
const soft=(g,p,v,n)=>n>0&&g.hit(p,v,n,null,'soft')
const ground=(g,p,o,r,n)=>{for(const v of unitsIn(g.foes(p),o,r*U))soft(g,p,v,n)}
/** Is anybody fighting at this hero's side? Strangers on the road are not. */
export const alone=(g,p)=>!g.friends(p).some(q=>q!==p&&live(q)&&(q.bot||g.z.dungeon||p.party&&q.party===p.party))
/** Foes turn on this hero. A chief is not fooled, but minds who shouts. */
function taunt(g,p,v,sec=3){
 if(v.player)return
 if(v.boss){const top=Math.max(0,...[...v.threat||[]].map(([,n])=>typeof n==='number'?n:n.value));if(!g.play)v.threat?.set(p.id,{value:top*1.1+p.stat.power,t:g.t});return}
 v.taunt=p.id;v.tauntEnd=g.t+sec
}
/** Hold a foe and stop what it was about to do. */
function hold(g,p,v,sec,text='',c=ICE){
 if(v.boss)return
 if(!v.player&&common(v)||v.player)g.cancel(v)
 if(g.daze(v,sec)&&text)g.fx('number',v,{text,c,style:'word',who:v.id})
}
/** Carry a foe d yards along a; what it runs into hurts (浪歌). */
function shove(g,p,v,a,d,bang=0){
 if(v.player||v.dummy&&!bang)return
 if(v.boss||v.dummy){if(bang)crash(g,p,v,bang,true);return}
 if(v.elite||v.chief)d*=.5
 const end=at(v),full=d*U;g.grid.move(end,Math.sin(a)*full,Math.cos(a)*full*S,false)
 const went=dst(v,end),wall=went<full*.72,into=bang&&!wall&&g.foes(p).some(u=>u!==v&&live(u)&&ray(u,v,end,u.radius||0)<(v.radius||8)+2)
 if(!v.cast||common(v)){g.cancel(v);if(went>1)g.impel(v,end,full,.22,.05)}
 if(bang&&(wall||into))g.after(.2,()=>live(v)&&crash(g,p,v,bang),p)
}
function crash(g,p,v,k,firm=false){
 const s=p.stat
 g.fx('break',v,{c:CORAL,r:24,flash:.25,shake:.4,source:p.id})
 soft(g,p,v,.72*(1+4*s.brk)*(1+1.5*s.crit)*k*(firm?.8:1))
 if(firm)g.stagger(p,v,8*k);else g.daze(v,.5)
}
/** Pull a foe to within a stride of o. */
function pull(g,v,o,r=1.4){
 if(v.boss||v.player||v.dummy)return
 const d=dst(v,o)-r*U;if(d<=4)return
 if(common(v))g.cancel(v);if(v.cast)return
 g.impel(v,step(v,dir(v,o),common(v)?d:d*.5),d,.26,.08)
}
/** Run to somebody; lands beside them. */
function runTo(g,p,q,c,key){
 const far=dst(p,q)>28
 if(far){const to=step(q,dir(q,p),17);g.fx('rush',p,{to,c,r:16,key,source:p.id});g.impel(p,to,12*U,.26,.12)}
 return far?.27:.05
}
const bolt=(g,p,from,v,c,key,time=.2,props={})=>g.fx('bolt',from,{to:at(v),c,duration:time,key,source:p.id,...props})
/** Ground one may see and, next round, a picture of its own (`what`). */
const mark=(g,p,o,r,sec,c,what,props={})=>g.field('bell',o,r,sec,c,{what,by:p.id,...props})
/** Two dashes on one button: the second within `sec`, then the full wait. */
function again(g,p,key,k,sec){
 const s=p.state.again
 if(s?.key===key&&s.until>g.t){p.state.again=null;p.cool[key]=s.end;return true}
 const mine=p.state.again={key,until:g.t+sec,end:g.t+k.duration}
 p.cool[key]=g.t+.3
 k.later(sec+.03,()=>{if(p.state.again===mine){p.state.again=null;p.cool[key]=mine.end}})
 return false
}
/** Draw now, let go by pressing again or when full. */
function draw(g,p,k,full,text,fire){
 if(p.state.forge>g.t)full=.05
 p.cool[k.ctx.key]=g.t;p.busy=g.t+.1;delete p.state.rewindUntil
 p.state.charge={key:k.ctx.key,from:g.t,full,text,wait:k.duration,fire}
}
/** The foe meant: under the finger, or the nearest ahead. */
const meant=(g,p,k,r)=>k.target&&live(k.target)&&inside(k.target,p,r*U)?k.target:near(g,p,p,r)[0]
/** 大家一起快、一起疼: the strongest song of a kind counts, never two. */
const lift=(q,key,n,until)=>{const s=q.state[key];if(!(s?.until>0)||s.n<=n||s.until<until-1e-6&&s.n<=n)q.state[key]={n,until}}
const over=(p,key,t)=>p.state[key]?.until>t?p.state[key].n:0

// ---- 流火: what still burns --------------------------------------------------
const embers=(v,p)=>v.embers?.get(p.id)
export function kindle(g,p,v,n){
 if(!live(v))return
 v.embers??=new Map();const b=v.embers.get(p.id)||{left:0,at:g.t}
 b.left+=n;b.rate=b.left/6;v.embers.set(p.id,b);v.emberUntil=Math.max(v.emberUntil||0,g.t+b.left/b.rate)
}
// ---- 月蛾 --------------------------------------------------------------------
export const moths=p=>p.hero===13&&!p.style?4+Math.min(4,(p.stat.skill||[]).reduce((n,v)=>n+v,0)):0
/** Seconds between two bites of one moth. */
export const biting=p=>1.5/(1+p.stat.haste)
export function bite(g,p,v){soft(g,p,v,v.print?.by===p.id&&v.print.until>g.t?.375:.25)}
/** What the moths go for: the marked one before all others. */
export const prey=(g,p)=>g.foes(p).find(v=>live(v)&&v.print?.by===p.id&&v.print.until>g.t&&inside(v,p,13*U))
// ---- 风雪 --------------------------------------------------------------------
function frost(g,p,v){
 if(!live(v))return
 const t=g.t,s=p.stat,firm=v.boss||v.player||v.dummy,need=firm?8.5:4.4
 const r=v.hoar?.until>t?v.hoar:{n:0};r.n+=(1+2*s.brk)*(1+2*s.haste);r.until=t+6;r.need=need;v.hoar=r
 if(r.n<need)return
 r.n-=need;if(r.n<.05)v.hoar=null
 g.fx('shatter',v,{c:ICE,r:30,flash:.25});g.fx('burst',v,{c:ICE,r:2.4*U,flash:.15,source:p.id,key:'H08P',silent:true})
 if(firm)g.stagger(p,v,6);else hold(g,p,v,1.3,'冻结');
 if(!v.boss)v.iced=t+1.3
 soft(g,p,v,firm?1.2:.8)
 for(const u of beside(g,p,v,2.6,3))soft(g,p,u,firm?.5:.8)
}

// ---- the kits ----------------------------------------------------------------
const K={}
// ======== 龙骁 · 守阵 ========
K.H01={solo:true,
 take:(g,p)=>p.state.brace>g.t?.7:1,
 hurt(g,p){if(ok(p,'pass',g.t)){p.cool.pass=g.t+6;p.state.vowed=true;g.fx('ward',p,{c:MOON,who:p.id,r:20});g.heal(null,p,p.mhp*.07,true)}},
 swing(g,p,v){if(p.state.vowed){p.state.vowed=false;g.fx('nova',v,{c:MOON,r:2.6*U,flash:.25,shake:.4,source:p.id,key:'H01P'});for(const u of unitsIn(g.foes(p),v,2.6*U))soft(g,p,u,.6+plate(p)*.5)}},
 Q(g,p,k){k.later(.07,()=>k.fan(3.45*U,1.34,1.1,FIRE,v=>{g.slowMob(v,.3,2);taunt(g,p,v,3)}))},
 W(g,p,k){
  p.state.block=k.t+2.5;p.state.guardAngle=k.a;g.fx('ward',p,{c:MOON,who:p.id,r:23})
  k.later(2.5,()=>k.ring(p,3.2*U,.3+plate(p)*.5+p.mhp*.05/p.stat.power,MOON))
 },
 E(g,p,k){
  let wait=.27;if(k.mate)wait=runTo(g,p,k.mate,FIRE,'H01E')
  else{const end=at(p);g.grid.move(end,Math.sin(k.a)*5*U,Math.cos(k.a)*5*U*S,false);g.fx('rush',p,{to:end,c:FIRE,r:16,key:'H01E',source:p.id});g.impel(p,end,5*U,.25,.07)}
  for(const q of k.mate?[p,k.mate]:[p])g.guard(p,q,q.mhp*.15,6,MOON)
  k.later(wait,()=>k.ring(p,3*U,.7,FIRE))
 },
 R(g,p,k){
  const o=step(p,k.a,1.2*U)
  p.state.wall={x:k.here.x,y:k.here.y,a:k.a,end:k.t+8,cut:.6}
  mark(g,p,k.here,5*U,8,MOON,'gate',{support:'guard',a:k.a})
  k.ring(o,4.5*U,2,MOON,v=>{g.stagger(p,v,20);taunt(g,p,v,3)},{shake:1.3})
 },
 X(g,p,k){
  p.state.brace=k.t+4;g.fx('ward',p,{c:FIRE,who:p.id,r:26});word(g,p,'都到我身后')
  k.ring(p,5*U,1.2,FIRE,v=>taunt(g,p,v,4))
 }}
// ======== 龙骁 · 破阵 ========
const off=(g,p)=>p.state.thrown?.until>g.t
function lay(g,p,o){
 g.fields=g.fields.filter(f=>!(f.what==='shield'&&f.by===p.id))
 const f=mark(g,p,o,15,8,FIRE,'shield');p.state.thrown={until:g.t+8,x:o.x,y:o.y,f:f.id}
}
function pick(g,p){const s=p.state.thrown;p.state.thrown=null;if(s)g.fields=g.fields.filter(f=>f.id!==s.f)}
K.K01={
 take:(g,p)=>off(g,p)?1.1:.85,
 edge:(g,p)=>(1+1.5*Math.min(.1,p.stat.leech))*(p.state.fury>g.t?1.15:1),
 worth:()=>.4,leech:(g,p)=>off(g,p)?1.5:1,
 plain:(g,p,n)=>n*(off(g,p)?1.25:1),
 swing(g,p,v,{ratio}){if(off(g,p))for(const u of beside(g,p,v,3,1))g.hit(p,u,ratio,null,'followup')},
 tick(g,p){if(p.state.thrown&&!off(g,p))pick(g,p)},
 Q(g,p,k){
  const v=k.target&&inside(k.target,p,9*U)?k.target:null,o=v?at(v):k.spot
  bolt(g,p,p,o,FIRE,'K01Q',.22,{r:12})
  k.later(.22,()=>{if(v&&live(v)){g.stagger(p,v,5);k.hit(v,1.4);g.fx('burst',v,{c:FIRE,r:26,flash:.25,shake:.4,source:p.id,key:'K01Q'})};lay(g,p,v?step(v,dir(v,p),18):o)})
 },
 W(g,p,k){for(let i=0;i<3;i++)k.later(.05+i*.16,()=>k.fan(3.3*U,1.15,off(g,p)?.65:.45,FIRE,null,k.target&&live(k.target)?dir(p,k.target):p.a))},
 E(g,p,k){
  const s=off(g,p)&&dst(p,p.state.thrown)<14*U?p.state.thrown:null,to=s?at(s):k.target&&dst(p,k.target)<6*U?step(k.target,dir(k.target,p),16):step(p,k.a,5*U)
  g.fx('rush',p,{to,c:FIRE,r:17,key:'K01E',source:p.id});g.impel(p,to,14*U,.26,.3)
  k.later(.27,()=>{
   if(s){pick(g,p);p.cool.K01W=g.t;word(g,p,'盾回来了',MOON)}
   g.guard(p,p,p.mhp*.08,5,MOON);k.ring(p,3*U,1.1,FIRE)
  })
 },
 R(g,p,k){
  g.impel(p,k.spot,8*U,.55,1.9)
  k.later(.57,()=>{k.ring(p,3.6*U,3.2,FIRE,v=>g.stagger(p,v,25),{shake:1.8});p.state.fury=g.t+8;g.fx('ward',p,{c:FIRE,who:p.id,r:28})})
 },
 X(g,p,k){
  const to=at(p);g.grid.move(to,Math.sin(k.a)*10*U,Math.cos(k.a)*10*U*S,false)
  k.sweep(k.here,to,17,v=>{g.stagger(p,v,12);k.hit(v,1.9)},FIRE);lay(g,p,to)
 }}
// ======== 顾山茶 · 花城 ========
K.H11={solo:true,
 hurt(g,p){
  p.state.petal=(p.state.petal||0)+1;if(p.state.petal<2)return
  p.state.petal=0;p.stack=Math.min(5,(p.stack||0)+1)
  if(p.stack<5)return
  p.stack=0
  g.after(.08,()=>{
   if(!live(p))return
   g.fx('burst',p,{c:ROSE,r:3*U,flash:.3,shake:.5,source:p.id,key:'H11P'});word(g,p,'盾击',ROSE)
   for(const v of unitsIn(g.foes(p),p,3*U)){taunt(g,p,v,2);soft(g,p,v,1.5)}
   for(const q of team(g,p,8))g.heal(p,q,p.mhp*(q===p?.05:.04),q!==p&&q.hp>=q.mhp)
  },p)
 },
 Q(g,p,k){k.later(.08,()=>k.fan(3.8*U,1.1,1.2,ROSE,v=>{if(common(v)){g.cancel(v);shove(g,p,v,dir(p,v),2)}else g.stagger(p,v,6)}))},
 W(g,p,k){
  const q=k.mend;g.guard(p,q,p.mhp*.14,6,ROSE)
  if(q!==p){g.guard(p,p,p.mhp*.07,6,ROSE);g.fx('beam',p,{to:at(q),c:ROSE,key:'H11W',source:p.id})}
 },
 E(g,p,k){
  const wait=k.mate?runTo(g,p,k.mate,ROSE,'H11E'):.05
  for(const q of k.mate?[p,k.mate]:[p])q.state.bough=k.t+3
  k.later(wait,()=>k.ring(p,3*U,1,ROSE,v=>g.slowMob(v,.4,2)))
 },
 R(g,p,k){
  mark(g,p,k.here,5*U,6,ROSE,'city',{support:'guard'})
  k.ring(p,5*U,1.5,ROSE,v=>taunt(g,p,v,3))
  for(const q of team(g,p))g.guard(p,q,p.mhp*.18,6,ROSE)
  for(let i=1;i<=6;i++)k.later(i,()=>{for(const q of team(g,p))g.heal(p,q,p.mhp*.015,true)})
 },
 X(g,p,k){
  const q=k.mate;if(!q){p.state.brace=k.t+5;g.fx('ward',p,{c:ROSE,who:p.id,r:22});return}
  q.state.vow={id:p.id,end:k.t+5};g.fx('beam',p,{to:at(q),c:ROSE,key:'H11X',source:p.id});g.fx('ward',q,{c:ROSE,who:q.id,r:22});word(g,q,'替你挡',ROSE)
 },
 take:(g,p)=>p.state.brace>g.t?.7:1}
// ======== 顾山茶 · 带刺 ========
const open=(g,p)=>p.state.open>g.t
K.K11={
 take:(g,p)=>.75*(open(g,p)?1.15:1),leech:(g,p)=>open(g,p)?1.5:1,
 hurt(g,p,e){
  if(!live(e)||e.player&&!g.rivals(p,e))return
  const n=(.17+plate(p)*.19)*(open(g,p)?2.2:1)
  g.fx('burst',e,{c:ROSE,r:16,flash:.12,source:p.id,silent:true,key:'K11P'})
  soft(g,p,e,n);for(const u of beside(g,p,e,3,4))soft(g,p,u,n*.2)
 },
 Q(g,p,k){k.ring(p,5.5*U,.9,ROSE,v=>{g.stagger(p,v,6);taunt(g,p,v,4);pull(g,v,p)})},
 W(g,p,k){p.state.open=k.t+4;g.fx('ward',p,{c:ROSE,who:p.id,r:26});word(g,p,'敞怀',ROSE);for(const v of near(g,p,p,5))taunt(g,p,v,4)},
 E(g,p,k){const o=k.here;mark(g,p,o,3.2*U,5.2,ROSE,'hedge');for(let i=0;i<5;i++)k.later(.3+i,()=>{g.fx('burst',o,{c:ROSE,r:3.2*U,flash:.08,source:p.id,key:'K11E',silent:i>0});ground(g,p,o,3.2,.36*k.boost)})},
 R(g,p,k){
  g.fx('nova',p,{c:ROSE,r:4.6*U,flash:.4,shake:.9,source:p.id,key:'K11R'});for(const v of near(g,p,p,4.6))taunt(g,p,v,4)
  for(let i=0;i<6;i++)k.later(.3+i,()=>{g.fx('burst',p,{c:ROSE,r:4.6*U,flash:.1,source:p.id,key:'K11R',silent:i>0});ground(g,p,p,4.6,.5*k.boost)})
  k.later(6.2,()=>k.ring(p,4.8*U,1.8,ROSE))
 },
 X(g,p,k){k.later(.12,()=>k.ring(k.spot,3*U,2.2,ROSE,v=>g.slowMob(v,.4,2)))}}
// ======== 裴燃 · 快刀 ========
const heat=(g,p)=>p.state.heat?.until>g.t?p.state.heat.n:0
const stoke=(g,p,n)=>{const now=Math.min(8,heat(g,p)+n);p.state.heat={n:now,until:g.t+3};p.stack=now}
K.H12={worth:()=>.5,
 pace:(g,p)=>(1+.04*heat(g,p))*(1+2*p.stat.haste),
 plain:(g,p,n,heavy)=>n*.9+(heavy?.5:0),
 tick(g,p){if(p.stack&&!heat(g,p))p.stack=0},
 crit(g,p){if(!(p.state.sip>g.t)){p.state.sip=g.t+.12;g.heal(null,p,p.mhp*.012,true)}},
 swing(g,p,v,{crit,heavy,ratio}){stoke(g,p,crit?2:1);if(heavy)for(const u of beside(g,p,v,3,1))g.hit(p,u,ratio,null,'followup')},
 Q(g,p,k){for(let i=0;i<2;i++)k.later(.05+i*.16,()=>k.fan(3.5*U,1,.75,FIRE,null,k.target&&live(k.target)?dir(p,k.target):k.a))},
 W(g,p,k){for(let i=0;i<3;i++)k.later(.02+i*.3,()=>{const n=k.ctx.seen.size;k.ring(p,3.1*U,.5,FIRE);if(k.ctx.seen.size||n)g.heal(null,p,p.mhp*.012,true)})},
 E(g,p,k){
  again(g,p,'H12E',k,1.6);const v=k.target&&dst(p,k.target)<7*U?k.target:null,len=v?dst(p,v)+1.5*U:5*U
  k.rush(len,.8,FIRE);p.state.heat={n:8,until:k.t+3};p.stack=8;
 },
 R(g,p,k){
  let v=k.foe;p.busy=k.t+1.15
  if(dst(p,v)>2.4*U){const to=step(v,dir(v,p),v.radius+13);g.fx('rush',p,{to,c:FIRE,r:15,key:'H12E',source:p.id});g.impel(p,to,8*U,.1,.05)}
  const cut=(n,last)=>{
   if(!live(v)||dst(p,v)>7*U)v=near(g,p,p,4.5)[0];if(!v)return
   p.a=dir(p,v);g.fx('slash',p,{c:FIRE,r:last?60:48,angle:last?1.35:.9,a:p.a+(last?0:(g.rng()-.5)*.7),flash:last?.4:.12,shake:last?1:.2,heavy:last,source:p.id,key:'H12R'});k.hit(v,n)
  }
  for(let i=0;i<7;i++)k.later(.12+i*.12,()=>cut(.75));k.later(1.02,()=>cut(2,true))
 },
 X(g,p,k){k.later(.1,()=>k.fan(4*U,1.1,2,FIRE));p.cool.H12Q=k.t}}
// ======== 裴燃 · 重刀 ========
const cleave=(g,p,k,main,side,r,brk,sure)=>{
 const face=p.a,list=near(g,p,p,r).filter(v=>dst(p,v)<17||angleDist(face,dir(p,v))<1.25)
 g.fx('slash',p,{c:FIRE,r:r*U,angle:1.25,a:face,flash:.35,shake:.9,heavy:true,source:p.id,key:k.ctx.key})
 list.forEach((v,i)=>{if(!i||brk>=8)g.stagger(p,v,i?brk*.5:brk);k.hit(v,i?side:main,sure)})
}
const face=(g,p,k,r=5)=>{const v=k.target&&live(k.target)&&dst(p,k.target)<r*U?k.target:near(g,p,p,r)[0];if(v)p.a=dir(p,v);return v}
K.K12={firm:true,
 take:(g,p)=>.92*(p.state.parry12>g.t?.4:1),edge:(g,p)=>1+.5*p.stat.brk,
 pace:()=>.7,plain:(g,p,n,heavy)=>n*1.3+(heavy?.4:0),
 Q(g,p,k){draw(g,p,k,1,'再按一次劈下',n=>{face(g,p,k);const q=.3+.7*n;cleave(g,p,k,2.5*q,1.4*q,3.8,8*n,n>=1)})},
 W(g,p,k){
  p.state.parry12=k.t+1;p.busy=k.t+1;g.fx('ward',p,{c:FIRE,who:p.id,r:23})
  k.later(1,()=>{face(g,p,k);k.fan(3.7*U,1.3,1.5,FIRE,v=>g.stagger(p,v,5),p.a)})
 },
 E(g,p,k){
  p.busy=k.t+1.25;for(let i=0;i<3;i++)k.later(.1+i*.4,()=>k.ring(p,2.4*U,.25,FIRE))
  k.later(1.2,()=>{face(g,p,k);k.fan(3.8*U,1.3,1.8,FIRE,null,p.a)})
 },
 R(g,p,k){
  p.state.forge=k.t+6;p.busy=k.t+4.15;g.fx('ward',p,{c:EMBER,who:p.id,r:30})
  for(let i=0;i<4;i++)k.later(.3+i*1.2,()=>{face(g,p,k);g.pose(p,'attack3',.5);cleave(g,p,k,2.6,1.3,4.2,8,true)})
 },
 X(g,p,k){draw(g,p,k,1.4,'再按一次断岳',(n,a)=>{
  const q=.3+.7*n;g.fx('nova',p,{c:FIRE,r:2.4*U,flash:.35,shake:1.4,source:p.id,key:'K12X'})
  k.sweep(at(p),step(p,a,9*U),19,v=>{g.stagger(p,v,18*n);k.hit(v,3.4*q,n>=1)},FIRE)
 })}}
// ======== 黎晓 · 穿云 ========
const nailed=(g,p,v)=>v?.nail?.by===p.id&&v.nail.until>g.t
K.H09={worth:()=>.4,
 edge:(g,p)=>foot(p)?1.05:1.25,luck:(g,p,v)=>nailed(g,p,v)?.15:0,
 chief:(g,p,v)=>1+Math.min(1,1.5*(p.stat.crit+(nailed(g,p,v)?.15:0))),
 plain:(g,p,n)=>n*1.1,
 Q(g,p,k){
  const n=p.state.feather>k.t?1.6:1;p.state.feather=0
  const to=step(p,k.a,11*U),list=g.foes(p).filter(v=>live(v)&&ray(v,k.here,to,v.radius)<11).sort((a,b)=>dst(p,a)-dst(p,b)),first=list.includes(k.target)?k.target:list[0]
  g.fx('bolt',k.here,{to,c:DAWN,r:n>1?15:11,flash:.16,source:p.id,key:'H09Q'})
  for(const v of list)k.hit(v,(v===first?1.9:.9)*n)
 },
 W(g,p,k){
  const v=k.foe;bolt(g,p,p,v,DAWN,'H09W',.18)
  k.later(.18,()=>{
   if(!live(v))return
   v.nail={by:p.id,until:g.t+5};g.stagger(p,v,12,true);if(common(v)||v.player)hold(g,p,v,.8,'钉住',DAWN)
   g.fx('burst',v,{c:DAWN,r:26,flash:.25,source:p.id,key:'H09W'});k.hit(v,1.8)
  })
 },
 E(g,p,k){
  const to=step(p,k.a+Math.PI,4.5*U);g.fx('rush',k.here,{to,c:DAWN,r:16,key:'H09E',source:p.id})
  g.impel(p,to,4.5*U,.29,.38);p.a=k.a;p.state.feather=k.t+5;word(g,p,'下一支更重',DAWN)
 },
 R(g,p,k){
  let v=k.foe;p.busy=k.t+3
  g.fx('nova',p,{c:DAWN,r:3*U,flash:.4,shake:.4,source:p.id,key:'H09R'})
  for(let i=0;i<6;i++)k.later(.3+i*.5,()=>{
   if(!live(v)||dst(p,v)>13*U)v=near(g,p,p,12)[0];if(!v)return
   p.a=dir(p,v);g.pose(p,'shot',.42);bolt(g,p,p,v,DAWN,'H09Q',.1,{r:9+i*1.5});k.hit(v,(1+.2*i)*(foot(p)?.75:1))
  })
 },
 X(g,p,k){draw(g,p,k,1.4,'再按一次放箭',(n,a)=>{
  if(n>=1)g.fx('burst',p,{c:DAWN,r:26,flash:.3,shake:.5,source:p.id,key:'H09X'})
  g.pose(p,'shot',.42);k.sweep(at(p),step(p,a,12*U),10+4*n,v=>{if(n>=1)g.stagger(p,v,10,true);k.hit(v,3.5*(.3+.7*n))},DAWN,'bolt')
 })}}
// ======== 黎晓 · 散雨 ========
const stakes=(g,p)=>p.state.stakes=(p.state.stakes||[]).filter(s=>s.until>g.t)
const pullUp=(g,p)=>{const list=stakes(g,p);p.state.stakes=[];p.stack=0;const ids=new Set(list.map(s=>s.f));g.fields=g.fields.filter(f=>!ids.has(f.id));return list}
K.K09={runs:true,
 take:()=>.9,edge:(g,p)=>1+1.5*Math.min(.25,p.stat.pace),pace:(g,p)=>1+1.5*p.stat.haste,
 plain:(g,p,n)=>n*.85,
 swing(g,p,v){
  const list=beside(g,p,v,5,2).filter(u=>inside(u,p,12*U))
  if(!list.length)return soft(g,p,v,.16)
  for(const u of list){bolt(g,p,p,u,DAWN,undefined,.14,{basic:9,silent:true});g.after(.14,()=>live(u)&&g.hit(p,u,.4,null,'followup'),p)}
 },
 tick(g,p){if(p.state.stakes?.length){const n=stakes(g,p).length;if(n!==p.stack)p.stack=n}},
 Q(g,p,k){
  const v=k.target,o=v&&inside(v,p,9*U)?at(v):k.spot;bolt(g,p,p,o,DAWN,'K09Q',.2)
  k.later(.2,()=>{
   const list=stakes(g,p);if(list.length>=3){const s=list.shift();g.fields=g.fields.filter(f=>f.id!==s.f)}
   const f=mark(g,p,o,14,15,DAWN,'stake');list.push({...o,until:g.t+15,f:f.id});p.stack=list.length
   k.ring(o,1.7*U,.75,DAWN)
  })
 },
 W(g,p,k){
  const list=pullUp(g,p),spots=list.length?list:[k.spot],n=.8+.4*list.length,met=new Set()
  for(const o of spots){
   g.fx('burst',o,{c:DAWN,r:3.5*U,flash:.25,shake:.4,source:p.id,key:'K09W'})
   for(const v of unitsIn(g.foes(p),o,3.5*U))if(!met.has(v)){met.add(v);hold(g,p,v,.6);k.hit(v,n)}
  }
 },
 E(g,p,k){
  again(g,p,'K09E',k,2);const q=p.input,a=q.mx||q.my?Math.atan2(q.mx,q.my):k.a,end=at(p)
  g.grid.move(end,Math.sin(a)*4.5*U,Math.cos(a)*4.5*U*S,false);g.impel(p,end,4.5*U,.22,.1);p.invuln=Math.max(p.invuln||0,k.t+.22)
  k.sweep(k.here,end,26,v=>k.hit(v,.5),DAWN,'rush')
 },
 R(g,p,k){
  g.fx('nova',p,{c:DAWN,r:7*U,flash:.45,shake:.4,source:p.id,key:'K09R'})
  for(let i=0;i<12;i++)k.later(.2+i*.5,()=>{g.fx('burst',p,{c:DAWN,r:7*U,flash:.06,source:p.id,key:'K09R',silent:i%3>0});for(const v of unitsIn(g.foes(p),p,7.5*U))k.hit(v,.5)})
 },
 X(g,p,k){
  const list=pullUp(g,p),o=k.target&&inside(k.target,p,10*U)?at(k.target):k.spot
  for(const s of [...list,p])g.fx('bolt',s,{to:o,c:DAWN,duration:.3,arch:18,source:p.id,key:'K09X',silent:s!==p})
  k.later(.3,()=>k.ring(o,3.6*U,1.4+.5*list.length,DAWN,null,{shake:.8}))
 }}
// ======== 温雪 · 风雪 ========
K.H08={
 take:()=>.95,land:frost,
 Q(g,p,k){bolt(g,p,p,k.spot,ICE,'H08Q',.2,{r:6});k.later(.2,()=>k.ring(k.spot,3*U,1.3,ICE,v=>g.slowMob(v,.45,2)))},
 W(g,p,k){
  g.field('frost',k.spot,3.3*U,.6,ICE)
  k.later(.6,()=>k.ring(k.spot,3.3*U,1.1,ICE,v=>{g.stagger(p,v,8);if(!v.boss){hold(g,p,v,2,'冻结');v.iced=g.t+2}}))
 },
 E(g,p,k){
  g.guard(p,p,p.mhp*.15,6,ICE);k.later(3,()=>k.ring(p,3.2*U,1.1,ICE,v=>g.slowMob(v,.5,2)))
 },
 R(g,p,k){
  const id=k.t,end=k.t+4.05;p.state.storm=id;p.hold={text:'永冬风暴',from:k.t,until:end,fn:()=>{}}
  const f=g.field('frost',k.spot,4.2*U,4.1,ICE)
  for(let i=0;i<8;i++)k.later(.3+i*.5,()=>{
   if(p.state.storm!==id||!(p.hold?.until>g.t-.05)){p.state.storm=0;f.end=g.t;return}
   g.fx('burst',k.spot,{c:ICE,r:4.2*U,flash:.12,shake:.18,source:p.id,key:'H08R'})
   for(const v of unitsIn(g.foes(p),k.spot,4.2*U)){g.slowMob(v,.5,1);k.hit(v,.6)}
  })
 },
 X(g,p,k){
  const to=at(p);g.grid.move(to,Math.sin(k.a)*7*U,Math.cos(k.a)*7*U*S,false)
  k.sweep(k.here,to,18,v=>{g.slowMob(v,.5,2);hold(g,p,v,.8);k.hit(v,.9)},ICE);g.field('frost',k.here,18,5,ICE,{to,bridge:true})
  g.impel(p,to,7*U,.34,.05)
 }}
// ======== 温雪 · 流火 ========
K.K08={
 take:()=>1.05,
 tick(g,p){
  const t=g.t;if(p.state.emberAt>t)return
  p.state.emberAt=t+.5
  for(const v of g.foes(p)){
   const b=embers(v,p);if(!b||!live(v))continue
   const d=Math.min(b.left,b.rate*.5);b.left-=d;if(b.left<.01)v.embers.delete(p.id)
   const crit=g.rng()<p.stat.crit?p.stat.cdmg:1
   g.hit(p,v,d*crit,null,'burn')
   if(p.state.wild>t)for(const u of beside(g,p,v,3.5,2)){g.fx('bolt',v,{to:at(u),c:EMBER,duration:.16,arch:8,silent:true,source:p.id,key:'K08P'});g.hit(p,u,d*.4*crit,null,'burn')}
  }
 },
 Q(g,p,k){
  const v=k.foe,n=foot(p)?.65:1,time=Math.min(.35,dst(p,v)/480+.05);bolt(g,p,p,v,EMBER,'K08Q',time,{r:8})
  if(p.state.wild>k.t)p.cool.K08Q=k.t+1
  k.later(time,()=>{if(live(v)){k.hit(v,.9);kindle(g,p,v,n*k.boost)}})
 },
 W(g,p,k){
  const v=k.foe,b=embers(v,p)
  const n=b.left*(1+1.5*p.stat.crit);v.embers.delete(p.id)
  g.fx('nova',v,{c:EMBER,r:3*U,flash:.5,shake:1,source:p.id,key:'K08W'});g.stagger(p,v,10)
  k.hit(v,n/k.boost,true);for(const u of beside(g,p,v,3,2))k.hit(u,n*.3/k.boost,true)
 },
 E(g,p,k){k.rush(k.target&&dst(p,k.target)<7*U?dst(p,k.target)+2*U:5.5*U,.5,EMBER,v=>kindle(g,p,v,.8*k.boost))},
 R(g,p,k){p.state.wild=k.t+8;p.cool.K08Q=k.t;g.fx('nova',p,{c:EMBER,r:5*U,flash:.5,shake:.5,source:p.id,key:'K08R'});g.fx('ward',p,{c:EMBER,who:p.id,r:26})},
 X(g,p,k){
  const o=k.target&&inside(k.target,p,9*U)?at(k.target):k.spot;g.field('aim',o,2.7*U,.8,EMBER)
  k.later(.8,()=>{g.fx('meteor',o,{c:EMBER,r:2.7*U,flash:.5,shake:1.2});k.ring(o,2.7*U,1.8,EMBER,v=>{g.stagger(p,v,8);kindle(g,p,v,k.boost)})})
 }}
// ======== 龙小月 · 蛾群 ========
K.H13={
 take:()=>.93,plain:(g,p,n)=>n*.8,
 tick(g,p,dt){
  if(!(p.state.tide>g.t))return
  p.state.flock=(p.state.flock||0)+dt*8/biting(p)
  while(p.state.flock>=1){
   p.state.flock--;const v=prey(g,p)||g.foes(p).find(u=>live(u)&&u.id===p.target&&inside(u,p,12*U))||near(g,p,p,9)[0];if(!v)continue
   const from=step(p,g.rng()*6.28,24);bolt(g,p,from,v,MINT,'H13P',.18,{silent:true,arch:14});g.after(.18,()=>live(v)&&bite(g,p,v),p)
  }
 },
 Q(g,p,k){
  const v=k.foe;bolt(g,p,p,v,MINT,'H13Q',.2)
  k.later(.2,()=>{if(!live(v))return;v.print={by:p.id,until:g.t+8};g.fx('number',v,{text:'蛾印',c:MINT,style:'word',who:v.id});k.hit(v,.8)})
 },
 W(g,p,k){k.ring(k.spot,3.2*U,1.1,LILAC,v=>{g.stagger(p,v,8,true);if(common(v)||v.player)hold(g,p,v,1.5,'迷惑',LILAC)})},
 E(g,p,k){g.guard(p,p,p.mhp*.14,5,MINT);k.later(3,()=>k.ring(p,3.6*U,1.4,MINT))},
 R(g,p,k){
  p.state.tide=k.t+8;p.state.flock=0;g.fx('nova',p,{c:MINT,r:7*U,flash:.45,shake:.4,source:p.id,key:'H13R'})
  for(let i=0;i<8;i++)k.later(.5+i,()=>{g.fx('burst',p,{c:MINT,r:7*U,flash:.06,source:p.id,key:'H13R',silent:i%2>0});ground(g,p,p,7.5,.5*k.boost)})
 },
 X(g,p,k){
  let v=k.foe;for(let i=0;i<10;i++)k.later(.5+i,()=>{
   if(!live(v)||dst(p,v)>16*U)v=near(g,p,p,10)[0];if(!v)return
   g.fx('bolt',step(v,i*2.1,26),{to:at(v),c:MINT,duration:.2,key:'H13P',source:p.id,r:9,silent:i%2>0});soft(g,p,v,.5*k.boost)
  })
 }}
// ======== 龙小月 · 引灯 ========
const shine=(g,p,q,n,key='K13P')=>{if(q!==p)g.fx('beam',p,{to:at(q),c:MINT,key,mend:true,source:p.id});g.heal(p,q,p.stat.power*n)}
K.K13={solo:true,
 take:()=>.97,plain:(g,p,n)=>n*1.15,
 tick(g,p,dt){
  p.state.lamp=Math.min(2,(p.state.lamp||0)+dt*(1+p.stat.haste));if(p.state.lamp<2)return
  const q=hurtest(g,p)[0];if(q&&q.hp<q.mhp){p.state.lamp=0;shine(g,p,q,.4)}
 },
 Q(g,p,k){
  shine(g,p,k.mend,k.boost,'K13Q')
  const list=[...new Set([k.target,...near(g,p,k.mend,7),...near(g,p,p,9)])].filter(v=>v&&live(v)).slice(0,2)
  for(const v of list){bolt(g,p,k.mend,v,MINT,'K13Q',.16);k.later(.16,()=>live(v)&&k.hit(v,1.15))}
 },
 W(g,p,k){for(const q of hurtest(g,p,11).slice(0,2))shine(g,p,q,k.boost*(q.hp<q.mhp*.35?2:1),'K13W');k.ring(p,4*U,.8,LILAC)},
 E(g,p,k){g.guard(p,k.mend,p.stat.power*1.5*k.boost,6,MINT);if(k.mend!==p)g.fx('beam',p,{to:at(k.mend),c:MINT,key:'K13E',source:p.id})},
 R(g,p,k){
  shine(g,p,hurtest(g,p,12)[0]||p,1.6*k.boost,'K13R');k.ring(p,5*U,1.5,MINT)
  for(let i=1;i<=8;i++)k.later(i,()=>{for(const q of team(g,p))if(q.hp<q.mhp)g.heal(p,q,p.stat.power*.2*k.boost)})
 },
 X(g,p,k){
  const q=k.mate||p;g.fx('ward',q,{c:MINT,who:q.id,r:22})
  for(let i=1;i<=10;i++)k.later(i,()=>{for(const s of q===p?[p]:[p,q])if(live(s)&&s.scene===g&&s.hp<s.mhp)g.heal(p,s,p.stat.power*.3*k.boost)})
 }}
// ======== 柳行歌 · 合奏 ========
K.H07={solo:true,
 take:()=>.95,plain:(g,p,n)=>n*1.15,
 tick(g,p){
  if(p.state.humAt>g.t)return;p.state.humAt=g.t+.4
  for(const q of team(g,p))if(q!==p){lift(q,'lentCrit',Math.min(.15,p.stat.crit*.5),g.t+.9);lift(q,'lentHaste',p.stat.haste*.6,g.t+.9)}
 },
 Q(g,p,k){
  const v=k.target;if(!v){bolt(g,p,p,k.spot,MOON,'H07Q',.2);return}
  const u=beside(g,p,v,6,1)[0]||v
  bolt(g,p,p,v,MOON,'H07Q',.16);k.later(.16,()=>{if(live(v))k.hit(v,.8);bolt(g,p,v,u,MOON,'H07Q',.16)})
  k.later(.32,()=>{if(live(u))k.hit(u,u===v?.5:.8);if(u!==v)bolt(g,p,u,v,MOON,'H07Q',.16)})
  if(u!==v)k.later(.48,()=>{for(const s of [v,u])if(live(s))k.hit(s,.5)})
  for(const q of hurtest(g,p).slice(0,2))g.heal(p,q,p.stat.power*.5*k.boost)
 },
 W(g,p,k){for(const q of team(g,p)){lift(q,'journey',.1+p.stat.haste,k.t+5);g.fx('ward',q,{r:16,c:MOON,who:q.id})}},
 E(g,p,k){g.fx('slash',p,{a:k.a,r:5*U,angle:Math.PI*.98,c:MOON,source:p.id,key:'H07E'});k.ring(p,5*U,1.1,MOON,v=>{g.stagger(p,v,20,true);if(common(v)||v.player)hold(g,p,v,.8,'休止',MOON)})},
 R(g,p,k){
  const from=k.t;p.cool.H07R=k.t;p.busy=k.t+.1
  const c=p.state.charge={key:'H07R',from,full:3,text:'再按一次收尾',wait:k.duration,ult:true,fire:n=>{
   const amp=.1+.1*n;g.fx('nova',p,{c:MOON,r:8*U,flash:.5,shake:.8,source:p.id,key:'H07R'})
   for(const q of team(g,p)){lift(q,'finale',amp,g.t+8);g.fx('ward',q,{c:MOON,who:q.id,r:20})}
   word(g,p,'全队伤害 +'+Math.round(amp*100)+'%',MOON)
  }}
  for(let i=0;i<4;i++)k.later(.02+i*.75,()=>{if(p.state.charge===c)k.ring(p,6*U,.5,MOON)})
 },
 X(g,p,k){for(const q of team(g,p)){q.state.calm=k.t+6;g.fx('ward',q,{c:ICE,who:q.id,r:18})}word(g,p,'换个调',MOON)}}
// ======== 柳行歌 · 独奏 ========
const note=(g,p,n=1)=>{p.stack=Math.min(5,(p.stack||0)+n)}
K.K07={beat:'K07Q',
 take:()=>.95,plain:(g,p,n)=>n*1.2,edge:(g,p)=>1+1.5*Math.min(.35,p.stat.dodge),
 worth:(g,p,v,sure)=>sure?.6*Math.max(0,p.stat.cdmg-1.5):0,
 Q(g,p,k){
  const v=k.target;note(g,p);if(!v){bolt(g,p,p,k.spot,MOON,'K07Q',.2);return}
  const u=beside(g,p,v,4,1)[0];for(const s of u?[v,u]:[v]){bolt(g,p,p,s,MOON,'K07Q',.16,{silent:s!==v});k.later(.16,()=>live(s)&&k.hit(s,1.2))}
 },
 W(g,p,k){
  const n=p.stack||0,v=k.foe
  const sure=n>=4;p.stack=0
  for(let i=0;i<n;i++)g.fx('bolt',step(p,p.a+(i-(n-1)/2)*.6,26),{to:at(v),c:MOON,duration:.14+i*.02,silent:i>0,source:p.id,key:'K07W'})
  k.later(.18,()=>{
   const s=live(v)?v:near(g,p,v,4)[0];if(!s)return
   g.stagger(p,s,3*n);k.hit(s,.7+.45*(n-1),sure);for(const u of beside(g,p,s,3.5,2))k.hit(u,.5*n)
   if(sure)k.later(.14,()=>{if(!live(s))return;g.fx('burst',s,{c:MOON,r:2.4*U,flash:.35,shake:.7,source:p.id,key:'K07W'});k.hit(s,1.2,true)})
  })
 },
 E(g,p,k){
  const q=p.input,a=q.mx||q.my?Math.atan2(q.mx,q.my):k.a+Math.PI,end=at(p);g.grid.move(end,Math.sin(a)*4.5*U,Math.cos(a)*4.5*U*S,false)
  g.fx('rush',p,{to:end,c:MOON,r:15,key:'K07E',source:p.id});g.impel(p,end,4.5*U,.26,.15);p.invuln=Math.max(p.invuln||0,k.t+.4);note(g,p)
 },
 R(g,p,k){const v=k.foe;p.stack=5;p.cool.K07W=k.t;bolt(g,p,p,v,MOON,'K07R',.2,{r:16});k.later(.2,()=>{if(!live(v))return;g.fx('nova',v,{c:MOON,r:2.6*U,flash:.55,shake:1.2,source:p.id,key:'K07R'});k.hit(v,3.2,true)})},
 X(g,p,k){
  const n=p.stack||0
  p.stack=0;const o=k.target&&inside(k.target,p,9*U)?at(k.target):k.spot
  bolt(g,p,p,o,MOON,'K07X',.16);k.later(.16,()=>{let i=0;const list=near(g,p,o,3);g.fx('burst',o,{c:MOON,r:3*U,flash:.35,shake:.6,source:p.id,key:'K07X'});for(const v of list)k.hit(v,(i++?.6:.8)*n)})
 }}
// ======== 苏音 · 愈歌 ========
K.H10={solo:true,
 take:()=>.97,plain:(g,p,n)=>n*1.15,
 tick(g,p,dt){
  p.state.tidal=Math.min(3,(p.state.tidal||0)+dt);if(p.state.tidal<3)return
  const list=team(g,p,10).filter(q=>q.hp<q.mhp);if(!list.length)return
  p.state.tidal=0;g.fx('burst',p,{c:CORAL,r:6*U,flash:.06,source:p.id,key:'H10P',silent:true})
  for(const q of list)g.heal(p,q,p.stat.power*.05+p.stat.regen*3,true)
 },
 Q(g,p,k){
  const v=k.target,list=v?[v,...beside(g,p,v,5,2)]:[]
  for(const u of list){bolt(g,p,p,u,CORAL,'H10Q',.2,{silent:u!==v});k.later(.2,()=>live(u)&&k.hit(u,1.1))}
  if(!v)bolt(g,p,p,k.spot,CORAL,'H10Q',.2)
  for(const q of hurtest(g,p,11).slice(0,3))g.heal(p,q,p.stat.power*.45*k.boost)
 },
 W(g,p,k){g.guard(p,k.mend,p.stat.power*1.2*k.boost,6,CORAL)},
 E(g,p,k){
  const o=k.manual?k.spot:k.mend?at(k.mend):k.spot;g.field('sanctuary',o,3.4*U,6.2,CORAL,{support:'heal',what:'spring'})
  for(let i=0;i<6;i++)k.later(.2+i,()=>{
   ground(g,p,o,3.4,.22*k.boost)
   for(const q of unitsIn(g.friends(p),o,3.6*U).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp).slice(0,4))if(q.hp<q.mhp)g.heal(p,q,p.stat.power*.2*k.boost)
  })
 },
 R(g,p,k){
  g.fx('nova',p,{c:CORAL,r:8*U,flash:.5,shake:.5,source:p.id,key:'H10R'})
  for(let i=0;i<=5;i++)k.later(i+.01,()=>{for(const q of team(g,p))if(!i||q.hp<q.mhp)g.heal(p,q,p.stat.power*(i?.15:1.4)*k.boost)})
 },
 X(g,p,k){
  const q=k.mate;if(!q){g.fx('ward',p,{c:CORAL,who:p.id,r:22});return} // the practice hall, by oneself
  p.state.duet={id:q.id,end:k.t+8};g.fx('beam',p,{to:at(q),c:CORAL,key:'H10X',source:p.id})
 }}
// ======== 苏音 · 浪歌 ========
K.K10={
 take:()=>.93,
 Q(g,p,k){
  const n=p.state.ebb>k.t?1.4:1;p.state.ebb=0
  k.sweep(k.here,step(p,k.a,7.5*U),30,v=>{k.hit(v,1.35*n);if(live(v))shove(g,p,v,k.a,3,.6)},CORAL)
 },
 W(g,p,k){
  const v=k.foe;g.fx('ward',v,{c:CORAL,who:v.id,r:26});hold(g,p,v,1.5,'水牢',CORAL)
  k.later(1.5,()=>{
   g.fx('nova',v,{c:CORAL,r:2.8*U,flash:.35,shake:.7,source:p.id,key:'K10W'})
   const side=beside(g,p,v,2.8,3);if(live(v)){k.hit(v,1.7);if(v.boss||v.dummy)shove(g,p,v,0,0,.5)}
   for(const u of side){k.hit(u,1);if(live(u))shove(g,p,u,dir(v,u),2,.5)}
  })
 },
 E(g,p,k){p.state.ebb=k.t+4;k.ring(k.spot,4.2*U,1.2,CORAL,v=>pull(g,v,k.spot,.6))},
 R(g,p,k){
  const o=k.spot;g.field('aim',o,4.2*U,.5,CORAL)
  k.later(.5,()=>k.ring(o,4.2*U,3,CORAL,v=>{if(v.boss||v.dummy)shove(g,p,v,0,0,1);else{hold(g,p,v,1);soft(g,p,v,.72*(1+4*p.stat.brk)*(1+1.5*p.stat.crit))}},{shake:2}))
  k.later(1.5,()=>k.ring(o,4.6*U,1.6,CORAL,v=>shove(g,p,v,dst(v,o)<6?k.a:dir(o,v),3,.5)))
 },
 X(g,p,k){const o=k.spot;mark(g,p,o,3.6*U,5.1,CORAL,'eddy');for(let i=0;i<5;i++)k.later(.3+i,()=>{g.fx('burst',o,{c:CORAL,r:3.6*U,flash:.06,source:p.id,key:'K10X',silent:i>0});for(const v of near(g,p,o,3.8)){pull(g,v,o,.8);soft(g,p,v,.6*k.boost)}})}}

// ---- what the room asks ------------------------------------------------------
/** The name of a hero's kit, 'H01' or 'K01'; '' for the older friends. */
export const kitName=p=>STYLES[p?.hero]?(p.style?'K':'H')+String(p.hero).padStart(2,'0'):''
const kit=p=>K[kitName(p)]
/** Skills that need a foe, and from how far. */
export const NEED={H12R:6,H09W:10,H09R:12,K08Q:10,K08W:10,H13Q:10,H13X:10,K07R:10,K07W:10,K10W:9}
/** Skills that go to, or tie, a friend other than oneself. */
export const MATE={H01E:12,H11E:12,H11X:12,K13X:12,H10X:10}
/** Skills for one friend: the one pointed at, or whoever needs it most. */
export const MEND={H11W:10,K13Q:10,K13E:10,H10W:10,H10E:10}
/** Skills that are not blows: they keep for the next one what a blow would spend. */
export const CALM=new Set(['H11W','H11X','K11W','H09E','K08R','K13E','K13X','H07W','H07X','K07E','H10W','H10X','H10R'])
/** Why it cannot be done now, or ''. Asked before anything is spent. */
export function refuse(g,p,key,foe,mate){
 if(key in NEED&&!foe)return '附近没有敌人'
 if(key==='K08W'&&!(embers(foe,p)?.left>.15))return '它身上还没有火'
 if((key==='K07W'||key==='K07X')&&!p.stack)return '先攒几个音'
 if(key==='H10X'&&!mate&&g.z.id!==8)return '附近没有队友'
 return ''
}
/** True when one of the sixteen kits has this skill and has done it. */
export function kitCast(g,p,key,k){const fn=K[key.slice(0,3)]?.[key[3]];if(!fn)return false;fn(g,p,k);return true}
export function kitEdge(g,p,v){
 const k=kit(p);if(!k)return 1+over(p,'finale',g.t)
 return LEVEL[kitName(p)]*(k.edge?k.edge(g,p,v):1)*(k.solo&&!p.duel&&alone(g,p)?1.4:1)*(1+over(p,'finale',g.t))
}
/** What a crit is worth. `sure`: one that could not have missed. */
export const critWorth=(g,p,v,sure=false)=>(p.stat.cdmg||1.5)+(kit(p)?.worth?.(g,p,v,sure)||0)
/** Never past the cap unless the hero's own gear and blessings are. */
export const critChance=(g,p,v)=>{const s=p.stat.crit;return Math.max(s,Math.min(.6,s+over(p,'lentCrit',g.t)))+(v&&kit(p)?.luck?.(g,p,v)||0)}
export const quick=(g,p)=>{const s=p.stat.haste;return Math.max(s,Math.min(.3,s+over(p,'lentHaste',g.t)))+over(p,'journey',g.t)}
export const chiefWorth=(g,p,v)=>p.stat.boss*(kit(p)?.chief?.(g,p,v)||1)
export const drink=(g,p)=>kit(p)?.leech?.(g,p)||1
/** How much quicker plain blows come. */
export const paceOf=(g,p)=>(kit(p)?.pace?.(g,p)||1)*(1+over(p,'journey',g.t))
export const plainOf=(g,p,n,heavy)=>kit(p)?.plain?.(g,p,n,heavy)??n
export const kitSwing=(g,p,v,props)=>kit(p)?.swing?.(g,p,v,props)
/** Any blow of this hero's own hand has landed. */
export function kitLand(g,p,v,crit){const k=kit(p);if(!k)return;k.land?.(g,p,v);if(crit)k.crit?.(g,p,v)}
/** What is left of a blow meant for p. */
export function kitTake(g,p,e){
 const t=g.t,s=p.state;let n=kit(p)?.take?.(g,p)??1
 if(s.bough>t)n*=.8
 if(s.calm>t)n*=.88
 if(e?.print?.until>t)n*=.92
 return n
}
export const kitHurt=(g,p,e)=>kit(p)?.hurt?.(g,p,e)
export const kitTick=(g,p,dt)=>kit(p)?.tick?.(g,p,dt)
/** 重刀 is not thrown out of a draw by a light blow. */
export const steadfast=p=>!!kit(p)?.firm&&!!p.state.charge
export const runner=p=>!!kit(p)?.runs
/** 拨弦 keeps its own time. */
export const ownBeat=(p,key)=>kit(p)?.beat===key
/** Would somebody who knows the kit press this now? For heroes the computer runs. */
export function timely(g,p,key,v){
 const t=g.t
 switch(key){
 case 'K01E':return !off(g,p)||p.state.thrown.until-t<4.5
 case 'K01Q':return !off(g,p)
 case 'K08W':{const b=v&&embers(v,p);return !!b&&(b.left>2.6||v.hp<v.mhp*.12)}
 case 'K09W':return stakes(g,p).length>=3
 case 'K09X':return stakes(g,p).length>=2
 case 'K07W':return (p.stack||0)>=4
 case 'K07X':return (p.stack||0)>=3
 case 'K07E':return (p.stack||0)<5
 case 'H10X':case 'H11X':case 'H07X':return !alone(g,p)
 case 'H01E':case 'H11E':return alone(g,p)||hurtest(g,p,12)[0]?.hp<hurtest(g,p,12)[0]?.mhp*.7
 }
 return true
}
