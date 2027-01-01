import assert from 'node:assert/strict'
import {pack,fits,entries} from '../src/ui/bag-grid.js'
import {MATS} from '../src/gear.js'
for(let n=0;n<=36;n++){
 const p={bag:Array.from({length:n},(_,i)=>({uid:i+1,slot:i%7,page:0})),equip:n?[1]:[],bless:30,soul:1}
 p.bag.push({uid:90,slot:1,page:2})
 const a=entries(p,MATS),b=pack(a)
 assert.equal(b.length,Math.max(0,n-1)+2)
 assert.equal(new Set(b.map(t=>t.key)).size,b.length)
 assert.deepEqual(pack(a,b),b)
 for(const t of b)assert(fits(b,t,t.x,t.y,t.page))
 assert(!fits(b,b[0],b[1].x,b[1].y,0))
 assert(!fits(b,b[0],-1,0,0))
 assert(!fits(b,b[0],10,0,0))
 p.bless=0
 const after=pack(entries(p,MATS),b)
 assert.equal(after.length,b.length-1)
 assert(!after.some(t=>t.key==='bless'||t.key===90||t.key===1))
}
const full=pack(Array.from({length:36},(_,key)=>({key,w:2,h:3})))
assert.equal(full.at(-1).page,3)
console.log('PASS backpack 0–36, stacking, equipment, pending, collision, page overflow')
