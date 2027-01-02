import {reading,brush} from './type.js'
import {either} from '../tongue.js'
import {glowAt} from '../ink.js'
import {gearView} from './gear-view.js'
import {winter,wintry} from '../season.js'
import {later} from './later.js'
import {openArmory,toggleDock} from './armory.js'
import {lootBook} from './dungeon-loot.js'
import {ground,distribution} from './drops.js'
import {drawDemo} from './demo.js'
import {drawCard} from './people.js'
import {markKey} from './markdoor.js'
import {verdict} from './versus.js'
import {Panels} from './panels.js'
import {newsPanel} from './news.js'
import {jewelDoor} from './jewelcase.js'
import {styleDoor} from './markdoor.js'
import {talentDoor,riftDoor,nightDoor,bellDoor,feudDoor,todayDoor,weekDoor,pickDoor,auctionDoor} from './nightdoor.js'
import {ivory,antique,gold,dim,faint,pale,danger,jade,serif,ui,vert,horiz,emblem,mark,score} from './base.js'
import {zones,routes} from '../world.js'
import {clamp,billing,debut,dungeonIds} from '../core.js'
import {guideStep,active,level} from '../loot.js'
const pages={picks:'pickSet',auction:'auctions',gearView:'gearView',lootBook:'lootBook',pickup:'pickup',outfit:'outfit',news:'news',sky:'skyPage',gems:'jewels',bag:'inventory',skills:'skillBook',practice:'skillBook',map:'mapPanel',party:'partyPanel',camp:'camp',codex:'codex',shop:'shop',merchant:'merchant',confirm:'confirm',story:'story',victory:'victory',settings:'settings',sheet:'characterSheet',trade:'tradePanel',ranks:'rankPanel',arena:'arena',quests:'questPanel',talents:'talents',styles:'styles',rift:'rifts',night:'nights',bells:'bells',feud:'feuds',today:'todays',week:'weekly',tales:'tales',ways:'ways',card:'cardPanel'}
export class UI extends Panels {
 get inGame(){const e=this.app.episode;return this.screen==='play'&&!this.panel&&!this.app.modal&&!this.app.demo&&!(e&&(e.talking||e.ending||e.quiet&&!e.actor.dealt))}
 get paused(){return this.app.episode?document.hidden||!!this.panel||!!this.app.modal:this.app.demo?(this.app.demo.paused||document.hidden):!this.app.online&&!this.inGame}
 refresh(){if(this.app.mobile)document.body.classList.toggle('in-panel',!!this.panel);this.areas=[];this.tip=null;this.focusId='';this.tab=false;this.app.release?.()}
 present(screen){
  if(screen==='loading')this.loadPercent=4
  this.screen=screen;this.panel='';this.card=null;this.trail=[];this.refresh()
  this.startTime=this.time;this.hidden=false
 }
 pickup(){later(this,'outfit','自动拾取',864,714,()=>import('./outfit.js'))?.pickup(this)}
 outfit(){later(this,'outfit','外观册',680,444,()=>import('./outfit.js'))?.outfit(this)}
 news(){newsPanel(this)}
 jewels(){jewelDoor(this)}
 talents(){talentDoor(this)}
 styles(){styleDoor(this)}
 rifts(){riftDoor(this)}
 nights(){nightDoor(this)}
 bells(){bellDoor(this)}
 feuds(){feudDoor(this)}
 pickSet(){pickDoor(this)}
 auctions(){auctionDoor(this)}
 gearView(){gearView(this)}
 lootBook(){lootBook(this)}
 todays(){todayDoor(this)}
 weekly(){weekDoor(this)}
 choose(){
  this.present('choose');super.choose()
 }
 close(){
  this.panel='';this.trail=[];this.refresh()
 }
 ask(title,text,ok,label='确认'){
  this.question={title,text,ok,label};this.open('confirm')
 }
 open(which,remember=true){
  if(!pages[which]||this.app.episode&&which!=='confirm')return
  if(this.screen!=='play'&&!['codex','confirm','settings','news'].includes(which))return
  if(this.panel===which){if(which!=='story')this.back();return}
  if(!this.trail||!remember)this.trail=[]
  if(this.panel&&remember){
   if(this.trail.includes(which))this.trail=this.trail.slice(0,this.trail.indexOf(which))
   else this.trail.push(this.panel)
  }
  if(which!=='sheet')this.card=null
  this.hidden=false;this.panel=which;this.refresh();this.panelAt=this.time
  const f=this.frame,p=this.profile
  if(which==='skills'||which==='practice'){
   const trial=which==='practice',locked=zones[f.zone].region==='rift'&&!f.clear,ids=trial||locked?f.me.book:active(p)
   this.sheet={trial,locked,ids:ids.slice(),i:0,view:ids[0]}
  }
  if(which==='sheet'||which==='bag'){
   this.lookSlot=null
   if(which==='bag')this.peek=null
   if(this.app.pad||!this.peek)openArmory(this,which==='bag'?1:0)
  }
  if(which==='pickup')this.pickDraft=p.gather||0
  if(which==='outfit')this.collection=null
  if(which==='gems')this.jewel=null
  if(which==='auction')this.auction=null
  if(which==='bells')this.bellAt=undefined
  if(which==='trade')this.tradeState={page:0}
  if(which==='merchant'){
   // The first errand is a piece of gear: open on that shelf.
   this.showGearShop=!p.trial&&guideStep(p)?.id==='g4';this.shopTier=0}
  if(which==='bag'){
   const it=p.bag.find(t=>t.uid===p.equip[0])||p.bag[0]
   this.inv={uid:it?.uid,page:it?.page||0,offset:0,slot:it?.slot||0}
  }
  if(which==='codex'){this.page=f?1:0;this.entry=0}
  if(which==='map'){this.mapAt=f.zone;this.chart=null;this.mapChapter=undefined}
  if(which==='ranks')this.openRanks()
  if(which==='party'){
   this.aiPick=null;this.squad=this.squad||4;this.partyPick=0
   const r=zones[f.prep?.id||f.zone].region
   if(dungeonIds.includes(r))this.partyAt=r
   else if(!this.partyAt)this.partyAt=level(p)>=20?'M1':level(p)>=15?'S2':'S1'
  }
 }
 back(){
  if(this.app.modal){this.app.closeModal();return}
  if(this.panel==='trade'&&this.frame?.trade){this.app.send({op:'trade',act:'cancel'});this.close();return}
  if(this.panel){
   this.panel=this.trail?.pop()||'';this.refresh();return
  }
  if(this.card){this.card=null;return}
  if(this.screen==='choose'&&this.app.roster?.length)this.rosterScreen(this.app.roster)
  else if(this.screen==='roster'||this.screen==='choose')this.app.home()
  else if(this.screen==='play'){
   if(this.hidden)this.hidden=false
   else this.open('camp')
  }else if(this.screen==='loading'&&this.app.online)this.app.home()
 }
 invoke(a){
  if(!a)return false
  this.app.cue?.('tap')
  a.cb()
  return true
 }
 click(x,y){
  this.tap={x,y}
  const a=this.hit(x,y)
  if(a)return this.invoke(a)
  if(this.panel&&this.bounds){
   const b=this.bounds
   const outside=r=>x<r.x||x>r.x+r.w||y<r.y||y>r.y+r.h
   if(outside(b)&&(!b.second||outside(b.second))&&this.panel!=='confirm')this.back()
   return true
  }
  return !this.inGame
 }
 key(code){
  if(this.app.modal)return false
  if(this.app.demo){this.app.demoKey(code);return true}
  if(this.app.episode&&!this.panel&&this.storyKey(code))return true
  if(code==='Escape'){this.back();return true}
  const home=this.screen==='home',pick=this.screen==='choose',ros=this.screen==='roster',left=code==='ArrowLeft',right=code==='ArrowRight'
  if(pick&&!this.panel&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)){
   const n=debut.length
   this.select=billing[(billing.indexOf(this.select)+(left||code==='ArrowUp'?n-1:1))%n]
   this.selectedSkill=1;return true
  }
  if(pick&&!this.panel&&/^Digit[1-9]$/.test(code)&&+code.slice(-1)<=debut.length){this.select=billing[Number(code.slice(-1))-1];return true}
  if(ros&&!this.panel&&['ArrowUp','ArrowDown'].includes(code)){
   const n=(this.rosterList||[]).length
   if(n)this.pickRow=(this.pickRow+(code==='ArrowUp'?n-1:1))%n
   return true
  }
  if(ros&&!this.panel&&(code==='Enter'||code==='NumpadEnter')){
   const r=this.rosterList?.[this.pickRow]
   if(r)this.app.play(r);else this.choose()
   return true
  }
  if(home&&!this.panel&&['ArrowUp','ArrowDown','Tab'].includes(code)){
   const ids=['venture','online','account','journal','settings','sound','full','manage','firstChime'].filter(id=>this.areas.some(a=>a.id===id))
   let i=ids.indexOf(this.focusId)
   this.focusId=ids[(i+(code==='ArrowUp'?ids.length-1:1))%ids.length]
   return true
  }
  if(this.panel&&code==='Tab'){
   const list=this.areas.filter(v=>v.id!=='close')
   const j=list.findIndex(v=>v.id===this.focusId)
   this.focusId=list[(j+1)%list.length]?.id||'';return true
  }
  if(code==='Enter'||code==='NumpadEnter'){
   const id=this.focusId||(this.panel==='news'?'newsOk':this.panel?'':home?'venture':pick?'enter':'')
   if(id)return this.invoke(this.areas.find(a=>a.id===id))
  }
  if(home&&code==='KeyJ'&&!this.panel){this.open('codex');return true}
  if(this.screen!=='play')return false
  if(markKey(this,code))return true
  const which={KeyB:'bag',KeyK:'skills',KeyM:'map',KeyP:'party',KeyJ:'codex',KeyC:'sheet',KeyL:'ranks',KeyN:'quests',...this.frame?.pk&&{KeyZ:'feud'}}[code]
  if(which&&this.panel!=='confirm'){
   if(which==='sheet'&&this.peek){
    this.peek=null
    if(this.panel==='sheet'){openArmory(this,0);return true}
   }
   if(!this.app.pad&&!this.peek&&['bag','sheet'].includes(this.panel)&&['bag','sheet'].includes(which)
    &&this.armory?.tab<=1&&!this.armory.extra){
    if(!this.armory.hand)toggleDock(this,which==='bag'?1:0)
    return true
   }
   if(this.panel&&this.panel!==which)this.close()
   this.open(which);return true
  }
  if(this.panel)return true
  if(code==='Backquote'){this.tab=true;return true}
  if(code==='Tab')return false
  if(code==='KeyH'){this.hidden=!this.hidden;return true}
  return false
 }
 /** Inside a story: lines go on with any of the usual keys, Esc asks to skip. */
 storyKey(code){
  const e=this.app.episode,press=id=>{const a=this.areas.find(a=>a.id===id);if(a)this.invoke(a);return true}
  if(code==='Escape')return press(e.leap?'introSkip':'storySkip')
  if(['Enter','NumpadEnter','Space','KeyF'].includes(code)){if(e.ending)return press('storyDone');if(e.talking)return press('talkNext')}
  return !this.inGame||!e.actor.dealt&&['KeyH','KeyB','KeyK','KeyM','KeyP','KeyJ','KeyC','KeyL','KeyN','KeyZ','KeyO'].includes(code)
 }
 draw(t){
  this.time=t;this.areas=[];this.moused='';this.tip=null;this.active=!this.panel&&!this.app.modal
  const g=this.g
  g.clearRect(0,0,this.W,this.H)
  if(this.screen==='home')this.home()
  else if(this.screen==='choose')this.selectScreen()
  else if(this.screen==='roster')this.rosterView()
  else if(this.screen==='loading')this.loading()
  else if(this.screen==='play'){
   if(this.app.demo){(this.app.demo.draw||drawDemo)(this,this.app.demo);this.tipDraw();return}
   if(!this.hidden&&this.frame)ground(this,this.frame)
   const tale=this.app.episode,dt=this.time-this.startTime
   this.entering=!tale&&!this.hidden&&!this.panel&&dt<3.4&&!this.frame?.trial&&!this.frame?.marks?.offer&&!this.frame?.boss&&!this.frame?.duel&&!this.duelEnd
   if(!tale||this.inGame)this.hud()
   if(!this.app.pad&&!this.panel&&!this.hidden&&this.frame)drawCard(this,this.frame)
   if(tale)tale.draw(this)
   if(!tale&&!this.hidden&&!this.panel){
    verdict(this)
    if(this.entering){
     g.save();g.globalAlpha=clamp(Math.min(dt*2,(3.4-dt)*1.5),0,1)
     const n=zones[this.frame.zone],x=this.W/2,y=this.H*.214
     const sz=this.app.pad?23:20,step=sz+4
     const lines=this.lines(wintry(n.id)?winter.line:n.subtitle,586,sz,reading,500).slice(0,2)
     glowAt(g,'#04111d',x,y+26,560,.91,122)
     this.text(n.name,x,y,either(39,34),ivory,'center',brush,600,either(5,2),553,true)
     score(g,x-148,y+29,296,gold)
     lines.forEach((row,i)=>this.text(row,x,y+54+i*step,sz,ivory,'center',reading,500,0,601,true))
     g.restore()
    }
    if(this.frame.clear&&this.frame.rewards)this.button('result','通关结算',this.W/2-87,31,174,40,()=>this.open('victory'),true)
   }
  }
  if(this.panel){
   this.active=!this.app.modal
   this[pages[this.panel]]()
  }
  if(this.screen==='play'&&this.frame&&!this.hidden&&!this.app.modal)distribution(this,this.frame)
  if(!this.hidden&&!this.app.modal){if(this.panel||!this.frame?.trial?.offer&&!this.frame?.marks?.offer)this.floating();this.tipDraw()}
  if(this.app.rejoining){
   const x=this.W/2
   this.rect(0,0,this.W,this.H,'#0c0d11a4')
   this.text('正在重连',x,this.H*.43,31,gold,'center',serif,600,5)
   this.text(this.app.pad?'保留当前位置 60 秒':'保留当前位置 60 秒     /     按 Esc 离开',x,this.H*.43+58,16,ivory,'center')
   this.areas=[]
  }
 }
}
