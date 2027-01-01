import {later} from './later.js'
import {wayText,styleOfSave} from '../styles.js'
import {lens} from './gear-view.js'
import {lookSlots,appearance} from '../livery.js'
import {edges} from '../radiance.js'
import {either} from '../tongue.js'
import {heroes,clamp,LEVEL_CAP} from '../core.js'
import {fitsText,typeOf,powerText,worth,sumGear,mainStat,armorOf,wearError,STAT_HELP,SETS,materials,MATS,gain,affixLines,gearScore,scoreOf,rerollGold,CRAFT_FROM,CRAFT_ORE,CRAFT_BLESS,craftTier,craftGold} from '../gear.js'
import {aura,AURA,auraLine,level,required,stats,slots,worn,gearName,ranks,rarity,slotNames,protectedBy,kept,suitText,better,MAX_UP,SAFE_UP,upCost,haulText,salvageAll,sellGold,full} from '../loot.js'
import {line,lozenge,glowAt} from '../ink.js'
import {drop,held,use,over,stone,inHand,play,stepOf,grab,strike} from './anvil.js'
import {gemsOn} from './jewelcase.js'
import {serif,ui,number,gold,ivory,antique,jade,danger,pale,dim,mark,coin,trim,vert,horiz,score} from './base.js'

const keys=['一','二','三','四']
const headings=['角色','背包','仓库','锻造']
export function openArmory(v,tab,uid,mode=0){
 const p=v.profile
 if(tab!==3)drop(v)
 const index=tab===1?p.bag.filter(t=>t.page===0).findIndex(t=>t.uid===uid):-1
 v.armory={tab,uid,mode,picks:new Set(),page:0,at:index,bulk:false,extra:false}
 v.media.load('hero'+(v.peek||p).hero)
 if(tab===3&&!p.bag.some(t=>t.uid===uid&&t.page===0))v.armory.uid=p.equip.find(Boolean)||p.bag.find(t=>t.page===0)?.uid
 v.panelAt=v.time
 v.refresh()
}

