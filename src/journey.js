/**
 * Event scripts and objective selection. Each public region lives once in
 * a world. Each dungeon expedition owns its current floor and checkpoints.
 */
import {kitOf,DEPTHS_OPEN,FREE_LEVEL,soloRaid,dungeons,heroes,skills,code,clamp,dir,dst,step,U,S,WAKE} from './core.js'
import {OWN_LV,STYLE_LV,STYLES,handOf} from './styles.js'
import {FORK_LV,forked} from './forks.js'
import {TALENT_LV} from './talents.js'
import {annals,tale,learnPage,granny,wick,wickHome} from './annals.js'
import {taleOf,chapterNow,wickHere,told,asks} from './tales/list.js'
import {NPCS} from './npcs.js'
import {winter,wintry} from './season.js'
import {zones,regions,routes,bands,packLevels,levels,layers,closed,barred,explored} from './world.js'
import {deepPlays} from './depths.js'
import {live,at,closest,inside,unitsIn,expose,rest,setHero} from './combat.js'
import {MEND,MATE,timely} from './kits.js'
import {Encounters,affixes} from './encounters.js'
import {skillRanks,give,haulText,runsLeft,receiveItem,MAX_POTIONS,level,touch,stats,settle,grant,studyLevel,finish,record,milestone,gearName,gearIcon,gearLine,active,questLines,MAX_LEVEL,killXp,brisk,purse,reach,full,toll,tally,guide,guideStep,price,BELL_XP} from './loot.js'
import {DROPS,WILD_SET,wildPlace,ORES,itemTier,setsFor,rollRank,makeItem,finder} from './gear.js'
import {weekOf} from './trial-calendar.js'
import {givePrint} from './livery.js'
import {TUNE} from './tune.js'
import {echoHit,ECHO_MAX} from './echo.js'
import {decreeOf,decreeNow,book} from './decree.js'
import {GEM_DROPS,GEM_LV,rawGem} from './gems.js'
import {DAILY,DAILY_FROM,dayOf,rollDaily,dailyDone,dailyPay,dailyChest,bounties,bountyOf,bountyOpen,bountyPay,altPay,goalText,payText,counts,siteOf,atSite,huntSites,fieldBosses} from './quests.js'
import {moment} from './moments.js'
import {haul,votes,stars,task as courtTask,stand,silence} from './court.js'
import {frost} from './frost.js'
import {dune,burstRobe} from './dune.js'
import {vigil} from './vigil.js'
import {arriveMarks,oweMarks,huntMark,choosing,tickMarks,markBurden,markKill,lends} from './markcraft.js'
import {giveBack,KEEPERS} from './returns.js'
import {fade,cut,spill,beat} from './swarm.js'
import {readWanted,wantedOf,wantedList,chartGoal,crownText,CROWNS,SCRAPS} from './hunts.js'
import {useRest,tickGuest,guestFell,guestView,wantedDown,chartPaid} from './chase.js'
import {tickWays,leaveWays,touchWay,wayGoal,jobGoal,flee} from './wayside.js'
const GOLD='#ffcb78',SKY='#77def6',MINT='#7fe9b1'
const oneOf=(p,ids)=>ids.find(k=>!p.data.tasks.includes(k))
const completed=(p,i)=>!!(p.data.quest&(1<<i))
const flag=(p,s)=>p.data.tasks.includes(s)
const copy=p=>({...p,...at(p)})
const seconds=t=>Math.ceil(Math.max(0,t))+' 秒'
const strings={9:'根结还没有松开',10:'三面镜子尚未回应',11:'中央钟座仍在沉睡',13:'两只钟还没有校准',12:'光种还没有聚齐',14:'日坛还没有复燃',41:'门上落着锁 · 先把三户人家的门敲一遍',42:'书办还拦在厅里',45:'齿轮还没有全部转起来',46:'门上的钟面还暗着',48:'石碑还没有推到门前',49:'三座圆台还没有一起亮',50:'星图还没有走完'}
const demands={9:['knotL','knotR','root'],10:['mirror'],11:['soundW','soundE','seat'],13:['gear','tuneL','tuneR'],12:['sunW','sunE'],14:['disc','altarW','altarN','altarE'],41:['doorSmith','doorCloth','doorHome','again'],42:['ledger','clerk'],45:['leverE','leverW','winder'],46:['hymn1','hymn2','hymn3','hush'],48:['stele','porter'],49:['seatW','seatN','seatE','teller'],50:['chart1','chart2','chart3','reader']}
// Floors where the lieutenant shows up late: the flag his fall sets.
const wakes={42:'clerk',45:'winder',46:'hush',48:'porter',49:'teller',50:'reader'}
// The song of 温雪, 黎晓 and 苏音 opens the last door. Each stone knows a line,
// and answers its own singer at once.
const songs={hymn1:[8,'石头唱：“雪停了，门开着。”'],hymn2:[9,'石头唱：“天边白了，箭该走了。”'],hymn3:[10,'石头唱：“最后一句，要大家一起唱。”']}
// What people behind the doors of 失钟镇 say. It is the same evening every time.
const behind={doorSmith:'铁匠：“炉子别灭，明早还要交一口钟。”',doorCloth:'布店老板娘：“今晚潮气大，布先收了，明天再来。”',doorHome:'潮生娘：“潮生跟她爹出海了，天黑就回。”'}
// What a dungeon floor asks, said once on arrival.
const briefs={20:'清掉洞里的野兽，打倒荆牙狼王，根隙深处的路就会打开',21:'沿兽径一路清过去，打倒惊角鹿首，前往兽王巢',22:'清空回廊，打倒典狱书灵，再登上覆页阶梯',23:'清空阅览室，打倒溺页咏者，前往藏书中庭',
 24:'清空前庭，打倒锈锚监工，前往淹没的引水桥',25:'清空熔间，打倒熔钟匠，进入逆潮大殿',26:'穿过龙冢，打倒骨翼守墓者，进入龙骨裂隙',27:'清空前厅，打倒黑日祭司，登上王座阶梯',
 9:'解开西根结、破开树根、解开东根结，再穿过根门',4:'清掉守卫，到中央唤醒荆冠鹿王',10:'取回东西两翼的残页，再从三面银镜里认出真镜',6:'清掉守卫，到中央唤醒无面馆长',
 11:'敲响两端的桥钟，唤醒中央钟座，再下到钟机房',13:'启动主传动轴，校准东西两只铜钟',3:'清掉守卫，到中央唤醒守钟巨像',
 12:'收集东西两颗光种，再进入日蚀长廊',14:'先点西坛、重启石盘。北、东坛可依次点亮，四人起须分头在五秒内点亮',7:'清掉守卫，到中央唤醒蚀日古龙',
 41:'一户一户敲门：铁匠铺、布店、潮生家，问问今晚是什么日子',42:'清空大厅，翻开长桌上的点名册，再登上更楼',43:'清掉守卫，到中央叫住无名更夫',
 44:'清空前庭，打倒停摆的门将。钟摆扫过来时让开地上的长线',45:'打倒守卫，20 秒内拉下东西两根操纵杆',46:'让三块石头唱完一首歌，叫醒最后一扇门',47:'清掉守卫，到中央找第八守钟人',
 48:'把断碑推到山上的门前。站在石碑旁边它就会走，人越多越快',49:'分头站上三座圆台，让它们同时亮起来',50:'到中间看星图，记住先后，再一颗一颗点亮',51:'清掉守卫，到中央唤醒判钟人'}
