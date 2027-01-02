import {lens} from './gear-view.js'
import {either,tr} from '../tongue.js'
import {heroes,skills,learned,masteryOpen,code,dungeons,clearKey,regroup,crewText,clamp} from '../core.js'
import {runsText,BLESS_SELL,BLESS_BUY,BLESS_DAY,blessLeft,remedyTier,level,required,studied,studyHint,gearName,rarity,worn,price,ranks,slotNames,remedy,MAX_POTIONS,POTION_CD,RENAME_GOLD,mainQuest,questLines,full} from '../loot.js'
import {itemTier,armored,armorOf,kindOf,materials} from '../gear.js'
import {routes,levels,zones,openDungeons} from '../world.js'
import {tabs,title,upgrades,openArmory,pouch} from './armory.js'
import {wayText} from '../styles.js'
import {annalsTab,fresh} from './annals.js'
import {gemsOn,gemsWait,rulesFor} from './jewelcase.js'
import {beyondOn,talentsWait} from './nightdoor.js'
import {picker} from './echo.js'
import {TRIAL_LV,weekOf} from '../trial-calendar.js'
import {poly,line,glowAt,shade,dot,lozenge} from '../ink.js'
import {serif,ui,number,gold,ivory,antique,jade,danger,dim,pale,vert,horiz,coin,score,mark,trim,cutPath,emblem,timer} from './base.js'
/** Phone pages: the main menu, the handbook, the vendors and the spoils of a
 * dungeon. Everything is at least 21 units tall text on 58 unit targets, which
 * is what stays readable on a six inch screen. */

const ink='#0a0d1299'
/** Amounts with their marks, laid out from the right edge. */
export function purse(v,list,right,y){
 let x=right
 for(const [icon,value,c] of list.slice().reverse()){
  const s=coin(value),w=s.length*13+12
  v.text(s,x,y,23,c,'right',number,600);x-=w+14
  if(icon==='coin'||icon==='star')mark(v.g,icon,x+4,y,25,c,1.6)
  else v.artIcon(icon,x-10,y-14,28)
  x-=34
 }
}
const coins=p=>[['coin',p.gold,gold]]
/** A column of page names. */
export function rail(v,id,labels,at,x,y,w,h,cb,gap=8){
 labels.forEach((name,i)=>{
  const Y=y+i*(h+gap),on=i===at
  v.action(id+i,name,x,Y,w,h,()=>cb(i))
  v.rect(x,Y,w,h,horiz(v.g,x,w,on?'#b9874666':'#ffffff0a',on?'#b9874610':'#ffffff03'))
  if(on)v.rect(x,Y,4,h,gold)
  v.text(name,x+22,Y+h/2+1,on?26:24,on?gold:pale,'left',serif,600,1,w-32)
 })
}

/** What waits for attention, looked up a couple of times a second. */
export function reminders(v){
 const f=v.frame,p=v.profile
 if(!v.remind||v.time-v.remind.at>.6||v.time<v.remind.at)v.remind={at:v.time,bag:p&&!p.trial?upgrades(p).length:0,talent:p&&!p.trial?talentsWait(v,p):0,gems:p&&!p.trial&&gemsOn(v)?gemsWait(p):0,help:fresh(p)}
 return {gems:v.remind.gems,help:v.remind.help,camp:v.remind.help,bag:v.remind.bag,skills:v.remind.talent,talents:v.remind.talent,friends:v.app.friendAlerts||0,party:f?(f.invites?.length||0)+(f.applies?.length||0)+(f.prep?1:0):0}
}
export function badge(v,x,y,n){
 if(!n)return
 dot(v.g,x,y,13,'#1a0d09');dot(v.g,x,y,11,'#d9573a')
 v.text(n>9?'9+':n,x,y+1,17,'#fff','center',number,700)
}

