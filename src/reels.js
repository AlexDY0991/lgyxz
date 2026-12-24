/** Which skills the rehearsal page shows, and in what order. The stage itself
 * (src/playbill.js) arrives only when somebody opens it. */
import {playable,heroes,learned,mastery,skills} from './core.js'
export const decks=playable.map(n=>[heroes[n-1].passiveSkill,...heroes[n-1].skills,...mastery(heroes[n-1])].map(sk=>sk.id))
decks.push(learned.map(s=>s.id))
export const reels=decks.flat()
/** Own skills can be rehearsed by link before their level opens. */
export const staged=key=>reels.includes(key)||key?.[3]==='X'&&!!skills[key]
