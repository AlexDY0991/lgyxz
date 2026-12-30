/** 路上的事: things that happen beside a hero on the open maps, and the
 * unfinished words hidden there (whispers.js). One at a time for each hero,
 * a little ahead of where they are going, never on top of a fight. Whoever
 * comes along may join in and is paid as well.
 *
 * g.ways holds what is going on: {id,kind,lv,x,y,for,from,until,on,people}.
 * `on` is the moment somebody joined; until then it waits to be noticed. */
import {dst,dir,step,heroes,debut} from './core.js'
import {live,closest,player} from './combat.js'
import {createProfile,required,grant,killXp,level,record,guideStep,MAX_POTIONS,MAX_LEVEL} from './loot.js'
import {bands} from './world.js'
import {WORDS,WORD_GIFTS,wordKey,heard} from './whispers.js'
import {TUNE} from './tune.js'
import {WAYS,wayKinds,wayKey,met,WARES} from './ways.js'
import {jobRules} from './jobs.js'
export {WAYS,wayKinds,wayKey,met,WARES}

const GOLD='#ffd27a'
const SHOUTS=['救命……','是我啊，你回头看看。','别走那么快，等等我……','你怎么不理我？']
/** What the eight say when they fall in beside you, and when they leave. */
export const COMPANY={
 1:['一个人走这条路？我陪你一段。','前面的路你认得。走吧，我看着。'],
 7:['路这么长，没人说话怎么行。我唱，你打。','歌唱完了，我该往那边走了。'],
 8:['这边冷一点，我习惯。一起走吧。','就到这里。记得把窗关好。'],
 9:['我在高处看见你了。后面有东西跟着，我替你盯。','天还没亮，我得回去守着。'],
 10:['你受伤了？先跟我走一会儿。','好好休息。下次见面，别再带着伤。'],
 11:['让我走前面。我的盾比你的脸大。','这朵花送你，别弄丢。'],
 12:['比一比，看谁先打倒十个？','算平手。下次我不让你。'],
 13:['蛾子说你会迷路，让我来带你。','蛾子困了，我们先回去啦。']
}
export const OIL=1.08
export const oiled=p=>p.oil>p.scene?.world.time?OIL:1
/** Open maps where things happen. */
export const roads=z=>!!bands[z.id]&&!z.dungeon&&!z.arena
const pool=lv=>lv<8?['hound','moss','bee']:lv<13?['hound','soldier','bee']:lv<17?['soldier','mirror','scribe']:lv<21?['acolyte','drake','mirror']:lv<31?['echoes','miner','shell']:lv<36?['frostwolf','frozen','hanger']:['fennec','sander','hourguard']
const human=p=>!p.bot&&!p.disconnected&&live(p)&&!p.duel
const say=(w,text,sec=3.6,at=w)=>{w.say={text,at,until:w.now+sec}}
const near=(g,w,r=520)=>g.players.filter(p=>human(p)&&dst(p,w)<r)

