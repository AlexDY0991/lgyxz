import {readGather} from './gather.js'
import {KEEPS,taleOf,shut,keepsOf,told} from './tales/list.js'
import {talePay} from './quests.js'
import {edges} from './radiance.js'
import {lookSlots,pattern,appearance,collected} from './livery.js'
import { Drops } from './drops.js'
import './lands.js'
import { Journey } from './journey.js'
import {hourLeft,hourWait} from './depths.js'
import { finish,guide,level,reach,toll,required,createProfile,touch,gearAction,imprintError,legal,active,bankAction,aura,RENAME_GOLD,inHand } from './loot.js'
import {at,setHero,live,player,closest,inside,rest } from './combat.js'
import {pickMark,marksView} from './markcraft.js'
import { zones,regions,routes,levels,layers,bands,closed,barred,needOf } from './world.js'
import {GEMS_OPEN} from './gems.js'
import {MATS} from './gear.js'
import { seatOf,seatOfSave,styleOfSave,STYLES } from './styles.js'
import { heroes,clamp,dungeons,skills,dst,step,S,sizeOf,SIGHT,cleanHeroName,PARTY_MAX,crewMax,soloRaid,aided,raidAllies,raidRole,frameDt } from './core.js'
import { swap,tradeable,TRADE_SLOTS } from './trade.js'
import { TUNE } from './tune.js'
import { echoStep } from './echo.js'
import { WEEKLY,decreeFor } from './decree.js'
import { RIFT,TOWER,VIGIL,trialMax,weekOf } from './vigil.js'
import { Duels } from './duel.js'
import { Feud } from './feud.js'
import { PK_OPEN } from './pk.js'
import { fallView } from './fallen.js'
import { rushView } from './swarm.js'
import { wayView, bodies } from './wayside.js'
import { guestAt,guestZones,pieceChart,GUEST_CALL } from './hunts.js'
import { guestView } from './chase.js'

const rallyMin=(z,ai)=>!z.party?1:soloRaid(z.region)||ai?2:TUNE.raidMin
const allowed=Object.keys(routes).map(k=>routes[k][0]).concat([18,19,VIGIL,TOWER,RIFT],layers)
const finite=Number.isFinite
const limited=(v,a,b,f)=>finite(v)?clamp(v,a,b):f
const xy=(v,p)=>{const [w,h]=sizeOf(p.scene?.z);return {x:limited(v?.x,0,w,p.x),y:limited(v?.y,0,h,p.y),manual:!!v?.manual}}
const brief=v=>Math.round(v*100)/100
/** In a crowd only the nearest strangers are sent, so that a full map stays
 * light for the server and for a phone. Mates, rivals and whoever this hero has
 * picked are always there. Those already in view keep their place a little
 * longer, or two people at the edge would take turns to vanish. */
