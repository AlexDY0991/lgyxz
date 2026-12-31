import {english,own,either,tr} from '../tongue.js'
import {canBuzz} from '../impact.js'
import {heroes,skills,learned,mastery,code,dungeons,dungeonIds,isRaid,PARTY_MAX,crewMax,crewText,needsParty,soloRaid} from '../core.js'
import {level,reach,pointsLeft,stats,studied,studyHint,ownSkills,legal,resetCost,SKILL_CAP,SKILL_STEP,SKILL_CD,gearIcon,rarity} from '../loot.js'
import {ownLv,styleName,styleOfSave,STYLES} from '../styles.js'
import {told} from './markdoor.js'
import {lootStrip} from './dungeon-loot.js'
import {tabs,room} from './armory.js'
import {routes,levels,zones,openDungeons} from '../world.js'
import {deeds,banner} from './people.js'
import {aiEntry,aiChoices} from './raid-ai.js'
import {echoOf,echoPick,echoLines,picker} from './echo.js'
import {trialPanel,cardGate,talentsOn,talentsWait} from './nightdoor.js'
import {badge} from './pocket.js'
import {serif,ui,number,gold,ivory,antique,jade,danger,dim,pale,vert,horiz,coin,score,mark,trim} from './base.js'

export function signaturePair(v,h,x,y,w,height){
 if(!h.mastery)return
 v.button('signature','专属技 + 回刻',x,y,w,height,()=>{
  Object.assign(v.sheet,{ids:[h.skills[0].id,h.mastery.id,'T01',h.skills[3].id],view:'T01',i:2,tab:0})
 })
}
export function skillPage(v){
 const q=v.sheet,p=v.profile,h=heroes[p.hero-1],training=q.trial,book=q.ids
 const more=room(v),{x,y}=v.shell(training?'演武场':'招式书','',1280+more,748)
 const a=x+34,b=x+747,wide=499+more,left=pointsLeft(p),st=stats(p),hub=v.frame.zone===8
 const known=id=>training||h.skills.some(s=>s.id===id)||studied(p,id)
 const tab=q.tab||0
 v.text(training?'离港后恢复原配置':'可用技能点  '+left,x+either(230,training?330:270),y+41,24,left?gold:dim,'left',ui,600)
 if(training)signaturePair(v,h,b+wide-352,y+12,266,58)
 if(!training&&talentsOn(v)){const X=x+1280+more-330;v.button('toTalents','天赋',X,y+12,200,58,()=>v.open('talents'),true);badge(v,X+192,y+18,talentsWait(v,p))}
 if(!training&&STYLES[p.hero])v.button('toStyles',either('流派 · ','Style · ')+tr(styleName(p.hero,styleOfSave(p))),x+1280+more-(talentsOn(v)?600:330),y+12,250,58,()=>v.open('styles'),true)
 v.divider(b-28,y+104,610)
 const select=(s,j)=>{q.view=s.id;if(j<4)q.i=j}
 const gap=136,tw=gap-8,early=s=>!training&&level(p)<ownLv(s.id)?ownLv(s.id)+' 级学会':''
 book.map(k=>skills[k]).concat(h.passiveSkill).forEach((s,i)=>{
  const X=a+i*gap,sel=s.id===q.view
  v.action('slot'+i,s.name,X,y+93,tw,155,()=>select(s,i))
  if(sel||q.i===i)v.rect(X,y+90,tw,165,vert(v.g,y+90,165,'#b77c3947','#9063331a','#986e4200'))
  v.artIcon(s.icon,X+21,y+97,86,q.i===i?gold:dim,sel||q.i===i)
  if(early(s))mark(v.g,'lock',X+64,y+140,30,ivory)
  const lines=english()?v.lines(s.name,tw-3,21,ui,500):[s.name]
  if(lines.length>1){
   v.center(lines[0],X+64,y+195,21,sel?gold:ivory,0,ui,500,tw-4)
   v.center(lines.slice(1).join(' '),X+64,y+218,21,sel?gold:ivory,0,ui,500,tw-4)
  }else v.center(lines[0],X+64,y+206,22,sel?gold:ivory,0,serif,600,tw-2)
  v.center(i>3?'被动':early(s)?early(s):s.id==='T01'?(q.locked?'本局招式':'演武场试用'):'Lv. '+(1+st.pts[i])+(st.skill[i]?' +'+st.skill[i]:''),X+64,y+244,20,q.i===i?jade:antique,0,ui,500,120)
 })
 const labels=training?['招式选择','推荐搭配']:['招式选择','推荐搭配','我的预设']
 tabs(v,'skillTab',labels,tab,a,y+266,664,i=>q.tab=i,64)
 if(tab===0){
  const available=[...h.skills,...mastery(h,v.app.scout||training),...learned.filter(s=>training||h.electives.includes(s.id)||studied(p,s.id))]
  // Practice lists everything: a fourth row fits by drawing the rows closer.
  const cols=available.length<=9?3:4,step=672/cols,tight=available.length>12,row=tight?65:86,pic=tight?52:61
  available.forEach((s,j)=>{
   const X=a+j%cols*step,Y=y+361+Math.floor(j/cols)*row,ok=known(s.id),inUse=book.indexOf(s.id)
   v.action('learn'+s.id,s.name,X,Y,step-4,row-6,()=>q.view=s.id)
   if(q.view===s.id)v.rect(X-2,Y-2,step-4,row-5,horiz(v.g,X,step,'#9a714450','#805d361a'))
   v.artIcon(s.icon,X,Y+(tight?2:7),pic,inUse>=0?gold:dim,q.view===s.id)
   if(!ok){v.rect(X,Y+(tight?2:7),pic,pic,'#090b1399');mark(v.g,'lock',X+pic/2,Y+(tight?28:37),27,ivory)}
   v.text(s.name,X+67,Y+(tight?15:24),21,ok?ivory:dim,'left',ui,500,0,step-73)
   v.text(inUse>=0?'已装 '+(inUse+1):ok?(s.slot==='终极'?'终极':'可装配'):studyHint(p,s.id),X+67,Y+(tight?43:55),19,inUse>=0?jade:antique,'left',ui,500,0,step-73)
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
 v.text(s.name,b+113,y+133,30,gold,'left',serif,600,0,wide-128)
 v.text(passive?'英雄被动':(ult?'终极技能':'普通技能')+'     冷却 '+s.cd+' 秒'+(early(s)?'     '+early(s):''),b+113,y+178,22,jade)
 const deep=v.para(told(p,s),b,y+246,wide-16,24,ivory,37,ui,5)
 if(s.id==='T01')v.para(s.why,b,y+248+deep,wide-16,21,antique,28,ui,2)
 if(s.id===h.mastery?.id)v.para(s.why,b,y+248+deep,wide-16,21,antique,28,ui,1)
 const swap=!training&&at>=0&&at!==slot&&at!==3
 if(at>=0&&!training){
  const cap=SKILL_CAP[at]+1
  const lv=p.pts[at]+1,n=(wide-16-(cap-1)*7)/cap
  v.text('等级  '+lv+' / '+cap+(st.skill[at]?'     装备 +'+st.skill[at]:''),b,y+436,24,gold,'left',ui,600)
  for(let i=0;i<cap;i++)trim(v.g,b+i*(n+7),y+462,n,13,i<lv?null:'#5a4a36',i<lv?'#f0c778':'#0b0d11',2,1)
  v.para('每升一级，伤害、治疗、护盾 +'+Math.round(SKILL_STEP*100)+'%，冷却 −'+Math.round(SKILL_CD*100)+'%。',b,y+494,wide-16,20,pale,24,ui,2)
  const many=left>1&&cap-lv>1,from=b+(swap?256:0),len=wide-16-(swap?256:0),one=many?Math.round(len*.6):len
  v.button('up'+at,lv>=cap?'已满级':left>0?'升级':'没有技能点',from,y+530,one,67,()=>v.gear({op:'skillUp',i:at}),false,false,left>0&&lv<cap)
  if(many)v.button('max'+at,cap-lv>left?'全部点上':'升满',from+one+8,y+530,len-one-8,67,()=>v.gear({op:'skillUp',i:at,all:true}))
 }else if(!passive){
  v.button('assign',!ok?studyHint(p,s.id):at===slot?'已装配':(at>=0?'交换至':'装配至')+'第 '+(slot+1)+' 格',b,y+525,wide-16,72,()=>{
   if(at>=0)book[at]=book[slot]
   book[slot]=s.id;q.i=slot
  },false,false,ok&&at!==slot)
 }
 if(swap)v.button('swap','换至第 '+(slot+1)+' 格',b,y+530,244,67,()=>{book[at]=book[slot];book[slot]=s.id;q.i=slot})
 const valid=legal(p,p.hero,book,training)
 score(v.g,a,y+616,1207+more)
 v.button('initial','恢复本职',a,y+639,200,72,()=>{q.ids=ownSkills(p.hero);q.i=0;q.view=q.ids[0]})
 if(training||v.frame.me.loan)v.button('endLoan','结束试招',a+215,y+639,206,72,()=>{v.gear({op:'endLoan'});v.close()})
 else if(hub)v.button('borrow','演武场',a+215,y+639,206,72,()=>v.open('practice'))
 if(!training)v.button('resetPts','重置技能点',a+436,y+639,222,72,()=>v.ask('重置技能点','消耗 '+resetCost(p)+' 金币，返还已分配的技能点。',()=>{v.back();v.gear({op:'skillReset'})}),false,false,hub&&p.pts.some(Boolean)&&p.gold>=resetCost(p))
 v.button('bind',q.locked?'本局招式':valid?training?'开始试招':'确认装配':'需保留本职招式',b,y+639,wide-16,72,()=>{
  v.gear({op:training?'loan':'book',ids:book.slice()})
  if(training)v.close()
 },true,false,valid&&!q.locked)
}

export function settingsPage(v){
 const {x,y}=v.shell('游戏设置','',1110,762),s=v.app.settings
 const options=[
  ['quality','渲染精度',['流畅','均衡','精细'],['low','normal','high']],
  ['zoom','视野距离',['近景','标准','开阔','远景'],[277,352,440,535]],
  ['motion','天气、镜头震动与特写'],['map','小地图'],['numbers','战斗数值'],['ring','脚下光圈'],['names','头顶名字'],['sound','声音'],['music','背景音乐'],['saver','省电（30 帧）'],
  // Safari on iPhone cannot vibrate; the switch only shows where it works.
  ...(canBuzz()?[['haptic','手机震动']]:[])
 ]
 options.forEach(([id,label,names=['关闭','开启'],values=[false,true]],i)=>{
  const wide=i<2,X=x+37+(wide?0:i%2*535),Y=y+100+(wide?i:1+(i>>1))*78
  const width=(wide?812:289)/names.length
  v.text(label,X,Y+34,25,ivory,'left',serif,600)
  const val=id==='zoom'?values.reduce((a,b)=>Math.abs(a-s.zoom)<=Math.abs(b-s.zoom)?a:b):s[id]
  if(wide){names.forEach((n,j)=>v.button('set'+id+j,n,X+202+j*width,Y,width-8,66,()=>v.app.setting(id,values[j]),false,values[j]===val));return}
  // One switch: a tap anywhere on the row turns it over.
  const g=v.g,sx=X+390,on=!!val
  v.rect(X-14,Y,501,66,'#ffffff08')
  v.action('set'+id+(on?0:1),label,X-14,Y,501,66,()=>v.app.setting(id,!on))
  g.beginPath();g.roundRect(sx,Y+13,82,40,20);g.fillStyle=on?'#3f7a62':'#22211f';g.fill();g.strokeStyle=on?'#8fe0bb':'#5f5342';g.lineWidth=1.5;g.stroke()
  g.beginPath();g.arc(sx+(on?61:21),Y+33,15,0,Math.PI*2);g.fillStyle=on?'#eafff4':'#8d8475';g.fill()
 })
 {const X=x+37+options.length%2*535,Y=y+100+(1+(options.length>>1))*78
  v.text('语言',X,Y+34,25,ivory,'left',serif,600)
  v.button('tongue',english()?own('中文'):'English',X+274,Y,198,66,()=>v.app.language(english()?'zh':'en'))}
 v.button('reset','恢复默认',x+37,y+656,252,72,()=>v.app.defaults())
 v.button('done','完成',x+765,y+656,280,72,()=>v.back(),true)
}

/** One of the places in the party. */
function seat(v,m,x,y,w,group,open){
 const g=v.g,h=186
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
/** The last cell calls for company in the world chat. */
function recruit(v,x,y,w,open){
 const g=v.g,h=186,a=v.app,left=Math.ceil(30-(v.time-(v.calledAt??-99))),ok=open&&left<=0
 trim(g,x,y,w,h,ok?'#a27a49':'#4b4132',vert(g,y,h,ok?'#4a3322':'#14161b','#14110f'),5,1.4)
 mark(g,'audio',x+w/2,y+70,44,ok?gold:'#665d50',1.6)
 v.center('世界招募',x+w/2,y+124,22,ok?ivory:'#7d7466',0,ui,600,w-10)
 v.center(left>0?left+' 秒后可再发':'喊人来组队',x+w/2,y+154,18,ok?antique:'#665d50',0,ui,500,w-10)
 if(ok)v.action('recruit','世界招募',x,y,w,h,()=>{
  const n=dungeons[dungeonIds.indexOf(v.partyAt)]?.name||'野外刷怪'
  v.calledAt=v.time
  a.send({op:'chat',channel:'world',text:'招募队友：'+n+'，'+Math.max(1,v.frame.peers.filter(m=>!m.bot).length)+'/'+PARTY_MAX+' 人。点我的名字可申请入队'})
  v.notice('已在世界频道发出招募')
 })
}
export function partyPage(v,captions){
 const f=v.frame,p=v.profile,a=v.app,net=a.online,group=f.prep,leader=f.party?.leader===f.id
 const {x,y}=v.shell(net?'队伍与副本':'副本','',1280,748)
 const l=x+34,r=x+636,w=608
 const send=(act,data={})=>a.send({op:'party',act,...data})
 v.divider(r-24,y+105,606)
 const peers=f.peers.filter(m=>!m.bot),crowd=net?peers:f.peers,mayInvite=net&&(!f.party||leader)&&peers.length<PARTY_MAX
 v.text(net?'我的队伍   '+Math.max(1,peers.length)+' / '+PARTY_MAX:'本地冒险',l,y+127,27,gold,'left',serif,600)
 if(net)v.text(a.latency?a.latency+' ms':'测速中',l+566,y+127,21,a.latency>300?danger:a.latency>150?gold:jade,'right')
 // Two rows of seats. Tap a teammate to act on them, an empty seat to fill it.
 const self={id:f.id,name:f.me.name,nick:p.name,hero:p.hero,lv:f.me.stat.lv,hp:f.me.hp,mhp:f.me.mhp,same:true,lead:!!f.party&&leader}
 const seats=(f.party||!net?crowd:[self]).slice(0,PARTY_MAX),cols=(PARTY_MAX+1)/2,cell=(563+9)/cols,at=i=>[l+i%cols*cell,y+156+Math.floor(i/cols)*196,cell-9]
 for(let i=0;i<(net?PARTY_MAX:seats.length);i++)seat(v,seats[i],...at(i),group,mayInvite)
 if(net)recruit(v,...at(PARTY_MAX),mayInvite)
 const who=seats.find(m=>m.id===v.partyPick&&m.id!==f.id)
 if(who){
  const acts=deeds(v,{...who,info:v.partyInfo?.id===who.id?v.partyInfo:null}).filter(d=>['inspect','askTrade','whoChat','whoAdd'].includes(d[0]))
  if(leader&&!who.bot)for(const [act,label] of [['lead','转让队长'],['kick','移出']])
   acts.push([act,label,()=>v.ask(label,'选中队员  '+(who.nick||who.name),()=>{v.back();send(act,{id:who.id});v.partyPick=0}),true])
  const each=(566-(acts.length-1)*8)/acts.length
  acts.forEach(([id,label,run,on],i)=>v.button(id,{askTrade:'交易',inspect:'装备',whoAdd:label.includes('已')?'已申请':'加好友'}[id]||label,l+i*(each+8),y+558,each,70,()=>{if(id==='whoChat')v.close();run()},false,false,on))
 }else v.text(net?'同图队友每人 +10% 经验，最多 +40%':'团队副本人不够时，可带 AI 队友',l,y+594,22,pale,'left',ui,500,0,566)
 if(net){
  const row=f.party?[['inviteName','邀请玩家',()=>a.invitePlayer(),mayInvite],['friendList','好友',()=>{v.close();a.friends()},true],['leaveParty','离开队伍',()=>v.ask('离开队伍','确定退出当前队伍？',()=>{v.back();send('leave')}),true]]:
   [['makeParty','创建队伍',()=>send('create'),true],['inviteName','邀请玩家',()=>a.invitePlayer(),true],['friendList','好友',()=>{v.close();a.friends()},true]]
  row.forEach(([id,label,run,on],i)=>v.button(id,label,l+i*192,y+641,182,73,run,id==='makeParty',false,on))
  banner(v,f,y+14)
 }
 // A call for the night modes is answered on their own page.
 const night=group&&zones[group.id]?.trial
 const ids=dungeonIds,reg=group&&!night?zones[group.id].region:ids.includes(v.partyAt)?v.partyAt:'S1',i=ids.indexOf(reg)
 const zone=routes[reg][0],d=dungeons[i],need=levels[reg],raid=isRaid(i),required=needsParty(reg),ok=reach(p)>=need,ready=group?.ready.includes(f.id)
 const open=openDungeons(v.app.scout)
 picker(v,'dun',open.map(q=>dungeons[q].name),open.indexOf(i),r,y+102,w,66,j=>{v.partyAt=ids[open[j]]},!group)
 v.image('map'+code(routes[reg].at(-1)),r,y+184,w,222,'cover',.5,.41)
 v.rect(r,y+184,w,222,vert(v.g,y+184,222,'#0a0c1100','#0a0c1130','#06070bf4'))
 trim(v.g,r,y+184,w,222,'#7d6540',null,5,1.3)
 v.text(d.boss,r+21,y+344,32,ivory,'left',serif,600)
 v.text(need+' 级 · '+crewText(reg),r+21,y+383,22,ok?gold:danger)
 v.text(soloRaid(reg)?'三人难度起':raid?'团队副本':'普通副本',r+w-20,y+383,22,antique,'right')
 const echo=echoOf(v,p,i,group),hard=echoLines(echo)
 echoPick(v,p,i,group,r+w-262,y+194,252,62,25,echo?gold:ivory)
 if(aiChoices(v,reg,zone,echo,r,y+641,w,73))return
 if(!group&&cardGate(v,need,r,y+641,w,73))return
 v.para(hard?hard[0]:captions[i+1],r,y+437,w,23,hard?danger:pale,30,ui,2)
 lootStrip(v,i,echo,r,y+482,w,78)
 const label=need+' 级开启',go=c=>v.propose(c)
 if(!net&&raid){
  v.text('演练人数',r,y+602,22,antique,'left',ui,400,0,102)
  const most=crewMax(reg),step=(w-103)/(most-1)
  for(let n=2;n<=most;n++)v.button('teamN'+(n-2),either(n+' 人',''+n),r+109+(n-2)*step,y+571,step-6,62,()=>v.squad=n,false,v.squad===n)
  if(ok&&aiEntry(v,reg,zone,echo,r,y+641,w,73))return
  if(!required)v.button('solo',ok?'正式单刷':label,r,y+641,280,73,()=>go({op:'travel',zone,echo}),true,false,ok)
  v.button('drill',ok?'进入演练':label,required?r:r+296,y+641,required?w:312,73,()=>go({op:'travel',zone,training:true,bots:v.squad-1,echo}),true,false,ok)
 }else if(night)v.button('toNight',zones[group.id].name+'正在召集 · 去看看',r,y+641,w,73,()=>v.open(trialPanel(group.id)),true)
 else if(group){
  const host=group.host===f.id
  v.text(group.ai===2?'随行两名 · 四人难度 · AI 榜':group.mirrors?'本次带一名镜像，成绩计入 AI 榜。':group.ai?'本次带一名 AI，成绩计入 AI 榜。':group.ready.length+' 人已确认    剩余 '+group.left+' 秒',r,y+603,24,jade)
  if(!ready)v.button('ready',ok?'确认参加':label,r,y+641,w,73,()=>go({op:'party',act:'ready'}),true,false,ok)
  else{
   v.button('unready',host?'取消召集':'取消确认',r,y+641,271,73,()=>a.send({op:'unready'}))
   v.button('launch',host?'立即出发':'等待队长',r+288,y+641,320,73,()=>go({op:'launch'}),true,false,host&&group.ready.length>=(required&&!group.ai?3:raid?2:1))
  }
 }else{
  const crew=net&&f.party?peers.filter(m=>!m.away).length:0,party=crew>=2
  if(ok&&aiEntry(v,reg,zone,echo,r,y+641,w,73))return
  if(!ok)v.button('lockedDungeon',label,r,y+641,w,73,()=>{},false,false,false)
  else{
   if(!required)v.button('solo','单人进入',r,y+641,party?280:w,73,()=>go({op:'travel',zone,echo,...(party?{training:'solo'}:{})}),!party)
   if(required||party)v.button('call',required&&crew<3?'至少 3 人组队':leader?'召集队伍':'由队长召集',required?r:r+296,y+641,required?w:312,73,()=>go({op:'travel',zone,echo}),true,false,(required?crew>=3:party)&&leader)
  }
 }
}