export function campMenu(v){
 const a=v.app,g=v.g,net=a.online,p=v.profile,h=heroes[p.hero-1],lv=level(p),now=reminders(v)
 const {x,y}=v.shell('菜单','',1240,724),l=x+34,W=330,r=l+W+28,H=594
 // Who is playing.
 v.media.load('hero'+p.hero)
 trim(g,l,y+98,W,H,'#766041','#0d1117',7)
 v.image('hero'+p.hero,l+3,y+101,W-6,H-6,'cover',.5,.15)
 v.rect(l+3,y+350,W-6,H-255,vert(g,y+350,H-255,'#0a0c1200','#080c13e8','#080c13fc'))
 v.text(v.frame.me.name,l+22,y+474,31,ivory,'left',serif,600,1,W-120,true)
 v.text('Lv.'+lv,l+W-22,y+475,25,gold,'right',number,700)
 v.text(h.name+'  ·  '+wayText(p,h),l+22,y+513,22,antique,'left',ui,500,0,W-44)
 const from=required(lv),to=required(lv+1),part=to>from&&!full(p)?clamp((p.xp-from)/(to-from),0,1):1
 v.rect(l+22,y+541,W-44,9,'#1b1712');v.rect(l+22,y+541,(W-44)*part,9,horiz(g,l+22,W-44,'#a57a3e','#ffdf9c'))
 v.text('经验',l+22,y+571,20,dim);v.text(Math.floor(part*100)+'%',l+W-22,y+571,20,antique,'right',number,600)
 score(g,l+14,y+594,W-28)
 ;[['coin','金币',p.gold,gold],[materials.bless.icon,'祝福之石',p.bless,ivory]].forEach(([icon,name,n,c],i)=>{
  const X=l+22+i*150
  if(i)v.artIcon(icon,X-3,y+610,34);else mark(g,icon,X+13,y+627,27,c,1.6)
  v.text(name,X+36,y+616,18,dim);v.text(coin(n),X+36,y+643,23,c,'left',number,600,0,105)
 })
 v.text(zones[v.frame.zone].name+(net?'':'  ·  已暂停'),l+22,y+676,20,pale,'left',ui,500,0,W-44)
 // Where to go.
 const open=id=>()=>v.open(id)
 const tiles=[['sheet','hero','角色',()=>{v.peek=null;v.open('sheet')}],['bag','bag','背包',open('bag'),now.bag],['skills','skill','招式',open('skills'),now.skills],['smith','anvil','锻造',()=>{v.open('bag');openArmory(v,3)}],...(gemsOn(v)?[['jewels','gem','宝石',open('gems'),now.gems]]:[]),
  ['map','map','旅图',open('map')],['quests','scroll','委托',open('quests'),now.quests],['group','party','队伍副本',open('party'),now.party],['arena','duel','竞技场',open('arena')],['rift','bell','时间裂隙',open('rift')],...beyondOn(v)&&(level(p)>=TRIAL_LV||a.scout)?[['night','bell','守夜',open('night')]]:[],
  ...(net?[['auction','scale','拍卖行',open('auction')],['ranks','trophy','排行榜',open('ranks')],['friends','mail','好友',()=>{v.close();a.friends()},now.friends],['card','coin','月卡',open('card')]]:[]),
  ['help','book','手册',()=>{v.open('codex');if(now.help)v.page=7},now.help],['pref','gear','设置',open('settings')],
  net?['export','key','恢复密钥',()=>a.accountKey()]:['export','save','导出存档',()=>a.exportSave()]]
 const cols=tiles.length>18?7:tiles.length>15?6:5,tw=(4*198+33-11*(cols-1))/cols,half=407,th=152
 tiles.forEach(([id,icon,label,cb,n],i)=>{
  const X=r+(i%cols)*(tw+11),Y=y+98+(i/cols|0)*(th+11),star=id==='arena'||id==='group'||id==='quests'||id==='night'||id==='rift'||id==='card'
  const on=v.action(id,label,X,Y,tw,th,cb)
  trim(g,X,Y,tw,th,on?gold:star?'#a27a49':'#4d4233',vert(g,Y,th,star?'#4a3322':'#22211f','#121317'),6,star?1.6:1.2)
  glowAt(g,star?'#d28a45':'#8f6b42',X+tw/2,Y+62,66,.2,52)
  mark(g,icon,X+tw/2,Y+60,60,star||on?'#ffe1a1':'#d9b680',1.35)
  v.center(label,X+tw/2,Y+121,25,ivory,1,serif,600,tw-16)
  badge(v,X+tw-20,Y+20,n)
 })
 const Y=y+608,bw=(half-12)/2
 v.button('switch','切换角色',r,Y,bw,84,()=>a.toRoster())
 v.button('home','返回标题',r+bw+12,Y,bw,84,()=>a.homeAsk())
 v.button('unpause','继续旅程',r+half+11,Y,half,84,()=>v.close(),true)
}

