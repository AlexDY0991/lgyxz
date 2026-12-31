import {later} from './later.js'
import {styleOfSave} from '../styles.js'
/** Door to the 钟印 screen (markpage.js, a part of its own: see build.mjs). */
const door=open=>{let part;return()=>{if(!part){part={};open().then(m=>{part=m},()=>{part=null})}return part}}
const get=door(()=>import('./markpage.js')),live=door(()=>import('../terrain.js'))
/** Marks a hero carries, and the three cards while there is something to choose;
 * the face behind a big skill (cutin.js); what a skill says in this hero's way
 * of fighting (styletalk.js). */
export function castArt(v,f){if(v.cuts?.length)live()?.cutIn?.(v,f)}
export const told=(p,s)=>p&&live()?.styleText?.(p.hero,styleOfSave(p),s.id)||s.detail
export const forkTold=(p,s,lv)=>live()?.forkLine?.(p,s.id,lv)
/** 流派: which way to fight. */
export const styleDoor=v=>later(v,'styles','流派',1240,724,()=>import('../terrain.js'))?.stylePage(v)
export function markBar(v,f){
 if(v.panel)return
 const m=live();if(f.way)m?.wayHud?.(v,f)
 if(f.rush||v.rushAt)get()?.rushHud?.(v,f);if(f.marks)get()?.markHud?.(v,f)
}
/** A boss's name and line, drawn over everything while its moment lasts. */
export function beatCard(v){if(v.beat&&!v.panel)get()?.bossCard?.(v,v.beat,performance.now())}
/** Keys 1–3 take a card, T deals again; true when the key was for the cards. */
export function markKey(v,code){
 const m=v.frame?.marks
 if(!m?.offer||v.panel||v.markLater)return false
 const i=['Digit1','Digit2','Digit3'].indexOf(code)
 if(i>=0&&m.offer[i]){v.app.send({op:'mark',i});return true}
 if(code==='KeyT'&&m.again){v.app.send({op:'mark',i:'again'});return true}
 return false
}
