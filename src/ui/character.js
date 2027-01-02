import {brush,figures,displayDigits,labelFace,nameFace,lacquer,bindings,panelTitle,lacquerButton} from './folio.js'
/** Personal stats only. Public inspection and all item gestures live in the armory. */
import {heroes,clamp,LEVEL_CAP} from '../core.js'
import {wayText} from '../styles.js'
import {armorOf,scoreOf,mitigation,STAT_HELP} from '../gear.js'
import {stats,slots,required,full} from '../loot.js'
import {line,lozenge,path} from '../ink.js'
import {either} from '../tongue.js'
import {openArmory,toggleDock,tabs} from './armory.js'
import {gold,ivory,antique,jade,pale,danger,mark,coin,trim,ui,serif,number,vert,horiz,emblem} from './base.js'

const brass='#a98a56',cream='#ffe1a3'
function rule(g,x,y,w){
 line(g,[x,y,x+w,y],horiz(g,x,w,'#76562b30',brass,'#76562b30'),1)
}
function vista(v,x,y,w,h){
 const g=v.g
 v.rect(x,y,w,h,vert(g,y,h,'#192d39','#233d47','#0e1b23'))
 const art=v.media.get('moonHarbor')
 if(art){
  const width=h*3.75
  // Keep the moon circular. Place the tower beside, never under, the name.
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  const left=x+w*(v.app.pad?.78:.60)-width*.56
  if(v.app.pad)v.rect(x,y,w,h,'#142631')
  g.drawImage(art,left,y,width,h)
  if(v.app.pad){
   // Fade the two edges into the wider mobile strip without stretching the moon.
   const fade=width*.26
   v.rect(left-1,y,fade+1,h,horiz(g,left,fade,'#142631','#14263100'))
   v.rect(left+width-fade,y,fade+1,h,horiz(g,left+width-fade,fade,'#14263100','#142631'))
  }
  v.rect(x,y,w,h,horiz(g,x,w,'#07101aab','#0c172000','#09141b00','#0a131c55'))
  g.restore()
 }
}
function seal(v,x,y,k){
 const art=v.media.get(k==='hp'?'sealLife':k==='atk'?'sealBlade':'sealSpell')
 const size=v.app.pad?77:67
 if(art)v.g.drawImage(art,x-size/2,y-size/2,size,size)
 else mark(v.g,k==='hp'?'gem':k==='atk'?'duel':'skill',x,y,37,gold)
}

function hint(st,key){
 if(key==='roll'&&st.tal?.roll)return '轻身提高翻滚恢复速度，含天赋上限 60%。'
 if(key!=='arm'&&key!=='res')return STAT_HELP[key]
 const pct=(mitigation(st[key],st.lv)*100).toFixed(1)+'%'
 return key==='arm'?'面对同级怪物，物理伤害减免 '+pct:'面对同级怪物，法术伤害减免 '+pct
}

