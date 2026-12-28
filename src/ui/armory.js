import {lens} from './gear-view.js'
import {lookSlots} from '../livery.js'
import {either} from '../tongue.js'
import {heroes,clamp} from '../core.js'
import {fitsText,typeOf,powerText,worth,sumGear,mainStat,armorOf,wearError,STAT_HELP,SETS,materials,affixLines,gearScore,scoreOf,REROLL_STONES,rerollGold} from '../gear.js'
import {MAX_LEVEL,aura,AURA,auraLine,level,required,stats,slots,worn,gearName,ranks,rarity,slotNames,protectedBy,better,MAX_UP,UP_STEP,upCost,salvageDust,sellGold} from '../loot.js'
import {line,lozenge,glowAt} from '../ink.js'
import {ASCEND_LV,ascend,ascendTo,ascendCost} from '../gear.js'
import {gemsOn} from './jewelcase.js'
import {serif,ui,number,gold,ivory,antique,jade,danger,pale,dim,mark,coin,trim,vert,horiz,score} from './base.js'

const keys=['一','二','三','四']
const headings=['角色','背包','仓库','锻造']
export function openArmory(v,tab,uid,mode=0){
 const p=v.profile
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
  v.center(name,X+step/2,y+h/2,sel?29:25,sel?gold:pale,2,serif,600,step-10)
 })
}
export function title(v,text,x,y,w,sub=''){
 v.text(text,x,y,26,gold,'left',serif,600,1.4,w*.56)
 v.text(sub,x+w,y,22,antique,'right',ui,500,0,w*.54)
 score(v.g,x,y+26,w)
}
export function tile(v,t,id,x,y,n,sel,cb,label='',badge=''){
 const g=v.g
 if(t)v.artIcon(t,x,y,n,rarity[t.rank],sel)
 else trim(g,x,y,n,n,'#554938','#0b0e13c2',5)
 if(sel)trim(g,x-2,y-2,n+4,n+4,gold,null,5,3)
 if(cb)v.action(id,t?gearName(t):label,x-3,y-3,n+6,n+6,cb)
 if(label){
  v.rect(x+4,y+n-37,n-8,33,vert(g,y+n-37,33,'#09090a00','#07070af7'))
  v.text(label,x+n/2,y+n-18,21,ivory,'center',ui,600,0,n-7,true)
 }
 if(badge)mark(g,badge,x+20,y+20,24,badge==='lock'?gold:jade,3)
}
function equipped(v,p,x,y,w){
 const q=v.armory,g=v.g,h=heroes[p.hero-1],st=stats(p),who=v.peek
 const t=p.bag.find(i=>i.uid===q.uid&&p.equip.includes(i.uid))
 trim(g,x,y+12,w,593,'#766041','#0d1117',7)
 v.image('hero'+p.hero,x+3,y+15,w-6,587,'cover',.5,.2)
 v.rect(x+3,y+15,w-6,587,horiz(g,x,w,'#090b11cc','#090b1100','#090b11aa'))
 v.rect(x+3,y+350,w-6,252,vert(g,y+350,252,'#0a0c1200','#080c13fa'))
 for(const [i,item] of slots(p).entries()){
  const X=x+(i<4?18:w-114),Y=y+30+(i%4)*114
  tile(v,item,'worn'+i,X,Y,95,!!item&&t===item,()=>{
   if(item){q.uid=t===item?null:item.uid;q.stat=null}
   else if(!who)openArmory(v,1,p.bag.find(s=>s.page===0&&s.slot===i)?.uid)
  },slotNames[i])
  if(p.up[i])v.text('+'+p.up[i],X+87,Y+18,21,gold,'right',number,700,0,76,true)
 }
 v.text(p.name||h.name,x+30,y+500,36,ivory,'left',serif,600,2,315,true)
 v.text('Lv. '+st.lv,x+w-29,y+500,29,gold,'right',number,600)
 v.text([h.job,h.role,armorOf(p.hero)].join('  ·  '),x+31,y+553,23,antique,'left',ui,500,0,w-60)
 const lo=required(st.lv),fraction=st.lv>=MAX_LEVEL?1:clamp((p.xp-lo)/(required(st.lv+1)-lo),0,1)
 v.rect(x+29,y+580,w-58,5,'#504637');v.rect(x+29,y+580,(w-58)*fraction,5,gold)
 const b=x+w+57
 if(t){
  itemInfo(v,p,t,b,y,false,!!who)
  v.button('showStats','返回属性',b,y+548,260,71,()=>q.uid=null)
  if(!who)v.button('forge','前往锻造',b+278,y+548,275,71,()=>openArmory(v,3,t.uid),true)
  return
 }
 title(v,'角色属性',b,y+39,553,'装备评分   '+scoreOf(slots(p),p.up,p.inlay))
 const rows=v.attributeRows(st)
 tabs(v,'statTab',['基础','进阶'],q.extra?1:0,b,y+76,553,i=>{q.extra=!!i;q.stat=null},62)
 rows.slice(q.extra?10:0,q.extra?20:10).forEach(([label,value,key,source,,main],i)=>{
  const X=b+i%2*283,Y=y+180+Math.floor(i/2)*63
  const sel=q.stat?.key===key
  v.action('stat'+key,label,X,Y-30,267,60,()=>q.stat={key,source,label})
  trim(g,X,Y-27,267,54,sel?'#a08452':null,sel?'#765a353f':'#070a0d66',3)
  v.text(label,X+11,Y,22,main?jade:antique)
  v.text(value,X+255,Y,23,main?jade:ivory,'right',number,600,0,147)
 })
 if(q.stat){
  v.text(q.stat.source,b,y+492,21,gold,'left',ui,500,0,552)
  v.para(STAT_HELP[q.stat.key]||'',b,y+536,552,22,pale,32,ui,3)
 }else{
  v.text(st.lv>=MAX_LEVEL?'已满级':'经验  '+(p.xp-lo)+' / '+(required(st.lv+1)-lo),b,y+493,22,dim)
  if(who&&!p.bot&&!p.away&&v.app.online)v.button('askTrade','请求交易',b,y+542,553,75,()=>v.app.send({op:'trade',act:'ask',id:p.id}),true)
  else if(!who){
   v.button('detailsBag','更换装备',b,y+542,265,75,()=>openArmory(v,1))
   v.button('detailsSkills','招式配置',b+279,y+542,274,75,()=>v.open('skills'),true)
  }
 }
}

