/** The snow: 雪下驿站 (floors 54-56) and 第四座钟楼 (57-60). Each entry says
 * what the floor asks for and how it answers; journey.js and encounters.js
 * call the parts that are there:
 *   demands, locked, brief, wake   what opens the exit, and the words for it
 *   tick(g,dt)                     every step        use(g,p,b)  F on a point
 *   task(g,p,say)                  the line at the top of the screen
 *   errand(g,p,auto)               where somebody run by the computer helps
 *   stand(g,p,h,auto)              the same for one mark on the floor
 *   turn(g,e,target)               a boss's own moves; false: a plain one
 *   bars(g,p,how)                  true: this blow or skill does not happen */
import {dir,dst,step,U} from './core.js'
import {live,at,closest,inside,expose} from './combat.js'
import {here,named,foes,mark,keep,drop,spot,quiet,packUp,chiefOf,nearFoe,pick,shuffle,wave,call,sweepAll,closing,lengths,along,GOLD,SKY,RED,PALE,FIRE} from './stagecraft.js'

const ICE='#9fd8ff'
const disk=(o,r,more)=>({shape:'circle',...at(o),r,...more})
const fan=(o,to,r,angle,more)=>({shape:'cone',...at(o),a:dir(o,to),r,angle,...more})
const bar=(o,to,r,more)=>({shape:'line',...at(o),to:at(to),r,...more})

/* 风雪路: three braziers. Each one lit is a place where the blizzard cannot
 * reach, and the blizzard comes as soon as the first burns. */
const fires=['fire1','fire2','fire3']
const road={
 demands:[...fires,'usher'],wake:'usher',locked:'三只火盆都要点着，还要打倒封门的雪客',
 brief:'清掉火盆旁的敌人，按 F 点火。风雪刮起来时，回到亮着的火盆旁边',
 use(g,p,b){
  if(foes(g,b,58))return g.note(p,'先打倒火盆旁的敌人')
  g.channel(p,'点火',1,()=>{
   if(g.flags[b.id])return
   g.completion(b.id);g.fx('nova',b,{c:FIRE,r:44,flash:.3})
   const n=fires.filter(k=>g.flags[k]).length
   if(n===1){g.stormAt=g.t+9;g.announce('火点着了 · 风雪快来了，记住火盆在哪')}
   else if(n===3)g.announce('三只火盆都亮了 · 驿站的灯也亮了','','learn')
  })
 },
 tick(g){
  g.hearth??={}
  const lit=fires.filter(k=>g.flags[k])
  for(const k of lit){const h=g.hearth[k]??=mark(g,g.point(k),58,FIRE,{k:1,on:true});keep(g,h)}
  if(!lit.length||g.ready()||!g.players.length||g.t<g.stormAt)return
  g.stormAt=g.t+17;g.storms=(g.storms||0)+1
  if(g.storms===1)g.announce('风雪来了 · 快回到亮着的火盆旁边','','title')
  sweepAll(g,5.5,lit.map(k=>({...at(g.point(k)),r:58})),.42,ICE,()=>{for(const k of lit)g.fx('nova',g.point(k),{c:FIRE,r:58,flash:.15,shake:.5})})
 },
 task(g,p,say){
  const left=fires.filter(k=>!g.flags[k]),n=3-left.length
  if(!left.length)return closing(g,p,say,true,'usher')
  const next=left[0],b=g.point(next)
  return foes(g,b,58)?say('点着火盆  '+n+' / 3','先打倒'+b.name+'旁边的敌人',b):say('点着火盆  '+n+' / 3','走到'+b.name+'旁边按 F'+(n?'，风雪来了就回到亮着的火旁边':''),next)
 }
}

