import {lens} from './gear-view.js'
import {seatOf} from '../styles.js'
import {english,own,either} from '../tongue.js'
import {questDoor} from './nightdoor.js'
import {arenaDoor} from './versus.js'
import {rulesFor} from './jewelcase.js'
import {toldPage,annalsTab} from './annals.js'
import {campMenu,handbook,clothStall,fireworkCard,nameCard,vendorPage,spoilsPage} from './pocket.js'
import {travelMap} from './chart.js'
import {settingsPage,partyPage} from './handheld.js'
import {Sheets} from './sheets.js'
import {RankBoard} from './rankdoor.js'
import {walkMask} from './hud.js'
import {aiEntry,aiChoices} from './raid-ai.js'
import {echoOf,echoPick,echoLines,picker} from './echo.js'
import {taleDoor,wayDoor,cardDoor,cardGate,trialPanel,beyondOn} from './nightdoor.js'
import {skillHelp,spellButtons} from './atlas.js'
import {ivory,antique,gold,dust,dim,faint,pale,danger,jade,serif,latin,ui,number,vert,horiz,emblem,sides,trim,cutPath,mark,score,timer,gild,coin} from './base.js'
import {path,poly,arc,star,shade,glowAt,makeCanvas,tau,PI,sin,cos,px,wrap,line,lozenge,dot} from '../ink.js'
import {jobOf,heroes,skills,learned,masteryOpen,clamp,code,lerp,dst,dungeons,clearKey,regroup,dungeonIds,isRaid,sizeOf,PARTY_MAX,crewMax,crewText,needsParty,soloRaid} from '../core.js'
import {lootStrip} from './dungeon-loot.js'
import {weekOf} from '../trial-calendar.js'
import {armorOf,armored,itemTier,kindOf} from '../gear.js'
import {runsText,haulText,BLESS_SELL,BLESS_BUY,BLESS_DAY,blessLeft,remedyTier,MAX_LEVEL,remedy,MAX_POTIONS,POTION_CD,RENAME_GOLD,studyHint,studied,price,level,reach,required,gearName,rarity,findItem,worn,ranks,slotNames,protectedBy,stats,legal,active,ownSkills,mainQuest,questLines} from '../loot.js'
import {zones,nav,regions,routes,levels,bands,closed,explored,openDungeons} from '../world.js'

