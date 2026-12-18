/**
 * Account progression and settlement. No browser objects, no networking.
 * This module is also run by the room host. Transactions operate on the
 * server's own copy of a profile. All instance IDs are allocated there.
 */
import {heroes,skills,named,learned,items,qualities,slotstats,affix,clamp,dungeons} from './core.js'
import spec from './design.json' with {type:'json'}
/** Levels come mostly from hunting: about five hours of steady farming
 * from 1 to the cap. Raise MAX_LEVEL later; the table extends itself. */
export const MAX_LEVEL=20
/** Experience for one ordinary kill of a level L foe. Elites give five. */
export const killXp=L=>10+4*L
/** Minutes of hunting a level n hero should need to reach n+1. */
const pace=n=>2+1.4*n
export const levelNeed=n=>Math.round(19*killXp(n)*pace(n)/10)*10
const ladder=[0,0]
for(let n=1;n<MAX_LEVEL;n++)ladder[n+1]=ladder[n]+levelNeed(n)
export const required=n=>ladder[clamp(n,1,MAX_LEVEL)]
export const cap=required(MAX_LEVEL)
export const level=p=>{let n=1;while(n<MAX_LEVEL&&p.xp>=ladder[n+1])n++;return n}
/** Saves from before the hunting curve keep their level and progress. */
export function migrateXp(xp){
 const old=n=>50*n*(n-1),lv=Math.min(20,Math.floor((1+Math.sqrt(1+.08*xp))*.5))
 if(lv>=20)return cap
 const part=(xp-old(lv))/(old(lv+1)-old(lv))
 return Math.round(required(lv)+clamp(part,0,.999)*levelNeed(lv))
}
// The story pays roughly an eighth of the climb; the rest is hunting.
const storyXp=[700,4000,6000,7000,8000,6000,3000]
export const mainQuest=spec.xp.map((q,i)=>{const r=[...q];r[3]=storyXp[i];return r})
/** What each step of the main story asks, in plain words (tracker and journal). */
export const questLines=['熟悉战斗：到演武场试招，或去旧驿道打一场','修好逆风磨坊的三座风铃，击败铁背蟹和鸣风鹿','通关副本「棘冠兽穴」','在坠星海崖点亮星灯，击败碎晶翼兽','通关副本「倒影书库」','封住坠星海崖的两处星隙','回云冠港，装上一招外来技能并到演武场试用']
export const ranks=['练习','精良','史诗','传说','圣物']
export const rarity=['#b7b8b1','#7dbef0','#c99bf1','#f5aa58','#f6d984']
export const pools=['潮钟','暮星']
export const slotNames=[...slotstats.map(t=>t[0]),'圣物']
export const ownSkills=n=>heroes[n-1].skills.map(s=>s.id)
export const active=p=>p.books[p.hero-1]
export const findItem=(p,uid)=>p.bag.find(t=>t.uid===uid)
export const worn=(p,s)=>findItem(p,p.equip[s])
export const gearName=t=>t?(t.key?named[t.key].name:['旅人','巡夜','沉星'][t.rank]+slotNames[t.slot]):'空位'
export const gearLine=t=>t?gearName(t)+(t.slot===6?'':' · '+itemLevel(t)+' 级'):'空位'
export const gearIcon=t=>t?.key?named[t.key].icon:'g0'+((t?.slot??0)+1)
export const slots=p=>p.equip.map((uid,i)=>worn(p,i))
export const powerLabel=(p,t)=>{
 if(!t||t.slot===6)return ''
 const [a,h]=values(p,t)
 return [a>0?'威力 +'+Number(a.toFixed(2)):'',h>0?'生命 +'+Number(h.toFixed(2)):''].filter(Boolean).join('  ')
}
/** Gear from before item levels counts as level 20 if epic or better. */
export const itemLevel=t=>t.lv??(t.rank>=2?20:5)
const grade=lv=>.35+.65*clamp(lv,1,MAX_LEVEL)/MAX_LEVEL
/** Enhancement belongs to the slot, so it carries over to newer gear. */
export const MAX_UP=10,UP_STEP=.08
export const upCost=k=>[20*k+10*k*k,Math.floor(k/2)]
export const salvageDust=[1,2,4,6,0]
/** Vendor price of a blue (tier 0) or epic (tier 1) piece at level lv. */
export const price=(tier,lv)=>tier?[80+30*lv,4+Math.floor(lv/2)]:[20+10*lv,0]
export function values(p,t){
 if(!t||t.slot===6)return [0,0]
 let s=t.slot,ratio=qualities[t.rank][1]*grade(itemLevel(t))*(1+p.up[s]*UP_STEP)
 return [slotstats[s][1]*ratio,slotstats[s][2]*ratio]
}
/** How much a piece would change power and health over what is worn. */
export function gain(p,t){
 const [a,h]=values(p,t),[b,k]=values(p,worn(p,t.slot))
 return [a-b,h-k]
}
export function stats(p){
 const h=heroes[p.hero-1],lv=level(p)
 let power=40+lv*3,hp=h.hp*(.60+lv*.02),bonus=[0,0,0,0],gear=[]
 for(let t of slots(p)){
  if(!t)continue
  let [a,b]=values(p,t)
  power+=a;hp+=b
  if(t.aff>=0)bonus[t.aff]+=affix[t.aff][1]
  if(t.key)gear.push(t.key)
 }
 return {lv,power,hp:Math.round(hp),crit:bonus[0],haste:bonus[1],pace:bonus[2],heal:bonus[3],gear,reach:h.reach}
}
export function createProfile(hero=1,trial=false,name=''){
 const p={version:4,v:1,hero,trial,name,
  xp:trial?cap:0,gold:trial?2400:0,dust:trial?150:0,learn:trial?learned.map(s=>s.id):[],fix:[0,0,0,0],quest:trial?127:0,tasks:[],wins:[0,0,0,0],lastWhale:0,
  curve:2,counts:{},wish:['GA02','GB05'],pity:[0,0],relicPity:[0,0],up:[0,0,0,0,0,0],serial:0,bag:[],equip:Array(7).fill(0),
  books:heroes.map((h,i)=>ownSkills(i+1)),sets:heroes.map(()=>[null,null]),dye:0,dyes:[0],chests:[],seen:[],journal:[],pos:{zone:1,x:286,y:440},best:{},flags:{},duration:0}
 for(let j=0;j<6;j++)p.equip[j]=addItem(p,trial?2:0,j,null,()=>j%4/4+.02,trial?MAX_LEVEL:1).uid
 if(trial)for(let i=0;i<12;i++)addItem(p,3,i%6,items[i].id,()=>i%4/4+.02)
 return p
}
export function touch(p){p.v=(p.v+1)&0x7fffffff}
/** First steps: teach the keys, the vendor, the forge and hunting.
 * New heroes start on the high road, next to the first pack. */
