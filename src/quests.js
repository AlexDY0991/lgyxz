/** Things to do besides hunting: three daily commissions and a chain of
 * bounties from level 7 up. Both are made of the same small goals, and a
 * goal is finished by deeds the scene reports (journey.js deed()).
 *   site     beat n foes round a named place of a large open map
 *   elite    beat n elites, wherever they are
 *   boss     beat one field boss
 *   dungeon  clear any dungeon
 *   job      an errand at a named place: track, find, hold or escort (jobs.js)
 *   duel     one match: spar, arena or coach
 *   forge    one upgrade at the smith */
import {zones,packLevels,closed} from './world.js'
import {killXp,level,plainNeed,reach,guideStep,haulText} from './loot.js'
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
 * strong foe, and something else: an errand, a match, a hammer blow. Never a
 * dungeon: those pay by the week. The same day always gives
 * the same three, so logging out does not reroll them. */
export function rollDaily(day,name,lv){
 let seed=hash(day+'/'+name)
 const next=n=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9>>>0;return ((seed^seed>>>13)>>>0)%n}
 const pick=list=>list[next(list.length)]
 const fit=(list,room)=>{const l=list.filter(v=>v.lv<=lv+1&&v.lv>=lv-room);return l.length?l:[list.reduce((a,b)=>Math.abs(b.lv-lv)<Math.abs(a.lv-lv)?b:a)]}
 const place=pick(fit(huntSites,4)),turn=next(9)
 // Two days in three the first one is an errand rather than a hunt.
 const job=['track','find','hold','escort',0,0][turn%6]||turn>5&&['find','track','hold'][turn-6]
 const hunt=job&&lv>5?{k:'job',job,ref:place.id,n:job==='find'?4:1}:{k:'site',ref:place.id,n:place.foes>=11?15:10}
 const bosses=fieldBosses.filter(b=>b.lv<=lv+1&&b.lv>=lv-5)
 const strong=bosses.length&&next(2)?{k:'boss',ref:pick(bosses).id,n:1}:{k:'elite',n:3}
 const spare=pick(fit(huntSites,4).filter((s,i,l)=>s.id!==place.id||l.length===1)),kind=pick(lv>=8?['job','duel','forge']:['duel','forge'])
 const other=kind==='job'?{k:'job',job:pick(['track','find','hold','escort'].filter(j=>j!==hunt.job)),ref:spare.id,n:1}:{k:kind,n:1}
 if(other.job==='find')other.n=4
 return {day,lv,list:[hunt,strong,other].map(g=>({...g,got:0})),all:false}
}
export const dailyDone=d=>d?d.list.filter(g=>g.got>=g.n).length:0
export const dailyPay=lv=>({xp:Math.round(killXp(lv)*4)*10,gold:30+8*lv,stone:1})
export const dailyChest=(lv,gem=false)=>({xp:0,gold:60+10*lv,bless:2,stone:1,rank:2,...gem&&lv>=GEM_LV?{gem:2}:{}})

/** Bounties open one after another; each waits for its level. rank: quality
 * of the gear it always gives (2 blue, 3 purple), slot: which piece. What is
 * written on each sheet is in ui/papers.js. */
