/** 十三段故事: every chapter after the first, played to its end by the same
 * simple hand (tale-hand.mjs). A hero's own chapter is played as that hero in
 * the clothes of the chapter; the main ones by whoever comes along. Nobody
 * falls, nobody stands in a wall, nobody meets their own double, everybody
 * who speaks has a face, and the last line is a question left open. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Episode,speaker} from '../src/episode.js'
import {tales} from '../src/tales/index.js'
import {TALES,WHOLE,KEEPS} from '../src/tales/list.js'
import {heroes,LEVEL_CAP} from '../src/core.js'
import {play} from './tale-hand.mjs'

assert.deepEqual(WHOLE.map(t=>t.id).sort(),Object.keys(tales).sort(),'the journal and the stories are one list')
assert(WHOLE.every((t,i)=>!i||t.lv>=WHOLE[i-1].lv),'in the order they open')
assert.deepEqual(TALES,WHOLE.filter(t=>t.lv<=LEVEL_CAP),'nothing above the cap is offered')
assert.deepEqual(WHOLE.filter(t=>t.part).map(t=>t.part),WHOLE.filter(t=>t.part).map((_,i)=>i+1),'the chapters are numbered without a gap')
assert(WHOLE.filter(t=>t.part).length>=5)
const own=TALES.filter(t=>t.hero);assert.equal(new Set(own.map(t=>t.hero)).size,own.length)
assert.deepEqual(TALES.map(t=>t.keep).filter(Boolean).sort(),Object.keys(KEEPS).sort(),'every keepsake can be earned')

// Those who have no portrait on purpose: what is only seen, a voice, what has no face, two beasts.
const FACELESS=['note','none','curator','dragon','whale','child']
const only=process.argv[2]
for(const t of WHOLE){
 if(t.id==='opening'||only&&t.id!==only)continue
 for(const h of t.hero?[t.hero]:[1,7,13]){
  const who=t.name+'（'+heroes[h-1].name+'）',e=new Episode(t.id,h,{name:'Rowan'}),bad=new Set(),spoke=new Set();let met=0
  const r=play(e,{limit:30*420,see(e){
   if(e.g.t%1<.034)for(const v of e.g.mobs)if(!v.dead&&!v.dummy&&!e.g.grid.open(v.x,v.y))bad.add(v.kind+' '+Math.round(v.x)+','+Math.round(v.y))
   if(!e.g.grid.open(e.actor.x,e.actor.y))bad.add('主角 '+Math.round(e.actor.x)+','+Math.round(e.actor.y))
   if(e.crew.some(q=>q.hero===h))met++
   assert(Number.isFinite(e.actor.x+e.actor.y+e.actor.hp),who+' 数值坏了')
  }})
  assert(e.ending,who+' 走不到结尾：'+r.goals.at(-1)+' '+Math.round(e.time)+' 秒')
  assert.equal(r.fell,0,who+' 有人倒下');assert.deepEqual([...bad],[],who+' 站在墙里')
  assert.equal(met,0,who+' 遇见了自己')
  assert(e.time>=40&&e.time<=240,who+' 时长 '+Math.round(e.time))
  assert(r.told.length>=16&&r.goals.length>=2,who+' 太短：'+r.told.length+' 句 '+r.goals.length+' 个目标')
  for(const l of r.told){const s=speaker(l.who);spoke.add(l.who);assert(l.text&&s.c&&(FACELESS.includes(l.who)||s.name&&(s.bust||s.face||s.figure||s.art)),who+' 说话的人没有样子：'+l.who)}
  assert(spoke.has(h),who+' 一句话也没说')
  assert(e.ending.title||e.ending.line||e.ending.text||e.ending.ask,who+' 没有结尾')
  console.log(who,Math.round(e.time)+' 秒',r.told.length+' 句',spoke.size+' 人')
 }
 for(const a of tales[t.id].art||[])assert(fs.existsSync('public/'+a+'.webp')||fs.existsSync('public/'+a),t.id+' 缺图 '+a)
}
console.log('PASS 故事',WHOLE.length+' 段')