/** A clear place ahead of the hero: walkable, not in a den, not on a door. */
function ahead(g,p,from=120,to=210,room=95){
 for(let i=0;i<26;i++){
  const a=(p.a||0)+(g.rng()-.5)*(2+i*.17),q=snap(g,step(p,a,from+g.rng()*(to-from)))
  const d=dst(p,q);if(d<from*.72||d>to*1.15)continue
  if(g.mobs.some(v=>live(v)&&!v.shard&&dst(v,q)<(v.chief?230:room)))continue
  if(g.points.some(b=>!b.way&&b.kind!=='cache'&&dst(b,q)<62)||g.ways.some(w=>dst(w,q)<260))continue
  const way=g.grid.path(p,q);if(!way?.length||long(p,way)>to*1.9)continue
  return {x:q.x,y:q.y}
 }
 return null
}
const pick=o=>({x:o.x,y:o.y})
/** The nearest place to stand. */
const snap=(g,o)=>g.grid.nearest(o.x,o.y)
const long=(p,way)=>{let n=0,o=p;for(const q of way){n+=dst(o,q);o=q}return n}
/** Points every `gap` along a walk, the last one at its end. */
function beads(p,way,gap){
 const out=[];let o=p,left=gap
 for(const q of way){
  let d=dst(o,q)
  while(d>=left){const k=left/d;o={x:o.x+(q.x-o.x)*k,y:o.y+(q.y-o.y)*k};out.push(o);d-=left;left=gap}
  left-=d;o=q
 }
 if(!out.length||dst(out.at(-1),o)>gap*.45)out.push(pick(o));else out[out.length-1]=pick(o)
 return out
}
const post=(g,w,id,at,name,more={})=>{const b={id:w.id+id,way:w.id,kind:'mechanism',marked:true,lit:true,name,prop:null,x:at.x,y:at.y,...more};g.points.push(b);return b}
const person=(g,w,art,at,name,more={})=>post(g,w,'who',at,name,{kind:'extra',idle:true,art,tall:1.02,...more})
const foes=(g,w)=>g.mobs.filter(v=>v.group===w.id&&live(v))
function raise(g,w,kind,at,scale=1,more={}){
 const e=g.spawn(kind,at,w.id,scale);e.home=g.grid.nearest(w.x,w.y);Object.assign(e,more);g.fx('smoke',e,{c:'#6a5b70',r:20});return e
}

/** How each begins. False when there is no room for it here. */
const begin={
 moth(g,w,p){
  // Somewhere three or four hundred steps off, by a way that can be walked.
  let best=null
  for(let i=0;i<14&&!best;i++){
   const q=snap(g,step(p,(p.a||0)+(g.rng()-.5)*(1.8+i*.3),250+g.rng()*190)),way=g.grid.path(p,q)
   if(!way?.length)continue
   const n=long(p,way);if(n<220||n>620||g.mobs.some(v=>live(v)&&dst(v,q)<80))continue
   best=beads(p,way,82)
  }
  if(!best||best.length<3)return false
  w.beads=best.slice(0,7);w.i=0;Object.assign(w,pick(w.beads[0]));w.fly=pick(p)
 },
 rescue(g,w){
  w.hp=1;w.who=person(g,w,'npc8',w,'守夜人')
  const list=pool(w.lv)
  for(let i=0;i<4;i++){const o=snap(g,step(w,i*1.57+.5,27));raise(g,w,list[i%list.length],o,.8,{home:o})}
  say(w,'来人啊！这边！',5)
 },
 thief(g,w){
  const e=raise(g,w,'moss',w,1,{runs:true,name:'偷钟贼',elite:false,affix:null,nest:0})
  e.mhp=e.hp=Math.round(e.mhp*4.5);e.scale*=1.12;w.foe=e.id;w.drops=0
 },
 voice(g,w,p){
  const q=snap(g,step(p,(p.a||0)+Math.PI,120));if(dst(q,p)<70)return false
  Object.assign(w,pick(q));w.k=0;say(w,SHOUTS[0],3.4)
  // It walks in their own body, seen only as a dark shape.
  w.body={id:g.id(),pet:true,double:true,owner:p,model:p.model,name:'',hp:1,mhp:1,radius:7,scale:1,speed:0,a:dir(q,p),...pick(q)}
 },
 bells(g,w){
  const spots=[-1,0,1].map(i=>snap(g,step(w,i*1.35,46)))
  if(spots.some((s,i)=>spots.some((o,j)=>j>i&&dst(s,o)<44)))return false
  w.spots=spots.map(pick);w.round=0;w.at=-1;w.seq=[]
  spots.forEach((s,i)=>post(g,w,'bell'+i,s,['左边的小钟','中间的小钟','右边的小钟'][i],{prop:'bell',n:i}))
 },
 star(g,w){w.orbs=[];w.got=0;w.fell=0},
 peddler(g,w){
  w.who=person(g,w,'npc12',w,'驼铃老沙');w.sold={}
  WARES.forEach((q,i)=>{const at=snap(g,step(w,(i-1)*1.05,46));post(g,w,q.id,at,q.name+' · '+q.cost(w.lv)+' 金',{ware:q.id})})
 },
 friend(g,w,p){
  const here=new Set(g.players.map(q=>q.hero)),list=debut.filter(h=>!here.has(h)&&COMPANY[h]);if(!list.length)return false
  const h=list[Math.floor(g.rng()*list.length)],kit=createProfile(h,false,heroes[h-1].name);kit.xp=required(Math.max(1,p.stat.lv))
  const q=player(g.world.alloc(),kit,true);q.guide=p.id
  g.enter(q,snap(g,step(p,(p.a||0)+2.6,70)))
  w.hero=h;w.ally=q.id;g.fx('smoke',q,{c:'#8fdcb4',r:20});say(w,COMPANY[h][0],5,q)
 }
}

