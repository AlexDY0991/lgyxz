import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {readProfile} from '../src/saves.js'
import {geared} from './runs.mjs'

const old=geared(1,8,1)
delete old.potions
assert.equal(readProfile(old).potions,3)
for(const potions of [-1,4,.5,'3'])assert.throws(()=>readProfile({...old,potions}))
for(const [lv,percent,price] of [[1,20,3],[7,20,3],[8,25,8],[14,25,8],[15,30,15],[19,30,15],[20,35,20]]){
 const w=new Game(),p=w.join(geared(1,lv,1))
 const drink=()=>w.send(p,{op:'potion'}),buy=fill=>w.send(p,{op:'gear',action:{op:'stock',fill}})
 drink();assert.equal(p.data.potions,3)
 p.hp=1;drink()
 assert.equal(p.hp,1+Math.round(p.mhp*percent/100))
 drink();assert.equal(p.data.potions,2)
 const gold=p.data.gold
 buy(true);assert.equal(p.data.potions,2);assert.equal(p.data.gold,gold)
 p.scene.t+=31;p.hp=1;drink()
 assert.equal(w.snapshot(p).me.potion,1)
 assert.equal(readProfile(structuredClone(p.data)).potions,1)
 w.returnHome(p)
 assert.equal(p.data.potions,1)
 p.data.gold=price
 buy(true);assert.equal(p.data.potions,1);assert.equal(p.data.gold,price)
 buy(false);assert.equal(p.data.potions,2);assert.equal(p.data.gold,0)
 p.data.gold=500
 buy(true);buy(true);assert.equal(p.data.potions,3);assert.equal(p.data.gold,500-price)
 p.data.potions=0
 w.begin([p],4,false);p.scene.summon(p);assert.equal(w.snapshot(p).me.potion,0)
 w.returnHome(p)
 w.begin([p],4,true);p.hp=1;drink()
 assert.equal(p.data.potions,0);assert.equal(w.snapshot(p).me.potion,2)
 w.returnHome(p);assert.equal(w.snapshot(p).me.potion,0)
}
console.log('PASS potion tiers, cooldown, town purchases, save migration, boss, practice')
