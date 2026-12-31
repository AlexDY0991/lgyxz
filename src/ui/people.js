/** The card of another player: tap someone on the map, in the party or in the
 * chat to see who they are and trade, inspect, invite, befriend or message. */
import {heroes,clamp} from '../core.js'
import {zones} from '../world.js'
import {duelDeeds} from './versus.js'
import {trim,vert,horiz,score,mark,ivory,antique,gold,jade,danger,pale,serif,ui,number} from './base.js'

const W=476,HEAD=122,ROW=84,GAP=10
/** Everything one can do with this player right now, as [id, label, run, enabled]. */
export function deeds(v,who){
 const f=v.frame,a=v.app,net=a.online,here=f.units.find(u=>u.id===who.id&&u.player),mate=f.peers.find(p=>p.id===who.id&&!p.bot)
 const info=who.info,bot=who.bot||here?.bot,list=[]
 const party=info?.party||here?.party||0,mine=f.party?.id||0,lead=!mine||f.party.leader===f.id
 list.push(['inspect','查看装备',()=>a.send({op:'inspect',id:who.id}),!!here||!!mate])
 if(net&&!bot){
  list.push(['askTrade',here?'交易':'交易 · 需同图',()=>a.send({op:'trade',act:'ask',id:who.id}),!!here&&!f.boss])
  list.push(...duelDeeds(v,who,here))
  const state=info?.friend
  if(state==='friend')list.push(['whoChat','私信',()=>a.friends('list',info.account),true])
  else if(state==='sent')list.push(['whoAdd','已申请好友',()=>{},false])
  else list.push(['whoAdd',state==='asked'?'通过好友申请':'加好友',()=>{a.send({op:'friendAdd',id:who.id});if(info)info.friend='sent'},!!info&&!info.gone])
  if(mate)list.push(['whoParty','队伍',()=>{v.open('party');v.partyPick=who.id},true])
  else if(party&&!mine)list.push(['whoApply','申请入队',()=>a.send({op:'party',act:'apply',id:who.id}),true])
  else list.push(['whoInvite',party?'已有队伍':'邀请组队',()=>a.send({op:'party',act:'invite',id:who.id}),!party&&lead&&f.peers.filter(p=>!p.bot).length<7])
 }
 // Also for somebody who has just left, having said something first.
 if(net&&!bot)list.push(['whoCare',info?.blocked?'已屏蔽 / 举报':'屏蔽 / 举报',()=>a.guard('care',{id:who.id,name:info?.name||who.name,...info}),true])
 if(here&&f.pk?.wild&&!mate&&!bot)list.push(['whoStrike','攻击',()=>a.send({op:'pk',act:'strike',id:who.id}),true])
 if(here)list.push(['whoAlly',a.allyId===who.id?'取消辅助':'辅助目标',()=>a.ally(who.id),true])
 return list
}
export function drawCard(v,f){
 const who=v.card
 if(!who)return
 const g=v.g,k=v.app.pad?1:.7,here=f.units.find(u=>u.id===who.id),info=who.info||{},hero=info.hero||who.hero,h=heroes[hero-1]
 const list=deeds(v,who),rows=Math.ceil(list.length/2),tall=HEAD+rows*(ROW+GAP)+16
 // Beside the tapped player, inside the screen and clear of the top bar.
 const left=who.x>v.W/2?who.x-W*k-64:who.x+64
 const x=clamp(left,20,v.W-W*k-20),y=clamp(who.y-tall*k/2,12,v.H-tall*k-12)
 g.save();g.translate(x,y);g.scale(k,k)
 g.save();g.shadowColor='#000d';g.shadowBlur=26;trim(g,0,0,W,tall,'#a98753','#11151bf7',7,1.6);g.restore()
 v.rect(4,4,W-8,HEAD-8,horiz(g,4,W-8,'#5a40244d','#3a2c1c26','#0000'))
 v.artIcon('face'+hero,16,16,88,gold)
 v.text(info.name||who.name,120,41,29,ivory,'left',serif,600,1,W-230)
 const lv=info.lv||here?.lv||who.lv
 v.text((lv?lv+' 级  ':'')+[h?.name,h?.role].filter(Boolean).join(' · '),120,76,22,gold,'left',ui,500,0,W-140)
 const state=info.gone?'已离线':here?(info.size>1?'同图 · 队伍 '+info.size+' 人':'同图'):zones[info.zone]?.name||''
 v.text(state+(info.score?'   评分 '+info.score:''),120,104,20,info.gone?danger:jade,'left',ui,500,0,W-140)
 score(g,16,HEAD-3,W-32,gold)
 mark(g,'close',W-34,32,24,antique,2)
 g.restore()
 // Hit areas are in screen units, so the scale is applied to them by hand.
 v.action('who-card','',x,y,W*k,tall*k,()=>{})
 list.forEach(([id,label,run,on],i)=>{
  const wide=i===list.length-1&&list.length%2,w=wide?W-32:(W-32-GAP)/2
  const X=16+i%2*((W-32-GAP)/2+GAP),Y=HEAD+8+(i>>1)*(ROW+GAP)
  v.button(id,label,x+X*k,y+Y*k,w*k,ROW*k,()=>{if(v.card===who&&id!=='whoAlly'&&!(id==='whoAdd'))v.card=null;run()},id==='askTrade',false,on)
 })
 v.action('who-close','关闭',x+(W-66)*k,y,66*k,66*k,()=>{v.card=null})
}

