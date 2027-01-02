/** Stat sources must add up to the displayed value, including fractional affixes. */
import assert from 'node:assert/strict'
import {playable} from '../src/core.js'
import {stats} from '../src/loot.js'
import {statRows} from '../src/ui/sheets.js'
import {geared} from './runs.mjs'

const main=new Set()
for(const h of playable)for(const lv of [15,20,34])for(const up of [0,6,9]){
 const p=geared(h,lv,4,up,5)
 p.talent=[0,2,0,0]
 const s=stats(p),rows=statRows(s)
 assert.equal(new Set(rows.map(a=>a[2])).size,20)
 const power=rows.filter(a=>a[5])
 assert.equal(power.length,1)
 assert.equal(power[0][2],s.main==='str'?'atk':'mag')
 assert.equal(power[0][1],Math.round(s.power))
 main.add(s.main)
 for(const [,value,key,source] of rows){
  if(['arm','res','atk','mag'].includes(key)){
   const total=source.match(/\d+/g).reduce((n,v)=>n+Number(v),0)
   assert.equal(total,value,key+' '+source)
  }
  if(key==='roll')assert.equal(source.includes('天赋 +25%'),lv>=20)
 }
}
assert.equal(main.size,2)
console.log('PASS stat rows, physical and magic main stats, defense totals and dodge talents')