export function tabs(v,id,labels,active,x,y,width,on,h=68){
 const g=v.g,step=width/labels.length
 labels.forEach((name,i)=>{
  const X=x+step*i,sel=i===active
  v.action(Array.isArray(id)?id[i]:id+i,name,X,y,step,h,()=>on(i))
  if(sel){
   v.rect(X,y,step,h,vert(g,y,h,'#b38b4900','#c5934836'))
   line(g,[X,y+h,X+step,y+h],horiz(g,X,step,'#aa82442f','#fbd795','#aa82442f'),2)
   lozenge(g,X+step/2,y+h,5,gold)
  }
  v.center(name,X+step/2,y+h/2,sel?either(29,24):either(25,22),sel?gold:pale,either(2,1),serif,600,step-6)
 })
}
export function title(v,text,x,y,w,sub=''){
 v.text(text,x,y,26,gold,'left',serif,600,1.4,w*.56)
 v.text(sub,x+w,y,22,antique,'right',ui,500,0,w*.54)
 score(v.g,x,y+26,w)
}
/** The steps of a piece, in the corner of its picture. */
export const plus=(v,t,x,y,size=21)=>{const n=t&&stepOf(v,t);if(n)v.text('+'+n,x,y,size,n>SAFE_UP?'#ff9a55':gold,'right',number,700,0,76,true)}
/** Everything that is counted and not worn: coin and the seven materials. */
export function pouch(v,p,x,y,w,cols=4,row=52,size=23){
 ;['gold',...MATS].forEach((k,i)=>{
  const X=x+i%cols*(w/cols),Y=y+(i/cols|0)*row,m=materials[k]
  if(m)v.artIcon(m.icon,X,Y-17,34);else mark(v.g,'coin',X+17,Y,29,gold,1.6)
  v.text(coin(p[k]||0),X+42,Y+1,size,p[k]?m?ivory:gold:dim,'left',number,600,0,w/cols-46)
  if(v.app.pad)v.action('pouch'+k,m?m.name:'金币',X-4,Y-24,w/cols-4,48,()=>k==='bless'||k==='soul'?grab(v,k):v.notice(m?m.name+'　'+m.help:'金币　买东西、洗炼和打造都要用。'))
 })
}
export function tile(v,t,id,x,y,n,sel,cb,label='',badge=''){
 const g=v.g
 if(t)v.artIcon(t,x,y,n,rarity[t.rank],sel)
 else trim(g,x,y,n,n,'#554938','#0b0e13c2',5)
 if(sel)trim(g,x-2,y-2,n+4,n+4,gold,null,5,3)
 if(cb)v.action(id,t?gearName(t):label,x-3,y-3,n+6,n+6,()=>{if(!t||!held(v)||!/^(item|worn)/.test(id)||v.armory.tab===2||!use(v,t))cb();else if(v.armory.tab===3)v.armory.uid=t.uid})
 if(label){
  v.rect(x+4,y+n-37,n-8,33,vert(g,y+n-37,33,'#09090a00','#07070af7'))
  v.text(label,x+n/2,y+n-18,21,ivory,'center',ui,600,0,n-7,true)
 }
 if(badge)mark(g,badge,x+20,y+20,24,badge==='lock'?gold:jade,3)
}
/** The figure of p in a look, with the light of what p has raised. */
export function figure(v,p,look,back,x,y,n){
 const e=v.app.engine,edge=edges(p.up),glow=aura(p),g=v.g
 if(!edge)return g.drawImage(e.fitting(look,back,p.hero),x,y,n,n)
 const [a,b,mix]=e.shimmer(look,back,p.hero,edge,glow,v.time,v.app.settings.motion),old=g.globalAlpha
 g.drawImage(a,x,y,n,n)
 if(mix>.02&&a!==b){g.globalAlpha=old*mix;g.drawImage(b,x,y,n,n);g.globalAlpha=old}
}
/** Whether a character page shows the figure or the painting. */
export const asModel=(v,p)=>(v.asModel??edges(p.up)>0)&&!!v.app.engine?.scene
/** The figure on its dark ground, n wide, dy below the top of the frame. */
export function posed(v,p,x,y,w,h,n,dy){
 const g=v.g,cx=x+w/2
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
 v.rect(x,y,w,h,vert(g,y,h,'#101a21','#1b2f39','#0c1117'))
 glowAt(g,'#68849a',cx,y+dy+n*.55,n*.53,.7);glowAt(g,'#010305',cx,y+dy+n*.92,n*.32,.95,n*.06)
 figure(v,p,appearance(p),false,cx-n/2,y+dy,n);g.restore()
}
function equipped(v,p,x,y,w){
 const q=v.armory,g=v.g,h=heroes[p.hero-1],st=stats(p),who=v.peek
 const t=p.bag.find(i=>i.uid===q.uid&&p.equip.includes(i.uid))
 trim(g,x,y+12,w,593,'#766041','#0d1117',7)
 // A raised piece shows on the figure; the painting is one tap away.
 const model=asModel(v,p)
 if(model)posed(v,p,x+3,y+15,w-6,587,470,15)
 else v.image('hero'+p.hero,x+3,y+15,w-6,587,'cover',.5,.2)
 v.rect(x+3,y+15,w-6,587,horiz(g,x,w,'#090b11cc','#090b1100','#090b11aa'))
 v.rect(x+3,y+350,w-6,252,vert(g,y+350,252,'#0a0c1200','#080c13fa'))
 for(const [i,item] of slots(p).entries()){
  const X=x+(i<4?18:w-114),Y=y+30+(i%4)*114
  tile(v,item,'worn'+i,X,Y,95,!!item&&t===item,()=>{
   if(item){q.uid=t===item?null:item.uid;q.stat=null}
   else if(!who)openArmory(v,1,p.bag.find(s=>s.page===0&&s.slot===i)?.uid)
  },slotNames[i])
  plus(v,item,X+87,Y+18)
 }
 if(v.app.engine?.scene)v.button('asModel',model?'看立绘':'看模型',x+w-158,y+526,132,48,()=>v.asModel=!model)
 v.text(p.name||h.name,x+30,y+500,36,ivory,'left',serif,600,2,315,true)
 v.text('Lv. '+st.lv,x+w-29,y+500,29,gold,'right',number,600)
 v.text([wayText(p,h),armorOf(p.hero)].join('  ·  '),x+31,y+553,23,antique,'left',ui,500,0,w-60)
 const lo=required(st.lv),fraction=full(p)?1:clamp((p.xp-lo)/(required(st.lv+1)-lo),0,1)
 v.rect(x+29,y+580,w-58,5,'#504637');v.rect(x+29,y+580,(w-58)*fraction,5,gold)
 const b=x+w+57
 if(t){
  itemInfo(v,p,t,b,y,false,!!who)
  v.button('showStats','返回属性',b,y+548,260,71,()=>q.uid=null)
  if(!who)v.button('forge','前往锻造',b+278,y+548,275,71,()=>openArmory(v,3,t.uid),true)
  return
 }
 title(v,'角色属性',b,y+39,553,'装备评分   '+scoreOf(slots(p),p.inlay))
 const rows=v.attributeRows(st)
 tabs(v,'statTab',['基础','进阶'],q.extra?1:0,b,y+76,553,i=>{q.extra=!!i;q.stat=null},62)
 rows.slice(q.extra?10:0,q.extra?20:10).forEach(([label,value,key,source,,main],i)=>{
  const X=b+i%2*283,Y=y+180+Math.floor(i/2)*63
  const sel=q.stat?.key===key
  v.action('stat'+key,label,X,Y-30,267,60,()=>q.stat={key,source,label})
  trim(g,X,Y-27,267,54,sel?'#a08452':null,sel?'#765a353f':'#070a0d66',3)
  v.text(label,X+11,Y,22,main?jade:antique,'left',ui,400,0,either(undefined,165))
  v.text(value,X+255,Y,23,main?jade:ivory,'right',number,600,0,147)
 })
 if(q.stat){
  v.text(q.stat.source,b,y+492,21,gold,'left',ui,500,0,552)
  v.para(STAT_HELP[q.stat.key]||'',b,y+536,552,22,pale,32,ui,3)
 }else{
  v.text(full(p)?level(p)<LEVEL_CAP?'有月卡才能继续升级':'已满级':'经验  '+(p.xp-lo)+' / '+(required(st.lv+1)-lo),b,y+493,22,dim)
  if(who&&!p.bot&&!p.away&&v.app.online)v.button('askTrade','请求交易',b,y+542,553,75,()=>v.app.send({op:'trade',act:'ask',id:p.id}),true)
  else if(!who){
   v.button('detailsBag','更换装备',b,y+542,265,75,()=>openArmory(v,1))
   v.button('detailsSkills','招式配置',b+279,y+542,274,75,()=>v.open('skills'),true)
  }
 }
}

