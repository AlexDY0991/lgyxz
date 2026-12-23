/** Everybody on the roster is complete, and a newcomer who is not says so. */
import {strict as assert} from 'node:assert'
import {heroes,playable,manner} from '../src/core.js'
import {mainStat,armorOf,kindOf} from '../src/gear.js'
import {lacks} from '../tools/roster.mjs'
for(const id of playable)assert.deepEqual(lacks(id).must,[],heroes[id-1].name)
const sheet=playable.map(h=>[mainStat(h),armorOf(h),kindOf(h)].join(' '))
assert.deepEqual(sheet,['str 重甲 战盾','str 布甲 长弓','str 皮甲 利刃','int 布甲 法杖','int 布甲 乐器','int 布甲 法杖','str 布甲 长弓','int 布甲 乐器','str 重甲 战盾','str 皮甲 利刃','int 布甲 法杖'])
for(const id of playable)assert.equal(manner(id),id)
// A stranger copied from 卓行 brings skills nobody has written yet.
const n=heroes.length+1,no='H'+n,friend=JSON.parse(JSON.stringify(heroes[1]).replaceAll('H02',no))
heroes.push(friend)
let gaps=lacks(n).must.join('\n')
for(const s of ['技能效果 '+no+'Q','立绘 ','头像 ','身体和动作','套装','论剑','最想停住','合影'])assert(gaps.includes(s),s+'\n'+gaps)
delete friend.stat;friend.like=2;gaps=lacks(n).must.join('\n')
assert(gaps.includes('主属性')&&!gaps.includes('身体和动作'));assert.equal(manner(n),2)
heroes.pop()
console.log('PASS roster: '+playable.length+' heroes complete, a newcomer is told what is missing')
