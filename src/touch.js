import {clamp,dst,step,U} from './core.js'

// HUD coordinates, independent of the screen's pixel density.
export function layout(ui){
 const h=ui.H-(ui.safeBottom||0),w=ui.W,left=ui.safeL+28,right=w-ui.safeR-28
 const x=right-99,y=h-150
 return {left,right,stick:{x:left+166,y:h-185},
  buttons:[
   [x-189,y+48,51],[x-175,y-70,51],[x-97,y-163,51],[x+30,y-195,59],
   [x-316,y+44,45],[x-420,y+44,44],[x-320,y-65,44],[x,y,80]
  ]}
}
export const candidates=(f,view)=>f.units.filter(u=>{
 if(!u.foe||u.dead||u.gone||u.away||dst(f.me,u)>=245)return false
 if(!view?.screen)return true
 const [x,y]=view.screen(u.x,u.y)
 return x>=0&&x<view.W&&y>=0&&y<view.H
})
export function nearestEnemy(f,view){
 const p=f.me
 let best,score=Infinity
 for(const q of candidates(f,view)){
  if(q.id===p.lock)return q
  const d=dst(p,q)
  // A small preference avoids flickering between two shoulder-to-shoulder
  // foes. A nearby aggressor takes precedence over idle packs and dummies.
  const s=d-(q.id===p.target?12:0)-(q.aggressive?42:0)+(q.dummy?40:0)
  if(s<score){best=q;score=s}
 }
 return best
}

/** Fingers on the open map: one drags, two pinch, a still one taps. */
export class MapFingers{
 constructor(){this.at=new Map();this.still=true}
 down(id,x,y){this.still=!this.at.size;this.at.set(id,{x,y,sx:x,sy:y})}
 move(chart,id,x,y){
  const q=this.at.get(id)
  if(this.still&&Math.hypot(x-q.sx,y-q.sy)<14)return
  this.still=false
  const other=[...this.at].find(([k])=>k!==id)?.[1]
  if(chart&&other){
   const was=Math.hypot(q.x-other.x,q.y-other.y),now=Math.hypot(x-other.x,y-other.y)
   if(was>20)chart.zoom(now/was,(x+other.x)/2,(y+other.y)/2)
   chart.drag((x-q.x)/2,(y-q.y)/2)
  }else chart?.drag(x-q.x,y-q.y)
  q.x=x;q.y=y
 }
 /** True when the only finger never moved: that is a tap. */
 up(id,cancel){return this.at.delete(id)&&!this.at.size&&this.still&&!cancel}
}