export function itemInfo(v,p,t,x,y,bank=false,inspect=false){
 const s=t.slot,wear=!bank&&p.equip.includes(t.uid),up=t.up||0,color=rarity[t.rank]
 const points=gearScore(t,up),cur=worn(p,s)
 v.artIcon(t,x,y+20,102,color)
 if(!inspect)lens(v,'inspectGear',t,x,y+20,102,bank?'bank':'bag')
 v.text(gearName(t),x+125,y+48,32,color,'left',serif,600,1,270)
 v.text('评分 '+points,x+552,y+48,23,gold,'right',number,600)
 v.text([ranks[t.rank],typeOf(t),t.lv+' 级',wear?'已装备':bank?'仓库':t.page===2?'待领取':'换装预览',suitText(p,t)].filter(Boolean).join('  ·  '),x+126,y+99,22,antique,'left',ui,500,0,426)
 const delta=cur&&!wear&&!bank?points-gearScore(cur):null
 title(v,slotNames[s]+(up?'  +'+up:''),x,y+166,552,delta!==null?'评分变化   '+(delta>0?'+':'')+delta:t.bind?'绑定自用':t.lock?'已上锁':'')
 const {fixed,extra}=affixLines(t,up,keys,p.hero)
 ;[...fixed,...extra].forEach((l,i)=>{
  const X=x+i%2*280,Y=y+230+Math.floor(i/2)*43,bonus=i>=fixed.length
  lozenge(v.g,X+5,Y,4,bonus?jade:antique)
  v.text(l,X+21,Y,24,bonus?jade:ivory,'left',ui,500,0,247)
 })
 if(t.set>=0){
  const set=SETS[t.set],count=slots(p).filter(i=>i?.set===t.set).length
  v.text(set.name+'  '+count+'/4     2 件  '+set.two,x,y+407,21,count>=2?gold:dim)
  v.para('4 件  '+set.four,x,y+446,552,20,count>=4?gold:dim,27,ui,2)
 }else if(powerText(t)){
  v.para(powerText(t),x,y+(!inspect&&!bank&&!wear&&cur?384:407),552,20,t.power?gold:dim,27,ui,2)
  if(!inspect&&!bank&&!wear&&cur)difference(v,p,t,x,y+446,138,7,4)
 }else if(!inspect&&!bank&&!wear&&cur){
  v.text('当前装备   '+gearName(cur)+(cur.up?' +'+cur.up:'')+'    评分 '+gearScore(cur),x,y+398,22,pale)
  difference(v,p,t,x,y+436,138,7,4)
 }
}

