import {drawDemo} from './demo.js'
import {Panels} from './panels.js'
import {ivory,antique,gold,dim,faint,pale,danger,jade,serif,ui,vert,horiz,emblem,mark,score} from './base.js'
import {zones,routes} from '../world.js'
import {clamp,heroes} from '../core.js'
import {active} from '../loot.js'
const pages={bag:'inventory',skills:'skillBook',practice:'skillBook',wish:'wishes',map:'mapPanel',party:'partyPanel',camp:'camp',codex:'codex',shop:'shop',merchant:'merchant',confirm:'confirm',story:'story',victory:'victory',settings:'settings'}
export class UI extends Panels {
 get inGame(){return this.screen==='play'&&!this.panel&&!this.app.modal&&!this.app.demo}
 get paused(){return this.app.demo?(this.app.demo.paused||document.hidden):!this.app.online&&!this.inGame}
 refresh(){this.areas=[];this.tip=null;this.focusId='';this.tab=false;this.app.release?.()}
 present(screen){
  this.screen=screen;this.panel='';this.trail=[];this.refresh()
  this.startTime=this.time;this.hidden=false
 }
 choose(trial,online){
  this.present('choose');super.choose(trial,online)
 }
 changeHero(){
  if(this.frame.me.fighting&&!this.frame.clear&&this.frame.zone!==8){this.notice('脱离战斗 3 秒后可更换英雄');return}
  if(zones[this.frame.zone].dungeon&&!this.frame.clear){this.notice('请先回到公共区域再换英雄');return}
  this.choose(this.profile.trial,this.app.online);this.select=this.profile.hero;this.screen='change'
 }
 close(){
  this.panel='';this.trail=[];this.refresh()
 }
 ask(title,text,ok,label='确认'){
  this.question={title,text,ok,label};this.open('confirm')
 }
 open(which,remember=true){
  if(which==='connect'){this.app.lobby();return}
  if(!pages[which])return
  if(this.screen!=='play'&&!['codex','confirm','settings'].includes(which))return
  if(this.panel===which){if(which!=='story')this.back();return}
  if(!this.trail||!remember)this.trail=[]
  if(this.panel&&remember){
   if(this.trail.includes(which))this.trail=this.trail.slice(0,this.trail.indexOf(which))
   else this.trail.push(this.panel)
  }
  this.hidden=false;this.panel=which;this.refresh();this.panelAt=this.time
  const f=this.frame,p=this.profile
  if(which==='skills'||which==='practice'){
   const trial=which==='practice',ids=trial?f.me.book:active(p)
   this.sheet={trial,ids:ids.slice(),i:0,view:ids[0]}
  }
  if(which==='bag'){
   const it=p.bag.find(t=>t.uid===p.equip[0])||p.bag[0]
   this.inv={uid:it?.uid,page:it?.page||0,offset:0,slot:it?.slot||0}
  }
  if(which==='codex'){this.page=f?1:0;this.entry=0}
  if(which==='map')this.mapAt=f.zone
  if(which==='party'){
   this.squad=this.squad||4
   this.partyAt=f.prep?.id||routes[zones[f.zone].region==='M2'?'M2':'M1'][0]
  }
 }
 back(){
  if(this.app.modal){this.app.closeModal();return}
  if(this.panel){
   this.panel=this.trail?.pop()||'';this.refresh();return
  }
  if(this.screen==='choose'){
   this.present('home')
  }else if(this.screen==='change')this.present('play')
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
  const a=this.hit(x,y)
  if(a)return this.invoke(a)
  if(this.panel&&this.bounds){
   const b=this.bounds
   if((x<b.x||x>b.x+b.w||y<b.y||y>b.y+b.h)&&this.panel!=='confirm')this.back()
   return true
  }
  return !this.inGame
 }
 key(code){
  if(this.app.modal)return false
  if(this.app.demo){this.app.demoKey(code);return true}
  if(code==='Escape'){this.back();return true}
  const home=this.screen==='home',pick=this.screen==='choose'||this.screen==='change',left=code==='ArrowLeft',right=code==='ArrowRight'
  if(pick&&!this.panel&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)){
   this.select=(this.select+(left||code==='ArrowUp'?5:7))%7+1
   this.selectedSkill=1;return true
  }
  if(pick&&!this.panel&&/^Digit[1-7]$/.test(code)){this.select=Number(code.slice(-1));return true}
  if(home&&!this.panel&&['ArrowUp','ArrowDown','Tab'].includes(code)){
   const ids=['venture','online','account','journal','settings','sound','full','manage'].filter(id=>this.areas.some(a=>a.id===id))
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
   const id=this.focusId||(this.panel?'':home?'venture':pick?'enter':'')
   if(id)return this.invoke(this.areas.find(a=>a.id===id))
  }
  if(home&&code==='KeyJ'&&!this.panel){this.open('codex');return true}
  if(this.screen!=='play')return false
  const which={KeyB:'bag',KeyK:'skills',KeyM:'map',KeyP:'party',KeyJ:'codex'}[code]
  if(which&&this.panel!=='confirm'){
   if(this.panel&&this.panel!==which)this.close()
   this.open(which);return true
  }
  if(this.panel)return true
  if(code==='Tab'){this.tab=true;return true}
  if(code==='KeyH'){this.hidden=!this.hidden;return true}
  return false
 }
 draw(t){
  this.time=t;this.areas=[];this.moused='';this.tip=null;this.active=!this.panel&&!this.app.modal
  const g=this.g
  g.clearRect(0,0,this.W,this.H)
  if(this.screen==='home')this.home()
  else if(this.screen==='choose'||this.screen==='change')this.selectScreen()
  else if(this.screen==='loading')this.loading()
  else if(this.screen==='play'){
   if(this.app.demo){drawDemo(this,this.app.demo);this.tipDraw();return}
   this.hud()
   if(!this.hidden&&!this.panel){
    const dt=this.time-this.startTime
    if(dt<3.4&&!this.frame.boss){
     g.save();g.globalAlpha=clamp(Math.min(dt*2,(3.4-dt)*1.5),0,1)
     const n=zones[this.frame.zone],x=this.W/2,y=this.H*.214
     this.text(n.name,x,y,31.4,ivory,'center',serif,600,6,511,true)
     score(g,x-137,y+31,274,gold)
     this.text(n.subtitle,x,y+56,15.6,antique,'center',ui,400,1.26,650,true)
     g.restore()
    }
    if(this.frame.clear&&this.frame.rewards)this.button('result','通关结算',this.W/2-87,31,174,40,()=>this.open('victory'),true)
   }
  }
  if(this.panel){
   this.active=!this.app.modal
   this[pages[this.panel]]()
  }
  if(!this.hidden&&!this.app.modal){this.floating();this.tipDraw()}
  if(this.app.rejoining){
   const x=this.W/2
   this.rect(0,0,this.W,this.H,'#0c0d11a4')
   this.text('正在重连',x,this.H*.43,31,gold,'center',serif,600,5)
   this.text('保留当前位置 60 秒     /     按 Esc 离开',x,this.H*.43+58,16,ivory,'center')
   this.areas=[]
  }
 }
}
