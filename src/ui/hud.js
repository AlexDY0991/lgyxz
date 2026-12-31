import {LAWS} from '../decree.js'
import {mobileHUD} from './mobile.js'
import {surgePill} from './nightdoor.js'
import {trialPanel,trialBar,feudPill,talePill} from './nightdoor.js'
import {castArt,markBar,beatCard,told} from './markdoor.js'
import {versusBar,waitingPill,waits} from './versus.js'
import {Atlas,skillHelp,spellButtons} from './atlas.js'
import {ivory,antique,gold,dust,dim,faint,pale,danger,jade,serif,latin,ui,number,vert,horiz,emblem,sides,trim,cutPath,mark,score,inBox,timer,gild,coin} from './base.js'
import {ICE,GOLD,path,poly,arc,star,shade,glowAt,makeCanvas,tau,PI,sin,cos,px,wrap,line,lozenge,dot} from '../ink.js'
import {heroes,skills,learned,clamp,code,lerp,dst,sizeOf} from '../core.js'
import {ownLv,wayText} from '../styles.js'
import {remedy,POTION_CD,MAX_POTIONS,level,required,gearName,rarity,full} from '../loot.js'
import {fallenPage} from './fallen.js'
import {zones,nav,regions,routes} from '../world.js'

const chart=new Map()
/** Walkable ground as a faint chart, one pixel per navigation cell; sized to
 * the map, so it is drawn at the map's own width and height. */
