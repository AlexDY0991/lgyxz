// Design calculations only. Run from the repository with node qa/economy-review.mjs.
// No accounts, database, network, production configuration or mutable saves.
import assert from 'node:assert/strict'
import {seedRng, dungeons} from '../src/core.js'
import {createProfile, settle, receiveItem, required} from '../src/loot.js'
import {wearError, SETS, SET_SLOT} from '../src/gear.js'

// State probabilities after spending n stones, starting at +6. Success at
// +9 is absorbing. Failures at all three stages go back to +6.
const [p,q,r]=[.8,.6,.4]
const mean=(1+p+p*q)/(p*q*r)
const cdf=[0]
let a=1,b=0,c=0
for(let n=1;n<=200;n++){
 ;[a,b,c]=[a*(1-p)+b*(1-q)+c*(1-r),a*p,b*q]
 cdf.push(1-a-b-c)
}
const quantile=f=>cdf.findIndex(x=>x>=f)
assert(Math.abs(mean-11.875)<1e-10)
assert(Math.abs(cdf[3]-.192)<1e-10)
assert.deepEqual([.5,.9,.95].map(quantile),[9,25,32])
console.log('From +6: mean souls',mean.toFixed(3),'p50/p90/p95',[.5,.9,.95].map(quantile))
console.log('Unfinished after 25 stones',((1-cdf[25])*100).toFixed(2)+'%')
console.log('Starting from +8: expected remaining souls',(1+(1-r)*mean).toFixed(3))

// Steady state, no inherited inventory. Every soul is spent in this pool,
// every first +9 has been made from +6, each eligible +9 can transfer once.
// This is a long-run expectation, not a limit for any given day or account.
for(const eligibleShare of [1,.5,.25]){
 const originals=1000/mean
 for(const transferShare of [.25,.5,1]){
  const used=originals*eligibleShare*transferShare
  console.log('Per 1000 souls: eligible',eligibleShare,'take-up',transferShare,'transfers',used.toFixed(2))
 }
}

// Current baseline: for each player, farm only the missing slot, in order.
// Pick up every usable target piece. No trade, carried pieces, echo or party.
const hero=12, set=SETS.findIndex(s=>s.name==='赤霄'), runs=5000
const rng=seedRng(351), clears=[]
assert(set>=0)
assert.deepEqual(dungeons.slice(0,4).map(d=>d.id),['S1','S2','M1','M2'])
assert.deepEqual(SET_SLOT.slice(0,4),[[4],[3],[2],[0]])
for(let j=0;j<runs;j++){
 const player=createProfile(hero,false,'评审')
 player.xp=required(20)
 player.quest=127
 let count=0
 for(let i=0;i<4;i++){
  for(;;){
   assert(++count<2000,'target has become unobtainable')
   const {rel}=settle(player,i,rng,40,true)
   if(!rel||rel.set!==set||wearError(hero,20,rel))continue
   receiveItem(player,rel)
   break
  }
 }
 clears.push(count)
}
clears.sort((x,y)=>x-y)
console.log('Existing 4-piece route, n='+runs,'mean',(clears.reduce((x,y)=>x+y,0)/runs).toFixed(2),
 'p50/p90/p95',[.5,.9,.95].map(f=>clears[Math.ceil(f*runs)-1]))

// Alternative: one personal introductory set. A guaranteed item on clear K
// replaces the targeted roll on that clear. Other rewards are outside this model.
let dist=[1]
for(const [chance,cap] of [[1,1],[.2,5],[.15,8],[.15,8]]){
 const next=Array(dist.length+cap).fill(0)
 for(const [start,mass] of dist.entries()){
  for(let i=1;i<=cap;i++)next[start+i]+=mass*(1-chance)**(i-1)*(i===cap?1:chance)
 }
 dist=next
}
assert(Math.abs(dist.reduce((a,b)=>a+b,0)-1)<1e-10)
const altMean=dist.reduce((sum,x,i)=>sum+i*x,0)
const altQuantile=f=>dist.findIndex((_,i)=>dist.slice(0,i+1).reduce((a,b)=>a+b,0)>=f)
console.log('Personal first set only: mean',altMean.toFixed(2),'p50/p90/p95',[.5,.9,.95].map(altQuantile),'cap',dist.length-1)