/** The best piece in the bag for every slot it would improve as it is now. */
export function upgrades(p){
 const best={},st=styleOfSave(p)
 for(const t of p.bag)if(t.page===0&&better(p,t)&&worth(p.hero,t,undefined,st)>worth(p.hero,best[t.slot]||worn(p,t.slot),undefined,st)+.5)best[t.slot]=t
 return Object.values(best)
}
/** What putting t on does to the character's own numbers. */
const shown=[['power','',1],['hp','生命',1],['arm','护甲',1],['res','魔抗',1],['crit','致命',100],['cdmg','致命伤害',100],['haste','急速',100],['dodge','闪避',100],['pace','移速',100],['heal','治疗加成',100],['ten','韧性',100],['leech','吸血',100],['regen','生命回复',1],['boss','首领克制',100],['brk','破韧',100],['roll','翻滚恢复',100]]
export function changes(p,t){
 const list=slots(p),next=list.slice();next[t.slot]=t
 const a=sumGear(p.hero,level(p),list,p.inlay),b=sumGear(p.hero,level(p),next,p.inlay),out=[]
 for(const [k,name,scale] of shown){
  const d=Math.round((b[k]-a[k])*scale*10)/10
  if(d)out.push([name||(mainStat(p.hero)==='str'?'攻击力':'法术强度'),scale===100?d+'%':String(Math.round(d)||d),d>0])
 }
 b.skill.forEach((n,i)=>{const d=n-a.skill[i];if(d)out.push([(i===3?'终极':keys[i])+'技能',d+' 级',d>0])})
 return out
}
/** The picked piece beside the one it replaces, and the difference below. */
export function compare(v,p,t,x,y,bank){
 const cur=worn(p,t.slot),wear=!bank&&p.equip.includes(t.uid),W=316
 const cards=wear||!cur?[[t,wear?'已装备':bank?'仓库':t.page===2?'待领取':'新装备']]:[[t,bank?'仓库':t.page===2?'待领取':'选中'],[cur,'当前装备']]
 for(const [i,[item,tag]] of cards.entries()){
  const X=x+i*(W+20),color=rarity[item.rank],wide=cards.length===1?652:W
  trim(v.g,X,y+8,wide,352,i?'#554938':color,i?'#0a0d1299':'#12151ccc',6,i?1:1.6)
  v.artIcon(item,X+14,y+22,82,color)
  if(!i)lens(v,'inspectGear',item,X+14,y+22,82,bank?'bank':'bag')
  v.text(gearName(item)+(item.up?'  +'+item.up:''),X+110,y+42,27,color,'left',serif,600,.6,wide-124)
  v.text(ranks[item.rank]+' · '+item.lv+' 级',X+110,y+73,21,antique,'left',ui,500,0,wide-124)
  v.text(item.bind?tag+' · 绑定':tag,X+110,y+100,20,i?dim:jade,'left',ui,500,0,110)
  v.text('评分 '+gearScore(item),X+wide-14,y+100,21,gold,'right',number,600)
  score(v.g,X+12,y+122,wide-24)
  const {fixed,extra}=affixLines(item,item.up||0,keys,p.hero),lines=[...fixed,...extra],two=cards.length===1
  const suit=suitText(p,item),gap=two?44:Math.min(34,(suit?190:212)/lines.length)
  // Which of the two kits a piece is made for: the last line of its card.
  if(suit)v.text(suit,X+22,y+343,20,gold,'left',ui,500,0,wide-44)
  lines.forEach((l,j)=>{
   const lx=X+22+(two?j%2*310:0),ly=y+148+(two?j>>1:j)*gap,bonus=j>=fixed.length
   lozenge(v.g,lx,ly,4,bonus?jade:antique)
   v.text(l,lx+15,ly,23,bonus?jade:ivory,'left',ui,500,0,W-52)
  })
 }
 const set=t.set>=0?SETS[t.set]:null
 if(set){
  const n=slots(p).filter(i=>i?.set===t.set).length
  v.para(set.name+' '+n+'/4 · 2 件 '+set.two+' · 4 件 '+set.four,x,y+384,652,20,n>=2?gold:dim,26,ui,2)
 }
 const power=!set&&powerText(t)
 if(power)v.para(power,x,y+384,652,20,t.power?gold:dim,26,ui,2)
 if(wear||bank&&!cur)return
 difference(v,p,t,x,y+(power||set?438:394),131,set||power?6:9,5)
}
/** Green and red numbers: what the character gains and loses. */
function difference(v,p,t,x,y,step,most,cols){
 const why=wearError(p.hero,level(p),t),list=why?[]:changes(p,t)
 v.text(why?[why,fitsText(t)].filter(Boolean).join('  ·  '):list.length?'换上后':'属性没有变化',x,y,22,why?danger:antique,'left',ui,500,0,why?640:200)
 list.slice(0,most).forEach(([name,d,good],i)=>v.text(name+' '+(good?'+':'')+d,x+(i+1)%cols*step,y+Math.floor((i+1)/cols)*35,21,good?'#8fdc7c':danger,'left',ui,600,0,step-6))
}

export function pager(v,q,x,y,list,per){
 const pages=Math.max(1,Math.ceil(list.length/per))
 q.page=clamp(q.page,0,pages-1)
 v.button('prev','‹',x,y,85,66,()=>q.page--,false,false,q.page>0)
 v.center((q.page+1)+' / '+pages,x+145,y+34,24,ivory,0,number)
 v.button('next','›',x+204,y,85,66,()=>q.page++,false,false,q.page+1<pages)
 return list.slice(per*q.page,per*(q.page+1))
}