/* 驿站大堂: four guests asleep over the bowl they never got. */
const want={bowl1:'“冷……冷得牙都在抖。来一碗热的，多放姜。”',bowl2:'“走了一天山路，饿坏了。要能吃饱的，多放葱。”',bowl3:'“今天是她的生日。要甜的，她爱吃甜的。”',bowl4:'“咳……咳……大夫说了，再苦也得喝完。”'}
const guests=['guest1','guest2','guest3','guest4'],bowls=Object.keys(want)
const thanks=['客人睁开了眼：“……外面，还在下雪？”','客人喝了一口，忽然笑了：“我想起来了，我家就在山那边。”','客人捧着碗，眼泪掉了进去：“我让她等了多久？”','客人站起来，朝你鞠了一躬：“多少钱？……哦，不用付了。该走了。”']
const asks=g=>g.wants??=Object.fromEntries(shuffle(g,[...bowls]).map((b,i)=>[guests[i],b]))
const hall={
 demands:[...guests,'waiter'],wake:'waiter',locked:'还有客人没醒 · 去柜台端对应的那一碗',
 brief:'清空大堂，听听四位客人想喝什么，再去柜台端来',
 use(g,p,b){
  const w=asks(g)
  if(b.id.startsWith('bowl')){
   if(guests.every(k=>g.flags[k]))return g.note(p,'客人都醒了，不用再端了')
   p.load={kind:'bowl',id:b.id,name:b.name};g.fx('rise',b,{c:GOLD,r:18})
   return g.note(p,'端起了'+b.name+' · 送给想喝它的客人')
  }
  if(!quiet(g))return g.note(p,'先清空大堂里的影子')
  const c=p.load
  if(!c){(g.heard??={})[b.id]=true;return g.announce(b.name+'说梦话：'+want[w[b.id]],'','learn')}
  g.channel(p,'放下碗',.5,()=>{
   if(g.flags[b.id]||p.load!==c)return
   p.load=null
   if(w[b.id]!==c.id){
    (g.heard??={})[b.id]=true;g.fx('nova',b,{c:RED,r:32,flash:.2});g.announce('不是这一碗 · 影子被惊动了')
    g.addWave(step(b,dir(b,{x:450,y:340}),40),['patron','patron','hanger']);return
   }
   const n=guests.filter(k=>g.flags[k]).length
   g.completion(b.id);g.fx('nova',b,{c:GOLD,r:38,flash:.25});g.announce(thanks[n],'','learn')
   if(n===3)call(g,'waiter','伙计从后厨出来了：“都别走。谁让你们结账了？”',3.2)
  })
 },
 task(g,p,say){
  const w=asks(g),left=guests.filter(k=>!g.flags[k]),n=4-left.length
  if(!left.length)return closing(g,p,say,true,'waiter')
  if(!quiet(g))return say('清空大堂  还剩 '+g.mobs.filter(live).length+' 只','清完就能听清客人在说什么',nearFoe(g,p))
  const near=left.slice().sort((a,b)=>dst(p,g.point(a))-dst(p,g.point(b))),b=g.point(near[0]),heard=near.filter(k=>g.heard?.[k])
  if(p.load)return say('送对那一碗  '+n+' / 4','手里端着'+p.load.name+' · 送给想喝它的客人',heard.length?g.point(heard[0]):b)
  if(!g.heard?.[b.id])return say('叫醒客人  '+n+' / 4','走到'+b.name+'身边按 F，听听他想喝什么',b.id)
  return say('去柜台端一碗  '+n+' / 4',b.name+'说：'+want[w[b.id]],{x:535,y:172})
 },
 errand(g,p){
  if(!quiet(g))return null
  const w=asks(g),k=guests.find(k=>!g.flags[k])
  if(!k)return null
  const id=p.load?p.load.id===w[k]?k:guests.find(q=>!g.flags[q]&&w[q]===p.load.id)||w[k]:w[k]
  return {...at(g.point(id)),use:id}
 },
 restart(g){for(const p of g.players)p.load=null}
}

/* 雪夜掌柜: bills under the feet, two fires out of three, the snow that comes
 * in rows, and a closing time that can still be argued with. */
