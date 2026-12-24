/** The sands: 沙漏集市 (floors 61-63) and 第五座钟楼 (64-67). Every entry has
 * the same parts as in frost.js. */
import {dir,dst,step,clamp} from './core.js'
import {live,at,closest,inside,expose} from './combat.js'
import {here,named,foes,mark,keep,drop,spot,quiet,packUp,nearFoe,pick,shuffle,wave,call,closing,lengths,along,GOLD,SKY,RED,PALE,MINT,SAND} from './stagecraft.js'

const VIOLET='#c79bff',TWO=Math.PI*2
const disk=(o,r,more)=>({shape:'circle',...at(o),r,...more})
const fan=(o,to,r,angle,more)=>({shape:'cone',...at(o),a:dir(o,to),r,angle,...more})
const bar=(o,to,r,more)=>({shape:'line',...at(o),to:at(to),r,...more})

/* 夜市: follow the hooded buyer to the store room. Too far and he is gone,
 * too near when he turns round and he goes back a corner. */
const FAR=165,SEEN=74,WALK=40
const market={
 demands:['trail','broker'],wake:'broker',locked:'先跟着兜帽买主，走到钟库门前',
 brief:'跟着兜帽买主走，别离太远。他停下来回头时，站到亮圈外面',
 tick(g,dt){
  if(!g.players.length)return
  if(!g.hood){
   const T=g.z.route.map(([x,y])=>({x,y})),v=g.spawn('hood',T[0],'folk')
   g.mobs=g.mobs.filter(m=>m!==v);Object.assign(v,{foe:false,folk:true,hp:1,mhp:1,name:'兜帽买主',...T[0]});g.folk=[v]
   g.hood={v,T,far:lengths(T),at:0,back:0,stop:0,lookAt:g.t+9,lost:0,go:false}
  }
  const h=g.hood,v=h.v,all=h.far.at(-1),crew=here(g)
  v.speed=0
  if(g.flags.trail||!crew.length)return
  const near=Math.min(...crew.map(p=>dst(p,v)))
  if(!h.go){if(near<150){h.go=true;g.announce('兜帽买主往前走了 · 跟上，别离太远，也别贴太近')}return}
  const pack=['stop1','stop2'][h.stop-1]
  if(pack&&packUp(g,pack)){h.wait=true;return}
  if(h.wait){h.wait=false;h.back=h.at;h.lookAt=g.t+8;h.lost=0;g.announce('他又往前走了')}
  const again=(why,more)=>{
   h.at=h.back;Object.assign(v,along(h.T,h.far,h.at));h.look=0;h.lost=0;h.lookAt=g.t+9
   g.fx('smoke',v,{c:VIOLET,r:30});g.announce(why)
   if(more){const p=closest(g.players,v,Infinity);if(p)wave(g,step(p,g.rng()*6.28,50),['hawker','hawker'],6)}
  }
  if(h.look){
   if(g.t<h.look)return
   h.look=0;h.lookAt=g.t+8+g.rng()*3
   const seen=crew.find(p=>inside(p,v,SEEN))
   g.fx('nova',v,{c:seen?RED:VIOLET,r:SEEN,flash:.15})
   if(seen)again('他看见你了 · 又从上一个路口走来',true)
   return
  }
  if(near>FAR){if((h.lost+=dt)>5)again('跟丢了 · 他又从上一个路口走来');else if(!h.warn||g.t>h.warn){h.warn=g.t+6;g.announce('离得太远了 · 快跟上')}}
  else h.lost=0
  if(g.t>=h.lookAt&&h.at>30){
   h.look=g.t+1.9;v.a=dir(v,closest(crew,v,Infinity)||v)
   g.threats.push({id:g.id(),source:0,start:g.t,end:h.look,c:VIOLET,support:true,gaze:true,...disk(v,SEEN)})
   if(!h.told){h.told=true;g.announce('他要回头了 · 站到亮圈外面')}
   return
  }
  const was=at(v);h.at=Math.min(all,h.at+WALK*dt);Object.assign(v,along(h.T,h.far,h.at));v.speed=WALK;if(dst(was,v)>.05)v.a=dir(was,v)
  const corner=h.far[g.z.stops[h.stop]]
  if(h.at<corner)return
  h.at=h.back=corner;h.stop++
  if(h.stop>=g.z.stops.length){
   g.completion('trail');v.speed=0;g.fx('smoke',v,{c:VIOLET,r:34});g.after(1.2,()=>g.folk=[])
   g.announce('他钻进了钟库。门口的人拦住了你：“里面的东西，都有人订了。”','','learn');call(g,'broker','掮客挡在门前',2.4);return
  }
  g.wake('stop'+h.stop,closest(g.players,v,Infinity)||g.players[0]);g.announce(h.stop===1?'摊主们围了上来 · 打退他们，再接着跟':'又有人拦路 · 买主在前面等着')
 },
 task(g,p,say){
  if(g.flags.trail)return closing(g,p,say,true,'broker')
  const h=g.hood
  if(!h)return say('跟着兜帽买主','他就在前面',null)
  const pct='  '+Math.floor(h.at/h.far.at(-1)*100)+'%',d=dst(p,h.v)
  if(h.wait)return say('打退拦路的人',' 清完以后他才会接着走',nearFoe(g,p))
  if(h.look)return say('跟着兜帽买主'+pct,d<SEEN+6?'他要回头了 · 快退到亮圈外面':'别动，等他转回去',h.v)
  return say('跟着兜帽买主'+pct,d>FAR-25?'太远了，快跟上':'跟在后面，别离太远，也别贴太近',h.v)
 },
 errand(g,p){
  const h=g.hood
  if(!h||g.flags.trail||h.wait)return null
  if(h.look)return dst(p,h.v)<SEEN+16?{...step(h.v,dir(h.v,p),SEEN+30),hold:6}:{...at(p),hold:30}
  return h.go?{...along(h.T,h.far,Math.max(0,h.at-105)),hold:14}:{...at(h.v),hold:120}
 }
}

