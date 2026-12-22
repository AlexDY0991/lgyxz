import {heroes,skills,learned,code,dungeons} from '../core.js'
import {level,pointsLeft,stats,studied,studyHint,ownSkills,legal,resetCost,SKILL_CAP,gearIcon,gearName,rarity,worn,price,ranks} from '../loot.js'
import {itemTier,armored,armorOf,dropInfo} from '../gear.js'
import {regions,routes,levels,zones,bands} from '../world.js'
import {deeds,banner} from './people.js'
import {serif,ui,number,gold,ivory,antique,jade,danger,dim,pale,vert,horiz,coin,score,mark,trim} from './base.js'

export function skillPage(v){
 const q=v.sheet,p=v.profile,h=heroes[p.hero-1],training=q.trial,book=q.ids
 const {x,y}=v.shell(training?'演武场':'招式书','',1280,748)
 const a=x+34,b=x+747,left=pointsLeft(p),st=stats(p),hub=v.frame.zone===8
 const known=id=>training||h.skills.some(s=>s.id===id)||studied(p,id)
 const tab=q.tab||0
 v.text(training?'离港后恢复原配置':'可用技能点  '+left,x+230,y+41,23,jade)
 v.divider(b-28,y+104,610)
 const select=(s,j)=>{q.view=s.id;if(j<4)q.i=j}
 book.map(k=>skills[k]).concat(h.passiveSkill).forEach((s,i)=>{
  const X=a+i*136,sel=s.id===q.view
  v.action('slot'+i,s.name,X,y+93,128,155,()=>select(s,i))
  v.artIcon(s.icon,X+21,y+97,86,q.i===i?gold:dim,sel||q.i===i)
  v.center(s.name,X+64,y+206,22,sel?gold:ivory,0,serif,600,130)
  v.center(i===4?'被动':'Lv. '+(1+st.pts[i])+(st.skill[i]?' +'+st.skill[i]:''),X+64,y+240,20,q.i===i?jade:antique,0,ui)
 })
 const labels=training?['招式选择','推荐搭配']:['招式选择','推荐搭配','我的预设']
 labels.forEach((name,i)=>v.button('skillTab'+i,name,a+i*225,y+273,214,65,()=>q.tab=i,false,tab===i))
 if(tab===0){
  const available=h.skills.concat(learned.filter(s=>training||h.electives.includes(s.id)||studied(p,s.id)))
  available.forEach((s,j)=>{
   const X=a+j%4*168,Y=y+361+(j>>2)*86,ok=known(s.id),inUse=book.indexOf(s.id)
   v.action('learn'+s.id,s.name,X,Y,164,80,()=>q.view=s.id)
   if(q.view===s.id)v.rect(X-2,Y-2,164,81,horiz(v.g,X,164,'#9a714450','#805d361a'))
   v.artIcon(s.icon,X,Y+7,61,inUse>=0?gold:dim,q.view===s.id)
   if(!ok){v.rect(X,Y+7,61,61,'#090b1399');mark(v.g,'lock',X+30,Y+37,27,ivory)}
   v.text(s.name,X+67,Y+24,21,ok?ivory:dim,'left',ui,500,0,92)
   v.text(inUse>=0?'已装 '+(inUse+1):ok?(s.slot==='终极'?'终极':'可装配'):studyHint(p,s.id),X+67,Y+55,19,inUse>=0?jade:antique,'left',ui,500,0,90)
  })
 }else if(tab===1){
  h.builds.forEach((build,i)=>{
   const Y=y+369+i*125
   v.text(build.name,a,Y+18,26,gold,'left',serif,600)
   v.text(build.idea,a,Y+65,21,pale,'left',ui,500,0,481)
   const ok=build.ids.every(known)
   v.button('suggest'+i,ok?'载入':'未解锁',a+502,Y+9,159,72,()=>{q.ids=[...build.ids];q.view=q.ids[0];q.i=q.tab=0},false,false,ok)
  })
 }else{
  for(const [i,label] of ['独行','队伍'].entries()){
   const Y=y+380+i*117,set=p.sets[p.hero-1][i],ok=level(p)>=20
   v.text(label,a,Y+33,24,gold)
   if(set)set.ids.forEach((id,k)=>v.artIcon(skills[id].icon,a+68+k*55,Y+6,53))
   else v.text(ok?'尚未保存':'20 级解锁',a+82,Y+33,21,dim)
   const save=()=>{v.gear({op:'preset',i})}
   v.button('saveSet'+i,set?'覆盖':'保存',a+306,Y,111,67,()=>set?v.ask('覆盖预设','将当前已生效的装备和招式保存到「'+label+'」。',()=>{v.back();save()}):save(),false,false,ok)
   v.button('loadSet'+i,'使用',a+427,Y,111,67,()=>{v.gear({op:'load',i});q.ids=[...set.ids];q.view=q.ids[0];q.i=0},true,false,ok&&!!set)
   v.button('clearSet'+i,'清除',a+548,Y,111,67,()=>v.ask('清除预设','清除「'+label+'」的装备和招式配置？',()=>{v.back();v.gear({op:'clear',i})}),false,false,ok&&!!set)
  }
 }
 const s=skills[q.view],passive=s.id===h.passiveSkill.id,ult=s.id===h.skills[3].id||s.slot==='终极'
 const slot=ult?3:q.i===3?0:q.i,at=book.indexOf(s.id),ok=!passive&&known(s.id)
 v.artIcon(s.icon,b,y+106,92,gold)
 v.text(s.name,b+113,y+133,30,gold,'left',serif,600)
 v.text(passive?'英雄被动':(ult?'终极技能':'普通技能')+'     冷却 '+s.cd+' 秒',b+113,y+178,22,jade)
 v.para(s.detail,b,y+246,483,23,ivory,35,ui,7)
 if(at>=0&&!training){
  const cap=SKILL_CAP[at]+1
  v.text('等级  '+(p.pts[at]+1)+' / '+cap,b,y+542,23,antique)
  v.button('up'+at,'升级',b+260,y+509,222,67,()=>v.gear({op:'skillUp',i:at}),false,false,left>0&&p.pts[at]+1<cap)
 }else if(!passive){
  v.button('assign',!ok?studyHint(p,s.id):at===slot?'已装配':(at>=0?'交换至':'装配至')+'第 '+(slot+1)+' 格',b,y+507,482,72,()=>{
   if(at>=0)book[at]=book[slot]
   book[slot]=s.id;q.i=slot
  },false,false,ok&&at!==slot)
 }
 if(!training&&at>=0&&at!==slot&&at!==3)v.button('swap','换至第 '+(slot+1)+' 格',b,y+419,246,65,()=>{book[at]=book[slot];book[slot]=s.id;q.i=slot})
 const valid=legal(p,p.hero,book,training)
 score(v.g,a,y+610,1207)
 v.button('initial','恢复本职',a,y+639,200,72,()=>{q.ids=ownSkills(p.hero);q.i=0;q.view=q.ids[0]})
 if(training||v.frame.me.loan)v.button('endLoan','结束试招',a+215,y+639,206,72,()=>{v.gear({op:'endLoan'});v.close()})
 else if(hub)v.button('borrow','演武场',a+215,y+639,206,72,()=>v.open('practice'))
 if(!training)v.button('resetPts','重置技能点',a+436,y+639,222,72,()=>v.ask('重置技能点','消耗 '+resetCost(p)+' 金币，返还已分配的技能点。',()=>{v.back();v.gear({op:'skillReset'})}),false,false,hub&&p.pts.some(Boolean)&&p.gold>=resetCost(p))
 v.button('bind',valid?training?'开始试招':'确认装配':'需保留本职招式',b,y+639,482,72,()=>{
  v.gear({op:training?'loan':'book',ids:book.slice()})
  if(training)v.close()
 },true,false,valid)
}

