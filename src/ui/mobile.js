import {itemTier,wearError,SETS,affixLines,REROLL_STONES,rerollGold,gearScore,scoreOf} from '../gear.js'
import {remedy,MAX_POTIONS,POTION_CD,level,gearName,rarity,gearIcon,slots,ranks,slotNames,better,MAX_UP,upCost} from '../loot.js'
import {layout} from '../touch.js'
import {clamp,skills,dst} from '../core.js'
import {zones} from '../world.js'
import {arc,dot,line,glowAt,shade} from '../ink.js'
import {ui,serif,number,ivory,antique,gold,jade,danger,mark,trim,horiz,vert,coin} from './base.js'

function roundIcon(v,icon,x,y,r,rim,cd=0,caption='',count=null,pressed=false){
 const g=v.g
 g.save();g.translate(x,y)
 if(pressed)glowAt(g,rim,0,0,r*1.6,.71)
 dot(g,0,0,r+4,'#0e0e12dc')
 arc(g,r+2,shade(rim,.69),2)
 g.save();g.beginPath();g.arc(0,0,r-3,0,Math.PI*2);g.clip()
 if(icon)v.image(icon,-r,-r,2*r,2*r)
 else{
  v.rect(-r,-r,2*r,2*r,vert(g,-r,r*2,'#785733','#37271e','#181519'))
  line(g,[-32,31,21,-32,32,-35,29,-20,-28,35],'#ffe1a1',6)
  line(g,[-39,-27,28,34,35,32,-28,-35,-38,-36],'#d4b17a',6)
  for(const i of [-1,1])line(g,[i*35,5,i*5,35],'#fae6bb',6)
 }
 if(cd>0||count===0)dot(g,0,0,r,'#07090cbb')
 if(caption){
  v.rect(-r,r*.13,2*r,r,vert(g,0,r,'#0a0a0b00','#05050ade'))
  v.text(caption,0,r*.54,19,ivory,'center',serif,600,.4,r*1.55,true)
 }
 g.restore();arc(g,r-2,rim,2)
 if(count!==null){
  dot(g,r*.68,r*.64,17,'#141416');g.save();g.translate(r*.68,r*.64);arc(g,17,rim,1.6)
  v.center(String(count),0,1,24,ivory,0,number,600);g.restore()
 }
 if(cd>0)v.text(cd>1?Math.ceil(cd):cd.toFixed(1),0,0,32,ivory,'center',number,600,0,72,true)
 g.restore()
}

