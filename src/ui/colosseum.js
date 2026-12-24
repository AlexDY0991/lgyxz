/** The arena page (one against one, three against three) and what a 3v3 match
 * shows while it runs: six heads, rounds, watching after a fall, the table at
 * the end. A part of its own, see build.mjs: it borrows what the first screen
 * already carries from `kit` in versus.js. */
export {default as trio} from '../trio.js'
import {either} from '../tongue.js'
import {WAIT,SIZE,LIMIT} from '../trio.js'

/** People who could be invited from here: the party first, then this map. */
function nearby(v){
 const f=v.frame,seen=new Set([f.id]),list=[]
 for(const q of [...f.peers.map(m=>({id:m.id,name:m.nick||m.name,hero:m.hero,lv:m.lv,bot:m.bot,away:m.away})),
  ...f.units.filter(u=>u.player).map(u=>({id:u.id,name:u.name,hero:u.kind,lv:u.lv,bot:u.bot,away:u.away,duel:u.duel}))]){
  if(seen.has(q.id)||q.bot||q.away)continue
  seen.add(q.id);list.push(q)
 }
 return list
}
function single(v,x,y,kit){
 const {ask,heroes,lozenge,trim,vert,score,ivory,antique,gold,jade,pale,dim,serif,ui,number,timer}=kit
 const f=v.frame,a=v.app,net=a.online,p=v.profile,g=v.g,waiting=f.queue!==undefined
 const l=x+36,w=516,r=x+588,rw=556
 // The ground, its rules and one's record.
 v.image('map07',l,y+104,w,330,'cover',.5,.45)
 v.rect(l,y+104,w,330,vert(g,y+104,330,'#0a0c1100','#0a0c1140','#06070bf2'))
 trim(g,l,y+104,w,330,'#7d6540',null,5,1.3)
 v.text('黑日斗场',l+24,y+346,34,ivory,'left',serif,600,2)
 v.text('把对方的生命打空就获胜',l+24,y+394,23,gold)
 ;[['属性平衡','双方固定 20 级，装备、强化、加点都不算'],['不能喝药','只靠技能、普攻和翻滚'],['限时 2 分 30 秒','时间到，剩余生命多的人获胜']].forEach(([t,d],i)=>{
  const Y=y+472+i*54
  lozenge(g,l+10,Y,6,gold,'#8d5b35')
  v.text(t,l+30,Y,24,ivory,'left',ui,600,0,180);v.text(d,l+w,Y,20,pale,'right',ui,500,0,330)
 })
 const c=p.counts||{},all=c.arena||0,won=c.arenaWin||0
 score(g,l,y+622,w,antique)
 v.text(all?'战绩   '+won+' 胜 '+(all-won)+' 负':'还没有战绩',l,y+650,24,all?gold:dim,'left',ui,600)
 if(all)v.text('胜率 '+Math.round(100*won/all)+'%',l+w,y+650,24,jade,'right',number,600)
 // Ways in.
 if(net)v.button('arenaQueue',waiting?'匹配中  '+timer(f.queue)+'   ·   点按取消':'开始匹配',r,y+104,rw,92,()=>a.send({op:'duel',act:waiting?'unqueue':'queue'}),true,waiting)
 v.button('arenaCoach','和陪练打一场',r,y+(net?208:104),rw,78,()=>a.send({op:'duel',act:'coach'}),!net,false,!waiting)
 if(!net){v.para('匹配真人对手需要联机。陪练会随机换职业，输赢不计入战绩。',r,y+230,rw,23,pale,34);return}
 const list=nearby(v),each=74,room=4
 v.heading('邀请玩家',r,y+322,rw,list.length?list.length+' 人在附近':'')
 if(!list.length)v.para('附近没有其他玩家。也可以在地图、聊天或队伍里点对方的头像发出邀请。',r,y+378,rw,22,pale,33)
 list.slice(0,room).forEach((q,i)=>{
  const Y=y+344+i*(each+6)
  trim(g,r,Y,rw,each,'#4b4132','#0a0d1299',5)
  v.artIcon('face'+q.hero,r+10,Y+8,each-16,gold)
  v.text(q.name,r+86,Y+26,24,ivory,'left',serif,600,0,210);v.text(q.lv+' 级  '+heroes[q.hero-1].name,r+86,Y+53,20,antique,'left',ui,500,0,210)
  v.button('arenaAsk'+i,q.duel?'比试中':'邀请',r+rw-150,Y+8,140,each-16,()=>ask(v,q.id,'arena'),false,false,!q.duel)
 })
}
const ROUND=['','第一局','第二局','第三局']
export function arenaPage(v,kit){
 const {trioOn}=kit,f=v.frame
 if(trioOn&&v.arenaTab===undefined||f.trio)v.arenaTab=f.trio||trioOn?1:0
 const {x,y}=v.shell('竞技场',trioOn?'':'一对一',1180,690),at=trioOn?v.arenaTab:0
 if(trioOn)['一对一','三对三'].forEach((t,i)=>v.button('arenaTab'+i,t,x+208+i*182,y+11,172,58,()=>v.arenaTab=i,false,at===i))
 ;(at?triple:single)(v,x,y,kit)
}
/** 三对三: the ground and its rules on the left, ways in on the right. */
function triple(v,x,y,kit){
 const {heroes,lozenge,trim,vert,score,ivory,antique,gold,jade,pale,dim,serif,ui,number,timer}=kit
 const f=v.frame,a=v.app,net=a.online,p=v.profile,g=v.g,wait=f.trio,l=x+36,w=516,r=x+588,rw=556,send=(act,more)=>()=>a.send({op:'duel',kind:'trio',act,...more})
 v.image('map19',l,y+104,w,300,'cover',.55,.4)
 v.rect(l,y+104,w,300,vert(g,y+104,300,'#0a0c1100','#0a0c1140','#06070bf2'))
 trim(g,l,y+104,w,300,'#7d6540',null,5,1.3)
 v.text('断旗校场',l+24,y+318,34,ivory,'left',serif,600,2)
 v.text('打倒对方三人赢一局，先赢两局获胜',l+24,y+364,23,gold,'left',ui,400,0,w-48)
 ;[['倒下后观战','这一局不能复活，下一局满血重来'],['属性平衡','固定 20 级，装备和加点不算，不能喝药'],['每局 '+LIMIT+' 秒','时间到，剩的人多的一队赢'],['人不够也能开','最多等 '+WAIT+' 秒，空位由机器人补上']].forEach(([t,d],i)=>{
  const Y=y+436+i*47
  lozenge(g,l+10,Y,6,gold,'#8d5b35')
  v.text(t,l+30,Y,23,ivory,'left',ui,600,0,172);v.text(d,l+w,Y,20,pale,'right',ui,500,0,326)
 })
 const c=p.counts||{},all=c.trio||0,won=c.trioWin||0
 score(g,l,y+622,w,antique)
 v.text(all?'战绩   '+won+' 胜 '+(all-won)+' 负':'对面三个都是真人时才记战绩',l,y+650,all?24:21,all?gold:dim,'left',ui,all?600:500)
 if(all)v.text('胜率 '+Math.round(100*won/all)+'%',l+w,y+650,24,jade,'right',number,600)
 // Who comes along: the party, if it fits.
 const mates=net&&f.party?f.peers.filter(m=>!m.bot&&!m.away):[],led=mates.length>1&&f.party.leader!==f.id,many=mates.length>SIZE,go=!led&&!many
 const crew=mates.length>1&&!many?mates:[{id:f.id,hero:p.hero,name:p.name}]
 v.heading('我这一队',r,y+116,rw,many?'最多 '+SIZE+' 人一起':led?'由队长开始':crew.length>1?crew.length+' 人一起':net?'组队后可以一起进':'')
 for(let i=0;i<SIZE;i++){
  const q=crew[i],X=r+i*(rw+12)/SIZE,W=(rw+12)/SIZE-12
  trim(g,X,y+150,W,96,q?'#7d6540':'#4b4132',q?'#1a171599':'#0a0d1266',5)
  if(q){v.artIcon('face'+q.hero,X+9,y+158,80,q.id===f.id?gold:antique);v.text(q.nick||q.name,X+98,y+185,22,ivory,'left',serif,600,0,W-106);v.text(heroes[q.hero-1].job,X+98,y+215,20,antique,'left',ui,500,0,W-106)}
  else v.center(net?'真人或机器人':'机器人',X+W/2,y+198,21,dim,0,ui,500,W-16)
 }
 if(wait){
  const left=Math.max(0,WAIT-wait.wait)
  trim(g,r,y+268,rw,150,'#a27a49','#1c1714d9',5,1.4)
  v.center('已找到 '+wait.found+' / 6 人',r+rw/2,y+306,30,gold,1)
  for(let i=0;i<6;i++){const X=r+rw/2+(i-2.5)*52;lozenge(g,X,y+350,13,i<wait.found?gold:'#2a2724',i<wait.found?'#8d5b35':'#4b4132')}
  v.center(left?'再等 '+left+' 秒，空位由机器人补上':'马上进场',r+rw/2,y+390,22,pale,0,ui,500)
  v.button('trioStop','取消匹配  '+timer(wait.wait),r,y+434,rw,78,send('unqueue'))
 }else if(net){
  v.button('trioQueue',crew.length>1&&go?crew.length+' 人一起匹配':'开始匹配',r,y+268,rw,92,()=>{v.trioBots=false;send('queue')()},true,false,go)
  v.para(led?'你在队伍里，由队长点开始匹配。':many?'队伍现在有 '+mates.length+' 人，3v3 最多 3 人一起。':'匹配时可以关掉这一页，继续打怪或逛街，找到人会自动进场。',r,y+390,rw,22,pale,32)
 }else v.para('匹配真人对手需要联机。没有联机也可以带两个机器人队友，和三个机器人打。',r,y+290,rw,23,pale,34)
 v.heading('和机器人打一场',r,y+552,rw,'马上开始，不记战绩')
 ;[either('普通','Normal'),'困难'].forEach((t,i)=>v.button('trioBots'+i,t,r+i*(rw/2+7),y+584,rw/2-7,78,()=>{v.trioHard=!!i;v.trioBots=true;send('coach',{hard:!!i})()},!net&&!i,false,go&&!wait))
}
/** Six heads over the match: one's own side on the left. Tapping a friend
 * picks who is helped (or watched, after a fall); tapping a foe goes for them. */
