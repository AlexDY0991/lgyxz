/** Time Rift, talents, 守夜战 and 回响之塔 with what they draw
 * over the world, and the twenty-four small bells. A part of its own. */
import {TIERS,TALENT_LV,talentsWait} from '../talents.js'
import {FORK_LV,forked,forksOf,forksWait} from '../forks.js'
import {forkPairs} from '../forktalk.js'
import {styleName,styleOfSave} from '../styles.js'
import {heroes} from '../core.js'
import {badge} from './pocket.js'
import {VIGIL,TOWER,WAVES,FULL,TRIAL_LV,trialMax,towerOf,vigilOf} from '../trial-calendar.js'
import {blessing,RIFT,ROOMS,riftPay} from '../boons.js'
export {todayPage} from './today.js'
export {weekPage} from './weekpage.js'
import {BELLS,PRIZES,bellState,bellsBack,bellsHeld} from '../returns.js'
import {level,reach,haulText} from '../loot.js'
import {cardGate} from './nightdoor.js'
import {ORANGE,RED,PK_LV,CALM} from '../pk.js'
import {zones} from '../world.js'
import {either,tr} from '../tongue.js'
import {clamp,dst} from '../core.js'
import {arc,dot,line,lozenge,glowAt,shade} from '../ink.js'
import {trim,vert,horiz,score,mark,coin,timer,ivory,antique,gold,jade,danger,pale,dim,serif,ui,number} from './base.js'

// ---- 招式与天赋 ------------------------------------------------------------
/** Columns of cards; a tap chooses, a tap on another changes it. */
export function talentPage(v){
 const {x,y}=v.shell(forked(v.profile.hero)?'招式与天赋':'天赋','',1240,724),g=v.g,p=v.profile,lv=level(p),h=heroes[p.hero-1],style=styleOfSave(p),pairs=forked(p.hero)&&forkPairs(p.hero,style)
 const tab=v.forkTab=pairs?v.forkTab||0:1,a=x+34,wide=1172
 const wait=[forksWait(p,lv),talentsWait(p.talent,lv)]
 ;['招式变体','天赋'].forEach((s,i)=>{if(i||pairs){v.button('forkTab'+i,s,x+either(270,330)+i*196,y+12,184,58,()=>{v.forkTab=i;v.refresh()},tab===i);badge(v,x+either(270,330)+i*196+176,y+18,wait[i])}})
 if(!tab)v.text(either('流派 · ','Style · ')+tr(styleName(p.hero,style)),x+1130,y+41,22,antique,'right',ui,500,0,360)
 const cols=tab?TIERS.map((t,i)=>({name:t.en?either(t.name,t.en):t.name,lv:TALENT_LV[i],at:p.talent[i],list:t.list.map(o=>[o.name,o.text]),pick:n=>v.gear({op:'talent',i,n})})):
  pairs.map((list,i)=>({name:i<4?h.skills[i].name:'终结',icon:i<4?h.skills[i].icon:h.passiveSkill.icon,lv:FORK_LV[i],at:forksOf(p)[i],list,pick:n=>v.gear({op:'fork',i,n})}))
 const gap=12,cw=(wide-gap*(cols.length-1))/cols.length,head=106,rows=cols[0].list.length,top=y+92+head,ch=(530-head-gap*(rows-1))/rows,size=tab?either(19,17):either(21,18),step=tab?either(25,22):either(30,24),low=tab?either(66,62):either(82,74)
 cols.forEach((c,i)=>{
  const X=a+i*(cw+gap),shut=lv<c.lv
  v.rect(X,y+92,cw,head-10,horiz(g,X,cw,shade(h.color,.10),shade(h.color,.26),shade(h.color,.06)))
  if(c.icon)v.artIcon(c.icon,X+12,y+104,72,shut?dim:gold)
  const tx=X+(c.icon?96:20)
  v.text(c.name,tx,y+124,either(26,22),shut?dim:ivory,'left',serif,600,1,cw-(c.icon?104:36))
  v.text(shut?either(c.lv+' 级开放','Level '+c.lv):c.at?'已选':'请选一个',tx,y+160,20,shut?dim:c.at?jade:gold,'left',ui,500,0,cw-(c.icon?104:36))
  c.list.forEach(([name,text],j)=>{
   const Y=top+j*(ch+gap),sel=c.at===j+1,on=v.action('fork'+i+'-'+j,name,X,Y,cw,ch,()=>shut?v.notice(c.lv+' 级开放'):sel||c.pick(j+1))
   trim(g,X,Y,cw,ch,sel?gold:on?antique:'#4d4233',vert(g,Y,ch,sel?shade(h.color,.30):'#1c1d20','#111317'),7,sel?2.6:1.3)
   g.save();if(shut)g.globalAlpha*=.55
   v.text(name,X+20,Y+(tab?30:36),either(tab?26:28,tab?21:23),sel?gold:ivory,'left',serif,600,2,cw-70)
   if(sel)mark(g,'check',X+cw-30,Y+(tab?30:36),26,jade)
   v.para(either(text,tr(text)),X+20,Y+low,cw-(tab?28:36),size,pale,step,ui,Math.floor((ch-low)/step+.8)) // One size on every card, in English too.
   g.restore()
  })
 })
 const free=tab?'每类选一个 · 免费，不在战斗中随时能换':'每招选一种 · 免费，不在战斗中随时能换'
 if(tab)v.center(free,x+620,y+668,21,antique,0,ui,500)
 else{v.text(free,a+6,y+668,21,antique,'left',ui,500);v.text('削韧：打空敌人的韧性，它会倒下 5 秒',a+wide-6,y+668,21,dim,'right',ui,500)}
}

