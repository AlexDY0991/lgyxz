/** Heroes against heroes. A spar happens where the two stand in the port,
 * with everything they own; an arena match happens on its own map, on equal
 * terms and without potions. Combat asks foes(p) and friends(p), so nobody
 * outside a duel can hurt, heal or shield the two inside it, nor they them.
 * A duel has two sides (d.sides, p.side): one hero each here, three each in
 * src/trio.js, which joins in where it is needed (the server, the arena page). */
import {dst,dir,step,U} from './core.js'
import {rest,player,live} from './combat.js'
import {createProfile,tally} from './loot.js'
import {playable,heroes,manner} from './core.js'
import {TUNE} from './tune.js'
import {TRIO_OPEN} from './arena.js'

export const PORT=8,ARENA=30
export const COUNT=3,LIMIT=150,RANGE=300,ASK=30
const corners=[[366,312],[506,320]]
const other=(d,p)=>d.a===p?d.b:d.a
const named=p=>p.alias||p.data.name||p.name

export class Duels{
 constructor(world,trio){this.world=world;this.list=new Set();this.queue=[];if(trio)this.join(trio)}
 /** Bring in three against three (src/trio.js). It borrows what this file has. */
 join(make){this.trio??=make(this,{dst,dir,step,U,live,rest,player,createProfile,tally,playable,heroes,named,habit,COUNT,ASK})}
 say(p,text){this.world.tell(p,text,'g13')}
 /** Why this hero cannot start a duel now, or ''. */
 busy(p,kind){
  const g=p.scene
  if(!g||p.disconnected||p.dead)return '现在不能应战'
  if(p.duel)return '正在比试中'
  if(p.trade)return '正在交易中'
  if(kind==='spar')return g.z.id===PORT?'':'切磋要在云冠港进行'
  if(g.z.dungeon)return '先离开当前副本'
  if(g.bossActive||g.t-p.lastHit<4&&g.z.id!==PORT)return '正在战斗中'
  return ''
 }
 op(p,c){
  const w=this.world,id=Number(c.id),now=w.time,kind=c.kind==='arena'?'arena':'spar'
  if(c.kind==='trio'||p.duel?.trio)return TRIO_OPEN||w.preview?this.trio?.op(p,c):undefined
  switch(c.act){
  case 'ask':{
   const q=w.people.get(id)
   if(!q||q===p||q.bot||q.disconnected)return this.say(p,'找不到这位玩家')
   const no=w.barred?.(p,q);if(no)return this.say(p,no)
   const mine=this.busy(p,kind);if(mine)return this.say(p,mine)
   if(q.duel)return this.say(p,named(q)+' 正在比试中')
   if(kind==='spar'&&q.scene!==p.scene)return this.say(p,'要和对方都在云冠港')
   if((q.duelAsks||[]).some(v=>v.from===p.id&&v.kind===kind&&now-v.at<5))return
   q.duelAsks=(q.duelAsks||[]).filter(v=>v.from!==p.id&&now-v.at<ASK).slice(-7)
   q.duelAsks.push({from:p.id,name:named(p),kind,lv:p.stat.lv,hero:p.hero,at:now})
   this.say(q,named(p)+(kind==='arena'?' 邀请你进竞技场':' 想和你切磋'))
   return this.say(p,'已向 '+named(q)+(kind==='arena'?' 发出竞技场邀请':' 发出切磋邀请'))
  }
  case 'accept':case 'decline':{
   const ask=(p.duelAsks||[]).find(v=>v.from===id&&now-v.at<ASK),q=ask&&w.people.get(id)
   p.duelAsks=(p.duelAsks||[]).filter(v=>v.from!==id)
   if(!q||q.disconnected)return c.act==='accept'?this.say(p,'邀请已失效'):undefined
   if(c.act==='decline')return this.say(q,named(p)+' 婉拒了比试')
   const mine=this.busy(p,ask.kind),theirs=this.busy(q,ask.kind)
   if(mine)return this.say(p,mine)
   if(theirs||ask.kind==='spar'&&q.scene!==p.scene)return this.say(p,named(q)+' 现在不能应战')
   return ask.kind==='arena'?this.enter(q,p):this.spar(q,p)
  }
  case 'yield':
   if(p.duel&&p.duel.phase!=='over')this.finish(p.duel,other(p.duel,p),named(p)+' 认输')
   return
  case 'queue':{
   if(this.queue.some(v=>v.p===p))return
   const mine=this.busy(p,'arena');if(mine)return this.say(p,mine)
   this.trio?.drop(p)
   this.queue.push({p,at:now});return
  }
  case 'unqueue':this.queue=this.queue.filter(v=>v.p!==p);return
  case 'coach':{
   const mine=this.busy(p,'arena');if(mine)return this.say(p,mine)
   const pool=playable.filter(h=>h!==p.hero),hero=playable.includes(c.hero)?c.hero:pool[Math.floor(w.rng()*pool.length)]
   const q=player(w.alloc(),createProfile(hero,true),true)
   q.name='陪练 '+heroes[hero-1].name
   return this.enter(p,q)
  }
  }
 }
 pair(kind,g,a,b){
  const d={id:this.world.alloc(),kind,scene:g,a,b,sides:[[a],[b]],heat:[60,60],from:g.t,start:g.t+COUNT,end:g.t+COUNT+LIMIT,phase:'ready',
   at:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
  for(const p of [a,b]){
   p.loan=null
   p.duel=d;p.side=p===a?0:1;p.duelAsks=[];this.fresh(p,g)
   p.a=dir(p,other(d,p));p.lock=0;p.target=0;p.engaged=0
  }
  this.queue=this.queue.filter(v=>v.p!==a&&v.p!==b)
  this.list.add(d)
  return d
 }
 /** Full health, nothing on cooldown, nothing left over from before. */
 fresh(p,g){
  rest(p,g.t,true);p.invuln=0;p.steady=0;p.frozen=0
  g.pending=g.pending.filter(q=>q.owner!==p)
  g.fields=g.fields.filter(f=>f.by!==p.id)
 }
 spar(a,b){
  const d=this.pair('spar',a.scene,a,b)
  a.scene.fx('ward',d.at,{c:'#ffe4a2',r:30})
 }
 /** Take these heroes from wherever they are to a ground of their own. */
 ground(id,all){
  const w=this.world
  for(const p of all){
   if(!p.scene)continue
   w.savePosition(p);p.home={zone:p.scene.z.id,x:p.x,y:p.y};w.detach(p)
  }
  return w.scene(id,{id:w.tag+'-duel-'+w.alloc(),origin:id,size:all.length,arena:true,training:false,high:false,paid:false,elapsed:0})
 }
 enter(a,b){
  const g=this.ground(ARENA,[a,b])
  for(const [i,p] of [a,b].entries()){
   p.even=true;g.enter(p,{x:corners[i][0],y:corners[i][1]})
  }
  this.pair('arena',g,a,b)
 }
 /** Late in a match blows land harder and healing fades: no endless fights. */
 fury(d){return Math.max(0,d.scene.t-d.start-d.heat[0])/d.heat[1]}
 edge(p){return p.duel?1+.5*this.fury(p.duel):1}
 fade(p){return p.duel?Math.max(.1,1-.6*this.fury(p.duel)):1}
 fell(p){
  const d=p.duel
  if(d.trio)return this.trio.fell(p)
  p.hp=1
  if(d.phase!=='over')this.finish(d,other(d,p),'')
 }
 finish(d,winner,why){
  if(d.phase==='over')return
  const g=d.scene,secs=Math.max(0,Math.round(g.t-d.start)),loser=winner&&other(d,winner)
  d.phase='over';d.over=g.t+(d.kind==='arena'?5:0);d.winner=winner?.id||0
  for(const p of [d.a,d.b]){
   const q=other(d,p),win=winner?winner===p:null
   if(!p.bot){
    (p.deeds??=[]).push({k:'duel'})
    p.mail.push({kind:'duel',mode:d.kind,win,why,name:named(q),hero:q.hero,secs,left:Math.round(100*Math.max(0,p.hp)/p.mhp)})
    if(d.kind==='arena'&&!q.bot&&this.world.people.has(p.id)){tally(p.data,'arena');if(win)tally(p.data,'arenaWin')}
   }
   p.pin=0;p.buffer=null;p.lock=0;p.target=0;p.hold=null;p.state={}
   g.pending=g.pending.filter(v=>v.owner!==p);g.fields=g.fields.filter(f=>f.by!==p.id)
  }
  if(winner&&winner.scene===g){
   g.fx('rise',winner,{who:winner.id,c:'#ffcb78',r:34,flash:.4})
   if(loser.scene===g)g.fx('fall',loser,{who:loser.id,c:'#db7262',r:26})
  }
  if(d.kind==='spar')this.close(d)
 }
 close(d){
  this.list.delete(d)
  const w=this.world
  for(const p of d.sides.flat()){
   if(p.duel!==d)continue
   p.duel=null;p.even=false;p.sum=null
   if(p.bot)continue
   if(!w.people.has(p.id)||!p.scene)continue
   if(d.kind==='arena'&&p.scene===d.scene){
    const h=p.home;w.detach(p);w.scene(h.zone).enter(p,h)
   }else{this.fresh(p,p.scene);p.invuln=p.scene.t+1.5}
  }
 }
 tick(){
  const w=this.world
  this.trio?.tick()
  for(const d of [...this.list]){
   if(d.trio)continue
   const g=d.scene,t=g.t
   const lost=[d.a,d.b].find(p=>p.scene!==g||p.disconnected&&w.time>p.expires-50)
   if(d.phase==='over'){if(t>=d.over||lost)this.close(d);continue}
   if(lost){this.finish(d,other(d,lost),named(lost)+' 离开了');if(d.kind==='spar')continue;continue}
   if(d.phase==='ready'){
    if(t>=d.start){d.phase='fight';for(const p of [d.a,d.b])g.fx('ping',p,{c:'#ffe4a2',r:26,who:p.id})}
    continue
   }
   if(d.kind==='spar')for(const p of [d.a,d.b]){
    if(dst(p,d.at)<=RANGE){p.strayed=0;continue}
    p.strayed||=t
    this.say(p,'离开了切磋范围，5 秒内不回来算认输')
    if(t-p.strayed>5){p.strayed=0;this.finish(d,other(d,p),named(p)+' 离开了范围');break}
   }
   if(d.phase==='fight'&&t>=d.end){
    const gap=d.a.hp/d.a.mhp-d.b.hp/d.b.mhp
    this.finish(d,Math.abs(gap)<.01?null:gap>0?d.a:d.b,'时间到')
   }
  }
  this.queue=this.queue.filter(v=>w.people.has(v.p.id)&&!v.p.disconnected&&!v.p.duel)
  const free=this.queue.filter(v=>!this.busy(v.p,'arena'))
  for(let i=0;i+1<free.length;i+=2)this.enter(free[i].p,free[i+1].p)
 }
 /** What one side sees of the duel, its requests and the queue. */
 view(p){
  const d=p.duel,now=this.world.time,out={}
  p.duelAsks=(p.duelAsks||[]).filter(v=>now-v.at<ASK&&this.world.people.has(v.from))
  if(p.duelAsks.length)out.duelAsks=p.duelAsks.map(v=>({from:v.from,name:v.name,kind:v.kind,lv:v.lv,hero:v.hero,left:Math.ceil(ASK-(now-v.at))}))
  const q=this.queue.find(v=>v.p===p)
  if(q)out.queue=Math.floor(now-q.at)
  this.trio?.view(p,out)
  if(d&&!d.trio){
   const o=other(d,p)
   out.duel={kind:d.kind,phase:d.phase,start:d.start,end:d.end,over:d.over||0,winner:d.winner||0,x:d.at.x,y:d.at.y,r:RANGE,
    foe:{id:o.id,name:o.bot?o.name:named(o),hero:o.hero,lv:o.stat.lv,hp:Math.ceil(o.hp),mhp:o.mhp,shield:Math.round(o.shield||0),away:o.disconnected}}
  }
  return out
 }
 /** The sparring partner: keeps its distance, strafes and uses its skills. */
 think(p){
  const d=p.duel
  if(d.trio)return this.trio.think(p)
  const g=p.scene,q=other(d,p),t=g.t
  p.input={}
  if(d.phase!=='fight'||!live(q))return
  const gap=dst(p,q),far=p.stat.reach>=6,reach=p.stat.reach*U
  const want=far?reach*.72:reach*.62
  if(!(p.turnAt>t)){p.turnAt=t+.7+g.rng()*1.1;p.swing=g.rng()<.5?-1:1;p.idle=g.rng()<.25}
  const on=dir(p,q)
  let a=null
  if(gap>want+10)a=on+p.swing*.25
  else if(far&&gap<want*.55)a=on+Math.PI+p.swing*.6
  else if(!p.idle)a=on+p.swing*1.57
  if(a!==null&&!g.grid.clear(p,step(p,a,26))){p.swing*=-1;a=on}
  p.input={mx:a===null?0:Math.sin(a),my:a===null?0:Math.cos(a),run:gap>want+70||far&&gap<want*.5&&q.stat.reach<6,attack:gap<=reach+q.radius,aim:{x:q.x,y:q.y}}
  if(p.thinkAt>t)return
  p.thinkAt=t+(p.keenness??.45)+g.rng()*.4
  if(p.roll>0&&(q.busy>t&&g.rng()<.3||far&&gap<50&&g.rng()<.3)){g.dodge(p,step(p,on+p.swing*1.6,60));return}
  const low=p.hp/p.mhp
  for(const i of [3,0,1,2]){
   const key=p.book[i],use=habit(p,key)
   if(p.cool[key]>t||g.rng()<.12)continue
   if(use==='mend'&&low>.75||use==='guard'&&(low>.95||gap>170)||Array.isArray(use)&&gap>use[0]*U)continue
   g.cast(p,i,use==='mend'||use==='guard'?{x:p.x,y:p.y,manual:true}:{x:q.x,y:q.y,manual:true})
   return
  }
 }
}
/** How far each skill reaches (yards), or what it is for. */
const habits={H01Q:[3.2],H01W:'guard',H01E:[6],H01R:[4],H01X:[4.6],H02Q:[9],H02W:[8],H02E:[3],H02R:[10],H03Q:[3],H03W:'guard',H03E:[5],H03R:[8],
 H04Q:[9],H04W:'mend',H04E:'guard',H04R:[9],H07Q:[9],H07W:[9],H07E:[4.6],H07R:[5.6],H08Q:[9],H08W:[9],H08E:'guard',H08R:[8],
 H09Q:[10],H09W:[9],H09E:[4],H09R:[10],H10Q:[8],H10W:'guard',H10E:'mend',H10R:'mend',H11Q:[3.6],H11W:'guard',H11E:[2.8],H11R:[4.5],
 H12Q:[3.3],H12W:[2.9],H12E:[6],H12R:[5.5],H13Q:[9.5],H13W:[8],H13E:'guard',H13R:[7]}
const habit=(p,key)=>habits[key]||habits[key.replace(/^H\d\d/,'H'+String(manner(p.hero)).padStart(2,'0'))]||[8]
