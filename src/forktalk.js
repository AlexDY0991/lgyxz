/** 改法 in words: for each way five pairs, Q W E R and the 终结 of level 40.
 * Comes in with the page. Rules: stylecast.js. */
import {FORK_LV,forked,forksOf} from './forks.js'
import {styleOfSave} from './styles.js'
export const FORKS={
 '12.0':[
  [['余火','两刀会点燃敌人，4 秒内再烧掉 60%。'],['饮血','每一刀打中，回复 2% 生命。']],
  [['不停','从三圈变成五圈，每圈少打两成。'],['卷风','先把 5 码内的小怪拉到身边，再开始转。']],
  [['连冲','3 秒内可以再冲一次。'],['火影','冲刺后 1 秒不受伤，下一刀直接是第三刀。']],
  [['入定','连砍时少受 40% 伤害，最后一刀再多打 120%。'],['斩尽','这一招打死敌人，返还一半冷却。']],
  [['无间','普攻最快能快 36%，原来是 24%。'],['背水','生命低于一半时，伤害提高 10%，第三刀回血翻倍。']]],
 '12.1':[
  [['崩山','对精英和首领多削韧 8。'],['裂地','刀劲向前飞出 9 码，路上的敌人都受到 130% 伤害。']],
  [['借力','打中精英或首领后，4 秒内的下一招伤害提高 35%。'],['震开','把小怪震开 3 码，并眩晕 1 秒。']],
  [['沉肩','冲刺后的下一招，伤害提高 60%，原来是 35%。'],['铁身','冲刺后 3 秒，少受 40% 伤害。']],
  [['压城','劈中的敌人 8 秒内受到的伤害提高 8%，全队都算。'],['开天','这一刀打死敌人，返还一半冷却。']],
  [['破军','打破韧性后，断岳立刻可以再用。15 秒一次。'],['千钧','第三刀震伤 3 码内所有敌人 60%。']]]
}
export const forkPairs=(hero,style)=>FORKS[hero+'.'+(style?1:0)]
/** The choice made for one of this hero's own skills: name and words, or null. */
export function forkLine(p,id,lv){
 const i=/^H\d\d[QWER]$/.test(id)?'QWER'.indexOf(id[3]):-1
 if(i<0||!forked(p.hero)||lv<FORK_LV[i])return null
 const n=forksOf(p)[i];return n?FORKS[p.hero+'.'+styleOfSave(p)][i][n-1]:null
}
