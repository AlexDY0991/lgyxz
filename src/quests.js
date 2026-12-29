/** Things to do besides hunting: three daily commissions and a chain of
 * bounties from level 7 up. Both are made of the same small goals, and a
 * goal is finished by deeds the scene reports (journey.js deed()).
 *   site     beat n foes round a named place of a large open map
 *   elite    beat n elites, wherever they are
 *   boss     beat one field boss
 *   dungeon  clear any dungeon
 *   duel     one match: spar, arena or coach
 *   forge    one upgrade at the smith */
import {zones,packLevels,closed} from './world.js'
import {killXp,level,levelNeed,reach,guideStep} from './loot.js'
import {SLOTS} from './gear.js'
import {LEVEL_CAP} from './core.js'
import {GEM_LV} from './gems.js'

// The large open fields. Place and pack ids are never shared between them.
const fields=[zones[1],zones[40],zones[52],zones[53]],open=fields.filter(z=>!closed.has(z.region))
/** How far past a place's own edge a foe's den still counts as "there". */
export const NEAR=210
const places=fields.flatMap(z=>z.sites.map(s=>({...s,zone:z.id})))
export const siteOf=id=>places.find(s=>s.id===id)
/** o is a spot, with its zone when it may be on another map. */
export const atSite=(id,o)=>{const s=siteOf(id);return !!s&&(o.zone??s.zone)===s.zone&&Math.hypot(o.x-s.x,o.y-s.y)<=s.r+NEAR}
/** Places with enough foes to hunt, and the level of the foes there. */
export const huntSites=open.flatMap(z=>z.sites.map(s=>{
 const near=z.packs.filter(g=>!g.chief&&atSite(s.id,g))
 const lvs=near.map(g=>packLevels(z)[g.id])
 return {id:s.id,zone:z.id,name:s.name,lv:near.length?Math.round(lvs.reduce((a,b)=>a+b,0)/near.length):0,gap:Math.max(...lvs)-Math.min(...lvs),foes:near.reduce((n,g)=>n+g.enemies.length,0)}
})).filter(s=>s.foes>=5&&s.gap<=4)
export const fieldBosses=fields.flatMap(z=>z.packs.filter(g=>g.chief?.skill).map(g=>({id:g.id,zone:z.id,name:g.chief.name,lv:packLevels(z)[g.id]})))

export const DAILY_FROM=5,DAILY=3
/** The day turns at midnight in Beijing, whatever clock the player uses. */
export const dayOf=ms=>Math.floor((ms+8*3600e3)/864e5)
const hash=s=>{let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
/** Three commissions for one hero and one day: a hunt near their level, a
 * strong foe, and something other than hunting. The same day always gives
 * the same three, so logging out does not reroll them. */
export function rollDaily(day,name,lv){
 let seed=hash(day+'/'+name)
 const next=n=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9>>>0;return ((seed^seed>>>13)>>>0)%n}
 const pick=list=>list[next(list.length)]
 const fit=(list,room)=>{const l=list.filter(v=>v.lv<=lv+1&&v.lv>=lv-room);return l.length?l:[list.reduce((a,b)=>Math.abs(b.lv-lv)<Math.abs(a.lv-lv)?b:a)]}
 const place=pick(fit(huntSites,4)),hunt={k:'site',ref:place.id,n:place.foes>=11?15:10}
 const bosses=fieldBosses.filter(b=>b.lv<=lv+1&&b.lv>=lv-5)
 const strong=bosses.length&&next(2)?{k:'boss',ref:pick(bosses).id,n:1}:{k:'elite',n:3}
 const other={k:pick(lv>=8?['dungeon','duel','forge']:['duel','forge']),n:1}
 return {day,lv,list:[hunt,strong,other].map(g=>({...g,got:0})),all:false}
}
export const dailyDone=d=>d?d.list.filter(g=>g.got>=g.n).length:0
export const dailyPay=lv=>({xp:Math.round(killXp(lv)*4)*10,gold:30+8*lv,dust:2,stone:1})
export const dailyChest=(lv,gem=false)=>({xp:0,gold:60+10*lv,dust:5,stone:2,forge:1,rank:2,...gem&&lv>=GEM_LV?{gem:2}:{}})

/** Bounties open one after another; each waits for its level. rank: quality
 * of the gear it always gives (2 blue, 3 purple), slot: which piece. */
