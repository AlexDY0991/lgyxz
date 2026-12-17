import {Sheets} from './sheets.js'
import {walkMask} from './hud.js'
import {skillHelp,spellButtons} from './atlas.js'
import {ivory,antique,gold,dust,dim,faint,pale,danger,jade,serif,latin,ui,number,vert,horiz,emblem,sides,trim,cutPath,mark,score,timer,gild,coin} from './base.js'
import {path,poly,arc,star,shade,glowAt,makeCanvas,tau,PI,sin,cos,px,wrap,line,lozenge,dot} from '../ink.js'
import {heroes,skills,learned,clamp,code,lerp,dst,dungeons,items,named,qualities,upgrade,slotstats,affix} from '../core.js'
import {price,gain,level,required,gearName,rarity,gearIcon,values,findItem,worn,powerLabel,ranks,slotNames,protectedBy,stats,legal,active,ownSkills,mainQuest,questLines} from '../loot.js'
import {zones,nav,regions,routes,levels,bands} from '../world.js'

const regionalList=['P0','P1','P2','S1','S2','M1','M2']
const captions=[
 '在风铃镇的废墟中试探敌人，抵达磨坊，夺回三座风铃。',
 '近身时先把树脂留给自己。红线锁定后，带鹿王撞上树柱。',
 '辨认真身，站进发亮的倒影。按 2 用显影墨水辨认镜子。',
 '让潮线穿过自己的金钟。队友分别引开潮线，待实线出现时侧闪。',
 '双人分摊，轮流补亮日坛。倒数时跑进金色光圈，躲开黑日。'
]
export class Panels extends Sheets {
 regionPlate(zone,x,y,w,h){
  const g=this.g,f=this.frame,here=f.zone===zone.id,way=f.objective
  const k=w/900
  g.save();cutPath(g,x,y,w,h,4);g.clip()
  this.rect(x,y,w,h,'#0d0d11')
  this.image('map'+code(zone.art||zone.id),x,y,w,h)
  this.rect(x,y,w,h,'#04050b56')
  g.globalAlpha=.62;g.drawImage(walkMask(zone.id),x,y,w,h);g.globalAlpha=1
  const active=here&&this.action('pickSpot','前往地图位置',x,y,w,h,()=>{
   const spot={x:(this.mouse.x-x)/k,y:(this.mouse.y-y)/k}
   this.close();this.app.send({op:'go',...spot})
  })
  if(here&&f.path?.length){
   g.setLineDash([3,5]);line(g,[x+k*f.me.x,y+k*f.me.y,...f.path.flatMap(q=>[x+q.x*k,y+q.y*k])],'#fbe5c4',1.5);g.setLineDash([])
  }
  const drawPin=(b,enemy=false)=>{
   const xx=x+k*b.x,yy=y+k*b.y
   const aim=here&&way?.id===b.id&&b.id!==undefined
   const label=b.name||b.title||'敌群'
   const shade=b.spent?dust:aim||b.kind==='boss'?gold:b.kind==='story'?ivory:enemy?danger:b.kind==='gate'||b.kind==='exit'?jade:antique
   const size=aim?8.3:enemy?b.elite||b.boss?5:2.9:5.5
   let on=this.action('go'+b.id,label,xx-9,yy-10,18,21,()=>{
    if(!here)return
    this.close();this.app.send({op:'go',x:b.x,y:b.y,...enemy?{id:b.id}:{point:b.id}})
   },{title:label+(b.spent?'  ·  已查看':''),...(here?{detail:enemy?'追击并使用普通攻击':'点击后前往，靠近时自动互动'}:{})},here)
   if(on||aim)glowAt(g,shade,xx,yy,27,.7)
   dot(g,xx,yy,size+1.8,'#0b0a0bd9')
   if(aim)star(g,xx,yy,10.8,ivory)
   else if(enemy)dot(g,xx,yy,size,shade)
   else lozenge(g,xx,yy,size,shade)
   if((!enemy&&['gate','exit','boss','service','practice'].includes(b.kind))||aim||on){
    this.text(label,clamp(xx,x+59,x+w-59),yy-16,13.6,ivory,'center',serif,600,.24,133,true)
   }
  }
  if(here){
   for(const m of f.units)if(m.foe&&!m.dead&&!m.dummy)drawPin(m,true)
  }else{
   for(let a of zone.packs)if(a.id!=='training'){dot(g,x+k*a.x,y+k*a.y,4.9,'#1c1010');dot(g,x+k*a.x,y+k*a.y,3.5,danger)}
  }
  for(let a of (here?f.points:zone.points))drawPin(a)
  if(here){
   for(let m of f.units)if(m.player&&!m.dead&&m.id!==f.me.id){
    dot(g,x+m.x*k,y+m.y*k,4.4,'#061315');dot(g,x+m.x*k,y+m.y*k,3.5,jade)
   }
   if(f.star)star(g,x+f.star.x*k,y+f.star.y*k,7,jade)
   g.save();g.translate(x+k*f.me.x,y+k*f.me.y);g.rotate(PI-f.me.a)
   glowAt(g,'#ffb448',0,0,23,.9)
   arc(g,11,'#ffe69a',1.6)
   poly(g,[0,-9,6,8,0,5,-6,8],ivory)
   g.restore()
  }
  g.restore()
  trim(g,x,y,w,h,'#938060',null,4,1.16)
  sides(g,x,y,w,h)
 }
 mapPanel(){
  const g=this.g,f=this.frame,p=this.profile,z=zones[f.zone],n=zones[this.mapAt]||z,r=regions[n.region]
  const ids=routes[n.region],index=dungeons.findIndex(q=>q.id===n.region)
  const {x,y,w,h}=this.shell('旅图',z.name+'    /    '+(p.trial?'满级试炼':'冒险 '+level(p)+' 级'),1220,699)
  const ax=x+32,bx=ax+207,cx=bx+690,mid=650
  this.divider(bx-18,y+103,558);this.divider(cx-20,y+103,558)
  const goal=f.objective
  const gateLv=n.minLevel??levels[n.region],open=level(p)>=gateLv
  for(let [i,k] of regionalList.entries()){
   const pivot=i<3?y+107:i<5?y+321:y+480,offset=i<3?i:i<5?i-3:i-5
   if(offset===0)this.heading(i===0?'公共区域':i===3?'单人副本':'多人副本',ax,pivot,169,i===0?'1–7 人':i===3?'独行':'2–7 人')
   const l=pivot+31+55*offset,a=regions[k],lock=level(p)<levels[k]
   const on=this.action('region'+k,a.name,ax-5,l,180,51,()=>{
    this.mapAt=z.region===k?f.zone:routes[k][0]
    if(k==='P1'&&goal?.zone===2)this.mapAt=2
   })
   const chosen=n.region===k
   if(chosen||on)this.rect(ax-7,l,179,50,horiz(g,ax-3,172,chosen?'#9d6b384c':'#69553740','#60504109'))
   if(chosen)this.rect(ax-6,l,2,50,gold)
   this.text(a.name,ax+10,l+24,17.9,chosen?gold:lock?dim:ivory,'left',serif,600,1.1,112)
   if(lock)mark(g,'lock',ax+126,l+24,12,dim)
   if(z.region===k)lozenge(g,ax+123,l+24,4.7,jade)
   this.text(levels[k],ax+161,l+24,14.5,chosen?gold:dim,'right',number)
   if(goal.zone!==f.zone&&zones[goal.zone]?.region===k)star(g,ax+122,l+25,7,gold)
  }
  this.text('◆ 所在地     数字为准入等级',ax,y+648,12.9,dim)
  this.tabRow(ids.map(i=>zones[i].name),n.index,bx,y+96,mid,j=>this.mapAt=ids[j],'route')
  this.regionPlate(n,bx,y+153,mid,mid/1.5)
  const here=n.id===f.zone
  this.text(here?'点击地图寻路   /   金星为任务目标，红点为敌人，浅色为道路':n.subtitle,bx,y+625,14.4,pale,'left',ui,400,.13,468)
  this.button('locate','回到当前位置',bx+507,y+607,143,38,()=>this.mapAt=f.zone)
  this.text(n.name,cx,y+119,23,gold,'left',serif,600,1.6,240)
  this.text(n.dungeon?(n.party?'多人  ·  2–7 人':'单人挑战')+'    第 '+(n.index+1)+' / '+ids.length+' 段':bands[n.id]?'刷怪  ·  怪物 '+bands[n.id][0]+'–'+bands[n.id][1]+' 级':'公共区域    1–7 人',cx,y+155,14.2,jade)
  this.para(n.dungeon?captions[index+1]:n.id===1?captions[0]:r.desc,cx,y+198,247,15.7,pale,25,ui,5)
  if(n.dungeon){
   this.heading(r.boss,cx,y+331,248,p.wins[index]+' 胜')
   const sk=learned[index+4]
   this.artIcon(sk.icon,cx,y+370,48)
   this.action('dropSkill',sk.name,cx,y+368,241,52,()=>this.open('skills'),skillHelp(sk))
   this.text(sk.name,cx+63,y+382,17.6,ivory,'left',serif,600,.75)
   this.text(p.learn.includes(sk.id)?'已学会':'首通领悟',cx+63,y+406,13.85,p.learn.includes(sk.id)?jade:dim)
   this.text(r.pool+'池  /  满级传说 '+Math.round(r.l*100)+'%',cx,y+449,14.2,antique)
   this.text(r.gold+' 金   ·   '+r.dust+' 星尘'+(n.party?'   ·   圣物 '+Math.round(r.r*100)+'%':''),cx,y+479,14.5,pale)
   if(n.party)this.text(this.app.online?'个人结算，无需抢装备':'本地演练不结算奖励',cx,y+516,13.5,this.app.online?dim:danger)
   else if(p.best[n.region])this.text('最快完成   '+timer(p.best[n.region]),cx,y+516,13.5,dim)
  }else{
   this.heading('此处可见',cx,y+331,248)
   const pts=n.points.filter(v=>['gate','service','task','practice'].includes(v.kind))
   let yy=y+370
   for(let b of pts.slice(0,5)){
    this.text('◇  '+b.name,cx,yy,15.4,pale);yy+=27
   }
  }
  let dest=n.dungeon?ids[0]:n.id
  let label=!open?gateLv+' 级开启':here&&!n.dungeon?'继续探索':n.party?this.app.online?'发起集结':'带队演练':n.dungeon?'从入口挑战':'启程'
  if(n.party&&open&&this.app.online&&f.prep?.id===dest)label='查看集结'
  this.button('depart',label,cx,y+554,248,47,()=>{
   if(n.party){this.open('party');this.partyAt=dest;return}
   if(here&&!n.dungeon){this.close();return}
   this.propose({op:'travel',zone:dest})
  },true,false,open)
  this.button('followGoal','追踪当前任务',cx,y+614,248,39,()=>{this.close();this.app.track()})
 }
 propose(c){
  const f=this.frame,z=zones[f.zone]
  const fn=()=>{this.close();this.app.send(c)}
  if(z.dungeon&&!f.clear&&c.op!=='unready'&&c.op!=='launch'){
   this.ask('离开'+z.place+'？','离开会中断这次挑战。已获得的物品会保留，再进副本从入口开始。',fn,'离开副本')
  }else fn()
 }
 friends(x,y,w=576){
  const f=this.frame,g=this.g
  for(let [j,v] of f.peers.entries()){
   const xx=x,yy=y+j*59,on=this.action('friend'+v.id,v.name,xx,yy,w,55,()=>{if(v.same&&v.id!==f.id){this.close();this.app.ally(v.id)}},
    {title:v.name+' · '+heroes[v.hero-1].role,detail:'收藏心愿  '+v.wish.map(k=>named[k].name).join(' / '),note:v.bot?'随行队友':v.away?'正在等候重连':v.same?'在同一地图':'位于另一张地图'})
   if(on||v.id===f.id)this.rect(xx,yy,w,56,horiz(g,xx,w,'#68513342','#16151211'))
   this.artIcon('face'+v.hero,xx+2,yy+3,48,v.id===f.id?gold:faint)
   const ready=f.prep?.ready.includes(v.id)
   this.text(v.nick||v.name,xx+66,yy+15,16.5,ivory,'left',serif,600,.6,125)
   this.text((v.nick?v.name+' · ':'')+v.lv+' 级'+(v.bot?'  /  随行':v.id===f.id?'  /  自己':''),xx+66,yy+39,13,dim)
   this.text(zones[v.zone]?.name||'整备中',xx+204,yy+16,14.6,v.same?jade:pale,'left',ui,400,0,161)
   this.rect(xx+205,yy+34,129,4,'#504534')
   this.rect(xx+205,yy+34,129*(v.hp/v.mhp),4,'#83b5a7')
   const state=v.away?'断线 '+v.ttl+'s':v.dead?'已倒下':ready?f.prep.host===v.id?'发起人':'已就绪':v.lv<20?'历练中':v.same?'同行':'远行中'
   this.text(state,xx+w-14,yy+25,15,v.away||v.dead?danger:ready?gold:dim,'right',ui,400)
   line(g,[xx,yy+57,xx+w,yy+57],shade(faint,.47),.8)
  }
 }
 roster(){
  const w=574,h=this.frame.peers.length*59+111,a=(this.W-w)/2,y=(this.H-h)*.5
  trim(this.g,a,y,w,h,'#8b7250','#0e1015ed')
  this.heading('同行名册',a+29,y+32,w-58,'松开 Tab 关闭')
  this.friends(a+29,y+69,w-58)
 }
 partyPanel(){
  const f=this.frame,z=zones[f.zone],p=this.profile,net=this.app.online
  const {x,y,w}=this.shell(net?'同行队伍':'随行演练',net?'最多 7 人同行    /    同一房间可自由分头历练':'带电脑队友熟悉多人机制，不消耗道具，不结算战利品',1110,688)
  let a=x+35,b=x+597,l=477,group=f.prep
  this.heading(net?'房间  '+this.app.room:'本地旅途',a,y+117,510,f.peers.length+' / 7')
  this.divider(b-29,y+103,557)
  this.friends(a,y+156,510)
  if(net){
   this.button('invite','复制邀请链接',a,y+600,166,41,()=>this.app.invite(),true)
   this.button('backup','保管登录密钥',a+177,y+600,170,41,()=>this.app.accountKey())
   this.text('延迟 '+(this.app.latency||0)+' ms   ·   '+Math.round(this.app.fps||0)+' 帧/秒',a+506,y+621,13.5,jade,'right',number)
  }else{
   let ay=y+Math.max(255,Math.min(470,160+f.peers.length*59+18))
   if(f.peers.length===1){
    this.image('waycamp',a,ay,509,211)
    this.para('联机时由真人一起闯关。成长、心愿和掉落各自独立，冒险与满级试炼分开保存。',a,y+506,495,15,pale,24)
   }
   this.button('room','前往好友联机',a,y+600,206,41,()=>this.app.lobby(),true)
   this.text('离开本地前自动保存进度',a+508,y+621,13.4,dim,'right')
  }
  const id=group?.id||this.partyAt||routes.M1[0],idx=id===routes.M1[0]?2:3,d=dungeons[idx],ready=group?.ready.includes(f.id)
  this.tabRow(['逆潮钟庭','黑日王座'],idx-2,b,y+99,l,j=>{if(!group)this.partyAt=routes[j?'M2':'M1'][0];else this.notice('请先结束已有集结')},'party')
  this.image('map'+code(idx===2?3:7),b,y+155,l,162,'cover',.5,.41)
  this.rect(b,y+155,l,162,vert(this.g,y+155,162,'#17161900','#0c0c1166','#08080bec'))
  this.text(d.boss,b+19,y+280,22,ivory,'left',serif,600,2)
  this.text('20 级    /    2–7 人',b+l-19,y+282,14,antique,'right')
  this.para(captions[idx+1],b,y+351,l,16,ivory,26,ui,3)
  this.text('传说 55%    ·    '+d.relic+' '+Math.round(d.r*100)+'%    ·    首胜学会「'+d.cdrop+'」',b,y+423,14.1,antique,'left',ui,400,0,l)
  let ok=level(p)>=20
  if(net){
   this.heading('集结',b,y+474,l,group?group.ready.length+' 人就绪   /   '+group.left+' 秒':'至少 2 人')
   this.para(group?'倒数结束时已就绪的成员将共同入场。发起人可以提前出发。':'选择副本并就绪，同一房间的其他人会收到邀请。多人本按实际人数调整。',b,y+520,l,14.8,pale,23,ui,3)
   const host=group?.host===f.id
   if(!ready)this.button('ready',!ok?'20 级开启':group?'加入集结':'就绪并召集',b,y+597,l,47,()=>this.propose({op:'travel',zone:id}),true,false,ok)
   else{
    this.button('unready',host?'取消集结':'取消就绪',b,y+597,189,47,()=>this.app.send({op:'unready'}))
    this.button('launch',host?'立即出发':'等待发起人',b+203,y+597,l-203,47,()=>this.propose({op:'launch'}),true,false,host&&group.ready.length>=2)
   }
  }else{
   this.heading('演练人数',b,y+476,l,'含你自己')
   this.tabRow(['2 人','3 人','4 人','5 人','6 人','7 人'],this.squad-2,b,y+515,l,j=>this.squad=j+2,'teamN',39)
   this.button('drill',ok?'进入演练':'20 级开启',b,y+597,l,47,()=>this.propose({op:'travel',zone:id,training:true,bots:this.squad-1}),true,false,ok)
  }
 }
 victory(){
  const f=this.frame,p=this.profile,r=f.rewards
  if(!r){this.close();return}
  const d=dungeons[r.idx],rel=r.rel,tx=d.name+'  ·  '+timer(r.seconds)
  const {x,y,w,h}=this.shell(r.training?'演练完成':r.first?'首次通关':'钟片归位',tx,864,563)
  const a=x+36,b=x+367,g=this.g
  this.image('map'+code(f.zone),a,y+104,298,335,'cover',.51,.42)
  this.rect(a,y+104,298,335,vert(g,y+104,335,'#05070800','#05070815','#07090aff'))
  this.text(d.boss,a+21,y+371,23.5,ivory,'left',serif,600,2)
  this.text('已击败    /    '+(f.peers.filter(v=>v.same).length)+' 人',a+21,y+409,14.4,gold)
  this.heading(r.training?'本地演练':'个人战利品',b,y+125,457,r.training?'随行队友':p.wins[r.idx]+' 胜')
  const rows=[]
  if(r.training){
   this.para('演练已完成。正式开组时，至少两名 20 级玩家用同一房间码加入，各自就绪后由发起人带队出发。',b,y+188,446,16,pale,26)
   this.para('演练不会记入保底。可在真人房间获得专属圣物和首领招式。',b,y+301,447,15.8,antique,25)
  }else{
   rows.push([gearIcon(r.prize),gearName(r.prize),ranks[r.prize.rank]+'   ·   '+slotNames[r.prize.slot]+(r.forced?'    /   心愿保底':''),rarity[r.prize.rank]])
   if(r.learned)rows.push([skills[r.learned].icon,skills[r.learned].name,'传承招式    /    按 K 装配',jade])
   if(rel)rows.push([gearIcon(rel),gearName(rel),'专属圣物',gold])
   for(const [i,[icon,label,sub,c]] of rows.entries()){
    const yy=y+162+i*72
    this.artIcon(icon,b,yy,58,c)
    this.text(label,b+75,yy+15,18.8,c,'left',serif,600,1.15)
    this.text(sub,b+75,yy+43,13.8,pale)
   }
   this.text((r.xp?r.xp+' 经验     ':'')+r.gold+' 金     '+r.dust+' 星尘'+(r.extra?'   /   含重复圣物 12 星尘':''),b,y+395,16.3,gold)
   this.text('已存入'+['背包','仓库','待取区'][r.prize.page]+'   ·   最快记录 '+timer(p.best[d.id]??r.seconds),b,y+426,14,dim)
  }
  this.button('loot','查看行装',a,y+473,153,48,()=>this.open('bag'))
  this.button('retry',r.idx>=2&&!r.training?'重新集结':'再次挑战',a+165,y+473,153,48,()=>{
   if(r.idx>=2&&!r.training){this.open('party');this.partyAt=routes[d.id][0]}
   else this.propose({op:'retry'})
  })
  this.button('toHub','返回云冠港',a+330,y+473,169,48,()=>this.propose({op:'return'}))
  const next=r.idx<2&&!p.trial&&p.quest!==127,ahead=level(p)>=11?5:2
  this.button('next',next?'前往'+zones[ahead].name+'刷怪':'选择目的地',a+511,y+473,279,48,()=>next?this.propose({op:'travel',zone:ahead}):this.open('map'),true)
 }
 shop(){
  const p=this.profile,{x,y,w}=this.shell('帆布摊','云冠港的暮市',742,528),g=this.g
  this.currency(p,x+w-261,y+41)
  this.heading('披风染色',x+38,y+121,w-76,'购入后可以随时换回')
  const colors=[heroes[p.hero-1].color,'#b2493a','#348274','#5369ac']
  for(let j=0;j<4;j++){
   let a=x+35+j*170
   const c=colors[j]
   g.save();g.translate(a+77,y+214)
   glowAt(g,c,0,0,66,.35)
   poly(g,[-30,-45,30,-45,30,16,0,39,-30,16],vert(g,-45,85,c,shade(c,.43)))
   line(g,[-30,-45,-30,16,0,39,30,16,30,-45],antique,1)
   emblem(g,0,-8,.37);g.restore()
   this.center(['原色','赤枫','松石','薄暮'][j],a+77,y+277,17,ivory,1.2)
   this.button('cloth'+j,p.dye===j?'使用中':p.dyes.includes(j)?'换色':'500 金 / 20 星尘',a,y+306,151,39,()=>this.gear({op:'dye',i:j}),false,p.dye===j)
  }
  this.heading('港湾烟花',x+38,y+393,w-76)
  this.para('五束烟花在港口上空绽开，同一场景的伙伴都能看见。',x+38,y+454,441,15.3,pale,23)
  this.button('sparks','燃放  ·  75 金',x+w-213,y+434,173,42,()=>{this.close();this.gear({op:'firework'})},true,false,p.gold>=75)
 }
 merchant(){
  const p=this.profile,lv=level(p),{x,y,w}=this.shell('装备商人','与你同等级的装备  ·  '+lv+' 级',1000,612)
  this.currency(p,x+w-261,y+41)
  this.heading('精良（蓝）',x+38,y+113,w-76,'随时可买，适合补空位')
  this.heading('史诗（紫）',x+38,y+349,w-76,lv>=10?'属性更高，带一条随机词条':'10 级后出售')
  for(let tier=0;tier<2;tier++)for(let i=0;i<6;i++){
   const xx=x+38+i*155,yy=y+(tier?387:151),t={rank:tier?2:1,slot:i,lv,key:null}
   const [dp,dh]=gain(p,t),[gc,dc]=price(tier,lv),ok=(!tier||lv>=10)&&p.gold>=gc&&p.dust>=dc
   this.artIcon(gearIcon(t),xx,yy,52,rarity[t.rank])
   this.text(slotNames[i],xx+60,yy+18,15.5,ivory,'left',serif,600)
   const better=dp>.05||dp>=0&&dh>.5
   this.text(dp>.05?'威力 +'+dp.toFixed(1):dh>.5?'生命 +'+Math.round(dh):'不如身上',xx+60,yy+42,12.8,better?jade:dim)
   this.button('buy'+tier+i,gc+' 金'+(dc?' '+dc+' 尘':''),xx,yy+66,142,36,()=>this.gear({op:'buy',i,tier}),false,false,ok)
  }
  this.para('买下的装备进背包，按 B 换上。打怪也会掉装备，等级越高越强。强化在铸匠铺，留在栏位上，换装备不丢。',x+38,y+528,w-76,15,pale,24)
 }
 codex(){
  const {x,y,w}=this.shell('旅人手册','第十三响   /   云冠港编年记',1030,678),a=x+37,g=this.g
  const p=this.profile,f=this.frame,t=this.page,k=this.app.settings.control==='mouse'
  this.tabRow(['序章','操作','主线','首领','传承','战利品','旅程记录'],t,a,y+96,w-74,i=>{this.page=i;this.entry=0},'codex')
  if(t===0){
   this.image('waycamp',a,y+160,431,455,'cover',.5,.5)
   trim(g,a,y+160,431,455,faint);sides(g,a,y+160,431,455)
   const b=a+475
   this.text('钟敲了十三下',b,y+202,29,gold,'left',serif,600,3)
   this.para('第十二下，海水向天上流。第十三下，整座云冠港离开了地面。每个人都听见钟楼里有人在喊自己的名字。',b,y+269,447,18.3,ivory,31,serif,4)
   this.para('龙哥踩上城墙，向全城保证，天亮前一定把港口拉回来。卓行看了看天，把没说完的半句话咽了回去。',b,y+392,442,18.3,ivory,31,serif,4)
   this.text('“可这已经是第三个黄昏了。”',b-8,y+520,21,antique,'left',serif,600,1.26)
   this.button('readKeys','查看操作',b,y+577,171,41,()=>this.page=1)
   this.button('readRoad','前往主线',b+185,y+577,171,41,()=>this.page=2)
  }else if(t===1){
   const cols=[
    ['移动与交互',[
     [k?'左键':'W A S D',k?'点地面移动，按住跟随鼠标；点敌人追击':'移动，也可点击地面寻路'],
     ['Shift','奔跑，奔跑时停止普攻'],
     ['左键','点敌人追击，按住连续攻击'],
     ['F','互动、救援，倒下时复苏'],
     [k?'S  /  A':'X',k?'停步 / 锁定最近敌人':'按 X 取消追击，停止寻路'],
     ['滚轮','拉近或拉远镜头'],
     ['G','前往当前目标或打开对应地图'],
     ['Alt + 左键','在场上标记地点，提醒队友']]],
    ['战斗与手册',[
     [k?'Q W E R':'Q E R T','四格招式，指向目标施放'],
     ['Ctrl + 技能','向鼠标方向精准施放'],
     ['空格','翻滚两次，每 6 秒恢复一次'],
     ['1  /  2','生命药剂 / 副本道具'],
     ['B  /  K','装备与强化 / 学习及重组招式'],
     ['M  /  P','旅图与传送 / 组队与演练'],
     ['J  /  Tab','旅人手册 / 按住查看同伴'],
     ['H  /  Esc','收起界面 / 返回或游戏菜单']]]
   ]
   cols.forEach(([label,rows],col)=>{
    const xx=a+col*495
    this.heading(label,xx,y+176,452)
    rows.forEach(([tag,text],j)=>{
     const yy=y+224+j*44
     this.text(tag,xx,yy,15.7,gold,'left',ui,500,.5,133)
     this.text(text,xx+144,yy,15.2,pale,'left',ui,400,0,309)
    })
   })
   this.divider(a+472,y+161,383)
   this.para('橙红色预告在结算前可以躲开。青色读条可被打断。青绿色区域通常提供保护。',a,y+590,696,15.1,pale,24)
   this.button('tune','调整按键与画质',x+w-228,y+575,188,43,()=>this.open('settings'),true)
  }else if(t===2){
   this.heading('找齐钟片',a,y+176,w-73,p?'已取得 '+mainQuest.filter((_,i)=>p.quest&(1<<i)).length+' / 7':'冒险档 1–20 级')
   const goals=['冷杉旧驿道','逆风磨坊','棘冠兽穴','坠星海崖','倒影书库','坠星海崖','云冠港']
   const text=questLines
   for(let [j,q] of mainQuest.entries()){
    const yy=y+224+j*48,done=p?.quest&(1<<j)
    if(done)mark(g,'check',a+11,yy,19,jade,2.23)
    else this.text(code(j+1),a+11,yy,13.4,antique,'center',number)
    this.text(goals[j],a+40,yy,17.6,done?jade:ivory,'left',serif,600,.7,143)
    this.text(text[j],a+193,yy,15.6,done?dim:pale,'left',ui,400,0,452)
    this.text(q[3]+' 经验   /   '+q[4]+' 金   /   '+q[5]+' 星尘',x+w-40,yy,14.4,antique,'right',ui)
   }
   score(g,a,y+550,w-74)
   this.text(f?.objective?f.objective.title+'    /    '+f.objective.hint:'等级、装备与学会的传承招式由七位英雄共享。',a,y+598,15.8,gold,'left',ui,400,.25,703)
   if(f)this.button('trace','追踪目标',x+w-219,y+575,179,46,()=>{this.close();this.app.track()},true)
  }else if(t===3){
   this.tabRow(dungeons.map(d=>d.name),this.entry,a,y+155,w-74,i=>this.entry=i,'boss',31)
   let i=this.entry,r=dungeons[i],z=routes[r.id].at(-1)
   this.image('map'+code(z),a,y+214,399,277)
   trim(g,a,y+214,399,277,faint)
   this.text(r.boss,a,y+528,23.5,gold,'left',serif,600,1.8)
   this.text(r.theme,a,y+567,15.5,pale)
   this.text((i>=2?'2–7 人':'1 人')+'   ·   '+levels[r.id]+' 级   ·   首通学会「'+r.cdrop+'」',a,y+603,15,antique)
   let b=a+436
   for(let [n,[label,text]] of r.nodes.entries()){
    const yy=y+231+n*107
    this.text(code(n+1)+'    '+label,b,yy,18.3,ivory,'left',serif,600,1.06)
    this.para(text,b,yy+33,507,15.3,pale,22,ui,3)
   }
  }else if(t===4){
   for(let [j,s] of learned.entries()){
    const xx=a+490*(j%2),yy=y+161+114*(j>>1),got=p?.learn.includes(s.id)
    this.artIcon(s.icon,xx,yy,56,got?gold:faint)
    this.text(s.name,xx+72,yy+11,17.7,got?jade:ivory,'left',serif,600,.9)
    this.text(s.loc+'   /   '+s.enemy+(got?'   ·   已学会':''),xx+72,yy+38,13.6,antique)
    this.para(s.detail,xx,yy+72,453,14.5,pale,21,ui,2)
    this.action('read'+j,s.name,xx,yy,450,104,()=>{if(p){this.open('skills');this.sheet.view=s.id}},{...skillHelp(s),note:s.drop})
   }
   this.text('打败敌人自动学习。技能书中可更换两招普通技能和一招终极技能，主城支持先试后学。',a,y+629,14,dim)
  }else if(t===5){
   const answers=[
    ['个人掉落','20 级后每场胜利各得一件，至少史诗。单人本传说率 25%，多人本 55%。在 B 的装备心愿中选择想要的传说。'],
    ['心愿保底','潮钟与暮星分别计数。单人本有 12.5% 直接掉落心愿，多人本 30%。连续七胜没出，第八胜必得。更换同池目标保留进度。'],
    ['圣物','逆潮钟庭额外有 8% 掉共鸣心铃，黑日王座 10% 掉暮光龙瞳。各自第 12 胜保底，重复圣物化为 12 星尘。'],
    ['装备栏','每件史诗或传说有一个词条。花费 240 金和 16 星尘可指定新词条。强化作用于六个部位，满级后每阶增加该部位 2% 的威力与生命。'],
    ['背包','装备装满背包后自动进入仓库，再满会寄存到待取区。上锁、穿戴中或被预设占用的装备不能拆解。']
   ]
   for(const [j,[k,s]] of answers.entries()){
    let yy=y+189+j*83
    this.text(k,a,yy,19.2,gold,'left',serif,600,1.24)
    this.para(s,a+155,yy,785,16,pale,26,ui,3)
   }
   if(f)this.button('openWishes','调整心愿',a,y+578,207,43,()=>this.open('wish'),true)
   this.text('本地演练不产生掉落，不计入保底。',x+w-40,y+601,14.5,dim,'right')
  }else{
   const records=p?.journal||[]
   if(!records.length){
    emblem(g,x+w/2,y+321,1.26,.85)
    this.center('在路上听见的第一声钟鸣，将被记在这里。',x+w/2,y+424,18.3,antique,1.5)
   }
   for(let [j,m] of records.slice(7*this.entry,7*this.entry+7).entries()){
    const yy=y+156+60*j
    this.artIcon(m.icon,a,yy,46)
    this.text(m.title,a+65,yy+23,17.5,gold,'left',serif,600,.73,298)
    this.text(m.line,a+379,yy+23,15,pale,'left',ui,400,0,563)
   }
   if(records.length){
    this.button('last','上一页',a,y+598,111,37,()=>this.entry--,false,false,this.entry>0)
    this.text('第 '+(this.entry+1)+' 页   /   共 '+Math.ceil(records.length/7)+' 页',a+132,y+617,14,dim)
    this.button('more','下一页',a+284,y+598,111,37,()=>this.entry++,false,false,(this.entry+1)*7<records.length)
   }
  }
 }
 settings(){
  const s=this.app.settings,{x,y,w}=this.shell('游戏设置','随时可改，保存在本机',790,694)
  const a=x+38,b=x+245,ww=w-282
  const opts=[
   ['control','移动方式',['键盘移动  Q E R T','鼠标移动  Q W E R'],['wasd','mouse']],
   ['quality','渲染精度',['流畅','均衡','精细'],['low','normal','high']],
   ['motion','天气与镜头震动'],['map','小地图'],['numbers','战斗数值'],['hints','新手按键提示'],['ring','脚下光圈'],['sound','音乐与音效']
  ]
  for(const [j,[id,label,names=['关闭','开启'],values=[false,true]]] of opts.entries()){
   const yy=y+108+j*53
   this.text(label,a,yy+15,16.9,ivory,'left',serif,600,1)
   this.tabRow(names,values.indexOf(s[id]),b,yy-4,ww,i=>this.app.setting(id,values[i]),'set'+id,35)
  }
  this.text('视野距离',a,y+549,16.9,ivory,'left',serif,600,1)
  const steps=[277,352,440,535],near=steps.reduce((a,b)=>Math.abs(a-s.zoom)<=Math.abs(b-s.zoom)?a:b)
  this.tabRow(['近景','标准','开阔','远景'],steps.indexOf(near),b,y+530,ww,j=>this.app.setting('zoom',steps[j]),'zoom')
  this.button('full','切换全屏',a,y+610,167,45,()=>this.app.fullscreen())
  this.button('reset','恢复默认设置',a+182,y+610,196,45,()=>this.app.defaults())
  this.button('done','完成',x+w-209,y+610,171,45,()=>this.back(),true)
 }
 camp(){
  const net=this.app.online,p=this.profile,f=this.frame
  const {x,y,w,h}=this.shell('守夜营地',net?'房间 '+this.app.room+'   ·   战斗继续进行':'已暂停   /   '+(p.trial?'满级试炼':'本地冒险'),682,626)
  const a=x+40,b=a+311,g=this.g
  this.image('waycamp',a,y+102,w-80,161)
  this.rect(a,y+102,w-80,161,horiz(g,a,w-80,'#080a0cdb','#0b0d1062','#0d0a093d'))
  this.text(zones[f.zone].name,a+21,y+153,24.8,ivory,'left',serif,600,2,433,true)
  this.text(f.me.name+'  ·  '+level(p)+' 级    /    '+f.objective.title,a+21,y+194,14.8,antique,'left',ui,400,0,525,true)
  const entries=[
   ['unpause','继续旅程',()=>this.close()],['switch','更换英雄',()=>this.changeHero()],
   ['map','前往别处',()=>this.open('map')],['group','同行队伍',()=>this.open('party')],
   ['help','旅人手册',()=>this.open('codex')],['pref','游戏设置',()=>this.open('settings')],
   ['export',net?'保管登录密钥':'导出本地存档',()=>net?this.app.accountKey():this.app.exportSave()],
   ['home','保存并回到标题',()=>this.app.homeAsk()]]
  for(let [i,[id,label,cb]] of entries.entries())this.button(id,label,i%2?b:a,y+292+(i>>1)*61,290,46,cb,!i)
  score(g,a,y+543,w-80)
  this.center((net?'联机进度保存在房主的服务器上':'本机自动存档')+'    ·    离开副本从入口重来',x+w/2,y+576,15,dim,.45)
 }
 story(){
  const b=this.storyAt,{x,y,w}=this.shell(b.title,'档案残片',658,410)
  this.para(b.text,x+45,y+138,w-90,18.5,ivory,31,serif,6)
  this.button('read','收起',x+w/2-91,y+326,182,46,()=>this.back(),true)
 }
 confirm(){
  const q=this.question,{x,y,w}=this.shell(q.title,'',639,332)
  this.para(q.text,x+38,y+128,w-76,17.1,pale,28,ui,4)
  this.button('cancel','取消',x+41,y+242,254,48,()=>this.back())
  this.button('yes',q.label,x+w-296,y+242,254,48,()=>q.ok(),true)
 }
}
