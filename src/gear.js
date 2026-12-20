/**
 * Equipment: five qualities, seven slots, fixed and random affixes, two
 * four-piece sets. Pure data and arithmetic, shared by server and client.
 */
import {heroes,clamp} from './core.js'

export const MAX_ITEM_LEVEL=20
export const SLOTS=['武器','头盔','胸甲','护手','鞋子','项链','戒指']
export const QUALITY=['普通','优秀','精良','史诗','传说']
export const QCOLOR=['#d8d6cc','#86d670','#6fb4f0','#c99bf1','#f5aa58']
const COEF=[.6,.8,1,1.25,1.55]
const FIXED=[2,2,2,3,4]
const EXTRA=[[1,1],[1,1],[2,2],[1,2],[2,3]]

/** name, base value per line on a level 20 blue item, percent? */
export const STATS={
 str:['力量',6,false],int:['智力',6,false],crit:['致命',3,true],cdmg:['致命伤害',10,true],
 hp:['生命',70,false],arm:['护甲',25,false],res:['魔抗',25,false],dodge:['闪避',2.5,true],
 haste:['急速',2.5,true],speed:['移速',3,true],heal:['治疗加成',5,true],
 ten:['韧性',6,true],leech:['吸血',1.2,true],regen:['生命回复',5,false],boss:['首领克制',4,true],brk:['破韧',8,true],roll:['翻滚恢复',5,true],
 sk0:['1 号技能等级',1,false],sk1:['2 号技能等级',1,false],sk2:['3 号技能等级',1,false],sk3:['终极技能等级',1,false]
}
/** Strength also hardens armor, intelligence magic resistance. */
export const STR_ARM=.4,INT_RES=.4
/** What each stat does, for tooltips on the character sheet. */
export const STAT_HELP={
 str:'每点力量 +1 攻击力、+'+STR_ARM+' 护甲。',
 int:'每点智力 +1 法术强度、+'+INT_RES+' 魔抗。',
 atk:'物理职业的技能伤害、治疗和护盾按攻击力计算。来自等级和力量。',
 mag:'法术职业的技能伤害、治疗和护盾按法术强度计算。来自等级和智力。',
 power:'技能按攻击力或法术强度计算，看职业。',
 crit:'暴击几率，所有伤害都能暴击。基础 5%，上限 60%。',
 cdmg:'暴击时的伤害倍数。基础 150%。',
 hp:'最大生命值。',
 arm:'减少受到的物理伤害（近战、冲撞、飞扑）。怪物等级越高，同样护甲减得越少。',
 res:'减少受到的法术伤害（飞针、扇浪、坠星和首领技能）。',
 dodge:'有几率完全躲开一次物理攻击。上限 35%。',
 haste:'缩短技能冷却。上限 30%。',
 speed:'提高跑动速度。上限 25%。',
 heal:'提高自己施放的治疗和护盾。',
 ten:'缩短受到的眩晕和减速时间。上限 60%。首领的冲撞、横扫会把人撞晕。',
 leech:'造成伤害时按比例回复自身生命。上限 10%。',
 regen:'每秒回复的生命，战斗中也有效。',
 boss:'对精英、小首领和首领造成的伤害提高。',
 brk:'削减敌人韧性的速度提高，更快打出破韧。',
 roll:'翻滚次数恢复得更快。上限 40%。',
 sk:'对应技能 +1 级：伤害、治疗、护盾 +8%，冷却 −2%，可以超过技能点上限。'
}
const MAIN='main'
// Fixed main attributes match the recipient, or the set if it has one.
const FIXED_LINES=[
 [MAIN,'crit','cdmg','sk'],
 ['hp','res',MAIN,'ten'],
 ['hp','arm','res','dodge'],
 ['arm','crit',MAIN,'haste'],
 ['arm','speed','hp','ten'],
 ['hp','heal',MAIN,'res'],
 ['crit',MAIN,'cdmg','haste']
]
// Extra lines draw from ten or eleven stats per slot, so a perfect piece is rare.
const POOLS=[
 ['str','int','crit','cdmg','haste','sk','boss','brk','leech','speed'],
 ['hp','res','arm','str','int','haste','ten','regen','heal','crit'],
 ['hp','arm','res','dodge','str','int','regen','ten','heal','leech'],
 ['str','int','crit','arm','haste','cdmg','brk','boss','leech','roll'],
 ['dodge','speed','hp','res','arm','haste','ten','roll','regen','str','int'],
 ['str','int','heal','hp','res','sk','crit','regen','leech','ten'],
 ['crit','cdmg','str','int','haste','dodge','boss','brk','leech','heal']
]
/** Physical classes use strength, the rest intelligence. */
export const mainStat=hero=>hero<=3||hero===9||hero===11||hero===12?'str':'int'