// ---- 野外 PK ---------------------------------------------------------------
const law=[
 ['攻击开关','打开后，招式会伤到附近玩家（队友除外）。关闭时仍可还手。'],
 ['橙名','先动手打无辜的人，名字变橙 '+ORANGE+' 秒。这时谁都可以还手，不算错。'],
 ['红名','击倒无辜的人就会红名，每次 '+RED/60+' 分钟。站在野外按正常速度消退，在安全区、云冠港和副本里要 4 倍时间。'],
 ['掉东西','倒下可能掉背包、身上的装备和石头。上锁的装备不会掉。红名掉得更多，上锁也没用。'],
 ['安全区','营地和路口附近不能动手。'+PK_LV+' 级以下的人受保护，刚站起来 '+CALM+' 秒内也不会挨打。']
]
export function feudPage(v){
 const {x,y}=v.shell('野外 PK','',1240,724),g=v.g,k=v.frame.pk||{},p=v.profile,a=x+34,lw=440,ok=level(p)>=PK_LV
 const name=k.red?['红名','#ff5a4e','还要 '+timer(k.red)+(k.safe||!k.wild?'  ·  在野外快 4 倍':'  ·  任何人都能攻击你')]:k.orange?['橙名','#ffae42','还有 '+k.orange+' 秒  ·  谁都可以还手']:['白名','#e9f2ee','没有人能随便攻击你而不受罚']
 trim(g,a,y+96,lw,276,k.on?'#ff8a5c':'#766041',vert(g,y+96,276,k.on?'#3d211a':'#1c1d20','#101216'),6,k.on?2.4:1.3)
 v.text('攻击开关',a+24,y+136,30,ivory,'left',serif,600,1)
 v.text(k.on?'开':'关',a+lw-24,y+137,30,k.on?'#ff9a72':dim,'right',serif,700)
 v.para(k.on?'招式会伤到附近玩家':'不会伤到其他玩家',a+24,y+178,lw-48,22,pale,31,ui,2)
 v.button('feudSwitch',!ok?PK_LV+' 级开启':k.on?'关掉':'打开',a+20,y+276,lw-40,78,()=>v.app.send({op:'pk',act:'switch',on:!k.on}),!k.on,false,ok)
 trim(g,a,y+390,lw,112,'#5a4a36',vert(g,y+390,112,'#17181b','#0f1115'),6,1.3)
 v.text('你的名字',a+24,y+424,22,dim);v.text(name[0],a+lw-24,y+424,28,name[1],'right',serif,700,1);v.text(name[2],a+24,y+468,21,antique,'left',ui,500,0,lw-48)
 v.text('最近的交手',a,y+534,22,antique,'left',ui,600)
 const list=k.fights||[]
 if(!list.length)v.text('还没有和谁交过手',a,y+572,21,dim)
 list.slice(0,3).forEach((q,i)=>{
  const Y=y+572+i*40;v.text((q.win?'击倒 ':'败给 ')+q.name,a,Y,22,q.win?jade:danger,'left',ui,600,0,190)
  v.text(q.lost.length?'掉落 '+q.lost.join('、'):'没有掉东西',a+202,Y,20,pale,'left',ui,400,0,lw-202)
 })
 const b=a+lw+36,w=x+1240-34-b
 let Y=y+116
 for(const [t,line] of law){v.text(t,b,Y,25,gold,'left',serif,600,1);Y+=36+v.para(line,b,Y+35,w,22,pale,31,ui,3)+15}
}

