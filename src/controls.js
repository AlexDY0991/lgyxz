import {TouchPad,candidates,nearestEnemy} from './touch.js'
import {openArmory} from './ui/armory.js'
import {Social} from './social.js'
import {offerTale} from './ui/nightdoor.js'
import {taleOf} from './tales/list.js'
import {spellKeys} from './ui/atlas.js'
import {clamp,dir,dst,step,skills,S,U} from './core.js'
import {zones} from './world.js'
const basic=['Space','Digit1','Digit2']
const inputSet=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'])
const wantsKeyboard=new Set(['Tab','Backquote','Space','Escape','Enter','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'])
// How a held key is aimed: ['fan',reach,radius,half angle], ['line',length,half
// width] or ['spot',reach,radius], in yards. Skills not listed need no aim.
const shapes={
 H02Q:['fan',10,10,.14],H02R:['spot',10,3.25],H02X:['spot',10,1],
 H03Q:['fan',3.12,3.12,1.38],H03E:['line',5,.8],H03R:['spot',8,3.25],H03X:['spot',8,1],
 H04Q:['spot',8,3],H04W:['spot',8,3],H04E:['spot',8,3],H04R:['line',10,1.4],
 H05Q:['line',9,.6],H05E:['spot',8,1],H05R:['spot',8,4],H06Q:['spot',8,1.1],H06R:['spot',8,4],
 H01Q:['fan',3.45,3.45,1.34],H01W:['fan',3.2,3.2,1.78],H01E:['spot',12,1],H01R:['fan',5,5,1.45],
 K01Q:['spot',9,1],K01W:['fan',3.3,3.3,1.15],K01E:['spot',6,3],K01R:['spot',8,3.6],K01X:['line',10,1],
 H11Q:['fan',3.8,3.8,1.1],H11W:['spot',10,1],H11E:['spot',12,1],H11X:['spot',12,1],K11X:['spot',8,3],
 H12Q:['fan',3.5,3.5,1],H12E:['line',6,1],H12R:['spot',6,1],H12X:['fan',4,4,1.1],
 K12Q:['fan',3.8,3.8,1.25],K12W:['fan',3.7,3.7,1.3],K12E:['fan',3.8,3.8,1.3],K12R:['fan',4.2,4.2,1.25],K12X:['line',9,1.1],
 H09Q:['line',11,.65],H09W:['spot',10,1],H09E:['line',4.5,.8],H09R:['spot',12,1],H09X:['line',12,.8],
 K09Q:['spot',8,1.7],K09E:['line',4.5,1.4],K09X:['spot',8,3.6],
 H08Q:['spot',8,3],H08W:['spot',8,3.3],H08R:['spot',8,4.2],H08X:['line',7,1],
 K08Q:['spot',10,1],K08W:['spot',10,3],K08E:['line',5.5,1],K08X:['spot',8,2.7],
 H13Q:['spot',10,1],H13W:['spot',8,3.2],H13X:['spot',10,1],K13Q:['spot',10,1],K13E:['spot',10,1],K13X:['spot',12,1],
 H07Q:['spot',9,1],K07Q:['spot',9,1],K07W:['spot',10,1],K07E:['line',4.5,.8],K07R:['spot',10,1],K07X:['spot',8,3],
 H10Q:['spot',9,1],H10W:['spot',10,1],H10E:['spot',8,3.4],H10X:['spot',10,1],
 K10Q:['line',7.5,1.7],K10W:['spot',9,1],K10E:['spot',8,4.2],K10R:['spot',8,4.2],K10X:['spot',8,3.6],
 F02:['line',4,1],F03:['spot',8,3],F04:['fan',6,6,.96],B01:['spot',5,3],B03:['line',10,1.4],B04:['spot',8,4]
}
export class Controls extends Social {
 listen(){
  this.keys=new Set();this.pointer={x:0,y:0,seen:false};this.nextSend=0;this.nextPoint=0
  this.lastInput='';this.holdAttack=false;this.right=false;this.manual=null
  const c=this.ui.canvas
  this.castView={}
  // Cancel before touch controls consume the event. Picking still uses the
  // transform of the displayed frame until the next draw.
  const cancel=()=>{this.castView.active=null}
  for(const type of ['pointerdown','keydown','wheel','visibilitychange'])document.addEventListener(type,cancel,{capture:true,passive:true})
  if(this.mobile)this.pad=new TouchPad(this,shapes)
  // Audio must begin inside a user gesture. TouchPad consumes pointer events,
  // so capture them before the canvas and retry on touch release for WebKit.
  const unlock=e=>{
   if(!e.isTrusted||!this.settings.sound||document.hidden)return
   if(!this.bells.active)this.bells.enable(true)
   else if(this.bells.ctx.state!=='running')this.bells.ctx.resume().catch(()=>{})
  }
  for(const type of ['pointerdown','touchend','keydown'])document.addEventListener(type,unlock,{capture:true,passive:true})
  document.addEventListener('keydown',e=>{
   if(this.modal){
    if(e.code==='Escape'){e.preventDefault();this.closeModal()}
    else if(e.code==='Tab'){
     const list=[...document.querySelectorAll('#dialog input,#dialog button,#dialog summary,#dialog select,#dialog a')].filter(t=>t.offsetWidth&&!t.disabled)
     if(!list.length)return
     if(document.activeElement===list.at(-1)&&!e.shiftKey){e.preventDefault();list[0].focus()}
     else if(document.activeElement===list[0]&&e.shiftKey){e.preventDefault();list.at(-1).focus()}
    }
    return
   }
   if(this.typing)return
   if(e.metaKey||e.isComposing)return
   const code=e.code
   if(this.rejoining){
    if(code==='Escape')this.home()
    return
   }
   const skillIndex=this.keyIndex(code)
   if(e.ctrlKey&&!(this.ui.inGame&&skillIndex!==-1)&&!code.startsWith('Control'))return
   if(wantsKeyboard.has(code)||skillIndex!==-1||code.startsWith('Alt'))e.preventDefault()
   if(e.repeat)return
   if(this.ui.key(code)){e.preventDefault();return}
   if(!this.ui.inGame)return
   if((code==='Enter'||code==='NumpadEnter')&&this.online){this.openChat();return}
   if(code==='KeyO'&&this.online){this.friends();return}
   this.keys.add(code)
   if(skillIndex!==-1){
    if((e.ctrlKey||this.keys.has('KeyV'))&&shapes[this.frame.me.book[skillIndex]])this.manual={i:skillIndex,code}
    else this.skill(skillIndex,e.ctrlKey)
    return
   }
   if(basic.includes(code)){this.skill(4+basic.indexOf(code));return}
   if(code==='Tab'){this.cycleTarget(e.shiftKey?-1:1);return}
   if(code==='KeyY'){this.cycleTarget();return}
   if(code==='KeyF'){this.send({op:'use'});return}
   if(code==='KeyG'){this.track();return}
   if(code==='KeyX'||(code==='KeyS'&&this.settings.control==='mouse')){this.release();this.send({op:'stop'});return}
   if(this.settings.control==='mouse'&&code==='KeyA'){this.send({op:'attack'});return}
   if(inputSet.has(code))this.input(true)
  })
  document.addEventListener('keyup',e=>{
   this.keys.delete(e.code)
   if(this.typing)return
   if(e.code==='Backquote')this.ui.tab=false
   if(this.modal||!this.ui.inGame)return
   if(this.manual?.code===e.code){
    const i=this.manual.i;this.manual=null;this.skill(i,true)
   }
   if(inputSet.has(e.code))this.input(true)
  })
  c.addEventListener('contextmenu',e=>e.preventDefault())
  const move=e=>{
   const box=c.getBoundingClientRect()
   const x=e.clientX-box.left,y=e.clientY-box.top
   this.pointer={x,y,seen:true}
   this.ui.mouse={x:x/this.ui.scale,y:y/this.ui.scale}
   this.ui.focusId=''
   if(this.ui.inGame)this.locate()
  }
  c.addEventListener('pointermove',e=>{move(e);if(!this.ui.inGame)return
   if(this.right&&performance.now()>this.nextPoint&&!this.hover&&!this.hotPoint&&!this.over()){
    this.nextPoint=performance.now()+107;this.walk()
   }
  })
  c.addEventListener('pointerleave',()=>{if(!this.right&&!this.holdAttack)this.ui.mouse={x:-1,y:-1}})
  c.addEventListener('pointerdown',e=>{
   if(this.modal||this.rejoining)return
   e.preventDefault();move(e)
   c.focus({preventScroll:true})
   if(e.button===0&&this.ui.click(this.ui.mouse.x,this.ui.mouse.y))return
   if(!this.ui.inGame)return
   if(this.ui.card&&!this.over()){this.ui.card=null;if(!this.hover)return}
   if(e.button===2&&this.manual){this.manual=null;return}
   if(e.button===2&&this.hover?.player&&!this.hover.foe&&this.hover.id!==this.frame.id){this.send({op:'inspect',id:this.hover.id});return}
   if(this.over())return
   c.setPointerCapture?.(e.pointerId)
   const aim=this.aim()
   if(e.altKey||e.button===1){this.send({op:'ping',...aim});return}
   const point=this.hotPoint,foe=this.hover
   if(foe&&foe.foe){this.send({op:'go',id:foe.id,pin:true,x:foe.x,y:foe.y})}
   else if(foe?.player){
    this.tapPlayer(foe,this.ui.mouse.x,this.ui.mouse.y)
   }else if(point)this.send({op:'go',point:point.id,x:point.x,y:point.y})
   else if(e.button===0&&this.keys.has('Space'))this.send({op:'attack'})
   else this.walk()
   if(e.button===0&&!point&&!foe?.player){this.holdAttack=!!foe||this.settings.control==='wasd';this.input(true)}
   // Holding either button on open ground keeps walking toward the cursor.
   // In mouse mode the left button does it all: right-dragging in a browser
   // often fires its mouse gestures (back, close tab).
   if((e.button===2||e.button===0&&this.settings.control==='mouse')&&!point&&!foe){this.right=true;this.nextPoint=performance.now()+213}
  })
  document.addEventListener('pointerup',e=>{
   if(this.pad&&e.pointerType==='touch')return
   if(e.button===2||e.button===0)this.right=false
   if(e.button===0){this.holdAttack=false;if(this.ui.inGame)this.input(true)}
  })
  c.addEventListener('pointercancel',()=>this.release())
  c.addEventListener('wheel',e=>{
   e.preventDefault()
   if(this.ui.inGame){
    const zoom=clamp(this.settings.zoom*Math.exp(clamp(e.deltaY,-100,100)*.00134),245,580)
    this.setting('zoom',zoom)
   }else if(this.ui.panel==='ranks')this.ui.rankScroll(e.deltaY)
  },{passive:false})
  window.addEventListener('blur',()=>{
   this.release()
   if(!this.online&&!this.episode&&this.ui.inGame)this.ui.open('camp')
   if(this.bells.active)this.bells.ctx.suspend().catch(()=>{})
   this.persist(true)
  })
  window.addEventListener('focus',()=>{
   if(this.bells.active)this.bells.ctx.resume().catch(()=>{})
  })
  window.addEventListener('pagehide',()=>{this.persist(true);if(this.online&&this.ws?.readyState===1)this.ws.close(1000,'page-hidden')})
  window.addEventListener('resize',()=>this.resize())
  window.addEventListener('contextmenu',e=>{if(e.target===c)e.preventDefault()})
 }
 keyIndex(code){return spellKeys(this.settings.control).findIndex(k=>'Key'+k===code)}
 over(){return this.ui.hit(this.ui.mouse.x,this.ui.mouse.y)}
 walk(){this.send({op:'go',...this.aim(true)})}
 release(){
  this.pad?.reset()
  this.keys?.clear();this.holdAttack=false;this.right=false;this.manual=null
  if(this.ui)this.ui.tab=false
  if(this.frame)this.send({op:'input',cancel:true})
  this.lastInput='';this.nextSend=0
 }
 input(force=false){
  if(!this.ui.inGame||this.rejoining)return
  const a=this.keys,k=c=>Number(a.has('Key'+c)),w=this.settings.control==='wasd'
  const mx=this.pad?.mx||(w?k('D')-k('A'):0),my=this.pad?.my||(w?k('S')-k('W'):0)
  const run=(this.pad?.run&&!this.holdAttack)||a.has('ShiftLeft')||a.has('ShiftRight'),attack=this.holdAttack
  const t=performance.now()
  const key=[mx.toFixed(2),my.toFixed(2),run,attack].join(':')
  if(!force&&key===this.lastInput&&(!mx&&!my&&!run&&!attack||t<this.nextSend))return
  this.nextSend=t+(attack?72:274);this.lastInput=key
  if(this.online&&(mx||my)&&this.pred)return   // predicted walking reports itself (wire.js drive)
  // The aim travels as ax/ay: x/y would read as a reported position.
  const aim=attack?this.aim():null
  this.send({op:'input',mx,my,run,attack,...(aim?{ax:aim.x,ay:aim.y}:{}),...this.drivePos()})
 }
 locate(){
  const f=this.frame,e=this.engine,p=this.pointer
  this.hover=null;this.hotPoint=null
  if(!p.seen||!f||!e?.zone||this.over())return
  const q=e.toMap(p.x,p.y),min=11/e.scale
  let best=999
  for(let u of f.units){
   if(u.id===f.id||u.pet||u.dead&&!u.player)continue
   let r=Math.max(u.radius*1.3,min,7)
   let lift=u.boss?r*1.16:u.elite?r*1.22:13.2
   let hit=Math.hypot((q.x-u.x)/r,(q.y-u.y+lift*.68)/Math.max(lift,11))
   if(hit<1.24&&hit<best){this.hover=u;best=hit}
  }
  if(this.hover?.foe)return
  best=Infinity
  for(let b of f.points){
   if(b.kind==='mechanism'&&!b.marked&&!b.head&&!['root','mirror1','mirror2','mirror3'].includes(b.id))continue
   const d=Math.hypot(q.x-b.x,q.y-b.y+3)
   let label= !this.ui.hidden&&Math.abs(q.x-b.x)<36/e.scale&&Math.abs(q.y-b.y+19/e.scale)<10/e.scale
   if((d<Math.max(9,min)||label)&&d<best){this.hotPoint=b;best=d;this.hover=null}
  }
 }
 cycleTarget(step=1){
  const f=this.frame
  if(!f||f.me.dead||f.locked||this.rejoining)return
  // Stable IDs, not distance order: moving enemies mustn't swap places
  // in the cycle. Selecting alone never starts a walk.
  const list=candidates(f,this.engine).sort((a,b)=>a.id-b.id)
  if(!list.length)return
  const i=list.findIndex(u=>u.id===(f.me.lock||f.me.target))
  const q=i<0?nearestEnemy(f,this.engine):list[(i+step+list.length)%list.length]
  this.send({op:'go',select:true,id:q.id,x:q.x,y:q.y})
 }
 aim(ground=false){
  if(this.pad&&!ground)return this.pad.aim()
  const p=this.frame.me,s=this.pointer
  if(!ground&&this.hover)return {x:this.hover.x,y:this.hover.y}
  if(s.seen&&this.engine?.zone&&!this.over())return this.engine.toMap(s.x,s.y)
  const enemy=this.frame.units.find(u=>u.id===p.lock&&!u.dead)
  return enemy?{x:enemy.x,y:enemy.y}:step(p,p.a,68)
 }
 /** The player drawn under a point of the map: the whole body and the name
  * above it count, not only the feet. A foe standing closer wins in a fight. */
 playerAt(at,reach=9){
  const f=this.frame,near=(u,r,up)=>Math.hypot((at.x-u.x)/Math.max(r,reach),(at.y-u.y+up)/Math.max(up*1.5,reach))
  let best=null,score=1
  for(const u of f.units){
   if(!u.player||u.foe||u.id===f.id)continue
   const s=near(u,13,u.dead?6:17)
   if(s<score){best=u;score=s}
  }
  if(!best||!f.me.fighting&&!f.boss)return best
  return f.units.some(u=>u.foe&&!u.dead&&near(u,Math.max(14,u.radius),7)<score)?null:best
 }
 /** Friends in need come first; otherwise tapping someone opens their card. */
 tapPlayer(q,x,y){
  const mate=this.frame.peers.some(m=>m.id===q.id)
  if(q.dead||mate&&(this.frame.me.fighting||this.frame.boss))return this.ally(q.id)
  this.openCard({id:q.id,name:q.name,hero:q.kind,lv:q.lv,bot:q.bot},x,y)
 }
 openCard(who,x=this.ui.W/2,y=this.ui.H/2){
  if(!who.id||who.id===this.frame?.id)return
  this.cue('tap')
  this.ui.card={...who,x,y,info:null}
  if(this.online)this.send({op:'card',id:who.id})
 }
 ally(id){
  const q=this.frame.units.find(q=>q.id===id)
  if(!q)return
  if(q.dead){this.send({op:'go',point:id,x:q.x,y:q.y});return}
  this.allyId=this.allyId===id?0:id
  this.ui.notice(this.allyId?'辅助目标  ·  '+q.name:'取消辅助目标')
 }
 /** Take up a commission or bounty: the server makes it the objective, and
  * the frame that shows it starts the walk (client.js receive). */
 follow(id){
  this.send({op:'quest',id});this.following={id,until:performance.now()+2500};this.ui.close()
 }
 /** What a townsperson does for you, opened by walking up to them. */
 service(m){
  const u=this.ui
  if(this.pad&&(m.which==='vault'||m.which==='bag')){
   if(u.panel!=='bag')u.open('bag')
   openArmory(u,m.which==='vault'?2:m.service==='smith'||m.service==='reforge'?3:1,undefined,m.service==='reforge'?1:0)
  }else if(m.which==='vault'){if(u.panel!=='bag')u.open('bag');u.inv.page=1;u.inv.uid=null}
  else u.open(m.which)
 }
 track(){
  const f=this.frame,g=f.objective
  if(f.me.dead){this.send({op:'use'});return}
  if(f.clear){this.ui.open('victory');return}
  if(g.tale){offerTale(this.ui,taleOf(g.tale));return}
  if(g.x==null){
   if(g.open){this.ui.open(g.open);return}
   if(g.zone!==f.zone){this.ui.open('map');this.ui.mapAt=g.zone}
   else this.ui.notice(g.hint)
   return
  }
  this.send({op:'go',x:g.x,y:g.y,...typeof g.id==='string'?{point:g.id}:Number.isInteger(g.id)?{id:g.id}:{}})
 }
 skill(i,manual=false){
  if(!this.ui.inGame||this.rejoining)return
  const f=this.frame,me=f.me
  if(me.dead)return
  let aim=this.pad&&i===4?step(me,me.a,68):this.aim()
  if(i<4){
   const key=me.book[i]
   if((me.cd[key]||0)>f.t+.20)return
   if(['H04W','H04E','H05W','H05E','H10W','H11W','H13E','H04X','H10X','H11X'].includes(key)&&!manual&&this.allyId&&this.hover?.player!==true){
    const q=f.units.find(q=>q.id===this.allyId&&!q.dead)
    if(q)aim={x:q.x,y:q.y}
   }
   this.send({op:'cast',i,...aim,manual,buffer:true,...(me.kind||me.model)===7&&this.shownAt?{seen:this.shownAt}:{}})
  }else if(i===4)this.send({op:'roll',...aim})
  else this.send({op:i===5?'potion':'extra'})
 }
 preview(){
  if(!this.manual)return null
  const p=this.frame.me,aim=this.aim(),shape=shapes[p.book[this.manual.i]]
  if(!shape)return null
  const [type,len,width,angle]=shape,range=len*U
  return {type,range,r:width*U,angle,...dst(p,aim)>range?step(p,dir(p,aim),range):aim}
 }
}
