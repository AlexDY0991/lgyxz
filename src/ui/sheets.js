import {lens} from './gear-view.js'
import {span,either,english,tr} from '../tongue.js'
import {skillPage,signaturePair} from './handheld.js'
import {held,use,over,stone,inHand,play,stepOf,grab,strike} from './anvil.js'
import {drawArmory,ores,craftBill,canPay,asModel,posed} from './armory.js'
import {gemsOn} from './jewelcase.js'
import {talentsOn,talentsWait} from './nightdoor.js'
import {tradePage} from './deal.js'
import {HUD} from './hud.js'
import {skillHelp,spellButtons} from './atlas.js'
import {ivory,antique,gold,dust,dim,faint,pale,danger,jade,serif,latin,ui,number,vert,horiz,emblem,sides,trim,cutPath,mark,score,timer,gild,coin} from './base.js'
import {path,poly,arc,star,shade,glowAt,makeCanvas,tau,PI,sin,cos,px,wrap,line,lozenge,dot} from '../ink.js'
import {heroes,skills,learned,mastery,clamp,code,lerp,dst,dungeons,LEVEL_CAP} from '../core.js'
import {ownLv,styleName,styleOfSave,STYLES,wayText} from '../styles.js'
import {told} from './markdoor.js'
import {typeOf,powerText,materials,MATS,gain,armorOf,wearError,SETS,STATS,STAT_HELP,affixLines,rerollGold,CRAFT_FROM,CRAFT_ORE,worth,gearScore,scoreOf,STR_ARM,INT_RES,mainStat} from '../gear.js'
import {auraLine,studyHint,studied,level,required,gearName,rarity,findItem,worn,slots,ranks,slotNames,protectedBy,stats,legal,active,ownSkills,better,MAX_UP,SAFE_UP,upCost,haulText,salvageAll,sellGold,pointsLeft,SKILL_CAP,SKILL_STEP,SKILL_CD,resetCost,full} from '../loot.js'
import {zones,nav,regions,routes,levels} from '../world.js'

const iTip=(p,t,keys,mine=true)=>{
 if(!t)return null
 const up=t.up||0,{fixed,extra}=affixLines(t,up,keys,p.hero)
 return {icon:t,title:gearName(t)+(up?' +'+up:''),line:ranks[t.rank]+' · '+typeOf(t)+' · '+t.lv+' 级 · 评分 '+gearScore(t)+(t.bind?'  ·  绑定自用':'')+(t.lock?'  ·  已上锁':''),
  detail:[...fixed,...extra.map(l=>'◇ '+l),...powerText(t)?[powerText(t)]:[]].join('\n'),note:t.set>=0?'套装「'+SETS[t.set].name+'」':mine&&better(p,t)?'推荐装备':undefined}
}
const pct=n=>Math.round(n*1000)/10+'%'
/** The stats panel: name, value, help key and where it comes from. */
export function statRows(st){
 const main=st.main,b=st.base,a=st.add,src=(k,f=x=>Math.round(x))=>'基础 '+f(b[k])+'  ·  装备 +'+f(a[k])
 const p1=x=>Math.round(x*10)/10+'%',r=Math.round
 const uses=k=>(k==='atk')===(main==='str')
 const pow=(k,label,attr)=>[label,r(st[k]),k,'等级 '+r(b[k])+'  ·  '+attr+' +'+r(a[k])+(uses(k)?'  ·  主属性':''),false,uses(k)]
 const attr=k=>[k==='str'?'力量':'智力',st[k],k,k==='str'?'攻击力 +'+r(a.atk)+'  ·  护甲 +'+r(STR_ARM*a.str):'法术强度 +'+r(a.mag)+'  ·  魔抗 +'+r(INT_RES*a.int)]
 const guard=(k,label,from,n)=>[label,st[k],k,'基础 '+r(b[k])+'  ·  装备 +'+r(a[k]-n)+(n?'  ·  '+from+' +'+r(n):'')]
 return [
  pow('atk','攻击力','力量'),pow('mag','法术强度','智力'),
  ['生命',st.hp,'hp',src('hp')],
  attr('str'),attr('int'),
  guard('arm','护甲','力量',STR_ARM*a.str),
  guard('res','魔抗','智力',INT_RES*a.int),
  ['致命',pct(st.crit),'crit',src('crit',p1)],
  ['致命伤害',pct(st.cdmg),'cdmg',src('cdmg',x=>Math.round(x)+'%')],
  ['急速',pct(st.haste),'haste',src('haste',p1)],
  ['韧性',pct(st.ten),'ten',src('ten',p1)],
  ['闪避',pct(st.dodge),'dodge',src('dodge',p1)],
  ['移速',pct(st.pace),'speed',src('speed',p1)],
  ['治疗加成',pct(st.heal),'heal',src('heal',p1)],
  ['吸血',pct(st.leech),'leech',src('leech',p1)],
  ['生命回复',Math.round(st.regen*10)/10+'/秒','regen',src('regen',x=>Math.round(x*10)/10)],
  ['首领克制',pct(st.boss),'boss',src('boss',p1)],
  ['破韧',pct(st.brk),'brk',src('brk',p1)],
  ['翻滚恢复',pct(st.roll),'roll',src('roll',p1)],
  ['技能等级',st.skill.map(n=>'+'+n).join(' '),'sk','装备上的技能等级词条，按技能栏顺序']
 ]
}
/** Stats shown in the bag; the character sheet (C) lists all. */
const brief=['atk','mag','str','int','arm','res','hp','haste','crit','cdmg']

