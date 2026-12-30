/** 差事: what a bounty or a daily commission may ask for besides hunting. Four
 * kinds, all played out as one of the things on the road (wayside.js), at a
 * named place, for the hero whose errand it is and whoever comes along:
 *   track   follow the prints to whatever made them
 *   find    things lying about, a few of them watched
 *   hold    light a lamp and keep it burning for a minute
 *   escort  a lamp that goes where it must, as long as somebody walks with it
 * Some end with a choice; both answers pay, each in its own way. */
import {dst,dir,step} from './core.js'
import {live,closest} from './combat.js'
import {siteOf,atSite,bountyOpen} from './quests.js'
import {JOBS} from './ways.js'
import {chartGoal} from './hunts.js'

export const HOLD=60
const FIELD=170 // how far from the lamp one may stray
/** What is said on the way. at: at the start, end: when it is done, pick: two
 * answers, each [label, what comes of it]. Bounties have their own words. */
const common={
 track:{at:'脚印还是新的。',foe:'脚印的主人',end:'脚印到这里就没有了。'},
 find:{end:'都找齐了。'},
 hold:{at:'灯点着了。',end:'天亮了一点。灯不用再守了。'},
 escort:{at:'灯自己往前飘了一步，停下来等你。',end:'灯到地方了，落下来，不动了。'},
 dig:{at:'地图上的叉，就在这一带。',foe:'守着箱子的',end:'土里露出一只箱子角。'}
}
export const TOLD={
 b1:{at:'一行人的脚印，旁边跟着一排狼的。',foe:'等人的头狼',end:'脚印到悬崖边就没了。狼群在等的，就是走到这里的那个人。'},
 b2:{at:'磨坊主爬上去了：“你可别走啊！”',end:'“是口小钟，卡在叶片里了！”磨坊主举着它喊。风车吱呀一声，转了。'},
 b6:{end:'五盏灯都还热着。最后一盏的底下，刻着一个“柒”字。',ask:'这五盏灯怎么办？',
  pick:[['交给第七班的家属','老太太挨个擦了一遍，没有哭。她把第三盏抱在怀里：“这盏是他的，他总把灯罩磕掉一个角。”'],['挂在矿口，一直亮着','五盏灯挂成一排。后来有人说，夜里数过去，有时候是六盏。']]},
 b9:{at:'灯一亮，铃声更急了。',end:'铃停了。树下有一双很小的鞋，摆得整整齐齐。'},
 b12:{at:'很小的脚印，一只深，一只浅。',foe:'穿鞋的大蟹',end:'两只小鞋套在蟹钳上。它不知从哪儿捡的，穿着走了一夜。没有孩子丢，万幸。'},
 b13:{at:'守夜人在后面喊：“慢点走，它怕风！”',end:'灯落在陨星旁边。虫子散开了一圈，又慢慢围回来，这次围的是两团光。'},
 b15:{end:'每一口钟上都刻着一个名字，一口都没被敲过。',ask:'这些小钟怎么办？',
  pick:[['还给矿工','矿工把钟揣进怀里，手一直按着：“我不敲。可我得知道它在哪儿。”第二天，矿坑里有人下工了。'],['埋回去，不告诉他们','土填平了，谁也没问起。只有一个矿工收工时，朝这边多看了一眼。']]},
 b17:{at:'掌柜的鞋印，左脚的跟磨掉了一半。',foe:'走昨天路的影子',end:'掌柜坐在地上，手里攥着一把豆子：“我就出来喂个鸡。”他不记得已经过了一夜。'},
 b21:{at:'灯芯只有豆子那么大。它往山上飘。',end:'灯停在一块石头上，旁边已经放着七盏灭了的。这一盏，亮着。'},
 b22:{end:'六口小钟都收齐了，挂回了树上。风一过，它们一口接一口地响，像在点名。'},
 b28:{at:'桥这头的守卫没有回头：“就说是捡的。”',end:'灯到了桥那头。对面的守卫盯着它看了很久。',ask:'他问：“谁叫你送来的？”',
  pick:[['说实话：桥那头的人','他半天没说话，把自己的灯也递了过来：“那你……再跑一趟？”'],['说是捡的','他点点头，把灯挂在桥栏上，挂得很高，高到桥那头也看得见。']]},
 b30:{at:'灯动了。领队抬起头：“哎，我的灯！”',end:'领队追了过来，喘着气，骆驼在他后面站了起来。他这才发现，已经走出这么远了。'},
 b31:{end:'六块砖，一块不少。',ask:'他伸手来接：“砌完就能住人了。”',
  pick:[['把砖递给他','他接过去，抹上泥，砌得很直。“你什么时候搬来？”他问，“给你留了一间朝南的。”'],['告诉他，下面已经没有城了','他拿着砖坐了一会儿。“我知道，”他说，“可我就会砌墙。”他把砖轻轻放下，又拿了起来。']]},
 b33:{at:'姑娘把水瓢一放：“排队，一枚一口！”',end:'水卖完了。姑娘数出一枚铜钱塞给你：“你站了这么久，还没喝呢。这一口算我的。”'},
 b35:{end:'最小的那口，声音也最小。孩子的娘听了一声就捂住了嘴：“对，就是这个声。”'}
}
/** The errands open to this hero right now: [key, goal, words]. */
export function errands(d){
 const b=bountyOpen(d),list=[]
 if(b?.goal.k==='job')list.push(['b',b.goal,TOLD[b.id]||{},b.goal.n-d.bounty])
 for(const [i,g] of (d.daily?.list||[]).entries())if(g.k==='job'&&g.got<g.n)list.push(['d'+i,g,{},g.n-g.got])
 const c=chartGoal(d);if(c)list.push(['c',c,{},1])
 return list
}
const same=(w,g)=>w.kind===g.job&&w.ref===g.ref

