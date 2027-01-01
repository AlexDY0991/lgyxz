import assert from 'node:assert/strict'
import {SpellLayer} from '../src/sorcery.js'
import {secondRush} from '../src/fork-cues.js'
import {fourthMoth} from '../src/support-depth.js'
import {refrain} from '../src/stylecast.js'
import {sequence,FPS} from './peiran-sequence.mjs'

function collect(hero,way,slot,fork,type,again=false){
 const layer=new SpellLayer(),records=[]
 for(const frame of sequence(way,slot,fork,{hero,count:33,again})){
  for(const e of frame.events){
   if(!layer.add(e))continue
   const q=layer.fx.at(-1)
   if(q.type===type)records.push({q,second:secondRush(q,frame)})
  }
  layer.fx=layer.fx.filter(q=>(q.age+=1/FPS)<q.life)
 }
 return records
}
for(const [id,fork] of [[1,1],[9,2]]){
 const rows=collect(id,1,2,fork,'rush',true)
 assert.deepEqual(rows.map(o=>o.second),[false,true])
 assert(!secondRush(rows[1].q,{me:{id:-1}}))
 assert(!collect(id,1,2,3-fork,'rush')[0].second)
}
for(const [way,fork] of [[0,2],[1,1]]){
 const rows=collect(10,way,0,fork,'wave')
 assert.deepEqual(rows.map(o=>o.q.returning),[false,true])
 assert.equal(rows[1].q.to.x,rows[0].q.x)
}
assert.deepEqual(collect(8,0,0,2,'burst').map(o=>o.q.pulse),[1,2])
assert.deepEqual(collect(7,1,3,1,'nova').map(o=>o.q.pulse),[1,2,3])
const hedge=collect(11,1,3,1,'knack').filter(o=>o.q.key==='H11K')
assert(hedge.length>=2&&hedge.every(o=>o.q.life<.5))
const layer=new SpellLayer(),source={id:1,hero:10,style:0,stat:{power:10}}
refrain({fx:(type,p,q)=>layer.add({type,...q}),hit(){},heal(){}},source,{x:45,y:1},[{x:2,y:4}])
assert.equal(layer.fx[1].mend,true)
assert.notDeepEqual(layer.fx[0].p,layer.fx[1].p)
const frame={me:{model:13,id:1},units:Array.from({length:4},(_,id)=>({id:id+2,model:'moon',x:21,y:19,owner:1,pet:true}))}
let dots=0
const ctx={light:{quad(){dots++}}}
fourthMoth(ctx,frame)
assert.equal(dots,4)
frame.units[2].dead=true
fourthMoth(ctx,frame)
frame.units[2].dead=false;frame.units[2].owner=3
fourthMoth(ctx,frame)
assert.equal(dots,4)
console.log('PASS second dashes, both return paths, burst timing, repeated thorns, extra moth, mend palette and finale pulses')