// ---- Where to tonight ------------------------------------------------------
const say={
 [VIGIL]:['守夜战','守住场地中央的钟。撑过 '+WAVES+' 波后可继续挑战。','每两波选一次祝福 · 钟蓄满后可敲响'],
 [TOWER]:['回响之塔','逐层挑战，每 5 层一个首领，倒下即结束。','每层选一次祝福 · 每 5 层首通有奖励，每周重置']
}
export function nightPage(v){
 const {x,y}=v.shell('守夜人的火堆','',1240,724),g=v.g,f=v.frame,p=v.profile,lv=level(p),now=Date.now(),ok=lv>=TRIAL_LV
 const call=f.prep
 ;[VIGIL,TOWER].forEach((id,i)=>{
  const w=572,X=x+34+i*(w+28),[name,what,how]=say[id],most=trialMax(id),there=call?.id===id
  trim(g,X,y+96,w,594,there?gold:'#766041','#0d1117',6,there?2.4:1.3)
  v.image('map'+id,X+3,y+99,w-6,204,'cover',.5,.5);v.rect(X+3,y+190,w-6,113,vert(g,y+190,113,'#0a0c1100','#0a0c11f2'))
  v.text(name,X+22,y+272,36,ivory,'left',serif,600,2);v.text('1–'+most+' 人   ·   '+TRIAL_LV+' 级',X+w-22,y+274,23,ok?gold:danger,'right')
  let Y=y+336;Y+=v.para(what,X+22,Y,w-44,23,pale,32,ui,3)+8;v.para(how,X+22,Y,w-44,21,antique,30,ui,2)
  score(g,X+22,y+500,w-44)
  if(id===VIGIL){const d=vigilOf(p,now),rest=Math.max(0,FULL-d[1]);v.text(d[2]?'最好成绩   守住 '+d[2]+' 波':'暂无成绩',X+22,y+530,23,ivory);v.text(rest?'今天还有 '+rest+' 次完整奖励':'今日完整奖励已领完，再打奖励减少',X+22,y+566,22,rest?jade:dim,'left',ui,500,0,w-44)}
  else{const t=towerOf(p,now);v.text(t[2]?'最好成绩   第 '+t[2]+' 层'+(t[1]?'   ·   本周 第 '+t[1]+' 层':''):'暂无成绩',X+22,y+530,23,ivory,'left',ui,500,0,w-44);v.text('下一份奖励在第 '+(t[3]-t[3]%5+5)+' 层',X+22,y+566,22,jade)}
  trialButtons(v,id,X,y+604,w)
 })
}
function trialButtons(v,id,X,Q,w){
 const f=v.frame,a=v.app,call=f.prep,there=call?.id===id,need=zones[id].minLevel,ok=reach(v.profile)>=need
 const crew=a.online&&f.party?f.peers.filter(m=>!m.away&&!m.bot).length:1,leader=f.party?.leader===f.id,most=trialMax(id),go=c=>v.propose(c)
 if(there){
  const mine=call.ready.includes(f.id),host=call.host===f.id
  v.button('ready',mine?host?'取消召集':'取消确认':'确认参加',X+18,Q,mine?210:w-36,70,()=>mine?a.send({op:'unready'}):go({op:'party',act:'ready'}),!mine,false,ok)
  if(mine)v.button('launch',host?'立即出发 · '+call.ready.length+' 人':'等待队长 · '+call.left+' 秒',X+240,Q,w-258,70,()=>go({op:'launch'}),true,false,host&&call.ready.length>=2)
 }else if(cardGate(v,need,X+18,Q,w-36,70)){}
 else if(!ok)v.button('night'+id,need+' 级开启',X+18,Q,w-36,70,()=>{},false,false,false)
 else{
  const team=crew>=2,half=(w-48)/2
  v.button('night'+id,'单人进入',X+18,Q,team?half:w-36,70,()=>go({op:'travel',zone:id,training:'solo'}),!team,false,!call)
  if(team)v.button('nightCall'+id,crew>most?'最多 '+most+' 人':leader?'召集队伍':'由队长召集',X+30+half,Q,half,70,()=>go({op:'travel',zone:id}),true,false,leader&&crew<=most&&!call)
 }
}
export function riftPage(v){
 const {x,y}=v.shell('时间裂隙','',1240,724),g=v.g,X=x+622,w=584
 const cx=x+318,cy=y+383
 trim(g,x+34,y+96,568,594,'#9c8055','#07111b',6)
 v.image('map69',x+37,y+99,562,588,'cover')
 v.rect(x+37,y+99,562,588,vert(g,y+99,588,'#07182499','#07131c66','#060b11fa'))
 g.save();g.translate(cx,cy-26)
 glowAt(g,'#061322',0,0,269,.92)
 glowAt(g,'#64c8df',0,0,135,.32)
 for(const r of [162,184,195,207])arc(g,r,'#d5bb8599',1.5)
 for(let i=0;i<60;i++){
  line(g,[0,-184,0,i%5?-178:-163],i%5?'#a5cfdc88':gold,2)
  if(!(i%5))lozenge(g,0,-195,6,gold,antique)
  g.rotate(Math.PI/30)
 }
 g.rotate(-v.time*.18);line(g,[0,28,0,-160],jade,2)
 g.rotate(v.time*.22+1.1);line(g,[0,22,0,-112],gold,5)
 g.restore()
 v.artIcon('rewind',cx-47,cy-73,94,gold)
 v.center('1–3 人   ·   20 级   ·   约 10–15 分钟',cx,y+630,26,ivory,0,ui,500,530)
 trim(g,X,y+96,w,594,'#766041','#0d1117',6)
 const rows=[
  ['十五层裂隙 · 推荐全身传说 +6','躲开紫圈，外环亮起时回到中心。每人两次容错，全队共享，用完再中即失败。'],
  ['选择本局招式','保留原招式，或试用专属技和回刻。施放第二格后，三秒内用第三格重置专属技。'],
  ['通关奖励',haulText(riftPay)]
 ]
 rows.forEach(([title,desc],i)=>{
  const Y=y+143+i*157
  v.text(title,X+28,Y,28,gold,'left',serif,600,1,520)
  v.para(desc,X+28,Y+48,w-54,23,ivory,31,ui,3)
 })
 v.text('每层选一次祝福，离开后失效',X+28,y+560,21,jade,'left',ui,400,0,w-56)
 trialButtons(v,RIFT,X,y+604,w)
}


