import {heroes,clamp} from '../core.js'
import {armorOf,wearError,STAT_HELP,SETS,affixLines,gearScore,scoreOf,REROLL_STONES,rerollGold} from '../gear.js'
import {level,required,stats,slots,worn,gearName,gearIcon,ranks,rarity,slotNames,protectedBy,better,MAX_UP,UP_STEP,upCost,salvageDust} from '../loot.js'
import {line,lozenge,glowAt} from '../ink.js'
import {serif,ui,number,gold,ivory,antique,jade,danger,pale,dim,mark,coin,trim,vert,horiz,score} from './base.js'

const keys=['一','二','三','四']
const headings=['角色','背包','仓库','锻造']
export function openArmory(v,tab,uid,mode=0){
 const p=v.profile
 const index=tab===1?p.bag.filter(t=>t.page===0).findIndex(t=>t.uid===uid):-1
 v.armory={tab,uid,mode,picks:new Set(),page:Math.max(0,Math.floor(index/24)),bulk:false,extra:false}
 v.media.load('hero'+(v.peek||p).hero)
 if(tab===3&&!p.bag.some(t=>t.uid===uid&&t.page===0))v.armory.uid=p.equip.find(Boolean)||p.bag.find(t=>t.page===0)?.uid
 v.panelAt=v.time
 v.refresh()
}

function tabs(v,id,labels,active,x,y,width,on,h=68){
 const g=v.g,step=width/labels.length
 labels.forEach((name,i)=>{
  const X=x+step*i,sel=i===active
  v.action(id+i,name,X,y,step,h,()=>on(i))
  if(sel){
   v.rect(X,y,step,h,vert(g,y,h,'#b38b4900','#c5934836'))
   line(g,[X,y+h,X+step,y+h],horiz(g,X,step,'#aa82442f','#fbd795','#aa82442f'),2)
   lozenge(g,X+step/2,y+h,5,gold)
  }
  v.center(name,X+step/2,y+h/2,sel?29:25,sel?gold:pale,2,serif,600,step-10)
 })
}
function title(v,text,x,y,w,sub=''){
 v.text(text,x,y,26,gold,'left',serif,600,1.4,w*.56)
 v.text(sub,x+w,y,22,antique,'right',ui,500,0,w*.54)
 score(v.g,x,y+26,w)
}
function tile(v,t,id,x,y,n,sel,cb,label='',badge=''){
 const g=v.g
 if(t)v.artIcon(gearIcon(t),x,y,n,rarity[t.rank],sel)
 else trim(g,x,y,n,n,'#554938','#0b0e13c2',5)
 if(sel)trim(g,x-2,y-2,n+4,n+4,gold,null,5,3)
 if(cb)v.action(id,t?gearName(t):label,x-3,y-3,n+6,n+6,cb)
 if(label){
  v.rect(x+4,y+n-37,n-8,33,vert(g,y+n-37,33,'#09090a00','#07070af7'))
  v.text(label,x+n/2,y+n-18,21,ivory,'center',ui,600,0,n-7,true)
 }
 if(badge)mark(g,badge,x+20,y+20,24,badge==='lock'?gold:jade,3)
}
function equipped(v,p,x,y){
 const q=v.armory,g=v.g,h=heroes[p.hero-1],st=stats(p),who=v.peek
 const t=p.bag.find(i=>i.uid===q.uid&&p.equip.includes(i.uid))
 const w=606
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
 const lo=required(st.lv),fraction=st.lv>=20?1:clamp((p.xp-lo)/(required(st.lv+1)-lo),0,1)
 v.rect(x+29,y+580,w-58,5,'#504637');v.rect(x+29,y+580,(w-58)*fraction,5,gold)
 const b=x+663
 if(t){
  itemInfo(v,p,t,b,y,false,!!who)
  v.button('showStats','返回属性',b,y+548,260,71,()=>q.uid=null)
  if(!who)v.button('forge','前往锻造',b+278,y+548,275,71,()=>openArmory(v,3,t.uid),true)
  return
 }
 title(v,'角色属性',b,y+39,553,'装备评分   '+scoreOf(slots(p),p.up))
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
  v.text(st.lv>=20?'已满级':'经验  '+(p.xp-lo)+' / '+(required(st.lv+1)-lo),b,y+493,22,dim)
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
 v.artIcon(gearIcon(t),x,y+20,102,color)
 v.text(gearName(t),x+125,y+48,32,color,'left',serif,600,1,270)
 v.text('评分 '+points,x+552,y+48,23,gold,'right',number,600)
 v.text([ranks[t.rank],t.armor||slotNames[s],t.lv+' 级',wear?'已装备':bank?'仓库':t.page===2?'待领取':'换装预览'].join('  ·  '),x+126,y+99,22,antique,'left',ui,500,0,426)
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
 }else if(!inspect&&!bank&&!wear&&cur)v.text('当前装备   '+gearName(cur)+'    评分 '+gearScore(cur,up),x,y+418,22,pale)
}