export function mobileHUD(v,f){
 if(v.panel)return
 const {left:l,right:r,stick,buttons}=layout(v),a=v.app,pad=a.pad,g=v.g,p=f.me,w=v.W,h=v.H
 const button=(id,label,x,y,W,H,cb,primary=false)=>v.button(id,label,x,y,W,H,cb,primary)
 const show=key=>()=>{if(key==='sheet')v.peek=null;v.open(key)}
 const health=(x,y,len,q)=>{
  v.rect(x,y,len,13,'#110d0fee')
  v.rect(x+1,y+1,(len-2)*clamp(q.hp/q.mhp,0,1),11,horiz(g,x,len,'#a22d31','#f07555'))
  if(q.shield)v.rect(x,y+14,len*Math.min(1,q.shield/q.mhp),4,'#8cdafa')
 }
 v.rect(l,20,380,89,horiz(g,l,380,'#0b0e11ef','#0b0e11b0','#0b0e1100'))
 roundIcon(v,'face'+p.model,l+42,65,41,gold)
 v.action('sheet','角色',l,14,315,92,show('sheet'))
 v.text(p.name,l+98,42,24,ivory,'left',serif,600,1,158,true)
 v.text('Lv.'+p.stat.lv,l+298,43,19,gold,'right',number,600)
 health(l+98,63,203,p)
 v.text(p.hp+' / '+p.mhp,l+98,93,19,ivory,'left',number,500,.4,200,true)
 const actions=[['bag','bag','行装'],['skills','skill','招式'],['party','party','队伍'],...(a.online?[['friends','mail','好友']]:[]),['camp','gear','菜单']]
 for(const [i,[key,icon,label]] of actions.entries()){
  const x=r-216-(actions.length-1-i)*82,y=55
  const cb=key==='friends'?()=>a.friends():show(key)
  v.action('touch-'+key,label,x-39,10,78,93,cb)
  dot(g,x,y-10,31,'#121215d6');mark(g,icon,x,y-10,36,gold,1.45)
  v.text(label,x,y+34,19,ivory,'center',serif,600,1,72,true)
  if(key==='friends'&&a.friendAlerts||key==='party'&&(f.invites.length||f.prep))dot(g,x+25,y-31,8,'#ff7f49')
 }
 if(a.settings.map)v.minimap(f,r-83,108,80)
 v.text(zones[f.zone].name,r-83,217,21,gold,'center',serif,600,1,220,true)
 if(f.boss)v.bossBar(f,f.units.find(q=>q.id===f.boss))
 else if(f.objective){
  v.rect(l,119,370,65,horiz(g,l,370,'#151214df','#15121413'))
  v.rect(l,119,4,65,gold)
  v.text(f.objective.title,l+19,151,23,gold,'left',serif,600,.5,312,true)
  v.action('objective','前往目标',l,112,360,78,()=>a.track())
 }
 const peers=f.peers.filter(m=>m.id!==p.id)
 peers.forEach((q,i)=>{
  const x=l+(i%3)*102+42,y=251+Math.floor(i/3)*114
  const on=q.id===a.allyId
  roundIcon(v,'face'+q.hero,x,y,35,on?jade:antique)
  health(x-39,y+32,78,q)
  v.text(q.dead?'救援':q.name,x,y+56,17.5,on?jade:ivory,'center',ui,500,0,95,true)
  if(q.same)v.action('ally'+q.id,q.name,x-47,y-45,94,108,()=>a.ally(q.id))
 })
 if(f.prep)button('prep','集结  '+f.prep.left+' 秒',w/2-104,148,208,57,show('party'),true)
 if(f.asks?.length){
  const t=f.asks[0]
  button('tradeYes',t.name+' · 交易',w/2-180,212,220,55,()=>a.send({op:'trade',act:'accept',id:t.from}),true)
  button('tradeNo','拒绝',w/2+48,212,104,55,()=>a.send({op:'trade',act:'decline',id:t.from}))
 }
 if(a.online)button('touch-chat','聊天',l+330,h-101,110,60,()=>a.openChat())
 if(p.dead||f.locked){
  v.rect(0,0,w,h,'#0a08096a')
  if(p.dead)button('revive','复苏',w/2-130,h/2+50,260,74,()=>a.send({op:'use'}),true)
  else v.center('等待队友重连',w/2,h/2,32,ivory)
  return
 }
 g.save();g.translate(stick.x,stick.y)
 const active=pad.moveId!==null
 dot(g,0,0,116,'#080d17' +(active?'aa':'70'))
 arc(g,116,shade(antique,.7),2);arc(g,101,'#e6c89142',1.8)
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);line(g,[-10,-87,0,-94,10,-87],antique,3)}
 g.translate(pad.mx*73,pad.my*73)
 dot(g,0,0,48,'#121419df');dot(g,0,0,43,vert(g,-43,86,'#aa9271','#493e34','#211e1e'))
 arc(g,47,pad.run?jade:antique,3);arc(g,38,'#d0b78988',1)
 g.restore()
 buttons.forEach(([x,y,radius],i)=>{
  if(i===6&&!p.extra)return
  const skill=skills[p.book[i]],icon=skill?.icon||['dodge','potion',f.zone===4?'sap':f.zone===6?'ink':'seed'][i-4]
  const cd=(i===4?(p.roll?0:p.rollAt):p.cd[skill?.id|| (i===5?'potion':'')])||0
  const count=i===4?p.roll:i===5?p.potion:i===6?p.extra:null
  roundIcon(v,icon,x,y,radius,i===3||i===7?'#ffd285':i===5?'#e38365':antique,cd-f.t,i===7?'普攻':'',count,i===7?a.holdAttack:pad.cast?.i===i)
 })
 if(pad.cast){
  const c=pad.cast
  v.text(c.cancel?'松开取消':'拖出圆环取消',w*.5,h-94,24,c.cancel?danger:ivory,'center',ui,600,1,260,true)
  g.save();g.translate(c.x,c.y);arc(g,245,c.cancel?danger:'#ebd9ac88',3)
  if(c.drag)line(g,[0,0,c.dx,c.dy],c.cancel?danger:ivory,3)
  g.restore()
 }
 const nearest=f.drops.filter(d=>!d.rolling&&dst(p,d)<110).sort((a,b)=>dst(p,a)-dst(p,b))[0]
 const id=f.interact??nearest?.id
 if(id!==undefined&&!pad.cast){
  const label=String(id).startsWith('loot:')?'拾取':typeof id==='number'?'救援':'互动'
  button('touch-use',label,r-463,h-306,142,64,()=>a.send({op:'use',id}),true)
 }
 if(p.hold)v.meter(w/2,h*.69,235,clamp((f.t-p.hold.start)/(p.hold.end-p.hold.start),0,1),jade,p.hold.text)
}

