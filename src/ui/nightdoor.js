/** Doors to the level 20 rift and level 31 activities: 天赋, 守夜战 and 回响之塔, 归还小钟. The
 * pages, and what the two modes draw over the world, are a part of their own
 * (beyond.js, see build.mjs) that comes in when first needed. */
import {later} from './later.js'
import {level} from '../loot.js'
import {talentLeft,TALENT_LV} from '../talents.js'
import {closed,zones} from '../world.js'
import {timer} from './base.js'

/** Whether level 31 content shows for this player: open, or a look round offline. */
export const beyondOn=v=>!closed.has('P4')||!!v.app.scout&&!v.app.online
export const talentsOn=(v,p=v.profile)=>beyondOn(v)&&(level(p)>=TALENT_LV||!!v.app.scout)
export const talentsWait=(v,p)=>beyondOn(v)&&level(p)>=TALENT_LV?Math.max(0,talentLeft(level(p),p.talent)):0
const load=()=>import('./beyond.js')
const door=(v,title,page)=>later(v,'beyond',title,1240,724,load)?.[page](v)
export const talentDoor=v=>door(v,'天赋','talentPage')
export const trialPanel=id=>zones[id]?.region==='rift'?'rift':'night'
export const riftDoor=v=>door(v,'时间裂隙','riftPage')
export const nightDoor=v=>door(v,'守夜人的火堆','nightPage')
export const bellDoor=v=>door(v,'归还小钟','bellPage')
export const todayDoor=v=>door(v,'今日活动','todayPage')
export const feudDoor=v=>door(v,'野外 PK','feudPage')
/** 委托 and 今日活动 share one place in the menu. */
export function questTabs(v,x,y,at){
 for(const [i,[id,label]] of [['quests','委托'],['today','今日活动']].entries())v.button('tab-'+id,label,x+620+i*232,y+13,222,58,()=>{if(i===at)return;v.panel=id;v.refresh()},i===at)
}
/** 野外 PK, under the small map: the switch, and red time still to run. */
export function feudPill(v,f,x,y){
 const k=f.pk
 if(!k||!k.wild&&!k.red||f.boss)return
 const pad=v.app.pad,w=pad?172:132,h=pad?60:28
 v.button('feud',k.red?'红名 '+timer(k.red):k.orange?'橙名 '+k.orange+' 秒':k.on?'攻击 开':k.safe?'安全区':'攻击 关',x-w/2,y,w,h,()=>v.open('feud'),k.on)
 const c=k.red?'#ff4f45':k.orange?'#ffae42':k.on?'#ff8a5c':''
 if(c)v.rect(x-w/2+4,y+h-5,w-8,3,c)
}
let part
/** Bell, floor, blessings and the result while one of the two modes runs. */
export function trialBar(v,f){
 if(!f.trial)return
 if(!part){part={};load().then(m=>{part=m},()=>{part=null})}
 part?.trialHud?.(v,f)
}
