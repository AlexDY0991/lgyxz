import {Controls} from './controls.js'
import {zones} from './world.js'
import {clamp,lerp,dst} from './core.js'
const ramp=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
export class Wire extends Controls {
 connect(hero,retry=false){
  const c=this.connection
  if(!c)return
  if(!retry){
   this.ui.present('loading')
   this.wantedZone=zones[1];this.playTime=0;this.room='';this.online=true
   this.started=performance.now();this.rejoining=false;this.seq=0
   c.hero=hero
  }
  if(!this.online)return
  const ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/chime')
  let accepted=false
  const timer=setTimeout(()=>{if(!accepted&&ws===this.ws)ws.close()},9000)
  ws.onopen=()=>{
   if(!this.online||ws!==this.ws)return ws.close()
   this.pingTime=performance.now()
   ws.send(JSON.stringify({op:'hello',version:3,...c,...(retry?{resume:true}:{})}))
  }
  ws.onmessage=e=>{
   if(ws!==this.ws||!this.online)return
   let m
   try{m=JSON.parse(e.data)}catch{return}
   if(m.type==='welcome'){
    this.latency=Math.floor(performance.now()-this.pingTime)
    this.room=c.room=m.room
    this.roomBase=m.base||''
    c.restore=false;accepted=true;this.rejoining=false
    this.invitation=null;this.seq=0
    if(this.latency<1)this.latency=1
    clearTimeout(timer)
    this.vault.put('last',{hero:c.hero,nick:c.nick,trial:c.trial})
    this.vault.put('credential',c.key)
    this.justJoined=retry?'已重新连接  ·  '+m.room:'房间 '+m.room+'   ·   按 P 邀请队友'
    if(location.hash)history.replaceState(null,'',location.pathname+location.search)
   }else if(m.type==='frame'){
    this.receive(m.frame)
    if(performance.now()-this.pingTime>4000){
     this.pingTime=performance.now();this.send({op:'pingTime'})
    }
   }else if(m.type==='pong')this.latency=Math.ceil(performance.now()-this.pingTime)
   else if(this.social(m)){}
   else if(m.type==='error'){
    this.home()
    this.error(m.text||'房间暂时无法加入，请检查房间码与模式。')
   }
  }
  ws.onerror=()=>{}
  ws.onclose=()=>{
   clearTimeout(timer)
   if(!this.online||ws!==this.ws)return
   if(!accepted&&!retry){
    this.home();this.error('连接失败，请确认你打开的是游戏服务器提供的页面。');return
   }
   if(!this.rejoining){this.cutAt=performance.now();this.rejoining=true;this.release()}
   if(performance.now()-this.cutAt>58000){
    this.home();this.error('超过重连期限，已返回标题。重新进房会读取上次保存的进度。');return
   }
   this.resumeTimer=setTimeout(()=>this.connect(hero,true),Math.min(4000,680+this.seq++*490))
  }
 }
 closeConnection(){
  this.online=false;this.rejoining=false
  clearTimeout(this.resumeTimer)
  const ws=this.ws
  if(ws?.readyState===1){ws.send(JSON.stringify({op:'leave'}));ws.close(1000,'leave')}
  else if(ws?.readyState===0)ws.close()
  this.ws=null;this.room='';this.roomBase=null
 }
 send(c){
  if(this.online){
   if(!this.rejoining&&this.ws?.readyState===1)this.ws.send(JSON.stringify(c))
  }else if(this.world&&this.actor){
   this.world.send(this.actor,c)
   if(c.op!=='input')this.dirty=true
  }
 }
 interpolated(now){
  const f=this.frame,last=this.previous
  if(!last||last.zone!==f.zone||last.scene!==f.scene||f.t<=last.t||this.ui.paused)return f
  const span=(f.t-last.t),alpha=clamp((now-this.arrived)/1000/Math.min(.114,span),0,1)
  if(alpha>=1)return f
  const units=f.units.map(u=>{
   const a=last.units.find(q=>u.id===q.id)
   if(!a||a.dead||u.dead||dst(a,u)>42)return u
   const angle=ramp(a.a,u.a,alpha)
   const v={...u,x:lerp(a.x,u.x,alpha),y:lerp(a.y,u.y,alpha),a:angle}
   if(a.pose&&u.pose===a.pose&&a.phase<u.phase)v.phase=lerp(a.phase,u.phase,alpha)
   return v
  })
  return {...f,units,me:units.find(u=>u.id===f.id),t:lerp(last.t,f.t,alpha)}
 }
}
