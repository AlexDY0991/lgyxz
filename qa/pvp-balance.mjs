/** Arena balance: the sparring partner plays every pairing against itself on
 * equal terms and the win rate of each hero is printed.
 *   node qa/pvp-balance.mjs [rounds per pairing] [--fit]
 * --fit searches the [damage, health] pairs for EDGE in src/arena.js. Partners
 * play evenly but simply, so take the numbers as a guide, not as proof. */
import {Game,frameDt} from '../src/game.js'
import {player} from '../src/combat.js'
import {createProfile} from '../src/loot.js'
import {EDGE,levelled} from '../src/arena.js'
import {playable,heroes,seedRng} from '../src/core.js'
const rounds=+process.argv[2]||6,fit=process.argv.includes('--fit')
function league(seed){
 const win={},n={},secs=[];let draws=0
 for(const a of playable)for(const b of playable){
  if(a>=b)continue
  for(let k=0;k<rounds;k++){
   const w=new Game({rng:seedRng(seed+a*1000+b*31+k*7)}),side=k%2?[b,a]:[a,b]
   const [p,q]=side.map(h=>player(w.alloc(),createProfile(h,true),true))
   w.duels.enter(p,q)
   const d=[...w.duels.list][0],g=d.scene
   while(d.phase!=='over'){w.time+=frameDt;w.duels.tick();g.tick(frameDt)}
   for(const h of side)n[h]=(n[h]||0)+1
   if(d.winner){const h=d.winner===p.id?side[0]:side[1];win[h]=(win[h]||0)+1}else draws++
   secs.push(g.t-d.start)
  }
 }
 secs.sort((a,b)=>a-b)
 return {rate:Object.fromEntries(playable.map(h=>[h,(win[h]||0)/n[h]])),mid:secs[secs.length>>1],long:secs[secs.length*.95|0],draws}
}
if(fit){
 const log={}
 for(const h of playable)log[h]=Math.log((EDGE[h]||[1,1])[0]*(EDGE[h]||[1,1])[1])
 const set=()=>{for(const h of playable){
  const k=Math.exp(log[h]/2);EDGE[h]=[k,k]
  Object.assign(levelled(h),{power:155*k,atk:155*k,mag:155*k,hp:Math.round(1500*k)})
 }}
 for(let i=0;i<14;i++){
  set();const {rate}=league(i*9973)
  for(const h of playable)log[h]+=(.5-rate[h])*(i<7?.35:.18)
 }
 set();console.log(JSON.stringify(Object.fromEntries(playable.map(h=>[h,EDGE[h].map(v=>+v.toFixed(3))]))))
}
const r=league(77777)
for(const h of playable)console.log(heroes[h-1].name,(100*r.rate[h]).toFixed(0)+'%',(EDGE[h]||[1,1]).map(v=>v.toFixed(2)).join(' / '))
console.log('median',r.mid.toFixed(0)+'s','95%',r.long.toFixed(0)+'s','draws',r.draws)
