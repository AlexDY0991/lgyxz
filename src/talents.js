/** 天赋: at 15, 20, 30 and 35 one of three, the same for every hero and every
 * way. Free to change whenever nobody is fighting. Pure data. */
export const TALENT_LV=[15,20,30,35]
export const TIERS=[
 {name:'保命',list:[
  {name:'不倒',text:'挡下致命一击，并获得 30% 生命的护盾。两分钟一次。',gives:{stand:.3}},
  {name:'温酒',text:'每次喝血药，多回复 40%。',gives:{wine:.4}},
  {name:'回气',text:'生命低于 35% 时，获得 20% 护盾。45 秒一次。',gives:{second:.2}}]},
 {name:'赶路',list:[
  {name:'快步',text:'不在战斗中时，移动快 12%。',gives:{swift:.12}},
  {name:'轻身',text:'翻滚恢复快 25%。',gives:{roll:.25}},
  {name:'闪身',text:'每次翻滚后，2 秒内移动快 25%。',gives:{slip:.25}}]},
 {name:'组队',list:[
  {name:'快手',text:'救队友的时间缩短一半。',gives:{quick:.5}},
  {name:'同气',text:'有队友倒下时，8 秒内自己少受 30% 伤害。',gives:{breath:.3}},
  {name:'合鸣',text:'打破敌人的韧性后，全队 6 秒内伤害提高 6%。',gives:{chime:.06}}]},
 {name:'打首领',list:[
  {name:'先手',text:'敌人生命高于 70% 时，对它多打 10%。',gives:{lead:.1}},
  {name:'破绽',text:'敌人破韧时，对它多打 10%。',gives:{gap:.1}},
  {name:'穷追',text:'敌人生命低于 30% 时，对它多打 10%。',gives:{hunt:.1}}]}
]
export const noTalents=()=>[0,0,0,0]
/** A list from before was fifteen long: it is handed back, to choose anew. */
export const talentsOk=list=>Array.isArray(list)&&list.length===4&&list.every(n=>[0,1,2,3].includes(n))
export const talentsWait=(list,lv)=>TALENT_LV.filter((need,i)=>lv>=need&&!list?.[i]).length
export function setTalent(p,i,n,lv){
 if(!Number.isInteger(n)||!TIERS[i]?.list[n-1])return false
 if(lv<TALENT_LV[i])return TALENT_LV[i]+' 级开放这层天赋'
 if(p.talent[i]===n)return false
 p.talent[i]=n;return true
}
/** What matters in a fight goes to s.tal. */
export function applyTalents(s,list,lv){
 const tal={}
 TALENT_LV.forEach((need,i)=>{if(lv>=need)Object.assign(tal,TIERS[i].list[(list?.[i]||0)-1]?.gives)})
 if(tal.roll)s.roll=Math.min(.6,s.roll+tal.roll)
 if(Object.keys(tal).length)s.tal=tal
 return s
}
