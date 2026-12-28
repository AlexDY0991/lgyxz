/** 剧情关卡: a playable piece of story. It owns a private world with its own
 * copy of the hero, so nothing in it can touch the player's character, bag or
 * room; the ordinary controls and combat work inside as they are.
 *
 * What happens is one generator in src/tales/. It yields a number (wait that
 * many seconds) or a function (wait until it is true), and in between calls
 * the helpers below. Eight chapters can share this file. */
import {Game} from './game.js'
import {Journey} from './journey.js'
import {zones} from './world.js'
import {heroes,seedRng,dst,dir,clamp,lerp,frameDt,S} from './core.js'
import {createProfile} from './loot.js'
import {player,live,closest,expose} from './combat.js'
import {blankMarks,dealMarks} from './marks.js'
import {tales} from './tales/index.js'

const ease=t=>{const x=clamp(t,0,1);return x*x*(3-2*x)}
/** Whoever has a painted figure for the map (public/npc*.webp). */
const CAST={1:'drake',11:'camellia',13:'luna'}
const FACE={wick:{name:'阿芯',bust:'bustwick',c:'#ffcf73'}}
/** Everybody who can speak: a hero by number, somebody by name. */
export const speaker=who=>FACE[who]||{name:heroes[who-1].name,bust:heroes[who-1].later?null:'bust'+who,face:'face'+who,c:heroes[who-1].color,hero:who}

/** A map with nobody on it but the people of the story. */
class Stage extends Journey{
 constructor(world,z){super(world,z);this.mobs=[];this.points=[];this.pending=[]}
 checkGuide(){} checkQuests(){} explore(){} deed(){} progress(){} tickSurge(){} tickScript(){} restock(){}
 // Only the story speaks here.
 note(){}
 waiting(){return !!this.world.actor?.dealt}
 goal(){return this.world.goalNow}
 visiblePoints(){return this.points}
 closestPoint(p,r=38){
  const q=this.players.find(q=>q!==p&&q.dead&&dst(q,p)<=r)
  return q||this.points.filter(b=>b.touch&&dst(b,p)<=r).sort((a,b)=>dst(a,p)-dst(b,p))[0]
 }
 interact(p,id){
  if(p.dead||p.bot){if(p.dead)this.revive(p);return}
  const b=id!==undefined?this.players.find(q=>q.id===id&&q.dead)||this.points.find(q=>q.id===id):this.closestPoint(p)
  if(!b||!b.player&&!b.touch)return
  if(dst(b,p)>38)return this.directions(p,b.x,b.y,b.id)
  if(b.player)return super.interact(p,b.id)
  this.world.touched=b.id
 }
 botInput(p,dt){
  if(p.act==='follow')return super.botInput(p,dt)
  p.input={}
  if(p.act!=='hold')return
  // Keeps one post: fights what comes near, then walks back to it.
  const v=closest(this.mobs,p,74,v=>live(v)&&dst(v,p.post)<96)
  if(v){p.lock=v.id;if(!(p.cool[p.book[0]]>this.t)&&dst(p,v)<46)this.cast(p,0,{x:v.x,y:v.y})}
  else if(dst(p,p.post)>9&&!p.route?.length)this.directions(p,p.post.x,p.post.y)
  else if(!p.route?.length&&p.face!==undefined)p.a=p.face
 }
 kill(e,by){
  if(e.dead)return
  this.cancel(e);e.dead=true;e.hp=0;e.deadAt=this.t;e.speed=0
  if(by){const a=dir(by,e),k=e.elite?5:12;this.grid.move(e,Math.sin(a)*k,Math.cos(a)*k*S)}
  this.fx('death',e,{who:e.id,...(by?.player?{source:by.id,a:dir(by,e)}:{}),big:!!e.elite,c:e.elite?'#99e6ff':'#c68050',r:e.elite?46:25})
  if(by?.stat)this.spoils(by,e)
 }
 // Nobody is lost in a story: a fallen hero gets up again after a breath.
 down(p){
  super.down(p)
  this.after(p.bot?4:2.2,()=>{if(p.dead){this.revive(p);p.hp=p.mhp}})
 }
 wipe(){}
}