const board=[
 {id:'b1',lv:7,title:'雪线上的脚印',goal:{k:'job',job:'track',ref:'north',n:1},gear:[2,4]},
 {id:'b2',lv:8,title:'停转的风车',goal:{k:'job',job:'hold',ref:'windmill',n:1}},
 {id:'b3',lv:9,title:'工头还在上工',goal:{k:'boss',ref:'foreman',n:1},gear:[2,0]},
 {id:'b4',lv:10,title:'挑硬的打',goal:{k:'elite',n:4},gear:[2,1]},
 {id:'b5',lv:11,title:'断钟不该再响',goal:{k:'boss',ref:'bellguard',n:1},gear:[2,5]},
 {id:'b6',lv:12,title:'第七班的矿灯',goal:{k:'job',job:'find',ref:'mine',n:5,what:'矿灯'}},
 {id:'b7',lv:13,title:'熔渣坡的火种',goal:{k:'site',ref:'slag',n:18},gear:[2,2]},
 {id:'b8',lv:14,title:'骨头记得路',goal:{k:'boss',ref:'bone',n:1},gear:[3,3]},
 {id:'b9',lv:15,title:'峡谷里的风铃',goal:{k:'job',job:'hold',ref:'canyon',n:1},gear:[2,6]},
 {id:'b10',lv:17,title:'尖石林的抄写员',goal:{k:'site',ref:'spires',n:20},gear:[2,4]},
 {id:'b11',lv:19,title:'第十三响之后',goal:{k:'boss',ref:'warden',n:1},gear:[3,0]},
 {id:'b12',lv:21,title:'只进不出的脚印',goal:{k:'job',job:'track',ref:'landing',n:1},gear:[2,4]},
 {id:'b13',lv:22,title:'掉下来的星',goal:{k:'job',job:'escort',ref:'stars',n:1}},
 {id:'b14',lv:24,title:'潮水的主人',goal:{k:'boss',ref:'tidelord',n:1},gear:[3,2]},
 {id:'b15',lv:25,title:'刻着名字的小钟',goal:{k:'job',job:'find',ref:'pit',n:5,what:'小钟'},gear:[2,1]},
 {id:'b16',lv:26,title:'监工不认日落',goal:{k:'boss',ref:'overseer',n:1},gear:[3,0]},
 {id:'b17',lv:27,title:'灯笼长街',goal:{k:'job',job:'track',ref:'street',n:1},gear:[2,6]},
 {id:'b18',lv:28,title:'停摆的旧晷',goal:{k:'boss',ref:'sundial',n:1},gear:[3,5]},
 {id:'b19',lv:29,title:'第八块石头',goal:{k:'site',ref:'names',n:22},gear:[2,3]},
 {id:'b20',lv:30,title:'替我们敲一次门',goal:{k:'boss',ref:'porter',n:1},gear:[3,6]},
 {id:'b21',lv:31,title:'雪停在半空',goal:{k:'job',job:'escort',ref:'snowroad',n:1},gear:[2,4]},
 {id:'b22',lv:31,title:'树上的名字',goal:{k:'job',job:'find',ref:'woods',n:6,what:'小钟'}},
 {id:'b23',lv:32,title:'白鹿不认路',goal:{k:'boss',ref:'whitestag',n:1},gear:[3,3]},
 {id:'b24',lv:32,title:'湖面下有人',goal:{k:'site',ref:'stilllake',n:24},gear:[2,1]},
 {id:'b25',lv:33,title:'冰下的钳子',goal:{k:'boss',ref:'icemonarch',n:1},gear:[3,2]},
 {id:'b26',lv:33,title:'今晚客满',goal:{k:'site',ref:'innyard',n:24},gear:[2,6]},
 {id:'b27',lv:34,title:'叮，叮，叮',goal:{k:'boss',ref:'icemonk',n:1},gear:[3,5]},
 {id:'b28',lv:34,title:'石桥两头',goal:{k:'job',job:'escort',ref:'icebridge',n:1}},
 {id:'b29',lv:35,title:'把钟埋下去的人',goal:{k:'boss',ref:'bellburier',n:1},gear:[3,0]},
 {id:'b30',lv:36,title:'太阳不下山',goal:{k:'job',job:'escort',ref:'sandway',n:1},gear:[2,4]},
 {id:'b31',lv:36,title:'半座城',goal:{k:'job',job:'find',ref:'oldcity',n:6,what:'砖'}},
 {id:'b32',lv:37,title:'沙子底下的王',goal:{k:'boss',ref:'quickcrab',n:1},gear:[3,1]},
 {id:'b33',lv:37,title:'昨天的价钱',goal:{k:'job',job:'hold',ref:'springstairs',n:1},gear:[2,2]},
 {id:'b34',lv:38,title:'账对不上',goal:{k:'boss',ref:'ledger',n:1},gear:[3,6]},
 {id:'b35',lv:38,title:'长巷收摊',goal:{k:'job',job:'find',ref:'bazaarlane',n:5,what:'小钟'}},
 {id:'b36',lv:39,title:'往回走的影子',goal:{k:'boss',ref:'backdial',n:1},gear:[3,3]},
 {id:'b37',lv:39,title:'漏完的沙',goal:{k:'site',ref:'hourfield',n:28},gear:[2,5]},
 {id:'b38',lv:40,title:'第五个守门的人',goal:{k:'boss',ref:'fifthporter',n:1},gear:[3,4]}
]
/** Only what the open levels can reach; the rest waits with its map. */
export const bounties=board.filter(b=>b.lv<=LEVEL_CAP)
/** An errand that ends with a choice: the second answer pays in coin and
 * a stone for the smith, the first in gear. */