export const CROWD=24
export const crowdFor=(p,players)=>{
 if(players.length<=CROWD+1){p.around=null;return players}
 const must=[],rest=[],seen=p.around
 for(const u of players){
  if(u===p||p.party&&u.party===p.party||u.id===p.target||u.duel&&u.duel===p.duel||u.bot&&u.guide===p.id)must.push(u)
  else{const d=dst(u,p);rest.push([seen?.has(u.id)?d*.85:d,u])}
 }
 const list=rest.sort((a,b)=>a[0]-b[0]).slice(0,CROWD).map(r=>r[1])
 p.around=new Set(list.map(u=>u.id))
 return must.concat(list)
}
const packUnit=(u,t)=>{
 const pose=t<u.animEnd?u.pose:''
 const v={id:u.id,x:brief(u.x),y:brief(u.y),model:u.model,a:brief(u.a||0),speed:Math.round(u.speed||0),
  hp:Math.ceil(u.hp),mhp:Math.ceil(u.mhp),name:u.name,radius:u.radius}
 if(u.foe){v.foe=true;if(u.lv)v.lv=u.lv}
 if(u.player){v.player=true;v.kind=u.hero;v.lv=u.stat.lv;if(u.party)v.party=u.party;const n=u.bot?0:aura(u.data),e=u.bot?0:edges(u.data.up);if(n)v.glow=n;if(e)v.edge=e}
 if(u.player&&u.look)v.livery=u.look
 if(u.folk)v.folk=true
 if(u.load)v.load=u.load.name
 if(u.pet){v.pet=true;v.owner=u.owner.id;v.double=u.family==='double'}
 if(u.double)v.double=v.shade=true
 if(u.ghost)v.ghost=u.ghost
 if(u.bot)v.bot=true
 if(u.duel&&u.duel.phase!=='over')v.duel=u.duel.id
 if(u.scale)v.scale=u.scale
 if(u.boss)v.boss=true
 if(u.elite)v.elite=true
 // A promoted shore crab still has barnacles, even when crowned.
 if(u.kind==='crystal')v.geode=true
 if(u.shard)v.shard=true
 if(u.chief)v.chief=true
 if(u.affix)v.affix=u.affix
 if(u.aggro)v.aggressive=true
 if(u.dummy)v.dummy=true
 if(u.dead)v.dead=true
 if(u.disconnected)v.away=true
 if(u.lift)v.lift=brief(u.lift)
 if(u.mtough){v.tough=u.tough;v.mtough=u.mtough}
 if(u.stagger>t)v.stagger=u.stagger
 if(u.stun>t)v.stun=true
 if(u.flash>t)v.flash=brief(Math.min(.25,u.flash-t))
 if(u.slowUntil>t)v.slow=true
 if(u.burn?.until>t)v.burn=u.burn.n
 else if(u.emberUntil>t)v.burn=3
 if(u.frostbound>t&&u.stun>t)v.ice=true
 if(u.shield){v.shield=Math.round(u.shield);v.ward=u.ward?.c}
 if(u.state?.block>t||u.state?.parry>t||u.state?.parry12>t||u.state?.brace>t||u.shell>t||u.state?.shell>t)v.block=true
 if(u.state?.charge)v.charge=brief(clamp((t-u.state.charge.from)/u.state.charge.full,0,1))
 if(u.state?.vow?.end>t)v.vow=true
 if(u.state?.wings>t)v.wings=true
 if(u.state?.finale?.until>t)v.chorus=true
 if(u.state?.song>t||u.state?.journey?.until>t||u.data?.tasks.includes('whale')&&u.speed>42)v.trail=true
 if(u.hoar?.until>t)v.rime=[Math.round(u.hoar.n*10)/10,u.hoar.need,u.iced>t?1:0]
 if(u.rime?.until>t)v.rime=[u.rime.n,u.rime.need,u.rime.solid>t?1:0]
 if(u.cold?.until>t){
  if(v.rime)v.cold=u.cold.n
  else v.rime=[u.cold.n,u.cold.need,0]
 }
 if(u.invuln>t)v.invuln=true
 if(pose){v.pose=pose;v.phase=brief(clamp((t-u.animAt)/(u.animEnd-u.animAt),0,1))}
 if(u.cast)v.cast={text:u.cast.name,start:u.cast.from,end:u.cast.end,blue:u.cast.blue}
 return v
}
export {frameDt}
export const prepLimit=30
export class Game {
 constructor({rng=Math.random,now=Date.now,online=false,paid,tag='',onError=null,preview=false,trio,wild=false,marks=true,swarm=marks,roads=swarm}={}){
  // marks: false leaves 钟印 out, for tests that measure one floor by itself.
  this.marks=marks
  // swarm: the 碎影 packs carry and the count of 连斩 (swarm.js), likewise.
  this.swarm=swarm
  // roads: what happens along the way on the open maps (wayside.js).
  this.roads=roads
  // preview: regions not open yet (world.js closed) can be visited, offline.
  this.preview=preview&&!online;this.gems=GEMS_OPEN||this.preview
  // With onError set (the server), a map that throws is contained; see tick.
  this.onError=onError
  this.distribution=new Drops(this)
  this.frame=0;this.rng=rng;this.now=now;this.online=online;this.paid=paid
  this.tag=tag;this.next=0;this.people=new Map();this.commons=new Map()
  this.scenes=new Set();this.time=0
  // One shared world online: many heroes, grouped into parties of up to 7.
  this.capacity=online?80:7;this.parties=new Map();this.trades=new Map()
  this.duels=new Duels(this,trio)
  // Fights in the wild need other players: online, or to look at the page.
  this.feud=new Feud(this,online?PK_OPEN||wild:this.preview)
  // Who owns a name is known outside the world: {taken(name), change(p,was)}.
  this.names={}
 }
 alloc(){return ++this.next}
 scene(id,run){
  if(!run&&this.commons.has(id))return this.commons.get(id)
  const g=new Journey(this,zones[id],run)
  this.scenes.add(g)
  if(!run)this.commons.set(id,g)
  return g
 }
 join(profile,name=''){
  if(this.people.size>=this.capacity)throw Error('服务器人数已满，请稍后再试')
  if(this.preview)profile.card=1e15
  let q=player(this.alloc(),profile)
  this.people.set(q.id,q)
  q.alias=String(name||profile.name||'').slice(0,14);q.savedAt=this.time
  const home=profile.pos?.zone
  const z=zones[home],kept=z&&!z.dungeon&&(!z.big||profile.pos.m===1)&&(!barred(z)||this.preview)&&!toll(profile,needOf(z))
  this.scene(kept?home:1).enter(q,kept?profile.pos:undefined)
  return q
 }
 /** 月卡 bought, renewed or run out (server.mjs): until when, or 0. Whoever
  * stands past the free land when it ends is brought back to the harbour; a
  * dungeon under way may be finished. */
 card(p,until=0){
  const d=p.data,had=!!d.card
  if((d.card||0)===until)return
  if(until)d.card=until;else delete d.card
  touch(d)
  if(until&&!had)p.scene.note(p,'月卡已生效 · 21 级以后的旅程开放了','bell5','loot')
  if(!until&&had){
   p.scene.note(p,'月卡已到期 · 等级和装备都为你留着','g13')
   if(!p.scene.z.dungeon&&toll(d,needOf(p.scene.z)))this.returnHome(p)
  }
 }
 disconnect(p){
  if(p.disconnected)return
  p.disconnected=true;p.buffer=null;p.pin=0;p.expires=this.time+60;p.route=null;p.input={};p.lock=0;p.speed=0;p.pk=false
  this.feud.dropped(p)
  this.withdraw(p)
 }
 withdraw(p){
  const c=this.partyOf(p)?.prep
  if(!c)return
  c.ready=c.ready.filter(id=>id!==p.id)
  if(c.host===p.id||!c.ready.length)this.partyOf(p).prep=null
 }
 /* Parties. A party is {id, leader, members:[player ids], prep}; invitations
  * wait on the invited player (p.invites) until answered or for a minute. */
 partyOf(p){return p.party?this.parties.get(p.party):null}
 mates(p){const t=this.partyOf(p);return t?t.members.map(id=>this.people.get(id)).filter(Boolean):[p]}
 tell(p,text,icon=''){p.scene?.note(p,text,icon)}
 partyOp(p,c){
  const t=this.partyOf(p),now=this.time
  const say=(q,text)=>this.tell(q,text,'g13')
  const all=(party,text)=>{for(const q of this.mates(this.people.get(party.leader)))say(q,text)}
  switch(c.act){
  case 'create':
   if(t)return say(p,'你已经在队伍里')
   this.makeParty(p);return say(p,'已创建队伍 · 按 P 邀请好友')
  case 'invite':{
   const name=typeof c.name==='string'?c.name.trim().slice(0,16):''
   const q=[...this.people.values()].find(v=>!v.bot&&(v.id===c.id||name&&(v.alias===name||v.data.name===name)))
   if(!q||q===p)return say(p,name?'找不到在线的「'+name+'」':'找不到这位玩家')
   const no=this.barred?.(p,q);if(no)return say(p,no)
   if(q.party)return say(p,q.alias+' 已经在别的队伍里')
   const party=t||this.makeParty(p)
   if(party.leader!==p.id)return say(p,'只有队长可以邀请')
   if(party.members.length>=PARTY_MAX)return say(p,'队伍已满 '+PARTY_MAX+' 人')
   q.invites=(q.invites||[]).filter(v=>v.party!==party.id&&now-v.at<60)
   q.invites.push({party:party.id,from:p.alias||p.name,at:now})
   say(q,(p.alias||p.name)+' 邀请你加入队伍')
   return say(p,'已邀请 '+(q.alias||q.name))
  }
  case 'accept':{
   const inv=(p.invites||[]).find(v=>v.party===c.party&&now-v.at<60),party=inv&&this.parties.get(inv.party)
   p.invites=(p.invites||[]).filter(v=>v!==inv)
   if(!party)return say(p,'邀请已过期')
   if(party===t)return
   // Check for room first: a full party must not cost you the one you are in.
   if(party.members.length>=PARTY_MAX)return say(p,'队伍已满')
   if(t)this.leaveParty(p)
   party.members.push(p.id);p.party=party.id
   return all(party,(p.alias||p.name)+' 加入了队伍')
  }
  case 'decline':
   p.invites=(p.invites||[]).filter(v=>v.party!==c.party);return
  // Asking to join someone: their leader decides, or they do when on their own.
  case 'apply':{
   const q=this.people.get(c.id),party=q&&this.partyOf(q),lead=party?this.people.get(party.leader):q
   if(!q||q===p||q.bot||!lead||lead.disconnected)return say(p,'找不到这位玩家')
   const no=this.barred?.(p,lead);if(no)return say(p,no)
   if(t)return say(p,'请先离开现在的队伍')
   if(party?.members.length>=PARTY_MAX)return say(p,'对方队伍已满')
   lead.applies=(lead.applies||[]).filter(v=>v.id!==p.id&&now-v.at<60)
   lead.applies.push({id:p.id,name:p.alias||p.name,hero:p.hero,lv:p.stat.lv,at:now})
   say(lead,(p.alias||p.name)+' 申请加入你的队伍')
   return say(p,'已向 '+(lead.alias||lead.name)+' 申请入队')
  }
  case 'admit':case 'refuse':{
   const ask=(p.applies||[]).find(v=>v.id===c.id&&now-v.at<60),q=ask&&this.people.get(ask.id)
   p.applies=(p.applies||[]).filter(v=>v.id!==c.id)
   if(!q||q.disconnected)return say(p,'申请已过期')
   if(c.act==='refuse')return say(q,(p.alias||p.name)+' 没有通过入队申请')
   if(t&&t.leader!==p.id)return say(p,'只有队长可以通过申请')
   if(q.party)return say(p,(q.alias||q.name)+' 已经在别的队伍里')
   if(t?.members.length>=PARTY_MAX)return say(p,'队伍已满')
   const party=t||this.makeParty(p)
   party.members.push(q.id);q.party=party.id;q.invites=[]
   return all(party,(q.alias||q.name)+' 加入了队伍')
  }
  case 'leave':
   if(t){this.leaveParty(p);say(p,'已离开队伍')}
   return
  case 'kick':{
   if(!t||t.leader!==p.id||c.id===p.id)return
   const q=this.people.get(c.id)
   if(!q||q.party!==t.id)return
   this.leaveParty(q);say(q,'你被移出了队伍');return all(t,(q.alias||q.name)+' 离开了队伍')
  }
  case 'lead':{
   if(!t||t.leader!==p.id||!t.members.includes(c.id))return
   t.leader=c.id;t.prep=null
   return all(t,(this.people.get(c.id)?.alias||'')+' 成为了队长')
  }
  case 'ready':{
   const prep=t?.prep
   if(!prep||prep.ready.includes(p.id))return
   if(p.scene.z.dungeon&&!p.scene.clear)return say(p,'先离开当前副本')
   prep.ready.push(p.id)
   if(prep.ready.length>=t.members.filter(id=>!this.people.get(id)?.disconnected).length)this.launch(this.people.get(t.leader))
   return
  }
  }
 }
 makeParty(p){
  const party={id:this.alloc(),leader:p.id,members:[p.id],prep:null}
  this.parties.set(party.id,party);p.party=party.id;p.invites=[]
  return party
 }
 leaveParty(p){
  const t=this.partyOf(p)
  if(!t)return
  this.withdraw(p)
  t.members=t.members.filter(id=>id!==p.id);p.party=0;p.oldParty={id:t.id,until:this.time+30}
  if(!t.members.length){this.parties.delete(t.id);return}
  if(t.leader===p.id){t.leader=t.members[0];t.prep=null}
  if(t.members.length===1){
   const q=this.people.get(t.members[0])
   if(q){q.party=0;q.oldParty={id:t.id,until:this.time+30};this.tell(q,'队伍已解散')}
   this.parties.delete(t.id)
  }
 }
 resume(p){p.disconnected=p.caught=false;p.expires=null;p.input={};p.invuln=p.scene.t+1.6}
 remove(p){
  this.savePosition(p)
  this.leaveParty(p)
  this.people.delete(p.id)
  this.detach(p)
 }
 detach(p){
  const g=p.scene
  this.withdraw(p)
  if(!g)return
  g.leave(p)
  if(g.run&&g.z.party&&!g.run.training&&!g.clear){
   if(soloRaid(g.z.region)||g.run.ai){
    if(g.players.length&&(g.bossActive||!g.players.some(live)))g.wipe('人数变化 · 重新集结')
   }else if(g.players.length===1){
    const q=g.players[0];g.leave(q);this.scene(8).enter(q)
    q.scene.note(q,'同伴离开，已返回云冠港。')
   }else if(g.players.length>=2){
    g.run.size=g.size=g.players.length
    if(g.bossActive)g.wipe('人数变化 · 重新集结')
    else if(!g.players.some(v=>!v.dead&&!v.disconnected))g.wipe('队伍重新集结')
   }
  }
 }
 savePosition(p){
  if(!p.scene)return
  if(!p.scene.z.dungeon&&!p.dead)p.data.pos={zone:p.scene.z.id,x:brief(p.x),y:brief(p.y),...p.scene.z.big?{m:1}:{}}
  p.data.duration=Math.round((p.data.duration||0)+Math.max(0,this.time-(p.savedAt??this.time)))
  p.savedAt=this.time
 }
 returnHome(p,id=8,at){
  this.detach(p);this.scene(id).enter(p,at)
 }
 travel(p,id,training=false,bots=2,echo=0,ai=0,mirrors=[]){
  if(p.bot||!allowed.includes(id))return
  const g=p.scene,z=zones[id]
  if(g.z.id===id&&!z.dungeon)return g.note(p,'已经在这里')
  const need=needOf(z)
  if(barred(z)&&!this.preview)return
  if(toll(p.data,need))return g.note(p,z.place+' · 凭月卡进入','g13')
  if(level(p.data)<need&&!this.preview)return g.note(p,need+' 级可进入'+(z.minLevel||z.depth>1?z.name:z.place))
  if(z.hours&&hourLeft(this.now())<=0&&!this.preview){const m=Math.ceil(hourWait(this.now())/6e4);return g.note(p,'门还关着 · '+(m>=60?Math.floor(m/60)+' 小时 ':'')+m%60+' 分钟后打开')}
  // Out of a cave a hero stands where they went in.
  const mouth=g.z.under===id&&zones[id].points.find(b=>b.value===g.z.id)
  if(!z.dungeon){this.returnHome(p,id,mouth?this.scene(id).grid.nearest(mouth.x,mouth.y+22):undefined);return}
  if(p.disconnected)return
  const party=this.partyOf(p),crew=party?this.mates(p).filter(q=>!q.disconnected).length:1
  echo=z.trial?0:echo===WEEKLY&&z.region&&decreeFor(z.region,level(p.data),this.now())?WEEKLY:echoStep(p.data,dungeons.findIndex(d=>d.id===z.region),z.region,level(p.data),echo)
  // Formal companions are opt-in. Old practice requests also carry "bots".
  if(!Array.isArray(mirrors)||mirrors.length>2||mirrors.length&&(
   !this.online||!Number.isInteger(ai)||mirrors.length>ai||new Set(mirrors).size!==mirrors.length||
   mirrors.some(id=>typeof id!=='string'||id.length!==36)))return
  if(ai!==0){
   if(!Number.isInteger(ai)||ai<1||!z.party||training&&training!=='solo')return
   if(party&&training!=='solo'&&crew<2)return g.note(p,'队伍人数变化，请重新召集')
   const team=training==='solo'?[p]:this.mates(p).filter(q=>!q.disconnected)
   if(!aided(z.region,team.map(seatOf),ai))return g.note(p,'只能补充队伍缺少的职责')
  }
  // Solo dungeons can still be run together: a party leader calls the party.
  if((soloRaid(z.region)||ai)&&training!==true&&(training==='solo'||crew<2)){this.begin([p],id,false,echo,ai,mirrors);return}
  if(!z.party&&(training==='solo'||crew<2||!this.online)){this.begin([p],id,false,echo);return}
  if(!z.party&&party&&party.leader!==p.id)return g.note(p,'由队长召集 · 也可以离队单人进入')
  if(training&&!this.online){
   const others=[],n=Math.round(limited(bots,1,crewMax(z.region)-1,2))
   for(const i of new Set([...raidAllies([seatOf(p)]),4,2,1,10,3,13,7])){
    if(i===p.hero||others.length>=n)continue
    others.push(player(this.alloc(),createProfile(i,true),true))
   }
   this.begin([p,...others],id,true,echo)
   return
  }
  if(!this.online)return g.note(p,'本地可选择队友演练 · 正式掉落需真人组队')
  if(!party||party.members.length<Math.max(2,rallyMin(z,ai)))return g.note(p,z.party?'团队副本需要 '+TUNE.raidMin+' 人以上组队 · 按 P 创建队伍':'先组队 · 按 P 创建队伍')
  if(party.leader!==p.id)return g.note(p,'由队长发起召集')
  const most=z.trial?trialMax(id):crewMax(z.region)
  if(crew>most)return g.note(p,(z.trial?z.name:'这个副本')+'最多 '+most+' 人')
  if(party.prep&&(party.prep.id!==id||party.prep.ai!==ai))return g.note(p,'先完成已有的召集')
  if(!party.prep)party.prep={id,until:this.time+prepLimit,ready:[p.id],host:p.id,echo,ai,mirrors}
  for(const q of this.mates(p)){
   if(q===p||q.disconnected)continue
   q.scene.note(q,(p.alias||p.name)+' 召集队伍前往'+z.place+(echo===WEEKLY?' · 本周钟令':echo?' · 共鸣 '+echo:'')+' · 按 P 确认','g13')
  }
 }
 launch(p){
  const party=p&&this.partyOf(p),prep=party?.prep
  if(!prep||prep.host!==p.id||p.bot)return
  const z=zones[prep.id],need=z.minLevel??levels[z.region],least=rallyMin(z,prep.ai)
  const team=prep.ready.map(q=>this.people.get(q)).filter(q=>q&&!q.disconnected&&q.party===party.id&&!q.duel&&!this.feud.held(q)&&reach(q.data)>=need)
  if(team.length<least){p.scene.note(p,'至少 '+least+' 名 '+need+' 级队员确认后才能出发');return}
  const most=z.trial?trialMax(prep.id):crewMax(z.region)
  if(team.length>most){p.scene.note(p,(z.trial?z.name:'这个副本')+'最多 '+most+' 人');return}
  if(prep.ai&&(!team.includes(p)||!aided(z.region,team.map(seatOf),prep.ai))){
   party.prep=null
   return p.scene.note(p,'队伍人数变化，请重新召集')
  }
  party.prep=null
  this.begin(team,prep.id,false,prep.echo,prep.ai,prep.mirrors)
 }
 begin(members,id,training,echo=0,ai=0,mirrors=[]){
  const z=zones[id]
  if(!members.some(p=>!p.bot))return
  if(id===RIFT&&(members.length>trialMax(id)||ai||echo||training||members.some(p=>p.bot||reach(p.data)<z.minLevel)))return
  if(ai){
   if(training||!aided(z.region,members.map(seatOf),ai))return
   // Fresh, transient heroes. No account, party membership or persistent inventory.
   // Check the grant at launch (also after a rally or retry), not just in the picker.
   const shots=mirrors.length?this.resolveMirrors?.(members,mirrors):[]
   if(!shots||shots.length>ai)return members[0].scene.note(members[0],'镜像已失效或好友在队，请重新选择')
   const slots=raidAllies(members.map(seatOf)).slice(0,ai)
   const byRole=new Map(shots.map(shot=>[raidRole(seatOf(shot)),shot]))
   if(byRole.size!==shots.length||slots.filter(i=>byRole.has(raidRole(i))).length!==shots.length)
    return members[0].scene.note(members[0],'只能补充队伍缺少的职责')
   members=members.concat(slots.map(i=>{
    const shot=byRole.get(raidRole(i))
    if(!shot)return player(this.alloc(),createProfile(i,true,'AI · '+heroes[i-1].name,levels[z.region]),true)
    const data=createProfile(shot.hero,false,'镜像 · '+heroes[shot.hero-1].name)
    data.xp=required(shot.lv);data.books[shot.hero-1]=shot.book
    const ally=player(this.alloc(),data,true)
    ally.mirror=shot.stat;ally.mirrorStyle=shot.style?1:0;ally.mirrorFork=shot.fork;setHero(ally,true)
    return ally
   }))
  }
  const run={id:this.tag+'-'+this.now().toString(36)+'-'+this.alloc(),origin:id,ai,mirrors,solo:soloRaid(z.region)&&members.length===1&&!training&&!members[0].bot,size:members.length,training,high:members.every(p=>level(p.data)>=20),paid:false,elapsed:0,echo,...(echo===WEEKLY&&!training?{week:weekOf(this.now())}:{})}
  const g=this.scene(id,run)
  for(const q of members){if(q.scene){this.savePosition(q);this.detach(q)}g.enter(q)}
 }
 advance(g){
  if(!g.z.next||!g.ready()||!this.scenes.has(g))return
  const next=this.scene(g.z.next,g.run)
  for(let p of [...g.players]){g.leave(p);next.enter(p)}
  this.scenes.delete(g)
 }
 equip(p,c){
  const g=p.scene
  if(p.dead||p.disconnected)return
  if(c.op==='gather'){
   const value=readGather(c.value)
   if(p.bot||value===undefined||value===(p.data.gather||0))return
   if(value)p.data.gather=value
   else delete p.data.gather
   touch(p.data)
   return g.note(p,'拾取设置已保存')
  }
  if(g.bossActive||g.t-p.lastHit<3&&g.z.id!==8&&!g.clear){
   g.note(p,'脱战 3 秒后可操作装备');return
  }
  // Practice equipment lives only on this actor. Never touch saved books or presets.
  if(g.z.id===RIFT&&!g.clear&&['book','load','hero','style'].includes(c.op))return g.note(p,'离开裂隙后才能更换招式')
  // The helpers were chosen to fill the seats this hero left open.
  if(g.run?.ai&&!g.clear&&(c.op==='style'||c.op==='load'&&(p.data.sets[p.hero-1][c.i]?.style??p.style)!==p.style)&&STYLES[p.hero]?.[0].job!==STYLES[p.hero]?.[1].job)return g.note(p,'带 AI 队友时，出本后才能换职责')
  if(c.op==='loan'||c.op==='endLoan'){
   if(g.z.id!==8||p.duel||p.bot||p.state.charge)return
   if(c.op==='loan'&&!legal(p.data,p.hero,c.ids,true))return
   p.loan=c.op==='loan'?inHand(p.data,c.ids):null
   p.book=[...(p.loan||active(p.data))]
   delete p.state.rewindUntil
   return g.note(p,p.loan?'试招中，离港后恢复原配置':'已结束试招')
  }
  const tr=p.trade&&this.trades.get(p.trade)
  if(tr&&tr.offer[p.id].items.includes(Number(c.uid))){g.note(p,'这件物品正在交易中');return}
  if(tr&&Array.isArray(c.uids))c={...c,uids:c.uids.filter(u=>!tr.offer[p.id].items.includes(Number(u)))}
  if(c.op==='imprint'||c.op==='pin'){
   const d=p.data,i=lookSlots.indexOf(c.slot)
   if(p.bot||i<0)return
   if(c.op==='imprint'){
    const t=d.bag.find(t=>t.uid===c.uid)
    if(!t||t.slot!==c.slot||pattern(t)!==c.pattern||c.consume!==true)return
    const error=imprintError(d,t)
    if(error)return g.note(p,error)
    // All checks and consumption run in the same authoritative command.
    d.bag.splice(d.bag.indexOf(t),1)
    ;(d.prints??=[[],[]])[i].push(c.pattern)
   }else{
    if(c.pattern!==null&&!collected(d,i,c.pattern))return
    if((d.pins?.[i]??null)===c.pattern)return
    ;(d.pins??=[null,null])[i]=c.pattern
    if(d.pins.every(n=>n===null))delete d.pins
    p.look=appearance(d)
   }
   touch(d)
   return g.note(p,c.op==='imprint'?'拓印成功，已收录到外观册':c.pattern===null?'已跟随装备':'已固定外观')
  }
  if(c.op==='firework'&&g.z.id!==8){g.note(p,'只可在云冠港燃放');return}
  if(c.op==='stock'&&g.z.id!==8)return g.note(p,'请前往云冠港补给')
  if(c.op==='sell'&&g.z.id!==8)return g.note(p,'回云冠港才能卖给红绫')
  if((c.op==='blessSell'||c.op==='blessBuy')&&g.z.id!==8)return g.note(p,'红绫的铺子在云冠港')
  if(c.op==='craft'&&g.z.id!==8)return g.note(p,'老铁的炉子在云冠港')
  if(c.op==='chart'){if(!p.data.trial)g.note(p,pieceChart(p.data,this.rng),'g63','learn');return}
  if(c.op==='buy'&&g.z.id!==8){g.note(p,'装备商人在云冠港');return}
  if(c.op==='rename'){
   if(g.z.id!==8)return g.note(p,'改名卡在云冠港的红绫那里买')
   if(p.trade)return g.note(p,'交易时不能改名')
   const name=cleanHeroName(c.name)
   if(name.toLowerCase()!==String(p.data.name).toLowerCase()&&this.names.taken?.(name))return g.note(p,'「'+name+'」已经被使用了')
   const bad=this.names.unfit?.(name);if(bad)return g.note(p,bad)
  }
  if(['deposit','withdraw','bankGold','depositMany','withdrawMany','bankDismantle','bankSell','bankLock','bankSort'].includes(c.op)){
   if(!g.z.service?.bank&&g.z.id!==8)return g.note(p,'仓库在云冠港')
   const r=bankAction(p.data,p.bank,c);if(r)g.note(p,r);return
  }
  if(/^gem/.test(c.op)&&!this.gems)return
  let before=p.data.v,prev=p.hero
  const was=p.data.name
  const piece=c.op==='upgrade'&&p.data.bag.find(t=>t.uid===c.uid),had=piece&&{was:piece.up||0,soul:p.data.soul,all:p.data.soul+p.data.bless}
  const result=gearAction(p.data,c,this.rng,this.now())
  if(c.op==='rename'&&p.data.name!==was){
   // The register is written first. If it refuses, nothing was sold.
   if(this.names.change&&!this.names.change(p,was)){
    p.data.name=was;p.data.gold+=RENAME_GOLD;return g.note(p,'改名没有成功，金币已退回')
   }
   p.alias=p.data.name
  }
  // A stone was spent: what came of it plays on the piece itself (ui/anvil.js).
  if(piece&&p.data.soul+p.data.bless<had.all){
   const up=piece.up||0,ok=up>had.was
   p.mail.push({kind:'forge',uid:piece.uid,was:had.was,up,ok,stone:p.data.soul<had.soul?'soul':'bless',text:result})
   if(ok&&up>6)g.fx('rise',p,{r:18+up*2,who:p.id,c:['#8fd8ff','#b48cff','#ffc65c'][up-7],silent:true})
  }else if(result&&!(before!==p.data.v&&(c.op==='fork'||c.op==='talent')))g.note(p,result) // the card lights up by itself
  if(before!==p.data.v){
   if(['book','load','hero'].includes(c.op))p.loan=null
   setHero(p)
   if(prev!==p.hero){
    rest(p,g.t,false);p.mutated=g.t+8
    for(let q of g.pets)if(q.owner===p)q.gone=true
    g.pending=g.pending.filter(q=>q.owner!==p)
    g.fx('rise',p,{r:31,who:p.id,c:heroes[p.hero-1].color})
   }
   if(c.op==='style'||c.op==='load'||c.op==='fork'){p.state={};p.stack=0;g.fields=g.fields.filter(f=>!(f.by===p.id&&f.what));p.buffer=null}
   if(c.op==='style')g.fx('rise',p,{r:26,who:p.id,c:heroes[p.hero-1].color,silent:true})
   if(c.op==='firework'){
    for(let j=0;j<5;j++)g.after(.36*j,()=>g.fx('firework',step(p,j*2.4,10+j*11),{r:22+j*5,c:['#ffe493','#73f3dd','#fd9385','#c0c1ff','#ffe2a2'][j],flash:.21}))
   }
  }
 }
 /** Trading: ask, accept, put items and gold up, lock, confirm. */
 tradeOp(p,c){
  const say=(q,text)=>this.tell(q,text,'g13'),now=this.time,id=Number(c.id)
  const name=q=>q.alias||q.data.name||q.name
  const tr=p.trade&&this.trades.get(p.trade)
  switch(c.act){
  case 'ask':{
   const q=this.people.get(id)
   if(!q||q===p||q.bot||q.disconnected)return say(p,'找不到这位玩家')
   const no=this.barred?.(p,q);if(no)return say(p,no)
   if(p.data.trial||q.data.trial)return say(p,'体验角色不能交易')
   if(p.duel||q.duel)return say(p,'比试中不能交易')
   if(q.scene!==p.scene)return say(p,'要在同一张地图才能交易')
   if(tr)return say(p,'你正在交易中')
   if(q.trade)return say(p,name(q)+' 正在和别人交易')
   if(p.scene.bossActive)return say(p,'首领战中不能交易')
   q.tradeAsks=(q.tradeAsks||[]).filter(v=>v.from!==p.id&&now-v.at<30)
   q.tradeAsks.push({from:p.id,name:name(p),at:now})
   say(q,name(p)+' 发来交易请求');return say(p,'已向 '+name(q)+' 发出交易请求')
  }
  case 'accept':{
   const ask=(p.tradeAsks||[]).find(v=>v.from===id&&now-v.at<30),q=ask&&this.people.get(id)
   p.tradeAsks=(p.tradeAsks||[]).filter(v=>v.from!==id)
   if(!q||q.disconnected||q.scene!==p.scene)return say(p,'交易请求已失效')
   if(tr||q.trade)return say(p,'对方或你正在交易中')
   if(p.duel||q.duel)return say(p,'比试中不能交易')
   const t={id:this.alloc(),a:q.id,b:p.id,offer:{[q.id]:{items:[],gold:0,mats:{}},[p.id]:{items:[],gold:0,mats:{}}},lock:[],ok:[],at:now}
   this.trades.set(t.id,t);p.trade=q.trade=t.id
   say(q,name(p)+' 接受了交易');return
  }
  case 'decline':{
   const q=this.people.get(id)
   p.tradeAsks=(p.tradeAsks||[]).filter(v=>v.from!==id)
   if(q)say(q,name(p)+' 拒绝了交易');return
  }
  }
  if(!tr)return
  const other=this.people.get(tr.a===p.id?tr.b:tr.a),mine=tr.offer[p.id]
  const changed=()=>{tr.lock=[];tr.ok=[];tr.at=now}
  switch(c.act){
  case 'put':{
   const uid=Number(c.uid),t=p.data.bag.find(v=>v.uid===uid)
   if(mine.items.includes(uid)){mine.items=mine.items.filter(u=>u!==uid);changed();return}
   if(!tradeable(p.data,t))return say(p,'已装备、上锁、绑定或用于预设的物品不能交易')
   if(mine.items.length>=TRADE_SLOTS)return say(p,'一次最多交易 '+TRADE_SLOTS+' 件')
   mine.items.push(uid);changed();return
  }
  case 'gold':{
   const n=Math.floor(Number(c.amount))
   if(!Number.isFinite(n))return
   mine.gold=clamp(n,0,p.data.gold);changed();return
  }
  case 'mat':{
   if(!MATS.includes(c.k)||!Number.isSafeInteger(c.n))return
   const n=clamp(c.n,0,p.data[c.k]||0)
   if(n)mine.mats[c.k]=n;else delete mine.mats[c.k]
   changed();return
  }
  case 'lock':
   if(!tr.lock.includes(p.id))tr.lock.push(p.id);return
  case 'confirm':
   if(tr.lock.length<2)return say(p,'双方都锁定后才能确认')
   if(!tr.ok.includes(p.id))tr.ok.push(p.id)
   if(tr.ok.length<2)return
   {
    const a=this.people.get(tr.a),b=this.people.get(tr.b)
    const err=swap(a.data,b.data,tr.offer[a.id],tr.offer[b.id])
    this.endTrade(tr,err||'交易完成')
    if(!err&&this.online)console.log(JSON.stringify({trade:tr.id,t:new Date().toISOString(),a:a.data.name,b:b.data.name,
     give:tr.offer[a.id],get:tr.offer[b.id]}))
   }
   return
  case 'cancel':
   this.endTrade(tr,name(p)+' 取消了交易');return
  }
 }
 endTrade(tr,text){
  this.trades.delete(tr.id)
  for(const id of [tr.a,tr.b]){const q=this.people.get(id);if(q){q.trade=0;this.tell(q,text,'g13')}}
 }
 /** What one side of a trade sees. */
 tradeView(p){
  const tr=p.trade&&this.trades.get(p.trade)
  if(!tr)return null
  const q=this.people.get(tr.a===p.id?tr.b:tr.a)
  const side=u=>({items:tr.offer[u.id].items.map(id=>u.data.bag.find(t=>t.uid===id)).filter(Boolean),gold:tr.offer[u.id].gold,mats:tr.offer[u.id].mats,lock:tr.lock.includes(u.id),ok:tr.ok.includes(u.id)})
  return {id:tr.id,other:{id:q.id,name:q.alias||q.data.name||q.name,hero:q.hero},mine:side(p),theirs:side(q)}
 }
 /** What another player wears: worn pieces, upgrades and skill points. */
 inspect(p,id){
  if(this.time<(p.peekAt??0))return
  p.peekAt=this.time+.4
  const q=Number.isInteger(id)?this.people.get(id)||p.scene.players.find(v=>v.id===id):null
  if(q?.mirror)return this.tell(p,'镜像只借用战斗属性，无法查看装备')
  if(!q?.data)return this.tell(p,'找不到这位玩家，对方可能已下线')
  const d=q.data,bag=d.equip.map(u=>d.bag.find(t=>t.uid===u)).filter(Boolean)
  p.mail.push({kind:'peek',data:{id:q.id,name:q.alias||d.name||q.name,hero:d.hero,xp:d.xp,...d.card?{card:1}:{},up:d.up.slice(),inlay:d.inlay.slice(),
   bag:JSON.parse(JSON.stringify(bag)),equip:d.equip.slice(),bot:!!q.bot}})
 }
 /** A story (episode.js) played to its end, on the player's own machine: kept
  * in the log and paid once, when its level and the chapter before it fit. */
 tale(p,id,skip){
  const d=p.data,t=taleOf(id)
  if(skip){if(t&&!p.bot&&!d.trial&&!told(d,id)&&finish(d,'pass.'+t.id))touch(d);return}
  if(!t||p.bot||d.trial||shut(d,t,level(d))||!finish(d,'tale.'+t.id))return
  if(t.keep&&!d.keep)d.keep=t.keep
  const pay=talePay(t)
  // Chapter one has already taught striking, a skill and the dodge.
  if(id==='opening'&&level(d)<6)for(const s of guide.slice(0,3))if(finish(d,s.id)){pay.xp+=s.xp;pay.gold+=s.gold}
  touch(d);p.scene.pay(p,'故事完成 · '+t.name.split(' · ').at(-1),pay,t.lv)
  if(t.keep)p.scene.note(p,'得到信物 · '+KEEPS[t.keep].name,'bell5','loot')
 }
 send(p,c){
  if(!p?.scene||p.disconnected||p.bot||!c||typeof c!=='object')return
  const g=p.scene,t=g.t,where=xy(c,p)
  if(c.op==='input')p.lastAction=this.time
  if(c.op==='input'){
   let mx=limited(c.mx,-1,1,0),my=limited(c.my,-1,1,0)
   // Online clients move their own hero locally and report where it is; the
   // scene checks the step against speed and walls before accepting it.
   const drive=this.online&&finite(c.x)&&finite(c.y)
   const aim=finite(c.ax)&&finite(c.ay)?xy({x:c.ax,y:c.ay},p):where
   if(c.cancel)p.buffer=null
   p.input={mx,my,run:!!c.run,attack:!!c.attack,aim,drive}
   if(mx||my){p.hold=null;p.lock=0;p.autoUse=null;p.route=null;p.engaged=Math.min(p.engaged,t+1.4)}
   if(drive)g.steer(p,c.x,c.y,mx,my)
   return
  }
  if(c.op==='duel'){this.duels.op(p,c);return}
  if(c.op==='pk'){if(!p.dead&&!p.duel)this.feud.op(p,c);return}
  if(c.op==='travel'||c.op==='return'){const no=this.feud.held(p);if(no)return g.note(p,no,'g13')}
  // Once a duel has begun only fighting is possible, until it ends or one yields.
  if(p.duel&&!['go','stop','attack','cast','roll','potion','party','inspect','ping'].includes(c.op)){
   if(c.op!=='use')g.note(p,'比试中不能这样做，可以先认输')
   return
  }
  if(c.op==='travel'){
   if(this.online&&this.time<(p.canTravel??0))return
   this.travel(p,c.zone,c.training,c.bots,c.echo,c.ai,c.mirrors);p.canTravel=this.time+.3;return
  }
  if(c.op==='launch'){this.launch(p);return}
  if(c.op==='party'){this.partyOp(p,c);return}
  if(c.op==='unready'){this.withdraw(p);return}
  if(c.op==='retry'&&g.run&&g.clear){
   const {origin,solo,ai,size,training,echo}=g.run
   if(ai&&size-ai>1&&this.mates(p).filter(q=>!q.disconnected).length!==size-ai)return g.note(p,'队伍人数变化，请重新召集')
   this.travel(p,origin,solo||ai&&size-ai===1?'solo':training,size-1,echo,ai,g.run.mirrors);return
  }
  if(c.op==='bells'){g.returnBells(p);return}
  if(c.op==='boon'){g.play?.pick?.(g,p,c.i);return}
  if(c.op==='mark'){pickMark(g,p,c.i);return}
  // 守夜战 and 回响之塔 put a hero back where the call came from.
  if(c.op==='return'&&g.z.trial){
   const at=p.data.pos,z=zones[at?.zone],ok=z&&!z.dungeon&&(!barred(z)||this.preview)&&!toll(p.data,needOf(z))
   this.detach(p);this.scene(ok?at.zone:8).enter(p,ok&&(!z.big||at.m===1)?at:null);return
  }
  if(c.op==='return'&&g.z.id!==8){this.returnHome(p);return}
  if(c.op==='lootVote'){this.distribution.vote(p,c.id,c.choice);return}
  if(c.op==='tale'){this.tale(p,c.id,c.skip===true);return}
  if(c.op==='keep'){const d=p.data;if(!c.id&&d.keep||c.id!==d.keep&&keepsOf(d).includes(c.id)){if(c.id)d.keep=c.id;else delete d.keep;touch(d)}return}
  if(c.op==='quest'){p.focus=typeof c.id==='string'?c.id.slice(0,24):'';return}
  if(c.op==='use'){g.interact(p,c.id);return}
  if(c.op==='gear'){if(c.action&&typeof c.action==='object')this.equip(p,c.action);return}
  if(c.op==='inspect'){this.inspect(p,c.id);return}
  if(c.op==='trade'){this.tradeOp(p,c);return}
  if(p.dead||g.reviveAt)return
  switch(c.op){
  case 'go':{
   p.buffer=null
   let target=Number.isInteger(c.id)?g.foes(p).find(v=>v.id===c.id&&live(v)):null
   if(target){
    if(c.select&&dst(p,target)>=245)break
    p.pin=c.pin||c.select?target.id:0
    p.route=null;p.lock=c.select?0:target.id;p.target=target.id;p.autoUse=null;p.engaged=t+5
    if(target.dummy&&!c.select){g.rewardStep(p,0);target.aggro=p.id}
   }else if(!c.select)g.directions(p,where.x,where.y,c.point!==undefined&&!p.duel?c.point:null)
   break
  }
  case 'stop':
   p.pin=0;p.buffer=null;p.lock=0;p.autoUse=null;p.hold=null;p.target=0;p.engaged=0;p.input={};p.route=null;break
  case 'attack':{
   const v=closest(g.foes(p),p,241)
   if(v){p.pin=0;p.lock=v.id}
   break
  }
  case 'cast':
   p.heard=Number.isFinite(c.seen)?clamp(c.seen,g.t-.7,g.t):undefined
   if(c.buffer)g.requestSkill(p,c.i,where)
   else{p.buffer=null;g.cast(p,c.i,where)}
   break
  case 'roll':
   g.dodge(p,where);break
  case 'potion':
   g.potion(p);break
  case 'extra':
   g.useExtra(p);break
  case 'ping':
   if(!(p.nextPing>t)){
    g.fx('ping',where,{c:heroes[p.hero-1].color,name:p.name,r:22})
    p.nextPing=t+1.4
   }
   break
  }
 }
 /** 金色来客 is called five minutes ahead and again when it comes. */
 watchGuest(){
  const now=this.now(),v=guestAt(now),key=v.on?v.id+'on':v.from-now<=GUEST_CALL?v.id+'call':''
  if(!key||this.guestSaid===key)return
  this.guestSaid=key
  const text=v.on?'金色来客到了 · 四片野外各有一只，打倒它必有宝石':'金色来客还有 5 分钟就到 · 四片野外都会出现'
  for(const p of this.people.values())if(!p.bot&&!p.disconnected&&!(v.on&&guestZones.includes(p.scene?.z.id)))this.tell(p,text,'g58')
  this.herald?.(text)
 }
 tick(dt=frameDt){
  this.frame++;this.time+=dt
  if(this.roads&&this.frame%30===0)this.watchGuest()
  this.distribution.tick();this.duels.tick();this.feud.tick()
  for(const party of this.parties.values()){
   const prep=party.prep
   if(!prep||this.time<=prep.until)continue
   const host=this.people.get(prep.host)
   if(prep.ready.length>=rallyMin(zones[prep.id])&&host)this.launch(host)
   else if(host)host.scene.note(host,'召集结束 · 至少 '+rallyMin(zones[prep.id])+' 人确认才能出发')
   party.prep=null
  }
  for(const tr of [...this.trades.values()]){
   const a=this.people.get(tr.a),b=this.people.get(tr.b)
   if(!a||!b||a.disconnected||b.disconnected)this.endTrade(tr,'对方已离开，交易取消')
   else if(a.scene!==b.scene)this.endTrade(tr,'离开了地图，交易取消')
   else if(this.time-tr.at>300)this.endTrade(tr,'交易超时，已取消')
  }
  for(const p of this.people.values()){
   if(p.disconnected&&this.time>=p.expires)this.remove(p)
   if(!p.disconnected&&this.online&&this.time-p.lastAction>1.5&&p.input){p.input={}}
  }
  for(const z of [...this.scenes]){
   if(!z.players.some(u=>!u.bot)){if(z.run)this.scenes.delete(z);continue}
   if(!this.onError){z.tick(dt);continue}
   try{z.tick(dt);z.faults=0}
   catch(e){
    this.onError(e,z)
    // A map broken for a whole second is closed and its heroes go to port.
    if((z.faults=(z.faults||0)+1)>=30)this.closeScene(z)
   }
  }
 }
 /** Drop a broken map. The next visitor gets a fresh one. */
 closeScene(z){
  this.scenes.delete(z)
  if(this.commons.get(z.z.id)===z)this.commons.delete(z.z.id)
  for(const p of [...z.players]){
   z.leave(p)
   if(p.bot)continue
   this.scene(8).enter(p);this.tell(p,'这张地图出了问题，已送你回云冠港')
  }
 }
 flush(){
  for(const scene of this.scenes)scene.fxQueue=[]
 }
 snapshot(p,includeData=true){
  const g=p.scene,t=g.t
  // On a large map only what is near this hero is sent; heroes and the boss
  // always are. Small maps send everything, as before.
  const big=g.z.big,seen=g.play?.sees,near=u=>!big||!Number.isFinite(u?.x)||dst(u,p)<SIGHT
  const crowd=crowdFor(p,g.players),shown=crowd===g.players?null:new Set(crowd)
  const actors=crowd.concat(shown?g.pets.filter(u=>shown.has(u.owner)):g.pets,g.mobs,g.folk||[],bodies(g)).filter(u=>!u.gone&&(u.player||u.boss||near(u)&&(!seen||!u.foe||seen(g,p,u))))
  // Only identify a watched ally already present in this snapshot.
  // Do not reveal an actor outside the observer's visibility budget.
  const watched=new Set(actors.filter(u=>(u.player||u.pet)&&!u.dead).map(u=>u.id))
  const roster=actors.map(u=>{
   const v=packUnit(u,t)
   if(u.foe&&!u.dead&&!u.dummy&&!u.boss&&u.aggro&&watched.has(u.aggro))v.gaze=u.aggro
   return v
  })
  const me=roster.find(u=>u.id===p.id)
  // Only rivals are drawn and aimed at as foes; to everyone else they stay heroes.
  if(p.duel&&p.duel.phase!=='over')for(const q of p.duel.sides[1-p.side]){
   const v=roster.find(u=>u.id===q.id)
   if(v){v.foe=true;v.aggressive=true}
  }
  this.feud.paint(p,roster)
  Object.assign(me,{book:p.book,stat:p.stat,cd:p.cool,potion:g.potionCount(p),extra:p.extra,stack:p.stack,roll:p.roll,rollAt:p.rollAt,dash:p.dash?1:0,
   lock:p.lock||p.pin,target:p.target,boost:brief(p.boost||1),insulated:p.insulated,fix:p.fix|0,loan:!!p.loan&&g.z.id===8,used:p.usedRevive,fell:fallView(g,p),
   status:p.state.charge?{...p.state,charge:undefined}:p.state,echo:p.echo.filter(e=>e.end>t).map(e=>e.end-t),fighting:g.bossActive||t-p.lastHit<3,
   hold:p.hold?{text:p.hold.text,start:p.hold.from,end:p.hold.until}:p.state.charge?{text:p.state.charge.text,start:p.state.charge.from,end:p.state.charge.from+p.state.charge.full}:null})
  const party=this.partyOf(p)
  const peers=this.mates(p).concat(g.players.filter(q=>q.bot&&(!q.guide||q.guide===p.id))).map(q=>({
   id:q.id,name:q.name,nick:q.alias||'',hero:q.hero,style:q.style,bot:q.bot,zone:q.scene?.z.id,same:q.scene===g,lv:q.stat.lv,dead:q.dead,
   hp:Math.ceil(q.hp),mhp:q.mhp,away:q.disconnected,ttl:Math.max(0,Math.ceil(q.expires-this.time))||0,lead:party?.leader===q.id
  }))
  const message=p.mail.splice(0)
  const prep=party?.prep
  p.invites=(p.invites||[]).filter(v=>this.time-v.at<60&&this.parties.has(v.party))
  p.tradeAsks=(p.tradeAsks||[]).filter(v=>this.time-v.at<30&&this.people.has(v.from))
  p.applies=(p.applies||[]).filter(v=>this.time-v.at<60&&this.people.has(v.id)&&!this.people.get(v.id).party&&(!party||party.leader===p.id))
  const events=g.fxQueue.filter(f=>(!f.personal||f.source===p.id)&&near(f))
  return {id:p.id,t:brief(t),zone:g.z.id,scene:g.init,units:roster,me,peers,events,mail:message,
   ...this.distribution.view(p),objective:g.goal(p),path:p.route?.slice(0,12),points:g.visiblePoints(p),interact:p.duel?undefined:g.closestPoint(p)?.id,
   boss:g.bossActive?g.boss.id:null,advice:g.advice,fields:big?g.fields.filter(near):g.fields,threats:big?g.threats.filter(near):g.threats,rescues:g.rescues,
   clear:g.clear,rewards:p.rewards,training:g.run?.training,echo:g.run?.echo>0?g.run.echo:undefined,law:g.law||undefined,trial:g.z.trial?g.play.view(g,p):undefined,marks:marksView(g,p),rush:rushView(g,p),star:g.star?at(g.star):null,elapsed:Math.round(g.run?.elapsed||0),
   weak:g.lastSoak,prep:prep?{...prep,mirrors:prep.mirrors?.length,left:Math.max(0,Math.ceil(prep.until-this.time))}:null,
   party:party?{id:party.id,leader:party.leader}:null,invites:p.invites.map(v=>({party:v.party,from:v.from})),
   applies:p.applies.map(v=>({id:v.id,name:v.name,hero:v.hero,lv:v.lv})),
   surge:g.surgeView(p),guest:guestView(g,p),way:wayView(g,p),pk:this.feud.view(p),...this.duels.view(p),trade:this.tradeView(p),asks:p.tradeAsks.map(v=>({from:v.from,name:v.name,left:Math.ceil(30-(this.time-v.at))})),
   locked:g.waiting(),
   ...includeData?{data:p.data,bank:p.bank||null}:{}}
 }
}

