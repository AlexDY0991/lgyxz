import {Base,ivory,antique,gold,dust,dim,faint,pale,danger,jade,serif,latin,ui,number,vert,horiz,emblem,sides,trim,cutPath,mark,score,inBox} from './base.js'
import {path,poly,arc,star,shade,glowAt,cloudLayer,tau,PI,sin,cos,px,wrap,line,lozenge,dot} from '../ink.js'
import {span,english,own,either,tr} from '../tongue.js'
import {billing,debut,waits,JOINS,heroes,skills,learned,clamp,lerp} from '../core.js'
import {armorOf} from '../gear.js'
import {level} from '../loot.js'
import {bondsOf} from '../bonds.js'
import {zones} from '../world.js'
const thumb=()=>!!globalThis.LONGGE_MOBILE||matchMedia('(pointer: coarse)').matches&&Math.min(innerWidth,innerHeight)<620
/** The keys of the four skills. */
export const spellKeys=input=>input==='mouse'?['Q','W','E','R']:['Q','E','R','T']
/** What to call them on screen: a phone has no keys, so its skills go by number. */
/** Advice names skills by Q W E R, their places in the row. Say it the way this
 * player sees them: the keys in use, or "skill 2" on a phone. */
export const keyed=(line,input)=>{
 const keys=spellKeys(input),phone=thumb()
 return own(tr(line).replace(/(^|[^A-Za-z])([QWER])(?![A-Za-z])/g,(all,lead,c,at)=>{
  const i='QWER'.indexOf(c),word=!phone?keys[i]:i===3?either('大招','your ultimate'):either((i+1)+' 技能','skill '+(i+1))
  return lead+(phone&&english()&&(!lead||at&&tr(line)[at-1]==='.')?word[0].toUpperCase()+word.slice(1):word)
 }))
}
export const spellButtons=input=>thumb()?['1','2','3','4']:spellKeys(input)
export function skillHelp(s,kind=''){
 return {title:s.name,icon:s.icon,line:kind+(s.slot==='被动'?'专属被动':s.cd+' 秒冷却'),detail:s.detail}
}
export class Atlas extends Base {
 paintedTitle(label,cx,cy,size,align='center'){
  const g=this.g
  g.save()
  g.font='800 '+size+'px '+serif;g.textAlign=align;g.textBaseline='middle'
  g.letterSpacing=(size*.047)+'px'
  g.shadowColor='#0a0806';g.shadowBlur=size*.22;g.shadowOffsetY=5
  g.fillStyle='#201811';g.fillText(label,cx,cy+2)
  g.shadowBlur=0;g.shadowOffsetY=0
  g.lineWidth=size*.012;g.strokeStyle='#392a1b';g.strokeText(label,cx,cy+1)
  g.fillStyle=vert(g,cy-.46*size,.97*size,'#fcf2d3','#d8bd85','#ffefc5','#d3ad6d','#957546')
  g.fillText(label,cx,cy)
  g.lineWidth=.6;g.strokeStyle=vert(g,cy-.44*size,size,'#fff4c7','#e8d9b8','#604424')
  g.strokeText(label,cx,cy-.55)
  g.restore()
 }
 air(home=true){
  const g=this.g,w=this.W,h=this.H,t=this.app.settings.motion?this.time:0
  g.save()
  g.globalCompositeOperation='lighter'
  if(home)for(let i=0;i<4;i++){
   const x=wrap(w*.38+i*440-t*(8+1.8*i),w+540)-490
   g.globalAlpha=.12+.04*sin(i+t*.61)
   g.drawImage(cloudLayer(0),x,h*.652+43*sin(t*.19+i*7),731,220)
  }
  g.globalAlpha=1
  for(let i=0;i<this.dust.length;i++){
   const d=this.dust[i],v=.35+.65*d.z
   let x=wrap(d.x*w+sin(t*.28+d.q)*21+t*(12+d.z*11),w)
   let y=wrap(d.y*h-t*(7+d.z*21),h)
   const life=.54+.4*sin(d.q+t*(.42+.26*d.z))
   if(y<h*.23||home&&x>w*.76&&y<h*.63)continue
   dot(g,x,y,v*v*1.59,shade(i%4===0?'#ff7a37':'#f7c680',life*.75))
   if(d.z>.6)glowAt(g,'#f89849',x,y,v*6,life*.39)
  }
  g.restore()
 }
 background(){
  const w=this.W,h=this.H,g=this.g
  this.rect(0,0,w,h,'#070b10')
  let rh=Math.min(h,w*.75),rw=Math.min(w,h*2.17),x=(w-rw)/2,y=(h-rh)/2
  this.image('land15',x,y,rw,rh,'cover',.49,.12)
  this.rect(0,0,w,h,horiz(g,0,w,[0,'#05090fc5'],[.28,'#08101a8e'],[.53,'#090e1405'],[.92,'#090c100b'],[1,'#080a0b60']))
  this.rect(0,0,w,h,vert(g,0,h,[0,'#0001043b'],[.28,'#02030600'],[.71,'#0203060b'],[1,'#040507bd']))
  if(w>rw){
   this.rect(x-1,0,136,h,horiz(g,x,136,'#070b10','#070b1000'))
   this.rect(x+rw-135,0,136,h,horiz(g,x+rw-134,134,'#070b1000','#070b10'))
  }
  this.air(true)
  const a=.63+.24*sin(this.time*.88)
  g.save();g.globalCompositeOperation='lighter'
  // The painting breathes: two lanterns, the moths, and the rim of the bell.
  const scale=Math.max(rh/9,rw/16),at=(u,v)=>[x+scale*16*u-(scale*16-rw)*.49,y+scale*9*v-(scale*9-rh)*.12],t=this.time
  for(const [u,v,k] of [[.5035,.895,0],[.8785,.775,2.1]])glowAt(g,'#ffb35a',...at(u,v),1.5*scale,.17+.05*sin(t*5.3+k)+.03*sin(t*11.7+k))
  glowAt(g,'#6f9bff',...at(.61,.335),3.6*scale,.05+.045*sin(t*.7),1.1*scale)
  for(const [u,v,k] of [[.437,.683,0],[.474,.637,1.7]])glowAt(g,'#b9ffd9',...at(u,v),.42*scale,.16+.12*sin(t*2.6+k))
  g.restore()
 }
 homeMenu(id,label,x,y,cb,primary=false,sub=''){
  const g=this.g,on=this.action(id,label,x-152,y-(this.app.mobile?32:23),304,this.app.mobile?64:47,cb)
  const c=on?ivory:primary?gold:'#c7b99f'
  if(on||primary){
   const w=primary?298:218
   this.rect(x-w*.5,y-23,w,46,horiz(g,x-w*.5,w,'#38241900',on?'#9c6a2e45':'#b0813d13','#38241900'))
   const a=on?'#efd396':'#ab8b5f'
   score(g,x-w*.5,y-22,w,a);score(g,x-w*.5,y+22,w,a)
   for(let s of [-1,1]){
    g.save();g.translate(x+s*(span(label)*(primary?14.6:12)+22+(on?6:0)),y);g.scale(s,1)
    lozenge(g,0,0,4.6,c,shade(c,.62))
    line(g,[8,-3,13,0,8,3],a,.8);line(g,[11,0,42,0],horiz(g,11,31,a,shade(a,0)),.89)
    g.restore()
   }
  }
  this.text(label,x,y,this.app.mobile?(primary?32:25):primary?25.5:on?21:20,c,'center',serif,primary?700:600,primary?5.1:4.2,254,true)
  if(sub)this.text(sub,x,y+30,13,dim,'center',ui,400,.5,300,true)
 }
 home(){
  this.background()
  const w=this.W,h=this.H,x=Math.max(312,(w-Math.min(w,h*2.17))/2+.205*Math.min(w,h*2.17)),y=h*.333
  const g=this.g,settings=this.app.settings
  emblem(g,x,y-104,.881,.91)
  this.paintedTitle(either('龙哥传说','Legends of Longge'),x,y,clamp(w*.064,80,99)*either(1,.49))
  const v=y+76
  for(let d of [-1,1]){
   g.save();g.translate(x,v);g.scale(d,1)
   line(g,[131,0,246,0],horiz(g,128,119,'#ebc284','#cc9d68a2','#dcba7300'),1)
   lozenge(g,129,0,3.6,'#ebd397','#7e552f')
   poly(g,[142,0,169,-2.1,205,0,169,.91],'#d8b67ab3')
   g.restore()
  }
  this.text(either('LEGENDS OF LONGGE','THE THIRTEENTH CHIME'),x+2,v,either(16.5,15),'#e0c697','center',latin,600,either(3.4,1.8),230,true)
  if(this.app.mobile&&this.app.modal)return
  let p=y+Math.min(193,h*.227)
  const app=this.app
  if(globalThis.LONGGE_OFFLINE){
   this.homeMenu('venture','单机游玩',x,p,()=>app.openRoster(),true)
   this.homeMenu('retry','重新连接',x,p+66,()=>location.replace('/?longge-retry'))
   this.text('离线角色仅保存在本机',x,p+126,21,antique,'center',ui,400,.6,420,true)
  }else if(app.net&&!app.who){
   // Served by a world host: an account comes first, then everything is online.
   this.homeMenu('venture',app.mobile?app.vault.get('credential')?'登录游戏':'开始游戏':'登录 / 注册',x,p,()=>app.account(),true)
   this.homeMenu('journal','旅人手册',x,p+65,()=>this.open('codex'))
   if(!app.mobile)this.text('角色进度随账号同步',x,p+109,13.6,'#bcb09a','center',ui,400,.6,385,true)
  }else{
   this.homeMenu('venture','进入游戏',x,p,()=>app.openRoster(),true)
   if(app.net)this.homeMenu('account','账号管理',x,p+65,()=>app.account())
   this.homeMenu('journal','旅人手册',x,p+(app.net?115:65),()=>this.open('codex'))
   const n=app.net?'':app.vault.roster().length+' / 5 个本地角色'
   this.text(app.net?'账号   '+app.who+'     ·     账号仓库共享':n,x,p+(app.net?159:109),13.6,'#bcb09a','center',ui,400,.6,420,true)
  }
  this.iconButton('settings','gear','游戏设置',(this.safeL||0)+49,h-56,()=>this.open('settings'),this.app.mobile?70:40)
  this.iconButton('sound',settings.sound?'audio':'mute',settings.sound?'静音':'开启声音',(this.safeL||0)+(this.app.mobile?133:101),h-56,()=>this.app.sound(),this.app.mobile?70:40)
  if(!app.mobile)this.iconButton('full','full','切换全屏',154,h-45,()=>this.app.fullscreen(),38)
  if(app.net){
   const m=app.mobile,X=m?(this.safeL||0)+217:208,Y=m?h-56:h-45
   this.iconButton('prologue','film','重看序章',X,Y,()=>app.prologue(),m?70:38)
   this.iconButton('news','bell','公告',X+(m?84:46),Y,()=>app.showNews(),m?70:38)
  }
  if(!app.net)this.iconButton('manage','save','本地存档 · 导入与导出',208,h-45,()=>this.app.manage(),38)
  const m=app.mobile
  this.button('story','第一章',(this.safeL||0)+(m?357:289),h-(m?89:65),m?151:104,m?66:40,()=>app.story())
  this.button('firstChime','初战演练',(this.safeL||0)+(m?524:407),h-(m?89:65),m?181:121,m?66:40,()=>app.firstChime())
  // Whoever needs the other language can read its name on the button.
  const lw=app.mobile?136:92,lh=app.mobile?58:36
  this.button('tongue',english()?own('中文'):'English',w-(this.safeR||0)-lw-(app.mobile?30:34),app.mobile?26:28,lw,lh,()=>app.language(english()?'zh':'en'))
  this.text('卷一   ·   不眠之城',w-47-(this.safeR||0),h-44,14,'#c8bea8','right',serif,500,3,320,true)
 }
 choose(){
  this.screen='choose';this.panel='';this.select=this.select||1
  this.selectedSkill=1;this.swapTime=this.time;this.focusId=''
 }
 rosterScreen(list,made){
  this.present('roster');this.rosterList=list||[]
  const i=made!==undefined?this.rosterList.findIndex(r=>r.slot===made):-1
  this.pickRow=i>=0?i:Math.min(this.pickRow||0,Math.max(0,this.rosterList.length-1))
 }
 /** Up to five characters per account, each with its own level and gear. */
 rosterView(){
  const w=this.W,h=this.H,g=this.g,list=this.rosterList||[],row=list[this.pickRow]
  const left=Math.max(74,(w-1316)*.5+72)
  this.image('land15',0,0,w,h)
  this.rect(0,0,w,h,'#070b11d9')
  if(row){
   const artW=Math.min(w*.6,h),start=w-artW
   this.image('hero'+row.hero,start,0,artW,h,'cover',.49,.184)
   this.rect(start-1,0,artW+1,h,horiz(g,start,artW,[0,'#0a0e15'],[.12,'#0c1015b0'],[.32,'#0e101400'],[1,'#07080e40']))
   this.rect(0,0,start,h,'#0a0e15')
  }
  this.rect(0,0,w,h,vert(g,0,h,[0,'#070a1161'],[.2,'#05070800'],[.8,'#090b1080'],[1,'#07080afc']))
  this.air(false)
  this.iconButton('back','back','返回标题',left,51,()=>this.back(),40)
  this.text('选择角色',left+37,52,20,antique,'left',serif,600,2.8)
  this.text((this.app.net?'账号 '+this.app.who+'   ·   ':'本机   ·   ')+list.length+' / 5 个角色   ·   仓库互通',left+either(163,300),53,14,dim)
  const top=clamp(h*.17,112,170),cw=Math.min(440,w*.4),ch=Math.min(92,(h-top-190)/5-10)
  for(let i=0;i<5;i++){
   const r=list[i],y=top+i*(ch+12)
   if(!r){
    if(i===list.length){
     const on=this.action('create','创建角色',left,y,cw,ch,()=>this.choose())
     trim(g,left+.5,y+.5,cw-1,ch-1,on?gold:'#5e523f','#0c0e12a0',5,1)
     this.text('＋  创建新角色',left+cw/2,y+ch/2,19,on?ivory:antique,'center',serif,600,3)
    }else{
     trim(g,left+.5,y+.5,cw-1,ch-1,'#3a3328','#0a0c0f60',5,.8)
     this.text('空位',left+cw/2,y+ch/2,15,faint,'center',ui,400,3)
    }
    continue
   }
   const hero=heroes[r.hero-1],sel=i===this.pickRow
   const on=this.action('row'+i,r.name,left,y,cw,ch,()=>{if(this.pickRow===i)this.app.play(r);else{this.pickRow=i;this.media.load('hero'+r.hero)}})
   if(sel){g.save();g.globalCompositeOperation='lighter';glowAt(g,hero.color,left+40,y+ch/2,120,.22);g.restore()}
   trim(g,left+.5,y+.5,cw-1,ch-1,sel?gold:on?ivory:'#6d5e47',sel?'#1b1914e8':'#0e1015c8',5,sel?1.6:.9)
   const fs=ch-16
   g.save();cutPath(g,left+8,y+8,fs,fs,4);g.clip()
   this.image('face'+r.hero,left+8,y+8,fs,fs)
   g.restore()
   this.text(r.name,left+fs+26,y+ch*.36,22,sel?gold:ivory,'left',serif,700,1.5,cw-fs-120)
   this.text(either(hero.name+'  ·  '+hero.job+'  ·  '+hero.role,hero.name+'  ·  '+hero.role),left+fs+26,y+ch*.7,14,hero.color,'left',ui,500,.5,cw-fs-either(120,165))
   this.text(r.lv+' 级',left+cw-18,y+ch*.36,20,sel?gold:pale,'right',number,600)
   this.text(zones[r.zone]?.name||'',left+cw-18,y+ch*.7,13,dim,'right',ui,400,0,140)
  }
  const by=h-104
  if(row){
   const hero=heroes[row.hero-1]
   this.paintedTitle(row.name,w-Math.min(w*.33,520),h*.66,56)
   this.text(hero.name+'   ·   '+hero.role+'   ·   '+row.lv+' 级',w-Math.min(w*.33,520),h*.66+52,16,antique,'center',ui,500,1.5)
   this.button('enter','进入世界',w-left-301,by,301,58,()=>this.app.play(row),true)
   this.button('drop','删除角色',left,by+8,150,42,()=>this.app.removeHero(row))
  }else this.text('暂无角色',left,by+30,16,pale)
  if(this.app.net)this.iconButton('news','bell','公告',w-left-24,51,()=>this.app.showNews(),this.app.mobile?70:40)
  if(list.length<5&&row)this.button('create2','创建角色',left+164,by+8,150,42,()=>this.choose())
 }
 selectScreen(){
  const w=this.W,h=this.H,g=this.g
  const hero=heroes[this.select-1],accent=hero.color
  const left=Math.max(74,(w-1316)*.5+72),bottom=h-109
  this.rect(0,0,w,h,'#111418')
  const artW=Math.min(w*.62,h*.98)
  this.image('land15',0,0,w,h)
  this.rect(0,0,w,h,'#070b11d9')
  const start=w-artW
  this.image('hero'+this.select,start,0,artW,h,'cover',.49,.184)
  this.rect(start-1,0,artW+1,h,horiz(g,start,artW,[0,'#0a0e15'],[.1,'#0c1015b0'],[.3,'#0e101400'],[.911,'#090b1009'],[1,'#07080e60']))
  this.rect(0,0,start,h,'#0a0e15')
  this.rect(0,0,w,h,vert(g,0,h,[0,'#070a1161'],[.19,'#05070800'],[.59,'#080b1100'],[.84,'#090b10cb'],[1,'#07080afc']))
  glowAt(g,accent,left+112,213,394,.093)
  this.air(false)
  this.iconButton('back','back','返回',left,51,()=>this.back(),40)
  this.text('创建角色',left+37,52,20,antique,'left',serif,600,2.8)
  const wait=waits(this.select),big=this.app.mobile?1.28:1,wide=either(480,Math.max(480,w*.36))*(big>1?1.25:1),head=big>1?1.14:1
  this.text('选择职业   ·   创建后职业不能更换',left+either(163,300),53,14*big,dim)
  const labelY=clamp(h*.192,145,211)
  this.text(hero.job+'  ·  '+hero.role+'  ·  '+armorOf(this.select)+'     /     '+hero.tag.replace(' / ','与'),left,labelY,16.3*big,accent,'left',ui,500,1.44)
  this.paintedTitle(hero.name,left-3,labelY+66,65,'left')
  line(g,[left,labelY+119,left+403,labelY+119],horiz(g,left,403,shade(antique,.78),shade(antique,0)),1)
  this.text('「'+hero.quote+'」',left-7,labelY+155,21*head,ivory,'left',serif,600,1.11,450*big,true)
  this.text(own(tr('独行')+'  ·  '+keyed(hero.solo,this.app.settings.control)),left,labelY+200,15.5*big,pale,'left',ui,400,0,wide)
  this.text(own(tr('组队')+'  ·  '+keyed(hero.team,this.app.settings.control)),left,labelY+231,15.5*big,pale,'left',ui,400,0,wide)
  let y=Math.max(labelY+263,(labelY+bottom)*.5-6)
  let list=[hero.passiveSkill,...hero.skills]
  const spells=spellButtons(this.app.settings.control)
  for(let [j,s] of list.entries()){
   const x=left+j*76
   const on=this.action('skill'+j,s.name,x,y,64,79,()=>this.selectedSkill=j)
   if(on)this.selectedSkill=j
   this.artIcon(s.icon,x,y,57,this.selectedSkill===j?gold:faint,this.selectedSkill===j)
   this.center(j?spells[j-1]:'被动',x+29,y+72,(j?14:13)*head,j&&j!==4?dim:gold,0,j?latin:ui,500)
  }
  const sp=list[this.selectedSkill||0]
  this.text(sp.name,left,y+110,21*head,gold,'left',serif,600,.4,240)
  this.text(this.selectedSkill?sp.cd+' 秒冷却':'专属被动',left+either(span(sp.name)*22*head+18,250),y+110,14*big,dim)
  this.para(sp.detail,left,y+142,big>1?either(640,510):485,16*big,ivory,25,ui,3)
  // Faces shrink to fit between the left margin and the 选定 button. Past
  // thirteen they would be too small to tap: twelve to a page, then 更多.
  const bonds=bondsOf(this.select)
  const all=billing.length,paged=all>13,page=paged?Math.floor(billing.indexOf(this.select)/12):0,shown=paged?billing.slice(page*12,page*12+12):billing
  const bx=w-left-301,n=paged?13:all,stepX=Math.min(100,(bx-28-left)/n),fw=Math.min(82,stepX-8),fh=fw*79/82
  this.text('同行旅人'+(paged?'  '+(page+1)+' / '+Math.ceil(all/12):''),left,bottom-54,13*big,antique,'left',serif,500,1.12)
  line(g,[left+(paged?150:98)*big*either(1,1.3),bottom-54,left+stepX*n-18,bottom-54],horiz(g,left+98,Math.max(1,stepX*n-116),shade(antique,.6),shade(antique,0)),.8)
  const choose=id=>{if(waits(id))return this.notice(heroes[id-1].name+'将在 '+JOINS[id]+' 级版本加入');this.select=id;this.selectedSkill=1;this.swapTime=this.time}
  if(paged){
   const x=left+stepX*12,next=debut[(page+1)*12]||debut[0]
   const on=this.action('morePick','更多角色',x,bottom-30,fw+2,fh+32,()=>choose(next))
   this.rect(x,bottom-29,fw,fh,'#141a24d8');trim(g,x+.5,bottom-28.5,fw-1,fh-1,on?ivory:'#72634b',null,4,.91)
   this.center('›',x+fw/2,bottom-29+fh/2,30,on?ivory:gold,0,serif)
   this.center('更多',x+fw/2,bottom-29+fh+20,fw<70?14.5:16,on?ivory:'#b6aea4',1)
  }
  for(const [i,id] of shown.entries()){
   const a=heroes[id-1],x=left+stepX*i
   const on=this.action('pick'+id,a.name,x,bottom-30,fw+2,fh+32,()=>choose(id))
   const active=this.select===id,late=waits(id)
   if(active){g.save();g.globalCompositeOperation='lighter';glowAt(g,a.color,x+fw/2,bottom+14,76,.36);g.restore()}
   g.save();cutPath(g,x,bottom-29,fw,fh,5);g.clip()
   this.image('face'+id,x,bottom-29,fw,fh)
   if(late)this.rect(x,bottom-29,fw,fh,'#0a0d16ea')
   else if(!active&&!on)this.rect(x,bottom-29,fw,fh,'#080a1363')
   if(late)this.center(JOINS[id]+' 级',x+fw/2,bottom-29+fh/2,fw<70?17:20,'#a89c84',.5,number,600)
   g.restore()
   trim(g,x+.5,bottom-28.5,fw-1,fh-1,active?gold:on?ivory:'#72634b',null,4,active?1.6:.91)
   if(active)lozenge(g,x+fw/2,bottom-29,6.1,ivory,'#ba8850')
   const tie=!late&&bonds.find(b=>b.heroes.includes(id)&&id!==this.select)
   if(tie){glowAt(g,tie.c,x+fw-7,bottom-22,12,.6);lozenge(g,x+fw-7,bottom-22,4.6,tie.c,'#3a2418')}
   this.center(a.name,x+fw/2,bottom-29+fh+21,(fw<70?14.5:16)*head,late?'#7d766b':active?gold:on?ivory:'#b6aea4',fw<70?1:2,serif,600,stepX-4)
  }
  if(wait)this.button('enter',JOINS[this.select]+' 级版本加入',bx,bottom-9,301,58,()=>choose(this.select))
  else this.button('enter','选定 '+hero.name,bx,bottom-9,301,58,()=>this.app.nameHero(this.select),true)
  if(bonds.length)this.text('羁绊  ·  '+bonds.map(b=>b.name+'（'+b.heroes.filter(h=>h!==this.select).map(h=>heroes[h-1].name).join('、')+'）').join('   '),bx+150,bottom-34,14*head,'#ffd0b0','center',ui,500,.5,360,true)
  this.text('下一步为角色取名',bx+150,bottom+74,13.4*head,pale,'center',ui,400,.5,330)
 }
 loading(){
  const w=this.W,h=this.H,g=this.g
  const z=this.app.wantedZone
  this.rect(0,0,w,h,'#080b10')
  // Reuse decoded art. A transient loading screen shouldn't compete with
  // the game for a second map download or a full-size splash image.
  const art=(z?.base??z?.id)===1?'waycamp':(z?.big?'map':'land')+String(z?.art||z?.id||15).padStart(2,'0')
  this.image(this.media.items[art]?.naturalWidth?art:'land15',0,0,w,h)
  this.rect(0,0,w,h,vert(g,0,h,'#05080d96','#08090d65','#07090ef9'))
  const x=w*.5,y=h*.71
  this.center(z?.place||'Legends of Longge',x,y-54,16,gold,5)
  this.center(z?.name||'龙哥传说',x,y,42,ivory,7)
  this.center(this.loadNote||z?.subtitle||'钟声从海底传来。',x,y+57,this.loadNote?22:18,this.loadNote?ivory:antique,1.5)
  const pct=clamp(this.loadPercent||0,0,100),length=Math.min(570,w*.53)
  const left=x-length/2,top=Math.min(y+114,h-68),end=left+length*pct/100
  g.save()
  this.rect(left-4,top-5,length+8,16,'#080b10')
  g.strokeStyle='#997348';g.lineWidth=1;g.strokeRect(left-4,top-5,length+8,16)
  this.rect(left,top,length,6,'#30291f')
  this.rect(left,top,end-left,6,horiz(g,left,Math.max(end-left,1),'#a86628','#e9b45e','#ffe7a6'))
  glowAt(g,'#ffbf53',end,top+3,22,.44)
  for(const xx of [left-5,left+length+5])lozenge(g,xx,top+3,8,'#493522','#edc780')
  lozenge(g,end,top+3,5,'#fff4cd','#ffdf92')
  this.center(pct+'%',x,top+37,22,ivory,1,number)
  g.restore()
 }
}
