import {brush} from './type.js'
import {span,either} from '../tongue.js'
import {level,required,full} from '../loot.js'
import {reminders,badge} from './pocket.js'
import {layout,candidates} from '../touch.js'
import {clamp,skills,dst,U} from '../core.js'
import {zones} from '../world.js'
import {arc,dot,line,glowAt,shade} from '../ink.js'
import {drawCard,banner} from './people.js'
import {versusBar,waitingPill,waits} from './versus.js'
import {surgePill} from './nightdoor.js'
import {trialPanel,trialBar,feudPill,talePill} from './nightdoor.js'
import {markBar,beatCard} from './markdoor.js'
import {ownLv} from '../styles.js'
import {fallenPage} from './fallen.js'
import {coach} from './coach.js'
import {ui,serif,number,ivory,antique,gold,jade,danger,mark,horiz,vert} from './base.js'

function roundIcon(v,icon,x,y,r,rim,cd=0,caption='',count=null,pressed=false){
 const g=v.g
 g.save();g.translate(x,y)
 if(pressed)glowAt(g,rim,0,0,r*1.6,.71)
 dot(g,0,0,r+4,'#0e0e12dc')
 arc(g,r+2,shade(rim,.69),2)
 g.save();g.beginPath();g.arc(0,0,r-3,0,Math.PI*2);g.clip()
 if(icon)v.image(icon,-r,-r,2*r,2*r)
 else{
  v.rect(-r,-r,2*r,2*r,vert(g,-r,r*2,'#785733','#37271e','#181519'))
  line(g,[-32,31,21,-32,32,-35,29,-20,-28,35],'#ffe1a1',6)
  line(g,[-39,-27,28,34,35,32,-28,-35,-38,-36],'#d4b17a',6)
  for(const i of [-1,1])line(g,[i*35,5,i*5,35],'#fae6bb',6)
 }
 if(cd>0||count===0)dot(g,0,0,r,'#07090cbb')
 if(caption){
  v.rect(-r,r*.13,2*r,r,vert(g,0,r,'#0a0a0b00','#05050ade'))
  v.text(caption,0,r*.54,19,ivory,'center',serif,600,.4,r*1.55,true)
 }
 g.restore();arc(g,r-2,rim,2)
 arc(g,r,pressed?'#fff6cc':'#ffe0a898',1.6,3.63,5.29)
 if(count!==null){
  dot(g,r*.68,r*.64,17,'#141416');g.save();g.translate(r*.68,r*.64);arc(g,17,rim,1.6)
  v.center(String(count),0,1,24,ivory,0,number,600);g.restore()
 }
 if(cd>0)v.text(cd>1?Math.ceil(cd):cd.toFixed(1),0,0,32,ivory,'center',number,600,0,72,true)
 g.restore()
}