export function bulkActions(v,p,list,x,y,bank,hub,pending,per,visible){
 const q=v.armory,chosen=list.filter(t=>q.picks.has(t.uid)),n=chosen.length
 const safe=t=>bank?!t.lock:!kept(p,t),junk=chosen.filter(safe)
 const send=action=>{v.gear(action);q.picks.clear()}
 const got=haulText(salvageAll(junk)),pay=junk.reduce((a,t)=>a+sellGold(t),0)
 title(v,'批量管理',x,y+48,553,'已选  '+n+' 件')
 v.text('按品质选择',x,y+126,23,pale)
 ranks.forEach((label,i)=>{
  const items=list.filter(t=>t.rank===i&&safe(t)),on=items.length&&items.every(t=>q.picks.has(t.uid))
  v.button('quality'+i,label,x+i*112,y+163,104,66,()=>items.forEach(t=>on?q.picks.delete(t.uid):q.picks.add(t.uid)),false,!!on,!!items.length)
  v.rect(x+i*112+6,y+226,92,3,rarity[i])
 })
 const uids=chosen.map(t=>t.uid)
 v.button('pickAll','全选本页',x,y+265,266,65,()=>(visible||list.slice(q.page*per,q.page*per+per)).forEach(t=>q.picks.add(t.uid)))
 v.button('pickNone','清空',x+281,y+265,271,65,()=>q.picks.clear(),false,false,n>0)
 for(const [i,label] of ['上锁','解锁'].entries())v.button('bulkLock'+i,label,x+281*i,y+344,267,64,()=>send({op:bank?'bankLock':'lockMany',uids,lock:!i}),false,false,n>0&&(!bank||hub))
 v.text((got?'拆解得 '+got+'    或    ':'')+'卖得 '+coin(pay)+' 金'+(n>junk.length?'    '+(n-junk.length)+' 件用着或上锁':''),x,y+457,23,jade,'left',ui,500,0,552)
 v.button('bulkMove',bank||pending?'取入背包':'存入仓库',x,y+514,174,77,()=>{
  if(pending){for(const uid of uids)v.gear({op:'store',uid});q.picks.clear()}
  else send({op:bank?'withdrawMany':'depositMany',uids})
 },false,false,n>0&&(pending||hub))
 v.button('bulkBreak','拆解 '+junk.length+' 件',x+189,y+514,174,77,()=>{
  const ids=junk.map(t=>t.uid)
  v.ask('确认拆解','将永久拆解 '+ids.length+' 件装备，获得 '+got+'。',()=>{v.back();send({op:bank?'bankDismantle':'dismantleMany',uids:ids})},'确认拆解')
 },false,false,junk.length>0&&(!bank||hub))
 v.button('bulkSell',hub?'卖出 '+junk.length+' 件':'回港可卖',x+378,y+514,174,77,()=>{
  const ids=junk.map(t=>t.uid),fine=junk.filter(t=>t.rank>2).length
  v.ask('卖给红绫','卖出 '+ids.length+' 件装备，得 '+coin(pay)+' 金。'+(fine?'其中 '+fine+' 件是史诗或传说。':'')+'卖掉后不能买回。',()=>{v.back();send({op:bank?'bankSell':'sell',uids:ids})},'卖出')
 },true,false,junk.length>0&&hub)
}

