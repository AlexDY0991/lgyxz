import {castView} from './cast-view.js'
import {spotlight} from './spotlight.js'
import {forceWinter} from './season.js'
import {speak,firstTongue} from './tongue.js'
import {openArmory} from './ui/armory.js'
import {struck} from './ui/anvil.js'
import {touchHint} from './touch.js'
import {staged} from './reels.js'
import {arrive,taleOf} from './tales/list.js'
import {offerTale} from './ui/nightdoor.js'
import {Wire} from './wire.js'
import {UI} from './ui/ui.js'
import {Media,Base} from './ui/base.js'
import {Buzz,strained,warningTime} from './impact.js'
// Keep WebGL and models off the path to the first interactive title frame.
// The dungeons, the outlying fields and the caves (lands.js) come with it.
const theatre=()=>Promise.all([import('./terrain.js'),import('./lands.js')]).then(([t])=>t)
import {zones} from './world.js'
import {clamp,dst,lerp,frameDt} from './core.js'
const $=id=>document.getElementById(id)
/** The films: on first setting foot in a place, and after a dungeon's last fight. */
const before={40:'ebb',43:'watch',47:'keeper',52:'snow',53:'dune',56:'inn',60:'mute',63:'peddler',67:'sands'},after={47:'dawn',60:'thaw',67:'eighth'}
function startup(percent){
 const bar=$('startup')
 if(!bar)return
 bar.setAttribute('aria-valuenow',percent)
 $('startup-fill').style.width=$('startup-value').textContent=percent+'%'
}
export class Client extends Wire {
 constructor(){
  super()
  this.mobile=!!globalThis.LONGGE_MOBILE||matchMedia('(pointer: coarse)').matches&&Math.min(innerWidth,innerHeight)<620
  if(this.mobile){
   this.settings.control='wasd'
   document.body.classList.add('handheld')
   if(globalThis.LONGGE_MOBILE)document.body.classList.add('ios-app')
   const viewport=window.visualViewport
   const keyboard=()=>{
    const height=viewport?.height||innerHeight,top=viewport?.offsetTop||0
    document.body.style.setProperty('--vh',height+'px')
    document.body.style.setProperty('--top',top+'px')
    document.body.classList.toggle('key-open',height<innerHeight*.79||height<280)
    const input=document.activeElement
    if(input?.tagName==='INPUT'&&input.closest('#dialog'))input.scrollIntoView({block:'nearest'})
   }
   viewport?.addEventListener('resize',keyboard)
   viewport?.addEventListener('scroll',keyboard)
   keyboard()
  }
  this.assets=new Media();this.lang=firstTongue(this.vault.get('lang'),this.who||this.vault.roster().length)
  this.ui=new UI(this,$('ui'),this.assets)
  this.ec=0;this.revision=0;this.dirty=false;this.queue=[];this.buzz=new Buzz()
  this.frame=null;this.previous=null;this.ui.trail=[];this.drawing=false
 }
 resize(){
  const w=window.innerWidth,h=window.innerHeight,dpr=devicePixelRatio||1
  this.ui.resize(w,h,dpr,this.mobile?getComputedStyle(document.body):null)
  this.engine?.resize(w,h,dpr,this.settings.quality);this.demoWidth()
  this.lastPaint=0
 }
 async start(){
  this.resize();this.listen();startup(85)
  await Promise.all([this.assets.start(),this.lang==='en'&&Promise.race([speak('en',Base).catch(()=>{}),new Promise(r=>setTimeout(r,8000))])])
  // A first-time English player becomes a returning player after sign-up.
  // Remember that choice before the legacy Chinese save default can take over.
  if(this.lang==='en'&&!this.vault.get('lang'))this.vault.put('lang','en')
  this.ready=true;this.ui.present('home')
  if(globalThis.LONGGE_MOBILE){
   globalThis.longgeAtTitle=()=>this.ui.screen==='home'&&!this.modal&&!this.ui.panel&&!this.online&&!this.watching
  }
  startup(100)
  $('loading').hidden=true
  this.startLoop()
  // Somebody with an account is about to play: fetch the 3D view meanwhile.
  if(this.net&&this.who)setTimeout(()=>theatre().catch(()=>{}),900)
  // Nobody to connect to: the game itself runs here.
  if(!this.net)this.practice().catch(()=>{})
  if(location.hash.startsWith('#demo='))this.rehearse(location.hash.slice(6))
  if(this.vault.unreadable.length)this.ui.notice('浏览器存档不可用，请用导入与导出功能保留进度。')
  $('stage').addEventListener('webglcontextlost',e=>{
   e.preventDefault();this.persist(true);this.home()
   this.error('显卡环境中断。已保留进度，请刷新浏览器或降低画质后重试。')
  })
 }
 // A lobby connection can remain open. Until the exercise ends we never
 // send play, assign this.actor or attach the temporary Game to this.world.
 async firstChime(row){
  if(this.demo||this.actor||this.inWorld||this.watching)return
  const revision=++this.revision
  this.ui.present('loading')
  try{
   const {FirstChime,drawChime}=await this.practice()
   if(this.revision!==revision)return
   const d=this.demo=new FirstChime(row?.hero||this.vault.get('firstChime'),this.settings.motion)
   d.draw=drawChime;d.row=row
   if(this.settings.sound&&d.voice)this.bells.tracks?.buffer(d.voice[0])
   this.playTime=0
   this.receive(d.advance(0))
  }catch(e){
   if(this.revision!==revision)return
   console.warn('first chime',e);this.demo=null;this.leaveWorld()
   if(row)this.enterRow(row)
   else{this.home();this.ui.notice('没有打开，请检查网络后再试。')}
  }
 }
 /** A playable story (src/episode.js) in a world of its own. An open lobby
  * connection waits meanwhile: nothing is sent, and the character, bag and
  * vault are never touched. */
 async story(id='opening',row=null){
  if(this.demo||this.episode||this.actor||this.inWorld||this.watching)return
  const revision=++this.revision
  this.ui.present('loading')
  try{
   const {Episode,drawStory}=await this.practice()
   if(this.revision!==revision)return
   const e=new Episode(id,row?.hero||this.vault.get('firstChime')||1,{name:row?.name,look:row?.look||0,motion:this.settings.motion,control:this.settings.control})
   e.draw=v=>drawStory(v,e);e.row=row
   for(const b of new Set(['bust'+e.hero,...e.tale.art||[]])){this.ui.media.load(b);if(/^npc/.test(b))this.ui.media.load('folk'+b.slice(3))}
   this.episode=e;this.lobby=this.online;this.online=false
   this.world=e;this.actor=e.actor;this.playTime=0;this.ec=0
   this.receive(e.snapshot(e.actor));e.flush()
  }catch(err){
   if(this.revision!==revision)return
   console.warn('story',err);this.endEpisode()
   if(row)this.enterRow(row)
   else{this.home();this.ui.notice('没有打开，请检查网络后再试。')}
  }
 }
 /** English chapter line, if this sentence has one. Stage directions stay quiet. */
 hearStory(){
  const e=this.episode,tracks=this.bells?.tracks
  if(!e||!tracks)return
  const key=this.settings.sound&&e.lines?.[e.line]?.voice||''
  const stamp=key?(e.said||0)+':'+e.line+':'+key:''
  if(stamp===this.storyHeard)return
  this.storyHeard=stamp
  if(key)tracks.speak(key)
  else if(String(tracks.line).startsWith('ch1_'))tracks.speak('')
 }
 /** Back to where the story was opened from. */
 finishStory(){
  const e=this.episode;if(!e)return
  if(e.row&&!this.scout&&e.id==='opening')this.vault.put('firstChime',e.row.hero||e.hero)
  // Played to its end: the character is paid on the next step into the world.
  if(e.row)this[e.ending?'taleDone':'taleSkip']=e.id
  this.endEpisode()
  if(!e.row)return this.ui.present('home')
  // The lobby may have dropped while the story ran: knock again, then enter.
  if(this.net&&this.ws?.readyState!==1){this.enterNext=e.row.slot;return this.connect()}
  this.enterRow(e.row)
 }
 /** From the world into a story: leave, play, and come back to the same place. */
 playTale(id){
  const f=this.ui.frame,p=this.ui.profile;if(!f||this.episode)return
  if(zones[f.zone].dungeon||zones[f.zone].arena||f.duel||f.party?.launch)return this.ui.notice('先离开副本，再打开故事')
  this.taleNext={id,slot:this.slotNow??this.slot,look:this.actor?.look??f.me.livery??0}
  this.ui.close()
  if(this.online)return this.send({op:'unplay'})
  this.persist(true);this.leaveWorld();this.openTale(this.vault.roster())
 }
 /** The list of characters has come back: straight on into the story. */
 openTale(list){
  const t=this.taleNext;this.taleNext=null;const row=t&&list?.find(r=>r.slot===t.slot)
  if(!row)return false
  this.story(t.id,{...row,look:t.look});return true
 }
 endEpisode(){
  if(!this.episode)return
  if(String(this.bells?.tracks?.line||'').startsWith('ch1_'))this.bells.tracks.speak('')
  this.storyHeard=''
  this.episode=null;this.leaveWorld()
  this.online=!!this.lobby;this.lobby=false
 }
 finishChime(){
  const d=this.demo
  if(!d?.draw)return
  if(d.row&&!this.scout)this.vault.put('firstChime',d.hero)
  this.demo=null;this.leaveWorld()
  if(d.row)this.enterRow(d.row)
  else this.ui.present('home')
 }
 rehearse(key='H01R'){
  if(!staged(key))return
  if(!this.demo&&(this.online||this.actor))return
  if(this.demo){if(!this.demo.draw){this.demo.reset(key);this.resetReel()}return}
  const wait=this.revision
  this.practice().then(({Playbill})=>{
   if(this.demo||this.online||this.actor||wait!==this.revision)return
   this.demo=new Playbill(key)
   this.ui.refresh();this.ui.notes=[];this.playTime=0
   this.receive(this.demo.advance(0))
   this.demoHash()
  },()=>this.error('没有打开，请检查网络后再试。'))
 }
 /** The game without a server (src/practice.js), fetched once. */
 async practice(){if(!this.sim){await import('./lands.js');this.sim=await import('./practice.js')}return this.sim}
 /** 中文 / English, at once and without leaving the world. */
 async language(to){
  this.lang=to;this.vault.put('lang',to)
  try{await speak(to,Base)}catch{this.lang='zh';this.ui.notice('英文没有下载成功，请检查网络后再试')}
 }
 demoWidth(){
  const e=this.engine
  if(this.demo&&e)e.targetWidth=this.demo.width*Math.max(1,e.W/e.H/1.79)
 }
 demoHash(){
  try{history.replaceState(null,'',location.pathname+location.search+(this.demo?'#demo='+this.demo.key:''))}catch{}
 }
 resetReel(){
  this.queue=[];this.ec=0;this.previous=null
  this.frame=this.ui.frame=this.demo.advance(0)
  this.ui.profile=this.frame.data
  if(this.engine?.zone){this.engine.detail.reset(this.engine.zone);this.demoWidth()}
  this.demoHash()
 }
 demoKey(code){
  if(this.demo.draw){
   if(code==='Escape'||code==='Enter'&&this.demo.phase==='done')return this.finishChime()
   if(!this.loading)this.demo.command(code)
   return
  }
  if(code==='Escape'){this.home();return}
  if(this.loading)return
  const d=this.demo,old=d.world
  d.command(code)
  if(d.world!==old)this.resetReel()
 }
 home(){
  this.persist(true);this.endEpisode()
  if(this.demo){this.demo=null;this.demoHash()}
  this.closeConnection()
  this.leaveWorld()
  this.ui.present('home');this.playTime=0
 }
 /** Drop the character being played, keeping any connection open. */
 leaveWorld(){
  if(this.typing)this.closeChat()
  this.partyChat=false
  if(this.chatLog){this.chatLog=[];this.bubbles.clear();$('chatline').value='';this.renderChat()}
  if(this.friendsOpen)this.closeModal()
  this.friendData=null;this.friendAlerts=0
  this.actor=null;this.world=null;this.ui.profile=null;this.ui.frame=null;this.justJoined=null
  this.revision++;this.frame=null;this.previous=null;this.loading=false;this.queue=[]
  this.pred=null;this.snaps=null;this.ui.notes=[];this.ui.tab=false;this.dirty=false
 }
 /** Offline play: one of this browser's characters, with the shared warehouse. */
 enter(slot){
  const p=this.vault.heroes[slot]
  if(!p)return
  if(!this.sim){
   const wait=++this.revision;this.ui.present('loading')
   this.practice().then(()=>{if(wait===this.revision&&!this.online)this.enter(slot)},()=>{if(wait===this.revision){this.home();this.error('没有打开，请检查网络后再试。')}})
   return
  }
  this.slot=slot;this.playTime=0;this.online=false;this.dirty=false;this.ec=0;this.world=new this.sim.Game({preview:this.scout})
  this.world.names={taken:name=>this.vault.heroes.some((h,i)=>h&&i!==slot&&String(h.name).toLowerCase()===name.toLowerCase())}
  arrive(p,this.taleDone)
  this.actor=this.world.join(p)
  this.vault.bank.v||=0;this.actor.bank=this.vault.bank;this.bankSaved=this.vault.bank.v
  this.actor.savedAt=0;this.savedVersion=-1;this.lastSave=0
  this.receive(this.world.snapshot(this.actor));this.world.flush();this.persist(true)
 }
 persist(force=false){
  const p=this.actor
  if(!this.world||!p||this.online||this.episode)return
  const d=p.data
  if(force||d.v!==this.savedVersion||this.world.time-this.lastSave>=5){
   this.world.savePosition(p)
   let ok=this.vault.saveHero(this.slot,d)
   if(p.bank&&p.bank.v!==this.bankSaved){ok=this.vault.saveBank()&&ok;this.bankSaved=p.bank.v}
   if(!ok&&!this.warned){
    this.warned=true
    this.ui.notice('自动保存不可用，请在 Esc 菜单导出进度。')
   }
   this.savedVersion=d.v;this.lastSave=this.world.time
  }
 }
 receive(f){
  const last=this.frame,u=this.ui
  if(this.mobile){
   if(f.objective)f.objective.hint=touchHint(f.objective.hint)
   if(f.advice)f.advice=touchHint(f.advice)
  }
  const scene=!last||last.zone!==f.zone||last.scene!==f.scene||f.mail.some(m=>m.kind==='arrive')
  this.previous=scene?null:last
  this.arrived=performance.now()
  if(this.online&&!this.demo)this.remember(f,scene)
  this.frame=u.frame=f
  if(f.data){u.profile=f.data;u.bank=f.bank}
  if(f.duel&&f.duel.start!==last?.duel?.start){u.duelEnd=null;u.card=null;if(u.panel)u.close()}
  if(f.trade&&!last?.trade)u.open('trade')
  else if(!f.trade&&u.panel==='trade')u.close()
  if(scene){
   this.allyId=0;this.queue=[];this.engine?.stones?.reset();this.swap(f)
  }
  this.queue.push(...f.events)
  if(this.queue.length>160)this.queue.splice(0,this.queue.length-160)
  if(!this.loading&&this.justJoined){this.ui.notice(this.justJoined);this.justJoined=null}
  if(!this.loading&&this.taleDone&&!this.episode){const id=this.taleDone;this.taleDone=null;this.send({op:'tale',id})}
  if(!this.loading&&this.taleSkip&&!this.episode){const id=this.taleSkip;this.taleSkip=null;this.send({op:'tale',id,skip:true})}
  for(let m of f.mail){
   if(m.kind==='note')u.notice(this.mobile?touchHint(m.text):m.text,m.icon,m.mode,m.materials)
   else if(m.kind==='forge')struck(u,m)
   else if(m.kind==='victory'){
    this.winAt=m.result.training?performance.now()+975:0;this.cue('victory')
   }
   else if(m.kind==='open'){u.bellsTold=null;this.service(m)}
   else if(m.kind==='bells'){u.bellsTold=m.result;u.bellAt=undefined;if(u.panel!=='bells')u.open('bells');this.cue('victory')}
   else if(m.kind==='peek'){u.peek=m.data;if(u.panel!=='sheet')u.open('sheet');else if(this.pad)openArmory(u,0)}
   else if(m.kind==='duel'){u.duelEnd={...m,at:u.time};if(u.panel)u.close();this.cue(m.win?'victory':'shatter')}
   else if(m.kind==='story'){u.storyAt=m;u.open('story')}
   else if(m.kind==='tale')offerTale(u,taleOf(m.id),m.say)
  }
  if(this.following){
   const w=this.following
   if(f.objective?.src===w.id){this.following=null;this.track()}
   else if(performance.now()>w.until)this.following=null
  }
  if(f.me.dead&&u.panel&&!this.online&&u.panel!=='confirm')u.close()
  if(f.prep&&!last?.prep)this.cue('ping')
  // The last film waits for the dice, or for whoever leaves before them.
  if(f.clear&&after[f.zone]&&!scene&&!last.clear){this.coda=performance.now()+2400;this.last=after[f.zone]}
  if(this.coda&&performance.now()>this.coda&&!f.rolls?.length&&!this.loading){this.coda=0;this.tale(this.last)}
 }
 async swap(f){
  const key=++this.revision
  this.loading=true;this.winAt=0;this.ec=0;this.queue=[];
  this.ui.present('loading');this.ui.notes=[]
  const film=this.coda?this.last:before[f.zone];this.coda=0
  await this.tale(film);if(key!==this.revision)return
  // These are stage weights, not a timer. Ignore callbacks from a zone
  // that was replaced by a teleport or disconnect.
  const progress=value=>{
   if(key===this.revision)this.ui.loadPercent=Math.max(this.ui.loadPercent,Math.round(value))
  }
  progress(10)
  try{
   await this.stage();if(key!==this.revision)return
   this.engine.targetWidth=this.settings.zoom;this.demoWidth()
   progress(30);this.wantedZone=zones[f.zone]
   await this.engine.setZone(this.wantedZone,f.me,fraction=>progress(30+fraction*65))
   if(key!==this.revision)return
   await this.engine.settle(this.frame,this.frame.me,()=>key===this.revision)
   if(key!==this.revision)return
   progress(100)
   this.ui.draw(this.clock)
   await new Promise(resolve=>requestAnimationFrame(resolve))
   if(key!==this.revision)return
   this.loading=false;this.playTime=0;this.ec=0;this.ui.present('play')
   this.lastTick=performance.now()
   this.paint(this.lastTick,.016,true)
   if(this.justJoined){this.ui.notice(this.justJoined);this.justJoined=null}
  }catch(e){
   if(key!==this.revision)return
   console.error('Unable to load scene',e)
   this.home()
   this.error('无法载入场景。请在启用硬件加速的新版浏览器中打开，确认支持 WebGL 2 并检查游戏资源。')
  }
 }
 async stage(){
  if(this.engine)return
  const {Theatre,rangedCue,gloom}=await theatre()
  this.bells.ranged=rangedCue;this.gloom=gloom
  if(!this.engine){this.engine=new Theatre($('stage'),$('weather'));this.resize()}
 }
 /** Whoever is picked on the character list gets their map and body ready in
  * the background, half a second after the finger rests. */
 prime(now){
  const u=this.ui,row=u.screen==='roster'&&!this.watching&&u.rosterList?.[u.pickRow],key=row?row.hero+'.'+row.zone:''
  if(key!==this.primed){this.primed=key;this.primeAt=now+450;return}
  if(!key||now<this.primeAt)return
  this.primeAt=1/0
  const on=()=>this.primed===key&&!this.frame
  this.stage().then(()=>on()&&zones[row.zone]&&this.engine.rehearse(zones[row.zone],row.hero,on)).catch(e=>console.warn('prime',e))
 }
 simulate(dt){
  const u=this.ui
  if(this.demo&&!this.loading){
   const d=this.demo
   if(d.paused||document.hidden)return
   if(!d.draw&&d.time>=d.duration){d.reset();this.resetReel()}
   this.receive(d.advance(dt*d.slow));return
  }
  if(!this.frame||!this.world||this.loading)return
  this.ec+=u.paused?0:dt*(this.episode?.slow||1)
  let n=0
  while(this.ec>=frameDt&&n<7){this.ec-=frameDt;n++;this.world.tick()}
  if(this.episode)this.hearStory()
  if(n||this.dirty){
   this.dirty=false
   const f=this.world.snapshot(this.actor,this.actor.data.v!==this.savedVersion)
   this.receive(f)
   this.world.flush()
   this.persist()
  }
 }
 paint(now,dt,snap=false){
  const e=this.engine,u=this.ui
  if(!this.frame||!e||this.loading||u.screen!=='play')return
  if(!this.demo)this.drive(Math.min(dt,.25))
  this.fps=this.fps?this.fps*.95+.05/Math.max(dt,.001):60
  const f=this.demo?this.frame:this.interpolated(now)
  this.shownAt=f.t
  if(this.qa)this.qa.push({t:now,x:f.me.x,y:f.me.y,lx:this.frame.me.x,pose:this.frame.me.pose,act:!!this.pred?.active,others:f.units.filter(u=>u.player&&u.id!==f.me.id).map(u=>[u.id,u.x,u.y])})
  const p=f.me,b=f.boss&&f.units.find(q=>q.id===f.boss)
  const detail=e.detail,opts=this.settings
  // Use the newest snapshot for warnings. Unit interpolation runs behind it.
  detail.liveTime=this.online&&!this.demo&&!this.legacyNet&&!this.rejoining&&Number.isFinite(this.clockOff)
   ?warningTime(this.frame.t,now,this.clockOff,this.latency):null
  detail.mobile=this.mobile
  detail.hidden=this.demo?this.demo.clean:u.hidden;detail.reduced=!opts.motion;detail.hideText=!opts.numbers;detail.hideNames=!opts.names||!!(opts.motion&&this.demo?.focus?.near);detail.focusRing=opts.ring
  e.shake=opts.motion;e.strained=strained(e.strained,this.fps)
  if(u.inGame)this.locate()
  detail.hover=u.inGame&&this.hover?.id;detail.hotPoint=u.inGame&&this.hotPoint?.id
  detail.preview=this.preview()
  const focus={x:p.x,y:p.y}
  if(b&&!p.dead){
   focus.dx=clamp((b.x-p.x)*.25,-32,32)
   focus.dy=clamp((b.y-p.y)*.26,-25,25)
   // A phone is low: the bars at the top would cover a tall boss's head. Look
   // further up when it stands above.
   if(this.mobile)focus.dy=clamp((b.y-p.y)*.5-12,-44,25)
  }else if(p.dead){
   const up=f.units.filter(u=>u.player&&!u.dead&&!u.foe),mate=up.find(u=>u.id===this.allyId)||up[0]
   if(mate){focus.x=mate.x;focus.y=mate.y}
  }
  const moving=this.settings.control==='wasd'&&['KeyW','KeyA','KeyS','KeyD'].some(code=>this.keys.has(code))
  const busy=!opts.motion||this.demo||!u.inGame||document.hidden||this.rejoining||this.typing||moving||
   this.pad?.moveId!=null||this.pad?.attackId!=null||this.pad?.cast||this.holdAttack||this.manual||this.right
  const shot=this.demo?{}:spotlight(this.spot??={},f,this.queue,now,focus,{motion:opts.motion,busy})
  u.beat=this.spot?.beat
  this.gloom?.(f,zones[f.zone],now/1000)
  if(shot.tone){f.tone=shot.tone;f.mood=true}else if(f.mood)f.tone=f.mood=undefined
  focus.busy=!!busy
  focus.near=shot.near||castView(this.castView,f,this.queue,now,busy)
  e.stones.step(this.frame,this.queue,this.bells,now,!u.paused&&!document.hidden&&!this.rejoining,u.beat)
  for(let event of this.queue){
   const stone=e.stones.handled.has(event)
   if(!stone)e.event(event)
   if(event.type==='cast'&&/^H\d\dR$/.test(event.key)&&!f.units.some(q=>q.id===event.source&&q.foe))(u.cuts??=[]).push({hero:+event.key.slice(1,3),key:event.key,mine:event.source===p.id,name:f.units.find(q=>q.id===event.source)?.name,at:now,zone:f.zone,small:!!(f.boss||f.threats?.length)})
   if(!u.paused&&!document.hidden){
    const factor=clamp(1-dst(event,p)/240,0,1)
    if(factor>.02){
     if(!stone)this.bells.cue(event.type,factor,event,event.source===p.id)
     if(event.type==='hit'&&event.source===p.id)e.strikeSound(event,this.bells,factor)
    }
    if(this.mobile&&opts.haptic&&(!this.demo||this.demo.draw))this.buzz.feel(event,p.id)
   }
  }
  for(const event of shot.fx||[])e.event(event)
  this.queue=[]
  if(!u.paused||snap||now-this.lastPaint>160||!this.lastPaint){
   const eye=this.episode?.eye;if(eye){focus.x=eye.x;focus.y=eye.y;focus.dx=focus.dy=0;focus.near=eye}
   e.draw(f,this.demo?.focus||focus,u.paused?0:dt*(this.demo?.slow||this.episode?.slow||shot.slow||1),snap)
   this.lastPaint=now
  }
 }
 /** A fault while drawing costs the player that page or that one picture, not
  * the game. Only a fault that keeps coming back stops it. The server keeps the
  * text of the first one, so it can be mended. */
 stumble(e,now){
  const u=this.ui,list=this.stumbles=(this.stumbles||[]).filter(t=>now-t<4000)
  console.error(e)
  if(!list.length&&this.online&&this.ws?.readyState===1)this.send({op:'oops',text:String(e?.stack||e).slice(0,600)})
  list.push(now)
  if(list.length>=12){
   this.drawing=false;this.persist(true)
   fatal('游戏出现意外。请刷新页面读取进度。'+(e?.message||''));return false
  }
  // Sizing the canvas again throws away whatever the fault left half set.
  this.resize()
  if(u.panel){u.close();u.notice('这一页出了点问题，已经关上了')}
  return true
 }
 startLoop(){
  if(this.drawing)return
  this.drawing=true;this.lastTick=0;this.lastPaint=0;this.clock=0
  const loop=now=>{
   if(!this.drawing)return
   const u=this.ui
   // A film covers everything: leave the phone's strength to it.
   if(this.watching){this.lastTick=now;requestAnimationFrame(loop);return}
   if(now-this.lastTick<(u.inGame?this.settings.saver?30:6:u.screen==='loading'||u.paused||this.modal?25:17)){requestAnimationFrame(loop);return}
   const dt=Math.max(0,Math.min(.21,(now-(this.lastTick||now))/1000))
   this.lastTick=now;this.clock+=dt
   try{
    if(u.inGame){this.playTime+=dt;this.input()}
    this.simulate(dt);this.prime(now)
    if(this.winAt&&now>=this.winAt&&this.frame?.rewards){
     this.winAt=0;u.close();u.open('victory')
    }
    this.paint(now,dt)
    this.bells.tick(this.frame,u.paused||!u.inGame,zones[this.frame?.zone],u)
    u.draw(this.clock)
    if(globalThis.LONGGE_MOBILE&&!globalThis.LONGGE_READY)globalThis.LONGGE_READY=true
    u.canvas.style.cursor=u.moused||u.inGame&&(this.hover||this.hotPoint)?'pointer':u.inGame&&this.manual?'crosshair':'default'
   }catch(e){if(!this.stumble(e,now))return}
   requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
 }
}
function fatal(text){
 if($('startup'))$('startup').hidden=true
 $('loading').dataset.boot='error'
 $('loading').hidden=false;$('loadline').textContent=text
}
export async function boot(){
 const version=document.querySelector('meta[name="longge-build"]')?.content
 $('loading').dataset.boot='loading'
 const game=new Client(),en=game.lang==='en'
 if(en){
  $('loading').querySelector('h1').textContent='The Thirteenth Chime'
  $('loadline').textContent='Lighting the harbor lamps'
  $('startup')?.setAttribute('aria-label','Loading progress')
 }
 if(version&&version!==globalThis.CHIME_BUILD)return fatal(en?'Version sync failed. Please refresh the game.':'版本同步失败，请刷新游戏。')
 // ?isles shows the regions built for levels that are not open yet, offline.
 game.scout=/[?&]isles\b/.test(location.search)
const xmas=location.search.match(/[?&]xmas(=0)?\b/)
if(xmas)forceWinter(!xmas[1])
 // ?qa records drawn positions for the latency test (qa/latency.mjs).
 if(/[?&]qa\b/.test(location.search)){game.qa=[];globalThis.qaGame=game;game.legacyNet=/[?&]legacy\b/.test(location.search)}
 try{await game.start()}catch(e){console.error(e);fatal(en?'The game could not be opened. '+e.message:'未能打开游戏。'+e.message)}
 // ?film (or ?film=ebb and so on) opens a film at once, for a look.
 const film=location.search.match(/[?&]film\b=?(\w*)/)
 if(film){
  const reels=await import('./showreel.js')
  const loud=game.settings.sound;game.bells.enable(false)
  reels.screen(reels[film[1]||'prologue'],{sound:loud}).then(how=>{game.film=how;game.bells.enable(game.settings.sound)})
 }
 return game
}