export const SETS=[
 {name:'潮钟',stat:'str',two:'力量 +8%',four:'格挡或护盾吸收伤害后，下一次普攻回复自身 4% 生命。',key:'GA02',
  pieces:{0:['潮钟战刃','g20'],2:['潮钟树甲','g02'],3:['潮钟铃腕','g03'],4:['潮钟风靴','g04']}},
 {name:'暮星',stat:'int',two:'智力 +8%',four:'打破敌人韧性时，额外引爆一次 120% 伤害。',key:'GB05',
  pieces:{0:['暮星法杖','g21'],2:['暮星鳞甲','g08'],3:['暮星残手','g09'],4:['暮星逐靴','g10']}}
]
/** Each dungeon drops one set slot: boots, gloves, chest, weapon. */
export const SET_SLOT=[4,3,2,0]
export const SET_CHANCE=[.06,.06,.10,.10]
const ICONS=['g17','g18','g22','g23','g24','g01','g05']
// Armor class is separate from the damage stat: archers use STR and cloth.
export const ARMOR=['重甲','皮甲','布甲']
export const armorOf=hero=>[1,11].includes(hero)?'重甲':[3,12].includes(hero)?'皮甲':'布甲'
export const armored=slot=>slot>=1&&slot<=4
export const TIERS=[1,8,15,20]
export const itemTier=lv=>TIERS.findLast(n=>n<=lv)??1
const patterns={
 重甲:[['锻铁','守城','狮心','龙骸'],['盔','重甲','铁手','战靴']],
 皮甲:[['猎风','渡鸦','赤狼','夜刃'],['兜帽','皮甲','护腕','短靴']],
 布甲:[['初星','流萤','月织','天穹'],['发冠','法袍','袖套','云履']]
}
const shared={
 0:['青铜短刃','风铃长锋','坠星之刃','破晓圣锋'],
 5:['旅人坠','银湾项链','潮汐之心','曙光圣链'],
 6:['黄铜指环','雾林戒','镜湖指环','黑日之戒']
}
export function patternName(slot,lv,armor){
 const i=TIERS.indexOf(itemTier(lv))
 if(!armored(slot))return shared[slot][i]
 if(!patterns[armor])return SLOTS[slot]
 const [names,parts]=patterns[armor]
 return names[i]+parts[slot-1]
}
// Old items keep the original rolls. Untyped warehouse pieces bind on withdrawal.
export function fitLegacy(t,hero){
 if(armored(t.slot)&&!t.armor)t.armor=armorOf(hero)
 return t
}
export function wearError(hero,lv,t){
 if(t.armor&&t.armor!==armorOf(hero))return '仅可穿'+armorOf(hero)
 if(lv<(t.required||1))return '需 '+t.required+' 级'
 return ''
}

