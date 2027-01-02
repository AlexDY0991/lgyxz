import {layout} from '../touch.js'
import {span} from '../tongue.js'
import {gearName,ranks,rarity} from '../loot.js'
import {fitsText,typeOf,powerText,POWERS,matter,affixLines,wearError,gearScore} from '../gear.js'
import {clamp} from '../core.js'
import {trim,vert,horiz,ivory,antique,gold,jade,dim,pale,danger,serif,ui,number} from './base.js'
import {glowAt,line,star,shade,lozenge} from '../ink.js'

function tip(view,t,note){
 if(t.material){
  const {name,icon,help}=matter(t)
  return {title:name+' ×'+t.count,icon,line:'个人掉落 · 不占背包格',detail:help,note}
 }
 const {fixed,extra}=affixLines(t)
 return {title:gearName(t),icon:t,line:[ranks[t.rank],typeOf(t),t.lv+' 级','评分 '+gearScore(t)].join(' · '),
  detail:fixed.concat(extra.map(s=>'◇ '+s),powerText(t)||[],fitsText(t)||[]).join('\n'),note}
}
// Use the original drop timestamp. A redraw, closing a panel or a failed
// roll cannot restart the flash. Keep the icon and hit target at full strength.
export function beacon(rank,age,motion,danger,material){
 const rare=rank>=3&&!material
 const flash=rare&&motion&&!danger?Math.max(0,1-Math.abs(age-.63)/.17):0
 const height=material?24:([25,40,58,88,118][rank]+flash*(rank===4?78:51))
 return {height:height*(danger?.45:1),flash,alpha:danger?.2:material?.35:rare?.74+.26*flash:.54}
}
// Project a split halo onto the ground. Two rising prongs for epic,
// a crown with a third point and a second orbit for legendary.
function seal(g,x,y,rank,age,light,motion,low){
 const royal=rank===4,k=motion?clamp((age-.46)/.64,0,1):1
 const burst=Math.sin(k*Math.PI),r=(royal?40:30)*(1+.4*burst)
 g.save();g.translate(x,y);g.scale(1,.37)
 g.globalCompositeOperation='source-over'
 g.strokeStyle=shade(light,.9);g.lineWidth=2.6
 g.beginPath()
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+.12+k*.6
  g.moveTo(Math.cos(a)*r,Math.sin(a)*r)
  g.arc(0,0,r,a,a+1.23)
 }
 g.save();g.lineWidth=5;g.strokeStyle='#15091899';g.stroke();g.restore()
 g.stroke()
 if(royal){
  g.beginPath();g.arc(0,0,r*.79,0,Math.PI*2);g.stroke()
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2-.05+k*.6
   lozenge(g,Math.cos(a)*r,Math.sin(a)*r,5,light)
  }
 }
 g.restore()
 if(low||k>=1)return
 for(let i=0;i<(royal?12:6);i++){
  const a=i*2.4,h=28+i%5*14
  const u=x+Math.cos(a)*r*(1-.54*k),v=y+Math.sin(a)*11-h*k
  line(g,[u,v,u+Math.cos(a)*2,v+10*burst],shade(light,burst),1.6)
  if(i%3===0)star(g,u,v,4*burst,light)
 }
}
export function ground(view,f){
 const engine=view.app.engine,g=view.g
 if(!engine||view.panel)return
 const stones=engine.stones
 const pos=(x,y)=>engine.screen(x,y).map(n=>n/view.scale)
 if(view.app.settings.motion)stones?.flights(g,pos,!!f.threats?.length,view.app.pad)
 if(!f.drops?.length)return
 // The boss falls first; what it leaves behind jumps out after.
 const held=view.beat?.beat==='fell'?(performance.now()-view.beat.at-1500)/1000:99
 if(held<=0)return
 const motion=view.app.settings.motion,danger=!!f.threats?.length
 // Phones draw at about half size: bigger plates, further apart.
 const big=view.app.pad,row=big?38:26,tall=big?35:23
 const occupied=[]
 // Mirror mobileHUD's fallback pickup button even before a drop settles.
 // A nearby interactable must not shift a label under a finger mid-tap.
 if(big){
  const {right,buttons,stick}=layout(view)
  const h=view.H-view.safeBottom
  for(const [x,y,r] of [...buttons,[stick.x,stick.y,125]])
   occupied.push({x:x-r-5,y:y-r-5,w:2*r+10,h:2*r+10})
  occupied.push({x:right-469,y:h-312,w:154,h:76})
 }
 const reserved=f.rolls?.length||f.lootResult
 const panelTop=Math.max(248,view.H-333)
 if(big&&reserved){
  const x=view.W-view.safeR-460
  for(let y=f.rolls?.length&&f.lootResult?134:235;y<379;y+=row)occupied.push({x,y,w:460})
 }
 // Reserve the feet and the selection point even before a strike starts.
 // Otherwise the same loot button can move under a finger on warning frames.
 const feet=f.me&&!f.me.dead&&pos(f.me.x,f.me.y)
 if(feet){
  const [x,y]=feet
  for(let j=-2;j<=1;j++)occupied.push({x:x-48,y:y+j*row,w:96})
 }
 for(const d of f.drops){
  const stone=stones?.live.get(d.id),gem=stone?.gem
  const t=d.item,mat=t.material&&matter(t),c=gem?.tone||rarity[t.rank],near=f.interact===d.id,rare=t.rank>=3&&!mat
  const [x,y]=pos(d.x,d.y)
  if(x<-20||x>view.W+20||y<0||y>view.H+50)continue
  const age=Math.max(0,Math.min(f.t-d.start,held)),k=motion?clamp(age/.46,0,1):1
  const [ox,oy]=pos(d.origin.x,d.origin.y)
  const u=ox+(x-ox)*k,v=oy+(y-oy)*k-68*Math.sin(k*Math.PI)
  const dock=feet&&Math.abs(x-feet[0])<82&&Math.abs(y-feet[1])<68
  if(stone){
   if(!stones.landed(stone,motion))continue
  }else{
   const {height,flash,alpha}=beacon(t.rank,age,motion,danger,mat)
   g.save();g.globalAlpha*=alpha
   g.globalCompositeOperation='lighter'
   glowAt(g,c,u,v,26+flash*14,.65,9)
   if(k===1){
    const light=['#dfddce','#65ef83','#55b7ff','#bd65ff','#ff9a23'][t.rank]
    const beam=vert(g,y-height,height,shade(light,0),shade(light,.44),shade(light,.9))
    const flare=rare?6+flash*8:4
    g.beginPath();g.moveTo(x-flare,y-height);g.lineTo(x+flare,y-height);g.lineTo(x+2,y);g.lineTo(x-2,y);g.closePath()
    g.fillStyle=beam;g.fill()
    glowAt(g,light,x,y-height*.34,rare?24:13,.8,height*.75)
    view.rect(x-1,y-height,2,height,vert(g,y-height,height,'#ffffff00','#ffffffe3'))
    if(rare&&!danger){
     if(!dock)seal(g,x,y,t.rank,age,light,motion,view.app.settings.quality==='low')
     const top=y-height*.78
     for(const s of [-1,1]){
      const a=t.rank===4?16:10
      line(g,[x,top+15,x+s*a,top+1,x+s*a*.68,top+14,x+s*3,top+23],shade(light,.85),1.8)
      if(t.rank===4)lozenge(g,x+s*a,top-3,2.8,ivory)
     }
     lozenge(g,x,top,t.rank===4?7:5,'#fffbe9',light)
     if(flash>0){
      const w=(t.rank===4?47:30)*flash
      glowAt(g,light,x,top,w,.87,6)
      star(g,x,top,14*flash,'#fffbe9')
      if(view.app.settings.quality!=='low')for(const s of [-1,1]){
       line(g,[x+s*4,top+11,x+s*13,top,x+s*4,top-11],shade(light,flash),1.6)
       star(g,x+s*w,top,3*flash,light)
      }
     }
    }
   }
   g.restore()
   const size=rare&&big&&!danger?41:30
   if(!dock||k<1)view.artIcon(mat?.icon||t,u-size/2,v+3-size,size,c,near)
   if(k<1)continue
  }
  const prefix=d.rolling?'掷骰中  ':near&&!view.app.mobile?'F  ':''
  const label=prefix+(mat?mat.name+' ×'+t.count:gearName(t)),w=big?48+span(label)*21:42+span(label)*13
  const right=!big&&reserved&&y>panelTop-140?view.W-349:view.W-5
  const left=clamp(x-w/2,5,right-w)
  let top=y+5
  for(let j=0;j<24;j++){
   top=j<9?y+5+row*j:y-(gem?big?85:58:30)-row*(j-8)
   if(top>8&&top<view.H-96&&!occupied.some(r=>r.x<left+w&&r.x+r.w>left&&(r.h?top+tall>r.y&&top<r.y+r.h:Math.abs(r.y-top)<row-1)))break
  }
  occupied.push({x:left,y:top,w})
  const pick=()=>view.app.send({op:'use',id:d.id})
  const note=d.rolling?'队伍正在分配这件装备':'点击前往拾取或靠近按 F  ·  剩余 '+d.left+' 秒'
  const hover=view.action(d.id,label,left,top,w,tall,pick,tip(view,t,note),!d.rolling)
  const ix=dock?left+2:x-15,iy=dock?top+(tall-30)/2:y-27
  if(gem&&!dock){
   const r=big?34:24
   view.action('icon'+d.id,label,x-r,y-r*2.5,r*2,r*2.5,pick)
  }else if(!d.rolling){
   const extra=rare&&big&&!dock?11:0
   view.action('icon'+d.id,label,ix-extra/2,iy-extra,30+extra,30+extra,pick)
  }
  if(gem&&top<y-30&&!dock)line(g,[x,y-(big?79:56),clamp(x,left+5,left+w-5),top+tall],shade(c,.68),1.5)
  else if(top>y+6||x>left+w)line(g,[x,y+1,clamp(x,left+5,left+w-5),top],shade(c,.5),1)
  const fill=gem?vert(g,top,tall,gem.ink,'#100d18f7'):rare?vert(g,top,tall,t.rank===4?'#41270f':'#291d3d','#0a0c14f7'):'#0b0b12dc'
  trim(g,left,top,w,tall,hover||near?ivory:shade(c,.83),hover?'#2a2522f5':fill,gem?8:4,gem?1.6:1)
  if(rare)line(g,[left+w*.16,top,left+w*.84,top],horiz(g,left,w,shade(c,0),c,shade(c,0)),1.8)
  if(gem)line(g,[left+w*.24,top,left+w*.76,top],gem.rim,2)
  if(dock)view.artIcon(mat?.icon||t,ix,iy,30,c,near)
  else if(gem)star(g,left+(big?17:12),top+tall/2,big?10:6,c,gem.soul?Math.PI/4:0)
  else lozenge(g,left+(big?15:11),top+tall/2,big?5:3.3,c)
  view.center(label,left+w/2+(dock?15:big?7:4),top+tall/2+.5,big?22:13.2,hover?ivory:c,.4,ui,600,w-(dock?40:24))
 }
}
/** Use the gap below the minimap. Even on the shortest phone the top
 * skill starts at 386, and the safe-area inset is already in virtual units. */