const stoves=g=>g.z.hearths.map(h=>spot(h,{r:44}))
const host={
 turn(g,e,target){
  const low=e.hp<e.mhp*.5,k=(e.step-1)%6,quick=low?.8:1
  if(k===0)return bill(g,e,quick)
  if(k===1){
   g.advice='他抡起了长勺 · 绕到他身后'
   g.wind(e,1.15*quick,'抡勺',false,[fan(e,target,86,1.25)],h=>g.harmful(e,h,.17,{physical:true,slow:1}),1.3*quick);return true
  }
  if(k===2)return douse(g,e)
  if(k===3){
   g.advice='离开脚下的圈 · 这几碗是滚烫的'
   const spots=[...here(g).map(at),...[0,1,2].map(()=>step(target,g.rng()*6.28,45+g.rng()*60))]
   g.wind(e,1.4*quick,'上菜',false,spots.map(o=>disk(o,27)),h=>{g.harmful(e,h,.16);for(const o of h)g.field('ember',o,16,3,FIRE,{damage:.03})},1.3*quick);return true
  }
  if(k===4)return midnight(g,e,low)
  g.advice='打断他 · 别让他关门'
  g.wind(e,2.3,'打烊 · 可打断',true,[disk(e,92)],h=>g.harmful(e,h,.42,{stun:1.2}),1.5*quick)
  return true
 },
 meet(g){g.after(2,()=>g.announce('掌柜翻开账本：“住一晚，赊着。……你也住下吧。”','','learn'))},
 end(g){g.after(2.4,()=>g.announce('掌柜合上账本，把每个人的名字都划掉了：“天亮了，都退房吧。”','','learn'))}
}
/** Each bill falls where you stand; three in one round freeze you. */
function bill(g,e,quick){
 const n=4,count=new Map()
 g.advice='账单落在脚下 · 边打边挪，别挨满三张'
 if(e.hp<e.mhp*.5)wave(g,step(e,2.4,60),['patron','patron'],3)
 const one=k=>g.wind(e,(k?.72:1.3)*quick,'记账 · 第 '+(k+1)+' 张',false,here(g).map(p=>disk(p,23,{c:'#ffd9a0',bill:true})),marks=>{
  for(const p of here(g))if(!(p.invuln>g.t)&&marks.some(h=>expose(p,h))){
   const c=(count.get(p.id)||0)+1;count.set(p.id,c)
   g.fx('number',p,{text:'账单 '+c+' / 3',style:'word',c:'#ffd9a0',who:p.id})
   if(c===3){p.stun=Math.max(p.stun,g.t+2);p.hold=null;g.fx('nova',p,{c:ICE,r:30,flash:.3});g.note(p,'三张账单叠在一起 · 冻住了')}
  }
  g.harmful(e,marks,.1,{slow:.5});for(const h of marks)g.field('ink',h,20,4,'#ffd9a0',{damage:.025})
  if(k+1<n)one(k+1)
 },k+1<n?.05:1.5*quick)
 one(0);return true
}
/** Two stoves go out. The one that stays is never too far to reach. */
function douse(g,e){
 const all=stoves(g),crew=here(g),far=s=>Math.max(0,...crew.map(p=>dst(p,s))),fit=all.filter(s=>s!==e.warm&&far(s)<300)
 const safe=fit.length?pick(g,fit):all.slice().sort((a,b)=>far(a)-far(b))[0]
 g.advice='两只火炉灭了 · 跑到还亮着的那只旁边'
 for(const s of all)if(s!==safe)g.fx('smoke',s,{c:ICE,r:30})
 g.wind(e,4.3,'熄火 · 去亮着的火炉旁',false,[disk(e,229,{shape:'all',safeList:[safe],c:ICE})],()=>{
  let cold=0;for(const p of here(g))if(!inside(p,safe,safe.r)){cold++;g.hurt(p,e,.5,{dot:true})}
  g.fx('nova',safe,{c:FIRE,r:44,flash:.3,shake:1});g.advice=cold?'下一次早点往亮的那边跑':'暖和过来了 · 集中攻击'
  if(!cold)g.fracture(null,e,2.5)
 },1.7)
 return true
}
/** 三更雪: a wall of snow runs across the yard; one row in it is missing. */
function midnight(g,e,twice){
 const rows=[255,365,470],top=150,low=580
 g.advice='雪墙推过来了 · 看准缺口站进去'
 const pass=k=>{
  const row=pick(g,rows.filter(r=>r!==e.row));e.row=row
  const back=(e.pass=(e.pass||0)+1)%2===0,cols=[150,250,350,450,550,650,750];if(back)cols.reverse()
  const lead=1.9,gap=.24,hit=new Set()
  g.wind(e,lead+gap*6,'三更雪',false,[],()=>{if(k<(twice?2:1))pass(k+1)},k<(twice?2:1)?.1:1.5)
  if(!e.cast)return
  cols.forEach((x,i)=>{
   for(const [a,b] of [[top,row-47],[row+47,low]]){
    if(b-a<8)continue
    const h={id:g.id(),source:e.id,start:g.t,end:g.t+lead+gap*i,c:'#bfe4ff',...bar({x,y:a},{x,y:b},50)}
    g.threats.push(h)
    g.after(lead+gap*i,()=>{
     g.fx('wave',h,{to:h.to,r:h.r,c:h.c,flash:.05,shake:.2})
     for(const p of here(g))if(!hit.has(p.id)&&!(p.invuln>g.t)&&expose(p,h)){hit.add(p.id);g.hurt(p,e,.24,{slow:1.2})}
    },e)
   }
  })
 }
 pass(1);return true
}