/* 钟库: three great glasses. None of them may run dry. */
const jars=['glassL','glassT','glassR'],DRAIN=1/38,HOLD=70
const vault={
 demands:['sand','cashier'],wake:'cashier',locked:'三只沙漏还没有撑够时间',
 brief:'三只沙漏一只都不能漏空。边打边轮流翻，撑过 '+HOLD+' 秒',
 use(g,p,b){
  if(g.flags.sand)return g.note(p,'沙漏都停住了')
  g.channel(p,'翻沙漏',.45,()=>{
   if(g.flags.sand)return
   start(g);const j=g.jars.find(j=>j.id===b.id);j.k=1;g.fx('nova',b,{c:SAND,r:34,flash:.2})
  })
 },
 tick(g,dt){
  if(g.flags.sand||!g.players.length)return
  if(!g.jars){if(g.t-g.spawnTime>14||quiet(g))start(g);return}
  g.held+=dt
  for(const j of g.jars){
   j.k-=DRAIN*dt
   if(j.k<=0){j.k=.7;g.held=Math.max(0,g.held-8);const b=g.point(j.id);g.fx('nova',b,{c:RED,r:44,flash:.3});g.announce(b.name+'漏空了 · 时间倒退了 8 秒');wave(g,b,['hawker','buyer','goldbug'],8)}
   Object.assign(keep(g,j.sign),{k:j.k,c:j.k<.3?RED:SAND,on:j.k<.3})
  }
  if(g.t>g.nextWave){g.nextWave=g.t+18;const p=pick(g,here(g))||g.players[0];wave(g,step(p,g.rng()*6.28,85),pick(g,[['hawker','buyer'],['goldbug','hawker'],['brasscrab']]),3+here(g).length)}
  if(g.held<HOLD)return
  drop(g,g.jars.map(j=>j.sign));g.completion('sand');for(const j of g.jars)g.fx('rise',g.point(j.id),{c:GOLD,r:36,flash:.2})
  g.announce('三只沙漏一起停住了。架子上的小钟，一口接一口响了起来。','','learn');call(g,'cashier','看库房的账房放下算盘：“谁把钟弄响的？”',3)
 },
 task(g,p,say){
  if(g.flags.sand)return closing(g,p,say,true,'cashier')
  if(!g.jars)return say('翻动沙漏','走到沙漏旁按 F 翻一次，或者先清掉附近的敌人','glassL')
  const low=g.jars.slice().sort((a,b)=>a.k-b.k)[0],title='撑住三只沙漏  '+Math.floor(g.held)+' / '+HOLD+' 秒'
  return say(title,low.k<.35?g.point(low.id).name+'快漏空了 · 过去按 F 翻一下':'哪只快空了就去翻哪只，按 F',low.id)
 },
 errand(g){
  if(!g.jars||g.flags.sand)return null
  const low=g.jars.slice().sort((a,b)=>a.k-b.k)[0]
  return low.k<.62?{...at(g.point(low.id)),use:low.id}:null
 }
}
function start(g){
 if(g.jars)return
 g.held=0;g.nextWave=g.t+8;g.jars=jars.map((id,i)=>({id,k:1-.18*i,sign:mark(g,g.point(id),32,SAND)}))
 g.announce('沙漏开始漏了 · 一只都不能空')
}