const board=[
 {id:'b1',lv:7,title:'雪线上的脚印',goal:{k:'site',ref:'north',n:15},gear:[2,4],
  text:'木屋的猎人说，北坡的狼群这几天一直往南看，像是在等什么人下山。先把它们赶回林子里。'},
 {id:'b2',lv:8,title:'停转的风车',goal:{k:'site',ref:'windmill',n:12},
  text:'风车三天没转了，磨坊主听见叶片里有铃声。把盘踞在农庄的怪物清掉，让他敢去看一眼。'},
 {id:'b3',lv:9,title:'工头还在上工',goal:{k:'boss',ref:'foreman',n:1},gear:[2,0],
  text:'伐木场早就停工了，可每到傍晚，旋锯还会响。那位工头不知道钟已经敲过，还在催大家干活。'},
 {id:'b4',lv:10,title:'挑硬的打',goal:{k:'elite',n:4},gear:[2,1],
  text:'守夜人在悬赏板上钉了张新纸条：最近有些怪物身上带着异样的力量，见到就别放过。'},
 {id:'b5',lv:11,title:'断钟不该再响',goal:{k:'boss',ref:'bellguard',n:1},gear:[2,5],
  text:'断成两半的钟，昨夜又响了一声。守在那里的东西把回声当成了命令。等它一圈圈的回响过去，再靠近。'},
 {id:'b6',lv:12,title:'第七班的矿灯',goal:{k:'site',ref:'mine',n:18},
  text:'废弃矿场里还有一盏灯亮着。第七班的家属托人来问，能不能把路清出来，让他们进去看看。'},
 {id:'b7',lv:13,title:'熔渣坡的火种',goal:{k:'site',ref:'slag',n:18},gear:[2,2],
  text:'熔渣坡的地面还是烫的。有人看见书吏在那里抄写火焰的形状，抄完一页，就多一只怪物。'},
 {id:'b8',lv:14,title:'骨头记得路',goal:{k:'boss',ref:'bone',n:1},gear:[3,3],
  text:'沙骨巨兽死过一次，又自己走了回来。它一抬脚，脚下的沙就往下陷，看见红圈就赶紧挪开。'},
 {id:'b9',lv:15,title:'峡谷里的风铃',goal:{k:'site',ref:'canyon',n:20},gear:[2,6],
  text:'枯树上那串小铃，风停了也在响。峡谷里的怪物都在往铃声那边聚，得有人先走进去。'},
 {id:'b10',lv:17,title:'尖石林的抄写员',goal:{k:'site',ref:'spires',n:20},gear:[2,4],
  text:'尖石上刻满了名字，全是当年跟着军团开拔的人。抄写员每天擦掉一个，去拦住他们。'},
 {id:'b11',lv:19,title:'第十三响之后',goal:{k:'boss',ref:'warden',n:1},gear:[3,0],
  text:'铜牌上写着：“第十三响之后，换我守。”钟楼守望者守得太久，已经不记得要等谁来换班了。'},
 {id:'b12',lv:21,title:'只进不出的脚印',goal:{k:'site',ref:'landing',n:20},gear:[2,4],
  text:'沉星滩上全是脚印，每一行都朝着雾里走。守夜人想在滩上搭个营地，先把潮壳蟹赶开。'},
 {id:'b13',lv:22,title:'掉下来的星',goal:{k:'site',ref:'stars',n:20},
  text:'陨星落地以后还在发热，虫子绕着它转，像在守灵。清出一条路，让人看看星星里到底装着什么。'},
 {id:'b14',lv:24,title:'潮水的主人',goal:{k:'boss',ref:'tidelord',n:1},gear:[3,2],
  text:'鲸骨湾里住着一只大得不像话的蟹。云海退走那天它没来得及走，现在觉得整片海滩都欠它的。'},
 {id:'b15',lv:25,title:'刻着名字的小钟',goal:{k:'site',ref:'pit',n:22},gear:[2,1],
  text:'矿工挖出一口拇指大的钟，上面刻着他自己的名字。他没敢敲，可从那天起，矿坑里就没人下工了。'},
 {id:'b16',lv:26,title:'监工不认日落',goal:{k:'boss',ref:'overseer',n:1},gear:[3,0],
  text:'星矿监工说，天没黑就不算收工。这里的天已经很久没黑过了，得有人去替大家请个假。'},
 {id:'b17',lv:27,title:'灯笼长街',goal:{k:'site',ref:'street',n:22},gear:[2,6],
  text:'失钟镇外的灯笼每晚自己亮。影子从灯下走过，走的全是昨天的路。跟着它们走的人，没有一个回来吃早饭。'},
 {id:'b18',lv:28,title:'停摆的旧晷',goal:{k:'boss',ref:'sundial',n:1},gear:[3,5],
  text:'观星台上的铜晷早就停了，可它的影子还在转。守着它的东西把每个人都当成了走错的指针。'},
 {id:'b19',lv:29,title:'第八块石头',goal:{k:'site',ref:'names',n:22},gear:[2,3],
  text:'八块石头，七个名字。守名人不许任何人靠近被凿平的那一块，可它自己每晚都跪在那里。'},
 {id:'b20',lv:30,title:'替我们敲一次门',goal:{k:'boss',ref:'porter',n:1},gear:[3,6],
  text:'信上说，请替我们去敲一次门。门在钟楼脚下，门人还在。他问的第一句话是：“你们来了几个？”'},
 {id:'b21',lv:31,title:'雪停在半空',goal:{k:'site',ref:'snowroad',n:22},gear:[2,4],
  text:'山路上的雪片悬着不落，伸手一碰就碎。归钟人说，先把大路清出来，别的事等天亮了再讲，虽然这里没有天亮。'},
 {id:'b22',lv:31,title:'树上的名字',goal:{k:'site',ref:'woods',n:22},
  text:'挂钟林里每棵树都挂着小钟，每口钟都有主人。影子正在一口一口往下摘，得赶在它们前头。'},
 {id:'b23',lv:32,title:'白鹿不认路',goal:{k:'boss',ref:'whitestag',n:1},gear:[3,3],
  text:'白鹿王每天沿着同一条脚印走一圈，走了很多年。它把每个挡在路上的人，都当成了多出来的一步。'},
 {id:'b24',lv:32,title:'湖面下有人',goal:{k:'site',ref:'stilllake',n:24},gear:[2,1],
  text:'冰下面站着一排人影，抬头看着上面。钓鱼的说，只要冰面上一打架，他们就会往旁边让一让。'},
 {id:'b25',lv:33,title:'冰下的钳子',goal:{k:'boss',ref:'icemonarch',n:1},gear:[3,2],
  text:'静湖的冰裂过一次，裂缝是圆的。守在裂缝边上的那只蟹，壳上结的冰比湖面还厚。'},
 {id:'b26',lv:33,title:'今晚客满',goal:{k:'site',ref:'innyard',n:24},gear:[2,6],
  text:'雪下驿站的灯一直亮着，门口排了很长的队。排队的人你推我挤，可没有一个留下脚印。'},
 {id:'b27',lv:34,title:'叮，叮，叮',goal:{k:'boss',ref:'icemonk',n:1},gear:[3,5],
  text:'修院里有人在敲冰，敲三下，停一下，再敲三下。他说冰里冻着一口钟，不许任何人帮忙。'},
 {id:'b28',lv:34,title:'石桥两头',goal:{k:'site',ref:'icebridge',n:24},
  text:'蓝冰峡的石桥只有一尺多宽。两头的守卫都说桥那边是坏人，它们互相守了很多年，谁也没过去看过。'},
 {id:'b29',lv:35,title:'把钟埋下去的人',goal:{k:'boss',ref:'bellburier',n:1},gear:[3,0],
  text:'他挖了很深的坑，又一锹一锹填平。问他埋了什么，他摇摇头，把手指竖在嘴边。'},
 {id:'b30',lv:36,title:'太阳不下山',goal:{k:'site',ref:'sandway',n:24},gear:[2,4],
  text:'商队走到这里就停了，因为领队说等太阳落山再赶路。他们等了很久，骆驼都老了。'},
 {id:'b31',lv:36,title:'半座城',goal:{k:'site',ref:'oldcity',n:24},
  text:'城只剩屋顶露在外面。屋顶上有人在补墙，一块砖，一抹泥，说等砌完就能住人了。'},
 {id:'b32',lv:37,title:'沙子底下的王',goal:{k:'boss',ref:'quickcrab',n:1},gear:[3,1],
  text:'流沙蟹王不追人，它只管把脚下的沙往下抽。站着不动的人，会发现自己越来越矮。'},
 {id:'b33',lv:37,title:'昨天的价钱',goal:{k:'site',ref:'springstairs',n:24},gear:[2,2],
  text:'泉水一口一枚铜钱，昨天一个一百枚。卖水的姑娘不肯涨价，讨价还价的影子就堵在台阶上不走。'},
 {id:'b34',lv:38,title:'账对不上',goal:{k:'boss',ref:'ledger',n:1},gear:[3,6],
  text:'集市的账房说少了一天，要从每个人身上补回来。他算得很快，可他自己那一栏，一直是空的。'},
 {id:'b35',lv:38,title:'长巷收摊',goal:{k:'site',ref:'bazaarlane',n:26},
  text:'集市长巷的摊子从来不收。摆出来的钟一口比一口小，最小的那口，上面刻着一个孩子的名字。'},
 {id:'b36',lv:39,title:'往回走的影子',goal:{k:'boss',ref:'backdial',n:1},gear:[3,3],
  text:'日晷的影子在倒着走。跟着它走的人，会先忘记今天，再忘记昨天，最后忘记自己为什么来。'},
 {id:'b37',lv:39,title:'漏完的沙',goal:{k:'site',ref:'hourfield',n:28},gear:[2,5],
  text:'一地都是破沙漏，沙还在往外流。守在这里的东西把沙捧起来，再倒回去，从来没有倒满过一次。'},
 {id:'b38',lv:40,title:'第五个守门的人',goal:{k:'boss',ref:'fifthporter',n:1},gear:[3,4],
  text:'门人问了和上一座钟楼一样的话：“你们来了几个？” 这一次他没等回答，先把沙漏翻了过来。'}
]
/** Only what the open levels can reach; the rest waits with its map. */
export const bounties=board.filter(b=>b.lv<=LEVEL_CAP)
export const bountyPay=b=>({xp:Math.round(killXp(b.lv)*6)*10,gold:60+14*b.lv,dust:3,stone:2,...b.goal.k==='boss'?{forge:1}:{},...b.gear?{rank:b.gear[0],slot:b.gear[1]}:{}})
/** What a finished story pays, once: the main chapters like a big bounty. */
/** From the second volume on a chapter is worth about a whole level, so the
 * story carries half of the climb. */