export class Episode extends Game{
 constructor(id,hero=1,{name='',motion=true}={}){
  super({rng:seedRng(29)})
  this.id=id;this.tale=tales[id];this.motion=motion
  this.hero=heroes[hero-1]?hero:1
  this.actor=player(this.alloc(),createProfile(this.hero,false,name||heroes[this.hero-1].name))
  this.actor.alias='';this.people.set(this.actor.id,this.actor)
  this.crew=[];this.used={};this.casts=0;this.touched=null
  this.lines=null;this.line=0;this.barkNow=null;this.titleNow=null;this.hintNow=null;this.goalNow=null
  this.toneTo=[1,1,1];this.black={from:1,to:1,at:0,len:0};this.cam=null;this.slow=1;this.quiet=true
  this.finished=false;this.ending=null;this.omenNow=null
  this.it=this.tale.play(this);this.wait=undefined;this.until=0
  this.run()
 }
 // ——— For the story files ———
 get p(){return this.actor}
 get g(){return this.actor.scene}
 get talking(){return !!this.lines}
 /** Go to a map. Everyone but the hero is left behind. */
 stage(id,at){
  const p=this.actor,old=p.scene,g=new Stage(this,zones[id])
  if(old){old.leave(p);this.scenes.delete(old)}
  for(const q of this.crew)this.people.delete(q.id)
  this.crew=[];this.extras=[];this.lamps=[];this.pilot=null;this.cam=null;this.goalNow=null
  this.scenes.add(g);g.enter(p,at);if(at.a!==undefined)p.a=at.a
  p.lastHit=-45;return g
 }
 /** A companion. act: 'follow' fights along, 'hold' keeps a post, else stands. */
 join(profile,name){return profile?.hero?super.join(profile,name):null}
 friend(hero,at,act='',more={}){
  const q=player(this.alloc(),createProfile(hero,false,heroes[hero-1].name),true)
  this.people.set(q.id,q);this.g.enter(q,at);q.a=at.a??dir(q,this.actor)
  Object.assign(q,{act,post:{x:q.x,y:q.y},face:q.a},more);this.crew.push(q);return q
 }
 who(hero){return hero===this.hero?this.actor:this.crew.find(q=>q.hero===hero)}
 /** A painted passer-by. They walk with `go`. */
 extra(art,at,more={}){
  const b={id:'x'+this.alloc(),kind:'extra',art,name:'',lit:true,...at,...more}
  this.g.points.push(b);this.extras.push(b);return b
 }
 go(b,path,speed=62,then){b.path=path.map(([x,y])=>({x,y}));b.pace=speed;b.then=then}