/* 收钟人: he deals in other people's hours. */
const peddler={
 turn(g,e,target){
  const k=(e.step-1)%8
  if(k===0)return buy(g,e,target)
  if(k===2)return stalls(g,e)
  if(k===4)return e.hp<e.mhp*.7?three(g,e):hook(g,e,target)
  if(k===6)return hook(g,e,target)
  return false
 },
 tick(g){for(const p of here(g))if(p.debt&&inside(p,p.debt.sign,17))redeem(g,p)},
 stand:(g,p,h)=>h.stall?at(g.threats.find(v=>v.stall&&!v.sway)||h):null,
 errand:(g,p)=>p.debt?{...at(p.debt.sign),hold:4}:null,
 task(g,p,say){return p.debt?say('捡回你的小钟','生命上限变低了 · 跑过去捡起来就恢复',p.debt.sign):null},
 restart(g){for(const p of g.players)p.debt=null},
 meet(g){g.after(2,()=>g.announce('收钟人：“别急着走。你身上，还有一刻钟没卖给我。”','','learn'))},
 end(g){
  for(const p of g.players)if(p.debt)redeem(g,p)
  g.after(2.4,()=>g.announce('收钟人把背上的钟一口一口解下来：“都拿走吧。有几口……是替别人收的。”','','learn'))
  g.after(6.6,()=>g.announce('问他替谁收的，他摇头：“戴兜帽。每次来，都只看有没有同一个名字。”','','learn'))
 }
}
/** A quarter of an hour, off the top of a hero's life, until it is fetched. */
function buy(g,e,target){
 const owe=here(g).filter(p=>!p.debt),who=pick(g,owe)||target
 g.advice='他要收走你的一口小钟 · 横着躲开这条线'
 g.wind(e,1.7,'买你一刻 · 可打断',true,[bar(e,step(e,dir(e,who),230),15,{follow:who.id,freeze:g.t+1.25,length:230})],h=>{
  const hit=here(g).filter(p=>!p.debt&&!(p.invuln>g.t)&&expose(p,h[0]))
  g.harmful(e,h,.14)
  for(const p of hit)if(live(p)){
   const o=g.grid.nearest(...Object.values(step(p,g.rng()*6.28,105))),full=p.mhp
   p.mhp=Math.round(full*.72);p.hp=Math.min(p.hp,p.mhp);p.debt={full,sign:keep(g,mark(g,o,17,VIOLET,{k:1,on:true,bell:true,owner:p.id}))}
   g.fx('beam',p,{to:at(o),c:VIOLET,flash:.3});g.note(p,'一口小钟被收走了 · 生命上限变低，跑过去捡回来')
  }
 },1.4)
 return true
}
function redeem(g,p){
 const d=p.debt;if(!d)return
 p.debt=null;drop(g,[d.sign]);p.mhp=Math.max(p.mhp,d.full);if(live(p)){g.heal(null,p,p.mhp*.12);g.fx('nova',p,{c:GOLD,r:28,flash:.2});g.note(p,'小钟捡回来了 · 生命上限恢复')}
}
/** Five bells laid out; four of them cannot keep still. */
function stalls(g,e){
 const spots=g.z.stalls.map(s=>spot(s)),real=Math.floor(g.rng()*spots.length),sec=e.hp<e.mhp*.5?4:4.8
 g.advice='五口钟，四口在晃 · 站到不动的那口旁边'
 g.wind(e,sec,'摆摊 · 哪一口是真的',false,spots.map((o,i)=>mark(g,o,34,GOLD,{stall:true,bell:true,sway:i!==real?1+i%3:0,end:g.t+sec})),marks=>{
  const safe=marks[real];let missed=0
  for(const h of marks)g.fx(h===safe?'rise':'burst',h,{c:h===safe?GOLD:VIOLET,r:36,flash:.15})
  for(const p of here(g))if(!inside(p,safe,safe.r)){missed++;g.hurt(p,e,.46,{dot:true})}
  g.advice=missed?'看仔细 · 真的那口一动不动':'认出来了 · 他愣了一下，集中攻击'
  if(!missed)g.fracture(null,e,3)
 },1.6)
 return true
}
/** Three of him. The one with bells on his back is the one who bleeds. */
function three(g,e){
 if(g.mobs.some(v=>live(v)&&v.kind==='standin'))return hook(g,e,pick(g,here(g))||g.players[0])
 const [x,y]=g.z.center,o={x,y:y+20},a=g.rng()*TWO,places=[0,1,2].map(i=>g.grid.nearest(...Object.values(step(o,a+i*TWO/3,88))))
 g.advice='他变成了三个 · 背上有钟的那个才是真的'
 g.wind(e,1.2,'分身',false,[disk(e,40)],h=>{
  g.harmful(e,h,.12);shuffle(g,places);Object.assign(e,places[0]);e.stun=0
  for(const p of places.slice(1)){const v=g.spawn('standin',p,'adds');Object.assign(v,{mhp:Math.round(e.mhp*.05),aggro:closest(g.players,p,Infinity)?.id,scale:e.scale,radius:e.radius,until:g.t+14});v.hp=v.mhp;v.attackAt=g.t+1.4}
  for(const p of places)g.fx('smoke',p,{c:VIOLET,r:38})
  g.after(14,()=>{for(const v of g.mobs)if(v.kind==='standin'&&live(v)){g.cancel(v);v.gone=true;g.fx('smoke',v,{c:VIOLET,r:26})}})
 },1.1)
 return true
}
/** Called when one of the empty robes is struck down. */
export function burstRobe(g,v){
 const h={id:g.id(),source:0,start:g.t,end:g.t+1,c:RED,...disk(v,52)};g.threats.push(h)
 g.after(1,()=>{g.fx('burst',h,{c:VIOLET,r:52,flash:.25,shake:.5});for(const p of here(g))if(!(p.invuln>g.t)&&expose(p,h))g.hurt(p,g.boss,.24)})
}
function hook(g,e,target){
 const far=here(g).sort((a,b)=>dst(b,e)-dst(a,e))[0]||target
 g.advice='钩子会把人拽过去 · 横着躲开'
 g.wind(e,1.25,'钩秤',false,[bar(e,step(e,dir(e,far),240),13,{follow:far.id,freeze:g.t+.9,length:240})],h=>{
  const hit=here(g).filter(p=>!(p.invuln>g.t)&&expose(p,h[0]));g.harmful(e,h,.13,{physical:true})
  for(const p of hit)if(live(p))g.impel(p,step(e,dir(e,p),26),220,.3,.1)
  if(hit.length)g.wind(e,1,'算盘',false,[disk(e,62)],q=>g.harmful(e,q,.2,{physical:true}),1.4)
 },1.4)
 return true
}

