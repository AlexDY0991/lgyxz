/** 野外 PK: heroes against heroes out in the open, without asking first.
 *
 * Every hero has a switch, off at each login. Off: nobody is struck by
 * accident. On: every blow also lands on other players nearby. Combat asks
 * foes(p), rivals(p,v) and friends(p) as it does for a duel (duel.js), so all
 * skills work here as they are.
 *
 * Fault decides everything else. Whoever strikes a player who did nothing
 * turns orange for half a minute: anybody may answer without fault. Killing
 * such a player turns the name red. Red time runs down by itself, four times
 * as fast out in the wild as in safety. Anybody may strike a red name, switch
 * or no switch, and a red name drops much more when it falls.
 *
 * Nothing of this exists until PK_OPEN (pk.js) is true; tests open it with
 * startHost({wild:true}) or new Game({wild:true}). */
import {dst} from './core.js'
import {live,setHero} from './combat.js'
import {touch,receiveItem,record,gearLine,gearName,gearIcon} from './loot.js'
import {materials} from './gear.js'
import {PK_OPEN,PK_LV,PK_GAP,ORANGE,RED,RED_MAX,REVENGE,FADE,BUSY,CALM,SPARE,LOSS} from './pk.js'

const CAMP=150,GATE=70,HIT=8
const named=p=>p.alias||p.data?.name||p.name

/** What may fall from this hero: a locked piece stays, unless the name is red. */
export function losable(d,red){
 const free=t=>red||!t.lock
 return {bag:d.bag.filter(t=>t.page===0&&!d.equip.includes(t.uid)&&free(t)),worn:d.bag.filter(t=>d.equip.includes(t.uid)&&free(t))}
}
/** Take one piece out of a save: from the bag, the body and any stored set. */
export function takeAway(d,t){
 const i=d.bag.indexOf(t)
 if(i<0)return false
 d.bag.splice(i,1)
 const bare=list=>list.map(u=>u===t.uid?0:u)
 d.equip=bare(d.equip)
 for(const book of d.sets)for(const s of book)if(s)s.equip=bare(s.equip)
 touch(d);return true
}

