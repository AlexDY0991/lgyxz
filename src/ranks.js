/** Leaderboards: level, gear score, single stats and dungeon clear times.
 * The host rebuilds every board on a fixed clock (every 30 minutes by
 * default) from the saved characters and recorded clears; players read the
 * latest snapshot. Pure data, shared by server and client. */
import {heroes,dungeons,isRaid,soloRaid} from './core.js'
import {openDungeons,closed} from './world.js'
import {level,stats,slots} from './loot.js'
import {scoreOf} from './gear.js'
import {weekBoards} from './decree.js'
import {weekOf} from './trial-calendar.js'
import {TRIO_OPEN} from './arena.js'
import {SKY_OPEN,skyScore,skyLine} from './sky.js'

export const TOP=50
const pct=v=>Math.round(v*1000)/10+'%'
const int=v=>String(Math.round(v))
/** id, label, group, how to read the value off a character, how to show it. */
export const BOARDS=[
 {id:'lv',label:'等级',group:'综合',get:c=>c.lv*1e9+c.xp,show:r=>r.lv+' 级'},
 {id:'score',label:'装备评分',group:'综合',get:c=>c.score,show:r=>int(r.v)},
 ...TRIO_OPEN?[{id:'trio',label:'3v3 胜场',group:'综合',least:1,get:c=>c.trio||0,show:r=>r.v+' 胜',note:'竞技场三对三的胜场，对面三人都是真人时计入',none:'还没有胜场'}]:[],
 ...SKY_OPEN?[{id:'sky',label:'飞行挑战',group:'综合',least:1,get:c=>skyScore(c.fly),show:r=>skyLine(r.v),note:'通过的关卡多者在前，关卡数相同时比总用时。在云冠港找试飞员参加',none:'还没有成绩'}]:[],
 ...closed.has('P4')?[]:[{id:'tower',label:'回响之塔',group:'综合',least:1,get:c=>c.tower||0,show:r=>'第 '+r.v+' 层',note:'通过的最高一层。在守夜人的火堆进入',none:'还没有人爬过塔'},
  {id:'vigil',label:'守夜战',group:'综合',least:1,get:c=>c.vigil||0,show:r=>r.v+' 波',note:'守住的最多波数。在守夜人的火堆进入',none:'还没有人守过夜'}],
 {id:'atk',label:'攻击力',group:'属性',get:c=>c.st.atk,show:r=>int(r.v)},
 {id:'mag',label:'法术强度',group:'属性',get:c=>c.st.mag,show:r=>int(r.v)},
 {id:'hp',label:'生命',group:'属性',get:c=>c.st.hp,show:r=>int(r.v)},
 {id:'arm',label:'护甲',group:'属性',get:c=>c.st.arm,show:r=>int(r.v)},
 {id:'res',label:'魔抗',group:'属性',get:c=>c.st.res,show:r=>int(r.v)},
 {id:'crit',label:'致命',group:'属性',get:c=>c.st.crit,show:r=>pct(r.v)},
 {id:'cdmg',label:'致命伤害',group:'属性',get:c=>c.st.cdmg,show:r=>pct(r.v)},
 {id:'haste',label:'急速',group:'属性',get:c=>c.st.haste,show:r=>pct(r.v)},
 {id:'dodge',label:'闪避',group:'属性',get:c=>c.st.dodge,show:r=>pct(r.v)},
 {id:'heal',label:'治疗加成',group:'属性',get:c=>c.st.heal,show:r=>pct(r.v)},
 {id:'boss',label:'首领克制',group:'属性',get:c=>c.st.boss,show:r=>pct(r.v)},
 ...openDungeons().flatMap(i=>{
  const d=dungeons[i],board={id:'d'+i,label:d.name,group:'副本',dungeon:i,party:isRaid(i),show:r=>clock(r.v)}
  return isRaid(i)?[board,...soloRaid(d.id)?[{...board,id:'solo'+i,label:d.name+' · 单人',solo:true}]:[],{...board,id:'ai'+i,label:d.name+' · AI',ai:true}]:[board]
 })
]
export const clock=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0')
export const boardOf=id=>BOARDS.find(b=>b.id===id)

/** One ranked character from a saved profile. */
export function entry(p){
 const st=stats(p)
 return {name:p.name,hero:p.hero,lv:level(p),xp:p.xp,score:scoreOf(slots(p),p.up,p.inlay),st,best:{...p.best},trio:p.counts?.trioWin||0,fly:p.sky,tower:p.tower?.[2]||0,vigil:p.vigil?.[2]||0,climb:p.climb}
}
const teamKey=team=>team.map(m=>m.name).sort().join('|')
/** Every board from the characters and the clear records.
 * Returns {boards:{id:[rows]}, index:{id:Map(name -> {rank,v})}}. */
export function build(chars,clears,now=Date.now()){
 const week=weekBoards(chars,clears,weekOf(now))
 // A clear under this week's rule stands on the boards of the week alone.
 clears=clears.filter(c=>!c.team[0]?.week)
 const boards={},index={}
 for(const b of BOARDS){
  let rows
  if(b.dungeon!==undefined){
   // A team keeps only its best time; anyone on a team shares its rank.
   const best=new Map()
   // Solo dungeons also take each character's own best from before the
   // boards existed (shown as an earlier record).
   const earlier=b.party?[]:chars.filter(c=>c.best?.[dungeons[b.dungeon].id]>0)
    .map(c=>({dungeon:b.dungeon,seconds:c.best[dungeons[b.dungeon].id],team:[{name:c.name,hero:c.hero,lv:c.lv}],at:0}))
   for(const c of [...clears,...earlier]){
    if(c.dungeon!==b.dungeon||!!b.solo!==!!c.team[0]?.solo||!!b.ai!==!!c.team[0]?.ai)continue
    const k=teamKey(c.team),had=best.get(k)
    // On a tie the dated clear wins over the undated earlier record.
    if(!had||c.seconds<had.seconds||c.seconds===had.seconds&&c.at>0&&(!had.at||c.at<had.at))best.set(k,c)
   }
   rows=[...best.values()].sort((u,v)=>u.seconds-v.seconds||u.at-v.at)
    .map(c=>({v:c.seconds,team:c.team,at:c.at}))
  }else{
   rows=chars.map(c=>({v:b.get(c),name:c.name,hero:c.hero,lv:c.lv,score:c.score})).filter(r=>!b.least||r.v>=b.least)
    .sort((u,v)=>v.v-u.v||v.score-u.score||(u.name<v.name?-1:1))
  }
  const map=new Map()
  rows.forEach((r,i)=>{
   r.rank=i+1
   for(const n of r.team?r.team.map(m=>m.name):[r.name])if(!map.has(n))map.set(n,{rank:i+1,v:r.v})
  })
  index[b.id]=map
  boards[b.id]=rows.slice(0,TOP)
 }
 return {boards,index,week}
}
/** The next refresh time after now, on a clock of `every` ms (aligned to the
 * hour, so a 30-minute clock turns at :00 and :30). */
export const nextTurn=(now,every)=>Math.floor(now/every)*every+every
/** Short role label for a hero number. */
export const roleOf=h=>heroes[h-1]?.role||''
