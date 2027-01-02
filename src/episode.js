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
import {createProfile,required} from './loot.js'
import {player,live,closest,expose} from './combat.js'
import {unpackLivery} from './livery.js'
import {blankMarks,dealMarks} from './marks.js'
import {burnTick} from './markcraft.js'
import {tales} from './tales/index.js'
import {taleOf} from './tales/list.js'
import {openingClip} from './tales/opening-voice.js'

const ease=t=>{const x=clamp(t,0,1);return x*x*(3-2*x)}
/** Whoever has a painted figure for the map (public/npc*.webp). */
const CAST={1:'drake',3:'ace',11:'camellia',13:'luna'}
const FACE={
 wick:{name:'阿芯',bust:'bustwick',c:'#ffcf73'},
 // The people of the port (npcs.js) speak with their painted figures.
 smith:{name:'老铁',figure:'npc1',c:'#e0a070'},sage:{name:'石翁',figure:'npc2',c:'#8fd0d8'},trader:{name:'红绫',figure:'npc3',c:'#ff8f8f'},
 banker:{name:'钱掌柜',figure:'npc4',c:'#d9c39a'},reader:{name:'书蕴',figure:'npc5',c:'#b9a2ff'},captain:{name:'云帆船长',figure:'npc6',c:'#ff9b7a'},
 spark:{name:'小焰',figure:'npc7',c:'#ffc46b'},watch:{name:'陈九',figure:'npc8',c:'#a9c99a'},granny:{name:'潮生婆婆',figure:'npc9',c:'#9fc3cf'},
 tally:{name:'老秤',figure:'npctally',c:'#c9bda0'},
 aunt:{name:'周嫂',figure:'npcaunt',c:'#8fb0e0'},elder:{name:'老婆婆',figure:'npc9',c:'#9fc3cf'},guard:{name:'守夜人',figure:'npc8',c:'#a9c99a'},
 // 失钟镇, and the one who keeps it.
 gong:{name:'更夫',figure:'npcgong',c:'#c9b98f'},forge:{name:'铁匠',figure:'npcforge',c:'#e0a070'},boy:{name:'阿鲤',figure:'npcahe',c:'#ffb37a'},mother:{name:'潮生娘',figure:'npcmother',c:'#a9c4e8'},keeper:{name:'第八守钟人',figure:'npckeeper',c:'#9fb0e8'},
 // 霜钟雪岭 and 沉日沙海.
 host:{name:'雪夜掌柜',figure:'filmhost',c:'#ffb877'},mute:{name:'哑钟守',figure:'filmmute',at:[.505,.37],c:'#bfe4ff'},buyer:{name:'收钟人',figure:'filmpeddler',at:[.47,.2],c:'#ff9d5c'},sands:{name:'沙时守',figure:'filmsands',at:[.445,.35],c:'#ffd79a'},
 guestA:{name:'靠墙的客人',figure:'npcelder',c:'#8fd0d8'},guestB:{name:'窗边的客人',figure:'npcfather',c:'#b9a2ff'},guestC:{name:'火炉边的客人',figure:'npcmerchant',c:'#ff9b7a'},
 girl:{name:'等车的姑娘',figure:'npcgirl',c:'#ff8f8f'},porter:{name:'背柴的人',figure:'npcporter',c:'#e0a070'},monk:{name:'敲冰的修士',figure:'npcmonk',c:'#8fd0d8'},seller:{name:'卖昨天的人',figure:'npcseller',c:'#d9c39a'},
 // Nobody anyone has met.
 none:{name:'？？？',c:'#9fb4ff'},runner:{name:'桥上的人',c:'#d9c39a'},
 // What is seen and not said: no name, no face, a quieter colour.
 note:{name:'',c:'#cdbf9c'},
curator:{name:'无面馆长',c:'#c0b4ff'},dragon:{name:'古龙',c:'#ffb070'},whale:{name:'鲸',c:'#8fd8e8'},wounded:{name:'受伤的守夜人',figure:'npc8',c:'#a9c99a'},child:{name:'小孩',c:'#ffcf9a'}
}
/** Everybody who can speak: a hero by number, somebody by name. */
export const speaker=who=>FACE[who]||{name:heroes[who-1].name,bust:[2,3,4,5,6].includes(who)?null:'bust'+who,...(who===3?{figure:'npcace'}:{}),face:'face'+who,c:heroes[who-1].color,hero:who}

