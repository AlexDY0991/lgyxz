// 07 packed weapon + 3*shield + 9*cape. Keep its weapon, never reinterpret
// a retired option as an outfit. New armour combinations start at 36.
export const validLivery=n=>Number.isInteger(n)&&(n>=0&&n<3||n>=36&&n<42)
export const savedLivery=n=>validLivery(n)?n:Number.isInteger(n)&&n>=3&&n<36?n%3:0
export const unpackLivery=n=>[n%3,n<36?0:1+Math.floor((n-36)/3)]
export const packLivery=([weapon,coat])=>weapon+(coat?36+3*(coat-1):0)
export function dress(data,value){
 if(value)data.livery=value
 else delete data.livery
}
// A manual fitting lasts until the corresponding piece is replaced.
export function redress(data,previous){
 const parts=unpackLivery(data.livery||0)
 for(const [i,slot] of [0,2].entries()){
  const id=data.equip[slot]
  if(previous[slot]===id)continue
  const rank=data.bag.find(t=>t.uid===id)?.rank||0
  parts[i]=rank>=3?2:rank===2?1:0
 }
 dress(data,packLivery(parts))
}