const count=(p,k)=>p.counts?.[k]||0
export const guide=[
 {id:'g1',title:'放三次技能',hunt:true,hint:'对着怪按 Q、E、R，先熟悉手感',done:p=>count(p,'casts')>=3,xp:200,gold:20},
 {id:'g2',title:'翻滚一次',hint:'按空格翻滚，翻滚时不会受伤，用来躲红色预警',done:p=>count(p,'rolls')>=1,xp:150,gold:20},
 {id:'g3',title:'打倒 10 只怪',hint:'刷怪是升级的主要方式，精英怪经验更多',done:p=>count(p,'kills')>=10,xp:400,gold:40,zone:1},
 {id:'g4',title:'找装备商人买一件装备',hint:'回云冠港，商人卖和你同等级的装备',done:p=>count(p,'buys')>=1,xp:200,gold:10,zone:8,at:'merchant'},
 {id:'g5',title:'换上新装备',hint:'按 B 打开背包，点一下装备就能换上',done:p=>count(p,'equips')>=1,xp:150,gold:30},
 {id:'g6',title:'在铸匠铺强化一次',hint:'强化留在装备栏上，以后换装备也不会丢',done:p=>count(p,'ups')>=1,xp:200,gold:30,zone:8,at:'smith'},
 {id:'g7',title:'刷怪升到 5 级',hunt:true,hint:'按 P 和朋友组队，一起打怪有经验加成',done:p=>level(p)>=5,xp:0,gold:60}
]
export const guideStep=p=>guide.find(s=>!p.tasks.includes(s.id))
/** Running counts the tutorial reads (kills, rolls, purchases...). */
export const tallies=['kills','rolls','casts','buys','ups','equips']
// No touch(): counting alone should not resend the profile.
export function tally(p,k,n=1){p.counts[k]=Math.min(1e9,(p.counts[k]||0)+n)}
export function record(p,title,line,icon='g15'){
 p.journal.unshift({title,line,icon});p.journal.length=Math.min(p.journal.length,48);touch(p)
}
export function grant(p,xp=0,gold=0,dust=0){
 p.xp=Math.min(cap,p.xp+xp);p.gold+=gold;p.dust+=dust;touch(p)
}
export function milestone(p,i){
 if(p.quest&(1<<i))return null
 p.quest|=1<<i
 let [title,desc,,xp,gold,dust]=mainQuest[i]
 grant(p,xp,gold,dust)
 const line=xp+' 经验 · '+gold+' 金'+(dust?' · '+dust+' 星尘':'')
 record(p,'钟片 '+(i+1)+' / '+title,line,'g15')
 return {title,line,xp,gold,dust}
}
export function finish(p,k){
 if(p.tasks.includes(k))return false
 p.tasks.push(k);touch(p);return true
}
export function learn(p,id,rng=Math.random){
 if(p.learn.includes(id))return false
 const i=Number(id.at(-1))-1
 if(id==='F02'||id==='F03'){
  p.fix[i]+=1;touch(p)
  if(p.fix[i]<4&&rng()>=.25)return false
 }
 p.learn.push(id);touch(p)
 record(p,'学会「'+skills[id].name+'」',skills[id].enemy+' 留下的新招式，按 K 重组。',skills[id].icon)
 return true
}
export const bagFull=p=>p.bag.filter(t=>t.page===0).length>=36
export function addItem(p,rank,slot,key=null,rng=Math.random,lv=MAX_LEVEL){
 const space=[36,90].findIndex((limit,j)=>p.bag.filter(t=>t.page===j).length<limit)
 const t={uid:++p.serial,rank,slot,key,lv:clamp(Math.round(lv),1,MAX_LEVEL),aff:rank===2||rank===3?Math.floor(4*rng()):-1,lock:rank===4,page:space===-1?2:space}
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
  p.bag.push({...t,uid:++p.serial,page:0})
  result='取出 · '+gearName(t);break
 }
 case 'bankGold':{
  const n=Math.trunc(Number(c.amount))
  if(!Number.isSafeInteger(n)||!n)return
  if(n>0){if(p.gold<n)return '金币不足';p.gold-=n;bank.gold+=n;result='存入 '+n+' 金'}
  else{if(bank.gold<-n)return '仓库金币不足';bank.gold+=n;p.gold-=n;result='取出 '+(-n)+' 金'}
  break
 }
 default:return
 }
 bank.v=(bank.v||0)+1;touch(p)
 return result
}
export function legal(p,n,ids,training=false){
 if(!Array.isArray(ids)||ids.length!==4||new Set(ids).size!==4)return false
 const home=ownSkills(n)
 if(!ids.slice(0,3).some(k=>home.slice(0,3).includes(k)))return false
 return ids.every((k,j)=>{
  if(typeof k!=='string')return false
  if(home.includes(k))return (home[3]===k)===(j===3)
  if(!training&&!p.learn.includes(k))return false
  return learned.some(s=>s.id===k&&(s.slot==='终极')===(j===3))
 })
}
export function protectedBy(p,t){
 if(t.lock)return '装备已上锁'
 if(p.equip.includes(t.uid))return '请先卸下'
 if(p.sets.some(book=>book.some(a=>a?.equip.includes(t.uid))))return '预设正在使用'
 return ''
}
export function spend(p,g,d){
 if(p.gold<g||p.dust<d)return false
 p.gold-=g;p.dust-=d;touch(p)
 return true
}
export function gearAction(p,c){
 const i=c.i,t=findItem(p,c.uid),valid=Number.isInteger(i)
 let result=''
 switch(c.op){
 case 'book':
  if(!legal(p,p.hero,c.ids))return '保留一招本职普通技能，终极技放在末格'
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
  p.books[p.hero-1]=[...saved.ids];p.equip=[...saved.equip];result='已换上整套预设';break
 }
 case 'equip':
  if(!t||t.page===2)return
  p.equip[t.slot]=p.equip[t.slot]===t.uid?0:t.uid
  if(p.equip[t.slot])tally(p,'equips')
  result=p.equip[t.slot]?'已装备 '+gearName(t):'已卸下 '+gearName(t);break
 case 'lock':
  if(!t||t.rank===4)return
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
  if(t.rank===4)return '圣物不可拆解'
  p.dust+=salvageDust[t.rank];p.bag=p.bag.filter(a=>a!==t)
  result='拆解 '+gearName(t)+' · '+salvageDust[t.rank]+' 星尘';break
 case 'salvage':{
  // Everything unlocked and unused in the backpack, white and blue only.
  const junk=p.bag.filter(t=>t.page===0&&t.rank<=1&&!protectedBy(p,t))
  if(!junk.length)return '背包里没有可拆的白、蓝装备'
  const dust=junk.reduce((n,t)=>n+salvageDust[t.rank],0)
  p.dust+=dust;p.bag=p.bag.filter(t=>!junk.includes(t))
  result='拆解 '+junk.length+' 件 · '+dust+' 星尘';break
 }
 case 'upgrade':{
  if(!valid||i<0||i>5)return
  if(p.up[i]>=MAX_UP)return '已强化至顶级'
  const [g,d]=upCost(p.up[i]+1)
  if(!spend(p,g,d))return '金币或星尘不足'
  p.up[i]++;tally(p,'ups');result=slotNames[i]+'栏 +'+p.up[i]+' · 更换装备仍然保留';break
 }
 case 'reforge':
  if(!t||t.aff<0||t.aff===i||!valid||i<0||i>3)return
  if(!spend(p,240,16))return '需要 240 金与 16 星尘'
  t.aff=i;result='新词条 · '+affix[i][0];break
 case 'wish':
  if(!valid||i<0||i>=12)return
  p.wish[i<6?0:1]=items[i].id;result='心愿 · '+items[i].name;break
 case 'dye':
  if(!valid||i<0||i>3)return
  if(!p.dyes.includes(i)){
   if(!spend(p,500,20))return '需要 500 金与 20 星尘'
   p.dyes.push(i)
  }
  p.dye=i;result='披风已换色';break
 case 'buy':{
  // The port vendor sells a fresh piece at your level for any slot.
  const tier=c.tier===1?1:0,lv=level(p),[g,d]=price(tier,lv)
  if(!valid||i<0||i>5)return
  if(tier&&lv<10)return '10 级后出售史诗装备'
  if(bagFull(p))return '背包已满，先拆解一些'
  if(!spend(p,g,d))return '金币或星尘不足'
  const t=addItem(p,tier?2:1,i,null,Math.random,lv)
  tally(p,'buys');result='买下 '+gearLine(t)+' · 按 B 换上';break
 }
 case 'firework':
  if(!spend(p,75,0))return '需要 75 金'
  result='庆典烟花';break
 default:return
 }
 touch(p)
 return result
}
/** One paid victory, one main item. The requested item is part of the
 * legendary probability. The relic uses an independent roll and counter. */
