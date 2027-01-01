import {oiled} from './wayside.js'
import {lawDeal,lawTake} from './decree.js'
import { S,U,angleDist,dir,dst,clamp,heroes,step,skills } from './core.js'
import { remedy,POTION_CD,touch,stats,active,tally,SKILL_STEP,SKILL_CD } from './loot.js'
import { foeHit,mitigation } from './gear.js'
import {credit} from './tactics.js'
import { TUNE } from './tune.js'
import { levelled,levelBook } from './arena.js'
import { nav } from './world.js'
import { follow } from './nav.js'
import { bondsFor,applyBonds } from './bonds.js'
import { appearance } from './livery.js'
import { applyBoons,RIFT } from './boons.js'
import { wound } from './fallen.js'
import { styleCast,styleEdge,styleLand,styleHurt,styleFell,styleSwing,styleBreak,styleTake,styleHeal,novaWorth,novaTouch,refrain,retort,shade,reachOut,dawnShot,bloom,bite,moths,answer,haste,heft,thirdCut } from './stylecast.js'
import { way,styleOfSave,OWN_LV } from './styles.js'
import { forksAt } from './forks.js'
import { applyMarks,markBasic,markSkill,markCast,markRoll,markHurt,markKill,markEdge,markHaste,markTick } from './markcraft.js'

/** 晨星箭 draws this long, in seconds. */
export const CHARGE=1.5
/** Cells a chasing foe may search for a way round on a large map (about a
 * 450-unit square); a target further round than that is given up on. */
const CHASE_CELLS=24000
export const at=v=>({x:v.x,y:v.y})
export const playerColor=p=>heroes[p.hero-1]?.color||'#ffdd9b'
export const has=(p,key)=>p?.stat?.gear.includes(key)
// In three against three a hero whose player dropped out plays on by itself;
// one who drops out of a fight in the wild stands there a moment (feud.js).
export const live=p=>!!p&&!p.dead&&!p.gone&&(!p.disconnected||!!p.duel?.trio||!!p.caught)
export const inside=(p,o,r)=>dst(p,o)<=r+(p.radius||0)
export const unitsIn=(list,o,r)=>list.filter(t=>live(t)&&inside(t,o,r))
export const within=(v,d)=>d>=0&&v<=d
export function closest(list,p,r=Infinity,predicate=null){
 let choice=null,m=r
 for(const e of list){
  if(!live(e)||predicate&&!predicate(e))continue
  const d=dst(p,e)-(e.radius||0)
  if(d<=m){m=d;choice=e}
 }
 return choice
}
export function ray(p,from,to,extra=0){
 const dx=to.x-from.x,dy=(to.y-from.y)/S,dist=dx*dx+dy*dy
 if(dist===0)return dst(p,from)
 const t=clamp(((p.x-from.x)*dx+(p.y-from.y)/S*dy)/dist,0,1)
 return Math.hypot(p.x-from.x-t*dx,(p.y-from.y)/S-t*dy)-extra
}
export function expose(v,h){
 const margin=v.radius||0
 if(h.shape==='line')return ray(v,h,h.to,margin)<h.r
 const d=dst(v,h)
 if(h.shape==='cone')return d<=h.r+margin&&angleDist(dir(h,v),h.a)<=h.angle
 if(h.shape==='ring')return d>=h.inner-margin&&d<=h.r+margin
 if(h.shape==='all')return true
 return d<=h.r+margin
}
const lerpSpeed=(a,b)=>(a||0)*.5+b*.5
export function animate(u,pose,time,duration){
 u.pose=pose;u.animAt=time;u.animEnd=time+duration
}
export function setHero(p,refill=false){
 const old=p.mhp?p.hp/p.mhp:1
 p.hero=p.model=p.data.hero;p.stat=p.even?levelled(p.hero,p.even==='trio'):applyBonds(p.mirror?{...p.mirror}:stats(p.data),p.bondList)
 if(!p.even){applyBoons(p.stat,p.boons);applyMarks(p.stat,p.marks)}
 p.name=p.data.name||heroes[p.hero-1].name;p.radius=6;p.mhp=p.stat.hp
 p.hp=refill?p.mhp:Math.min(p.mhp,Math.round(old*p.mhp))
 p.style=p.even?0:p.mirror?p.mirrorStyle||0:styleOfSave(p.data)
 p.fork=p.even?null:p.mirror?p.mirrorFork||null:forksAt(p.data,p.stat.lv)
 p.look=p.bot?0:appearance(p.data)
 p.book=[...(p.even?levelBook(p.hero):p.loan||active(p.data))]
}
export function player(id,profile,bot=false){
 let p={id,bot,data:profile,player:true,x:0,y:0,a:2.4,speed:0,hp:1,mhp:1,mail:[],seen:0,disconnected:false,input:{},cool:{},state:{},motion:0,roll:2}
 setHero(p,true)
 return p
}
export function rest(p,t,clear=false){
 setHero(p,true)
 Object.assign(p,{dead:false,gone:false,invuln:t+1,down:0,cast:null,lock:0,pin:0,buffer:null,strike:null,engaged:0,target:0,animEnd:0,actUntil:0,stun:0,
  pose:'',speed:0,route:null,busy:0,autoUse:null,attackAt:0,afterCombat:0,charges:0,shield:0,ward:null,stack:0,soulAt:0,thornAt:null,companionAt:0,
  state:{},echo:[],dash:null,lift:0,lastDash:-10,dodgeCue:null,input:{},hold:null,slow:0,roll:2,rollAt:0,lastHit:-45,moveSum:0,chain:0,
  // Timers are absolute scene times; a new scene restarts its clock at 0.
  nextPing:0,flash:0,slowUntil:0,stagger:0,shell:0,mark:0,combo:0,comboAt:-9,opening:0,budget:0,drove:0,fix:(p.fix|0)+1})
 if(clear)p.cool={}
}
const shift=(unit,target,d)=>dst(unit,target)<=d?at(target):step(unit,dir(unit,target),d)
const ready=(u,key,t)=>!(u.cool[key]>t)
const cd=(u,key,t,delay)=>u.cool[key]=t+delay
const GOLD='#ffd98a',fire='#ff9b5e',sky='#99e6ff',wine='#f07b52',lilac='#dbbaff',moon='#ffe4a2',mint='#8ef6c9',dawn='#ffd98a',coral='#ff9fc0',rose='#ff9aa8'

/** Combat is authoritative in the room simulation. Renderers receive only
 * visual events, state readouts and the same telegraph geometry used for hits. */
