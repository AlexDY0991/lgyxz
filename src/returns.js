/** 归还小钟: twenty-four small bells lie about the snow and the sands, each
 * with a name on it. Carried to a keeper at either camp they go home, tell one
 * last line, and every fourth brings a present. What a hero has found is in
 * `seen` under the bell's own id, what was given back under back:<id>. */
import {zones} from './world.js'
import {dst} from './core.js'
import {grant,killXp,level,receiveItem,record,touch,gearName} from './loot.js'
import {makeItem} from './gear.js'

export const KEEPERS=['keeper4','keeper5']
const last={
 belln1:'石头跑进门，喊的第一句话是：“娘，我赶上晚饭了！”',
 belln2:'老魏掀开锅盖，热气把眼镜全糊白了。他也不擦，就那么笑。',
 belln3:'阿桃把新衣裳抖开，比了又比，说：“还是得等你回来试。”',
 belln4:'船老大听见钟响，愣了一下，把桨放下了：“到岸了。”',
 belln5:'小满想起了忘掉的那句词，大声念了出来，念得很慢。',
 belln6:'掌灯的把最后一盏灯点亮，这才坐下，给自己倒了杯水。',
 belln7:'老段卸下担子，数了数脚印：“一步都没多走。”',
 belln8:'木匠把椅子翻过来，在底下刻了日子。刻的是今天。',
 belln9:'冰敲开了。和尚蹲下去，喝到了那口水。',
 belln10:'姐妹俩同时闭了嘴，又同时开口：“你先说。”',
 belln11:'铁匠敲了三下桌子。屋里的人都听懂了，那是“谢谢”。',
 belln12:'有人握着他的手，把剩下的半个字写完了。',
 belln13:'赶骆驼的终于唱对了一句。骆驼停下来，回头看他。',
 belln14:'阿贵找到了那枚钱，就在他自己的鞋里。',
 belln15:'墙修好了。他在墙根种了一棵枣树，说明年就能吃。',
 belln16:'姑娘的水卖完了。最后一碗，她留给了自己。',
 belln17:'鱼咬钩了。老头看了看，又把它放了回去。',
 belln18:'醒木又响了一声：“——且听我，今日说完。”',
 belln19:'老板揉揉鼻子，把铺子的窗全推开了。一条街都是香的。',
 belln20:'守桥的兵放下长枪，自己也过了一次桥。',
 belln21:'瓶子吹成了，薄得能看见对面的人。对面的人也在看他。',
 belln22:'学徒合上账本，在最后一页写：“两清。”',
 belln23:'影子动了。娘走出来，陪他看了一下午。',
 belln24:'阿禾把它贴在耳边，听了很久，只说：“这一口，先放我这儿。会有人来取的。”'
}
export const BELLS=[52,53].flatMap(zone=>(zones[zone]?.points||[]).filter(b=>b.bell).map(b=>{
 const near=(zones[zone].sites||[]).slice().sort((a,c)=>dst(a,b)-dst(c,b))[0]
 return {id:b.id,zone,name:b.bell,x:b.x,y:b.y,lv:b.lv,text:b.value,last:last[b.id],near:near?.name||zones[zone].name}
}))
const has=(p,k)=>p.seen.includes(k)
export const bellState=(p,b)=>has(p,'back:'+b.id)?2:has(p,b.id)?1:0
export const bellsBack=p=>BELLS.filter(b=>bellState(p,b)===2).length
export const bellsHeld=p=>BELLS.filter(b=>bellState(p,b)===1)
export const bellPay=lv=>({xp:14*killXp(lv),gold:40+3*lv,dust:1})
/** Presents for the 4th, 8th … 24th bell: [what it says, what it is]. */
export const PRIZES=[
 ['强化石 ×6、洗炼石 ×4',{forge:6,stone:4}],['史诗装备一件',{rank:3}],['1500 金、20 星尘',{gold:1500,dust:20}],
 ['史诗装备一件、强化石 ×6',{rank:3,forge:6}],['强化石 ×12、洗炼石 ×8',{forge:12,stone:8}],['传说装备一件',{rank:4}]
]
/** Hands over everything carried; returns what to tell, or null. */
export function giveBack(d,rng){
 const held=bellsHeld(d)
 if(!held.length)return null
 let n=bellsBack(d);const lv=level(d),sum={xp:0,gold:0,dust:0,forge:0,stone:0},gifts=[],items=[]
 for(const b of held){
  d.seen.push('back:'+b.id);n++
  const pay=bellPay(b.lv);sum.xp+=pay.xp;sum.gold+=pay.gold;sum.dust+=pay.dust
  if(n%4)continue
  const [text,x]=PRIZES[n/4-1];gifts.push([n,text])
  for(const k of ['gold','dust','forge','stone'])sum[k]+=x[k]||0
  if(x.rank){const t=receiveItem(d,makeItem(x.rank,Math.floor(rng()*7),lv,rng,-1,d.hero));items.push(gearName(t))}
 }
 grant(d,sum.xp,sum.gold,sum.dust);d.forgeStone+=sum.forge;d.stone+=sum.stone
 record(d,'归还小钟 · '+n+' / '+BELLS.length,'送回 '+held.length+' 口 · '+sum.gold+' 金 · '+sum.dust+' 星尘'+(items.length?' · '+items.join('、'):''),'g16')
 touch(d)
 return {bells:held.map(b=>b.id),total:n,gifts,items,...sum}
}