/** Requests waiting for an answer, newest kinds first: one banner at a time. */
export function requests(v,f){
 const a=v.app,list=[]
 for(const t of f.asks||[])list.push({key:'trade',id:t.from,text:t.name+' 想和你交易',yes:()=>a.send({op:'trade',act:'accept',id:t.from}),no:()=>a.send({op:'trade',act:'decline',id:t.from})})
 for(const d of f.duelAsks||[])list.push({key:'duel',id:d.from,text:d.name+(d.kind==='arena'?' 邀请你进竞技场':' 想和你切磋'),yes:()=>a.send({op:'duel',act:'accept',id:d.from}),no:()=>a.send({op:'duel',act:'decline',id:d.from})})
 for(const i of f.party?[]:f.invites||[])list.push({key:'invite',id:i.party,text:i.from+' 邀请你组队',yes:()=>a.send({op:'party',act:'accept',party:i.party}),no:()=>a.send({op:'party',act:'decline',party:i.party})})
 for(const p of f.applies||[])list.push({key:'apply',id:p.id,text:p.name+' · '+p.lv+' 级  申请入队',yes:()=>a.send({op:'party',act:'admit',id:p.id}),no:()=>a.send({op:'party',act:'refuse',id:p.id})})
 return list
}
export function banner(v,f,y){
 const list=requests(v,f),r=list[0]
 if(!r)return
 // On a phone in the middle, on a desktop above the menu on the right.
 const g=v.g,pad=v.app.pad,w=pad?620:470,h=pad?84:56,x=pad?v.W/2-w/2:v.W-w-26,z=pad?25:17,no=pad?112:78,yes=pad?126:88,m=pad?10:8
 g.save();g.shadowColor='#000b';g.shadowBlur=18;trim(g,x,y,w,h,'#a98753','#12161cf2',6,1.5);g.restore()
 v.rect(x+3,y+3,5,h-6,vert(g,y,h,'#ffe2a0','#a56f35'))
 const two=list.length>1&&!pad
 v.text(r.text,x+(pad?26:20),y+h/2-(two?9:0),z,ivory,'left',ui,600,0,w-no-yes-(pad?82:56))
 if(list.length>1)v.text('还有 '+(list.length-1)+' 条',x+(pad?26:20),y+h-(pad?13:14),pad?17:14,pale)
 v.button(r.key+'No','拒绝',x+w-yes-no-(pad?20:16),y+m,no,h-2*m,r.no)
 v.button(r.key+'Yes',r.key==='duel'?'应战':r.key==='apply'?'同意':'接受',x+w-yes-(pad?12:8),y+m,yes,h-2*m,r.yes,true)
}