export function equipmentShop(v){
 const p=v.profile,lv=level(p),{x,y}=v.shell('装备商店','',1200,724)
 v.text('金币   '+coin(p.gold)+'        星尘   '+coin(p.dust),x+338,y+41,24,gold)
 v.button('toMed','血药补给',x+908,y+9,193,58,()=>v.showGearShop=false)
 const tier=v.shopTier||0,rank=tier+1,[gc,dc]=price(tier,lv)
 for(const [i,label] of ['优秀','精良'].entries())v.button('tier'+i,label,x+36+i*216,y+102,199,66,()=>v.shopTier=i,false,i===tier)
 v.text(tier&&lv<10?'10 级解锁':itemTier(lv)+' 级    '+armorOf(p.hero),x+1150,y+136,24,antique,'right')
 for(let i=0;i<7;i++){
  const X=x+39+i%4*284,Y=y+200+(i>>2)*248
  const t={rank,slot:i,lv:itemTier(lv),set:-1,armor:armored(i)?armorOf(p.hero):null},cur=worn(p,i)
  v.rect(X,Y,262,220,'#090c1166')
  v.artIcon(gearIcon(t),X+11,Y+17,88,rarity[rank])
  v.text(gearName(t),X+110,Y+42,25,rarity[rank],'left',serif,600,0,149)
  v.text(cur?'已穿 '+ranks[cur.rank]+' '+cur.lv+'级':'未装备',X+110,Y+86,20,dim,'left',ui,500,0,147)
  v.button('buy'+tier+i,gc+' 金币'+(dc?'  '+dc+' 星尘':''),X+9,Y+132,244,73,()=>v.gear({op:'buy',tier,i}),false,false,(!tier||lv>=10)&&p.gold>=gc&&p.dust>=dc)
 }
}

