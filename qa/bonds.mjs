/** 羁绊: party mates on one map wake their bonds, strangers and absent mates
 * do not. */
import {Game,frameDt} from '../src/game.js'
import {seedRng} from '../src/core.js'
import {bondsFor,BONDS} from '../src/bonds.js'
import {geared} from './runs.mjs'
import {strict as assert} from 'node:assert'

const tick=(w,s=1.2)=>{for(let i=0;i<s/frameDt;i++)w.tick()}
const w=new Game({rng:seedRng(5),online:true})
const lg=w.join(geared(1,10,1),'甲'),hw=w.join(geared(3,10,1),'乙'),xm=w.join(geared(5,10,1),'丙')
tick(w)
const base={lg:lg.mhp,hw:hw.stat.power}
assert.ok(!lg.stat.bonds,'no bond while not in a party')
// Form a party: 甲 invites 乙.
w.send(lg,{op:'party',act:'invite',id:hw.id})
const inv=hw.invites?.[0]
assert.ok(inv,'invite arrived')
w.send(hw,{op:'party',act:'accept',party:inv.party})
assert.equal(lg.party,hw.party,'same party')
assert.equal(lg.scene,hw.scene,'same map')
tick(w)
assert.deepEqual(lg.stat.bonds?.map(b=>b.id),['brothers'],'龙哥 has 兄弟同心')
assert.ok(lg.mhp>base.lg*1.14,'龙哥 tankier: '+base.lg+' → '+lg.mhp)
assert.ok(hw.stat.power>base.hw*1.11,'皓文 hits harder')
assert.ok(!xm.stat.bonds,'stranger on the map has no bond')
// The trio grows stronger with all three.
const two=bondsFor(9,new Set([8])),three=bondsFor(9,new Set([8,10]))
assert.ok(two.length===1&&three.length===1&&three[0].fx.power>two[0].fx.power,'trio beats pair')
assert.equal(bondsFor(9,new Set([8,10,11])).length,2,'茉莉 holds two bonds with 大柒/璇儿 and 乔乔')
assert.equal(bondsFor(5,new Set([6])).length,1,'小孟 and 文举')
for(const b of BONDS)for(const h of b.heroes)assert.ok(b.text[h]&&b.fx[h],b.name+' covers hero '+h)
// Leaving the party drops the bond.
w.send(hw,{op:'party',act:'leave'});tick(w)
assert.ok(!lg.stat.bonds,'bond ends after leaving')
assert.ok(Math.abs(lg.mhp-base.lg)<2,'health back to normal')
console.log('Bonds: party mates on one map, trio, strangers and leaving PASS')