const jobs=jobRules({snap,pick,long,beads,post,raise,foes,say,drop,human,pool})
/** Starts one for this hero; `kind` picks it (tests), else one not met lately. */
export function startWay(g,p,kind){
 const lv=Math.min(MAX_LEVEL,Math.max(1,p.stat.lv)),bag=p.wayBag??=[]
 if(!kind){
  const fit=wayKinds.filter(k=>WAYS[k].min<=lv)
  if(!fit.length)return null
  let left=fit.filter(k=>!bag.includes(k));if(!left.length){const last=bag.at(-1);bag.length=0;left=fit.filter(k=>k!==last)}
  // The very first is the gentlest; what was never met comes before the rest.
  const fresh=left.filter(k=>!p.data.seen.includes(wayKey(k)))
  kind=fresh.includes('moth')?'moth':(fresh.length?fresh:left)[Math.floor(g.rng()*(fresh.length||left.length))]
 }
 const W=WAYS[kind],band=bands[g.z.id]
 const at=['voice','friend','moth'].includes(kind)?pick(p):ahead(g,p);if(!at)return null
 const w={id:'way'+g.id(),kind,lv:Math.min(Math.max(lv,band[0]),band[1]+2),...at,for:p.id,from:g.t,now:g.t,until:g.t+(W.call||W.sec),on:0,people:new Set()}
 g.ways.push(w)
 if(begin[kind](g,w,p)===false){drop(g,w);return null}
 bag.push(kind)
 if(!W.call)join(g,w,p)
 g.note(p,W.name+' · '+W.see,'','title');g.fx('knack',w,{key:'way',c:W.c,r:1})
 return w
}
function join(g,w,p){
 w.people.add(p.id)
 if(w.on)return
 w.on=g.t;w.until=g.t+WAYS[w.kind].sec
}
/** Takes away whatever it put on the map. */
function drop(g,w){
 g.ways=g.ways.filter(v=>v!==w);g.points=g.points.filter(b=>b.way!==w.id)
 for(const v of foes(g,w)){g.fx('smoke',v,{c:'#8a7d92',r:18});g.cancel(v);v.gone=true}
 const q=w.ally&&g.players.find(v=>v.id===w.ally);if(q){g.fx('smoke',q,{c:'#8fdcb4',r:18});g.leave(q);q.gone=true}
 for(const p of g.players)if(p.focus==='way')p.focus=''
}
function rest(g,p,ok=true){p.wayAt=g.world.time+(ok?TUNE.wayEvery:TUNE.wayEvery*.6)*(.8+.4*g.rng())}
/** It is over. k: how well it went (0 = nothing), text: how it ended. */
function finish(g,w,k,text){
 const W=WAYS[w.kind]
 for(const p of g.players){
  if(p.id!==w.for&&!w.people.has(p.id))continue
  rest(g,p,k>0)
  if(k<=0||!human(p)||!w.people.has(p.id)||p.data.trial){if(human(p)&&text)g.note(p,text);continue}
  const first=!p.data.seen.includes(wayKey(w.kind)),lv=Math.min(w.lv+1,p.stat.lv)
  if(first)p.data.seen.push(wayKey(w.kind))
  const r={xp:Math.round(killXp(lv)*k*(first?1.6:.8))*10,gold:Math.round((10+3*lv)*k*(first?1.6:1)),dust:k>=1?2:1,...first&&k>=1?{stone:1}:{},...g.rng()<.1*k?{rank:2}:{}}
  g.pay(p,text||W.name,r,lv)
  const n=met(p.data).length
  if(first)g.note(p,'路上见闻 '+n+' / '+wayKinds.length+' · '+W.name,'g16','learn')
  if(first&&n===wayKinds.length)g.pay(p,'路上的事，你都遇见过了',{xp:0,gold:200,dust:8,stone:3,rank:3},p.stat.lv)
 }
 drop(g,w)
}
/** What is still hidden on this map for a hero, nearest first. */
export function hidden(g,p){
 return [...g.points.filter(b=>b.kind==='cache'&&!p.data.seen.includes(b.id)).map(b=>({x:b.x,y:b.y,key:b.id,name:'藏着的箱子'})),
  ...WORDS.filter(o=>o.zone===g.z.id&&!p.data.seen.includes(wordKey(o))).map(o=>({x:o.x,y:o.y,key:wordKey(o),name:'没说完的话'}))].sort((a,b)=>dst(a,p)-dst(b,p))
}
function circle(g,p){
 const o=hidden(g,p)[0];if(!o)return false
 p.tip={...o,zone:g.z.id};return true
}

