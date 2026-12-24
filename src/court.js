/** 七人庭 (M4, floors 48-51): what its three halls ask for, and what 判钟人
 * does. All of it is about one thing: nobody gets through this place alone.
 * Every function takes the scene; journey.js and encounters.js call them. */
import {dir,dst,step} from './core.js'
import {live,at,closest,inside} from './combat.js'

const GOLD='#ffcb78',SKY='#77def6',RED='#f26041',PALE='#cfe0ff'
const here=g=>g.players.filter(p=>live(p)&&!p.disconnected)
const named=p=>p.alias||p.name
const foes=(g,o,r)=>g.mobs.some(v=>live(v)&&!v.dummy&&dst(v,o)<r)
/** A place to stand on, painted on the floor. k: how full, n: heroes in it. */
const mark=(g,o,r,c,more)=>({id:g.id(),source:0,start:g.t,end:g.t+1e6,shape:'mark',support:true,...at(o),r,c,k:0,...more})
const keep=(g,h)=>{if(!g.threats.includes(h))g.threats.push(h);return h}
const drop=(g,list)=>{g.threats=g.threats.filter(h=>!list.includes(h))}

/** 名字道: the broken stele moves while somebody walks beside it, faster with
 * more hands. Foes next to it stop it, and half way up an ambush waits. */
const PACE=[0,15,19,23,26]
export function haul(g,dt){
 if(g.flags.stele)return
 const b=g.point('stele'),T=g.z.track.map(([x,y])=>({x,y}))
 if(!g.push){
  const far=[0];for(let i=1;i<T.length;i++)far.push(far[i-1]+dst(T[i-1],T[i]))
  g.push={at:0,from:0,next:1,idle:0,far,sign:mark(g,b,30,GOLD)}
 }
 const h=g.push,all=h.far.at(-1),crew=here(g).filter(p=>inside(p,b,30))
 const guard=h.from&&(g.groupAlive('ambush')||g.groupAlive('ambush+'))
 h.crew=crew.length;h.foe=!!guard||foes(g,b,46)
 if(crew.length&&!h.foe){h.at+=PACE[Math.min(4,crew.length)]*dt;h.idle=0;if(!h.begun){h.begun=true;g.announce('石碑动了 · 站在旁边别离开，人越多走得越快')}}
 else if(!crew.length&&(h.idle+=dt)>6)h.at=Math.max(h.from,h.at-5*dt)
 const stop=h.far[g.z.halts[h.next]]
 if(h.at>=stop){
  h.at=h.from=stop
  if(++h.next>=g.z.halts.length){
   drop(g,[h.sign]);Object.assign(b,T.at(-1));g.completion('stele')
   g.announce('石碑立住了。背面还有一行小字：“我说过‘不’。声音太小了。”','','learn')
   g.after(2.8,()=>{g.wake('porter',closest(g.players,b)||g.players[0]);g.announce('守碑的石像醒了')})
   return
  }
  g.announce('有人拦路 · 打退他们，再接着推');g.wake('ambush',closest(g.players,b)||g.players[0])
 }
 let i=1;while(i<T.length-1&&h.at>h.far[i])i++
 const u=(h.at-h.far[i-1])/(h.far[i]-h.far[i-1]),p=T[i-1],q=T[i]
 b.x=p.x+(q.x-p.x)*u;b.y=p.y+(q.y-p.y)*u;h.done=h.at/all
 Object.assign(keep(g,h.sign),at(b),{k:h.done,n:h.crew,c:h.foe?RED:GOLD})
}

/** 投票厅: three round stones, all of them lit at the same time. One fills
 * while somebody stands on it and no foe does. */
