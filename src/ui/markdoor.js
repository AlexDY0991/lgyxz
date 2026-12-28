/** Door to the 钟印 screen (markpage.js, a part of its own: see build.mjs). */
let part
const get=()=>{if(!part){part={};import('./markpage.js').then(m=>{part=m},()=>{part=null})}return part}
/** Marks a hero carries, and the three cards while there is something to choose. */
export function markBar(v,f){if((f.marks||f.rush||v.rushAt)&&!v.panel){const m=get();m?.rushHud?.(v,f);if(f.marks)m?.markHud?.(v,f)}}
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
