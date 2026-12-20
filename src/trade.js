/** Player-to-player trades. Both sides put up items and gold, lock, then
 * confirm; the swap checks everything first and then moves it all at once. */
import {touch,protectedBy} from './loot.js'

export const TRADE_SLOTS=8,BAG=36
/** In the backpack, not worn and not locked. */
export const tradeable=(p,t)=>!!t&&t.page===0&&!protectedBy(p,t)

/** Move both offers; returns an error and changes nothing, or null when done. */
export function swap(a,b,offerA,offerB){
 const pick=(p,o)=>o.items.map(u=>p.bag.find(t=>t.uid===u))
 const ia=pick(a,offerA),ib=pick(b,offerB)
 if(ia.some(t=>!tradeable(a,t))||ib.some(t=>!tradeable(b,t)))return '有物品已装备、上锁、用于预设或不在背包里，交易取消'
 if(new Set(offerA.items).size!==ia.length||new Set(offerB.items).size!==ib.length)return '交易物品重复，交易取消'
 if(!(offerA.gold>=0&&offerB.gold>=0)||a.gold<offerA.gold||b.gold<offerB.gold)return '金币不足，交易取消'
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
 touch(a);touch(b)
 return null
}