/* 雪葬坡: two sledges on two tracks. Neither may run far ahead. */
const PACE=[0,15,19,23,26],sides=['sledL','sledR']
const slope={
 demands:[...sides,'sexton'],wake:'sexton',locked:'两辆雪橇都要推到山顶',
 brief:'分成两队，左右两辆雪橇一起往上推。站在旁边它就会走。雪崩来了，躲到大石头下面',
 use:(g,p)=>g.note(p,'站在雪橇旁边就能推动，不用按键'),
 tick(g,dt){
  if(sides.every(k=>g.flags[k])){avalanche(g);return}
  const list=g.sleds??=g.z.tracks.map((t,i)=>{const T=t.map(([x,y])=>({x,y}));return {id:sides[i],i,T,far:lengths(T),at:0,from:0,next:0,idle:0,sign:mark(g,T[0],32,i?SKY:GOLD)}})
  const share=list.map(s=>s.at/s.far.at(-1))
  for(const s of list){
   const b=g.point(s.id),all=s.far.at(-1),crew=here(g).filter(p=>inside(p,b,32)),pack=s.i?'ambushR':'ambushL'
   s.crew=crew.length;s.done=s.at/all
   if(g.flags[s.id])continue
   s.foe=foes(g,b,46)||s.next>0&&packUp(g,pack);s.wait=share[s.i]>share[1-s.i]+.25
   if(crew.length&&!s.foe&&!s.wait){s.at+=PACE[Math.min(4,crew.length)]*dt;s.idle=0;if(!g.begun){g.begun=true;g.stormAt=g.t+10;g.announce('雪橇动了 · 另一边也要有人推，差太多会停下来等')}}
   else if(!crew.length&&(s.idle+=dt)>8)s.at=Math.max(s.from,s.at-4*dt)
   const stop=g.z.halts[s.next]*all
   if(s.at>=stop){
    s.at=s.from=stop
    if(++s.next>=g.z.halts.length){
     Object.assign(b,s.T.at(-1));drop(g,[s.sign]);g.completion(s.id);g.fx('nova',b,{c:GOLD,r:40,flash:.25})
     const both=sides.every(k=>g.flags[k]);g.announce(both?'两辆雪橇都到了。车上那把铲子，柄已经磨细了一半。':'这一辆到了 · 快去帮另一边',both?'':undefined,both?'learn':'info')
     if(both)call(g,'sexton','雪葬人拄着铲子站了起来：“埋下去的东西，不许再挖出来。”',3)
     continue
    }
    g.announce((s.i?'右边':'左边')+'有人拦路 · 打退他们，再接着推');g.wake(pack,closest(g.players,b,Infinity)||g.players[0])
   }
   Object.assign(b,along(s.T,s.far,s.at))
   Object.assign(keep(g,s.sign),at(b),{k:s.at/all,n:s.crew,c:s.foe?RED:s.wait?PALE:s.i?SKY:GOLD})
  }
  avalanche(g)
 },
 task(g,p,say){
  if(sides.every(k=>g.flags[k]))return closing(g,p,say,true,'sexton')
  const list=g.sleds||[],pct=sides.map((k,i)=>g.flags[k]?100:Math.floor((list[i]?.done||0)*100)),title='推雪橇  左 '+pct[0]+'%  ·  右 '+pct[1]+'%'
  const mine=list.find(s=>!g.flags[s.id]&&inside(p,g.point(s.id),32))
  if(mine)return say(title,mine.foe?'雪橇被挡住了，先打倒旁边的敌人':mine.wait?'这边太快了 · 等一等另一边':'别离开，人越多走得越快',mine.foe?closest(g.mobs.filter(live),g.point(mine.id),Infinity):mine.id)
  const left=sides.filter(k=>!g.flags[k]).sort((a,b)=>{const n=k=>list.find(s=>s.id===k)?.crew||0;return n(a)-n(b)||dst(p,g.point(a))-dst(p,g.point(b))})
  return say(title,'分成两队，站在雪橇旁边它就会走，不用按键',left[0])
 },
 errand(g,p,auto){
  const left=(g.sleds||[]).filter(s=>!g.flags[s.id]);if(!left.length)return null
  const n=[0,0],crew=here(g)
  for(const q of crew)if(!auto(q)){const s=left.find(s=>inside(q,g.point(s.id),60));if(s)n[s.i]++}
  let mine=null
  for(const q of crew)if(auto(q)){const s=left.slice().sort((a,b)=>n[a.i]-n[b.i]||a.i-b.i)[0];n[s.i]++;if(q===p)mine=s}
  return mine&&{...at(g.point(mine.id)),hold:20,far:true}
 }
}
function avalanche(g){
 if(!g.begun||g.ready()||g.t<g.stormAt)return
 g.stormAt=g.t+23;g.slid=(g.slid||0)+1
 if(g.slid===1)g.announce('雪崩 · 躲到大石头下面','','title')
 sweepAll(g,5,g.z.lees.map(l=>spot(l,{r:42})),.52,'#cfe6ff',()=>{for(const p of here(g))g.fx('smoke',p,{c:'#e8f4ff',r:60})})
}

