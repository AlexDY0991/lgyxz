/** Three against three, bots only: how long rounds last, how often each hero's
 * side wins, and whether hard bots beat normal ones.
 *   node qa/trio-balance.mjs [matches] [seed] [--json] [--fit]
 * Both sides get one of each job at random. --fit searches the [damage, health]
 * pairs for EDGE3 in src/arena.js. Bots play evenly but simply: a guide only. */
import {Game,frameDt} from '../src/game.js'
import makeTrio from '../src/trio.js'
import {EDGE3,levelled} from '../src/arena.js'
import {playable,heroes,seedRng} from '../src/core.js'
const [n=400,seed=1]=process.argv.slice(2).filter(a=>/^\d+$/.test(a)).map(Number),fit=process.argv.includes('--fit')
export function league(n,seed){
 const won={},met={},secs=[],heal={},deal={};let hard=0,hardN=0,full=0,draws=0
 for(let k=0;k<n;k++){
  const w=new Game({rng:seedRng(seed*100003+k*77),trio:makeTrio}),t=w.duels.trio,d=t.start(t.fill([]),t.fill([])),g=d.scene
  const mixed=k%4===0 // one match in four: hard bots against normal ones
  if(mixed)for(const p of d.sides[k%8?0:1])p.sharp=true
  while(d.phase!=='over'){
   const was=d.phase
   w.time+=frameDt;for(const q of [d])step(t,q);g.tick(frameDt);g.fxQueue=[]
   if(was==='fight'&&d.phase!=='fight'){
    secs.push(g.t-d.start);if(d.why)full++
    if(d.last<0)draws++
    else if(!mixed)for(const [i,s] of d.sides.entries())for(const p of s){met[p.hero]=(met[p.hero]||0)+1;if(i===d.last)won[p.hero]=(won[p.hero]||0)+1}
   }
  }
  for(const p of d.sides.flat()){deal[p.hero]=(deal[p.hero]||0)+p.sum.dealt/d.secs;heal[p.hero]=(heal[p.hero]||0)+p.sum.healed/d.secs;(deal.n??={})[p.hero]=(deal.n[p.hero]||0)+1}
  if(mixed){hardN++;if(d.winner===(k%8?0:1))hard++}
 }
 secs.sort((a,b)=>a-b)
 return {rate:Object.fromEntries(playable.map(h=>[h,(won[h]||0)/(met[h]||1)])),n:met,mid:secs[secs.length>>1],low:secs[secs.length*.1|0],high:secs[secs.length*.9|0],full:full/secs.length,draws,hard:hard/hardN,
  deal:playable.map(h=>deal[h]/deal.n[h]),heal:playable.map(h=>heal[h]/deal.n[h])}
}
const step=(t,d)=>t.run(d)
if(fit){
 const log=Object.fromEntries(playable.map(h=>[h,Math.log(EDGE3[h][0]*EDGE3[h][1])])),base=Object.fromEntries(playable.map(h=>[h,levelled(h,true).hp/EDGE3[h][1]]))
 const set=()=>{for(const h of playable){const k=Math.exp(log[h]/2);EDGE3[h]=[k,k];Object.assign(levelled(h,true),{power:155*k,atk:155*k,mag:155*k,hp:Math.round(base[h]*k)})}}
 for(let i=0;i<12;i++){
  set();const {rate}=league(n,seed+i)
  for(const h of playable)log[h]+=(.5-rate[h])*(i<6?.5:.25)
 }
 set();console.log(JSON.stringify(Object.fromEntries(playable.map(h=>[h,EDGE3[h].map(v=>+v.toFixed(3))]))))
}
const r=league(n,seed+500)
if(process.argv.includes('--json'))console.log(JSON.stringify(r))
else{
 playable.forEach((h,i)=>console.log(heroes[h-1].name,heroes[h-1].job,(100*r.rate[h]).toFixed(0)+'%','每秒伤害 '+r.deal[i].toFixed(0),'每秒治疗 '+r.heal[i].toFixed(0),(EDGE3[h]||[1,1]).map(v=>v.toFixed(2)).join(' / ')))
 console.log('每局中位 '+r.mid.toFixed(0)+' 秒，一成短于 '+r.low.toFixed(0)+'，一成长于 '+r.high.toFixed(0)+'，打满 '+(100*r.full).toFixed(1)+'%，平 '+r.draws+'，困难对普通胜率 '+(100*r.hard).toFixed(0)+'%')
}