export function handbook(v){
 const g=v.g,p=v.profile,f=v.frame,t=v.page,names=['序章','操作','主线','首领','研修','规则','旅程','八钟志']
 const {x,y}=v.shell('旅人手册','',1280,748),a=x+262,w=984,go=i=>{v.page=i;v.entry=0}
 rail(v,'codex',names,t,x+28,y+98,200,67,go,11)
 v.divider(x+244,y+98,616)
 const chips=(id,list,cols,Y,H=62)=>{
  const each=(w+10)/cols
  list.forEach((n,i)=>v.button(id+i,n,a+i%cols*each,Y+(i/cols|0)*(H+10),each-10,H,()=>v.entry=i,false,i===v.entry))
 }
 if(t===7)annalsTab(v,a,y+104,w,604)
 else if(t===0){
  v.image('waycamp',a,y+104,400,604,'cover',.5,.5);trim(g,a,y+104,400,604,'#766041',null,6,1.3)
  const b=a+440,W=w-440
  v.text('钟敲了十三下',b,y+146,34,gold,'left',serif,600,3)
  let Y=y+216
  for(const s of ['第十二下，海水向天上流。第十三下，整座云冠港离开了地面。每个人都听见钟楼里有人在喊自己的名字。','龙骁踩上城墙，向全城保证，天亮前一定把港口拉回来。陆弦看了看天，把没说完的半句话咽了回去。'])Y+=v.para(s,b,Y,W,25,ivory,40,serif,5)+30
  v.text('“可这已经是第三个黄昏了。”',b-10,Y+6,26,antique,'left',serif,600,1)
  v.button('readKeys','查看操作',b,y+632,(W-14)/2,76,()=>go(1));v.button('readRoad','前往主线',b+(W+14)/2,y+632,(W-14)/2,76,()=>go(2),true)
 }else if(t===1){
  const half=(w-44)/2,k=v.app.settings.control==='mouse'
  if(!v.app.pad)[['移动',[[k?'左键':'W A S D',k?'移动，点敌人追击':'移动'],['Shift','奔跑'],['空格','闪避'],[k?'S  /  A':'X',k?'停步 / 锁定最近敌人':'停止追击'],['F','互动、拾取、救人'],['G','前往当前目标'],['Alt + 左键','给队友标记地点'],['滚轮','拉近拉远']]],
   ['战斗与界面',[[k?'Q W E R':'Q E R T','技能'],['Ctrl + 技能','朝鼠标方向施放'],['Tab  /  Y','切换目标'],['Shift + Tab','上一个敌人'],['1  /  2','血药 / 副本道具'],['C  /  B  /  K','角色 / 背包 / 招式'],['M  /  P  /  N','旅图 / 队伍 / 委托'],['L  /  `','排行榜 / 按住看队友'],['H  /  Esc','收起界面 / 菜单']]]]
  .forEach(([name,rows],i)=>{
   const X=a+i*(half+44)
   title(v,name,X,y+122,half)
   rows.forEach(([key,s],j)=>{const Y=y+178+j*48;v.text(key,X,Y,20,gold,'left',ui,600,0,150);v.text(s,X+160,Y,20,ivory,'left',ui,500,0,half-160)})
  })
  else [['移动与互动',[['左摇杆','移动，推到外圈奔跑'],['点地面','自动寻路过去'],['任务条','前往当前目标'],['互动','交谈、拾取、救援'],['头像','查看角色属性'],['队友头像','选为治疗目标']]],
   ['战斗',[['普攻','按住连续攻击'],['技能','点按自动选敌，拖动瞄准'],['取消','拖出圆环再松手'],['翻滚','沿朝向闪避，存两次'],['血药','回云冠港可以补给'],['点玩家','交易、组队、切磋']]]]
  .forEach(([name,rows],i)=>{
   const X=a+i*(half+44)
   title(v,name,X,y+122,half)
   rows.forEach(([k,s],j)=>{const Y=y+188+j*62;v.text(k,X,Y,24,gold,'left',ui,600,0,122);v.text(s,X+128,Y,23,ivory,'left',ui,500,0,half-128)})
  })
  ;[['#ff9a55','橙红色区域','结算前躲开'],['#7fd8ff','青色读条','可以打断'],['#7fe3b4','青绿色区域','站进去受保护']].forEach(([c,k,s],i)=>{
   const X=a+i*(w/3)
   dot(g,X+10,y+594,9,c);v.text(k,X+30,y+580,23,ivory,'left',ui,600);v.text(s,X+30,y+610,21,pale)
  })
  v.button('tune','游戏设置',a+w-250,y+642,250,68,()=>v.open('settings'),true)
 }else if(t===2){
  title(v,'找齐钟片',a,y+122,w,p?'已完成 '+mainQuest.filter((_,i)=>p.quest&(1<<i)).length+' / 7':'')
  const next=p?mainQuest.findIndex((_,i)=>!(p.quest&(1<<i))):-1
  mainQuest.forEach((q,j)=>{
   const Y=y+165+j*66,done=p?.quest&(1<<j),now=j===next
   v.rect(a,Y,w,60,now?horiz(g,a,w,'#b9874655','#b987460c'):j%2?'#ffffff05':'#ffffff0b')
   if(now)v.rect(a,Y,4,60,gold)
   if(done)mark(g,'check',a+32,Y+30,26,jade,2.4);else v.text(j+1,a+32,Y+31,25,now?gold:dim,'center',number,600)
   v.text(questLines[j],a+66,Y+31,23,done?dim:now?ivory:pale,'left',ui,now?600:500,0,w-330)
   v.text(coin(q[3])+' 经验   '+q[4]+' 金',a+w-16,Y+31,21,done?dim:antique,'right',ui,500,0,230)
  })
  if(f)v.button('trace','前往当前目标',a+w-330,y+640,330,70,()=>{v.close();v.app.track()},true)
  if(f?.objective)v.text('当前   '+f.objective.title,a,y+676,24,gold,'left',ui,600,0,w-350)
 }else if(t===3){
  const list=openDungeons(v.app.scout),which=list[v.entry]??0
  picker(v,'boss',list.map(i=>dungeons[i].name),v.entry,a,y+98,w,66,i=>v.entry=i)
  const d=dungeons[which],iw=356,b=a+iw+30,W=w-iw-30
  v.image('map'+code(routes[d.id].at(-1)),a,y+184,iw,524,'cover',.5,.42)
  v.rect(a,y+460,iw,248,vert(g,y+460,248,'#07090d00','#07090df5'));trim(g,a,y+184,iw,524,'#766041',null,6,1.3)
  v.text(d.boss,a+22,y+604,31,gold,'left',serif,600,2)
  v.text(levels[d.id]+' 级  ·  '+crewText(d.id),a+22,y+646,23,ivory)
  v.text('尾王必掉史诗或传说',a+22,y+680,21,antique,'left',ui,400,0,iw-40)
  d.nodes.forEach(([k,s],n)=>{
   const Y=y+204+n*130
   v.center(n+1,b+18,Y+2,25,gold,0,number);v.text(k,b+48,Y+1,26,ivory,'left',serif,600,1)
   v.para(s,b+48,Y+37,W-50,22,pale,31,ui,3)
  })
 }else if(t===4){
  const s=learned[v.entry],got=p&&studied(p,s.id),each=w/4
  learned.forEach((k,i)=>{
   const X=a+i%4*each,Y=y+104+(i>>2)*150,on=i===v.entry,have=p&&studied(p,k.id)
   v.action('study'+i,k.name,X,Y,each-12,138,()=>v.entry=i)
   trim(g,X,Y,each-12,138,on?gold:'#4d4233',on?'#3a2d1f99':ink,5,on?2:1.1)
   v.artIcon(k.icon,X+(each-12)/2-38,Y+12,76,have?gold:dim,on)
   v.center(k.name,X+(each-12)/2,Y+112,23,have?jade:ivory,0,ui,600,each-24)
  })
  v.text(s.name,a,y+444,32,gold,'left',serif,600,1)
  v.text(got?'已学会':studyHint(p,s.id),a+w,y+444,23,got?jade:antique,'right')
  score(g,a,y+474,w)
  v.para(s.detail,a,y+512,w,25,ivory,38,ui,3)
  v.text('8、15 级解锁研修，部分职业 20 级另有终极技。'+(masteryOpen?'25 级领悟专属技。':''),a,y+676,21,dim,'left',ui,500,0,w-350)
  if(p&&f)v.button('toBook','打开招式书',a+w-330,y+640,330,70,()=>{v.open('skills');v.sheet.view=s.id},true)
 }else if(t===5){
  const answers=rulesFor(v)
  chips('rule',answers.map(q=>q[0]),4,y+98)
  const [k,s]=answers[v.entry]
  const Y=y+98+Math.ceil(answers.length/4)*72
  v.text(k,a,Y+44,33,gold,'left',serif,600,2);score(g,a,Y+76,w)
  v.para(s,a,Y+118,w,26,ivory,42,ui,7)
 }else{
  const list=p?.journal||[],per=7,pages=Math.max(1,Math.ceil(list.length/per))
  if(!list.length){emblem(g,a+w/2,y+350,1.7,.8);v.center('在路上听见的第一声钟鸣，将被记在这里。',a+w/2,y+468,25,antique,1)}
  list.slice(per*v.entry,per*v.entry+per).forEach((m,j)=>{
   const Y=y+100+j*76
   v.rect(a,Y,w,70,j%2?'#ffffff05':'#ffffff0b');v.artIcon(m.icon,a+8,Y+7,56)
   v.text(m.title,a+80,Y+36,24,gold,'left',serif,600,0,310);v.text(m.line,a+400,Y+36,22,pale,'left',ui,500,0,w-416)
  })
  if(pages>1){
   v.button('last','上一页',a,y+642,200,66,()=>v.entry--,false,false,v.entry>0)
   v.center((v.entry+1)+' / '+pages,a+w/2,y+676,25,ivory,0,number)
   v.button('more','下一页',a+w-200,y+642,200,66,()=>v.entry++,false,false,v.entry+1<pages)
  }
 }
}

