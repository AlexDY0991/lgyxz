/**
 * Equipment: five qualities, seven slots, two builds of every pattern, five
 * weapon families, legendary powers and six four-piece sets. Pure data and arithmetic, shared by server and client.
 */
import {heroes,playable,clamp,LEVEL_CAP,LEVEL_MAX} from './core.js'
import {TUNE} from './tune.js'
import {GEMS,gemLines,gemName,gemScore,kindAt} from './gems.js'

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
 sk:'对应技能 +1 级：伤害、治疗、护盾 +8%，冷却 −2%，可以超过等级上限。'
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
// The second build of a slot leans the other way: speed and boss damage on
// weapons, magic resistance and recovery on armor.
const OTHER_LINES=[
 [MAIN,'haste','boss','sk'],
 ['hp','arm','haste','regen'],
 ['hp','res','regen','ten'],
 ['res','cdmg',MAIN,'brk'],
 ['res','dodge','hp','roll'],
 ['hp',MAIN,'crit','sk'],
 ['haste',MAIN,'boss','leech']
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
export const mainStat=hero=>heroes[hero-1]?.stat||'int'

/** two: always on with two pieces (stat: its main stat +8%, or flat bonus
 * lines, or share of health). four: a combat effect, see combat.js. */
const suit=(weapon,chest,gloves,boots,icons)=>({0:[weapon,icons[0]],2:[chest,icons[1]],3:[gloves,icons[2]],4:[boots,icons[3]]})
export const SETS=[
 {name:'潮钟',stat:'str',main:.08,two:'力量 +8%',four:'格挡或护盾吸收伤害后，下一次普攻回复自身 4% 生命。',key:'GA02',alt:0,heroes:[1,2,3,9,11,12],
  pieces:suit('潮钟战刃','潮钟树甲','潮钟铃腕','潮钟风靴',['g20','g02','g03','g04'])},
 {name:'暮星',stat:'int',main:.08,two:'智力 +8%',four:'打破敌人韧性时，额外引爆一次 120% 伤害。',key:'GB05',alt:0,heroes:[4,5,6,7,8,10],
  pieces:suit('暮星法杖','暮星鳞甲','暮星残手','暮星逐靴',['g21','g08','g09','g10'])},
 {name:'赤霄',stat:'str',bonus:{crit:5},two:'致命 +5%',four:'造成暴击后 4 秒内，伤害提高 10%。',key:'SA01',alt:0,heroes:[2,3,9,12],
  pieces:suit('赤霄战刃','赤霄战甲','赤霄铁爪','赤霄疾靴',['g20','g08','g03','g04'])},
 {name:'山岳',stat:'str',life:.08,two:'最大生命 +8%',four:'受到攻击时，获得自身 8% 生命的护盾，持续 5 秒，每 10 秒一次。',key:'SA02',alt:1,heroes:[1,11],
  pieces:suit('山岳战盾','山岳重铠','山岳铁拳','山岳踏靴',['g20','g02','g03','g04'])},
 {name:'霜月',stat:'int',bonus:{haste:5},two:'急速 +5%',four:'施放终极技能后 8 秒内，伤害提高 15%。',key:'SB01',alt:1,heroes:[6,7,8,13],
  pieces:suit('霜月法杖','霜月长袍','霜月指套','霜月云靴',['g21','g08','g09','g10'])},
 {name:'春汐',stat:'int',bonus:{heal:10},two:'治疗加成 +10%',four:'治疗生命低于 60% 的友方时，附加其 6% 生命的护盾，持续 4 秒，每 6 秒一次。',key:'SB02',alt:1,heroes:[4,5,10,13],
  pieces:suit('春汐法杖','春汐羽衣','春汐绫袖','春汐浪靴',['g21','g08','g09','g10'])},
 // Sets of the 21-30 stage: they drop only in dungeons of that stage (from).
 {name:'陨火',stat:'str',bonus:{cdmg:12},from:26,two:'致命伤害 +12%',four:'翻滚后 3 秒内，第一个伤害技能提高 40% 伤害，5 秒一次。',key:'SC01',alt:0,heroes:[1,2,3,9,11,12],
  pieces:suit('陨火战刃','陨火战铠','陨火拳甲','陨火行靴',['g20','g08','g03','g04'])},
 {name:'守夜',stat:'int',life:.05,bonus:{haste:3},from:26,two:'最大生命 +5%、急速 +3%',four:'施放治疗或护盾后，自己和受益者伤害提高 8%，持续 4 秒。',key:'SC02',alt:1,heroes:[4,5,6,7,8,10,13],
  pieces:suit('守夜法杖','守夜长衣','守夜护腕','守夜长靴',['g21','g02','g09','g10'])},
 // Sets of the 31-40 stage: two from the snow, two from the sands (only).
 {name:'踏雪',stat:'str',bonus:{haste:4,speed:4},from:31,only:['S4','M5'],two:'急速 +4%、移速 +4%',four:'普通攻击命中叠一层“踏雪”，最多 5 层，每层伤害 +3%，5 秒不出手就会消失。',key:'SD01',alt:1,heroes:[1,2,3,9,11,12],
  pieces:suit('踏雪战刃','踏雪战衣','踏雪护手','踏雪长靴',['g20','g02','g09','g10'])},
 {name:'炉火',stat:'int',life:.04,bonus:{heal:8},from:31,only:['S4','M5'],two:'最大生命 +4%、治疗加成 +8%',four:'生命低于一半时，获得自身 10% 生命的护盾，下一次治疗或护盾提高 60%，10 秒一次。',key:'SD02',alt:1,heroes:[4,5,6,7,8,10,13],
  pieces:suit('炉火法杖','炉火长袍','炉火绒袖','炉火绒靴',['g21','g08','g03','g04'])},
 {name:'流沙',stat:'str',bonus:{brk:15},from:31,only:['S5','M6'],two:'破韧 +15%',four:'打破敌人韧性后 6 秒内，全队对它的伤害提高 10%。',key:'SD03',alt:0,heroes:[1,2,3,9,11,12],
  pieces:suit('流沙战刃','流沙战甲','流沙护腕','流沙行靴',['g20','g08','g03','g04'])},
 {name:'沙时',stat:'int',cool:.05,from:31,only:['S5','M6'],two:'技能冷却缩短 5%',four:'每施放 4 次技能，下一次普通技能有一半几率不进入冷却。',key:'SD04',alt:0,heroes:[4,5,6,7,8,10,13],
  pieces:suit('沙时法杖','沙时长衣','沙时指套','沙时云靴',['g21','g02','g09','g10'])}
]
/** The sets made with this hero in mind that a dungeon drops. The dungeons of
 * the 31-40 stage drop their own and no older ones; elsewhere the level lv decides. */
export const setsFor=(hero,lv=0,place='')=>{
 const own=SETS.some(s=>s.only?.includes(place))
 return SETS.flatMap((s,i)=>(!hero||s.heroes.includes(hero))&&(own?s.only?.includes(place):!s.only&&(s.from||0)<=lv)?[i]:[])
}
/** Legendary powers: every orange piece outside a set carries one. The
 * combat rules behind each key live in combat.js. */
const SHIELDS=[1,3,4,5,6,8,10,11,13],SLOWS=[1,2,4,8,9,10,11,12],HEALS=[3,4,5,7,10,13]
export const POWERS={
 GB03:{name:'残像',slot:0,text:'位移后 3 秒内，首个伤害技能在原地重演一击，造成 35% 伤害。8 秒一次。'},
 GR02:{name:'龙瞳',slot:0,text:'命中破韧的敌人 3 秒后，补上这段时间自身直接伤害的 10%，最高 180%。每次破韧一次。'},
 GR01:{name:'共鸣',slot:1,text:'打断或破韧时，自己和生命最低的队友各得 8% 生命的护盾，持续 4 秒。15 秒一次。'},
 GA06:{name:'碎钟',slot:1,heroes:SHIELDS,text:'自身护盾破裂或到期时，对周围敌人造成 80% 伤害。6 秒一次。'},
 GB02:{name:'暮鳞',slot:2,text:'生命降到 35% 以下时，获得自身 16% 生命的护盾，持续 4 秒。40 秒一次。'},
 GA03:{name:'铃鸣',slot:3,text:'打断敌人后，冷却最长的普通技能缩短 1.5 秒。6 秒一次。'},
 GA04:{name:'追风',slot:4,text:'翻滚后留下风道，经过的友方移速提高 20%，持续 2 秒。5 秒一次。'},
 GB04:{name:'逐星',slot:4,text:'移动 6 米后，下一次普攻弹射到另一名敌人，造成 70% 伤害。4 秒一次。'},
 GA01:{name:'棘心',slot:5,heroes:SLOWS,text:'命中被减速的敌人时，脚下生刺，造成 75% 范围伤害。5 秒一次。'},
 GB06:{name:'夜镜',slot:5,heroes:HEALS,text:'治疗自己或友方时，最近的敌人受到 65% 伤害。4 秒一次。'},
 GB01:{name:'棱光',slot:6,text:'单次技能命中三个敌人后，追加一圈 90% 伤害。6 秒一次。'},
 // From level 31 on: one more for every slot.
 GC01:{name:'霜刻',slot:0,from:31,text:'对生命低于 30% 的敌人，伤害提高 12%。'},
 GC02:{name:'回声',slot:1,from:31,text:'翻滚躲开攻击后，下一个伤害技能提高 25% 伤害。6 秒一次。'},
 GC03:{name:'余温',slot:2,from:31,text:'一次受到超过 20% 生命的伤害时，伤害减半。18 秒一次。'},
 GC04:{name:'冰裂',slot:3,from:31,text:'每第 6 次普通攻击附加 110% 范围伤害。'},
 GC05:{name:'踏沙',slot:4,from:31,text:'连续跑动 2 秒后，下一个技能的冷却缩短 1.2 秒。6 秒一次。'},
 GC06:{name:'两清',slot:5,from:31,text:'击败敌人后 8 秒内伤害提高 5%，最多叠 3 层。'},
 GC07:{name:'借时',slot:6,from:31,text:'终极技能命中敌人后，三个普通技能的冷却各缩短 2 秒。10 秒一次。'},
 GA05:{name:'引潮',slot:6,heroes:heroes.flatMap((h,i)=>h.reach>=6?[i+1]:[]),text:'远程命中时附加 50% 范围水花。6 秒一次。'}
}
export function pickPower(slot,hero,rng=Math.random,lv=0){
 const fit=Object.keys(POWERS).filter(k=>POWERS[k].slot===slot&&(POWERS[k].from||0)<=lv&&(!hero||!POWERS[k].heroes||POWERS[k].heroes.includes(hero)))
 return fit[Math.min(fit.length-1,Math.floor(rng()*fit.length))]
}
/** The set slots each dungeon drops: boots, gloves, chest, weapon; those of
 * the 21-30 stage drop two kinds each, 七人庭 all four. */
export const SET_SLOT=[[4],[3],[2],[0],[4,3],[2,0],[4,3,2,0],[4,3],[4,3,2,0],[2,0],[4,3,2,0]]
/** 套装 out in the open: a chance in thousands from elites and field bosses of
 * level 20 and up. Unlike the ones chosen in a dungeon they can be sold. */
export const WILD_SET={elite:.0006,chief:.008}
export const wildPlace=lv=>lv>=36?'S5':lv>=31?'S4':''
const ICONS=['g17','g18','g22','g23','g24','g01','g05']
// Armor class is separate from the damage stat: archers use STR and cloth.
export const ARMOR=['重甲','皮甲','布甲']
export const armorOf=hero=>heroes[hero-1]?.armor||'布甲'
export const armored=slot=>slot>=1&&slot<=4
/** Weapon families, each shared by the heroes who fight that way. */
export const KINDS=['战盾','长弓','利刃','法杖','乐器']
export const kindOf=hero=>heroes[hero-1]?.weapon||KINDS[2]
/** What a piece is, in a word: armor class, weapon family or slot. */
export const typeOf=t=>t.armor||t.kind||SLOTS[t.slot]
/** Item levels. From 20 on there is a new one every ten levels; the steps
 * between are only on pieces found before that. */
export const TIERS=[1,4,8,12,15,20,25,30,35,40,45,50,55,60]
const made=TIERS.filter(n=>n<20||n%10===0)
export const itemTier=lv=>made.findLast(n=>n<=lv)??1
// One name per item level and build (first row / second row), then the word
// for the piece. Weapons change their word at levels 15 and 40.
const w=s=>s.split(' ')
const patterns={
 重甲:[w('锻铁 铁卫 守城 磐石 狮心 龙骸 玄钢 镇海 烈阳 千嶂 雷狱 不朽 天阙 传世'),
      w('粗铁 戍边 铜墙 破阵 虎贲 炎铸 寒铁 苍鳞 血誓 崩岳 裂霄 永夜 诸天 终焉'),w('盔 重甲 铁手 战靴')],
 皮甲:[w('猎风 游侠 渡鸦 追影 赤狼 夜刃 疾风 银狐 翎羽 幻豹 惊雷 逐日 踏星 无痕'),
      w('山行 林语 灰隼 伏击 荆棘 血牙 沙行 霜爪 蛇鳞 猎龙 破空 掠影 星痕 弑神'),w('兜帽 皮甲 护腕 短靴')],
 布甲:[w('初星 学徒 流萤 云纹 月织 天穹 霜羽 幻海 琉璃 星河 天音 曜日 太虚 归墟'),
      w('素麻 晨露 青岚 风吟 潮音 落霞 冰绡 紫电 灵犀 梦华 玄光 九霄 无相 万象'),w('发冠 法袍 袖套 云履')]
}
const blades=[w('青铜 新兵 风铃 碧涛 坠星 破晓 寒芒 沧澜 赤焰 惊鸿 雷鸣 龙吟 星陨 开天'),
             w('生铁 旅人 潮生 霜语 月蚀 裂空 流火 深渊 幽冥 苍穹 御风 斩月 灭世 混元')]
const forms={战盾:w('轻盾 战盾 圣盾'),长弓:w('短弓 长弓 神弓'),利刃:w('短刃 战刃 狂刃'),法杖:w('木杖 法杖 圣杖'),乐器:w('短琴 竖琴 天琴')}
const jewels={
 5:[w('旅人坠 珊瑚坠 银湾项链 听潮坠 潮汐之心 曙光圣链 霜泪坠 沧海明珠 赤霞链 千山佩 雷音坠 龙魂链 星穹之心 永恒之心'),
    w('麻绳符 猎牙坠 荆棘链 鹰眼坠 狼王牙 暗月链 风暴之眼 深渊之瞳 血玉坠 破军链 裂空坠 屠龙坠 天罚之证 终焉之瞳')],
 6:[w('黄铜指环 海贝戒 雾林戒 琥珀戒 镜湖指环 黑日之戒 寒霜戒 蓝潮戒 赤金戒 山魂戒 奔雷戒 龙鳞戒 星环 万古指环'),
    w('铁线环 骨戒 藤蔓戒 双蛇戒 月牙戒 蚀心戒 流沙戒 海妖之戒 焰心戒 碎岳戒 闪电环 龙牙戒 陨星戒 无尽之戒')]
}
// Weapons from before the families existed: any hero may hold them.
const plain={1:'青铜短刃',8:'风铃长锋',15:'坠星之刃',20:'破晓圣锋'}
export function patternName(slot,lv,type,alt=0){
 const tier=TIERS.findLast(n=>n<=lv)??1,i=TIERS.indexOf(tier)
 if(slot===0)return forms[type]?blades[alt?1:0][i]+forms[type][tier<15?0:tier<40?1:2]:plain[tier]||'旧制长锋'
 if(jewels[slot])return jewels[slot][alt?1:0][i]
 if(!patterns[type])return SLOTS[slot]
 return patterns[type][alt?1:0][i]+patterns[type][2][slot-1]
}
// Old items keep the original rolls. Untyped warehouse pieces bind on withdrawal.
export function fitLegacy(t,hero){
 if(armored(t.slot)&&!t.armor)t.armor=armorOf(hero)
 return t
}
export function wearError(hero,lv,t){
 if(t.armor&&t.armor!==armorOf(hero))return '仅可穿'+armorOf(hero)
 if(t.kind&&t.kind!==kindOf(hero))return '仅可用'+kindOf(hero)
 if(lv<(t.required||1))return '需 '+t.required+' 级'
 return ''
}

/** Who a find is made for. Monsters and bosses drop gear for every hero, so
 * there is something to trade; TUNE.ownDrop of it is kept for the finder. The
 * piece is always whole: its family, armor and main stat suit one real hero.
 * Shops, quests and bounties still pay in the hero's own gear. */
export const finder=(hero,rng=Math.random)=>rng()<TUNE.ownDrop?hero:playable[Math.min(playable.length-1,Math.floor(rng()*playable.length))]
/** Heroes who can use a piece to the full, for the line on its card. */
export const fits=t=>playable.filter(h=>!wearError(h,LEVEL_MAX,t)&&!t.fx.some(([k])=>(k==='str'||k==='int')&&k!==mainStat(h)))
export const fitsText=t=>{const l=fits(t);return !l.length||l.length===playable.length?'':l.length>4?(mainStat(l[0])==='str'?'力量':'智力')+'职业适用':'适合 '+l.map(h=>heroes[h-1].name).join('、')}

/** Size of a line against level 20, and straight on beyond it: a level 60
 * piece has 2.3 times the strength of a level 20 one. Percentages have caps,
 * so past level 20 they only creep up, by a quarter at level 60. */
export const grade=lv=>.35+.65*clamp(lv,1,LEVEL_MAX)/20
const lineGrade=(k,lv)=>STATS[k][2]&&lv>20?1+.25*(clamp(lv,20,LEVEL_MAX)-20)/(LEVEL_MAX-20):grade(lv)
const round=(k,v)=>k.startsWith('sk')?1:STATS[k][2]?Math.max(.1,Math.round(v*10)/10):Math.max(1,Math.round(v))
function roll(k,slot,rank,lv,rng,fixedAt=-1){
 let base=STATS[k][1]
 if(fixedAt===0&&slot===0&&(k==='str'||k==='int'))base*=1.6
 if(fixedAt===0&&slot===2&&k==='hp')base*=1.5
 return round(k,base*lineGrade(k,lv)*COEF[rank]*(.75+.25*rng()))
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
/** A new item without uid or page. set: -1 for none, else an index of SETS.
 * With a hero it is made for that hero's armor, weapon and main stat. */
export function makeItem(rank,slot,lv,rng=Math.random,set=-1,hero=0){
 rank=clamp(rank|0,0,4);lv=itemTier(lv)
 const armor=armored(slot)?(hero?armorOf(hero):ARMOR[Math.floor(rng()*3)]):null
 if(set>=0)rank=4
 const kind=slot===0?hero?kindOf(hero):KINDS[Math.floor(rng()*KINDS.length)]:null
 const alt=set>=0?SETS[set].alt:rng()<.5?0:1
 const fx=(alt?OTHER_LINES:FIXED_LINES)[slot].slice(0,FIXED[rank]).map((k,i)=>{
  if(k===MAIN&&(set>=0||hero))k=set>=0?SETS[set].stat:mainStat(hero)
  k=resolve(k,rng)
  let value=roll(k,slot,rank,lv,rng,i)
  if(armor&&['hp','arm','res'].includes(k)){
   const factor=armor==='重甲'?1.35:armor==='皮甲'?1.08:.82
   value=round(k,value*factor)
  }
  return [k,value]
 })
 const t={rank,slot,lv,required:lv,armor,set,alt,fx,ex:extras(rank,slot,lv,rng),lock:false}
 if(kind)t.kind=kind
 if(rank===4&&set<0)t.power=pickPower(slot,hero,rng,lv)
 return t
}
/** Orange pieces from before powers existed gain one on their first reroll. */
export const awaits=t=>t?.rank===4&&t.set<0&&!t.power
export function rerollExtras(t,rng=Math.random,hero=0){
 t.ex=extras(t.rank,t.slot,t.lv,rng)
 if(awaits(t))t.power=pickPower(t.slot,hero,rng,t.lv)
}
export function itemName(t){
 if(!t)return '空位'
 if(t.set>=0)return t.kind?SETS[t.set].name+forms[t.kind][1]:SETS[t.set].pieces[t.slot][0]
 return (t.power?POWERS[t.power].name+'·':'')+patternName(t.slot,t.lv,t.armor||t.kind,t.alt)
}
/** Pictures by family. Weapons and jewels change theirs at level 15, where a
 * weapon's word changes too; armour has one per build. */
const ART={
 长弓:['g25','g43'],乐器:['g26','g44'],战盾:['g27','g45'],利刃:['g28','g46'],法杖:['g29','g47'],
 重甲:[['g30','g31','g32','g33'],['g18','g31','g32','g33']],
 皮甲:[['g34','g35','g36','g37'],['g34','g22','g23','g24']],
 布甲:[['g38','g39','g40','g41'],['g38','g39','g40','g41']],
 5:[['g42','g49'],['g48','g07']],6:[['g50','g05'],['g51','g11']]
}
// Set weapons and legendary powers with a picture of their own.
const SET_ART={战盾:'g06',利刃:'g20',法杖:'g21'},POWER_ICONS={GB01:'g11',GB06:'g07',GA01:'g01',GB02:'g08',GA05:'g05',GA03:'g03',GA04:'g04',GB04:'g10'}
export function itemIcon(t){
 if(!t)return ICONS[0]
 const high=t.lv>=15?1:0,alt=t.alt?1:0
 if(t.set>=0)return t.kind?SET_ART[t.kind]||ART[t.kind][1]:SETS[t.set].pieces[t.slot][1]
 if(POWER_ICONS[t.power])return POWER_ICONS[t.power]
 if(t.slot===0)return ART[t.kind]?.[high]||ICONS[0]
 return ART[t.slot]?.[alt][high]||ART[t.armor]?.[alt][t.slot-1]||ICONS[t.slot]
}
/** What a legendary piece does beyond its numbers, or how to wake it. */
export const powerText=t=>t?.power?'特效「'+POWERS[t.power].name+'」'+POWERS[t.power].text:awaits(t)?'旧版传说装备：洗炼一次可获得传说特效。':''
export const statText=(k,v,keys=null)=>{
 if(k.startsWith('sk')){const i=+k[2];return (keys?(i===3?'终极 ':'')+keys[i]:STATS[k][0].replace(' 号','键'))+' 技能 +'+v+' 级'}
 return STATS[k][0]+' +'+v+(STATS[k][2]?'%':'')
}
/** What +1 to +9 add to every number of a piece, in percent. The first six
 * are safe; 灵魂 decides the last three, and a miss goes back to +6. */
export const GAIN=[0,5,10,15,20,25,30,40,52,65],MAX_UP=9,SAFE_UP=6
export const gain=up=>1+GAIN[clamp(up|0,0,MAX_UP)]/100
/** Going to +k: 祝福, 灵魂, chance in percent. One stone a blow and never gold:
 * gold is what 洗炼 takes. */
export const upCost=k=>k<=SAFE_UP?[1,0,100]:[0,1,[80,60,40][k-SAFE_UP-1]]
/** One line per affix, fixed first. Upgrades scale every number. */
export function affixLines(t,up=t.up||0,keys=null,hero=0){
 const m=gain(up)
 const show=([k,v])=>statText(k,k.startsWith('sk')?v:STATS[k][2]?Math.round(v*m*10)/10:Math.round(v*m),keys)
 return {fixed:t.fx.map(show),extra:t.ex.map(show)}
}
/** The five things hunting is for. Each does one job and all can change hands. */
export const materials={
 bless:{name:'祝福之石',icon:'g58',rank:2,help:'敲 +1 到 +6 用，一次一颗，一定成功。所有怪物都有机会掉，很少见，坠星群岛出得多一些。'},
 soul:{name:'灵魂之石',icon:'g59',rank:3,help:'冲 +7 到 +9 用。精英和野外首领掉落，霜钟雪岭出得多。'},
 stone:{name:'洗炼石',icon:'g19',rank:1,help:'洗炼装备，重新随机生成额外词条。精英掉得多。'},
 ore1:{name:'星砂铁',icon:'g60',rank:1,help:'坠星群岛和它的洞穴出产。攒够了请老铁打一件指定部位的传说。'},
 ore2:{name:'霜纹银',icon:'g61',rank:1,help:'霜钟雪岭和它的洞穴出产。攒够了请老铁打一件指定部位的传说。'},
 ore3:{name:'日炎铜',icon:'g62',rank:1,help:'沉日沙海和它的洞穴出产。攒够了请老铁打一件指定部位的传说。'},
 scrap:{name:'残图',icon:'g63',rank:2,help:'四张拼成一张寻宝图。精英掉落，沉日沙海出得多。'}
}
export const MATS=Object.keys(materials)
/** Which ground gives which ore, by region or by the level of a piece. */
export const ORES={isles:'ore1',snow:'ore2',sands:'ore3'}
export const oreFor=lv=>lv>=36?'ore3':lv>=31?'ore2':'ore1'
/** 老铁 makes a named slot: so much ore and gold for an orange piece. The ore
 * of the isles and the snow is good up to level 30. */
export const CRAFT_FROM=21,CRAFT_ORE=40,CRAFT_BLESS=1
export const craftTier=(ore,lv)=>itemTier(ore==='ore3'?lv:Math.min(lv,30))
export const craftGold=lv=>lv*100
/** What a drop that is not gear is: a stone by its key, or a gem. */
export const matter=t=>t.material==='gem'?{name:gemName(t.gem),icon:GEMS[kindAt(t.gem)].icon,help:'镶在装备部位上，提高属性。20 级后在锻造里使用'}:materials[t.material]
/** Taking a piece apart: the ore of its level, and back half the 祝福
 * that went into it. White and green are only worth coin. */
export const salvage=t=>{
 const ore=t.lv>=20?t.set>=0?4:[0,0,0,1,3][t.rank]:0,up=Math.min(t.up||0,SAFE_UP)
 return {gold:Math.round(sellGold(t)*(t.rank<3?.7:.4)),...ore?{[oreFor(t.lv)]:ore}:{},...up>1?{bless:Math.floor(up/2)}:{}}
}
/** What 红绫 pays: about half an hour's finds make one good upgrade, and always
 * less than her own price for the same piece. */
export const sellGold=t=>Math.round((t.set>=0?400:[12,24,60,150,320][t.rank])*(t.lv+10)/30)
/** One 洗炼石 and this much gold a try: 2000 for an orange piece of level 20, 4000 at 40. */
export const rerollGold=t=>Math.round(t.lv*[8,16,30,60,100][t.rank])

/** Everything gear adds up to, with base and bonus kept apart for tooltips. */
export function sumGear(hero,lv,list,inlay){
 const h=heroes[hero-1],main=mainStat(hero)
 const base={str:0,int:0,power:40+3*lv,atk:40+3*lv,mag:40+3*lv,crit:5,cdmg:150,hp:Math.round(h.hp*(.6+.02*lv)),arm:5+2*lv,res:5+2*lv,dodge:0,haste:0,speed:0,heal:0,ten:0,leech:0,regen:0,boss:0,brk:0,roll:0}
 const add=Object.fromEntries(Object.keys(base).map(k=>[k,0]))
 const skill=[0,0,0,0],sets=SETS.map(()=>0),powers=[]
 for(const t of list){
  if(!t||wearError(hero,lv,t))continue
  const m=gain(t.up)
  if(t.set>=0)sets[t.set]++
  if(t.power&&!powers.includes(t.power))powers.push(t.power)
  for(const [k,v] of [...t.fx,...t.ex]){
   if(k.startsWith('sk'))skill[+k[2]]+=v
   else add[k]+=v*m
  }
 }
 for(const [k,v] of gemLines(inlay,list.map(t=>t&&!wearError(hero,lv,t)),main))add[k]+=v
 // Strength makes attack power and armor, intelligence spell power and
 // magic resistance. A class's skills use one of the two powers.
 const pairs=SETS.filter((s,i)=>sets[i]>=2)
 const boost=stat=>1+pairs.reduce((n,s)=>n+(s.stat===stat&&s.main||0),0)
 for(const s of pairs)for(const [k,v] of Object.entries(s.bonus||{}))add[k]+=v
 add.hp+=pairs.reduce((n,s)=>n+(s.life||0),0)*(base.hp+add.hp)
 add.atk=add.str*boost('str');add.mag=add.int*boost('int')
 add.arm+=STR_ARM*add.str;add.res+=INT_RES*add.int
 add.power=main==='str'?add.atk:add.mag
 const total=k=>base[k]+add[k]
 const gear=[...new Set([...SETS.filter((s,i)=>sets[i]>=4).map(s=>s.key),...powers])]
 return {
  lv,main,base,add,skill,sets,gear,reach:h.reach,
  power:base.power+add.power,atk:base.atk+add.atk,mag:base.mag+add.mag,hp:Math.round(total('hp')),str:Math.round(add.str),int:Math.round(add.int),
  arm:Math.round(total('arm')),res:Math.round(total('res')),
  crit:Math.min(.6,total('crit')/100),cdmg:total('cdmg')/100,dodge:Math.min(.35,total('dodge')/100),
  haste:Math.min(.3,total('haste')/100),cool:pairs.reduce((n,s)=>n+(s.cool||0),0),pace:Math.min(.25,total('speed')/100),heal:total('heal')/100,
  ten:Math.min(.6,total('ten')/100),leech:Math.min(.1,total('leech')/100),regen:total('regen'),boss:total('boss')/100,brk:total('brk')/100,roll:Math.min(.4,total('roll')/100)
 }
}
/** Share of damage armor or resistance removes against a foe of level L. */
export const mitigation=(r,L)=>r/(r+20+15*clamp(L||1,1,LEVEL_MAX))
/** Base hit a foe of level L deals at ratio 1, before defense. Tuned so an
 * average hero in level-appropriate gear loses the same share of health as
 * under the old percentage rule. */
export const foeHit=L=>1.25*(950*(.6+.02*clamp(L,1,LEVEL_MAX))+250*grade(Math.min(L,LEVEL_CAP)))

/** What an ordinary line of each stat is worth to each of the sixteen kits,
 * beside 10 for the main attribute of a hero who hits: read off the sums the
 * kits were weighed with (docs/十六流派定稿.md), with a floor for staying alive.
 * Order: main crit cdmg haste boss brk hp arm res dodge heal leech regen speed ten roll, skill level. */
const ORDER=['main','crit','cdmg','haste','boss','brk','hp','arm','res','dodge','heal','leech','regen','speed','ten','roll','sk']
const KIT={
 '1.0':[5,3,3,4,2,3,10,11,8,6,3,6,5,2,6,2,7],'1.1':[8,8,5,3,4,4,6,6,5,4,1,12,2,2,4,2,7],
 '11.0':[3,2,1,7,1,2,11,6,6,5,9.5,3,4,2,5,2,7],'11.1':[6,5,4,4,2,3,6,11,5,2,1,11,2,2,4,2,7],
 '12.0':[10,10,6.5,9,8,3,4,3,3,4,0,4,2,3,3,2,8],'12.1':[10,4,11,6,6,11,4,3,3,3,0,3,2,2,3,2,8],
 '9.0':[10,10,7,6,12,4,3,2,2.5,3,0,2,1,2,3,2,8],'9.1':[10,7,6,10,4,3,3,2.5,2.5,3,0,2,1,11,2,2,8],
 '8.0':[10,7,6,10,4,11,3,2.5,2.5,3,1,2,1,2,3,2,8],'8.1':[10,9,10,5.5,8,3,3,2,2.5,3,0,2,1,2,3,2,8],
 '13.0':[10,7,6,9,7,3,3,2.5,2.5,3,1,2,1,2,3,2,13],'13.1':[9,1.5,1,10,1,1,4,3,3,4,12,1,3,3,3,2,8],
 '7.0':[8,11,2,9,3,4,4,3,3,4,3,1,2,2,3,2,7],'7.1':[10,6,10,3,8,2,3,2,2.5,11,0,2,1,3,3,3,8],
 '10.0':[8,1.5,1,8,1,1,4,3,3,4,12,1,13,2,3,2,8],'10.1':[10,9,6,9,3,10,3,2.5,2.5,3,1,2,1,2,3,2,8]}
const lineFor=(hero,style,k)=>{const row=KIT[hero+'.'+(style?1:0)];return row&&row[ORDER.indexOf(k.startsWith('sk')?'sk':k===mainStat(hero)?'main':k)]}
/** Which of this hero's two kits a piece is made for: 0, 1, or -1 when it
 * serves both alike. What is asked is how its lines compare with the run of
 * lines each kit could have had. */
export function suits(hero,t){
 if(!t||!KIT[hero+'.0']||wearKind(hero,t))return -1
 const lines=[...t.fx,...t.ex].filter(([k])=>k!==mainStat(hero)&&STATS[k]&&k!=='str'&&k!=='int');if(!lines.length)return -1
 const [a,b]=[0,1].map(s=>{const row=KIT[hero+'.'+s],mid=row.slice(1).reduce((x,y)=>x+y)/(row.length-1);return lines.reduce((n,[k,v])=>n+lineFor(hero,s,k)/mid*(k.startsWith('sk')?v:v/STATS[k][1]/lineGrade(k,t.lv)),0)})
 return a>b*1.18?0:b>a*1.18?1:-1
}
/** Another class's piece, whatever its level. */
const wearKind=(hero,t)=>!!wearError(hero,LEVEL_MAX,t)
/** Rough worth of an item for this hero in this kit, used to flag upgrades. */
const WEIGHT={crit:2.5,cdmg:.8,hp:.12,arm:.25,res:.2,dodge:2,haste:2,speed:1,heal:.4,ten:.8,leech:4,regen:.8,boss:1.5,brk:.6,roll:.8,str:0,int:0}
export function worth(hero,t,up=t?.up||0,style=0){
 if(!t)return 0
 const main=mainStat(hero),m=gain(up)
 let n=0
 if(KIT[hero+'.0']){
  for(const [k,v] of [...t.fx,...t.ex])n+=k.startsWith('sk')?lineFor(hero,style,k)*v:(k===main||k!=='str'&&k!=='int'?lineFor(hero,style,k)/STATS[k][1]:0)*v*m
  if(t.set>=0&&SETS[t.set].stat===main)n+=10
  if(t.power)n+=!POWERS[t.power].heroes||POWERS[t.power].heroes.includes(hero)?10:2
  return n
 }
 const side=k=>k==='str'?STR_ARM*WEIGHT.arm:INT_RES*WEIGHT.res
 for(const [k,v] of [...t.fx,...t.ex])n+=k.startsWith('sk')?8:(k===main?1.6+side(k):k==='str'||k==='int'?side(k):WEIGHT[k]??0)*v*m
 if(t.set>=0&&SETS[t.set].stat===main)n+=10
 if(t.power)n+=!POWERS[t.power].heroes||POWERS[t.power].heroes.includes(hero)?10:2
 return n
}

/** Gear score: how big the numbers on a piece are, whoever wears it. Each
 * line counts 100 for the standard roll of its stat on a level 20 blue piece,
 * so a strength line and a crit line of the same tier are worth the same.
 * Skill-level lines and legendary powers count like a strong line of the
 * item's tier, set pieces get 10% more, and enhancement scales every line. A high score does not
 * mean the piece suits a class: an intelligence staff scores the same on a
 * warrior. */
export function gearScore(t,up=t?.up||0){
 if(!t)return 0
 const m=gain(up),tier=grade(t.lv)*COEF[t.rank]
 let n=0
 for(const [k,v] of [...t.fx,...t.ex])n+=k.startsWith('sk')?120*tier*v:STATS[k]?100*v*m/STATS[k][1]*grade(t.lv)/lineGrade(k,t.lv):0
 if(t.power)n+=100*tier
 return Math.round(n*(t.set>=0?1.1:1))
}
/** A character's score: every worn piece with its own enhancement. */
export const scoreOf=(list,inlay)=>list.reduce((s,t,i)=>s+(t?gearScore(t)+gemScore(inlay,i):0),0)

/** Drop tables: chance per kill, then white/green/blue/purple/orange. */
export const DROPS={
 // Only white and green increase. Per kill, blue stays at .72%, purple .162%, orange .018%.
 mob:{chance:.15,ranks:[.60,.34,.048,.0108,.0012],bless:.0017,soul:.0003,stone:.0008,ore:.012,label:'小怪'},
 elite:{chance:.35,ranks:[.20,.35,.30,.12,.03],bless:.013,soul:.011,stone:.03,ore:.15,scrap:.035,label:'精英'},
 chief:{chance:1,ranks:[0,.20,.50,.25,.05],bless:.15,soul:.03,stone:.2,ore:1,scrap:.12,label:'小首领'},
 solo:{chance:1,ranks:[0,0,0,.85,.15],bless:2,soul:.2,stone:1,label:'单人副本尾王'},
 raid:{chance:1,ranks:[0,0,0,.60,.40],bless:2,soul:.35,stone:2,label:'团队副本尾王'}
}
export function rollRank(table,rng=Math.random){
 let r=rng()
 for(const [i,w] of table.ranks.entries()){if(r<w)return i;r-=w}
 return 0
}
/** Old six-slot gear (护符 胸甲 护腕 靴子 戒指 徽章 + 圣物) becomes new gear
 * of a matching quality; relics are gone. */
const OLD_SLOT=[5,2,3,4,6,1],OLD_RANK=[0,2,3,4]
export function migrateGear(data,rng=Math.random){
 if(data.gearV===2)return data
 const equip=Array(7).fill(0),up=Array(7).fill(0),bag=[]
 const oldUp=Array.isArray(data.up)?data.up:[]
 oldUp.forEach((n,s)=>{if(s<6)up[OLD_SLOT[s]]=n|0})
 for(const t of Array.isArray(data.bag)?data.bag:[]){
  if(!t||!Number.isSafeInteger(t.slot)||!Number.isSafeInteger(t.rank))continue
  if(t.slot===6||t.rank>=4)continue
  const slot=OLD_SLOT[t.slot],n={uid:t.uid,...makeItem(OLD_RANK[t.rank]??0,slot,t.lv??(t.rank>=2?20:5),rng,-1,data.hero),required:1,lock:!!t.lock,page:t.page===2?2:0}
  if(Array.isArray(data.equip)&&data.equip[t.slot]===t.uid)equip[slot]=t.uid
  bag.push(n)
 }
 return {...data,gearV:2,bag,equip,up,dust:data.dust|0,stone:data.stone|0,sets:undefined}
}
/** 2026-12 rework (forgeV 1). Enhancement moves from the slot onto the piece
 * worn in it, never for less than it gave; 星尘 and 强化石 turn into 祝福 and
 * gold; 射手 change cloth for leather. Returns a new object. */
const OLD_UP=n=>n<=6?n:n<=8?7:n<=10?8:9
export function reforge(data){
 if(data.forgeV===1)return data
 const up=Array.isArray(data.up)?data.up:[],equip=Array.isArray(data.equip)?data.equip:[]
 let spare=0
 const bag=(Array.isArray(data.bag)?data.bag:[]).map(t=>{
  if(!t)return t
  const s=equip.indexOf(t.uid);t=dress({...t},data.hero)
  if(s>=0&&t.slot===s&&up[s]>0){const n=OLD_UP(up[s]|0);t.up=n;spare+=Math.max(0,(up[s]|0)-13)}
  return t
 })
 // A slot that was raised but stands empty: its work comes back as 祝福.
 for(let s=0;s<7;s++)if(up[s]>0&&!bag.some(t=>t?.uid===equip[s]&&t.slot===s)){const n=Math.min(6,up[s]|0);spare+=n}
 const {dust=0,forgeStone=0,...rest}=data,bless=Math.min(150,Math.round((dust|0)/70)+Math.round((forgeStone|0)/10))+spare
 return {...rest,forgeV:1,bag,bless:(data.bless|0)+bless}
}
/** 黎晓 and 柳行歌 wear leather now: their own cloth becomes the same in leather. */
export function dress(t,hero){
 if(t.armor!=='布甲'||armorOf(hero)!=='皮甲')return t
 t.armor='皮甲'
 t.fx=t.fx.map(([k,v],i)=>[k,['hp','arm','res'].includes(k)?Math.min(999,round(k,v*1.08/.82)):v])
 return t
}
/** Old warehouse items are converted the same way. */
export function migrateBankItems(items,rng=Math.random){
 return items.filter(t=>t&&(t.fx||t.slot!==6&&t.rank<4)).map(t=>t.fx?t:{uid:t.uid,...makeItem(OLD_RANK[t.rank]??0,OLD_SLOT[t.slot],t.lv??20,rng),lock:!!t.lock})
}
