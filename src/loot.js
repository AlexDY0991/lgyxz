import {passed} from './tales/list.js'
import {lookSlots,pattern,collected} from './livery.js'
/**
 * Account progression and settlement. No browser objects, no networking.
 * This module is also run by the room host. Transactions operate on the
 * server's own copy of a profile. All instance IDs are allocated there.
 */
import {heroes,learned,clamp,dungeons,isRaid,clearKey,LEVEL_CAP,FREE_LEVEL,MASTERY_LV,nameRE,cleanHeroName} from './core.js'
import {wearError,fitLegacy,itemTier,SLOTS,QUALITY,QCOLOR,itemName,itemIcon,makeItem,rerollExtras,awaits,sumGear,worth,mainStat,MAX_UP,UP_STEP,upCost,salvageDust,sellGold,REROLL_STONES,rerollGold,DROPS,rollRank,SET_SLOT,SET_CHANCE,PITY,setsFor,finder,ascend,ascendTo,ascendCost} from './gear.js'
import {gemAction,noGems,bareInlay} from './gems.js'
import {echoPay} from './echo.js'
import {applyTalents,noTalents,talentBar,talentUsed,talentReset,TALENTS} from './talents.js'
import spec from './design.json' with {type:'json'}
/** Levels come mostly from hunting: about five hours of steady farming
 * from 1 to 20. The table extends itself when LEVEL_CAP is raised. */
export const MAX_LEVEL=LEVEL_CAP
export const MAX_POTIONS=3,POTION_CD=25
const remedies={
 1:{name:'赤露散',percent:20,gold:3},
 8:{name:'赤露饮',percent:25,gold:8},
 15:{name:'赤露丹',percent:30,gold:15},
 20:{name:'赤露灵髓',percent:35,gold:20},
 30:{name:'碧落散',percent:37,gold:30},
 40:{name:'碧落丹',percent:39,gold:42},
 50:{name:'九天露',percent:42,gold:56},
 60:{name:'九天灵髓',percent:45,gold:72}
}
/** The level a potion is sold from. */
export const remedyTier=lv=>+Object.keys(remedies).findLast(n=>n<=lv)||1
export const remedy=lv=>remedies[remedyTier(lv)]
/** Experience for one ordinary kill of a level L foe. Elites give five. */
export const killXp=L=>10+4*L
/** Between chapters three and four (levels 11-15) hunting and dungeons pay
 * half as much again: about an hour instead of an hour and a half. */
export const brisk=lv=>lv>10&&lv<16?1.5:1
/** What a dungeon counts in; even, so that half of it is whole. */
export const purse=lv=>2*Math.round(killXp(lv)*brisk(lv)/2)
/** Minutes of hunting a level n hero should need to reach n+1. */
const pace=n=>2+1.4*n
export const levelNeed=n=>Math.round(19*killXp(n)*pace(n)/10)*10
const ladder=[0,0]
for(let n=1;n<MAX_LEVEL;n++)ladder[n+1]=ladder[n]+levelNeed(n)
export const required=n=>ladder[clamp(n,1,MAX_LEVEL)]
export const cap=required(MAX_LEVEL)
/** 月卡. `card` is set by the host for as long as it runs and is never read
 * from a save. `reach` is the level that opens doors, `full` whether hunting
 * still raises the hero, `toll` whether only the card is missing. */