function storage(v,p,x,y,w,wide){
 const q=v.armory,hub=v.frame.zone===8,bank=q.tab===2,pending=!bank&&q.extra
 const list=bank?v.bank?.items||[]:p.bag.filter(t=>t.page===(pending?2:0))
 const b=x+w+57,cols=wide?8:6,cell=wide?(w+6)/8:102,line=wide?90:109,size=wide?Math.min(84,cell-6):94,per=cols*(wide?5:4),change=extra=>{q.extra=extra;q.uid=null;q.page=0;q.picks.clear();q.bulk=false}
 const t=list.find(i=>i.uid===q.uid)
 if(bank){
  v.text('共享仓库   '+list.length+' / 90',x,y+47,27,gold,'left',serif,600)
  v.text(hub?'云冠港':'回到云冠港后可存取',x+w,y+47,21,hub?jade:antique,'right')
 }else{
  const waiting=p.bag.filter(t=>t.page===2).length
  tabs(v,'pack',['背包  '+(p.bag.length-waiting)+'/36','待取  '+waiting],pending?1:0,x,y+4,412,i=>change(!!i),70)
  v.button('sortPack','整理',x+w-148,y+8,148,62,()=>v.gear({op:'sort'}),false,false,!pending)
 }
 if(q.at>=0){q.page=Math.floor(q.at/per);q.at=-1}
 const items=pager(v,q,x+w-289,y+556,list,per)
 for(let i=0;i<per;i++){
  if(!bank&&!pending&&q.page*per+i>=36)break
  const item=items[i],X=x+(i%cols)*cell,Y=y+96+Math.floor(i/cols)*line
  const selected=item&&(q.bulk?q.picks.has(item.uid):item===t)
  tile(v,item,'item'+item?.uid,X,Y,size,selected,item?()=>{
   if(!q.bulk)q.uid=q.uid===item.uid?null:item.uid
   else if(selected)q.picks.delete(item.uid)
   else q.picks.add(item.uid)
  }:null,item?'Lv. '+item.lv:'',item?(item.lock?'lock':!bank&&p.equip.includes(item.uid)?'check':!bank&&better(p,item)?'plus':''):'')
  if(item)plus(v,item,X+size-7,Y+17,20)
  if(item&&!bank&&!q.bulk)over(v,item,X,Y,size)
  if(q.bulk&&selected){v.rect(X+4,Y+4,size-8,size-8,'#082523a6');mark(v.g,'check',X+size/2,Y+size/2,52,jade,4)}
 }
 v.button('multi',q.bulk?'完成':'批量管理',x,y+556,158,66,()=>{q.bulk=!q.bulk;q.picks.clear()},q.bulk)
 if(bank)v.button('sortPack','整理',x+172,y+556,125,66,()=>v.gear({op:'bankSort'}),false,false,hub)
 else if(!pending){
  const best=upgrades(p)
  v.button('wearBest',best.length?'一键换装':'已是最佳',x+172,y+556,145,66,()=>{for(const u of best)v.gear({op:'equip',uid:u.uid});q.uid=null},false,false,best.length>0)
  // Room on a wide phone for the two stones, one tap from every piece.
  if(wide)for(const [i,k] of ['bless','soul'].entries())stone(v,k,x+327+i*(w-289-327)/2,y+556,(w-289-327)/2-7,66)
 }
 if(q.bulk)return bulkActions(v,p,list,b,y,bank,hub,pending,per)
 if(t&&wide)compare(v,p,t,b,y,bank)
 else if(t)itemInfo(v,p,t,b,y,bank)
 else if(!bank&&!pending){
  const width=wide?652:552,mid=b+width/2
  v.center('当前穿戴',mid,y+62,29,gold,2)
  score(v.g,mid-175,y+103,350)
  lookSlots.forEach((slot,i)=>{
   const item=worn(p,slot),Y=y+135+i*117,c=item?rarity[item.rank]:dim
   v.rect(b,Y,width,102,horiz(v.g,b,width,'#7853314d','#45332913'))
   v.rect(b,Y,3,102,c)
   if(item)v.artIcon(item,b+16,Y+10,82,c)
   else v.center('空位',b+57,Y+51,21,dim)
   v.text(item?gearName(item):slotNames[slot],b+119,Y+32,26,c,'left',serif,500,0,width-130)
   const pin=p.pins?.[i]!=null
   v.text(slotNames[slot],b+119,Y+72,21,antique,'left',ui,400,0,130)
   v.text(pin?'已固定':'跟随装备',b+width-18,Y+72,21,pin?jade:dim,'right',ui,400,0,width-280)
  })
  v.center(list.length?'选择装备查看详情':'背包为空',mid,y+405,24,pale,0,ui,400,width-20)
  score(v.g,mid-175,y+459,350)
  pouch(v,p,b+12,y+502,width-12)
 }
 else{
  v.center(bank?'共享仓库':'待取装备',b+276,y+142,32,gold,2)
  score(v.g,b+100,y+187,350)
  v.center(list.length?'选择装备查看详情':bank?'仓库暂无物品':'暂无待取物品',b+276,y+248,24,dim,0,ui)
  if(!bank){
   pouch(v,p,b+12,y+360,540)
  }
 }
 if(bank){
  if(t){
   v.button('withdraw','取入背包',b,y+488,269,63,()=>v.gear({op:'withdraw',uid:t.uid}),true,false,hub)
   v.button('lock',t.lock?'解锁':'上锁',b+282,y+488,270,63,()=>v.gear({op:'bankLock',uids:[t.uid],lock:!t.lock}),false,false,hub)
  }else{
   v.text('随身金币  '+coin(p.gold),b,y+371,24,antique)
   v.button('toBag','从背包存入',b,y+461,552,75,()=>openArmory(v,1),true,false,hub)
  }
  const amount=v.bank?.gold||0
  v.text('金币 '+coin(amount),b,y+598,22,gold,'left',ui,500,0,222)
  for(const [i,label] of ['存入','取出'].entries()){
   const limit=i?amount:p.gold
   v.button(i?'goldOut':'goldIn',label+'金币',b+235+i*163,y+569,153,57,()=>v.app.askAmount(label+'金币','仓库余额  '+coin(amount),limit,n=>v.gear({op:'bankGold',amount:i?-n:n})),false,false,hub&&limit>0)
  }
  return
 }
 if(!t)return
 const wear=p.equip.includes(t.uid),R=wide?652:552,reason=wear?'':wearError(p.hero,level(p),t),locked=protectedBy(p,t)
 const send=op=>v.gear({op,uid:t.uid})
 v.button('equip',pending?'领取':wear?'卸下':reason||'装备',b,y+498,R/2-7,68,()=>send(pending?'store':'equip'),true,false,pending||!reason)
 v.button('forge','前往锻造',b+R/2+7,y+498,R/2-7,68,()=>openArmory(v,3,t.uid,q.mode),false,false,!pending)
 v.button('lock',t.lock?'解锁':'上锁',b,y+578,R*.2,62,()=>send('lock'))
 v.button('store','存入仓库',b+R*.22,y+578,R*.28,62,()=>send('deposit'),false,false,hub&&!locked&&!pending&&!t.bind)
 v.button('dismantle','拆解',b+R*.52,y+578,R*.2,62,()=>v.ask('确认拆解',gearName(t)+' 将被永久拆解，获得 '+haulText(salvageAll([t]))+'。',()=>{v.back();send('dismantle')},'确认拆解'),false,false,!locked)
 v.button('sell',hub?'卖 '+coin(sellGold(t))+' 金':'回港可卖',b+R*.74,y+578,R*.26,62,()=>v.ask('卖给红绫',gearName(t)+' 卖 '+coin(sellGold(t))+' 金，无法买回。',()=>{v.back();v.gear({op:'sell',uids:[t.uid]})},'卖出'),false,false,hub&&!locked)
}

