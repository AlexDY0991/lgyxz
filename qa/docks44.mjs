/** Desktop C and B are independent. No renderer or actual inventory mutation. */
import assert from 'node:assert/strict'
import {UI} from '../src/ui/ui.js'
import {createProfile} from '../src/loot.js'

const v=Object.assign(Object.create(UI.prototype),{app:{pad:false},screen:'play',profile:createProfile(1),frame:{},time:13,panel:''})
const state=()=>!v.panel?'':v.armory.paired?'CB':v.armory.tab?'B':'C'
const press=(key,expected)=>{
 assert(v.key(key==='Esc'?'Escape':'Key'+key))
 assert.equal(state(),expected,key+' should leave '+expected)
}
for(const first of ['C','B']){
 const second=first==='B'?'C':'B'
 press(first,first);press(second,'CB');press(first,second);press(second,'')
}
press('C','C');press('B','CB')
v.armory.hand={id:25};press('C','CB')
v.armory.hand=null;v.armory.uid=25
press('C','CB');assert.equal(v.armory.uid,null)
v.armory.bulk=true;press('C','CB');assert(!v.armory.bulk)
v.bounds={x:810,y:15,w:552,h:760,second:{x:14,y:27,w:452,h:736}}
v.click(32,50);v.click(888,60);assert.equal(state(),'CB')
v.click(690,300);assert.equal(state(),'')
press('B','B');press('C','CB');press('Esc','')
v.app.pad=true
press('B','B');press('C','C');press('Esc','')
console.log('PASS independent C/B, drag guard, detail and bulk return, empty bounds, Esc, mobile')