const paid=p=>!!p.card||p.trial||MAX_LEVEL<=FREE_LEVEL
export const reach=p=>paid(p)?level(p):Math.min(level(p),FREE_LEVEL)
export const full=p=>level(p)>=(paid(p)?MAX_LEVEL:FREE_LEVEL)
export const toll=(p,need)=>need>FREE_LEVEL&&!paid(p)&&level(p)>=FREE_LEVEL
export const level=p=>{let n=1;while(n<MAX_LEVEL&&p.xp>=ladder[n+1])n++;return n}
/** Saves from before the hunting curve keep their level and progress. */
export function migrateXp(xp){
 const old=n=>50*n*(n-1),lv=Math.min(20,Math.floor((1+Math.sqrt(1+.08*xp))*.5))
 if(lv>=20)return required(20)
 const part=(xp-old(lv))/(old(lv+1)-old(lv))
 return Math.round(required(lv)+clamp(part,0,.999)*levelNeed(lv))
}
// The story pays roughly an eighth of the climb; the rest is hunting.
// The three bells of the field pay a share each as they are mended.
export const BELL_XP=1000
const storyXp=[700,4000-3*BELL_XP,6000,7000,8000,6000,3000]
export const mainQuest=spec.xp.map((q,i)=>{const r=[...q];r[3]=storyXp[i];return r})
/** What each step of the main story asks, in plain words (tracker and journal). */
export const questLines=['熟悉战斗：到演武场试招，或去钟鸣原野打一场','修好钟鸣原野的三座钟铃，击败铁背蟹和鸣风鹿','通关副本「棘冠兽穴」','在坠星海崖点亮星灯，击败碎晶翼兽','通关副本「倒影书库」','封住坠星海崖的两处星隙','回云冠港，到演武场交付最后一块钟片']
export const ranks=QUALITY
export const rarity=QCOLOR
export const slotNames=SLOTS
export const ownSkills=n=>heroes[n-1].skills.map(s=>s.id)
export const active=p=>p.books[p.hero-1]
export const findItem=(p,uid)=>p.bag.find(t=>t.uid===uid)
export const worn=(p,s)=>findItem(p,p.equip[s])
export const gearName=itemName
export const gearLine=t=>t?itemName(t)+' · '+t.lv+' 级':'空位'
export const gearIcon=itemIcon
/** Forging all seven slots lights up the hero: ice at +10, golden fire at
 * +15. Everybody on the map sees it; it changes no number. */
export const AURA=[null,{at:10,name:'冰辉',c:'#7fd8ff'},{at:15,name:'金焰',c:'#ffb347'}]
export const lowest=p=>p.equip.every(Boolean)?Math.min(...p.up):0
export const aura=p=>{const n=lowest(p);return n>=AURA[2].at?2:n>=AURA[1].at?1:0}
export const auraLine=p=>['全身 +10 点亮冰辉，+15 点亮金焰 · 现在最低 +'+lowest(p),'冰辉已点亮 · 全身 +15 换成金焰 · 现在最低 +'+lowest(p),'金焰已点亮'][aura(p)]
export const slots=p=>p.equip.map((uid,i)=>worn(p,i))
export const itemLevel=t=>t.lv
export {MAX_UP,UP_STEP,upCost,salvageDust,sellGold}
/** The vendor's 改名卡. */
export const RENAME_GOLD=1000
/** Vendor price of a green (tier 0) or blue (tier 1) piece at level lv. */
export function price(tier,lv){
 const n=itemTier(lv)===4?2:itemTier(lv) // a first purchase stays cheap
 return tier?[80+30*n,4+Math.floor(n/2)]:[20+10*n,0]
}
/** Whether t would be an improvement over what is worn in its slot. */
export const better=(p,t)=>!wearError(p.hero,level(p),t)&&!p.equip.includes(t.uid)&&worth(p.hero,t,p.up[t.slot])>worth(p.hero,worn(p,t.slot),p.up[t.slot])+.5
/** Skill points: one per level from 2. Q W E reach level 10, R level 5. */
export const SKILL_CAP=[9,9,9,4],SKILL_STEP=.08,SKILL_CD=.02
export const pointsLeft=p=>level(p)-1-(p.pts||[]).reduce((a,b)=>a+b,0)
export const resetCost=p=>30*level(p)
export function stats(p){
 const s=sumGear(p.hero,level(p),slots(p),p.up,p.inlay)
 s.pts=(p.pts||[0,0,0,0]).slice()
 // Combat reads rank: points plus skill-level affixes, which may pass the cap.
 s.rank=s.skill.map((n,i)=>n+s.pts[i])
 return applyTalents(s,p.talent)
}
export function createProfile(hero=1,trial=false,name='',trialLevel=MAX_LEVEL){
 const p={version:4,gearV:2,v:1,hero,trial,name,
  xp:trial?required(trialLevel):0,gold:trial?2400:0,dust:trial?150:0,stone:trial?20:0,forgeStone:0,potions:MAX_POTIONS,learn:trial?learned.map(s=>s.id):[],fix:[0,0,0,0],quest:trial?127:0,tasks:[],wins:dungeons.map(()=>0),lastWhale:0,
  curve:2,counts:{},up:Array(7).fill(0),pts:trial?[5,5,5,4]:[0,0,0,0],serial:0,bag:[],equip:Array(7).fill(0),evil:0,
  books:heroes.map((h,i)=>ownSkills(i+1)),sets:heroes.map(()=>[null,null]),dye:0,dyes:[0],daily:null,bounty:0,chests:[],seen:[],journal:[],pos:{zone:1,x:1700,y:2190,m:1},best:{},dry:{},flags:{},duration:0,talent:noTalents(),echo:{},tower:null,vigil:null,gems:noGems(),inlay:bareInlay()}
 for(let j=0;j<7;j++){
  const t=addItem(p,trial?3:0,j,-1,()=>j%4/4+.02,trial?trialLevel:1)
  // Practice heroes wear gear that suits them.
  if(trial)for(const a of [...t.fx,...t.ex])if(a[0]==='str'||a[0]==='int')a[0]=mainStat(hero)
  p.equip[j]=t.uid
 }
 return p
}
export function touch(p){p.v=(p.v+1)&0x7fffffff}
/** First steps: teach the keys, the vendor, the forge and hunting.
 * New heroes start on the high road, next to the first pack. */