/** One line of a bill: what it is, what there is, what it takes. */
function due(v,p,k,need,x,Y,w){
 const m=materials[k],have=p[k]||0
 v.rect(x,Y-27,w,54,have>=need?'#090b10aa':'#3a141080')
 if(m)v.artIcon(m.icon,x+11,Y-20,40);else mark(v.g,'coin',x+30,Y,29,gold,1.6)
 v.text(m?m.name:'金币',x+62,Y,24,antique)
 v.text(coin(have)+'  /  '+coin(need),x+w-16,Y,23,have>=need?ivory:danger,'right',number,600)
}
/** 打造: which piece, which ore, and what 老铁 asks for it. */
export const ores=['ore1','ore2','ore3']
export const craftBill=(p,ore)=>{const lv=craftTier(ore,level(p));return {lv,list:[[ore,CRAFT_ORE],['bless',CRAFT_BLESS],['gold',craftGold(lv)]]}}
export const canPay=(p,list)=>list.every(([k,n])=>(p[k]||0)>=n)
function craft(v,p,x,y,w,b){
 const q=v.armory,g=v.g,at=q.make??=0,ore=q.ore??=ores.reduce((a,k)=>p[k]>p[a]?k:a),{lv,list}=craftBill(p,ore),young=level(p)<CRAFT_FROM,port=v.frame.zone===8
 title(v,'打哪一件',x,y+118,w,'随机传说 · 不出套装')
 const n=Math.min(104,(w-3*14)/4),gap=(w-4*n)/3
 slotNames.forEach((name,i)=>{
  const X=x+i%4*(n+gap),Y=y+166+(i>>2)*(n+34),cur=worn(p,i),on=i===at
  tile(v,cur,'make'+i,X,Y,n,on,()=>{q.make=i},name)
  plus(v,cur,X+n-8,Y+18)
 })
 title(v,'用哪种料',x,y+462,w,'产地不同')
 ores.forEach((k,i)=>{
  const each=(w+12)/3,X=x+i*each,on=k===ore
  v.action('ore'+i,materials[k].name,X,y+502,each-12,112,()=>{q.ore=k})
  trim(g,X,y+502,each-12,112,on?gold:'#4d4233',on?'#4a332288':'#0d1015',6,on?2.4:1.2)
  v.artIcon(materials[k].icon,X+10,y+520,76)
  v.text(materials[k].name,X+96,y+540,24,on?gold:ivory,'left',serif,600,0,each-112)
  v.text((p[k]||0)+' / '+CRAFT_ORE,X+96,y+578,24,p[k]>=CRAFT_ORE?jade:dim,'left',number,600,0,each-112)
 })
 title(v,slotNames[at]+'  ·  '+lv+' 级传说',b,y+39,553)
 v.para(ore==='ore3'?'装备等级与你相同，最高 40 级':'最高 30 级，40 级装备需用日炎铜',b,y+92,552,22,pale,32,ui,2)
 v.para('必出本职业可用的传说装备，可交易',b,y+166,552,22,pale,32,ui,2)
 list.forEach(([k,need],i)=>due(v,p,k,need,b,y+272+i*64,552))
 v.text(young?CRAFT_FROM+' 级后可以打造':port?'':'回云冠港找老铁打造',b,y+518,21,young||!port?danger:antique,'left',ui,500,0,552)
 v.button('craft','请老铁打造',b,y+542,552,79,()=>v.ask('请老铁打造','用 '+list.map(([k,n])=>k==='gold'?n+' 金':materials[k].name+' ×'+n).join('、')+'，打一件 '+lv+' 级传说'+slotNames[at]+'。',()=>{v.back();v.gear({op:'craft',i:at,ore})},'打造'),true,false,!young&&port&&canPay(p,list))
}
function forge(v,p,x,y,w){
 const q=v.armory,g=v.g,reroll=q.mode===1,b=x+w+57,mid=x+w/2
 const t=p.bag.find(t=>t.uid===q.uid&&t.page===0)
 const kinds=[['强化',0],['洗炼',1],['打造',2],...gemsOn(v)?[['宝石',3]]:[]]
 tabs(v,'forgeTab',kinds.map(k=>k[0]),kinds.findIndex(k=>k[1]===q.mode),x,y+3,w,i=>{const m=kinds[i][1];if(m===3)return v.open('gems');q.mode=m;v.panelAt=v.time},70)
 if(q.mode===2)return craft(v,p,x,y,w,b)
 const now=t?.up||0,seen=t?stepOf(v,t):0
 if(t){
  const wear=p.equip.includes(t.uid),c=rarity[t.rank]
  glowAt(g,c,mid,y+202,264,.17,170)
  v.artIcon(t,mid-60,y+96,120,c,true)
  if(!reroll){v.action('anvil',gearName(t),mid-63,y+93,126,126,()=>use(v,t));over(v,t,mid-60,y+96,120)}
  v.center(gearName(t)+(seen?'  +'+seen:''),mid,y+252,31,c,2)
  v.center([ranks[t.rank],typeOf(t),t.lv+' 级',t.bind?'绑定':wear?'已装备':'背包'].join('  ·  '),mid,y+298,23,pale,0,ui)
  const is=affixLines(t,now,keys,p.hero),then=!reroll&&now<MAX_UP?affixLines(t,now+1,keys,p.hero):is
  const was=[...is.fixed,...is.extra],will=[...then.fixed,...then.extra],half=(w-24)/2
  was.forEach((text,i)=>{
   const X=x+i%2*(half+24),Y=y+374+(i>>1)*44,bonus=i>=is.fixed.length,change=will[i]!==text
   v.rect(X,Y,half,38,reroll&&bonus?'#3f6b5740':'#ffffff0a')
   v.text(text,X+14,Y+20,23,bonus?jade:ivory,'left',ui,500,0,half-(change?150:24))
   if(change)v.text('→  '+will[i].match(/[+-]?[\d.]+[^\d]*$/)?.[0],X+half-12,Y+20,23,gold,'right',number,600)
  })
  if(!reroll)for(let i=0;i<MAX_UP;i++){
   // Nine steps; the last three can fail and are redder.
   const n=(w-8*8)/MAX_UP,X=x+i*(n+8),on=i<seen,hard=i>=SAFE_UP
   trim(g,X,y+348,n,13,on?null:hard?'#7a4332':'#5a4a36',on?hard?'#ff9a55':'#f0c778':'#0b0d11',2,1)
  }
 }
 v.button('selectGear','从背包选择',mid-197,y+552,394,67,()=>openArmory(v,1,t?.uid,q.mode))
 title(v,'已装备',b,y+39,553,'评分  '+scoreOf(slots(p),p.inlay))
 slots(p).forEach((item,i)=>{
  tile(v,item,'worn'+i,b+80*i,y+87,73,!!item&&item===t,item?()=>q.uid=item.uid:null,'+'+(item?stepOf(v,item):0))
  if(!reroll&&item)over(v,item,b+80*i,y+87,73)
 })
 if(aura(p)||now>=SAFE_UP)v.text(auraLine(p),b,y+183,20,aura(p)?AURA[aura(p)].c:dim,'left',ui,400,0,553)
 if(!t){v.center('请选择锻造装备',b+276,y+365,25,pale);return}
 const u=now<MAX_UP?upCost(now+1):null,max=!reroll&&!u,gg=rerollGold(t),boost=k=>Math.round((gain(k)-1)*100)+'%'
 v.text(reroll?'重置额外词条':slotNames[t.slot]+'   +'+now+(u?'  →  +'+(now+1):''),b,y+223,29,gold,'left',serif,600,1,350)
 v.text(reroll?'保留固定词条':u?'成功率  '+u[2]+'%':'已满级',b+552,y+223,25,u&&u[2]<100&&!reroll?'#ffae62':jade,'right',ui,400,0,either(230,190))
 if(!reroll)v.text('全部词条  +'+boost(now)+(u?'  →  +'+boost(now+1):''),b,y+271,22,pale,'left',ui,400,0,553)
 const costs=reroll?[['stone',1],['gold',gg]]:u?[['bless',u[0]],['soul',u[1]]].filter(q=>q[1]):[]
 if(reroll)costs.forEach(([k,need],i)=>due(v,p,k,need,b,y+336+i*62,552))
 else{
  stone(v,'bless',b,y+308,270,94,'+1 到 +6');stone(v,'soul',b+282,y+308,270,94,'+7 到 +9')
  v.text('点宝石，再点装备',b,y+436,22,pale,'left',ui,400,0,552)
 }
 v.para(reroll?t.lock?'请先解锁装备':'洗炼结果无法撤销':!u?'已达最高强化':u[1]?'失败回到 +'+SAFE_UP+'，装备不会损坏':'',b,y+(costs.length>2?510:486),552,21,u?.[2]&&!reroll?'#ffae62':antique,28,ui,2)
 v.button(reroll?'reroll':'upgrade',reroll?'洗炼':max?'已满级':'强化',b,y+542,552,79,()=>{
  if(reroll)v.ask('确认洗炼','消耗 1 颗洗炼石与 '+gg+' 金币，重新生成「'+gearName(t)+'」的额外词条。',()=>{v.back();v.gear({op:'reroll',uid:t.uid})},'洗炼')
  else strike(v,t)
 },true,false,costs.length>0&&canPay(p,costs)&&!(reroll&&t.lock))
}

