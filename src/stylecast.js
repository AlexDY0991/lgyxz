/** 流派, the rules (styles.js has the list). A way changes what the same four
 * skills do; there is nothing to fill and nothing more to press. Decided in
 * the room. Duels are fought without: way() says -1 there. */
import {U,dst,dir,step,angleDist} from './core.js'
import {live,inside,unitsIn,closest,ray,at} from './combat.js'
import {way} from './styles.js'
/** 改法 (forks.js): the choice made for skill i, 4 being the 终结; 0 for none. */
const fork=(p,i)=>way(p)<0?0:p.fork?.[i]||0
const half=(g,p,key)=>{if(p.cool[key]>g.t)p.cool[key]=g.t+(p.cool[key]-g.t)/2}
const FIRE='#ff9b5e',MOON='#ffe4a2',DAWN='#ffd98a',ICE='#a8e6ff',MINT='#8ef6c9',ROSE='#ff9aa8',CORAL='#ff9fc0'
const FROST=3,DEEP=8,COLD=10
/** One number for each way, to hold it level with the others: it scales all
 * the damage. Measured by qa/styles.mjs. */
const POWER={1:[1,.88],11:[1,.88],12:[1.16,.8],9:[1,1],8:[1,.92],13:[1,1],7:[1.08,.84],10:[1,.9]}
const is=(p,hero,style)=>p.hero===hero&&way(p)===style
const word=(g,p,text,c)=>g.fx('number',p,{text,c,style:'word',who:p.id,source:p.id})
const art=(g,p,where,key,props={})=>g.fx('knack',where,{key,source:p.id,...props})
const common=v=>!v.boss&&!v.elite&&!v.chief&&!v.player
const taunt=(g,p,v,sec=2)=>{if(!v.boss&&!v.player){v.taunt=p.id;v.tauntEnd=g.t+sec}}
const weakest=(g,p,r=9)=>unitsIn(g.friends(p),p,r*U).sort((q,s)=>q.hp/q.mhp-s.hp/s.mhp)

// ---- how hard, how fast ----------------------------------------------------
export function styleEdge(g,p,v,broken){
 const s=way(p),t=g.t;let n=s<0?1:POWER[p.hero][s]
 if(v.brittle>t)n*=1.08
 // 合奏: whoever plays for the others lifts them all; two do not add up.
 if(!p.duel&&g.players.length>0&&g.friends(p).some(q=>is(q,7,0)&&live(q)&&inside(q,p,10*U)))n*=1.06
 if(s===1){
  if(p.hero===1&&p.state.fury>t)n*=1.2
  if(p.hero===12&&broken)n*=1.2
  if(p.hero===8&&v.cold?.until>t)n*=1+.03*v.cold.n
 }else if(p.hero===12&&!s&&p.hp<p.mhp*.5&&fork(p,4)===2)n*=1.1
 return n
}
/** How long until the next plain blow, as a share of the usual wait. */
export function haste(g,p){
 let n=p.state.march>g.t?.9:1
 if(is(p,12,0)&&p.state.quick?.until>g.t)n*=1-.04*p.state.quick.n
 if(is(p,12,1))n*=1.2
 return n
}
/** What one plain blow is worth, as a share of the usual. */
export const heft=p=>is(p,12,1)||is(p,9,0)?1.4:is(p,1,0)?1.25:is(p,1,1)||is(p,9,1)?1.15:1
/** 三叠劲: what the third cut in a row adds. */
export const thirdCut=p=>is(p,12,1)?1.7:.85
/** A plain blow has landed on v. */
export function styleSwing(g,p,v,{heavy,third}){
 const s=way(p);if(s<0)return
 const t=g.t
 if(p.hero===12){
  if(!s)p.state.quick={n:Math.min(fork(p,4)===1?9:6,(p.state.quick?.until>t?p.state.quick.n:0)+1),until:t+3}
  else if(third){
   const wide=fork(p,4)===2;g.stagger(p,v,6)
   if(wide){g.fx('burst',v,{c:FIRE,r:3*U,flash:.2,shake:.4,source:p.id,key:'H12P',fork:2});for(const u of unitsIn(g.foes(p),v,3*U))g.hit(p,u,.75,null,'proc')}
  }
  if(!s&&third&&fork(p,4)===2&&p.hp<p.mhp*.5)g.heal(p,p,p.mhp*.04)
 }else if(p.hero===1&&s&&heavy)g.splash(p,v,3*U,.4,FIRE,u=>u!==v)
 else if(p.hero===9&&s)volley(g,p,v,2,.5)
 else if(p.hero===7&&s&&p.state.solo>t)volley(g,p,v,1,.45,true,'H07K')
}
/** Arrows, or notes, to whoever stands nearest the one just struck. */
function volley(g,p,v,n,ratio,back=false,key=null){
 const list=unitsIn(g.foes(p),v,5*U).filter(u=>u!==v&&inside(u,p,12*U)).sort((a,b)=>dst(a,v)-dst(b,v)).slice(0,n)
 if(back&&live(v))list.unshift(v)
 list.forEach((u,i)=>{
  if(key)art(g,p,p,key,{to:at(u),i,duration:.2})
  else g.fx('bolt',p,{to:at(u),c:DAWN,duration:.14,source:p.id,basic:p.hero,silent:true})
  g.after(.14,()=>live(u)&&g.hit(p,u,ratio,null,'followup'),p)
 })
}

