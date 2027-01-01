/** What a kit is worth (src/kits.js), measured in the room itself: the same
 * numbers on every hero, the same hands, against one chief and against five
 * standing close. In shares of the hero's own power a second, so level and
 * gear drop out. docs/十六流派定稿.md says what each should come to.
 *   node qa/kits-bench.mjs [only 'K08'] */
import {pathToFileURL} from 'node:url'
import {Game} from '../src/game.js'
import {seedRng,U,dst,step,heroes} from '../src/core.js'
import {STYLES} from '../src/styles.js'
import {timely} from '../src/kits.js'
import {geared} from './runs.mjs'
/** A hero of level 40 in violet, as the paper sums had it. */
export const BASE={power:270,arm:320,crit:.24,cdmg:1.95,haste:.12,boss:.06,brk:.06,heal:.1,leech:.015,dodge:.04,pace:.05,regen:13}
const HP={1:1450,11:1500,12:1260,9:980,8:990,13:960,7:1080,10:1020}
const ORDER={K09:[3,1,0,2],K08:[3,1,2,0],K07:[3,1,0,2],K01:[3,0,2,1]}
export const id=(hero,style)=>(style?'K':'H')+String(hero).padStart(2,'0')
export function bench(hero,{style=0,n=1,sec=60,seed=3,stats={},swap=-1,friends=0,moving=false,strikes=true,hurt=.7,why=false}={}){
 const w=new Game({rng:seedRng(seed),online:true,marks:false,swarm:false}),data=h=>{const d=geared(h,40,3,6,h);return d}
 const d=data(hero);d.styles[hero-1]=style;if(swap>=0)d.books[hero-1][swap]='H'+id(hero,0).slice(1)+'X'
 const p=w.join(d);w.card(p,w.now()+1e9);w.begin([p],20,false)
 const g=p.scene;for(const m of g.mobs)m.gone=true
 w.tick();g.mobs=[];g.tickMob=function(v){if(v.dash)this.slide(v,1/30)};g.separate=()=>{}
 const at0={x:356,y:452};Object.assign(p,at0)
 Object.assign(p.stat,BASE,{skill:[1,0,0,0],rank:[10,9,9,4],tal:null,gear:[],cool:0,ten:0},stats);p.mhp=p.stat.hp=Math.round(HP[hero]*1.4+700+(stats.hpAdd||0))
 const melee=p.stat.reach<6,big=n===1,away=melee?26:p.stat.reach*U*.72
 const foes=Array.from({length:n},(_,i)=>{
  const c=step(p,Math.PI/2,away),o=big?c:melee?step(p,Math.PI/2+(i-2)*.55,30):step(c,i*2*Math.PI/n,24),v=g.spawn('moss',o,'none')
  return Object.assign(v,{hp:1e9,mhp:1e9,aggro:p.id,speed:0,elite:false,affix:null,lv:40,boss:big,spot:{x:o.x,y:o.y},...big?{tough:1e9,mtough:1e9}:{tough:0,mtough:0}})
 })
 const pals=Array.from({length:friends},(_,i)=>{const h=[1,9,12,8,10].filter(h=>h!==hero)[i],q=w.join(data(h));w.detach(q);g.enter?g.enter(q):0;q.party=p.party=q.party||7;return q})
 let dealt=0,healed=0,shielded=0,brk=0,ctrl=0,taken=0,blows=0,self=0;const by={}
 const hit=g.hit;g.hit=function(o,v,...rest){const r=hit.call(this,o,v,...rest);if(r&&v.foe&&o===p){dealt+=r;const k=rest[1]?.key||rest[2]||'proc',q=by[k]??={n:0,sum:0};q.n++;q.sum+=r}return r}
 const heal=g.heal;g.heal=function(o,q,k,quiet){const r=heal.call(this,o,q,k,quiet);if(o===p)healed+=k*(1+p.stat.heal);if(q===p&&!o)self+=k;return r}
 const guard=g.guard;g.guard=function(o,q,k,...rest){if(o===p)shielded+=k*(1+p.stat.heal);return guard.call(this,o,q,k,...rest)}
 const stagger=g.stagger;g.stagger=function(o,e,k,i){if(o===p)brk+=k*(1+p.stat.brk);return stagger.call(this,o,e,k,i)}
 const home={x:at0.x,y:at0.y}
 for(let i=0;i<sec*30;i++){
  p.hp=p.mhp*hurt;p.invuln=0;p.mail=[];p.potion=0;p.engaged=g.t+5
  for(const q of pals){q.hp=q.mhp*hurt;q.mail=[];q.input={};q.attackAt=1e9;if(!q.dash)Object.assign(q,step(p,Math.PI+pals.indexOf(q)*.5,26))}
  for(const v of foes){if(v.stun>g.t)ctrl++;else if(!v.dash&&dst(v,v.spot)>1){const o=step(v,Math.atan2(v.spot.x-v.x,(v.spot.y-v.y)/.676),Math.min(dst(v,v.spot),3));v.x=o.x;v.y=o.y}}
  const c=p.state.charge
  if(!p.dash&&!p.hold&&!c){
   if(dst(p,home)>4)Object.assign(p,at0)
   p.speed=moving?60:0
   if(!(p.busy>g.t)){
    const v=foes[0],aim={x:v.x,y:v.y}
    const k=(ORDER[id(hero,style)]||[3,2,0,1]).find(k=>!(p.cool[p.book[k]]>g.t)&&timely(g,p,p.book[k],v))
    if(k!==undefined)g.cast(p,k,aim)
    if(!(p.busy>g.t)&&!p.state.charge)g.basic(p,v)
   }
  }
  // Something strikes back, so that shields and thorns have work to do.
  if(strikes)for(let j=0;j<n;j++)if((i+j*9)%45===20){const hp=p.hp+p.shield,was=p.shield;p.hp=p.mhp;g.hurt(p,foes[j],.1,{physical:true});taken+=p.mhp-p.hp+was-p.shield;blows++}
  w.tick()
 }
 const P=p.stat.power
 return {dps:dealt/sec/P,heal:healed/sec/P,shield:shielded/sec/P,brk:brk/sec*30/(big?1:n),ctrl:ctrl/n/sec,taken:taken/blows/(.1*1e3)||0,self:self/sec/p.mhp,...why?{by:Object.fromEntries(Object.entries(by).map(([k,q])=>[k,[q.n,+(q.sum/sec/P).toFixed(2)]]))}:{}}
}
export const mean=(hero,o,seeds=[1,2,3])=>{
 const list=seeds.map(seed=>bench(hero,{...o,seed}))
 return Object.fromEntries(Object.keys(list[0]).map(k=>[k,list.reduce((s,r)=>s+r[k],0)/list.length]))
}
export const PLAN={H01:[2.71,7.73,3.24],K01:[4.23,10.18,4.99],H11:[2.24,7.47,2.74],K11:[2.75,11.11,3.58],H12:[5.01,10.01,6.12],K12:[4.82,11.21,5.88],H09:[5.37,6.88,6.43],K09:[3.76,11.01,4.76],H08:[2.97,14.61,3.03],K08:[5.20,7.81,7.65],H13:[4.43,7.59,6.47],K13:[2.09,3.46,2.59],H07:[2.10,4.35,2.13],K07:[4.66,7.42,7.01],H10:[2.08,4.14,2.05],K10:[3.34,10.92,4.11]}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const only=process.argv[2],f=x=>x.toFixed(2).padStart(6)
 console.log('            单体(稿)        五只(稿)        8秒(稿)       走动  X单    治疗  护盾  破韧30 控群  每下挨')
 for(const h of [1,11,12,9,8,13,7,10])for(const style of [0,1]){
  const k=id(h,style);if(only&&only!==k)continue
  const one=mean(h,{style}),five=mean(h,{style,n:5}),burst=mean(h,{style,sec:8},[1,2,3,4,5,6]),move=mean(h,{style,moving:true}),x=mean(h,{style,swap:['K01','K08','K07'].includes(k)?2:1}),crew=mean(h,{style,friends:4}),q=PLAN[k]
  console.log(heroes[h-1].name+STYLES[h][style].name.padEnd(4),k,f(one.dps),'('+q[0].toFixed(2)+')',f(five.dps),'('+q[1].toFixed(2)+')',f(burst.dps),'('+q[2].toFixed(2)+')',f(move.dps),f(x.dps),f(crew.heal),f(crew.shield),f(one.brk),f(five.ctrl),f(one.taken))
 }
}
