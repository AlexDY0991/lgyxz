/** 钟印 at work (the cards themselves are in marks.js): the hooks a fight calls,
 * and when a scene deals. A hero without marks costs nothing here. */
import {U,dst,dir,step} from './core.js'
import {live,setHero} from './combat.js'
import {KEEPS,keepOf} from './tales/list.js'
import {MARK_MAX,BELLS,DUOS,readMark,blankMarks,pealOf,dealMarks,plainMark,takeMark} from './marks.js'
/** Seconds to choose: alone the fight stands still for it, in a party not. */
const ALONE=60,TOGETHER=25
/** How long marks of the open field last after the last one. */
export const HUNT_TIME=360
const val=(p,id)=>{const lv=p.marks?.have[id];return lv?readMark(id).n(lv)/100:0}
const duo=(p,k)=>!!p.marks?.duo.includes(k)
const can=p=>!!p.marks&&!p.duel&&!p.scene?.brawl
const every=(p,key,n)=>{const c=p.marks.count;c[key]=(c[key]||0)+1;if(c[key]<n)return false;c[key]=0;return true}
const once=(g,p,key,s)=>{if(p.cool['mk'+key]>g.t)return false;p.cool['mk'+key]=g.t+s;return true}
const col=b=>BELLS[b].c
/** Numbers that sit on the sheet all trip long. */
export function applyMarks(s,m){
 if(!m)return s
 const v=id=>m.have[id]?readMark(id).n(m.have[id])/100:0
 s.crit=Math.min(.8,s.crit+v('forge.soul'));s.cool=(s.cool||0)+v('gale.cast')
 s.pace+=v('gale.soul');s.roll=Math.min(.7,(s.roll||0)+v('gale.roll'))
 return s
}
const near=(g,p,o,r)=>g.foes(p).filter(v=>!v.dead&&!v.gone&&dst(v,o)<=r+(v.radius||0)).sort((a,b)=>dst(a,o)-dst(b,o))
export function burn(g,p,v,n,power){
 if(!power||v.dummy&&!v.hp)return
 const b=v.burn&&v.burn.until>g.t?v.burn:{n:0,next:g.t+.5}
 b.n=Math.min(5,b.n+n);b.until=g.t+4;b.power=Math.max(b.power||0,power);b.by=p.id;v.burn=b
 if(b.n===5&&duo(p,'heart')){
  v.burn=null;g.fx('meteor',v,{c:'#ff8a3a',r:44,flash:.4,shake:.5,source:p.id});g.splash(p,v,2.6*U,1.5,'#ff8a3a')
 }
}
export function chill(g,p,v,n,power,hold=false){
 const c=v.chill&&v.chill.until>g.t?v.chill:{n:0}
 if(v.frostbound>g.t)return
 c.n+=n;c.until=g.t+5;v.chill=c;if(!v.boss)g.slowMob(v,.25,2)
 if(c.n<5&&!hold)return
 v.chill=null;v.frostbound=g.t+(v.boss?5:1.4)
 g.fx('nova',v,{c:col('frost'),r:26,flash:.25,source:p.id});g.fx('number',v,{who:v.id,text:'冻住',c:col('frost'),style:'word'})
 if(!v.boss&&!v.player){v.stun=Math.max(v.stun||0,g.t+(v.elite||v.chief?.7:1.3));if(!v.elite&&!v.chief)g.cancel(v)}else if(v.boss)g.stagger(p,v,14)
 const lit=v.burn&&v.burn.until>g.t
 if(power)g.hit(p,v,power)
 if(lit&&duo(p,'steam')){g.fx('smoke',v,{c:'#e8f4ff',r:46});g.splash(p,v,3*U,1.8,'#dff2ff')}
}
/** Arrows of light: each finds a foe of its own while there are enough. */
export function arrows(g,p,n,power,from=p,first=null){
 if(duo(p,'chorus'))n+=2
 const list=near(g,p,p,9.5*U);if(!list.length)return
 if(first&&list.includes(first)){list.splice(list.indexOf(first),1);list.unshift(first)}
 for(let i=0;i<n;i++)g.after(.05*i,()=>{
  let v=list[i%list.length];if(!v||v.dead||v.gone)v=near(g,p,p,9.5*U)[0];if(!v)return
  const time=.1+dst(from,v)/640
  g.fx('bolt',step(from,from.a+(i-n/2)*.5,10),{to:{x:v.x,y:v.y},c:col('dawn'),duration:time,source:p.id,basic:9,silent:i>0})
  g.after(time,()=>{if(!v.dead&&!v.gone)g.hit(p,v,power,null,'mark')},p)
 },p)
}
export function moths(g,p,n,power){
 for(let i=0;i<n;i++)g.after(.09*i,()=>{
  const list=near(g,p,p,9*U),v=list[i%Math.max(1,list.length)];if(!v)return
  const time=.34+dst(p,v)/420
  g.fx('bolt',step(p,p.a+1.6+i*1.3,16),{to:{x:v.x,y:v.y},c:col('moon'),duration:time,arch:22+6*(i%3),source:p.id,key:'H13P',silent:i>0})
  g.after(time,()=>{if(!v.dead&&!v.gone){g.hit(p,v,power,null,'mark');g.heal(null,p,p.mhp*.008,true)}},p)
 },p)
}
/** A basic attack landed. */
export function markBasic(g,p,v){
 if(!can(p))return
 const n=val(p,'dragon.hit');if(n)burn(g,p,v,1,n)
 const bud=val(p,'bloom.hit');if(bud&&every(p,'bud',4))g.guard(p,p,p.mhp*bud,4,col('bloom'))
 const boom=val(p,'forge.hit');if(boom&&every(p,'boom',3)){g.fx('meteor',v,{c:col('forge'),r:32,flash:.25,shake:.3,source:p.id});g.splash(p,v,2.4*U,boom,col('forge'))}
 const spin=val(p,'gale.hit');if(spin){const u=near(g,p,v,5*U).find(u=>u!==v);if(u){g.fx('bolt',v,{to:{x:u.x,y:u.y},c:col('gale'),duration:.12,silent:true,source:p.id});g.after(.12,()=>{if(!u.dead&&!u.gone)g.hit(p,u,spin,null,'mark')},p)}}
 const pair=val(p,'dawn.hit');if(pair&&every(p,'pair',3))arrows(g,p,2,pair,p,v)
 const wave=val(p,'song.hit');if(wave&&every(p,'wave',4)){g.fx('nova',p,{c:col('song'),r:3.4*U,flash:.2,source:p.id});g.splash(p,p,3.4*U,wave,col('song'))}
 const cold=val(p,'frost.hit');if(cold)chill(g,p,v,1,Math.max(cold,val(p,'frost.cast')))
 const moth=val(p,'moon.hit');if(moth&&every(p,'moth',5)){moths(g,p,1,moth);g.heal(null,p,p.mhp*.02,true)}
 if(p.shield>0&&duo(p,'dew'))arrows(g,p,1,.4,p,v)
}
/** A skill touched a foe, once for each foe and cast. */
export function markSkill(g,p,v,ctx,amount){
 if(!can(p))return
 if(ctx.ult){
  const ice=val(p,'frost.burst');if(ice)chill(g,p,v,5,ice,true)
  return
 }
 const n=ctx.seen.size
 const heat=val(p,'dragon.cast');if(heat)burn(g,p,v,2,heat)
 const cold=val(p,'frost.cast');if(cold)chill(g,p,v,3,Math.max(cold,val(p,'frost.hit')))
 if(n===1){
  const spray=val(p,'forge.cast');if(spray){g.fx('meteor',v,{c:col('forge'),r:32,flash:.2,source:p.id});g.splash(p,v,2.4*U,spray,col('forge'))}
  if(duo(p,'presto')&&p.cool[ctx.key]>g.t)p.cool[ctx.key]-=1
 }
 const again=val(p,'song.cast');if(again&&n<=5)g.after(.55,()=>{if(!v.dead&&!v.gone){g.fx('burst',v,{c:col('song'),r:20,flash:.12,source:p.id});g.hit(p,v,again,null,'mark')}},p)
}
/** A skill leaves the hand; `wounds` says it is one that deals damage. */
export function markCast(g,p,key,ult,wounds,ctx){
 if(!can(p))return
 const t=g.t
 if(ult){
  const rage=val(p,'dragon.burst');if(rage)p.state.rage={until:t+8,n:rage}
  const yard=val(p,'bloom.burst');if(yard)for(const q of g.friends(p))if(!q.dead&&dst(p,q)<12*U)g.guard(p,q,q.mhp*yard,8,col('bloom'))
  const quake=val(p,'forge.burst');if(quake)for(let i=1;i<4;i++)g.after(.5+i*.45,()=>{g.fx('nova',p,{c:col('forge'),r:4*U,flash:.3,shake:.7,source:p.id});g.splash(p,p,4*U,quake,col('forge'))},p)
  const wind=val(p,'gale.burst');if(wind)p.state.gust={until:t+8,n:wind}
  const dawn=val(p,'dawn.burst');if(dawn)g.after(.5,()=>arrows(g,p,6,dawn),p)
  const encore=val(p,'song.burst');if(encore)for(const k of p.book)if(k!==key&&p.cool[k]>t)p.cool[k]=t+(p.cool[k]-t)*(1-encore)
  const swarm=val(p,'moon.burst');if(swarm)g.after(.4,()=>moths(g,p,5,swarm),p)
  return
 }
 const thorn=val(p,'bloom.cast');if(thorn){g.fx('nova',p,{c:col('bloom'),r:3*U,flash:.2,source:p.id});g.splash(p,p,3*U,thorn,col('bloom'))}
 const shots=val(p,'dawn.cast');if(shots)arrows(g,p,3,shots)
 const dew=val(p,'moon.cast');if(dew)g.heal(null,p,p.mhp*dew,true)
 const rise=val(p,'song.soul')
 if(rise&&wounds){const c=p.marks.count;if((c.rise||0)>=3){c.rise=0;ctx.boost=(ctx.boost||1)*(1+rise);g.fx('ward',p,{c:col('song'),who:p.id,r:20})}else c.rise=(c.rise||0)+1}
}
export function markRoll(g,p,from){
 if(!can(p))return
 const t=g.t,fire=val(p,'dragon.roll')
 if(fire){
  const to=step(from,p.dash?dir(from,p.dash.to):p.a,3.4*U)
  for(let i=0;i<3;i++)g.after(.25+i*.7,()=>{
   for(let k=0;k<3;k++)g.fx('burst',{x:from.x+(to.x-from.x)*k/2,y:from.y+(to.y-from.y)*k/2},{c:col('dragon'),r:20,flash:.12,source:p.id,silent:k>0})
   const seen=new Set()
   for(let k=0;k<3;k++)for(const v of near(g,p,{x:from.x+(to.x-from.x)*k/2,y:from.y+(to.y-from.y)*k/2},1.5*U))if(!seen.has(v.id)){seen.add(v.id);g.hit(p,v,fire,null,'mark');burn(g,p,v,1,Math.max(.1,val(p,'dragon.hit')))}
  },p)
 }
 const petal=val(p,'bloom.roll');if(petal&&once(g,p,'petal',3))g.guard(p,p,p.mhp*petal,3,col('bloom'))
 const temper=val(p,'forge.roll');if(temper){p.state.keen=true;p.state.temper=temper}
 if(val(p,'gale.roll'))p.state.wind=Math.max(p.state.wind||0,t+2)
 const shots=val(p,'dawn.roll');if(shots)g.after(.12,()=>arrows(g,p,3,shots),p)
 const breath=val(p,'song.roll');if(breath)for(const k of p.book)if(p.cool[k]>t)p.cool[k]-=breath*100
 const ice=val(p,'frost.roll');if(ice){g.fx('nova',from,{c:col('frost'),r:3*U,flash:.2,source:p.id});for(const v of near(g,p,from,3*U)){g.hit(p,v,ice,null,'mark');chill(g,p,v,1,val(p,'frost.hit'))}}
 const shade=val(p,'moon.roll');if(shade&&once(g,p,'shade',5))g.heal(null,p,p.mhp*shade)
 if(duo(p,'night'))moths(g,p,2,.4)
}
/** Somebody hit this hero. */
export function markHurt(g,p,e){
 if(!can(p)||!e||e.dead||e.player)return
 const n=val(p,'bloom.soul');if(n&&once(g,p,'spike',.5)){g.fx('burst',e,{c:col('bloom'),r:18,flash:.12,source:p.id});g.hit(p,e,n,null,'mark')}
}
export function markKill(g,p,e){
 if(!can(p))return
 if(e.burn&&duo(p,'wildfire'))for(const v of near(g,p,e,5.5*U).filter(v=>v!==e).slice(0,3)){g.fx('bolt',e,{to:{x:v.x,y:v.y},c:col('dragon'),duration:.2,arch:10,silent:true,source:p.id});burn(g,p,v,3,e.burn.power)}
}
/** Share by which a blow lands harder. */
export function markEdge(g,p,v){
 if(!can(p))return 1
 const t=g.t,s=p.state;let n=1
 if(v.burn?.until>t)n+=val(p,'dragon.soul')
 if(v.slowUntil>t||v.frostbound>t||v.chill?.until>t)n+=val(p,'frost.soul')
 if(v.frostbound>t&&duo(p,'shatter'))n+=.4
 if(s.rage?.until>t)n+=s.rage.n
 if(dst(p,v)>5*U)n+=val(p,'dawn.soul')
 return n
}
/** How much quicker the next swing comes. */
export const markHaste=(g,p)=>p.state.gust?.until>g.t?1/(1+p.state.gust.n):1
/** Every tenth of a second or so for each hero with marks. */
export function markTick(g,p,dt){
 if(!can(p)||p.dead)return
 const t=g.t,fighting=p.engaged>t
 if(p.shield>0&&duo(p,'garden'))g.heal(null,p,p.mhp*.015*dt,true)
 if(!fighting)return
 const lamp=val(p,'moon.soul');if(lamp&&once(g,p,'lamp',4))moths(g,p,1,lamp)
 const bell=pealOf(p.marks)
 if(bell&&once(g,p,'peal',9)&&near(g,p,p,7*U).length)peal(g,p,bell)
}
/** 满钟: the whole bell sounds. */
function peal(g,p,bell){
 const c=col(bell),r=6.5*U
 g.fx('nova',p,{c,r,flash:.5,shake:1,source:p.id});g.fx('rise',p,{who:p.id,r:34,c,flash:.3})
 g.fx('number',p,{text:'满钟',c,style:'word',who:p.id})
 for(const v of near(g,p,p,r)){
  g.hit(p,v,1.3,null,'mark')
  if(v.dead)continue
  if(bell==='dragon')burn(g,p,v,3,Math.max(.12,val(p,'dragon.hit'),val(p,'dragon.cast')))
  if(bell==='frost')chill(g,p,v,3,.6)
  if(bell==='forge')g.stagger(p,v,18)
 }
 if(bell==='bloom')g.guard(p,p,p.mhp*.1,6,c)
 if(bell==='gale')for(const k of p.book)if(p.cool[k]>g.t)p.cool[k]-=1.5
 if(bell==='dawn')arrows(g,p,6,.4)
 if(bell==='song')p.marks.count.rise=3
 if(bell==='moon'){moths(g,p,4,.4);g.heal(null,p,p.mhp*.04)}
}
/** Fire on a body, twice a second. */
export function burnTick(g,v){
 const b=v.burn
 if(!b||v.dead)return
 if(b.until<g.t){v.burn=null;return}
 if(b.next>g.t)return
 b.next=g.t+.5
 const p=g.players.find(q=>q.id===b.by)
 if(!p||p.dead||p.scene!==g){v.burn=null;return}
 g.hit(p,v,b.power*b.n*.5,null,'burn')
}
/** What the player's own screen needs. */
export const marksView=(g,p)=>{
 const m=p.marks
 if(!m&&!p.owed&&!p.dealt)return undefined
 return {have:m?.have||{},duo:m?.duo||[],peal:m?pealOf(m):'',offer:p.dealt||undefined,owed:p.owed||0,again:m?.again||0,left:p.dealtUntil?Math.max(0,Math.ceil(p.dealtUntil-g.world.time)):0,fades:p.marksUntil&&!g.z.dungeon?Math.max(0,Math.ceil(p.marksUntil-g.world.time)):0}
}