export class Sheets extends HUD {
 shell(title,sub,w=1090,h=677){
  const g=this.g,x=Math.round((this.W-w)/2),y=Math.round((this.H-this.safeBottom-h)/2)
  this.rect(0,0,this.W,this.H,'#04060996')
  g.save();g.shadowColor='#000d';g.shadowBlur=48;g.shadowOffsetY=10
  trim(g,x-1,y-1,w+2,h+2,'#0d0a09','#101014',10);g.restore()
  trim(g,x,y,w,h,vert(g,y,h,'#b79a6c','#403a34','#766347'),vert(g,y,h,'#1d1b1b','#101418','#101115','#181619'),9,1.31)
  trim(g,x+5,y+5,w-10,h-10,'#4e4131',null,6,.84)
  g.save();cutPath(g,x+6,y+6,w-12,h-12,6);g.clip()
  g.globalAlpha=.064;this.image('surface3',x,y,w,h)
  g.globalAlpha=.96;glowAt(g,'#43321f',x+208,y+3,w*.46,.28,h*.45)
  this.rect(x+6,y+6,w-12,69,horiz(g,x,w,'#8e5a2c42','#50382719','#221b1600'))
  this.rect(x+25,y+25,3,30,vert(g,y+25,30,'#916239','#ffe2a9','#916239'))
  g.restore()
  sides(g,x,y,w,h)
  line(g,[x+26,y+76,x+w-26,y+76],horiz(g,x+15,w-30,'#b79a6b','#625139','#796446'),.87)
  this.text(title,x+35,y+40,26.5,ivory,'left',serif,600,3.46)
  if(sub)this.text(sub,x+63+span(title)*30,y+43,14.2,antique,'left',ui,400,.37,w-span(title)*30-144)
  this.iconButton('close','close','返回',x+w-38,y+39,()=>this.back(),this.app.pad?68:42)
  return this.bounds={x,y,w,h}
 }
 divider(x,y,h){line(this.g,[x,y,x,y+h],vert(this.g,y,h,'#524532','#776244','#40382d'),.82)}
 heading(title,x,y,w,ref){
  this.text(title,x,y,18.75,gold,'left',serif,600,1.4,w-10)
  if(ref){
   // The remark takes what the title leaves.
   const g=this.g;g.save();g.font='600 '+18.75*(this.app.mobile?1.18:1)+'px '+serif;g.letterSpacing='1.4px'
   const left=either(w-140,Math.min(w-140,w-g.measureText(title).width-14));g.restore()
   if(left>44||!english())this.text(ref,x+w,y,13,dim,'right',ui,400,.18,left)
  }
  line(this.g,[x,y+19,x+w,y+19],horiz(this.g,x,w,'#735f44','#433a30'),.98)
 }
 tabRow(opts,at,x,y,w,cb,base='tab',h=34){
  const k=(w+6)/opts.length
  for(let [j,q] of opts.entries()){
   const on=this.action(base+j,q,x+j*k,y,k-6,h,()=>cb(j))
   const c=at===j?gold:on?ivory:dim
   if(at===j||on)this.rect(x+j*k,y,k-6,h,vert(this.g,y,h,'#c99d5c00','#b9905236'))
   this.center(q,x+j*k+k/2-3,y+h/2,15.8,c,.52,serif,600,k-11)
   if(at===j)line(this.g,[x+j*k,y+h,x+(j+1)*k-6,y+h],gold,1.26)
  }
 }
 currency(p,x,y,list=MATS){
  // Coin and the seven materials, right to left from the close button; coin
  // runs to five figures and more, so it has room for them.
  for(const [i,k] of ['gold',...list].entries()){
   const m=materials[k],left=x+112-(list.length-i)*63-(m?0:40)
   if(m)this.artIcon(m.icon,left-13,y-13,26);else mark(this.g,'coin',left,y,19,gold)
   this.text(coin(p[k]||0),left+16,y+1,14.5,p[k]?m?ivory:gold:dim,'left',number,600,.1,m?34:74)
   this.action('currency'+i,m?m.name:'金币',left-14,y-20,m?60:100,40,()=>grab(this,k),{title:(m?m.name:'金币')+'  '+(p[k]||0),detail:m?m.help:'买东西、洗炼和打造都要用。'},this.panel==='bag'&&(k==='bless'||k==='soul'))
  }
 }
 gear(action){this.app.send({op:'gear',action})}
 /** Icon, name and every affix of a piece; returns the y below the lines. */
 itemCard(p,t,cx,y,where){
  const up0=t.up||0,col=rarity[t.rank],wear=p.equip.includes(t.uid),keys=spellButtons(this.app.settings.control)
  this.artIcon(t,cx,y+105,77,col)
  if(this.panel==='bag')lens(this,'inspectGear',t,cx,y+105,77,where?'bank':'bag')
  this.text(gearName(t)+(up0?'  +'+up0:''),cx+96,y+124,23.7,col,'left',serif,600,.7,240)
  this.text(ranks[t.rank]+'  ·  '+typeOf(t)+'  ·  '+t.lv+' 级'+(where?'   /   '+where:wear?'   /   正在使用':'')+(t.bind?'   /   绑定':''),cx+96,y+161,14,antique,'left',ui,400,0,244)
  const up=t.up||0,{fixed,extra}=affixLines(t,up,keys,p.hero),useless=l=>l.includes('无效')
  // Score is the size of the numbers, not whether they suit this class.
  const sc=gearScore(t),on=worn(p,t.slot),base=on&&!wear?gearScore(on):null
  let note=''
  if(base!==null){const d=sc-base;note='   身上 '+base+(d?'，'+(d>0?'+':'')+d:'，持平')}
  this.text('评分 '+sc,cx+96,y+186,14,gold,'left',number,600,.2)
  if(note){this.g.save();this.g.font='600 14px '+number;const w=this.g.measureText('评分 '+sc).width+sc.toString().length*.2;this.g.restore();this.text(note,cx+100+w,y+186,12.6,dim,'left',ui,400,0,200)}
  const row=t.set>=0||powerText(t)?Math.min(23,118/(fixed.length+extra.length)):23
  let yy=y+212
  for(const l of fixed){this.text(l,cx,yy,15.6,useless(l)?dim:ivory,'left',ui,500,0,340);yy+=row}
  for(const l of extra){lozenge(this.g,cx+5,yy,3.2,useless(l)?dim:jade);this.text(l,cx+16,yy,15.2,useless(l)?dim:jade,'left',ui,400,0,324);yy+=row}
  if(t.set>=0){
   const s=SETS[t.set],n=slots(p).filter(a=>a?.set===t.set).length
   this.text('套装「'+s.name+'」 '+n+' / 4   ·   2 件 '+s.two,cx,yy+4,13.6,gold,'left',ui,500,0,340)
   this.para('4 件 '+s.four,cx,yy+27,340,13.2,dim,19,ui,2);yy+=60
  }else if(powerText(t)){this.para(powerText(t),cx,yy+5,340,13.4,t.power?gold:dim,20,ui,3);yy+=60}
  return yy
 }
 /** Several pieces chosen at once: dismantle, move or lock them together. */
 bulkPanel(p,q,bag,inBank,hub,cx,y,keys){
  const g=this.g,list=bag.filter(t=>q.picks.has(t.uid)),n=list.length
  this.heading('已选 '+n+' 件',cx,y+119,340,'')
  if(!n){
   this.para('可跨页多选。\n已上锁、已装备或用于预设的物品无法拆解。',cx,y+163,339,14.6,pale,23)
  }
  for(const [i,t] of list.slice(0,30).entries()){
   const xx=cx+(i%6)*57,yy=y+150+(i/6|0)*56
   const on=this.action('pk'+t.uid,gearName(t),xx,yy,50,50,()=>{q.picks.delete(t.uid);q.bulk=0},iTip(p,t,keys))
   this.artIcon(t,xx,yy,50,rarity[t.rank],on)
   this.text(t.lv+'',xx+46,yy+44,10.5,ivory,'right',number,600)
  }
  if(n>30)this.text('另有 '+(n-30)+' 件',cx+340,y+440,13,dim,'right')
  const view=bag.slice(q.offset*36,q.offset*36+36)
  this.button('pickAll','全选本页',cx,y+452,165,36,()=>{for(const t of view)q.picks.add(t.uid);q.bulk=0})
  this.button('pickNone','清空选择',cx+175,y+452,165,36,()=>{q.picks.clear();q.bulk=0},false,false,n>0)
  const uids=list.map(t=>t.uid),send=c=>{this.gear(c);q.picks.clear();q.bulk=0}
  if(inBank)this.button('bulkOut','取入背包 · '+n+' 件',cx,y+500,340,40,()=>send({op:'withdrawMany',uids}),true,false,hub&&n>0)
  else if(q.page===0)this.button('bulkIn','存入仓库 · '+n+' 件',cx,y+500,340,40,()=>send({op:'depositMany',uids}),true,false,hub&&n>0)
  else this.button('bulkStore','取入背包 · '+n+' 件',cx,y+500,340,40,()=>{for(const u of uids)this.gear({op:'store',uid:u});q.picks.clear()},true,false,n>0)
  const lockOp=inBank?'bankLock':'lockMany'
  this.button('bulkLock','上锁',cx,y+552,78,36,()=>send({op:lockOp,uids,lock:true}),false,false,n>0&&(!inBank||hub))
  this.button('bulkUnlock','解锁',cx+86,y+552,78,36,()=>send({op:lockOp,uids,lock:false}),false,false,n>0&&(!inBank||hub))
  const ok=list.filter(t=>inBank?!t.lock:!protectedBy(p,t)),pay=ok.reduce((s,t)=>s+sellGold(t),0),sure=q.bulk===ok.length&&ok.length>0,sale=q.bulk==='sell'+ok.length&&ok.length>0
  this.button('bulkBreak',(sure?'确认拆解 ':'拆解 ')+ok.length+' 件',cx+172,y+552,168,36,()=>{
   if(!sure){q.bulk=ok.length;return}
   send({op:inBank?'bankDismantle':'dismantleMany',uids:ok.map(t=>t.uid)})
  },sure,false,ok.length>0&&(!inBank||hub),{title:'拆解',detail:'得到 '+(haulText(salvageAll(ok))||'—')})
  this.button('bulkSell',hub?(sale?'确认卖出 ':'卖给红绫 ')+ok.length+' 件 · '+coin(pay)+' 金':'回云冠港可以卖给红绫',cx,y+598,340,36,()=>{
   if(!sale){q.bulk='sell'+ok.length;return}
   send({op:inBank?'bankSell':'sell',uids:ok.map(t=>t.uid)})
  },sale,false,ok.length>0&&hub)
  const skip=n-ok.length
  this.text(sale?'再点一次确认，卖掉后不能买回。':sure?'再点一次确认，拆掉的装备会永久消失。':inBank&&!hub?'仓库管理员在云冠港，回城后才能存取和拆解。':skip?skip+' 件上锁或正在使用，会留下。':'',cx,y+655,13.6,sure||sale?danger:dim,'left',ui,400,0,340)
 }
 /** A piece next to what is worn in its slot, line by line: green and up
  * where it is higher, red and down where it is lower, each with its own
  * enhancement. */
 compareCard(p,t,cur,cx,y,keys){
  const g=this.g
  const name=k=>k.startsWith('sk')?(k==='sk3'?'终极':keys?.[+k[2]]||'')+' 技能等级':STATS[k][0]
  const sum=it=>{const o=new Map(),m=gain(it.up);for(const [k,v] of [...it.fx,...it.ex])o.set(k,(o.get(k)||0)+(k.startsWith('sk')?v:v*m));return o}
  const a=sum(t),b=sum(cur),keysAll=[...new Set([...a.keys(),...b.keys()])]
  const fmt=(k,v)=>k.startsWith('sk')?'+'+v:STATS[k][2]?(Math.round(v*10)/10)+'%':String(Math.round(v))
  const col=(it,X,label,sc)=>{
   this.text(label,X,y+108,12.8,dim,'left',ui,500,1)
   this.action('cmp'+X,gearName(it),X,y+120,52,52,null,iTip(p,it,keys,it!==cur),false)
   this.artIcon(it,X,y+120,52,rarity[it.rank],this.hot(X,y+120,52,52))
   if(it===t)lens(this,'inspectGear',it,X,y+120,52,'bag')
   else this.text(it.lv+'',X+48,y+166,11,ivory,'right',number,600)
   this.text(gearName(it)+(it.up?' +'+it.up:''),X+62,y+136,15.4,rarity[it.rank],'left',serif,600,.2,104)
   this.text((it.set>=0?'「'+SETS[it.set].name+'」套装':ranks[it.rank])+' · '+it.lv+' 级',X+62,y+160,12.4,it.set>=0?gold:antique,'left',ui,400,0,104)
   this.text('评分 '+sc,X,y+192,14,gold,'left',number,600,.2)
  }
  const sa=gearScore(t),sb=gearScore(cur),UP='#7fd88a',DOWN='#f07a64'
  col(t,cx,'这件  '+(t.armor||t.kind||''),sa);col(cur,cx+178,'身上  '+(cur.armor||cur.kind||''),sb)
  line(g,[cx+170,y+104,cx+170,y+198],'#4e4131',.8)
  const d=sa-sb
  this.text(d?(d>0?'▲ ':'▼ ')+Math.abs(d):'持平',cx+152,y+192,14,d>0?UP:d<0?DOWN:dim,'right',number,600)
  // Line by line.
  const hy=y+222
  for(const [s,X,al] of [['属性',0,'left'],['这件',178,'right'],['身上',262,'right'],['差别',340,'right']])this.text(s,cx+X,hy,12.6,dim,al,ui,500,.5)
  line(g,[cx,hy+11,cx+340,hy+11],horiz(g,cx,340,'#735f44','#433a30'),.9)
  const rh=Math.min(22,128/Math.max(1,keysAll.length-1))
  keysAll.forEach((k,i)=>{
   const yy=hy+28+i*rh,va=a.get(k)||0,vb=b.get(k)||0,diff=va-vb
   const shown=k.startsWith('sk')?diff:STATS[k][2]?Math.round(diff*10)/10:Math.round(diff)
   const c=shown>0?UP:shown<0?DOWN:dim,fs=rh<19?12.8:14
   this.text(name(k),cx,yy,fs,k===mainStat(p.hero)?jade:pale,'left',ui,400,0,120)
   this.text(va?fmt(k,va):'—',cx+178,yy,fs,va?ivory:faint,'right',number,500)
   this.text(vb?fmt(k,vb):'—',cx+262,yy,fs,vb?ivory:faint,'right',number,500)
   this.text(shown?(shown>0?'▲ ':'▼ ')+fmt(k,Math.abs(shown)).replace('+',''):'持平',cx+340,yy,fs,c,'right',number,600)
  })
 }
 inventory(){
  if(this.app.pad)return drawArmory(this)
  this.wares();const b=this.bounds
  if(!this.inv.make){inHand(this,b.x+33,b.y+664,1078,14.5);play(this)}
 }
 wares(){
  const p=this.profile,me=this.frame.me,h=heroes[p.hero-1]
  const {x,y,w}=this.shell('行装','',1144,681)
  const g=this.g,q=this.inv
  this.button('pickup','自动拾取',x+292,y+18,140,42,()=>this.open('pickup'))
  this.button('outfit','外观',x+170,y+18,114,42,()=>this.open('outfit'))
  this.currency(p,x+w-265,y+40)
  if(this.inv.make)return this.craftDesk(p,x,y)
  const ax=x+33,bx=x+373,cx=x+765
  this.divider(bx-21,y+103,547);this.divider(cx-19,y+103,547)
  const st=stats(p)
  this.artIcon('face'+p.hero,ax,y+100,56,'#8b6c42')
  this.text(p.name||h.name,ax+70,y+116,22,ivory,'left',serif,600,1.2,230)
  this.text(wayText(p,h)+'  ·  '+armorOf(p.hero)+'   /   '+st.lv+' 级',ax+70,y+145,13.6,antique,'left',ui,400,0,either(300,240))
  // Hover any stat for what it does and where it comes from.
  for(let [i,[k,v,id,src,off,use]] of statRows(st).filter(r=>brief.includes(r[2])).entries()){
   const xx=ax+i%2*158,yy=y+180+22*(i>>1)
   this.action('stat'+id,k,xx-4,yy-15,150,21,null,{title:k+'  '+v,detail:STAT_HELP[id]||STAT_HELP[id.slice(0,2)]||'',note:src},false)
   this.text(k,xx,yy,13.4,this.hot(xx-4,yy-15,150,21)?gold:use?jade:dim);this.text(String(v),xx+140,yy,14.6,use?jade:ivory,'right',number,500)
  }
  this.action('toSheet','全部属性',ax+190,y+285,114,22,()=>{this.peek=null;this.open('sheet')})
  this.text('详细属性  ›',ax+300,y+298,12.2,this.hot(ax+190,y+285,114,22)?gold:faint,'right')
  this.heading('已装备',ax,y+325,301,'')
  this.text('装备评分  '+scoreOf(slots(p),p.inlay),ax+301,y+325,14.5,gold,'right',number,600,.3)
  let chosen=q.page===1?null:findItem(p,q.uid)
  const keys=spellButtons(this.app.settings.control)
  for(let i=0;i<7;i++){
   const b=worn(p,i),xx=ax+(i%2)*156,yy=y+360+(i>>1)*64
   const on=this.action('worn'+i,slotNames[i],xx,yy,149,52,()=>{if(b&&held(this))use(this,b);q.slot=i;q.uid=b?.uid;q.confirm=0},iTip(p,b,keys))
   if(b)this.artIcon(b,xx,yy,48,rarity[b.rank],chosen===b||on)
   else{
    trim(g,xx,yy,48,48,on?gold:'#594b3a','#151418',4)
    mark(g,'plus',xx+24,yy+24,19,faint)
   }
    if(b)over(this,b,xx,yy,48)
   const up=b?stepOf(this,b):0
   this.text(slotNames[i]+(up?' +'+up:''),xx+56,yy+13,13.2,dim)
   this.text(b?gearName(b):'空位',xx+56,yy+35,14.4,b?rarity[b.rank]:dust,'left',serif,600,.17,93)
   if(b)this.text(b.lv+'',xx+43,yy+45,11,ivory,'right',number,600)
  }
  this.button('toCraft','请老铁打造',ax+156,y+(gemsOn(this)&&!p.trial?557:565),145,36,()=>{this.inv.make={at:q.slot||0}})
  if(gemsOn(this)&&!p.trial)this.button('jewels','宝石镶嵌',ax+156,y+598,145,36,()=>this.open('gems'))
  const hub=this.frame.zone===8
  q.picks=q.picks||new Set();q.salv=q.salv||[0,1]
  const turn=j=>{q.page=j;q.offset=0;q.uid=null;q.picks.clear();q.bulk=0}
  this.tabRow(['背包','仓库','待取'],q.page,bx,y+97,345,turn,'pack')
  const bank=this.bank,inBank=q.page===1
  const bag=inBank?(bank?.items||[]):p.bag.filter(t=>t.page===q.page)
  const pick=inBank&&!q.multi?bag.find(t=>t.uid===q.uid):null
  const per=36,pages=Math.max(1,Math.ceil(bag.length/per));q.offset=clamp(q.offset,0,pages-1)
  for(const u of [...q.picks])if(!bag.some(t=>t.uid===u))q.picks.delete(u)
  for(let i=0;i<per;i++){
   const xx=bx+(i%6)*58,yy=y+152+(i/6|0)*59
   const t=bag[i+q.offset*per]
   if(t){
    const sel=q.multi&&q.picks.has(t.uid)
    const click=q.multi?()=>{sel?q.picks.delete(t.uid):q.picks.add(t.uid);q.bulk=0}:()=>{if(!inBank&&held(this))use(this,t);q.uid=t.uid;q.slot=t.slot;q.confirm=0}
    this.action('item'+t.uid,gearName(t),xx,yy,53,53,click,q.multi||chosen!==t&&pick!==t?iTip(p,t,keys):null)
    g.save();if(q.multi&&!sel&&q.picks.size)g.globalAlpha=.55
    this.artIcon(t,xx,yy,53,rarity[t.rank],sel||t===chosen&&!q.multi||t===pick||this.hot(xx,yy,53,53))
    g.restore()
    this.text(t.lv+'',xx+49,yy+47,11,ivory,'right',number,600)
    if(!inBank&&!q.multi)over(this,t,xx,yy,53)
    if(sel){dot(g,xx+12,yy+12,8.5,'#c99d5c');mark(g,'check',xx+12,yy+12,12,'#1a140d',2.6)}
    else if(!inBank&&better(p,t))mark(g,'plus',xx+44,yy+10,11,jade,2.3)
    if(t.lock){dot(g,xx+40,yy+12,8,'#0b0b10');mark(g,'lock',xx+40,yy+12,12,gold)}
    if(!inBank&&p.equip.includes(t.uid)){dot(g,xx+11,yy+42,7.9,'#101410');mark(g,'check',xx+11,yy+42,13,jade,2.3)}
   }else{
    trim(g,xx+.5,yy+.5,52,52,'#36302a','#0e1013',3)
    lozenge(g,xx+26,yy+26,2.1,'#2b2723')
   }
  }
  // Count, pages, sort and multi-select.
  this.text((['背包','仓库','待取'][q.page])+' '+bag.length+(q.page===2?'':' / '+[36,90][q.page]),bx,y+531,14,pale)
  if(pages>1){
   this.iconButton('prevPage','left','上一页',bx+118,y+530,()=>q.offset--,26)
   this.center((q.offset+1)+'/'+pages,bx+146,y+530,13,antique,0,number);this.iconButton('nextPage','right','下一页',bx+174,y+530,()=>q.offset++,26)
  }
  const canSort=q.page===0||inBank&&hub
  this.button('sortPack','整理',bx+197,y+515,66,30,()=>this.gear({op:inBank?'bankSort':'sort'}),false,false,canSort&&q.page!==2,
   {title:'整理',detail:'按部位、品质、等级排好'+(inBank?'仓库':'背包')+'里的装备。'})
  this.button('multi',q.multi?'完成':'多选',bx+271,y+515,66,30,()=>{q.multi=!q.multi;q.picks.clear();q.bulk=0;q.uid=null},q.multi,q.multi,true,
   {title:'多选',detail:'点选多件装备，一次拆解、存取或上锁。'})
  if(inBank){
   this.heading('仓库金币',bx,y+579,336,'同账号所有角色共用')
   mark(g,'coin',bx+8,y+626,17.4,gold);this.text('金币 '+coin(bank?.gold||0),bx+24,y+626,14,gold,'left',number,600,.16,90)
   this.button('goldIn','存入…',bx+124,y+610,100,36,()=>this.app.askAmount('存入仓库','把身上的金币存进仓库，同账号的角色都能取用。',p.gold,n=>this.gear({op:'bankGold',amount:n})),false,false,hub&&p.gold>0)
   this.button('goldOut','取出…',bx+234,y+610,100,36,()=>this.app.askAmount('从仓库取出','从仓库取金币到身上。',bank?.gold||0,n=>this.gear({op:'bankGold',amount:-n})),false,false,hub&&(bank?.gold||0)>0)
  }else{
   // Choose qualities, then break every matching unlocked, unused piece.
   const junk=p.bag.filter(t=>t.page===0&&q.salv.includes(t.rank)&&!protectedBy(p,t)),dustAll=haulText(salvageAll(junk))
   this.heading('按品质拆解',bx,y+579,336,'排除锁定、穿戴及预设装备')
   ranks.forEach((r,j)=>{
    const xx=bx+j*40,on=q.salv.includes(j),hot=this.action('salv'+j,r,xx,y+605,36,32,()=>{q.salv=on?q.salv.filter(v=>v!==j):[...q.salv,j].sort();q.sure=0},{title:'白绿蓝紫橙'[j]+'色 · '+r+'装备',detail:on?'已选中，再点取消':'点选加入一键拆解'})
    trim(g,xx,y+605,36,32,on?rarity[j]:hot?'#8d7350':'#4a3f33',on?rarity[j]+'2e':'#141416',3.5,on?1.4:1)
    this.center('白绿蓝紫橙'[j],xx+18,y+621,either(15,11),on?rarity[j]:dim,0,serif,600,34)
   })
   const risky=junk.some(t=>t.rank>=3),sure=q.sure===junk.length&&junk.length>0
   this.button('salvage',sure?'确认拆解 '+junk.length+' 件':'拆解 '+junk.length+' 件',bx+206,y+604,131,34,()=>{
    if(risky&&!sure){q.sure=junk.length;return}
    this.gear({op:'salvage',ranks:q.salv});q.sure=0
   },sure,false,junk.length>0)
   this.text(sure?'包含紫色或橙色装备，再点一次确认':dustAll?'可得 '+dustAll:'20 级以上的紫色和橙色装备能拆出地方料',bx,y+656,12.6,sure?danger:dim,'left',ui,400,0,336)
  }
  if(q.multi){this.bulkPanel(p,q,bag,inBank,hub,cx,y,keys);return}
  if(pick){
   this.itemCard(p,pick,cx,y,'仓库')
   this.button('withdraw','取入背包',cx,y+504,340,41,()=>{q.uid=null;this.gear({op:'withdraw',uid:pick.uid})},true,false,hub)
   this.text(hub?'同账号角色共享仓库':'仅限在云冠港存取',cx,y+575,13.8,dim,'left',ui,400,0,340)
   return
  }
  if(!chosen){
   this.heading('装备详情',cx,y+119,341)
   this.center(inBank?'选择仓库物品':'选择装备',cx+170,y+338,18,dim)
   return
  }
  const t=chosen,slot=t.slot,rank=t.rank,wear=p.equip.includes(t.uid)
  const current=worn(p,slot)
  if(current&&current!==t)this.compareCard(p,t,current,cx,y,keys)
  else this.itemCard(p,t,cx,y)
  const now=t.up||0,u=now<MAX_UP?upCost(now+1):null,gg=rerollGold(t)
  line(g,[cx,y+397,cx+340,y+397],'#655139',1)
  this.text('强化   +'+now+(u?'  →  +'+(now+1):'  ·  已满级'),cx,y+421,17,gold,'left',serif,600,.5,either(205,212))
  this.text(u?'成功率  '+u[2]+'%':'词条 +'+Math.round((gain(now)-1)*100)+'%',cx+340,y+421,15,u?.[1]?'#ffae62':jade,'right',ui,400,0,either(150,118))
  if(u){
   for(const [j,k] of ['bless','soul'].entries())stone(this,k,cx+j*172,y+436,168,32)
  }else this.text('这件装备已经强化到头了',cx,y+451,14,antique)
  this.button('upgrade',u?'强化':'已满级',cx,y+473,162,40,()=>strike(this,t),true,false,!!u&&t.page===0&&p.bless>=u[0]&&p.soul>=u[1],
   {title:'强化',detail:'+1 到 +6 每次一颗祝福之石，一定成功。+7 到 +9 每次一颗灵魂之石，没成会回到 +'+SAFE_UP+'，装备不会坏。强化等级跟着这件装备走。\n'+auraLine(p),note:'最高 +'+MAX_UP})
  this.button('reroll','洗炼  1 石 · '+gg+' 金',cx+172,y+473,168,40,()=>this.gear({op:'reroll',uid:t.uid}),false,false,p.stone>=1&&p.gold>=gg&&!t.lock,
   {title:'洗炼',detail:'重置额外词条及其数量，保留固定词条。',note:'洗炼石 '+p.stone+' / 1    金币 '+gg})
  this.text(u?.[1]?'没成会回到 +'+SAFE_UP+'，灵魂照扣，装备不会坏。':'强化等级跟着这件装备走。',cx,y+532,13.2,dim,'left',ui,400,0,340)
  const reason=wear?'':wearError(p.hero,level(p),t)
  this.button('equip',wear?'卸下':reason||'装备',cx,y+552,165,39,()=>this.gear({op:'equip',uid:t.uid}),true,false,!reason&&t.page!==2)
  this.button('store',t.page===0?'存入仓库':'取入背包',cx+175,y+552,165,39,()=>{if(t.page===0){q.uid=null;this.gear({op:'deposit',uid:t.uid})}else this.gear({op:'store',uid:t.uid})},false,false,t.page===2||this.frame.zone===8&&!wear&&!t.bind)
  this.button('lock',t.lock?'解锁':'上锁',cx,y+601,97,36,()=>this.gear({op:'lock',uid:t.uid}))
  const lock=protectedBy(p,t)
  this.button('dismantle',lock||(q.confirm===t.uid?'确认拆解':'拆解'),cx+105,y+601,118,36,()=>{
   if(q.confirm===t.uid){this.gear({op:'dismantle',uid:t.uid});q.confirm=0}
   else q.confirm=t.uid
  },q.confirm===t.uid,false,!lock,{title:'拆解',detail:'得到 '+haulText(salvageAll([t]))})
  const sale=q.confirm==='sell'+t.uid,port=this.frame.zone===8
  this.button('sell',port?(sale?'确认':'卖')+' · '+coin(sellGold(t))+' 金':'回港可卖',cx+231,y+601,109,36,()=>{
   if(sale){this.gear({op:'sell',uids:[t.uid]});q.confirm=0}
   else q.confirm='sell'+t.uid
  },sale,false,port&&!lock)
  if(sale||q.confirm===t.uid)this.text(sale?'卖掉后不能买回':'得到 '+haulText(salvageAll([t]))+'，拆解后无法恢复',cx,y+654,13.5,danger)
 }