/* 沉沙庭: bags from the heap to three sluices. Whoever carries cannot fight. */
const gates=['sluice1','sluice2','sluice3'],bags=g=>{const n=Math.max(g.size||1,here(g).length);return n>5?4:n>3?3:2}
const court={
 demands:[...gates,'sluicer'],wake:'sluicer',locked:'三道闸口都要堵上',
 brief:'到沙袋堆按 F 扛一袋，送到闸口。扛着的人不能出手，其他人护着他',
 bars(g,p){return p.load?.kind==='bag'},
 use(g,p,b){
  if(b.id==='pile'){
   if(gates.every(k=>g.flags[k]))return g.note(p,'闸口都堵上了')
   if(p.load)return g.note(p,'已经扛着一袋了 · 送到闸口去')
   return g.channel(p,'扛沙袋',.5,()=>{p.load={kind:'bag',name:'沙袋'};g.fx('rise',p,{c:SAND,r:18});g.note(p,'扛起了沙袋 · 送到最近的闸口，路上不能出手')})
  }
  if(!p.load)return g.note(p,'先到沙袋堆扛一袋过来')
  if(foes(g,b,44))return g.note(p,'闸口旁有敌人 · 让同伴先打退他们')
  g.channel(p,'堵闸口',.5,()=>{
   if(!p.load||g.flags[b.id])return
   p.load=null;const s=g.sluice[b.id];s.n++;g.fx('burst',b,{c:SAND,r:36,shake:.5})
   if(s.n<bags(g))return
   drop(g,[s.sign]);g.completion(b.id);const n=gates.filter(k=>g.flags[k]).length
   g.announce(n<3?b.name+'堵住了 · 还剩 '+(3-n)+' 道':'沙停了。墙上那道最高的线，再也没有往上走。',n<3?undefined:'',n<3?'info':'learn')
   if(n===3){for(const q of g.players)q.load=null;call(g,'sluicer','有人从沙里爬了出来：“关了闸，时间就走了。你们知不知道？”',3)}
  })
 },
 tick(g){
  for(const p of g.players)if(p.load&&!live(p))p.load=null;else if(p.load)p.slow=Math.max(p.slow,g.t+.3)
  if(gates.every(k=>g.flags[k])||!g.players.length)return
  g.sluice??=Object.fromEntries(gates.map(id=>[id,{n:0,sign:mark(g,g.point(id),32,SAND)}]))
  for(const id of gates)if(!g.flags[id])Object.assign(keep(g,g.sluice[id].sign),{k:g.sluice[id].n/bags(g)})
  g.nextWave??=g.t+20
  g.crowded=g.mobs.filter(v=>live(v)&&v.aggro).length>2
  if(g.t>g.nextWave){g.nextWave=g.t+16;const b=g.point(pick(g,gates.filter(k=>!g.flags[k])));wave(g,b,pick(g,[['sander','goldbug'],['sandray','sander'],['brasscrab']]),2+here(g).length)}
 },
 task(g,p,say){
  const left=gates.filter(k=>!g.flags[k]),n=3-left.length,title='堵住闸口  '+n+' / 3'
  if(!left.length)return closing(g,p,say,true,'sluicer')
  const clear=left.filter(k=>!foes(g,g.point(k),100))
  if(!clear.length)return say(title,'先清掉闸口旁的敌人，再去扛沙袋',closest(g.mobs.filter(live),g.point(left[0]),Infinity))
  const near=left.slice().sort((a,b)=>foes(g,g.point(a),100)-foes(g,g.point(b),100)||dst(p,g.point(a))-dst(p,g.point(b)))[0],s=g.sluice?.[near]
  if(p.load)return say(title,'扛着沙袋 · 送到'+g.point(near).name+'，还差 '+(bags(g)-(s?.n||0))+' 袋',near)
  const carrier=g.players.find(q=>q.load&&q!==p)
  return say(title,carrier?'扛一袋沙，或者护着'+named(carrier):'到沙袋堆按 F 扛一袋，送到闸口','pile')
 },
 errand(g,p,auto){
  const left=gates.filter(k=>!g.flags[k]),open=left.filter(k=>!foes(g,g.point(k),90))
  if(!left.length||!p.load&&(!open.length||g.crowded))return null
  const crew=here(g).filter(auto),i=crew.indexOf(p)
  // Two carry, the rest keep the way clear.
  if(!p.load&&(i<0||i>=Math.max(1,Math.min(2,crew.length-1))||g.mobs.some(v=>v.aggro===p.id&&live(v)&&dst(v,p)<60)))return null
  const id=p.load?(open.length?open:left).slice().sort((a,b)=>dst(p,g.point(a))-dst(p,g.point(b)))[0]:'pile'
  if(p.load&&foes(g,g.point(id),44)&&dst(p,g.point(id))<40)return {...at(g.point(id)),hold:30}
  return {...at(g.point(id)),use:id}
 },
 restart(g){for(const p of g.players)p.load=null}
}

