/** 钟印: eight bells lend a hero their voice for one trip. In every dungeon a
 * card is offered at the door, when half a floor has fallen and when it is
 * clear; in the open field a champion leaves one that fades again. A card
 * changes what an attack, a skill, a roll or the ultimate does, so two trips
 * are never the same. Names, numbers and
 * the deal are here for both sides; what they do is in markcraft.js. Nothing
 * of this is ever saved. */
export const MARK_MAX=4,PEAL=3
const RISE=[0,1,1.4,1.8,2.2]
export const BELLS={
 dragon:{name:'龙钟',c:'#ff8a4a',icon:'bell1',line:'点燃碰到的一切'},
 bloom:{name:'花钟',c:'#ff9ab8',icon:'bell2',line:'护盾和荆棘'},
 forge:{name:'炉钟',c:'#ffb347',icon:'bell3',line:'暴击和爆炸'},
 gale:{name:'风钟',c:'#8ef6c9',icon:'bell4',line:'更快，再快一点'},
 dawn:{name:'晨钟',c:'#ffe08a',icon:'bell5',line:'光箭跟着你出手'},
 song:{name:'弦钟',c:'#d6a8ff',icon:'bell6',line:'每一招都有回响'},
 frost:{name:'霜钟',c:'#9be4ff',icon:'bell7',line:'减速，冻住，敲碎'},
 moon:{name:'月钟',c:'#c9d4ff',icon:'bell8',line:'月蛾追敌，也替你疗伤'}
}
export const SLOTS={hit:'普攻',cast:'技能',roll:'翻滚',burst:'大招',soul:'心印'}
// n is the first level's number; {} in the text is where it goes.
const mark=(name,n,text)=>({name,n,text})
const book={
 dragon:{hit:mark('龙息',11,'普攻点燃敌人，每层每秒造成 {}% 伤害，最多 5 层'),cast:mark('燎原',13,'技能一次点燃 2 层，每层每秒造成 {}% 伤害'),
  roll:mark('火踏',26,'翻滚的路上留下火线，烧 3 次，每次 {}%'),burst:mark('龙怒',30,'放大招后 8 秒内，伤害提高 {}%'),soul:mark('余烬',15,'对燃烧中的敌人，伤害提高 {}%')},
 bloom:{hit:mark('结蕾',4,'每第 4 次普攻，得到 {}% 生命的护盾'),cast:mark('荆棘',50,'放技能时身边长出荆棘，造成 {}% 伤害'),
  roll:mark('落瓣',7,'翻滚后得到 {}% 生命的护盾，每 3 秒一次'),burst:mark('满庭',15,'放大招时，全队得到 {}% 生命的护盾'),soul:mark('带刺',50,'挨打时，还给对方 {}% 伤害')},
 forge:{hit:mark('重锤',65,'每第 3 次普攻炸开，造成 {}% 范围伤害'),cast:mark('飞溅',60,'技能命中的第一个敌人处炸开，造成 {}% 范围伤害'),
  roll:mark('淬火',90,'翻滚后下一次普攻必定暴击，伤害再提高 {}%'),burst:mark('余震',70,'大招之后再震 3 次，每次 {}%'),soul:mark('炉心',8,'暴击率提高 {}%')},
 gale:{hit:mark('回旋',48,'普攻弹向附近另一个敌人，造成 {}% 伤害'),cast:mark('疾奏',12,'技能冷却缩短 {}%'),
  roll:mark('乘风',16,'翻滚恢复加快 {}%，翻滚后跑得更快'),burst:mark('风起',32,'放大招后 8 秒内，攻速提高 {}%'),soul:mark('轻身',7,'移动速度提高 {}%')},
 dawn:{hit:mark('双箭',55,'每第 3 次普攻多射 2 支光箭，每支 {}%'),cast:mark('齐射',45,'放技能时射出 3 支光箭，每支 {}%'),
  roll:mark('转身箭',50,'翻滚时射出 3 支光箭，每支 {}%'),burst:mark('破晓',75,'大招之后落下 6 支光箭，每支 {}%'),soul:mark('远望',13,'对 5 码以外的敌人，伤害提高 {}%')},
 song:{hit:mark('和声',60,'每第 4 次普攻荡开音波，造成 {}% 范围伤害'),cast:mark('回响',45,'技能命中后再响一次，造成 {}% 伤害'),
  roll:mark('换气',.5,'翻滚时，所有技能冷却减少 {} 秒'),burst:mark('返场',35,'放大招时，其他技能的冷却减少 {}%'),soul:mark('渐强',45,'每放 3 次技能，下一次技能伤害提高 {}%')},
 frost:{hit:mark('霜刃',75,'普攻叠 1 层寒意，叠满 5 层冻住敌人并造成 {}% 伤害'),cast:mark('寒潮',80,'技能叠 3 层寒意，叠满 5 层冻住敌人并造成 {}% 伤害'),
  roll:mark('碎冰步',55,'翻滚起点炸开寒气，造成 {}% 伤害并减速'),burst:mark('冰封',110,'大招命中时冻住敌人，再造成 {}% 伤害'),soul:mark('雪盲',15,'对减速或冻住的敌人，伤害提高 {}%')},
 moon:{hit:mark('引蝶',95,'每第 5 次普攻放出月蛾，造成 {}% 伤害，并回复 2% 生命'),cast:mark('月露',1.5,'放技能时回复 {}% 生命'),
  roll:mark('月影',3,'翻滚时回复 {}% 生命，每 5 秒一次'),burst:mark('蝶群',75,'大招放出 5 只月蛾，每只 {}%'),soul:mark('夜灯',90,'战斗中每 4 秒放出月蛾，造成 {}% 伤害')}
}
/** Two bells ringing together: one strong card, offered once both are here. */
export const DUOS={
 steam:{of:['dragon','frost'],name:'白雾',text:'冻住燃烧的敌人时炸开，造成 180% 范围伤害'},
 wildfire:{of:['dragon','gale'],name:'野火',text:'燃烧的敌人倒下时，火蔓延到附近 3 个敌人'},
 heart:{of:['dragon','forge'],name:'熔心',text:'灼烧叠满 5 层立刻爆炸，造成 150% 范围伤害'},
 shatter:{of:['forge','frost'],name:'碎冰',text:'被冻住的敌人，受到的伤害提高 40%'},
 chorus:{of:['dawn','song'],name:'齐奏',text:'每次射出光箭，都多射 2 支'},
 dew:{of:['dawn','bloom'],name:'晨露',text:'有护盾时，每次普攻多射一支 40% 的光箭'},
 garden:{of:['bloom','moon'],name:'月下花',text:'有护盾时，每秒回复 1.5% 生命'},
 night:{of:['gale','moon'],name:'夜行',text:'每次翻滚都放出 2 只月蛾'},
 presto:{of:['song','gale'],name:'急板',text:'技能命中后，该技能的冷却减少 1 秒'}
}
/** A card's id is 'bell.slot' or 'duo.name'. */
export function readMark(id){
 const [a,b]=String(id).split('.')
 if(a==='duo'){const d=DUOS[b];return d&&{id,duo:b,name:d.name,of:d.of,c:'#fff0c0',text:()=>d.text}}
 const bell=BELLS[a],m=book[a]?.[b]
 return m&&{id,bell:a,slot:b,name:m.name,c:bell.c,icon:bell.icon,n:lv=>m.n*RISE[lv],text:lv=>m.text.replace('{}',String(m.n*RISE[lv]<10?+(m.n*RISE[lv]).toFixed(1):Math.round(m.n*RISE[lv])))}
}
export const markIds=Object.keys(book).flatMap(a=>Object.keys(SLOTS).map(b=>a+'.'+b))
export const blankMarks=()=>({have:{},duo:[],count:{},n:0,again:1})
export const ringing=(m,bell)=>Object.keys(m.have).filter(k=>k.startsWith(bell+'.')).length
/** The bell that has at least three of its marks here: 满钟. */
export const pealOf=m=>Object.keys(BELLS).find(b=>ringing(m,b)>=PEAL)||''
/** Whether this bell's own thing (fire, cold, shields, arrows…) is really in
 * hand: a pair, or a heart that waits for it, is never offered without. */