/** Every tick while it lasts. */
const run={
 moth(g,w,dt){
  const to=w.beads[w.i],d=dst(w.fly,to)
  if(d>2){const k=Math.min(1,128*dt/d);w.fly.x+=(to.x-w.fly.x)*k;w.fly.y+=(to.y-w.fly.y)*k}
  Object.assign(w,pick(w.fly));if(d>8)return
  const p=closest(g.players.filter(human),to,50);if(!p)return
  join(g,w,p);w.people.add(p.id)
  if(w.i<w.beads.length-1){w.i++;g.fx('knack',to,{key:'wayMoth',i:w.i,source:p.id});return}
  if(!w.dig){w.dig=post(g,w,'dig',to,'挖开松土');say(w,'它停在这里，不走了',4)}
 },
 rescue(g,w,dt){
  for(const p of near(g,w,240))join(g,w,p)
  const left=foes(g,w)
  if(!w.on)return
  if(!left.length){
   say(w,'多谢！',3)
   for(const p of near(g,w,300)){w.people.add(p.id);if(circle(g,p))g.note(p,'守夜人在你的地图上圈了一处 · '+p.tip.name,'g16','learn')}
   return finish(g,w,1.1,'你救下了守夜人')
  }
  const biting=left.filter(v=>!v.aggro&&dst(v,w)<62)
  for(const v of biting)v.a=dir(v,w)
  w.hp-=biting.length*.0085*dt
  if(biting.length&&g.t>(w.biteAt||0)){w.biteAt=g.t+.55;g.fx('hit',step(w,g.rng()*6.3,4),{c:'#ff8a6a',r:9})}
  if(w.hp<.45&&!w.cried){w.cried=true;say(w,'我快撑不住了！',4)}
  if(w.hp<=0)finish(g,w,0,'守夜人退回了营地 · 下次早点赶到')
 },
 thief(g,w){
  const e=g.mobs.find(v=>v.id===w.foe)
  if(!e||!live(e)){for(const p of near(g,w,330))w.people.add(p.id);return finish(g,w,1.2,'偷钟贼丢下口袋跑了')}
  Object.assign(w,pick(e))
  const lost=Math.floor((1-e.hp/e.mhp)*8)
  if(lost>w.drops){
   for(const p of g.players)if(human(p)&&g.t-(e.tags.get(p.id)??-99)<4){join(g,w,p);grant(p.data,0,(lost-w.drops)*Math.ceil(2+w.lv*.5));g.fx('loot',e,{to:pick(p),c:GOLD,r:9})}
   g.fx('knack',e,{key:'wayCoins',n:Math.min(4,lost-w.drops)});w.drops=lost
  }
 },
 voice(g,w,dt){
  const p=g.players.find(q=>q.id===w.for);if(!p||!human(p))return finish(g,w,0)
  const n=Math.floor((g.t-w.on)/4.6);if(n>w.k&&n<SHOUTS.length){w.k=n;say(w,SHOUTS[n],3.6)}
  const who=closest(g.players.filter(human),w,44)
  if(who&&!w.turned){
   // It had their face the whole time.
   w.turned=true;w.until=g.t+75;w.people.add(who.id);say(w,'你回头了。',3);g.fx('nova',w,{c:'#7a63d8',r:52,flash:.35,shake:.5})
   const boss=raise(g,w,pool(w.lv).at(-1),w,1,{aggro:who.id});g.crown(boss,'rage',1.1);boss.name='你的影子';boss.model=who.model;boss.double=true;boss.scale=1.12
   for(let i=0;i<5;i++)raise(g,w,'shade',step(w,i*1.257,30),1,{aggro:who.id,shard:true,model:'shard0',fadeAt:1e9})
  }
  if(w.turned){if(!g.mobs.some(v=>v.group===w.id&&live(v)&&!v.shard))finish(g,w,1.3,'你打散了自己的影子');return}
  // Walking on is the answer, and it tries to keep up.
  const d=dst(p,w),b=w.body,far=d>118||w.go&&d>100;w.go=far
  if(far){const v=d>190?150:p.speed>30?Math.max(70,p.speed*1.06):70,q=snap(g,step(w,dir(w,p),Math.min(d-96,v*dt)));Object.assign(w,pick(q));b.speed=Math.min(v,90)}else b.speed=0
  b.x=w.x;b.y=w.y;b.a=dir(w,p)
 },
 bells(g,w){
  const p=closest(g.players.filter(human),w,105);if(p&&!w.on){join(g,w,p);ring(g,w,3)}
  if(!w.on)return
  if(w.play&&g.t>=w.playAt){
   if(w.at<w.seq.length-1){w.at++;strike(g,w,w.seq[w.at]);w.playAt=g.t+.62}
   else{w.play=false;w.step=0}
  }
 },
 star(g,w){
  const p=closest(g.players.filter(human),w,150);if(p&&!w.on){join(g,w,p);w.nextAt=g.t+.6}
  if(!w.on)return
  if(w.fell<8&&g.t>=w.nextAt){
   const last=w.orbs.at(-1)||w;let at=null
   for(let i=0;i<9&&!at;i++){const q=snap(g,step(last,g.rng()*6.283,58+g.rng()*38));if(dst(q,w)<150&&dst(q,last)>44)at=pick(q)}
   w.orbs.push({...(at||pick(w)),n:w.fell,from:g.t,land:g.t+2.5});w.fell++;w.nextAt=g.t+2.15
  }
  for(const o of w.orbs)if(!o.done&&g.t>=o.land){
   o.done=true;const who=closest(g.players.filter(human),o,30)
   if(who){w.people.add(who.id);w.got++;o.by=who.id;grant(who.data,0,Math.ceil(1+w.lv*.4))}
   g.fx('knack',o,{key:who?'wayCatch':'wayMiss',i:w.got,source:who?.id})
  }
  w.orbs=w.orbs.filter(o=>g.t<o.land+.7)
  if(w.fell>=8&&!w.orbs.length)finish(g,w,w.got>=8?1.5:w.got>=5?1.1:w.got?.6:0,w.got>=8?'八颗星星，一颗没落地':w.got?'接住了 '+w.got+' 颗星星':'星星都落在了草里')
 },
 peddler(g,w){
  for(const p of near(g,w,90)){if(!w.on)say(w,'老沙从很远的沙漠来。走路的人，路上都用得着这些。',6);join(g,w,p)}
 },
 friend(g,w){
  const p=g.players.find(q=>q.id===w.for),q=g.players.find(v=>v.id===w.ally)
  if(!p||!q)return finish(g,w,0)
  Object.assign(w,pick(q))
  if(q.dead&&!w.hurt){w.hurt=true;return finish(g,w,.4,heroes[w.hero-1].name+'先回去养伤了')}
 }
}
function strike(g,w,i,by){const s=w.spots[i];w.rung={i,t:g.t};g.fx('knack',s,{key:'wayBell',i,source:by})}
function ring(g,w,n){
 w.seq=[];for(let i=0;i<n;i++){let k;do k=Math.floor(g.rng()*3);while(i>1&&k===w.seq[i-1]&&k===w.seq[i-2]);w.seq.push(k)}
 replay(g,w,1)
}
function replay(g,w,wait=1.1){w.play=true;w.at=-1;w.step=0;w.playAt=g.t+wait}

