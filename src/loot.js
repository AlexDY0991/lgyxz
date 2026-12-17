/**
 * Account progression and settlement. No browser objects, no networking.
 * This module is also run by the room host. Transactions operate on the
 * server's own copy of a profile. All instance IDs are allocated there.
 */
import {heroes,skills,named,learned,items,qualities,slotstats,upgrade,affix,clamp,dungeons} from './core.js'
import spec from './design.json' with {type:'json'}
export const cap=19000
export const mainQuest=spec.xp
/** What each step of the main story asks, in plain words (tracker and journal). */
export const questLines=['熟悉战斗：到演武场试招，或去旧驿道打一场','修好逆风磨坊的三座风铃，击败铁背蟹和鸣风鹿','通关副本「棘冠兽穴」','在坠星海崖点亮星灯，击败碎晶翼兽','通关副本「倒影书库」','封住坠星海崖的两处星隙','回云冠港，装上一招外来技能并到演武场试用']
export const required=n=>50*n*(n-1)
export const level=p=>Math.min(20,Math.floor((1+Math.sqrt(1+.08*p.xp))*.5))
export const ranks=['练习','精良','史诗','传说','圣物']
export const rarity=['#b7b8b1','#7dbef0','#c99bf1','#f5aa58','#f6d984']
export const pools=['潮钟','暮星']
export const slotNames=[...slotstats.map(t=>t[0]),'圣物']
export const ownSkills=n=>heroes[n-1].skills.map(s=>s.id)
export const active=p=>p.books[p.hero-1]
export const findItem=(p,uid)=>p.bag.find(t=>t.uid===uid)
export const worn=(p,s)=>findItem(p,p.equip[s])
export const gearName=t=>t?(t.key?named[t.key].name:['旅人','巡夜','沉星'][t.rank]+slotNames[t.slot]):'空位'
export const gearIcon=t=>t?.key?named[t.key].icon:'g0'+((t?.slot??0)+1)
export const slots=p=>p.equip.map((uid,i)=>worn(p,i))
export const powerLabel=(p,t)=>{
 if(!t||t.slot===6)return ''
 const [a,h]=values(p,t)
 return [a>0?'威力 +'+Number(a.toFixed(2)):'',h>0?'生命 +'+Number(h.toFixed(2)):''].filter(Boolean).join('  ')
}
export function values(p,t){
 if(!t||t.slot===6)return [0,0]
 let s=t.slot,ratio=qualities[t.rank][1]*(1+p.up[s]*.02)
 return [slotstats[s][1]*ratio,slotstats[s][2]*ratio]
}
export function stats(p){
 const h=heroes[p.hero-1],lv=level(p)
 let power=40+lv*3,hp=h.hp*(.60+lv*.02),bonus=[0,0,0,0],gear=[]
 for(let t of slots(p)){
  if(!t)continue
  let [a,b]=values(p,t)
  power+=a;hp+=b
  if(t.aff>=0)bonus[t.aff]+=affix[t.aff][1]
  if(t.key)gear.push(t.key)
 }
 return {lv,power,hp:Math.round(hp),crit:bonus[0],haste:bonus[1],pace:bonus[2],heal:bonus[3],gear,reach:h.reach}
}
export function createProfile(hero=1,trial=false){
 const p={version:3,v:1,hero,trial,
  xp:trial?cap:0,gold:trial?2400:0,dust:trial?150:0,learn:trial?learned.map(s=>s.id):[],fix:[0,0,0,0],quest:trial?127:0,tasks:[],wins:[0,0,0,0],lastWhale:0,
  wish:['GA02','GB05'],pity:[0,0],relicPity:[0,0],up:[0,0,0,0,0,0],serial:0,bag:[],equip:Array(7).fill(0),
  books:heroes.map((h,i)=>ownSkills(i+1)),sets:heroes.map(()=>[null,null]),dye:0,dyes:[0],chests:[],seen:[],journal:[],pos:{zone:1,x:286,y:440},best:{},flags:{},duration:0}
 for(let j=0;j<6;j++)p.equip[j]=addItem(p,trial?2:0,j,null,()=>j%4/4+.02).uid
 if(trial)for(let i=0;i<12;i++)addItem(p,3,i%6,items[i].id,()=>i%4/4+.02)
 return p
}
export function touch(p){p.v=(p.v+1)&0x7fffffff}
export function record(p,title,line,icon='g15'){
 p.journal.unshift({title,line,icon});p.journal.length=Math.min(p.journal.length,48);touch(p)
}
export function grant(p,xp=0,gold=0,dust=0){
 p.xp=Math.min(cap,p.xp+xp);p.gold+=gold;p.dust+=dust;touch(p)
}
export function milestone(p,i){
 if(p.quest&(1<<i))return null
 p.quest|=1<<i
 let [title,desc,,xp,gold,dust]=mainQuest[i]
 grant(p,xp,gold,dust)
 const line=xp+' 经验 · '+gold+' 金'+(dust?' · '+dust+' 星尘':'')
 record(p,'钟片 '+(i+1)+' / '+title,line,'g15')
 return {title,line,xp,gold,dust}
}
export function finish(p,k){
 if(p.tasks.includes(k))return false
 p.tasks.push(k);touch(p);return true
}
export function learn(p,id,rng=Math.random){
 if(p.learn.includes(id))return false
 const i=Number(id.at(-1))-1
 if(id==='F02'||id==='F03'){
  p.fix[i]+=1;touch(p)
  if(p.fix[i]<4&&rng()>=.25)return false
 }
 p.learn.push(id);touch(p)
 record(p,'学会「'+skills[id].name+'」',skills[id].enemy+' 留下的新招式，按 K 重组。',skills[id].icon)
 return true
}
export function addItem(p,rank,slot,key=null,rng=Math.random){
 const space=[36,90].findIndex((limit,j)=>p.bag.filter(t=>t.page===j).length<limit)
 const t={uid:++p.serial,rank,slot,key,aff:rank===2||rank===3?Math.floor(4*rng()):-1,lock:rank===4,page:space===-1?2:space}
 p.bag.push(t);touch(p)
 return t
}
export function legal(p,n,ids,training=false){
 if(!Array.isArray(ids)||ids.length!==4||new Set(ids).size!==4)return false
 const home=ownSkills(n)
 if(!ids.slice(0,3).some(k=>home.slice(0,3).includes(k)))return false
 return ids.every((k,j)=>{
  if(typeof k!=='string')return false
  if(home.includes(k))return (home[3]===k)===(j===3)
  if(!training&&!p.learn.includes(k))return false
  return learned.some(s=>s.id===k&&(s.slot==='终极')===(j===3))
 })
}
export function protectedBy(p,t){
 if(t.lock)return '装备已上锁'
 if(p.equip.includes(t.uid))return '请先卸下'
 if(p.sets.some(book=>book.some(a=>a?.equip.includes(t.uid))))return '预设正在使用'
 return ''
}
export function spend(p,g,d){
 if(p.gold<g||p.dust<d)return false
 p.gold-=g;p.dust-=d;touch(p)
 return true
}
export function gearAction(p,c){
 const i=c.i,t=findItem(p,c.uid),valid=Number.isInteger(i)
 let result=''
 switch(c.op){
 case 'hero':
  if(!valid||i<1||i>7||p.hero===i)return
  p.hero=i;result='换成了'+heroes[i-1].name;break
 case 'book':
  if(!legal(p,p.hero,c.ids))return '保留一招本职普通技能，终极技放在末格'
  p.books[p.hero-1]=c.ids.slice();result='已装配新招式';break
 case 'preset':
  if(![0,1].includes(i)||level(p)<20)return '20 级后开放双预设'
  p.sets[p.hero-1][i]={ids:[...active(p)],equip:[...p.equip]};result='已记下这套招式和装备';break
 case 'clear':
  if(![0,1].includes(i))return
  p.sets[p.hero-1][i]=null;result='预设已清空';break
 case 'load':{
  if(![0,1].includes(i))return
  let saved=p.sets[p.hero-1][i]
  if(!saved||!legal(p,p.hero,saved.ids))return
  p.books[p.hero-1]=[...saved.ids];p.equip=[...saved.equip];result='已换上整套预设';break
 }
 case 'equip':
  if(!t||t.page===2)return
  p.equip[t.slot]=p.equip[t.slot]===t.uid?0:t.uid
  result=p.equip[t.slot]?'已装备 '+gearName(t):'已卸下 '+gearName(t);break
 case 'lock':
  if(!t||t.rank===4)return
  t.lock=!t.lock;result=t.lock?'已上锁':'已解锁';break
 case 'store':{
  if(!t)return
  const page=t.page===0?1:0
  if(p.bag.filter(g=>g.page===page).length>=[36,90][page])return page?'仓库已满':'背包已满'
  t.page=page;result=page?'存入仓库':'取入背包';break
 }
 case 'dismantle':
  if(!t)return
  if(protectedBy(p,t))return protectedBy(p,t)
  if(t.rank===4)return '圣物不可拆解'
  p.dust+=qualities[t.rank][4];p.bag=p.bag.filter(a=>a!==t)
  result='拆解 '+gearName(t)+' · '+qualities[t.rank][4]+' 星尘';break
 case 'upgrade':{
  if(level(p)<20)return '20 级后开放强化'
  if(!valid||i<0||i>5||p.up[i]>=3)return '已强化至顶级'
  const [,g,d]=upgrade[p.up[i]]
  if(!spend(p,g,d))return '金币或星尘不足'
  p.up[i]++;result=slotNames[i]+'栏 +'+p.up[i]+' · 更换装备仍然保留';break
 }
 case 'reforge':
  if(!t||t.aff<0||t.aff===i||!valid||i<0||i>3)return
  if(!spend(p,240,16))return '需要 240 金与 16 星尘'
  t.aff=i;result='新词条 · '+affix[i][0];break
 case 'wish':
  if(!valid||i<0||i>=12)return
  p.wish[i<6?0:1]=items[i].id;result='心愿 · '+items[i].name;break
 case 'dye':
  if(!valid||i<0||i>3)return
  if(!p.dyes.includes(i)){
   if(!spend(p,500,20))return '需要 500 金与 20 星尘'
   p.dyes.push(i)
  }
  p.dye=i;result='披风已换色';break
 case 'firework':
  if(!spend(p,75,0))return '需要 75 金'
  result='庆典烟花';break
 default:return
 }
 touch(p)
 return result
}
/** One paid victory, one main item. The requested item is part of the
 * legendary probability. The relic uses an independent roll and counter. */