function itemInfo(v,p,t,x,y,bank=false,inspect=false){
 const s=t.slot,wear=!bank&&p.equip.includes(t.uid),up=bank?0:p.up[s],color=rarity[t.rank]
 const points=gearScore(t,up),cur=worn(p,s)
 v.artIcon(t,x,y+20,102,color)
 if(!inspect)lens(v,'inspectGear',t,x,y+20,102,bank?'bank':'bag')
 v.text(gearName(t),x+125,y+48,32,color,'left',serif,600,1,270)
 v.text('评分 '+points,x+552,y+48,23,gold,'right',number,600)
 v.text([ranks[t.rank],typeOf(t),t.lv+' 级',wear?'已装备':bank?'仓库':t.page===2?'待领取':'换装预览'].join('  ·  '),x+126,y+99,22,antique,'left',ui,500,0,426)
 const delta=cur&&!wear&&!bank?points-gearScore(cur,up):null
 title(v,slotNames[s]+(up?'  +'+up:''),x,y+166,552,delta!==null?'评分变化   '+(delta>0?'+':'')+delta:t.lock?'已上锁':'')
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
  v.text('当前装备   '+gearName(cur)+'    评分 '+gearScore(cur,up),x,y+398,22,pale)
  difference(v,p,t,x,y+436,138,7,4)
 }
}