const seats=['seatW','seatN','seatE'],ballots=['第一张票：“我改主意了。”','第二张票：“我也是。”','第三张票：“早该有人先说的。”']
export function votes(g,dt){
 if(seats.every(id=>g.flags[id]))return
 const list=g.seats??=seats.map(id=>({id,k:0,lit:0,sign:mark(g,g.point(id),34,PALE)}))
 for(const s of list){
  const b=g.point(s.id),crew=here(g).filter(p=>inside(p,b,28)),foe=foes(g,b,36)
  s.crew=crew.length;s.foe=foe
  if(s.lit){
   if(crew.length)s.lit=Math.max(s.lit,g.t+8)
   else if(g.t>s.lit){s.lit=0;s.k=.5;g.announce(b.name+'暗了 · 再站一会儿')}
  }else{
   s.k=crew.length&&!foe?s.k+dt*(.15+.05*Math.min(3,crew.length-1)):Math.max(0,s.k-dt*.03)
   if(!s.called&&s.k>.3){s.called=true;g.addWave(step(b,dir(b,{x:450,y:320}),46),['juror','echoes','juror'])}
   if(s.k>=1){
    s.k=1;s.lit=g.t+30;g.fx('nova',b,{c:GOLD,r:40,flash:.25})
    const n=list.filter(v=>v.lit).length;g.announce(ballots[n-1],'','learn')
   }
  }
  b.mark=0;Object.assign(keep(g,s.sign),{k:s.lit?Math.min(1,(s.lit-g.t)/30):s.k,n:s.crew,c:s.lit?GOLD:foe&&crew.length?RED:PALE,on:!!s.lit})
 }
 if(list.every(s=>s.lit)){
  drop(g,list.map(s=>s.sign));for(const s of list)g.completion(s.id)
  g.after(3,()=>{g.wake('teller',closest(g.players,{x:450,y:320})||g.players[0]);g.announce('唱票人不认这个结果')})
 }
}

/** 星盘室: the disc in the middle shows an order, the five stars are lit in
 * it. Three rounds, of three, four and five. */
