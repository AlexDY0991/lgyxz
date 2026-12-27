/** An interactive memory. Own the simulation, including both characters and
 * the clock. Never attach it to the player's world, vault or room. */
import {Game,frameDt} from './game.js'
import {dir,seedRng,playable} from './core.js'
import {createProfile} from './loot.js'
import {expose,at} from './combat.js'

const gold='#ffd482',mint='#83efdc',red='#ff654a'
export class FirstChime{
 constructor(hero,motion=true){
  this.motion=motion
  this.hero=playable.includes(hero)?hero:1
  this.width=346;this.focus={x:435,y:296,dy:0,dx:0};this.slow=1
  this.reset()
 }
 reset(){
  const w=this.world=new Game({rng:seedRng(13)})
  const g=this.scene=w.scene(7)
  g.mobs=[];g.pets=[];g.points=[]
  const enter=(n,x,y)=>{
   const u=w.join(createProfile(n,true))
   u.scene.leave(u);g.enter(u,{x,y})
   u.attackAt=Infinity;u.mail=[];u.invuln=0
   return u
  }
  const p=this.actor=enter(this.hero,445,306)
  const friend=this.friend=enter(this.hero===1?9:1,372,296)
  const foe=this.foe=g.spawn('drake',{x:489,y:292},'lesson')
  foe.dummy=true;foe.attackAt=Infinity;foe.a=dir(foe,p)
  p.a=dir(p,foe);friend.a=dir(friend,foe)
  this.phase='cast';this.bank=0;this.mark=null;this.damage=0;this.misses=0
  this.until=0;this.borrowed=false;this.borrowAt=null;this.chargeAt=null
  w.flush()
  g.fx('nova',p,{r:54,c:gold,toll:13,flash:.2})
 }
 get time(){return this.scene.t}
 get remaining(){return Math.max(0,(this.mark?.end||0)-this.time)}
 warn(unit,seconds){
  const g=this.scene
  this.mark={id:g.id(),source:this.foe.id,shape:'circle',...at(unit),r:32,start:g.t,end:g.t+seconds,c:red}
  g.threats.push(this.mark)
  g.fx('ward',this.foe,{c:red,r:24})
 }
 strike(){
  const p=this.actor
  this.world.send(p,{op:'cast',i:0,...at(this.foe),manual:true})
  this.phase=p.cool[p.book[0]]>this.time?'strike':'cast'
 }
 command(code){
  const {world:w,actor:p,friend:q,scene:g}=this
  if(code==='KeyQ'&&this.phase==='cast'){
   if(this.motion){this.chargeAt=g.t;this.phase='charge'}
   else this.strike()
  }else if(code==='Space'&&this.phase==='dodge'&&!p.dash&&p.roll===2){
   w.send(p,{op:'roll',...at(q)})
  }else if(code==='KeyF'&&this.phase==='rescue'&&!this.borrowed){
   // Borrow three seconds from the incoming blow. Rescue itself uses the
   // ordinary two-second channel and a real fallen ally.
   w.send(p,{op:'use',id:q.id})
   if(p.hold?.rescue!==q.id&&p.autoUse!==q.id)return
   this.borrowed=true;this.mark.end+=3;this.mark.c=mint
   g.fx('ward',q,{c:mint,r:34,toll:13})
   g.fx('number',q,{text:'+3 s',style:'word',c:mint,who:q.id})
   g.fx('beam',p,{to:at(q),c:gold})
  }
 }
 step(){
  const {world:w,actor:p,friend:q,foe:e,scene:g}=this
  w.tick()
  const t=g.t
  if(this.phase==='charge'&&t-this.chargeAt>=.9)this.strike()
  if(this.phase==='done'&&!e.dash)e.gone=true
  if((this.phase==='hit'||this.phase==='retry')&&t>=this.until){
   this.phase='dodge';p.roll=2
   this.warn(p,3.8)
  }
  if(this.phase==='dodge'&&t>=this.mark.end){
   const h=this.mark;this.mark=null
   g.fx('meteor',h,{r:h.r,c:red,flash:.25,shake:.32})
   if(expose(p,h)&&!(p.invuln>t)){
    this.phase='retry';this.misses++;this.until=t+1.4
    g.fx('number',p,{text:'晚了一步',style:'word',c:red})
   }else{
    this.phase='safe';this.until=t+1.2
    g.fx('number',p,{text:'闪避成功',style:'word',c:mint})
   }
  }
  if(this.phase==='safe'&&t>=this.until){
   g.fx('bolt',e,{to:at(q),c:red});g.down(q)
   this.phase='rescue';this.warn(q,6)
  }
  if(this.phase==='rescue'){
   if(p.hold?.rescue===q.id)this.borrowAt=p.hold.from
   if(!q.dead){
    this.phase='done';this.mark=null;g.threats=[]
    g.fx('nova',q,{r:52,c:gold,flash:.21})
    g.impel(e,{x:585,y:238},115,.85,1.6)
   }else if(t>=this.mark.end){
    // Replay only the last moment; never require starting over.
    this.borrowed=false;this.misses++
    g.fx('shatter',q,{r:30,c:gold})
    g.fx('number',q,{text:'回到六秒前',style:'word',c:gold,who:q.id})
    this.warn(q,6)
   }
  }
 }
 advance(dt){
  this.bank+=dt
  while(this.bank>=frameDt){this.bank-=frameDt;this.step()}
  const f=this.world.snapshot(this.actor)
  for(const e of f.events){
   if(e.type!=='number'||e.source!==this.actor.id||e.who!==this.foe.id||!(+e.text>0))continue
   this.damage+=+e.text
   if(this.phase==='strike'){this.phase='hit';this.until=this.time+.95}
  }
  const solo=this.phase==='charge',t=this.time-(solo?this.chargeAt:this.borrowAt)
  if(this.motion&&(solo||this.borrowAt!==null&&t<2.85))
   f.chime={t,solo,hero:this.hero,friend:this.friend.hero}
  f.mail=[];f.points=[];f.interact=null;f.objective=null
  this.world.flush()
  return f
 }
}