export class Feud{
 constructor(world,open=PK_OPEN){this.world=world;this.on=open}
 /** Maps where heroes can fight: the open field, not a port, a dungeon or a ring. */
 wild(g){return this.on&&!!g&&!g.run&&!g.z.dungeon&&g.z.id!==8}
 /** Camps, and a step around every gate, are safe. */
 camp(g,o){return !this.wild(g)||dst({x:g.z.spawn[0],y:g.z.spawn[1]},o)<CAMP||g.points.some(b=>b.kind==='service'&&dst(b,o)<CAMP||b.kind==='gate'&&dst(b,o)<GATE)}
 red(p){return !p.bot&&(p.data?.evil||0)>0}
 orange(p){return (p.orange||0)>this.world.time}
 busy(p){return Math.max(0,Math.ceil((p.brawl??-99)+BUSY-this.world.time))}
 /** Whoever has just struck somebody finds no shelter in a camp. */
 sheltered(p){return this.camp(p.scene,p)&&!((p.struckAt??-99)+BUSY>this.world.time)}
 bandOf(p,q){return p.party&&p.party===q.party||p.oldParty&&p.oldParty.id===(q.party||q.oldParty?.id)&&p.oldParty.until>this.world.time}
 /** Could p strike q at all, whatever the switches say. */
 may(p,q){
  if(p===q||!this.wild(p.scene)||p.scene!==q.scene||p.bot||q.bot||!q.player||p.duel||q.duel)return false
  if(p.stat.lv<PK_LV||q.stat.lv<PK_LV||this.bandOf(p,q)||this.bandOf(q,p))return false
  return (q.calm||0)<=this.world.time&&!this.camp(p.scene,p)&&!this.sheltered(q)
 }
 fair(p,q){return this.red(q)||this.orange(q)||!!this.grudge(p,q)?.right}
 grudge(p,q){const n=p.grudges?.get(q.id);return n&&n.until>this.world.time?n:null}
 /** Does p's next blow land on q. */
 hostile(p,q){
  if(!this.on||!p.player||!live(q)||!this.may(p,q))return false
  return !!this.grudge(p,q)||p.pk&&(this.fair(p,q)||p.stat.lv-q.stat.lv<=PK_GAP)
 }
 rivalsOf(p){
  const g=p.scene
  if(!g||p.bot)return []
  if(p.rivalsAt!==g.t){p.rivalsAt=g.t;p.rivals=g.players.filter(q=>this.hostile(p,q))}
  return p.rivals
 }
 apart(p,q){return this.hostile(p,q)||this.hostile(q,p)}
 say(p,text,icon='g13',mode='info'){p.scene?.note(p,text,icon,mode)}
 bear(p,q,seconds,right){
  const m=p.grudges??=new Map(),old=this.grudge(p,q)
  m.set(q.id,{until:Math.max(old?.until||0,this.world.time+seconds),right:right??old?.right??false});p.rivalsAt=-1
  p.scene.brawl=true
 }
 /** Called for every blow of p on v, before it lands. */
 struck(p,v){
  const now=this.world.time,fair=this.fair(p,v)
  p.brawl=v.brawl=now;p.struckAt=now;p.calm=0
  v.foeLast={id:p.id,at:now,fair}
  if(v.trade){const tr=this.world.trades.get(v.trade);if(tr)this.world.endTrade(tr,'有人动手，交易取消')}
  if(fair){this.bear(p,v,ORANGE);if(!this.grudge(v,p))this.bear(v,p,ORANGE,false);return}
  if(!this.orange(p)&&!this.red(p))this.say(p,'你先动了手 · '+ORANGE+' 秒内名字变橙，谁都可以还手')
  p.orange=now+ORANGE
  if(!this.grudge(v,p)?.right)this.say(v,named(p)+' 正在攻击你 · 可以还手，不会红名','g13','title')
  this.bear(v,p,ORANGE*2,true)
 }
 /** p has fallen out in the open. */
 fell(p){
  const w=this.world,now=w.time,f=p.foeLast,k=f&&now-f.at<=HIT?w.people.get(f.id):null
  p.foeLast=null
  if(!k||k===p||!this.wild(p.scene))return false
  const red=this.red(p),lost=this.spill(p,k,red),g=p.scene,where=g.z.name
  if(w.online)console.log(JSON.stringify({pk:named(k),down:named(p),zone:g.z.id,fair:f.fair,red,lost,t:new Date().toISOString()}))
  if(!f.fair){
   const past=k.slain??=new Map(),again=now-(past.get(p.id)??-1e9)<600
   const add=RED*(again?2:1);past.set(p.id,now)
   k.data.evil=Math.min(RED_MAX,(k.data.evil||0)+add);touch(k.data)
   this.say(k,'击倒了无辜的 '+named(p)+' · 你红名了，任何人都能攻击你','g13','title')
   this.bear(p,k,REVENGE,true)
  }else this.say(k,'击倒了 '+named(p)+(red?'（红名）':''),'g13','loot')
  this.say(p,'被 '+named(k)+' 击倒'+(lost.length?' · 掉落 '+lost.join('、'):' · 没有掉东西')+(f.fair?'':' · 5 分钟内可以找对方报仇'),'g13','brief')
  record(p.data,'被 '+named(k)+' 击倒',where+(lost.length?' · 掉落 '+lost.join('、'):' · 没有掉东西').slice(0,110),'g13');touch(p.data)
  record(k.data,'击倒 '+named(p),where+(f.fair?'':' · 红名'),'g13');touch(k.data)
  const mark=(q,win,o)=>{(q.fights??=[]).unshift({win,name:named(o),fair:f.fair,lost,at:Math.round(now)});q.fights.length=Math.min(6,q.fights.length)}
  mark(p,false,k);mark(k,true,p)
  for(const q of g.players)if(q!==p&&q!==k)g.note(q,named(k)+' 在'+(g.z.sites?.find(s=>Math.hypot(p.x-s.x,p.y-s.y)<s.r)?.name||where)+'击倒了 '+named(p),'g13')
  return true
 }
 /** Gear and stuff that fall from the loser, as they lie on the ground. */
 spill(p,k,red){
  const w=this.world,g=p.scene,d=p.data,L=LOSS[red?1:0],rng=w.rng,lost=[]
  if(!red&&p.spareUntil>w.time)return lost
  const team=w.mates(k).filter(q=>!q.disconnected&&q.scene===g&&!q.bot).map(q=>q.id)
  const drop=item=>w.distribution.spill(g,p,item,team,p.id)
  const fall=list=>{
   const t=list.length&&list[Math.floor(rng()*list.length)]
   if(!t||!takeAway(d,t))return
   const {uid,page,...item}=t;item.lock=false;drop(item);lost.push(gearName(t))
  }
  for(let i=0;i<L.tries;i++)if(rng()<L.bag)fall(losable(d,red).bag)
  if(rng()<L.worn){fall(losable(d,red).worn);setHero(p)}
  if(lost.length)p.spareUntil=w.time+SPARE
  if(rng()<L.stuff){
   const kinds=Object.keys(materials).filter(m=>d[m]>0),m=kinds[Math.floor(rng()*kinds.length)]
   if(m){
    const n=Math.min(red?10:5,Math.max(1,Math.ceil(d[m]*.1)));d[m]-=n;touch(d)
    drop({material:m,count:n,rank:materials[m].rank});lost.push(materials[m].name+' ×'+n)
   }
  }
  return lost
 }
 /** Something nobody picked up in time: back to its owner, if still here. */
 giveBack(drop){
  const q=this.world.people.get(drop.owner)
  if(!q)return
  const t=drop.item
  if(t.material){q.data[t.material]+=t.count;touch(q.data)}else receiveItem(q.data,t)
  this.say(q,'没人捡走 · '+(t.material?materials[t.material].name+' ×'+t.count:gearLine(t))+' 回到了你手里',t.material?materials[t.material].icon:gearIcon(t),'loot')
 }
 op(p,c){
  if(!this.on)return
  const now=this.world.time
  if(c.act==='switch'){
   const on=!!c.on
   if(on===!!p.pk)return
   if(on&&p.stat.lv<PK_LV)return this.say(p,PK_LV+' 级以后才能攻击其他玩家')
   if(!on&&(p.struckAt??-99)+BUSY>now)return this.say(p,'刚动过手 · '+Math.ceil(p.struckAt+BUSY-now)+' 秒后才能关')
   if(now<(p.pkAt||0))return
   p.pkAt=now+1;p.pk=on;p.rivalsAt=-1
   if(p.scene)p.scene.brawl=true
   return this.say(p,on?'攻击开关已打开 · 你的招式会打到附近的其他玩家':'攻击开关已关 · 不会误伤其他玩家','g13','title')
  }
  if(c.act==='strike'){
   const q=this.world.people.get(Number(c.id)),no=q&&q.scene===p.scene?this.why(p,q):'对方不在这张地图'
   if(no)return this.say(p,no)
   if(this.fair(p,q))this.bear(p,q,ORANGE*2)
   p.lock=p.target=q.id;p.route=null;p.autoUse=null;p.engaged=p.scene.t+5
  }
 }
 /** Why p cannot go for q, in words, or ''. */
 why(p,q){
  if(!this.wild(p.scene))return '这里不能动手'
  if(p.stat.lv<PK_LV)return PK_LV+' 级以后才能攻击其他玩家'
  if(q.stat.lv<PK_LV)return '对方不到 '+PK_LV+' 级，受保护'
  if(this.bandOf(p,q)||this.bandOf(q,p))return '不能攻击队友，刚离队的人也要等 30 秒'
  if(this.sheltered(q))return '对方在安全区里'
  if(this.camp(p.scene,p))return '你在安全区里，不能动手'
  if((q.calm||0)>this.world.time)return '对方刚到这里或刚站起来，等一会儿'
  if(!this.fair(p,q)){
   if(p.stat.lv-q.stat.lv>PK_GAP)return '对方比你低 '+PK_GAP+' 级以上，受保护'
   if(!p.pk)return '先打开攻击开关'
  }
  return ''
 }
 /** Fresh on a map, or up again after a fall: a moment of peace. */
 arrive(p){if(this.on&&!p.bot){p.calm=this.world.time+CALM;p.rivalsAt=-1;if(this.wild(p.scene))p.scene.brawl=true}}
 tick(){
  const w=this.world
  if(!this.on||w.frame%15)return
  for(const g of w.scenes)if(g.brawl||g.players.some(p=>p.pk||p.grudges?.size||this.red(p)))g.brawl=this.wild(g)&&g.players.some(p=>p.pk||p.grudges?.size)
  for(const p of w.people.values()){
   if(p.grudges)for(const [id,n] of p.grudges)if(n.until<=w.time)p.grudges.delete(id)
   if(p.caught&&w.time>(p.brawl||0)+BUSY)p.caught=false
   if(!(p.data.evil>0)||p.disconnected)continue
   // Whole seconds are kept in the save; the rest waits here.
   p.fade=(p.fade||0)+.5*(this.wild(p.scene)&&!this.camp(p.scene,p)&&!p.dead?FADE.wild:FADE.safe)
   if(p.fade>=1){
    const n=Math.floor(p.fade);p.fade-=n;p.data.evil=Math.max(0,p.data.evil-n)
    if(!p.data.evil){touch(p.data);this.say(p,'红名消退了','g13','title')}
   }
  }
 }
 /** What a hero sees of all this. */
 view(p){
  if(!this.on)return
  const now=this.world.time,g=p.scene,wild=this.wild(g),camp=this.camp(g,p)
  return {on:!!p.pk,wild,safe:camp,lv:PK_LV,...this.red(p)?{red:Math.ceil(p.data.evil/(wild&&!camp?FADE.wild:FADE.safe))}:{},
   ...this.orange(p)?{orange:Math.ceil(p.orange-now)}:{},...this.busy(p)?{busy:this.busy(p)}:{},...p.fights?.length?{fights:p.fights}:{}}
 }
 /** Marks on the others, for the one who looks: names in colour, and whom the
  * next blow would hit. */
 paint(p,roster){
  if(!this.on)return
  const g=p.scene
  for(const v of roster){
   if(!v.player||v.bot)continue
   const q=g.players.find(q=>q.id===v.id)
   if(!q)continue
   if(this.red(q))v.tint=2;else if(this.orange(q))v.tint=1
   if(q!==p&&g.brawl&&this.hostile(p,q)){v.foe=true;v.aggressive=true}
  }
 }
 /** Leaving in the middle of a fight: the hero stands there a while longer. */
 dropped(p){if(this.on&&this.busy(p)&&this.wild(p.scene))p.caught=true}
 /** Why this hero cannot leave the map now, or ''. */
 held(p){return this.on&&!p.dead&&this.wild(p.scene)&&this.busy(p)?'刚和玩家交过手 · '+this.busy(p)+' 秒后才能离开':''}
}