// ---- Over the world --------------------------------------------------------
const picked=(v,id)=>()=>v.app.send(id)
export function trialHud(v,f){
 const s=f.trial,g=v.g,w=v.W,h=v.H,mid=w/2,pad=v.app.pad
 if(s.over)return verdict(v,f,s.over)
 const wide=pad?380:430,top=pad?30:30,night=f.zone===VIGIL
 glowAt(g,'#040507',mid,top+24,wide*.8,.75,90)
 if(!f.boss){
  const o=f.objective
  v.text(s.n?o.title+(s.phase==='rest'?' · '+o.hint:''):zones[f.zone].name,mid,top,25,gold,'center',ui,600,0,wide+50,true)
  if(night){
   const X=mid-wide/2,low=s.bell<35
   trim(g,X-3,top+20,wide+6,20,s.struck?'#ff8f6a':'#a98753','#120d0ef0',4,s.struck?2.6:1.3)
   v.rect(X,top+23,wide*s.bell/100,14,vert(g,top+23,14,low?'#ff9a76':'#ffe0a0',low?'#a3322a':'#a9752f'))
   v.text('钟  '+s.bell+'%',mid,top+31,17,'#fff6e3','center',number,700,0,wide,true)
   const full=s.charge>=1
   v.rect(X,top+46,wide,6,'#0b0c0ee0');v.rect(X,top+46,wide*s.charge,6,full?'#fff1c4':'#7fb8d8')
   if(full)v.text('钟蓄满了 · 到钟旁敲响它',mid,top+72,21,gold,'center',ui,600,0,wide+60,true)
  }
 }
 const timed=s.limit&&s.phase==='fight'
 if(timed){
  const hint=s.pulse==='ring'?'回到圈心':s.pulse?'躲开紫圈':'时裂'
  v.text(hint+'   '+s.cracks+' / '+s.limit,mid,f.boss?144:top+31,23,s.limit-s.cracks===1?danger:'#e2bdff','center',ui,600,0,wide,true)
 }
 const mine=Object.entries(s.have),z=pad?40:34
 mine.forEach(([k,n],i)=>{
  const X=mid-mine.length*(z+6)/2+i*(z+6),Y=f.boss?(timed?164:132):top+(timed?50:night?s.charge>=1?94:68:24)
  v.image(blessing(k).icon,X,Y,z,z);trim(g,X,Y,z,z,'#a98753',null,3,1.2)
  if(n>1)v.text(n,X+z-3,Y+z-7,18,'#fff','right',number,700,0,30,true)
 })
 if(s.phase!=='pick')return
 if(!s.offer){if(s.wait)v.text('等同伴选择祝福 · '+s.left+' 秒',mid,h*.36,24,ivory,'center',ui,600,0,500,true);return}
 // Three to choose from.
 const cw=pad?284:274,ch=pad?286:272,gap=22,X0=mid-(3*cw+2*gap)/2,Y=h*.5-ch/2+(pad?14:0)
 v.rect(X0-40,Y-74,3*cw+2*gap+80,ch+110,'#080a0dd8');v.rect(X0-40,Y-74,3*cw+2*gap+80,2,gold)
 v.text(f.zone===RIFT&&!s.n?'选择本局招式':'选一个祝福',mid-20,Y-38,30,gold,'right',serif,600,2,420,true);v.text(s.left+' 秒后自动选',mid+14,Y-37,22,pale,'left',ui,500,0,300,true)
 s.offer.forEach((k,i)=>{
  const b=blessing(k),X=X0+i*(cw+gap),have=s.have[k]||0,on=v.action('boon'+i,b.name,X,Y,cw,ch,picked(v,{op:'boon',i}))
  trim(g,X,Y,cw,ch,on?gold:'#a27a49',vert(g,Y,ch,on?'#5a3d28':'#33261c','#121317'),7,on?2.6:1.6)
  v.artIcon(b.icon,X+cw/2-38,Y+20,76,gold)
  v.center(b.name,X+cw/2,Y+126,29,ivory,2,serif,600,cw-20)
  const lines=v.lines(b.text,cw-26,22,ui,500);lines.slice(0,4).forEach((t,j)=>v.text(t,X+cw/2,Y+166+j*29,22,pale,'center',ui,500,0,cw-28))
  if(have)v.text('已有 ×'+have,X+cw-12,Y+20,19,jade,'right',ui,600)
 })
}
function verdict(v,f,r){
 v.notes=[]
 const g=v.g,w=760,h=470,x=v.W/2-w/2,y=v.H/2-h/2,tower=f.zone===TOWER
 v.rect(0,0,v.W,v.H,'#05060899');trim(g,x,y,w,h,'#a27a49',vert(g,y,h,'#211b18f6','#0d0f13f8'),8,1.8)
 glowAt(g,'#e9a94e',v.W/2,y+76,300,.28,90)
 v.center(f.zone===RIFT?'时间裂隙 · '+r.n+' / '+ROOMS:tower?'爬到了第 '+r.n+' 层':'守住了 '+r.n+' 波',v.W/2,y+70,44,r.n?gold:pale,3,serif,700,w-60)
 v.center([r.why,r.best&&r.n?'新纪录':'',r.full===false?'今天的完整奖励已领完':''].filter(Boolean).join('   ·   '),v.W/2,y+124,23,r.best&&r.n?jade:antique,0,ui,500,w-60)
 const pay=[['经验',r.xp,ivory],['金币',r.gold,gold],['祝福之石',r.bless,'#a9c9ff'],['灵魂之石',r.soul,'#e0a8ff'],['洗炼石',r.stone,'#b5df97']].filter(q=>q[1])
 pay.forEach(([name,n,c],i)=>{const X=x+w*(i+.5)/pay.length;v.center(name,X,y+184,22,dim,0,ui,500);v.center('+'+coin(n),X,y+222,32,c,0,number,600)})
 const items=r.items||[]
 items.slice(0,3).forEach((t,i)=>v.center('获得  '+t.name,v.W/2,y+270+i*33,24,t.rank===4?'#f5aa58':'#c99bf1',0,ui,600,w-60))
 if(!pay.length&&!items.length)v.center('没有奖励',v.W/2,y+230,24,pale,0,ui,500)
 v.button('trialLeave','离开',x+40,y+h-98,220,70,()=>v.app.send({op:'return'}))
 v.button('trialAgain','再来一次',x+280,y+h-98,w-320,70,()=>v.app.send({op:'retry'}),true)
}