 /** 打造 on a desktop: which piece, which ore, and what 老铁 asks for it. */
 craftDesk(p,x,y){
  const g=this.g,q=this.inv.make,at=q.at,ore=q.ore??=ores.reduce((a,k)=>p[k]>p[a]?k:a),{lv,list}=craftBill(p,ore),young=level(p)<CRAFT_FROM,port=this.frame.zone===8,a=x+60,b=x+690
  this.divider(b-40,y+103,547)
  this.heading('打哪一件',a,y+119,550,'随机传说，不出套装')
  slotNames.forEach((name,i)=>{
   const X=a+i%4*140,Y=y+160+(i>>2)*132,cur=worn(p,i)
   const on=this.action('make'+i,name,X,Y,120,118,()=>{q.at=i},cur?iTip(p,cur,spellButtons(this.app.settings.control)):null)
   trim(g,X,Y,120,118,i===at?gold:on?'#8d7350':'#4a3f33',i===at?'#4a332266':'#141416',5,i===at?1.8:1)
   if(cur)this.artIcon(cur,X+28,Y+12,64,rarity[cur.rank])
   this.center(name+(cur?.up?' +'+cur.up:''),X+60,Y+97,15.5,i===at?gold:pale,0,serif,600,112)
  })
  this.heading('用哪种料',a,y+452,550,'每种料出在不同的地方')
  ores.forEach((k,i)=>{
   const X=a+i*186,m=materials[k],on=this.action('ore'+i,m.name,X,y+492,176,84,()=>{q.ore=k},{icon:m.icon,title:m.name,detail:m.help})
   trim(g,X,y+492,176,84,k===ore?gold:on?'#8d7350':'#4a3f33',k===ore?'#4a332266':'#141416',5,k===ore?1.8:1)
   this.artIcon(m.icon,X+12,y+506,56)
   this.text(m.name,X+80,y+520,16,k===ore?gold:ivory,'left',serif,600,0,92)
   this.text((p[k]||0)+' / '+CRAFT_ORE,X+80,y+549,15.5,p[k]>=CRAFT_ORE?jade:dim,'left',number,600,0,92)
  })
  this.heading(slotNames[at]+'  ·  '+lv+' 级传说',b,y+119,394,'')
  this.para(ore==='ore3'?'日炎铜能打到你现在的等级，40 级后可以打 40 级的。':'这种料最高打 30 级的装备。40 级的装备要用沉日沙海的日炎铜。',b,y+170,394,15.4,pale,25,ui,3)
  this.para('打出来一定是你能穿的橙色装备，带一条传说特效，可以交易，也可以上拍卖行。',b,y+244,394,15.4,pale,25,ui,3)
  list.forEach(([k,need],i)=>{
   const m=materials[k],have=p[k]||0,Y=y+346+i*52
   this.rect(b,Y-22,394,44,have>=need?'#090b10aa':'#3a141080')
   if(m)this.artIcon(m.icon,b+10,Y-16,32);else mark(g,'coin',b+26,Y,22,gold)
   this.text(m?m.name:'金币',b+56,Y,16,antique);this.text(coin(have)+'  /  '+coin(need),b+380,Y,16,have>=need?ivory:danger,'right',number,600)
  })
  this.text(young?CRAFT_FROM+' 级后可以打造':port?'':'老铁的炉子在云冠港，回城后再打。',b,y+516,14.4,danger,'left',ui,500,0,394)
  this.button('craft','请老铁打造',b,y+546,250,52,()=>this.gear({op:'craft',i:at,ore}),true,false,!young&&port&&canPay(p,list))
  this.button('craftBack','返回行装',b+262,y+546,132,52,()=>{this.inv.make=null})
 }

