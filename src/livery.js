import {TIERS,SETS,itemTier} from './gear.js'

// Templates, not individual drops: rolled stats, rank and upgrades never
// create a second copy of a pattern. Reserve 32+ for named sets.
export const lookSlots=[0,2]
export function pattern(t){
 if(!t)return 0
 if(t.set>=0)return 32+t.set
 // Both starter pieces retain the original model.
 return TIERS.indexOf(itemTier(t.lv))*2+((t.alt?1:0)^(t.slot===2?1:0))
}
export function sample(slot,id){
 return id>=32?{slot,set:id-32,lv:SETS[id-32].lv,alt:SETS[id-32].alt}:
  {slot,set:-1,lv:TIERS[id>>1],alt:(id&1)^(slot===2?1:0)}
}
const valid=n=>Number.isInteger(n)&&(n>=0&&n<2*TIERS.length||n>=32&&n<32+SETS.length)
export const unpackLivery=n=>[n%64,Math.floor(n/64)]
export const packLivery=([weapon,coat])=>weapon+64*coat
export const validLivery=n=>Number.isInteger(n)&&unpackLivery(n).every(valid)
export const collected=(d,i,id)=>d.prints?.[i]?.includes(id)
export const equippedPattern=(d,i)=>pattern(d.bag.find(t=>t.uid===d.equip[lookSlots[i]]))
export const appearance=d=>packLivery(lookSlots.map((_,i)=>d.pins?.[i]??equippedPattern(d,i)))

// The free 07/09 preview value is neither a paid print nor an override.
// Ignore malformed or unknown cosmetic fields without losing the hero.
export function readPrints(d,raw){
 if(!Array.isArray(raw.prints))return
 const lists=lookSlots.map((_,i)=>{
  const a=raw.prints[i]
  return Array.isArray(a)?[...new Set(a.filter(valid))]:[]
 })
 if(!lists.some(a=>a.length))return
 d.prints=lists
 const pins=lists.map((a,i)=>a.includes(raw.pins?.[i])?raw.pins[i]:null)
 if(pins.some(n=>n!==null))d.pins=pins
}