// The blade 裴燃 carries is the one this smith has been one blow short of.
const smithToo='铁匠：“这把刀，总差最后一锤……咦，你手里那把，哪来的？”'
/** Which of the three far lands a map belongs to: its ore, its yield. */
export const landOf=z=>({40:'isles',52:'snow',53:'sands'})[z.under??z.base??z.id]
const placeText=z=>zones[z]?.name
// Floors from 54 up bring their whole script along (frost.js, dune.js).
const plays={...frost,...dune,...vigil,...deepPlays}
for(const [z,s] of Object.entries(plays)){
 if(s.demands)demands[z]=s.demands
 if(s.locked)strings[z]=s.locked
 if(s.brief)briefs[z]=s.brief
 if(s.wake)wakes[z]=s.wake
}
Object.assign(briefs,{56:'清掉后院的影子，到中央叫住雪夜掌柜',60:'清掉守卫，到中央找哑钟守',63:'清掉帐篷里的影子，到中央找收钟人',67:'清掉守卫，到中央找沙时守'})
export class Journey extends Encounters {
 constructor(world,z,run=null){
  super(world,z)
  this.play=plays[z.id]
  this.run=run;this.size=run?.size||1;this.high=run?.high||false
  // 共鸣: every step makes the whole run harder.
  // 本周钟令 holds in its two dungeons, and in the tower for everybody.
  const rule=run?.week?decreeOf(run.week).law:z.trial&&z.id===69?decreeNow(world.now()).law:null
  this.law=rule?.id||'';this.banner=0;if(this.law==='bitter')this.thin=.5
  if(rule&&(!run||run.origin===z.id))this.after(1.2,()=>this.announce('本周钟令「'+rule.name+'」 · '+rule.text,'','info'))
  this.echo=Math.max(0,run?.echo||0);if(this.echo){this.menace=echoHit(this.echo);if(this.echo>=9)this.thin=.7}
  this.burden=markBurden(run)
  this.drops=new Map()
  this.points=z.points.map(copy);this.ways=[];this.flags={};this.rescues=Math.ceil(this.size/2)
  this.init=world.alloc();this.choices=0;this.bossActive=false;this.advice='';this.clear=false;this.emptyAt=0
  this.sequence=0;this.contributors=new Set();this.groupNotices=[]
  this.reviveAt=0;this.looters=new Set();this.holds=[];this.spawnTime=this.t
  for(const g of z.packs)if(!g.held)this.spawnPack(g)
 }
 point(key){
  if(typeof key==='number')return this.players.find(p=>p.id===key&&p.dead)
  return this.drops.get(key)||this.points.find(q=>q.id===key)
 }
 titleFor(key){return skills[key]?.name||'暗纹'}
 groupAlive(key){return this.mobs.some(v=>live(v)&&v.group===key)}
 blocked(p,point){
  return this.mobs.some(v=>live(v)&&!v.dummy&&!v.boss&&v.group!=='adds'&&inside(v,point,40))
 }
 directions(p,x,y,action=null){
  const dest=this.grid.nearest(x,y)
  // Asked again for the place we are already walking to: keep the route. Two
  // ways round of nearly equal length would otherwise swap back and forth.
  const end=p.route?.at(-1)
  if(!end||dst(end,dest)>3)p.route=this.grid.path(p,dest)
  p.pin=0;p.buffer=null;p.lock=0;p.engaged=0;p.target=0;p.autoUse=action
  p.hold=null
  if(!p.bot)this.fx('click',dest,{c:action?GOLD:MINT,source:p.id,r:9,personal:true})
 }
 enter(p,atPosition=null,keepCD=false){
  const spawn=this.z.spawn
  const index=this.players.length
  const origin=atPosition||{x:spawn[0],y:spawn[1]}
  const which=(index&&!atPosition)?step(origin,index*2.4,12+index*2):origin
  p.scene=this;this.players.push(p)
  if(this.run?.training&&p.practiceRun!==this.run.id){
   p.practiceRun=this.run.id;p.practicePotions=MAX_POTIONS
  }
  // Keep the entry rate through level-ups, floor changes and checkpoint retries.
  if(this.run&&!this.run.training&&!p.bot&&['S1','S2','M1','M2'].includes(this.z.region)){
   const ledger=this.run.xp??=new Map(),i=dungeons.findIndex(d=>d.id===this.z.region)
   if(!ledger.has(p.id)&&(i>=2||p.data.quest&(1<<(2+i*2))))
    ledger.set(p.id,{unit:purse(level(p.data)),paid:0,packs:0,chiefs:0})
  }
  p.loan=null;p.trail=[]
  Object.assign(p,this.grid.nearest(which.x,which.y))
  rest(p,this.t,!keepCD)
  p.a=this.z.id===8?-.12:2.49
  p.extra=0;p.insulated=false;p.usedRevive=false;p.mutated=0;p.rewards=null;p.readyAgain=false
  p.entered=this.t;p.afk=false;p.remaining=0;p.lastAction=this.world.time
  if(this.z.dungeon&&this.z.index>0){
   if(this.z.id===4||this.z.id===6||this.z.region==='M2')p.extra=1
   if(this.z.region==='M1')p.insulated=true
  }
  if(this.z.id===8&&p.data.quest===0)this.note(p,'走到演武甲胄旁试一招，或按 M 前往钟鸣原野。')
  if(p.data.refund&&!p.bot){
   const [gold]=p.data.refund
   delete p.data.refund;touch(p.data)
   this.note(p,'披风换色已取消 · 退回 '+gold+' 金','','loot')
  }
  if(this.z.dungeon&&!this.z.arena&&!this.z.trial&&!p.bot)this.note(p,'第 '+(this.z.index+1)+' / '+routes[this.z.region].length+' 层  ·  '+briefs[this.z.id],'','brief')
  if(!this.z.dungeon){
   p.data.pos={zone:this.z.id,...at(p),...this.z.big?{m:1}:{}};touch(p.data)
   if(this.z.id===8&&p.data.bag.some(t=>t.page===2))this.note(p,'有装备放在待取区，按 B 查看。')
  }
  arriveMarks(this,p)
  this.restock(p);this.world.feud?.arrive(p)
  if(!p.bot)p.mail.push({kind:'arrive',zone:this.z.id,seq:this.world.alloc()})
 }
 leave(p){
  this.play?.quit?.(this,p);leaveWays(this,p)
  this.players=this.players.filter(q=>q!==p)
  this.pets=this.pets.filter(q=>q.owner!==p)
  this.pending=this.pending.filter(q=>q.owner!==p)
  p.scene=null;p.loan=null
  if(!this.players.some(q=>!q.bot))this.emptyAt=this.world.frame
 }
 rewardStep(p,i){
  if(p.bot)return
  const before=level(p.data),g=milestone(p.data,i)
  if(!g)return
  this.note(p,g.title+' · '+g.line,'g15','loot')
  this.updateLevel(p,before)
  if(i===6)this.note(p,'钟片已交付 · 20 级可挑战团队副本','g13','learn')
 }
 updateLevel(p,before=p.stat.lv){
  if(level(p.data)>before){
   setHero(p,true);this.fx('rise',p,{who:p.id,r:27,c:GOLD,flash:.6})
   for(const id of [...heroes[p.hero-1].electives,...heroes[p.hero-1].mastery?[heroes[p.hero-1].mastery.id]:[]]){
    const n=studyLevel(p.hero,id)
    if(before<n&&p.stat.lv>=n&&!p.data.learn.includes(id))this.note(p,'解锁「'+skills[handOf(id,p.style)].name+'」 · 按 K 装配',skills[handOf(id,p.style)].icon,'learn')
   }
   kitOf(heroes[p.hero-1],p.style).skills.forEach((s,i)=>{if(before<OWN_LV[i]&&p.stat.lv>=OWN_LV[i])this.note(p,'学会「'+s.name+'」',s.icon,'learn')})
   if(before<STYLE_LV&&p.stat.lv>=STYLE_LV&&STYLES[p.hero])this.note(p,'学会第二条流派「'+STYLES[p.hero][1].name+'」 · 在招式书里切换','g15','learn')
   const was=skillRanks(before),up=kitOf(heroes[p.hero-1],p.style).skills.filter((s,i)=>p.stat.pts[i]>was[i]&&p.stat.lv>=OWN_LV[i]).map(s=>'「'+s.name+'」')
   this.note(p,'升至 '+p.stat.lv+' 级'+(up.length?' · 变强的招式：'+up.join(''):''),null,'level')
   FORK_LV.forEach((n,i)=>{if(forked(p.hero)&&before<n&&p.stat.lv>=n)this.note(p,i<4?'「'+heroes[p.hero-1].skills[i].name+'」可选变体 · 按 K 打开':'可选终结 · 按 K 打开','g15','learn')})
   TALENT_LV.forEach(n=>{if(before<n&&p.stat.lv>=n)this.note(p,'有新天赋可选 · 按 K 打开','g15','learn')})
   const top=CROWNS.findLast(([n])=>before<n&&p.stat.lv>=n)
   if(top&&!p.bot&&!p.data.trial){this.world.herald?.(crownText(p.data.name||p.name,top[0]),p);this.note(p,'名字旁边多了一枚印记','g15','learn')}
  }
 }
 /** Pays out finished first steps, one at a time. */
 checkGuide(q){
  const p=q.data
  if(q.bot||p.trial)return
  if(!p.tasks.includes('g1')&&level(p)>=6){for(const s of guide)finish(p,s.id);return}
  const s=guideStep(p)
  if(!s||!s.done(p))return
  const before=level(p)
  finish(p,s.id);give(p,s)
  const i=guide.indexOf(s)+1
  this.note(q,'新手指引 '+i+' / '+guide.length+' · '+s.title+(s.xp?' · '+s.xp+' 经验':'')+(haulText(s)?' · '+haulText(s):''),'g15','loot')
  this.updateLevel(q,before)
  if(i===guide.length)this.note(q,'新手指引完成 · 跟着左上角的目标走，故事会一章一章打开','g13','learn')
 }
 /** Every half second or so: a new day's commissions, and deeds done outside
  * the hunt (a match, a dungeon, the forge) that wait here to be counted. */
 checkQuests(q){
  const p=q.data
  if(q.bot||p.trial||q.duel)return
  const ups=p.counts.ups||0
  if(q.upsSeen!==undefined&&ups>q.upsSeen)(q.deeds??=[]).push({k:'forge'})
  q.upsSeen=ups
  if(level(p)>=DAILY_FROM&&!guideStep(p)){
   const day=dayOf(this.world.now())
   if(p.daily?.day!==day){
    p.daily=rollDaily(day,p.name,reach(p));touch(p)
    this.note(q,'今日委托已更新 · 打开菜单 → 委托','g13','learn')
   }
  }
  if(readWanted(p,this.world.now())){touch(p);this.note(q,'新的通缉贴出来了 · 打开菜单 → 委托 → 今日活动','g15','learn')}
  if(p.scrap>=SCRAPS&&!p.chart&&!q.scrapTold){q.scrapTold=true;this.note(q,'残图够四张了 · 去今日活动里拼起来','g63','learn')}
  if(p.scrap<SCRAPS)q.scrapTold=false
  const b=bountyOpen(p)
  if(b&&q.bountySeen!==b.id){
   q.bountySeen=b.id
   if(!p.bounty)this.note(q,'新的悬赏 · '+b.title+' · 打开菜单 → 委托','g13','learn')
  }
  for(const d of q.deeds?.splice(0)||[])this.deed(q,d)
 }
 /** One deed counts toward the open bounty and every commission it fits. */
 deed(q,d){
  const p=q.data
  if(q.bot||p.trial)return
  if(d.job==='dig'){if(p.chart===d.ref)chartPaid(this,q);return}
  const b=bountyOpen(p)
  if(b&&counts(b.goal,d)){
   p.bounty=Math.min(b.goal.n,p.bounty+1);touch(p)
   if(p.bounty>=b.goal.n){
    p.bounty=0;finish(p,b.id)
    if(q.focus==='b')q.focus=''
    this.pay(q,'悬赏完成 · '+b.title,d.alt===undefined?bountyPay(b):altPay(bountyPay(b),d.alt),b.lv)
   }
  }
  const day=p.daily
  if(!day)return
  for(const [i,g] of day.list.entries())if(g.got<g.n&&counts(g,d)){
   g.got++;touch(p)
   if(g.got<g.n)continue
   if(q.focus==='d'+i)q.focus=''
   this.pay(q,'委托完成 '+dailyDone(day)+' / '+DAILY+' · '+goalText(g)[0],dailyPay(day.lv),day.lv)
  }
  if(!day.all&&dailyDone(day)>=DAILY){
   day.all=true;this.pay(q,'今日委托全部完成',dailyChest(day.lv,this.world.gems),day.lv)
  }
 }
 pay(q,title,r,lv){
  const p=q.data,before=level(p)
  give(p,r)
  for(let i=0;i<(r.gem||0);i++)p.gems[rawGem(this.rng)-1]++
  let icon='g15',line=payText(r).join(' · ')
  if(r.rank){
   const t=receiveItem(p,makeItem(r.rank,r.slot??Math.floor(this.rng()*7),Math.min(MAX_LEVEL,Math.max(lv,before)),this.rng,-1,q.hero))
   icon=gearIcon(t);line=payText({...r,rank:0}).join(' · ')+' · '+gearName(t)
  }
  record(p,title,line,icon)
  this.fx('rise',q,{who:q.id,r:22,c:GOLD,flash:.3})
  this.note(q,title,'g15','loot');this.note(q,line,icon,'loot')
  this.updateLevel(q,before)
 }
 /** The commission or bounty the player follows, as an objective. */
 quest(p,key){
  const z=this.z.id,d=p.data,go=(title,hint,obj=null,zone=z,step='')=>({title,hint,zone,step,src:key,...obj?{x:obj.x,y:obj.y,...obj.id!==undefined?{id:obj.id}:{}}:{}})
  if(key==='way'){const w=wayGoal(this,p);return w?go(w.title,w.hint,w,z,'路上的事'):null}
  if(key==='surge'){
   const s=this.surge
   return s?go('支援兽潮 · '+s.name,s.wave?'第 '+s.wave+' / 3 波  ·  打倒全部怪物':'兽潮还有 '+seconds(s.next-this.t)+'到达',closest(this.mobs.filter(v=>live(v)&&v.group==='surge'),p,300)||{x:s.x,y:s.y},z,'世界事件'):null
  }
  if(key==='guest'){const w=guestView(this,p);return w?go('追金色来客','打倒它，人人都有宝石  ·  还有 '+seconds(w.left),w,z,'世界事件'):null}
  if(key==='w'){
   const w=wantedOf(d,this.world.now()),list=wantedList(w[0],w[1]).filter((_,i)=>!(w[2]>>i&1)),b=list.find(b=>b.zone===z)||list.find(b=>(b.under||b.zone)===(this.z.under||z))||list[0]
   if(!b)return null
   if(!b.under)return {...this.quest(p,'f:'+b.id),src:key,step:'本周通缉  ·  '+b.lv+' 级'}
   return this.lair(p,b,go)
  }
  let goal,got,step
  if(key==='fly')return z===8?go('飞行挑战','和试飞员凌空对话',this.point('pilot'),8,'今日活动'):go('飞行挑战','按 M 打开地图，前往云冠港  ·  和试飞员凌空对话',null,8,'今日活动')
  if(key.startsWith('f:')){
   const b=fieldBosses.find(b=>b.id===key.slice(2))
   if(!b||closed.has(zones[b.zone].region)&&!this.world.preview)return null
   goal={k:'boss',ref:b.id,n:1};got=0;step='野外首领  ·  '+b.lv+' 级'
  }else if(key==='c'){
   goal=chartGoal(d);if(!goal)return null
   got=0;step='寻宝图'
  }else if(key==='b'){
   const b=bountyOpen(d)
   if(!b)return null
   goal=b.goal;got=d.bounty;step='悬赏「'+b.title+'」'
  }else{
   const g=d.daily?.list[+key.slice(1)]
   if(key[0]!=='d'||!g||g.got>=g.n)return null
   goal=g;got=g.got;step='每日委托 '+dailyDone(d.daily)+' / '+DAILY
  }
  const [name,hint]=goalText(goal),title=name+(goal.n>1?'  '+got+' / '+goal.n:''),lv=level(d)
  const travel=(zone,text=hint)=>{
   const gate=gateTo(z,zone),a=gate&&this.point(gate)
   return go(title,(gate?'走到金色标记的路口，按 F 通过':'按 M 打开地图，前往'+placeText(zone))+'  ·  '+text,a,zone,step)
  }
  if(goal.k==='site'||goal.k==='boss'){
   const there=(goal.k==='site'?siteOf(goal.ref):fieldBosses.find(b=>b.id===goal.ref)).zone
   if(z!==there)return travel(there)
   if(goal.k==='site')return go(title,hint,closest(this.mobs.filter(v=>live(v)&&!v.chief&&v.group!=='surge'&&atSite(goal.ref,v.home)),p,Infinity)||siteOf(goal.ref),z,step)
   const den=this.z.packs.find(g=>g.id===goal.ref),foe=this.mobs.find(v=>live(v)&&v.chief&&v.group===goal.ref)
   return go(title,foe?hint:'它刚被打倒，过一会儿会再出现',foe||{x:den.x,y:den.y},z,step)
  }
  if(goal.k==='job'){
   const s=siteOf(goal.ref);if(z!==s.zone)return travel(s.zone)
   const now=jobGoal(this,p,goal)
   return now?go(goal.n>1?title:now.title,now.hint,now,z,step):go(title,hint,this.grid.nearest(s.x,s.y),z,step)
  }
  if(goal.k==='elite'){
   const best=huntingGround(reach(p.data),z)
   if(!bands[z])return travel(best)
   const near=this.mobs.filter(v=>live(v)&&v.elite&&!v.chief&&v.lv<=lv+2&&v.lv>=lv-6).sort((a,b)=>dst(a,p)-dst(b,p))[0]
   return go(title,near?near.name+(near.affix?'  ·  '+affixes[near.affix].hint:'  ·  体型更大，名字是金色'):'附近没有精英，边刷怪边等它出现',near||this.huntSpot(p),z,step)
  }
  if(goal.k==='dungeon')return {...travel(lv>=levels.S2?22:20),title,open:'party'}
  if(goal.k==='duel')return {...go(title,hint,null,z,step),open:'arena'}
  if(z!==8)return travel(8)
  return go(title,hint,this.point('smith'),z,step)
 }
 /** The way to a lord at the bottom of a cave: its mouth, then down. */
 lair(p,b,go){
  const z=this.z.id,step='本周通缉  ·  '+b.lv+' 级',title='打倒'+b.name
  if(z===b.zone){const foe=this.mobs.find(v=>live(v)&&v.group===b.id&&v.chief),den=this.z.packs.find(g=>g.id===b.id);return go(title,foe?'它就在这一层':'它刚被打倒，过一会儿会再出现',foe||den,z,step)}
  const first=[74,71,76,78,80,83,86].findLast(n=>n<=b.zone&&zones[n]?.under===b.under&&zones[b.zone].name.split(' · ')[0]===zones[n].name.split(' · ')[0])
  const to=z===b.under?first:this.z.under===b.under&&z>=first&&z<b.zone?z+1:null,gate=to&&this.points.find(q=>q.kind==='gate'&&q.value===to)
  if(gate)return go(title,'走到金色标记的路口，按 F 往下走',gate,z,step)
  const up=this.z.under&&this.points.find(q=>q.id==='up')
  return up?go(title,'先回到地面上',up,z,step):{...go(title,'按 M 打开地图，前往'+placeText(b.under)+'  ·  从'+zones[b.zone].name.split(' · ')[0]+'一路下到底',null,b.under,step)}
 }
 /** What to suggest while the story waits for a level: the bounty first, then
  * today's hunts. Field bosses only once the hero can face one alone. */
 suggest(p){
  const d=p.data,b=bountyOpen(d),lv=reach(d)
  if(b&&(b.goal.k!=='boss'||p.party||lv>b.lv))return this.quest(p,'b')
  const i=d.daily?d.daily.list.findIndex(g=>g.got<g.n&&['site','elite','job'].includes(g.k)):-1
  return i<0?null:this.quest(p,'d'+i)
 }
 /** Beast tides: every quarter hour or so foes gather at a named place whose
  * level suits a hero on the map. Three waves, a champion leading the last;
  * everyone who fought is paid. */
 tickSurge(){
  tickGuest(this)
  if(![1,40,52,53].includes(this.z.id))return
  const t=this.t,crowd=this.players.filter(p=>!p.bot&&!p.disconnected)
  let s=this.surge
  if(!s){
   if(!crowd.length||this.guest)return
   this.surgeAt??=t+TUNE.surgeFirst
   if(t<this.surgeAt||!huntSites.some(v=>v.zone===this.z.id))return
   const fit=crowd.filter(p=>p.stat.lv>=5&&!guideStep(p.data))
   if(!fit.length){this.surgeAt=t+60;return}
   const lv=fit[Math.floor(this.rng()*fit.length)].stat.lv
   const spots=huntSites.filter(v=>v.zone===this.z.id&&v.lv>=4&&v.id!==this.lastSurge).sort((a,b)=>Math.abs(a.lv-lv)-Math.abs(b.lv-lv)).slice(0,3)
   const at=spots[Math.floor(this.rng()*spots.length)],o=siteOf(at.id),c=this.grid.nearest(o.x,o.y)
   this.lastSurge=at.id
   s=this.surge={id:at.id,name:at.name,lv:Math.max(4,Math.min(MAX_LEVEL,at.lv)),x:c.x,y:c.y,wave:0,next:t+TUNE.surgeWarn,until:0,people:new Set()}
   for(const p of crowd)this.note(p,'兽潮 · '+s.lv+' 级怪物正涌向'+s.name,'g16','title')
   return
  }
  if(!s.wave){if(t>=s.next){s.until=t+TUNE.surgeLast;this.surgeWave()}return}
  const left=this.mobs.filter(v=>v.group==='surge'&&live(v))
  if(t>=s.until){
   for(const v of left){this.fx('smoke',v,{c:'#e0a060',r:20});this.cancel(v);v.gone=true}
   this.announce(s.name+'的兽潮散去了 · 没能拦住','','info');this.endSurge();return
  }
  if(left.length)return
  if(s.wave<3){if(!s.rest)s.rest=t+3;else if(t>=s.rest){s.rest=0;this.surgeWave()}return}
  for(const p of crowd)if(s.people.has(p.id)&&!p.data.trial){
   const lv=Math.min(s.lv+2,p.stat.lv)
   this.pay(p,'击退兽潮 · '+s.name,{xp:Math.round(killXp(lv)*3)*10,gold:40+8*lv,bless:this.rng()<.3?1:0,stone:1,rank:this.rng()<.25?3:2},s.lv)
  }
  this.announce(s.name+'守住了 · 参战 '+s.people.size+' 人','','info');this.endSurge()
 }
 /** 路上的事 (wayside.js). */
 tickRoads(dt){tickWays(this,dt)}
 endSurge(){this.surge=null;this.surgeAt=this.t+TUNE.surgeEvery;for(const p of this.players)if(p.focus==='surge')p.focus=''}
 surgeWave(){
  const s=this.surge,n=++s.wave,lv=s.lv
  const near=Math.max(1,this.players.filter(p=>!p.bot&&live(p)&&dst(p,s)<330).length)
  const pool=lv<8?['hound','moss','bee']:lv<13?['hound','soldier','bee']:lv<17?['soldier','mirror','scribe']:lv<21?['acolyte','drake','mirror']:lv<26?['shard','miner','shell']:lv<31?['echoes','drowned','shard']:lv<36?['frostwolf','frozen','hanger']:['fennec','sander','buyer']
  const many=Math.min(12,3+Math.ceil(near*1.5))
  for(let i=0;i<many;i++){
   const e=this.spawn(pool[i%pool.length],step(s,i*6.28/many+n,52+18*(i%2)),'surge',.8)
   e.home=this.grid.nearest(s.x,s.y);e.aggro=closest(this.players,e,240)?.id||0
   this.fx('smoke',e,{c:'#e0a060',r:22})
  }
  if(n===3){
   const e=this.crown(this.spawn(pool[0],s,'surge'),['rage','ward','swift','leech'][Math.floor(this.rng()*4)],1.5+.7*(near-1))
   e.name='兽潮头领 · '+e.name.split('·')[0];e.scale*=1.25;e.radius=14;e.mtough=e.tough=60;e.aggro=closest(this.players,e,240)?.id||0
   this.fx('nova',e,{c:GOLD,r:50,flash:.3,shake:.6})
  }
  for(const p of this.players)if(!p.bot&&dst(p,s)<420)this.note(p,n===3?'最后一波 · 兽潮头领现身':'兽潮第 '+n+' / 3 波','','title')
 }
 surgeView(p){
  const s=this.surge
  return s&&!p.duel?{name:s.name,x:s.x,y:s.y,lv:s.lv,wave:s.wave,left:Math.max(0,Math.ceil((s.wave?s.until:s.next)-this.t))}:undefined
 }
 progress(p){
  if(p.bot)return
  if(!oneOf(p,['bell1','bell2','bell3','iron','wind']))this.rewardStep(p,1)
  if(!oneOf(p,['light1','light2','light3','wing']))this.rewardStep(p,3)
  if(!oneOf(p,['rift1','rift2'])&&completed(p,3))this.rewardStep(p,5)
 }
 openRoot(){
  if(this.flags.root)return
  this.flags.root=true
  const r=this.point('root')
  r.used=true;this.fx('burst',r,{c:GOLD,r:36,shake:.41})
  for(const p of this.players){p.extra=1;this.note(p,'得到琥珀树脂 · 按 2 抵挡重击','sap','loot')}
 }
 kill(e,attacker){
  if(e.dead)return
  if(e.shard){fade(this,e,attacker);if(attacker?.marks)markKill(this,attacker,e);return}
  // One that falls before it could turn round still lets its shadows out.
  if(e.nest)spill(this,e,attacker)
  this.cancel(e);e.dead=true;e.hp=0;e.deadAt=this.t;e.speed=0
  // The killing blow throws ordinary foes back before they fall.
  if(attacker&&!e.boss){const a=dir(attacker,e),k=e.elite?5:12;this.grid.move(e,Math.sin(a)*k,Math.cos(a)*k*S)}
  this.fx('death',e,{who:e.id,...(attacker?.player?{source:attacker.id,a:dir(attacker,e)}:{}),big:!!(e.boss||e.elite),c:e.boss?GOLD:e.elite?SKY:'#c68050',r:e.boss?82:e.elite?30:16,shake:e.boss?1.9:.18,flash:e.boss?.78:.10})
  if(attacker?.stat)this.spoils(attacker,e)
  if(attacker?.player){cut(this,attacker);this.lend(attacker)}
  if(e===this.boss){beat(this,e,'fell');this.victory();return}
  if(e.jar){this.unjar(e);this.announce(this.jarWords().free);return}
  if(e.kind==='standin')burstRobe(this,e)
  const z=this.z
  this.play?.fallen?.(this,e,attacker)
  if(e.affix)this.lastWord(e)
  else if(this.echo>=3&&!e.elite&&!e.chief)this.ember(e)
  if(this.law)this.lawFell(e,attacker)
  if(e.kind==='thorn')this.openRoot()
  if(e.kind==='librarian')for(const q of this.players)if(!q.extra){q.extra=1;this.note(q,'显影墨水 · 按 2 辨认真镜','ink','loot')}
  if(e.kind==='acolyte'&&z.id===7){
   const q=closest(this.players,e,Infinity,v=>v.extra<this.seedCap())
   if(q){q.extra++;this.note(q,'拾取了一枚光种','seed','loot')}
  }
  if(e.chief&&this.trial)this.fx('nova',e,{c:GOLD,r:58,flash:.4,shake:1.1})
  else if(e.chief)this.chiefDown(e)
  if(e.chief)this.calm=true
  const pack=z.dungeon&&z.packs.find(g=>g.id===e.group)
  if(pack&&this.run?.xp&&(e.chief||!pack.chief&&!this.groupAlive(e.group)))this.packXp(e)
  if(pack&&!this.groupAlive(e.group)){
   // In a dungeon an ordinary pack calls one wave of reinforcements, which
   // runs straight at the heroes. A lieutenant's pack never does, and once
   // the floor's lieutenant is down no more help comes. Boss floors get none.
   this.waved??=new Set()
   if(TUNE.waves&&!z.center&&!pack.chief&&!this.calm&&!this.waved.has(e.group)&&!this.bossActive){
    this.waved.add(e.group);this.pendingWaves=(this.pendingWaves||0)+1
    this.announce('增援赶到 · '+pack.enemies.length+' 只','','info')
    this.after(TUNE.waveDelay,()=>{
     this.pendingWaves--
     if(this.clear||this.calm||this.bossActive)return
     const from=this.mobs.length
     this.spawnPack({...pack,id:pack.id+'+'})
     for(const v of this.mobs.slice(from)){v.aggro=closest(this.players,v)?.id;this.fx('smoke',v,{c:'#e0a060',r:24})}
    })
   }
  }
  if(this.trial)return
  if(wakes[z.id]&&e.chief)this.completion(wakes[z.id])
  if(z.dungeon){
   // Gear and stones are rolled per kill, separately from pack experience.
   // Only those who lent a hand (combat.js lend) within twenty seconds:
   // standing by is not enough, mending a friend is.
   const now=this.world.time,helped=this.players.filter(q=>!q.bot&&now-q.hand<20&&(dst(q,e)<157||this.t-e.tags.get(q.id)<20)),nearby=helped.filter(live)
   if(this.run&&!e.shard&&!e.prop){const w=this.run.work??={};this.run.fell=(this.run.fell||0)+1;for(const q of helped)w[q.id]=(w[q.id]||0)+1}
   if(!e.chief&&!this.run?.training)for(const q of nearby)this.loot(q,e,nearby)
   return
  }
  const possible=this.players.filter(q=>live(q)&&(q===attacker||dst(q,e)<157||this.t-e.tags.get(q.id)<20))
  // Passive bystanders still get the existing shared XP, never a gear roll.
  const fighters=possible.filter(q=>q===attacker||this.t-e.tags.get(q.id)<20)
  const crew=possible.filter(q=>!q.guide&&(fighters.includes(q)||q.party&&fighters.some(v=>v.party===q.party)))
  // Hunting together pays more: +10% per party member who helped, up to +40%.
  for(const q of possible){
   if(q.bot)continue
   const party=1+.1*Math.min(4,possible.filter(v=>v!==q&&!v.bot&&q.party&&v.party===q.party).length)
   const p=q.data,before=level(p)
   if(z.id===1&&e.group==='first'&&!this.groupAlive('first'))this.rewardStep(q,0)
   if(z.id===1&&e.group!=='first'&&!completed(q,0))this.rewardStep(q,0)
   this.bounty(q,e,party)
   if(crew.includes(q)){
    this.loot(q,e,crew,z.under?z.floor||1:(z.depth||1)-1)
    if(e.group==='surge')this.surge?.people.add(q.id)
    else if(z.sites&&(z.depth||1)===1)this.deed(q,{k:'site',x:e.home.x,y:e.home.y,zone:z.id})
    if(e.elite&&(e.lv||1)>=level(p)-6)this.deed(q,{k:'elite'})
   if(e.affix||e.sig)huntMark(this,q)
    if(e.sig)this.deed(q,{k:'boss',ref:e.group})
   if(q.focus==='f:'+e.group)q.focus=''
   }
   if(typeof e.kind==='string'&&['iron','wind','wing','ray'].includes(e.kind)){
    finish(p,e.kind)
   }
   this.progress(q)
  }
  if(z.packs.some(g=>g.id===e.group)&&!this.groupAlive(e.group)){
   const group=z.packs.find(g=>g.id===e.group)
   // Hunting grounds refill quickly; the main loop is clearing packs.
   // A field boss takes longer to return.
   const boss=group.chief?.skill&&!z.dungeon
   let delay=boss?group.chief.rest||TUNE.fieldBoss:e.elite?36:z.id===1?18:24
   if(boss)this.announce('击败了 '+group.chief.name+(group.held?'':' · '+(delay<200?delay+' 秒':Math.round(delay/60)+' 分钟')+'后会再次出现'),'','info')
   const refill=()=>{
    if(this.players.some(p=>live(p)&&dst(p,group)<(boss?120:62))){this.after(7,refill);return}
    if(!this.groupAlive(group.id))this.spawnPack(group)
   }
   if(!group.held)this.after(delay,refill)
  }
 }
 // Of 25 ordinary kills, up to 6 come from packs, 4 from lieutenants.
 // The boss pays the balance. Only original pack ids ever reach this hook.
 packXp(e){
  const run=this.run,key=this.z.id+'/'+e.group,seen=run.xpGroups??=new Set()
  if(run.paid||seen.has(key))return
  seen.add(key)
  for(const q of this.players){
   const track=run.xp.get(q.id)
   if(!track||!live(q)||dst(q,e)>=157&&!(this.t-e.tags.get(q.id)<20))continue
   const p=q.data,before=level(p),start=p.xp
   if(full(p))continue
   if(e.chief?track.chiefs>=2:track.packs>=12)continue
   if(e.chief)track.chiefs++
   else track.packs++
   grant(p,track.unit*(e.chief?2:.5))
   const xp=p.xp-start
   track.paid+=xp
   this.fx('number',e,{text:'+'+xp+' 经验',style:'xp',c:'#ffe1a0',source:q.id,personal:true})
   this.updateLevel(q,before)
  }
 }
 /** A lieutenant or a field boss falls: a flash, coin, and a piece of gear for
  * everyone who had a hand in it. The lord of a cave leaves far more. */
 chiefDown(e){
  if(e.group==='guest')return guestFell(this,e)
  this.fx('nova',e,{c:GOLD,r:58,flash:.4,shake:1.1})
  const king=/^king/.test(e.group),rich=e.group==='king87'?5:king?2.5:1,t=DROPS.chief,now=this.world.time
  for(const q of this.players){
   if(q.bot||this.run?.training)continue
   if(!(this.t-e.tags.get(q.id)<20)&&!(now-q.hand<20&&dst(q,e)<157))continue
   const p=q.data,lv=Math.min(MAX_LEVEL,e.lv||level(p))
   if(!this.z.region||!this.z.dungeon)wantedDown(this,q,e.group)
   grant(p,0,Math.round((20+4*lv)*rich))
   // The third dungeon of the week pays coin along the way, nothing more.
   if(this.spent(q))continue
   this.harvest(q,e,t,rich)
   this.gem(q,e,'chief')
   if(!this.z.dungeon)this.wildSet(q,e,'chief',rich*2)
   const drop=this.gearDrop(q,e,[q],Math.max(king?3:0,rollRank(t,this.rng)),lv)
   this.fx('burst',e,{c:GOLD,r:19})
   this.note(q,'击败 '+e.name+' · '+gearLine(drop)+' · '+Math.round((20+4*lv)*rich)+' 金',gearIcon(drop),'loot')
  }
 }
 /** Full pay of the week used up: this dungeon run drops nothing for q. */
 spent(q){return !!this.z.dungeon&&!!this.z.region&&this.run&&!this.run.training&&runsLeft(q.data,weekOf(this.world.now()))<1}
 /** 祝福, 灵魂, 洗炼石, ore and scraps from one foe. Foes far below the hero
  * give none; past a day's fill the chance of the two dear ones is halved.
  * Inside a dungeon only 洗炼石 is found on the way: the rest waits at the end. */
 harvest(q,e,table,rich=1){
  const p=q.data,lv=level(p),foe=e.lv||lv,put=(k,chance)=>{
   const n=Math.floor(chance)+(this.rng()<chance%1?1:0)
   if(n)this.world.distribution.material(this,e,q,k,n)
   return n
  }
  if(p.trial||lv-foe>TUNE.gapLoot)return
  put('stone',table.stone*rich)
  if(this.z.dungeon)return
  const day=dayOf(this.world.now()),land=landOf(this.z)
  if(p.haul?.[0]!==day)p.haul=[day,0,0]
  p.haul[1]+=put('bless',table.bless*rich*(foe<20?.5:1)*(land==='isles'?1.5:1)*(p.haul[1]>=TUNE.dayBless?.5:1))
  if(foe>=20)p.haul[2]+=put('soul',table.soul*rich*(land==='snow'?1.5:1)*(p.haul[2]>=TUNE.daySoul?.5:1))
  if(!land)return
  put(ORES[land],table.ore*rich)
  if(table.scrap)put('scrap',table.scrap*rich*(land==='sands'?1.5:1))
 }
 /** A set piece out in the open: very rare, and free to sell. */
 wildSet(q,e,from,rich=1){
  if((e.lv||1)<20||this.rng()>=WILD_SET[from]*rich)return
  const lv=Math.min(MAX_LEVEL,e.lv),who=finder(q.hero,this.rng),sets=setsFor(who,itemTier(lv),wildPlace(lv))
  const set=sets[Math.floor(this.rng()*sets.length)],slots=[0,2,3,4]
  const item=makeItem(4,slots[Math.floor(this.rng()*4)],lv,this.rng,set,who)
  this.world.distribution.place(this,e,item,q,[q]);this.note(q,'套装现身 · '+gearLine(item),gearIcon(item),'title')
 }
 /** Experience, coin and the odd piece of gear for one kill. */
 bounty(q,e,party=1){
  const p=q.data,before=level(p),lv=e.lv||before,gap=before-lv
  // Deeper layers of a hunting ground pay more and drop more.
  const deep=(this.z.depth||1)-1,rich=1+.15*deep
  // Foes far above you pay as if only two levels up, so out-levelled hunting
  // is slower, not richer; field foes are tougher and pay for it.
  const scale=gap>=3?Math.max(.2,1-.25*(gap-2)):gap<0?1+Math.min(.16,-.08*gap):1
  const pay=Math.min(lv,before+2),field=this.z.dungeon?1:TUNE.fieldHp
  if(!full(p)){
   const xp=Math.round(killXp(pay)*brisk(before)*(e.elite?5:1)*scale*party*rich*field)
   const rested=!this.z.dungeon&&!q.bot&&useRest(q,this)
   grant(p,rested?xp*2:xp);this.fx('number',e,{text:'+'+(rested?xp*2:xp)+(rested?' 双倍经验':' 经验'),style:'xp',c:'#ffe1a0',source:q.id,personal:true})
   this.updateLevel(q,before)
  }
  grant(p,0,Math.round((1+.3*pay)*(e.elite?5:1)*(e.affix==='hoard'?4:1)*rich*field))
  tally(p,'kills')
 }
 /** A crate at low water, a locked room: what it holds for this one hero. */
 windfall(q,at,kind){
  const p=q.data,before=level(p),lv=Math.max(bands[this.z.id]?.[0]||1,Math.min(before,(bands[this.z.id]?.[1]||before)+1)),big=kind==='vault'
  const xp=full(p)?0:Math.round(killXp(Math.min(lv,before+2))*brisk(before)*(big?30:7)),gold=Math.round((1+.3*lv)*(big?40:9))
  grant(p,xp,gold);if(xp)this.updateLevel(q,before)
  if(this.rng()<(big?1:.22))this.gearDrop(q,at,[q],rollRank(DROPS[big?'chief':'elite'],this.rng),lv)
  this.harvest(q,{x:at.x,y:at.y,lv},DROPS.chief,big?2.5:.6)
  this.fx('burst',at,{c:GOLD,r:big?24:15});this.fx('chest',at,{source:q.id})
  this.note(q,(big?'密室里的箱子':'木箱')+(xp?' · '+xp+' 经验':'')+' · '+gold+' 金','g13','loot')
 }
 /** Rough gems, once they are open and the hero can set them. */
 gem(q,e,from){
  const [chance,count]=GEM_DROPS[from]
  if(!this.world.gems||level(q.data)<GEM_LV||this.rng()>=chance)return
  const gem=rawGem(this.rng);this.world.distribution.place(this,e,{material:'gem',gem,count,rank:2},q,[q])
  return {gem,count}
 }
 gearDrop(q,e,crew,rank,lv){
  const item=makeItem(rank,Math.floor(this.rng()*7),Math.min(MAX_LEVEL,lv),this.rng,-1,finder(q.hero,this.rng))
  this.world.distribution.place(this,e,item,q,crew)
  return item
 }
 /** The odd material or piece of gear from one kill. */
 loot(q,e,crew,deep=0){
  if(this.spent(q))return
  const p=q.data,lv=e.lv||level(p)
  const table=e.elite?DROPS.elite:DROPS.mob,more=(e.affix==='hoard'?3:e.affix?1.6:1)*(e.gift||1)*(1+.3*deep)
  this.harvest(q,e,table,more)
  if(e.elite){this.gem(q,e,'elite');if(!this.z.dungeon)this.wildSet(q,e,'elite',more)}
  // Sand keeps orange things: half as many again, never more pieces.
  if(this.rng()>=table.chance*more)return
  let rank=rollRank(table,this.rng)
  if(rank===3&&landOf(this.z)==='sands'&&this.rng()<table.ranks[4]/table.ranks[3]*.5)rank=4
  this.gearDrop(q,e,crew,rank,lv)
 }
 victory(){
  const publicBoss=this.z.id===5
  this.bossActive=false
  this.clear=!publicBoss
  this.pending=[];this.threats=[];this.fields=[];this.advice=''
  const boss=this.boss
  for(let m of this.mobs)if(m.group==='adds'){if(m.jar)this.unjar(m);m.dead=true;m.gone=true}
  if(publicBoss){
   this.flags.whale=this.t+70
   const now=this.world.now()
   const crew=this.players.filter(q=>!q.bot&&(dst(q,boss)<=235||boss.tags.has(q.id))&&(!q.data.lastWhale||now-q.data.lastWhale>=900000))
   for(const q of this.players){
    if(q.bot||dst(q,boss)>235&&!boss.tags.has(q.id))continue
    const d=q.data
    if(d.lastWhale&&now-d.lastWhale<900000){
     this.note(q,'巨鲸已平静 · 奖励尚在冷却');continue
    }
    const drop=this.gearDrop(q,boss,crew,rollRank(DROPS.chief,this.rng),level(d))
    d.lastWhale=now;finish(d,'whale');give(d,{gold:120,bless:1})
    record(d,'鲸落湾','120 金 · 祝福之石 ×1 · 掉落 '+gearName(drop),gearIcon(drop))
    this.note(q,'负钟巨鲸 · 120 金 · 祝福之石 ×1 · 掉落 '+gearName(drop),gearIcon(drop),'loot')
   }
   this.boss=null
   return
  }
  const run=this.run
  if(run.paid)return
  run.paid=true
  if(this.z.id===43)this.after(2.6,()=>this.announce('更夫：“……替我去看看，天亮是什么样子。”','','learn'))
  if(this.z.id===47)this.farewell()
  if(this.z.id===51)silence(this)
  this.play?.end?.(this)
  const idx=dungeons.findIndex(d=>d.id===this.z.region)
  const seconds=Math.round(run.elapsed)
  const crew=this.players.filter(q=>!q.bot&&(run.training||this.earned(q)))
  const bonusGroups=new Set()
  this.mobs.forEach(e=>{if(!e.boss)e.gone=true})
  for(const p of this.players){
   if(p.bot)continue
   let result={idx,training:true,seconds}
   const idle=!run.training&&!crew.includes(p)
   if(idle){result.idle=true;this.note(p,'这一趟没有出手，没有掉落和通关奖励','g13')}
   else if(!run.training){
    const before=level(p.data)
    result=settle(p.data,idx,{rng:this.rng,seconds,echo:this.echo,solo:run.solo,progress:run.xp?.get(p.id),ai:run.ai,decree:!!run.week,week:weekOf(this.world.now())})
    if(run.week){
     const pay=book(p.data,run.week,this.z.region,seconds,run.size===1,level(p.data))
     result.week={...pay,name:decreeOf(run.week).law.name}
     if(pay){
      // A look for the wardrobe, and one more for walking both. Never strength.
      grant(p.data,0,pay.gold)
      const looks=[givePrint(p.data,this.rng),pay.chest&&givePrint(p.data,this.rng)].filter(Boolean)
      this.note(p,'本周钟令 · '+pay.gold+' 金'+looks.map(n=>' · 新外观 '+n).join(''),'g15','loot')
      result.week.looks=looks
      touch(p.data)
     }
    }
    if(soloRaid(this.z.region)||run.ai)result.entrants=run.size
    if(result.step)this.note(p,'共鸣 '+this.echo+' 首次通过'+(this.echo<ECHO_MAX?' · 可以挑战共鸣 '+(this.echo+1):''),'g16','title')
    if(result.prize)this.world.distribution.place(this,boss,result.prize,p,crew)
    // Two lower-quality pieces per party add to the burst without multiplying rare rewards.
    const key=p.party||p.id
    if(result.prize&&!bonusGroups.has(key)){
     bonusGroups.add(key)
     for(const rank of [1,2])this.gearDrop(p,boss,crew,rank,result.prize.lv)
    }
    const leaf={S3:6,M6:7}[this.z.region];if(leaf&&learnPage(p.data,annals[leaf]))this.note(p,'《八钟志》补上了一页 · 在手册里看','g16')
    for(const key of ['stone','bless','soul'])if(result[key])this.world.distribution.material(this,boss,p,key,result[key])
    if(!result.spent)result.gem=this.gem(p,boss,this.z.party?'raid':'solo')
    this.updateLevel(p,before);(p.deeds??=[]).push({k:'dungeon'})
    this.world.paid?.(p,run,result)
   }
   if(run.cuts?.[p.id])result.cuts=run.cuts[p.id]
   p.rewards=result
   if(p.dead)rest(p,this.t,true)
   p.mail.push({kind:'victory',result})
   if(!run.training&&!idle&&!result.spent)this.note(p,'首领已倒下 · 点击掉落物或靠近按 F 拾取','g13','loot')
  }
 }
 /** 本周钟令: what follows when a foe falls under this week's rule. */
 lawFell(e,by){
  if(e.shard||e.prop)return
  if(this.law==='burst'&&!e.boss&&!e.chief)this.shatter(e,by)
  if(this.law==='bitter')for(const p of this.players)if(live(p))this.heal(null,p,p.mhp*.03,true)
  if(this.law==='picked'&&e.picked){
   this.banner=this.t+8
   for(const p of this.players)if(live(p))this.fx('rise',p,{who:p.id,r:26,c:GOLD,flash:.2})
   this.announce('点将 · 8 秒内伤害提高','','info')
  }
 }
 down(p){
  if(p.dead||this.clear)return
  if(p.duel)return this.world.duels.fell(p)
  // 同气: friends of the fallen brace themselves.
  for(const q of this.friends(p))if(q!==p&&live(q)&&q.stat?.tal?.breath)q.state.breath={until:this.t+8,n:q.stat.tal.breath}
  p.pin=0;p.buffer=null;delete p.state.counterUntil
  p.hp=0;p.dead=true;p.down=this.t;p.speed=0;p.hold=null;p.dash=null;p.route=null;p.lift=0
  this.fx('fall',p,{who:p.id,c:'#db7262',r:28})
  if(p.foeLast)this.world.feud.fell(p)
  if(this.trial&&this.play.rise(this,p))return
  for(const v of this.pets)if(v.owner===p)this.removePet(v)
  // How to get up is on the fallen hero's own screen (src/fallen.js).
  if(!this.z.dungeon||!this.z.party&&!p.usedRevive)return
  if(this.players.some(live))this.announce(p.name+' 倒下 · 靠近按 F 救援')
  else this.wipe('全队倒下')
 }
 revive(p){
  if(!p.dead)return
  p.dead=false;p.hp=p.mhp*.40;p.invuln=this.t+2.1;p.engaged=0;p.lock=0;p.input={};p.lastHit=this.t;p.usedRevive=true
  this.fx('rise',p,{who:p.id,r:34,c:MINT,flash:.3})
 }
 wipe(why){
  if(this.trial)return this.play.fail(this,why)
  if(this.reviveAt||this.clear)return
  this.announce(why+' · 3 秒后返回检查点','','title')
  this.reviveAt=this.t+3
 }
 resetBoss(){
  // Dropping the timers drops any reinforcements still on the way too.
  this.reviveAt=0;this.pending=[];this.pendingWaves=0;this.threats=[];this.fields=[];this.advice=''
  this.bossActive=false;this.boss=null;this.pets=[]
  this.mobs=this.mobs.filter(e=>!e.boss&&e.group!=='adds'&&!e.gone)
  this.rescues=Math.ceil(this.players.length/2)
  for(const e of this.mobs)if(live(e)){
   Object.assign(e,e.home,{hp:e.mhp,cast:null,animEnd:0,dash:null,aggro:0,stagger:0,stun:0,tough:e.mtough,attackAt:this.t+1.85})
   e.threat.clear();this.clearTactics(e);e.tauntEnd=0
  }
  this.play?.restart?.(this)
  for(const p of this.players){
   const [x,y]=this.z.spawn
   rest(p,this.t,true);p.usedRevive=false
   Object.assign(p,{x,y});p.trail=[];this.restock(p)
  }
  this.resetEntityState()
 }
 /** Medicine left at the top of the stairs: a floor may see to it that nobody
  * starts its boss, or starts it again, without any. */
 restock(p){
  const n=this.z.flasks||0,key=this.run?.training?'practicePotions':'potions',on=key==='potions'?p.data:p
  if(!(on[key]<n))return
  on[key]=n;if(on===p.data)touch(p.data)
  this.note(p,'楼梯口留着血药 · 补到 '+n+' 瓶','potion')
 }
 useExtra(p){
  if(!live(p)||!p.extra)return
  if(this.z.region==='S1'){this.guard(p,p,p.mhp*.25,4,GOLD);p.extra=0}
  else if(this.z.region==='S2'){
   if(this.z.id===10&&!this.correct){this.note(p,'先找齐东西两页');return}
   if(this.z.id===10){
    if(this.truth){this.note(p,'真镜已经亮了 · 墨水留着打馆长');return}
    p.extra=0;this.truth=true;this.fx('nova',this.point(this.correct),{r:34,c:GOLD,flash:.3})
    this.announce('墨水显影 · 发金光的就是真镜');return
   }
   this.reveal=this.t+4;p.extra=0
   if(this.bossActive)this.field('ink',this.boss,36,4,SKY,{who:this.boss.id})
   this.note(p,'显影 · 4 秒内看见真迹','ink')
  }else if(this.z.id===7){
   const b=this.points.find(q=>q.kind==='mechanism'&&!q.lit)
   if(!b){this.note(p,'三座日坛都还亮着');return}
   this.channel(p,'远程救火',1.3,()=>{if(!b.lit&&p.extra>0){p.extra--;b.lit=true;this.fx('nova',b,{r:26,c:GOLD})}})
  }
 }
 channel(p,text,sec,fn){
  if(!live(p)||p.hold)return
  p.pin=0;p.buffer=null;p.hold={text,from:this.t,until:this.t+sec,fn};p.lock=0;p.route=null;p.speed=0
 }
 inspect(p,b){
  if(b.way)return touchWay(this,p,b)
  if(!live(p)||!b)return
  if(b.kind==='service'){
   // One of the port with a story to ask for says so once; after that the shop opens as always.
   const ask=p.bot||this.world.preview?null:asks(p.data,b.id,level(p.data))
   if(ask&&!(p.asked??=new Set()).has(ask.id)){p.asked.add(ask.id);p.mail.push({kind:'tale',id:ask.id,say:''});return}
   const a=p.bot?null:tale(p.data,b.id,this.world.preview),then=b.value==='talk'?undefined:{which:b.value,service:b.id}
   if(a){
    learnPage(p.data,a);touch(p.data)
    p.mail.push({kind:'story',title:a.title,page:a.id,then})
   }else if(b.id==='wick'){
    const t=this.nextTale(p)
    if(t)p.mail.push({kind:'tale',id:t.id,say:t.id!=='luna'?'':p.hero===13?'“你那只小月蛾还停在我灯上。它是不是不认得路？”':'“小月又往外跑了。有只月蛾没回家，她说要送它。”'})
    else{const say=told(p.data,'sands')?wickHome:wick;p.chat=((p.chat??-1)+1)%say.length;p.mail.push({kind:'story',title:NPCS.wick.name,sub:NPCS.wick.role,text:'“'+say[p.chat]+'”'})}
   }else if(!then){
    p.chat=((p.chat??-1)+1)%granny.length
    p.mail.push({kind:'story',title:b.name,sub:NPCS[b.id].role,text:'“'+granny[p.chat]+'”'})
   }else p.mail.push({kind:'open',...then})
   return
  }
  if(b.kind==='practice'){
   this.rewardStep(p,0)
   if([0,1,2,3,4,5].every(i=>completed(p,i))&&!completed(p,6)){
    this.rewardStep(p,6)
   }
   p.mail.push({kind:'open',which:'practice'});return
  }
  if(b.kind==='gate'){
   const no=this.world.feud?.held(p);if(no)return this.note(p,no,'g13')
   this.world.travel(p,b.value);return
  }
  if(b.kind==='exit'){
   if(!this.ready())return this.note(p,this.z.sweep?'本层还有敌人':strings[this.z.id])
   if(this.z.party&&!p.bot&&this.players.some(q=>!q.bot&&q.disconnected))return this.note(p,'有同伴在尝试重连')
   this.world.advance(this);return
  }
  if(b.kind==='story'){
   const tree=b.id==='fountain'&&wintry(this.z.id),text=b.id==='window41'?moment(p.hero):b.value
   if(!p.data.seen.includes(b.id)){
    p.data.seen.push(b.id);record(p.data,b.name,text,'g16')
    if(annals.some(a=>a.read===b.id))this.note(p,'《八钟志》补上了一页 · 在手册里看','g16')
   }
   p.mail.push({kind:'story',title:tree?winter.name:b.name,sub:b.id==='window41'?'只有你看得见':undefined,text:tree?winter.text:text});return
  }
  if(b.kind==='cache'){
   if(p.data.seen.includes(b.id))return this.note(p,'这里已经搜过了')
   p.data.seen.push(b.id)
   const gold=30+6*b.lv
   grant(p.data,25*killXp(b.lv),gold)
   record(p.data,b.name,b.value,'g16')
   this.fx('loot',b,{to:at(p),c:GOLD,r:14})
   this.note(p,'隐藏宝箱 · '+b.name+' · '+gold+' 金   '+this.exploreText(p),'g15','loot')
   p.mail.push({kind:'story',title:b.name,text:b.value})
   this.exploreDone(p);return
  }
  if(b.kind==='chest'){
   if(this.looters.has(p.id))return this.note(p,'箱子已空')
   this.looters.add(p.id)
   const code='chest'+this.z.id
   this.fx('loot',b,{to:at(p),c:GOLD,r:14})
   if(!p.data.chests.includes(code)&&!this.run?.training){
    p.data.chests.push(code);grant(p.data,0,60)
    this.note(p,'遗箱 · 60 金','g15','loot')
   }else this.note(p,'遗箱已空')
   return
  }
  if(b.kind==='boss'){
   if(this.bossActive||this.clear)return
   if(this.mobs.some(v=>live(v)&&['curtain','foyer','lair'].includes(v.group)))return this.note(p,'先击败守门的敌人')
   this.summon(p);return
  }
  if(b.kind==='mechanism'){
   this.mechanism(p,b);return
  }
  if(b.id==='stone'){
   if(finish(p.data,b.id)){
    grant(p.data,0,40);this.note(p,'青铜钟片 · 40 金','g15','loot')
   }
   return
  }
  if(b.id==='whale'){
   if(!flag(p,'light3'))return this.note(p,'先把三盏星灯送上观星台')
   if(this.flags.whale>this.t)return this.note(p,'云海平静 · 再等 '+seconds(this.flags.whale-this.t))
   this.summon(p);return
  }
  if(b.id.startsWith('bell')){this.beginBell(p,b);return}
  if(b.id.startsWith('light')){this.lightStar(p,b);return}
  if(b.id.startsWith('rift')){this.seal(p,b);return}
  this.mechanism(p,b)
 }

