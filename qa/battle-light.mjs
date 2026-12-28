import assert from 'node:assert/strict'
import {airBudget,brighter,contact,fadeLight,flare,lightLevel} from '../src/battle-light.js'
const a={x:10,y:12,source:1,c:'#aabbff',flash:.26,r:49},b={...a,x:20,source:2,flash:.8}
const own=flare(a,1),ally=flare(b,1),breakLight=flare({...b,source:null,fracture:true},1)
for(const events of [[own,ally,breakLight],[breakLight,ally,own],[ally,own,breakLight]]){
 assert.equal(events.reduce(brighter,null),own)
}
assert.equal(brighter(fadeLight({...own},.28),ally),ally)
assert.equal(fadeLight({...own},1),null)
assert.equal(flare({...a,x:NaN},1),null)
assert.equal(flare({...a,flash:Infinity},1),null)
assert.equal(flare({...a,type:'hit',flash:0},1),null)
assert.equal(flare({...a,type:'hit',flash:0,heavy:true},1).power,.41)
assert.equal(flare({...a,type:'hit',flash:0,heavy:true},2),null)
assert.equal(lightLevel(own,false,false,true),0)
assert(lightLevel(own,true,false,false)<lightLevel(own,false,true,false))
assert(lightLevel(own,false,true,false)<lightLevel(own,false,false,false))
assert(lightLevel(ally,false,false,false)<b.flash*.5)
const shadow={y:.022}
contact(own,b,.8,2,shadow)
assert(shadow.x>0&&shadow.x<.32&&shadow.z===0)
for(const e of [a,{...b,dead:true},{...b,lift:1},{...b,y:100}]){
 contact(own,e,.8,2,shadow)
 assert.deepEqual(shadow,{x:0,y:.022,z:0})
}
const high={quality:'high'}
assert.equal(airBudget(high,false,false),228)
assert.equal(airBudget(high,false,true),92)
assert.equal(airBudget(high,true,false),0)
assert.equal(airBudget({quality:'low'},false,true),16)
assert.equal(airBudget({...high,strained:true},false,true),10)
console.log('PASS spell ownership, stale light, reduced motion, shadow direction, atmospheric budgets')