export function travelMap(v,groups){
 const f=v.frame,p=v.profile,z=zones[v.mapAt]||zones[f.zone],r=z.region,ids=routes[r],here=z.id===f.zone
 const {x,y}=v.shell('旅图','',1280,748),a=x+32,b=x+308,c=x+1016
 v.text(zones[f.zone].name+'   ·   '+level(p)+' 级',x+198,y+42,23,antique)
 v.button('locate','当前位置',x+978,y+9,194,59,()=>v.mapAt=f.zone)
 groups.forEach((id,i)=>{
  const need=levels[id],Y=y+113+85*i
  v.button('region'+id,regions[id].name+'   '+need+' 级',a,Y,244,71,()=>v.mapAt=zones[f.zone].region===id?f.zone:routes[id][0],false,r===id)
 })
 const need=z.minLevel??levels[r],open=level(p)>=need
 v.text(z.name,b,y+129,28,gold,'left',serif,600,1,418)
 v.text(bands[z.id]?'怪物 '+bands[z.id].join('–')+' 级':z.dungeon?'副本':'公共区域',b+678,y+129,22,jade,'right')
 v.regionPlate(z,b,y+174,678,452)
 ids.forEach((id,i)=>v.button('route'+i,zones[id].name,c,y+102+81*i,230,70,()=>v.mapAt=id,false,id===z.id))
 v.button('followGoal','追踪任务',c,y+548,230,68,()=>{v.close();v.app.track()})
 v.button('depart',!open?need+' 级开启':z.dungeon?'查看副本':here?'继续探索':'启程',c,y+641,230,72,()=>{
  if(z.dungeon){v.open('party');v.partyAt=r}
  else if(here)v.close()
  else v.propose({op:'travel',zone:z.id})
 },true,false,open)
 v.text(here?'金星  任务目标       红点  敌人       浅色  道路':z.subtitle,b,y+670,22,pale,'left',ui,500,0,671)
}

export function campMenu(v){
 const net=v.app.online,{x,y}=v.shell('菜单','',1000,710)
 const a=x+38
 v.image('waycamp',a,y+100,924,140)
 v.rect(a,y+100,924,140,horiz(v.g,a,924,'#080a0cf5','#0d121747'))
 v.text(zones[v.frame.zone].name,a+26,y+144,31,gold,'left',serif,600,2)
 v.text(net?'联机世界  ·  战斗继续':'本地冒险  ·  已暂停',a+26,y+201,23,ivory)
 const open=id=>()=>v.open(id)
 const entries=[['map','旅图',open('map')],['group','队伍与副本',open('party')],['help','旅人手册',open('codex')],
 ['pref','游戏设置',open('settings')],...(net?[['ranks','排行榜',open('ranks')],['friends','好友',()=>{v.close();v.app.friends()}]]:[]),
 ['export',net?'恢复密钥':'导出存档',()=>net?v.app.accountKey():v.app.exportSave()],['switch','切换角色',()=>v.app.toRoster()],['home','返回标题',()=>v.app.homeAsk()]]
 entries.forEach(([id,label,cb],i)=>v.button(id,label,a+(i%3)*314,y+269+Math.floor(i/3)*98,295,79,cb))
 v.button('unpause','继续旅程',a,y+594,924,80,()=>v.close(),true)
}

