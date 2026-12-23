/** Equal terms for the arena: every hero fights at level 20 with the same
 * health, attack, defence and basic skills. Nothing worn, forged or learned
 * counts. EDGE evens out the kits themselves (a guard's shields against an
 * archer's range), measured with qa/pvp-balance.mjs. */
import {heroes} from './core.js'
import {sumGear} from './gear.js'

export const ARENA_LV=20
/** Three against three (src/trio.js) shows and works once this is on; until
 * then only the offline preview (?isles) has it. */
export const TRIO_OPEN=true
const HP=1500,HP3=1750,POWER=155,GUARD=130 // three foes at once need a little more health
/** [damage, health] of each hero's kit against the shared template, as fitted. */
export const EDGE={1:[.99,.99],2:[1.24,1.24],3:[.98,.98],4:[.91,.91],7:[1.06,1.06],8:[1.02,1.02],9:[1.12,1.12],10:[.99,.99],11:[.9,.9],12:[.9,.9],13:[.97,.97]}
/** The same for three against three, where healing and shields reach friends;
 * measured with qa/trio-balance.mjs. */
export const EDGE3={1:[1.12,1.12],2:[1.11,1.11],3:[1.05,1.05],4:[.92,.92],7:[1.16,1.16],8:[.99,.99],9:[1.01,1.01],10:[.95,.95],11:[.89,.89],12:[.96,.96],13:[.9,.9]}
const cache=new Map()
export function levelled(hero,trio=false){
 const key=trio?-hero:hero
 if(cache.has(key))return cache.get(key)
 const s=sumGear(hero,ARENA_LV,[],[0,0,0,0,0,0,0]),[dmg,hp]=(trio?EDGE3:EDGE)[hero]||[1,1]
 Object.assign(s,{power:POWER*dmg,atk:POWER*dmg,mag:POWER*dmg,hp:Math.round((trio?HP3:HP)*hp),arm:GUARD,res:GUARD,
  crit:.15,cdmg:1.6,dodge:0,haste:.05,pace:.05,heal:0,ten:0,leech:0,regen:0,boss:0,brk:0,roll:0,
  pts:[0,0,0,0],rank:[0,0,0,0],bonds:[]})
 cache.set(key,s)
 return s
}
export const levelBook=hero=>heroes[hero-1].skills.map(s=>s.id)