export const altPay=(r,alt)=>alt?{...r,rank:undefined,slot:undefined,gold:Math.round(r.gold*1.6),bless:(r.bless||0)+1}:{...r,rank:r.rank||2}
export const bountyPay=b=>({xp:Math.round(killXp(b.lv)*6)*10,gold:60+14*b.lv,stone:2,...b.goal.k==='boss'?{bless:2}:{},...b.gear?{rank:b.gear[0],slot:b.gear[1]}:{}})
/** What a finished story pays, once: the main chapters like a big bounty. */
/** From the second volume on a chapter pays a fixed sum: what a whole level
 * would ask without the slow climb. */
export const talePay=t=>({xp:t.part>5?plainNeed(t.lv):Math.round(killXp(t.lv)*(t.part?9:6))*10,gold:60+16*t.lv,bless:t.part?2:1,stone:t.part?3:2,...t.part>1?{rank:3}:{}})
/** The first bounty not finished, whatever level it asks for. */
export const bountyOf=p=>bounties.find(b=>!p.tasks.includes(b.id))||null
export const bountyOpen=p=>{const b=bountyOf(p);return b&&reach(p)>=b.lv&&!guideStep(p)?b:null}

/** Words for a goal: what to do, and what to know about it. */
export function goalText(g){
 const boss=g.k==='boss'&&fieldBosses.find(b=>b.id===g.ref),site=g.k==='site'&&siteOf(g.ref)
 if(g.k==='job'){
  const at=siteOf(g.ref).name
  return {track:['追脚印','到'+at+'找到脚印，跟到尽头'],find:['找回'+(g.what||'失物'),'在'+at+'一带找 '+g.n+' 件，走近了会发光'],hold:['守灯','到'+at+'点起灯，守满一分钟'],escort:['送灯','到'+at+'接上灯，陪它走到头'],dig:['挖出宝藏','地图上的叉画在'+at]}[g.job]
 }
 return site?['清剿'+site.name,'在'+site.name+'一带打倒 '+g.n+' 只怪物']
  :boss?['讨伐'+boss.name,boss.lv+' 级野外首领，建议组队']
  :g.k==='elite'?['猎杀精英','打倒 '+g.n+' 只精英，带词缀的也算']
  :g.k==='dungeon'?['通关副本','任意单人或团队副本一次']
  :g.k==='duel'?['比试一场','切磋、竞技场、和机器人打都算，不论输赢']
  :['强化一次','到云冠港找老铁，成败都算']
}
export function payText(r){
 return [r.xp?r.xp+' 经验':'',haulText(r),r.gem?'宝石 ×'+r.gem:'',
  r.rank?(r.rank===3?'史诗':'精良')+(r.slot===undefined?'装备':SLOTS[r.slot]):''].filter(Boolean)
}
/** Does this deed count toward goal g? */
export const counts=(g,d)=>g.k===d.k&&(g.k==='job'?g.job===d.job&&g.ref===d.ref:g.k==='site'?atSite(g.ref,d):g.ref===undefined||g.ref===d.ref)

const whole=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
const kinds=['site','job','elite','boss','dungeon','duel','forge']
const goalOk=g=>g&&kinds.includes(g.k)&&whole(g.n,1,99)&&whole(g.got,0,99)&&(g.k==='site'||g.k==='job'&&['track','find','hold','escort'].includes(g.job)?!!siteOf(g.ref):g.k==='boss'?fieldBosses.some(b=>b.id===g.ref):g.ref===undefined)
/** Saved commissions, or null to roll the day again; never an error. */
export function readDaily(d){
 if(!d||!whole(d.day,1,1e6)||!whole(d.lv,1,99)||!Array.isArray(d.list)||d.list.length!==DAILY||!d.list.every(goalOk))return null
 return {day:d.day,lv:d.lv,list:d.list.map(({k,job,ref,n,got})=>({k,...k==='job'?{job}:{},...ref===undefined?{}:{ref},n,got:Math.min(n,got)})),all:d.all===true}
}
export const readBounty=v=>whole(v,0,99)?v:0
