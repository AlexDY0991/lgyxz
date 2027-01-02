import assert from 'node:assert/strict'
import {impact} from '../src/ui/relic.js'
import {statRows} from '../src/ui/sheets.js'
import {StoneDrops} from '../src/stone-drop.js'
import {geared} from './runs.mjs'
import {addItem,stats,touch} from '../src/loot.js'
import {seedRng} from '../src/core.js'
const v={attributeRows:statRows},rng=seedRng(27)
for(const id of [8,12]){
 const p=geared(id,20,4,6,5)
 for(let s=0;s<7;s++){
  const t=addItem(p,4,s,-1,rng,15)
  touch(p)
  const before=JSON.stringify(p),view=impact(v,p,t)
  assert.equal(JSON.stringify(p),before)
  if(!view.reason){
   const a=stats(p),next=structuredClone(p)
   next.equip[s]=t.uid;touch(next)
   const b=stats(next)
   const expected=statRows(b).slice(0,-1).filter((r,i)=>r[1]!==statRows(a)[i][1]).map(([name,value])=>[name,value])
   b.rank.forEach((value,j)=>{if(value!==a.rank[j])expected.push(['技能 '+(j+1),value])})
   assert.deepEqual(view.diffs.map(r=>[r.name,r.value]),expected)
   assert(view.diffs.every(r=>!r.delta.includes('NaN')))
   assert.equal(impact(v,next,t).equip[s],0)
  }
  t.required=60
  assert(impact(v,p,t).reason)
  assert.deepEqual(impact(v,p,t).diffs,[])
 }
}
const fx=new StoneDrops(),voices=[],me={id:1,x:0,y:0}
const gear=(id,rank,start,x=30)=>({id,x,y:5,item:{rank},start})
const frame=(t,drops,on=true,beat)=>fx.step({t,me,drops},[],{voice:(...a)=>voices.push(a)},t*1000,on,beat)
const pack=[gear(1,3,1),gear(2,4,1)]
frame(.9,[]);frame(1.1,pack);frame(1.44,pack)
assert.equal(voices.length,0)
frame(1.5,pack);frame(1.6,pack)
assert.equal(voices.length,4)
assert.equal(voices[1][0],1510)
frame(1.7,[]);frame(1.8,pack);frame(2.1,[gear(3,4,2,300)])
frame(2.5,[gear(3,4,2,300)]);frame(2.6,[gear(4,4,2.55)])
frame(2.8,[gear(4,4,2.55)],false);frame(3.1,[gear(4,4,2.55)])
assert.equal(voices.length,4)
const boss=[gear(5,3,3.2)]
frame(3.3,boss,true,{beat:'fell',at:3200})
frame(3.9,boss);frame(4.7,boss)
assert.equal(voices.length,4)
frame(5.2,boss)
assert.equal(voices.length,7)
console.log('PASS compare / remove, rejected item, split skills, no mutation, single accent, distance, mute and boss delay')