 /** own: a job only this helper can do, such as ringing its own bell. */
 interact(p,id,own=false){
  if(p.dead){
   if(!this.z.dungeon){rest(p,this.t,true);p.x=this.z.spawn[0];p.y=this.z.spawn[1];this.world.feud?.arrive(p)}
   else if(!this.z.party&&!p.usedRevive)this.revive(p)
   // Between bosses a fallen raider can walk back from the floor's entrance.
   else if(this.z.party&&!this.bossActive&&this.t-p.down>8){rest(p,this.t,true);[p.x,p.y]=this.z.spawn}
   return
  }
  if(p.hold||this.reviveAt||p.disconnected)return
  const b=id!==undefined?this.point(id):this.closestPoint(p,38)
  if(p.bot&&this.run?.ai&&!(b?.player&&b.dead)&&b?.kind!=='mechanism'&&!own)return
  if(b?.item&&this.drops.has(b.id))return this.world.distribution.pickup(this,p,b)
  if(!b){this.note(p,'靠近目标再按 F');return}
  if(dst(b,p)>38){this.directions(p,b.x,b.y,b.id);return}
  if(b.player&&b.dead){
   // Only boss fights limit rescues.
   if(this.bossActive&&this.rescues<=0)return this.note(p,'这场首领战的救援次数已用完')
   this.channel(p,'救援 '+b.name,2*(1-(p.stat.tal?.quick||0)),()=>{
    if(!b.dead||b.scene!==this)return
    if(!this.bossActive){this.revive(b);return}
    if(this.rescues>0){this.rescues--;this.revive(b)}
   })
   if(p.hold)p.hold.rescue=b.id
   return
  }
  this.inspect(p,b)
 }
 closestPoint(p,r=38){
  const allies=this.players.filter(q=>q!==p&&q.dead&&!q.disconnected)
  const available=[...this.drops.values()].filter(d=>!d.rolling&&this.world.distribution.mine(d,p)&&d.expires>this.world.time&&dst(p,d)<=r&&this.grid.clear(p,d))
  if(available.length&&!allies.some(q=>dst(p,q)<=r))return available.sort((a,b)=>dst(a,p)-dst(b,p))[0]
  const list=allies.concat(this.visiblePoints(p))
  return list.filter(b=>dst(p,b)<=r&&!b.idle&&(!b.spent||b.repeat)).sort((u,v)=>(v.player?55:0)-(u.player?55:0)+(v.mark>this.t?20:0)-(u.mark>this.t?20:0)+dst(p,u)-dst(p,v))[0]
 }
 /** Walking into a named place of a big map counts toward its exploration. */
 explore(p){
  const d=p.data
  for(const s of this.z.sites){
   const key='site:'+s.id
   if(d.seen.includes(key)||Math.hypot(p.x-s.x,p.y-s.y)>s.r)continue
   d.seen.push(key);grant(d,6*killXp(s.lv),4+s.lv)
   this.note(p,'发现 · '+s.name+'   '+this.exploreText(p),'g16','loot')
   this.exploreDone(p)
  }
 }
 /** 归还小钟, asked for beside a keeper. */
 returnBells(p){
  const k=this.points.find(b=>KEEPERS.includes(b.id)&&dst(p,b)<60)
  if(!k)return this.note(p,'走到归钟人身边再归还')
  const before=level(p.data),r=giveBack(p.data,this.rng)
  if(!r)return this.note(p,'身上没有要归还的小钟')
  this.fx('nova',k,{c:GOLD,r:46,flash:.35});p.mail.push({kind:'bells',result:r});this.updateLevel(p,before)
 }
 exploreText(p){const {got,all}=explored(this.z,p.data);return '探索 '+got+' / '+all}
 exploreDone(p){
  const {got,all}=explored(this.z,p.data),key='explored'+this.z.id
  if(got<all||p.data.seen.includes(key))return
  p.data.seen.push(key);give(p.data,{gold:300,bless:1})
  record(p.data,'踏遍'+this.z.name,'找到了全部 '+all+' 处地点与宝箱 · 300 金 · 祝福之石 ×1','g16')
  this.note(p,'踏遍'+this.z.name+' · 300 金 · 祝福之石 ×1','g15','loot')
 }
 /** The story to go on with: 小月's first, as a last lesson, then the main one. */
 nextTale(p){
  const d=p.data,lv=level(d)
  return guideStep(d)?.id==='g7'&&lv>=3?taleOf('luna'):chapterNow(d,lv)
 }
 visiblePoints(p){
  return this.points.filter(b=>{
   if(b.way)return true
   if(b.id==='wick'&&!wickHere(p.data))return false
   // A hidden cache shows only up close, and stays gone once searched.
   if(b.kind==='cache'&&(p.data.seen.includes(b.id)||dst(p,b)>150))return false
   if(b.kind==='boss'&&(this.bossActive||this.clear))return false
   if(b.kind==='mechanism'&&!this.bossActive&&![9,10,12].includes(this.z.id)&&!this.z.under)return false
   if(this.play?.hidden?.(this,p,b))return false
   if(b.depths&&!DEPTHS_OPEN&&!this.world.preview)return false
   if(b.id==='notch'&&!(b.mark>this.t)||b.id==='whale'&&this.bossActive)return false
   if(b.id.startsWith('mirror')&&this.z.id===10&&(!this.correct||this.flags.mirror))return false
   return true
  }).map(b=>{
   if(b.way)return b
   let spent=b.kind==='chest'?this.looters.has(p.id):b.kind==='story'?p.data.seen.includes(b.id):
    b.kind==='task'&&(!this.z.dungeon?flag(p,b.id):this.flags[b.id])
   const clear=b.kind==='exit'?this.ready():b.kind!=='boss'||!this.mobs.some(v=>live(v)&&['foyer','curtain','lair'].includes(v.group))
   let marked=b.mark>this.t,cold=false,name=b.id==='fountain'&&wintry(this.z.id)?winter.name:b.name
   // The last door is asked a second time.
   if(this.z.id===41&&b.id==='doorHome'&&demands[41].slice(0,3).every(k=>this.flags[k])&&!this.flags.again){spent=false;marked=true}
   if(this.z.id===10&&b.id.startsWith('mirror')){
    // Blue asks for a look, gold is the answer, dark is done with.
    const real=this.truth&&b.id===this.correct
    spent=b.lit===false||this.truth&&!real;marked=!spent;cold=marked&&!real;name=real?'真镜':'银镜'
   }
   const allow=!!(b.id.startsWith('bell')||b.id.startsWith('rift')||b.id==='light1'||b.kind==='story')
   const own=this.play?.show?.(this,p,b)
   return {...b,name,tale:b.kind==='service'&&(!!tale(p.data,b.id,this.world.preview)||!this.world.preview&&!p.asked?.has(asks(p.data,b.id,level(p.data))?.id||'')&&!!asks(p.data,b.id,level(p.data)))||undefined,spent:!!spent,clear,marked,cold,repeat:allow,...own}
  })
 }
 completion(id){
  this.flags[id]=true
  const q=this.point(id)
  if(q){
   q.used=true;q.mark=0;this.fx('rise',q,{c:GOLD,r:27,flash:.23})
  }
  if(this.ready()){
   const next=this.point('exit')
   if(next)this.fx('rise',next,{c:GOLD,r:36,flash:.25})
   this.announce('通路已打开 · '+(next?.name||'前进'),'','learn')
  }
 }
 ready(){
  if(this.pendingWaves>0&&this.z.id!==41)return false
  if(this.z.sweep)return !this.mobs.some(v=>live(v)&&!v.dummy)
  return demands[this.z.id]?.every(k=>!!this.flags[k])||false
 }
 /** Whether a hero earned what this run pays: a hand in the last fight, or in
  * a third of what fell on the way there. */
 earned(p){
  const r=this.run
  return p.hand>=(r.met??Infinity)||(r.work?.[p.id]||0)*3>=Math.max(3,r.fell||0)
 }
 mechanism(p,b){
  this.lend(p)
  const id=b.id,z=this.z.id,t=this.t
  if(z===41)return this.knock(p,b)
  if(this.play?.use&&(!this.flags[id]||this.bossActive)&&this.play.use(this,p,b)!==false)return
  if(b.id==='notch')return
  if(this.flags[id]===true)return this.note(p,'已经完成')
  if(z===45)return this.lever(p,b)
  if(z===46)return this.hymn(p,b)
  if(z===48)return this.note(p,'站在石碑旁边就能推动，不用按键')
  if(z===49)return this.note(p,'站在圆台上别走，等它亮起来')
  if(z===50)return stars(this,p,b)
  if(z===42){
   if(this.mobs.some(live)||this.pendingWaves>0)return this.note(p,'先清空大厅里的影子')
   this.completion(id)
   this.announce('最后一行墨迹还没干 · 写的是你的名字','','learn')
   this.after(2.2,()=>{
    const from=this.mobs.length
    this.spawnPack(this.z.packs.find(g=>g.id==='clerk'))
    for(const v of this.mobs.slice(from)){
     v.aggro=p.id;this.fx('smoke',v,{c:'#b48cff',r:24})
     if(v.chief)Object.assign(v,{sig:'past',sigAt:this.t+2.5,calls:[],base:v.mhp,crowd:1})
    }
    this.announce('昨日的书办合上了名册')
   })
  }else if(z===9){
   if(id==='root'){
    if(this.groupAlive('guard'))return this.note(p,'让覆根领主撞树根，或击倒它')
    this.openRoot();return
   }
   if(this.groupAlive(id==='knotL'?'leftB':'rightB'))return this.note(p,'消灭根结旁的狼王和守卫')
   this.completion(id)
  }else if(z===10){
   if(id.startsWith('folio')){
    if(this.groupAlive(id==='folioW'?'books':'keeper'))return this.note(p,'消灭这一翼的守书人')
    this.completion(id)
    if(this.flags.folioW&&this.flags.folioE){
     this.correct='mirror'+(1+Math.floor(this.rng()*3))
     this.announce('三面银镜亮了 · 走近照一照，发金光的是真镜')
     for(const q of this.points)if(q.id.startsWith('mirror'))this.fx('shine',q,{r:29,c:SKY})
    }
   }else if(this.correct&&id.startsWith('mirror')&&!this.flags.mirror){
    if(id===this.correct)this.completion('mirror')
    else if(b.looked)this.note(p,'这面是假的 · 去找发金光的那面')
    else this.look(b)
   }
  }else if(z===11){
   if(id==='seat'&&(!this.flags.soundW||!this.flags.soundE))return this.note(p,'先清除两处发声源')
   if(id==='soundW'&&this.groupAlive('sourceW')||id==='soundE'&&this.groupAlive('sourceE'))return this.note(p,'先消灭逆潮咏者一行')
   this.completion(id)
   if(id==='seat')for(let q of this.players){q.insulated=true;this.note(q,'隔音 · 抵消一次回波减速','g13')}
  }else if(z===13){
   if(id==='gear'){
    if(this.groupAlive('shaft'))return this.note(p,'放倒看守传动轴的抛锚人')
    this.completion(id);return
   }
   if(!this.flags.gear)return this.note(p,'先启动门口的传动轴')
   if(this.groupAlive(id==='tuneL'?'west':'east'))return this.note(p,'击退偷钟的镜仆')
   if(b.tuning)return
   b.tuning=true
   this.channel(p,'校准铜钟',2,()=>{b.tuning=false;this.completion(id)})
   this.after(2.4,()=>b.tuning=false)
  }else if(z===12){
   if(id==='eye')return this.note(p,'在两侧拱桥上寻找光种')
   if(this.groupAlive(id==='sunW'?'guardW':'guardE'))return this.note(p,'消灭看守光种的翼兽和龙侍')
   this.completion(id)
   const helper=this.players.find(q=>!q.extra)
   if(helper)helper.extra=1
   this.announce('拾取了一枚光种','seed','loot')
  }else if(z===14){
   if(id==='disc'){
    if(this.groupAlive('key'))return this.note(p,'先消灭吞火者')
    this.completion(id);return
   }
   if(id==='altarW'){
    if(this.groupAlive('sunW'))return this.note(p,'先击败西边的暮翼')
    this.completion(id);return
   }
   if(!this.flags.disc||!this.flags.altarW)return this.note(p,'先点西坛并启动石盘')
   if(this.groupAlive('sunE'))return this.note(p,'击败高台上的暮翼和龙侍')
   if(this.size<4){this.completion(id);return}
   if(!this.sync||t>=this.sync.end){
    this.sync={id,who:p.id,end:t+5}
    this.announce('另一座坛需由同伴在 5 秒内点亮')
    b.mark=t+5
   }else if(this.sync.who!==p.id&&this.sync.id!==id){
    this.completion(id);this.completion(this.sync.id);this.sync=null
   }else this.note(p,'换一位同伴点亮另一座日坛')
  }else if(this.bossActive){
   const e=this.boss
   if(z===4)this.note(p,b.lit?'把鹿王的冲锋引向树柱':'树柱正在长回')
   if(z===6&&b.mark>t){
    if(id.startsWith('page')&&e.cast?.blue){this.stagger(p,e,25,true);b.mark=0}
    else if(id.startsWith('mirror')){
     b.used=true;this.field('shade',b,36,b.mark-t,MINT)
    }
   }
   if(z===3){
    if(b.mark>t&&!b.lit&&!b.used){b.used=true;b.lit=true;this.stagger(p,e,22);this.fx('nova',b,{r:26,c:SKY})}
    else this.note(p,'让潮线穿过亮钟 · 锁定后侧移')
   }
   if(z===7){
    if(e.cast?.blue&&b.lit&&b.mark>t){this.stagger(p,e,45,true);return}
    if(!b.lit||b.mark>t&&!b.used){
     if(!p.extra)return this.note(p,'让携带光种的同伴点坛')
     p.extra--;b.lit=true;b.used=true;b.mark=0
     this.fx('burst',b,{c:GOLD,r:33});this.note(p,'日坛重新燃起','seed')
    }
   }
   if(z===5&&b.mark>t){
    b.mark=0;b.used=true;e.shell=0
    this.fracture(p,e,4);this.fx('nova',b,{r:25,c:SKY,flash:.33})
   }
  }
 }
 /** He puts the hammer down. What he says on his way out is for 陆弦 alone. */
 farewell(){
  const all=text=>this.announce(text,'','learn'),heard=this.players.filter(p=>p.hero===2&&!p.disconnected)
  this.after(2.6,()=>all('他放下了钟锤。长街上的灯一盏一盏，跟着潮水走了。'))
  if(heard.length)this.after(6.4,()=>{
   for(const p of this.players)if(!p.bot)this.note(p,heard.includes(p)?'他从你身边走过，说了一句话。只有你听见了。':'陆弦好像听见了什么。“……没什么。风大。”','','learn')
  })
  this.after(heard.length?10.2:6.4,()=>all('钟面上那一格没有合上。远处传来了第十四下。'))
 }
 /** A lieutenant who was not there before walks in. */
 wake(id,p){
  const from=this.mobs.length
  this.spawnPack(this.z.packs.find(g=>g.id===id))
  for(const v of this.mobs.slice(from)){v.aggro=p.id;this.fx('smoke',v,{c:'#9fc4ff',r:24})}
 }
 /** 齿轮夹层: the second lever has to follow the first within 20 seconds. */
 lever(p,b){
  const id=b.id,side=id==='leverE'?'east':'west',t=this.t
  if(this.groupAlive(side)||this.groupAlive(side+'+'))return this.note(p,'先打倒操纵杆旁的守卫')
  if(this.gears?.id===id)return this.note(p,'这根已经拉下了 · 去拉另一根')
  this.channel(p,'拉动操纵杆',1,()=>{
   if(this.flags[id])return
   if(!this.gears){
    this.gears={id,until:this.t+20};b.mark=this.gears.until
    this.fx('nova',b,{c:GOLD,r:30,flash:.2,shake:.8});this.announce('齿轮转起来了 · 20 秒内拉下另一根操纵杆');return
   }
   if(this.gears.id===id)return
   const other=this.gears.id;this.gears=null
   this.completion(other);this.completion(id)
   this.fx('nova',b,{c:GOLD,r:46,flash:.3,shake:1.4});this.announce('整层齿轮都转起来了')
   this.after(2.4,()=>{this.wake('wind',p);this.announce('拧发条的人来了')})
  })
 }
 /** 静默回廊: three stones that remember a song. */
 hymn(p,b){
  const [singer,line]=songs[b.id],pack='choir'+b.id.slice(-1)
  if(this.groupAlive(pack)||this.groupAlive(pack+'+'))return this.note(p,'先打倒石头前的守卫')
  this.channel(p,'让石头唱歌',p.hero===singer?.4:2,()=>{
   if(this.flags[b.id])return
   this.completion(b.id);this.fx('nova',b,{c:SKY,r:44,flash:.25});this.announce(line,'','learn')
   if(!demands[46].slice(0,3).every(k=>this.flags[k]))return
   this.after(2.6,()=>{this.wake('hush',p);this.announce('歌声吵醒了守着安静的人')})
  })
 }
 /** 失钟镇: three doors, then the thirteenth stroke, and the last door once
  * more. What is said the second time is what was said the first time. */
 knock(p,b){
  const id=b.id,doors=Object.keys(behind),again=doors.every(k=>this.flags[k]),guard={doorSmith:'smith',doorCloth:'cloth',doorHome:'home'}[id]
  if(this.ready())return this.note(p,'整条街又安静了 · 去镇公所')
  if(again&&id!=='doorHome')return this.note(p,'回潮生家，再敲一次门')
  if(!again&&this.flags[id])return this.note(p,'已经敲过了 · 换一家')
  if(this.groupAlive(guard)||this.groupAlive(guard+'+'))return this.note(p,'先打倒门口的影子')
  this.channel(p,'敲门',.9,()=>{
   if(again){
    this.announce(behind.doorHome,'','learn')
    this.after(2.6,()=>{this.announce('一个字都没变 · 这条街在重复同一晚');this.completion('again')})
    return
   }
   if(this.flags[id])return
   this.completion(id);this.announce(id==='doorSmith'&&p.hero===12?smithToo:behind[id],'','learn')
   if(!doors.every(k=>this.flags[k]))return
   this.after(2.6,()=>{
    this.fx('nova',this.point('doorHome'),{c:'#b48cff',r:60,flash:.4,shake:1})
    this.announce('钟响了第十三下 · 回潮生家再敲一次门','','title')
   })
  })
 }
 /** The three silver mirrors: walking up to one is enough to look into it. A
  * false one goes dark and lets a servant out; the true one stays golden. */
 look(b){
  if(b.looked||this.flags.mirror)return
  b.looked=true
  if(b.id===this.correct){
   this.truth=true;this.fx('nova',b,{r:34,c:GOLD,flash:.3});this.announce('照出来了 · 金光这面就是真镜');return
  }
  b.lit=false;this.fx('nova',b,{r:26,c:SKY});this.addWave(b,['mirror'],'error')
  const left=this.points.filter(q=>q.id.startsWith('mirror')&&!q.looked)
  // Two dark mirrors leave no question.
  if(left.length===1){this.truth=true;this.announce('假的 · 剩下那面就是真镜')}
  else this.announce('假的 · 镜仆跳出来了，再照下一面')
 }
 beginBell(p,b){
  if(this.event){this.note(p,'先守住正在修复的风铃');return}
  this.event={id:b.id,stage:1,from:this.t,until:this.t+25,people:new Set([p.id])}
  this.addWave(b,['moss','bee'],'waves')
  b.mark=this.t+25
  this.announce('守护风铃 · 留在附近坚持 25 秒')
 }
 lightStar(p,b){
  if(this.star){
   if(this.star.to!==b.id)return this.note(p,'跟着星灯前往下一只灯座')
   if(dst(this.star,b)>24)return this.note(p,'站在星灯附近，等它靠近灯座')
  }else if(b.id!=='light1')return this.note(p,'先点亮海门的第一盏星灯')
  let members=this.players.filter(q=>live(q)&&inside(q,b,132))
  for(let q of members){
   finish(q.data,b.id)
   if(b.id==='light3'){finish(q.data,'light1');finish(q.data,'light2')}
   this.progress(q)
  }
  this.fx('nova',b,{c:SKY,r:32})
  if(b.id==='light3'){
   this.star=null
   this.announce('三盏星灯聚齐 · 海崖中央可以召来巨鲸')
   return
  }
  const to=b.id==='light1'?'light2':'light3'
  this.star={...at(b),a:0,to,route:this.grid.path(b,this.point(to)),expires:this.t+112}
  this.announce('星灯出发 · 别离它太远')
 }
 seal(p,b){
  if(this.event)return this.note(p,'先守住正在封印的星隙')
  this.event={id:b.id,stage:1,from:this.t,until:this.t+18,people:new Set([p.id])}
  b.mark=this.t+18
  this.addWave(b,['mirror','moth'],'waves')
  this.announce('封住星隙 · 阻挡镜仆 18 秒')
 }
 tickScript(dt){
  if(this.play?.tick&&!this.clear)this.play.tick(this,dt)
  if(this.z.swing)this.pendulum()
  if(this.z.track)haul(this,dt)
  if(this.z.id===49)votes(this,dt)
  if(this.z.id===44&&!this.greeted&&this.t-this.spawnTime>3.5&&this.players.length){
   this.greeted=true
   this.announce(this.players.some(p=>p.hero===13)?'龙小月摇了摇手铃：叮、叮——叮。  钟楼里应了一声：当、当——当。':'钟楼深处响了三下：当、当——当。','','learn')
  }
  if(this.gears&&this.t>=this.gears.until){this.gears=null;this.announce('齿轮又停了 · 两根操纵杆要在 20 秒内都拉下')}
  if(this.z.id===10&&this.correct&&!this.truth)for(const b of this.points)
   if(b.id.startsWith('mirror')&&!b.looked&&!this.truth&&this.players.some(p=>live(p)&&dst(p,b)<30))this.look(b)
  if(this.event){
   const v=this.event,b=this.point(v.id),bell=v.id.startsWith('bell')
   const present=unitsIn(this.players,b,135)
   for(let p of present)v.people.add(p.id)
   if(this.t-v.from>9&&v.stage===1){
    v.stage=2
    this.addWave(b,bell?['hound','moss','bee']:['scribe','moth','mirror'],'waves')
   }
   if(this.t>=v.until){
    for(const p of present)if(v.people.has(p.id)){
     const repeat=flag(p,v.id)
     finish(p.data,v.id)
     if(bell&&!repeat&&!completed(p,1)){const was=level(p.data);grant(p.data,BELL_XP,30);this.note(p,'风铃又响了 · '+BELL_XP+' 经验 · 30 金','g15','loot');this.updateLevel(p,was)}
     if(bell&&repeat){grant(p.data,0,40);this.note(p,'再次守住风铃 · 40 金','g15','loot')}
     if(present.length>=2&&repeat&&completed(p,bell?1:3)&&!completed(p,bell?2:4))this.rewardStep(p,bell?2:4)
     this.progress(p)
    }
    this.announce(present.length?(bell?'修复风铃':'封闭星隙'):'防守中断 · 可以重新开启')
    this.event=null;b.mark=0
   }
  }
  if(this.star){
   const s=this.star
   if(closest(this.players,s,98)&&s.route.length){
    let left=35*dt
    while(left>0&&s.route.length){
     const dest=s.route[0],d=dst(dest,s)
     if(d<=left){Object.assign(s,dest);s.route.shift();left-=d}
     else{Object.assign(s,step(s,dir(s,dest),left));left=0}
    }
    s.expires=this.t+88
   }
   if(s.expires<this.t){this.star=null;this.announce('星灯已回到海门')}
  }
 }

