/** Personal stats only. Public inspection and all item gestures live in the armory. */
import {heroes,clamp,LEVEL_CAP} from '../core.js'
import {wayText} from '../styles.js'
import {armorOf,scoreOf,mitigation,STAT_HELP} from '../gear.js'
import {stats,slots,required,full} from '../loot.js'
import {line,lozenge,glowAt,path} from '../ink.js'
import {either} from '../tongue.js'
import {openArmory,toggleDock,tabs} from './armory.js'
import {gold,ivory,antique,jade,pale,danger,mark,coin,trim,ui,serif,number,vert,horiz,emblem} from './base.js'

const brass='#a98a56',ink='#100f11',cream='#ffe1a3'
function rule(g,x,y,w){
 line(g,[x,y,x+w,y],horiz(g,x,w,'#76562b30',brass,'#76562b30'),1)
}
// A strip of mist and mountain ridges cut into the top of the frame.
function hills(g,x,y,w,h){
 g.save()
 g.translate(x,y);g.scale(w/460,h/120)
 g.beginPath();g.rect(0,0,460,120);g.clip()
 g.fillStyle=vert(g,0,120,'#191b22','#604a32','#242329')
 g.fillRect(0,0,460,120)
 glowAt(g,'#f6b966',336,62,126,.5,90)
 g.fillStyle='#e7b776';g.beginPath();g.arc(336,57,22,0,Math.PI*2);g.fill()
 for(let i=0;i<3;i++){
  const points=[0,120]
  for(let j=0;j<=460;j+=2){
   const k=j+43*i,ridge=6*Math.sin(k*.11)+3*Math.sin(k*.29)+1.4*Math.sin(k*1.58)
   points.push(j,62+18*i+19*Math.cos(k*.04)+ridge-28*Math.max(0,1-Math.abs(k-410)/30))
  }
  path(g,[...points,460,120],true)
  g.fillStyle=['#574839','#36302c','#1a1a1d'][i];g.fill()
 }
 for(const [a,b] of [[290,37],[301,32],[305,43]])line(g,[a-4,b-2,a,b+1,a+4,b-1],'#2c2017',1.4)
 g.fillStyle=horiz(g,0,460,'#100f10f5','#171314b9','#17131400');g.fillRect(0,0,460,120)
 g.fillStyle=vert(g,0,120,'#08070966','#08070900','#101013');g.fillRect(0,0,460,120)
 g.restore()
}
function seal(g,x,y,key){
 const hp=key==='hp',magic=key==='mag',tone=hp?'#ed4939':magic?'#63cedf':'#e7a74b'
 g.save();g.translate(x,y)
 glowAt(g,tone,0,0,37,.34)
 for(const r of [23,20]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=r===23?brass:'#6c4d36';g.stroke()}
 if(hp){
  g.beginPath();g.moveTo(0,-16);g.bezierCurveTo(-35,24,35,24,0,-16)
  g.fillStyle=vert(g,-15,29,'#ffc39b','#d73028','#750e13','#e85132');g.fill();g.strokeStyle='#ffb47c';g.stroke()
  line(g,[-3,-5,-7,2,-7,6],'#ffe3b2',1.8)
 }else if(magic)mark(g,'skill',0,0,34,'#9ceef4',1.6)
 else{
  g.rotate(.64)
  path(g,[0,-19,4,-11,3,7,-3,7,-4,-11],true);g.fillStyle='#fff0c5';g.fill()
  path(g,[0,-18,4,-11,3,7,0,7],true);g.fillStyle='#bb8247';g.fill()
  line(g,[0,6,0,17],cream,3);line(g,[-9,5,0,8,9,5],gold,2.6);lozenge(g,0,16,3,cream)
 }
 g.restore()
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
  ['其他',['str','int',main==='atk'?'mag':'atk','heal','speed','roll']]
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
  g.save();g.shadowColor='#000b';g.shadowBlur=24
  trim(g,X,Y,W,736,'#030507',ink,6,3);g.restore()
  trim(g,X,Y,W,736,vert(g,Y,736,'#dbb575','#725a39','#b39764','#65452c'),vert(g,Y,736,'#281f18','#101115','#141419','#100f10'),6,1.6)
  trim(g,X+5,Y+5,W-10,726,'#6a5035',null,3)
 }
 const top=Y+(pad?88:7),x=X+(pad?25:23),w=W-(pad?50:46),mid=x+w/2
 hills(g,X+(pad?23:7),top,W-(pad?46:14),pad?123:117)
 if(!pad)v.iconButton(paired?'closeSheet':'close','close','返回',X+W-27,Y+26,()=>toggleDock(v,0),32)
 const name=p.name||heroes[p.hero-1].name,brief='Lv. '+st.lv+'  ·  '+wayText(p,heroes[p.hero-1])
 v.text(name,x+10,top+(pad?36:31),pad?35:29,ivory,'left',serif,600,2,pad?270:248,true)
 v.text(brief,x+10,top+(pad?79:64),pad?22:17,cream,'left',ui,500,0,pad?310:257,true)
 const lo=required(st.lv),total=Math.max(1,required(st.lv+1)-lo),part=full(p)?1:clamp((p.xp-lo)/total,0,1)
 const xp=full(p)?st.lv<LEVEL_CAP?'有月卡才能继续升级':'已满级':'经验  '+Math.floor(p.xp-lo)+' / '+total
 const bar=top+(pad?112:103)
 v.rect(x,bar,w,4,'#393128');v.rect(x,bar,w*part,4,horiz(g,x,w,'#316358','#85c3af','#ebc275'))
 lozenge(g,x+w*part,bar+2,4,cream)
 v.text(xp,pad?X+W-103:x+10,pad?Y+40:bar-14,pad?21:14,pale,pad?'right':'left',ui,400,0,pad?W-900:258)
 const score=coin(scoreOf(slots(p),p.inlay))
 v.text('评分 '+score,pad?x+w-13:x+w-5,pad?top+76:bar-14,pad?23:16,gold,'right',number,600,0,pad?184:133,true)
 v.text(armorOf(p.hero),pad?x+w-13:x+w-5,pad?top+36:bar-38,pad?23:16,ivory,'right',ui,500,0,132,true)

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
  seal(g,a+35,majorY+38,k)
  v.text(label,a+73,majorY+20,pad?21:16,ivory,'left',ui,500,0,majorW-81,true)
  v.text(coin(n),a+73,majorY+52,pad?35:30,tone||(i?'#ffac93':cream),'left',number,600,0,majorW-81,true)
 }
 v.divider(mid,majorY+7,62)
 const start=top+(pad?124:202)
 for(const [j,[title,keys]] of groups.entries()){
  const width=pad?(w-56)/3:w,a=pad?x+j*(width+28):x,b=pad?start:start+j*153
  const step=pad?53:37
  const side=pad?width:width/2-7
  const head=pad?44:36
  rule(g,a,b+head/2,width)
  v.rect(a+width/2-63,b+3,126,head-6,horiz(g,a+width/2-63,126,'#12121600','#141418','#141418','#14141800'))
  v.center(title,a+width/2,b+head/2,pad?25:18,gold,2,serif,600,106)
  for(const s of [-1,1])lozenge(g,a+width/2+62*s,b+head/2,3,brass)
  if(!pad)v.divider(mid,b+head,step*3)
  for(const [i,k] of keys.entries()){
   const A=a+(pad?0:i%2*(side+14)),B=b+head+(pad?i:Math.floor(i/2))*step
   const [label,n]=rows[k]
   const tone=select(k,A,B,side,step)
   line(g,[A+5,B+step,A+side-5,B+step],'#c6a87a25')
   const frac=k==='sk'?.48:.55
   v.text(label,A+(tone&&q.changes?.[k]?.until>v.time?17:9),B+step/2,pad?23:16.5,tone||antique,'left',ui,500,0,side*frac-5)
   v.text(n,A+side-8,B+step/2,pad?25:17.5,tone||ivory,'right',number,600,0,side*(1-frac)-21)
  }
 }
 const mouseItem=paired&&(q.hand||v.mouse.x>=v.bounds.x)
 const key=mouseItem?null:hover?.key||q.stat||(pad?main:null)
 if(key){
  const [label,n,,source]=rows[key],tip=hint(st,key)
  if(pad){
   const b=Y+610
   v.text(label+'  '+n,x+10,b,25,cream,'left',serif,600,0,w*.25)
   v.text(source,x+w-10,b,22,jade,'right',ui,500,0,w*.68)
   v.para(tip,x+10,b+43,w-20,22,pale,28,ui,2)
  }else{
   const A=X+W+9,width=paired?Math.min(375,v.bounds.x-A-8):375
   const height=111+21*clamp(v.lines(tip,width-32,16,ui).length-1,0,2)
   const B=clamp((hover?.y||Y+186)-height/2,Y+8,Y+728-height)
   trim(g,A,B,width,height,brass,'#0c0e12fa',5,1.5)
   v.text(label,A+17,B+25,19,cream,'left',serif,600,0,width*.62)
   v.text(n,A+width-17,B+25,20,ivory,'right',number,600,0,width*.30)
   rule(g,A+10,B+45,width-20)
   v.text(source,A+16,B+65,16,jade,'left',ui,500,0,width-32)
   v.para(tip,A+16,B+94,width-32,16,pale,21,ui,3)
  }
 }
 const bottom=Y+(pad?682:676),gap=14,bw=pad?260:(w-gap)/2
 for(const [i,label] of [paired?'收起':'背包','招式'].entries()){
  const A=mid+(i?gap/2:-gap/2-bw),h=pad?58:39
  const hot=v.action(i?'detailsSkills':'detailsBag',label,A,bottom,bw,h,()=>i?v.open('skills'):pad?openArmory(v,1):toggleDock(v,1))
  trim(g,A,bottom,bw,h,hot?gold:'#7c6442',vert(g,bottom,h,hot?'#58422d':'#322b25','#181719'),3)
  v.center(label,A+bw/2,bottom+h/2,pad?22:17,hot?cream:ivory,1,serif,600,bw-50)
  if(!pad)v.center(i?'K':'B',A+18,bottom+h/2,14,antique,0,number)
 }
}