export function mobileHUD(v,f){
 if(v.panel)return
 const {left:l,right:r,stick,buttons}=layout(v),a=v.app,pad=a.pad,g=v.g,p=f.me,w=v.W,h=v.H-v.safeBottom
 const button=(id,label,x,y,W,H,cb,primary=false)=>v.button(id,label,x,y,W,H,cb,primary)
 const show=key=>()=>{if(key==='sheet')v.peek=null;v.open(key)}
 const health=(x,y,len,q)=>{
  v.rect(x,y,len,13,'#110d0fee')
  v.rect(x+1,y+1,(len-2)*clamp(q.hp/q.mhp,0,1),11,horiz(g,x,len,'#a22d31','#f07555'))
  if(q.shield)v.rect(x+1,y+8,(len-2)*Math.min(1,q.shield/q.mhp),4,'#8cdafa')
 }
 if(f.trial?.over)return trialBar(v,f)
 const duel=versusBar(v,f),now=reminders(v),shut=[]
 if(duel&&f.duel.trio){
  if(f.duel.phase==='over')return
  shut.push([w/2-400,0,800,130])
 }
 if(!duel){
 v.rect(l,17,380,96,horiz(g,l,380,'#0b0e11ef','#0b0e11da','#0b0e1100'))
 v.rect(l+42,17,296,2,horiz(g,l+42,296,'#94623a','#e4bc81','#70432900'))
 roundIcon(v,'face'+p.model,l+42,65,41,gold)
 if(!a.episode)v.action('sheet','角色',l,14,315,92,show('sheet'))
 v.text(p.name,l+98,42,24,ivory,'left',serif,600,1,158,true)
 v.text('Lv.'+p.stat.lv,l+298,43,19,gold,'right',number,600)
 const lv=level(v.profile),from=required(lv),to=required(lv+1),part=to>from&&!full(v.profile)?clamp((v.profile.xp-from)/(to-from),0,1):1
 v.rect(l+98,79,203,5,'#110d0fcc');v.rect(l+98,79,203*part,5,horiz(g,l+98,203,'#a57a3e','#ffdf9c'))
 health(l+98,63,203,p)
 v.text(p.hp+' / '+p.mhp,l+98,99,19,ivory,'left',number,500,.4,200,true)
 const actions=[['bag','bag','背包'],['skills','skill','招式'],['party','party','队伍'],...(a.online?[['friends','mail','好友']]:[]),['camp','gear','菜单']]
 if(!a.episode)for(const [i,[key,icon,label]] of actions.entries()){
  const x=r-216-(actions.length-1-i)*82,y=55
  const cb=key==='friends'?()=>a.friends():show(key)
  v.action('touch-'+key,label,x-39,10,78,93,cb)
  dot(g,x,y-10,31,'#121215e8')
  g.save();g.translate(x,y-10);arc(g,30,'#a57a47',1.6);arc(g,27,'#ffdc967f',1,3.4,5.6);g.restore()
  mark(g,icon,x,y-10,36,gold,1.45)
  v.text(label,x,y+34,19,ivory,'center',serif,600,1,72,true)
  badge(v,x+26,y-31,now[key])
 }
 }
 if(a.settings.map)v.minimap(f,r-83,108,80)
 v.text(zones[f.zone].name,r-83,217,either(26,21),gold,'center',brush,400,1,220,true)
 if(f.boss)v.bossBar(f,f.units.find(q=>q.id===f.boss))
 else if(f.objective&&!duel&&!f.trial){
  const o=f.objective,step=(o.step||'').split('  ·  ')[0].trim(),far=o.x!==undefined&&(o.zone===undefined||o.zone===f.zone)?Math.round(dst(p,o)/U):null
  v.rect(l,121,370,72,horiz(g,l,370,'#151214e6','#151214a0','#15121410'))
  v.rect(l,121,4,72,gold)
  v.text(o.title,l+18,144,24,gold,'left',ui,600,0,300,true)
  v.text([zones[f.zone].dungeon?(o.step||'').split('  ·  ').slice(0,2).join('  '):step,far>3?far+' 码':''].filter(Boolean).join('  '),l+18,175,20,'#d8cdb9','left',ui,500,0,300,true)
  mark(g,'right',l+336,157,26,gold,2.2)
  v.action('objective','前往目标',l,114,370,84,()=>a.track())
 }
 const peers=duel?[]:f.peers.filter(m=>m.id!==p.id)
 peers.forEach((q,i)=>{
  const x=l+(i%3)*102+42,y=259+(f.marks?56:0)+Math.floor(i/3)*114
  const on=q.id===a.allyId
  roundIcon(v,'face'+q.hero,x,y,35,on?jade:antique)
  health(x-39,y+32,78,q)
  v.text(q.dead?'救援':q.name,x,y+56,17.5,on?jade:ivory,'center',ui,500,0,95,true)
  if(q.same)v.action('ally'+q.id,q.name,x-47,y-45,94,108,()=>a.ally(q.id))
 })
 if(f.prep)button('prep','集结  '+f.prep.left+' 秒',w/2-104,148,208,57,show(zones[f.prep.id]?.trial?trialPanel(f.prep.id):'party'),true)
 if(!duel){banner(v,f,f.boss||f.prep?214:128);feudPill(v,f,r-83,f.elapsed?262:238)}
 waitingPill(v,f,w/2,f.boss?300:f.prep?214:28)
 {const from=l+400,to=r-216-(a.online?4:3)*82-46;surgePill(v,f,(from+to)/2,(f.prep?214:28)+(waits(f)?66:0),Math.min(350,to-from));talePill(v,f,(from+to)/2,(f.prep?214:28)+(waits(f)?66:0))}
 if(a.online){
  const cx=l+356,cy=h-150
  v.action('touch-chat','聊天',cx-46,cy-46,92,92,()=>a.openChat())
  dot(g,cx,cy,35,'#121215d6');g.save();g.translate(cx,cy);arc(g,35,'#8d73508c',1.6);g.restore()
  mark(g,'chat',cx,cy+1,38,gold,1.45)
 }
 // The world's own labels keep clear of these corners.
 if(f.trial)shut.push([w/2-215,0,430,f.trial.charge>=1?140:112])
 shut.push([0,0,l+390,205],[r-600,0,900,112],[r-190,0,400,240])
 if(a.engine)a.engine.detail.shut=shut.map(q=>q.map(n=>n*v.scale))
 if(p.dead||f.locked){
  if(duel)return
  if(p.dead&&!f.locked)fallenPage(v,f,button)
  else{v.rect(0,0,w,h,'#0a08096a');v.center('等待队友重连',w/2,h/2,32,ivory)}
  trialBar(v,f)
  return
 }
 g.save();g.translate(stick.x,stick.y)
 const active=pad.moveId!==null
 dot(g,0,0,116,'#080d17' +(active?'aa':'70'))
 arc(g,116,shade(antique,.7),2);arc(g,101,'#e6c89142',1.8)
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);line(g,[-10,-87,0,-94,10,-87],antique,3)}
 g.translate(pad.mx*73,pad.my*73)
 dot(g,0,0,48,'#121419df');dot(g,0,0,43,vert(g,-43,86,'#aa9271','#493e34','#211e1e'))
 arc(g,47,pad.run?jade:antique,3);arc(g,38,'#d0b78988',1)
 g.restore()
 buttons.forEach(([x,y,radius],i)=>{
  if(i===6&&!p.extra||i===5&&f.duel?.kind==='arena')return
  const skill=skills[p.book[i]],icon=skill?.icon||['dodge','potion',f.zone===4?'sap':f.zone===6?'ink':'seed'][i-4]
  const cd=(i===4?(p.roll?0:p.rollAt):p.cd[skill?.id|| (i===5?'potion':'')])||0
  const count=i===4?p.roll:i===5?p.potion:i===6?p.extra:null
  const shut=i<4&&!p.loan&&!f.duel&&p.stat.lv<ownLv(skill?.id||'')
  const counter=i===7&&p.status.counterUntil>f.t
  if(counter){
   g.save();g.translate(x,y)
   arc(g,radius+7,gold,5,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp((p.status.counterUntil-f.t)/1.5,0,1))
   g.restore()
  }
  if(skill?.id==='T01'&&cd<=f.t&&p.status.rewindUntil>f.t){
   g.beginPath();g.arc(x,y,radius+6,-1.57,-1.57+Math.PI*2*(p.status.rewindUntil-f.t)/3)
   g.strokeStyle=jade;g.lineWidth=5;g.stroke()
  }
  roundIcon(v,icon,x,y,radius,i===3||i===7?'#ffd285':i===5?'#e38365':antique,shut?0:cd-f.t,shut?'':i===7?counter?'反击':'普攻':'',count,i===7?a.holdAttack:pad.cast?.i===i)
  if(shut){dot(g,x,y,radius-3,'#06070ab8');mark(g,'lock',x,y-8,30,ivory);v.center(ownLv(skill.id)+' 级',x,y+22,20,ivory,0,ui,600)}
 })
 if(candidates(f,a.engine).length>1){
  const x=buttons[7][0]-93,y=buttons[7][1]+96
  v.action('cycle','切敌',x-42,y-42,84,84,()=>a.cycleTarget())
  g.save();g.translate(x,y)
  dot(g,0,0,39,'#10141bef')
  arc(g,38,antique,1.6)
  for(const side of [-1,1])line(g,[-7*side,-28,5*side,-28,10*side,-24],gold,2.5)
  v.text('切敌',0,1,21,gold,'center',ui,500,0,66,true)
  g.restore()
 }
 if(pad.cast){
  const c=pad.cast
  v.text(c.cancel?'松开取消':'拖出圆环取消',w*.5,h-94,24,c.cancel?danger:ivory,'center',ui,600,1,260,true)
  g.save();g.translate(c.x,c.y);arc(g,245,c.cancel?danger:'#ebd9ac88',3)
  if(c.drag)line(g,[0,0,c.dx,c.dy],c.cancel?danger:ivory,3)
  g.restore()
 }
 const nearest=f.drops.filter(d=>!d.rolling&&dst(p,d)<110).sort((a,b)=>dst(p,a)-dst(p,b))[0]
 const id=f.interact??nearest?.id
 if(id!==undefined&&!pad.cast&&!duel){
  const label=String(id).startsWith('loot:')?'拾取':typeof id==='number'?'救援':'互动'
  const where=label==='互动'?a.engine?.detail.nearName:''
  if(where){
   const cx=r-392,len=Math.min(330,span(where)*23+50)
   v.rect(cx-len/2,h-344,len,34,horiz(g,cx-len/2,len,'#0a0c1000','#0a0c10d0','#0a0c10d0','#0a0c1000'))
   v.text(where,cx,h-327,22,gold,'center',ui,600,0,len-24,true)
  }
  button('touch-use',label,r-463,h-306,142,64,()=>a.send({op:'use',id}),true)
 }
 if(p.hold)v.meter(w/2,h*.69,235,clamp((f.t-p.hold.start)/(p.hold.end-p.hold.start),0,1),jade,p.hold.text)
 trialBar(v,f)
 if(!duel&&!v.card&&!a.episode)coach(v,f,buttons,l,r,!!f.path?.length)
 drawCard(v,f)
 v.slotAt=buttons;v.markAt={x:l+4,y:204};markBar(v,f);beatCard(v)
}
