// Read-only trial schedule for both the first screen and the simulation.
import {dayOf} from './quests.js'
import {RIFT} from './boons.js'

export const TRIAL_LV=31,VIGIL=68,TOWER=69,WAVES=10,FULL=2
export const trialMax=id=>id===TOWER?2:id===RIFT?3:5
export const weekOf=ms=>Math.floor((dayOf(ms)+3)/7)

// ---- What this week and today hold ---------------------------------------
/** [week, best this week, best ever, highest floor paid this week] */
export function towerOf(p,now){const w=weekOf(now);return p.tower?.[0]===w?p.tower:[w,0,p.tower?.[2]||0,0]}
/** [day, runs today, best wave ever, runs ever] */
export function vigilOf(p,now){const d=dayOf(now);return p.vigil?.[0]===d?p.vigil:[d,0,p.vigil?.[2]||0,p.vigil?.[3]||0]}