// ---- When a scene deals ------------------------------------------------------
const people=g=>g.players.filter(p=>!p.bot)
/** Which scenes lend marks: every dungeon, not the arena or the night modes. */
export const lends=z=>!!z.dungeon&&!z.arena&&!z.trial
export function dropMarks(p){
 if(!p.marks&&!p.owed&&!p.dealt)return
 p.marks=null;p.owed=0;p.dealt=null;p.dealtUntil=0;p.marksUntil=0;p.marksRun=''
 setHero(p)
}
/** A hero walks in: a new run starts with empty hands and one card at the
 * door; the next floor keeps everything; elsewhere the marks fade. */
export function arriveMarks(g,p){
 if(p.bot||p.duel||!g.world.marks)return
 if(lends(g.z)&&g.run){
  if(p.marksRun===g.run.id)return
  dropMarks(p);p.marksRun=g.run.id;p.marks=blankMarks()
  // 阿芯的打火石: one more look at the cards.
  if(keepOf(p.data)==='flint')p.marks.again++
  if(g.z.index===0)p.owed=1
 }else if(g.z.dungeon||g.z.id===8||!(p.marksUntil>g.world.time))dropMarks(p)
}
/** One card more for everybody still in the run. */
export function oweMarks(g,why=''){
 for(const p of people(g))if(p.marks&&p.marksRun===g.run?.id&&!p.disconnected){p.owed=(p.owed||0)+1;if(why)g.note(p,why,'bell5','learn')}
}
/** A champion of the open field leaves a mark that fades again. */
export function huntMark(g,p){
 if(p.bot||p.duel||p.dead||g.z.dungeon||p.stat.lv<3||!g.world.marks)return
 if(!p.marks)p.marks=blankMarks()
 p.marksUntil=g.world.time+HUNT_TIME
 if(p.marks.n<5)p.owed=Math.min(1,(p.owed||0)+1)
}
/** Alone in a dungeon the clock waits while the hero chooses. */
export const choosing=g=>{
 if(!g.run||g.clear)return false
 const all=people(g)
 return all.length===1&&!!all[0].dealt&&!all[0].disconnected&&all[0].dealtUntil>g.world.time
}
const calm=(g,p)=>!p.dead&&!p.dash&&!p.hold&&!p.state.charge&&!g.bossActive&&!g.mobs.some(v=>live(v)&&!v.dummy&&v.aggro&&(g.z.dungeon||dst(v,p)<12*U))
export function tickMarks(g){
 const now=g.world.time
 for(const p of people(g)){
  if(p.marksUntil&&!g.z.dungeon&&p.marksUntil<=now){if(p.marks?.n)g.note(p,'野外的钟印散去了','bell5');dropMarks(p);continue}
  if(p.dealt){
   if(p.dealtUntil<=now)settleMark(g,p,plainMark(p.dealt,p.marks))
   continue
  }
  if(!(p.owed>0)||p.disconnected||g.t<p.entered+1.2||!calm(g,p))continue
  p.owed--;deal(g,p)
 }
}
function deal(g,p){
 p.dealt=dealMarks(p.marks,g.rng,g.z.dungeon?g.z.index:0,g.run?KEEPS[keepOf(p.data)]?.bell:'')
 p.dealtUntil=g.world.time+(people(g).length===1&&g.run?ALONE:TOGETHER)
 p.input={...p.input,mx:0,my:0,attack:false}
}
/** The player's answer: 0–2 takes a card, 'again' deals new ones once. */
export function pickMark(g,p,i){
 if(!p.dealt||!p.marks)return
 if(i==='again'){
  if(!(p.marks.again>0))return
  p.marks.again--;deal(g,p);return
 }
 if(Number.isInteger(i)&&p.dealt[i])settleMark(g,p,i)
}
function settleMark(g,p,i){
 const card=p.dealt[i];p.dealt=null;p.dealtUntil=0
 if(!card)return
 const before=pealOf(p.marks),m=readMark(card.id)
 takeMark(p.marks,card);setHero(p)
 if(g.run)g.run.taken=(g.run.taken||0)+1
 g.fx('rise',p,{who:p.id,r:30,c:m.c,flash:.35});g.fx('nova',p,{c:m.c,r:54,flash:.2,source:p.id})
 const bell=pealOf(p.marks)
 if(bell&&bell!==before)g.note(p,'满钟 · '+BELLS[bell].name+'每隔一会儿会自己敲响',BELLS[bell].icon,'learn')
}
/** Every mark taken makes the floors still to come a little tougher. */
export const markBurden=run=>run?.taken?1+.04*run.taken/Math.max(1,run.size||1):1