/** Regions on the travel map: the ones that are open, or all in a preview. */
const regionalList=app=>Object.keys(routes).filter(k=>app.scout||!closed.has(k))
const captions=[
 '修好三座钟铃，越往东北怪物越强。地图上的问号是还没去过的地点，角落里还藏着只在近处才看得见的宝箱。',
 '近身时先把树脂留给自己。红线锁定后，带鹿王撞上树柱。',
 '辨认真身，站进发亮的倒影。三面银镜走近照一照，发金光的是真镜。',
 '让潮线穿过自己的金钟，实线出现时侧闪。四人起分别引向两口钟。',
 '单人回到三秒前的足印，组队两人分摊。补亮日坛，躲开黑日。',
 '别走回头路，锣声响过再往里站。灯一盏盏灭的时候，跑到最后亮着的那盏下面。',
 '跟着长针走，或者翻滚穿过。第十三下之前站进发光的空刻度，有人被关进钟罩就先去救。',
 '推碑、踩圆台、点星星都要大家分头做。首领说“同罪”就聚到一起，说“各罪”就散开。',
 '风雪刮起来就回到亮着的火盆旁边。掌柜往你脚下贴账单时，边打边挪地方。',
 '他竖起手指的时候，全队都别出手。写着自己名字的那口钟，只有自己敲得响。',
 '五口钟摆出来，站到不动的那口旁边。生命上限被收走时，跑过去把小钟捡回来。',
 '倒放时会被拉回几秒前站的地方，马上离开。三只沙漏要三个人分头去守。'
]
export class Panels extends RankBoard(Sheets) {
 regionPlate(zone,x,y,w,h){
  const g=this.g,f=this.frame,here=f.zone===zone.id,way=f.objective
  const k=w/sizeOf(zone)[0]
  g.save();cutPath(g,x,y,w,h,4);g.clip()
  this.rect(x,y,w,h,'#0d0d11')
  this.image('map'+code(zone.art||zone.id),x,y,w,h)
  this.rect(x,y,w,h,'#04050b56')
  g.globalAlpha=.62;g.drawImage(walkMask(zone.id),x,y,w,h);g.globalAlpha=1
  const active=here&&this.action('pickSpot','前往地图位置',x,y,w,h,()=>{
   const cursor=this.app.pad?this.tap:this.mouse
   if(!cursor)return
   const spot={x:(cursor.x-x)/k,y:(cursor.y-y)/k}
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
  // Named places: found ones are labelled, the rest wait as question marks.
  for(const a of zone.sites||[]){
   const xx=x+k*a.x,yy=y+k*a.y,found=this.profile.seen?.includes('site:'+a.id)
   if(!found)dot(g,xx,yy-1,8,'#0b0a0bb0')
   this.text(found?a.name:'?',xx,yy,found?11.5:13,found?'#eadfc8d0':'#e3cf9ee0','center',serif,700,.2,110,true)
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
  if(this.app.pad)return travelMap(this,regionalList(this.app))
  const g=this.g,f=this.frame,p=this.profile,z=zones[f.zone],n=zones[this.mapAt]||z,r=regions[n.region]
  const ids=n.trial?[n.id]:routes[n.region],index=dungeons.findIndex(q=>q.id===n.region)
  const {x,y,w,h}=this.shell('旅图',z.name+'    /    '+p.name+'  '+level(p)+' 级',1220,699)
  const ax=x+32,bx=ax+207,cx=bx+690,mid=650
  this.divider(bx-18,y+103,558);this.divider(cx-20,y+103,558)
  const goal=f.objective
  const gateLv=n.minLevel??levels[n.region],open=reach(p)>=gateLv
  const shown=regionalList(this.app),pitch=Math.min(55,(shown.length>8?536-3*50:552-3*42)/shown.length),gap=shown.length>8?50:42,tall=Math.min(50,pitch-1)
  for(const [i,k] of shown.entries()){
   const band='PSM'.indexOf(k[0]),offset=shown.filter((q,j)=>j<i&&q[0]===k[0]).length
   const pivot=y+107+gap*band+pitch*(i-offset)
   if(offset===0)this.heading(['公共区域','单人副本','多人副本'][band],ax,pivot,169,['1–'+PARTY_MAX+' 人','独行',crewText('M1')][band])
   const l=pivot+31+pitch*offset,a=regions[k],lock=reach(p)<levels[k]
   const on=this.action('region'+k,a.name,ax-5,l,180,tall+1,()=>{
    this.mapAt=z.region===k?f.zone:routes[k][0]
   })
   const chosen=n.region===k
   if(chosen||on)this.rect(ax-7,l,179,tall,horiz(g,ax-3,172,chosen?'#9d6b384c':'#69553740','#60504109'))
   if(chosen)this.rect(ax-6,l,2,tall,gold)
   this.text(a.name,ax+10,l+tall/2-1,17.9,chosen?gold:lock?dim:ivory,'left',serif,600,1.1,112)
   if(lock)mark(g,'lock',ax+126,l+tall/2-1,12,dim)
   if(z.region===k)lozenge(g,ax+123,l+tall/2-1,4.7,jade)
   this.text(levels[k],ax+161,l+tall/2-1,14.5,chosen?gold:dim,'right',number)
   if(goal.zone!==f.zone&&zones[goal.zone]?.region===k)star(g,ax+122,l+tall/2,7,gold)
  }
  this.text('◆ 所在地     数字为准入等级',ax,y+648,12.9,dim)
  this.tabRow(ids.map(i=>zones[i].name),n.index,bx,y+96,mid,j=>this.mapAt=ids[j],'route')
  this.regionPlate(n,bx,y+153,mid,mid/1.5)
  const here=n.id===f.zone
  this.text(here?'金星  任务目标      红点  敌人      浅色  道路':n.subtitle,bx,y+625,14.4,pale,'left',ui,400,.13,468)
  this.button('locate','回到当前位置',bx+507,y+607,143,38,()=>this.mapAt=f.zone)
  this.text(n.name,cx,y+119,23,gold,'left',serif,600,1.6,240)
  if(n.trial){
   this.para(n.subtitle,cx,y+185,244,21,pale,30)
   this.button('depart','继续旅程',cx,y+554,248,47,()=>this.close(),true)
   return
  }
  this.text(n.dungeon?(n.party?'多人  ·  '+crewText(n.region):'单人挑战')+'    第 '+(n.index+1)+' / '+ids.length+' 段':bands[n.id]?'刷怪  ·  怪物 '+bands[n.id][0]+'–'+bands[n.id][1]+' 级':'公共区域    1–'+PARTY_MAX+' 人',cx,y+155,14.2,jade)
  this.para(n.dungeon?captions[index+1]:n.id===1?captions[0]:r.desc,cx,y+198,247,15.7,pale,25,ui,5)
  if(n.dungeon){
   this.heading(r.boss,cx,y+331,248,p.wins[index]+' 胜')
   this.text('尾王战利品',cx,y+381,17.6,ivory,'left',serif,600,.75)
   this.text('装备和材料落地 · 组队紫橙装掷骰',cx,y+406,13.85,jade)
   lootStrip(this,index,0,cx,y+429,248,29)
   this.text(runsText(p,weekOf(Date.now())),cx,y+483,13.4,pale,'left',ui,400,0,248)
   if(n.party)this.text(soloRaid(n.region)?'正式挑战正常掉落，演练无奖励':this.app.online?'限参战队员分配，30 秒内选择':'本地演练不结算奖励',cx,y+516,13.5,this.app.online?dim:danger)
   else if(p.best[n.region])this.text('最快完成   '+timer(p.best[n.region]),cx,y+516,13.5,dim)
  }else{
   const ex=n.sites&&explored(n,p)
   this.heading('此处可见',cx,y+331,248,ex?'探索 '+ex.got+' / '+ex.all:undefined)
   const pts=n.points.filter(v=>['gate','service','task','practice'].includes(v.kind))
   let yy=y+370
   for(let b of pts.slice(0,5)){
    this.text('◇  '+b.name,cx,yy,15.4,pale);yy+=27
   }
  }
  let dest=n.dungeon?ids[0]:n.id
  let label=!open?gateLv+' 级开启':here&&!n.dungeon?'继续探索':n.dungeon?'查看副本':'启程'
  if(!cardGate(this,gateLv,cx,y+554,248,47))this.button('depart',label,cx,y+554,248,47,()=>{
   if(n.dungeon){this.open('party');this.partyAt=n.region;return}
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
   const xx=x,yy=y+j*59,on=this.action('friend'+v.id,v.name,xx,yy,w,55,()=>{if(this.panel==='party'){this.partyPick=v.id;return}if(v.same&&v.id!==f.id){this.close();this.app.ally(v.id)}},
    {title:(v.nick||v.name)+' · '+heroes[v.hero-1].name+' · '+jobOf(seatOf(v)),detail:v.lead?'队长':'',note:v.bot?'随行队友':v.away?'正在等候重连':v.same?'在同一地图':'位于另一张地图'})
   if(on||v.id===f.id||v.id===this.partyPick)this.rect(xx,yy,w,56,horiz(g,xx,w,'#68513342','#16151211'))
   this.artIcon('face'+v.hero,xx+2,yy+3,48,v.id===f.id?gold:faint)
   const ready=f.prep?.ready.includes(v.id)
   this.text(v.nick||v.name,xx+66,yy+15,16.5,ivory,'left',serif,600,.6,200)
   this.text(heroes[v.hero-1].name+' · '+jobOf(seatOf(v))+' · '+v.lv+' 级'+(v.bot?'  /  随行':v.lead?'  /  队长':v.id===f.id?'  /  自己':''),xx+66,yy+39,13,v.lead?gold:dim,'left',ui,400,0,204)
   this.text(zones[v.zone]?.name||'整备中',xx+281,yy+16,14.6,v.same?jade:pale,'left',ui,400,0,134)
   this.rect(xx+282,yy+34,129,4,'#504534')
   this.rect(xx+282,yy+34,129*(v.hp/v.mhp),4,'#83b5a7')
   const state=v.away?'断线 '+v.ttl+'s':v.dead?'已倒下':ready?f.prep.host===v.id?'发起人':'已确认':f.prep?'等待确认':v.same?'同图':'远行中'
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
 /** Party on the left (online), dungeon call on the right. */
 partyPanel(){
  if(this.app.pad)return partyPage(this,captions)
  const f=this.frame,p=this.profile,net=this.app.online,lead=f.party?.leader===f.id
  const {x,y,w}=this.shell(net?'队伍与副本':'副本',net?'最多 '+PARTY_MAX+' 人':'正式挑战 · 团队演练',1110,688)
  let a=x+35,b=x+597,l=477,group=f.prep
  this.heading(f.party?'我的队伍':net?'还没有队伍':'本地旅途',a,y+117,510,f.party?f.peers.filter(v=>!v.bot).length+' / '+PARTY_MAX:'')
  this.divider(b-29,y+103,557)
  if(net&&!f.party&&!f.invites?.length){
   this.para('同一地图内，每名队友提供 10% 经验加成，最高 40%。',a,y+160,505,15.5,pale,25,ui,3)
   this.button('makeParty','创建队伍',a,y+240,160,42,()=>this.app.send({op:'party',act:'create'}),true)
  }else this.friends(a,y+156,510)
  const invites=f.invites||[]
  for(const [j,v] of invites.entries()){
   const yy=y+400+j*48
   this.text(v.from+' 邀请你入队',a,yy+18,15.5,gold,'left',ui,500,0,250)
   this.button('acc'+v.party,'加入',a+300,yy,96,36,()=>this.app.send({op:'party',act:'accept',party:v.party}),true)
   this.button('dec'+v.party,'拒绝',a+408,yy,96,36,()=>this.app.send({op:'party',act:'decline',party:v.party}))
  }
  const pick=this.partyPick&&this.partyPick!==f.id&&f.peers.find(v=>v.id===this.partyPick)
  if(pick){
   this.button('inspect','查看 '+(pick.nick||pick.name)+' 的装备',a,y+548,240,38,()=>this.app.send({op:'inspect',id:pick.id}))
   if(net&&!pick.bot)this.button('askTrade','请求交易',a+252,y+548,120,38,()=>this.app.send({op:'trade',act:'ask',id:pick.id}),false,false,pick.same)
  }
  if(net){
   const yy=y+600
   this.button('inviteName','邀请玩家',a,yy,124,41,()=>this.app.invitePlayer(),!!f.party&&lead||!f.party)
   this.button('friendList',this.app.pad?'好友':'好友 (O)',a+134,yy,110,41,()=>{this.close();this.app.friends()})
   if(f.party){
    if(lead&&this.partyPick&&this.partyPick!==f.id&&f.peers.some(v=>v.id===this.partyPick&&!v.bot)){
     const id=this.partyPick
     this.button('kick','移出',a+254,yy,76,41,()=>{this.partyPick=0;this.app.send({op:'party',act:'kick',id})})
     this.button('lead','转让队长',a+338,yy,100,41,()=>{this.partyPick=0;this.app.send({op:'party',act:'lead',id})})
    }else this.button('leaveParty','离开队伍',a+254,yy,110,41,()=>this.app.send({op:'party',act:'leave'}))
   }
   this.text(this.app.latency?this.app.latency+' ms':'测速中',a+506,yy+21,13.5,this.app.latency>300?danger:this.app.latency>150?gold:jade,'right',number)
  }
  // Dungeon picker: all of them, with what drops.
  const night=group&&zones[group.id]?.trial,ids=dungeonIds,region=group&&!night?zones[group.id].region:ids.includes(this.partyAt)?this.partyAt:'S1'
  const idx=ids.indexOf(region),d=dungeons[idx],zid=routes[region][0],z=zones[zid],raid=isRaid(idx),required=needsParty(region),need=levels[region]
  const open=openDungeons(this.app.scout)
  picker(this,'dun',open.map(i=>dungeons[i].name),open.indexOf(idx),b,y+99,l,40,j=>{if(group)this.notice('请先结束已有召集');else this.partyAt=ids[open[j]]})
  this.image('map'+code(routes[region].at(-1)),b,y+150,l,150,'cover',.5,.41)
  this.rect(b,y+150,l,150,vert(this.g,y+150,150,'#17161900','#0c0c1166','#08080bec'))
  this.text(d.boss,b+19,y+268,22,ivory,'left',serif,600,2)
  this.text(need+' 级    /    '+crewText(region),b+l-19,y+270,14,antique,'right')
  const echo=echoOf(this,p,idx,group),hard=echoLines(echo)
  echoPick(this,p,idx,group,b+l-182,y+158,172,38,16,echo?gold:ivory)
  if(aiChoices(this,region,zid,echo,b,y+597,l,47))return
  if(!group&&cardGate(this,need,b,y+597,l,47))return
  this.para(hard?hard[0]:captions[idx+1],b,y+326,l,15.5,hard?danger:ivory,23,ui,2)
  lootStrip(this,idx,echo,b,y+361,l,61)
  const ok=reach(p)>=need,mine=group?.ready.includes(f.id)
  if(!net){
   if(raid){
    this.heading('演练人数',b,y+440,l,'含你自己')
    this.tabRow(Array.from({length:crewMax(region)-1},(_,j)=>j+2+' 人'),this.squad-2,b,y+479,l,j=>this.squad=j+2,'teamN',39)
    if(ok&&aiEntry(this,region,zid,echo,b,y+597,l,47))return
    if(!required)this.button('solo',ok?'正式单刷':need+' 级开启',b,y+597,228,47,()=>this.propose({op:'travel',zone:zid,echo}),true,false,ok)
    this.button('drill',ok?'进入演练':need+' 级开启',required?b:b+240,y+597,required?l:l-240,47,()=>this.propose({op:'travel',zone:zid,training:true,bots:this.squad-1,echo}),true,false,ok)
   }else this.button('solo',ok?'进入副本':need+' 级开启',b,y+597,l,47,()=>this.propose({op:'travel',zone:zid,echo}),true,false,ok)
   return
  }
  if(night){this.button('toNight',zones[group.id].name+'正在召集 · 去看看',b,y+597,l,47,()=>this.open(trialPanel(group.id)),true);return}
  if(group){
   const host=group.host===f.id
   this.heading('召集  ·  '+zones[group.id].place,b,y+440,l,group.ready.length+' 人确认   /   '+group.left+' 秒')
   this.para(group.ai===2?'随行两名 · 四人难度 · AI 榜':group.mirrors?'本次带一名镜像，成绩计入 AI 榜。':group.ai?'本次带一名 AI，成绩计入 AI 榜。':host?'队员确认后立即出发，或等倒计时结束。全员确认会自动出发。':'队长正在召集。确认后，出发时会一起传送进副本。',b,y+484,l,14.8,pale,23,ui,3)
   if(!mine)this.button('ready',ok?'确认参加':need+' 级才能参加',b,y+597,l,47,()=>this.propose({op:'party',act:'ready'}),true,false,ok)
   else{
    this.button('unready',host?'取消召集':'取消确认',b,y+597,189,47,()=>this.app.send({op:'unready'}))
    this.button('launch',host?'立即出发':'等待队长出发',b+203,y+597,l-203,47,()=>this.propose({op:'launch'}),true,false,host&&group.ready.length>=(required&&!group.ai?3:raid?2:1))
   }
   return
  }
  const crew=f.peers.filter(v=>!v.bot&&!v.away).length
  this.heading(raid?'团队副本':'单人副本',b,y+440,l,required?'3 人起，人不够可带 AI 队友':'可单刷，也可组队')
  this.para(soloRaid(region)?'一至三人按三人难度，四至五人难度递增。':raid?'全员确认后出发。首领强度和掉落数量随人数提升。':f.party&&crew>=2?'可单人挑战，或由队长召集团队。':'可单人挑战或组队进入。',b,y+484,l,14.8,pale,23,ui,3)
  if(ok&&aiEntry(this,region,zid,echo,b,y+597,l,47))return
  if(f.party&&crew>=(required?3:2)){
   const half=required?l:(l-10)/2
   if(!required)this.button('solo',ok?'单人进入':need+' 级开启',b,y+597,half,47,()=>this.propose({op:'travel',zone:zid,training:'solo',echo}),false,false,ok)
   this.button('call',!ok?need+' 级开启':lead?'召集队伍':'由队长召集',required?b:b+half+10,y+597,half,47,()=>this.propose({op:'travel',zone:zid,echo}),true,false,lead&&ok)
  }else if(required)this.button('call','先组队（至少 3 人）',b,y+597,l,47,()=>{},true,false,false)
  else this.button('solo',ok?'进入副本':need+' 级开启',b,y+597,l,47,()=>this.propose({op:'travel',zone:zid,echo}),true,false,ok)
 }
 victory(){
  const f=this.frame,p=this.profile,r=f.rewards
  if(!r){this.close();return}
  if(this.app.pad)return spoilsPage(this,r)
  const d=dungeons[r.idx],pair=r.picks,tx=d.name+'  ·  '+timer(r.seconds)
  const {x,y,w,h}=this.shell(r.idle?'首领已倒下':r.training?'演练完成':r.first?'首次通关':'钟片归位',tx,864,563)
  const a=x+36,b=x+367,g=this.g
  this.image('map'+code(zones[f.zone].art||f.zone),a,y+104,298,335,'cover',.51,.42)
  this.rect(a,y+104,298,335,vert(g,y+104,335,'#05070800','#05070815','#07090aff'))
  const up=r.cuts?24:0
  this.text(d.boss,a+21,y+371-up,23.5,ivory,'left',serif,600,2,255)
  this.text('已击败    /    '+(r.entrants??f.peers.filter(v=>v.same).length)+' 人',a+21,y+409-up,14.4,gold)
  if(r.cuts)this.text('击倒 '+r.cuts.n+' · 最长连斩 '+r.cuts.best,a+21,y+415,14.4,pale,'left',ui,500,0,262)
  this.heading(r.idle?'没有出手':r.training?'本地演练':r.ai?'AI 随行 · 本次掉落':'本次掉落',b,y+125,457,r.training?'随行队友':p.wins[r.idx]+' 胜')
  const rows=[]
  if(r.training){
   this.para(r.idle?'这一趟没有出手，没有掉落和通关奖励。':'返回副本页，选择正式挑战。',b,y+188,446,16,pale,26)
   this.para(r.idle?'打怪、治疗、给队友加盾、解机关都算出手。':'演练不产生掉落。',b,y+301,447,15.8,antique,25)
  }else{
   if(r.prize)rows.push([r.prize,gearName(r.prize),ranks[r.prize.rank]+'   ·   '+slotNames[r.prize.slot],rarity[r.prize.rank]])
   for(const [i,[icon,label,sub,c]] of rows.entries()){
    const yy=y+162+i*72
    this.rect(b,yy-2,450,62,horiz(g,b,450,'#98613242','#5f442117'))
    this.rect(b+64,yy+3,2,51,c)
    this.artIcon(icon,b,yy,58,c)
    lens(this,'inspectLoot'+i,icon,b,yy,58,'loot')
    this.text(label,b+75,yy+15,18.8,c,'left',serif,600,1.15,368)
    this.text(sub,b+75,yy+43,13.8,pale,'left',ui,400,0,368)
   }
   if(pair){
    const Y=y+234,left=!!p.picks?.length
    this.rect(b,Y-2,450,62,horiz(g,b,450,'#98613242','#5f442117'))
    pair.forEach((t,i)=>{this.artIcon(t,b+i*66,Y,58,rarity[4]);lens(this,'pickLook'+i,t,b+i*66,Y,58,'loot')})
    this.text('套装二选一',b+142,Y+16,17.5,rarity[4],'left',serif,600,1,150);this.text(left?'挑一件，绑定自用':'已经选好',b+142,Y+43,13.4,pale,'left',ui,400,0,160)
    this.button('toPicks',left?'去挑选':'已选',b+330,Y+8,112,42,()=>this.open('picks'),true,false,left)
   }else this.para(r.spent?'本周的完整奖励已经领过。再打只有少量金币和经验，没有掉落，下周一恢复。':runsText(p,weekOf(Date.now())),b,y+(r.spent?190:256),446,14.8,pale,24,ui,3)
   this.text([haulText({bless:r.bless,soul:r.soul,stone:r.stone}),r.gem&&'宝石 ×'+r.gem.count,...(r.week?.looks||[]).map(n=>'新外观 '+n)].filter(Boolean).join('     '),b,y+318,15.2,jade,'left',ui,400,0,448)
   this.text(r.capped?'已满级，装备与材料照常结算':'已入账',b,y+370,14,jade,'left',ui,500,0,448)
   this.text((r.mobXp?'怪群经验 +'+r.mobXp+'  ':'')+(r.xp?'通关经验 +'+r.xp+'  ':'')+r.gold+' 金币',b,y+395,16.3,gold,'left',ui,500,0,448)
   this.text('材料自己拾取 · 装备拾取或掷骰   /   最快 '+timer(p.best[clearKey(d.id,r.solo,r.ai)]??r.seconds),b,y+426,14,dim,'left',ui,400,0,448)
  }
  const unclaimed=f.drops?.filter(d=>!d.rolling).length||0,rolling=f.rolls?.length
  if(unclaimed||rolling)this.text('场上还有 '+unclaimed+' 件可拾取'+(rolling?'，'+rolling+' 件分配中':'')+'。离开副本前请拾取。',b,y+346,14.5,gold,'left',ui,400,0,448)
  this.button('loot',unclaimed||rolling?'返回战场':'查看行装',a,y+473,153,48,()=>unclaimed||rolling?this.close():this.open('bag'))
  this.button('retry',regroup(r)?'重新集结':'再次挑战',a+165,y+473,153,48,()=>{
   if(regroup(r)){this.open('party');this.partyAt=d.id}
   else this.propose({op:'retry'})
  })
  this.button('toHub','返回云冠港',a+330,y+473,169,48,()=>this.propose({op:'return'}))
  const next=r.idx<2&&p.quest!==127,ahead=level(p)>=11?5:2
  this.button('next',next?'前往'+zones[ahead].name+'刷怪':'选择目的地',a+511,y+473,279,48,()=>next?this.propose({op:'travel',zone:ahead}):this.open('map'),true)
 }
 shop(){
  if(this.app.pad)return clothStall(this)
  const p=this.profile,{x,y,w}=this.shell('帆布摊',either('云冠港的暮市',''),742,528)
  this.currency(p,x+w-190,y+41,[])
  fireworkCard(this,x+38,y+108,w-76,270)
  this.heading('港湾烟花',x+38,y+407,w-76)
  this.para('五束烟花在港口上空绽开，同一场景的伙伴都能看见。',x+38,y+462,441,15.3,pale,23)
  this.button('sparks','燃放  ·  75 金',x+w-213,y+442,173,42,()=>{this.close();this.gear({op:'firework'})},true,false,p.gold>=75)
 }
 merchant(){
  if(this.app.pad)return vendorPage(this)
  const p=this.profile,lv=level(p),{x,y,w}=this.shell('红绫',either('装备、血药与改名卡',''),1000,718)
  this.currency(p,x+w-261,y+41)
  this.button('toSell','卖装备换金币',x+405,y+520,148,48,()=>{this.open('bag');this.inv.multi=true;this.inv.picks=new Set()})
  this.heading('优秀（绿）',x+38,y+113,w-76,'2 条固定词条 + 1 条随机')
  this.heading('精良（蓝）',x+38,y+321,w-76,lv>=10?'2 条固定词条 + 2 条随机':'10 级后出售')
  for(let tier=0;tier<2;tier++)for(let i=0;i<7;i++){
   const xx=x+38+i*132,yy=y+(tier?359:151),rank=tier?2:1,t={rank,slot:i,lv:itemTier(lv),set:-1,alt:0,armor:armored(i)?armorOf(p.hero):null,kind:i?null:kindOf(p.hero)}
   const gc=price(tier,lv),ok=(!tier||lv>=10)&&p.gold>=gc,cur=worn(p,i)
   this.artIcon(t,xx,yy,48,rarity[rank])
   lens(this,'previewGear'+tier+i,t,xx,yy,48,'shop')
   if(english())this.para(gearName(t),xx+53,yy+6,77,12.5,ivory,15,ui,2,600);else this.text(gearName(t),xx+53,yy+16,14.5,ivory,'left',serif,600,0,77)
   this.text(cur?'现穿 '+ranks[cur.rank]+' '+cur.lv+'级':'空位',xx+56,yy+40,12.4,!cur||cur.lv<t.lv||cur.rank<rank?jade:dim,'left',ui,400,0,70)
   this.button('buy'+tier+i,gc+' 金',xx,yy+66,122,36,()=>this.gear({op:'buy',i,tier}),false,false,ok)
  }
  const med=remedy(lv),missing=MAX_POTIONS-p.potions
  this.heading('血药补给',x+38,y+485,w-76,'随身携带   '+p.potions+' / '+MAX_POTIONS)
  this.artIcon('potion',x+38,y+520,48,danger)
  this.text(med.name+'  ·  '+remedyTier(lv)+' 级',x+100,y+532,17,ivory)
  this.text('恢复 '+med.percent+'% 最大生命    冷却 '+POTION_CD+' 秒',x+100,y+558,14,antique)
  this.button('stock','购买 1 瓶   '+med.gold+' 金',x+565,y+520,180,48,()=>this.gear({op:'stock'}),false,false,missing>0&&p.gold>=med.gold)
  this.button('fill',missing?'补满   '+med.gold*missing+' 金':'已满',x+758,y+520,202,48,()=>this.gear({op:'stock',fill:true}),true,false,missing>0&&p.gold>=med.gold*missing)
  this.heading('改名卡',x+38,y+604,430,'买下马上使用')
  nameCard(this,x+38,y+638,96,58)
  this.text('等级和成绩都不变',x+148,y+668,14.4,antique,'left',ui,400,0,138)
  this.button('rename',p.trial?'不能改名':'改名  '+RENAME_GOLD+' 金',x+294,y+643,176,48,()=>this.app.askRename(RENAME_GOLD),true,false,!p.trial&&p.gold>=RENAME_GOLD)
  const some=blessLeft(p),X=x+500
  this.heading('祝福之石',X,y+604,w-538,'现有 '+p.bless+' 颗')
  this.button('blessSell','卖 1 颗  '+BLESS_SELL+' 金',X,y+643,146,48,()=>this.gear({op:'blessSell',n:1}),false,false,p.bless>0)
  this.button('blessTen','卖 10 颗',X+154,y+643,100,48,()=>this.gear({op:'blessSell',n:10}),false,false,p.bless>9)
  this.button('blessBuy',some?'买 1 颗  '+BLESS_BUY+' 金':'今天卖完了',X+262,y+643,198,48,()=>this.gear({op:'blessBuy'}),true,false,some>0&&p.gold>=BLESS_BUY,{title:'红绫的祝福之石',detail:'每天只卖 '+BLESS_DAY+' 颗，明天补货。',note:'今天还剩 '+some+' 颗'})
 }
 codex(){
  if(this.app.pad)return handbook(this)
  const {x,y,w}=this.shell('旅人手册','第十三响   /   云冠港编年记',1030,678),a=x+37,g=this.g
  const p=this.profile,f=this.frame,t=this.page,k=this.app.settings.control==='mouse'
  this.tabRow(['序章','操作','主线','首领','研修','战利品','旅程记录','八钟志'],t,a,y+96,w-74,i=>{this.page=i;this.entry=0},'codex')
  if(t===7)annalsTab(this,a,y+158,w-74,486)
  else if(t===0){
   this.image('waycamp',a,y+160,431,455,'cover',.5,.5)
   trim(g,a,y+160,431,455,faint);sides(g,a,y+160,431,455)
   const b=a+475
   this.text('钟敲了十三下',b,y+202,29,gold,'left',serif,600,3)
   this.para('第十二下，海水向天上流。第十三下，整座云冠港离开了地面。每个人都听见钟楼里有人在喊自己的名字。',b,y+269,447,18.3,ivory,31,serif,4)
   this.para('龙骁踩上城墙，向全城保证，天亮前一定把港口拉回来。陆弦看了看天，把没说完的半句话咽了回去。',b,y+392,442,18.3,ivory,31,serif,4)
   this.text('“可这已经是第三个黄昏了。”',b-8,y+520,21,antique,'left',serif,600,1.26)
   this.button('readKeys','查看操作',b,y+577,171,41,()=>this.page=1)
   this.button('readRoad','前往主线',b+185,y+577,171,41,()=>this.page=2)
  }else if(t===1){
   const cols=this.app.pad?[
    ['移动与交互',[['左摇杆','移动，推至外圈奔跑'],['地面','点按寻路'],['任务','追踪当前目标'],['互动','交谈、拾取或救援'],['头像','查看角色属性'],['队友头像','选中治疗目标']]],
    ['战斗',[['普攻','按住连续攻击'],['切敌','切换目标，点敌人追击'],['技能','点按自动选敌，拖动瞄准'],['取消施法','拖出圆环后松开'],['翻滚','沿朝向闪避'],['血药','恢复生命，回云冠港补给'],['行装','更换装备、强化与洗炼']]]
   ]:[
    ['移动与交互',[
     [k?'左键':'W A S D',k?'点地面移动，按住跟随鼠标；点敌人追击':'移动，也可点击地面寻路'],
     ['Shift','奔跑，奔跑时停止普攻'],
     ['左键 / Y','点敌人追击，Y 切换目标'],
     ['F','拾取装备、互动、救援或复苏'],
     [k?'S  /  A':'X',k?'停步 / 锁定最近敌人':'按 X 取消追击，停止寻路'],
     ['滚轮','拉近或拉远镜头'],
     ['G','前往当前目标或打开对应地图'],
     ['Alt + 左键','在场上标记地点，提醒队友']]],
    ['战斗与手册',[
     [k?'Q W E R':'Q E R T','四格招式，指向目标施放'],
     ['Ctrl + 技能','向鼠标方向精准施放'],
     ['空格','翻滚两次，每 6 秒恢复一次'],
     ['1  /  2','血药 / 副本道具'],
     ['B  /  K','装备与强化 / 研修及重组招式'],
     ['M  /  P','旅图与传送 / 组队与演练'],
     ['J  /  L  /  Tab','手册 / 排行榜 / 按住看同伴'],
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
   this.para('青色读条可打断。技能可提前 0.2 秒按下。精准闪避后，1.5 秒内下一次普攻反击。',a,y+590,696,15.1,pale,24)
   this.button('tune','游戏设置',x+w-228,y+575,188,43,()=>this.open('settings'),true)
  }else if(t===2){
   this.heading('找齐钟片',a,y+176,w-73,p?'已取得 '+mainQuest.filter((_,i)=>p.quest&(1<<i)).length+' / 7':'冒险档 1–'+MAX_LEVEL+' 级')
   const goals=['钟鸣原野','原野三铃','棘冠兽穴','坠星海崖','倒影书库','坠星海崖','云冠港']
   const text=questLines
   for(let [j,q] of mainQuest.entries()){
    const yy=y+224+j*48,done=p?.quest&(1<<j)
    if(done)mark(g,'check',a+11,yy,19,jade,2.23)
    else this.text(code(j+1),a+11,yy,13.4,antique,'center',number)
    this.text(goals[j],a+40,yy,17.6,done?jade:ivory,'left',serif,600,.7,143)
    this.text(text[j],a+193,yy,15.6,done?dim:pale,'left',ui,400,0,452)
    this.text(q[3]+' 经验   /   '+q[4]+' 金',x+w-40,yy,14.4,antique,'right',ui)
   }
   score(g,a,y+550,w-74)
   this.text(f?.objective?f.objective.title+'    /    '+f.objective.hint:'每个角色的等级、装备和招式各自独立，仓库在账号内共享。',a,y+598,15.8,gold,'left',ui,400,.25,703)
   if(f)this.button('trace','追踪目标',x+w-219,y+575,179,46,()=>{this.close();this.app.track()},true)
  }else if(t===3){
   const open=openDungeons(this.app.scout)
   picker(this,'boss',open.map(i=>dungeons[i].name),this.entry,a,y+155,w-74,34,i=>this.entry=i,true,7)
   let i=open[this.entry]??0,r=dungeons[i],z=routes[r.id].at(-1)
   this.image('map'+code(z),a,y+214,399,277)
   trim(g,a,y+214,399,277,faint)
   this.text(r.boss,a,y+528,23.5,gold,'left',serif,600,1.8)
   this.text(r.theme,a,y+567,15.5,pale)
   this.text((isRaid(i)?crewText(r.id):'1 人')+'   ·   '+levels[r.id]+' 级   ·   尾王必掉史诗或传说装备',a,y+603,15,antique,'left',ui,400,0,405)
   let b=a+436
   for(let [n,[label,text]] of r.nodes.entries()){
    const yy=y+231+n*107
    this.text(code(n+1)+'    '+label,b,yy,18.3,ivory,'left',serif,600,1.06)
    this.para(text,b,yy+33,507,15.3,pale,22,ui,3)
   }
  }else if(t===4){
   for(let [j,s] of learned.entries()){
    const xx=a+490*(j%2),yy=y+161+114*(j>>1),got=p&&studied(p,s.id)
    this.artIcon(s.icon,xx,yy,56,got?gold:faint)
    this.text(s.name,xx+72,yy+11,17.7,got?jade:ivory,'left',serif,600,.9)
    this.text(s.tag+'   /   '+studyHint(p,s.id),xx+72,yy+38,13.6,antique)
    this.para(s.detail,xx,yy+72,453,14.5,pale,21,ui,2)
    this.action('read'+j,s.name,xx,yy,450,104,()=>{if(p){this.open('skills');this.sheet.view=s.id}},{...skillHelp(s),note:studyHint(p,s.id)})
   }
   this.text('职业研修在 8、15 级解锁，部分职业 20 级另有终极技'+(masteryOpen?'，25 级领悟专属技':'')+'。演武场可试用全部招式。',a,y+629,14,dim)
  }else if(t===5){
   const answers=rulesFor(this),per=8,more=answers.length>per,from=more&&this.entry?per:0
   if(more)this.button('ruleMore',from?'上一页':'下一页',a,y+619,120,34,()=>this.entry=from?0:1)
   for(const [j,[k,s]] of answers.slice(from,from+per).entries()){
    const xx=a+j%2*486,yy=y+172+(j>>1)*115
    this.text(k,xx,yy,17.6,gold,'left',serif,600,1.24)
    this.para(s,xx,yy+25,458,13.8,pale,19.5,ui,4)
   }
   this.text('本地演练不产生掉落，不计入保底。',x+w-40,y+637,14.5,dim,'right')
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
  if(this.app.pad)return settingsPage(this)
  const s=this.app.settings,{x,y,w}=this.shell('游戏设置','',790,762)
  const a=x+38,b=x+245,ww=w-282
  const opts=[
   ['lang','语言',[own('中文'),'English'],['zh','en']],
   ['control','移动方式',['键盘移动  Q E R T','鼠标移动  Q W E R'],['wasd','mouse']],
   ['quality','渲染精度',['流畅','均衡','精细'],['low','normal','high']],
   ['motion','天气、镜头震动与特写'],['map','小地图'],['numbers','战斗数值'],['hints','新手按键提示'],['ring','脚下光圈'],['names','头顶名字（角色与怪物）'],['sound','声音'],['music','背景音乐'],['saver','省电（30 帧）']
  ]
  for(const [j,[id,label,names=either(['关闭','开启'],['Off','On']),values=[false,true]]] of opts.entries()){
   const yy=y+100+j*42
   this.text(label,a,yy+15,16.9,ivory,'left',serif,600,1,b-a-12)
   this.tabRow(names,id==='lang'?+english():values.indexOf(s[id]),b,yy-4,ww,i=>id==='lang'?this.app.language(values[i]):this.app.setting(id,values[i]),'set'+id,35)
  }
  this.text('视野距离',a,y+619,16.9,ivory,'left',serif,600,1)
  const steps=[277,352,440,535],near=steps.reduce((a,b)=>Math.abs(a-s.zoom)<=Math.abs(b-s.zoom)?a:b)
  this.tabRow(['近景','标准','开阔','远景'],steps.indexOf(near),b,y+600,ww,j=>this.app.setting('zoom',steps[j]),'zoom')
  if(!this.app.mobile)this.button('full','切换全屏',a,y+682,167,45,()=>this.app.fullscreen())
  this.button('reset','恢复默认设置',a+182,y+682,196,45,()=>this.app.defaults())
  this.button('done','完成',x+w-209,y+682,171,45,()=>this.back(),true)
 }
 arena(){arenaDoor(this)}
 questPanel(){questDoor(this)}
 tales(){taleDoor(this)}
 ways(){wayDoor(this)}
 cardPanel(){cardDoor(this)}
 camp(){
  if(this.app.pad)return campMenu(this)
  const net=this.app.online,p=this.profile,f=this.frame
  const night=beyondOn(this)&&level(p)>=31,extra=(Math.ceil((10+(net?3:0)+(night?1:0))/2)-4)*61
  const {x,y,w,h}=this.shell('守夜营地',net?'联机世界   ·   战斗继续进行':'已暂停   /   本地冒险',682,626+extra)
  const a=x+40,b=a+311,g=this.g
  this.image('waycamp',a,y+102,w-80,161)
  this.rect(a,y+102,w-80,161,horiz(g,a,w-80,'#080a0cdb','#0b0d1062','#0d0a093d'))
  this.text(zones[f.zone].name,a+21,y+153,24.8,ivory,'left',serif,600,2,380,true)
  this.text(f.me.name+'  ·  '+level(p)+' 级    /    '+f.objective.title,a+21,y+194,14.8,antique,'left',ui,400,0,380,true)
  this.button('arena','竞技场',x+w-40-176,y+140,150,46,()=>this.open('arena'),true)
  this.button('quests','委托  ·  N',x+w-40-176,y+194,150,46,()=>this.open('quests'),true)
  const entries=[
   ['unpause','继续旅程',()=>this.close()],['switch','返回角色选择',()=>this.app.toRoster()],
   ['map','前往别处',()=>this.open('map')],['group',net?'队伍与副本':'副本',()=>this.open('party')],
   ['tale','故事',()=>this.open('tales')],['help','旅人手册',()=>this.open('codex')],['pref','游戏设置',()=>this.open('settings')],
   ['rift','时间裂隙',()=>this.open('rift')],
   ...night?[['night','守夜战与回响之塔',()=>this.open('night')]]:[],
   ['export',net?'保管登录密钥':'导出本地存档',()=>net?this.app.accountKey():this.app.exportSave()],
   ['home','保存并回到标题',()=>this.app.homeAsk()]]
  if(net)entries.splice(6,0,['ranks','排行榜  ·  L',()=>this.open('ranks')],['friends','好友  ·  O',()=>{this.close();this.app.friends()}],['card','月卡',()=>this.open('card')],['auction','拍卖行',()=>this.open('auction')])
  for(let [i,[id,label,cb]] of entries.entries())this.button(id,label,i%2?b:a,y+292+(i>>1)*61,290,46,cb,!i)
  score(g,a,y+543+extra,w-80)
  this.center((net?'进度自动保存在服务器上':'本机自动存档')+'    ·    离开副本从入口重来',x+w/2,y+576+extra,15,dim,.45)
 }
 story(){
  const b=this.storyAt
  if(b.page)return toldPage(this,b)
  const pad=this.app.pad,{x,y,w,h}=this.shell(b.title,b.sub||'档案残片',pad?820:658,pad?500:410),tall=pad?84:46
  this.para(b.text,x+45,y+138,w-90,pad?25:18.5,ivory,pad?40:31,serif,6)
  this.button('read','收起',x+w/2-(pad?130:91),y+h-tall-38,pad?260:182,tall,()=>this.back(),true)
 }
 confirm(){
  const q=this.question,pad=this.app.pad,{x,y,w,h}=this.shell(q.title,'',pad?760:639,pad?410:332),tall=pad?90:48,wide=(w-104)/2
  this.para(q.text,x+38,y+(pad?134:128),w-76,pad?25:17.1,pale,pad?37:28,ui,4)
  this.button('cancel','取消',x+41,y+h-tall-(pad?34:42),wide,tall,()=>this.back())
  this.button('yes',q.label,x+w-41-wide,y+h-tall-(pad?34:42),wide,tall,()=>q.ok(),true)
 }
}
