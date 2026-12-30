/** Report outcomes with ordinary, unmodified gear at each area's entry level. */
import assert from 'node:assert/strict'
import {debut,heroes,JOINS} from '../src/core.js'
import '../src/lands.js'
import {levels} from '../src/world.js'
import {play} from './runs.mjs'
const roster=debut.filter(h=>!JOINS[h])
assert.equal(roster.length,8)
for(const up of process.argv.length>2?process.argv.slice(2).map(Number):[0,2]){
 assert.ok(Number.isInteger(up)&&up>=0&&up<=2)
 for(const area of ['S3','M3','M4']){
  for(const [i,hero] of roster.entries()){
   const team=area==='S3'?[hero]:[...roster.slice(i),...roster.slice(0,i)].slice(0,7)
   const downs=[]
   const r=play(hero,area,team.length,false,{lv:levels[area],rank:2,up},0,{
    team,cardUntil:Date.now()+86400000,onDown:(z,t)=>downs.push(z+'@'+t)
   })
   assert.equal(downs.length,r.deaths)
   console.log([area,up,heroes[hero-1].name,r.done?'clear':'stop',r.seconds,r.battle,r.deaths,downs.join(','),r.ending].join('\t'))
  }
 }
}