function pager(v,q,x,y,list,per){
 const pages=Math.max(1,Math.ceil(list.length/per))
 q.page=clamp(q.page,0,pages-1)
 v.button('prev','‹',x,y,85,66,()=>q.page--,false,false,q.page>0)
 v.center((q.page+1)+' / '+pages,x+145,y+34,24,ivory,0,number)
 v.button('next','›',x+204,y,85,66,()=>q.page++,false,false,q.page+1<pages)
 return list.slice(per*q.page,per*(q.page+1))
}

function bulkActions(v,p,list,x,y,bank,hub,pending){
 const q=v.armory,chosen=list.filter(t=>q.picks.has(t.uid)),n=chosen.length
 const safe=t=>bank?!t.lock:!protectedBy(p,t),junk=chosen.filter(safe)
 const send=action=>{v.gear(action);q.picks.clear()}
 const dust=junk.reduce((a,t)=>a+salvageDust(t),0)
 title(v,'批量管理',x,y+48,553,'已选  '+n+' 件')
 v.text('按品质选择可拆解装备',x,y+126,23,pale)
 ranks.forEach((label,i)=>{
  const items=list.filter(t=>t.rank===i&&safe(t)),on=items.length&&items.every(t=>q.picks.has(t.uid))
  v.button('quality'+i,label,x+i*112,y+163,104,66,()=>items.forEach(t=>on?q.picks.delete(t.uid):q.picks.add(t.uid)),false,!!on,!!items.length)
  v.rect(x+i*112+6,y+226,92,3,rarity[i])
 })
 const uids=chosen.map(t=>t.uid)
 v.button('pickAll','全选本页',x,y+265,266,65,()=>list.slice(q.page*24,q.page*24+24).forEach(t=>q.picks.add(t.uid)))
 v.button('pickNone','清空',x+281,y+265,271,65,()=>q.picks.clear(),false,false,n>0)
 for(const [i,label] of ['上锁','解锁'].entries())v.button('bulkLock'+i,label,x+281*i,y+344,267,64,()=>send({op:bank?'bankLock':'lockMany',uids,lock:!i}),false,false,n>0&&(!bank||hub))
 v.text('可拆解  '+junk.length+' 件    星尘  +'+dust,x,y+457,23,jade)
 v.button('bulkMove',bank||pending?'取入背包':'存入仓库',x,y+514,260,77,()=>{
  if(pending){for(const uid of uids)v.gear({op:'store',uid});q.picks.clear()}
  else send({op:bank?'withdrawMany':'depositMany',uids})
 },false,false,n>0&&(pending||hub))
 v.button('bulkBreak','拆解 '+junk.length+' 件',x+278,y+514,274,77,()=>{
  const ids=junk.map(t=>t.uid)
  v.ask('确认拆解','将永久拆解 '+ids.length+' 件装备，获得 '+dust+' 星尘。',()=>{v.back();send({op:bank?'bankDismantle':'dismantleMany',uids:ids})},'确认拆解')
 },true,false,junk.length>0&&(!bank||hub))
}

