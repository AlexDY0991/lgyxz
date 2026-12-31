/** 天赋: at 15, 20, 30 and 35 one of three, the same for every hero and every
 * way. Free to change whenever nobody is fighting. Pure data. */
export const TALENT_LV=[15,20,30,35]
export const TIERS=[
 {name:'生存',list:[
  {name:'不倒',text:'抵挡一次致命伤害，获得 30% 护盾，冷却 2 分钟',gives:{stand:.3}},
  {name:'温酒',text:'血药回复 +40%',gives:{wine:.4}},
  {name:'回气',text:'生命低于 35% 时，获得 20% 护盾，冷却 45 秒',gives:{second:.2}}]},
 {name:'机动',list:[
  {name:'快步',text:'战斗外移动速度 +12%',gives:{swift:.12}},
  {name:'轻身',text:'翻滚恢复速度 +25%',gives:{roll:.25}},
  {name:'闪身',text:'翻滚后 2 秒内，移动速度 +25%',gives:{slip:.25}}]},
 {name:'团队',en:'Teamwork',list:[
  {name:'快手',text:'救援时间减半',gives:{quick:.5}},
  {name:'同气',text:'队友倒下后减伤 30%，持续 8 秒',gives:{breath:.3}},
  {name:'合鸣',text:'破韧后 6 秒内，全队伤害 +6%',gives:{chime:.06}}]},
 {name:'首领战',list:[
  {name:'先手',text:'对生命高于 70% 的敌人，伤害 +10%',gives:{lead:.1}},
  {name:'破绽',text:'对破韧的敌人，伤害 +10%',gives:{gap:.1}},
  {name:'穷追',text:'对生命低于 30% 的敌人，伤害 +10%',gives:{hunt:.1}}]}
]
export const noTalents=()=>[0,0,0,0]
/** A list from before was fifteen long: it is handed back, to choose anew. */
export const talentsOk=list=>Array.isArray(list)&&list.length===4&&list.every(n=>[0,1,2,3].includes(n))
export const talentsWait=(list,lv)=>TALENT_LV.filter((need,i)=>lv>=need&&!list?.[i]).length
export function setTalent(p,i,n,lv){
 if(!Number.isInteger(n)||!TIERS[i]?.list[n-1])return false
 if(lv<TALENT_LV[i])return TALENT_LV[i]+' 级开放'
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
