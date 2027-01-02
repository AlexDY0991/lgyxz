// Check the two notification types that arrive together on returning to town.
// An unrelated notice or a later refresh must not be dropped.
import assert from 'node:assert/strict'
import {Base} from '../src/ui/base.js'
import {identity} from '../src/ui/horizon.js'
const ui=Object.assign(Object.create(Base.prototype),{time:1,notes:[]})
const daily=()=>ui.notice('今日委托已更新 · 打开菜单 → 委托','g13','learn')
const wanted=()=>ui.notice('新的通缉贴出来了 · 打开菜单 → 委托 → 今日活动','g15','learn')
daily();wanted()
assert.equal(ui.notes.length,1)
assert.match(ui.notes[0].text,/委托和通缉/)
ui.notice('新的悬赏 · 雪线','g13','learn')
assert.equal(ui.notes.length,2)
ui.notes=[];daily();ui.notice('武器','sword','loot');wanted()
assert.equal(ui.notes.length,3)
ui.notes=[];daily();ui.time+=2;wanted()
assert.equal(ui.notes.length,2)

// Long and short names must leave the role and status their own space.
for(const width of [33,119,240]){
 const calls=[]
 const g={measureText:()=>({width}),save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){}}
 identity({g,text:(...args)=>calls.push(args),canvasFont:()=>''},{name:'WWWWWWWW'},'Swift Blade · Damage','Counter Ready',155,600,368)
 const [name,role,status]=calls
 assert.equal(name[9],Math.min(368*.39,width+3))
 assert(name[1]+name[9]<role[1])
 assert(role[1]+role[9]<=523)
 assert(status[2]<name[2]-20)
}
console.log('PASS quest notification pairing, intervening drops, timing, measured name and status layout')