/* 冰镜厅: a lamp, a door, and five mirrors. A touch turns one of them. */
const paths={glass1:['glass2','glass5','glass3'],glass3:['glass4','glass2'],glass2:['glass4','glass3','glass5'],glass5:['glass2','glass4'],glass4:['door','glass3','glass5']}
const answerOf={glass1:'glass3',glass3:'glass2',glass2:'glass5',glass5:'glass4',glass4:'door'}
/** Which mirrors the light touches in order, and whether it finds the door. */
export function trace(face){
 const seen=['glass1'];let k='glass1'
 for(;;){const n=paths[k][face[k]];if(n==='door')return {seen,door:seen.length===5};if(seen.includes(n))return {seen,loop:n,door:false};seen.push(n);k=n}
}
/** Which way a mirror looks: at the glass its light goes to, and a little
 * towards the camera, so that its face can be seen. */
const turned=(g,b)=>{const k=paths[b.id][(g.face||{glass1:0,glass2:1,glass3:0,glass4:1,glass5:0})[b.id]],o=k==='door'?spot(g.z.lens):g.point(k);const x=o.x-b.x,y=(o.y-b.y)/.676,l=Math.hypot(x,y)||1;return Math.round(Math.atan2(x/l,y/l+.6)*100)/100}
const mirrors={
 demands:['light','lensman'],wake:'lensman',locked:'灯光还没有照到门上',
 brief:'碰一下冰镜，它就转一次。让灯光走过五面镜子，再照到门上',
 use(g,p,b){
  if(g.flags.light)return g.note(p,'灯光已经照到门上了')
  g.channel(p,'转动冰镜',.35,()=>{
   if(g.flags.light)return
   const f=g.face;f[b.id]=(f[b.id]+1)%paths[b.id].length;g.fx('shine',b,{r:29,c:SKY})
   const r=trace(f)
   if(!r.door)return
   g.completion('light');g.fx('nova',spot(g.z.lens),{c:GOLD,r:60,flash:.4,shake:.6})
   g.announce('灯光照到了门上。冰里慢慢显出一行字：“不。”','','learn')
   call(g,'lensman','擦镜子的人回来了：“谁把灯点上的？他会听见的。”',3)
  })
 },
 tick(g){
  g.face??={glass1:0,glass2:1,glass3:0,glass4:1,glass5:0}
  const r=trace(g.face),eye=k=>k==='door'?spot(g.z.lens):{x:g.point(k).x,y:g.point(k).y-34},key=JSON.stringify(g.face)
  if(g.beamKey!==key){
   drop(g,g.beams||[]);g.beamKey=key;g.lit=r.seen.length
   const stops=[spot(g.z.lamp),...r.seen.map(eye),eye(paths[r.seen.at(-1)][g.face[r.seen.at(-1)]])]
   g.beams=stops.slice(1).map((q,i)=>({id:g.id(),source:0,support:true,start:g.t,end:g.t+1e6,shape:'light',...stops[i],to:q,r:5,c:r.door?'#ffe6a0':'#fff3cf',cut:!r.door&&i===stops.length-2&&!!r.loop}))
  }
  for(const h of g.beams)keep(g,h)
  if(g.flags.light||!g.players.length)return
  g.nextWave??=g.t+30
  if(g.t>g.nextWave&&(g.sent=g.sent||0)<4){g.nextWave=g.t+26;g.sent++;const p=pick(g,here(g))||g.players[0];wave(g,step(p,g.rng()*6.28,90),['mourner','snowmoth','frozen'],7)}
 },
 show:(g,p,b)=>b.id.startsWith('glass')?{face:turned(g,b),marked:!g.flags.light&&trace(g.face||{glass1:0,glass2:1,glass3:0,glass4:1,glass5:0}).seen.includes(b.id),spent:!!g.flags.light}:null,
 task(g,p,say){
  if(g.flags.light)return closing(g,p,say,true,'lensman')
  const n=g.lit||1,r=g.face&&trace(g.face),next=r?.seen.at(-1)||'glass1'
  return say('把灯光引到门上  '+n+' / 5',n===5?'差最后一步 · 让东边的冰镜对准门':'按 F 转镜子，五面都要照到。光断在哪，就去转哪一面',next)
 },
 errand(g){
  if(g.flags.light||!g.face)return null
  const k=Object.keys(answerOf).find(k=>paths[k][g.face[k]]!==answerOf[k])
  return k?{...at(g.point(k)),use:k}:null
 }
}