// Touch inventory keeps frequent actions on one page. The full warehouse
// still handles multi-select, comparisons, locks and pending items.
export function mobileInventory(v){
 const p=v.profile,q=v.inv,g=v.g,{x,y,w}=v.shell('行装','',1240,734)
 const a=x+40,b=x+645,end=x+w-40
 const bag=p.bag.filter(t=>t.page===0),pages=Math.max(1,Math.ceil(bag.length/18))
 q.touchPage=clamp(q.touchPage||0,0,pages-1)
 const selected=bag.find(t=>t.uid===q.uid)
 for(const [i,[label,n]] of [['洗炼石',p.stone],['强化石',p.forgeStone],['金币',p.gold],['星尘',p.dust]].entries()){
  const xx=x+491+163*i
  v.text(label,xx,y+41,20,antique)
  v.text(coin(n),xx+72,y+41,22,ivory,'left',number,600,0,83)
 }
 v.divider(b-30,y+99,600)
 v.text('已装备',a,y+116,24,gold,'left',serif,600)
 v.text('评分  '+scoreOf(slots(p),p.up),a+546,y+116,22,antique,'right')
 const tile=(t,id,X,Y,size)=>{
  if(!t){trim(g,X,Y,size,size,'#494137','#101115',5);return}
  v.action(id,gearName(t),X-2,Y-2,size+4,size+4,()=>{q.uid=t.uid;q.slot=t.slot;q.confirm=0})
  v.artIcon(gearIcon(t),X,Y,size,rarity[t.rank],selected===t)
  if(selected===t)trim(g,X-2,Y-2,size+4,size+4,gold,null,5,3)
  if(id.startsWith('item')){
   v.text(t.lv,X+size-5,Y+size-12,20,ivory,'right',number,600,0,36,true)
   if(p.equip.includes(t.uid))mark(g,'check',X+16,Y+size-14,22,jade,3)
   else if(better(p,t))mark(g,'plus',X+size-14,Y+14,19,jade,3)
  }
 }
 slots(p).forEach((t,i)=>{
  tile(t,'worn'+i,a+i*79,y+147,70)
  v.center('+'+p.up[i],a+i*79+35,y+237,20,gold,0,number,600)
 })
 v.text('背包   '+bag.length+' / 36',a,y+286,23,gold,'left',serif,600)
 for(let i=0;i<18;i++){
  const t=bag[i+q.touchPage*18]
  tile(t,'item'+t?.uid,a+i%6*93,y+316+Math.floor(i/6)*94,83)
 }
 v.button('manage','仓库与拆解',a,y+621,221,72,()=>{q.manage=true})
 v.button('prev','‹',a+258,y+621,86,72,()=>q.touchPage--,false,false,q.touchPage>0)
 v.center((q.touchPage+1)+' / '+pages,a+402,y+658,23,ivory,0,number)
 v.button('next','›',a+462,y+621,86,72,()=>q.touchPage++,false,false,q.touchPage+1<pages)
 if(!selected){v.center('选择装备',b+270,y+365,26,antique);return}
 const t=selected,s=t.slot,wear=p.equip.includes(t.uid),now=p.up[s],u=now<MAX_UP?upCost(now+1):null
 const n=REROLL_STONES[t.rank],gg=rerollGold(t),reason=wear?'':wearError(p.hero,level(p),t)
 v.artIcon(gearIcon(t),b,y+105,94,rarity[t.rank])
 v.text(gearName(t),b+118,y+129,30,rarity[t.rank],'left',serif,600,.5,301)
 v.text('评分 '+gearScore(t,now),end,y+130,22,gold,'right')
 v.text([ranks[t.rank],t.armor||slotNames[s],t.lv+' 级',wear?'已装备':'换装预览'].join('   ·   '),b+118,y+177,21,antique)
 const {fixed,extra}=affixLines(t,now,['一','二','三','四'],p.hero)
 ;[...fixed,...extra].forEach((l,i)=>v.text(l,b+i%2*273,y+233+Math.floor(i/2)*33,21,i<fixed.length?ivory:jade,'left',ui,500,0,264))
 if(t.set>=0){
  const set=SETS[t.set]
  v.text(set.name+'   2 件  '+set.two,b,y+366,19,gold,'left',ui,500,0,end-b)
  v.text('4 件  '+set.four,b,y+394,18,antique,'left',ui,400,0,end-b)
 }
 line(g,[b,y+422,end,y+422],'#735f44',1.2)
 v.text(slotNames[s]+'强化   +'+now+(u?'  →  +'+(now+1):''),b,y+458,26,gold,'left',serif,600)
 v.text(u?'成功率  '+u[3]+'%':'已满级',end,y+458,24,jade,'right')
 if(u)for(const [j,[name,have]] of [['金币',p.gold],['星尘',p.dust],['强化石',p.forgeStone]].entries()){
  if(u[j])v.text(name+' '+u[j],b+j*188,y+505,22,have<u[j]?danger:ivory)
 }
 v.text(u?.[2]?'失败消耗金币与材料，强化等级不变。':'更换装备保留强化等级。',b,y+548,20,antique)
 v.button('upgrade',u?'强化':'已满级',b,y+581,265,69,()=>v.gear({op:'upgrade',i:s,target:now+1}),true,false,!!u&&p.gold>=u[0]&&p.dust>=u[1]&&p.forgeStone>=u[2])
 v.button('equip',wear?'卸下':reason||'装备',end-265,y+581,265,69,()=>v.gear({op:'equip',uid:t.uid}),false,false,!reason)
 v.text('洗炼石 '+n+'    金币 '+gg,b,y+687,20,antique)
 v.button('reroll','洗炼',end-265,y+660,265,55,()=>v.gear({op:'reroll',uid:t.uid}),false,false,p.stone>=n&&p.gold>=gg)
}