const count=(p,k)=>p.counts?.[k]||0
export const guide=[
 {id:'g1',title:'施放 3 次技能',hunt:true,hint:'使用任意主动技能',done:p=>count(p,'casts')>=3,xp:200,gold:20},
 {id:'g2',title:'翻滚一次',hint:'翻滚期间可躲避伤害',done:p=>count(p,'rolls')>=1,xp:150,gold:20},
 {id:'g3',title:'击败 10 只怪物',hint:'精英怪提供额外经验',done:p=>count(p,'kills')>=10,xp:400,gold:40,zone:1},
 {id:'g4',title:'去红绫那儿挑件装备',hint:'“外头不太平，挑件合身的再走。”',done:p=>count(p,'buys')>=1,xp:200,gold:10,zone:8,at:'merchant'},
 {id:'g5',title:'换上新装备',hint:'打开背包，换上刚买的那件',done:p=>count(p,'equips')>=1,xp:150,gold:30},
 {id:'g6',title:'请老铁敲一锤',hint:'“拿来，我让它长点脾气。” 换装备也不会白敲',done:p=>count(p,'ups')>=1,xp:200,gold:30,zone:8,at:'smith'},
 {id:'g7',title:'去找阿芯',hint:'城门口点灯的孩子，有话要跟你说',done:p=>passed(p,'luna')||level(p)>=5,xp:0,gold:60,zone:8,at:'wick'}
]
export const guideStep=p=>guide.find(s=>!p.tasks.includes(s.id))
/** Running counts the tutorial reads (kills, rolls, purchases...). */
export const tallies=['kills','rolls','casts','buys','ups','equips','arena','arenaWin','trio','trioWin']
// No touch(): counting alone should not resend the profile.
export function tally(p,k,n=1){p.counts[k]=Math.min(1e9,(p.counts[k]||0)+n)}
export function record(p,title,line,icon='g15'){
 p.journal.unshift({title,line,icon});p.journal.length=Math.min(p.journal.length,48);touch(p)
}
export function grant(p,xp=0,gold=0,dust=0){
 p.xp=paid(p)?Math.min(cap,p.xp+xp):Math.max(p.xp,Math.min(required(FREE_LEVEL),p.xp+xp));p.gold+=gold;p.dust+=dust;touch(p)
}
export function milestone(p,i){
 if(p.quest&(1<<i))return null
 p.quest|=1<<i
 let [title,desc,,xp,gold,dust]=mainQuest[i]
 const start=p.xp
 grant(p,xp,gold,dust)
 xp=p.xp-start
 const line=xp+' 经验 · '+gold+' 金'+(dust?' · '+dust+' 星尘':'')
 record(p,'钟片 '+(i+1)+' / '+title,line,'g15')
 return {title,line,xp,gold,dust}
}
export function finish(p,k){
 if(p.tasks.includes(k))return false
 p.tasks.push(k);touch(p);return true
}
// Existing saves retain all previously learned abilities.
export const studyLevel=(hero,id)=>id===heroes[hero-1]?.mastery?.id?MASTERY_LV:[8,15,20][heroes[hero-1]?.electives.indexOf(id)]
export function studied(p,id,hero=p.hero){
 const n=studyLevel(hero,id)
 return p.learn.includes(id)||(n!==undefined&&level(p)>=n)
}
export function studyHint(p,id){
 if(!p)return '按角色定位与等级解锁'
 if(studied(p,id))return '已解锁'
 const n=studyLevel(p.hero,id)
 return n?n+' 级解锁':'其他职业'
}
export const bagFull=p=>p.bag.filter(t=>t.page===0).length>=36
export function addItem(p,rank,slot,set=-1,rng=Math.random,lv=MAX_LEVEL){
 return receiveItem(p,makeItem(rank,slot,lv,rng,set??-1,p.hero))
}
export function receiveItem(p,item){
 const t={...item,uid:++p.serial,page:bagFull(p)?2:0}
 p.bag.push(t);touch(p)
 return t
}
/** The account warehouse, shared by all its characters. Pieces get a new
 * id on each side so the two numbering schemes never collide. */