/** kit: what wayside.js lends (raise, foes, say, post, drop, near, …). */
export function jobRules(kit){
 const {snap,pick,long,beads,post,raise,foes,say,drop,human,pool}=kit
 const with_=(g,w,r=460)=>g.players.filter(p=>human(p)&&(p.id===w.for||w.people.has(p.id)||dst(p,w)<120)&&dst(p,w)<r)
 const crew=(g,w)=>Math.max(1,with_(g,w).length)
 /** A few foes round a spot; the last errands of a chapter bring more. */
 function ambush(g,w,at,n){
  const list=pool(w.lv),many=Math.min(9,n+Math.floor((crew(g,w)-1)*1.5))
  for(let i=0;i<many;i++){const e=raise(g,w,list[i%list.length],snap(g,step(at,i*6.283/many+.6,54+i%2*16)),.8);e.aggro=closest(g.players.filter(human),e,260)?.id||0}
 }
 /** Somewhere a good walk away, by a way that can be walked. */
 function walk(g,from,min,max){
  for(let i=0;i<30;i++){
   const q=snap(g,step(from,g.rng()*6.283,min*.7+g.rng()*(max-min)*.6)),way=g.grid.path(from,q);if(!way?.length)continue
   const n=long(from,way);if(n>=min&&n<=max&&!g.points.some(b=>b.kind==='exit'&&dst(b,q)<90)&&!g.mobs.some(v=>live(v)&&v.chief&&dst(v,q)<220))return beads(from,way,78)
  }
  return null
 }
 const clear=(g,o,r=44)=>!g.points.some(b=>!b.way&&b.kind!=='cache'&&dst(b,o)<r)&&!g.ways.some(w=>w.job&&dst(w,o)<r)
 function heart(g,s){
  const c=snap(g,s);if(clear(g,c))return pick(c)
  for(let i=0;i<24;i++){const o=snap(g,step(c,i*2.4,40+i*6));if(clear(g,o)&&g.grid.path(c,o)?.length)return pick(o)}
  return pick(c)
 }
 const begin={
  track(g,w){w.steps=walk(g,w,330,620);if(!w.steps||w.steps.length<4)return false;w.steps=[pick(w),...w.steps].slice(0,8);w.i=0},
  find(g,w,p,left){
   w.items=[];const s=siteOf(w.ref)
   for(let i=0;i<160&&w.items.length<left;i++){
    const o=snap(g,step(w,g.rng()*6.283,34+g.rng()*(Math.min(s.r,230)+40-34))),d=dst(o,w)
    if(!atSite(w.ref,{...o,zone:g.z.id})||w.items.some(q=>dst(q,o)<52)||!clear(g,o))continue
    const way=d>8?g.grid.path(w,o):[o];if(!way?.length||long(w,way)>d*2.2+60)continue
    w.items.push(pick(o))
   }
   if(w.items.length<left)return false
   w.items.forEach((o,i)=>post(g,w,'thing'+i,o,'捡起'+w.what,{n:i}));w.got=0;w.of=left
  },
  hold(g,w){w.hp=1;post(g,w,'lamp',w,'点灯')},
  dig(g,w){post(g,w,'dig',w,'往下挖')},
  escort(g,w){w.beads=walk(g,w,420,760);if(!w.beads||w.beads.length<5)return false;w.i=0;w.hp=1;w.of=w.beads.length}
 }
 /** Teeth on the lamp, unless it is fought for. False once it is out. */
 function gnawed(g,w,dt){
  const teeth=foes(g,w).filter(v=>dst(v,w)<52&&!(v.stun>g.t)).length
  w.hp-=teeth*.006*dt
  if(teeth&&g.t>(w.biteAt||0)){w.biteAt=g.t+.6;g.fx('hit',step(w,g.rng()*6.3,4),{c:'#ff8a6a',r:8})}
  if(w.hp<.4&&!w.cried){w.cried=true;for(const p of with_(g,w))g.note(p,'灯快灭了 · 把旁边的怪物打开','','info')}
  return w.hp>0
 }
 const lost=(g,w,text)=>{for(const p of g.players)if(p.id===w.for||w.people.has(p.id)){p.jobAt=g.t+8;if(human(p))g.note(p,text)}drop(g,w)}
 const run={
  track(g,w){
   if(w.foe){if(!foes(g,w).length)done(g,w);return}
   const to=w.steps[w.i],p=closest(g.players.filter(human),to,38)
   if(!p)return
   w.people.add(p.id);g.fx('knack',to,{key:'wayCatch',i:w.i,source:p.id})
   if(w.i<w.steps.length-1){
    w.i++;Object.assign(w,pick(w.steps[w.i]))
    if(w.i===Math.ceil(w.steps.length/2))ambush(g,w,to,2)
    return
   }
   const e=raise(g,w,pool(w.lv)[0],snap(g,step(to,dir(p,to),40)),1.25);g.crown(e,['rage','ward','swift','leech'][Math.floor(g.rng()*4)],1.15)
   e.name=w.say2.foe;e.scale*=1.2;e.aggro=p.id;w.foe=e.id;Object.assign(w,pick(to))
  },
  find(g,w){if(w.got>=w.of&&!foes(g,w).length)done(g,w);else{const p=g.players.find(q=>q.id===w.for),b=p&&closest(g.points.filter(b=>b.way===w.id),p,Infinity);if(b)Object.assign(w,pick(b))}},
  dig(g,w){if(w.foe&&!foes(g,w).length)done(g,w)},
  hold(g,w,dt){
   if(!w.lit)return
   if(!gnawed(g,w,dt))return lost(g,w,'灯灭了 · 回到原处再点一次')
   if(with_(g,w,FIELD).length)w.alone=0
   else if((w.alone=(w.alone||0)+dt)>12)return lost(g,w,'没有人守着，灯灭了 · 回到原处再点一次')
   const t=g.t-w.lit
   if(w.wave<3&&(t>=2+w.wave*17||w.wave&&t>6+w.wave*8&&!foes(g,w).length)){w.wave++;ambush(g,w,w,2+w.wave)}
   if(t>=HOLD){for(const v of foes(g,w))if(live(v)){g.fx('smoke',v,{c:'#ffd27a',r:20});g.cancel(v);v.gone=true}done(g,w)}
  },
  escort(g,w,dt){
   if(!gnawed(g,w,dt))return lost(g,w,'灯灭了 · 回到原处再送一次')
   const by=closest(g.players.filter(human),w,86);if(by)w.people.add(by.id)
   w.stuck=foes(g,w).some(v=>dst(v,w)<130);w.move=!!by&&!w.stuck
   if(!w.move)return
   const to=w.beads[w.i],d=dst(w,to),k=Math.min(1,52*dt/(d||1))
   w.x+=(to.x-w.x)*k;w.y+=(to.y-w.y)*k
   if(d>5)return
   if(++w.i>=w.beads.length)return done(g,w)
   if([Math.floor(w.of/3),Math.floor(w.of*2/3)].includes(w.i))ambush(g,w,w,3)
  }
 }
 /** The work is done; some errands now ask what to do about it. */
 function done(g,w){
  if(w.over)return
  w.over=true;w.move=false;const who=with_(g,w,620),q=w.say2
  for(const p of who)g.note(p,q.end,'g16','learn')
  if(!q.pick)return credit(g,w)
  w.ask=g.t;w.until=g.t+120;g.points=g.points.filter(b=>b.way!==w.id)
  const by=who.find(p=>p.id===w.for)||w,at=snap(g,by);Object.assign(w,pick(at))
  // Side by side where there is room for it, so both can be read at once.
  let two=null
  for(let i=0;i<24&&!two;i++){
   const a=Math.PI/2+(i%2?-1:1)*Math.ceil(i/2)*.26,pair=[-1,1].map(s=>snap(g,step(at,s>0?a:a+Math.PI,66)))
   if(dst(...pair)>96&&pair.every(o=>g.grid.path(at,o)?.length))two=pair
  }
  two||=[snap(g,step(at,-Math.PI/2,40)),snap(g,step(at,Math.PI/2,40))]
  for(const p of who)g.note(p,q.ask+' · 站到其中一处按 F','','info')
  q.pick.forEach((v,i)=>post(g,w,'pick'+i,two[i],v[0],{pick:i}))
 }
 /** Everybody who took part and had this errand gets it counted. */
 function credit(g,w,alt=0){
  for(const p of g.players)if(p.id===w.for||w.people.has(p.id)){
   if(!human(p)||p.data.trial)continue
   p.jobAt=g.t+4
   if(errands(p.data).some(([,goal])=>same(w,goal)))g.deed(p,{k:'job',job:w.kind,ref:w.ref,...w.say2.pick?{alt}:{}})
   else g.pay(p,'帮了一把 · '+JOBS[w.kind].name,{xp:0,gold:20+3*w.lv},w.lv)
  }
  drop(g,w)
 }
 function touch(g,p,b){
  const w=g.ways.find(v=>v.id===b.way);if(!w)return
  if(b.pick!==undefined){
   if(p.id!==w.for)return g.note(p,'这件事由揭悬赏的人来定')
   for(const q of with_(g,w,620))g.note(q,w.say2.pick[b.pick][1],'g16','learn')
   g.fx('nova',b,{c:'#ffd27a',r:40,flash:.2});return credit(g,w,b.pick)
  }
  if(w.kind==='dig')return g.channel(p,'往下挖',1.8,()=>{
   if(!g.ways.includes(w)||w.foe)return
   w.people.add(p.id);g.points=g.points.filter(q=>q!==b);g.fx('burst',w,{c:'#ffd27a',r:30,shake:.4})
   const e=raise(g,w,pool(w.lv).at(-1),snap(g,step(w,1.2,34)),1.3);g.crown(e,['rage','ward','swift','leech'][Math.floor(g.rng()*4)],1.6)
   e.name=w.say2.foe;e.scale*=1.25;e.aggro=p.id;w.foe=e.id;ambush(g,w,w,3);g.note(p,'有东西守着箱子 · 先打倒它们','','title')
  })
  if(w.kind==='hold')return g.channel(p,'点灯',.8,()=>{
   if(!g.ways.includes(w)||w.lit)return
   w.lit=g.t;w.wave=0;w.people.add(p.id);g.points=g.points.filter(q=>q!==b);g.fx('nova',w,{c:'#ffc766',r:60,flash:.3});say(w,w.say2.at,4.5)
  })
  if(w.kind==='find')return g.channel(p,'捡起来',.9,()=>{
   if(!g.points.includes(b))return
   g.points=g.points.filter(q=>q!==b);w.got++;w.people.add(p.id);g.fx('loot',b,{to:pick(p),c:'#ffd27a',r:14})
   // The last one is counted when all is over, the others at once.
   if(w.got<w.of){for(const q of with_(g,w,620))if(errands(q.data).some(([,goal])=>same(w,goal)))g.deed(q,{k:'job',job:'find',ref:w.ref,more:true})}
   if(w.got%2===0)ambush(g,w,b,2)
  })
 }
 /** Begins, or joins, the errand of whoever has come to its place. */
 function start(g,p){
  if(p.jobAt>g.t||p.dead||p.duel||p.hold||g.t-p.lastHit<2)return
  if(g.ways.some(w=>w.job&&(w.for===p.id||w.people.has(p.id))))return
  for(const [key,goal,words,left] of errands(p.data)){
   const s=siteOf(goal.ref);if(s.zone!==g.z.id||Math.hypot(p.x-s.x,p.y-s.y)>s.r+130)continue
   const with2=g.ways.find(w=>w.job&&same(w,goal)&&!w.over);if(with2){with2.people.add(p.id);return}
   // Whatever else was beside the road waits for another day.
   for(const w of g.ways.filter(w=>w.for===p.id&&!w.on))drop(g,w)
   const at=heart(g,s),q={...common[goal.job],...words}
   const w={id:'way'+g.id(),kind:goal.job,job:true,ref:goal.ref,lv:s.lv||p.stat.lv,...at,for:p.id,from:g.t,now:g.t,until:Infinity,on:g.t,people:new Set([p.id]),say2:q,what:goal.what||'失物'}
   g.ways.push(w)
   if(begin[goal.job](g,w,p,left)===false){drop(g,w);p.jobAt=g.t+3;return}
   if(!p.focus)p.focus=key
   if(q.at&&goal.job!=='hold')say(w,q.at,5)
   g.note(p,JOBS[goal.job].name+' · '+tip(w),'','title');return
  }
 }
 const tip=w=>w.ask?'选一个':w.kind==='dig'?w.foe?'打倒守着箱子的怪物':JOBS.dig.tip:w.kind==='track'?w.foe?'打倒'+w.say2.foe:JOBS.track.tip
  :w.kind==='hold'?w.lit?'别让怪物靠近灯，也别走远':'走过去把灯点上':w.kind==='escort'&&w.stuck?'有东西挡路，先打退':JOBS[w.kind].tip
 const goal=w=>({title:JOBS[w.kind].name,hint:tip(w),x:w.x,y:w.y})
 const view=(g,w)=>({job:true,todo:tip(w),
  ...w.kind==='track'?{n:w.i,of:w.steps.length,steps:w.steps.slice(0,w.i+1).map((o,i)=>({x:o.x,y:o.y,a:dir(i?w.steps[i-1]:o,i?o:w.steps[1])}))}:{},
  ...w.kind==='find'?{what:w.what,n:w.got,of:w.of,items:g.points.filter(b=>b.way===w.id&&b.n!==undefined).map(pick)}:{},
  ...w.kind==='hold'?{lit:!!w.lit,hp:Math.max(0,w.hp),left:w.lit?Math.max(0,HOLD-(g.t-w.lit)):0}:{},
  ...w.kind==='escort'?{far:Math.round(100*w.i/w.of)+'%',lit:true,hp:Math.max(0,w.hp),move:w.move}:{},
  ...w.ask?{picks:g.points.filter(b=>b.way===w.id).map(b=>({x:b.x,y:b.y,name:b.name}))}:{}})
 return {run,touch,start,goal,view,over:(g,w)=>{if(w.ask)credit(g,w,0)}}
}