/** Time ran out: some of them simply end well. */
const over={
 moth(g,w){finish(g,w,0,w.on?'引路蛾飞远了':'')},
 rescue(g,w){finish(g,w,0,w.on?'守夜人退回了营地 · 下次早点赶到':'')},
 thief(g,w){const e=g.mobs.find(v=>v.id===w.foe);if(e)g.fx('smoke',e,{c:GOLD,r:24});finish(g,w,w.drops>3?.5:0,w.on?'偷钟贼钻进草里不见了':'')},
 voice(g,w){finish(g,w,w.turned?0:1,w.turned?'影子散了':'你没有回头 · 那声音停了')},
 bells(g,w){finish(g,w,w.round?.6:0,w.on?'小钟安静下来了':'')},
 star(g,w){finish(g,w,0)},
 peddler(g,w){const k=Object.keys(w.sold).length;finish(g,w,k?.3:0,k?'老沙牵着骆驼走远了':'')},
 friend(g,w){const q=g.players.find(v=>v.id===w.ally);if(q&&!w.bye){w.bye=true;w.until=g.t+4.2;say(w,COMPANY[w.hero][1],4.2,q);return}finish(g,w,1,'和'+heroes[w.hero-1].name+'同行了一段')}
}

/** F beside something of ours. */
export function touchWay(g,p,b){
 const w=g.ways.find(v=>v.id===b.way);if(!w)return
 if(w.job)return jobs.touch(g,p,b)
 if(b===w.dig)return g.channel(p,'挖开松土',1.1,()=>{if(!g.ways.includes(w))return;g.fx('loot',b,{to:pick(p),c:GOLD,r:14});w.people.add(p.id);finish(g,w,1,'引路蛾带你找到一包旧物')})
 if(b.ware)return trade(g,w,p,b)
 if(b.prop==='bell'){
  if(!w.on||w.play)return
  if(w.rung&&g.t-w.rung.t<.28)return
  w.people.add(p.id);strike(g,w,b.n,p.id)
  if(b.n!==w.seq[w.step]){g.note(p,'顺序不对 · 再听一遍');replay(g,w);return}
  if(++w.step<w.seq.length)return
  if(++w.round>1)return finish(g,w,1.2,'三口小钟认得你了')
  g.note(p,'对了 · 再来一段长一点的','g13');ring(g,w,4)
 }
}
function trade(g,w,p,b){
 const q=WARES.find(v=>v.id===b.ware),cost=q.cost(w.lv),mine=w.sold[p.id]??=[]
 if(p.data.trial)return g.note(p,'试玩角色不能买')
 if(mine.includes(q.id))return g.note(p,'这一样已经卖给你了')
 if(p.data.gold<cost)return g.note(p,'金币不够 · 还差 '+(cost-p.data.gold))
 if(q.id==='map'&&!circle(g,p))return g.note(p,'这张地图上，藏着的你都找到了')
 grant(p.data,0,-cost);mine.push(q.id);w.people.add(p.id)
 if(q.id==='oil'){p.oil=g.world.time+600;g.note(p,'刀刃抹上了油 · 10 分钟内伤害 +8%','g16','loot')}
 if(q.id==='soup'){p.data.potions=Math.max(p.data.potions,MAX_POTIONS);p.hp=p.mhp;g.fx('heal',p,{r:24});g.note(p,'喝了一碗热汤 · 体力和血药都满了','g16','loot')}
 if(q.id==='map')g.note(p,'老沙在你的地图上圈了一处 · '+p.tip.name,'g16','loot')
}

