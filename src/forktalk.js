/** 改法 in words: for each way five pairs, Q W E R and the 终结 of level 40.
 * Comes in with the page. Rules: stylecast.js. */
import {FORK_LV,forked,forksOf} from './forks.js'
import {styleOfSave} from './styles.js'
export const FORKS={
 '12.0':[
  [['余火','点燃敌人，4 秒内再造成 60% 伤害'],['饮血','每刀命中回复 2% 生命']],
  [['不停','三圈变五圈，每圈伤害 -20%'],['卷风','先把 5 码内的小怪拉到身边']],
  [['连冲','3 秒内可再冲一次'],['火影','冲刺后无敌 1 秒，下一刀算第三刀']],
  [['入定','期间减伤 40%，最后一刀追加 120% 伤害'],['斩尽','击杀返还一半冷却']],
  [['无间','普攻加速上限提高到 36%'],['背水','生命低于 50% 时，伤害 +10%，第三刀回血翻倍']]],
 '12.1':[
  [['崩山','对精英和首领削韧 +8'],['裂地','刀劲飞出 9 码，沿途造成 130% 伤害']],
  [['借力','命中精英或首领后，4 秒内下一招伤害 +35%'],['震开','击退小怪 3 码，眩晕 1 秒']],
  [['沉肩','冲刺后下一招的伤害加成提高到 60%'],['铁身','冲刺后减伤 40%，持续 3 秒']],
  [['压城','目标 8 秒内受到的伤害 +8%'],['开天','击杀返还一半冷却']],
  [['破军','破韧后断岳立即可用，冷却 15 秒'],['千钧','第三刀对 3 码内敌人造成 60% 伤害']]]
}
export const forkPairs=(hero,style)=>FORKS[hero+'.'+(style?1:0)]
/** The choice made for one of this hero's own skills: name and words, or null. */
export function forkLine(p,id,lv){
 const i=/^H\d\d[QWER]$/.test(id)?'QWER'.indexOf(id[3]):-1
 if(i<0||!forked(p.hero)||lv<FORK_LV[i])return null
 const n=forksOf(p)[i];return n?FORKS[p.hero+'.'+styleOfSave(p)][i][n-1]:null
}
