/** What a way of fighting is worth (src/styles.js): one hero, the same gear,
 * the same hands, against one big foe and against five standing close. In
 * shares of the hero's own power a second, so level and gear drop out.
 *   node qa/styles-bench.mjs [level] [rank] [up] */
import {Game} from '../src/game.js'
import {seedRng,heroes,U,dst,step} from '../src/core.js'
import {STYLES} from '../src/styles.js'
import {geared} from './runs.mjs'

export function bench(hero,{style=0,n=1,lv=20,rank=3,up=4,sec=80,seed=3,fork=null,talent=null,hurt=.7,elite=false,near=0}={}){
 const w=new Game({rng:seedRng(seed),online:true,marks:false,swarm:false}),d=geared(hero,lv,rank,up,hero)
 d.styles[hero-1]=style
 if(fork)d.forks={[hero+'.'+style]:fork}
 if(talent)d.talent=talent
 const p=w.join(d);w.card(p,w.now()+1e9);w.begin([p],20,false)
 const g=p.scene;for(const m of g.mobs)m.gone=true
 w.tick();p.x=356;p.y=452
 const melee=p.stat.reach<6,big=n===1,away=near?near*U:melee?26:p.stat.reach*U*.8,at0={x:p.x,y:p.y}
 const foes=Array.from({length:n},(_,i)=>{
  const o=big?step(p,Math.PI/2,away):melee?step(p,Math.PI/2+(i-(n-1)/2)*.8,30):step(step(p,Math.PI/2,away),i*2*Math.PI/n,24)
  const v=g.spawn('moss',o,'none')
  return Object.assign(v,{hp:1e9,mhp:1e9,stun:1e9,aggro:p.id,speed:0,elite,affix:null,lv,boss:big,home:{x:o.x,y:o.y},...big?{tough:100,mtough:100}:{}})
 })
 const places=foes.map(v=>({x:v.x,y:v.y}))
 let taken=0,healed=0,broken=0,dealt=0,first=0
 const hit=g.hit;g.hit=function(o,v,...rest){const n=hit.call(this,o,v,...rest);if(n&&v.foe){dealt+=n;if(v===foes[0])first+=n}return n}
 const heal=g.heal;g.heal=function(o,q,k,quiet){if(o)healed+=k*(1+(o.stat?.heal||0));return heal.call(this,o,q,k,quiet)}
 for(let i=0;i<sec*30;i++){
  p.hp=p.mhp*hurt;p.invuln=0
  foes.forEach((v,j)=>{Object.assign(v,places[j],{dash:null,stun:1e9,hp:1e9});if(big&&v.stagger>0&&v.stagger<=g.t){v.stagger=0;v.tough=100}})
  if(big&&foes[0].stagger>g.t)broken++
  // Close in, the flute keeps moving about, which is what fills it.
  if(near&&hero===7&&i%60===0)p.stack=Math.min(2,p.stack+1)
  if(!p.dash&&!(p.busy>g.t)&&!p.hold){
   if(dst(p,at0)>4)Object.assign(p,at0)
   const v=foes[0],aim={x:v.x,y:v.y,manual:true}
   let cast=false
   for(const k of [3,2,0,1])if(!(p.cool[p.book[k]]>g.t)){g.cast(p,k,aim);cast=true;break}
   if(!cast)g.basic(p,v)
  }
  // Something strikes back, so that shields and thorns have work to do.
  for(let j=0;j<n;j++)if((i+j*9)%45===20){const hp=p.hp;g.hurt(p,foes[j],.1,{physical:true});taken+=hp-p.hp}
  w.tick();p.mail=[]
 }
 return {dps:dealt/sec/p.stat.power,first:first/sec/p.stat.power,heal:healed/sec/p.stat.power,taken:taken/(n*sec/1.5)/p.mhp,broken:broken/sec/30}
}
/** Three seeds, one number. */
export const mean=(hero,o)=>{
 const list=[1,2,3].map(seed=>bench(hero,{...o,seed}))
 return Object.fromEntries(Object.keys(list[0]).map(k=>[k,list.reduce((s,r)=>s+r[k],0)/3]))
}
if(process.argv[1]?.endsWith('styles-bench.mjs')){
 const [lv=20,rank=3,up=4]=process.argv.slice(2).map(Number)
 for(const h of [1,11,12,9,8,13,7,10])for(const style of [0,1]){
  const one=mean(h,{style,n:1,lv,rank,up}),five=mean(h,{style,n:5,lv,rank,up})
  console.log(heroes[h-1].name,STYLES[h][style].name,'单体',one.dps.toFixed(2),'五只',five.dps.toFixed(2),'治疗',one.heal.toFixed(2),'每下挨',(one.taken*100).toFixed(1)+'%','破韧',(one.broken*100).toFixed(0)+'%')
 }
}
