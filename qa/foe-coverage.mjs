/** Count unique pack entries, not placements, display names or recolours.
 * Run node qa/foe-coverage.mjs to refresh the handoff after a batch.
 * The manifest records reviewed changes, not a claim that an existing mesh
 * has been redesigned just because it meets the render budget. */
import assert from 'node:assert/strict'
import '../src/lands.js'
import {zones,levels,closed} from '../src/world.js'
import {beasts} from '../src/encounters.js'
import {LEVEL_CAP} from '../src/core.js'
import {makeActor} from '../src/models.js'
import {pathToFileURL} from 'node:url'

export const updated=new Set([
 'moss','hound','soldier',
 'wisp','crab','elk','moth','ray',
 'mirror','scribe','curator',
 'acolyte','wyrm','warden',
 'watch','keeper','judge','whale','stag','host','mute','buyer','sands','bare','jar','tally','suit','lamplighter',
 // 每座洞穴自己的怪，和只在夜里、只来一次的。
 'beetle','ashmoth','ropesnake','jelly','hermit','blindfish','lampfish','carver','otter','drownling','icepin','icecutter','candle','copyhand','scholar','prior',
 'puppet','waterjar','sandcat','nightwatch','backward','scorpion','hourman','mender','ember','snowman','camel','golden','underice'
])
const model=k=>beasts[k][1].split('.')[0]
const covered=k=>updated.has(model(k))
const list=Object.values(zones).filter(z=>z.packs.length)
function roster(maps){
 const ids=new Set()
 for(const z of maps)for(const pack of z.packs)for(const k of pack.enemies){
  assert.ok(beasts[k],z.name+' unknown enemy '+k)
  if(!['dummy','boss'].includes(beasts[k][4]))ids.add(k)
 }
 return [...ids]
}
const ratio=(ids,test)=>ids.filter(test).length+'/'+ids.length
function report(){
 for(const z of list)assert.ok(levels[z.region],z.name+' needs a level band')
 const groups=[
  ['当前开放至 '+LEVEL_CAP+' 级',list.filter(z=>!closed.has(z.region))],
  ...[20,30,40].filter(limit=>limit!==LEVEL_CAP).map(limit=>['至 '+limit+' 级',list.filter(z=>levels[z.region]<=limit)])
 ]
 const all=roster(list)
 // Fail if a newly added pack silently bypasses the reviewed shapes.
 const pending=all.filter(k=>!covered(k))
 console.log('| 范围 | 已换造型的刷怪条目 | 已重做的基础造型 |')
 console.log('| --- | --- | --- |')
 for(const [label,maps] of groups){
  const ids=roster(maps),models=[...new Set(ids.map(model))]
  console.log('|',label,'|',ratio(ids,covered),'|',ratio(models,m=>updated.has(m)),'|')
 }
 console.log('\n| 基础造型 | 重做状态 | 三角面 | 直接使用及换色条目 |')
 console.log('| --- | --- | --- | --- |')
 for(const m of new Set(all.map(model))){
  const ids=all.filter(k=>model(k)===m),actor=makeActor(m)
  const faces=actor.mesh.geometry.index.count/3
  if(updated.has(m))assert.ok(faces>0&&faces<=8000,m+' geometry budget')
  console.log('|',m,'|',updated.has(m)?'已换':'待做','|',faces,'|',ids.map(k=>beasts[k][0]).join('、'),'|')
  actor.dispose()
 }
 console.log('\n| 区域 | 已换造型的刷怪条目 | 待处理 |')
 console.log('| --- | --- | --- |')
 for(const region of new Set(list.map(z=>z.region))){
  const maps=list.filter(z=>z.region===region),ids=roster(maps)
  if(ids.length)console.log('|',maps[0].place,'|',ratio(ids,covered),'|',ids.filter(k=>!covered(k)).map(k=>beasts[k][0]).join('、')||'无','|')
 }
 const bosses=Object.keys(beasts).filter(k=>beasts[k][4]==='boss')
 console.log('首领',ratio(bosses,covered),'另计，待处理',bosses.filter(k=>!covered(k)).map(k=>beasts[k][0]).join('、'))
 const other=Object.keys(beasts).filter(k=>!all.includes(k)&&!['dummy','boss'].includes(beasts[k][4]))
 console.log('\n刷怪表外另计 '+other.map(k=>beasts[k][0]).join('、')+'。')
 assert.deepEqual(pending,[],'unreviewed pack enemies: '+pending.join(', '))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)report()
