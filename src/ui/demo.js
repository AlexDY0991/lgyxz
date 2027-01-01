import {span} from '../tongue.js'
import {ivory,antique,gold,dim,pale,jade,serif,ui,vert,horiz,trim,score} from './base.js'
import {playable,heroes,skills} from '../core.js'
import {decks,reels} from '../reels.js'
import {spellButtons} from './atlas.js'
export function drawDemo(view,d){
 if(d.clean)return
 const g=view.g,W=view.W,H=view.H,S=d.info
 const jump=v=>view.app.rehearse(v),other=i=>view.app.rehearse(((l,k)=>{const m=l.filter(q=>q[0]===(k[0]==='K'?'K':'H'));return (m.length?m:l)[Math.min((m.length||l.length)-1,d.index)]})(decks[i],d.key))
 const event=code=>view.app.demoKey(code)
 view.rect(0,0,W,136,vert(g,0,136,'#060809fa','#080b10ba','#0b0d1000'))
 view.rect(0,H-211,W,211,vert(g,H-211,211,'#06080900','#090b0edc','#06090bfd'))
 view.rect(0,88,242,H-231,horiz(g,0,242,'#0b0e12a8','#080b1042','#080b1000'))
 view.text('演武场',39,48,31,ivory,'left',serif,600,5)
 view.text(playable.length+' 位英雄    /    '+reels.length+' 项技能',193,49,14,antique,'left',ui,400,1.35)
 view.button('replay-exit','返回标题    Esc',W-205,29,163,39,()=>view.app.home())
 score(g,38,87,313,'#b28d5e')
 const gap=Math.min((H-283)/decks.length,69),x=40
 for(let [i,p] of decks.entries()){
  const label=heroes[playable[i]-1]?.name||'研修',top=111+i*gap,sel=d.group===i
  const on=view.action('role-'+i,label,x,top,144,gap-3,()=>other(i))
  if(on||sel)view.rect(x-32,top,190,gap-3,horiz(g,x-32,190,'#43281000','#79482188','#382f2000'))
  const size=Math.min(42,gap-7)
  view.artIcon(i===playable.length?skills.B04.icon:('face'+playable[i]),x,top+(gap-3-size)/2,size,sel?gold:'#7b6955',sel)
  view.text(label,x+size+14,top+gap*.4+(gap<44?3:0),gap<44?(sel?17:15):sel?20:17,on||sel?gold:ivory,'left',serif,600,2,76,true)
  if(sel)view.text('›',x+111,top+gap*.38+(gap<44?3:0),25,antique)
 }
 const left=Math.max(194,W*.159),y=H-104
 view.artIcon(S.icon,left,y+2,62,gold,true)
 view.text(S.name,left+80,y+13,26,gold,'left',serif,650,1.6,194,true)
 const desc=S.slot==='被动'?'常驻被动':(S.cd+' 秒冷却')
 view.text(desc,left+80+Math.min(span(S.name)*28,196)+19,y+15,14,antique)
 view.para(S.detail,left+80,y+49,Math.min(601,W-left-614),15.4,pale,22,ui,3)
 const right=W-48,len=d.page.length,dx=63
 const ix=right-len*dx
 for(let i=0;i<len;i++){
  const key=d.page[i],s=skills[key],u=ix+i*dx,v=y-1
  const on=view.action('show-'+key,s.name,u-2,v-6,59,82,()=>jump(key),{title:s.name,detail:s.detail})
  view.artIcon(s.icon,u,v,53,i===d.index||on?gold:'#6a5b49',i===d.index)
  view.center(d.group===playable.length?key:i===0?'被动':spellButtons(view.app.settings.control)[i-1]||'专属',u+26,v+69,13.2,i===d.index?gold:dim,.4,ui,500)
 }
 const track=y-28
 view.rect(38,track,W-83,1.3,'#846744aa')
 view.rect(38,track,(W-83)*d.time/d.duration,1.7,'#edce8f')
 const leftTop=(W-365)/2
 const btn=(id,label,x,w,code)=>view.button(id,label,x,30,w,36,()=>event(code))
 btn('previous','‹  上一招',leftTop,93,'ArrowLeft')
 btn('pause',d.paused?'继续':'暂停',leftTop+102,78,'Space')
 btn('slow',d.slow===1?'慢放':'正常速度',leftTop+189,88,'KeyX')
 btn('next','下一招  ›',leftTop+286,93,'ArrowRight')
 view.center('空格 暂停     R 重放     H 隐藏界面',W*.5+5,85,13.5,dim,.51,ui,400)
 if(d.slow!==1)view.text('0.42 ×',W-56,98,19,jade,'right',serif)
}