const tally=['一','二','三','四','五']
export function stars(g,p,b){
 const c=g.chart??={round:0,order:null,mode:'',k:0,miss:0,signs:[]}
 if(b.id==='chart'){
  if(c.round>2)return g.note(p,'星图已经走完了')
  if(c.mode==='show')return g.note(p,'看着地上，记住先后')
  if(c.mode!=='walk'&&(g.mobs.some(v=>live(v)&&!v.dummy)||g.pendingWaves>0))return g.note(p,'先清空星盘室里的影子')
  return g.channel(p,'看星图',.7,()=>{if(c.mode!=='show')show(g,c)})
 }
 if(c.round>2)return g.note(p,'星图已经走完了')
 if(c.mode!=='walk')return g.note(p,c.mode?'先看完顺序':'先到中间的星盘按 F 看顺序')
 if(c.order.slice(0,c.k).includes(b.id))return g.note(p,'这颗已经亮了')
 g.channel(p,'点亮',.3,()=>{
  if(c.mode!=='walk'||c.order.slice(0,c.k).includes(b.id))return
  if(b.id!==c.order[c.k]){
   c.miss++;c.mode='';drop(g,c.signs);c.signs=[];c.k=0
   g.fx('nova',b,{c:RED,r:32,flash:.2});g.announce('顺序不对 · 回到中间再看一遍');g.addWave(step(b,dir(b,g.point('chart')),30),['juror','echoes']);return
  }
  drop(g,c.signs.filter(h=>h.next));c.signs=c.signs.filter(h=>!h.next)
  c.signs.push(keep(g,mark(g,b,25,GOLD,{k:1,on:true,label:tally[c.k]})));g.fx('rise',b,{c:GOLD,r:26,flash:.15});c.k++
  if(c.k<c.order.length)return hint(g,c)
  const n=++c.round;c.mode='';c.miss=0;c.order=null
  g.completion('chart'+n);g.fx('nova',g.point('chart'),{c:SKY,r:60,flash:.35,shake:.6})
  g.after(1.4,()=>{drop(g,c.signs);c.signs=[]})
  if(n<3){g.announce('第 '+n+' 段星图亮了 · 还有 '+(3-n)+' 段');g.addWave(g.point('chart'),n===1?['juror','drowned','lantern']:['gavel','juror','echoes'])}
  else{g.announce('星图连成一句话：“七口，不够。”','','learn');g.after(3,()=>{g.wake('reader',p);g.announce('数星的人回来了')})}
 })
}
// Each star also lights small, around the disc: a phone does not see them all.
function show(g,c){
 if(!c.order){
  const list=[1,2,3,4,5].map(i=>'dot'+i)
  for(let i=list.length-1;i>0;i--){const j=Math.floor(g.rng()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  c.order=list.slice(0,3+c.round)
 }
 drop(g,c.signs);c.signs=[];c.k=0;c.mode='show'
 const gap=c.miss?1.15:.95
 c.order.forEach((id,i)=>g.after(.4+gap*i,()=>{
  const b=g.point(id),m=g.point('chart'),near={x:m.x+(b.x-m.x)*.36,y:m.y+(b.y-m.y)*.36}
  for(const [q,r] of [[b,27],[near,15]])g.threats.push(mark(g,q,r,GOLD,{k:1,on:true,label:tally[i],end:g.t+gap*.9}));g.fx('rise',b,{c:GOLD,r:26,flash:.12})
 }))
 g.after(.5+gap*c.order.length,()=>{c.mode='walk';g.announce('按刚才的先后，走到星上按 F');hint(g,c)})
}
/** After two wrong tries the next star is simply pointed out. */
function hint(g,c){if(c.miss>1)c.signs.push(keep(g,mark(g,g.point(c.order[c.k]),27,PALE,{next:true,label:tally[c.k]})))}

/** The line at the top of the screen for the three halls. g is journey's goal
 * maker, s the scene. */
export function task(s,p,g){
 const z=s.z.id,chief=s.mobs.find(v=>live(v)&&v.chief),near=closest(s.mobs.filter(live),p,Infinity)
 if(chief)return g('击败 '+chief.name,'他倒下，门就开了',chief)
 if(z===48){
  const h=s.push
  if(s.flags.stele)return s.flags.porter?g('击退增援','全部打倒后出口开启',near):g('石碑立住了','有人被惊动了',null)
  const pct=Math.floor((h?.done||0)*100)+'%'
  if(h?.foe)return g('推石碑上山  '+pct,'石碑被挡住了，先打倒旁边的敌人',closest(s.mobs.filter(live),s.point('stele'),Infinity))
  return g('推石碑上山  '+pct,'站在石碑旁边它就会走，不用按键，人越多越快','stele')
 }
 if(z===49){
  const list=s.seats||[],lit=list.filter(v=>v.lit).length
  if(seats.every(id=>s.flags[id]))return s.flags.teller?g('击退增援','全部打倒后出口开启',near):g('三张票都改过来了','有人不认这个结果',null)
  const mine=list.find(v=>!v.lit&&inside(p,s.point(v.id),28))
  if(mine)return g('三座圆台一起亮  '+lit+' / 3',mine.foe?'先打倒圆台上的敌人':'站着别走，等它亮起来',mine.id)
  const left=seats.filter(id=>!list.find(v=>v.id===id)?.lit).sort((a,b)=>{const n=id=>list.find(v=>v.id===id)?.crew||0;return n(a)-n(b)||dst(p,s.point(a))-dst(p,s.point(b))})
  return g('三座圆台一起亮  '+lit+' / 3','分头去站，一座亮 30 秒，三座要同时亮着',left[0])
 }
 const c=s.chart,n=c?.round||0
 if(n>2)return s.flags.reader?g('击退增援','全部打倒后出口开启',near):g('星图走完了','有人回来了',null)
 if(c?.mode==='show')return g('记住先后  '+n+' / 3','看着地上，数字亮起来的顺序就是要走的顺序',null)
 if(c?.mode==='walk')return g('按先后点亮星星  '+c.k+' / '+c.order.length,'每人记一颗，轮到了就按 F。忘了就回中间再看一遍',c.miss>1?c.order[c.k]:null)
 if(s.mobs.some(v=>live(v)&&!v.dummy))return g('清空星盘室  还剩 '+s.mobs.filter(live).length+' 只','清完就能看星图',near)
 return g('看星图  '+n+' / 3','走到中间的星盘按 F','chart')
}

/** 天平: as many heroes in one pan as in the other, one more at most. */
export function weigh(g,e){
 const [a,b]=g.z.pans,mid={x:(a[0]+b[0])/2,y:a[1]-34}
 g.impel(e,mid,dst(e,mid)+2,.5,0)
 g.advice='天平 · 两边站一样多的人，最多差一个'
 g.wind(e,5.2,'天平 · 两边站平',false,[a,b].map(([x,y],i)=>({shape:'mark',support:true,pan:i+1,x,y,r:50,c:i?SKY:GOLD,n:0})),pans=>{
  const crew=here(g),side=pans.map(h=>crew.filter(p=>inside(p,h,h.r)).length),out=crew.filter(p=>!pans.some(h=>inside(p,h,h.r)))
  const even=Math.abs(side[0]-side[1])<=1
  for(const h of pans)g.fx('nova',h,{c:even?h.c:RED,r:50,flash:.25,shake:even?.3:1.2})
  for(const p of even?out:crew)g.hurt(p,e,.5,{dot:true})
  if(even&&!out.length){g.fracture(null,e,3.5);g.advice='站平了 · 他停了一下，集中攻击'}
  else g.advice=even?'下一次都站进圈里':'歪了 · 下一次数一数两边的人'
 },1.8)
}
/** 同罪 / 各罪: gather to share one blow, or spread so that none is taken
 * twice. Below half health the second follows the first at once. */
export function verdict(g,e){
 const both=e.hp<e.mhp*.5
 if(both||(e.turned=!e.turned))share(g,e,both)
 else apart(g,e)
}
function share(g,e,more){
 const crew=here(g),pool=crew.filter(p=>p.id!==e.named),who=pool[Math.floor(g.rng()*pool.length)]||crew[0]
 if(!who)return
 e.named=who.id;g.advice='同罪 · 都站到'+named(who)+'的圈里，一起分担'
 g.wind(e,3.1,'同罪 · '+named(who),false,[{shape:'mark',support:true,share:true,...at(who),r:34,c:GOLD,follow:who.id,freeze:g.t+2.4,n:0,need:crew.length}],([h])=>{
  const all=here(g),inn=all.filter(p=>inside(p,h,h.r))
  g.fx('beam',e,{to:at(h),c:GOLD,flash:.5,r:16});g.fx('nova',h,{c:GOLD,r:36,flash:.4,shake:.9})
  for(const p of all)g.hurt(p,e,inn.includes(p)?inn.length>1?.88/inn.length:2:.3,{dot:true})
  if(inn.length===all.length)g.stagger(all[0],e,34)
  g.advice=inn.length===all.length?'分担住了 · 继续打':'下一次都站进圈里'
  if(more)apart(g,e)
 },more?.05:1.7)
}
function apart(g,e){
 g.advice='各罪 · 散开，圈别叠在一起'
 g.wind(e,2.5,'各罪',false,here(g).map(p=>({shape:'circle',apart:true,support:true,...at(p),r:25,c:RED,follow:p.id,freeze:g.t+2.2})),marks=>{
  for(const h of marks)g.fx('burst',h,{c:RED,r:h.r,flash:.12,shake:.3})
  for(const p of here(g)){const n=marks.filter(h=>inside(p,h,h.r-4)).length;if(n)g.hurt(p,e,.1+.22*(n-1),{dot:true})}
 },1.7)
}
/** 六钟对敲: the six bells strike across the floor in pairs, wave after wave. */
const pairs=[[[0,3],[1,4],[2,5]],[[0,2],[2,4],[4,0]],[[1,3],[3,5],[5,1]],[[0,5],[1,4],[2,3]],[[0,2],[0,3],[0,4]],[[5,3],[5,2],[5,1]]]
export function bells(g,e){
 const B=g.z.bells.map(([x,y])=>({x,y})),low=e.hp<e.mhp*.4,n=low?4:3
 g.advice='六钟对敲 · 站到两条线中间的空地上'
 let last=-1
 const wave=k=>{
  let i=Math.floor(g.rng()*pairs.length);if(i===last)i=(i+1)%pairs.length;last=i
  g.wind(e,k?low?1.05:1.25:1.9,'六钟对敲 · '+(k+1)+' / '+n,false,pairs[i].map(([a,b])=>({shape:'line',...B[a],to:B[b],r:11,c:'#ffbd6b'})),h=>{
   for(const l of h)g.fx('nova',l,{c:GOLD,r:22,flash:.08})
   g.harmful(e,h,.2,{slow:.6})
   if(k+1<n)wave(k+1)
  },k+1<n?.05:1.7)
 }
 wave(0)
}
/** At 30% he names one hero for all of it. Everyone else may step in: then
 * the verdict itself falters. It happens once. */
export function bear(g,e,line){
 e.bore=true
 const crew=here(g),who=crew[Math.floor(g.rng()*crew.length)]
 if(!who)return
 g.advice='他只点了'+named(who)+'一个人 · 所有人都站过去'
 g.announce('判钟人：“总得有一个人来担。”','','learn')
 g.wind(e,6.6,'判词 · '+named(who),false,[{shape:'mark',support:true,share:true,...at(who),r:40,c:'#fff0c0',follow:who.id,freeze:g.t+4.4,n:0,need:crew.length}],([h])=>{
  const all=here(g),inn=all.filter(p=>inside(p,h,h.r)),held=inn.length>=all.length-(all.length>4?1:0)
  g.fx('meteor',h,{r:80,c:held?GOLD:RED,shake:1.8,flash:.7})
  for(const p of all)g.hurt(p,e,held?.2:.68,{dot:true})
  if(!held){g.advice='没有扛住 · 下一次谁都别落下';return}
  g.fracture(null,e,7);g.advice='判词裂开了 · 趁现在集中攻击'
  g.announce('判钟人：“……那天要是有一个人先停下来，就好了。”','','learn')
 },2)
 const talker=crew.find(p=>p!==who&&!p.bot)||crew.find(p=>p!==who)||who
 g.after(2.8,()=>g.announce(line(talker.hero),'','learn'),e)
}
/** How many stand in each of his marks, for the screen. */
export const headcount=(g,h)=>{h.n=here(g).filter(p=>inside(p,h,h.r)).length}

/** Where a hero run by the computer goes for one of these marks; null when
 * the mark is not his business. auto: who the computer runs. */
export function stand(g,p,h,auto=q=>q.bot){
 if(h.pan){
  const pans=g.threats.filter(v=>v.pan),n=[0,0],crew=here(g),near=q=>dst(q,pans[0])<=dst(q,pans[1])?0:1
  for(const q of crew)if(!auto(q))n[near(q)]++
  for(const q of crew)if(auto(q)){const i=n[0]===n[1]?near(q):n[0]<n[1]?0:1;n[i]++;if(q===p)return pans[i]}
  return null
 }
 if(h.share)return p.id===h.follow?at(p):at(h)
 if(h.apart){
  if(h.follow!==p.id)return null
  const crew=here(g),[x,y]=g.z.center
  return step({x,y:y+34},crew.indexOf(p)/crew.length*2*Math.PI,92)
 }
 return null
}
/** What is heard when the verdict stops. */
export function silence(g){
 g.after(2.6,()=>g.announce('判词念到一半，停了。六口钟自己响了起来，这一次没有人敲。','','learn'))
 g.after(7,()=>g.announce('很远的地方，有第七口钟应了一声。','','learn'))
}
