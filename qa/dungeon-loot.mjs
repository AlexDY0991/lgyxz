import assert from 'node:assert/strict'
import {dungeons} from '../src/core.js'
import {dropInfo} from '../src/ui/dungeon-loot.js'
import {SET_SLOT,SLOTS,PITY} from '../src/gear.js'
const v={app:{},profile:{dry:{}}}
for(const [i,d] of dungeons.entries()){
 const {rows,set}=dropInfo(v,i),text=rows.flat().join(' ')
 for(const k of SET_SLOT[i])assert(set.includes(SLOTS[k]))
 assert.equal(text.includes('长弓'),SET_SLOT[i].includes(0))
 if(i===2)assert(text.includes('潮钟树甲')&&!text.includes('潮钟风靴'))
 for(const name of [...SLOTS,'强化石','洗炼石'])assert(text.includes(name))
 assert.equal(text.includes('演练无掉落'),d.id[0]==='M')
 assert(!text.includes('宝石'))
 assert.equal(text.includes('潮钟'),i<7)
 assert.equal(text.includes('陨火'),i>=4&&i<=6)
 assert.equal(text.includes('踏雪'),[7,8].includes(i))
 assert.equal(text.includes('流沙'),i>=9)
 v.profile.dry[d.id]=PITY
 assert(dropInfo(v,i).set.includes('本次保底'))
 delete v.profile.dry[d.id]
}
assert.match(dropInfo(v,2,5).main,/传说 52%/)
assert.match(dropInfo(v,2,5).set,/13%/)
v.app.scout=true
assert.match(dropInfo(v,2).rows.flat().join(' '),/20 级起.*尾王 ×3.*月长石/)
v.app.online=true
assert(!dropInfo(v,2).rows.flat().join(' ').includes('月长石'))
console.log('PASS dungeon loot, set pools, echo, pity, gem gate')