function shareOut(v,r,result,pending){
 const g=v.g,w=428,x=v.W-v.safeR-w-22,left=r?.left,y=235
 if(v.panel){
  if(r&&!r.choice&&v.panel!=='confirm')v.button('rollBack','返回掷骰  '+left+' 秒',v.W/2-150,4,300,60,()=>v.close(),true)
  return
 }
 if(r){
  const t=r.item,c=rarity[t.rank],need=pending.filter(q=>!q.choice).length,me=v.frame.me,why=wearError(me.model,me.stat.lv,t)
  trim(g,x,y,w,144,c,vert(g,y,144,'#1a1917f7','#0c0f16f7'),8,1.6)
  v.rect(x+3,y+3,w-6,69,horiz(g,x,w,shade(c,.26),shade(c,.02)))
  v.rect(x+3,y+3,(w-6)*left/30,4,left<=6?danger:c)
  v.artIcon(t,x+12,y+12,55,c)
  v.text(gearName(t),x+78,y+25,24,c,'left',serif,600,.5,245)
  const note=why?fitsText(t)||why:'评分 '+gearScore(t)+(t.power?' · '+POWERS[t.power].name:'')
  v.text(ranks[t.rank]+' · '+typeOf(t)+' · '+t.lv+' 级 · '+note,x+78,y+54,19,why?danger:antique,'left',ui,500,0,need>1?238:336)
  v.text(left+' 秒',x+w-13,y+25,23,left<=6?danger:gold,'right',number,600,0,79)
  if(need>1)v.text('还有 '+(need-1)+' 件',x+w-13,y+54,19,antique,'right',ui,500,0,90)
  const choose=choice=>()=>{
   if(v.time<(v.nextVote||0))return
   v.nextVote=v.time+.28;v.app.send({op:'lootVote',id:r.id,choice})
  }
  if(!r.choice){
   v.button('need'+r.id,'掷骰',x+9,y+73,225,63,choose('need'),true)
   v.button('pass'+r.id,'放弃',x+242,y+73,w-251,63,choose('pass'))
  }else v.center((r.choice==='need'?'已掷骰':'已放弃')+'，等待队友  '+r.count+' / '+r.total,x+w/2,y+104,22,jade,0,ui,600,w-23)
 }
 if(result){
  const top=r?134:y,W=r?w-193:w
  trim(g,x,top,W,83,'#716044','#0b0e14f2',6)
  v.text(result.line,x+12,top+26,21,gold,'left',ui,600,0,W-24)
  v.text(result.details,x+12,top+57,19,pale,'left',ui,500,0,W-24)
 }
}
export function distribution(view,f){
 const pending=f.rolls||[],next=pending.find(r=>!r.choice)||pending[0],result=f.lootResult
 if(!next&&!result)return
 if(view.app.pad)return shareOut(view,next,result,pending)
 const g=view.g,x=view.app.mobile?view.W/2-156:view.W-339,y=view.app.mobile?139:Math.max(248,view.H-333),w=312
 if(view.panel){
  if(next&&!next.choice&&view.panel!=='confirm')view.button('rollBack','返回掷骰  ·  '+next.left+' 秒',view.W/2-104,4,208,32,()=>view.close(),true)
  return
 }
 if(next){
  const r=next,t=r.item,c=rarity[t.rank],need=pending.filter(q=>!q.choice).length
  const reason=wearError(f.me.model,f.me.stat.lv,t)
  trim(g,x,y,w,171,'#887154','#0c0f16f5',7)
  view.rect(x+2,y+2,w-4,38,horiz(g,x,w,shade(c,.19),shade(c,0)))
  view.text('队伍分配',x+17,y+21,16,gold,'left',serif,600,1.2)
  view.text(need?'待选 '+need+' 件':'等待队友',x+113,y+21,13,antique)
  view.text(r.left+' 秒',x+w-16,y+21,14,r.left<=6?danger:ivory,'right',number,600)
  view.rect(x+1,y+40,(w-2)*r.left/30,2,c)
  view.artIcon(t,x+16,y+54,49,c)
  view.text(gearName(t),x+78,y+65,18,c,'left',serif,600,.7,150)
  view.text('评分 '+gearScore(t),x+w-16,y+65,13,antique,'right',number,500)
  view.text(ranks[t.rank]+' · '+typeOf(t)+' · '+t.lv+' 级'+(reason?' · '+(fitsText(t)||reason):''),x+78,y+91,13,reason?danger:ivory)
  view.action('dropInfo','装备属性',x+12,y+45,w-24,64,null,tip(view,t,'最高点得装备，同点抽签。超时视为放弃。'),false)
  const choose=choice=>{
   if(view.time<(view.nextVote||0))return
   view.nextVote=view.time+.28
   view.app.send({op:'lootVote',id:r.id,choice})
  }
  if(!r.choice){
   view.button('need'+r.id,'需求 · 掷骰',x+16,y+116,151,40,()=>choose('need'),true)
   view.button('pass'+r.id,'放弃',x+176,y+116,120,40,()=>choose('pass'))
  }else view.center((r.choice==='need'?'已选择掷骰':'已放弃')+'   ·   '+r.count+' / '+r.total+' 人已选',x+w/2,y+136,15,jade)
 }
 if(result){
  const top=y+(next?182:0)
  trim(g,x,top,w,67,'#716044','#0b0e14ed',6)
  view.text(result.line,x+14,top+21,14.6,gold,'left',serif,600,0,w-28)
  view.text(result.details,x+14,top+46,13,dim,'left',ui,500,0,w-28)
 }
}