export function bankAction(p,bank,c){
 if(!bank)return
 const BANK=90
 let result=''
 switch(c.op){
 case 'deposit':{
  const t=findItem(p,c.uid)
  if(!t)return
  const why=protectedBy(p,t)
  if(why)return why
  if(bank.items.length>=BANK)return '仓库已满'
  p.bag=p.bag.filter(a=>a!==t)
  const {page,...rest}=t
  bank.items.push({...rest,uid:++bank.serial})
  result='存入仓库 · '+gearName(t);break
 }
 case 'withdraw':{
  const t=bank.items.find(a=>a.uid===c.uid)
  if(!t)return
  if(bagFull(p))return '背包已满'
  bank.items=bank.items.filter(a=>a!==t)
  p.bag.push(fitLegacy({...t,uid:++p.serial,page:0},p.hero))
  result='取出 · '+gearName(t);break
 }
 case 'bankGold':{
  const n=Math.trunc(Number(c.amount))
  if(!Number.isSafeInteger(n)||!n)return
  if(n>0){if(p.gold<n)return '金币不足';p.gold-=n;bank.gold+=n;result='存入 '+n+' 金'}
  else{if(bank.gold<-n)return '仓库金币不足';bank.gold+=n;p.gold-=n;result='取出 '+(-n)+' 金'}
  break
 }
 case 'depositMany':{
  const picked=pickMany(p.bag,c.uids),ok=picked.filter(t=>!protectedBy(p,t))
  const moved=ok.slice(0,Math.max(0,BANK-bank.items.length))
  if(!moved.length)return !ok.length?(picked.length?'选中的装备已上锁或正在使用':undefined):'仓库已满'
  p.bag=p.bag.filter(a=>!moved.includes(a))
  for(const t of moved){const {page,...rest}=t;bank.items.push({...rest,uid:++bank.serial})}
  result='存入仓库 '+moved.length+' 件'+(moved.length<picked.length?' · '+(picked.length-moved.length)+' 件未存（上锁、使用中或仓库已满）':'');break
 }
 case 'withdrawMany':{
  const picked=pickMany(bank.items,c.uids),moved=picked.slice(0,Math.max(0,36-p.bag.filter(t=>t.page===0).length))
  if(!moved.length)return picked.length?'背包已满':undefined
  bank.items=bank.items.filter(a=>!moved.includes(a))
  for(const t of moved)p.bag.push(fitLegacy({...t,uid:++p.serial,page:0},p.hero))
  result='取出 '+moved.length+' 件'+(moved.length<picked.length?' · 背包已满':'');break
 }
 case 'bankDismantle':{
  const picked=pickMany(bank.items,c.uids),junk=picked.filter(t=>!t.lock)
  if(!junk.length)return picked.length?'选中的装备已上锁':undefined
  const dust=junk.reduce((n,t)=>n+salvageDust(t),0)
  p.dust+=dust;bank.items=bank.items.filter(t=>!junk.includes(t))
  result='拆解仓库里 '+junk.length+' 件 · '+dust+' 星尘';break
 }
 case 'bankSell':{
  const picked=pickMany(bank.items,c.uids),sold=picked.filter(t=>!t.lock)
  if(!sold.length)return picked.length?'选中的装备已上锁':undefined
  const gold=sold.reduce((n,t)=>n+sellGold(t),0)
  p.gold+=gold;bank.items=bank.items.filter(t=>!sold.includes(t))
  result='卖出仓库里 '+sold.length+' 件 · '+gold+' 金';break
 }
 case 'bankLock':{
  const picked=pickMany(bank.items,c.uids)
  if(!picked.length)return
  for(const t of picked)t.lock=!!c.lock
  result=(c.lock?'已上锁 ':'已解锁 ')+picked.length+' 件';break
 }
 case 'bankSort':
  bank.items.sort(gearOrder);result='仓库已整理';break
 default:return
 }
 bank.v=(bank.v||0)+1;touch(p)
 return result
}
export function legal(p,n,ids,training=false){
 if(!Array.isArray(ids)||ids.length!==4||new Set(ids).size!==4)return false
 const home=ownSkills(n),own=heroes[n-1].mastery?.id
 if(!ids.slice(0,3).some(k=>k===own||home.slice(0,3).includes(k)))return false
 return ids.every((k,j)=>{
  if(typeof k!=='string')return false
  if(k==='T01')return training&&j<3&&!!own&&ids.includes(own)
  if(home.includes(k))return (home[3]===k)===(j===3)
  if(!training&&!studied(p,k,n))return false
  return k===own?j<3:learned.some(s=>s.id===k&&(s.slot==='终极')===(j===3))
 })
}
/** Items named by a list of uids (at most a full warehouse). */
export const pickMany=(list,uids)=>{
 if(!Array.isArray(uids))return []
 const want=new Set(uids.slice(0,120).filter(Number.isSafeInteger))
 return list.filter(t=>want.has(t.uid))
}
export const gearOrder=(a,b)=>a.slot-b.slot||b.rank-a.rank||(b.set>=0)-(a.set>=0)||b.lv-a.lv||a.uid-b.uid
export function protectedBy(p,t){
 if(t.lock)return '装备已上锁'
 if(p.equip.includes(t.uid))return '请先卸下'
 if(p.sets.some(book=>book.some(a=>a?.equip.includes(t.uid))))return '预设正在使用'
 return ''
}
export function imprintError(p,t){
 const i=lookSlots.indexOf(t?.slot)
 if(i<0||t.page!==0)return '请选择背包里的武器或衣服'
 return protectedBy(p,t)||wearError(p.hero,level(p),t)||(collected(p,i,pattern(t))?'同款已收录，无需消耗装备':'')
}
export function spend(p,g,d){
 if(p.gold<g||p.dust<d)return false
 p.gold-=g;p.dust-=d;touch(p)
 return true
}
export function gearAction(p,c,rng=Math.random){
 if(/^gem/.test(c.op)){
  const [done,text]=gemAction(p,c,level(p))
  if(done)touch(p)
  return text
 }
 const i=c.i,t=findItem(p,c.uid),valid=Number.isInteger(i)
 let result=''
 switch(c.op){
 case 'book':
  if(!legal(p,p.hero,c.ids))return '请选已解锁招式，保留本职普通技，终极技放末格'
  p.books[p.hero-1]=c.ids.slice();result='已装配新招式';break
 case 'preset':
  if(![0,1].includes(i)||level(p)<20)return '20 级后开放双预设'
  p.sets[p.hero-1][i]={ids:[...active(p)],equip:[...p.equip]};result='已记下这套招式和装备';break
 case 'clear':
  if(![0,1].includes(i))return
  p.sets[p.hero-1][i]=null;result='预设已清空';break
 case 'load':{
  if(![0,1].includes(i))return
  let saved=p.sets[p.hero-1][i]
  if(!saved||!legal(p,p.hero,saved.ids))return
  for(const [slot,id] of saved.equip.entries()){
   if(!id)continue
   const item=findItem(p,id)
   if(!item||item.slot!==slot||item.page!==0)return '预设装备不在背包里'
   const error=wearError(p.hero,level(p),item)
   if(error)return error
  }
  p.books[p.hero-1]=[...saved.ids];p.equip=[...saved.equip];result='已换上整套预设';break
 }
 case 'equip':
  if(!t||t.page===2)return
  if(p.equip[t.slot]!==t.uid&&wearError(p.hero,level(p),t))return wearError(p.hero,level(p),t)
  p.equip[t.slot]=p.equip[t.slot]===t.uid?0:t.uid
  if(p.equip[t.slot])tally(p,'equips')
  result=p.equip[t.slot]?'已装备 '+gearName(t):'已卸下 '+gearName(t);break
 case 'lock':
  if(!t)return
  t.lock=!t.lock;result=t.lock?'已上锁':'已解锁';break
 case 'store':{
  // Collect a piece from the overflow shelf into the backpack.
  if(!t||t.page!==2)return
  if(bagFull(p))return '背包已满'
  t.page=0;result='取入背包';break
 }
 case 'dismantle':
  if(!t)return
  if(protectedBy(p,t))return protectedBy(p,t)
  p.dust+=salvageDust(t);p.bag=p.bag.filter(a=>a!==t)
  result='拆解 '+gearName(t)+' · '+salvageDust(t)+' 星尘';break
 case 'salvage':{
  // Everything unlocked and unused in the backpack of the chosen qualities
  // (white and green when none are named).
  const want=Array.isArray(c.ranks)?c.ranks.filter(r=>Number.isInteger(r)&&r>=0&&r<=4):[0,1]
  const junk=p.bag.filter(t=>t.page===0&&want.includes(t.rank)&&!protectedBy(p,t))
  if(!junk.length)return '背包里没有可拆的'+want.map(r=>ranks[r]).join('、')+'装备'
  const dust=junk.reduce((n,t)=>n+salvageDust(t),0)
  p.dust+=dust;p.bag=p.bag.filter(t=>!junk.includes(t))
  result='拆解 '+junk.length+' 件 · '+dust+' 星尘';break
 }
 case 'dismantleMany':{
  const picked=pickMany(p.bag,c.uids),junk=picked.filter(t=>!protectedBy(p,t))
  if(!junk.length)return picked.length?'选中的装备已上锁或正在使用':undefined
  const dust=junk.reduce((n,t)=>n+salvageDust(t),0)
  p.dust+=dust;p.bag=p.bag.filter(t=>!junk.includes(t))
  result='拆解 '+junk.length+' 件 · '+dust+' 星尘'+(picked.length>junk.length?' · '+(picked.length-junk.length)+' 件上锁或使用中未拆':'');break
 }
 case 'sell':{
  const picked=pickMany(p.bag,c.uids),sold=picked.filter(t=>!protectedBy(p,t))
  if(!sold.length)return picked.length?'选中的装备已上锁或正在使用':undefined
  const gold=sold.reduce((n,t)=>n+sellGold(t),0)
  p.gold+=gold;p.bag=p.bag.filter(t=>!sold.includes(t))
  result='卖给红绫 '+(sold.length>1?sold.length+' 件':gearName(sold[0]))+' · '+gold+' 金'+(picked.length>sold.length?' · '+(picked.length-sold.length)+' 件上锁或使用中未卖':'');break
 }
 case 'lockMany':{
  const picked=pickMany(p.bag,c.uids)
  if(!picked.length)return
  for(const t of picked)t.lock=!!c.lock
  result=(c.lock?'已上锁 ':'已解锁 ')+picked.length+' 件';break
 }
 case 'sort':
  // Backpack and overflow shelf: by slot, then quality, then level.
  p.bag.sort(gearOrder);result='背包已整理';break
 case 'upgrade':{
  if(!valid||i<0||i>6)return
  if(p.up[i]>=MAX_UP)return '已强化至顶级'
  if(c.target!==undefined&&c.target!==p.up[i]+1)return '强化等级已变化，请重新确认消耗'
  const [g,d,stones,chance]=upCost(p.up[i]+1)
  if(p.forgeStone<stones)return '需要 '+stones+' 颗强化石 · 精英和副本首领掉落'
  if(!spend(p,g,d))return '金币或星尘不足'
  p.forgeStone-=stones
  if(chance<100&&rng()*100>=chance)return '强化失败 · '+slotNames[i]+' +'+p.up[i]+' · 材料已消耗'
  const was=aura(p)
  p.up[i]++;tally(p,'ups');result='强化成功 · '+slotNames[i]+' +'+p.up[i]+(aura(p)>was?' · 全身 +'+AURA[aura(p)].at+'，点亮'+AURA[aura(p)].name:'');break
 }
 case 'skillUp':{
  if(!valid||i<0||i>3)return
  if(pointsLeft(p)<=0)return '没有剩余技能点，升级可得'
  if(p.pts[i]>=SKILL_CAP[i])return i===3?'终极技能最高 5 级':'普通技能最高 10 级'
  p.pts[i]+=c.all===true?Math.min(pointsLeft(p),SKILL_CAP[i]-p.pts[i]):1;result='技能升到 '+(p.pts[i]+1)+' 级';break
 }
 case 'skillReset':{
  if(!p.pts.some(Boolean))return '还没有分配技能点'
  const g=resetCost(p)
  if(!spend(p,g,0))return '重置需要 '+g+' 金'
  p.pts=[0,0,0,0];result='技能点已全部返还';break
 }
 case 'talent':{
  const why=talentBar(p.talent,i,level(p))
  if(why)return why
  p.talent[i]++;result='天赋「'+TALENTS[i].name+'」'+p.talent[i]+' / 2';break
 }
 case 'talentReset':{
  if(!talentUsed(p.talent))return '还没有点过天赋'
  const g=talentReset(level(p))
  if(!spend(p,g,0))return '重置需要 '+g+' 金'
  p.talent=noTalents();result='天赋点已全部返还';break
 }
 case 'ascend':{
  if(!t)return
  const to=ascendTo(t,level(p))
  if(to<=t.lv)return t.rank<3?'史诗以上的装备才能升阶':'现在的等级还不能升得更高'
  if(c.to!==undefined&&c.to!==to)return '等级已变化，请重新确认消耗'
  const [g,d,n]=ascendCost(t,to)
  if(p.forgeStone<n)return '需要 '+n+' 颗强化石'
  if(!spend(p,g,d))return '金币或星尘不足'
  p.forgeStone-=n;ascend(t,to);result='升阶完成 · '+gearName(t)+' · '+to+' 级';break
 }
 case 'reroll':{
  // The 洗炼师 rerolls every extra line; fixed lines never change.
  if(!t)return
  const n=REROLL_STONES[t.rank],g=rerollGold(t)
  if(p.stone<n)return '需要 '+n+' 颗洗炼石，打怪掉落'
  if(!spend(p,g,0))return '需要 '+g+' 金'
  p.stone-=n;{const fresh=awaits(t);rerollExtras(t,rng,p.hero);result='洗炼完成 · '+gearName(t)+(fresh?' · 获得传说特效':'')}break
 }
 // Retired. A page opened before the update may still ask for it.
 case 'dye':return '披风换色已取消，花费已退回'
 case 'buy':{
  // The port vendor sells a fresh piece at your level for any slot.
  const tier=c.tier===1?1:0,lv=level(p),[g,d]=price(tier,lv)
  if(!valid||i<0||i>6)return
  if(tier&&lv<10)return '10 级后出售精良装备'
  if(bagFull(p))return '背包已满，先拆解一些'
  if(!spend(p,g,d))return '金币或星尘不足'
  const t=addItem(p,tier?2:1,i,-1,Math.random,lv)
  tally(p,'buys');result='已购买 · '+gearLine(t);break
 }
 case 'stock':{
  const missing=MAX_POTIONS-p.potions
  if(!missing)return '血药已满'
  const n=c.fill===true?missing:1,med=remedy(level(p))
  if(!spend(p,n*med.gold,0))return '金币不足'
  p.potions+=n
  return med.name+' ×'+n+'  ·  '+p.potions+' / '+MAX_POTIONS
 }
 // 改名卡: used the moment it is bought. The world has checked the name is free.
 case 'rename':{
  const name=cleanHeroName(c.name)
  if(p.trial)return '试玩角色不能改名'
  if(!nameRE.test(name))return '名字需要 2–8 个汉字、字母或数字'
  if(name===p.name)return '和现在的名字一样'
  if(!spend(p,RENAME_GOLD,0))return '需要 '+RENAME_GOLD+' 金'
  p.name=name;result='改名成功 · 现在叫「'+name+'」';break
 }
 case 'firework':
  if(!spend(p,75,0))return '需要 75 金'
  result='庆典烟花';break
 default:return
 }
 touch(p)
 return result
}
const pick=(list,rng)=>list[Math.min(list.length-1,Math.floor(rng()*list.length))]
/** The guaranteed piece: of the set this hero is furthest along with, and a
 * slot still missing where the dungeon has one. */
