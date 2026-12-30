/** 本周钟令: every Monday one rule for everybody, one dungeon to walk alone and
 * one raid. The rule also holds in 回响之塔. Fixed for the week, the same on
 * every host, read off the date. Pure data and small sums; what a rule does is
 * asked for by combat.js, encounters.js and journey.js through g.law. */
import {weekOf} from './trial-calendar.js'
import {closed,levels} from './world.js'
import {dungeonIds} from './core.js'

export const DECREE_LV=20
/** What the stepper on a dungeon's page (ui/echo.js) and the calls carry in
 * place of a 共鸣 step. */
export const WEEKLY=-1
export const LAWS=[
 {id:'edge',name:'双刃',text:'人和怪打出的伤害都提高三成。',c:'#ff9a6a'},
 {id:'burst',name:'碎响',text:'小怪倒下会炸开，炸得到人，也炸得到怪。把它们引到一起。',c:'#ffc766'},
 {id:'hurry',name:'急钟',text:'技能冷却快两成，怪物出手也更快。',c:'#9fd8ff'},
 {id:'bitter',name:'苦药',text:'血药只有一半效果。每打倒一只怪，全队回 3% 生命。',c:'#8fdba0'},
 {id:'chain',name:'连坐',text:'怪物生命多两成。打中一只，离它最近的那只也受三成伤害。',c:'#c9a4ff'},
 {id:'picked',name:'点将',text:'每五只小怪里有一只精英。打倒它，全队 8 秒内伤害提高四分之一。',c:'#ffd76a'},
 {id:'stand',name:'落脚',text:'怪物生命多一成半。站定一秒后，伤害提高四分之一，受到的伤害减少一成半。',c:'#e0c49a'},
 {id:'rash',name:'末路',text:'首领生命少两成，可是出手更快、更狠。',c:'#ff7f7f'}
]
/** Alone / together. One of the two is always within reach of a free hero. */
const pairs=[['S2','M3'],['S3','M1'],['S1','M5'],['S4','M2'],['S2','M4'],['S5','M1'],['S1','M6']]
const open=id=>!closed.has(id)
export const weekStart=w=>(w*7-3)*864e5-8*36e5
export function decreeOf(week){
 const law=LAWS[(week%LAWS.length+LAWS.length)%LAWS.length],n=pairs.length
 let solo='S1',raid='M1'
 for(let i=0;i<n;i++){const [a,b]=pairs[((week+i)%n+n)%n];if(open(a)&&open(b)){solo=a;raid=b;break}}
 return {week,law,solo,raid,ends:weekStart(week+1)}
}
export const decreeNow=now=>decreeOf(weekOf(now))
/** The decree this dungeon is under right now, if this hero may take it on. */
export function decreeFor(id,lv,now){
 const d=decreeNow(now)
 return lv>=Math.max(DECREE_LV,levels[id])&&(d.solo===id||d.raid===id)?d:null
}

// ---- What a hero did this week -------------------------------------------
/** [week, best alone, best together (seconds), paid: 1 alone, 2 together, 4 both] */
export const weekDone=(p,w)=>p.week?.[0]===w?p.week:[w,0,0,0]
/** [week, highest floor, seconds fought to get there] */
export const climbOf=(p,w)=>p.climb?.[0]===w?p.climb:[w,0,0]
export const decreePay=lv=>({gold:300+15*lv})
export const weekOk=v=>Array.isArray(v)&&v.length===4&&v.every(n=>Number.isInteger(n)&&n>=0&&n<1e7)&&v[3]<8
export const climbOk=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isInteger(n)&&n>=0&&n<1e7)
/** Books a clear. Returns what it pays: {gold,chest} or null; journey.js
 * adds a look for the wardrobe (livery.js), never strength. */
export function book(p,w,id,seconds,alone,lv){
 const d=decreeOf(w),raid=id===d.raid,i=raid?2:1,bit=raid?2:1,v=[...weekDone(p,w)]
 if(id!==d.solo&&!raid)return null
 // The solo board is for those who went in alone; the pay is for anybody.
 if((raid||alone)&&(!v[i]||seconds<v[i]))v[i]=Math.max(1,Math.round(seconds))
 const first=!(v[3]&bit);v[3]|=bit
 const chest=v[3]===3;if(chest)v[3]=7
 p.week=v
 return first?{...decreePay(lv),chest}:null
}
export function climbed(p,w,n,seconds){
 const v=climbOf(p,w),s=Math.max(1,Math.round(seconds))
 if(n>v[1]||n===v[1]&&n&&s<v[2])p.climb=[w,n,s]
}

// ---- The boards of the week ----------------------------------------------
export const WEEK_TOP=20
/** From the characters and the clear records (ranks.js): best first. */
export function weekBoards(chars,clears,w){
 const of=(week,id,alone)=>{
  const best=new Map()
  for(const c of clears){
   const t=c.team
   if(t[0]?.week!==week||dungeonIds[c.dungeon]!==id||alone&&t.length!==1)continue
   const k=t.map(m=>m.name).sort().join('|'),had=best.get(k)
   if(!had||c.seconds<had.v||c.seconds===had.v&&c.at<had.at)best.set(k,{v:c.seconds,team:t.map(({name,hero,lv,ai})=>({name,hero,lv,...ai?{ai}:{}})),at:c.at})
  }
  return [...best.values()].sort((a,b)=>a.v-b.v||a.at-b.at).map((r,i)=>({...r,rank:i+1}))
 }
 const d=decreeOf(w),was=decreeOf(w-1)
 const tower=chars.filter(c=>c.climb?.[0]===w&&c.climb[1]>0).map(c=>({v:c.climb[1],s:c.climb[2],team:[{name:c.name,hero:c.hero,lv:c.lv}]}))
  .sort((a,b)=>b.v-a.v||a.s-b.s||(a.team[0].name<b.team[0].name?-1:1)).map((r,i)=>({...r,rank:i+1}))
 return {week:w,solo:of(w,d.solo,true),raid:of(w,d.raid),tower,last:{solo:of(w-1,was.solo,true)[0],raid:of(w-1,was.raid)[0]}}
}
/** What one player is sent: the top, and where they stand. */
export function weekView(all,name){
 if(!all)return undefined
 const mine={},cut={}
 for(const k of ['solo','raid','tower']){
  cut[k]=all[k].slice(0,WEEK_TOP)
  const r=all[k].find(r=>r.team.some(m=>m.name===name));if(r)mine[k]={rank:r.rank,v:r.v}
 }
 return {week:all.week,...cut,last:all.last,mine}
}

// ---- What the rule does ---------------------------------------------------
export const lawHp=(law,boss)=>law==='chain'?1.2:law==='stand'?1.15:law==='rash'&&boss?.8:1
export const lawDeal=(g,p)=>g.law==='edge'?1.3:g.law==='picked'&&g.banner>g.t?1.25:g.law==='stand'&&p.footing&&g.t-p.footing.at>=1?1.25:1
export const lawTake=(g,p,e)=>g.law==='edge'?1.3:g.law==='rash'&&e?.boss?1.15:g.law==='stand'&&p.footing&&g.t-p.footing.at>=1?.85:1
