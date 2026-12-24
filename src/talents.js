/** 天赋: from level 31 one point a level, thirty by level 60. Three paths of
 * five; each takes two points and opens once the one above has its first.
 * Pure data, shared by server and client. */
export const TALENT_LV=31,TALENT_MAX=2
const line=(name,text,a,b)=>({name,text:n=>text.replace('{0}',n===2?b:a),pair:text.replace('{0}',a+' / '+b)})
export const PATHS=[
 {name:'破晓',line:'打得更狠',c:'#ffb46a',list:[
  line('锋芒','造成的伤害提高 {0}。','1.5%','3%'),
  line('破绽','对破韧中的敌人，伤害提高 {0}。','4%','8%'),
  line('鹰眼','暴击率提高 {0}。','1.5%','3%'),
  line('穷追','对生命低于 30% 的敌人，伤害提高 {0}。','5%','10%'),
  line('破晓','终极技能的冷却缩短 {0}。','6%','12%')]},
 {name:'守夜',line:'站得更久',c:'#8fc7ff',list:[
  line('厚土','最大生命提高 {0}。','2%','4%'),
  line('磐心','受到的伤害降低 {0}。','1.5%','3%'),
  line('轻身','翻滚次数恢复加快 {0}。','6%','12%'),
  line('温酒','血药的效果提高 {0}。','10%','20%'),
  line('不倒','受到致命伤害时留住 1 点生命，并获得 {0} 生命的护盾。两分钟一次。','20%','40%')]},
 {name:'同行',line:'一起走得更远',c:'#9be3b4',list:[
  line('并肩','身边有同伴时，伤害提高 {0}。','1.5%','3%'),
  line('扶持','治疗和护盾提高 {0}。','3%','6%'),
  line('快手','救起倒下的同伴，用时缩短 {0}。','20%','40%'),
  line('同气','有同伴倒下时，8 秒内受到的伤害降低 {0}。','15%','30%'),
  line('合鸣','你打破敌人韧性后，全队 6 秒内伤害提高 {0}。','3%','6%')]}
]
export const TALENTS=PATHS.flatMap((p,i)=>p.list.map((t,j)=>({...t,path:i,row:j})))
export const noTalents=()=>Array(TALENTS.length).fill(0)
export const talentPoints=lv=>Math.max(0,lv-TALENT_LV+1)
export const talentUsed=list=>(list||[]).reduce((a,b)=>a+b,0)
export const talentLeft=(lv,list)=>talentPoints(lv)-talentUsed(list)
export const talentReset=lv=>50*lv
/** Whether the next point may go here; otherwise why not. */
export function talentBar(list,i,lv){
 if(lv<TALENT_LV)return TALENT_LV+' 级开放天赋'
 if(!TALENTS[i])return '没有这个天赋'
 if(list[i]>=TALENT_MAX)return '这个天赋已经点满'
 if(i%5&&!list[i-1])return '先点上一个：'+TALENTS[i-1].name
 return talentLeft(lv,list)>0?'':'没有剩余的天赋点，升级可得'
}
/** A saved list that adds up; anything else is handed back as free points. */
export const talentsOk=(list,lv)=>Array.isArray(list)&&list.length===TALENTS.length&&list.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=TALENT_MAX&&(!n||!(i%5)||list[i-1]>0))&&talentUsed(list)<=talentPoints(lv)
/** Adds the points to the numbers of stats(); what only matters in a fight goes to s.tal. */
export function applyTalents(s,list){
 if(!list||!talentUsed(list))return s
 const [edge,gap,eye,hunt,dawn,earth,stone,light,wine,stand,side,prop,quick,breath,chime]=list
 s.crit=Math.min(.6,s.crit+.015*eye);s.hp=Math.round(s.hp*(1+.02*earth));s.heal+=.03*prop;s.roll=Math.min(.52,s.roll+.06*light)
 s.tal={deal:.015*edge,gap:.04*gap,hunt:.05*hunt,ult:.06*dawn,ward:.015*stone,wine:.1*wine,stand:.2*stand,side:.015*side,quick:.2*quick,breath:.15*breath,chime:.03*chime}
 return s
}