export function settle(p,i,rng=Math.random,seconds=0){
 const d=dungeons[i],pool=i%2,high=level(p)>=20,first=p.wins[i]===0
 let prize=null,rel=null,extra=0,ability='B0'+(i+1)
 const learnedNow=learn(p,ability,rng)
 const q=i<2?milestone(p,2+i*2):null
 if(!q)grant(p,0,d.gold,d.dust)
 p.wins[i]++
 const best=p.best[d.id]
 if(seconds&&(!best||seconds<best))p.best[d.id]=Math.ceil(seconds)
 let forced=false
 if(high){
  const roll=rng(),wish=p.wish[pool]
  forced=p.pity[pool]>=7
  if(forced||roll<d.p){
   p.pity[pool]=0
   prize=addItem(p,3,items.findIndex(t=>t.id===wish)%6,wish,rng)
  }else{
   p.pity[pool]++
   if(roll<d.l){
    const other=items.slice(pool*6,pool*6+6).filter(t=>t.id!==wish)
    const which=other[Math.floor(5*rng())]
    prize=addItem(p,3,slotNames.indexOf(which.slot),which.id,rng)
   }else prize=addItem(p,2,Math.floor(6*rng()),null,rng)
  }
  if(i>=2){
   if(++p.relicPity[pool]>=12||rng()<d.r){
    const id=items[12+pool].id
    p.relicPity[pool]=0
    if(p.bag.some(t=>t.key===id)){extra=12;p.dust+=12}
    else rel=addItem(p,4,6,id,rng)
   }
  }
 }else prize=addItem(p,i===0?1:2,Math.floor(rng()*6),null,rng)
 const gain={idx:i,first,learned:learnedNow?ability:null,xp:q?.xp||0,gold:d.gold,dust:d.dust+extra,extra,prize,rel,forced,seconds:Math.round(seconds),high}
 record(p,d.name+' · 第 '+p.wins[i]+' 胜',gearName(prize)+'  /  '+gain.gold+' 金 · '+gain.dust+' 星尘'+(rel?' · '+gearName(rel):''),gearIcon(prize))
 return gain
}