export function settle(p,i,rng=Math.random,seconds=0){
 const d=dungeons[i],pool=i%2,high=level(p)>=20,first=p.wins[i]===0
 let prize=null,rel=null,extra=0,ability='B0'+(i+1)
 const learnedNow=learn(p,ability,rng)
 const q=i<2?milestone(p,2+i*2):null,lv=level(p),floor=parseInt(d.level)||1
 if(!q)grant(p,0,d.gold,d.dust)
 // A repeat clear below the cap is worth about two minutes of hunting.
 let xp=q?.xp||0
 if(!q&&lv<MAX_LEVEL){xp=killXp(lv)*25;grant(p,xp)}
 p.wins[i]++
 const best=p.best[d.id]
 if(seconds&&(!best||seconds<best))p.best[d.id]=Math.ceil(seconds)
 let forced=false
 if(high){
  const roll=rng(),wish=p.wish[pool]
  forced=p.pity[pool]>=7
  if(forced||roll<d.p){
   p.pity[pool]=0
   prize=addItem(p,3,items.findIndex(t=>t.id===wish)%6,wish,rng)
  }else{
   p.pity[pool]++
   if(roll<d.l){
    const other=items.slice(pool*6,pool*6+6).filter(t=>t.id!==wish)
    const which=other[Math.floor(5*rng())]
    prize=addItem(p,3,slotNames.indexOf(which.slot),which.id,rng)
   }else prize=addItem(p,2,Math.floor(6*rng()),null,rng)
  }
  if(i>=2){
   if(++p.relicPity[pool]>=12||rng()<d.r){
    const id=items[12+pool].id
    p.relicPity[pool]=0
    if(p.bag.some(t=>t.key===id)){extra=12;p.dust+=12}
    else rel=addItem(p,4,6,id,rng)
   }
  }
 }else prize=addItem(p,i===0?1:2,Math.floor(rng()*6),null,rng,Math.max(lv,floor))
 const gain={idx:i,first,learned:learnedNow?ability:null,xp,gold:d.gold,dust:d.dust+extra,extra,prize,rel,forced,seconds:Math.round(seconds),high}
 record(p,d.name+' · 第 '+p.wins[i]+' 胜',gearName(prize)+'  /  '+gain.gold+' 金 · '+gain.dust+' 星尘'+(rel?' · '+gearName(rel):''),gearIcon(prize))
 return gain
}