/** Walking into an unfinished sentence says it to the end. */
function listen(g,p){
 const d=p.data
 if(d.trial)return
 if(p.tip&&(p.tip.zone!==g.z.id||d.seen.includes(p.tip.key)))p.tip=null
 let best=null,at=430
 for(const o of WORDS){if(o.zone!==g.z.id||d.seen.includes(wordKey(o)))continue;const n=dst(o,p);if(n<at){at=n;best=o}}
 p.hush=best&&{o:best,d:at}
 if(!best||at>24)return
 d.seen.push(wordKey(best));p.hush=null;p.spoke={o:best,until:g.t+7}
 const n=heard(d),before=level(d)
 grant(d,12*killXp(Math.min(p.stat.lv,bands[g.z.id][1])),12+2*p.stat.lv,1)
 record(d,'没说完的话',best.a.replace(/——$/,'')+best.b.replace(/^——/,''),'g16')
 g.fx('knack',best,{key:'wayWord',source:p.id,personal:true})
 g.note(p,'听完了一句话 · '+n+' / '+WORDS.length,'g16','loot');g.updateLevel(p,before)
 const gift=WORD_GIFTS.find(v=>v.n===n);if(gift)g.pay(p,n===WORDS.length?'所有的话，都说完了':'听完了 '+n+' 句话',{xp:0,...gift},p.stat.lv)
}

