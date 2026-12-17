import {HUD} from './hud.js'
import {skillHelp,spellButtons} from './atlas.js'
import {ivory,antique,gold,dust,dim,faint,pale,danger,jade,serif,latin,ui,number,vert,horiz,emblem,sides,trim,cutPath,mark,score,timer,gild,coin} from './base.js'
import {path,poly,arc,star,shade,glowAt,makeCanvas,tau,PI,sin,cos,px,wrap,line,lozenge,dot} from '../ink.js'
import {heroes,skills,learned,clamp,code,lerp,dst,dungeons,items,named,qualities,upgrade,slotstats,affix} from '../core.js'
import {level,required,gearName,rarity,gearIcon,values,findItem,worn,powerLabel,ranks,slotNames,protectedBy,stats,legal,active,ownSkills,itemLevel,gain,MAX_UP,UP_STEP,upCost,salvageDust} from '../loot.js'
import {zones,nav,regions,routes,levels} from '../world.js'

const iTip=(p,t)=>t?{icon:gearIcon(t),title:gearName(t),line:ranks[t.rank]+' / '+slotNames[t.slot]+(t.lock?'  ·  已上锁':''),detail:named[t.key]?.detail||powerLabel(p,t),note:t.aff>=0?affix[t.aff][0]+' +'+Math.round(affix[t.aff][1]*100)+'%':undefined}:null