function owed(p,i,ilv,floor,rng){
 const place=dungeons[i].id
 const has=(s,k)=>p.bag.some(t=>t.set===s&&t.slot===k&&!wearError(p.hero,ilv,t))
 const options=setsFor(p.hero,floor,place).flatMap(s=>{
  const n=[0,2,3,4].filter(k=>has(s,k)).length
  return SET_SLOT[i].map(k=>({s,k,worth:(has(s,k)?0:10)+n}))
 })
 const best=Math.max(...options.map(o=>o.worth)),o=pick(options.filter(o=>o.worth===best),rng)
 return makeItem(4,o.k,ilv,rng,o.s,p.hero)
}
/** How close the guarantee is, for the dungeon page and the spoils. */
export const pityText=(p,i)=>{
 const n=p.dry?.[dungeons[i].id]||0
 return n>=PITY?'套装保底：下次必出本职业的':'套装保底：已打 '+n+' / '+PITY+' 次'
}
/** One victory: the final boss always gives a purple or orange piece,
 * a separate roll may add this dungeon's set piece, plus reroll stones.
 * alone: nobody to share with. A team throws dice for the set piece, so there
 * the count towards the guarantee keeps running. */
export function settle(p,i,rng=Math.random,seconds=0,alone=true,echo=0,solo=false,progress,ai=0,week=false){
 const start=p.xp
 const d=dungeons[i],first=p.wins[i]===0,raid=isRaid(i),table=raid?DROPS.raid:DROPS.solo
 const q=i<2?milestone(p,2+i*2):null,lv=level(p),floor=parseInt(d.level)||1,pay=echoPay(echo)
 const gold=q?.gold??Math.round(d.gold*pay.share),dust=q?.dust??Math.round(d.dust*pay.share)
 if(!q)grant(p,0,gold,dust)
 // A repeat clear below the cap is worth about two minutes of hunting.
 const mobXp=progress?.paid||0
 if(!q&&!full(p))grant(p,Math.max(0,(progress?.unit??purse(lv))*25-mobXp))
 const xp=p.xp-start
 p.wins[i]++
 const key=clearKey(d.id,solo,ai),best=p.best[key]
 if(seconds&&!week&&(!best||seconds<best))p.best[key]=Math.ceil(seconds)
 // Past level 30 an old dungeon only keeps up with its heroes through 共鸣.
 const ilv=Math.max(echo||week?lv:Math.min(lv,Math.max(30,floor+9)),floor)
 const rank=rollRank(table,rng),prize=makeItem(echo&&rank===3&&rng()<pay.orange?4:rank,Math.floor(rng()*7),ilv,rng,-1,finder(p.hero,rng))
 const owner=finder(p.hero,rng)
 const dry=p.dry[d.id]||0,pity=dry>=PITY
 const rel=pity?owed(p,i,ilv,floor,rng):rng()<SET_CHANCE[i]*pay.set?makeItem(4,pick(SET_SLOT[i],rng),ilv,rng,pick(setsFor(owner,floor,d.id),rng),owner):null
 const mine=rel&&setsFor(p.hero,floor,d.id).includes(rel.set)&&!wearError(p.hero,ilv,rel)
 p.dry[d.id]=pity||mine&&alone?0:Math.min(PITY,dry+1)
 const forgeStone=(rng()<table.forge?table.amount:0)+pay.forge
 const step=echo>(p.echo[d.id]||0);if(step)p.echo[d.id]=echo
 const gain={idx:i,first,solo,...(ai?{ai}:{}),xp,mobXp,capped:p.xp>=cap,gold,dust,...(echo?{echo,step}:{}),stone:table.stone,forgeStone,prize,rel,pity,seconds:Math.round(seconds),high:true}
 record(p,d.name+(echo?' · 共鸣 '+echo:'')+' · 第 '+p.wins[i]+' 胜','掉落 '+gearName(prize)+(rel?(pity?' · 保底套装 ':' · 套装 ')+gearName(rel):'')+' · 洗炼石 ×'+table.stone+(forgeStone?' · 强化石 ×'+forgeStone:'')+'  /  '+gain.gold+' 金',gearIcon(rel||prize))
 return gain
}
