/** 羁绊: heroes who fight better side by side. A bond is live while members
 * of one party stand on the same map; any two of its heroes wake it, and a
 * bond with more heroes grows stronger with everyone who joins: `some` is for
 * all but one of a group of four, `full` for the whole group. */
export const BONDS=[
 {id:'family',name:'父女同心',heroes:[1,13],c:'#99efda',
  fx:{1:{arm:.15,res:.15},13:{power:.08,heal:.15}},
  text:{1:'护甲与魔抗 +15%',13:'伤害 +8%，治疗 +15%'}},
 {id:'brothers',name:'兄弟同心',heroes:[1,3],c:'#ffb36b',
  fx:{1:{hp:.15,arm:.2,res:.2},3:{power:.12,crit:.05}},
  text:{1:'最大生命 +15%，护甲与魔抗 +20%',3:'伤害 +12%，暴击率 +5%'}},
 {id:'chorus',name:'晨曲三重奏',heroes:[8,9,10],c:'#ffd0e4',
  fx:{8:{power:.08,haste:.05},9:{power:.08,haste:.05},10:{power:.08,haste:.05,heal:.1}},
  text:{8:'伤害 +8%，技能急速 +5%',9:'伤害 +8%，技能急速 +5%',10:'伤害 +8%，技能急速 +5%，治疗 +10%'},
  // All three together.
  full:{8:{power:.15,haste:.1,res:.15},9:{power:.15,haste:.1,crit:.05},10:{power:.15,haste:.1,heal:.2}},
  fullText:{8:'伤害 +15%，技能急速 +10%，魔抗 +15%',9:'伤害 +15%，技能急速 +10%，暴击率 +5%',10:'伤害 +15%，技能急速 +10%，治疗 +20%'}},
 {id:'bloom',name:'花与箭',heroes:[9,11],c:'#ff9fb0',
  fx:{9:{crit:.08,cdmg:.15},11:{hp:.08,arm:.2,res:.2}},
  text:{9:'暴击率 +8%，暴击伤害 +15%',11:'最大生命 +8%，护甲与魔抗 +20%'}},
 {id:'journey',name:'四海同行',heroes:[2,3,4,7],c:'#8fd8e8',
  fx:{2:{power:.06,crit:.03},3:{power:.06,crit:.03},4:{heal:.08,haste:.03},7:{power:.06,haste:.03}},
  text:{2:'伤害 +6%，暴击率 +3%',3:'伤害 +6%，暴击率 +3%',4:'治疗 +8%，技能急速 +3%',7:'伤害 +6%，技能急速 +3%'},
  // Three of the four, then all of them.
  some:{2:{power:.1,crit:.04},3:{power:.1,crit:.04},4:{heal:.14,haste:.06},7:{power:.1,haste:.06}},
  someText:{2:'伤害 +10%，暴击率 +4%',3:'伤害 +10%，暴击率 +4%',4:'治疗 +14%，技能急速 +6%',7:'伤害 +10%，技能急速 +6%'},
  full:{2:{power:.15,crit:.05,hp:.08},3:{power:.15,crit:.05,hp:.08},4:{heal:.2,haste:.1,hp:.08},7:{power:.15,haste:.1,hp:.08}},
  fullText:{2:'伤害 +15%，暴击率 +5%，最大生命 +8%',3:'伤害 +15%，暴击率 +5%，最大生命 +8%',4:'治疗 +20%，技能急速 +10%，最大生命 +8%',7:'伤害 +15%，技能急速 +10%，最大生命 +8%'}}
]

/** Bonds a hero shares with the given set of other heroes present. */
export function bondsFor(hero,present){
 const out=[]
 for(const b of BONDS){
  if(!b.heroes.includes(hero))continue
  const with_=b.heroes.filter(h=>h!==hero&&present.has(h))
  if(!with_.length)continue
  const full=!!b.full&&with_.length===b.heroes.length-1
  const some=!full&&!!b.some&&with_.length===b.heroes.length-2
  out.push({id:b.id,name:b.name+(full?' · 全员':some?' · 三人':''),c:b.c,with:with_,fx:(full?b.full:some?b.some:b.fx)[hero],text:(full?b.fullText:some?b.someText:b.text)[hero]})
 }
 return out
}
/** Bonds the hero can ever take part in, for the selection screen. */
export const bondsOf=hero=>BONDS.filter(b=>b.heroes.includes(hero))

/** Fold bond bonuses into a computed stat block. */
export function applyBonds(stat,list){
 if(!list?.length)return stat
 const sum={}
 for(const b of list)for(const [k,v] of Object.entries(b.fx||{}))sum[k]=(sum[k]||0)+v
 if(sum.power){stat.power*=1+sum.power;stat.atk*=1+sum.power;stat.mag*=1+sum.power}
 if(sum.hp)stat.hp=Math.round(stat.hp*(1+sum.hp))
 if(sum.arm)stat.arm=Math.round(stat.arm*(1+sum.arm))
 if(sum.res)stat.res=Math.round(stat.res*(1+sum.res))
 if(sum.crit)stat.crit=Math.min(.7,stat.crit+sum.crit)
 if(sum.cdmg)stat.cdmg+=sum.cdmg
 if(sum.haste)stat.haste=Math.min(.4,stat.haste+sum.haste)
 if(sum.heal)stat.heal+=sum.heal
 stat.bonds=list.map(b=>({id:b.id,name:b.name,c:b.c,text:b.text,with:b.with}))
 return stat
}
