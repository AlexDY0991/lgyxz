/** 今日活动: everything worth doing today on one page, each with a way there.
 * What can still pay out comes first; the rest only says how far one is. */
import {level,full,guideStep,runsText} from '../loot.js'
import {DAILY,DAILY_FROM,dailyDone,bountyOf,bounties,goalText,fieldBosses} from '../quests.js'
import {VIGIL,FULL,TRIAL_LV,towerOf,vigilOf,weekOf} from '../trial-calendar.js'
import {BELLS,bellsBack,bellsHeld} from '../returns.js'
import {closed,zones,levels,openDungeons} from '../world.js'
import {dungeons,dungeonIds,isRaid} from '../core.js'
import {SKY_OPEN} from '../sky.js'
import {decreeNow,weekDone,DECREE_LV} from '../decree.js'
import {beyondOn,questTabs} from './nightdoor.js'
import {restLeft,REST_LV,guestAt,wantedOf,wantedList,WANTED_LV,SCRAPS} from '../hunts.js'
import {siteOf} from '../quests.js'
import {glowAt} from '../ink.js'
import {trim,vert,mark,ivory,gold,jade,pale,antique,serif,ui,timer} from './base.js'

const placeOf=z=>zones[z].name
/** The rows, best first: {id, icon, name, state, line, done, go}. */
export function todayRows(v,now=Date.now()){
 const p=v.profile,f=v.frame,a=v.app,lv=level(p),list=[],scout=!!a.scout&&!a.online,open=z=>scout||!closed.has(zones[z].region)
 const add=(id,icon,name,state,line,go,done=false)=>list.push({id,icon,name,state,line,go,done})
 const panel=id=>()=>v.open(id)
 if(p.trial||guideStep(p)||lv<DAILY_FROM){
  add('guide','book','新手指引',lv+' 级','完成指引、升到 '+DAILY_FROM+' 级后，这里会列出每天能做的事',()=>{v.close();a.track()})
  return list
 }
 if(f.surge)add('tide','trophy','兽潮 · '+f.surge.name,f.surge.wave?'第 '+f.surge.wave+' / 3 波':'还有 '+timer(f.surge.left)+' 到达','一起打退三波怪物，人人有奖励',()=>a.follow('surge'))
 {const n=dailyDone(p.daily);add('daily','scroll','每日委托','已完成 '+n+'/'+DAILY,n<DAILY?'三个都完成，再得一份宝箱':'明天零点换新的',()=>{v.panel='quests';v.refresh()},n>=DAILY)}
 {const b=bountyOf(p);if(b&&lv>=b.lv)add('bounty','map','悬赏「'+b.title+'」',p.bounty+' / '+b.goal.n,goalText(b.goal)[0]+'  ·  '+goalText(b.goal)[1],()=>a.follow('b'))
  else add('bounty','map','悬赏',bounties.length-(b?bounties.length-bounties.indexOf(b):0)+' / '+bounties.length,b?'下一张 '+b.lv+' 级可以揭':'纸条都揭完了',null,true)}
 {const n=guestAt(now),d=new Date(n.from),at=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),mine=n.on&&p.guest===n.id
  add('guest','star',mine?'金色来客 · 追上了':'金色来客',n.on?'还有 '+timer(Math.ceil((n.until-now)/1e3)):'下次 '+at,'每天两次，四片野外各来一只。打倒它，出过力的都有宝石',f.guest?()=>a.follow('guest'):n.on?panel('map'):null,mine)}
 if(lv>=WANTED_LV){
  const w=wantedOf(p,now),l=wantedList(w[0],w[1]),n=l.filter((_,i)=>w[2]>>i&1).length
  add('w','trophy','本周通缉',n+' / '+l.length,n===l.length?'下周一换新的名单':l.filter((_,i)=>!(w[2]>>i&1)).map(b=>b.name).join('、')+'  ·  全部打倒得一款新外观',()=>a.follow('w'),n===l.length)
 }
 if(p.chart||p.scrap)add('c','map','寻宝图',p.chart?'在'+siteOf(p.chart).name:'残图 '+Math.min(p.scrap,99)+' / '+SCRAPS,p.chart?'走到画叉的地方，把箱子挖出来':'野外的精英和首领会掉残图，四张拼一张',p.chart?()=>a.follow('c'):p.scrap>=SCRAPS?()=>v.gear({op:'chart'}):null,false)
 if(lv>=DECREE_LV){
  const d=decreeNow(now),got=weekDone(p,d.week)[3],n=(got&1)+(got>>1&1)
  add('week','bell','本周钟令 · '+d.law.name,'已走完 '+n+' / 2','每周一换一条规则，两座副本第一次走完有奖励',panel('week'),n===2)
 }
 if(beyondOn(v)&&lv>=TRIAL_LV){
  const d=vigilOf(p,now),rest=Math.max(0,FULL-d[1]),t=towerOf(p,now),held=bellsHeld(p).length,back=bellsBack(p)
  add('night','bell','守夜战  ·  回响之塔',rest?'守夜战 完整奖励还有 '+rest+' 次':'守夜战 今天已领完',t[1]?'本周爬到第 '+t[1]+' 层，下一份奖励在第 '+(t[3]-t[3]%5+5)+' 层':'本周还没有爬塔，第 '+(t[3]-t[3]%5+5)+' 层有奖励',panel('night'))
  if(back<BELLS.length)add('bells','bell','归还小钟',back+' / '+BELLS.length,held?'身上有 '+held+' 口，去还给归钟人阿禾':'在雪岭和沙海里找到小钟，还给阿禾',panel('bells'))
 }
 {const fit=fieldBosses.filter(b=>open(b.zone)&&b.lv<=lv+1&&b.lv>=lv-8).sort((s,t)=>t.lv-s.lv||(t.zone===f.zone)-(s.zone===f.zone)).slice(0,beyondOn(v)&&lv>=TRIAL_LV?1:2)
  for(const b of fit)add('f:'+b.id,'trophy',b.name,b.lv+' 级',placeOf(b.zone)+'的野外首领  ·  必出一件装备',()=>a.follow('f:'+b.id))}
 {const ids=openDungeons(scout).filter(i=>levels[dungeonIds[i]]<=lv).sort((s,t)=>levels[dungeonIds[t]]-levels[dungeonIds[s]])
  for(const i of [ids.find(isRaid),ids.find(i=>!isRaid(i))])if(i!==undefined)add('d'+i,'party',dungeons[i].name,isRaid(i)?'团队副本':'单人副本',runsText(p,weekOf(now)),()=>{v.partyAt=dungeonIds[i];v.open('party')})}
 add('arena','duel','竞技场',p.counts?.trioWin?'3v3 胜 '+p.counts.trioWin+' 场':'一对一  ·  3v3','人不够时由机器人补位，随时能开',panel('arena'))
 if(SKY_OPEN)add('fly','wind','飞行挑战','六条航线','在云冠港找凌空，和大家比分数',()=>a.follow('fly'))
 // Ten fit the page. What gives least stays off it first.
 for(const id of ['fly','bells','f:','arena'])if(list.length>10){const i=list.findIndex(q=>q.id.startsWith(id));if(i>=0)list.splice(i,1)}
 return list.sort((s,t)=>s.done-t.done).slice(0,10)
}
export function todayPage(v){
 const g=v.g,{x,y}=v.shell('今日活动','',1240,724)
 questTabs(v,x,y,1)
 const rest=restLeft(v.profile,Date.now()),rows=todayRows(v),tight=rows.length>8,h=tight?112:136,dy=tight?-10:0
 if(level(v.profile)>=REST_LV&&!full(v.profile))v.text(rest?'休息经验 '+Math.ceil(rest/60)+' 分钟 · 野外打怪双倍':'休息经验用完了 · 明天再攒半小时',x+206,y+42,21,rest?jade:antique,'left',ui,500,0,250)
 rows.forEach((q,i)=>{
  const w=578,X=x+34+i%2*(w+16),Y=y+(tight?98:104)+(i>>1)*(h+(tight?10:12))
  trim(g,X,Y,w,h,q.done?'#3b4640':'#6e5838',vert(g,Y,h,q.done?'#141a18':'#221d18','#0f1114'),6,1.3)
  glowAt(g,q.done?'#4f9a77':'#8f6b42',X+52,Y+h/2,54,.22,44)
  mark(g,q.done?'check':q.icon,X+52,Y+h/2,48,q.done?jade:'#e1bd86',1.5)
  const len=q.go&&!q.done?w-104-168:w-104-20
  v.text(q.name,X+104,Y+33+dy*.8,27,q.done?'#b9d8c8':ivory,'left',serif,600,1,len)
  v.text(q.state,X+104,Y+68+dy*1.5,22,q.done?jade:gold,'left',ui,600,0,len)
  v.lines(q.line,len,20,ui,500).slice(0,2).forEach((s,j,all)=>v.text(s,X+104,Y+(all.length>1?93:101)+dy*1.8+j*(tight?22:25),20,q.done?antique:pale,'left',ui,500,0,len))
  if(q.go&&!q.done)v.button('go-'+q.id,'前往',X+w-152,Y+(tight?22:32),134,tight?68:72,q.go)
 })
}