/* 挂钟庭: one bell for each hero, hung on a tree nobody has read yet. */
const pines=['pine1','pine2','pine3','pine4','pine5','pine6','pine7']
const yard={
 demands:['bells','ringer'],wake:'ringer',locked:'每个人都要让自己的钟响着',
 brief:'树上的小钟刻着你们的名字。走近按 F 看是谁的，本人来敲才会响，大家的钟要同时响着',
 tick(g){
  if(g.flags.bells)return
  const crew=here(g),list=g.hung??=[]
  // A hero who comes late finds a bell too; one who left no longer counts.
  g.hung=list.filter(b=>g.players.some(p=>p.id===b.who))
  for(const p of crew)if(!g.hung.some(b=>b.who===p.id)){const free=pines.filter(k=>!g.hung.some(b=>b.tree===k));if(free.length)g.hung.push({who:p.id,tree:pick(g,free),lit:0})}
  g.rings??={}
  for(const b of g.hung){
   const o=g.point(b.tree),on=b.lit>g.t
   if(b.was&&!on)g.announce(named(g.players.find(p=>p.id===b.who)||{name:''})+'的钟停了 · 再敲一次')
   b.was=on
   if(on)Object.assign(keep(g,g.rings[b.tree]??=mark(g,o,30,GOLD,{on:true})),{k:(b.lit-g.t)/b.span})
   else if(g.rings[b.tree]){drop(g,[g.rings[b.tree]]);delete g.rings[b.tree]}
  }
  const mine=g.hung.filter(b=>crew.some(p=>p.id===b.who))
  if(!mine.length||!mine.every(b=>b.lit>g.t))return
  drop(g,Object.values(g.rings));g.completion('bells');for(const b of mine)g.fx('nova',g.point(b.tree),{c:GOLD,r:46,flash:.25})
  g.announce('大家的钟一起响了。树上每一口钟，都跟着响了起来。','','learn')
  call(g,'ringer','有人在树后面说话：“响成这样，他会难过的。”',3)
 },
 use(g,p,b){
  if(g.flags.bells)return g.note(p,'钟都响起来了')
  if(foes(g,b,50))return g.note(p,'先打倒树旁边的敌人')
  const h=g.hung?.find(h=>h.tree===b.id)
  if(!h){(g.blank??={})[b.id]=true;return g.note(p,'这棵树上的钟，名字被雪盖住了 · 换一棵')}
  const q=g.players.find(q=>q.id===h.who)
  if(h.who!==p.id){if(!h.known){h.known=true;g.announce(b.name+'上，挂着'+named(q)+'的钟')}else g.note(p,'这是'+named(q)+'的钟 · 要他自己来敲');return}
  h.known=true
  g.channel(p,'敲自己的钟',.5,()=>{h.span=p.bot?60:28;h.lit=g.t+h.span;h.was=true;g.fx('nova',b,{c:GOLD,r:34,flash:.2,toll:1});g.note(p,'你的钟响了 · 能响 '+h.span+' 秒')})
 },
 show(g,p,b){
  if(!b.id.startsWith('pine'))return null
  const h=g.hung?.find(h=>h.tree===b.id),q=h&&g.players.find(q=>q.id===h.who)
  return {name:h?.known&&q?named(q)+'的钟':b.name,spent:!!g.flags.bells||!!g.blank?.[b.id]&&!h,marked:!!h?.known&&h.who===p.id&&!(h.lit>g.t)}
 },
 task(g,p,say){
  if(g.flags.bells)return closing(g,p,say,true,'ringer')
  const all=g.hung||[],n=all.filter(b=>b.lit>g.t).length,mine=all.find(b=>b.who===p.id),title='大家的钟同时响  '+n+' / '+all.length
  if(mine?.lit>g.t)return say(title,'你的钟还能响 '+Math.ceil(mine.lit-g.t)+' 秒 · 去帮别人找钟',null)
  if(mine?.known)return say(title,'去敲刻着你名字的那口钟',mine.tree)
  const next=pines.filter(k=>!g.blank?.[k]&&!all.find(b=>b.tree===k)?.known).sort((a,b)=>dst(p,g.point(a))-dst(p,g.point(b)))[0]
  return say(title,'走到松树旁按 F，看看这口钟刻着谁的名字',next)
 },
 errand(g,p){
  // Foes asleep in a far corner are no reason to wait; a fight around a
  // player is. Whatever a helper meets on its own way it fights there.
  const foe=q=>g.mobs.some(v=>live(v)&&!v.dummy&&v.aggro&&dst(v,q)<126)
  if(g.flags.bells||g.pendingWaves>0||here(g).some(q=>!q.bot&&foe(q)))return null
  const mine=g.hung?.find(b=>b.who===p.id)
  if(!mine||mine.lit>g.t+9)return null
  return {...at(g.point(mine.tree)),use:mine.tree,far:true,own:true}
 }
}