/** The stall's one ware, painted as the harbour at night. Shared by both layouts. */
export function fireworkCard(v,x,y,w,h){
 const g=v.g
 g.save();cutPath(g,x,y,w,h,8);g.clip()
 v.rect(x,y,w,h,vert(g,y,h,'#0b1024','#1d2146','#4a2f45'))
 for(let i=0;i<46;i++){g.globalAlpha=.25+.5*((i*37)%10)/10;dot(g,x+w*(i*.7549%1),y+h*.62*(i*.5698%1),i%5?1:1.7,'#dfe6ff')}
 g.globalAlpha=1
 for(const [px,py,r,c] of [[.5,.34,.33,'#ffd98a'],[.21,.43,.22,'#7fe6dc'],[.79,.4,.24,'#ff9a8c'],[.36,.2,.13,'#c9a8ff'],[.67,.17,.12,'#9fd0ff']]){
  const X=x+w*px,Y=y+h*py,R=h*r
  glowAt(g,c,X,Y,R*1.5,.38)
  for(let k=0;k<22;k++){
   const a=k*Math.PI/11+px*7,q=k%2?1:.66,dx=Math.cos(a),dy=Math.sin(a)
   g.globalAlpha=.8;line(g,[X+dx*R*q*.3,Y+dy*R*q*.3,X+dx*R*q,Y+dy*R*q+R*.07],c,k%2?1.8:1.2)
   g.globalAlpha=1;dot(g,X+dx*R*q,Y+dy*R*q+R*.07,k%2?2.4:1.7,'#fff4d6')
  }
 }
 // Hills across the bay, lamps along the quay.
 const roof=[x,y+h]
 for(let k=0;k<=24;k++)roof.push(x+w*k/24,y+h*(.86-.1*Math.abs(Math.sin(k*2.3))-(k%6===2?.09:0)))
 roof.push(x+w,y+h);poly(g,roof,'#0a0b14')
 for(let k=0;k<17;k++)v.rect(x+w*(k+.5)/17,y+h*(.92+.02*(k%3)),3,5,'#ffce7c')
 g.restore();trim(g,x,y,w,h,'#766041',null,8,1.4)
}
export function clothStall(v){
 const p=v.profile,{x,y,w}=v.shell('帆布摊','',900,626),a=x+34,W=w-68
 purse(v,coins(p),x+w-84,y+41)
 fireworkCard(v,a,y+92,W,370)
 v.text('港湾烟花',a,y+512,31,gold,'left',serif,600,2)
 v.para('五束烟花在港口上空绽开，同一场景的人都能看见。',a,y+556,W-280,23,pale,32,ui,2)
 v.button('sparks','燃放   75 金',a+W-250,y+500,250,84,()=>{v.close();v.gear({op:'firework'})},true,false,p.gold>=75)
}