 goal(p){
  const r=this.task(p)
  if(r&&!r.step)r.step=this.stage(p)
  return r
 }
 /** The small line under the objective: which step of the story, or which
  * floor of which dungeon, the player is on. */
 stage(p){
  const z=this.z
  if(z.trial)return ''
  if(z.dungeon){
   const floors=routes[z.region].length
   return regions[z.region].name+'  ·  第 '+(z.index+1)+' / '+floors+' 层'
  }
  const gs=p.data.trial?null:guideStep(p.data)
  if(gs)return '新手指引 '+(guide.indexOf(gs)+1)+' / '+guide.length+'  ·  熟悉操作、商人和强化'
  const i=questLines.findIndex((_,j)=>!completed(p,j))
  return i<0?'主线已完成  ·  可自由历练、组队挑战团队副本':'主线 '+(i+1)+' / 7  ·  '+questLines[i]
 }
 task(p){
  if(p.duel)return {title:p.duel.kind==='arena'?'竞技场':'切磋',hint:p.duel.trio?'先打倒对方三人，赢两局获胜':'先把对方的生命打空的人获胜',step:' '}
  const z=this.z.id
  const g=(title,hint,obj=null,zone=z)=>{
   const a=typeof obj==='string'?this.point(obj):obj
   return {title,hint,zone,...a?{x:a.x,y:a.y,id:a.id}:{}}
  }
  const target=(key,label,hint)=>{
   const a=this.mobs.find(v=>live(v)&&v.group===key)
   const b=this.z.packs.find(t=>t.id===key)
   return g(label,a?hint:'它们已被击退，稍后会再出现',a||b)
  }
  // With a gate here, the marker shows it; otherwise the map takes you there.
  const travel=(key,z2,txt)=>g(txt||'前往'+placeText(z2),key?'走到金色标记的路口，按 F 通过':'按 M 打开地图，选择'+placeText(z2),key,z2)
  if(this.z.trial)return this.play.task(this,p,g)
  if(this.clear)return g('本层已通关','点击掉落物或靠近按 F，按 G 查看结算')
  if(this.reviveAt)return g('全队倒下，退回检查点',seconds(this.reviveAt-this.t)+'后重来')
  if(p.dead){
   if(!this.z.dungeon)return g('你倒下了','按 F 回到入口复活')
   return g('你倒下了',this.z.party?'等队友靠近按 F 救你':'按 F 原地复活')
  }
  if(this.bossActive){
   const own=this.play?.task?.(this,p,g)
   if(own)return own
   const mark=this.points.find(q=>q.mark>this.t&&(!q.owner||q.owner===p.id))
   return g('击败 '+this.boss.name,this.advice||'躲开地上的橙红预警，打断青色读条',mark||this.boss)
  }
  if(this.event){
   const v=this.event
   return g(v.id.startsWith('bell')?'守住风铃':'守住星隙','站在标记旁别离开  ·  还剩 '+seconds(v.until-this.t),v.id)
  }
  if(this.star){
   const s=this.star
   return dst(this.point(s.to),s)<23?g('点亮下一盏星灯','走到灯座旁按 F',s.to):g('护送星灯','跟紧星灯，打倒路上的镜仆',s)
  }
  if(this.z.dungeon){
   if(this.z.center){
    const guards=this.mobs.filter(v=>live(v)&&['foyer','lair','curtain'].includes(v.group))
    if(guards.length)return g('清理首领前的守卫','还剩 '+guards.length+' 只  ·  清完才能唤醒首领',guards[0])
    return g('挑战首领：'+beastName(this.z.id),'到中央标记处按 F 唤醒，准备好再开打','boss')
   }
   if(this.ready())return g('本层完成：'+this.point('exit').name,'走到出口按 F，进入下一层','exit')
   if(this.z.sweep){
    const chief=this.mobs.find(v=>live(v)&&v.chief),left=this.mobs.filter(v=>live(v)&&!v.dummy)
    if(!left.length&&this.pendingWaves>0)return g('增援即将赶到','最后一批敌人马上到，打倒后出口开启',null)
    if(chief&&left.length<=4)return g('击败 '+chief.name,'它比普通精英硬得多，留着翻滚躲它的重击',chief)
    return g('清理本层  还剩 '+left.length+' 只',chief?'清完小怪再对付 '+chief.name:'全部打倒后出口开启',closest(left,p,Infinity)||null)
   }
   if(z===41){
    const doors=['doorSmith','doorCloth','doorHome'],n=doors.filter(k=>this.flags[k]).length
    if(n===3)return g('再敲一次潮生家的门','钟响了第十三下  ·  再敲一次，听听她怎么说','doorHome')
    const next=doors.filter(k=>!this.flags[k]).sort((a,b)=>dst(p,this.point(a))-dst(p,this.point(b)))[0],guard=next.slice(4).toLowerCase()
    return g('敲响'+this.point(next).name+'  '+n+' / 3',this.groupAlive(guard)||this.groupAlive(guard+'+')?'先打倒门口的影子，再靠近按 F':'走到门口按 F',next)
   }
   if(z===42){
    const left=this.mobs.filter(live),clerk=left.find(v=>v.chief)
    if(clerk)return g('击败 '+clerk.name,'紫色脚印是你刚走过的路，别走回头路',clerk)
    if(left.length)return g('清空大厅  还剩 '+left.length+' 只','清完就能翻开长桌上的点名册',closest(left,p,Infinity))
    if(this.pendingWaves>0)return g('增援即将赶到','最后一批影子马上到',null)
    if(this.flags.ledger)return g('名册合上了','有人从大厅中央站了起来',null)
    return g('翻开点名册','走到左边长桌旁按 F','ledger')
   }
   if(z===48||z===49||z===50)return courtTask(this,p,g)
   if(this.play?.task)return this.play.task(this,p,g)
   if(z===45||z===46){
    const chief=this.mobs.find(v=>live(v)&&v.chief),keys=demands[z].slice(0,-1),left=keys.filter(k=>!this.flags[k])
    if(chief)return g('击败 '+chief.name,'他倒下，门就开了',chief)
    if(!left.length)return this.flags[wakes[z]]?g('击退增援','全部打倒后出口开启',closest(this.mobs.filter(live),p,Infinity)):g(z===45?'齿轮全部转起来了':'三段歌合在了一起','有人被惊动了',null)
    if(z===45){
     if(this.gears)return g('拉下另一根操纵杆  '+seconds(this.gears.until-this.t),'时间到了齿轮会停，要重新拉',left.find(k=>k!==this.gears.id))
     const next=left.sort((a,b)=>dst(p,this.point(a))-dst(p,this.point(b)))[0],guard=next==='leverE'?'east':'west'
     const busy=['east','west'].find(k=>this.groupAlive(k)||this.groupAlive(k+'+'))
     if(busy)return g('清掉操纵杆旁的守卫','两边都清完再拉，20 秒内要拉下两根',this.mobs.find(v=>live(v)&&(v.group===busy||v.group===busy+'+')))
     return g('拉下操纵杆','按 F 拉下，再在 20 秒内拉下另一根',next)
    }
    const next=left.sort((a,b)=>dst(p,this.point(a))-dst(p,this.point(b)))[0],pack='choir'+next.slice(-1)
    return g('让石头唱歌  '+(3-left.length)+' / 3',this.groupAlive(pack)||this.groupAlive(pack+'+')?'先打倒石头前的守卫，再靠近按 F':'走到石头前按 F',next)
   }
   const order={9:['knotL','root','knotR'],10:['folioW','folioE','mirror'],11:['soundW','soundE','seat'],13:['gear','tuneL','tuneR'],12:['sunW','sunE'],14:['altarW','disc','altarN','altarE']}[z]
   let next=order.find(k=>!this.flags[k])
   if(!next){const v=closest(this.mobs.filter(live),p,Infinity);return g('击退增援','增援还在赶来，全部打倒后出口开启',v||null)}
   if(this.sync&&this.sync.end>this.t&&this.sync.who!==p.id)next=this.sync.id==='altarN'?'altarE':'altarN'
   const count=order.filter(k=>this.flags[k]).length,tally='  '+count+' / '+order.length
   if(next==='mirror'){
    if(this.truth)return g('翻开发金光的真镜','走到发金光的镜子前按 F',this.correct)
    const rest=this.points.filter(b=>b.id.startsWith('mirror')&&!b.looked)
    return g('走近银镜照一照  '+(3-rest.length)+' / 3',(p.extra?'按 2 用墨水直接照亮真镜  ·  ':'')+'蓝光的还没照过，发金光的就是真镜',closest(rest,p,Infinity).id)
   }
   if(next==='root'&&this.groupAlive('guard'))return target('guard','破开树根'+tally,'引领主冲锋撞树根，或直接击败它')
   const verb={knotL:'解开',knotR:'解开',folioW:'取回',folioE:'取回',soundW:'敲响',soundE:'敲响',seat:'唤醒',gear:'启动',sunW:'收集',sunE:'收集',ledger:'翻开',altarW:'点燃',altarN:'点燃',altarE:'点燃'}[next]||''
   const name=next==='root'?'破除树根封印':verb+this.point(next).name
   return g(name+tally,
    this.sync?.end>this.t?'两人分头，同时按下两座日坛  ·  '+seconds(this.sync.end-this.t):
    next==='root'?'靠近树根按 F':z===13?'先消灭镜仆，再靠近按 F 校准':'先打倒附近的守卫，再靠近按 F',next)
  }
  const lv=level(p.data),gs=p.data.trial?null:guideStep(p.data)
  if(gs){
   const tag='  '+(guide.indexOf(gs)+1)+' / '+guide.length
   // Whoever skipped chapter one may still be short of 小月's level.
   if(gs.id==='g7'&&lv<3)return z===1?g('升到 3 级'+tag,'打倒路边的怪物，阿芯在城门口等你',this.huntSpot(p)):travel(gateTo(z,1),1,'升到 3 级'+tag)
   if(gs.zone&&gs.zone!==z)return travel(gateTo(z,gs.zone),gs.zone,gs.title+tag)
   if(gs.at)return g(gs.title+tag,gs.hint,gs.at)
   const best=lv<11?1:5
   const cost=price(0,lv)[0]
   if(gs.id==='g4'&&p.data.gold<cost){
    const title='攒够 '+cost+' 金再买装备'+tag
    return bands[z]?g(title,'打怪会掉金币，现在有 '+p.data.gold+' 金',this.huntSpot(p)):travel(gateTo(z,best),best,title)
   }
   if(gs.hunt&&!bands[z])return travel(gateTo(z,best),best,gs.title+tag)
   return g(gs.title+tag,gs.hint,bands[z]?this.huntSpot(p):null)
  }
  if(p.focus){
   const q=this.quest(p,p.focus)
   if(q)return q
   p.focus=''
  }
  // The main story comes first as soon as its next chapter opens.
  const next=chapterNow(p.data,lv)
  if(next)return {...g(next.name,'主线新的一章开始了，点这里继续'),tale:next.id,step:'新的一章'}
  // Hunting is the main road; the story only waits for the level it needs.
  const hunt=n=>{
   const todo=this.suggest(p)
   if(todo)return todo
   const best=huntingGround(reach(p.data),z)
   if(best!==z)return travel(gateTo(z,best),best,'前往'+placeText(best)+'刷怪')
   return g('刷怪升到 '+n+' 级','同级怪经验最多，精英给五倍；组队有经验加成',this.huntSpot(p))
  }
  if(!completed(p,0)){
   if(z!==1)return travel(gateTo(z,1),1)
   if(this.groupAlive('first'))return target('first','击退苔团','沿路往东北走，打倒 2 只苔团')
   return target('bridge','清理石桥','到东边的石桥，打赢一场战斗')
  }
  if(!completed(p,1)){
   if(z!==1)return travel(null,1)
   const bells=['bell1','bell2','bell3'],b=oneOf(p,bells)
   if(b){
    // The foes of the broken tower are level ten: the crab first, then a few
    // bounties, and up there from level seven.
    if(b==='bell3'&&lv<7){if(lv>=5&&!flag(p,'iron'))return target('crab','击败铁背蟹','它缩进壳里时打不动，等它出壳再打');return hunt(lv<5?5:7)}
    const done=bells.filter(k=>flag(p,k)).length,[head,where]=this.point(b).name.split(' · ')
    return g('修复'+head+(where?'（'+where+'）':'')+'  '+done+' / 3','走到铃旁按 F，守住它直到修好',b)
   }
   if(!flag(p,'iron'))return target('crab','击败铁背蟹','它缩进壳里时打不动，等它出壳再打')
   if(!flag(p,'wind'))return target('wind','击败鸣风鹿','引它冲锋撞上墙会晕住，趁机输出')
  }
  if(!completed(p,2)&&lv<levels.S1)return hunt(levels.S1)
  if(!completed(p,2))return travel(z===1?'root':null,20,'通关副本：棘冠兽穴')
  if(!completed(p,3)){
   if(lv<levels.P2)return hunt(levels.P2)
   if(z!==5)return travel(z===1?'sea':null,5)
   if(!flag(p,'light3'))return g('点亮海门的星灯','走到灯座旁按 F，然后护送它','light1')
   return target('wing','击败碎晶翼兽','在金色标记处，先清小怪再集中打它')
  }
  if(!completed(p,4)&&lv<levels.S2)return hunt(levels.S2)
  if(!completed(p,4))return travel(z===5?'archive':null,22,'通关副本：倒影书库')
  if(!completed(p,5)){
   if(z!==5)return travel(null,5)
   const r=oneOf(p,['rift1','rift2'])
   if(r)return g('封住'+this.point(r).name+'  '+['rift1','rift2'].filter(k=>flag(p,k)).length+' / 2','打倒附近的怪，再靠近按 F 启动',r)
  }
  if(!completed(p,6)){
   if(z!==8)return travel(null,8,'回云冠港交付钟片')
   return g('交付最后一块钟片','到演武场按 F 完成交付','spar')
  }
  if(!full(p.data))return hunt(MAX_LEVEL)
  // The free road ends here: once the epilogue is told, the next chapter waits behind the card.
  if(toll(p.data,FREE_LEVEL+1)&&told(p.data,'lamp'))return {...g('第二卷 · 坠星群岛','凭月卡继续往前走，点这里看看'),open:'card',step:'月卡开放'}
  const todo=this.suggest(p)
  if(todo)return todo
  if(this.play?.aim)return this.play.aim(this,p,g)
  if(this.z.depth>1)return g('长夜狩猎',this.z.depth<3?'怪物更强，掉落更多；传送口通往下一层':'最深的一层，精英掉史诗的机会更高',this.huntSpot(p))
  if(z===8)return g('云冠港集结','按 M 选地图，按 P 召集同伴','pier')
  if(z===1)return g('原野巡游','可以刷怪、重复守铃、找遗箱，或按 M 去别处','bell2')
  if(z!==5)return g('自由历练','刷怪、开遗箱，或按 M 去别处',this.huntSpot(p))
  return g('召来负钟巨鲸','到海崖中央的大钟旁按 F','whale')
 }
 /** The nearest living foe whose level is closest to yours. */
 huntSpot(p){
  const lv=level(p.data)
  const near=this.mobs.filter(v=>live(v)&&!v.dummy&&!v.boss&&v.lv)
  return near.sort((u,v)=>Math.abs(u.lv-lv)*60+dst(p,u)-Math.abs(v.lv-lv)*60-dst(p,v))[0]||null
 }
 botInput(p,dt){
  const chief=p.guide&&this.players.find(q=>q.id===p.guide&&live(q))||this.players.find(q=>!q.bot&&live(q))||this.players.find(q=>!q.bot)||p
  let target=closest(this.mobs,p,126,v=>v.aggro||inside(v,chief,69))
  if(!target&&this.bossActive)target=this.boss
  const cage=this.mobs.find(v=>live(v)&&v.jar&&v.jar!==p.id)
  if(cage)target=cage
  const a=this.players.indexOf(p),gap=target?Math.min(79,p.stat.reach*U*.73):24+a*3
  let where=target?step(target,dir(target,chief)+a*.55,gap):step(chief,chief.a+2+a*.93,gap)
  // Some floors split the party: a job marked far lets a helper off the leash.
  const job=this.play?.errand?.(this,p,q=>q.bot),near=job&&dst(p,job)
  if(dst(p,chief)>199&&!this.bossActive&&!job?.far){
   if(dst(p,chief)>291){Object.assign(p,this.grid.nearest(chief.x,chief.y));this.fx('smoke',p,{c:SKY,r:16})}
   where=chief;target=null
  }
  let special=false
  // One helper per casualty. Prioritise humans, let others keep fighting.
  const assist=p.bot&&this.run?.ai
  const fallen=this.players.filter(v=>v.dead&&(assist?!v.disconnected&&!this.players.some(q=>q.hold?.rescue===v.id):dst(p,v)<170))
  const dead=fallen.sort((u,v)=>(assist&&Number(u.bot)-Number(v.bot))||dst(p,u)-dst(p,v))[0]
  if(dead&&(this.rescues>0||assist&&!this.bossActive)){
   where=dead;special=true
   if(dst(dead,p)<31){p.route=null;p.input={};this.interact(p,dead.id);return}
  }else{
   const through=p.roll>0&&this.meetHand(p)
   if(through){p.input={};this.dodge(p,through);return}
   for(let h of this.threats){
    if(h.hand)continue
    const spot=this.stand(p,h)
    if(spot){where=spot;special=true;continue}
    if(h.shape==='soak'){
     const lead=this.players.find(v=>v.id===h.follow)
     if(!lead)continue
     const help=this.players.find(v=>v!==lead&&live(v)&&v.bot&&(this.players.length<4||!this.lastSoak.includes(v.id)))||chief
     if(p===lead)where=help
     else if(p===help)where=lead
     else continue
     special=true
    }else if(h.bell&&h.follow===p.id&&this.t<h.freeze){
     const bell=this.point(h.bell);where=step(h,dir(h,bell),Math.min(83,dst(h,bell)))
     special=true
    }else if(h.safeList){
     where=h.safeList.slice().sort((x,y)=>dst(x,p)-dst(y,p))[0]
     special=true
    }else if(!special&&!h.support&&expose(p,h)&&h.end-this.t<.263&&p.roll>0){
     const dest=step(p,h.shape==='line'?dir(h,h.to)+1.57:dir(h,p),51)
     p.input={};this.dodge(p,dest);return
    }
   }
   if(this.z.id===14&&this.sync&&this.sync.end>this.t&&this.sync.who!==p.id){
    const altar=this.point(this.sync.id==='altarN'?'altarE':'altarN')
    where=altar;special=true
    if(dst(p,altar)<32)this.interact(p,altar.id)
   }
   if(this.z.id===7&&p.extra&&this.boss?.cast?.name==='熄灭日坛'){
    let b=this.points.find(q=>q.mark>this.t&&!q.used)
    if(b){where=b;special=true;if(dst(p,b)<29)this.interact(p,b.id)}
   }
  }
  // On the scripted floors they lend a hand wherever one is missing.
  if(!special&&!dead){
   if(job&&!(job.own&&target)&&(near>(job.hold??20)||!target)){
    if(job.use&&near<30&&!p.hold&&!(target&&!p.load)){this.interact(p,job.use,job.own);p.input={};return}
    if(near<205||p.load||job.far){where=job;special=near>(job.hold??20)&&(!target||!job.use||!!p.load)}
   }
  }
  p.input={run:special}
  if(!p.route?.length||this.t>p.botMove||special){
   p.route=dst(p,where)>10?this.grid.path(p,where):null;p.botMove=this.t+.42
  }
  if(p.hp/p.mhp<.54)this.potion(p)
  if(target&&!special&&dst(p,target)<p.stat.reach*U+24){
   const next=p.state.charge?undefined:[3,0,1,2].find(j=>(j!==3||target.boss||target.elite)&&!(p.cool[p.book[j]]>this.t)&&timely(this,p,p.book[j],target))
   if(next!==undefined){
    let aim=target
    if(p.hero===4&&(next===1||next===2)||MEND[p.book[next]]||MATE[p.book[next]])aim=this.players.filter(live).sort((u,v)=>u.hp/u.mhp-v.hp/v.mhp)[0]||p
    this.cast(p,next,at(aim))
   }
  }
 }
 /** On a large map a calm foe with no hero within WAKE stands still and
  * costs nothing; checked twice a second. A foe in a fight never sleeps. */
 asleep(v){
  if(v.aggro||v.cast||v.dash||v.boss)return v.sleeping=false
  if(this.t<v.sleepCheck)return v.sleeping
  v.sleepCheck=this.t+.5
  return v.sleeping=!this.players.some(p=>live(p)&&dst(p,v)<WAKE)
 }
 /** Where one of these marks wants a hero the computer runs. */
 stand(p,h,auto=q=>q.bot){return this.play?.stand?.(this,p,h,auto)||stand(this,p,h,auto)}
 /** Does this floor hold the blow back? (combat.js asks) */
 bars(p,how){return !!this.play?.bars?.(this,p,how)}
 separate(){
  const actors=this.mobs.filter(live).concat(this.players.filter(live))
  for(let i=0;i<actors.length;i++){
   const a=actors[i]
   if(a.dummy||a.jar||!a.aggro&&!a.player||a.cast||a.dash)continue
   for(let j=0;j<actors.length;j++){
    const b=actors[j]
    // Human players are only nudged apart from each other, so a party
    // standing on one spot fans out instead of rendering as one body.
    const human=a.player&&!a.bot
    if(i===j||b.dash||b.jar||human&&!b.player)continue
    const dx=a.x-b.x,dy=a.y-b.y
    const r=(a.player===b.player?.92:.74)*(a.radius+b.radius)
    if(Math.abs(dx)>r||Math.abs(dy)>r*S)continue
    const d=dst(a,b)
    if(d<r){
     const force=Math.min(human?.5:1.7,(r-d)*(human?.16:.29))
     if(d>.01)this.grid.move(a,dx/d*force,dy/d*force)
     else this.grid.move(a,i%2?1.1:-1,-.5)
    }
   }
  }
 }
 /** Half a floor down, and the floor done: a card each (never on a boss floor). */
 markFloor(){
  if(this.z.center||!lends(this.z)||this.clear||(this.world.frame+this.init)%10)return
  const packs=this.z.packs.filter(g=>!g.held)
  if(!this.flags.markHalf&&packs.length>3&&packs.filter(g=>!this.groupAlive(g.id)).length>=packs.length/2){this.flags.markHalf=true;oweMarks(this)}
  if(!this.flags.markDone&&this.ready()){this.flags.markDone=true;oweMarks(this)}
 }
 waiting(){
  // Bots can neither keep a disconnected raid running nor replace a human
  // who hasn't reconnected yet. A deliberate exit keeps the original size.
  if(this.run?.ai&&!this.clear)return !this.players.some(q=>!q.bot&&!q.disconnected)||this.players.some(q=>!q.bot&&q.disconnected)
  return !!(this.run&&this.z.party&&!this.clear&&this.players.filter(p=>!p.disconnected).length<(soloRaid(this.z.region)&&this.players.length===1?1:2))
 }
 tick(dt){
  if(this.waiting())return
  if(lends(this.z)||this.players.some(p=>p.marks)){this.markFloor();tickMarks(this);if(choosing(this))return}
  this.t+=dt
  if(this.run&&!this.clear&&!this.z.arena)this.run.elapsed+=dt
  if(this.reviveAt){if(this.t>=this.reviveAt)this.resetBoss();return}
  this.drainActions()
  this.tickFields(dt)
  if(!(this.bondAt>this.t)){this.bondAt=this.t+1;this.checkBonds()}
  for(const q of [...this.players]){
   if(q.scene!==this)continue
   if(q.dead&&this.t-q.down>7&&!this.z.dungeon)this.interact(q)
   if(!q.bot&&(this.world.frame+q.id)%15===0){this.checkGuide(q);this.checkQuests(q)}
   if(this.z.sites&&!q.bot&&!q.dead&&(this.world.frame+q.id)%10===0)this.explore(q)
   this.tickPlayer(q,dt)
   if(this.law==='stand'){const k=q.footing;if(!k||k.g!==this||dst(k,q)>3)q.footing={g:this,x:q.x,y:q.y,at:this.t}}
   // Where everyone walked the last three seconds, for 昨日之影.
   if(this.z.id===7&&this.run?.solo&&!this.clear){
    q.trail.push({...at(q),t:this.t})
    while(q.trail.length>1&&q.trail[1].t<=this.t-3)q.trail.shift()
   }
   if((this.z.id===42||this.z.id===43)&&(this.world.frame+q.id)%4===0)q.trail=[...q.trail||[],at(q)].slice(-20)
  }
  for(let pet of this.pets)this.tickPet(pet,dt)
  this.pets=this.pets.filter(live)
  if(!this.clear)for(const v of this.mobs){
   if(v.dead&&this.t-v.deadAt>2.25)v.gone=true
   else if(v.runs&&live(v))flee(this,v,dt)
   else if(this.z.big&&this.asleep(v))v.speed=0
   else this.tickMob(v,dt)
  }
  this.mobs=this.mobs.filter(v=>!v.gone)
  this.separate();this.tickScript(dt);this.tickSurge();this.tickRoads(dt)
  this.threats=this.threats.filter(h=>h.end>this.t)
 }
}
const extra={18:'w18',19:'w19'}
// The two extra hunting grounds are reached through the port.
const roads=(z,to)=>{
 if(extra[to]&&z!==8)return roads(z,8)
 if(extra[z])return 'home'
 return ({1:{8:'port',5:'sea',20:'root'},5:{1:'road',8:'home',22:'archive',40:'isles'},40:{8:'port',5:'sea',52:'snow'},52:{8:'port',40:'isles',53:'sands',54:'inn',57:'belfry4'},53:{8:'port',52:'snow',61:'market',64:'belfry5'},8:{1:'camp',5:'camp',...extra}})[z]?.[to]||null
}
const ground=id=>zones[id]?.base??zones[id]?.under??id,floor=id=>zones[id]?.depth||1
/** The gate to take from zone z toward zone to, layers included. */
const gateTo=(z,to)=>{
 if(ground(z)!==ground(to))return floor(z)>1?'up':roads(z,ground(to))
 return floor(to)>floor(z)?'down':floor(to)<floor(z)?'up':null
}
/** Where to hunt at this level: a ground whose band suits it, staying put if close. */
const huntingGround=(lv,here)=>{
 const need=id=>zones[id].minLevel??(floor(id)>1?bands[id][0]:levels[zones[id].region])
 const miss=id=>{const [a,b]=bands[id];return lv<a||lv>b?99:Math.abs(lv-(a+b)/2)}
 const open=[1,5,18,19,40,52,53,...layers].filter(id=>lv>=need(id)&&!barred(zones[id]))
 const best=open.reduce((u,v)=>miss(v)<miss(u)?v:u)
 return bands[here]&&open.includes(here)&&miss(here)<=miss(best)+1.5?here:best
}
const beastName=id=>({4:'荆冠鹿王',6:'无面馆长',3:'守钟巨像',7:'蚀日古龙',43:'无名更夫',47:'第八守钟人',51:'判钟人',56:'雪夜掌柜',60:'哑钟守',63:'收钟人',67:'沙时守'})[id]