/** A map with nobody on it but the people of the story. */
class Stage extends Journey{
 // The rules of the dungeon that shares the map stay outside.
 constructor(world,z){super(world,z);this.mobs=[];this.points=[];this.pending=[];this.play=null}
 checkGuide(){} checkQuests(){} explore(){} deed(){} progress(){} tickSurge(){} tickRoads(){} tickScript(){} restock(){}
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
 /** A runner (Episode.runner) has eyes for one place only, until somebody
  * stands in its way or strikes it. */
 tickMob(e,dt){
  const w=this.world,t=e.prey
  if(e.moves&&!(e.stagger>this.t||e.stun>this.t||e.cast||e.dash)){
   if(w.lines||w.quiet||!live(e)){e.speed=0;return}
   if(e.stagger){e.stagger=0;e.tough=e.mtough;e.attackAt=this.t+.7}
   if(e.burn){burnTick(this,e);if(!live(e))return}
   return this.turnOf(e,dt)
  }
  if(!t||e.stagger>this.t||e.stun>this.t||e.cast||e.dash)return super.tickMob(e,dt)
  if(w.lines||w.quiet){e.speed=0;return}
  const p=w.actor,met=!p.dead&&dst(p,e)<(e.stubborn?0:26)
  if(met||e.hp<e.mhp*(e.stubborn?0:.985)){
   e.prey=null;e.aggro=p.id;e.attackAt=this.t+1;e.home={x:e.x,y:e.y}
   if(met){this.fx('nova',{x:(p.x+e.x)/2,y:(p.y+e.y)/2},{c:'#ffd08a',r:30,flash:.2,shake:.3});e.stagger=this.t+.7;e.met?.(e)}
   return
  }
  const a=dir(e,t),step=e.pace*dt;e.a=a;e.speed=e.pace
  this.grid.move(e,Math.sin(a)*step,Math.cos(a)*step*S)
  if(dst(e,t)<20){e.prey=null;e.reached?.(e)}
 }
 /** One with moves of its own (tales/moves.js): they come in order, and in
  * between it walks after whoever it is angry with. */
 turnOf(e,dt){
  const p=closest(this.players,e,Infinity,q=>live(q)&&!q.bot)||closest(this.players,e,Infinity,live)
  if(!p){e.speed=0;return}
  if(this.t>=e.attackAt&&e.moves.length){
   e.a=dir(e,p);e.attackAt=this.t+2
   e.moves[e.step++%e.moves.length](this,e,p);return
  }
  if(dst(e,p)>e.reach)this.chase(e,p,e.pace,dt,e.reach-4)
  else{e.speed=0;e.a=dir(e,p)}
 }
 kill(e,by){
  if(e.dead)return
  // Some of them only stop, and the story goes on from there.
  if(e.mercy){e.hp=1;e.spent=true;return}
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
 constructor(id,hero=1,{name='',motion=true,control='wasd',look=0}={}){
  super({rng:seedRng(29),swarm:false})
  this.id=id;this.tale=tales[id];this.motion=motion;this.control=control;this.info=taleOf(id)
  // A hero's chapter is played as that hero, with the skills of one who has
  // been on the road for a while; the main story as whoever the player is.
  const own=this.info?.hero,lv=this.info?.lv||1
  this.hero=own||(heroes[hero-1]?hero:1);this.lv=lv
  const kit=createProfile(this.hero,lv>1,own?heroes[own-1].name:name||heroes[this.hero-1].name,lv>1?Math.max(8,lv):undefined)
  // The heroes of their own chapters wear their own clothes, not the dye of
  // the borrowed gear; the player keeps the look they came in with.
  kit.pins=own?[0,0]:unpackLivery(look)
  this.actor=player(this.alloc(),kit)
  this.flares=[];this.prints=[];this.bells=[];this.chains=[];this.meters=new Map()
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
  this.flares=[];this.prints=[];this.bells=[];this.chains=[];this.meters.clear()
  for(const q of this.crew)this.people.delete(q.id)
  this.crew=[];this.extras=[];this.lamps=[];this.pilot=null;this.cam=null;this.goalNow=null;this.each=null;this.way=null;this.tip=null
  this.scenes.add(g);g.enter(p,at);if(at.a!==undefined)p.a=at.a
  p.lastHit=-45;return g
 }
 /** A companion. act: 'follow' fights along, 'hold' keeps a post, else stands. */
 join(profile,name){return profile?.hero?super.join(profile,name):null}
 friend(hero,at,act='',more={}){
  const kit=createProfile(hero,false,heroes[hero-1].name);kit.xp=required(this.lv)
  const q=player(this.alloc(),kit,true)
  this.people.set(q.id,q);this.g.enter(q,at);q.a=at.a??dir(q,this.actor)
  Object.assign(q,{act,post:{x:q.x,y:q.y},face:q.a},more);this.crew.push(q);return q
 }
 /** Somebody of the crew is no longer there, or is there again. */
 away(q){this.g.leave(q);this.people.delete(q.id);q.gone=true}
 back(q,at){this.people.set(q.id,q);q.gone=false;this.g.enter(q,at);q.hp=q.mhp}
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
 foe(kind,x,y,{hits=4,lv=this.lv,name,hurt=1,model,scale=1,smoke=true}={}){
  const g=this.g,e=g.spawn(kind,{x,y},'tale'),unit=this.actor.stat.power*.62
  e.mhp=e.hp=Math.max(1,Math.round(hits*unit));e.lv=lv;e.attackAt=g.t+1.2;e.hurt=hurt
  if(name)e.name=name
  if(model)e.model=model
  e.scale*=scale;e.aggro=this.actor.id;e.free=true;if(smoke)g.fx('smoke',e,{c:'#5b5470',r:20});return e
 }
 /** One that runs past the hero to a place, e.g. to somebody who cannot fight.
  * Step in its way, or strike it, and it turns. stubborn: only falling stops it. */
 runner(kind,x,y,to,{pace=46,reached,met,stubborn=false,...more}={}){
  const e=this.foe(kind,x,y,more);Object.assign(e,{prey:to,pace,reached,met,stubborn,aggro:0});return e
 }
 /** The one at the end of a story: its own moves, its name at the top. */
 boss(kind,x,y,{moves,reach=30,pace=34,tough=130,mercy=false,...more}){
  const e=this.foe(kind,x,y,{hits:36,...more})
  Object.assign(e,{boss:true,elite:true,moves,reach,pace,mercy,mtough:tough,tough,step:0,attackAt:this.g.t+1.6});return e
 }
 /** Something that only stands there and can be looked at (or hit, in vain). */
 still(kind,x,y,more={}){
  const e=this.foe(kind,x,y,{smoke:false,...more});Object.assign(e,{dummy:true,aggro:0,attackAt:Infinity,name:more.name||''});return e
 }
 /** A place to press. Resolves once the hero has used it. */
 press(at,name,{hint=true,as='use',...more}={}){
  const id=as+this.alloc();this.g.points.push({id,kind:'mechanism',lit:true,marked:true,touch:true,name,...at,...more});this.touched=null
  if(hint)this.hint('use','走进光圈，点“互动”','走进光圈，按 F')
  return ()=>{
   if(this.touched!==id)return false
   this.g.points=this.g.points.filter(b=>b.id!==id);this.touched=null;if(hint)this.hint();return true
  }
 }
 /** Several places at once; the answer is in e.picked. */
 choose(list,more={}){
  const ids=list.map(([at,name])=>{const id='use'+this.alloc();this.g.points.push({id,kind:'mechanism',lit:true,marked:true,touch:true,name,...at,...more});return id})
  this.touched=null
  return ()=>{
   const i=ids.indexOf(this.touched);if(i<0)return false
   this.g.points=this.g.points.filter(b=>!ids.includes(b.id));this.touched=null;this.picked=i;return true
  }
 }
 /** Light that fades again, or goes on until its own `until` is moved.
  * look: 1 a mote in the air, 0 light on the ground only, 2 a pool with an edge. */
 flare(x,y,sec=6,r=44,k=.7,c=this.tint,look=1){const q={x,y,r,k,c,look,from:this.time,until:this.time+sec};this.flares.push(q);return q}
 /** A small bell with a name on it. h: how high it hangs, 0 on the ground. */
 hang(x,y,more={}){const b={x,y,h:0,lit:0,...more};this.bells.push(b);return b}
 /** A line of footprints along a path; returns them, to be lit one by one. */
 tread(path,{gap=11,size=1,lit=0,c='#9fc4ff',cut=false,wander=2}={}){
  const out=[];let left=0,side=1
  for(let i=1;i<path.length;i++){
   const [x0,y0]=path[i-1],[x1,y1]=path[i],d=Math.hypot(x1-x0,(y1-y0)/S),a=Math.atan2(x1-x0,(y1-y0)/S)
   for(let q=left;q<d;q+=gap){const f=q/d,w=Math.sin((q+i*37)*.09)*wander;out.push([x0+(x1-x0)*f+w,y0+(y1-y0)*f,a,side,size,lit,c,cut&&side>0]);side=-side;left=q+gap-d}
  }
  this.prints.push(...out);return out
 }
 /** The colour of this story's own light, as red, green, blue. */
 tint=undefined
 /** A small bar at the top: how warm, how long, how much. No value removes it. */
 meter(name,k,c='#ffcf73'){if(k===undefined)this.meters.delete(name);else this.meters.set(name,{k:clamp(k,0,1),c})}
 key(i){return (this.control==='mouse'?'QWER':'QERT')[i]}
 /** Used a skill since the last time this was asked. */
 struck(i){const n=this.used[i];this.used[i]=false;return !!n}
 clear(){return !this.g.mobs.some(v=>live(v)&&!v.dummy)}
 near(x,y,r=40){return Math.hypot(x-this.actor.x,(y-this.actor.y)/S)<r}
 /** A blow about to land where the hero stands. */
 danger(){const p=this.actor,g=this.g;return !(p.invuln>g.t)&&g.threats.some(h=>h.cue&&!h.support&&expose(p,h))}
 say(...lines){
  this.said=(this.said||0)+1
  this.lines=lines.map(([who,text,more])=>{
   const voice=openingClip(who,text)
   return {who:who==='me'?this.hero:who,text,...more,...(voice?{voice}:{})}
  }).filter(l=>l.text)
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
 end(text,ask){this.ending={text,ask,at:this.time,keep:this.info?.keep};this.quiet=true;return ()=>false}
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
  for(const q of [p,...this.crew])if(!q.gone&&!q.dead&&q.hp<q.mhp*(q.bot?.6:.18))q.hp=q.mhp*(q.bot?.6:.18)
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
  this.each?.()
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
  const chief=this.g.mobs.find(v=>v.boss&&live(v)&&v.moves);if(chief)f.boss=chief.id
  f.tone=this.toneNow||this.toneTo;f.tale=true;f.hush=this.talking||this.quiet
  f.lights=this.lamps.filter(b=>b.lit).map(b=>[b.x,b.y-4,30,.62])
  this.flares=this.flares.filter(q=>q.until>this.time)
  for(const q of this.flares)f.lights.unshift([q.x,q.y,q.r,q.k*clamp((q.until-this.time)*1.2,0,1)*clamp((this.time-q.from)*4,0,1),q.c,q.look])
  if(s)f.lights.unshift([s.x,s.y,26,.7])
  if(this.prints.length)f.prints=this.prints
  if(this.bells.length)f.bells=this.bells
  if(this.chains.length)f.chains=this.chains
  return f
 }
}