/** 改名卡: a gilt card with the hero's present name on it. */
export function nameCard(v,x,y,w,h){
 const g=v.g,k=h/250,name=v.profile.name||'旅人'
 g.save();g.shadowColor='#000a';g.shadowBlur=18*k
 cutPath(g,x,y,w,h,12*k);g.fillStyle=horiz(g,x,w,'#7a531f','#e9c679');g.fill();g.restore()
 trim(g,x+6*k,y+6*k,w-12*k,h-12*k,'#8a6427',vert(g,y,h,'#f1e3bd','#d3b983'),9*k,1.2)
 trim(g,x+14*k,y+14*k,w-28*k,h-28*k,'#a88445',null,6*k,1)
 v.center('改 名 卡',x+w/2,y+42*k,20*k,'#7a5420',4*k)
 for(const s of [-1,1]){lozenge(g,x+w/2+s*82*k,y+41*k,4*k,'#a4782f');line(g,[x+w/2+s*94*k,y+41*k,x+w/2+s*(w/2-26*k),y+41*k],'#a8844599',1.2)}
 v.center(name,x+w/2,y+h*.52,Math.min(58,340/Math.max(4,name.length))*k,'#33220f',3*k)
 line(g,[x+w*.18,y+h*.72,x+w*.82,y+h*.72],'#8a642788',1.4)
 v.center('云冠港名册 · 准予更名',x+w/2,y+h-38*k,16*k,'#7a5420',1,serif,600,w-150*k)
 dot(g,x+w-40*k,y+h-40*k,17*k,'#b2352c');v.center('红',x+w-40*k,y+h-40*k,17*k,'#ffe6cf')
}
export function vendorPage(v){
 const p=v.profile,g=v.g,lv=level(p),{x,y,w}=v.shell('','',1240,724),a=x+34,W=w-68
 const at=v.showGearShop==='bless'?4:v.showGearShop==='card'?3:v.showGearShop?1+(v.shopTier||0):0
 v.text('红绫',x+36,y+41,29,ivory,'left',serif,600,3,96)
 tabs(v,['toMed','equipmentShop','tier1','toCard','toBless','toSell'],either(['血药','优秀','精良','改名卡','祝福','卖装备'],['Potion','Uncommon','Rare','Rename','Blessing','Sell']),at,x+140,y+4,either(720,900),i=>{if(i===5){v.open('bag');v.armory.bulk=true;return}v.showGearShop=i===4?'bless':i===3?'card':i>0;v.shopTier=i===2?1:0})
 purse(v,coins(p),x+w-84,y+41)
 if(!at){
  const med=remedy(lv),missing=MAX_POTIONS-p.potions,b=a+430,R=W-430
  trim(g,a,y+100,390,590,'#4d4233',vert(g,y+100,590,'#2a1613','#0e1014'),7,1.3)
  glowAt(g,'#d8452f',a+195,y+330,230,.34)
  v.artIcon('potion',a+85,y+216,220,danger)
  v.center(med.name,a+195,y+500,34,ivory,3);v.center(remedyTier(lv)+' 级血药',a+195,y+546,23,antique,0,ui,500)
  v.text('恢复 '+med.percent+'% 最大生命',b,y+146,33,ivory,'left',serif,600,1)
  v.text('冷却 '+POTION_CD+' 秒，竞技场不可用',b,y+196,23,pale,'left',ui,500,0,R)
  score(g,b,y+232,R)
  v.text('随身携带',b,y+276,24,gold,'left',ui,600);v.text(p.potions+' / '+MAX_POTIONS,b+R,y+276,26,jade,'right',number,600)
  for(let i=0;i<MAX_POTIONS;i++){
   const X=b+i*128,has=i<p.potions
   trim(g,X,y+310,112,112,has?'#a5523b':'#4d4233',ink,6,1.3)
   if(has)v.image('potion',X+8,y+318,96,96);else mark(g,'plus',X+56,y+366,36,'#5d5140',1.6)
  }
  v.button('stock','买 1 瓶   '+med.gold+' 金币',b,y+500,R,82,()=>v.gear({op:'stock'}),false,false,missing>0&&p.gold>=med.gold)
  v.button('fill',missing?'补满   '+med.gold*missing+' 金币':'已经带满',b,y+604,R,86,()=>v.gear({op:'stock',fill:true}),true,false,missing>0&&p.gold>=med.gold*missing)
  return
 }
 if(at===3){
  const b=a+520,R=W-520
  glowAt(g,'#d9a44e',a+230,y+320,260,.3);nameCard(v,a,y+170,460,290)
  v.text('改名卡',b,y+146,33,ivory,'left',serif,600,1)
  v.para('购买后立即改名',b,y+196,R,24,pale,38,ui,4)
  score(g,b,y+346,R)
  v.text('现在的名字',b,y+390,24,gold,'left',ui,600);v.text(p.name||'试玩角色',b+R,y+390,28,ivory,'right',serif,600)
  v.text('价格',b,y+440,24,gold,'left',ui,600);v.text(RENAME_GOLD+' 金',b+R,y+440,28,p.gold>=RENAME_GOLD?gold:danger,'right',number,600)
  v.button('rename',p.trial?'试玩角色不能改名':p.gold>=RENAME_GOLD?'买下并改名':'金币不足',b,y+604,R,86,()=>v.app.askRename(RENAME_GOLD),true,false,!p.trial&&p.gold>=RENAME_GOLD)
  return
 }
 if(at===4){
  const b=a+520,R=W-520,some=blessLeft(p),m=materials.bless
  glowAt(g,'#7fb8e8',a+230,y+320,260,.3);v.artIcon(m.icon,a+130,y+200,200,'#8fc8ff')
  v.center(m.name,a+230,y+452,32,ivory,3);v.center('现有 '+p.bless+' 颗',a+230,y+498,24,jade,0,ui,500)
  v.text('红绫收，也卖一点',b,y+146,33,ivory,'left',serif,600,1)
  v.para('卖给红绫每颗 '+BLESS_SELL+' 金，随时都收。她每天只留 '+BLESS_DAY+' 颗出来卖，每颗 '+BLESS_BUY+' 金。多出来的祝福，挂到拍卖行通常更划算。',b,y+196,R,24,pale,38,ui,5)
  v.button('blessSell','卖 1 颗   '+BLESS_SELL+' 金',b,y+410,R/2-8,82,()=>v.gear({op:'blessSell',n:1}),false,false,p.bless>0)
  v.button('blessTen','卖 10 颗   '+BLESS_SELL*10+' 金',b+R/2+8,y+410,R/2-8,82,()=>v.gear({op:'blessSell',n:10}),false,false,p.bless>9)
  v.text('今天还能买 '+some+' / '+BLESS_DAY+' 颗',b,y+552,23,some?gold:dim,'left',ui,600)
  v.button('blessBuy',some?'买 1 颗   '+BLESS_BUY+' 金':'今天卖完了，明天再来',b,y+604,R,86,()=>v.gear({op:'blessBuy'}),true,false,some>0&&p.gold>=BLESS_BUY)
  return
 }
 const tier=at-1,rank=tier+1,gc=price(tier,lv),shut=tier&&lv<10,each=(W+14)/4
 for(let i=0;i<8;i++){
  const X=a+i%4*each,Y=y+98+(i>>2)*304,cw=each-14
  if(i===7){
   trim(g,X,Y,cw,290,'#564831',vert(g,Y,290,'#292521','#14161c'),6)
   v.center(either('点图标看属性','Tap icons for stats'),X+cw/2,Y+51,25,gold,1,serif,600,cw-32)
   score(g,X+28,Y+92,cw-56)
   for(const [j,s] of [either('装备等级 '+itemTier(lv),'Gear level '+itemTier(lv)),either('固定属性  2 条','2 base affixes'),either('随机附加 '+rank+' 条',rank+(rank>1?' bonus affixes':' bonus affix'))].entries())v.center(s,X+cw/2,Y+136+j*50,23,j===2?jade:pale,0,ui,500,cw-30)
   continue
  }
  const t={rank,slot:i,lv:itemTier(lv),set:-1,alt:0,armor:armored(i)?armorOf(p.hero):null,kind:i?null:kindOf(p.hero)},cur=worn(p,i)
  const up=!cur||cur.lv<t.lv&&cur.rank<=rank||cur.rank<rank&&cur.lv<=t.lv
  trim(g,X,Y,cw,290,up&&!shut?'#6f8f5a':'#4d4233',vert(g,Y,290,'#1c1c1d','#0e1014'),6,1.2)
  v.artIcon(t,X+14,Y+16,96,rarity[rank])
  lens(v,'previewGear'+tier+i,t,X+14,Y+16,96,'shop')
  v.text(slotNames[i],X+126,Y+36,21,antique);if(up&&!shut)v.text(either('可提升','↑'),X+cw-14,Y+36,20,'#8fdc7c','right',ui,600)
  v.para(gearName(t),X+126,Y+74,cw-136,either(25,21),rarity[rank],31,serif,2,600)
  v.text(cur?either('身上   '+ranks[cur.rank]+' '+cur.lv+' 级','Equipped: '+tr(ranks[cur.rank])+' Lv '+cur.lv):either('身上   空','Equipped: none'),X+16,Y+146,21,cur?pale:dim,'left',ui,500,0,cw-30)
  v.text(gc+' 金',X+16,Y+184,23,p.gold>=gc?gold:danger,'left',ui,600,0,cw-30)
  v.button('buy'+tier+i,shut?'10 级开放':'购买',X+14,Y+212,cw-28,64,()=>v.gear({op:'buy',tier,i}),false,false,!shut&&p.gold>=gc)
 }
}