export function mobileVendor(v){
 const p=v.profile,lv=level(p),med=remedy(lv),missing=MAX_POTIONS-p.potions
 const {x,y,w}=v.shell('红绫','',922,507),a=x+48,end=x+w-48
 v.text('金币   '+coin(p.gold),end-60,y+41,23,gold,'right')
 v.artIcon('potion',a,y+119,128,danger)
 v.text(med.name+'  ·  '+itemTier(lv)+' 级',a+166,y+145,31,ivory,'left',serif,600)
 v.text('携带   '+p.potions+' / '+MAX_POTIONS,end,y+146,24,jade,'right')
 v.text('恢复 '+med.percent+'% 最大生命      冷却 '+POTION_CD+' 秒',a+166,y+211,24,antique)
 v.button('stock','购买 1 瓶    '+med.gold+' 金币',a,y+283,402,83,()=>v.gear({op:'stock'}),false,false,missing>0&&p.gold>=med.gold)
 v.button('fill',missing?'补满    '+med.gold*missing+' 金币':'已满',end-402,y+283,402,83,()=>v.gear({op:'stock',fill:true}),true,false,missing>0&&p.gold>=med.gold*missing)
 v.button('equipmentShop','装备商店',a,y+397,826,73,()=>{v.showGearShop=true})
}