 /** C: portrait, worn gear and every stat; also shows another player. */
 attributeRows(st){return statRows(st)}
 characterSheet(){
  if(this.app.pad)return drawArmory(this)
  const peek=this.peek,p=peek||this.profile,h=heroes[p.hero-1],st=stats(p),g=this.g
  const {x,y,w}=this.shell(peek?'查看装备':'角色',peek?.name||'',1120,690)
  const ax=x+33,bx=x+372,cx=x+748,keys=spellButtons(this.app.settings.control)
  this.divider(bx-22,y+103,560);this.divider(cx-24,y+103,560)
  // Portrait and who this is.
  trim(g,ax,y+100,300,368,'#6d5a40','#0d0e12',6)
  g.save();cutPath(g,ax+3,y+103,294,362,5);g.clip()
  const model=asModel(this,p)
  if(model)posed(this,p,ax+3,y+103,294,362,326,2);else this.image('hero'+p.hero,ax+3,y+103,294,362,'cover',.5,.16)
  this.rect(ax+3,y+383,294,82,vert(g,y+383,82,'#0d0e1200','#0d0e12e8'));g.restore()
  if(this.app.engine?.scene)this.button('asModel',model?'看立绘':'看模型',ax+204,y+111,84,32,()=>this.asModel=!model)
  this.text(peek?peek.name:p.name||h.name,ax+18,y+420,25,ivory,'left',serif,600,1.4,270,true)
  this.text(h.name+'  ·  '+wayText(p,h)+'  ·  '+armorOf(p.hero)+'   /   '+st.lv+' 级',ax+18,y+449,14.2,antique,'left',ui,400,0,270,true)
  const lv=st.lv,lo=required(lv),hi=required(lv+1),part=full(p)?1:clamp((p.xp-lo)/Math.max(1,hi-lo),0,1)
  this.text(full(p)?level(p)<LEVEL_CAP?'有月卡才能继续升级':'已满级':'经验  '+Math.floor(p.xp-lo)+' / '+(hi-lo),ax,y+495,13.4,dim)
  this.rect(ax,y+507,300,5,'#3a332a');this.rect(ax,y+507,300*part,5,'#c9a55f')
  this.heading('技能等级',ax,y+545,300,'')
  const names=spellButtons(this.app.settings.control)
  for(let j=0;j<4;j++){
   const xx=ax+j*78,n=st.pts[j]+1
   this.text(names[j],xx,y+584,14,dim,'left',number,600)
   this.text('Lv '+n+(st.skill[j]?' +'+st.skill[j]:''),xx+17,y+584,st.skill[j]?13.4:15,n>1||st.skill[j]?jade:pale,'left',number,500,0,58)
  }
  if(!peek)this.text('未分配技能点  '+pointsLeft(p),ax,y+620,13.4,pointsLeft(p)>0?gold:faint)
  else if(!peek.bot&&!peek.away&&this.app.online)this.button('askTrade','请求交易',ax,y+612,150,40,()=>this.app.send({op:'trade',act:'ask',id:peek.id}))
  // Worn gear.
  this.heading('已装备',bx,y+117,330,'')
  this.text('装备评分  '+scoreOf(slots(p),p.inlay),bx+330,y+117,15.5,gold,'right',number,600,.3)
  for(let i=0;i<7;i++){
   const b=worn(p,i),yy=y+150+i*62
   const on=this.action('look'+i,slotNames[i],bx,yy,330,56,()=>this.lookSlot=this.lookSlot===i?null:i,this.lookSlot===i?null:iTip(p,b,keys,!peek),!!b)
   if(on)this.rect(bx,yy,330,56,horiz(g,bx,330,'#68513342','#16151211'))
   if(b){this.artIcon(b,bx+2,yy+3,50,rarity[b.rank],on);this.text(b.lv+'',bx+46,yy+49,11,ivory,'right',number,600)}
   else{trim(g,bx+2,yy+3,50,50,'#594b3a','#151418',4)}
   this.text(b?gearName(b):'空位',bx+66,yy+22,16,b?rarity[b.rank]:dust,'left',serif,600,.3,200)
   this.text(slotNames[i]+(b?'  ·  '+ranks[b.rank]+'  ·  '+b.lv+' 级':''),bx+66,yy+44,12.8,dim,'left',ui,400,0,200)
   if(b?.up)this.text('+'+b.up,bx+326,yy+30,16,gold,'right',number,600)
  }
  const sets=SETS.map((q,k)=>[q,slots(p).filter(a=>a?.set===k).length]).filter(([,n])=>n)
  for(const [j,[q,n]] of sets.entries()){
   const yy=y+600+j*42
   this.text('「'+q.name+'」 '+n+' / 4',bx,yy,14.4,gold,'left',ui,500)
   this.text((n>=2?'✓ ':'')+'2 件 '+q.two+'   '+(n>=4?'✓ ':'')+'4 件 特效',bx+120,yy,13,n>=2?jade:dim,'left',ui,400,0,210)
  }
  if(!sets.length)this.text('未激活套装',bx,y+604,13.4,faint)
  const selected=this.lookSlot!=null&&worn(p,this.lookSlot)
  if(selected){
   this.itemCard(p,selected,cx,y)
   this.button('returnStats','返回属性',cx,y+546,155,51,()=>this.lookSlot=null)
   if(!peek)this.button('viewBag','前往行装',cx+168,y+546,171,51,()=>{this.open('bag');this.inv.uid=selected.uid},true)
   return
  }
  this.heading('属性',cx,y+117,338,'')
  for(let [i,[k,v,id,src,off,use]] of statRows(st).entries()){
   const yy=y+157+i*25.4
   this.action('row'+id,k,cx-4,yy-16,346,24,null,{title:k+'  '+v,detail:STAT_HELP[id]||STAT_HELP[id.slice(0,2)]||'',note:src},false)
   const hot=this.hot(cx-4,yy-16,346,24)
   if(hot)this.rect(cx-4,yy-16,346,24,horiz(g,cx,346,'#68513330','#16151200'))
   this.text(k,cx,yy,14.2,hot?gold:use?jade:antique)
   this.text(String(v),cx+338,yy,15,use?jade:ivory,'right',number,500,0,180)
  }
 }
 /** Trading with one player: my backpack, my offer, their offer. */
 tradePanel(){
  const f=this.frame,tr=f.trade,p=this.profile,g=this.g
  if(!tr){this.close();return}
  if(this.app.pad)return tradePage(this,tr)
  const {x,y,w}=this.shell('交易','交易对象   '+tr.other.name,1120,690)
  const ax=x+33,bx=x+430,cx=x+790,keys=spellButtons(this.app.settings.control),send=c=>this.app.send({op:'trade',...c})
  this.divider(bx-30,y+103,560);this.divider(cx-30,y+103,560)
  this.currency(p,x+w-265,y+40)
  const offered=new Set(tr.mine.items.map(t=>t.uid))
  const pack=p.bag.filter(t=>t.page===0&&!t.bind&&!p.equip.includes(t.uid)&&!t.lock)
  this.heading('背包',ax,y+117,348,'穿戴、上锁、绑定或预设中不可交易')
  for(let i=0;i<36;i++){
   const xx=ax+(i%6)*58,yy=y+152+(i/6|0)*59,t=pack[i]
   if(!t){trim(g,xx+.5,yy+.5,52,52,'#36302a','#0e1013',3);continue}
   const on=this.action('tp'+t.uid,gearName(t),xx,yy,53,53,()=>send({act:'put',uid:t.uid}),iTip(p,t,keys))
   g.save();if(offered.has(t.uid))g.globalAlpha=.35
   this.artIcon(t,xx,yy,53,rarity[t.rank],on);this.text(t.lv+'',xx+49,yy+47,11,ivory,'right',number,600);g.restore()
  }
  this.text('双方确认后完成交易',ax,y+531,13.4,dim)
  const side=(o,X,title,mine)=>{
   this.heading(title,X,y+117,300,o.ok?'已确认':o.lock?'已锁定':'未锁定')
   for(let i=0;i<8;i++){
    const xx=X+(i%4)*74,yy=y+152+(i>>2)*74,t=o.items[i]
    if(!t){trim(g,xx+.5,yy+.5,64,64,o.lock?'#6d5a40':'#36302a','#0e1013',3);continue}
    const on=this.action((mine?'tm':'tt')+i,gearName(t),xx,yy,64,64,mine?()=>send({act:'put',uid:t.uid}):null,iTip(p,t,keys,!mine),mine)
    this.artIcon(t,xx,yy,64,rarity[t.rank],on);this.text(t.lv+'',xx+59,yy+58,11.5,ivory,'right',number,600)
   }
   mark(g,'coin',X+9,y+330,19,gold);this.text('金币  '+coin(o.gold),X+26,y+330,21,gold,'left',number,600,.2,200)
   MATS.filter(k=>o.mats?.[k]).forEach((k,i)=>{this.artIcon(materials[k].icon,X+i*46,y+346,26);this.text(o.mats[k],X+i*46+27,y+362,12,ivory,'left',number,600)})
   if(o.lock)this.text(o.ok?'✓ 已确认交易':'✓ 已锁定，等待确认',X,y+388,15,o.ok?jade:gold,'left',ui,500)
  }
  side(tr.mine,bx,'我给出',true);side(tr.theirs,cx,tr.other.name+' 给出',false)
  // Gold steps for my side.
  const put=tr.mine.gold
  for(const [j,[label,v]] of [['-100',put-100],['+100',put+100],['+1000',put+1000],['全部',p.gold],['清零',0]].entries())
   this.button('tg'+j,label,bx+j*55,y+400,50,32,()=>send({act:'gold',amount:v}),false,false,v>=0&&v<=p.gold&&v!==put)
  this.button('tgAsk','输入…',bx+275,y+400,58,32,()=>this.app.askAmount('交易金币','放上交易栏的金币数量，对方锁定前可以随时修改。',p.gold,n=>send({act:'gold',amount:n}),put||''),false,false,p.gold>0)
  MATS.forEach((k,i)=>{
   const X=bx+i*47,n=tr.mine.mats?.[k]||0,on=this.action('tk'+k,materials[k].name,X,y+442,42,42,()=>n?send({act:'mat',k,n:0}):this.app.askAmount('放入 '+materials[k].name,'背包里有 '+(p[k]||0)+' 个',p[k]||0,n=>send({act:'mat',k,n}),'',{label:'数量',quick:[1,5,10].filter(n=>n<p[k]).concat(p[k]||0),none:'没有这种材料'}),{title:materials[k].name,line:'背包里有 '+(p[k]||0)+' 个',note:n?'点击取回':'点击放入'})
   this.artIcon(materials[k].icon,X,y+442,42,n?gold:undefined,on);this.text(p[k]||0,X+39,y+477,11.5,ivory,'right',number,600)
  })
  const both=tr.mine.lock&&tr.theirs.lock
  this.para('先放好物品和金币，点「锁定」。任何一边改动都会解除双方锁定。两边都锁定后，再各自点「确认交易」。',bx,y+502,325,14,pale,22,ui,4)
  this.button('tradeLock',tr.mine.lock?'已锁定':'锁定',bx,y+560,160,44,()=>send({act:'lock'}),!tr.mine.lock,false,!tr.mine.lock)
  this.button('tradeOk',tr.mine.ok?'等待对方确认':'确认交易',bx+172,y+560,200,44,()=>send({act:'confirm'}),both&&!tr.mine.ok,false,both&&!tr.mine.ok)
  this.button('tradeCancel','取消交易',bx+384,y+560,150,44,()=>send({act:'cancel'}))
 }
 skillBook(){
  if(this.app.pad)return skillPage(this)
  const p=this.profile,g=this.g,h=heroes[p.hero-1],me=this.frame.me,q=this.sheet,keys=spellButtons(this.app.settings.control)
  const training=q.trial,book=q.ids,has=k=>training||h.skills.some(s=>s.id===k)||studied(p,k)
  const {x,y,w}=this.shell(training?'演武场':'招式书',training?'可试用全部研修招式，离港时恢复原配装':'技能配置',1144,701)
  const a=x+37,b=x+715,rw=393
  if(training)signaturePair(this,h,x+w-298,y+17,190,45)
  this.divider(b-26,y+101,567)
  const left=pointsLeft(p),st=stats(p)
  if(!training&&talentsOn(this)){const n=talentsWait(this,p);this.button('toTalents','天赋'+(n?'  ·  可点 '+n:''),x+w-300,y+24,190,40,()=>this.open('talents'),true)}
  if(!training&&STYLES[p.hero])this.button('toStyles',either('流派 · ','Style · ')+tr(styleName(p.hero,styleOfSave(p))),x+w-(talentsOn(this)?510:300),y+24,190,40,()=>this.open('styles'),true)
  this.heading(h.name+'的招式',a,y+110,617,training?'前三格保留至少一招本职技能':'技能点 剩余 '+left+'   ·   每级伤害 +'+Math.round(SKILL_STEP*100)+'%  冷却 −'+Math.round(SKILL_CD*100)+'%')
  const entries=book.map(k=>skills[k]).concat([h.passiveSkill]),gap=124,early=s=>!training&&level(p)<ownLv(s.id)?ownLv(s.id)+' 级学会':''
  for(let [j,s] of entries.entries()){
   const l=a+j*gap+(j>3?21:0),ay=y+149,active=q.i===j
   const on=this.action('slot'+j,s.name,l,ay,97,97,()=>{if(j<4)q.i=j;q.view=s.id},null)
   if(active)this.rect(l-7,ay-6,110,144,vert(this.g,ay,138,'#ae753839','#8f613317','#a5723000'))
   this.artIcon(s.icon,l+14,ay,67,active?gold:faint,on||active)
   this.keyTag(l+47,ay+64,j>3?36:23,j>3?'被动':keys[j],active)
   this.center(s.name,l+47,ay+97,15.4,active?gold:pale,.2,serif,600,gap-6)
   if(j<4&&!training){
    const lv=p.pts[j]+1,max=SKILL_CAP[j]+1,bonus=st.skill[j]
    this.center(early(s)||'Lv '+lv+' / '+max+(bonus?'  +'+bonus:''),l+40,ay+121,13,lv>1||bonus?jade:dim,0,number,500)
    if(left>0&&p.pts[j]<SKILL_CAP[j])this.button('up'+j,'+',l+78,ay+108,26,25,()=>this.gear({op:'skillUp',i:j}),false,false,true,
     {title:'升级 '+keys[j]+' 栏技能',detail:'这一栏的技能 +1 级：伤害、治疗、护盾 +'+Math.round(SKILL_STEP*100)+'%，冷却 −'+Math.round(SKILL_CD*100)+'%。换技能时等级留在栏位上。',note:'剩余 '+left+' 点'})
   }
  }
  this.divider(a+494,y+151,108)
  this.heading('本职招式',a,y+294,617,'选中两招互换')
  const put=s=>{
   q.view=s.id
   if(!has(s.id))return
   let j=q.i,i=book.indexOf(s.id)
   if((s.id===h.skills[3].id||s.slot==='终极')&&j!==3){j=q.i=3}
   else if(!(s.id===h.skills[3].id||s.slot==='终极')&&j===3)j=q.i=0
   if(i!==-1)book[i]=book[j]
   book[j]=s.id
  }
  const kin=[...h.skills,...mastery(h,this.app.scout||training)],wide=kin.length>4?131:158
  const tile=(s,i,xx,yy,number,w=158)=>{
   let at=book.indexOf(s.id),inUse=at>=0,open=has(s.id)
   const point=this.action('learn'+s.id,s.name,xx,yy,w-11,60,()=>put(s))
   if(q.view===s.id||point)this.rect(xx-3,yy-3,w-10,66,horiz(g,xx,w-10,'#8f653350','#80704413'))
   this.artIcon(s.icon,xx,yy+1,54,inUse?gold:faint,point||s.id===q.view)
   const locked=!open
   if(locked){this.rect(xx+2,yy+3,50,50,'#0c0d14a1');mark(g,'lock',xx+27,yy+28,20,ivory)}
   const markText=s.slot==='终极'||s.id===h.skills[3].id?'终极':number===1?'本职':'研修'
   // A narrow card gives a two-word name two rows.
   const rows=english()&&w<150?this.lines(s.name,w-72,13.6,serif,600).slice(0,2):[s.name],two=rows.length>1
   rows.forEach((row,i)=>this.text(row,xx+64,yy+(two?8:15)+i*16,two?13.6:16,locked?dim:ivory,'left',serif,600,.08,w-73))
   this.text(inUse?'已装  '+keys[at]:locked?studyHint(p,s.id):markText,xx+64,yy+(two?46:41),13.2,inUse?jade:dim)
  }
  kin.forEach((s,j)=>tile(s,j,a+j*wide,y+331,1,wide))
  this.heading('职业研修',a,y+428,617,training?'演武场试用':h.role+'  ·  随等级解锁')
  learned.filter(s=>training||h.electives.includes(s.id)||studied(p,s.id)).forEach((s,j)=>tile(s,j,a+(j%4)*158,y+468+(j>>2)*75,2))
  const valid=legal(p,p.hero,book,training),current=active(p)
  this.button('initial','恢复本职',a,y+625,132,42,()=>{q.ids=ownSkills(p.hero);q.i=0;q.view=q.ids[0]})
  if(training||me.loan)this.button('endLoan','结束试招',a+141,y+625,123,42,()=>{this.gear({op:'endLoan'});this.close()})
  else if(this.frame.zone===8)this.button('borrow','试用全部',a+141,y+625,123,42,()=>this.open('practice'))
  if(!training){
   const cost=resetCost(p),hub=this.frame.zone===8
   this.button('resetPts','重置技能点',a+273,y+625,123,42,()=>this.gear({op:'skillReset'}),false,false,hub&&p.pts.some(Boolean)&&p.gold>=cost,
    {title:'重置技能点',detail:'返还全部技能点，可以重新分配。',note:(hub?'':'只能在云冠港的记忆馆重置  ·  ')+cost+' 金'})
  }
  this.button('bind',q.locked?'本局招式':valid?training?'带去试招':'确认装配':'需保留本职招式',a+405,y+625,211,42,()=>{
   this.gear({op:training?'loan':'book',ids:q.ids.slice()})
   if(training)this.close()
  },true,false,valid&&!q.locked)
  const s=skills[q.view]||entries[0]
  this.artIcon(s.icon,b,y+103,66,gold)
  this.text(s.name,b+84,y+119,23.2,ivory,'left',serif,600,1.3,rw-84)
  this.text(s.slot==='被动'?'英雄被动   ·   不可替换':((s.id===h.skills[3].id||s.slot==='终极')?'终极技能':'普通技能')+'    /    '+s.cd+' 秒冷却',b+84,y+154,14.4,jade)
  this.para(told(p,s),b,y+204,rw,16.4,pale,25,ui,5)
  this.text(s.id==='T01'?(q.locked?'本局招式':'演武场试用'):s.tag?studyHint(p,s.id)+'  ·  '+s.tag:s.id===h.mastery?.id?'专属   /   '+studyHint(p,s.id):'本职   /   '+(early(s)||wayText(p,h)),b,y+351,16.4,gold,'left',serif,600,1)
  this.text(s.tag?'职业研修按等级开放，演武场可以试用全部招式。':s.why,b,y+380,14.2,dim,'left',ui,400,0,rw)
  if(!training){
   this.heading('装备与招式预设',b,y+431,rw,level(p)<20?'20 级解锁':'保存已生效的配置')
   for(let j=0;j<2;j++){
    const yy=y+468+j*71,item=p.sets[p.hero-1][j],ok=level(p)>=20
    this.text(j?'队伍':'独行',b,yy+20,15.7,antique,'left',serif,600)
    if(!item)this.text('未保存',b+53,yy+20,13.5,dim)
    else for(let i=0;i<4;i++)this.artIcon(skills[item.ids[i]].icon,b+47+i*32,yy+5,32)
    this.button('saveSet'+j,item?'覆盖':'保存',b+191,yy,61,35,()=>this.gear({op:'preset',i:j}),false,false,ok)
    this.button('loadSet'+j,'使用',b+261,yy,61,35,()=>{this.gear({op:'load',i:j});q.ids=[...item.ids];q.view=q.ids[0];q.i=0},false,false,ok&&!!item)
    this.button('clearSet'+j,'清除',b+331,yy,61,35,()=>this.gear({op:'clear',i:j}),false,false,ok&&!!item)
   }
  }else this.para('训练场的假人会持续恢复生命。试用期间不改写冒险存档。可以尝试下方两套搭配，再根据手感调整。',b,y+450,rw,16,pale,28)
  for(let [j,t] of h.builds.entries()){
   const usable=t.ids.every(has)
   this.button('suggest'+j,t.name,b+j*201,y+625,191,42,()=>{q.ids=t.ids.slice();q.view=q.ids[0];q.i=0},false,false,usable,
    {title:'推荐 · '+t.name,line:t.ids.map(k=>skills[k].name).join(' / '),detail:t.idea,note:usable?'确认后生效':'尚缺 '+t.ids.filter(k=>!has(k)).map(k=>skills[k].name).join('、')})
  }
 }
}
const signed=n=>(n>0?'+':'')+n