 /** One of the cast as a painted figure. guard: strikes what comes near;
  * follow: walks behind the hero. */
 cast(who,at,more={}){return this.extra('npc'+(CAST[who]||who),at,{tall:who===13||who==='wick'?.86:1.06,name:speaker(who).name,c:speaker(who).c,...more})}
 lamp(x,y){const b={id:'lamp'+this.lamps.length,kind:'mechanism',lit:false,x,y,name:''};this.g.points.push(b);this.lamps.push(b);return b}
 light(n=1){
  for(const b of this.lamps)if(!b.lit&&n-->0){
   b.lit=true;this.g.fx('rise',b,{c:'#ffcf73',r:20,flash:.16});this.g.fx('nova',b,{c:'#ffcf73',r:16,toll:9+this.lamps.filter(q=>q.lit).length/4})
  }
 }
 get lit(){return this.lamps.filter(b=>b.lit).length}
 /** hits: how many ordinary blows of this hero it takes. */
 foe(kind,x,y,{hits=4,lv=1,name,hurt=1}={}){
  const g=this.g,e=g.spawn(kind,{x,y},'tale'),unit=this.actor.stat.power*.62
  e.mhp=e.hp=Math.max(1,Math.round(hits*unit));e.lv=lv;e.attackAt=g.t+1.2;e.hurt=hurt
  if(name)e.name=name
  e.aggro=this.actor.id;g.fx('smoke',e,{c:'#5b5470',r:20});return e
 }
 clear(){return !this.g.mobs.some(live)}
 near(x,y,r=40){return Math.hypot(x-this.actor.x,(y-this.actor.y)/S)<r}
 /** A blow about to land where the hero stands. */
 danger(){const p=this.actor,g=this.g;return !(p.invuln>g.t)&&g.threats.some(h=>h.cue&&!h.support&&expose(p,h))}
 say(...lines){
  this.lines=lines.map(([who,text,more])=>({who:who==='me'?this.hero:who,text,...more})).filter(l=>l.text)
  this.line=0;this.lineAt=this.time;this.hintNow=null
  for(const v of this.g.mobs)this.g.cancel(v)
  this.g.threats=[];const p=this.actor;Object.assign(p,{input:{},lock:0,pin:0,route:null,buffer:null})
  return ()=>!this.lines
 }
 bark(who,text,sec=3.4){this.barkNow={who:who==='me'?this.hero:who,text,at:this.time,until:this.time+sec}}
 title(text,sub='',sec=4.6,small=false){this.titleNow={text,sub,at:this.time,until:this.time+sec,small}}
 /** at: 'stick' | 0–3 (skill) | 4 (roll) | 5 (potion) | 7 (attack) | 'use' */
 hint(at,phone,desk=phone){this.hintNow=at===undefined?null:{at,phone,desk,since:this.time}}
 goal(title,hint,x,y){this.goalNow=title?{title,hint,step:'',...(x===undefined?{}:{x,y,id:'goal'})}:null}
 tone(r,g,b,now=false){this.toneTo=[r,g,b];if(now)this.toneNow=[r,g,b]}
 fade(to,len=.8){this.black={from:this.dark,to,at:this.time,len}}
 get dark(){const f=this.black;return f.len?lerp(f.from,f.to,ease((this.time-f.at)/f.len)):f.to}
 /** Move the eye: to a place over `len` seconds, and back to the hero with look(). */
 look(x,y,zoom=1,len=1.2){
  const from=this.eye||{x:this.actor.x,y:this.actor.y,zoom:1}
  this.cam=x===undefined?{back:true,from,at:this.time,len:y||len}:{from,to:{x,y,zoom},at:this.time,len}
 }
 get eye(){
  const c=this.cam;if(!c)return null
  const k=c.len?ease((this.time-c.at)/c.len):1,to=c.back?{x:this.actor.x,y:this.actor.y,zoom:1}:c.to
  if(c.back&&k>=1){this.cam=null;return null}
  return {x:lerp(c.from.x,to.x,k),y:lerp(c.from.y,to.y,k),zoom:lerp(c.from.zoom,to.zoom,k)}
 }
 /** The bell in the clouds shows itself: 0 gone, 1 there. */
 omen(k,len=2){const o=this.omenNow;this.omenNow={from:o?this.omenK:0,to:k,at:this.time,len,strike:o?.strike||-9}}
 get omenK(){const o=this.omenNow;return o?lerp(o.from,o.to,ease((this.time-o.at)/o.len)):0}
 /** A choice of 钟印, as in every dungeon. */
 offer(){const p=this.actor;p.marks??=blankMarks();p.dealt=dealMarks(p.marks,this.rng,0);p.dealtUntil=1/0;return ()=>!p.dealt}
 end(text,ask){this.ending={text,ask,at:this.time};this.quiet=true;return ()=>false}
 // ——— For the client ———
 advance(){
  if(!this.lines)return
  const text=this.lines[this.line].text.length
  // The first tap finishes the sentence, the next one moves on.
  if((this.time-this.lineAt)*this.speed<text&&this.time-this.lineAt<9){this.lineAt=this.time-99;return}
  this.lineAt=this.time
  if(++this.line>=this.lines.length)this.lines=null
 }
 get speed(){return 26}
 send(p,c){
  if(p===this.actor&&(this.lines||this.ending||this.quiet)&&c.op!=='mark'&&!(c.op==='input'&&c.cancel))return
  if(p===this.actor){
   if(c.op==='cast')this.wantCast=c.i
   if(c.op==='roll')this.used.roll=true
   // Nothing of the outside world exists here.
   if(!['input','go','stop','attack','cast','roll','potion','use','mark'].includes(c.op))return
  }
  super.send(p,c)
 }
 run(){
  for(let n=0;n<40;n++){
   const w=this.wait
   if(typeof w==='number'?this.time<this.until:w&&!w())return
   const r=this.it.next()
   if(r.done){this.finished=true;return}
   this.wait=r.value;if(typeof r.value==='number')this.until=this.time+r.value
  }
 }
 tick(){
  const g=this.g,p=this.actor
  super.tick()
  if(this.actor.scene!==g)return
  for(let i=0;i<4;i++)if(p.cool[p.book[i]]>g.t)this.used[i]=true
  if(p.hold)this.used.hold=true
  for(const q of [p,...this.crew])if(!q.dead&&q.hp<q.mhp*(q.bot?.6:.18))q.hp=q.mhp*(q.bot?.6:.18)
  // While somebody speaks nobody strikes.
  if(this.lines)for(const v of g.mobs)v.attackAt=Math.max(v.attackAt,g.t+.9)
  for(const b of this.extras||[]){
   if(b.guard&&!this.lines&&g.t>(b.next||0)){
    const v=closest(g.mobs,b,64,live)
    if(v){
     b.next=g.t+1.25;b.moving=true;g.after(.3,()=>{b.moving=!!b.path?.length})
     g.fx('slash',b,{r:58,a:dir(b,v),angle:1.35,c:b.c,heavy:true,source:b.id})
     for(const e of g.mobs)if(live(e)&&dst(e,b)<62){e.hp-=p.stat.power*.8;e.flash=g.t;if(e.hp<=0)g.kill(e,null)}
    }
   }
   if(b.follow&&!b.path?.length){
    const d=dst(b,p)
    if(d>36){const a=dir(b,p),step=Math.min(d-30,82*frameDt);b.x+=Math.sin(a)*step;b.y+=Math.cos(a)*step*S;b.moving=true}else b.moving=false
   }
  }
  for(const b of this.extras||[])if(b.path?.length){
   const to=b.path[0],d=dst(b,to),step=b.pace*frameDt
   if(d<=step){b.x=to.x;b.y=to.y;b.path.shift();if(!b.path.length){b.moving=false;b.then?.(b)}}
   else{const a=dir(b,to);b.x+=Math.sin(a)*step;b.y+=Math.cos(a)*step*S;b.moving=true}
  }
  if(this.pilot)this.lead()
  this.toneNow=this.toneNow?this.toneNow.map((v,i)=>lerp(v,this.toneTo[i],.05)):[...this.toneTo]
  this.run()
 }
 /** The slow arrow: keeps a little ahead, waits when the hero falls behind. */
 guide(path){this.pilot={path:path.map(([x,y])=>({x,y}))};this.g.star={...this.pilot.path[0],name:''}}
 lead(){
  const s=this.g.star,q=this.pilot.path
  if(!s||!q.length)return
  const gap=dst(s,this.actor);if(gap>150)return
  let left=(gap<70?98:52)*frameDt
  while(left>0&&q.length){
   const d=dst(s,q[0])
   if(d<=left){s.x=q[0].x;s.y=q[0].y;q.shift();left-=d}
   else{const a=dir(s,q[0]);s.x+=Math.sin(a)*left;s.y+=Math.cos(a)*left*S;left=0}
  }
 }
 toll(at,n,r=70){this.g.fx('nova',at,{r,c:'#ffd482',toll:n,flash:.24});if(this.omenNow)this.omenNow.strike=this.time}
 snapshot(p,data){
  const f=super.snapshot(p,data),s=this.g.star
  f.locked=false;f.clear=false;f.party=null;f.peers=f.peers.filter(q=>q.id===p.id||q.same)
  f.tone=this.toneNow||this.toneTo;f.tale=true;f.hush=this.talking||this.quiet
  f.lights=this.lamps.filter(b=>b.lit).map(b=>[b.x,b.y-4,30,.62])
  if(s)f.lights.unshift([s.x,s.y,26,.7])
  return f
 }
}
