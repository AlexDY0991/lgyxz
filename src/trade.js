/** Player-to-player trades. Both sides put up items and gold, lock, then
 * confirm; the swap checks everything first and then moves it all at once. */
import {touch,protectedBy} from './loot.js'
import {MATS} from './gear.js'

export const TRADE_SLOTS=8,BAG=36
/** In the backpack, not worn, not locked and not chosen from a dungeon's set. */
export const tradeable=(p,t)=>!!t&&t.page===0&&!t.bind&&!protectedBy(p,t)

/** Move both offers; returns an error and changes nothing, or null when done. */
export function swap(a,b,offerA,offerB){
 const pick=(p,o)=>o.items.map(u=>p.bag.find(t=>t.uid===u))
 const ia=pick(a,offerA),ib=pick(b,offerB)
 if(ia.some(t=>!tradeable(a,t))||ib.some(t=>!tradeable(b,t)))return '有物品已装备、上锁、绑定、用于预设或不在背包里，交易取消'
 if(new Set(offerA.items).size!==ia.length||new Set(offerB.items).size!==ib.length)return '交易物品重复，交易取消'
 if(!(offerA.gold>=0&&offerB.gold>=0)||a.gold<offerA.gold||b.gold<offerB.gold)return '金币不足，交易取消'
 for(const [p,o] of [[a,offerA],[b,offerB]])for(const [k,n] of Object.entries(o.mats||{}))if(!MATS.includes(k)||!Number.isSafeInteger(n)||n<0||(p[k]||0)<n)return '材料不足，交易取消'
 const fits=(p,give,get)=>p.bag.filter(t=>t.page===0).length-give+get<=BAG
 if(!fits(a,ia.length,ib.length))return (a.name||'对方')+'的背包放不下，交易取消'
 if(!fits(b,ib.length,ia.length))return (b.name||'对方')+'的背包放不下，交易取消'
 const move=(from,to,list)=>{
  for(const t of list){
   from.bag.splice(from.bag.indexOf(t),1)
   to.bag.push({...JSON.parse(JSON.stringify(t)),uid:++to.serial,page:0,lock:false})
  }
 }
 move(a,b,ia);move(b,a,ib)
 a.gold+=offerB.gold-offerA.gold;b.gold+=offerA.gold-offerB.gold
 for(const k of MATS){const n=(offerB.mats?.[k]||0)-(offerA.mats?.[k]||0);a[k]+=n;b[k]-=n}
 touch(a);touch(b)
 return null
}