export const grade=lv=>.35+.65*clamp(lv,1,MAX_ITEM_LEVEL)/MAX_ITEM_LEVEL
const round=(k,v)=>k.startsWith('sk')?1:STATS[k][2]?Math.max(.1,Math.round(v*10)/10):Math.max(1,Math.round(v))
function roll(k,slot,rank,lv,rng,fixedAt=-1){
 let base=STATS[k][1]
 if(fixedAt===0&&slot===0&&(k==='str'||k==='int'))base*=1.6
 if(fixedAt===0&&slot===2&&k==='hp')base*=1.5
 return round(k,base*grade(lv)*COEF[rank]*(.75+.25*rng()))
}
const pickSkill=rng=>'sk'+Math.floor(4*rng())
const resolve=(k,rng)=>k===MAIN?(rng()<.5?'str':'int'):k==='sk'?pickSkill(rng):k
function extras(rank,slot,lv,rng){
 const [lo,hi]=EXTRA[rank],n=lo+Math.floor(rng()*(hi-lo+1))
 const pool=POOLS[slot].slice(),out=[]
 for(let i=0;i<n&&pool.length;i++){
  const k=resolve(pool.splice(Math.floor(rng()*pool.length),1)[0],rng)
  out.push([k,roll(k,slot,rank,lv,rng)])
 }
 return out
}
/** A new item without uid or page. set: -1 for none, else 0 or 1. */
export function makeItem(rank,slot,lv,rng=Math.random,set=-1,hero=0){
 rank=clamp(rank|0,0,4);lv=itemTier(lv)
 const armor=armored(slot)?(hero?armorOf(hero):ARMOR[Math.floor(rng()*3)]):null
 if(set>=0)rank=4
 const fx=FIXED_LINES[slot].slice(0,FIXED[rank]).map((k,i)=>{
  if(k===MAIN&&(set>=0||hero))k=set>=0?SETS[set].stat:mainStat(hero)
  k=resolve(k,rng)
  let value=roll(k,slot,rank,lv,rng,i)
  if(armor&&['hp','arm','res'].includes(k)){
   const factor=armor==='重甲'?1.35:armor==='皮甲'?1.08:.82
   value=round(k,value*factor)
  }
  return [k,value]
 })
 return {rank,slot,lv,required:lv,armor,set,fx,ex:extras(rank,slot,lv,rng),lock:false}
}
export const rerollExtras=(t,rng=Math.random)=>{t.ex=extras(t.rank,t.slot,t.lv,rng)}
export const itemName=t=>!t?'空位':t.set>=0?SETS[t.set].pieces[t.slot][0]:patternName(t.slot,t.lv,t.armor)
export const itemIcon=t=>t?.set>=0?SETS[t.set].pieces[t.slot][1]:ICONS[t?.slot??0]
export const statText=(k,v,keys=null)=>{
 if(k.startsWith('sk')){const i=+k[2];return (keys?(i===3?'终极 ':'')+keys[i]:STATS[k][0].replace(' 号','键'))+' 技能 +'+v+' 级'}
 return STATS[k][0]+' +'+v+(STATS[k][2]?'%':'')
}
/** One line per affix, fixed first. Upgrades scale every number. */
export function affixLines(t,up=0,keys=null,hero=0){
 const m=1+up*UP_STEP
 const show=([k,v])=>statText(k,k.startsWith('sk')?v:STATS[k][2]?Math.round(v*m*10)/10:Math.round(v*m),keys)
 return {fixed:t.fx.map(show),extra:t.ex.map(show)}
}
/** Enhancement belongs to the slot, so it carries over to newer gear. */
// k is the target level. Gold, stardust, forge stones, success percent.
const chances=[80,80,80,60,60,50,50,40]
export const MAX_UP=7+chances.length,UP_STEP=.05
export const upCost=k=>[20*k+10*k*k,Math.floor(k/2),Math.max(0,k-7),k<=7?100:chances[k-8]]
export const materials={
 stone:{name:'洗炼石',icon:'g19',rank:1,help:'洗炼装备，重新随机生成额外词条'},
 forgeStone:{name:'强化石',icon:'g16',rank:2,help:'强化至 +8 及以上时消耗。精英怪和副本首领掉落。'}
}
export const salvageDust=t=>t.set>=0?20:[1,2,4,8,15][t.rank]
export const REROLL_STONES=[1,1,1,2,3]
export const rerollGold=t=>20+5*t.lv