/* 哑钟守: he asks for one thing only, and he asks it with a finger. */
const mute={
 jar:{c:ICE,call:'冰棺',lead:'准备打碎冰棺救人',hint:'打碎冰棺，把{0}救出来',self:'你被冻住了 · 等队友打碎冰棺',all:'被冻住了 · 打碎冰棺救人',free:'冰棺碎了 · 人救出来了'},
 turn(g,e,target){
  if(!e.rang&&e.hp<e.mhp*.3&&g.t>(e.ringAt||0))return ringIt(g,e)
  const k=(e.step-1)%8
  if(k===0)return hush(g,e)
  if(k===2)return still(g,e,target)
  if(k===4)return slide(g,e,target)
  if(k===6)return g.rollCall(e)
  return false
 },
 /** Nobody strikes while he holds the finger up. A blow you did not mean to
  * land is simply held back; pressing the button is what he hears. */
 bars(g,p,how){
  const h=g.hush
  if(h&&g.t>=h.from&&g.t<h.until){
   if(p.bot||how==='hit'&&!p.input?.attack)return true
   if(g.t>h.from+.25&&!(p.hushAt>g.t)&&live(g.boss)){
    p.hushAt=g.t+1;h.broke=true;g.fx('beam',g.boss,{to:at(p),c:RED,flash:.4,r:12})
    g.note(p,'你出手了 · 他听见了');g.hurt(p,g.boss,.3,{dot:true})
   }
   return true
  }
  if(how==='cast'&&g.fields.some(f=>f.type==='mute'&&inside(p,f,f.r-4))){g.note(p,'静默圈里放不出技能 · 走出圈再放');return true}
  return false
 },
 tick(g){const e=g.boss;if(g.bossActive&&live(e)&&g.fields.some(f=>f.type==='mute'&&inside(e,f,f.r-8)))e.shell=g.t+.2},
 stand(g,p,h){return h.toll?at(h):null},
 use:(g,p)=>g.note(p,'他举起手的时候，全队站到大钟旁边就行，不用按键'),
 meet(g){g.after(2,()=>g.announce('他没有说话，只把手指竖在嘴边。','','learn'))},
 end(g){g.after(2.4,()=>g.announce('雪停了。很多年来第一次，山里听见了风铃以外的声音。','','learn'));g.after(6.4,()=>g.announce('他开口了，声音很哑：“……谢谢你们，替我说。”','','learn'))}
}
function hush(g,e){
 const lead=1.8,hold=3
 g.advice='别出声 · 停手，什么都别按';g.announce('别出声 · 停手','','title')
 g.hush={from:g.t+lead,until:g.t+lead+hold,broke:false}
 g.wind(e,lead+hold,'别出声 · 停手',false,[],()=>{
  const h=g.hush;g.hush=null
  if(h.broke){g.advice='有人出手了 · 下一次大家一起停';return}
  g.advice='他放下了手 · 趁现在集中攻击';g.fracture(null,e,3.5)
 },1.4)
 return true
}
function still(g,e,target){
 const list=[target,...shuffle(g,here(g).filter(p=>p!==target))].slice(0,here(g).length>4?3:2)
 g.advice='静默圈里放不出技能 · 把他带到圈外打'
 g.wind(e,1.5,'静默',false,list.map(p=>disk(p,58,{c:'#a9c8e8'})),h=>{g.harmful(e,h,.1);for(const o of h)g.field('mute',o,58,12,'#a9c8e8')},1.4)
 return true
}
/** One half of the yard, then the other. */
function slide(g,e,target){
 const a=dir(e,target),half=(a,sec,then,wait)=>g.wind(e,sec,'雪崩 · 换到另一边',false,[{shape:'cone',...at(e),a,r:420,angle:Math.PI/2,c:'#cfe6ff'}],h=>{g.harmful(e,h,.34,{slow:1.2});g.fx('meteor',step(e,a,90),{r:110,c:'#dff0ff',shake:1.2,flash:.3});then?.()},wait)
 g.advice='半边场地要被雪盖住 · 站到亮着的另一半，再换回来'
 half(a,2.5,()=>half(a+Math.PI,2.1,null,1.6),.05)
 return true
}
/** The buried bell. If everyone who can walk is there, it speaks for him. */
function ringIt(g,e){
 const o=g.z.bigbell,crew=here(g),need=crew.length-(crew.length>4?1:0)
 g.advice='全队站到大钟旁边 · 替他敲响它';g.announce('雪里的大钟露出来了 · 都站过去','','title')
 g.wind(e,7.5,'他举起了手',false,[mark(g,spot([o[0],o[1]+24]),52,GOLD,{share:true,toll:true,n:0,need:crew.length,end:g.t+7.5})],([h])=>{
  const inn=here(g).filter(p=>inside(p,h,h.r))
  if(inn.length>=Math.min(need,here(g).length)){
   e.rang=true;g.fx('nova',h,{c:GOLD,r:120,flash:.7,shake:2,toll:13});g.announce('钟响了。那一声，听着像“不”。','','learn')
   g.fracture(null,e,8);g.advice='钟响了 · 他停住了，集中攻击';return
  }
  e.ringAt=g.t+16;g.fx('nova',h,{c:RED,r:60,flash:.4,shake:1.4});for(const p of here(g))g.hurt(p,e,.45,{dot:true})
  g.advice='人没到齐 · 下一次都站到大钟旁边'
 },1.6)
 return true
}
export const frost={54:road,55:hall,56:host,57:slope,58:mirrors,59:yard,60:mute}
