import {skills,clamp} from '../core.js'
import {gold,ivory,jade,pale,danger,serif,ui,vert,score} from './base.js'
import {tr} from '../tongue.js'

export function drawChime(v,d){
 const {W,H,g}=v,phone=v.app.mobile,edge=(v.safeL||0)+42,right=W-(v.safeR||0)-42
 const shot=v.frame.chime,skill=skills[d.actor.book[0]]
 if(shot&&v.app.settings.motion){
  const {t,solo}=shot
  const shade=vert(g,H-200,200,'#03091500','#050b15cc','#02050b')
  v.rect(0,H-200,W,200,shade)
  v.rect(0,0,W,H*.058,'#03070b');v.rect(0,H*.942,W,H*.058,'#03070b')
  const msg=solo?skill.name:t<1.8?'借你三秒。':'抓紧我。'
  if(solo){
   const x=W*.287,y=H*.46
   v.center(d.actor.name,x,y-64,phone?29:25,gold,5,serif,600,W*.29)
   v.center(msg,x,y+14,phone?64:57,ivory,6,serif,600,W*.33)
   score(g,x-143,y+75,286,gold)
  }else{
   v.center(msg,W/2,H*.873,phone?38:33,ivory,3,serif,600,W*.65)
   score(g,W/2-185,H*.925,370,gold)
  }
  v.button('chimeSkip','跳过',right-(phone?157:115),26,phone?157:115,phone?68:48,()=>v.app.finishChime())
  return
 }
 const phase=d.phase
 const step=['cast','charge','strike','hit'].includes(phase)?0:['dodge','retry','safe'].includes(phase)?1:2
 const done=phase==='done',roll=phase==='dodge'&&d.actor.roll<2
 const accent=phase==='retry'||phase==='dodge'&&!roll?danger:phase==='cast'?gold:jade
 const title=['击退幼龙','躲开落火','借时间救人'][step]
 const hint=done?'钟声又往前走了一格。':phase==='hit'?'命中幼龙，注意脚下。':phase==='retry'?'晚了一步，红圈出现后再闪避。':
  phase==='safe'?'闪避成功！':step===0?'第十三声钟响，幼龙扑向了同伴。':
  step===1?roll?'已离开红圈，等落火消散。':'红圈是落火范围，现在向同伴闪避。':
  d.borrowed?'借来三秒，留在同伴身边完成救援。':'同伴倒下了。借三秒，让落火慢下来。'
 const label=done?d.row?'开始冒险':'返回标题':step===0?skill.name:step===1?'闪避':d.borrowed?'正在救援':'借时救援'
 const code=done?'Enter':['KeyQ','Space','KeyF'][step]
 const enabled=done||phase==='cast'||phase==='dodge'&&!roll||phase==='rescue'&&!d.borrowed
 const key=phone?'':(done?'Enter':['Q','Space','F'][step])+'  ·  '
 v.rect(0,0,W,180,vert(g,0,180,'#07090ff9','#080c12a0','#080a0e00'))
 v.rect(0,H-230,W,230,vert(g,H-230,230,'#080a0e00','#080a0edb','#07090fff'))
 v.text('第十三声',edge,58,phone?33:29,gold,'left',serif,600,2,340)
 v.text('初战演练 · 不消耗装备和物品',edge,105,phone?22:17,pale,'left',ui,500,0,435)
 const dx=phone?183:161
 for(let i=0;i<3;i++){
  const x=W/2+dx*(i-1)
  v.center(['施放技能','闪避','救援'][i],x,57,phone?24:19,i<step||done?jade:i===step?gold:pale,1,serif,600,dx-14)
  v.rect(x-dx/2+5,84,dx-10,3,i<step||done?'#7dcec0':i===step?'#e4b36a':'#554438')
 }
 if(!done)v.button('chimeSkip','跳过',right-(phone?157:115),26,phone?157:115,phone?68:48,()=>v.app.finishChime())
 const w=phone?342:276,x=right-w,y=H-(phone?143:123),h=phone?94:74
 const size=phone?34:29,available=x-edge-h-52
 v.text(done?'同伴得救了':title,edge,y+12,size,accent,'left',serif,600,2,available*.52)
 if(d.damage)v.text(tr('命中伤害')+'  '+d.damage,edge+available,y+13,phone?23:19,gold,'right',ui,600,0,available*.44)
 v.text(hint,edge,y+62,phone?25:20,ivory,'left',ui,500,0,available)
 const hold=d.actor.hold
 const fraction=hold?(d.time-hold.from)/(hold.until-hold.from):d.mark?d.remaining/(d.mark.end-d.mark.start):0
 if(d.mark){
  v.rect(edge,y-20,available,5,'#674d3d')
  v.rect(edge,y-20,available*clamp(fraction,0,1),5,accent)
 }else score(g,edge,y-19,available,'#997651')
 if(done)v.button('chimeAgain','再练一次',right-w,28,w,phone?64:48,()=>d.reset())
 v.button('chimeAct',key+tr(label),x,y,w,h,()=>v.app.demoKey(code),true,false,enabled)
 if(!done)v.artIcon(step===0?skill.icon:step===1?'dodge':'face'+d.friend.hero,x-h-16,y,h,accent,true)
}