/** Everything gear adds up to, with base and bonus kept apart for tooltips. */
export function sumGear(hero,lv,list,up){
 const h=heroes[hero-1],main=mainStat(hero)
 const base={str:0,int:0,power:40+3*lv,atk:40+3*lv,mag:40+3*lv,crit:5,cdmg:150,hp:Math.round(h.hp*(.6+.02*lv)),arm:5+2*lv,res:5+2*lv,dodge:0,haste:0,speed:0,heal:0,ten:0,leech:0,regen:0,boss:0,brk:0,roll:0}
 const add=Object.fromEntries(Object.keys(base).map(k=>[k,0]))
 const skill=[0,0,0,0],sets=[0,0]
 for(const [s,t] of list.entries()){
  if(!t||wearError(hero,lv,t))continue
  const m=1+(up[s]||0)*UP_STEP
  if(t.set>=0)sets[t.set]++
  for(const [k,v] of [...t.fx,...t.ex]){
   if(k.startsWith('sk'))skill[+k[2]]+=v
   else add[k]+=v*m
  }
 }
 // Strength makes attack power and armor, intelligence spell power and
 // magic resistance. A class's skills use one of the two powers.
 const boost=stat=>SETS.some((s,i)=>sets[i]>=2&&s.stat===stat)?1.08:1
 add.atk=add.str*boost('str');add.mag=add.int*boost('int')
 add.arm+=STR_ARM*add.str;add.res+=INT_RES*add.int
 add.power=main==='str'?add.atk:add.mag
 const total=k=>base[k]+add[k]
 const gear=SETS.filter((s,i)=>sets[i]>=4).map(s=>s.key)
 return {
  lv,main,base,add,skill,sets,gear,reach:h.reach,
  power:base.power+add.power,atk:base.atk+add.atk,mag:base.mag+add.mag,hp:Math.round(total('hp')),str:Math.round(add.str),int:Math.round(add.int),
  arm:Math.round(total('arm')),res:Math.round(total('res')),
  crit:Math.min(.6,total('crit')/100),cdmg:total('cdmg')/100,dodge:Math.min(.35,total('dodge')/100),
  haste:Math.min(.3,total('haste')/100),pace:Math.min(.25,total('speed')/100),heal:total('heal')/100,
  ten:Math.min(.6,total('ten')/100),leech:Math.min(.1,total('leech')/100),regen:total('regen'),boss:total('boss')/100,brk:total('brk')/100,roll:Math.min(.4,total('roll')/100)
 }
}
/** Share of damage armor or resistance removes against a foe of level L. */
export const mitigation=(r,L)=>r/(r+20+15*clamp(L||1,1,30))
/** Base hit a foe of level L deals at ratio 1, before defense. Tuned so an
 * average hero in level-appropriate gear loses the same share of health as
 * under the old percentage rule. */
export const foeHit=L=>1.25*(950*(.6+.02*clamp(L,1,30))+250*grade(L))

/** Rough worth of an item for this hero, used to flag upgrades. */
const WEIGHT={crit:2.5,cdmg:.8,hp:.12,arm:.25,res:.2,dodge:2,haste:2,speed:1,heal:.4,ten:.8,leech:4,regen:.8,boss:1.5,brk:.6,roll:.8,str:0,int:0}
export function worth(hero,t,up=0){
 if(!t)return 0
 const main=mainStat(hero),m=1+up*UP_STEP
 let n=0
 const side=k=>k==='str'?STR_ARM*WEIGHT.arm:INT_RES*WEIGHT.res
 for(const [k,v] of [...t.fx,...t.ex])n+=k.startsWith('sk')?8:(k===main?1.6+side(k):k==='str'||k==='int'?side(k):WEIGHT[k]??0)*v*m
 if(t.set>=0&&SETS[t.set].stat===main)n+=10
 return n
}

/** Gear score: how big the numbers on a piece are, whoever wears it. Each
 * line counts 100 for the standard roll of its stat on a level 20 blue piece,
 * so a strength line and a crit line of the same tier are worth the same.
 * Skill-level lines count like a strong line of the item's tier, set pieces
 * get 10% more, and enhancement scales every line. A high score does not
 * mean the piece suits a class: an intelligence staff scores the same on a
 * warrior. */
export function gearScore(t,up=0){
 if(!t)return 0
 const m=1+up*UP_STEP,tier=grade(t.lv)*COEF[t.rank]
 let n=0
 for(const [k,v] of [...t.fx,...t.ex])n+=k.startsWith('sk')?120*tier*v:STATS[k]?100*v*m/STATS[k][1]:0
 return Math.round(n*(t.set>=0?1.1:1))
}
/** A character's score: every worn piece with its slot's enhancement. */
export const scoreOf=(list,up)=>list.reduce((s,t,i)=>s+gearScore(t,up[i]||0),0)