export class Sheets extends HUD {
 shell(title,sub,w=1090,h=677){
  const g=this.g,x=Math.round((this.W-w)/2),y=Math.round((this.H-h)/2)
  this.rect(0,0,this.W,this.H,'#04060996')
  g.save();g.shadowColor='#000d';g.shadowBlur=48;g.shadowOffsetY=10
  trim(g,x-1,y-1,w+2,h+2,'#0d0a09','#101014',10);g.restore()
  trim(g,x,y,w,h,vert(g,y,h,'#b79a6c','#403a34','#766347'),vert(g,y,h,'#1d1b1b','#101418','#101115','#181619'),9,1.31)
  trim(g,x+5,y+5,w-10,h-10,'#4e4131',null,6,.84)
  g.save();cutPath(g,x+6,y+6,w-12,h-12,6);g.clip()
  g.globalAlpha=.099;this.image('surface3',x,y,w,h)
  g.globalAlpha=.96;glowAt(g,'#43321f',x+208,y+3,w*.46,.28,h*.45)
  g.restore()
  sides(g,x,y,w,h)
  line(g,[x+26,y+76,x+w-26,y+76],horiz(g,x+15,w-30,'#b79a6b','#625139','#796446'),.87)
  this.text(title,x+35,y+40,26.5,ivory,'left',serif,600,3.46)
  if(sub)this.text(sub,x+63+title.length*30,y+43,14.2,antique,'left',ui,400,.37,w-title.length*30-144)
  this.iconButton('close','close','返回',x+w-38,y+39,()=>this.back(),42)
  return this.bounds={x,y,w,h}
 }
 divider(x,y,h){line(this.g,[x,y,x,y+h],vert(this.g,y,h,'#524532','#776244','#40382d'),.82)}
 heading(title,x,y,w,ref){
  this.text(title,x,y,18.75,gold,'left',serif,600,1.4,w-10)
  if(ref)this.text(ref,x+w,y,13,dim,'right',ui,400,.18,w-140)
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
 currency(p,x,y){
  mark(this.g,'coin',x,y,17.4,gold);this.text(coin(p.gold),x+15,y,15.7,gold,'left',number,600,.16,77)
  mark(this.g,'star',x+106,y,16.5,jade);this.text(coin(p.dust),x+122,y,15.7,jade,'left',number,600,.16,68)
 }
 gear(action){this.app.send({op:'gear',action})}
 inventory(){
  const p=this.profile,me=this.frame.me,h=heroes[p.hero-1]
  const {x,y,w}=this.shell('行装','装备、强化与随身仓库',1144,681)
  const g=this.g,q=this.inv
  this.currency(p,x+w-265,y+40)
  const ax=x+33,bx=x+373,cx=x+765
  this.divider(bx-21,y+103,547);this.divider(cx-19,y+103,547)
  const st=stats(p)
  this.artIcon('face'+p.hero,ax,y+105,69,'#8b6c42')
  this.text(h.name,ax+84,y+122,25,ivory,'left',serif,600,1.76)
  this.text(h.role+'   /   '+st.lv+' 级',ax+84,y+156,14,antique)
  this.button('change','换人',ax+230,y+117,71,32,()=>this.changeHero())
  const statsList=[['生命',st.hp],['威力',coin(st.power)],['暴击',Math.round(st.crit*100)+'%'],['急速',Math.round(st.haste*100)+'%'],['步速',Math.round(st.pace*100)+'%'],['灵光',Math.round(st.heal*100)+'%']]
  for(let [i,[k,v]] of statsList.entries()){
   let xx=ax+i%2*158,yy=y+207+27*(i>>1)
   this.text(k,xx,yy,14.4,dim);this.text(v,xx+138,yy,16.4,ivory,'right',number,500)
  }
  this.heading('已装备',ax,y+304,301,'强化随部位保留')
  const chosen=findItem(p,q.uid)
  for(let i=0;i<7;i++){
   const b=worn(p,i),xx=i===6?ax:ax+(i%2)*156,yy=y+344+(i>>1)*70
   const on=this.action('worn'+i,slotNames[i],xx,yy,149,55,()=>{q.slot=i;q.uid=b?.uid;q.forge=false;q.confirm=0},iTip(p,b))
   if(b)this.artIcon(gearIcon(b),xx,yy,50,rarity[b.rank],chosen===b||on)
   else{
    trim(g,xx,yy,50,50,on?gold:'#594b3a','#151418',4)
    mark(g,i===6?'star':'plus',xx+25,yy+25,19,faint)
   }
   this.text(slotNames[i]+(p.up[i]?' +'+p.up[i]:''),xx+58,yy+13,13.5,dim)
   this.text(b?gearName(b):i===6?'团队本掉落':'空位',xx+58,yy+35,14.8,b?rarity[b.rank]:dust,'left',serif,600,.17,91)
   if(b&&i<6)this.text(itemLevel(b)+'',xx+44,yy+47,11,ivory,'right',number,600)
  }
  this.button('wishPanel','装备心愿',ax+159,y+563,144,36,()=>this.open('wish'))
  this.text('打怪掉的装备带等级，越新越强；强化留在栏位上。',ax,y+637,12.65,dim,'left',ui,400,0,305)
  this.tabRow(['背包','仓库','待取'],q.page,bx,y+97,345,j=>{q.page=j;q.offset=0;q.uid=null},'pack')
  const bag=p.bag.filter(t=>t.page===q.page)
  const per=36,pages=Math.max(1,Math.ceil(bag.length/per));q.offset=clamp(q.offset,0,pages-1)
  for(let i=0;i<per;i++){
   const xx=bx+(i%6)*58,yy=y+152+(i/6|0)*59
   const t=bag[i+q.offset*per]
   if(t){
    const on=this.action('item'+t.uid,gearName(t),xx,yy,53,53,()=>{q.uid=t.uid;q.slot=t.slot;q.forge=false;q.confirm=0},chosen!==t?iTip(p,t):null)
    this.artIcon(gearIcon(t),xx,yy,53,rarity[t.rank],t===chosen||on)
    if(t.slot<6)this.text(itemLevel(t)+'',xx+49,yy+47,11,ivory,'right',number,600)
    if(t.slot<6&&!p.equip.includes(t.uid)&&(gain(p,t)[0]>.05||gain(p,t)[0]>=0&&gain(p,t)[1]>.5))mark(g,'plus',xx+44,yy+10,11,jade,2.3)
    if(t.lock){dot(g,xx+40,yy+12,8,'#0b0b10');mark(g,'lock',xx+40,yy+12,12,gold)}
    if(p.equip.includes(t.uid)){dot(g,xx+11,yy+42,7.9,'#101410');mark(g,'check',xx+11,yy+42,13,jade,2.3)}
   }else{
    trim(g,xx+.5,yy+.5,52,52,'#36302a','#0e1013',3)
    lozenge(g,xx+26,yy+26,2.1,'#2b2723')
   }
  }
  this.text((['背包','仓库','待取区'][q.page])+'   '+bag.length+(q.page===2?'':' / '+[36,90][q.page]),bx,y+531,14.2,pale)
  if(pages>1){
   this.iconButton('prevPage','left','上一页',bx+227,y+530,()=>q.offset--,28)
   this.center((q.offset+1)+' / '+pages,bx+270,y+530,13.6,antique,0,number);this.iconButton('nextPage','right','下一页',bx+316,y+530,()=>q.offset++,28)
  }
  this.heading('拆解返还',bx,y+579,336,'装备、上锁、预设受保护')
  this.button('salvage','一键拆解白、蓝装备',bx,y+610,230,36,()=>this.gear({op:'salvage'}))
  this.text('白 1 · 蓝 2 · 紫 4 · 橙 6',bx+240,y+628,12.6,dim)
  if(!chosen){
   this.heading('铸匠的桌面',cx,y+119,341)
   this.para('选择左侧的装备或背包中的物品，查看数值、替换装备、强化部位，或改变一条属性。',cx,y+179,339,16,pale,28)
   this.image('g13',cx+103,y+290,124,124)
   this.center('两种圣物各有独立保底',cx+167,y+460,18,gold,1)
   this.para('首通传承招式，满级回访追求传说装备。指定心愿可以跨同一掉落池中的副本累计。',cx,y+503,336,15.4,dim,25)
   this.button('wishes','查看心愿',cx,y+595,342,42,()=>this.open('wish'),true)
   return
  }
  const t=chosen,slot=t.slot,rank=t.rank,col=rarity[rank],wear=p.equip.includes(t.uid),it=named[t.key]
  this.artIcon(gearIcon(t),cx,y+105,77,col)
  this.text(gearName(t),cx+96,y+124,23.7,col,'left',serif,600,.7,212)
  this.text(ranks[rank]+'  ·  '+slotNames[slot]+(slot<6?'  ·  '+itemLevel(t)+' 级':'')+(wear?'   /   正在使用':''),cx+96,y+161,14,antique)
  this.text(powerLabel(p,t)||(it?.tag||'共鸣圣物'),cx,y+215,17.3,ivory,'left',ui,500,0,335)
  if(t.aff>=0)this.text(affix[t.aff][0]+'  +'+(affix[t.aff][1]*100).toFixed(0)+'%',cx,y+244,15.6,jade)
  if(it){
   this.para(it.detail,cx,y+283,341,15.6,antique,24,ui,3)
   this.text('触发   /   '+it.cd,cx,y+356,13.4,dim)
  }else{
   const current=worn(p,slot)
   if(current&&current!==t){
    const cur=values(p,current),next=values(p,t),diff=next.map((n,i)=>+(n-cur[i]).toFixed(2))
    this.text('对比已穿戴的'+gearName(current),cx,y+289,15.1,pale)
    this.text('威力 '+signed(diff[0])+'   ·   生命 '+signed(diff[1]),cx,y+318,15.1,diff.some(v=>v<0)?danger:jade)
   }else this.para('同部位更换装备时，现有强化等级会保留。史诗和传说物品可重铸词条。',cx,y+281,336,15.1,dim,25)
  }
  if(q.forge){
   this.heading('重铸词条',cx,y+401,340,'一次指定，消耗 240 金和 16 星尘')
   for(let [j,a] of affix.entries()){
    const xx=cx+(j%2)*174,yy=y+442+(j>>1)*47
    this.button('aff'+j,a[0]+'  +'+Math.round(a[1]*100)+'%',xx,yy,166,38,()=>{q.forge=false;this.gear({op:'reforge',uid:t.uid,i:j})},false,false,j!==t.aff&&p.gold>=240&&p.dust>=16)
   }
   this.button('endAff','返回装备',cx,y+580,340,43,()=>q.forge=false)
   return
  }
  if(slot<6){
   const u=p.up[slot]<MAX_UP?upCost(p.up[slot]+1):null
   this.heading(slotNames[slot]+'栏  +'+p.up[slot]+' / '+MAX_UP,cx,y+397,340,'每级 +'+Math.round(UP_STEP*100)+'% 威力和生命')
   const text=u?'强化  ·  '+u[0]+' 金  '+u[1]+' 星尘':'强化上限'
   this.button('upgrade',text,cx,y+436,218,38,()=>this.gear({op:'upgrade',i:slot}),false,false,!!u&&p.gold>=u[0]&&p.dust>=u[1])
   this.button('reforge','重铸',cx+227,y+436,113,38,()=>q.forge=true,false,false,t.aff>=0)
  }
  this.button('equip',wear?'卸下':'装备',cx,y+504,165,41,()=>this.gear({op:'equip',uid:t.uid}),true,false,t.page!==2)
  this.button('store',t.page===0?'存入仓库':'取入背包',cx+175,y+504,165,41,()=>this.gear({op:'store',uid:t.uid}))
  this.button('lock',t.lock?'解锁':'上锁',cx,y+557,97,36,()=>this.gear({op:'lock',uid:t.uid}),false,false,rank!==4)
  const lock=protectedBy(p,t),dustAmount=salvageDust[rank]||0
  this.button('dismantle',lock||((q.confirm===t.uid?'确认拆解':'拆解')+' · '+dustAmount+' 星尘'),cx+108,y+557,232,36,()=>{
   if(q.confirm===t.uid){this.gear({op:'dismantle',uid:t.uid});q.confirm=0}
   else q.confirm=t.uid
  },q.confirm===t.uid,false,!lock&&rank!==4)
  this.text(rank===4?'重复圣物自动变成 12 星尘。':q.confirm===t.uid?'再次点击确认，物品将永久消失。':'再次选择装备可取消拆解确认。',cx,y+629,13.8,q.confirm===t.uid?danger:dim)
 }
 wishes(){
  const p=this.profile,{x,y,w}=this.shell('收藏心愿','第 8 胜保证掉落指定传说，同池更换目标保留进度',1030,645)
  const g=this.g
  for(let pool=0;pool<2;pool++){
   const a=x+36+pool*495
   this.heading((pool?'暮星':'潮钟')+'  /  '+dungeons[pool].name+'、'+dungeons[pool+2].name,a,y+113,455,'未中 '+p.pity[pool]+' / 7')
   const selected=named[p.wish[pool]]
   for(let i=0;i<6;i++){
    const idx=pool*6+i,q=items[idx],xx=a+(i%2)*229,yy=y+153+(i>>1)*74
    const active=q===selected,on=this.action('wish'+idx,q.name,xx,yy,220,66,()=>this.gear({op:'wish',i:idx}),{title:q.name,icon:q.icon,line:q.slot+'  ·  '+q.cd,detail:q.detail})
    if(active||on)this.rect(xx,yy,218,64,horiz(g,xx,218,'#77542e66','#201e1a50'))
    this.artIcon(q.icon,xx+5,yy+6,52,rarity[3],active||on)
    this.text(q.name,xx+68,yy+20,16.7,active?gold:ivory,'left',serif,600,.9)
    this.text(q.slot+(active?'  ·  当前心愿':''),xx+68,yy+45,13.2,active?jade:dim)
   }
   this.para(selected.detail,a+4,y+399,431,15.7,pale,23,ui,3)
   const relic=items[12+pool]
   line(g,[a,y+470,a+446,y+470],faint,.84)
   this.artIcon(relic.icon,a+4,y+492,61,gold)
   this.text(relic.name,a+80,y+507,20,gold,'left',serif,600,1)
   this.text(dungeons[pool+2].name+'  ·  额外 '+(pool?10:8)+'%  ·  '+p.relicPity[pool]+' / 12',a+80,y+538,14.7,jade)
  }
  this.divider(x+w/2,y+95,474)
  this.center('满级传说掉率   单人 25%   /   多人 55%      独立圣物第 12 胜保底，演练不产出',x+w*.5,y+604,15.4,antique,.8)
 }

 skillBook(){
  const p=this.profile,g=this.g,h=heroes[p.hero-1],me=this.frame.me,q=this.sheet,keys=spellButtons(this.app.settings.control)
  const training=q.trial,book=q.ids,has=k=>training||h.skills.some(s=>s.id===k)||p.learn.includes(k)
  const {x,y,w}=this.shell(training?'演武场':'招式书',training?'可试用全部传承招式，离港时恢复原配装':'先选技能栏中的位置，再从下方选招，确认后生效',1144,701)
  const a=x+37,b=x+715,rw=393
  this.divider(b-26,y+101,567)
  this.heading(h.name+'的招式',a,y+110,617,'前三格保留至少一招本职技能')
  const entries=book.map(k=>skills[k]).concat([h.passiveSkill])
  for(let [j,s] of entries.entries()){
   const l=a+j*124+(j===4?21:0),ay=y+149,active=q.i===j
   const on=this.action('slot'+j,s.name,l,ay,97,97,()=>{if(j!==4)q.i=j;q.view=s.id},null)
   this.artIcon(s.icon,l+14,ay,67,active?gold:faint,on||active)
   this.keyTag(l+47,ay+64,j===4?36:23,j===4?'被动':keys[j],active)
   this.center(s.name,l+47,ay+97,15.4,active?gold:pale,.2,serif,600,108)
  }
  this.divider(a+494,y+151,108)
  this.heading('本职招式',a,y+294,617,'点击已装配的技能可交换位置')
  const put=s=>{
   q.view=s.id
   if(!has(s.id))return
   let j=q.i,i=book.indexOf(s.id)
   if((s.id===h.skills[3].id||s.slot==='终极')&&j!==3){j=q.i=3}
   else if(!(s.id===h.skills[3].id||s.slot==='终极')&&j===3)j=q.i=0
   if(i!==-1)book[i]=book[j]
   book[j]=s.id
  }
  const tile=(s,i,xx,yy,number)=>{
   let at=book.indexOf(s.id),inUse=at>=0,open=has(s.id)
   const point=this.action('learn'+s.id,s.name,xx,yy,147,60,()=>put(s))
   if(q.view===s.id||point)this.rect(xx-3,yy-3,148,66,horiz(g,xx,148,'#8f653350','#80704413'))
   this.artIcon(s.icon,xx,yy+1,54,inUse?gold:faint,point||s.id===q.view)
   const locked=!open
   if(locked){this.rect(xx+2,yy+3,50,50,'#0c0d14a1');mark(g,'lock',xx+27,yy+28,20,ivory)}
   const markText=s.slot==='终极'||s.id===h.skills[3].id?'终极':number===1?'本职':s.id[0]==='B'?'首领':'野外'
   this.text(s.name,xx+64,yy+15,16,locked?dim:ivory,'left',serif,600,.08,85)
   this.text(inUse?'已装  '+keys[at]:locked?'查看来源':markText,xx+64,yy+41,13.2,inUse?jade:dim)
  }
  h.skills.forEach((s,j)=>tile(s,j,a+j*158,y+331,1))
  this.heading('传承招式',a,y+428,617,'已领悟  '+p.learn.length+' / 8')
  learned.forEach((s,j)=>tile(s,j,a+(j%4)*158,y+468+(j>>2)*75,2))
  const valid=legal(p,p.hero,book,training),current=active(p)
  this.button('initial','恢复本职',a,y+625,132,42,()=>{q.ids=ownSkills(p.hero);q.i=0;q.view=q.ids[0]})
  if(training||me.loan)this.button('endLoan','结束试招',a+141,y+625,123,42,()=>{this.gear({op:'endLoan'});this.close()})
  else if(this.frame.zone===8)this.button('borrow','试用全部',a+141,y+625,123,42,()=>this.open('practice'))
  this.button('bind',valid?training?'带去试招':'确认装配':'需保留本职招式',a+405,y+625,211,42,()=>{
   this.gear({op:training?'loan':'book',ids:q.ids.slice()})
   if(training)this.close()
  },true,false,valid)
  const s=skills[q.view]||entries[0]
  this.artIcon(s.icon,b,y+103,66,gold)
  this.text(s.name,b+84,y+119,23.2,ivory,'left',serif,600,1.3)
  this.text(s.slot==='被动'?'英雄被动   ·   不可替换':((s.id===h.skills[3].id||s.slot==='终极')?'终极技能':'普通技能')+'    /    '+s.cd+' 秒冷却',b+84,y+154,14.4,jade)
  this.para(s.detail,b,y+204,rw,16.4,pale,25,ui,5)
  const progress=!p.learn.includes(s.id)&&['F02','F03'].includes(s.id)?'   ·   已遇 '+p.fix[Number(s.id.at(-1))-1]+' / 4':''
  this.text(s.loc?s.loc+'  ·  '+s.enemy:'本职   /   '+h.role,b,y+351,16.4,gold,'left',serif,600,1)
  this.text(s.drop?s.drop+progress:s.why,b,y+380,14.2,dim,'left',ui,400,0,rw)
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
    {title:'推荐 · '+t.name,line:t.ids.map(k=>skills[k].name).join(' / '),detail:t.idea,note:usable?'载入后点击左侧确认生效':'尚缺 '+t.ids.filter(k=>!has(k)).map(k=>skills[k].name).join('、')})
  }
 }
}
const signed=n=>(n>0?'+':'')+n