export function settingsPage(v){
 const {x,y}=v.shell('游戏设置','',1110,705),s=v.app.settings
 const options=[
  ['quality','渲染精度',['流畅','均衡','精细'],['low','normal','high']],
  ['zoom','视野距离',['近景','标准','开阔','远景'],[277,352,440,535]],
  ['motion','天气与震动'],['map','小地图'],['numbers','战斗数值'],['ring','脚下光圈'],['names','头顶名字'],['sound','音乐与音效']
 ]
 options.forEach(([id,label,names=['关闭','开启'],values=[false,true]],i)=>{
  const wide=i<2,X=x+37+(wide?0:i%2*535),Y=y+104+(wide?i:1+(i>>1))*98
  const width=(wide?812:289)/names.length
  v.text(label,X,Y+33,25,ivory,'left',serif,600)
  const val=id==='zoom'?values.reduce((a,b)=>Math.abs(a-s.zoom)<=Math.abs(b-s.zoom)?a:b):s[id]
  names.forEach((n,j)=>v.button('set'+id+j,n,X+202+j*width,Y,width-8,66,()=>v.app.setting(id,values[j]),false,values[j]===val))
 })
 v.button('reset','恢复默认',x+37,y+597,252,72,()=>v.app.defaults())
 v.button('done','完成',x+765,y+597,280,72,()=>v.back(),true)
}

