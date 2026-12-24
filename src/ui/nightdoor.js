/** Doors to what opens with level 31: 天赋, 守夜战 and 回响之塔, 归还小钟. The
 * pages, and what the two modes draw over the world, are a part of their own
 * (beyond.js, see build.mjs) that comes in when first needed. */
import {later} from './later.js'
import {level} from '../loot.js'
import {talentLeft,TALENT_LV} from '../talents.js'
import {closed} from '../world.js'

/** Whether level 31 content shows for this player: open, or a look round offline. */
export const beyondOn=v=>!closed.has('P4')||!!v.app.scout&&!v.app.online
export const talentsOn=(v,p=v.profile)=>beyondOn(v)&&(level(p)>=TALENT_LV||!!v.app.scout)
export const talentsWait=(v,p)=>beyondOn(v)&&level(p)>=TALENT_LV?Math.max(0,talentLeft(level(p),p.talent)):0
const load=()=>import('./beyond.js')
const door=(v,title,page)=>later(v,'beyond',title,1240,724,load)?.[page](v)
export const talentDoor=v=>door(v,'天赋','talentPage')
export const nightDoor=v=>door(v,'守夜人的火堆','nightPage')
export const bellDoor=v=>door(v,'归还小钟','bellPage')
let part
/** Bell, floor, blessings and the result while one of the two modes runs. */
export function trialBar(v,f){
 if(!f.trial)return
 if(!part){part={};load().then(m=>{part=m},()=>{part=null})}
 part?.trialHud?.(v,f)
}