export class TouchPad{
 constructor(app,shapes){
  this.app=app;this.shapes=shapes;this.fingers=new MapFingers()
  this.reset()
  const canvas=app.ui.canvas
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
   canvas.addEventListener(type,e=>{
    if(e.pointerType!=='touch')return
    e.stopImmediatePropagation()
    if(e.cancelable)e.preventDefault()
    const {scale}=app.ui
    const x=e.clientX/scale,y=e.clientY/scale,id=e.pointerId
    if(type==='pointerdown'){
     if(app.modal||app.rejoining||app.typing)return
     if(canvas.hasPointerCapture?.(id)===false)try{canvas.setPointerCapture(id)}catch{}
     this.down(id,x,y)
    }else if(type==='pointermove')this.move(id,x,y)
    else this.up(id,x,y,type!=='pointerup')
   },{capture:true})
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)app.release()})
 }
 reset(){
  this.mx=0;this.my=0;this.run=false;this.moveId=null;this.attackId=null;this.cast=null;this.chatId=null
  this.fingers.at.clear()
 }
 down(id,x,y){
  const a=this.app,u=a.ui
  // iOS allows keyboard activation from touch release, not the initial pointerdown.
  if(u.hit(x,y)?.id==='touch-chat'){this.chatId=id;return}
  // The open map waits for the finger to lift, to tell a tap from a drag.
  if(u.panel==='map'&&(this.fingers.at.size||u.hit(x,y)?.id==='pickSpot')){this.fingers.down(id,x,y);return}
  if(!u.inGame||a.frame?.me.dead||a.frame?.locked||a.frame?.duel?.phase==='over'){u.click(x,y);return}
  const {stick,buttons}=layout(u)
  // The open player card lies over the controls; a touch elsewhere puts it away.
  if(u.card&&/^(who|inspect|askTrade)/.test(u.hit(x,y)?.id||'')){u.click(x,y);return}
  const i=buttons.findIndex(([cx,cy,r],j)=>(j!==6||a.frame.me.extra>0)&&(j!==5||a.frame.duel?.kind!=='arena')&&Math.hypot(cx-x,cy-y)<r+6)
  if(i===7){
   if(this.attackId!==null)return
   this.attackId=id;a.holdAttack=true
   const foe=nearestEnemy(a.frame,a.engine)
   if(foe&&!this.mx&&!this.my)a.send({op:'go',id:foe.id,pin:foe.id===a.frame.me.lock,x:foe.x,y:foe.y})
   a.input(true)
  }else if(i>=4)a.skill(i)
  else if(i>=0){
   if(this.cast)return
   this.cast={i,id,x,y,drag:false}
  }else if(Math.hypot(x-stick.x,y-stick.y)<166){
   if(this.moveId!==null)return
   this.moveId=id;this.move(id,x,y)
  }else if(!u.click(x,y)){
   const at=a.engine.toMap(x*u.scale,y*u.scale),open=u.card
   u.card=null
   const person=!a.frame.duel&&a.playerAt(at,20/a.engine.scale)
   if(person){a.tapPlayer(person,x,y);return}
   const unit=a.frame.units.find(q=>!q.pet&&(!q.player||q.foe)&&dst(at,{x:q.x,y:q.y-7})<Math.max(14,q.radius))
   if(unit?.foe&&!unit.dead)a.send({op:'go',id:unit.id,pin:true,...at})
   else{
    const point=a.frame.points.find(q=>dst(q,at)<24)
    if(point)a.send({op:'use',id:point.id})
    else if(!open)a.send({op:'go',...at})
   }
  }
 }
 move(id,x,y){
  const a=this.app
  if(this.fingers.at.has(id)){this.fingers.move(a.ui.panel==='map'?a.ui.chart:null,id,x,y);return}
  if(id===this.moveId){
   const {stick}=layout(a.ui),dx=x-stick.x,dy=y-stick.y,len=Math.hypot(dx,dy)
   this.mx=len<15?0:dx/len;this.my=len<15?0:dy/len;this.run=len>100
   return
  }
  const c=this.cast
  if(c?.id!==id)return
  const dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy)
  c.cancel=d>245
  c.drag=d>20
  c.dx=dx;c.dy=dy
  a.manual=c.drag&&!c.cancel?{i:c.i}:null
 }
 aim(){
  const a=this.app,p=a.frame.me,c=this.cast
  if(c?.drag&&!c.cancel){
   const shape=this.shapes[p.book[c.i]],r=(shape?.[1]||8)*U
   const scale=shape?.[0]==='spot'?clamp(Math.hypot(c.dx,c.dy)/145,0,1):1
   return step(p,Math.atan2(c.dx,c.dy),r*scale)
  }
  const q=nearestEnemy(a.frame,a.engine)
  return q?{x:q.x,y:q.y}:step(p,this.mx||this.my?Math.atan2(this.mx,this.my):p.a,68)
 }
 up(id,x,y,cancel){
  const a=this.app
  if(this.fingers.at.has(id)){
   if(this.fingers.up(id,cancel)&&a.ui.panel==='map')a.ui.click(x,y)
   return
  }
  if(id===this.chatId){
   this.chatId=null
   if(!cancel&&!a.modal&&!a.typing&&a.ui.hit(x,y)?.id==='touch-chat')a.ui.click(x,y)
   return
  }
  if(id===this.moveId){
   this.moveId=null;this.mx=0;this.my=0;this.run=false;a.input(true)
  }
  if(id===this.attackId){this.attackId=null;a.holdAttack=false;a.input(true)}
  if(id===this.cast?.id){
   if(!cancel){
    this.move(id,x,y)
    if(!this.cast.cancel)a.skill(this.cast.i,this.cast.drag)
   }
   this.cast=null;a.manual=null
  }
 }
}

// The same world events are broadcast to both keyboard and touch clients.
export function touchHint(text){
 return text?.replaceAll('按 F 用一次原地复苏','原地复苏一次').replaceAll('按 F 回到','复苏并返回')
  .replaceAll('按 F 原地复活','原地复苏').replaceAll('按 F 救援','救援').replaceAll('按 F 拾取','拾取')
  .replaceAll('按 F','互动').replaceAll('按 2 用墨水','使用墨水').replaceAll('按 2 ','使用道具')
  .replaceAll('按 P ','在队伍中').replaceAll('按 K ','在招式书中').replaceAll('按 B ','在行装中')
  .replaceAll('按 M 打开地图','打开旅图').replaceAll('按 M ','在旅图中').replaceAll('按 G ','点按任务')
}
