import {passed} from './tales/list.js'
import {lookSlots,pattern,collected} from './livery.js'
import {heroes,learned,clamp,dungeons,isRaid,clearKey,LEVEL_CAP,FREE_LEVEL,MASTERY_LV,nameRE,cleanHeroName,kitOf} from './core.js'
import {wearError,fitLegacy,itemTier,SLOTS,QUALITY,QCOLOR,itemName,itemIcon,makeItem,rerollExtras,awaits,sumGear,worth,suits,mainStat,MAX_UP,SAFE_UP,GAIN,upCost,salvage,sellGold,rerollGold,materials,MATS,CRAFT_FROM,CRAFT_ORE,CRAFT_BLESS,craftTier,craftGold,DROPS,rollRank,SET_SLOT,setsFor,finder} from './gear.js'
import {gemAction,noGems,bareInlay} from './gems.js'
import {echoPay} from './echo.js'
import {TUNE} from './tune.js'
import {applyTalents,noTalents,setTalent,TIERS} from './talents.js'
import {setFork} from './forks.js'
import {STYLES,STYLE_LV,OWN_LV,styleName,styleOfSave,placeOf,handOf} from './styles.js'
/**
 * Account progression and settlement. No browser objects, no networking.
 * This module is also run by the room host. Transactions operate on the
 * server's own copy of a profile. All instance IDs are allocated there.
 */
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
/** What the climb would ask without the slow stretches: the story still pays
 * in this measure, so that slowing the climb does not raise its wages. */
export const plainNeed=n=>Math.round(19*killXp(n)*pace(n)/10)*10
/** From 20 on every level asks a multiple (TUNE.climb): after launch these may
 * only be lowered, so nobody ever loses a level. */