export class Combat {
 constructor(world,z){
  this.world=world;this.z=z;this.grid=nav(z.id);this.t=0
  this.rng=world.rng;this.mobs=[];this.pets=[];this.players=[]
  this.fxQueue=[];this.pending=[];this.fields=[];this.threats=[]
 }
 id(){return this.world.alloc()}
 fx(type,pos,props={}){
  if(this.fxQueue.length>=350)return
  // A skill's picture may follow the way of fighting and the choice made.
  if(props.source&&(props.basic===12||/^H12[QWERP]$/.test(props.key))){
   // Emit zero explicitly for quick blades. Old duels omit the way entirely.
   const p=this.players.find(q=>q.id===props.source),s=way(p)
   if(s>=0){
    const i=props.basic?4:'QWERP'.indexOf(props.key[3]),fork=p.fork?.[i]
    props={way:s,...fork?{fork}:{},...props}
    if(i===2&&fork===1&&!s&&p.state.again>this.t)props.again=true
    if(i===4&&!s&&fork===2&&p.hp<p.mhp*.5)props.blood=true
   }
  }else if(props.source&&/^H\d\d[QWER]$/.test(props.key)){
   const p=this.players.find(q=>q.id===props.source),s=way(p),fork=s>=0?p.fork?.['QWER'.indexOf(props.key[3])]:0
   if(s>=0){
    props={way:s,...fork?{fork}:{},...props}
    // Describe who actually receives the group effect at each pulse.
    // The moonlight hits the ground, but healing is centred on its caster.
    if(type==='cast'&&!s&&['H07W','H07R','H10R'].includes(props.key)||
     s&&props.key==='H13R'&&(type==='nova'||type==='burst')){
     props.links=unitsIn(this.friends(p),p,10*U).map(q=>q.id)
    }
    if(s&&type==='cast'&&(props.key==='H11W'||props.key==='H10W')){
     props.ally=p.id;props.to=at(p)
    }
   }
  }else if(props.source&&(props.key==='H11K'||props.key==='H13P'||type==='hit'&&!props.key&&props.heavy&&!props.hero)){
   const p=this.players.find(q=>q.id===props.source),s=way(p)
   if(s>=0&&props.key)props={...props,way:s}
   // The retaliation in styleHurt emits an unkeyed heavy contact. Normal
   // hero hits always include the hero, even when they have no skill key.
   else if(s===1&&p.hero===11)props={...props,thorn:true}
  }
  this.fxQueue.push({type,x:pos.x,y:pos.y,...props})
 }
 note(p,text,icon='',mode='info',materials=0){
  if(p.bot)return
  if(p.mail.length>36)p.mail.shift()
  // Equal auto-loot batches are separate receipts, not duplicate tips.
  if(materials)p.mail.push({kind:'note',mode,text,icon,materials})
  else if(text&&p.mail.at(-1)?.text!==text)p.mail.push({kind:'note',mode,text,icon})
 }
 announce(text,icon='',mode='info'){for(const p of this.players)this.note(p,text,icon,mode)}
 after(delay,fn,owner=null){
  this.pending.push({end:this.t+delay,fn,owner})
 }
 field(type,pos,r,duration,c,props={}){
  const f={id:this.id(),type,...at(pos),r,c,start:this.t,end:this.t+duration,...(this.actor?{by:this.actor.id}:{}),...props}
  this.fields.push(f);return f
 }
 /** Who this hero can hurt: the map's foes, or in a duel only the other side. */
 foes(p){
  const d=p?.duel
  if(!d){
   const more=this.brawl&&p?.player?this.world.feud.rivalsOf(p):null
   return more?.length?this.mobs.concat(more):this.mobs
  }
  return d.phase==='fight'?d.sides[1-p.side].filter(q=>q.scene===this):[]
 }
 /** Who this hero can help: duellists stand apart from everybody else. */
 friends(p){
  if(p?.duel)return p.duel.sides[p.side]
  if(this.brawl&&p?.player)return this.players.filter(q=>!q.duel&&!this.world.feud.apart(p,q))
  return this.players.some(q=>q.duel)?this.players.filter(q=>!q.duel):this.players
 }
 rivals(p,v){return !!p.duel&&p.duel===v.duel&&p.side!==v.side&&p.duel.phase==='fight'||!!this.brawl&&this.world.feud.hostile(p,v)}
 /** Healing or shielding across a duel's border is never allowed. */
 parted(p,q){return p&&q&&p!==q&&(!!(p.duel||q.duel)&&(p.duel!==q.duel||p.side!==q.side)||!!this.brawl&&!!p.player&&!!q.player&&this.world.feud.apart(p,q))}
 /** Share of healing and shields that counts while heroes fight each other. */
 temper(p){return p.duel?TUNE.pvpHeal*this.world.duels.fade(p):this.brawl&&p.player&&this.world.feud.busy(p)?TUNE.pvpHeal:1}
 allies(p){return this.friends(p).concat(this.pets)}
 target(p,aim,range=175){
  return closest(this.foes(p),aim,33,v=>dst(v,p)<=range+v.radius)||
   this.foes(p).find(t=>live(t)&&t.id===p.lock&&inside(t,p,range))||
   closest(this.foes(p),p,range)
 }
 ally(p,aim,r=140){
  return closest(this.friends(p),aim,25,v=>inside(v,p,r))||p
 }
 impel(v,to,d,seconds=.24,lift=0){
  const spot=shift(v,to,d)
  v.dash={from:at(v),to:spot,duration:seconds,start:this.t,lift}
  v.a=dir(v,spot)
  v.hold=null;v.route=null;v.autoUse=null
  if(v.player&&has(v,'GB03')&&ready(v,'GB03',this.t)){
   v.echo=v.echo.filter(e=>e.key!=='GB03')
   v.echo.push({key:'GB03',power:.35,end:this.t+3,from:at(v)})
  }
 }
 slide(v,dt){
  const d=v.dash
  if(!d)return
  const k=clamp((this.t-d.start)/d.duration,0,1)
  const m=1-(1-k)**2,dx=d.from.x+(d.to.x-d.from.x)*m-v.x,dy=d.from.y+(d.to.y-d.from.y)*m-v.y
  this.grid.move(v,dx,dy,false)
  v.lift=d.lift*Math.sin(Math.PI*k)
  if(k>=1){v.dash=null;v.lift=0}
  v.speed=0
 }
 endWard(p){
  if(!p.ward)return
  let w=p.ward;p.ward=null;p.shield=0
  const owner=w.owner
  this.fx('shatter',p,{c:w.c,r:29})
  if(w.frost&&live(p)&&p.scene===this)this.frostNova(p)
  if(w.mirror&&live(owner)&&owner.scene===this)this.splash(owner,p,3*U,1.2,moon)
  if(has(p,'GA06')&&ready(p,'GA06',this.t)&&live(p)){
   cd(p,'GA06',this.t,6);this.splash(p,p,3*U,.8,sky)
  }
 }
 /** 温雪: an ice shield bursting slows and hurts everything close by. */
 frostNova(p){
  cd(p,'pass',this.t,10)
  this.fx('nova',p,{c:sky,r:3*U,flash:.3,shake:.4,source:p.id,key:'H08P'})
  for(const v of unitsIn(this.foes(p),p,3*U)){this.slowMob(v,.5,2);novaTouch(this,p,v);this.hit(p,v,novaWorth(p))}
 }
 /** Lending a hand: striking a foe, or mending and shielding somebody else.
  * What a dungeon pays asks for it (journey.js). Kept in world time, which
  * runs on from floor to floor. */
 lend(p){if(p.player)p.hand=this.world.time}
 guard(owner,p,n,seconds,c=moon,mirror=false,frost=false){
  if(!live(p)||this.parted(owner,p))return
  if(owner.state?.warm>this.t){n*=1.6;owner.state.warm=0}
  const amount=n*(1+(owner.stat?.heal||0))*this.temper(p)
  if(p.ward&&p.shield>amount&&p.ward.end>this.t+.6)return
  if(p.ward)this.endWard(p)
  p.ward={owner,end:this.t+seconds,c,mirror,frost};p.shield=amount
  if(owner!==p)this.lend(owner)
  this.fx('ward',p,{c,r:20,who:p.id});this.vigil(owner,p)
 }
 /** 守夜: whoever heals or shields, and whoever receives it, hits harder. */
 vigil(owner,p){
  if(!owner?.state||!has(owner,'SC02'))return
  owner.state.vigil=this.t+4
  if(p.player&&p.state)p.state.vigil=this.t+4
 }
 heal(owner,p,n,quiet=false){
  if(!live(p)||this.parted(owner,p))return 0
  const weak=p.hp<p.mhp*.6
  if(!quiet&&owner?.state?.warm>this.t){n*=1.6;owner.state.warm=0}
  if(owner?.player&&!owner.duel)n*=styleHeal(this,owner,p)
  const total=n*(1+(owner?.stat?.heal||0))*this.temper(p),amount=Math.min(total,p.mhp-p.hp)
  p.hp+=amount;if(owner?.sum)owner.sum.healed+=amount
  if(owner&&owner!==p&&amount>=1)this.lend(owner)
  // 合唱: half of what one singer is healed for reaches the other as well.
  const twin=!quiet&&!this.sung&&this.singer(p)
  if(twin){this.sung=true;try{this.heal(null,twin,total*.5)}finally{this.sung=false}}
  if(amount>=1&&!quiet){
   this.fx('number',p,{text:'+'+Math.round(amount),c:mint,who:p.id,style:'life'})
   this.fx('heal',p,{who:p.id,c:mint});if(owner)this.vigil(owner,p)
   if(weak&&p.player&&has(owner,'SB02')&&ready(owner,'SB02',this.t)){cd(owner,'SB02',this.t,6);this.guard(owner,p,p.mhp*.06,4,mint)}
   if(has(owner,'GB06')&&ready(owner,'GB06',this.t)){
    const b=closest(this.foes(owner),p,8*U)
    if(b){cd(owner,'GB06',this.t,4);this.fx('beam',p,{to:at(b),c:moon});this.hit(owner,b,.65)}
   }
  }
  return total-amount
 }
 /** Who shares 合唱 with this hero right now. */
 singer(p){
  for(const g of this.players){
   const d=g.state?.duet
   if(!(d?.end>this.t))continue
   const q=g===p?this.players.find(v=>v.id===d.id):d.id===p.id?g:null
   if(q&&live(q)&&live(g)&&!this.parted(p,q))return q
  }
  return null
 }
 /** Somebody a skill may pull, bind or stand in for: the party, companions,
  * or anyone in the same dungeon. Strangers on the road are left alone. */
 comrade(p,aim,r){
  const list=this.friends(p).filter(q=>q!==p&&live(q)&&inside(q,p,r)&&(this.z.dungeon||q.bot||p.bot||p.party&&q.party===p.party))
  return closest(list,aim,25)||list.sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0]||null
 }
 slowMob(e,value,seconds){
  if(e.boss)return
  if(e.player){e.slow=Math.max(e.slow,this.t+seconds*(1-(e.stat.ten||0)));return}
  e.slowUntil=this.t+seconds;e.slow=value
 }
 /** Hold a foe in place. A rival is held briefly, then cannot be held again
  * for a while, so one hero can never lock another down. */
 daze(v,seconds){
  if(!v.player){v.stun=this.t+seconds;return}
  if(v.steady>this.t){this.fx('number',v,{text:'抵抗',c:sky,style:'word',who:v.id});return}
  v.stun=Math.max(v.stun||0,this.t+Math.min(seconds,TUNE.pvpStun)*(1-(v.stat.ten||0)))
  v.steady=v.stun+TUNE.pvpSteady;v.hold=null;v.input={...v.input,mx:0,my:0}
  this.fx('number',v,{text:'眩晕',style:'word',c:'#ffd27a',who:v.id})
 }
 fracture(p,e,time=5){
  if(!live(e)||e.stagger>this.t||e.dummy)return
  e.tough=0;e.breakCount=(e.breakCount||0)+1;e.stagger=this.t+time
  this.cancel(e);e.dash=null;e.lift=0;e.speed=0;e.pose=''
  this.fx('break',e,{who:e.id,fracture:true,c:sky,r:46,flash:.53,shake:1.5});this.fx('number',e,{who:e.id,text:'破韧',c:sky,style:'word'})
  if(p?.stat){
   this.relic(p);styleBreak(this,p)
   if(has(p,'SD03')){e.loose=this.t+6;this.fx('ward',e,{c:'#e8b566',r:e.radius+16})}
   if(p.stat.tal?.chime)for(const q of this.friends(p))if(live(q)&&q.state)q.state.chime={until:this.t+6,n:p.stat.tal.chime}
  }
 }
 /** What a kill gives the one who made it. */
 spoils(p,e){
  const t=this.t,s=p.state
  if(p.marks)markKill(this,p,e)
  if(has(p,'GC06'))s.settled={n:Math.min(3,(s.settled?.until>t?s.settled.n:0)+1),until:t+8}
  if(p.stat.bless?.sip)this.heal(null,p,p.mhp*p.stat.bless.sip,true)
 }
 /** Talents, sets, legendary effects and blessings that change how hard a blow lands. */
 edge(p,v,broken){
  const s=p.state,k=p.stat.tal,b=p.stat.bless,t=this.t,weak=v.hp<v.mhp*.3
  let n=1
  if(s.snow?.until>t)n*=1+.03*s.snow.n
  if(s.settled?.until>t)n*=1+.05*s.settled.n
  if(s.chime?.until>t)n*=1+s.chime.n
  if(v.loose>t)n*=1.1
  if(weak&&has(p,'GC01'))n*=1.12
  if(k){
   if(broken)n*=1+(k.gap||0)
   if(weak)n*=1+(k.hunt||0)
   if(v.hp>v.mhp*.7)n*=1+(k.lead||0)
  }
  if(b)n*=(1+b.edge)*(b.rime&&v.slowUntil>t?1+b.rime:1)
  n*=styleEdge(this,p,v,broken)
  return p.marks?n*markEdge(this,p,v):n
 }
 relic(p){
  if(!has(p,'GR01')||!ready(p,'GR01',this.t))return
  let q=unitsIn(this.friends(p),p,250).filter(v=>v!==p).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0]
  cd(p,'GR01',this.t,15)
  this.guard(p,p,p.mhp*.08,4)
  if(q)this.guard(p,q,q.mhp*.08,4)
 }
 stagger(p,e,n,interrupt=false){
  if(!live(e))return
  n*=1+(p?.stat?.brk||0)
  if(e.openUntil>this.t)n*=1.5
  if(interrupt&&e.player&&e.hold){e.hold=null;this.fx('number',e,{text:'打断',c:sky,style:'word'})}
  if(interrupt&&e.cast?.blue){
   this.cancel(e);e.stun=this.t+1.15;e.attackAt=this.t+1.75
   this.fx('number',e,{text:'打断',c:sky,style:'word'});this.fx('break',e,{c:sky,r:22,flash:.25})
   if(has(p,'GA03')&&ready(p,'GA03',this.t)){
    const key=p.book.slice(0,3).sort((a,b)=>(p.cool[b]||0)-(p.cool[a]||0))[0]
    if(p.cool[key]>this.t)p.cool[key]-=1.5
    cd(p,'GA03',this.t,6)
   }
   this.relic(p)
  }
  if(e.tough>0&&n){
   e.tough=Math.max(0,e.tough-n)
   if(e.tough===0)this.fracture(p,e)
  }
 }
 splash(p,where,r,ratio,c,filter=null){
  this.fx('burst',where,{r,c,flash:.21})
  for(let v of unitsIn(this.foes(p),where,r))if(!filter||filter(v))this.hit(p,v,ratio)
 }
 hit(p,v,ratio,ctx=null,kind='proc',heavy=false){
  if(!live(v)||!v.player&&v.invuln>this.t||p.scene!==this||!live(p)||ratio<=0)return
  if(v.player&&!this.rivals(p,v))return
  const first=ctx&&!ctx.seen.has(v.id),direct=!!ctx||kind==='basic'
  const broken=v.stagger>this.t
  const frozen=p.hero===8&&v.frozen>this.t
  const marked=p.hero===9&&v.sunBy===p.id&&v.sunMark>this.t
  const seep=kind==='burn'
  // Tag the impact before a skill or proc can independently roll a crit.
  const basic=kind==='basic'||kind==='crit'||kind==='followup',swing=!ctx&&(kind==='basic'||kind==='crit')
  // Every hit can crit; basic attacks roll their own and arrive as 'crit'.
  if(kind!=='basic'&&kind!=='crit'&&!seep&&p.stat.cdmg&&this.rng()<p.stat.crit){kind='crit';ratio*=p.stat.cdmg}
  // 陨火: the first damaging skill soon after a roll hits harder throughout.
  if(ctx&&p.state.ember>this.t&&has(p,'SC01')){p.state.ember=0;ctx.boost=(ctx.boost||1)*1.4}
  // 回声: the same for a roll that let a blow pass.
  if(ctx&&p.state.dodged>this.t){p.state.dodged=0;ctx.boost=(ctx.boost||1)*1.25}
  if(ctx?.boost)ratio*=ctx.boost
  if(p.stat.boss&&(v.elite||v.boss||v.chief))ratio*=1+p.stat.boss
  // Foes above your level shrug off much of the blow: 11% less per level.
  const gap=p.player&&v.lv&&p.stat.lv?v.lv-p.stat.lv:0
  const reach=gap>0?Math.max(TUNE.gapFloor,1-TUNE.gapOut*gap):1
  let amount=ratio*p.stat.power*reach*(this.law?lawDeal(this,p):1)*this.edge(p,v,broken)*(p.state.chorus>this.t?1.1:1)*(broken?1.25:1)*(frozen?1.25:1)*(marked?1.1:1)*(v.shell>this.t?.48:1)*(p.state.blaze>this.t?1.1:1)*(p.state.zenith>this.t?1.15:1)*(p.state.vigil>this.t?1.08:1)*(v.opening>this.t?1.12:1)*oiled(p)
  // 赤霄 and 霜月: a crit or an ultimate opens a window of extra damage.
  if(kind==='crit'&&has(p,'SA01'))p.state.blaze=this.t+4
  // 碎影 fall to any skill, and to the second plain blow at the latest.
  if(v.shard)amount=Math.max(amount,v.mhp*(kind==='basic'||seep?.5:1))
  if(v.player){
   if(!p.duel)this.world.feud.struck(p,v)
   amount=this.hurt(v,p,0,{blow:amount*TUNE.pvp*this.world.duels.edge(p),physical:p.stat.main==='str'})
   if(!amount)return
   if(p.sum)p.sum.dealt+=amount
   p.lastHit=this.t;p.engaged=this.t+4.5
  }else{v.hp-=amount;if(this.law==='chain'&&!seep&&!v.dummy)this.sharePain(p,v,amount)}
  v.flash=this.t+.095;v.lastHit=this.t
  if(p.stat.leech&&p.player&&!v.dummy)this.heal(null,p,amount*p.stat.leech,true)
  if(!v.dummy&&!v.player){
   p.lastHit=this.t;p.engaged=this.t+4.5
   if(!v.aggro)v.aggro=p.id
   credit(v,p,amount,this.t)
   v.tags.set(p.id,this.t);this.lend(p)
  }
  const a=dir(p,v)
  if(!seep)this.fx('hit',v,{who:v.id,basic:basic?p.hero:undefined,c:ctx?.c||playerColor(p),r:ctx?.ult?26:heavy?19:14,source:p.id,key:ctx?.key,hero:p.player?p.hero:undefined,crit:kind==='crit',heavy:heavy||!!ctx?.ult,a})
  // Direct hits shove ordinary foes back a little; elites barely, bosses not
  // at all, and nothing is moved out of its own wind-up.
  if(direct&&!v.boss&&!v.dummy&&!v.player&&!v.cast&&!v.dash&&v.hp>0){
   const k=(heavy?6.5:ctx?3.8:2.2)*(v.elite?.3:1)
   this.grid.move(v,Math.sin(a)*k,Math.cos(a)*k*S)
  }
  if(!v.shard||kind==='crit')this.fx('number',v,{text:String(Math.round(amount)),who:v.id,c:seep?'#ff9a5a':ctx?.ult||kind==='crit'?'#ffcd75':'#f3e8d4',style:kind==='crit'?'crit':ctx?.ult?'ult':'',source:p.id})
  if(v.dummy)v.hp=v.mhp
  if(first)ctx.seen.add(v.id)
  if(broken&&direct&&has(p,'GR02')){
   let m=v.marks.get(p.id)||{}
   if(m.phase!==v.breakCount){
    m={phase:v.breakCount,total:0,record:true};v.marks.set(p.id,m)
    this.after(3,()=>{
     m.record=false
     if(live(v)){this.fx('meteor',v,{c:fire,r:32,flash:.36});this.hit(p,v,Math.min(1.8,m.total*.1/p.stat.power))}
    },p)
   }
   if(m.record)m.total+=amount
  }
  if(ctx||swing)styleLand(this,p,v,ctx,swing)
  if(v.hp<=0&&!v.dummy&&!v.player){v.hp=0;if(!v.dead){this.kill(v,p);styleFell(this,p,v)}}
  if(first&&p.marks)markSkill(this,p,v,ctx)
  if(!direct)return amount
  const t=this.t
  if(!ctx){
   if(has(p,'SD01'))p.state.snow={n:Math.min(5,(p.state.snow?.until>t?p.state.snow.n:0)+1),until:t+5}
   if(has(p,'GC04')&&(p.state.taps=(p.state.taps||0)+1)>=6){p.state.taps=0;this.splash(p,v,32,1.1,sky)}
   if(p.stat.bless?.twin&&live(v)&&this.rng()<p.stat.bless.twin)this.hit(p,v,.6,null,'followup')
  }else{
   if(p.stat.bless?.rime&&live(v))this.slowMob(v,.35,2)
   if(ctx.ult&&first&&ctx.seen.size===1&&has(p,'GC07')&&ready(p,'GC07',t)){
    cd(p,'GC07',t,10);for(const k of p.book.slice(0,3))if(p.cool[k]>t)p.cool[k]-=2
    this.fx('number',p,{text:'借时',c:'#f0cf8a',style:'word',who:p.id})
   }
  }
  if(ctx){
   if(!ctx.bonusUsed&&ctx.bonus){
    ctx.bonusUsed=true;this.splash(p,v,32,ctx.bonus,playerColor(p))
    if(p.hero===2)p.stack=0
    if(p.hero===7){p.stack=Math.max(0,p.stack-1);this.heal(p,p,p.mhp*.03)}
   }
   if(p.hero===4&&ready(p,'pass',this.t)){
    const patient=unitsIn(this.friends(p),p,8*U).filter(q=>q.hp<q.mhp).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0]
    if(patient){
     cd(p,'pass',this.t,3)
     this.fx('beam',v,{to:at(patient),c:mint,key:'H04P',source:p.id})
     this.heal(p,patient,p.stat.power*.65)
    }
   }
   if(first&&ctx.seen.size===3&&has(p,'GB01')&&ready(p,'GB01',this.t)){
    cd(p,'GB01',this.t,6);this.splash(p,v,3*U,.9,lilac)
   }
  }
  if(v.slowUntil>this.t&&has(p,'GA01')&&ready(p,'GA01',this.t)){
   cd(p,'GA01',this.t,5);this.splash(p,v,34,.75,mint)
  }
  if(has(p,'GA05')&&!p.book.includes('B03')&&p.stat.reach>=6&&ready(p,'GA05',this.t)){
   cd(p,'GA05',this.t,6);this.splash(p,v,25,.5,sky)
  }
  if(broken&&has(p,'GB05')&&v.breakUsers.get(p.id)!==v.breakCount){
   v.breakUsers.set(p.id,v.breakCount);this.fx('burst',v,{c:fire,r:25});this.hit(p,v,1.2)
  }
  return amount
 }
 hurt(p,e,ratio,props={}){
  const time=this.t
  if(!live(p)||p.invuln>time&&!props.must){
   // Only a blow actually avoided during the roll earns the cue. Overlapping
   // hits share one notice; spawn protection, revives and DoT ticks do not.
   if(live(p)&&p.player&&time-p.lastDash<=.351&&!props.dot&&ratio>0&&p.dodgeCue!==p.lastDash){
    p.dodgeCue=p.lastDash
    const precise=time-p.lastDash<=.15&&e?.foe&&!e.dummy&&!e.player&&!p.duel&&!p.bot&&this.z.id!==RIFT
    if(precise)p.state.counterUntil=time+1.5
    this.fx('number',p,{text:precise?'精准闪避 · 反击':'闪避成功',style:'word',c:precise?GOLD:sky,who:p.id,source:p.id,personal:true})
   }
   if(live(p)&&time-p.lastDash<=.36&&!props.dot&&has(p,'GC02')&&ready(p,'GC02',time)){cd(p,'GC02',time,6);p.state.dodged=time+4}
   if(live(p)&&p.hero===3&&time-p.lastDash<=.355&&ready(p,'pass',time)&&!props.dot){
    cd(p,'pass',time,6);p.state.final=true
    this.guard(p,p,p.mhp*.08,4,mint)
    this.fx('number',p,{text:'漂亮收场',style:'word',c:mint})
   }
   return
  }
  if(p.pet){
   p.hp-=ratio*1000;this.fx('hit',p,{c:lilac,r:10})
   if(p.hp<=0)this.removePet(p)
   return
  }
  p.lastHit=time;p.engaged=time+5
  if(e&&e.tags)e.tags.set(p.id,time)
  if(e?.dummy)return
  if(p.state.parry>time&&!props.dot&&!props.must){
   p.state.parry=0;this.fx('break',p,{c:mint,flash:.3,r:24})
   if(live(e)){this.stagger(p,e,25,true);this.hit(p,e,1.4)}
   return
  }
  if(p.state.sheath>time&&!props.dot&&!props.must){p.draw(true,e);return}
  const block=p.state.block>time&&e&&angleDist(dir(p,e),p.state.guardAngle)<1.78
  if(block&&!props.dot&&!props.must&&answer(this,p,e))return
  // Physical blows can be dodged outright.
  if(props.physical&&!props.must&&p.stat?.dodge&&this.rng()<p.stat.dodge){
   this.fx('number',p,{text:'闪避',style:'word',c:sky,who:p.id});return
  }
  const L=p.stat?.lv||1,foeLv=e?.lv||e?.stat?.lv||L,blow=props.blow
  // A foe's hit is set by level; armor or resistance takes its share off.
  let damage=props.must?p.mhp*ratio:(blow??ratio*foeHit(L))*(1-mitigation(props.physical?p.stat?.arm||0:p.stat?.res||0,foeLv))
  if(!props.must)damage*=block?.35:p.state.shell>time?.60:1
  if(!props.must){
   damage*=this.cover(p)*(p.state?styleTake(this,p):1)*(1-(p.stat?.bless?.plate||0))
   if(p.state.breath?.until>time)damage*=1-p.state.breath.n
   if(!blow)damage*=this.menace||1
   if(this.law)damage*=lawTake(this,p,e)
  }
  if(!props.must&&!props.dot&&!blow)damage*=!this.z.dungeon?TUNE.hitField:this.z.party?(e?.boss?TUNE.hitRaid:TUNE.hitRaidTrash):TUNE.hitSolo
  // Foes above your level hit harder, those below you softer.
  if(e?.lv&&p.stat?.lv){const d=e.lv-p.stat.lv;damage*=clamp(1+(d>0?TUNE.gapIn:.07)*d,.6,2.2)}
  // 替你挡: a heavy blow on a guarded friend lands on 顾山茶 instead, halved.
  const vow=p.state.vow
  if(vow?.end>time&&!props.dot&&!props.must&&damage>=p.mhp*.08){
   p.state.vow=null
   const g=this.players.find(q=>q.id===vow.id)
   if(g===p)damage*=.5
   else if(live(g)&&g.scene===this){
    this.fx('beam',p,{to:at(g),c:rose,key:'H11X',source:g.id});this.fx('number',p,{text:'替你挡',style:'word',c:rose,who:p.id})
    this.hurt(g,e,ratio*.5,{...props,...blow?{blow:blow*.5}:{}});return
   }
  }
  if(!props.must&&!props.dot&&damage>p.mhp*.2&&has(p,'GC03')&&ready(p,'GC03',time)){cd(p,'GC03',time,18);damage*=.5;this.fx('number',p,{text:'余温',c:'#ffb67a',style:'word',who:p.id})}
  const whole=damage
  if(!props.dot&&!props.must&&p.player)styleHurt(this,p,e)
  if((block||p.shield>0)&&!props.must){
   if(p.hero===1&&ready(p,'pass',time)){p.state.retort=true;cd(p,'pass',time,6)}
   if(has(p,'GA02')&&ready(p,'GA02',time)){p.state.roots=true;cd(p,'GA02',time,6)}
   if(p.shield>0){
    const take=Math.min(damage,p.shield)
    p.shield-=take;damage-=take
    if(p.ward?.owner?.sum)p.ward.owner.sum.healed+=take
    if(p.shield<.01)this.endWard(p)
   }
  }
  // Tenacity shortens slows and stuns.
  const ten=1-(p.stat?.ten||0)
  if(props.slow){
   if(p.insulated)p.insulated=false
   else p.slow=Math.max(p.slow,time+props.slow*ten)
  }
  if(props.stun&&!p.dead){
   p.stun=Math.max(p.stun,time+props.stun*ten);p.hold=null
   this.fx('number',p,{text:'眩晕',style:'word',c:'#ffd27a',who:p.id})
  }
  if(damage<.1)return blow?whole:undefined
  if(p.hero===11&&p.duel&&!props.dot&&p.stack<5&&++p.stack===5)this.fx('number',p,{text:'誓约已满',c:rose,style:'word',who:p.id})
  p.hp=Math.max(0,p.hp-damage);p.flash=this.t+.15
  if(!blow){
   this.fx('number',p,{text:'−'+Math.round(damage),who:p.id,c:'#fc9179',style:'hurt'})
   this.fx('hit',p,{r:12,c:wine,who:p.id,shake:ratio>.2?.85:0})
  }
  // 不倒: once in two minutes the last blow is not the last.
  if(p.hp<=0&&p.stat?.tal?.stand&&!p.duel&&ready(p,'stand',time)){
   cd(p,'stand',time,120);p.hp=1;this.guard(p,p,p.mhp*p.stat.tal.stand,5,GOLD);this.fx('number',p,{text:'不倒',c:GOLD,style:'word',who:p.id})
  }
  if(p.hp<=0){wound(this,p,e,props);this.down(p)}
  else if(p.hp/p.mhp<.35&&has(p,'GB02')&&ready(p,'GB02',time)){
   this.guard(p,p,p.mhp*.16,4);cd(p,'GB02',time,40)
  }
  if(!p.dead&&p.hp<p.mhp*.5&&has(p,'SD02')&&ready(p,'SD02',time)){cd(p,'SD02',time,10);this.guard(p,p,p.mhp*.1,5,'#ffb67a');p.state.warm=time+10}
  // 回气: a shield when it gets dangerous.
  if(!p.dead&&p.hp<p.mhp*.35&&p.stat?.tal?.second&&!p.duel&&ready(p,'second',time)){cd(p,'second',time,45);this.guard(p,p,p.mhp*p.stat.tal.second,6,mint);this.fx('number',p,{text:'回气',c:mint,style:'word',who:p.id})}
  if(p.marks&&!props.dot&&!p.dead)markHurt(this,p,e)
  if(!props.dot&&!p.dead&&!(p.shield>0)&&has(p,'SA02')&&ready(p,'SA02',time)){cd(p,'SA02',time,10);this.guard(p,p,p.mhp*.08,5,'#d9b27a')}
  return whole
 }

 /** 顾山茶 shields the people near her: 10% less damage within 6 yards, and
  * 30% less inside her 不落花城. */
 cover(p){
  let k=1,wall=1,slow=1
  for(const g of this.friends(p)){
   if(!live(g))continue
   const w=g.state.wall
   if(w?.end>this.t&&inside(p,w,6*U)&&(dst(p,w)<14||angleDist(dir(w,p),w.a)>1.45))wall=.55
   if(this.playing(g,p,2))slow=.88
   if(g.hero!==11||way(g)===1)continue
   if(g!==p&&inside(p,g,6*U))k=Math.min(k,shade(g))
   if(g.state.bastion>this.t&&inside(p,g.state.bastionAt,3.5*U))k=Math.min(k,k*.7)
  }
  return k*wall*slow
 }
 /** 换个调: is this tune (1 fast, 2 slow) of g's reaching p? */
 playing(g,p,tune){return g.state.tune===tune&&(g===p||way(g)!==1)&&live(g)&&g.book.includes('H07X')&&inside(p,g,10*U)}
 /** 羁绊: party mates standing on this map wake their shared bonds. */
 checkBonds(){
  if(this.z.arena)return
  const group=q=>q.party||(q.bot?'bots':'me'+q.id),heroesIn=new Map()
  for(const q of this.players){
   if(q.gone||q.disconnected||q.scene!==this)continue
   const k=group(q);if(!heroesIn.has(k))heroesIn.set(k,new Set());heroesIn.get(k).add(q.hero)
  }
  for(const q of this.players){
   if(q.scene!==this)continue
   const list=bondsFor(q.hero,heroesIn.get(group(q))||new Set()),key=list.map(b=>b.name).join('|')
   if(key===(q.bondKey||''))continue
   const before=(q.bondKey||'').split('|')
   q.bondKey=key;q.bondList=list;setHero(q)
   for(const b of list)if(!before.includes(b.name)){
    this.note(q,'羁绊 · '+b.name+'：'+b.text,'','info');this.fx('ward',q,{c:b.c,who:q.id,r:24})
   }
  }
 }
 /** Floors with a rule against striking say so here (journey.js). */
 bars(){return false}
 basic(p,v){
  if(p.attackAt>this.t||p.busy>this.t||!live(v)||this.bars(p,'hit'))return
  p.a=dir(p,v)
  const ranged=p.stat.reach>=6,c=playerColor(p)
  let crit=this.rng()<p.stat.crit
  const {keen,counterUntil,temper}=p.state
  if(keen){crit=true;p.state.keen=false;p.state.temper=0}
  const dawnUp=p.state.dawn>this.t,bash=p.hero===11&&p.stack>=5
  const stack=p.stack,combo=p.combo,comboAt=p.comboAt
  if(bash)p.stack=0
  // Melee chains three swings; the third is a heavier finisher with a longer
  // recovery. Ranged fires a steady stream. Both stay near the old 0.7/s.
  const swing=ranged?0:p.comboAt>this.t-1.3?p.combo%3+1:1
  const heavy=swing===3
  p.combo=swing;p.comboAt=this.t
  animate(p,ranged?'shot':heavy?'attack3':swing===2?'attack2':'attack',this.t,ranged?.42:heavy?.5:.38)
  p.attackAt=this.t+(ranged?.78:heavy?.8:.62)*(dawnUp?.72:1)*haste(this,p)*(this.friends(p).some(g=>this.playing(g,p,1))?.87:1)*(p.marks?markHaste(this,p):1)
  p.target=v.id
  const span=dst(p,v)
  // Only an uncommitted melee swing can be abandoned. A launched bolt,
  // or a cut already on screen, retains its direction and one hit.
  const cut=p.strike=ranged?null:{a:p.a,until:this.t+(heavy?.2:.13),keen,temper,bash,stack,combo,comboAt}
  // 黎晓: the farther the shot, the harder it lands (up to 40% at 8 yards).
  const far=p.hero===9&&way(p)!==1?1+reachOut(p)*clamp((span-3*U)/(5*U),0,1):1
  if(ranged)this.fx('bolt',p,{to:at(v),c,duration:span/475+.05,arch:p.hero===2?5:0,source:p.id,basic:p.hero})
  else this.after(heavy?.12:.06,()=>{
   if(cut.cancelled)return
   cut.committed=true
   this.fx('slash',p,{r:Math.min(span+10,heavy?54:46),a:cut.a,angle:heavy?1.25:.97,c,source:p.id,basic:p.hero,heavy,flip:swing===2})
  },p)
  this.after(ranged?span/475+.05:heavy?.2:.13,()=>{
   if(cut?.cancelled||!live(v)||v.scene!==this)return
   const third=p.hero===12&&p.stack===2
   const damage=(bash?1.5:ranged?.56:heavy?.66:.42)*heft(p)+(third?thirdCut(p):0)
   const counter=counterUntil>this.t&&counterUntil===p.state.counterUntil&&v.foe&&!v.player&&!v.dummy&&!p.duel
   const landed=this.hit(p,v,damage*(counter?1.2:1)*(keen&&temper?1+temper:1)*far*(crit?p.stat.cdmg||1.5:1),null,crit?'crit':'basic',heavy||bash||third)
   if(landed&&counter){
    delete p.state.counterUntil
    this.fx('number',v,{text:'反击',beat:'counter',style:'word',c:GOLD,who:v.id,source:p.id,personal:true})
   }
   if(landed&&p.marks)markBasic(this,p,v)
   if(landed&&p.hero===12){
    p.stack=(p.stack+1)%3
    if(third){
     this.fx('slash',p,{r:54,a:p.a,angle:1.35,c:fire,heavy:true,silent:true,key:'H12P',source:p.id})
     if(way(p)!==1)this.heal(p,p,p.mhp*.04)
    }
   }
   if(landed)styleSwing(this,p,v,{heavy,third,crit})
   if(bash&&way(p)>=0)bloom(this,p,v)
   else if(bash){
    this.fx('burst',p,{c:rose,r:3*U,flash:.3,shake:.5,source:p.id,silent:true,key:'H11P'});this.fx('number',p,{text:'盾击',c:rose,style:'word',who:p.id})
    for(const u of unitsIn(this.foes(p),p,3*U))if(!u.boss){u.taunt=p.id;u.tauntEnd=this.t+2}
    this.heal(p,p,p.mhp*.06)
   }
   if(p.hero===9&&live(v)&&(v.boss||v.elite||v.chief)){this.stagger(p,v,4);v.sunBy=p.id;v.sunMark=this.t+3}
   if(dawnUp&&way(p)===0&&live(v))this.hit(p,v,dawnShot(p),null,'followup')
   else if(dawnUp){
    const seen=new Set([v.id])
    for(let i=0;i<(way(p)===1?4:2);i++){
     const u=closest(this.foes(p),v,5*U,u=>!seen.has(u.id))
     if(!u)break
     seen.add(u.id);this.fx('bolt',v,{to:at(u),c:dawn,duration:.12,source:p.id,basic:9});this.hit(p,u,dawnShot(p),null,'followup')
    }
   }
   if(p.state.retort){p.state.retort=false;this.splash(p,v,2.6*U,retort(p),fire);if(way(p)!==1)this.heal(p,p,p.mhp*.05)}
   if(p.state.roots){p.state.roots=false;this.heal(p,p,p.mhp*.04)}
   if(p.hero===2&&span>=6*U&&p.stack<3){
    p.stack++
    if(p.stack===3)this.fx('number',p,{text:'手感已满',c:sky,style:'word'})
   }
   if(p.hero===5&&++p.stack>=3){
    p.stack=0;this.hit(p,v,.9);this.fx('beam',p,{to:at(v),c:moon,key:'H05P',source:p.id})
    const q=unitsIn(this.friends(p),p,8*U).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0]
    if(q)this.heal(p,q,p.stat.power*.60)
   }
   if(p.state.stride){
    const target=closest(this.foes(p),v,5*U,u=>u!==v)
    if(target){this.hit(p,target,.70,null,'followup');this.fx('bolt',v,{to:at(target),c:moon,silent:true})}
    p.state.stride=false
   }
  },p)
 }
 dodge(p,aim){
  if(!live(p)||p.roll<=0||p.dash||p.stun>this.t)return
  p.buffer=null
  const cut=p.strike
  if(cut&&!cut.committed&&!p.duel&&!p.bot&&this.z.id!==RIFT){
   cut.cancelled=true
   // Return a finisher that never left the weapon. The attack timer stays.
   p.combo=cut.combo;p.comboAt=cut.comboAt
   if(cut.keen){p.state.keen=true;p.state.temper=cut.temper}
   if(cut.bash)p.stack=Math.max(p.stack,cut.stack)
  }
  p.strike=null
  if(p.roll===2)p.rollAt=this.t+6*(1-(p.stat?.roll||0))
  p.roll--;p.lastDash=this.t;if(p.stat?.tal?.slip&&!p.duel)p.state.slip=this.t+2;p.invuln=this.t+.351;p.busy=this.t+.19;p.hold=null
  if(p.data&&!p.bot)tally(p.data,'rolls')
  p.lock=0;const q=p.input,left={x:p.x,y:p.y,a:p.a}
  let a=q.mx||q.my?Math.atan2(q.mx,q.my):aim?dir(p,aim):p.a
  const to=step(p,a,3*U)
  animate(p,'dodge',this.t,.32);this.impel(p,to,3*U,.265,.12)
  this.fx('rush',p,{to,c:sky,r:12,source:p.id,basic:8})
  if(has(p,'SC01')&&ready(p,'SC01',this.t)){cd(p,'SC01',this.t,5);p.state.ember=this.t+3}
  if(has(p,'GA04')&&ready(p,'GA04',this.t)){
   cd(p,'GA04',this.t,5);this.field('wind',p,22,2,sky,{to,by:p.id})
  }
  if(p.marks)markRoll(this,p,left)
 }
 potionCount(p){
  return p.duel?.kind==='arena'?0:this.run?.training?p.practicePotions:p.data.potions
 }
 potion(p){
  if(!live(p)||!ready(p,'potion',this.t))return
  if(p.duel?.kind==='arena')return this.note(p,'竞技场不能喝药','potion')
  if(!this.potionCount(p)){
   if(!p.bot)this.note(p,this.run?.training?'演练补给已用尽':'血药已用尽 · 云冠港红绫处补给','potion')
   return
  }
  if(p.hp>=p.mhp)return
  if(this.run?.training)p.practicePotions--
  else{p.data.potions--;touch(p.data)}
  cd(p,'potion',this.t,POTION_CD)
  this.heal(null,p,Math.round(p.mhp*remedy(p.stat.lv).percent/100*(1+(p.stat.tal?.wine||0))*(this.thin||1)))
 }
 /** A single intent, never a list of delayed commands. Only players using
  * buffered controls opt in. Revalidate live state and cooldown on release. */
 requestSkill(p,i,aim){
  if(!Number.isInteger(i)||i<0||i>3||!live(p)||p.stun>this.t)return
  const key=p.book[i],t=this.t
  if(!skills[key]||p.duel&&p.duel.phase!=='fight')return
  if(p.state.charge||key==='T01'){p.buffer=null;return this.cast(p,i,aim)}
  const at=Math.max(p.busy||0,p.cool[key]||0,p.strike?.until||0,p.dash?p.dash.start+p.dash.duration:0)
  if(at<=t&&!p.dash){p.buffer=null;return this.cast(p,i,aim)}
  if(at-t>.2+1e-6||p.hold||this.bars(p,'cast'))return
  p.buffer={i,key,aim,until:t+.2+1/30}
 }
 flushSkill(p){
  const b=p.buffer
  if(!b)return
  if(this.t>b.until||p.book[b.i]!==b.key||p.state.charge||p.hold||p.disconnected||p.stun>this.t){
   p.buffer=null;return
  }
  if(p.dash||p.busy>this.t||p.strike?.until>this.t||p.cool[b.key]>this.t)return
  p.buffer=null
  this.cast(p,b.i,b.aim)
 }
 /** Skill-specific behavior. All durations are seconds, positions are projected. */
 cast(p,index,aim){this.actor=p;try{this.perform(p,index,aim)}finally{this.actor=null}}
 perform(p,index,aim){
  if(p.state.charge){if(p.book[index]==='H09X')this.loose(p,aim);return}
  if(!live(p)||p.busy>this.t||p.stun>this.t||p.dash||!Number.isInteger(index)||index<0||index>3)return
  if(p.duel&&p.duel.phase!=='fight')return
  const key=p.book[index],data=skills[key]
  if(!data||!ready(p,key,this.t)||this.bars(p,'cast'))return
  // Own skills come one by one: OWN_LV. The practice hall lends them all.
  const place=heroes[p.hero-1].skills.findIndex(s=>s.id===key)
  if(place>0&&!p.loan&&!p.duel&&!p.bot&&p.stat.lv<OWN_LV[place])return this.note(p,OWN_LV[place]+' 级学会「'+data.name+'」',data.icon)
  if(key==='T01'){
   const own=heroes[p.hero-1].mastery?.id
   const rift=this.z.id===RIFT&&(p.boons?.surge||p.boons?.shelter)
   if((this.z.id!==8&&!rift)||!p.loan||p.duel||!own||!p.book.includes(own))return
   if(!(p.state.rewindUntil>this.t&&p.cool[own]>this.t))return this.note(p,'先施放专属技，3 秒内回刻')
   delete p.state.rewindUntil
   p.cool[own]=this.t;cd(p,key,this.t,data.cd)
   if(rift&&p.boons.shelter)this.guard(p,p,p.mhp*.2,6,mint)
   if(rift&&p.boons.surge)this.splash(p,p,4*U,1.6,mint)
   p.busy=this.t+.18;animate(p,'guard',this.t,.4)
   this.fx('ward',p,{c:mint,r:28,who:p.id,beat:'rewind'})
   this.fx('number',p,{text:'回刻',c:GOLD,style:'word',who:p.id})
   return
  }
  const isDamaging=!['H02W','H02E','H04E','H05E','H06E','H07W','H08E','H09E','H09R','H10W','H11W','H13E','B02','H04X','H07X','H10X','H11X'].includes(key)
  const here=at(p),target=this.target(p,aim,9*U),cursorTarget=closest(this.foes(p),aim,27)
  const aimAt=cursorTarget||(!aim.manual&&target)||aim
  const a=dir(p,aimAt),spot=shift(p,aimAt,8*U)
  const tint=key==='B04'?fire:key==='B03'?sky:key==='B02'?lilac:playerColor(p)
  const t=this.t,rank=p.stat.rank?.[index]||0,boost=1+SKILL_STEP*rank
  // Each skill level: more damage, healing and shields, a shorter cooldown.
  const stat=rank?{...p.stat,power:p.stat.power*boost}:p.stat
  const ult=index===3,ctx={key,seen:new Set(),c:tint,ult,bonusUsed:false,bonus:0,boost}
  if(p.data&&!p.bot)tally(p.data,'casts')
  let echo
  if(isDamaging){
   p.engaged=t+5
   if(!ult)p.lastSkill=key
   if(p.hero===2&&p.stack>=3)ctx.bonus=1
   if(p.hero===3&&p.state.final){ctx.bonus=1;p.state.final=false}
   if(p.hero===7&&p.stack>0)ctx.bonus=.9
   const eligible=p.echo.filter(e=>e.end>t&&(!e.normal||!ult))
   echo=eligible.sort((a,b)=>b.power-a.power)[0]
   p.echo=p.echo.filter(e=>e.end>t&&!eligible.includes(e))
   if(eligible.some(e=>e.key==='GB03'))cd(p,'GB03',t,8)
  }
  let duration=data.cd*(this.law==='hurry'?.8:1)*(1-stat.haste)*(1-SKILL_CD*rank)*(1-(stat.cool||0))
  if(p.state.stepped&&!ult){p.state.stepped=false;duration=Math.max(.5,duration-1.2);cd(p,'GC05',t,6)}
  // Skills that need somebody: a foe to mark, or a friend to go to.
  const foe=['H02X','H03X','H13X'].includes(key)?cursorTarget&&inside(cursorTarget,p,10*U)?cursorTarget:this.target(p,aim,10*U):null
  if(!foe&&['H02X','H03X','H13X'].includes(key)){cd(p,key,t,.6);this.note(p,'附近没有敌人',data.icon);return}
  const pal={H04X:10,H10X:9,H11X:10}[key],mate=pal?this.comrade(p,aim,pal*U):null
  // 沙时: after four skills the next one may cost no time at all.
  if(has(p,'SD04')){
   if(p.state.sand>=4&&!ult){p.state.sand=0;if(this.rng()<.5){duration=.5;this.fx('number',p,{text:'沙时',c:'#f0cf8a',style:'word',who:p.id})}}
   else p.state.sand=(p.state.sand||0)+1
  }
  cd(p,key,t,duration)
  if(p.loan&&key===heroes[p.hero-1].mastery?.id&&key!=='H09X'&&p.book.includes('T01'))p.state.rewindUntil=t+3
  p.hold=null;p.a=a;p.busy=t+(ult?.30:.175)
  if(ult){if(has(p,'SB01'))p.state.zenith=t+8;this.play?.great?.(this,p)}
  if(isDamaging&&target)p.target=target.id
  animate(p,ult?'R':isDamaging&&key!=='H12X'?'Q':'guard',t,ult?.7:.45)
  const spotFx=key==='H02R'?shift(p,aimAt,10*U):key==='H06Q'&&target?at(target):
   ['H04W','H04E','H05W','H05E','H10W','H11W','H13E'].includes(key)?at(this.ally(p,aim)):spot
  const lockId=key==='H08W'&&way(p)===1&&target?.id
  this.fx('cast',p,{who:p.id,source:p.id,c:tint,key,hero:p.hero,a,...lockId?{lockId}:{},to:key==='H08X'?step(here,a,9*U):foe||mate?at(foe||mate):spotFx,ally:foe||pal?(foe||mate||p).id:['H04W','H04E','H05W','H05E','H10W','H11W','H13E'].includes(key)?this.ally(p,aim).id:undefined,flash:ult?.4:.16,r:ult?24:13})
  if(p.marks)markCast(this,p,key,ult,isDamaging,ctx)
  const hit=(v,amount)=>{
   const result=this.hit(p,v,amount,ctx)
   if(result&&echo){
    const place=at(v)
    this.after(.245,()=>{
     if(!live(v)||dst(place,v)>55)return
     this.fx('beam',echo.from,{to:at(v),c:lilac,echo:true,key:echo.key,source:p.id})
     this.hit(p,v,amount*echo.power,null,'echo')
    },p)
   }
   return result
  }
  const later=(time,fn)=>this.after(time,fn,p)
  const ring=(o,r,d,c=tint,fn=null,props={})=>{
   this.fx(ult?'nova':'burst',o,{c,r,flash:ult?.48:.26,shake:ult?1.1:.24,source:p.id,key,...props})
   for(const v of unitsIn(this.foes(p),o,r)){
    const ratio=typeof d==='function'?d(v):d
    if(fn)fn(v)
    hit(v,ratio)
   }
  }
  const fan=(r,angle,value,c=tint,fn=null,face=a)=>{
   this.fx('slash',p,{c,r,angle,a:face,flash:.22,source:p.id,key,shake:.22})
   for(const v of unitsIn(this.foes(p),p,r))if(dst(p,v)<17||angleDist(face,dir(p,v))<angle){
    if(fn)fn(v)
    hit(v,typeof value==='function'?value(v):value)
   }
  }
  const sweep=(from,to,r,fn,c=tint,type='wave')=>{
   this.fx(type,from,{to:at(to),c,r,flash:.16,source:p.id,key})
   const list=this.foes(p).filter(v=>live(v)&&ray(v,from,to,v.radius)<r).sort((v,w)=>dst(from,v)-dst(from,w))
   for(const v of list)fn(v)
   return list
  }
  const addEcho=(power,seconds,normal=false)=>{
   p.echo.push({key,power,from:here,normal,end:t+seconds})
   this.field('reflection',here,19,seconds,lilac,{model:p.model,owner:p.id})
  }
  const rush=(len,d,fx,fn=null)=>{
   const to=step(here,a,len),end=at(p)
   this.grid.move(end,to.x-p.x,to.y-p.y,false)
   this.impel(p,end,len,.25,.07)
   sweep(here,end,17,v=>{hit(v,d);if(fn)fn(v)},fx,'rush')
  }
  if(styleCast(this,p,key,{ring,fan,sweep,rush,hit,later,a,here,spot,target,aim,stat,t,ctx}))return
  switch(key){
  case 'H01Q':
   later(.07,()=>fan(3.45*U,1.34,1.45,fire,v=>this.slowMob(v,.3,2)));break
  case 'H01W':
   p.state.block=t+2;p.state.guardAngle=a;this.fx('ward',p,{c:moon,who:p.id,r:23})
   later(2,()=>ring(p,3*U,1.20,moon));break
  case 'H01E':
   rush(6*U,1,fire,v=>{if(v.boss)this.stagger(p,v,20);else {v.taunt=p.id;v.tauntEnd=t+2}});break
  case 'H01R':
   for(let q of unitsIn(this.friends(p),p,10*U))this.guard(p,q,q.mhp*.20,5,moon)
   p.state.wings=t+5;this.fx('wings',p,{c:moon,who:p.id,flash:.53,r:60})
   later(5,()=>ring(p,4.5*U,3,moon));break
  case 'H02Q':{
   let struck=new Set()
   for(const angle of [a,a-.128,a+.128]){
    const to=step(p,angle,10*U)
    sweep(here,to,9,v=>{hit(v,struck.has(v.id)?.375:.75);struck.add(v.id)},sky,'bolt')
   }
   break
  }
  case 'H02W':addEcho(.4,4);break
  case 'H02E':{
   const to=step(p,a+Math.PI,4*U)
   this.field('frost',p,24,3,sky,{to})
   this.impel(p,to,4*U,.29,.38);p.a=a;animate(p,'dodge',t,.36)
   this.fx('rush',here,{to,c:sky,r:16,key,source:p.id});break
  }
  case 'H02R':{
   const to=shift(p,aimAt,10*U)
   this.fx('bolt',here,{to,c:moon,r:9,arch:63,duration:.9,ball:true,key,source:p.id})
   this.field('aim',to,3.25*U,.9,moon)
   later(.9,()=>ring(to,3.25*U,v=>3.2+(dst(v,to)<1.5*U?1.2:0),sky,null,{shake:1.8,flash:.75}))
   break
  }
  case 'H03Q':
   for(let j=0;j<3;j++)later(.057+j*.14,()=>{
    fan(3.12*U,1.38,.65,mint)
    if(j===2&&ctx.seen.size)this.heal(p,p,p.mhp*.04)
   })
   break
  case 'H03W':
   p.state.parry=t+.8;this.fx('ward',p,{who:p.id,c:mint,r:23});break
  case 'H03E':{
   let scored=false
   rush(5*U,1.05,mint,v=>{if(!scored&&v.dead&&!v.boss){p.cool[key]-=3;scored=true}})
   break
  }
  case 'H03R':
   this.impel(p,spot,8*U,.44,1.74)
   later(.445,()=>ring(p,3.25*U,v=>3.4+(dst(v,p)<1.45*U?.8:0),mint,v=>this.stagger(p,v,30)));break
  case 'H04Q':
   this.fx('bolt',here,{to:spot,c:sky,r:6,duration:.22,key,source:p.id})
   later(.22,()=>ring(spot,3*U,v=>1.55+(dst(v,spot)<1.12*U?.35:0),sky));break
  case 'H04W':{
   const q=this.ally(p,aim)
   this.heal(p,q,stat.power*1.75)
   ring(q,3*U,.9,mint)
   break
  }
  case 'H04E':{
   const q=this.ally(p,aim)
   this.guard(p,q,stat.power*1.6,4,sky);this.field('mist',q,3*U,3,sky)
   break
  }
  case 'H04R':
  case 'B03':{
   const wide=key==='H04R',to=step(p,a,10*U),d=wide?1.3:1.05,r=wide?37:19
   if(wide){
    const tide=ratio=>{
     this.fx('burst',p,{key,r:8*U,c:mint,source:p.id})
     for(const q of unitsIn(this.friends(p),p,8*U))this.heal(p,q,stat.power*ratio)
    }
    tide(1.8)
    for(let i=1;i<=4;i++)later(i,()=>tide(.45))
   }
   sweep(here,to,r,v=>hit(v,d),sky)
   later(.8,()=>sweep(to,!wide&&has(p,'GA05')?at(p):here,r,v=>{
    if(wide){if(v.boss)this.stagger(p,v,15);else this.daze(v,1)}
    hit(v,d)
   },sky))
   break
  }
  case 'H05Q':{
   const list=sweep(here,step(p,a,9*U),9,v=>hit(v,1.45),moon,'beam'),done=new Set()
   if(list[0])for(let j of [-1,1]){
    const x=step(list[0],a,7)
    sweep(x,step(x,a+j*.38,5*U),10,v=>{if(!done.has(v)&&v!==list[0]){done.add(v);hit(v,.60)}},moon,'beam')
   }
   break
  }
  case 'H05W':
   this.guard(p,this.ally(p,aim),stat.power*1.8,4,moon,true);break
  case 'H05E':{
   const q=this.ally(p,aim),over=this.heal(p,q,stat.power*1.8),v=closest(this.foes(p),q,8*U)
   this.fx('heal',q,{c:moon,r:24})
   if(v&&over>0){this.fx('beam',q,{to:at(v),c:moon,key,source:p.id});hit(v,over*.5/stat.power)}
   break
  }
  case 'H05R':
  case 'H06R':{
   const sanctuary=key==='H05R',length=sanctuary?5:6,r=4*U,c=sanctuary?mint:lilac
   this.field(sanctuary?'sanctuary':'pack',spot,r,length,c)
   for(let i=0;i<length;i++)later(.12+i,()=>{
    for(const v of unitsIn(this.foes(p),spot,r)){
     if(!sanctuary&&i===0)this.stagger(p,v,20)
     hit(v,sanctuary?.65:.60)
     if(!sanctuary)this.fx('slash',v,{r:18,a:i*2,angle:1.5,c})
    }
    if(sanctuary)for(const q of unitsIn(this.friends(p),spot,r))this.heal(p,q,stat.power*.55)
   })
   break
  }
  case 'H06Q':{
   let wolf=this.pets.find(q=>q.owner===p&&q.family==='wolf'&&live(q))
   const to=target?at(target):spot
   this.fx('rush',wolf||p,{to,c:lilac,r:16,key,source:p.id})
   if(wolf)this.impel(wolf,to,12*U,.21,.46)
   later(.21,()=>ring(to,1.85*U,1.45,lilac,v=>this.stagger(p,v,20,true)))
   break
  }
  case 'H06W':{
   const decoy=this.pet(p,'double',spot)
   this.field('reflection',decoy,21,3,lilac)
   for(const v of unitsIn(this.foes(p),spot,5*U))if(!v.boss){v.taunt=decoy.id;v.tauntEnd=t+3}
   later(3,()=>{ring(decoy,3*U,1.15,lilac);this.removePet(decoy)})
   break
  }
  case 'H06E':{
   let wolf=this.pets.find(q=>q.owner===p&&q.family==='wolf'&&live(q))
   if(wolf){
    this.fx('rush',p,{to:at(wolf),c:lilac,r:19,key,source:p.id})
    if(has(p,'GB03')&&ready(p,'GB03',this.t))p.echo.push({key:'GB03',power:.35,end:t+3,from:here})
    Object.assign(p,at(wolf),{route:null,dash:null,lift:0});Object.assign(wolf,here,{route:null,dash:null,lift:0})
   }else this.impel(p,step(p,a+Math.PI,3*U),3*U,.26)
   this.guard(p,p,p.mhp*.12,3,lilac);break
  }
  case 'H07Q':{
   let from=here,to=target,seen=new Set()
   if(!to){this.fx('bolt',p,{to:spot,c:moon,key,source:p.id});break}
   for(let i=0;i<3;i++){
    if(!to)break
    const src=from,dest=to
    later(.16*i,()=>{this.fx('bolt',src,{to:at(dest),c:moon,duration:.16,key,source:p.id});hit(dest,i===0?1.35:.7)})
    seen.add(dest);from=at(dest)
    to=closest(this.foes(p),dest,5*U,v=>!seen.has(v))
    if(!to&&i<2){
     later(.20*(i+1),()=>{this.fx('burst',dest,{c:moon,r:18});hit(dest,.60)})
     break
    }
   }
   break
  }
  case 'H07W':
   for(let q of unitsIn(this.friends(p),p,10*U)){q.state.song=t+3;this.fx('ward',q,{r:16,c:moon,who:q.id})}
   this.field('wind',p,21,3,this.z.id===5?lilac:moon,{to:step(p,a+Math.PI,3.5*U)});break
  case 'H07E':
   fan(5*U,.98,1.1,moon,v=>this.stagger(p,v,30,true));break
  case 'H07R':
   ring(p,6*U,2.7,moon)
   for(const q of unitsIn(this.friends(p),p,10*U))q.state.chorus=t+6
   break
  case 'H08Q':
   this.fx('bolt',here,{to:spot,c:sky,r:6,duration:.2,key,source:p.id})
   later(.2,()=>ring(spot,3*U,1.5,sky,v=>this.slowMob(v,.45,2)));break
  case 'H08W':
   this.field('frost',spot,3.2*U,.9,sky)
   later(.9,()=>ring(spot,3.2*U,1.2,sky,v=>{
    if(v.boss)this.stagger(p,v,25)
    else{this.daze(v,1.5);v.frozen=this.t+1.5;this.cancel(v);this.fx('number',v,{text:'冻结',c:sky,style:'word'})}
   }));break
  case 'H08E':
   if(p.ward)this.endWard(p)
   this.guard(p,p,p.mhp*.18,6,sky,false,true);p.state.wind=t+2;break
  case 'H08R':{
   const id=t,end=t+4
   p.state.storm=id;p.state.shell=end
   p.hold={text:'永冬风暴',from:t,until:end,fn:()=>{p.state.shell=0}}
   this.field('frost',spot,4*U,4,sky)
   for(let i=0;i<8;i++)later(.3+i*.5,()=>{
    if(p.state.storm!==id||!(p.hold?.until>this.t-.05)){p.state.shell=Math.min(p.state.shell||0,this.t);return}
    this.fx('burst',spot,{c:sky,r:4*U,flash:.12,shake:.18,source:p.id,key})
    for(const v of unitsIn(this.foes(p),spot,4*U)){this.slowMob(v,.5,1);hit(v,.35)}
   })
   break
  }
  case 'H09Q':{
   const to=step(p,a,11*U)
   sweep(here,to,10,v=>{hit(v,1.6);this.slowMob(v,.3,1.5)},dawn,'bolt')
   break
  }
  case 'H09W':
   this.field('aim',spot,3.5*U,.5,dawn)
   later(.5,()=>ring(spot,3.5*U,1.1,dawn,v=>{
    if(v.boss)this.stagger(p,v,20,true)
    else{this.daze(v,1.2);this.cancel(v);this.fx('number',v,{text:'静默',c:dawn,style:'word'})}
   }));break
  case 'H09E':{
   const to=step(p,a+Math.PI,4*U)
   this.impel(p,to,4*U,.29,.38);p.a=a;animate(p,'dodge',t,.36)
   p.state.wind=t+2.5;p.state.keen=true
   this.fx('rush',here,{to,c:dawn,r:16,key,source:p.id});break
  }
  case 'H09R':
   p.state.dawn=t+6
   this.fx('nova',p,{c:dawn,r:5*U,flash:.45,shake:.4,source:p.id,key});this.fx('ward',p,{c:dawn,who:p.id,r:24})
   break
  case 'H10Q':{
   const to=step(p,a,9*U)
   sweep(here,to,12,v=>hit(v,1.5),coral,'wave')
   for(const q of this.friends(p))if(live(q)&&ray(q,here,to,q.radius||0)<16)this.heal(p,q,stat.power*.5)
   break
  }
  case 'H10W':{
   const q=this.ally(p,aim)
   this.guard(p,q,stat.power*1.5,4,coral);q.state.song=t+3;break
  }
  case 'H10E':
   this.field('sanctuary',spot,3*U,4,coral,{support:'heal'})
   for(let i=0;i<4;i++)later(.15+i,()=>{
    for(const v of unitsIn(this.foes(p),spot,3*U)){this.slowMob(v,.3,1.1);hit(v,.4)}
    for(const q of unitsIn(this.friends(p),spot,3*U))this.heal(p,q,stat.power*.35)
   })
   break
  case 'H10R':
   ring(p,6*U,1.5,coral)
   for(const q of unitsIn(this.friends(p),p,10*U)){
    this.heal(p,q,stat.power*1.6);q.state.chorus=t+6
    for(const k of q.book.slice(0,3))if(q.cool[k]>t)q.cool[k]=Math.max(t,q.cool[k]-4)
   }
   break
  case 'H11Q':
   rush(4*U,1.2,rose,v=>{if(v.boss)this.stagger(p,v,15);else{this.daze(v,.8);this.cancel(v)}});break
  case 'H11W':{
   const q=this.ally(p,aim)
   this.guard(p,p,p.mhp*.15,4,rose)
   if(q!==p)this.guard(p,q,p.mhp*.15,4,rose)
   for(const v of unitsIn(this.foes(p),p,4*U))if(!v.boss){v.taunt=p.id;v.tauntEnd=t+2}
   break
  }
  case 'H11E':
   ring(p,3*U,1.1,rose,v=>this.slowMob(v,.4,2));p.state.shell=t+2;break
  case 'H11R':{
   const o=at(p)
   p.state.bastion=t+5;p.state.bastionAt=o
   this.field('sanctuary',o,3.5*U,5,rose,{support:'guard'})
   ring(o,3.5*U,1.8,rose,v=>{if(!v.boss){v.taunt=p.id;v.tauntEnd=t+2}})
   later(5,()=>ring(o,3.5*U,1.5,rose))
   break
  }
  case 'H12Q':
   fan(3.6*U,1.18,1.5,fire);break
  case 'H12W':{
   const spin=()=>ring(p,3*U,.85,fire,v=>this.slowMob(v,.35,2))
   spin();later(.38,spin);break
  }
  case 'H12E':
   rush(4.5*U,1.1,fire);break
  case 'H12R':
   fan(5*U,.95,v=>v.hp<v.mhp*.35?5:3.5,fire);break
  case 'H13Q':
   this.fx('bolt',p,{to:spot,c:mint,duration:.2,key,source:p.id})
   later(.2,()=>ring(spot,2*U,1.1,mint,v=>{
    v.butterflyMarks??=new Map()
    v.butterflyMarks.set(p.id,this.t+5)
   }));break
  case 'H13W':
   this.fx('burst',spot,{r:3*U,c:lilac,key,source:p.id})
   for(const v of unitsIn(this.foes(p),spot,3*U)){
    if(v.boss||v.elite||v.chief){this.stagger(p,v,20);continue}
    this.cancel(v);v.dash=null;v.lift=0;this.daze(v,2.5)
    this.fx('number',v,{text:'迷惑',c:lilac,style:'word',who:v.id})
    const foe=closest(this.foes(p),v,4*U,u=>u!==v&&!u.boss&&!u.chief&&this.grid.clear(v,u))
    if(!foe)continue
    v.a=dir(v,foe)
    later(.35,()=>{
     if(!live(v)||!live(foe)||!inside(foe,v,4*U))return
     this.fx('bolt',v,{to:at(foe),c:lilac,duration:.14,key,source:p.id})
     hit(foe,.65)
    })
   }
   break
  case 'H13E':
   for(const q of new Set([p,this.ally(p,aim)])){
    this.heal(p,q,stat.power*.9);this.guard(p,q,stat.power*.8,4,mint)
   }
   break
  case 'H13R':
   ring(spot,4*U,.9,mint)
   for(let i=1;i<=4;i++)later(i,()=>{
    this.fx('burst',spot,{c:mint,r:4*U,key,source:p.id})
    for(const v of unitsIn(this.foes(p),spot,4*U))hit(v,.9)
   })
   break
  case 'H01X':
   p.state.wall={x:here.x,y:here.y,a,end:t+3}
   for(const v of unitsIn(this.foes(p),p,5*U))if(angleDist(a,dir(p,v))<1.5){
    hit(v,1.2)
    if(!v.boss&&!v.player){v.taunt=p.id;v.tauntEnd=t+3}
   }
   break
  case 'H02X':
   this.fx('beam',p,{to:at(foe),c:moon,key,source:p.id})
   foe.opening=t+6;hit(foe,1)
   this.fx('number',foe,{text:'空位',c:moon,style:'word',who:foe.id});break
  case 'H03X':{
   const back=step(foe,dir(p,foe),(foe.radius||8)+13)
   this.fx('rush',here,{to:back,c:mint,r:15,key,source:p.id})
   this.impel(p,back,14*U,.15,.2)
   later(.17,()=>{
    if(!live(foe))return
    const broken=foe.stagger>this.t
    p.a=dir(p,foe);animate(p,'attack3',this.t,.4)
    this.fx('slash',p,{c:mint,r:44,angle:1.3,a:p.a,flash:.3,shake:broken?.8:.4,heavy:true,source:p.id,key})
    hit(foe,broken?2.6:1.7)
    if(broken)p.cool[key]-=duration/2
   });break
  }
  case 'H04X':
   if(mate&&dst(p,mate)>26){
    this.fx('beam',p,{to:at(mate),c:sky,key,source:p.id})
    this.impel(mate,step(p,dir(p,mate),18),11*U,.32,.3)
    mate.invuln=Math.max(mate.invuln||0,t+.4)
   }
   this.heal(p,mate||p,stat.power*1.9);break
  case 'H07X':
   p.state.tune=p.state.tune===1?2:1
   this.fx('number',p,{text:p.state.tune===1?'快板':'慢板',c:moon,style:'word',who:p.id})
   if(p.state.tune===1)ring(p,4*U,1.1,moon)
   else for(const q of unitsIn(this.friends(p),p,10*U))this.guard(p,q,stat.power*.7,4,moon)
   break
  case 'H08X':{
   const to=step(here,a,9*U)
   sweep(here,to,16,v=>hit(v,.9),sky)
   this.field('frost',here,16,5,sky,{to,bridge:true});break
  }
  case 'H09X':
   // The wait for the next arrow starts when this one leaves the string.
   p.cool[key]=t;p.state.charge={from:t};p.busy=t+.1
   p.shoot=(k,face)=>{
    if(p.loan&&p.book.includes('T01'))p.state.rewindUntil=this.t+3
    cd(p,key,this.t,duration);p.a=face;animate(p,'shot',this.t,.42)
    if(k>=1)this.fx('burst',p,{c:dawn,r:26,flash:.3,shake:.5,source:p.id,key})
    const met=new Set(),wide=way(p)===1
    for(const d of wide?[0,-.16,.16]:[0])sweep(at(p),step(p,face+d,12*U),10+4*k,v=>{if(met.has(v))return;met.add(v);if(k>=1)this.stagger(p,v,30,true);hit(v,(1.2+2.2*k)*(way(p)===0?1.15:1))},dawn,'bolt')
   };break
  case 'H10X':
   for(const q of mate?[p,mate]:[p])this.heal(p,q,stat.power*(mate?.9:1.4))
   if(mate)p.state.duet={id:mate.id,end:t+8}
   break
  case 'H11X':{
   const q=mate||p
   if(mate&&dst(p,mate)>30){
    const to=step(mate,dir(mate,p),17)
    this.fx('rush',here,{to,c:rose,r:15,key,source:p.id});this.impel(p,to,11*U,.28,.12)
   }
   q.state.vow={id:p.id,end:t+5};this.fx('ward',q,{c:rose,who:q.id,r:22});break
  }
  case 'H12X':
   p.state.sheath=t+.9;p.busy=t+.35
   p.draw=(met,e)=>{
    p.state.sheath=0
    if(met){p.cool[key]-=4;this.fx('break',p,{c:fire,flash:.3,r:24});this.fx('number',p,{text:'收刀',c:fire,style:'word',who:p.id})}
    const face=live(e)?dir(p,e):p.a
    p.a=face;p.busy=this.t+.2;animate(p,'Q',this.t,.45)
    fan(4.2*U,1.3,met?3:1.4,fire,null,face)
   }
   later(.9,()=>{if(p.state.sheath===t+.9)p.draw(false)});break
  case 'H13X':
   for(let i=0;i<6;i++)later(.4+i,()=>{
    if(!live(foe))return
    foe.butterflyMarks??=new Map();foe.butterflyMarks.set(p.id,this.t+1.5)
    hit(foe,.5)
    const q=unitsIn(this.friends(p),foe,9*U).concat(p).filter(q=>q.hp<q.mhp).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0]
    if(q){this.fx('bolt',foe,{to:at(q),c:mint,duration:.3,silent:true,key:'H13P',source:p.id});this.heal(p,q,stat.power*.3)}
   });break
  case 'F01':
   p.state.shell=t+2;this.fx('ward',p,{who:p.id,c:sky,r:20});later(2,()=>ring(p,3*U,1,sky));break
  case 'F02':
   this.impel(p,step(p,a,4*U),4*U,.24,.12);this.field('bell',here,3*U,1,mint)
   later(1,()=>ring(here,3*U,.90,mint));break
  case 'F03':
   this.field('lantern',spot,3*U,4,mint)
   later(4,()=>{ring(spot,3*U,1,mint);for(let q of unitsIn(this.allies(p),spot,3*U))this.heal(p,q,stat.power*1.2)})
   break
  case 'F04':
   fan(6*U,.96,1,sky,v=>this.stagger(p,v,25,true));break
  case 'B01':
   this.impel(p,spot,5*U,.365,.86)
   later(.37,()=>{ring(p,3*U,1.25,mint);this.guard(p,p,p.mhp*.08,2,mint)})
   break
  case 'B02':addEcho(.45,3,true);break
  case 'B04':
   this.field('eclipse',spot,4*U,1.5,fire)
   later(1.5,()=>{
    this.fx('meteor',spot,{c:fire,r:4*U,flash:.94,shake:2})
    ring(spot,4*U,v=>3.80+(v.stagger>this.t?.90:0),fire)
   });break
  }
 }

 /** Let 晨星箭 fly: early by pressing again (aim), or by itself when full. */
 loose(p,aim=null){
  const k=clamp((this.t-p.state.charge.from)/CHARGE,0,1)
  if(aim&&k<.12)return // the same tap arriving twice
  const front=step(p,p.a,60),v=aim&&closest(this.foes(p),aim,27)||!aim?.manual&&this.target(p,aim||front,12*U)
  p.state.charge=null;p.busy=this.t+.2
  p.shoot(k,dir(p,v||aim||front))
 }
 pet(p,family,position){
  const companion=family!=='double',q={id:this.id(),pet:true,family,owner:p,model:companion?family:p.model,name:family==='moon'?'月蛾':companion?'影狼':'替身',
   a:p.a,scale:companion?.94:.96,speed:0,radius:7,hp:companion?p.mhp*.39:99999,attackAt:this.t,scene:this,...this.grid.nearest(position.x,position.y)}
  q.mhp=q.hp;this.pets.push(q)
  return q
 }
 removePet(q){
  if(q.gone)return
  q.gone=true
  if(q.family!=='double')q.owner.companionAt=this.t+8
  this.fx('shatter',q,{r:17,c:lilac})
 }
 chase(u,to,speed,dt,stop=0){
  const d=dst(u,to)
  if(d<stop+.6){u.speed=0;return 0}
  const step=Math.min(speed*dt,d-stop)
  let moved=0
  if(this.grid.clear(u,to)){
   moved=this.grid.move(u,(to.x-u.x)*step/d,(to.y-u.y)*step/d)
   u.a=dir(u,to);u.chasePath=null
  }else{
   if(!u.chasePath?.length||this.t>u.replan||dst(u.chasePath.at(-1),to)>28){
    // On a large map a chase never searches the whole map for a way round.
    u.chasePath=this.grid.path(u,to,this.z.big?CHASE_CELLS:undefined);u.replan=this.t+.69
   }
   moved=follow(this.grid,u,u.chasePath,step)
  }
  u.speed=moved/dt
  return moved
 }
 tickPet(q,dt){
  const p=q.owner
  if(!live(q))return
  if(!live(p)||p.hero!==(q.family==='moon'?13:6)||p.scene!==this){this.removePet(q);return}
  if(q.dash){this.slide(q,dt);return}
  if(q.family==='double')return
  // The first goes where its owner strikes, the other two to whoever is near.
  const target=!q.free&&this.foes(p).find(v=>live(v)&&v.id===p.target&&inside(v,p,10*U))||closest(this.foes(p),q,p.duel?12*U:6*U,v=>p.duel||v.aggro&&inside(v,p,9*U))
  if(target){
   this.chase(q,target,94,dt,target.radius+13)
   if(inside(target,q,22)&&q.attackAt<=this.t){
    q.a=dir(q,target);animate(q,'attack',this.t,.44);q.attackAt=this.t+1.5
    if(q.family==='moon'){
     this.fx('bolt',q,{to:at(target),c:mint,duration:.15,silent:true,key:'H13P',source:p.id})
     bite(this,p,target)
     return
    }
    this.hit(p,target,.48,null,'followup');this.fx('slash',q,{a:q.a,angle:.91,c:lilac,r:20,silent:true,key:'H06P',source:p.id})
   }
  }else{
   if(dst(q,p)>218){Object.assign(q,at(p));q.speed=0}
   else this.chase(q,p,76,dt,26)
  }
 }
 /** Accept a client-reported position for its own hero, within what it
  * could have walked since the last report. Anything else is clamped, and
  * the client is told (p.fix) to take the server's position. */
 steer(p,x,y,mx,my){
  const t=this.t
  if(!live(p)||p.dash||p.stun>t||p.hold?.until>t){p.fix=(p.fix|0)+1;return}
  const dx=x-p.x,dy=y-p.y,len=Math.hypot(dx,dy/S)
  if(len<.01)return
  const room=Math.min(len,p.budget||0)
  if(room<len-1.5)p.fix=(p.fix|0)+1
  if(room<=0)return
  const k=room/len,bx=p.x,by=p.y
  this.grid.move(p,dx*k,dy*k)
  const moved=Math.hypot(p.x-bx,(p.y-by)/S)
  p.budget-=moved
  if(moved<room-1.5)p.fix=(p.fix|0)+1  // a wall stopped it
  p.drove=(p.drove||0)+moved
  if(t>=p.busy&&p.state.block<=t||t>=p.busy&&!p.state.block){if(mx||my)p.a=Math.atan2(mx,my)}
  p.route=null;p.autoUse=null
 }
 tickPlayer(p,dt){
  if(!live(p))return
  const t=this.t
  if(p.ward?.end<=t)this.endWard(p)
  if(p.state.charge){
   if(p.stun>t){p.state.charge=null;cd(p,'H09X',t,4)}
   else if(t-p.state.charge.from>=CHARGE)this.loose(p)
   else p.busy=Math.max(p.busy,t+.06)
  }
  if(p.roll<2&&p.rollAt<=t){p.roll++;p.rollAt=t+6*(1-(p.stat?.roll||0))}
  if(p.marks)markTick(this,p,dt)
  if(p.stat?.regen&&p.hp<p.mhp)this.heal(null,p,p.stat.regen*dt,true)
  if(p.hero===8&&!p.ward&&t-p.lastHit>4&&ready(p,'pass',t))this.guard(p,p,p.mhp*.12,3600,sky,false,true)
  if(p.hero===10&&p.engaged>t&&ready(p,'pass',t)){
   const hurt=unitsIn(this.friends(p),p,8*U).filter(q=>q.hp<q.mhp).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)
   const v=way(p)===1&&(this.target(p,step(p,p.a,60),8*U)||closest(this.foes(p),p,8*U,v=>v.aggro))
   if(hurt.length||v)cd(p,'pass',t,5)
   refrain(this,p,v,hurt)
  }
  const companion=p.hero===6?'wolf':p.hero===13?'moon':null
  if(companion&&p.companionAt<=t){
   const own=this.pets.filter(v=>v.owner===p&&v.family===companion&&live(v)),most=companion==='moon'?moths(p):1
   if(own.length<most)this.pet(p,companion,step(p,p.a-1.4+own.length*1.4,22)).free=own.length>0
   else if(own.length>most)this.removePet(own.pop())
  }
  if(t-p.lastHit>7&&!this.bossActive&&!p.bot&&!p.duel){
   if(p.hp<p.mhp)this.heal(null,p,p.mhp*.065*dt,true)
  }
  if(t-p.lastHit>9&&p.bot&&!p.duel&&p.hp<p.mhp&&!this.bossActive)this.heal(null,p,p.mhp*.08*dt,true)
  if(p.stun>t||p.hold?.until>t){p.buffer=null;p.speed=0;return}
  if(p.hold&&t>=p.hold.until){
   const action=p.hold.fn;p.hold=null
   if(action)action()
   return
  }
  if(p.bot||p.disconnected)p.duel?this.world.duels.think(p):this.botInput(p,dt)
  if(p.dash){this.slide(p,dt);if(!p.dash)this.flushSkill(p);return}
  this.flushSkill(p)
  if(p.dash||p.hold)return
  const aura=this.friends(p).some(g=>g.hero===10&&g!==p&&live(g)&&inside(p,g,8*U))?.1:0
  const q=p.input, pace=(1+Math.max(p.state.song>t?.25:0,p.state.wind>t?.20:0,p.state.slip>t?p.stat.tal?.slip||0:0)+aura+(!p.duel&&t>=p.engaged?p.stat.tal?.swift||0:0))*(p.state.charge?.6:1)
  p.boost=pace // sent to the hero's own client, which walks ahead of us
  const speed=(q.run?84:61)*(1+p.stat.pace)*pace*(p.slow>t?.58:1)
  const manual=q.mx||q.my
  let v=this.foes(p).find(v=>live(v)&&v.id===p.lock)
  if(!v)p.lock=0
  if(p.pin&&!this.foes(p).some(u=>u.id===p.pin&&live(u)&&dst(p,u)<245))p.pin=0
  let moved=0
  // Walking budget for client-driven movement: what the hero could cover at
  // full speed (plus slack for network bunching), capped at half a second.
  p.budget=Math.min(speed*1.3*.5,(p.budget||0)+speed*1.3*dt)
  if(q.drive&&manual){
   moved=p.drove||0;p.drove=0
  }else if(manual){
   const len=Math.max(1,Math.hypot(q.mx,q.my))
   moved=this.grid.move(p,speed*dt*q.mx/len,speed*dt*q.my*S/len)
   if(t>=p.busy&&p.state.block<=t||t>=p.busy&&!p.state.block)p.a=Math.atan2(q.mx,q.my)
   p.route=null;p.autoUse=null
  }else if(p.route?.length){
   moved=follow(this.grid,p,p.route,speed*dt)
   if(moved<.01)p.route=null
  }else if(v&&p.lock&&!p.bot){
   const melee=p.stat.reach<6&&!p.duel
   const reach=(p.stat.reach+(p.state.dawn>t?3:0))*U+v.radius
   const blocked=melee&&!this.grid.clear(p,v)
   // Stay a stride inside reach while the target is moving. Never stop
   // at a wall simply because the target on the other side is close.
   if(blocked||dst(p,v)>reach-(melee&&v.speed>0?5:0)){
    moved=this.chase(p,v,speed,dt,blocked?0:reach-(melee?8:5))
   }
  }
  if(p.autoUse){
   const obj=this.point(p.autoUse)
   if(!obj){p.autoUse=null}
   else if(dst(p,obj)<=25){
    const id=p.autoUse;p.autoUse=null;p.route=null
    this.interact(p,id)
    if(p.scene!==this)return
   }
  }
  p.speed=q.drive&&manual?lerpSpeed(p.speed,moved/dt):moved/dt
  if(has(p,'GC05')&&!p.state.stepped){p.ran=p.speed>30?(p.ran||0)+dt:0;if(p.ran>=2&&ready(p,'GC05',t)){p.ran=0;p.state.stepped=true;this.fx('rise',p,{c:'#e8b566',r:16,who:p.id})}}
  if(p.stat.bless?.toll&&!(p.tollAt>t)&&this.foes(p).some(v=>live(v)&&inside(v,p,3.2*U))){p.tollAt=t+5;this.splash(p,p,3.2*U,p.stat.bless.toll,GOLD)}
  if(moved){
   p.moveSum+=moved
   if(p.hero===7&&p.moveSum>=8*U){p.stack=Math.min(2,p.stack+1);p.moveSum-=8*U}
   if(has(p,'GB04')&&ready(p,'GB04',t)){
    p.boots=(p.boots||0)+moved
    if(p.boots>=6*U){p.state.stride=true;p.boots=0;cd(p,'GB04',t,4)}
   }
  }
  if(p.state.block>t)p.a=p.state.guardAngle
  if(p.attackAt<=t&&p.busy<=t&&!p.dash&&!p.hold&&!p.buffer){
   const range=(p.stat.reach+(p.state.dawn>t?3:0))*U
   const clear=u=>p.bot||p.duel||p.stat.reach>=6||this.grid.clear(p,u)
   const prefer=id=>id&&this.foes(p).find(e=>e.id===id&&live(e)&&inside(e,p,range)&&clear(e))
   const aim=q.attack&&q.aim?closest(this.foes(p),q.aim,36,u=>inside(u,p,range)&&clear(u)):null
   const opponent=p.pin?prefer(p.pin):aim||prefer(p.lock)||prefer(p.target)||closest(this.foes(p),p,range,u=>(q.attack||p.bot||u.aggro&&!u.dummy)&&clear(u))
   if(opponent&&(p.lock||q.attack||p.engaged>t||p.bot||opponent.aggro&&moved<.1)&&!q.run)this.basic(p,opponent)
  }
 }
 tickFields(dt){
  this.fields=this.fields.filter(f=>f.end>=this.t)
  for(const f of this.fields){
   const by=f.by&&this.players.find(q=>q.id===f.by)
   if(f.type==='frost'||f.type==='mist'){
    for(let v of this.foes(by))if(live(v)&&(f.to?ray(v,f,f.to)<f.r:inside(v,f,f.r)))this.slowMob(v,f.type==='frost'?.45:.35,.27)
   }
   if(f.bridge)for(const p of this.friends(by))if(live(p)&&ray(p,f,f.to)<f.r+4)p.state.wind=Math.max(p.state.wind||0,this.t+.5)
   if(f.type==='wind')for(let p of this.friends(by))if(live(p)&&ray(p,f,f.to)<f.r)p.state.wind=this.t+2
   if(f.damage&&(!f.next||this.t>=f.next)){
    f.next=this.t+.69
    for(let p of this.players)if(live(p)&&inside(p,f,f.r))this.hurt(p,this.boss,f.damage,{dot:true})
   }
  }
 }
 drainActions(){
  const events=this.pending
  this.pending=[]
  for(const f of events){
   if(f.owner&&(!live(f.owner)||f.owner.scene!==this||f.owner.mutated>f.end))continue
   if(f.end<=this.t+1e-6)f.fn()
   else this.pending.push(f)
  }
 }
}