export const feeds=(m,bell)=>Object.keys(m.have).some(k=>{const [b,s]=k.split('.');return b===bell&&s!=='soul'&&!(b==='bloom'&&s==='cast')})
/** Three cards. Bells already with the hero come back more often, so a run
 * finds its voice; early cards fill the hands before the heart. */
export function dealMarks(m,rng,depth=0,call=''){
 const out=[],bells=Object.keys(BELLS).filter(b=>ringing(m,b))
 const duo=Object.keys(DUOS).filter(k=>!m.duo.includes(k)&&DUOS[k].of.every(b=>feeds(m,b)))
 if(duo.length&&m.n>=3&&rng()<.5)out.push({id:'duo.'+duo[Math.floor(rng()*duo.length)],lv:1})
 const left=markIds.filter(id=>(m.have[id]||0)<MARK_MAX&&(!['dragon.soul','frost.soul'].includes(id)||feeds(m,id.split('.')[0])))
 const weigh=id=>{
  const [bell,slot]=id.split('.'),own=m.have[id],other=!own&&Object.keys(m.have).some(k=>k.endsWith('.'+slot))
  return (own?1.6:other?.55:1.25)*(bells.includes(bell)?2.1:bells.length<3?1:.45)*(slot==='soul'?m.n<2?.35:.9:slot==='burst'?.75:m.n<1&&slot==='roll'?.4:1)
 }
 // A keepsake (tales/list.js) calls one card of its bell to the first deal.
 const called=call&&!m.n?left.filter(id=>id.startsWith(call+'.')&&!id.endsWith('.soul')):[]
 while(out.length<3&&left.length){
  let sum=0;const w=left.map(id=>{const [bell]=id.split('.');const same=out.filter(c=>c.id.startsWith(bell+'.')).length;const v=weigh(id)*(same?.35:1);sum+=v;return v})
  let r=rng()*sum,i=0
  while(i<left.length-1&&(r-=w[i])>0)i++
  if(called.length&&!out.length)i=left.indexOf(called[Math.floor(rng()*called.length)])
  const [id]=left.splice(i,1),own=m.have[id]||0,luck=rng()
  const born=luck<.03+.02*depth?3:luck<.16+.05*depth?2:1
  // A card that takes another's place is never weaker than what it replaces.
  const gone=replaced(m,id)
  out.push({id,lv:Math.min(MARK_MAX,Math.max(own?own+1:gone?m.have[gone]:1,born))})
 }
 return out
}
/** What is taken for a player who does not answer: two bells together, then
 * something for an empty hand or a level more, and a swap only at the last. */
const ORDER=['hit','cast','soul','burst','roll']
export const plainMark=(cards,m=null)=>cards.map((c,i)=>[c.id.startsWith('duo')?-9:ORDER.indexOf(c.id.split('.')[1])-c.lv+(m&&replaced(m,c.id)?6:0),i]).sort((a,b)=>a[0]-b[0])[0]?.[1]??0
export function takeMark(m,card){
 m.n++
 if(card.id.startsWith('duo.')){m.duo.push(card.id.slice(4));return ''}
 const slot=card.id.split('.')[1],old=Object.keys(m.have).find(k=>k.endsWith('.'+slot)&&k!==card.id)||''
 if(old)delete m.have[old]
 m.have[card.id]=card.lv
 return old
}
/** What the card would push out of its place. */
export const replaced=(m,id)=>{const slot=id.split('.')[1];return id.startsWith('duo')?'':Object.keys(m.have).find(k=>k.endsWith('.'+slot)&&k!==id)||''}