// ---- the four skills -------------------------------------------------------
/** The one a single heavy blow is meant for. */
const mark=(g,p,k,r,o=p)=>k.target&&inside(k.target,o,r)?k.target:unitsIn(g.foes(p),o,r).filter(v=>o!==p||angleDist(k.a,dir(p,v))<1.3).sort((v,w)=>dst(o,v)-dst(o,w))[0]
/** True when this way has its own version of the skill and has done it. */
export function styleCast(g,p,key,k){
 const s=way(p);if(s<0)return false
 const {ring,fan,sweep,rush,hit,later,a,here,spot,t,stat,ctx}=k
 // 借势 (重刀): the skill after a dash carries the weight of it.
 if(p.hero===12&&s){
  if(key!=='H12E'&&p.state.poise>t){p.state.poise=0;ctx.boost*=p.state.heft||1.35}
  if(key==='H12X')ctx.boost*=1.3
 }
 const act=moves[key]?.[s]
 return act?(act({g,p,ring,fan,sweep,rush,hit,later,a,here,spot,t,stat,ctx,k,f:fork(p,'QWER'.indexOf(key[3]))}),true):false
}
const petal=(g,p)=>{if(p.stack<5&&++p.stack===5)word(g,p,'誓约已满',ROSE)}
/** `n` cuts at one foe, one after the other. */
const flurry=(g,p,k,n,gap,fn)=>{for(let i=0;i<n;i++)k.later(.06+i*gap,()=>fn(i))}
const moves={
 // 龙骁 · 守阵 / 破阵
 H01Q:[({fan,later,g})=>later(.07,()=>fan(3.45*U,1.34,1.7,FIRE,v=>g.slowMob(v,.3,2))),
  ({g,p,k,fan,later})=>later(.07,()=>{const one=mark(g,p,k,3.6*U);fan(3.6*U,1.25,v=>v===one?2.6:1.4,FIRE)})],
 H01W:[({g,p,a,t,ring,later})=>{
   p.state.block=t+2;p.state.blockFrom=t;p.state.guardAngle=a;g.fx('ward',p,{c:MOON,who:p.id,r:23})
   for(const v of unitsIn(g.foes(p),p,5*U))if(!v.boss&&!v.shard&&!v.cast){taunt(g,p,v);v.attackAt=Math.min(v.attackAt,t+.3)}
   later(2,()=>ring(p,3*U,1.5,MOON))
  },({g,p,a,t,ring,later})=>{
   p.state.block=t+1;p.state.blockFrom=t;p.state.guardAngle=a;g.fx('ward',p,{c:FIRE,who:p.id,r:23})
   later(1,()=>ring(p,3.2*U,2.2,FIRE,v=>g.stagger(p,v,10)))
  }],
 H01E:[null,({g,p,rush})=>rush(6*U,2.2,FIRE,v=>{if(v.boss)g.stagger(p,v,20)})],
 H01R:[null,({g,p,a,t,ring,later})=>{
  p.state.wings=t+5;p.state.fury=t+6;g.fx('wings',p,{c:FIRE,who:p.id,flash:.53,r:60})
  later(5,()=>{art(g,p,p,'H01K',{to:step(p,p.a,10*U),a:p.a});ring(p,4.5*U,4.5,FIRE,v=>g.stagger(p,v,20))})
 }],
 H01X:[null,({g,p,fan})=>fan(5*U,1.5,3,FIRE,v=>g.stagger(p,v,15))],
 // 顾山茶 · 花城 / 带刺
 H11Q:[null,({g,p,rush,later})=>{
  rush(4*U,1.2,ROSE,v=>{if(v.boss)g.stagger(p,v,15);else{g.daze(v,.8);g.cancel(v)}})
  later(.28,()=>{for(const v of unitsIn(g.foes(p),p,6*U))if(!v.boss&&!v.player&&!v.dash&&g.grid.clear(p,v)){taunt(g,p,v);if(dst(p,v)>26)g.impel(v,step(p,dir(p,v),22),6*U,.25,.1)}})
 }],
 H11W:[null,({g,p})=>{
  g.guard(p,p,p.mhp*.2,5,ROSE)
  for(const v of unitsIn(g.foes(p),p,8*U)){taunt(g,p,v,3);if(!v.aggro)v.aggro=p.id}
 }],
 H11E:[null,({g,p,t,ring,later})=>{
  const spin=()=>ring(p,3.6*U,1,ROSE,v=>g.slowMob(v,.4,2))
  spin();later(.4,spin);p.state.shell=t+2
 }],
 H11R:[null,({g,p,t,ring,later,hit})=>{
  p.state.shell=t+5;ring(p,4*U,1.4,ROSE,v=>taunt(g,p,v))
  for(let i=1;i<=5;i++)later(i,()=>{art(g,p,p,'H11K',{r:4*U,flash:.14,shake:.2});for(const v of unitsIn(g.foes(p),p,4*U)){taunt(g,p,v,1.5);hit(v,.8)}})
 }],
 // 裴燃 · 快刀 / 重刀
 H12Q:[({g,p,k,hit,a,f})=>{
   const lit=new Set()
   flurry(g,p,k,2,.16,i=>{
    g.fx('slash',p,{c:FIRE,r:3.6*U,angle:1.18,a,flash:.2,source:p.id,key:'H12Q',shake:.18,flip:!!i})
    let n=0
    for(const v of unitsIn(g.foes(p),p,3.6*U))if(dst(p,v)<17||angleDist(a,dir(p,v))<1.18){hit(v,.95);lit.add(v);n++}
    if(f===2&&n)g.heal(p,p,p.mhp*.02)
   })
   // 余火: what the two cuts touched goes on burning.
   if(f===1)for(let i=1;i<=4;i++)k.later(.25+i,()=>{for(const v of lit)if(live(v)&&inside(v,p,14*U)){g.fx('hit',v,{c:FIRE,r:9,who:v.id,source:p.id,key:'H12Q',fork:1});g.hit(p,v,.13*(k.ctx.boost||1),null,'burn')}})
  },({g,p,k,later,hit,a,f})=>{
   const one=mark(g,p,k,4.2*U);p.busy=g.t+.34
   later(.3,()=>{
    const struck=new Set(),from=at(p)
    g.fx('slash',p,{c:FIRE,r:4.2*U,angle:.6,a,flash:.32,source:p.id,key:'H12Q',shake:.7,heavy:true})
    for(const v of unitsIn(g.foes(p),p,4.2*U))if(v===one||angleDist(a,dir(p,v))<.5){
     if(f===1&&(v.boss||v.elite||v.chief))g.stagger(p,v,8)
     hit(v,v===one?3:1.2);struck.add(v)
    }
    // 裂地: the edge runs on along the ground.
    if(f===2){
     const to=step(from,a,9*U);g.fx('wave',from,{to,c:FIRE,r:12,flash:.2,shake:.4,source:p.id,key:'H12Q',fork:2})
     for(const v of g.foes(p))if(live(v)&&!struck.has(v)&&ray(v,from,to,v.radius)<13)hit(v,1.6)
    }
   })
  }],
 H12W:[({g,p,k,ring,f})=>{
   if(f===2)for(const v of unitsIn(g.foes(p),p,5*U))if(common(v)&&!v.dash&&dst(p,v)>24&&g.grid.clear(p,v))g.impel(v,step(p,dir(p,v),20),5*U,.2,.06)
   flurry(g,p,k,f===1?5:3,.22,()=>{
    const near=unitsIn(g.foes(p),p,3*U).length
    ring(p,3*U,f===1?.56:.7,FIRE,v=>g.slowMob(v,.35,2));if(near)g.heal(p,p,p.mhp*.015)
   })
  },({g,p,k,ring,f})=>{
   const one=mark(g,p,k,3.2*U);let big=false
   ring(p,3.2*U,v=>v===one?2.6:1.2,FIRE,v=>{
    g.stagger(p,v,12);g.slowMob(v,.35,2);big||=!!(v.boss||v.elite||v.chief)
    if(f===2&&common(v)){g.daze(v,1);g.cancel(v);g.impel(v,step(v,dir(p,v),3*U),3*U,.22,.12)}
   })
   if(f===1&&big){p.state.poise=g.t+4;p.state.heft=1.35;word(g,p,'借势',FIRE)}
  }],
 H12E:[({g,p,rush,t,f})=>{
   rush(4.5*U,1.2,FIRE);p.state.quick={n:Math.max(6,p.state.quick?.until>t?p.state.quick.n:0),until:t+3.5};p.attackAt=Math.min(p.attackAt,t+.26)
   // 连冲: the first dash leaves the door open for a second.
   if(f===1){if(p.state.again>t)p.state.again=0;else{p.state.again=t+3;p.state.dashCool=p.cool.H12E;p.cool.H12E=t+.35;g.after(3,()=>{if(p.state.again){p.state.again=0;p.cool.H12E=Math.max(p.cool.H12E||0,p.state.dashCool)}},p)}}
   if(f===2){p.invuln=Math.max(p.invuln,t+1);p.stack=2}
  },({g,p,rush,t,f})=>{
   rush(4.5*U,1.5,FIRE,v=>g.stagger(p,v,6));p.state.poise=t+4;p.state.heft=f===1?1.6:1.35;word(g,p,'借势',FIRE)
   if(f===2){p.state.shell=t+3;g.fx('ward',p,{c:FIRE,who:p.id,r:20,fork:2})}
  }],
 H12R:[({g,p,k,hit,t,f})=>{
   const one=mark(g,p,k,5*U);p.busy=t+.7;if(!one)return
   if(f===1)p.state.shell=t+.9
   let paid=false
   flurry(g,p,k,6,.12,i=>{
    if(!live(one)||!inside(one,p,7*U))return
    p.a=dir(p,one);g.fx('slash',p,{c:FIRE,r:Math.min(5*U,dst(p,one)+16),angle:.9,a:p.a,flash:.3,source:p.id,key:'H12R',shake:.4,flip:i%2===1,heavy:i===5})
    hit(one,(i===5?f===1?2.65:1.6:.7)*(one.hp<one.mhp*.35?1.35:1))
    if(f===2&&!live(one)&&!paid){paid=true;half(g,p,'H12R');word(g,p,'斩尽',FIRE)}
   })
  },({g,p,k,hit,later,a,t,f})=>{
   const one=mark(g,p,k,5*U);p.busy=t+.6
   later(.5,()=>{
    if(live(one))p.a=dir(p,one)
    art(g,p,step(p,p.a,3*U),'H12K',{r:3*U,flash:.5,shake:1.4})
    g.fx('slash',p,{c:FIRE,r:5*U,angle:.8,a:p.a,flash:.5,source:p.id,key:'H12R',shake:1,heavy:true})
    let fell=false
    for(const v of unitsIn(g.foes(p),p,5*U))if(v===one||angleDist(p.a,dir(p,v))<.8){
     hit(v,v===one?6.4*(v.stagger>g.t||v.hp<v.mhp*.35?1.35:1):1.6)
     if(!live(v))fell=true;else if(f===1)v.brittle=g.t+8
    }
    if(f===2&&fell){half(g,p,'H12R');word(g,p,'开天',FIRE)}
   })
  }],
 // 黎晓 · 穿云 / 散雨
 H09Q:[({g,p,a,here,hit})=>{
   const to=step(p,a,12*U);let n=0
   lineOf(g,p,here,to,12,v=>{hit(v,n++?1.2:2.5);g.slowMob(v,.3,1.5)},true)
  },({g,p,a,here,hit})=>{
   const seen=new Set()
   for(const d of [0,-.17,.17,-.34,.34]){const to=step(p,a+d,10*U);lineOf(g,p,here,to,10,v=>{hit(v,seen.has(v)?.35:1.35);seen.add(v);g.slowMob(v,.3,1.5)})}
  }],
 H09W:[null,({g,p,spot,ring,later,hit})=>{
  g.field('aim',spot,4.2*U,.5,DAWN)
  later(.5,()=>ring(spot,4.2*U,1.1,DAWN,v=>{if(v.boss)g.stagger(p,v,20,true);else{g.daze(v,1.2);g.cancel(v)}}))
  for(let i=1;i<=3;i++)later(.5+i*.4,()=>{g.fx('burst',spot,{c:DAWN,r:4.2*U,source:p.id,key:'H09W',silent:true});for(const v of unitsIn(g.foes(p),spot,4.2*U))hit(v,.45)})
 }],
 // 温雪 · 风雪 / 寒锁
 H08Q:[null,({g,p,k,spot,ring,later,here})=>{
  const one=k.target;const to=one?at(one):spot
  g.fx('bolt',here,{to,c:ICE,r:8,duration:.2,key:'H08Q',source:p.id})
  later(.2,()=>ring(live(one)?at(one):to,2*U,v=>v===one||!one?2.5:.7,ICE,v=>g.slowMob(v,.45,2)))
 }],
 H08W:[null,({g,p,k,spot,later,hit})=>{
  const one=k.target;if(!one){p.cool.H08W=g.t+1;return g.note(p,'附近没有敌人','')}
  g.field('frost',at(one),2*U,.6,ICE)
  later(.6,()=>{
   if(!live(one))return
   g.fx('burst',one,{c:ICE,r:2.2*U,flash:.3,shake:.5,source:p.id,key:'H08W'})
   one.brittle=g.t+6;word(g,one,'寒锁',ICE)
   if(one.boss)g.stagger(p,one,35)
   else{g.daze(one,2.5);one.frozen=g.t+2.5;g.cancel(one)}
   hit(one,2);for(let i=0;i<3;i++)chill(g,p,one)
  })
 }],
 H08R:[null,({g,p,k,spot,t,later,hit})=>{
  const one=k.target,o=()=>live(one)?at(one):spot
  p.state.storm=t;p.state.shell=t+4
  p.hold={text:'永冬风暴',from:t,until:t+4,fn:()=>{p.state.shell=0}}
  g.field('frost',o(),3*U,4,ICE)
  for(let i=0;i<8;i++)later(.3+i*.5,()=>{
   if(p.state.storm!==t||!(p.hold?.until>g.t-.05)){p.state.shell=Math.min(p.state.shell||0,g.t);return}
   const q=o();g.fx('beam',p,{to:q,c:ICE,key:'H08R',source:p.id});g.fx('burst',q,{c:ICE,r:1.8*U,flash:.12,shake:.15,source:p.id,key:'H08R'})
   if(live(one)){g.stagger(p,one,2);hit(one,.95)}
   for(const v of unitsIn(g.foes(p),q,2.4*U))if(v!==one){g.slowMob(v,.5,1);hit(v,.2)}
  })
 }],
 // 龙小月 · 蛾群 / 引灯
 H13Q:[({g,p,spot,ring,later})=>{
   g.fx('bolt',p,{to:spot,c:MINT,duration:.2,key:'H13Q',source:p.id})
   later(.2,()=>{ring(spot,2.6*U,1.1,MINT,v=>print(g,p,v,5));swarm(g,p,spot,6,.2)})
  },({g,p,spot,ring,later,stat})=>{
   g.fx('bolt',p,{to:spot,c:MINT,duration:.2,key:'H13Q',source:p.id})
   later(.2,()=>ring(spot,2*U,1.1,MINT,v=>print(g,p,v,5)))
   later(.3,()=>{for(const q of weakest(g,p).slice(0,2)){g.fx('bolt',spot,{to:at(q),c:MINT,duration:.3,silent:true,key:'H13P',source:p.id});g.heal(p,q,stat.power*.45)}})
  }],
 H13E:[null,({g,p,stat,k})=>{for(const q of new Set([p,g.ally(p,k.aim)])){g.heal(p,q,stat.power*.95);g.guard(p,q,stat.power*.9,4,MINT)}}],
 H13R:[null,({g,p,spot,ring,later,hit,stat})=>{
  const pulse=()=>{for(const q of unitsIn(g.friends(p),p,10*U))g.heal(p,q,stat.power*.6)}
  ring(spot,4*U,.5,MINT);pulse()
  for(let i=1;i<=4;i++)later(i,()=>{g.fx('burst',spot,{c:MINT,r:4*U,key:'H13R',source:p.id});for(const v of unitsIn(g.foes(p),spot,4*U))hit(v,.5);pulse()})
 }],
 // 柳行歌 · 合奏 / 独奏
 H07Q:[null,({g,p,k,here,spot,hit,later})=>{
  let to=k.target,from=here,last=null
  if(!to){g.fx('bolt',p,{to:spot,c:MOON,key:'H07Q',source:p.id});return}
  for(let i=0;i<5;i++){
   const src=from,v=to
   later(.13*i,()=>{if(!live(v))return;g.fx('bolt',src,{to:at(v),c:MOON,duration:.13,key:'H07Q',source:p.id});hit(v,i?.75:1.5)})
   last=v;from=at(v);to=closest(g.foes(p),v,5*U,u=>u!==last)||v
  }
 }],
 H07W:[({g,p,a,t})=>{
   for(const q of unitsIn(g.friends(p),p,10*U)){q.state.song=t+3;q.state.march=t+5;g.fx('ward',q,{r:16,c:MOON,who:q.id})}
   g.field('wind',p,21,3,g.z.id===5?'#dbbaff':MOON,{to:step(p,a+Math.PI,3.5*U)})
  },({g,p,t})=>{p.state.song=t+4;p.state.solo=t+7;p.attackAt=Math.min(p.attackAt,t+.2);g.fx('ward',p,{r:20,c:MOON,who:p.id})}],
 H07E:[null,({g,p,fan})=>fan(5*U,.98,2.1,MOON,v=>g.stagger(p,v,30,true))],
 H07R:[({g,p,t,ring})=>{ring(p,6*U,2.7,MOON);for(const q of unitsIn(g.friends(p),p,10*U))q.state.chorus=t+8},
  ({g,p,t,ring,later})=>{p.state.chorus=t+8;ring(p,6*U,3,MOON);later(.6,()=>{art(g,p,p,'H07F',{r:6*U,flash:.3,shake:.4});ring(p,6*U,2,MOON,null,{silent:true})})}],
 H07X:[null,({g,p,ring})=>{
  p.state.tune=p.state.tune===1?2:1;word(g,p,p.state.tune===1?'快板':'慢板',MOON)
  if(p.state.tune===1)ring(p,4*U,2,MOON);else g.guard(p,p,p.stat.power*1.2,4,MOON)
 }],
 // 苏音 · 愈歌 / 浪歌
 H10Q:[song(1.5,.65),song(2.6,.25)],
 H10W:[null,({g,p,t,ring,later,stat})=>{
  g.guard(p,p,stat.power*1.1,3,CORAL);p.state.song=t+3
  later(1.1,()=>ring(p,3.4*U,1.9,CORAL,v=>g.stagger(p,v,8)))
 }],
 H10E:[spring(.4,.45),spring(.95,.12)],
 H10R:[null,({g,p,t,ring,stat})=>{
  ring(p,7*U,4.2,CORAL);art(g,p,p,'H10K',{r:7*U,song:0,flash:.24});p.state.chorus=t+6
  for(const q of unitsIn(g.friends(p),p,10*U))g.heal(p,q,stat.power*.6)
  for(const key of p.book.slice(0,3))if(p.cool[key]>t)p.cool[key]=Math.max(t,p.cool[key]-4)
 }]
}
function song(harm,mend){return({g,p,a,here,sweep,hit,stat})=>{
 const to=step(p,a,9*U)
 sweep(here,to,12,v=>hit(v,harm),CORAL,'wave')
 for(const q of g.friends(p))if(live(q)&&lies(q,here,to,16))g.heal(p,q,stat.power*mend)
}}
function spring(harm,mend){return({g,p,spot,later,hit,stat})=>{
 g.field('sanctuary',spot,3*U,4,CORAL,{support:'heal'})
 for(let i=0;i<4;i++)later(.15+i,()=>{
  for(const v of unitsIn(g.foes(p),spot,3*U)){g.slowMob(v,.3,1.1);hit(v,harm)}
  for(const q of unitsIn(g.friends(p),spot,3*U))g.heal(p,q,stat.power*mend)
 })
}}
/** An arrow's way from here to there: everybody on it, nearest first. */
function lineOf(g,p,from,to,r,fn,heavy){
 if(heavy)art(g,p,from,'H09K',{to:at(to),flash:.2,shake:.4})
 else g.fx('bolt',from,{to:at(to),c:DAWN,r,flash:.16,source:p.id,key:'H09Q'})
 for(const v of g.foes(p).filter(v=>live(v)&&ray(v,from,to,v.radius)<r).sort((v,w)=>dst(from,v)-dst(from,w)))fn(v)
}
const lies=(q,from,to,r)=>ray(q,from,to,q.radius||0)<r
/** 蝶印: this hero's moths bite twice as hard there. */
const print=(g,p,v,sec)=>{(v.butterflyMarks??=new Map()).set(p.id,g.t+sec)}
/** Moths thrown at whoever stands around a place. */
function swarm(g,p,o,n,ratio){
 const list=unitsIn(g.foes(p),o,4*U).sort((v,w)=>dst(o,v)-dst(o,w))
 for(let i=0;i<n;i++){
  const v=list[i%Math.max(1,list.length)],late=.3+i*.06
  art(g,p,p,'H13K',{to:v?at(v):step(o,i,20),i,duration:late})
  if(v)g.after(late,()=>live(v)&&g.hit(p,v,ratio,null,'proc'),p)
 }
}
/** How many moths fly with this hero, and what one bite is worth. */
export const moths=p=>is(p,13,0)?3:1
export function bite(g,p,v){
 const s=way(p),twice=v.butterflyMarks?.get(p.id)>g.t?2:1
 g.hit(p,v,(s===0?.22:s===1?.35:.45)*twice,null,'followup')
 if(s!==1)return
 const q=weakest(g,p).find(q=>q.hp<q.mhp)
 if(q){g.fx('bolt',v,{to:at(q),c:MINT,duration:.3,silent:true,key:'H13P',source:p.id});g.heal(p,q,p.stat.power*.2)}
}