export function tickWays(g,dt){
 if(!roads(g.z)||!g.world.roads)return
 const t=g.t
 for(const p of g.players)if(human(p)&&(g.world.frame+p.id)%8===0){
  listen(g,p);jobs.start(g,p)
  if(t-p.lastHit<3){p.calmAt=0;continue}
  p.calmAt||=t
  if(p.data.trial||guideStep(p.data)&&p.stat.lv<3||p.stat.lv<2)continue
  p.wayAt??=g.world.time+TUNE.wayFirst
  if(g.world.time<p.wayAt||t-p.calmAt<1.4||g.world.time-p.lastAction>20)continue
  if(g.surge||p.hold||p.dealt||g.ways.length>5||g.ways.some(w=>w.for===p.id||w.people.has(p.id)||dst(w,p)<560))continue
  if(!startWay(g,p))p.wayAt=g.world.time+6
 }
 for(const w of [...g.ways]){
  w.now=t
  if(!g.players.some(p=>p.id===w.for&&!p.bot)&&!near(g,w).length){drop(g,w);continue}
  if(w.job){
   // Walked away from for good: it waits where it began.
   if(!near(g,w,980).some(p=>p.id===w.for||w.people.has(p.id)))drop(g,w)
   else if(t>=w.until)jobs.over(g,w)
   else if(!w.ask)jobs.run[w.kind](g,w,dt)
   continue
  }
  if(t>=w.until){over[w.kind](g,w);continue}
  run[w.kind](g,w,dt)
 }
}
/** The small thief: away from whoever is nearest, along open ground. */
export function flee(g,e,dt){
 const w=g.ways.find(v=>v.id===e.group),p=closest(g.players.filter(human),e,240)
 if(!w){e.gone=true;return}
 if(e.stun>g.t||e.stagger>g.t){e.speed=0;return}
 if(!p||!w.on&&dst(p,e)>95){e.speed=0;e.a+=dt*1.2*Math.sin(g.t*2);return}
 join(g,w,p)
 if(!e.to||g.t>e.turnAt||dst(e,e.to)<7){
  const away=dir(p,e);let best=null,score=-1e9
  for(let i=0;i<10;i++){
   const a=away+(i%2?1:-1)*Math.ceil(i/2)*.55+(g.rng()-.5)*.3,q=step(e,a,62);if(!g.grid.clear(e,q))continue
   const s=dst(q,p)-Math.abs(a-away)*9-(dst(q,w.den||=pick(e))>330?60:0);if(s>score){score=s;best=q}
  }
  e.to=best||g.grid.nearest(p.x,p.y);e.turnAt=g.t+.9
 }
 // It is quicker than a walk, slower than a run, and stops to catch its breath.
 const puff=(g.t-w.on)%5.2>4.1,v=puff?16:70,d=dst(e,e.to),a=dir(e,e.to),n=step(e,a,Math.min(d,v*dt))
 if(g.grid.clear(e,n)){e.x=n.x;e.y=n.y}else e.to=null
 e.a=a;e.speed=v
}
/** Shapes of ours that are drawn like units but take no part in a fight. */
export const bodies=g=>(g.ways||[]).filter(w=>w.body&&!w.turned).map(w=>w.body)
/** The last hero went away, or this one did. */
export function leaveWays(g,p){
 if(p.bot)return
 p.hush=p.spoke=null
 for(const w of [...g.ways])if(w.for===p.id&&!g.players.some(q=>q!==p&&w.people.has(q.id)&&!q.bot))drop(g,w)
}
export const wayLevel=(g,group)=>g.ways?.find(w=>w.id===group)?.lv
/** One's own errand comes before whatever else is near. */
const nearest=(g,p)=>(g.ways||[]).filter(v=>dst(v,p)<560||v.people.has(p.id)).sort((a,b)=>!!b.job*b.people.has(p.id)-!!a.job*a.people.has(p.id)||dst(a,p)-dst(b,p))[0]
/** The errand of this hero, for the objective of the bounty that asked for it. */
export const jobGoal=(g,p,q)=>{const w=g.ways?.find(w=>w.job&&w.kind===q.job&&w.ref===q.ref&&w.people.has(p.id));return w?jobs.goal(w):null}
/** What this hero is told: the one nearest, and the words within earshot. */
export function wayView(g,p){
 if(!g.ways)return undefined
 const w=nearest(g,p),h=p.hush,s=p.spoke?.until>g.t&&p.spoke.o,out={}
 if(w)Object.assign(out,{id:w.id,kind:w.kind,x:w.x,y:w.y,left:w.job?0:Math.max(0,w.until-g.t),on:!!w.on,
  ...w.kind==='moth'?{i:w.i,n:w.beads.length,dig:!!w.dig}:{},...w.kind==='rescue'?{hp:Math.max(0,w.hp)}:{},
  ...w.kind==='bells'?{listen:!!w.play||!w.on,step:w.step||0,len:w.seq.length,rung:w.rung&&g.t-w.rung.t<.5?w.rung:null,spots:w.spots}:{},
  ...w.kind==='star'?{orbs:w.orbs.map(o=>({x:o.x,y:o.y,n:o.n,k:Math.min(1,(g.t-o.from)/(o.land-o.from)),done:!!o.done,got:!!o.by})),got:w.got,fell:w.fell}:{},
  ...w.kind==='voice'?{turned:!!w.turned}:{},...w.hero?{hero:w.hero}:{},...w.job?jobs.view(g,w):{},
  ...w.say&&w.say.until>g.t?{say:{text:w.say.text,x:w.say.at.x,y:w.say.at.y,left:w.say.until-g.t}}:{}})
 if(h)out.hush={d:Math.round(h.d),a:dir(p,h.o),...h.d<135?{x:h.o.x,y:h.o.y,text:h.o.a}:{}}
 if(s)out.spoke={x:s.x,y:s.y,a:s.a,b:s.b,left:p.spoke.until-g.t}
 if(p.tip?.zone===g.z.id)out.tip={x:p.tip.x,y:p.tip.y,name:p.tip.name}
 if(p.oil>g.world.time)out.oil=Math.ceil(p.oil-g.world.time)
 return Object.keys(out).length?out:undefined
}
/** The same as an objective to walk to. */
export function wayGoal(g,p){
 const w=nearest(g,p)
 if(w?.job)return jobs.goal(w)
 if(!w||w.kind==='friend'||w.kind==='voice'&&!w.turned)return null
 return {title:WAYS[w.kind].name,hint:w.dig?'它停在这里，挖开看看':WAYS[w.kind].tip,x:w.x,y:w.y,...w.dig?{id:w.dig.id}:{}}
}
