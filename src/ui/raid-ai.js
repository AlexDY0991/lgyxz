import {raidSeats,raidAllies,heroes} from '../core.js'
import {gold,jade,pale,ui} from './base.js'

// Keep solo, party and practice as separate actions. Choosing AI opens an
// explicit roster choice for this raid only, never a saved preference.
export function aiEntry(v,region,zone,echo,x,y,w,h){
 const f=v.frame,online=v.app.online,crew=f.party?f.peers.filter(q=>!q.bot&&!q.away).length:1
 const max=raidSeats(region,crew)
 if(!max||crew===2&&f.party.leader!==f.id)return false
 const team=crew===2,practice=!online,base={op:'travel',zone,echo}
 const actions=[['solo','正式单刷',()=>v.propose({...base,training:'solo'})],
  ['ai','AI 队友',()=>{v.aiPick={region,crew}}]]
 if(team)actions.push(['call','召集队伍',()=>v.propose(base)])
 else if(practice)actions.push(['drill','进入演练',()=>v.propose({...base,training:true,bots:v.squad-1})])
 const step=(w+10)/actions.length
 actions.forEach(([id,label,fn],i)=>v.button(id,label,x+step*i,y,step-10,h,fn,team?id==='call':id==='solo'))
 return true
}

export function aiChoices(v,region,zone,echo,x,y,w,h){
 if(!v.aiPick)return false
 const f=v.frame,crew=f.party?f.peers.filter(q=>!q.bot&&!q.away).length:1
 if(f.prep||region!==v.aiPick.region||crew!==v.aiPick.crew||crew===2&&f.party.leader!==f.id){
  v.aiPick=null;return false
 }
 const phone=v.app.pad,size=phone?23:16,line=phone?36:30,team=crew===2
 const roster=team?f.peers.filter(q=>!q.bot&&!q.away).map(q=>q.hero):[v.profile.hero]
 const names=raidAllies(roster).slice(0,3-crew).map(i=>heroes[i-1].name)
 v.text('正式挑战 · AI 队友',x,y-line*5,phone?28:21,gold)
 v.text(names.join(' · '),x+w,y-line*5,size,jade,'right',ui,500,0,w*.48)
 v.text(team?'队友确认后，与一名 AI 一起出发。':'选择一至两名 AI，仍按三人难度挑战。',x,y-line*3.5,size,pale,'left',ui,500,0,w)
 v.text('AI 会躲招、分摊和救人，不参与掉落。',x,y-line*2.5,size,pale,'left',ui,500,0,w)
 v.text(v.app.online?'真人正常领奖，成绩计入 AI 榜。':'正常领奖，AI 随行成绩单独保存在本机。',x,y-line*1.5,size,jade,'left',ui,500,0,w)
 const go=ai=>v.propose({op:'travel',zone,echo,ai,...(team?{}:{training:'solo'})})
 const step=(w+10)/(raidSeats(region,crew)+1)
 v.button('aiBack','返回',x,y,step-10,h,()=>v.aiPick=null)
 v.button('ai1',team?'召集 + 1 AI':'带 1 名 AI',x+step,y,step-10,h,()=>go(1),true)
 if(!team)v.button('ai2','带 2 名 AI',x+step*2,y,step-10,h,()=>go(2),true)
 return true
}