export const talePay=t=>({xp:t.part>5?levelNeed(t.lv):Math.round(killXp(t.lv)*(t.part?9:6))*10,gold:60+16*t.lv,dust:t.part?4:3,stone:t.part?3:2,...t.part>1?{rank:3}:{}})
/** The first bounty not finished, whatever level it asks for. */
export const bountyOf=p=>bounties.find(b=>!p.tasks.includes(b.id))||null
export const bountyOpen=p=>{const b=bountyOf(p);return b&&reach(p)>=b.lv&&!guideStep(p)?b:null}

/** Words for a goal: what to do, and what to know about it. */
export function goalText(g){
 const boss=g.k==='boss'&&fieldBosses.find(b=>b.id===g.ref),site=g.k==='site'&&siteOf(g.ref)
 return site?['清剿'+site.name,'在'+site.name+'一带打倒 '+g.n+' 只怪物']
  :boss?['讨伐'+boss.name,boss.lv+' 级野外首领，建议组队']
  :g.k==='elite'?['猎杀精英','打倒 '+g.n+' 只精英，带词缀的也算']
  :g.k==='dungeon'?['通关副本','任意单人或团队副本一次']
  :g.k==='duel'?['比试一场','切磋、竞技场、和机器人打都算，不论输赢']
  :['强化一次','到云冠港找老铁，成败都算']
}
export function payText(r){
 return [r.xp?r.xp+' 经验':'',r.gold+' 金',r.dust?r.dust+' 星尘':'',r.stone?'洗炼石 ×'+r.stone:'',r.forge?'强化石 ×'+r.forge:'',r.gem?'宝石 ×'+r.gem:'',
  r.rank?(r.rank===3?'史诗':'精良')+(r.slot===undefined?'装备':SLOTS[r.slot]):''].filter(Boolean)
}
/** Does this deed count toward goal g? */
export const counts=(g,d)=>g.k===d.k&&(g.k==='site'?atSite(g.ref,d):g.ref===undefined||g.ref===d.ref)

const whole=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
const kinds=['site','elite','boss','dungeon','duel','forge']
const goalOk=g=>g&&kinds.includes(g.k)&&whole(g.n,1,99)&&whole(g.got,0,99)&&(g.k==='site'?!!siteOf(g.ref):g.k==='boss'?fieldBosses.some(b=>b.id===g.ref):g.ref===undefined)
/** Saved commissions, or null to roll the day again; never an error. */
export function readDaily(d){
 if(!d||!whole(d.day,1,1e6)||!whole(d.lv,1,99)||!Array.isArray(d.list)||d.list.length!==DAILY||!d.list.every(goalOk))return null
 return {day:d.day,lv:d.lv,list:d.list.map(({k,ref,n,got})=>({k,...ref===undefined?{}:{ref},n,got:Math.min(n,got)})),all:d.all===true}
}
export const readBounty=v=>whole(v,0,99)?v:0
