/** 祝福: picked between two waves of 守夜战 and two floors of 回响之塔. They
 * last until that night or that climb is over. Pure data, shared. */
export const BOONS={
 edge:{name:'磨刃',text:'伤害提高 8%',max:9,icon:'g46'},
 flesh:{name:'热汤',text:'最大生命提高 10%',max:6,icon:'potion'},
 plate:{name:'披甲',text:'受到的伤害降低 6%',max:5,icon:'g45'},
 flow:{name:'急流',text:'技能冷却缩短 6%',max:4,icon:'g16'},
 eye:{name:'鹰眼',text:'暴击率提高 6%',max:5,icon:'g14'},
 maul:{name:'重锤',text:'暴击伤害提高 20%',max:5,icon:'g20'},
 sip:{name:'回春',text:'击败敌人时回复 3% 生命',max:3,icon:'seed'},
 toll:{name:'余音',text:'每 5 秒响一声，对身边敌人造成 70% 伤害',max:4,icon:'g13'},
 rime:{name:'冰心',text:'技能命中的敌人减速，自己对减速的敌人伤害提高 8%',max:2,icon:'g55'},
 ward:{name:'护钟',text:'每一波、每一层开始时，获得 20% 生命的护盾',max:3,icon:'g06'},
 hunt:{name:'猎首',text:'对精英和首领伤害提高 14%',max:4,icon:'g48'},
 twin:{name:'连鸣',text:'普通攻击有 20% 几率再打出 60% 伤害',max:4,icon:'g28'},
 wind:{name:'轻风',text:'移速提高 8%，翻滚恢复加快 15%',max:3,icon:'g10'},
 again:{name:'不息',text:'倒下后原地站起来一次',max:2,icon:'g49'}
}
export const boonKeys=Object.keys(BOONS)
/** Three to choose from; one that is full is not offered again. */
export function offer(have,rng,n=3){
 const left=boonKeys.filter(k=>(have[k]||0)<BOONS[k].max),out=[]
 while(out.length<n&&left.length)out.push(left.splice(Math.floor(rng()*left.length),1)[0])
 return out
}
/** What the computer takes for somebody who does not choose. */
const ORDER=['edge','flesh','plate','hunt','flow','eye','maul','twin','toll','ward','sip','rime','again','wind']
export const plain=list=>list.slice().sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b))[0]
/** Adds the blessings to the numbers of a hero. */
export function applyBoons(s,b){
 if(!b)return s
 const n=k=>b[k]||0
 s.hp=Math.round(s.hp*(1+.1*n('flesh')));s.crit=Math.min(.75,s.crit+.06*n('eye'));s.cdmg+=.2*n('maul')
 s.cool=(s.cool||0)+.06*n('flow');s.pace=Math.min(.4,s.pace+.08*n('wind'));s.roll=Math.min(.6,s.roll+.15*n('wind'));s.boss+=.14*n('hunt')
 s.bless={edge:.08*(n('edge')+n('steady')),plate:1-.94**n('plate'),sip:.03*n('sip'),toll:.7*n('toll'),rime:.08*n('rime'),ward:.2*n('ward'),twin:.2*n('twin')}
 return s
}

// Separate from the random pool. An unattended player keeps the equipped kit.
/** What the last room of 时间裂隙 pays each who got there. */
export const riftPay={gold:700,bless:1}
export const RIFT=70,RIFT_LV=20,ROOMS=15
export const paths={
 steady:{name:'守常',text:'保留原招式，伤害提高 8%',icon:'g46'},
 surge:{name:'震时',text:'专属技后回刻，震击身边敌人',icon:'g13'},
 shelter:{name:'留光',text:'专属技后回刻，获得生命上限 20% 的护盾',icon:'g06'}
}
export const blessing=k=>paths[k]||BOONS[k]