export const slowness=n=>TUNE.climb.findLast(([from])=>n>=from)?.[1]??1
export const levelNeed=n=>plainNeed(n)*slowness(n)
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
/** Saves from before the slow climb keep their level and how far into it. */
export function slowXp(xp){
 let n=1,at=0
 while(n<MAX_LEVEL&&xp>=at+plainNeed(n))at+=plainNeed(n++)
 return n>=MAX_LEVEL?cap:Math.min(cap,Math.round(required(n)+(xp-at)/plainNeed(n)*levelNeed(n)))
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
/** The hero as he fights now: name and looks, with the skills of the kit in use. */
export const armed=(p,style=styleOfSave(p))=>{const h=heroes[p.hero-1];return {...h,...kitOf(h,style)}}
/** The same skills, by place, in the kit in use. */
export const inHand=(p,ids,style=styleOfSave(p))=>ids.map(k=>handOf(placeOf(k),style))
/** What is in hand: the places of the book, as skills of the kit in use. */
export const active=(p,style=styleOfSave(p))=>p.books[p.hero-1].map(k=>handOf(k,style))
export const findItem=(p,uid)=>p.bag.find(t=>t.uid===uid)
export const worn=(p,s)=>findItem(p,p.equip[s])
export const gearName=itemName
export const gearLine=t=>t?itemName(t)+' · '+t.lv+' 级':'空位'
export const gearIcon=itemIcon
/** All seven pieces raised light up the hero: ice at +7, golden fire at +9.
 * Everybody on the map sees it; it changes no number. */
export const AURA=[null,{at:7,name:'冰辉',c:'#7fd8ff'},{at:9,name:'金焰',c:'#ffb347'}]
export const lowest=p=>p.equip.every(Boolean)?Math.min(...p.up):0
export const aura=p=>{const n=lowest(p);return n>=AURA[2].at?2:n>=AURA[1].at?1:0}
export const auraLine=p=>['全身 +7 点亮冰辉，+9 点亮金焰 · 现在最低 +'+lowest(p),'冰辉已点亮 · 全身 +9 换成金焰 · 现在最低 +'+lowest(p),'金焰已点亮'][aura(p)]
export const slots=p=>p.equip.map((uid,i)=>worn(p,i))
export const itemLevel=t=>t.lv
export {MAX_UP,SAFE_UP,GAIN,upCost,salvage,sellGold}
/** The vendor's 改名卡. */
export const RENAME_GOLD=1000
/** Vendor price of a green (tier 0) or blue (tier 1) piece at level lv. */
export function price(tier,lv){
 const n=itemTier(lv)===4?2:itemTier(lv) // a first purchase stays cheap
 return tier?160+40*n:20+10*n
}
/** 红绫 always buys 祝福 at a low price and has a single dear one a day, so the
 * stone has a floor and a ceiling while the auction house is still quiet. */
export const BLESS_SELL=500,BLESS_BUY=4000,BLESS_DAY=1
const shopDay=now=>Math.floor((now+8*3600e3)/864e5)
export const blessLeft=(p,now=Date.now())=>BLESS_DAY-(p.shop?.[0]===shopDay(now)?p.shop[1]:0)
/** Whether t would be an improvement over what is worn in its slot, once it is
 * raised as far. */
/** How much more a piece is worth than what this kit wears in its place, once it is raised as far. */
export const gainOf=(p,t,style=styleOfSave(p),than=worn(p,t.slot))=>worth(p.hero,t,Math.max(t.up||0,than?.up||0),style)-worth(p.hero,than,than?.up||0,style)
/** 「更适合某派」, when a piece is plainly made for one of the two. */
export const suitText=(p,t)=>{const i=suits(p.hero,t);return i<0?'':'更适合「'+styleName(p.hero,i)+'」'}
/** What trying the other kit would give: the pieces that would serve it better than what it has. */
export const waiting=(p,style)=>{const own=suitOf(p,style),best={};for(const t of p.bag)if(t.page===0&&!wearError(p.hero,level(p),t)&&!p.equip.includes(t.uid)&&gainOf(p,t,style,best[t.slot]||own?.[t.slot]||worn(p,t.slot))>.5)best[t.slot]=t;return Object.values(best)}
export const better=(p,t)=>!wearError(p.hero,level(p),t)&&!p.equip.includes(t.uid)&&gainOf(p,t)>.5
/** Every level from 2 makes one skill stronger, by itself: each seventh time
 * the ultimate, otherwise the three others in turn. All full at 32. */
export const SKILL_CAP=[9,9,9,4],SKILL_STEP=.08,SKILL_CD=.02
export function skillRanks(lv){
 const r=[0,0,0,0]
 for(let n=1,k=0;n<lv&&n<32;n++)r[n%7===5&&r[3]<4?3:k++%3]++
 return r
}
export function stats(p){
 const s=sumGear(p.hero,level(p),slots(p),p.inlay)
 s.pts=p.trial?[5,5,5,4]:skillRanks(level(p)) // an actor's hand never changes
 // Combat reads rank: the level's own steps plus skill-level affixes, which may pass the cap.
 s.rank=s.skill.map((n,i)=>n+s.pts[i])
 return applyTalents(s,p.talent,level(p))
}
export function createProfile(hero=1,trial=false,name='',trialLevel=MAX_LEVEL){
 const p={version:4,gearV:2,forgeV:1,v:1,hero,trial,name,
  xp:trial?required(trialLevel):0,gold:trial?2400:0,bless:trial?60:0,soul:trial?20:0,stone:trial?20:0,ore1:trial?CRAFT_ORE:0,ore2:trial?CRAFT_ORE:0,ore3:trial?CRAFT_ORE:0,scrap:0,potions:MAX_POTIONS,learn:trial?learned.map(s=>s.id):[],fix:[0,0,0,0],quest:trial?127:0,tasks:[],wins:dungeons.map(()=>0),lastWhale:0,
  curve:3,counts:{},up:Array(7).fill(0),serial:0,bag:[],equip:Array(7).fill(0),evil:0,
  books:heroes.map((h,i)=>ownSkills(i+1)),sets:heroes.map(()=>[null,null]),suits:[null,null],styles:heroes.map(()=>0),dye:0,dyes:[0],daily:null,bounty:0,chests:[],seen:[],journal:[],pos:{zone:1,x:1700,y:2190,m:1},best:{},picks:[],flags:{},duration:0,talent:noTalents(),forks:{},echo:{},tower:null,vigil:null,gems:noGems(),inlay:bareInlay()}
 for(let j=0;j<7;j++){
  const t=addItem(p,trial?3:0,j,-1,()=>j%4/4+.02,trial?trialLevel:1)
  // Practice heroes wear gear that suits them.
  if(trial)for(const a of [...t.fx,...t.ex])if(a[0]==='str'||a[0]==='int')a[0]=mainStat(hero)
  p.equip[j]=t.uid
 }
 return p
}
/** p.up is only read from what is worn: the steps live on the pieces. */
export function touch(p){p.v=(p.v+1)&0x7fffffff;p.up=p.equip.map((uid,i)=>uid&&worn(p,i)?.up||0)}
/** First steps: teach the keys, the vendor, the forge and hunting.
 * New heroes start on the high road, next to the first pack. */
const count=(p,k)=>p.counts?.[k]||0
export const guide=[
 {id:'g1',title:'施放 3 次技能',hunt:true,hint:'使用任意主动技能',done:p=>count(p,'casts')>=3,xp:200,gold:20},
 {id:'g2',title:'翻滚一次',hint:'翻滚期间可躲避伤害',done:p=>count(p,'rolls')>=1,xp:150,gold:20},
 {id:'g3',title:'击败 10 只怪物',hint:'精英怪提供额外经验',done:p=>count(p,'kills')>=10,xp:400,gold:40,zone:1},
 {id:'g4',title:'去红绫那儿挑件装备',hint:'“外头不太平，挑件合身的再走。”',done:p=>count(p,'buys')>=1,xp:200,gold:10,zone:8,at:'merchant'},
 {id:'g5',title:'换上新装备',hint:'打开背包，换上刚买的那件',done:p=>count(p,'equips')>=1,xp:150,gold:30,bless:2},
 {id:'g6',title:'请老铁敲一锤',hint:'“祝福带上，拿来，我让它长点脾气。”',done:p=>count(p,'ups')>=1,xp:200,gold:30,zone:8,at:'smith'},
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
export function grant(p,xp=0,gold=0){
 p.xp=paid(p)?Math.min(cap,p.xp+xp):Math.max(p.xp,Math.min(required(FREE_LEVEL),p.xp+xp));p.gold+=gold;touch(p)
}
/** Pays a bundle {xp,gold,bless,soul,stone,ore1..3,scrap}. */
export function give(p,r){
 grant(p,r.xp||0,r.gold||0)
 for(const k of MATS)if(r[k])p[k]+=r[k]
}
export function milestone(p,i){
 if(p.quest&(1<<i))return null
 p.quest|=1<<i
 let [title,desc,,xp,gold]=mainQuest[i]
 const start=p.xp
 grant(p,xp,gold)
 xp=p.xp-start
 const line=xp+' 经验 · '+gold+' 金'
 record(p,'钟片 '+(i+1)+' / '+title,line,'g15')
 return {title,line,xp,gold}
}
export function finish(p,k){
 if(p.tasks.includes(k))return false
 p.tasks.push(k);touch(p);return true
}
// Existing saves retain all previously learned abilities.
export const studyLevel=(hero,id)=>placeOf(id)===heroes[hero-1]?.mastery?.id?MASTERY_LV:[8,15,20][heroes[hero-1]?.electives.indexOf(id)]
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
  if(t.bind)return '绑定的装备不能存进共享仓库'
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
  const picked=pickMany(p.bag,c.uids),ok=picked.filter(t=>!kept(p,t)&&!t.bind)
  const moved=ok.slice(0,Math.max(0,BANK-bank.items.length))
  if(!moved.length)return !ok.length?(picked.length?'选中的装备已上锁、绑定或正在使用':undefined):'仓库已满'
  p.bag=p.bag.filter(a=>!moved.includes(a))
  for(const t of moved){const {page,...rest}=t;bank.items.push({...rest,uid:++bank.serial})}
  result='存入仓库 '+moved.length+' 件'+(moved.length<picked.length?' · '+(picked.length-moved.length)+' 件未存（上锁、绑定、使用中或仓库已满）':'');break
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
  bank.items=bank.items.filter(t=>!junk.includes(t))
  result='拆解仓库里 '+junk.length+' 件 · '+strip(p,junk);break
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
 ids=ids.map(placeOf)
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
/** What the other kit wore when it was last put down. Left out of everything
 * done in bulk; one by one it may still be sold or given. */
export const kept=(p,t)=>protectedBy(p,t)||(p.suits?.some(a=>a?.includes(t.uid))?'另一派在用':'')
/** The remembered pieces of a kit that are still here and can be worn. */
export const suitOf=(p,style)=>p.suits?.[style]?.map((id,slot)=>{const t=id&&findItem(p,id);return t&&t.slot===slot&&t.page===0&&!wearError(p.hero,level(p),t)?t:null})||null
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
export function spend(p,g){
 if(p.gold<g)return false
 p.gold-=g;touch(p)
 return true
}
/** What a bundle of materials says: {bless:2,gold:30} -> "30 金 · 祝福之石 ×2". */
export const haulText=r=>[r.gold?r.gold+' 金':'',...MATS.map(k=>r[k]?materials[k].name+' ×'+r[k]:'')].filter(Boolean).join(' · ')
export const salvageAll=list=>list.reduce((sum,t)=>{for(const [k,n] of Object.entries(salvage(t)))sum[k]=(sum[k]||0)+n;return sum},{})
/** Pieces already taken out of the bag become what they were made of. */
function strip(p,list){
 const sum=salvageAll(list)
 for(const [k,n] of Object.entries(sum))p[k]+=n
 return haulText(sum)
}
export function gearAction(p,c,rng=Math.random,now=Date.now()){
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
  p.books[p.hero-1]=c.ids.map(placeOf);result='已装配新招式';break
 case 'style':{
  if(!STYLES[p.hero]||![0,1].includes(i)||styleOfSave(p)===i)return
  if(i&&level(p)<STYLE_LV)return STYLE_LV+' 级学会第二条流派'
  ;(p.suits??=[null,null])[styleOfSave(p)]=[...p.equip]
  p.styles[p.hero-1]=i
  const own=c.gear===true&&suitOf(p,i)
  if(own)p.equip=p.equip.map((id,s)=>own[s]?.uid||id)
  result='已换成「'+styleName(p.hero,i)+'」'+(own?' · 装备也换好了':'');break
 }
 case 'preset':
  if(![0,1].includes(i)||level(p)<20)return '20 级后开放双预设'
  p.sets[p.hero-1][i]={ids:[...p.books[p.hero-1]],equip:[...p.equip],style:styleOfSave(p)};result='已记下这套招式和装备';break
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
  p.books[p.hero-1]=[...saved.ids];p.equip=[...saved.equip];if(saved.style!==undefined&&STYLES[p.hero])p.styles[p.hero-1]=saved.style;result='已换上整套预设';break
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
  p.bag=p.bag.filter(a=>a!==t)
  result='拆解 '+gearName(t)+' · '+strip(p,[t]);break
 case 'salvage':{
  // Everything unlocked and unused in the backpack of the chosen qualities
  // (white and green when none are named).
  const want=Array.isArray(c.ranks)?c.ranks.filter(r=>Number.isInteger(r)&&r>=0&&r<=4):[0,1]
  const junk=p.bag.filter(t=>t.page===0&&want.includes(t.rank)&&!kept(p,t))
  if(!junk.length)return '背包里没有可拆的'+want.map(r=>ranks[r]).join('、')+'装备'
  p.bag=p.bag.filter(t=>!junk.includes(t))
  result='拆解 '+junk.length+' 件 · '+strip(p,junk);break
 }
 case 'dismantleMany':{
  const picked=pickMany(p.bag,c.uids),junk=picked.filter(t=>!kept(p,t))
  if(!junk.length)return picked.length?'选中的装备已上锁或正在使用':undefined
  p.bag=p.bag.filter(t=>!junk.includes(t))
  result='拆解 '+junk.length+' 件 · '+strip(p,junk)+(picked.length>junk.length?' · '+(picked.length-junk.length)+' 件上锁或使用中未拆':'');break
 }
 case 'sell':{
  const picked=pickMany(p.bag,c.uids),sold=picked.filter(t=>!kept(p,t))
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
 // The steps belong to the piece: named by uid, or by the slot it is worn in.
 case 'upgrade':{
  const it=t||valid&&i>=0&&i<7&&worn(p,i)
  if(!it||it.page!==0)return
  const at=it.up||0
  if(at>=MAX_UP)return '已强化至顶级'
  if(c.target!==undefined&&c.target!==at+1)return '强化等级已变化，请重新确认消耗'
  const [bless,soul,chance]=upCost(at+1)
  if(p.bless<bless)return '需要 '+bless+' 颗祝福之石 · 打怪掉落'
  if(p.soul<soul)return '需要 '+soul+' 颗灵魂之石 · 精英和野外首领掉落'
  p.bless-=bless;p.soul-=soul;tally(p,'ups')
  if(chance<100&&rng()*100>=chance){it.up=SAFE_UP;result='没有成 · '+gearName(it)+' 回到 +'+SAFE_UP;break}
  const was=aura(p)
  it.up=at+1;touch(p)
  result='强化成功 · '+gearName(it)+' +'+it.up+(aura(p)>was?' · 全身 +'+AURA[aura(p)].at+'，点亮'+AURA[aura(p)].name:'');break
 }
 // 老铁 makes a legendary for the slot that is asked for.
 case 'craft':{
  if(!valid||i<0||i>6||!['ore1','ore2','ore3'].includes(c.ore))return
  if(level(p)<CRAFT_FROM)return CRAFT_FROM+' 级后可以打造'
  const lv=craftTier(c.ore,level(p)),g=craftGold(lv)
  if(p[c.ore]<CRAFT_ORE)return '需要 '+CRAFT_ORE+' 份'+materials[c.ore].name
  if(p.bless<CRAFT_BLESS)return '需要 '+CRAFT_BLESS+' 颗祝福之石'
  if(bagFull(p))return '背包已满，先拆解一些'
  if(!spend(p,g))return '需要 '+g+' 金'
  p[c.ore]-=CRAFT_ORE;p.bless-=CRAFT_BLESS
  const made=addItem(p,4,i,-1,rng,lv)
  result='老铁打好了 · '+gearLine(made);break
 }
 // One of the two set pieces a dungeon offers (settle): bound to its owner.
 case 'pick':{
  const offer=p.picks?.[0],item=offer?.items[i]
  if(!item)return
  if(bagFull(p))return '背包已满，先拆解一些'
  p.picks.shift();const got=receiveItem(p,{...item,bind:true})
  record(p,dungeonName(offer.place)+' · 套装','选了 '+gearName(got),gearIcon(got))
  result='已选 '+gearName(got)+' · 绑定自用';break
 }
 case 'blessSell':{
  const n=Math.trunc(Number(c.n))||1
  if(n<1||p.bless<n)return '祝福之石不够'
  p.bless-=n;p.gold+=n*BLESS_SELL;result='卖给红绫 祝福之石 ×'+n+' · '+n*BLESS_SELL+' 金';break
 }
 case 'blessBuy':{
  if(blessLeft(p,now)<=0)return '红绫今天的祝福卖完了，明天再来'
  if(!spend(p,BLESS_BUY))return '需要 '+BLESS_BUY+' 金'
  p.shop=[shopDay(now),BLESS_DAY-blessLeft(p,now)+1];p.bless++;result='买到 祝福之石 ×1';break
 }
 // 改法 and 天赋: free, and a tap on the other one changes it.
 case 'fork':{const r=setFork(p,i,c.n,level(p));if(!r||typeof r==='string')return r||undefined;result='变体已更换';break}
 case 'talent':{const r=setTalent(p,i,c.n,level(p));if(!r||typeof r==='string')return r||undefined;result='天赋「'+TIERS[i].list[c.n-1].name+'」已生效';break}
 // Points are gone. A page opened before the update may still ask.
 case 'skillUp':case 'skillReset':case 'talentReset':return '版本已更新，请刷新页面'
 case 'reroll':{
  // The 洗炼师 rerolls every extra line; fixed lines never change.
  if(!t)return
  const g=rerollGold(t)
  if(p.stone<1)return '需要 1 颗洗炼石，精英掉得多'
  if(!spend(p,g))return '需要 '+g+' 金'
  p.stone--;{const fresh=awaits(t);rerollExtras(t,rng,p.hero);result='洗炼完成 · '+gearName(t)+(fresh?' · 获得传说特效':'')}break
 }
 // Retired. A page opened before the update may still ask for it.
 case 'dye':return '披风换色已取消，花费已退回'
 case 'buy':{
  // The port vendor sells a fresh piece at your level for any slot.
  const tier=c.tier===1?1:0,lv=level(p),g=price(tier,lv)
  if(!valid||i<0||i>6)return
  if(tier&&lv<10)return '10 级后出售精良装备'
  if(bagFull(p))return '背包已满，先拆解一些'
  if(!spend(p,g))return '金币不足'
  const t=addItem(p,tier?2:1,i,-1,Math.random,lv)
  tally(p,'buys');result='已购买 · '+gearLine(t);break
 }
 case 'stock':{
  const missing=MAX_POTIONS-p.potions
  if(!missing)return '血药已满'
  const n=c.fill===true?missing:1,med=remedy(level(p))
  if(!spend(p,n*med.gold))return '金币不足'
  p.potions+=n
  return med.name+' ×'+n+'  ·  '+p.potions+' / '+MAX_POTIONS
 }
 // 改名卡: used the moment it is bought. The world has checked the name is free.
 case 'rename':{
  const name=cleanHeroName(c.name)
  if(p.trial)return '试玩角色不能改名'
  if(!nameRE.test(name))return '名字需要 2–8 个汉字、字母或数字'
  if(name===p.name)return '和现在的名字一样'
  if(!spend(p,RENAME_GOLD))return '需要 '+RENAME_GOLD+' 金'
  p.name=name;result='改名成功 · 现在叫「'+name+'」';break
 }
 case 'firework':
  if(!spend(p,75))return '需要 75 金'
  result='庆典烟花';break
 default:return
 }
 touch(p)
 return result
}
const pick=(list,rng)=>list[Math.min(list.length-1,Math.floor(rng()*list.length))]
const dungeonName=id=>dungeons.find(d=>d.id===id)?.name||''
/** Full pay: so many clears a week for one hero, alone and raids together.
 * Below SET_LV a dungeon is part of the way up and is never counted. */
export const WEEK_RUNS=2,SET_LV=20
export const runsLeft=(p,week)=>level(p)<SET_LV?WEEK_RUNS:Math.max(0,WEEK_RUNS-(p.runs?.[0]===week?p.runs[1]:0))
export const runsText=(p,week)=>level(p)<SET_LV?'':runsLeft(p,week)?'本周完整奖励还剩 '+runsLeft(p,week)+'/'+WEEK_RUNS+' 次':'本周 '+WEEK_RUNS+' 次完整奖励已领 · 再打只有少量金币和经验'
/** The two set pieces a full clear offers. The first is one the hero still
 * misses of the set nearest to done; the second is something else. */
export function offerOf(p,i,ilv,floor,rng){
 const place=dungeons[i].id,has=(s,k)=>p.bag.some(t=>t.set===s&&t.slot===k&&t.lv>=itemTier(ilv)&&!wearError(p.hero,ilv,t))
 const all=setsFor(p.hero,floor,place).flatMap(s=>{
  const n=[0,2,3,4].filter(k=>has(s,k)).length
  return SET_SLOT[i].map(k=>({s,k,worth:(has(s,k)?0:10)+n}))
 })
 const best=list=>{const top=Math.max(...list.map(o=>o.worth));return pick(list.filter(o=>o.worth===top),rng)}
 const a=best(all),rest=all.filter(o=>o!==a),fresh=rest.filter(o=>o.worth>=10),b=rest.length?pick(fresh.length?fresh:rest,rng):a
 return [a,b].map(o=>makeItem(4,o.k,ilv,rng,o.s,p.hero))
}
/** One victory. A full one: a purple or orange piece (shared by dice in a
 * team), a choice of two set pieces, 祝福 and perhaps a 灵魂. From the third of
 * the week on only a little coin and experience. week: the calendar week;
 * decree: the run was under 本周钟令. */
export function settle(p,i,{rng=Math.random,seconds=0,echo=0,solo=false,progress,ai=0,decree=false,week=0}={}){
 const start=p.xp
 const d=dungeons[i],first=p.wins[i]===0,raid=isRaid(i),table=raid?DROPS.raid:DROPS.solo
 const q=i<2?milestone(p,2+i*2):null,lv=level(p),floor=parseInt(d.level)||1,pay=echoPay(echo)
 const counted=lv>=SET_LV,full_=runsLeft(p,week)>0
 const gold=q?.gold??Math.round(d.gold*pay.share*(full_?counted?3:1:.3))
 if(!q)grant(p,0,gold)
 // In units of a kill: about ten minutes of hunting for a full clear past
 // level 20, one minute for any after that.
 const mobXp=progress?.paid||0
 if(!q&&!full(p))grant(p,Math.max(0,(progress?.unit??purse(lv))*(!counted?25:full_?130:15)-mobXp))
 const xp=p.xp-start
 p.wins[i]++
 const key=clearKey(d.id,solo,ai),best=p.best[key]
 if(seconds&&!decree&&(!best||seconds<best))p.best[key]=Math.ceil(seconds)
 const step=echo>(p.echo[d.id]||0);if(step)p.echo[d.id]=echo
 const gain={idx:i,first,solo,...(ai?{ai}:{}),xp,mobXp,capped:p.xp>=cap,gold,...(echo?{echo,step}:{}),seconds:Math.round(seconds),high:true}
 if(!full_){
  record(p,d.name+' · 第 '+p.wins[i]+' 胜','本周完整奖励已领过 · '+gold+' 金'+(xp?' · '+xp+' 经验':''),'g15')
  return {...gain,spent:true,left:0}
 }
 if(counted)p.runs=[week,WEEK_RUNS-runsLeft(p,week)+1]
 // Past level 30 an old dungeon only keeps up with its heroes through 共鸣.
 const ilv=Math.max(echo||decree?lv:Math.min(lv,Math.max(30,floor+9)),floor)
 const rank=rollRank(table,rng),prize=makeItem(echo&&rank===3&&rng()<pay.orange?4:rank,Math.floor(rng()*7),ilv,rng,-1,finder(p.hero,rng))
 const bless=(counted?table.bless:first?1:0)+pay.bless,soul=counted&&rng()<table.soul?1:0
 // Below level 20 a dungeon offers its set piece the first time only.
 const picks=counted||first?offerOf(p,i,ilv,floor,rng):null
 if(picks){p.picks.push({place:d.id,items:picks});p.picks=p.picks.slice(-6)}
 record(p,d.name+(echo?' · 共鸣 '+echo:'')+' · 第 '+p.wins[i]+' 胜','掉落 '+gearName(prize)+' · '+haulText({gold,bless,soul,stone:table.stone}),gearIcon(prize))
 return {...gain,left:runsLeft(p,week),stone:table.stone,bless,soul,prize,picks}
}