/* 平沙厅: two plates and a floor of sand that only wants to lie level. */
const LEVEL=28,BAND=.24
const floor65={
 demands:['level','scaler'],wake:'scaler',locked:'沙面还没有平',
 brief:'两块踏板，哪边人多沙就往哪边流。让沙面停在中间绿色的一段里，一共 '+LEVEL+' 秒',
 use:(g,p)=>g.note(p,'站在踏板上就行，不用按键'),
 tick(g,dt){
  if(g.flags.level||!g.players.length)return
  if(!g.scale){
   if(!quiet(g)&&g.t-g.spawnTime<40)return
   g.scale={s:.55,held:0,drift:.03,turn:g.t+8};g.nextWave=g.t+12
   g.plates=g.z.plates.map(([x,y],i)=>mark(g,{x,y},42,i?SKY:GOLD,{n:0}))
   g.dial={id:g.id(),source:0,support:true,start:g.t,end:g.t+1e6,shape:'gauge',...spot(g.z.gauge),r:120,k:0,band:BAND,held:0,c:MINT}
   g.announce('沙子开始流了 · 左右两边站人，让沙面停在绿色那段')
  }
  const c=g.scale,n=g.plates.map(h=>h.n=here(g).filter(p=>inside(p,h,h.r)).length)
  if(g.t>c.turn){c.turn=g.t+6+g.rng()*5;c.drift=(.025+.03*g.rng())*(g.rng()<.5?-1:1)}
  c.s=clamp(c.s+(clamp(n[1]-n[0],-2,2)*.1+c.drift)*dt,-1,1)
  const good=Math.abs(c.s)<BAND;if(good)c.held+=dt
  for(const h of g.plates)keep(g,h);Object.assign(keep(g,g.dial),{k:c.s,held:Math.min(1,c.held/LEVEL)})
  if(g.t>g.nextWave){g.nextWave=g.t+16;wave(g,spot(g.z.plates[g.rng()<.5?0:1]),pick(g,[['sander','goldbug'],['sandray','sander'],['brasscrab']]),6)}
  if(c.held<LEVEL)return
  drop(g,[...g.plates,g.dial]);g.completion('level');g.fx('nova',spot(g.z.gauge),{c:MINT,r:90,flash:.4});g.announce('沙面平了，像一张很久没有人动过的纸。','','learn')
  call(g,'scaler','称沙子的人抬起头：“平了？平了就没有下一回了。”',3)
 },
 task(g,p,say){
  if(g.flags.level)return closing(g,p,say,true,'scaler')
  const c=g.scale
  if(!c)return say('清空平沙厅  还剩 '+g.mobs.filter(live).length+' 只','清完就开始平沙',nearFoe(g,p))
  const title='让沙面停在中间  '+Math.floor(c.held)+' / '+LEVEL+' 秒',n=g.plates.map(h=>h.n)
  if(Math.abs(c.s)<BAND)return say(title,'正好 · 左右站一样多的人',null)
  return say(title,c.s>0?'沙偏右了 · 左边多站一个人':'沙偏左了 · 右边多站一个人',c.s>0?n[0]>n[1]?null:'plateL':n[1]>n[0]?null:'plateR')
 },
 errand(g,p,auto){
  const c=g.scale;if(!c||g.flags.level)return null
  const n=[0,0],crew=here(g),goal=clamp(Math.round(-(c.s*4+c.drift*14)),-1,1)
  for(const q of crew)if(!auto(q))g.plates.forEach((h,i)=>{if(inside(q,h,h.r))n[i]++})
  for(const q of crew)if(auto(q)){
   const d=n[1]-n[0],i=d<goal?1:d>goal?0:-1
   if(i>=0)n[i]++
   if(q===p)return i<0?{x:451,y:350,hold:50}:{...at(g.plates[i]),hold:30}
  }
  return null
 }
}

