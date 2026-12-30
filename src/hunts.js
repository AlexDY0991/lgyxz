/** Reasons to go out: rested hunting, the golden visitor, the treasure map and
 * the weekly wanted sheet. Only what the rules and the pages both read; what
 * happens in a scene is in chase.js. */
import {DEPTHS_OPEN,LEVEL_CAP} from './core.js'
import {level,touch} from './loot.js'
import {huntSites,siteOf,fieldBosses,dayOf} from './quests.js'
import {weekOf} from './trial-calendar.js'
import {TUNE} from './tune.js'
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}h^=h>>>13;return h>>>0}

// ---- 休息经验: half an hour of double hunting a day, saved up to four days,
// whether the hero comes or not. It only runs while foes fall.
export const REST_LV=20
export function restLeft(p,now){
 if(level(p)<REST_LV||p.trial)return 0
 const day=dayOf(now),[was,left]=p.rest||[day-1,0]
 return Math.min(TUNE.restMost,left+Math.max(0,day-was)*TUNE.restDay)
}
// ---- 等级印记: the last levels show beside the name.
export const CROWNS=[[36,'#9fd8ff'],[38,'#ffd27a'],[40,'#ff8f5c']]
export const crownOf=lv=>CROWNS.filter(c=>lv>=c[0]).length
export const crownText=(name,lv)=>'「'+name+'」升到了 '+lv+' 级'

// ---- 金色来客: twice a day, an evening hour for the Americas and one for
// Europe, one on every open field at once. Three times it slips away.
export const GUEST_HOURS=[1,19],GUEST_LAST=15*6e4,GUEST_CALL=5*6e4
export const guestZones=[1,40,52,53]
/** The visit that is on, or the next one. */
export function guestAt(now){
 const day=Math.floor(now/864e5)*864e5
 for(const d of [day,day+864e5])for(const h of GUEST_HOURS){const from=d+h*36e5;if(now<from+GUEST_LAST)return {id:from/36e5,from,until:from+GUEST_LAST,on:now>=from}}
}
export function guestSite(zone,id){
 const all=huntSites.filter(s=>s.zone===zone),mid=zone===1?all.filter(s=>s.lv>=8&&s.lv<=14):all
 return mid[hash(id+'/'+zone)%mid.length]
}
// ---- 寻宝图: four scraps make one map; it leads to one named place.
export const SCRAPS=4
/** Pieces a map together. Returns what to say. */
export function pieceChart(p,rng=Math.random){
 if(p.chart)return '手上已经有一张寻宝图了，先去把它挖出来'
 if((p.scrap||0)<SCRAPS)return '残图还差 '+(SCRAPS-(p.scrap||0))+' 张'
 const lv=level(p),near=huntSites.filter(s=>s.lv<=lv+1&&s.lv>=lv-5),list=near.length?near:[huntSites.reduce((a,b)=>Math.abs(b.lv-lv)<Math.abs(a.lv-lv)?b:a)]
 p.scrap-=SCRAPS;p.chart=list[Math.floor(rng()*list.length)].id;touch(p)
 return '四张残图拼好了 · 宝藏在'+siteOf(p.chart).name
}
export const chartGoal=p=>p.chart&&siteOf(p.chart)?{k:'job',job:'dig',ref:p.chart,n:1}:null
// ---- 本周通缉: three names a week for one hero, fixed by the level at which
// the sheet was first read. All three down gives a look for the wardrobe.
export const WANTED_LV=14
const KINGS=[['king75',75,40,24,'压舱的人'],['king73',73,40,28,'没升井的人'],['king77',77,40,30,'听歌的守墓人'],['king79',79,52,34,'冰底下的东西'],['king82',82,52,36,'没有头的石像'],['king85',85,53,38,'还在收税的城主'],['king87',87,53,40,'倒沙的人']]
 .map(([id,zone,under,lv,name])=>({id,zone,under,lv,name}))
export const markOf=id=>fieldBosses.find(b=>b.id===id)||KINGS.find(b=>b.id===id)
export function wantedList(week,lv,cap=LEVEL_CAP){
 const pick=(list,n,salt)=>{const left=[...list],out=[];while(out.length<n&&left.length)out.push(...left.splice(hash(week+'/'+salt+'/'+out.length)%left.length,1));return out}
 const near=(l,room)=>l.filter(b=>b.lv<=Math.min(cap,lv+1)&&b.lv>=lv-room),kings=DEPTHS_OPEN?near(KINGS,6):[]
 const king=pick(kings,1,'k'),open=near(fieldBosses,6),bosses=open.length>=3-king.length?open:[...fieldBosses].filter(b=>b.lv<=lv+1).sort((a,b)=>b.lv-a.lv).slice(0,3)
 return [...pick(bosses,3-king.length,'b'),...king].sort((a,b)=>a.lv-b.lv)
}
/** [week, level when read, which are down] */
export function wantedOf(p,now){
 const w=weekOf(now),lv=level(p)
 return p.wanted?.[0]===w?p.wanted:[w,lv,0]
}
export const wantedPay=lv=>({gold:60+8*lv,bless:1})
/** The sheet is read once a week, at the level the hero has then. */
export function readWanted(p,now){
 if(level(p)<WANTED_LV||p.trial||p.wanted?.[0]===weekOf(now))return false
 p.wanted=wantedOf(p,now);return true
}
