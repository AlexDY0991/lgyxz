/** 月卡 on the page: asks the iPhone shell (ios/Game.swift, Shop) to sell or
 * look up the card and hands what Apple signed to the game server. The server
 * alone decides; it answers through the profile (`card`, until when). */
const port=()=>globalThis.webkit?.messageHandlers?.shop
export const canBuy=()=>!!port()
export const ask=async(op,value='')=>{try{return await port().postMessage({op,value})||{error:true}}catch{return {error:true}}}
const number=jws=>{try{return String(JSON.parse(atob(jws.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).transactionId)}catch{return ''}}
/** Hands purchases over, one by one. -> the last answer of the server. */
export async function hand(app,list){
 const key=app.vault.get('credential');let last={ok:false,error:'没有找到可以恢复的月卡。'}
 if(!key)return {ok:false,error:'请先登录。'}
 for(const jws of list||[]){
  try{
   const r=await fetch('/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,jws})})
   const said=await r.json()
   if(!last.ok)last=said
   if(said.ok||said.known){const id=number(jws);if(id)ask('finish',id)}
  }catch{return {ok:false,error:'连不上游戏服务器。付款不会丢，联网后点“恢复购买”。'}}
 }
 return last
}
/** After joining: renewals that came while the game was closed. */
export async function welcome(app,tag){
 app.cardTag=tag
 if(!canBuy())return
 globalThis.longgeCard=jws=>{hand(app,[jws]);return 1}
 const r=await ask('held');if(r.list?.length)hand(app,r.list)
}