/** The best piece in the bag for every slot it would improve. */
export function upgrades(p){
 const best={}
 for(const t of p.bag)if(t.page===0&&better(p,t)&&(!best[t.slot]||worth(p.hero,t)>worth(p.hero,best[t.slot])))best[t.slot]=t
 return Object.values(best)
}
/** What putting t on does to the character's own numbers. */
const shown=[['power','',1],['hp','生命',1],['arm','护甲',1],['res','魔抗',1],['crit','致命',100],['cdmg','致命伤害',100],['haste','急速',100],['dodge','闪避',100],['pace','移速',100],['heal','治疗加成',100],['ten','韧性',100],['leech','吸血',100],['regen','生命回复',1],['boss','首领克制',100],['brk','破韧',100],['roll','翻滚恢复',100]]
export function changes(p,t){
 const list=slots(p),up=p.up,next=list.slice();next[t.slot]=t
 const a=sumGear(p.hero,level(p),list,up,p.inlay),b=sumGear(p.hero,level(p),next,up,p.inlay),out=[]
 for(const [k,name,scale] of shown){
  const d=Math.round((b[k]-a[k])*scale*10)/10
  if(d)out.push([name||(mainStat(p.hero)==='str'?'攻击力':'法术强度'),scale===100?d+'%':String(Math.round(d)||d),d>0])
 }
 b.skill.forEach((n,i)=>{const d=n-a.skill[i];if(d)out.push([(i===3?'终极':keys[i])+'技能',d+' 级',d>0])})
 return out
}
/** The picked piece beside the one it replaces, and the difference below. */
function compare(v,p,t,x,y,bank){
 const cur=worn(p,t.slot),wear=!bank&&p.equip.includes(t.uid),up=p.up[t.slot]||0,W=316
 const cards=wear||!cur?[[t,wear?'已装备':bank?'仓库':t.page===2?'待领取':'新装备']]:[[t,bank?'仓库':t.page===2?'待领取':'选中'],[cur,'当前装备']]
 for(const [i,[item,tag]] of cards.entries()){
  const X=x+i*(W+20),color=rarity[item.rank],wide=cards.length===1?652:W
  trim(v.g,X,y+8,wide,352,i?'#554938':color,i?'#0a0d1299':'#12151ccc',6,i?1:1.6)
  v.artIcon(item,X+14,y+22,82,color)
  if(!i)lens(v,'inspectGear',item,X+14,y+22,82,bank?'bank':'bag')
  v.text(gearName(item),X+110,y+42,27,color,'left',serif,600,.6,wide-124)
  v.text(ranks[item.rank]+' · '+item.lv+' 级',X+110,y+73,21,antique,'left',ui,500,0,wide-124)
  v.text(tag,X+110,y+100,20,i?dim:jade,'left',ui,500,0,110)
  v.text('评分 '+gearScore(item,up),X+wide-14,y+100,21,gold,'right',number,600)
  score(v.g,X+12,y+122,wide-24)
  const {fixed,extra}=affixLines(item,up,keys,p.hero),lines=[...fixed,...extra],two=cards.length===1
  const gap=two?44:Math.min(34,212/lines.length)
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

function bulkActions(v,p,list,x,y,bank,hub,pending,per){
 const q=v.armory,chosen=list.filter(t=>q.picks.has(t.uid)),n=chosen.length
 const safe=t=>bank?!t.lock:!protectedBy(p,t),junk=chosen.filter(safe)
 const send=action=>{v.gear(action);q.picks.clear()}
 const dust=junk.reduce((a,t)=>a+salvageDust(t),0),pay=junk.reduce((a,t)=>a+sellGold(t),0)
 title(v,'批量管理',x,y+48,553,'已选  '+n+' 件')
 v.text('按品质选择',x,y+126,23,pale)
 ranks.forEach((label,i)=>{
  const items=list.filter(t=>t.rank===i&&safe(t)),on=items.length&&items.every(t=>q.picks.has(t.uid))
  v.button('quality'+i,label,x+i*112,y+163,104,66,()=>items.forEach(t=>on?q.picks.delete(t.uid):q.picks.add(t.uid)),false,!!on,!!items.length)
  v.rect(x+i*112+6,y+226,92,3,rarity[i])
 })
 const uids=chosen.map(t=>t.uid)
 v.button('pickAll','全选本页',x,y+265,266,65,()=>list.slice(q.page*per,q.page*per+per).forEach(t=>q.picks.add(t.uid)))
 v.button('pickNone','清空',x+281,y+265,271,65,()=>q.picks.clear(),false,false,n>0)
 for(const [i,label] of ['上锁','解锁'].entries())v.button('bulkLock'+i,label,x+281*i,y+344,267,64,()=>send({op:bank?'bankLock':'lockMany',uids,lock:!i}),false,false,n>0&&(!bank||hub))
 v.text('拆解得 '+coin(dust)+' 星尘    或    卖得 '+coin(pay)+' 金'+(n>junk.length?'    '+(n-junk.length)+' 件用着或上锁':''),x,y+457,23,jade,'left',ui,500,0,552)
 v.button('bulkMove',bank||pending?'取入背包':'存入仓库',x,y+514,174,77,()=>{
  if(pending){for(const uid of uids)v.gear({op:'store',uid});q.picks.clear()}
  else send({op:bank?'withdrawMany':'depositMany',uids})
 },false,false,n>0&&(pending||hub))
 v.button('bulkBreak','拆解 '+junk.length+' 件',x+189,y+514,174,77,()=>{
  const ids=junk.map(t=>t.uid)
  v.ask('确认拆解','将永久拆解 '+ids.length+' 件装备，获得 '+dust+' 星尘。',()=>{v.back();send({op:bank?'bankDismantle':'dismantleMany',uids:ids})},'确认拆解')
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
  if(q.bulk&&selected){v.rect(X+4,Y+4,size-8,size-8,'#082523a6');mark(v.g,'check',X+size/2,Y+size/2,52,jade,4)}
 }
 v.button('multi',q.bulk?'完成':'批量管理',x,y+556,158,66,()=>{q.bulk=!q.bulk;q.picks.clear()},q.bulk)
 if(bank)v.button('sortPack','整理',x+172,y+556,125,66,()=>v.gear({op:'bankSort'}),false,false,hub)
 else if(!pending){
  const best=upgrades(p)
  v.button('wearBest',best.length?'一键换装':'已是最佳',x+172,y+556,145,66,()=>{for(const u of best)v.gear({op:'equip',uid:u.uid});q.uid=null},false,false,best.length>0)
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
  v.center('金币  '+coin(p.gold)+'       星尘  '+coin(p.dust),mid,y+506,24,ivory,0,ui,400,width-20)
  v.center('强化石  '+p.forgeStone+'       洗炼石  '+p.stone,mid,y+557,24,antique,0,ui,400,width-20)
 }
 else{
  v.center(bank?'共享仓库':'待取装备',b+276,y+142,32,gold,2)
  score(v.g,b+100,y+187,350)
  v.center(list.length?'选择装备查看详情':bank?'仓库暂无物品':'暂无待取物品',b+276,y+248,24,dim,0,ui)
  if(!bank){
   v.center('金币  '+coin(p.gold)+'       星尘  '+coin(p.dust),b+276,y+360,24,ivory,0,ui)
   v.center('强化石  '+p.forgeStone+'       洗炼石  '+p.stone,b+276,y+418,24,antique,0,ui)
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
 v.button('store','存入仓库',b+R*.22,y+578,R*.28,62,()=>send('deposit'),false,false,hub&&!locked&&!pending)
 v.button('dismantle','拆解',b+R*.52,y+578,R*.2,62,()=>v.ask('确认拆解',gearName(t)+' 将被永久拆解，获得 '+salvageDust(t)+' 星尘。',()=>{v.back();send('dismantle')},'确认拆解'),false,false,!locked)
 v.button('sell',hub?'卖 '+coin(sellGold(t))+' 金':'回港可卖',b+R*.74,y+578,R*.26,62,()=>v.ask('卖给红绫',gearName(t)+' 卖 '+coin(sellGold(t))+' 金，卖掉后不能买回。',()=>{v.back();v.gear({op:'sell',uids:[t.uid]})},'卖出'),false,false,hub&&!locked)
}

const risen=(t,to)=>{const c=structuredClone(t);ascend(c,to);return c}
function forge(v,p,x,y,w){
 const q=v.armory,g=v.g,reroll=q.mode===1,rise=q.mode===2,b=x+w+57,mid=x+w/2
 const t=p.bag.find(t=>t.uid===q.uid&&t.page===0)
 const kinds=[['强化',0],['洗炼',1],...level(p)>=ASCEND_LV?[['升阶',2]]:[],...gemsOn(v)?[['宝石',3]]:[]]
 tabs(v,'forgeTab',kinds.map(k=>k[0]),kinds.findIndex(k=>k[1]===q.mode),x,y+3,w,i=>{const m=kinds[i][1];if(m===3)return v.open('gems');q.mode=m;v.panelAt=v.time},70)
 const to=t&&rise?ascendTo(t,level(p)):0
 if(t){
  const wear=p.equip.includes(t.uid)
  const up=p.up[t.slot],c=rarity[t.rank]
  glowAt(g,c,mid,y+202,264,.17,170)
  v.artIcon(t,mid-60,y+96,120,c,true)
  v.center(gearName(t)+(up?'  +'+up:''),mid,y+252,31,c,2)
  v.center([ranks[t.rank],typeOf(t),t.lv+' 级',wear?'已装备':'背包'].join('  ·  '),mid,y+298,23,pale,0,ui)
  const now=affixLines(t,up,keys,p.hero),grows=!reroll&&!rise&&up<MAX_UP,then=grows?affixLines(t,up+1,keys,p.hero):rise&&to>t.lv?affixLines(risen(t,to),up,keys,p.hero):now
  const was=[...now.fixed,...now.extra],will=[...then.fixed,...then.extra],half=(w-24)/2
  was.forEach((text,i)=>{
   const X=x+i%2*(half+24),Y=y+374+(i>>1)*44,bonus=i>=now.fixed.length,change=will[i]!==text
   v.rect(X,Y,half,38,reroll&&bonus?'#3f6b5740':'#ffffff0a')
   v.text(text,X+14,Y+20,23,bonus?jade:ivory,'left',ui,500,0,half-(change?150:24))
   if(change)v.text('→  '+will[i].match(/[+-]?[\d.]+[^\d]*$/)?.[0],X+half-12,Y+20,23,gold,'right',number,600)
  })
  if(!reroll&&!rise)for(let i=0;i<MAX_UP;i++){
   // Fifteen steps; the ones that can fail are redder.
   const n=(w-14*6)/MAX_UP,X=x+i*(n+6),on=i<up,hard=upCost(i+1)[3]<100
   trim(g,X,y+350,n,11,on?null:hard?'#7a4332':'#5a4a36',on?hard?'#ff9a55':'#f0c778':'#0b0d11',2,1)
  }
 }
 v.button('selectGear','从背包选择',mid-197,y+552,394,67,()=>openArmory(v,1,t?.uid,q.mode))
 title(v,'已装备',b,y+39,553,'评分  '+scoreOf(slots(p),p.up,p.inlay))
 slots(p).forEach((item,i)=>tile(v,item,'worn'+i,b+80*i,y+87,73,!!item&&item===t,item?()=>q.uid=item.uid:null,'+'+p.up[i]))
 v.text(auraLine(p),b,y+181,20,aura(p)?AURA[aura(p)].c:dim,'left',ui,400,0,553)
 if(!t){v.center('请选择锻造装备',b+276,y+365,25,pale);return}
 const slot=t.slot,now=p.up[slot],u=now<MAX_UP?upCost(now+1):null
 const bill=rise&&to>t.lv?ascendCost(t,to):[0,0,0]
 const n=REROLL_STONES[t.rank],gg=rerollGold(t),hasResources=reroll?p.stone>=n&&p.gold>=gg:rise?to>t.lv&&bill[0]<=p.gold&&bill[1]<=p.dust&&bill[2]<=p.forgeStone:!!u&&p.gold>=u[0]&&p.dust>=u[1]&&p.forgeStone>=u[2]
 const max=!reroll&&!rise&&!u
 v.text(reroll?'重置额外词条':rise?to>t.lv?t.lv+' 级  →  '+to+' 级':t.lv+' 级':slotNames[slot]+'   +'+now+(u?'  →  +'+(now+1):''),b,y+223,29,gold,'left',serif,600,1,350)
 v.text(reroll?'保留固定词条':rise?to>t.lv?'一定成功':'':u?'成功率  '+u[3]+'%':'已满级',b+552,y+223,25,jade,'right',ui,400,0,either(230,190))
 const boost=k=>Math.round(k*UP_STEP*100)+'%'
 v.text(reroll?'洗炼后立即替换原有的额外词条。':rise?'词条的种类和好坏不变，数值提高到新等级。':'部位加成  +'+boost(now)+(u?'  →  +'+boost(now+1):'')+'     换装保留',b,y+271,22,pale,'left',ui,400,0,553)
 const costs=reroll?[['金币',gg,p.gold],['洗炼石',n,p.stone]]:rise?[['金币',bill[0],p.gold],['星尘',bill[1],p.dust],['强化石',bill[2],p.forgeStone]]:!u?[]:[['金币',u[0],p.gold],['星尘',u[1],p.dust],['强化石',u[2],p.forgeStone]]
 costs.filter(q=>q[1]).forEach(([name,need,have],i)=>{
  const Y=y+336+i*62,icon={金币:'coin',星尘:'star'}[name]
  v.rect(b,Y-27,552,54,have>=need?'#090b10aa':'#3a141080')
  if(icon)mark(g,icon,b+30,Y,29,name==='金币'?gold:jade,1.6);else v.artIcon(materials[name==='洗炼石'?'stone':'forgeStone'].icon,b+11,Y-20,40)
  v.text(name,b+62,Y,24,antique)
  v.text(coin(have)+'  /  '+coin(need),b+536,Y,23,have>=need?ivory:danger,'right',number,600)
 })
 const label=reroll?'洗炼':rise?'升阶':max?'已满级':'强化'
 const hint=rise?to>t.lv?'':t.rank<3?'史诗、传说和套装才能升阶。':'已经是现在能升到的最高等级。':reroll?(t.lock?'请先解锁装备':'洗炼结果无法撤销'):u?.[2]?'失败消耗金币与材料，强化等级不变。':''
 v.text(hint,b,y+518,21,antique)
 v.button(reroll?'reroll':rise?'ascend':'upgrade',label,b,y+542,552,79,()=>{
  if(reroll){
   v.ask('确认洗炼','消耗 '+n+' 颗洗炼石与 '+gg+' 金币，重新生成「'+gearName(t)+'」的额外词条。',()=>{v.back();v.gear({op:'reroll',uid:t.uid})},'洗炼')
  }else if(rise)v.gear({op:'ascend',uid:t.uid,to})
  else v.gear({op:'upgrade',i:slot,target:now+1})
 },true,false,hasResources&&!(reroll&&t.lock))
}

/** Panel width beyond the 1280 the layout was drawn for: phones are wider. */
export const room=v=>clamp(v.W-2*Math.max(v.safeL,v.safeR)-24,1280,1560)-1280

export function drawArmory(v){
 const q=v.armory,who=v.panel==='sheet'?v.peek:null,p=who||v.profile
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
}