/** Panel width beyond the 1280 the layout was drawn for: phones are wider. */
export const room=v=>clamp(v.W-2*Math.max(v.safeL,v.safeR)-24,1280,1560)-1280

export function drawArmory(v){
 const q=v.armory,who=v.panel==='sheet'?v.peek:null,p=who||v.profile
 if(!who&&q.tab<=1&&!q.extra)return later(v,'satchel','行装',1280,760,()=>import('./satchel.js'))?.satchel(v)
 const more=room(v),{x,y}=v.shell(who?'查看装备':'','',1280+more,760)
 if(!who)tabs(v,'armory',headings,q.tab,x+20,y+4,674,i=>{
  if(q.tab===i)return
  const uid=q.tab===2||i===2?undefined:q.uid
  openArmory(v,i,uid,q.mode)
 })
 if(!who)v.button('pickup','自动拾取',x+905,y+10,207,58,()=>v.open('pickup'))
 if(!who)v.button('outfit','外观',x+731,y+10,156,58,()=>v.open('outfit'))
 // Side by side comparison needs a wider right half than the other pages.
 const wide=q.tab!==0&&q.tab!==3&&more>=150,left=606+(wide?more-100:more)
 v.divider(x+left+65,y+111,595)
 if(q.tab===0)equipped(v,p,x+32,y+90,left)
 else if(q.tab===3)forge(v,p,x+32,y+90,left)
 else storage(v,p,x+32,y+90,left,wide)
 if(!who&&(q.tab===1||q.tab===3&&q.mode===0)){inHand(v,x+40,y+741,1200+more,17);play(v)}
}