export function walkMask(id){
 if(chart.has(id))return chart.get(id)
 const grid=nav(id),{W,H,LEN}=grid,mask=grid.cells
 const map=makeCanvas(W,H),g=map.getContext('2d')
 let data=g.createImageData(W,H)
 for(let i=0;i<LEN;i++){
  const open=mask[i]
  if(!open)continue
  const edge=!mask[i+1]||!mask[i-1]||!mask[i+W]||!mask[i-W]
  data.data.set(edge?[231,212,167,202]:[204,187,157,50],4*i)
 }
 g.putImageData(data,0,0)
 chart.set(id,map);return map
}
const extras={S1:['sap','琥珀树脂','获得 25% 生命护盾，持续 4 秒。'],S2:['ink','显影墨水','照亮真镜或真身，持续 4 秒。'],M2:['seed','光种','在暗坛按 F 点亮，也可按 2 引导 1.3 秒远程救火。'],M1:['g13','隔音','自动抵消一次回波减速。']}
function readout(frame){
 const a=frame.me.status||{},t=frame.t
 if(frame.me.hold)return frame.me.hold.text
 if(a.counterUntil>t)return '反击就绪'
 if(a.retort)return '反震就绪'
 if(a.final)return '漂亮收场'
 if(a.roots)return '树甲生效'
 if(a.parry>t)return '招架'
 if(a.block>t)return '格挡'
 if(a.wall?.end>t)return '立盾'
 if(a.duet?.end>t)return '合唱'
 if(a.chorus>t)return '合奏'
 if(a.song>t)return '旅歌'
 if(a.shell>t)return '回壳'
 if(a.tune)return a.tune===1?'快板':'慢板'
 if(frame.me.echo?.length)return '重演就绪'
 return ''
}
export class HUD extends Atlas {
 orb(x,y,size,hp,max,shield,lv){
  const g=this.g,f=clamp(hp/max,0,1),t=this.time
  g.save();g.translate(x,y)
  const r=size*.31
  g.shadowColor='#050405e0';g.shadowBlur=13;g.shadowOffsetY=4
  dot(g,0,0,r+6,'#070609');g.shadowBlur=0;g.shadowOffsetY=0
  const bg=g.createRadialGradient(-r*.25,-r*.38,3,0,0,r)
  bg.addColorStop(0,'#342937');bg.addColorStop(1,'#050305')
  g.save();g.beginPath();g.arc(0,0,r+.7,0,tau);g.clip();this.rect(-r-1,-r-1,2*r+2,2*r+2,bg)
  let q=(1-2*f)*r
  for(let j=0;j<2;j++){
   const liquid=g.createRadialGradient(r*.21,r*.48,2,0,0,r*1.14)
   liquid.addColorStop(0,'#f34a28');liquid.addColorStop(.43,'#ae1118');liquid.addColorStop(.77,'#6a0914');liquid.addColorStop(1,'#24050b')
   g.beginPath();g.moveTo(-r-2,r+2)
   for(let u=-r-2;u<r+4;u+=2)g.lineTo(u,q+sin(t*1.9+j+u*.138)*1.03+cos(u*.171-t*2+j)*1.51)
   g.lineTo(r+2,r+2);g.closePath();g.fillStyle=j?liquid:'#f3694d';g.fill()
   if(j){g.strokeStyle='#ea8066a9';g.lineWidth=1.31;g.stroke()}
  }
  for(let j=0;j<21;j++){
   let a=sin(j*3.73)*r*.88,b=r-wrap(t*5+j*.704*r,2*r)
   if(b>q+2)dot(g,a+2*cos(t+j),b,j%3===0?.97:.65,shade('#ff987b',.43))
  }
  g.save();g.translate(-r*.23,-r*.45);g.rotate(-.29);g.scale(1,.46)
  glowAt(g,'#ffb79a',-5,-11,r*.91,.12)
  g.restore()
  arc(g,r*.869,'#fff3cb6a',.86,3.75,4.47);arc(g,r*.93,'#ffe1aa94',.8,1.22,2.56)
  g.restore()
  if(shield>0){arc(g,r,shade(jade,.92),3.2,PI*1.5,PI*(1.5+2*px(shield/max)));glowAt(g,jade,0,-r,r*.6,.24)}
  this.image('sigil',-size/2,-size/2,size,size)
  this.text(hp,0,-6,21.5,'#fff6e3','center',latin,600,.26,72,true)
  line(g,[-18,5,18,5],'#e6c4aa7f',.84)
  this.text(max,0,15,13.2,'#ead7c0','center',latin,500,1,70,true)
  dot(g,0,r+12,12.5,'#1d1714')
  g.save();g.translate(0,r+12);arc(g,11.2,'#b1925b',1.15);g.restore()
  this.text(lv,0,r+12.6,14.5,'#ffe1a2','center',latin,600,.3,19,true)
  if(shield>0)this.text('+'+shield,0,-r-14,13.8,'#b8eafd','center',number,600,0,46,true)
  g.restore()
 }
 keyTag(x,y,w,label,active=false){
  const g=this.g
  trim(g,x-w/2,y-8,w,16,active?'#b29062':'#6e5b41','#101016f0',1.9,.85)
  this.center(label,x,y+.55,label.length>1?10.4:12.5,active?ivory:'#e5d4b7',0,label.length>1?ui:latin,600,w-2)
 }
 bar(f,p){
  const g=this.g,b=this.H-27,me=f.me,t=f.t,h=heroes[me.model-1],lv=me.stat.lv
  const extent=476
  glowAt(g,'#030407',160,b+32,731,.99,188)
  this.orb(85,b-53,146,me.hp,me.mhp,me.shield,lv)
  const onOrb=this.action('vitals','角色状态',18,b-119,127,132,()=>this.open('bag'),{
   title:me.name+' · '+lv+' 级',icon:'face'+me.model,line:wayText(p,h)+'   /   '+(me.stat.main==='str'?'攻击力 ':'法术强度 ')+coin(me.stat.power),detail:'生命 '+me.hp+' / '+me.mhp+(me.shield?'  护盾 '+me.shield:'')+(lv<20?'    下一级还需 '+(required(lv+1)-p.xp)+' 经验':'   等级已达上限'),note:'B  打开背包与强化'})
  const x0=155,y0=b-54,k=46
  const width=6*52+21
  const strip=y0-11,exp=!full(p)?(p.xp-required(lv))/(required(lv+1)-required(lv)):1
  this.text(me.name,x0+1,y0-24,15.8,ivory,'left',serif,600,1.7,100,true)
  const nameW=me.name.length*17+1
  this.text('·  '+wayText(p,h),x0+nameW+6,y0-24,12.5,antique,'left',ui,400,.34,120,true)
  this.rect(x0,strip,width-4,2.5,'#100d0e')
  this.rect(x0,strip,(width-4)*exp,1.62,horiz(g,x0,width,'#bb8441','#f8d18c','#ad7c49'))
  if(!full(p))star(g,x0+(width-4)*exp,strip,3.7,'#ffedb2')
  const pass=readout(f)
  if(pass)this.text(pass,x0+width-6,y0-24,13.1,jade,'right',ui,400,.3,157,true)
  const extrasInfo=extras[zones[f.zone].region]
  const list=me.book.map(k=>skills[k]);this.slotAt=[x0,y0,52,k]
  const keys=spellButtons(this.app.settings.control)
  const med=remedy(lv)
  const pot={icon:'potion',name:med.name+'  '+me.potion+' / '+MAX_POTIONS,cd:POTION_CD,detail:'恢复 '+med.percent+'% 最大生命 · 冷却 '+POTION_CD+' 秒。'+(f.training?'演练专用补给。':'云冠港 · 红绫处购买。')}
  const dash={icon:'dodge',name:'闪避',cd:6,detail:'顺移动方向闪出 3 米，有 0.35 秒无敌。最多存两次。闪避不能代替分摊或点坛。'}
  list.push(dash,pot);keys.push('空格','1')
  if(extrasInfo&&(me.extra>0||me.insulated)){
   list.push({name:extrasInfo[1],icon:extrasInfo[0],detail:extrasInfo[2]})
   keys.push(me.insulated?'被动':'2')
  }
  for(let i=0;i<list.length;i++){
   const x=x0+i*52+(i>=4?15:0),y=y0
   const s=list[i],extra=i>=4,title=s.name
   const on=this.action('cast'+i,title,x-1,y-2,k+3,k+15,()=>this.app.skill(i),!extra?{...skillHelp(s),detail:told(p,s)}:{title:s.name,icon:s.icon,line:i===4?'两次充能':i===5?'药剂':'本场道具',detail:s.detail})
   const remain=Math.max(0,(i===4?me.rollAt:me.cd[i===5?'potion':s.id])||0)
   const remainTime=Math.max(0,remain-t)
   const off=i===4?me.roll===0:i===5?me.potion===0||remainTime>0:i>5?false:remainTime>0
   const ratio=px(remainTime/((s.cd||1)*(extra?1:1-me.stat.haste)))
   if(i===4){
    line(g,[x-9,y+5,x-9,y+k-4],'#96754a',.71)
    lozenge(g,x-9,y+k/2,2.73,antique,'#5c3b26')
   }
   const shut=!extra&&!me.loan&&!f.duel&&lv<ownLv(s.id)
   this.artIcon(s.icon,x,y,k,i===3?'#ce9d58':on?gold:null,on)
   if(s.id==='T01'&&!off&&me.status.rewindUntil>t)this.rect(x,y-5,k*(me.status.rewindUntil-t)/3,4,jade)
   if(shut){this.rect(x+3,y+3,k-6,k-6,'#06070ab8');mark(g,'lock',x+k/2,y+k/2-6,17,ivory);this.center(ownLv(s.id)+' 级',x+k/2,y+k-10,12,ivory,0,ui,600)}
   else if(off){
    g.save();g.beginPath();g.rect(x+3,y+3,k-6,k-6);g.clip()
    this.rect(x,y,k,k,'#06070aad')
    if(ratio>0){
     g.beginPath();g.moveTo(x+k/2,y+k/2);g.arc(x+k/2,y+k/2,k,-PI/2,-PI/2+ratio*tau);g.fillStyle='#02030aba';g.fill()
    }
    if(remainTime>0)this.text(remainTime>1?Math.ceil(remainTime):remainTime.toFixed(1),x+k/2,y+k/2,18,ivory,'center',number,600,0,k-5,true)
    g.restore()
   }else if(!extra&&remain>0&&t-remain<.41){
    g.save();g.globalCompositeOperation='lighter';glowAt(g,GOLD,x+k/2,y+k/2,32,1-(t-remain)/.41);g.restore()
   }
   if(i===4||i===5){
    const count=i===4?me.roll:me.potion
    this.text(count,x+k-5,y+10,13.7,ivory,'right',number,600,0,15,true)
    if(i===4&&count<2)this.rect(x+3,y+2,(k-6)*(1-ratio),1.93,jade)
   }
   this.keyTag(x+k/2,y+k+2,keys[i].length>1?32:20,keys[i],on)
  }
  if(f.me.hold){
   const {start,end,text}=f.me.hold
   this.meter(this.W/2,this.H*.697,242,px((t-start)/(end-start)),jade,text)
  }
  if(this.app.settings.hints&&this.app.playTime<18&&!f.boss&&!this.app.episode){
   const str=this.app.settings.control==='mouse'?'左键移动和攻击   ·   Q W E R 施法   ·   空格闪避   ·   F 互动':'WASD 移动   ·   左键攻击   ·   Shift 奔跑   ·   空格闪避   ·   F 互动'+(this.app.online?'   ·   Enter 聊天   ·   O 好友':'')
   g.save();g.globalAlpha=px((18-this.app.playTime)*.5)
   this.text(str,this.W/2+30,b-12,13.54,'#d7c9ad','center',ui,400,.16,400,true)
   g.restore()
  }
 }
 meter(x,y,w,ratio,c,label){
  const g=this.g
  this.rect(x-w/2-1,y-1,w+2,6,'#080709d9')
  this.rect(x-w/2,y,w,4,'#23212a')
  this.rect(x-w/2,y,w*ratio,4,c)
  if(label)this.text(label,x,y-12,14.4,ivory,'center',ui,500,.6,w+66,true)
 }
 minimap(f,x,y,r){
  const g=this.g,p=f.me,k=r/238,zone=zones[f.zone]
  const on=this.action('minimap','展开地图',x-r-8,y-r-8,2*r+16,2*r+16,()=>this.open('map'))
  g.save();g.translate(x,y)
  dot(g,0,0,r+2,'#09090970')
  g.save();g.beginPath();g.arc(0,0,r,0,tau);g.clip()
  const grad=g.createRadialGradient(0,0,10,0,0,r);grad.addColorStop(0,'#17201e2f');grad.addColorStop(1,'#0a0b0c80')
  this.rect(-r,-r,2*r,2*r,grad)
  const [mw,mh]=sizeOf(zone)
  g.drawImage(walkMask(f.zone),-p.x*k,-p.y*k,mw*k,mh*k)
  if(f.path?.length){
   g.setLineDash([2.2,3.6]);line(g,[0,0,...f.path.flatMap(q=>[(q.x-p.x)*k,(q.y-p.y)*k])],'#f9dec5b8',.96);g.setLineDash([])
  }
  for(const d of f.drops||[])lozenge(g,(d.x-p.x)*k,(d.y-p.y)*k,2.8,rarity[d.item.rank],'#130c11')
  for(const b of f.points){
   if(b.spent||b.kind==='mechanism'&&!b.marked)continue
   const x=(b.x-p.x)*k,y=(b.y-p.y)*k
   if(b.kind==='gate')lozenge(g,x,y,3.2,'#dcecee','#427e7b')
   else if(b.id===f.objective?.id||b.marked){star(g,x,y,5.4,b.cold?ICE:GOLD)}
   else dot(g,x,y,1.66,'#d7ba8a')
  }
  for(const q of f.units)if(!q.dead&&q.id!==p.id){
   const vx=(q.x-p.x)*k,vy=(q.y-p.y)*k
   if(q.player)dot(g,vx,vy,2.86,'#81e6db')
   if(q.foe&&!q.dummy){
    const r=q.boss?4.7:q.elite?2.41:1.38
    dot(g,vx,vy,r+.71,'#371711')
    dot(g,vx,vy,r,q.boss?'#ffc084':q.elite?'#ff8752':'#e87057')
   }
  }
  if(f.way){
   const w=f.way,at=(q,c,s)=>{let x=(q.x-p.x)*k,y=(q.y-p.y)*k;const d=Math.hypot(x,y),l=r-7;if(d>l){x*=l/d;y*=l/d}star(g,x,y,s,c)}
   if(w.kind&&w.kind!=='friend')at(w,'#ffd27a',6);if(w.tip)at(w.tip,'#cfe4ff',5)
  }
  if(f.surge)star(g,(f.surge.x-p.x)*k,(f.surge.y-p.y)*k,5.4,'#ff9a5c')
  if(f.guest){let x=(f.guest.x-p.x)*k,y=(f.guest.y-p.y)*k;const d=Math.hypot(x,y),l=r-8;if(d>l){x*=l/d;y*=l/d}star(g,x,y,6.4,'#ffd23f')}
  if(f.star)star(g,(f.star.x-p.x)*k,(f.star.y-p.y)*k,4,ICE)
  g.save();g.rotate(PI-p.a)
  poly(g,[0,-6,4.7,5,0,3,-4.7,5],ivory)
  g.restore();g.restore()
  arc(g,r,shade('#c4a875',on?.97:.52),.93)
  arc(g,r+2.98,'#100f0ede',.95)
  for(let j=0;j<4;j++){g.rotate(PI/2);line(g,[0,r-3,0,r+5],'#dec18c',.94)}
  arc(g,r+2.4,shade('#f7dc9d',.76),1.6,-1.91,-1.24)
  this.text('N',0,-r-11,11,'#f6d9a6','center',latin,600,0,18,true)
  const goal=f.objective
  if(goal?.x!=null){
   const dx=(goal.x-p.x)*k,dy=(goal.y-p.y)*k
   if(Math.hypot(dx,dy)>=r-6){
    g.save();g.rotate(Math.atan2(dy,dx))
    poly(g,[r-7,-4,r+5,0,r-7,4,r-4,0],gold)
    glowAt(g,GOLD,r,0,13,.37);g.restore()
   }
  }
  g.restore()
  // On a phone the place name comes first, the clock below it.
  const pad=this.app.pad
  if(f.elapsed)this.text(timer(f.elapsed)+(f.training?'   演练':f.law?'   '+LAWS.find(l=>l.id===f.law).name:''),x,y+r+(pad?55:20),pad?19:13.2,pale,'center',number,500,.8,165,true)
 }
 bossBar(f,b){
  const w=this.W,g=this.g
  if(b){
   const x=w*.5,ww=431,l=x-ww/2
   glowAt(g,'#030306',x,32,468,.91,161)
   this.text(b.name,x,28,23.4,'#f1dfbf','center',serif,700,4.4,340,true)
   const ratio=b.hp/b.mhp,thick=10
   gild(g,l-7,45,ww+14,thick+7,false,6)
   this.rect(l,49,ww,thick-1,'#281319')
   this.rect(l,49,ww*ratio,thick-1,vert(g,49,thick,'#ee8c65','#aa392d','#7a201d'))
   for(let i=1;i<4;i++)this.rect(l+ww*i/4,49,1.0,9,'#26171c7e')
   for(let s of [-1,1]){
    lozenge(g,x+s*(ww/2+9),54,7.3,antique,'#1a1919')
    lozenge(g,x+s*(ww/2+9),54,3.2,gold,'#a15b3e')
   }
   this.rect(l+8,64,(ww-16),3.3,'#0b0c0ebe')
   this.rect(l+8,64,(ww-16)*(b.tough/b.mtough),3.3,'#acd8da')
   // A phone keeps its menu to the right of the bar.
   const pad=this.app.pad;this.text(Math.ceil(ratio*100)+'%',pad?l-25:l+ww+25,53,pad?17:13,'#efd5b2',pad?'right':'left',number,600,0,55,true)
   if(b.stagger>f.t)this.meter(x,94,227,(b.stagger-f.t)/5,jade,'破韧 · 伤害提高 25%')
   else if(b.cast){
    this.meter(x,94,227,px((f.t-b.cast.start)/(b.cast.end-b.cast.start)),b.cast.blue?ICE:'#eda363',b.cast.text+(b.cast.blue?'  /  可打断':''))
    this.text(f.advice,x,117,14.6,'#ffebc3','center',ui,500,.33,565,true)
   }
  }
 }
 compass(f){
  const w=this.W,g=this.g,zone=zones[f.zone]
  const b=f.units.find(q=>q.id===f.boss)
  if(this.app.settings.map)this.minimap(f,w-108,111,73)
  feudPill(this,f,w-108,212)
  glowAt(g,'#050609',45,41,425,.66,189)
  this.text(zone.name,35,39,22.5,ivory,'left',serif,600,2.8,320,true)
  const goal=f.objective
  if(!b&&goal){
   const on=this.action('objective','指引目标',26,59,301,goal.step?82:59,()=>this.app.track())
   line(g,[34,61,265,61],horiz(g,34,231,'#e7c487b6','#96745100'),.91)
   lozenge(g,41,82,4.3,'#ffdda8','#a26b3d')
   this.text(goal.title,56,83,16.7,on?ivory:gold,'left',serif,600,.7,300,true)
   const rows=this.lines(goal.hint,262,13.56).slice(0,3),down=(rows.length-1)*18;this.goalDown=down
   rows.forEach((row,i)=>this.text(row,56,106+i*18,13.56,'#ebe5d9','left',ui,500,.2,310,true))
   if(goal.step)this.text(goal.step,41,131+down,12.6,'#dfc598','left',ui,500,.2,300,true)
  }
  if(b)this.bossBar(f,b)
  // Every party mate: health live on this map, the map's name elsewhere.
  const peers=f.peers.filter(q=>q.id!==f.id).sort((a,b)=>b.same-a.same)
  const y=b?75:(goal?.step?163:145)+(goal?this.goalDown||0:0)
  for(let [i,m] of peers.entries()){
   const yy=y+39*i,far=!m.same
   const hot=!far&&this.action('ally'+m.id,'锁定 '+m.name+' 为辅助目标',28,yy-14,147,36,()=>this.app.ally(m.id))
   g.save();if(far)g.globalAlpha=.55
   g.beginPath();g.arc(44,yy+1,14.5,0,tau);g.clip();this.image('face'+m.hero,29,yy-14,30,30);g.restore()
   g.save();g.translate(44,yy+1);arc(g,15,hot?gold:faint,1.16);g.restore()
   this.text(m.name+(m.bot&&!f.tale?' · 随行':m.nick?' · '+m.nick:'')+(m.away?' · 离线':''),65,yy-5,12.6,hot?gold:far?dim:ivory,'left',ui,500,0,103,true)
   this.text(m.lv+'',190,yy-5,11.5,far?faint:antique,'right',number,600,0,24,true)
   if(far){this.text(zones[m.zone]?.name||'整备中',65,yy+9,11.5,faint,'left',ui,400,0,125,true);continue}
   this.rect(65,yy+5,95,4.7,'#08090cce')
   this.rect(66,yy+6,93*(m.hp/m.mhp),2.7,m.dead?danger:f.weak?.includes(m.id)?'#df874d':jade)
   if(!m.dead)this.text(Math.ceil(m.hp)+'',190,yy+8,10.5,pale,'right',number,500,0,34,true)
   if(m.dead)this.text('救援',165,yy+8,11,danger,'left',ui,500,0,30,true)
  }
  // Live bonds with the mates on this map.
  for(const [j,bd] of (f.me.stat?.bonds||[]).entries()){
   const yy=y+39*peers.length+4+24*j
   this.action('bond'+bd.id,'羁绊 · '+bd.name,28,yy-11,190,22,()=>{},{title:'羁绊 · '+bd.name,detail:bd.text})
   glowAt(g,bd.c,40,yy,16,.5)
   lozenge(g,40,yy,5.5,bd.c,'#3a2418')
   this.text('羁绊 · '+bd.name,53,yy+4,12.4,bd.c,'left',ui,600,.4,150,true)
  }
 }
 tools(f){
  const g=this.g,w=this.W,h=this.H
  const list=[['sheet','hero','角色','C'],['bag','bag','背包','B'],['skills','skill','招式','K'],['map','map','地图','M'],['party','party','队伍','P'],['quests','scroll','委托','N'],['ranks','trophy','排行榜','L'],['codex','book','手册','J'],['camp','gear','选项','Esc']].filter(r=>r[0]!=='ranks'||this.app.online)
  if(this.app.online)list.splice(6,0,['friends','mail','好友与私信','O'])
  const gap=list.length>9?43:48,y=h-56
  let x=w-43-(list.length-1)*gap
  glowAt(g,'#040507',w-78,h,443,.98,115)
  for(let [i,[id,key,label,tag]] of list.entries()){
   let tx=x+gap*i,on=this.action('panel'+id,label,tx-21,y-21,42,54,()=>{if(id==='friends')return this.app.friends();if(id==='sheet')this.peek=null;this.open(id)},{title:label+' · '+tag})
   if(on)glowAt(g,'#f9bf64',tx,y,29,.31)
   g.save();g.shadowColor='#090908';g.shadowBlur=4;mark(g,key,tx,y,22.5,on?ivory:'#e1c69a',1.45);g.restore()
   if(id==='friends'&&this.app.friendAlerts)dot(g,tx+12,y-10,4.5,'#fb8158')
   this.text(tag,tx,y+23,12.4,on?gold:'#d1c5ac','center',latin,500,0,32,true)
  }
  for(const [j,a] of (f.asks||[]).slice(0,2).entries()){
   const yy=h-(f.prep?160:122)-j*40
   this.button('tradeYes'+a.from,a.name+' 请求交易  ·  接受  '+a.left+'s',w-320,yy,212,32,()=>this.app.send({op:'trade',act:'accept',id:a.from}),true)
   this.button('tradeNo'+a.from,'拒绝',w-102,yy,64,32,()=>this.app.send({op:'trade',act:'decline',id:a.from}))
  }
  for(const [j,d] of (f.duelAsks||[]).slice(0,2).entries()){
   const yy=h-(f.prep?160:122)-(j+Math.min(2,f.asks?.length||0))*40,send=act=>()=>this.app.send({op:'duel',act,id:d.from})
   this.button('duelYes'+d.from,d.name+(d.kind==='arena'?' 邀你进竞技场':' 想和你切磋')+'  ·  应战  '+d.left+'s',w-320,yy,212,32,send('accept'),true)
   this.button('duelNo'+d.from,'拒绝',w-102,yy,64,32,send('decline'))
  }
  if(f.prep){
   const y=h-122,c=f.prep
   const text=zones[c.id].place+'  ·  '+c.ready.length+' 人就绪   '+c.left+'s     P'
   this.button('prep',text,w-320,y,282,32,()=>this.open(zones[c.id]?.trial?trialPanel(c.id):'party'),true)
  }
 }
 hud(){
  const f=this.frame,p=this.profile
  if(!f||!p||this.hidden)return
  castArt(this,f)
  if(this.app.pad)return mobileHUD(this,f)
  if(f.duel){
   versusBar(this,f)
   if(f.duel.trio&&f.duel.phase==='over')return
   this.bar(f,p)
   if(this.app.settings.map)this.minimap(f,this.W-108,111,73)
   return
  }
  if(f.trial?.over)return trialBar(this,f)
  this.compass(f);this.bar(f,p);if(!this.app.episode)this.tools(f);waitingPill(this,f,this.W/2,20);surgePill(this,f,this.W/2,waits(f)?62:20);talePill(this,f,this.W/2,waits(f)?62:20)
  const w=this.W,h=this.H,g=this.g
  if(f.locked){
   this.rect(0,0,w,h,'#13090844')
   this.text('等待同伴重连',w*.5,h*.38,33,ivory,'center',serif,700,4,444,true)
   this.text('副本已暂停，预留席位 60 秒',w*.5,h*.38+44,16,gold,'center',ui,500,1.1,524,true)
  }else if(f.me.dead)fallenPage(this,f)
  if(this.tab)this.roster()
  trialBar(this,f);markBar(this,f);beatCard(this)
 }
}

