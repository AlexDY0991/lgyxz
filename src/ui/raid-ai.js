import {raidSeats,raidAllies,raidRole,aided,needsParty,heroes} from '../core.js'
import {seatOf,seatOfSave} from '../styles.js'
import {gold,jade,pale,ui} from './base.js'
import {tr} from '../tongue.js'

const humans=v=>v.frame.party?v.frame.peers.filter(q=>!q.bot&&!q.away).map(seatOf):[seatOfSave(v.profile)]

// Opt in per run. Players can still enter alone, call a human team or practise.
export function aiEntry(v,region,zone,echo,x,y,w,h){
 const f=v.frame,online=v.app.online,roster=humans(v),team=roster.length===2,full=needsParty(region)
 if(!raidSeats(region,roster)||team&&f.party.leader!==f.id)return false
 const base={op:'travel',zone,echo}
 const actions=[...full?[]:[['solo','正式单刷',()=>v.propose({...base,training:'solo'})]],
  ['ai',full?'AI 补位 · 凑齐三人':online?'AI / 镜像':'AI 队友',()=>{v.aiPick={region,roster:roster.join(),ids:[]}}]]
 if(team&&!full)actions.push(['call','召集队伍',()=>v.propose(base)])
 else if(!online)actions.push(['drill','进入演练',()=>v.propose({...base,training:true,bots:v.squad-1})])
 const step=(w+10)/actions.length
 actions.forEach(([id,label,fn],i)=>v.button(id,label,x+step*i,y,step-10,h,fn,full?id==='ai':team?id==='call':id==='solo'))
 return true
}

export function aiChoices(v,region,zone,echo,x,y,w,h){
 const pick=v.aiPick
 if(!pick)return false
 const f=v.frame,roster=humans(v),team=roster.length===2
 if(f.prep||region!==pick.region||roster.join()!==pick.roster||team&&f.party.leader!==f.id){
  v.aiPick=null;return false
 }
 const phone=v.app.pad,size=phone?23:16,line=phone?36:30
 const friends=v.app.online?v.app.friendData?.friends||[]:[]
 const slots=raidAllies(roster),n=slots.length,step=(w+10)/n
 const choices=slots.map(i=>friends.filter(q=>!q.mate&&q.mirror&&raidRole(seatOf(q.mirror))===raidRole(i)))
 const selected=choices.map((list,i)=>list.find(q=>q.mirror.id===pick.ids[i]))
 if(pick.ids.some((id,i)=>id&&!selected[i])){
  v.aiPick=null;v.notice('镜像已失效或好友在队，请重新选择');return false
 }
 v.text('按职责补位',x,y-line*5.4,phone?28:21,gold)
 v.text(choices.some(list=>list.length)?'点按切换好友镜像':v.app.online?'好友授权后可选镜像':'正式挑战 · AI 队友',x+w,y-line*5.4,size,jade,'right',ui,500,0,w*.6)
 slots.forEach((hero,i)=>{
  const list=choices[i],q=selected[i],role=raidRole(hero)
  const label=tr(role)+' · '+(q?q.name+' / '+tr(heroes[q.mirror.hero-1].name):'AI '+tr(heroes[hero-1].name))
  v.button('mirror'+i,label+(list.length?' ›':''),x+i*step,y-line*4.9,step-10,h,()=>{
   pick.ids[i]=list[list.indexOf(q)+1]?.mirror.id
  },false,!!q)
 })
 v.text(team&&n===2?'补齐两名将按四人难度挑战。':n===1?'队友确认后出发，按三人难度挑战。':needsParty(region)?'两名队友补齐三种职责，按三人难度挑战。':'带一名只选左侧，带两名补齐三种职责。',x,y-line*2.1,size,pale,'left',ui,500,0,w)
 v.text(v.app.online?'真人正常领奖，成绩计入 AI 榜。':'正常领奖，AI 随行成绩单独保存在本机。',x,y-line*.95,size,jade,'left',ui,500,0,w)
 const go=ai=>v.propose({op:'travel',zone,echo,ai,mirrors:pick.ids.slice(0,ai).filter(Boolean),...(team?{}:{training:'solo'})})
 // A later raid never starts with fewer than three.
 const one=aided(region,roster,1),col=(w+10)/(1+one+(n===2))
 v.button('aiBack','返回',x,y,col-10,h,()=>v.aiPick=null)
 if(one)v.button('ai1',tr('带上')+' '+tr(raidRole(slots[0])),x+col,y,col-10,h,()=>go(1),n===1)
 if(n===2)v.button('ai2',team?'补齐 · 四人难度':'补齐阵容',x+col*(1+one),y,col-10,h,()=>go(2),true)
 return true
}
