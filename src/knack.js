/** 绝活, the rules. Each hero fills one thing in a way of its own and spends it
 * in one blow. Everything here is decided in the room; the page only draws
 * `knack` (how full) and the events of type 'knack'.
 *
 * Duels do without it: both sides there fight on equal, measured terms. */
import {S,U,dst,dir,step,clamp,angleDist} from './core.js'
import {live,inside,unitsIn,closest,ray,at} from './combat.js'
import {KNACKS,SONGS,onBeat} from './knacks.js'
const FROST=3,DEEP=8
export const knacked=(g,p)=>!!p?.player&&!p.duel&&!!KNACKS[p.hero]
const word=(g,p,text,c)=>g.fx('number',p,{text,c,style:'word',who:p.id,source:p.id})
const art=(g,p,where,key,props={})=>g.fx('knack',where,{key,source:p.id,...props})
const TONE={1:'#ffcf6b',7:'#ffb39c',8:'#a8e6ff',9:'#ffe08a',10:'#ff9fc8',11:'#ff9aa8',12:'#ff8a4a',13:'#a6f3df'}
/** A little more in the vessel; says so once, when it is full. */
export function fill(g,p,n=1){
 const {max,name}=KNACKS[p.hero],old=p.knack||0
 if(old>=max&&n>0)return
 p.knack=clamp(old+n,0,max)
 if(p.knack===max&&old<max){art(g,p,p,'full',{hero:p.hero,who:p.id});if(p.hero!==7)word(g,p,name+'已满',TONE[p.hero])}
}
const full=p=>(p.knack||0)>=KNACKS[p.hero].max
/** The shield goes up and whoever stands near is dared to strike it. */
function dare(g,p){
 const near=unitsIn(g.foes(p),p,5*U)
 if(near.length)fill(g,p)
 for(const v of near){
  if(v.boss||v.shard||v.cast)continue
  v.taunt=p.id;v.tauntEnd=g.t+2;v.attackAt=Math.min(v.attackAt,g.t+.3)
 }
}
/** Everything along a line, struck as the thing passes, nearest first. */
function lance(g,p,to,r,ratio,speed,fn){
 const from=at(p),far=dst(from,to)||1
 for(const v of g.foes(p))if(live(v)&&ray(v,from,to,v.radius)<r)g.after(.1+dst(from,v)/far*speed,()=>{
  if(!live(v))return
  fn?.(v);g.hit(p,v,ratio,null,'proc',true)
 },p)
}
/** Called for every skill as it is cast. */
export function knackCast(g,p,{key,index,harm,ult,a,spot,target}){
 if(!knacked(g,p))return
 const h=p.hero
 if(h===7)return beat(g,p,target)
 if(h===10)return index<3&&tune(g,p,index)
 if(key==='H01W')dare(g,p)
 if(ult||!harm||key==='H01W'||h===8||h===11||!full(p))return
 p.knack=0;word(g,p,KNACKS[h].burst,TONE[h])
 if(h===1){
  const to=step(p,a,10*U)
  art(g,p,p,'H01K',{to,a});lance(g,p,to,24,1.9,.42,v=>{g.stagger(p,v,12);if(!v.boss&&!v.cast)g.impel(v,step(v,a,24),24,.2,.5)})
 }else if(h===9){
  const to=step(p,a,12*U)
  art(g,p,p,'H09K',{to,a});lance(g,p,to,14,1.55,.08,v=>g.stagger(p,v,10))
 }else if(h===12){
  const o=target&&inside(target,p,6*U)?at(target):step(p,a,2.4*U)
  p.cool[key]=Math.min(p.cool[key],g.t+.7)
  g.after(.2,()=>{
   art(g,p,o,'H12K',{r:3.2*U,flash:.3,shake:.8})
   for(const v of unitsIn(g.foes(p),o,3.2*U))g.hit(p,v,1.45,null,'proc',true)
  },p)
 }else if(h===13){
  const o=target?at(target):spot,list=unitsIn(g.foes(p),o,5*U).sort((v,w)=>dst(o,v)-dst(o,w))
  if(!list.length&&target)list.push(target)
  for(let i=0;i<6;i++){
   const v=list[i%Math.max(1,list.length)],late=.34+i*.07
   art(g,p,p,'H13K',{to:v?at(v):step(o,i,20),i,duration:late})
   if(v)g.after(late,()=>live(v)&&g.hit(p,v,.27,null,'proc'),p)
  }
  const weak=unitsIn(g.friends(p),p,9*U).sort((q,r)=>q.hp/q.mhp-r.hp/r.mhp)[0]
  for(const q of new Set([p,weak]))if(q)g.heal(p,q,p.stat.power*.45)
 }
}
/** 踩点: notes fly out on the beat; the fourth in the bag is for everybody.
 * Judged by the ring the player saw when pressing, not by when a slow line
 * brought it here. A miss costs nothing. */