/* 日影厅: the sun stands still and the shadows walk. */
const GRAINS=12
const shadow=(g,i,t=g.t)=>{const [x,y]=g.z.sun,a=i*TWO/4+(t-(g.dawn||0))*.15;return {x:x+Math.cos(a)*225,y:y+Math.sin(a)*112}}
const walk={
 demands:['grains','gnomon'],wake:'gnomon',locked:'沙晶还没有收齐',
 brief:'晒到太阳会一直掉血。跟着柱子的影子走，把沿路的沙晶收齐',
 tick(g,dt){
  if(!g.players.length)return
  if(!g.shades){
   if(!quiet(g))return
   g.dawn=g.t;g.shades=[0,1,2,3].map(i=>({id:g.id(),source:0,support:true,start:g.t,end:g.t+1e6,shape:'shade',...shadow(g,i),r:46,c:'#1b2036'}))
   g.grains=Array.from({length:GRAINS},(_,i)=>{const a=(i+.5)*TWO/GRAINS,k=[.8,1,1.16][i%3],[x,y]=g.z.sun,o=g.grid.nearest(x+Math.cos(a)*225*k,y+Math.sin(a)*112*k);return mark(g,o,13,SAND,{grain:true,k:1,on:true})})
   g.burnAt=g.t+5;g.nextWave=g.t+18;g.announce('太阳出来了 · 跟着影子走，一路收沙晶','','title')
  }
  if(!g.flags.grains)g.shades.forEach((h,i)=>Object.assign(h,shadow(g,i)))
  for(const h of g.shades)keep(g,h)
  if(g.flags.grains)return
  for(const h of g.grains)keep(g,h)
  for(const p of here(g)){
   const got=g.grains.find(h=>inside(p,h,15))
   if(got){g.grains=g.grains.filter(h=>h!==got);drop(g,[got]);g.fx('rise',got,{c:GOLD,r:22,flash:.1});g.fx('number',p,{text:'沙晶 '+(GRAINS-g.grains.length)+' / '+GRAINS,style:'word',c:SAND})}
  }
  if(g.t>g.burnAt){g.burnAt=g.t+.7;for(const p of here(g))if(!g.shades.some(h=>inside(p,h,h.r)))g.hurt(p,null,.03,{must:true,dot:true})}
  if(g.t>g.nextWave){g.nextWave=g.t+20;wave(g,spot(g.z.sun),pick(g,[['sander','goldbug'],['sandray','sander']]),5)}
  if(g.grains.length)return
  // The shadows stop and grow, so the fight that follows has room.
  g.shades.forEach((h,i)=>h.r=i%2?0:150);g.shades=g.shades.filter(h=>h.r)
  g.completion('grains');g.announce('影子停下来了。沙晶拼成半只沙漏，里面一粒沙也没有。','','learn');call(g,'gnomon','柱子动了一下。那不是柱子，是一个站了很久的人。',3)
 },
 task(g,p,say){
  if(g.flags.grains)return closing(g,p,say,true,'gnomon')
  if(!g.shades)return say('清空日影厅  还剩 '+g.mobs.filter(live).length+' 只','趁太阳还没出来，先清完',nearFoe(g,p))
  const n=GRAINS-g.grains.length,mine=g.shades.find(h=>inside(p,h,h.r)),next=closest(g.grains.map(h=>({...h,hp:1})),mine||p,Infinity)
  return say('收沙晶  '+n+' / '+GRAINS,mine?'跟着影子走，碰到沙晶就会收起来':'晒到太阳了 · 快躲进影子',mine?next:closest(g.shades.map(h=>({...at(h),id:h.id,hp:1})),p,Infinity))
 },
 errand(g,p,auto){
  if(!g.shades||g.flags.grains)return null
  const i=Math.max(0,here(g).indexOf(p))%g.shades.length,o=shadow(g,i,g.t+.5),got=g.grains.find(h=>dst(h,o)<44)
  return got&&p.hp>p.mhp*.35?{...at(got),hold:3}:{...o,hold:8}
 }
}

