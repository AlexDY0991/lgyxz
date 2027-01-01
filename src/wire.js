import {Controls} from './controls.js'
import {zones,nav} from './world.js'
import {clamp,lerp,dst,S,PROTOCOL} from './core.js'
// Online rendering runs this far behind the freshest snapshot so that late
// packets still have a neighbour to blend towards: a little on a steady line,
// more on one that comes in fits and starts.
const BUFFER=.1,DEEPEST=.4
// Pauses before the second, third and fourth try to get in.
const KNOCKS=[900,2500,5000]
// Skills that carry the caster somewhere (combat.js impel/rush): treated like a roll.
const movers=new Set(['H01E','K01E','K01R','H02E','H03E','H03R','H06E','H11E','H12E','H12R','H03X','H09E','K09E','H08X','K08E','K07E','F02','B01'])
const ramp=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
export class Wire extends Controls {
 /** Open the world connection: log in, receive the account's characters,
  * then enter with one of them. A dropped link resumes the same character. */
 connect(retry=false){
  const key=this.vault.get('credential')
  if(!key)return this.account()
  if(!retry){
   this.ui.present('loading')
   this.wantedZone=null;this.playTime=0;this.online=true;this.inWorld=false
   this.started=performance.now();this.rejoining=false;this.seq=0;this.knocks=0;this.ui.loadNote=''
  }
  if(!this.online)return
  clearTimeout(this.resumeTimer)
  const ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/chime')
  let accepted=false,sentAt=null,nextPing=0
  // close() on a socket that never opened can take a while to report back.
  const timer=setTimeout(()=>{if(!accepted&&ws===this.ws){ws.close();ws.onclose()}},9000)
  ws.onopen=()=>{
   if(!this.online||ws!==this.ws)return ws.close()
   ws.send(JSON.stringify({op:'hello',version:PROTOCOL,key,...(retry&&this.inWorld?{resume:true}:{})}))
  }
  ws.onmessage=e=>{
   if(ws!==this.ws||!this.online)return
   let m
   try{m=JSON.parse(e.data)}catch{return}
   if(m.type==='roster'){
    this.ui.loadNote='';accepted=true;clearTimeout(timer)
    const wasIn=this.inWorld
    this.rejoining=false;this.inWorld=false;this.seq=0
    if(wasIn){this.leaveWorld();if(retry)this.ui.notice('连接中断，角色已安全保存')}
    this.showRoster(m.list,m.made)
    if(this.taleNext&&this.openTale(m.list))return
    // Coming back from a story whose line had dropped (client.js finishStory).
    const next=this.enterNext;this.enterNext=undefined
    if(next!==undefined&&m.list?.some(r=>r.slot===next))this.enterRow({slot:next})
   }else if(m.type==='lobby'){
    if(this.modal)this.say(m.text);else this.ui.notice(m.text)
    if(!this.inWorld&&this.ui.screen==='loading')this.showRoster(this.roster||[])
   }else if(m.type==='welcome'){
    this.engine?.stones?.reset()
    accepted=true;clearTimeout(timer)
    sentAt=null;nextPing=0;this.latency=0;this.pings=[]
    if(m.tag)import('./shop.js').then(s=>s.welcome(this,m.tag)).catch(()=>{})
    this.roomBase=m.base||'';this.rejoining=false;this.inWorld=true;this.seq=0
    this.justJoined=m.resumed?'已重新连接':'欢迎，'+m.name
    if(this.modal)this.closeModal()
    if(location.hash)history.replaceState(null,'',location.pathname+location.search)
   }else if(m.type==='frame'){
    this.receive(m.frame)
    // Never time login, character selection or the initial WebGL setup.
    // Only one request at a time: a delayed pong still belongs to its ping.
    const now=performance.now()
    if(sentAt===null&&now>=nextPing&&!this.loading&&!document.hidden){
     sentAt=now;this.send({op:'pingTime',...this.latency?{ms:this.latency,slack:Math.round((this.slack||0)*1000),fps:Math.round(this.fps||0)}:{}})
    }
   }else if(m.type==='pong'&&sentAt!==null){
    const now=performance.now(),rtt=now-sentAt
    sentAt=null
    if(document.hidden||!this.inWorld)return
    const pings=this.pings=[...this.pings.slice(-2),rtt]
    this.latency=Math.max(1,Math.round(pings.length<3?rtt:[...pings].sort((a,b)=>a-b)[1]))
    nextPing=now+2000
   }
   else if(m.type==='ranks'){this.ranks={...m,got:Date.now()}}
   else if(m.type==='market')this.market=m
   else if(m.type==='sky')this.sky=m
   else if(this.social(m)){}
   else if(m.type==='error'){
    this.home()
    this.error(m.text||'暂时无法进入游戏，请稍后再试。')
   }
  }
  ws.onerror=()=>{}
  ws.onclose=()=>{
   clearTimeout(timer)
   if(!this.online||ws!==this.ws)return
   ws.onclose=null
   if(!accepted&&!this.inWorld){
    // A server that restarts or a phone between networks answers again within
    // seconds: knock a few times before calling it a failure.
    const wait=KNOCKS[this.knocks++]
    if(wait){
     this.ws=null;this.ui.loadNote='没有连上，正在重试  '+this.knocks+' / '+KNOCKS.length
     this.resumeTimer=setTimeout(()=>this.connect(true),wait);return
    }
    this.unreachable();return
   }
   if(!this.inWorld){this.home();this.ui.notice('与服务器的连接已断开');return}
   if(!this.rejoining){this.cutAt=performance.now();this.rejoining=true;this.release()}
   if(performance.now()-this.cutAt>58000){
    this.home();this.error('超过重连期限，已返回标题。重新进入会读取上次保存的进度。');return
   }
   this.resumeTimer=setTimeout(()=>this.connect(true),Math.min(4000,680+this.seq++*490))
  }
 }
 /** Says which part is down: this phone's network, the server, or only the
  * live connection, and offers to try again. */
 async unreachable(){
  this.home()
  const mine=this.troubled={}
  let up=false
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),5000)
  try{up=(await fetch('/?ping='+Date.now(),{method:'HEAD',cache:'no-store',signal:stop.signal})).ok}catch{}
  clearTimeout(timer)
  if(this.troubled!==mine||this.online||this.modal||this.ui.screen!=='home')return
  this.error(navigator.onLine===false?'手机没有连上网络。请打开 Wi-Fi 或移动数据后重试。':
   up?'能打开网页，但进不了游戏。常见原因是当前 Wi-Fi、VPN 或代理拦截了游戏连接，请换成移动数据或关闭 VPN 后重试。':
   '连不上游戏服务器。可能正在更新，请过一分钟重试；一直不行就换个网络。',()=>this.connect())
 }
 closeConnection(){
  this.online=false;this.rejoining=false;this.inWorld=false;this.ui.loadNote=''
  clearTimeout(this.resumeTimer)
  const ws=this.ws
  if(ws?.readyState===1){ws.send(JSON.stringify({op:'leave'}));ws.close(1000,'leave')}
  else if(ws?.readyState===0)ws.close()
  this.ws=null;this.roomBase=null
 }
 /** Raw lobby message (character list operations) on the open socket. */
 lobbySend(c){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(c))}
 send(c){
  if(this.online){
   // The server rolls from where it last heard we were: wait there for it
   // rather than walking on and being pulled back.
   if(this.pred?.active&&(c.op==='roll'&&this.frame?.me?.roll>0||c.op==='cast'&&movers.has(this.frame?.me?.book?.[c.i])))this.pred.waitUntil=performance.now()+Math.min(1500,(this.latency||200)+400)
   if(!this.rejoining&&this.ws?.readyState===1)this.ws.send(JSON.stringify(c))
  }else if(this.world&&this.actor){
   this.world.send(this.actor,c)
   if(c.op!=='input')this.dirty=true
  }
 }
 /** Called for every snapshot received while online. */
 remember(f,scene){
  const sec=performance.now()/1000
  if(scene||!this.snaps){this.snaps=[];this.offs=[];this.view=this.ownView=null}
  this.snaps.push(f);if(this.snaps.length>22)this.snaps.shift()
  this.offs.push(f.t-sec);if(this.offs.length>60)this.offs.shift()
  this.clockOff=Math.max(...this.offs)
  // How late all but the very worst of the last four seconds came.
  const off=this.offs.slice().sort((a,b)=>a-b)
  this.slack=clamp(this.clockOff-off[Math.floor(off.length*.06)]+.085,BUFFER,DEEPEST)
 }
 interpolated(now){
  const f=this.frame
  if(this.online&&!this.legacyNet)return this.applyPrediction(this.buffered(now))
  const last=this.previous
  if(!last||last.zone!==f.zone||last.scene!==f.scene||f.t<=last.t||this.ui.paused)return f
  const span=(f.t-last.t),alpha=clamp((now-this.arrived)/1000/Math.min(.114,span),0,1)
  if(alpha>=1)return f
  return this.blend(last,f,alpha,f)
 }
 blend(a,b,alpha,latest){
  const units=b.units.map(u=>{
   const o=a.units.find(q=>u.id===q.id)
   if(!o||o.dead||u.dead||dst(o,u)>42)return u
   const v={...u,x:lerp(o.x,u.x,alpha),y:lerp(o.y,u.y,alpha),a:ramp(o.a,u.a,alpha)}
   if(o.pose&&u.pose===o.pose&&o.phase<u.phase)v.phase=lerp(o.phase,u.phase,alpha)
   return v
  })
  const mine=units.find(u=>u.id===latest.id)
  const me=mine?{...latest.me,x:mine.x,y:mine.y,a:mine.a,speed:mine.speed,pose:mine.pose,phase:mine.phase}:latest.me
  return {...latest,units:units.map(u=>u.id===latest.id?me:u),me,t:lerp(a.t,b.t,alpha)}
 }
 /** Positions from a jitter buffer: the pair of snapshots around (estimated
  * server time - lag). Everything else is the newest frame. The moment shown
  * never runs back; after a gap it hurries through what was missed instead of
  * leaping over it. */
 buffered(now){
  const f=this.frame,list=this.snaps
  if(!list||list.length<2||this.ui.paused)return f
  const sec=now/1000,dt=clamp(sec-(this.viewAt??sec),0,1),last=list.at(-1).t
  this.viewAt=sec
  this.lag=(this.lag??BUFFER)+clamp((this.slack??BUFFER)-(this.lag??BUFFER),-.03*dt,.4*dt)
  const go=(v,lag)=>{
   const due=sec+this.clockOff-lag
   return Math.min(last,v==null||Math.abs(due-v)>1.5?due:clamp(due,v,v+3*dt))
  }
  const pair=rt=>{
   const i=list.findIndex(s=>s.t>=rt)
   if(i<=0)return i===0?[list[0],list[0],0]:null
   const a=list[i-1],b=list[i]
   return a.zone!==b.zone||a.scene!==b.scene||b.t<=a.t?null:[a,b,clamp((rt-a.t)/(b.t-a.t),0,1)]
  }
  this.view=go(this.view,this.lag);this.ownView=go(this.ownView,BUFFER)
  const world=pair(this.view),shown=world?this.blend(...world,f):f
  // One's own hero answers the hand: it never waits for the deeper buffer.
  if(this.ownView-this.view<.02)return shown
  const own=pair(this.ownView),me=own?this.blend(...own.map((v,k)=>k<2?{...v,units:v.units.filter(u=>u.id===f.id)}:v),f).me:f.me
  return {...shown,me,units:shown.units.map(u=>u.id===f.id?me:u)}
 }
 /** WASD movement is simulated here first and reported to the server, which
  * checks it. The server's position takes over while it moves the hero
  * itself (dodges, dashes, stuns, zone changes) or when it disagrees. */
 drive(dt){
  const f=this.frame
  if(!this.online||this.legacyNet||!f?.me||this.settings.control!=='wasd'){this.pred=null;return}
  const me=f.me,now=performance.now()
  const held=this.ui.inGame&&!this.typing&&!this.rejoining
  const k=c=>held&&this.keys?.has('Key'+c)?1:0
  const mx=held&&this.pad?this.pad.mx:k('D')-k('A'),my=held&&this.pad?this.pad.my:k('S')-k('W')
  const forced=me.dead||me.stun||me.lift||me.dash||me.pose==='dodge'||me.hold&&!me.status?.charge
  let p=this.pred
  const decay=Math.exp(-dt*11)
  if(forced||!p||p.zone!==f.zone||p.scene!==f.scene||p.fix!==me.fix||dst(p,me)>150){
   // Glide from where the hero was drawn instead of popping (applyPrediction).
   const from=p&&p.zone===f.zone&&p.scene===f.scene&&p.drawn&&dst(p.drawn,me)<150?p.drawn:null
   p=this.pred={x:me.x,y:me.y,a:me.a,zone:f.zone,scene:f.scene,fix:me.fix,active:false,ox:0,oy:0,last:0,sent:0,speed:0,from,decay}
   if(forced)return
  }
  p.ox*=decay;p.oy*=decay
  const moving=(mx||my)&&!(p.waitUntil>now)
  if(moving){
   const run=(this.pad?.run&&!this.holdAttack)||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')
   const speed=(run?84:61)*(1+(me.stat?.pace||0))*(me.slow?.58:1)*(me.boost||1)
   const len=Math.hypot(mx,my),grid=nav(f.zone)
   // Small steps, so a slow frame still covers the full distance.
   for(let left=dt;left>0;left-=.05){const h=Math.min(.05,left);grid.move(p,speed*h*mx/len,speed*h*my*S/len)}
   p.a=Math.atan2(mx,my);p.active=true;p.last=now;p.speed=speed;p.caught=0
  }else{
   p.speed=0
   // Once the server has caught up with where we stopped, hand back.
   // (a moment longer than that, so the buffered view has caught up too)
   if(p.active&&dst(p,me)<1.5)p.caught||=now
   if(p.active&&(p.caught&&now-p.caught>(BUFFER*1000+80)||now-p.last>1600)){p.active=false;p.caught=0}
   if(!p.active){p.x=me.x;p.y=me.y;p.a=me.a}
  }
  // While waiting for a roll, our position is about to be replaced: don't report it.
  if(p.active&&!(p.waitUntil>now)&&(moving&&now>=p.sent+50||!moving&&p.wasMoving)){
   p.sent=now
   const run=(this.pad?.run&&!this.holdAttack)||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')
   this.send({op:'input',mx,my,run,attack:this.holdAttack,...(this.holdAttack?(a=>({ax:a.x,ay:a.y}))(this.aim()):{}),x:Math.round(p.x*100)/100,y:Math.round(p.y*100)/100})
   this.lastInput=[mx.toFixed(2),my.toFixed(2),run,this.holdAttack].join(':');this.nextSend=now+274
  }
  p.wasMoving=moving
 }
 /** The hero's own unit drawn where it is predicted to be. */
 applyPrediction(f){
  const p=this.pred
  if(!p||!f?.me||p.zone!==f.zone||p.scene!==f.scene)return f
  const base=p.active?p:f.me
  if(p.from){p.ox=(p.from.x-base.x)*p.decay;p.oy=(p.from.y-base.y)*p.decay;p.from=null}
  if(!p.active&&Math.abs(p.ox)+Math.abs(p.oy)<.3){p.drawn={x:f.me.x,y:f.me.y};return f}
  const me={...f.me,x:base.x+p.ox,y:base.y+p.oy,...(p.active?{a:p.a,speed:p.speed}:{})}
  p.drawn={x:me.x,y:me.y}
  return {...f,me,units:f.units.map(u=>u.id===me.id?me:u)}
 }
 /** Position to attach to input messages while the hero is predicted. */
 drivePos(){
  const p=this.pred
  return p?.active&&!(p.waitUntil>performance.now())?{x:Math.round(p.x*100)/100,y:Math.round(p.y*100)/100}:{}
 }
}