/** One of the seven places in the party. */
function seat(v,m,x,y,group,open){
 const g=v.g,w=134,h=186
 if(!m){
  trim(g,x,y,w,h,'#4b4132','#0a0d1299',5)
  if(open){v.action('seat'+x+'.'+y,'邀请',x,y,w,h,()=>v.app.invitePlayer());mark(g,'plus',x+w/2,y+74,40,'#a98f66',1.6)}
  v.center(open?'邀请':'空位',x+w/2,y+(open?128:h/2),22,open?antique:'#665d50',0,ui,500)
  return
 }
 const sel=m.id===v.partyPick,ready=group?.ready.includes(m.id),bad=m.away||m.dead,self=m.id===v.frame.id
 if(!self)v.action('friend'+m.id,m.nick||m.name,x,y,w,h,()=>{
  v.partyPick=sel?0:m.id;v.partyInfo=null
  if(!sel&&v.app.online&&!m.bot)v.app.send({op:'card',id:m.id})
 })
 trim(g,x,y,w,h,sel?gold:ready?jade:'#7d6540','#0b0f15',5,sel||ready?2.4:1.3)
 g.save();if(bad)g.globalAlpha*=.42
 v.image('face'+m.hero,x+4,y+4,w-8,126,'cover',.5,.2);g.restore()
 v.rect(x+4,y+66,w-8,65,vert(g,y+66,65,'#0b0f1500','#0b0f15f5'))
 if(m.lead){v.rect(x+4,y+4,56,27,'#7d5426e8');v.center('队长',x+32,y+18,19,'#ffecc0',0,ui,600)}
 const state=m.away?'断线':m.dead?'倒下':ready?'已确认':m.same?'':'异地'
 if(state)v.text(state,x+w-10,y+19,19,bad?danger:jade,'right',ui,600,0,70,true)
 v.center(m.nick||m.name,x+w/2,y+120,23,sel?gold:ivory,0,ui,600,w-12)
 v.center(m.lv+' 级 · '+(heroes[m.hero-1]?.name||''),x+w/2,y+149,19,antique,0,ui,500,w-10)
 v.rect(x+10,y+168,w-20,8,'#1b1210');v.rect(x+10,y+168,(w-20)*Math.max(0,Math.min(1,m.hp/m.mhp)),8,horiz(g,x+10,w-20,'#a22d31','#f07555'))
}
/** The eighth cell calls for company in the world chat. */
function recruit(v,x,y,open){
 const g=v.g,w=134,h=186,a=v.app,left=Math.ceil(30-(v.time-(v.calledAt??-99))),ok=open&&left<=0
 trim(g,x,y,w,h,ok?'#a27a49':'#4b4132',vert(g,y,h,ok?'#4a3322':'#14161b','#14110f'),5,1.4)
 mark(g,'audio',x+w/2,y+70,44,ok?gold:'#665d50',1.6)
 v.center('世界招募',x+w/2,y+124,22,ok?ivory:'#7d7466',0,ui,600,w-10)
 v.center(left>0?left+' 秒后可再发':'喊人来组队',x+w/2,y+154,18,ok?antique:'#665d50',0,ui,500,w-10)
 if(ok)v.action('recruit','世界招募',x,y,w,h,()=>{
  const n=dungeons[['S1','S2','M1','M2'].indexOf(v.partyAt)]?.name||'野外刷怪'
  v.calledAt=v.time
  a.send({op:'chat',channel:'world',text:'招募队友：'+n+'，'+Math.max(1,v.frame.peers.filter(m=>!m.bot).length)+'/7 人。点我的名字可申请入队'})
  v.notice('已在世界频道发出招募')
 })
}
export function partyPage(v,captions){
 const f=v.frame,p=v.profile,a=v.app,net=a.online,group=f.prep,leader=f.party?.leader===f.id
 const {x,y}=v.shell(net?'队伍与副本':'副本演练','',1280,748)
 const l=x+34,r=x+636,w=608
 const send=(act,data={})=>a.send({op:'party',act,...data})
 v.divider(r-24,y+105,606)
 const peers=f.peers.filter(m=>!m.bot),crowd=net?peers:f.peers,mayInvite=net&&(!f.party||leader)&&peers.length<7
 v.text(net?'我的队伍   '+Math.max(1,peers.length)+' / 7':'本地冒险',l,y+127,27,gold,'left',serif,600)
 if(net)v.text(a.latency?a.latency+' ms':'测速中',l+566,y+127,21,a.latency>300?danger:a.latency>150?gold:jade,'right')
 // Seven seats. Tap a teammate to act on them, an empty seat to fill it.
 const self={id:f.id,name:f.me.name,nick:p.name,hero:p.hero,lv:f.me.stat.lv,hp:f.me.hp,mhp:f.me.mhp,same:true,lead:!!f.party&&leader}
 const seats=(f.party||!net?crowd:[self]).slice(0,7)
 for(let i=0;i<(net?7:seats.length);i++)seat(v,seats[i],l+i%4*143,y+156+(i>>2)*196,group,mayInvite)
 if(net)recruit(v,l+3*143,y+352,mayInvite)
 const who=seats.find(m=>m.id===v.partyPick&&m.id!==f.id)
 if(who){
  const acts=deeds(v,{...who,info:v.partyInfo?.id===who.id?v.partyInfo:null}).filter(d=>['inspect','askTrade','whoChat','whoAdd'].includes(d[0]))
  if(leader&&!who.bot)for(const [act,label] of [['lead','转让队长'],['kick','移出']])
   acts.push([act,label,()=>v.ask(label,'选中队员  '+(who.nick||who.name),()=>{v.back();send(act,{id:who.id});v.partyPick=0}),true])
  const each=(566-(acts.length-1)*8)/acts.length
  acts.forEach(([id,label,run,on],i)=>v.button(id,{askTrade:'交易',inspect:'装备',whoAdd:label.includes('已')?'已申请':'加好友'}[id]||label,l+i*(each+8),y+558,each,70,()=>{if(id==='whoChat')v.close();run()},false,false,on))
 }else v.text(net?'同图队友每人 +10% 经验，最多 +40%':'可在右侧选择副本单人挑战或带随行演练',l,y+594,22,pale,'left',ui,500,0,566)
 if(net){
  const row=f.party?[['inviteName','邀请玩家',()=>a.invitePlayer(),mayInvite],['friendList','好友',()=>{v.close();a.friends()},true],['leaveParty','离开队伍',()=>v.ask('离开队伍','确定退出当前队伍？',()=>{v.back();send('leave')}),true]]:
   [['makeParty','创建队伍',()=>send('create'),true],['inviteName','邀请玩家',()=>a.invitePlayer(),true],['friendList','好友',()=>{v.close();a.friends()},true]]
  row.forEach(([id,label,run,on],i)=>v.button(id,label,l+i*192,y+641,182,73,run,id==='makeParty',false,on))
  banner(v,f,y+14)
 }
 const ids=['S1','S2','M1','M2'],reg=group?zones[group.id].region:ids.includes(v.partyAt)?v.partyAt:'S1',i=ids.indexOf(reg)
 const zone=routes[reg][0],d=dungeons[i],need=levels[reg],raid=i>=2,ok=level(p)>=need,ready=group?.ready.includes(f.id)
 dungeons.forEach((u,j)=>v.button('dun'+j,u.name,r+j*154,y+102,146,66,()=>{v.partyAt=ids[j];v.moreLoot=false},false,i===j,!group))
 v.image('map'+code([4,6,3,7][i]),r,y+184,w,222,'cover',.5,.41)
 v.rect(r,y+184,w,222,vert(v.g,y+184,222,'#0a0c1100','#0a0c1130','#06070bf4'))
 trim(v.g,r,y+184,w,222,'#7d6540',null,5,1.3)
 v.text(d.boss,r+21,y+344,32,ivory,'left',serif,600)
 v.text(need+' 级 · '+(raid?'3–7 人团队':'1–7 人'),r+21,y+383,22,ok?gold:danger)
 v.text(raid?'团队副本':'普通副本',r+w-20,y+383,22,antique,'right')
 v.action('dunDrops','掉落详情',r,y+410,w,210,()=>v.moreLoot=!v.moreLoot)
 if(v.moreLoot)dropInfo(i,raid).forEach((line,j)=>v.text(line,r,y+432+j*29,20,pale,'left',ui,500,0,w))
 else{
  v.para(captions[i+1],r,y+440,w,23,pale,32,ui,2)
  v.text(dropInfo(i,raid)[0],r,y+530,22,gold,'left',ui,500,0,410)
  v.button('moreLoot','掉落详情',r+438,y+499,170,62,()=>v.moreLoot=true)
 }
 const label=need+' 级开启',go=c=>v.propose(c)
 if(!net&&raid){
  v.text('演练人数',r,y+602,22,antique)
  for(let n=2;n<=7;n++)v.button('teamN'+(n-2),String(n),r+109+(n-2)*84,y+571,78,62,()=>v.squad=n,false,v.squad===n)
  v.button('drill',ok?'进入演练':label,r,y+641,w,73,()=>go({op:'travel',zone,training:true,bots:v.squad-1}),true,false,ok)
 }else if(group){
  const host=group.host===f.id
  v.text(group.ready.length+' 人已确认    剩余 '+group.left+' 秒',r,y+603,24,jade)
  if(!ready)v.button('ready',ok?'确认参加':label,r,y+641,w,73,()=>go({op:'party',act:'ready'}),true,false,ok)
  else{
   v.button('unready',host?'取消召集':'取消确认',r,y+641,271,73,()=>a.send({op:'unready'}))
   v.button('launch',host?'立即出发':'等待队长',r+288,y+641,320,73,()=>go({op:'launch'}),true,false,host&&group.ready.length>=(raid?3:1))
  }
 }else{
  const crew=net&&f.party?peers.filter(m=>!m.away).length:0,party=crew>=2
  if(!ok)v.button('lockedDungeon',label,r,y+641,w,73,()=>{},false,false,false)
  else{
   if(!raid)v.button('solo','单人进入',r,y+641,party?280:w,73,()=>go({op:'travel',zone,...(party?{training:'solo'}:{})}),!party)
   if(raid||party)v.button('call',(raid?crew<3:!party)?(raid?'至少 3 人组队':'至少 2 人组队'):leader?'召集队伍':'由队长召集',raid?r:r+296,y+641,raid?w:312,73,()=>go({op:'travel',zone}),true,false,(raid?crew>=3:party)&&leader)
  }
 }
}