function beat(g,p,target){
 const seen=p.heard??g.t;p.heard=undefined
 if(!onBeat(seen))return
 word(g,p,'踩准',TONE[7]);art(g,p,p,'beat',{hero:7,who:p.id,note:p.knack||0})
 const list=target?[target,...unitsIn(g.foes(p),target,4*U).filter(v=>v!==target)].slice(0,3):[]
 for(let i=0;i<(list.length?3:0);i++){
  const v=list[i%list.length]
  g.after(.1+i*.09,()=>{
   if(!live(v))return
   art(g,p,p,'H07K',{to:at(v),i,duration:.24})
   g.after(.24,()=>live(v)&&g.hit(p,v,.28,null,'proc'),p)
  },p)
 }
 fill(g,p)
 if(!full(p))return
 p.knack=0;word(g,p,'满拍',TONE[7])
 g.after(.18,()=>{
  art(g,p,p,'H07F',{r:5.5*U,flash:.3,shake:.4})
  for(const v of unitsIn(g.foes(p),p,5.5*U)){g.stagger(p,v,12);g.hit(p,v,1.1,null,'proc',true)}
  for(const q of unitsIn(g.friends(p),p,10*U))q.state.song=g.t+4
 },p)
}
/** 成歌: three notes, and the last one names the song. */
function tune(g,p,i){
 const had=p.state.notes||0,now=had|1<<i
 p.state.notes=now;p.knack=[0,1,2].filter(k=>now>>k&1).length
 if(now!==had)art(g,p,p,'note',{hero:10,who:p.id,i})
 if(now!==7)return
 p.state.notes=0;p.knack=0
 g.after(.3,()=>{
  word(g,p,SONGS[i],TONE[10]);art(g,p,p,'H10K',{r:7*U,song:i,flash:.24})
  if(i===0)for(const v of unitsIn(g.foes(p),p,7*U)){g.slowMob(v,.35,2);g.hit(p,v,1.15,null,'proc',true)}
  for(const q of i?unitsIn(g.friends(p),p,8*U):[])i===1?g.guard(p,q,p.stat.power*.85,5,TONE[10]):g.heal(p,q,p.stat.power*.95)
 },p)
}
/** 落英: petals from a shield bash. Returns what the blow itself is worth. */
export function bloom(g,p,v){
 art(g,p,p,'H11K',{r:3.5*U,flash:.3,shake:.6});word(g,p,'落英',TONE[11])
 for(const u of unitsIn(g.foes(p),p,3.5*U)){
  if(!u.boss){u.taunt=p.id;u.tauntEnd=g.t+2}
  if(u!==v)g.hit(p,u,.7,null,'proc',true)
 }
 g.heal(p,p,p.mhp*.06)
 for(const q of unitsIn(g.friends(p),p,6*U))if(q!==p)g.heal(p,q,q.mhp*.05)
}
/** A blow of this hero's own has landed; `swing` when it was a plain one. */
export function knackLand(g,p,v,ctx,swing){
 if(v.dummy&&p.hero===8||!knacked(g,p)||v.player)return
 const t=g.t
 switch(p.hero){
 case 8:frost(g,p,v);break
 case 11:if(ctx?.seen.size===1)petal(g,p);break
 case 9:if(swing&&dst(p,v)>=5*U-2)fill(g,p);break
 case 12:p.hotAt=t+2.6;fill(g,p,swing?7:ctx.seen.size>3?0:5);break
 case 13:if(v.butterflyMarks?.get(p.id)>t)moth(g,p,.8);break
 }
}
const petal=(g,p)=>{if(p.stack>=5)return;p.stack++;fill(g,p,p.stack-(p.knack||0))}
const moth=(g,p,wait)=>{if(p.mothAt>g.t)return;p.mothAt=g.t+wait;fill(g,p)}
/** 结霜: common foes freeze and shatter, a boss cracks once it is deep. */
function frost(g,p,v){
 const t=g.t
 if(!live(v))return
 if(v.rime?.solid>t){v.rime=null;v.stun=Math.min(v.stun||0,t+.1);v.frozen=0;return shatter(g,p,v,1.15)}
 const n=(v.rime?.until>t?v.rime.n:0)+1,need=v.boss||v.elite||v.chief?DEEP:FROST
 v.rime={n,need,until:t+6}
 if(n<need)return
 if(need===DEEP){v.rime=null;g.stagger(p,v,8);return shatter(g,p,v,1.15)}
 g.daze(v,1.4);g.cancel(v);v.frozen=t+1.4;v.rime={n,need,until:t+1.4,solid:t+1.4}
 art(g,p,v,'freeze',{hero:8,who:v.id})
}
function shatter(g,p,o,ratio,small=false){
 const place=at(o),r=(small?2.2:2.7)*U
 art(g,p,place,small?'H08S':'H08K',small?{r}:{r,flash:.14,shake:.25})
 for(const v of unitsIn(g.foes(p),place,r)){
  // A shadow is a splinter of ice: it takes other shadows with it, no more.
  if(small&&o.shard&&!v.shard)continue
  if(!v.rime&&!v.boss)v.rime={n:1,need:v.elite||v.chief?DEEP:FROST,until:g.t+6}
  g.hit(p,v,ratio,null,'proc',true)
 }
}
/** A foe has gone down by this hero's hand. */
export function knackFell(g,p,v){
 if(!knacked(g,p))return
 // Frost runs from one to the next, a step at a time, so it can be seen going.
 if(p.hero===8&&v.rime?.until>g.t){const o={...at(v),shard:v.shard};v.rime=null;g.after(.09,()=>shatter(g,p,o,.35,true),p)}
 if(p.hero===13&&inside(v,p,9*U))moth(g,p,.25)
}
/** A blow was meant for this hero. `stopped`: a raised shield or a ward took it. */
export function knackHurt(g,p,e,stopped){
 if(!knacked(g,p)||!e)return
 const t=g.t
 if(p.hero===1&&stopped&&!(p.soulAt>t)){p.soulAt=t+.4;fill(g,p)}
 else if(p.hero===9&&!stopped&&p.knack>0&&!full(p))p.knack--
 else if(p.hero===11&&!(p.soulAt>t)){p.soulAt=t+.15;petal(g,p)}
}
/** The shield has only just gone up: the dragon answers. True when it did. */
export function answer(g,p,e){
 if(!knacked(g,p)||p.hero!==1||!(p.state.block-g.t>1.5))return false
 if(p.state.answered===p.state.block)return true
 p.state.answered=p.state.block;p.invuln=Math.max(p.invuln,g.t+.25)
 word(g,p,'龙反',TONE[1]);art(g,p,p,'H01G',{r:2.8*U,a:e?dir(p,e):p.a,flash:.32,shake:.7})
 for(const v of unitsIn(g.foes(p),p,2.8*U)){g.stagger(p,v,14,true);g.hit(p,v,1.15,null,'proc',true)}
 if(p.cool.H01W>g.t)p.cool.H01W-=3
 fill(g,p,2)
 return true
}
/** 刀热 cools when the blade rests, and nothing lasts for ever. */
export function knackTick(g,p,dt){
 if(p.duel){p.knack=0;return}
 if(p.hero===12&&p.knack>0&&!(p.hotAt>g.t))p.knack=Math.max(0,p.knack-14*dt)
 else if(p.hero===11)p.knack=p.stack
}
export const haste=p=>p.hero===12&&!p.duel?1-.16*(p.knack||0)/100:1