export function spoilsPage(v,r){
 const f=v.frame,p=v.profile,g=v.g,d=dungeons[r.idx],{x,y,w}=v.shell(r.idle?'首领已倒下':r.training?'演练完成':r.first?'首次通关':'钟片归位','',1240,724)
 const a=x+34,iw=390,b=a+iw+34,W=w-iw-102,H=470
 v.image('map'+code(zones[f.zone].art||f.zone),a,y+98,iw,H,'cover',.51,.42)
 v.rect(a,y+300,iw,H-202,vert(g,y+300,H-202,'#05070800','#07090afa'));trim(g,a,y+98,iw,H,'#a27a49',null,6,1.6)
 // One more line at the foot when there is a count to show: the rest move up.
 const up=r.cuts?26:0
 v.text(d.boss,a+24,y+424-up,34,ivory,'left',serif,600,2,iw-48)
 v.text('用时  '+timer(r.seconds),a+24,y+474-up,26,gold,'left',number,600,0,162)
 const best=p.best[clearKey(d.id,r.solo,r.ai)]??r.seconds
 if(!r.training)v.text(best>=r.seconds?'个人最快':'最快 '+timer(best),a+iw-22,y+474-up,22,best>=r.seconds?jade:antique,'right',ui,500,0,171)
 if(r.cuts)v.text('击倒 '+r.cuts.n+' · 最长连斩 '+r.cuts.best,a+24,y+534,21,gold,'left',ui,500,0,iw-48)
 v.text(d.name+'  ·  '+(r.entrants??f.peers.filter(q=>q.same).length)+' 人',a+24,y+518-up,22,pale,'left',ui,400,0,iw-48)
 title(v,r.idle?'没有出手':r.training?'演练':r.ai?'AI 随行 · 本次掉落':'本次掉落',b,y+124,W,r.training?'':'累计 '+p.wins[r.idx]+' 胜')
 if(r.training)v.para(r.idle?'未参与战斗，没有奖励。治疗、护盾、解机关也算参与。':'演练没有掉落',b,y+190,W,25,pale,40)
 else{
  if(r.prize){
   const t=r.prize,i=0
   const Y=y+170+i*126,c=rarity[t.rank]
   v.rect(b,Y,W,112,horiz(g,b,W,shade(c,.24),shade(c,.02)));v.rect(b,Y,4,112,c)
   v.artIcon(t,b+18,Y+11,90,c)
   lens(v,'inspectLoot'+i,t,b+18,Y+11,90,'loot')
   v.text(gearName(t),b+130,Y+40,30,c,'left',serif,600,1,W-150)
   v.text(ranks[t.rank]+'  ·  '+slotNames[t.slot]+'  ·  '+t.lv+' 级',b+130,Y+80,22,antique,'left',ui,400,0,W-150)
  }
  if(r.picks){
   const Y=y+296,left=!!p.picks?.length,c=rarity[4]
   v.rect(b,Y,W,112,horiz(g,b,W,shade(c,.24),shade(c,.02)));v.rect(b,Y,4,112,c)
   r.picks.forEach((t,i)=>{v.artIcon(t,b+18+i*102,Y+11,90,c);lens(v,'pickLook'+i,t,b+18+i*102,Y+11,90,'loot')})
   v.text('套装二选一',b+234,Y+40,28,c,'left',serif,600,1,W-410);v.text(left?'挑一件，绑定自用':'已经选好',b+234,Y+80,22,antique,'left',ui,400,0,W-410)
   v.button('toPicks',left?'去挑选':'已选',b+W-160,Y+18,144,76,()=>v.open('picks'),true,false,left)
  }
  const Y=y+(r.picks?477:407),looks=r.week?.looks||[]
  if(looks.length)v.text('本周钟令 · 新外观 '+looks.join('、'),b,y+545,21,jade,'left',ui,500,0,W)
  const xp=[['怪群经验',r.mobXp],['通关经验',r.xp]].filter(([,n])=>n)
  xp.forEach(([name,n],i)=>{
   const width=W/xp.length,X=b+i*width
   v.rect(X,Y-61,width-6,39,horiz(g,X,width,'#31555572','#25434a18'))
   v.text(name,X+12,Y-41,21,jade,'left',ui,500,0,width-159)
   v.text('+'+coin(n),X+width-18,Y-41,25,ivory,'right',number,600,0,134)
  })
  if(r.capped)v.text('已满级',a+20,y+549,21,jade,'left',ui,500,0,iw-40)
  if(!r.picks)v.para(r.spent?'本周奖励已领完，再打只有少量金币和经验。下周一重置。':runsText(p,weekOf(Date.now())),b,y+(r.spent?190:309),W,22,pale,34,ui,3)
  ;[['金币',r.gold,gold],['祝福之石',r.bless,'#9fdcff'],['灵魂之石',r.soul,'#e0a8ff'],['洗炼石',r.stone,'#b5df97'],['宝石',r.gem?.count,'#ffb3d9']].filter(q=>q[1]).forEach(([name,n,c],i,all)=>{
   const width=W/all.length,X=b+(i+.5)*width
   if(i)v.rect(X-width/2,Y-9,1,54,'#92704791')
   v.center(name,X,Y,21,antique,0,ui,500,width-16)
   v.center('+'+coin(n),X,Y+36,29,c,0,number,600,width-16)
  })
 }
 const left=f.drops?.filter(q=>!q.rolling).length||0,rolling=f.rolls?.length||0
 if(left||rolling)v.text('场上还有 '+left+' 件没捡'+(rolling?'，'+rolling+' 件在掷骰':'')+'，离开前记得拾取。',b,y+560,23,gold,'left',ui,600,0,W)
 const raid=regroup(r),next=r.idx<2&&p.quest!==127,ahead=level(p)>=11?5:2,each=(w-68+12)/4,B=y+602
 v.button('loot',left||rolling?'返回拾取':'查看背包',a,B,each-12,86,()=>left||rolling?v.close():v.open('bag'))
 v.button('retry',raid?'重新集结':'再次挑战',a+each,B,each-12,86,()=>{if(raid){v.open('party');v.partyAt=d.id}else v.propose({op:'retry'})})
 v.button('toHub','返回云冠港',a+2*each,B,each-12,86,()=>v.propose({op:'return'}))
 v.button('next',next?'前往'+zones[ahead].name:'选择目的地',a+3*each,B,each-12,86,()=>next?v.propose({op:'travel',zone:ahead}):v.open('map'),true)
}