// ---- 归还小钟 ----------------------------------------------------------------
export function bellPage(v){
 const {x,y}=v.shell('归还小钟','',1240,724),g=v.g,p=v.profile,f=v.frame,back=bellsBack(p),held=bellsHeld(p),told=v.bellsTold
 if(told&&v.bellAt===undefined)v.bellAt=told.bells[0]
 const at=BELLS.find(b=>b.id===v.bellAt)||held[0]||BELLS[0],a=x+34,cw=122,ch=112
 v.text('已归还 '+back+' / '+BELLS.length+(held.length?'   ·   身上带着 '+held.length+' 口':''),x+either(246,330),y+41,24,held.length?gold:antique,'left',ui,600)
 BELLS.forEach((b,i)=>{
  const X=a+i%6*(cw+8),Y=y+98+(i/6|0)*(ch+8),n=bellState(p,b),sel=b===at
  const on=v.action('bell'+i,b.name,X,Y,cw,ch,()=>{v.bellAt=b.id})
  trim(g,X,Y,cw,ch,sel||on?gold:n===2?'#a98753':n?jade:'#3c362c',n===2?vert(g,Y,ch,'#3d2f1e','#15130f'):'#0e1115',5,sel?2.4:1.3)
  g.save();if(!n)g.globalAlpha*=.22;v.image('g13',X+cw/2-31,Y+8,62,62);g.restore()
  v.center(n?b.name:'未找到',X+cw/2,Y+90,19,n===2?gold:n?ivory:'#6d6456',0,ui,500,cw-8)
  if(n===1)dot(g,X+cw-14,Y+14,6,jade)
 })
 // A present for every fourth one.
 const line0=y+98+4*(ch+8)+34,W=6*(cw+8)-8
 v.rect(a,line0,W,8,'#191613');v.rect(a,line0,W*back/BELLS.length,8,horiz(g,a,W,'#a57a3e','#ffdf9c'))
 PRIZES.forEach(([what],i)=>{
  const n=(i+1)*4,X=a+W*(i+1)/6-W/12,done=back>=n
  lozenge(g,a+W*(i+1)/6-(i===5?6:0),line0+4,9,done?gold:antique,done?'#a26b3d':'#15161a')
  v.center(n+' 口',X,line0+36,21,done?gold:antique,0,number,600)
  v.lines(what.split('、')[0],W/6-14,17).slice(0,2).forEach((row,i)=>v.center(row,X,line0+62+i*22,17,done?jade:dim,0,ui,500,W/6-8))
 })
 const b=a+W+30,w=x+1240-34-b,n=bellState(p,at)
 v.rect(b,y+98,w,470,vert(g,y+98,470,'#33261c99','#0a0c1000'));v.rect(b,y+98,w,3,'#a98753')
 g.save();if(!n)g.globalAlpha*=.3;v.image('g13',b+w/2-62,y+118,124,124);g.restore()
 v.center(n?'刻着“'+at.name+'”':'还没有找到',b+w/2,y+272,27,n?gold:dim,1,serif,600,w-20)
 if(!n)v.para('在「'+zones[at.zone].name+'」的'+at.near+'附近，靠近了才看得见。',b+20,y+322,w-40,23,pale,34,ui,4)
 else{
  const used=v.para(at.text,b+20,y+322,w-40,23,ivory,34,ui,5)
  if(n===2){score(g,b+20,y+330+used,w-40);v.para(at.last,b+20,y+366+used,w-40,23,'#ffdc9a',34,ui,5)}
 }
 if(told){
  v.text('这次归还 '+told.bells.length+' 口',b+20,y+500,22,jade,'left',ui,600)
  v.para([['经验',told.xp],['金币',told.gold],['祝福之石',told.bless],['洗炼石',told.stone]].filter(q=>q[1]).map(q=>q[0]+' +'+coin(q[1])).join('  '),b+20,y+530,w-40,20,ivory,27,ui,2)
 }
 const near=f.points.some(q=>/^keeper/.test(q.id)&&dst(q,f.me)<60)
 v.button('giveBack',held.length?near?'归还 '+held.length+' 口小钟':'去营地找归钟人归还':'身上没有小钟',b,y+594,w,84,()=>v.app.send({op:'bells'}),true,false,near&&held.length>0)
}
