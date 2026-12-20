import {gearName,gearIcon,ranks,rarity,slotNames} from '../loot.js'
import {materials,affixLines,wearError,gearScore} from '../gear.js'
import {clamp} from '../core.js'
import {trim,vert,horiz,ivory,antique,gold,jade,dim,danger,serif,ui,number} from './base.js'
import {glowAt,line,star,shade,lozenge} from '../ink.js'

function tip(view,t,note){
 if(t.material){
  const {name,icon,help}=materials[t.material]
  return {title:name+' ×'+t.count,icon,line:'个人掉落 · 不占背包格',detail:help,note}
 }
 const {fixed,extra}=affixLines(t)
 return {title:gearName(t),icon:gearIcon(t),line:[ranks[t.rank],t.armor||slotNames[t.slot],t.lv+' 级','评分 '+gearScore(t)].join(' · '),
  detail:fixed.concat(extra.map(s=>'◇ '+s)).join('\n'),note}
}
export function ground(view,f){
 const engine=view.app.engine,g=view.g
 if(!engine||!f.drops?.length||view.panel)return
 const occupied=[]
 const reserved=f.rolls?.length||f.lootResult
 const panelTop=Math.max(248,view.H-333)
 const pos=(x,y)=>engine.screen(x,y).map(n=>n/view.scale)
 for(const d of f.drops){
  const t=d.item,mat=materials[t.material],c=rarity[t.rank],near=f.interact===d.id,rare=t.rank>=3
  const [x,y]=pos(d.x,d.y)
  if(x<-20||x>view.W+20||y<0||y>view.H+50)continue
  const age=Math.max(0,f.t-d.start),k=view.app.settings.motion?clamp(age/.46,0,1):1
  const [ox,oy]=pos(d.origin.x,d.origin.y)
  const u=ox+(x-ox)*k,v=oy+(y-oy)*k-68*Math.sin(k*Math.PI)
  const height=[36,58,79,125,160][t.rank],pulse=1+.08*Math.sin(view.time*4+d.x)
  g.save()
  g.globalCompositeOperation='lighter'
  glowAt(g,c,u,v,29*pulse,.65,9)
  if(k===1){
   const light=['#dfddce','#65ef83','#55b7ff','#bd65ff','#ff9a23'][t.rank]
   const beam=vert(g,y-height,height,shade(light,0),shade(light,.44),shade(light,.9))
   const flare=rare?10:5
   g.beginPath();g.moveTo(x-flare,y-height);g.lineTo(x+flare,y-height);g.lineTo(x+2,y);g.lineTo(x-2,y);g.closePath()
   g.fillStyle=beam;g.fill()
   glowAt(g,light,x,y-height*.34,rare?24:13,.8,height*.75)
   view.rect(x-1,y-height,2,height,vert(g,y-height,height,'#ffffff00','#ffffffe3'))
   if(rare)star(g,x,y-height*.59,4.2*pulse,'#fffbe9')
   for(let i=0;i<=t.rank+1;i++){
    const f=(view.time*.56+i*.381+d.x)%1
    star(g,x+Math.sin(8*i+d.y)*12,y-f*height,1.3+1.2*Math.sin(f*Math.PI),shade(c,1-f))
   }
  }
  g.restore()
  view.artIcon(mat?.icon||gearIcon(t),u-15,v-27,30,c,near)
  if(k<1)continue
  const prefix=d.rolling?'掷骰中  ':near&&!view.app.mobile?'F  ':''
  const label=prefix+(mat?mat.name+' ×'+t.count:gearName(t)),w=42+label.length*13
  const right=reserved&&y>panelTop-140?view.W-349:view.W-5
  const left=clamp(x-w/2,5,right-w)
  let top=y+5
  for(let j=0;j<18;j++){
   top=j<9?y+5+26*j:y-55-26*(j-9)
   if(top>8&&top<view.H-96&&!occupied.some(r=>r.x<left+w&&r.x+r.w>left&&Math.abs(r.y-top)<25))break
  }
  occupied.push({x:left,y:top,w})
  const pick=()=>view.app.send({op:'use',id:d.id})
  const note=d.rolling?'队伍正在分配这件装备':'点击前往拾取或靠近按 F  ·  剩余 '+d.left+' 秒'
  const hover=view.action(d.id,label,left,top,w,23,pick,tip(view,t,note),!d.rolling)
  if(!d.rolling)view.action('icon'+d.id,label,x-15,y-27,30,30,pick)
  if(top>y+6||x>left+w)line(g,[x,y+1,clamp(x,left+5,left+w-5),top],shade(c,.5),1)
  trim(g,left,top,w,23,hover||near?ivory:shade(c,.83),hover?'#2a2522f5':'#0b0b12dc',4)
  lozenge(g,left+11,top+11.5,3.3,c)
  view.center(label,left+w/2+4,top+12,13.2,hover?ivory:c,.4,ui,600,w-24)
 }
}
export function distribution(view,f){
 const pending=f.rolls||[],next=pending.find(r=>!r.choice)||pending[0],result=f.lootResult
 if(!next&&!result)return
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
  view.artIcon(gearIcon(t),x+16,y+54,49,c)
  view.text(gearName(t),x+78,y+65,18,c,'left',serif,600,.7,150)
  view.text('评分 '+gearScore(t),x+w-16,y+65,13,antique,'right',number,500)
  view.text(ranks[t.rank]+' · '+(t.armor||slotNames[t.slot])+' · '+t.lv+' 级'+(reason?' · '+reason:''),x+78,y+91,13,reason?danger:ivory)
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