function storage(v,p,x,y){
 const q=v.armory,hub=v.frame.zone===8,bank=q.tab===2,pending=!bank&&q.extra
 const list=bank?v.bank?.items||[]:p.bag.filter(t=>t.page===(pending?2:0))
 const b=x+663,change=extra=>{q.extra=extra;q.uid=null;q.page=0;q.picks.clear();q.bulk=false}
 const t=list.find(i=>i.uid===q.uid)
 if(bank){
  v.text('共享仓库   '+list.length+' / 90',x,y+47,27,gold,'left',serif,600)
  v.text(hub?'云冠港':'回到云冠港后可存取',x+606,y+47,21,hub?jade:antique,'right')
 }else{
  const waiting=p.bag.filter(t=>t.page===2).length
  tabs(v,'pack',['背包  '+(p.bag.length-waiting)+'/36','待取  '+waiting],pending?1:0,x,y+4,412,i=>change(!!i),70)
  v.button('sortPack','整理',x+458,y+8,148,62,()=>v.gear({op:'sort'}),false,false,!pending)
 }
 const items=pager(v,q,x+315,y+548,list,24)
 for(let i=0;i<24;i++){
  const item=items[i],X=x+(i%6)*102,Y=y+98+Math.floor(i/6)*109
  const selected=item&&(q.bulk?q.picks.has(item.uid):item===t)
  tile(v,item,'item'+item?.uid,X,Y,94,selected,item?()=>{
   if(!q.bulk)q.uid=q.uid===item.uid?null:item.uid
   else if(selected)q.picks.delete(item.uid)
   else q.picks.add(item.uid)
  }:null,item?'Lv. '+item.lv:'',item?(item.lock?'lock':!bank&&p.equip.includes(item.uid)?'check':!bank&&better(p,item)?'plus':''):'')
  if(q.bulk&&selected){v.rect(X+4,Y+4,86,86,'#082523a6');mark(v.g,'check',X+47,Y+47,52,jade,4)}
 }
 v.button('multi',q.bulk?'完成':'批量管理',x,y+548,bank?158:277,66,()=>{q.bulk=!q.bulk;q.picks.clear()},q.bulk)
 if(bank)v.button('sortPack','整理',x+172,y+548,125,66,()=>v.gear({op:'bankSort'}),false,false,hub)
 if(q.bulk)return bulkActions(v,p,list,b,y,bank,hub,pending)
 if(t)itemInfo(v,p,t,b,y,bank)
 else{
  v.center(bank?'共享仓库':pending?'待取装备':'背包装备',b+276,y+142,32,gold,2)
  score(v.g,b+100,y+187,350)
  v.center(list.length?'选择装备查看详情':bank?'仓库暂无物品':pending?'暂无待取物品':'背包为空',b+276,y+248,24,dim,0,ui)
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
 const wear=p.equip.includes(t.uid),reason=wear?'':wearError(p.hero,level(p),t),locked=protectedBy(p,t)
 const send=op=>v.gear({op,uid:t.uid})
 v.button('equip',pending?'领取':wear?'卸下':reason||'装备',b,y+498,266,62,()=>send(pending?'store':'equip'),true,false,pending||!reason)
 v.button('forge','前往锻造',b+281,y+498,271,62,()=>openArmory(v,3,t.uid,q.mode),false,false,!pending)
 v.button('lock',t.lock?'解锁':'上锁',b,y+572,142,60,()=>send('lock'))
 v.button('store','存入仓库',b+154,y+572,186,60,()=>send('deposit'),false,false,hub&&!locked&&!pending)
 v.button('dismantle','拆解',b+353,y+572,199,60,()=>v.ask('确认拆解',gearName(t)+' 将被永久拆解，获得 '+salvageDust(t)+' 星尘。',()=>{v.back();send('dismantle')},'确认拆解'),false,false,!locked)
}

function forge(v,p,x,y){
 const q=v.armory,g=v.g,reroll=q.mode===1,b=x+663
 const t=p.bag.find(t=>t.uid===q.uid&&t.page===0)
 tabs(v,'forgeTab',['强化','洗炼'],q.mode,x,y+3,606,i=>{q.mode=i;v.panelAt=v.time},70)
 if(t){
  const wear=p.equip.includes(t.uid)
  const up=p.up[t.slot],c=rarity[t.rank]
  glowAt(g,c,x+302,y+202,264,.17,170)
  v.artIcon(gearIcon(t),x+236,y+106,134,c,true)
  v.center(gearName(t),x+303,y+283,32,c,2)
  v.center([ranks[t.rank],t.armor||slotNames[t.slot],t.lv+' 级',wear?'已装备':'背包'].join('  ·  '),x+303,y+333,23,pale,0,ui)
  const {fixed,extra}=affixLines(t,up,keys,p.hero)
  ;[...fixed,...extra].forEach((text,i)=>{
   v.text(text,x+47+(i%2)*281,y+393+(i>>1)*42,23,i<fixed.length?ivory:jade,'left',ui,500,0,269)
  })
 }
 v.button('selectGear','从背包选择',x+106,y+552,394,67,()=>openArmory(v,1,t?.uid,q.mode))
 title(v,'已装备',b,y+39,553,'评分  '+scoreOf(slots(p),p.up))
 slots(p).forEach((item,i)=>tile(v,item,'worn'+i,b+80*i,y+87,73,!!item&&item===t,item?()=>q.uid=item.uid:null,'+'+p.up[i]))
 if(!t){v.center('请选择锻造装备',b+276,y+365,25,pale);return}
 const slot=t.slot,now=p.up[slot],u=now<MAX_UP?upCost(now+1):null
 const n=REROLL_STONES[t.rank],gg=rerollGold(t),hasResources=reroll?p.stone>=n&&p.gold>=gg:!!u&&p.gold>=u[0]&&p.dust>=u[1]&&p.forgeStone>=u[2]
 const max=!reroll&&!u
 v.text(reroll?'重置额外词条':slotNames[slot]+'   +'+now+(u?'  →  +'+(now+1):''),b,y+216,29,gold,'left',serif,600,1)
 v.text(reroll?'保留固定词条':u?'成功率  '+u[3]+'%':'已满级',b+552,y+216,25,jade,'right')
 const boost=k=>Math.round(k*UP_STEP*100)+'%'
 v.text(reroll?'洗炼后立即替换原有的额外词条。':'部位加成  +'+boost(now)+(u?'  →  +'+boost(now+1):'')+'     换装保留',b,y+268,22,pale)
 const costs=reroll?[['金币',gg,p.gold],['洗炼石',n,p.stone]]:!u?[]:[['金币',u[0],p.gold],['星尘',u[1],p.dust],['强化石',u[2],p.forgeStone]]
 costs.forEach(([name,need,have],i)=>{
  if(!need)return
  const Y=y+330+i*51
  v.rect(b,Y-22,552,45,'#090b10aa')
  v.text(name,b+14,Y,23,antique)
  v.text(coin(have)+'  /  '+coin(need),b+536,Y,23,have>=need?ivory:danger,'right',number,600)
 })
 const label=reroll?'洗炼':max?'已满级':'强化'
 const hint=reroll?(t.lock?'请先解锁装备':'洗炼结果无法撤销'):u?.[2]?'失败消耗金币与材料，强化等级不变。':''
 v.text(hint,b,y+495,21,antique)
 v.button(reroll?'reroll':'upgrade',label,b,y+542,552,79,()=>{
  if(reroll){
   v.ask('确认洗炼','消耗 '+n+' 颗洗炼石与 '+gg+' 金币，重新生成「'+gearName(t)+'」的额外词条。',()=>{v.back();v.gear({op:'reroll',uid:t.uid})},'洗炼')
  }else v.gear({op:'upgrade',i:slot,target:now+1})
 },true,false,hasResources&&!(reroll&&t.lock))
}

export function drawArmory(v){
 const q=v.armory,who=v.panel==='sheet'?v.peek:null,p=who||v.profile
 const {x,y}=v.shell(who?'查看装备':'','',1280,748)
 if(!who)tabs(v,'armory',headings,q.tab,x+20,y+4,674,i=>{
  if(q.tab===i)return
  const uid=q.tab===2||i===2?undefined:q.uid
  openArmory(v,i,uid,q.mode)
 })
 v.divider(x+671,y+111,595)
 if(q.tab===0)equipped(v,p,x+32,y+90)
 else if(q.tab===3)forge(v,p,x+32,y+90)
 else storage(v,p,x+32,y+90)
}

export function tradePage(v,tr){
 const p=v.profile,q=v.tradeState,send=(act,extra={})=>v.app.send({op:'trade',act,...extra})
 const {x,y}=v.shell('交易','',1280,748),a=x+31,b=x+667
 const pack=p.bag.filter(t=>t.page===0&&!protectedBy(p,t))
 const sel=q.other?tr.theirs.items.find(t=>t.uid===q.uid):pack.find(t=>t.uid===q.uid)
 const offered=t=>tr.mine.items.some(u=>u.uid===t.uid)
 title(v,'可交易装备',a,y+121,574,'金币  '+coin(p.gold))
 const items=pager(v,q,a+282,y+451,pack,18)
 for(let i=0;i<18;i++){
  const t=items[i]
  tile(v,t,'tp'+t?.uid,a+i%6*96,y+168+(i/6|0)*93,84,!!t&&sel===t,t?()=>{q.uid=t.uid;q.other=false}:null,t?'Lv. '+t.lv:'',t&&offered(t)?'check':'')
 }
 v.button('tgAsk','设置金币',a,y+451,253,66,()=>v.app.askAmount('交易金币','随身金币  '+coin(p.gold),p.gold,n=>send('gold',{amount:n}),tr.mine.gold||''),false,false,p.gold>0)
 if(sel){
  const {fixed,extra}=affixLines(sel,0,keys)
  v.text(gearName(sel)+'   ·   '+(sel.armor||slotNames[sel.slot])+'   ·   '+sel.lv+' 级',a,y+562,23,rarity[sel.rank],'left',serif,600,0,382)
  if(!q.other)v.button('tradeItem',offered(sel)?'移除':'放入',a+390,y+539,180,59,()=>send('put',{uid:sel.uid}),true)
  v.para([...fixed,...extra].join('    '),a,y+624,570,21,pale,30,ui,4)
 }else v.text('已装备、已上锁及预设中的物品不可交易。',a,y+594,22,dim)
 v.divider(b-30,y+98,610)
 for(const [index,o] of [tr.mine,tr.theirs].entries()){
  const Y=y+122+index*221
  title(v,index?tr.other.name:'我方',b,Y,565,o.ok?'已确认':o.lock?'已锁定':'未锁定')
  for(let j=0;j<8;j++){
   const t=o.items[j]
   tile(v,t,(index?'tt':'tm')+j,b+j*71,Y+42,65,!!t&&!!q.other===!!index&&t.uid===q.uid,t?()=>{q.uid=t.uid;q.other=!!index}:null)
  }
  v.text('金币   '+coin(o.gold),b,Y+151,23,gold)
  if(!index&&o.gold)v.button('tgClear','清零',b+391,Y+125,171,55,()=>send('gold',{amount:0}))
 }
 const both=tr.mine.lock&&tr.theirs.lock
 v.text(both?'请核对双方物品与金币。':'双方锁定后可确认交易。',b,y+559,22,pale)
 v.button('tradeCancel','取消交易',b,y+631,171,78,()=>send('cancel'))
 v.button('tradeLock',tr.mine.lock?'已锁定':'锁定',b+182,y+631,167,78,()=>send('lock'),!tr.mine.lock,false,!tr.mine.lock)
 v.button('tradeOk',tr.mine.ok?'等待对方':'确认交易',b+361,y+631,202,78,()=>send('confirm'),both,false,both&&!tr.mine.ok)
}
