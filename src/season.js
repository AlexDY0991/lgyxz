/** Holidays by date, Beijing time. The server and every client read the same
 * calendar, so a holiday starts and ends by itself with no update.
 * ?xmas shows it early on one device; ?xmas=0 hides it. */
export const winter={from:Date.UTC(2026,11,22,16),until:Date.UTC(2026,11,30,16),zone:8,line:'圣诞快乐。钟没响，灯先亮了。',
 name:'圣诞树',text:'喷泉冻住了，镇上的人干脆把它当花盆，从雾沼那头扛回来一棵松树。\n\n树顶那颗星是龙哥爬上去放的。他说，钟不走不要紧，灯得亮着。\n\n最底下挂着一张没有署名的卡片：“圣诞快乐，早点回家。”'}
let force=null
export const forceWinter=v=>{force=v}
export const isWinter=(now=Date.now())=>force??(now>=winter.from&&now<winter.until)
/** The harbour wears its winter dress; nowhere else does. */
export const wintry=(zone,now)=>zone===winter.zone&&isWinter(now)