export function character(v,p,paired=false){
 const q=v.armory,g=v.g,pad=v.app.pad,st=stats(p),main=st.main==='str'?'atk':'mag'
 const groups=[
  ['攻击',['crit','cdmg','haste','boss','brk','sk']],
  ['生存',['arm','res','dodge','ten','leech','regen']],
  ['基础',['str','int',main==='atk'?'mag':'atk','heal','speed','roll']]
 ]
 const rows=Object.fromEntries(v.attributeRows(st).map(r=>[r[2],r]))
 const W=pad?clamp(v.W-2*Math.max(v.safeL,v.safeR)-20,1300,1490):452
 let X,Y
 if(pad){
  const shell=v.shell('','',W,760)
  X=shell.x;Y=shell.y
  emblem(g,X+69,Y+39,.75)
  tabs(v,'armory',['角色','背包','仓库','锻造'],0,X+130,Y+3,635,i=>{if(i)openArmory(v,i)})
 }else{
  X=v.safeL+14;Y=Math.round((v.H-v.safeBottom-736)/2)
  const rect={x:X,y:Y,w:W,h:736,dock:'left'}
  if(paired)v.bounds.second=rect
  else v.bounds=rect
  lacquer(v,X,Y,W,736)
 }
 const top=Y+(pad?88:7),x=X+(pad?25:23),w=W-(pad?50:46),mid=x+w/2
 vista(v,X+(pad?23:7),top,W-(pad?46:14),pad?123:117)
 if(!pad)bindings(v,X,Y,W,736,66)
 if(!pad)v.iconButton(paired?'closeSheet':'close','close','返回',X+W-27,Y+26,()=>toggleDock(v,0),32)
 const name=p.name||heroes[p.hero-1].name,brief='Lv. '+st.lv+'  ·  '+wayText(p,heroes[p.hero-1])
 v.text(name,x+10,top+(pad?36:32),pad?46:38,'#fff1c9','left',nameFace(p,heroes[p.hero-1]),400,2,pad?256:170,true)
 v.text(brief,x+10,top+(pad?79:64),pad?either(23,26):either(17,18),cream,'left',labelFace,500,0,pad?310:213,true)
 const lo=required(st.lv),total=Math.max(1,required(st.lv+1)-lo),part=full(p)?1:clamp((p.xp-lo)/total,0,1)
 const xp=full(p)?st.lv<LEVEL_CAP?'有月卡才能继续升级':'已满级':'经验  '+Math.floor(p.xp-lo)+' / '+total
 const bar=top+(pad?112:103)
 v.rect(x,bar,w,4,'#393128');v.rect(x,bar,w*part,4,horiz(g,x,w,'#316358','#85c3af','#ebc275'))
 lozenge(g,x+w*part,bar+2,4,cream)
 v.text(xp,pad?X+W-103:x+10,pad?Y+40:bar-14,pad?either(21,23):either(14,16),pale,pad?'right':'left',labelFace,400,0,pad?W-900:258)
 const score=coin(scoreOf(slots(p),p.inlay))
 v.text('评分 '+score,pad?x+w-13:x+w-5,pad?top+76:bar-14,pad?25:18,gold,'right',figures,600,0,pad?184:133,true)
 v.text(armorOf(p.hero),pad?x+w-13:x+w-5,pad?top+36:bar-38,pad?23:16,ivory,'right',labelFace,500,0,132,true)

 // Only keys persist. A gear change recomputes every value and explanation.
 let hover
 const previous=q.previous
 if(paired)q.previous=rows
 const select=(k,a,b,width,h)=>{
  const hot=v.action('stat'+k,rows[k][0],a,b,width,h,()=>q.stat=q.stat===k&&!pad?null:k)
  if(!pad&&hot)hover={key:k,y:b+h/2}
  const sel=pad?(q.stat||main)===k:q.stat===k||hot
  if(paired&&previous&&previous[k][1]!==rows[k][1]){
   const diff=k==='sk'?0:parseFloat(rows[k][1])-parseFloat(previous[k][1])
   q.changes??={}
   q.changes[k]={until:v.time+2.6,color:diff<0?danger:diff>0?jade:gold,dir:Math.sign(diff)}
  }
  const change=paired&&q.changes?.[k]
  const color=change?.until>v.time?change.color:null
  if(sel||color){
   v.rect(a,b,width,h,horiz(g,a,width,color?color+'44':'#82602e77','#a3814913'))
   v.rect(a,b+2,2,h-4,color||gold)
   if(color&&change.dir){
    const cy=b+h/2,dy=change.dir*4,cx=a+9
    path(g,[cx-4,cy+dy,cx,cy-dy,cx+4,cy+dy],true)
    g.fillStyle=color;g.fill()
   }
  }
  return color||(sel?cream:null)
 }
 const majorW=pad?Math.min(w*.23,299):w/2,majorY=pad?top+13:top+119
 const majorX=pad?mid-majorW:x
 for(const [i,k] of [main,'hp'].entries()){
  const a=majorX+i*majorW,[label,n]=rows[k],tone=select(k,a,majorY,majorW,76)
  seal(v,a+36,majorY+38,k)
  v.text(label,a+73,majorY+20,pad?either(23,27):either(17,20),ivory,'left',labelFace,600,0,majorW-81,true)
  v.text(coin(n),a+73,majorY+52,pad?35:30,tone||(i?'#ffab94':cream),'left',displayDigits,600,0,majorW-81,true)
 }
 v.divider(mid,majorY+7,62)
 const start=top+(pad?124:202)
 for(const [j,[title,keys]] of groups.entries()){
  const width=pad?(w-56)/3:w,a=pad?x+j*(width+28):x,b=pad?start:start+j*153
  const step=pad?53:37
  const side=pad?width:width/2-7
  const head=pad?44:36
  panelTitle(v,title,a,b,width,head)
  if(!pad)v.divider(mid,b+head,step*3)
  for(const [i,k] of keys.entries()){
   const A=a+(pad?0:i%2*(side+14)),B=b+head+(pad?i:Math.floor(i/2))*step
   const [label,n]=rows[k]
   const tone=select(k,A,B,side,step)
   line(g,[A+5,B+step,A+side-5,B+step],'#c6a87a25')
   const frac=k==='sk'?.48:either(.55,.61)
   const caption=k==='haste'&&!pad?either(label,'CD Reduction'):label
   v.text(caption,A+(tone&&q.changes?.[k]?.until>v.time?17:9),B+step/2,pad?either(23,26):either(16.5,18),tone||'#e9d8b9','left',labelFace,500,0,side*frac-5)
   v.text(n,A+side-8,B+step/2,pad?28:20,tone||'#fff2d9','right',figures,500,0,side*(1-frac)-either(21,12))
  }
 }
 const mouseItem=paired&&(q.hand||v.mouse.x>=v.bounds.x)
 const key=mouseItem?null:hover?.key||q.stat||(pad?main:null)
 if(key){
  const [label,n,,source]=rows[key],tip=hint(st,key)
  if(pad){
   const b=Y+610
   v.text(label+'  '+n,x+10,b,25,cream,'left',serif,600,0,w*.25)
   v.text(source,x+w-10,b,either(22,24),jade,'right',labelFace,500,0,w*.68)
   v.para(tip,x+10,b+43,w-20,either(22,24),pale,28,labelFace,2,500)
  }else{
   const A=X+W+9,width=paired?Math.min(375,v.bounds.x-A-8):375
   const height=111+21*clamp(v.lines(tip,width-32,either(16,18),labelFace,500).length-1,0,2)
   const B=clamp((hover?.y||Y+186)-height/2,Y+8,Y+728-height)
   trim(g,A,B,width,height,brass,'#0a171ffa',5,1.5)
   v.text(label,A+17,B+25,19,cream,'left',serif,600,0,width*.62)
   v.text(n,A+width-17,B+25,20,ivory,'right',number,600,0,width*.30)
   rule(g,A+10,B+45,width-20)
   v.text(source,A+16,B+65,either(16,18),jade,'left',labelFace,500,0,width-32)
   v.para(tip,A+16,B+94,width-32,either(16,18),pale,21,labelFace,3,500)
  }
 }
 const bottom=Y+(pad?682:676),gap=14,bw=pad?260:(w-gap)/2
 for(const [i,label] of [paired?'收起':'背包','招式'].entries()){
  const A=mid+(i?gap/2:-gap/2-bw),h=pad?58:39
  const hot=v.action(i?'detailsSkills':'detailsBag',label,A,bottom,bw,h,()=>i?v.open('skills'):pad?openArmory(v,1):toggleDock(v,1))
  lacquerButton(v,A,bottom,bw,h,hot)
  v.center(label,A+bw/2,bottom+h/2,pad?27:21,hot?cream:ivory,1,brush,400,bw-50)
  if(!pad)v.center(i?'K':'B',A+18,bottom+h/2,14,antique,0,number)
 }
}