/** Drop tables: chance per kill, then white/green/blue/purple/orange. */
export const DROPS={
 // Only white and green increase. Per kill, blue stays at .72%, purple .162%, orange .018%.
 mob:{chance:.15,ranks:[.60,.34,.048,.0108,.0012],stone:.04,label:'小怪'},
 elite:{chance:.35,ranks:[.20,.35,.30,.12,.03],stone:.25,forge:.25,label:'精英'},
 chief:{chance:1,ranks:[0,.20,.50,.25,.05],stone:1,forge:.50,label:'副本小首领'},
 solo:{chance:1,ranks:[0,0,0,.85,.15],stone:1,forge:.85,amount:2,label:'单人副本尾王'},
 raid:{chance:1,ranks:[0,0,0,.60,.40],stone:2,forge:.95,amount:3,label:'团队副本尾王'}
}
export function rollRank(table,rng=Math.random){
 let r=rng()
 for(const [i,w] of table.ranks.entries()){if(r<w)return i;r-=w}
 return 0
}
const pct=n=>(Math.round(n*1000)/10)+'%'
/** Plain-language loot list for a dungeon, shown on the dungeon panel. */
export function dropInfo(i,party){
 const t=party?DROPS.raid:DROPS.solo,s=SET_SLOT[i]
 return [
  '尾王主掉落：史诗 '+pct(t.ranks[3])+' · 传说 '+pct(t.ranks[4]),
  '套装'+SLOTS[s]+'「'+SETS[0].pieces[s][0]+'」或「'+SETS[1].pieces[s][0]+'」：'+pct(SET_CHANCE[i]),
  '两位小首领各必掉 1 件：优秀 20% · 精良 50% · 史诗 25% · 传说 5%',
  '洗炼石：小首领 1 颗，尾王 '+t.stone+' 颗；小怪 4%、精英 25%',
  '强化石：精英 '+pct(DROPS.elite.forge)+'，小首领 '+pct(DROPS.chief.forge)+'，尾王 '+pct(t.forge)+' 掉 '+t.amount+' 颗',
  '小怪 '+pct(DROPS.mob.chance)+' 掉装备，精英 35%。尾王另掉优秀、精良各 1 件。'
 ]
}

/** Old six-slot gear (护符 胸甲 护腕 靴子 戒指 徽章 + 圣物) becomes new gear
 * of a matching quality; relics turn into stardust. */
const OLD_SLOT=[5,2,3,4,6,1],OLD_RANK=[0,2,3,4]
export function migrateGear(data,rng=Math.random){
 if(data.gearV===2)return data
 const equip=Array(7).fill(0),up=Array(7).fill(0),bag=[]
 let dust=0
 const oldUp=Array.isArray(data.up)?data.up:[]
 oldUp.forEach((n,s)=>{if(s<6)up[OLD_SLOT[s]]=n|0})
 for(const t of Array.isArray(data.bag)?data.bag:[]){
  if(!t||!Number.isSafeInteger(t.slot)||!Number.isSafeInteger(t.rank))continue
  if(t.slot===6||t.rank>=4){dust+=12;continue}
  const slot=OLD_SLOT[t.slot],n={uid:t.uid,...makeItem(OLD_RANK[t.rank]??0,slot,t.lv??(t.rank>=2?20:5),rng,-1,data.hero),required:1,lock:!!t.lock,page:t.page===2?2:0}
  if(Array.isArray(data.equip)&&data.equip[t.slot]===t.uid)equip[slot]=t.uid
  bag.push(n)
 }
 return {...data,gearV:2,bag,equip,up,dust:(data.dust|0)+dust,stone:data.stone|0,sets:undefined}
}
/** Old warehouse items are converted the same way. */
export function migrateBankItems(items,rng=Math.random){
 return items.filter(t=>t&&(t.fx||t.slot!==6&&t.rank<4)).map(t=>t.fx?t:{uid:t.uid,...makeItem(OLD_RANK[t.rank]??0,OLD_SLOT[t.slot],t.lv??20,rng),lock:!!t.lock})
}