/* 沙时守: he turns the glass over so that nobody has to see it empty. */
const last={
 turn(g,e,target){
  const end=e.hp<e.mhp*.25,k=(e.step-1)%8
  if(end&&!e.last){e.last=true;e.step=0;g.advice='最后一粒沙 · 全力打完，别再碰沙漏';g.announce('最后一粒沙 · 别再碰沙漏','','title');g.after(1.6,()=>g.announce('沙时守：“再翻一次。就一次。求你们了。”','','learn'))}
  if(k===0)return rewind(g,e)
  if(k===2)return quick(g,e)
  if(k===4)return end?rewind(g,e):glasses(g,e)
  if(k===6)return shades(g,e)
  return false
 },
 use(g,p,b){
  if(!b.id.startsWith('hour'))return false
  const e=g.boss;if(!g.bossActive||!live(e))return true
  if(!e.last){g.note(p,'沙漏亮起来的时候，站进圈里就行，不用按键');return true}
  g.channel(p,'翻沙漏',.8,()=>{if(!live(e))return;const n=e.mhp*.08;e.hp=Math.min(e.mhp,e.hp+n);g.fx('beam',b,{to:at(e),c:RED,flash:.4});g.announce(named(p)+'翻动了沙漏 · 沙时守恢复了生命')})
  return true
 },
 stand(g,p,h,auto){
  if(!h.hour)return null
  const list=g.threats.filter(v=>v.hour),crew=here(g),n=list.map(v=>crew.filter(q=>!auto(q)&&inside(q,v,v.r+40)).length)
  for(const q of crew)if(auto(q)){const i=list.map((v,i)=>[n[i],dst(q,v),i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[0][2];n[i]++;if(q===p)return at(list[i])}
  return null
 },
 meet(g){g.after(2,()=>g.announce('沙时守把沙漏翻了过来：“还早呢。今天，还没有过去。”','','learn'))},
 end(g){
  g.after(2.4,()=>g.announce('最后一粒沙落了下去。没有响声，也没有别的事发生。只是，天慢慢暗了。','','learn'))
  g.after(7,()=>g.announce('第四口、第五口钟一起响了。很多年来，沙海第一次有了晚上。','','learn'))
 }
}
/** 倒放: everybody is pulled back to where they stand now. */
function rewind(g,e){
 const crew=here(g),spots=crew.map(p=>mark(g,p,20,VIOLET,{past:p.id,k:1,on:true,end:g.t+2.8}))
 g.advice='倒放 · 三秒后会被拉回自己的影子里，落地马上走开'
 g.wind(e,2.8,'倒放',false,spots,marks=>{
  for(const h of marks){const p=here(g).find(q=>q.id===h.past);if(p){g.fx('smoke',p,{c:VIOLET,r:20});g.impel(p,at(h),900,.28,.1)}}
  g.advice='快离开脚下的圈'
  g.wind(e,e.last?1.15:1.35,'倒放 · 离开影子',false,marks.map(h=>disk(h,47,{c:VIOLET})),h=>g.harmful(e,h,.36,{slow:.8}),1.5)
 },.05)
 return true
}
/** 流沙: the middle of the floor drinks. Walk outward, or roll. */
function quick(g,e){
 const [x,y]=g.z.center,o={x,y:y+30},n=e.last?6:5
 g.advice='流沙把人往中间拽 · 朝外跑，或者翻滚'
 g.wind(e,1.3+n*.85,'流沙',false,[disk(o,74,{c:SAND})],h=>{g.fx('meteor',o,{r:110,c:SAND,shake:1.5,flash:.4});g.harmful(e,h,.42)},1.6)
 const cast=e.cast;if(!cast)return true
 for(let i=0;i<n;i++)g.after(1.2+i*.85,()=>{
  if(e.cast!==cast)return
  g.fx('wave',o,{to:o,r:74,c:SAND})
  for(const p of here(g))if(!p.dash&&!(p.invuln>g.t)){const d=dst(p,o);if(d<240&&d>14)g.impel(p,step(p,dir(p,o),Math.min(31,d-8)),40,.26,0);if(d<74)g.hurt(p,e,.07,{dot:true})}
 },e)
 return true
}
/** 三只沙漏: three heroes, three glasses, at the same time. */
function glasses(g,e){
 const crew=here(g),pads=['hour1','hour2','hour3'].map(k=>mark(g,g.point(k),40,GOLD,{hour:true,share:true,n:0,need:1,end:g.t+6.5}))
 g.advice='三只沙漏一起漏 · 分头站进三个圈里'
 g.wind(e,6.5,'三只沙漏 · 分头去守',false,pads,marks=>{
  const need=Math.min(3,here(g).length),got=marks.filter(h=>here(g).some(p=>inside(p,h,h.r))).length,miss=Math.max(0,need-got)
  for(const h of marks)g.fx('nova',h,{c:here(g).some(p=>inside(p,h,h.r))?GOLD:RED,r:44,flash:.25,shake:.5})
  if(!miss){g.fracture(null,e,4);g.advice='都守住了 · 他停了一下，集中攻击';return}
  e.hp=Math.min(e.mhp,e.hp+e.mhp*.035*miss);g.fx('heal',e,{c:SAND,r:40});for(const p of crew)if(live(p))g.hurt(p,e,.16*miss,{dot:true})
  g.advice='漏空了 '+miss+' 只 · 下一次三个人分头去'
 },1.6)
 return true
}
function shades(g,e){
 const all=g.z.shades.map(s=>spot(s,{r:45})),two=shuffle(g,all.slice()).slice(0,e.last?1:2)
 g.advice='只有柱子的影子里晒不到 · 站进去'
 g.wind(e,3.7,'日影',false,[disk(e,229,{shape:'all',safeList:two,c:'#ffb45c'})],()=>{
  let burnt=0;for(const p of here(g))if(!two.some(s=>inside(p,s,s.r))){burnt++;g.hurt(p,e,.56,{dot:true})}
  g.fx('meteor',e,{r:157,c:'#ffb45c',shake:1.6,flash:.6});g.advice=burnt?'下一次早点躲进影子':'躲过去了 · 接着打'
 },1.6)
 return true
}
export const dune={61:market,62:vault,63:peddler,64:court,65:floor65,66:walk,67:last}
