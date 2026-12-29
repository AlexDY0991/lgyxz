/** An interactive memory. Own the simulation, including both characters and
 * the clock. Never attach it to the player's world, vault or room. */
import {Game,frameDt} from './game.js'
import {dir,seedRng,playable,lerp,clamp} from './core.js'
import {createProfile} from './loot.js'
import {expose,at,animate} from './combat.js'
import {english} from './tongue.js'

const gold='#ffd482',mint='#83efdc',red='#ff654a'
// Short, self-contained calls from the existing cast, in seconds. Keep the
// rest of the selection and ultimate lines out of the opening attack.
const calls={
 1:['pick1',0,1.5],2:['pick2',.9,1.63],3:['pick3',0,.82],
 4:['pick4',0,.92],7:['pick7',.81,1.69],8:['pick8',.94,1.85],
 9:['ult9',0,1.19],10:['ult10',.77,1.91],11:['ult11',.91,2.08],
 12:['pick12',0,1.03],13:['ult13',.6,2.03]
}
const englishCalls={
 1:['en_ult1',0,1.17],7:['en_ult7',0,.8],8:['en_ult8',0,1.45],9:['en_ult9',1.08,2.24],
 10:['en_ult10',0,1.62],11:['en_ult11',.48,1.2],12:['en_ult12',0,1.34],13:['en_ult13',.6,2.32]
}
function ease(t){
 const x=clamp(t,0,1)
 return x*x*(3-2*x)
}
export class FirstChime{
 constructor(hero,motion=true){
  this.motion=motion
  this.hero=playable.includes(hero)?hero:1
  this.voice=english()&&englishCalls[this.hero]||calls[this.hero]||calls[1]
  this.width=346;this.focus={x:435,y:296,dy:0,dx:0};this.slow=1
  this.reset()
 }
 reset(){
  const w=this.world=new Game({rng:seedRng(13),swarm:false})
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
  this.focus.near=null
  this.phase='cast';this.bank=0;this.mark=null;this.damage=0;this.misses=0
  this.until=0;this.borrowed=false;this.borrowAt=null;this.chargeAt=null
  w.flush()
  g.fx('nova',p,{r:54,c:gold,toll:13,flash:.2})
 }
 get time(){return this.scene.t}
 get remaining(){return Math.max(0,(this.mark?.end||0)-this.time)}
 warn(unit,seconds){
  const g=this.scene
  this.mark={id:g.id(),source:this.foe.id,shape:'circle',cue:'circle',...at(unit),r:32,start:g.t,end:g.t+seconds,c:red}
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
   if(this.motion){
    this.chargeAt=g.t;this.origin=at(p);this.phase='charge'
    animate(p,'wind',g.t,.36)
   }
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
  if(this.phase==='charge'&&t-this.chargeAt>=.3)this.strike()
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
 // Frame the actual strike and its target. The approach to a fallen ally
 // and the entire dodge window stay wide. No camera state survives a retry.
 reframe(){
  const f=this.focus
  f.near=null
  if(!this.motion)return
  const pair=this.borrowAt!==null,start=pair?this.borrowAt:this.chargeAt
  if(start===null||!['charge','strike','hit','rescue','done'].includes(this.phase))return
  const t=this.time-start,p=pair?this.actor:this.origin,q=pair?this.friend:this.foe
  const k=pair?ease(t/.52)*(1-ease((t-1.55)/.46)):ease(t/.36)*(1-ease((t-.64)/.56))
  if(k>0)f.near={x:lerp(f.x,(p.x+q.x)/2,k),y:lerp(f.y,(p.y+q.y)/2,k),zoom:1+k*(pair?.82:1.55)}
 }
 advance(dt){
  this.bank+=dt
  while(this.bank>=frameDt){this.bank-=frameDt;this.step()}
  const f=this.world.snapshot(this.actor)
  for(const e of f.events){
   if(e.type==='cast'&&e.source===this.actor.id&&e.key===this.actor.book[0])e.opening=this.voice
   if(e.type!=='number'||e.source!==this.actor.id||e.who!==this.foe.id||!(+e.text>0))continue
   this.damage+=+e.text
   if(this.phase==='strike'){this.phase='hit';this.until=this.time+.95}
  }
  this.reframe()
  f.mail=[];f.points=[];f.interact=null;f.objective=null
  this.world.flush()
  return f
 }
}
