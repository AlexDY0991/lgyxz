/** 委托: today's three commissions with their chest, the open bounty, and the
 * beast tide when one is on. Same page on phones and desktops. */
import {clamp} from '../core.js'
import {level,guideStep} from '../loot.js'
import {DAILY,DAILY_FROM,dailyDone,dailyPay,dailyChest,bounties,bountyOf,bountyPay,goalText,payText} from '../quests.js'
import {papers} from './papers.js'
import {glowAt} from '../ink.js'
import {gemsOn} from './jewelcase.js'
import {questTabs} from './nightdoor.js'
import {trim,vert,horiz,score,mark,ivory,antique,gold,jade,pale,dim,serif,ui,number,timer} from './base.js'

const icons={site:'map',job:'scroll',elite:'skill',boss:'trophy',dungeon:'party',duel:'duel',forge:'anvil'}
function bar(v,x,y,w,got,n,done){
 const g=v.g
 v.rect(x,y,w,8,'#3d3327');v.rect(x,y,w*clamp(got/n,0,1),8,done?'#6fbf97':horiz(g,x,w,'#a57a3e','#ffdf9c'))
 v.text(got+' / '+n,x+w+14,y+4,21,done?jade:gold,'left',number,600)
}
export function questPage(v){
 const f=v.frame,a=v.app,p=v.profile,g=v.g,lv=level(p),{x,y}=v.shell('委托','',1240,724),l=x+34,w=664,r=l+w+30,rw=1240-68-w-30
 const d=p.daily,done=dailyDone(d)
 questTabs(v,x,y,0)
 v.heading('每日委托',l,y+118,w,d?done+' / '+DAILY:'')
 if(!d){
  trim(g,l,y+142,w,150,'#4b4132','#0a0d1299',5)
  v.para(p.trial?'试玩角色没有委托':lv<DAILY_FROM||guideStep(p)?'完成新手指引、升到 '+DAILY_FROM+' 级后开放':'加载中…',l+26,y+196,w-52,24,pale,36)
 }else{
  d.list.forEach((q,i)=>{
   const Y=y+142+i*136,h=126,ok=q.got>=q.n,[name]=goalText(q)
   trim(g,l,Y,w,h,ok?'#3f6a55':'#5b4a34',vert(g,Y,h,ok?'#12211c':'#1f1c19','#0f1114'),6,1.3)
   glowAt(g,ok?'#4f9a77':'#8f6b42',l+52,Y+h/2,54,.22,44)
   mark(g,ok?'check':icons[q.k],l+52,Y+h/2,48,ok?jade:'#e1bd86',1.5)
   v.text(name,l+104,Y+32,27,ok?'#b9d8c8':ivory,'left',serif,600,1,w-104-180)
   bar(v,l+104,Y+62,w-104-262,q.got,q.n,ok)
   v.text(payText(dailyPay(d.lv)).join('  ·  '),l+104,Y+97,21,antique,'left',ui,500,0,w-104-180)
   if(ok)v.text('已完成',l+w-84,Y+h/2,25,jade,'center',serif,600,2)
   else v.button('questGo'+i,'前往',l+w-158,Y+27,138,72,()=>a.follow('d'+i))
  })
  const Y=y+556,h=126
  trim(g,l,Y,w,h,d.all?'#3f6a55':'#a27a49',vert(g,Y,h,d.all?'#12211c':'#3a2a1d','#14110f'),6,1.6)
  glowAt(g,'#d28a45',l+52,Y+h/2,60,.3,50);mark(g,'bag',l+52,Y+h/2,50,d.all?jade:'#ffe1a1',1.5)
  v.text('全部完成',l+104,Y+30,27,d.all?'#b9d8c8':gold,'left',serif,600,1,w-245)
  const gift=payText(dailyChest(d.lv,gemsOn(v))).join('  ·  '),rows=v.lines(gift,w-104-30,20,ui,500).slice(0,2)
  rows.forEach((row,i)=>v.text(row,l+104,Y+(rows.length>1?70:82)+i*30,21,pale,'left',ui,500,0,w-104-24))
  for(let i=0;i<DAILY;i++){const X=l+w-112+i*34;g.beginPath();g.arc(X,Y+30,11,0,7);g.fillStyle=i<done?'#8fdcb4':'#2b2620';g.fill();g.strokeStyle='#a98753';g.lineWidth=1.4;g.stroke()}
 }
 // The bounty: a sheet of paper with one story on it.
 const b=bountyOf(p),at=b?bounties.indexOf(b):bounties.length,s=f.surge,top=y+142,H=s?414:540
 v.heading('悬赏',r,y+118,rw,at+' / '+bounties.length)
 trim(g,r,top,rw,H,'#8d7045',vert(g,top,H,'#2b2318','#17130f'),6,1.5)
 glowAt(g,'#c98d4a',r+rw/2,top+20,rw*.6,.13,120)
 if(!b)v.para('悬赏已全部完成',r+28,top+60,rw-56,25,ivory,40,serif)
 else{
  const open=lv>=b.lv&&!guideStep(p)&&!p.trial,[name]=goalText(b.goal)
  v.text(b.title,r+28,top+42,32,gold,'left',serif,700,2,rw-150)
  v.text(b.lv+' 级',r+rw-28,top+42,24,open?antique:'#d58a6c','right',number,600)
  score(g,r+24,top+72,rw-48,antique)
  const n=v.para(papers[b.id],r+28,top+104,rw-56,23,'#e2d6bf',34,ui,s?4:6)
  const Y=top+104+n+(s?0:16)
  v.text(name,r+28,Y+8,26,ivory,'left',serif,600,1,rw-56)
  const Z=Y+(s?30:48)
  bar(v,r+28,Z,rw-140,open?p.bounty:0,b.goal.n)
  const pay=payText(bountyPay(b))
  v.para(pay.join('  ·  '),r+28,Z+(s?30:46),rw-56,s?20:22,antique,s?28:34,ui,s&&n>110?1:3)
  v.button('questBounty',open?'前往':b.lv+' 级开放',r+28,top+H-92,rw-56,72,()=>a.follow('b'),true,false,open)
 }
 if(s){
  const Y=top+H+12,h=114
  trim(g,r,Y,rw,h,'#c0603c',vert(g,Y,h,'#43201a','#170f0e'),6,1.6)
  v.text('兽潮 · '+s.name,r+24,Y+34,26,'#ffc9a0','left',serif,600,1,rw-200)
  v.text(s.lv+' 级   '+(s.wave?'第 '+s.wave+' / 3 波   剩 ':'即将到达   ')+timer(s.left),r+24,Y+74,21,pale,'left',ui,500,0,rw-200)
  v.button('questSurge','前往',r+rw-158,Y+21,138,72,()=>a.follow('surge'),true)
 }
}
