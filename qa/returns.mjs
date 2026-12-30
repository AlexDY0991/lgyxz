/** 归还小钟: twenty-four of them, found once, given back once, a present for
 * every fourth, and only beside a keeper. */
import {strict as assert} from 'node:assert'
import {BELLS,PRIZES,bellState,bellsBack,bellsHeld,bellPay,giveBack} from '../src/returns.js'
import {createProfile,required} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {seedRng} from '../src/core.js'
import {nav,zones} from '../src/world.js'
import {Game} from '../src/game.js'
import {lift} from './lift.mjs'

lift(import.meta.url,40)
assert.equal(BELLS.length,24);assert.equal(new Set(BELLS.map(b=>b.name)).size,24);assert.equal(PRIZES.length,6)
for(const b of BELLS){assert.ok(b.last&&b.text&&b.near&&b.lv>=31,b.id);assert.ok(nav(b.zone).open(b.x,b.y),b.id+' can be reached')}
const hero=()=>{const d=createProfile(4,false,'归钟');d.xp=required(40);d.card=9e15;d.gold=0;return d},rng=seedRng(8)
{
 const d=hero();assert.equal(giveBack(d,rng),null)
 d.seen.push('belln1','belln2','belln3');assert.equal(bellsHeld(d).length,3);assert.equal(bellState(d,BELLS[0]),1)
 let r=giveBack(d,rng);assert.equal(r.total,3);assert.equal(d.gold,[31,31,32].reduce((n,lv)=>n+bellPay(lv).gold,0));assert.deepEqual(r.gifts,[]);assert.equal(giveBack(d,rng),null,'only once')
 const stones=d.stone,bless=d.bless;d.seen.push('belln4');r=giveBack(d,rng);assert.deepEqual(r.gifts,[[4,PRIZES[0][0]]]);assert.deepEqual([d.stone-stones,d.bless-bless],[3,4])
 for(const b of BELLS)if(!d.seen.includes(b.id))d.seen.push(b.id)
 const had=d.bag.length;r=giveBack(d,rng);assert.equal(r.total,24);assert.equal(r.gifts.length,5);assert.equal(d.bag.length,had+3);assert.equal(d.bag.at(-1).rank,4);assert.equal(bellsBack(d),24)
 assert.equal(bellsBack(readProfile(JSON.parse(JSON.stringify(d)))),24)
}
{ // Out in the snow: find one, too far away, then at the keeper.
 const g=new Game({rng:seedRng(3)}),d=hero(),p=g.join(d);g.send(p,{op:'travel',zone:52});const s=p.scene;assert.equal(s.z.id,52)
 const b=s.point('belln1');p.x=b.x;p.y=b.y;s.interact(p,'belln1');assert.ok(d.seen.includes('belln1'))
 g.send(p,{op:'bells'});assert.match(p.mail.at(-1).text,/归钟人身边/)
 const k=s.point('keeper4');p.x=k.x;p.y=k.y+12;s.interact(p,'keeper4');assert.ok(p.mail.some(m=>m.kind==='open'&&m.which==='bells'))
 g.send(p,{op:'bells'});assert.equal(p.mail.find(m=>m.kind==='bells').result.total,1);g.send(p,{op:'bells'});assert.match(p.mail.at(-1).text,/没有要归还/)
 const f=s.point('campfire2');p.x=f.x;p.y=f.y+10;s.interact(p,'campfire2');assert.equal(p.mail.at(-1).which,'night')
}
assert.ok(zones[53].points.some(b=>b.value==='night'))
console.log('returns ok')
