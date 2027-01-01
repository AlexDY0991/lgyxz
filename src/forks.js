/** 改法: at 12, 18, 24 and 28 each of the four skills opens one choice of two,
 * and at 40 the way itself does (终结). Every way of every hero keeps its own
 * five choices. What a choice does is in kits.js, its words in
 * forktalk.js, which is not part of the first screen. No text here. */
import {STYLES,styleOfSave} from './styles.js'
export const FORK_LV=[12,18,24,28,40]
/** Heroes whose choices are ready to be made. None for now: the sixteen kits
 * are new, and their choices come back once the kits themselves feel right
 * (docs/招式变体总表.md). */
export const FORKED=[]
const slot=(hero,style)=>hero+'.'+(style?1:0)
const none=()=>[0,0,0,0,0]
export const forked=hero=>FORKED.includes(hero)&&!!STYLES[hero]
/** What was chosen, whether or not the level is there yet. */
export const forksOf=(p,hero=p.hero,style=styleOfSave(p,hero))=>p.forks?.[slot(hero,style)]||none()
/** What counts in a fight. The actors of a story have none: their scenes are timed. */
export const forksAt=(p,lv)=>forked(p.hero)?forksOf(p).map((n,i)=>lv<FORK_LV[i]?0:n):none()
export function setFork(p,i,n,lv){
 if(!forked(p.hero)||!(i in FORK_LV)||![1,2].includes(n))return false
 if(lv<FORK_LV[i])return FORK_LV[i]+' 级开放变体'
 const list=forksOf(p).slice();if(list[i]===n)return false
 list[i]=n;(p.forks??={})[slot(p.hero,styleOfSave(p))]=list
 return true
}
/** How many are open and not chosen yet. */
export const forksWait=(p,lv)=>forked(p.hero)?forksOf(p).filter((n,i)=>!n&&lv>=FORK_LV[i]).length:0
/** Only what makes sense is read back from a save. */
export function readForks(data){
 const out={}
 if(data&&typeof data==='object')for(const hero of FORKED)for(const s of [0,1]){
  const list=data[slot(hero,s)]
  if(Array.isArray(list)&&list.length===5&&list.every(n=>[0,1,2].includes(n)))out[slot(hero,s)]=list.slice()
 }
 return out
}
