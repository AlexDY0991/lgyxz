/** Compare five scripted players on the same two boss floors.
 * Party changes include real bonds, pilots and class-specific equipment. */
import assert from 'node:assert/strict'
import {heroes,playable} from '../src/core.js'
import {play} from './runs.mjs'
const teams=[13,8,7,2,3,10].map(h=>[1,4,9,12,h])
teams.push([11,10,9,12,13],[11,10,9,12,7],[1,10,9,8,13],[11,4,9,12,8])
assert.deepEqual([...new Set(teams.flat())].sort((a,b)=>a-b),playable)
const stress=process.argv.includes('--entry')
if(stress){
 teams.length=0
 for(const [tank,healer] of [[1,4],[11,10]])for(const h of [13,9,7,3])teams.push([tank,healer,8,12,h])
}
const kit=stress?{lv:20,rank:2,up:2}:{lv:20,rank:3,up:5}
const median=a=>{
 const b=a.slice().sort((x,y)=>x-y),i=Math.floor(b.length/2)
 return b.length?(b[i]+b[Math.floor((b.length-1)/2)])/2:null
}
for(const team of teams){
 const result={team,names:team.map(h=>heroes[h-1].name)}
 for(const area of ['M1','M2']){
  const runs=Array.from({length:10},(_,i)=>play(team[0],area,5,false,kit,0,{seed:1136+101*i,team,lastFloor:true}))
  const wins=runs.filter(r=>r.done)
  result[area]={wins:wins.length,downRuns:runs.filter(r=>r.deaths>0).length,median:median(wins.map(r=>r.battle))}
 }
 console.log(JSON.stringify(result))
}