export function trioBar(v,f,kit){
 const {clamp,arc,dot,glowAt,trim,vert,horiz,ivory,antique,gold,jade,danger,pale,dim,serif,ui,number,timer}=kit
 const d=f.duel,g=v.g,w=v.W,h=v.H,a=v.app,pad=a.pad,k=pad?1:.82,mid=w/2,t=f.t,me=f.me
 if(d.phase==='over'){table(v,f,kit);return}
 const cell=Math.min(110*k,(w/2-(pad?300:250))/3),who=id=>f.units.find(u=>u.id===id)
 {const W=cell*3+150*k;v.rect(mid-W,0,2*W,124*k,horiz(g,mid-W,2*W,'#06080a00','#06080ad8','#06080ae8','#06080ad8','#06080a00'))}
 d.teams.forEach((ids,right)=>{
  // Oneself stands next to the clock.
  const list=right?ids:[...ids].sort((x,y)=>(y===f.id)-(x===f.id)),c=right?['#f28a66','#a02c2b']:['#74d6cb','#23727b']
  list.forEach((id,i)=>{
   const u=who(id);if(!u)return
   const X=mid+(right?1:-1)*((62*k)+cell*(i+.5)),Y=44*k,r=30*k,self=id===f.id,W=cell-12*k,ratio=u.dead?0:clamp(u.hp/u.mhp,0,1),eye=!right&&id===a.allyId||right&&(id===me.lock||id===me.target)
   dot(g,X,Y,r+3,'#0c0d11f2')
   g.save();if(u.dead)g.globalAlpha=.3
   g.beginPath();g.arc(X,Y,r-2,0,7);g.clip();v.image('face'+u.kind,X-r,Y-r,2*r,2*r);g.restore()
   g.save();g.translate(X,Y);arc(g,r,self?gold:eye?ivory:u.dead?'#5a5148':c[0],self||eye?3.4:2);g.restore()
   v.rect(X-W/2-1,Y+r+6*k,W+2,12*k,'#090a0de8')
   v.rect(X-W/2,Y+r+7*k,W*ratio,10*k,vert(g,Y+r+7*k,10*k,c[0],c[1]))
   if(u.shield)v.rect(X-W/2,Y+r+18*k,W*Math.min(1,u.shield/u.mhp),4*k,'#8cdafa')
   if(u.dead)v.text('倒下',X,Y,20*k,danger,'center',ui,600,0,W,true)
   v.text(self?'我':u.bot?'机器人':u.away?u.name+' · 托管':u.name,X,Y+r+33*k,18*k,self?gold:u.bot?antique:ivory,'center',ui,500,0,W,true)
   if(!u.dead&&!self)v.action('trio'+id,u.name,X-cell/2,0,cell,Y+r+44*k,()=>right?a.send({op:'go',id,x:u.x,y:u.y}):me.dead?a.allyId=id:a.ally(id))
  })
 })
 // The clock, and how many rounds each side has.
 const left=d.phase==='ready'?d.end-d.start:Math.max(0,d.end-t),late=d.phase==='fight'&&left<=20
 trim(g,mid-52*k,20*k,104*k,44*k,'#a98753','#11151bf4',5,1.4)
 v.center(d.phase==='rest'?d.wins[0]+' : '+d.wins[1]:timer(Math.ceil(left)),mid,43*k,25*k,late?danger:ivory,.5,number,600)
 for(const s of [0,1])for(let i=0;i<2;i++){
  const X=mid+(s?1:-1)*(16+i*22)*k,on=d.wins[s]>i
  dot(g,X,82*k,7*k,'#0c0d11');dot(g,X,82*k,5*k,on?s?'#f28a66':'#74d6cb':'#3b352d')
 }
 v.text(ROUND[d.round],mid,106*k,19*k,gold,'center',ui,600,1,140,true)
 if(d.phase==='fight'&&t-d.start>50&&t-d.start<56)v.text('伤害逐渐提高，治疗逐渐减弱',mid,142*k,21,gold,'center',ui,600,0,520,true)
 v.button('yield','离开',pad?v.safeL+28:26,pad?24:112,pad?118:84,pad?66:36,()=>v.ask('离开比赛','机器人会接替你打完，这一场算你输。',()=>{v.close();a.send({op:'duel',act:'yield'})},'离开'))
 if(pad&&!me.dead){
  // One's own health, large, between the thumbs.
  const W=340,X=mid-W/2,Y=h-52
  v.rect(X-2,Y-2,W+4,24,'#090a0de8');v.rect(X,Y,W*clamp(me.hp/me.mhp,0,1),20,vert(g,Y,20,'#74d6cb','#23727b'))
  if(me.shield)v.rect(X,Y+21,W*Math.min(1,me.shield/me.mhp),5,'#8cdafa')
  v.text(me.hp+' / '+me.mhp,mid,Y+10,19,'#fff6e3','center',number,600,.4,200,true)
 }
 const big=(str,sub,c,alpha=1,size=84)=>{
  if(sub)v.rect(0,h*.36-62,w,158,horiz(g,0,w,'#08080b00','#08080bd8','#08080be8','#08080bd8','#08080b00'))
  g.save();g.globalAlpha=alpha;if(!sub)glowAt(g,'#0a0806',mid,h*.36,230,.8,150)
  v.center(str,mid,h*.36,size,c,10,serif,700)
  if(sub)v.text(sub,mid,h*.36+66,25,ivory,'center',ui,500,.5,w*.6,true)
  g.restore()
 }
 const n=d.start-t
 if(d.phase==='rest'&&d.last!==undefined)big(d.last===null?'这一局平手':d.last?'这一局赢了':'这一局输了',[d.why,'比分 '+d.wins[0]+' : '+d.wins[1],'下一局马上开始'].filter(Boolean).join('   ·   '),d.last?gold:pale,1,62)
 else if(d.phase==='ready')big(String(Math.max(1,Math.ceil(n))),ROUND[d.round]+(d.wins[0]+d.wins[1]?'   ·   比分 '+d.wins[0]+' : '+d.wins[1]:'   ·   先赢两局获胜'),ivory,clamp((n%1||1)*2.2,.15,1),118)
 else if(d.phase==='fight'&&n>-.9)big('开始','',gold,1+n/.9,96)
 else if(me.dead&&d.phase==='fight'){
  const up=d.teams[0].map(who).filter(u=>u&&!u.dead),eye=up.find(u=>u.id===a.allyId)||up[0]
  v.rect(0,h-118,w,76,horiz(g,0,w,'#08080b00','#08080bd8','#08080bd8','#08080b00'))
  v.text('你倒下了，下一局满血重来',mid,h-95,25,ivory,'center',ui,600,.5,w*.7,true)
  if(eye)v.text('正在看 '+eye.name+(up.length>1?'，点上方队友头像可以换人':''),mid,h-62,21,antique,'center',ui,500,0,w*.7,true)
 }
}
/** The end: who won, and what everybody did. */
function table(v,f,kit){
 const {clamp,glowAt,trim,horiz,ivory,antique,gold,jade,pale,dim,serif,ui,number,timer}=kit
 const m=v.duelEnd,g=v.g,w=v.W,h=v.H,a=v.app,mid=w/2
 if(!m)return
 const age=v.time-m.at,W=Math.min(980,w-120),x=mid-W/2,rowH=46,y=Math.max(20,h/2-330),c=m.win?gold:m.win===null?pale:'#c9b9b0'
 v.rect(0,0,w,h,'#06070a99')
 g.save();g.globalAlpha=clamp(age*4,0,1)
 if(m.win)glowAt(g,'#e9a94e',mid,y+46,260,.42,90)
 v.center(m.win?'胜利':m.win===null?'平局':'落败',mid,y+44,68*(1+.3*Math.max(0,1-age*5)),c,16,serif,700)
 v.text('比分 '+m.wins[0]+' : '+m.wins[1]+'   ·   用时 '+timer(m.secs)+(m.ranked?'':'   ·   有机器人，不记战绩'),mid,y+104,23,ivory,'center',ui,500,.5,W,true)
 g.restore()
 const top=Math.max(1,...m.rows.flat().map(q=>q.dealt)),high=Math.max(1,...m.rows.flat().map(q=>q.healed)),cols=[x+W*.42,x+W*.66,x+W*.86]
 m.rows.forEach((rows,s)=>{
  const Y=y+142+s*(rowH*3+50),tone=s?['#f28a66','#a02c2b']:['#74d6cb','#23727b']
  trim(g,x,Y,W,rowH*3+38,s?'#6b4437':'#3f6460','#0d0f13e8',6,1.3)
  v.text(s?'对方':'我方',x+22,Y+20,21,tone[0],'left',ui,600)
  ;['伤害','治疗和护盾','倒下'].forEach((t,i)=>v.text(t,cols[i],Y+20,20,dim,'left',ui,500))
  rows.forEach((q,i)=>{
   const Z=Y+36+i*rowH
   if(q.me)v.rect(x+4,Z,W-8,rowH-2,horiz(g,x,W,'#b9874640','#b9874608'))
   v.artIcon('face'+q.hero,x+18,Z+2,rowH-6,q.me?gold:antique)
   v.text(q.name,x+74,Z+rowH/2,23,q.me?gold:q.bot?antique:ivory,'left',serif,600,0,W*.42-90)
   ;[[q.dealt,top],[q.healed,high]].forEach(([n,most],j)=>{
    v.rect(cols[j],Z+rowH-11,W*.18,4,'#25272b');v.rect(cols[j],Z+rowH-11,W*.18*n/most,4,j?jade:tone[0])
    v.text(n,cols[j],Z+rowH/2-6,22,ivory,'left',number,600)
   })
   v.text(q.falls+' 次',cols[2],Z+rowH/2,21,q.falls?pale:jade,'left',ui,500)
  })
 })
 const net=a.online,led=net&&f.party&&f.party.leader!==f.id&&f.peers.filter(q=>!q.bot&&!q.away).length>1,by=y+142+2*(rowH*3+50)+4
 v.button('trioHome','返回',mid-W/2,by,W*.32,72,()=>a.send({op:'duel',act:'yield'}))
 v.button('trioAgain',led?'等队长再开一场':v.trioBots?'再打一场机器人':'再来一场',mid-W/2+W*.34,by,W*.66,72,()=>a.send({op:'duel',kind:'trio',act:v.trioBots||!net?'coach':'queue',hard:!!v.trioHard}),true,false,!led)
}
