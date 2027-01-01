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
export const EDGE={1:[.98,.98],2:[1.3,1.3],3:[1,1],4:[.95,.95],7:[1.22,1.22],8:[1.08,1.08],9:[.99,.99],10:[1.18,1.18],11:[.92,.92],12:[.88,.88],13:[.69,.69]}
/** The same for three against three, where healing and shields reach friends;
 * measured with qa/trio-balance.mjs. */
export const EDGE3={1:[1.11,1.11],2:[1.2,1.2],3:[1.19,1.19],4:[.85,.85],7:[1.03,1.03],8:[1.02,1.02],9:[.94,.94],10:[1.17,1.17],11:[.9,.9],12:[1.03,1.03],13:[.72,.72]}
const cache=new Map()
export function levelled(hero,trio=false){
 const key=trio?-hero:hero
 if(cache.has(key))return cache.get(key)
 const s=sumGear(hero,ARENA_LV,[]),[dmg,hp]=(trio?EDGE3:EDGE)[hero]||[1,1]
 Object.assign(s,{power:POWER*dmg,atk:POWER*dmg,mag:POWER*dmg,hp:Math.round((trio?HP3:HP)*hp),arm:GUARD,res:GUARD,
  crit:.15,cdmg:1.6,dodge:0,haste:.05,pace:.05,heal:0,ten:0,leech:0,regen:0,boss:0,brk:0,roll:0,
  pts:[0,0,0,0],rank:[0,0,0,0],bonds:[]})
 cache.set(key,s)
 return s
}
export const levelBook=hero=>heroes[hero-1].skills.map(s=>s.id)