// ---- what a way does by itself ---------------------------------------------
/** A blow of this hero's own has landed; `swing` when it was a plain one. */
export function styleLand(g,p,v,ctx,swing){
 const s=way(p);if(s<0||v.player||v.dummy&&p.hero===8)return
 if(p.hero===8)s?chill(g,p,v):frost(g,p,v)
 else if(p.hero===11&&ctx?.seen.size===1)petal(g,p)
}
/** 结霜 (风雪): common foes freeze and shatter, a boss cracks once it is deep. */
function frost(g,p,v){
 const t=g.t
 if(!live(v))return
 if(v.rime?.solid>t){v.rime=null;v.stun=Math.min(v.stun||0,t+.1);v.frozen=0;return shatter(g,p,v,1.15)}
 const n=(v.rime?.until>t?v.rime.n:0)+1,need=v.boss||v.elite||v.chief?DEEP:FROST
 v.rime={n,need,until:t+6}
 if(n<need)return
 if(need===DEEP){v.rime=null;g.stagger(p,v,8);return shatter(g,p,v,1.15)}
 g.daze(v,1.4);g.cancel(v);v.frozen=t+1.4;v.rime={n,need,until:t+1.4,solid:t+1.4}
 art(g,p,v,'freeze',{hero:8,who:v.id})
}
function shatter(g,p,o,ratio,small=false){
 const place=at(o),r=(small?2.2:2.7)*U
 art(g,p,place,small?'H08S':'H08K',small?{r}:{r,flash:.14,shake:.25})
 for(const v of unitsIn(g.foes(p),place,r)){
  // A shadow is a splinter of ice: it takes other shadows with it, no more.
  if(small&&o.shard&&!v.shard)continue
  if(!v.rime&&!v.boss)v.rime={n:1,need:v.elite||v.chief?DEEP:FROST,until:g.t+6}
  g.hit(p,v,ratio,null,'proc',true)
 }
}
/** 寒锁: cold that stays on one foe, a layer a blow, and bursts at ten. */
function chill(g,p,v){
 const t=g.t
 if(!live(v))return
 const n=(v.cold?.until>t?v.cold.n:0)+1
 if(n<COLD){v.cold={n,need:COLD,until:t+7};return}
 v.cold=null;art(g,p,v,'H08K',{r:2.4*U,flash:.25,shake:.6})
 if(v.boss)g.stagger(p,v,15);else{g.daze(v,1.5);v.frozen=t+1.5}
 g.hit(p,v,2,null,'proc',true)
}
/** A foe has gone down by this hero's hand. Frost runs from one to the next. */
export function styleFell(g,p,v){
 if(!is(p,8,0)||!(v.rime?.until>g.t))return
 const o={...at(v),shard:v.shard};v.rime=null;g.after(.09,()=>shatter(g,p,o,.35,true),p)
}
/** A blow was meant for this hero. */
export function styleHurt(g,p,e){
 if(p.hero!==11||way(p)<0||!e)return
 const t=g.t
 if(!(p.soulAt>t)){p.soulAt=t+.15;petal(g,p)}
 if(way(p)===0||!live(e)||!e.foe)return
 // 带刺: whoever strikes her bleeds for it, and those beside him a little.
 if(p.thornAt?.[e.id]>t)return
 (p.thornAt??={})[e.id]=t+.4
 const k=p.shield>0?1.6:1
 g.after(.02,()=>{
  if(live(e)&&inside(e,p,9*U)){g.fx('hit',e,{c:ROSE,r:16,who:e.id,source:p.id,heavy:true});g.hit(p,e,.3*k,null,'proc')}
  for(const v of unitsIn(g.foes(p),p,2.8*U))if(v!==e)g.hit(p,v,.07*k,null,'proc')
 },p)
}
/** 落英: the blow after five petals. 花城 heals the others, 带刺 strikes wider. */
export function bloom(g,p,v){
 const s=way(p),r=(s?4:3.5)*U
 art(g,p,p,'H11K',{r,flash:.3,shake:.6});word(g,p,'落英',ROSE)
 for(const u of unitsIn(g.foes(p),p,r)){
  taunt(g,p,u)
  if(u!==v)g.hit(p,u,s?1:.7,null,'proc',true)
 }
 g.heal(p,p,p.mhp*.06)
 if(!s)for(const q of unitsIn(g.friends(p),p,6*U))if(q!==p)g.heal(p,q,q.mhp*.05)
}
/** The shield has only just gone up: the dragon answers. True when it did. */
export function answer(g,p,e){
 if(p.hero!==1||way(p)<0||!(p.state.block>g.t)||g.t-p.state.blockFrom>.5)return false
 if(p.state.answered===p.state.block)return true
 const s=way(p)
 p.state.answered=p.state.block;p.invuln=Math.max(p.invuln,g.t+.25)
 word(g,p,'龙反','#ffcf6b');art(g,p,p,'H01G',{r:2.8*U,a:e?dir(p,e):p.a,flash:.32,shake:.7})
 for(const v of unitsIn(g.foes(p),p,2.8*U)){g.stagger(p,v,14,true);g.hit(p,v,s?2:1.15,null,'proc',true)}
 if(p.cool.H01W>g.t)p.cool.H01W-=3
 return true
}
/** 破军 (重刀): the big blow is ready again the moment a foe's guard breaks. */
export function styleBreak(g,p){
 if(!is(p,12,1)||fork(p,4)!==1||p.cool.breakIn>g.t||!(p.cool.H12R>g.t))return
 p.cool.breakIn=g.t+15;p.cool.H12R=g.t;word(g,p,'破军',FIRE)
}
