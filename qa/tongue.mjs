/** The English word list: complete, with the same moving parts, and a notice
 * and a policy for those who read English. Pages: qa/english.mjs. */
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {collect,table,same} from '../tools/tongue.mjs'
import {firstTongue} from '../src/tongue.js'

const found=collect(),have=table(),holes=s=>(s.match(/\{\d?\}/g)||[]).length
assert.deepEqual([...found.keys()].filter(k=>!have.has(k)&&!same.has(k)),[],'phrases without English: node tools/tongue.mjs')
for(const [zh,en] of have){
 assert.ok(!/\p{Script=Han}/u.test(en),'still Chinese: '+en)
 assert.equal(holes(en),holes(zh),zh+' => '+en)
}
assert.equal(have.get('卓行'),'Zhuo Hang')
for(const [zh,en] of have)if(zh.includes('卓行'))assert(!/zhuo ?xing/i.test(en),en)
for(const [zh,en] of have)if(zh.includes('：“')&&have.has(zh.split('：')[0])&&en.includes(': “')){
 const name=zh.split('：')[0]
 if(['卓行','龙哥','崔敏','皓文','好帅','大柒','茉莉','璇儿','乔乔','萌萌','小曹'].includes(name))assert(en.startsWith(have.get(name)+':'),en)
}
const {items}=JSON.parse(fs.readFileSync('public/news.json','utf8'))
for(const n of items)for(const k of ['title','text','when'])assert.ok(n.en?.[k]&&!/\p{Script=Han}/u.test(n.en[k]),'notice '+n.id+' has no English '+k)
const parts=f=>(fs.readFileSync('public/'+f,'utf8').match(/<(h1|h2|li|p)\b/g)||[]).length
assert.equal(parts('privacy-en.html'),parts('privacy.html'),'the two policies say the same things')
// Who starts in which language: a choice comes first, then whoever already
// plays here keeps Chinese, then the clock and the language of the device.
const device=(lang,...a)=>{Object.defineProperty(globalThis,'navigator',{value:{language:lang},configurable:true});return firstTongue(...a)}
process.env.TZ='America/New_York';assert.equal(device('en-US'),'en');process.env.TZ='Asia/Shanghai';assert.equal(device('en-US'),'zh');process.env.TZ='America/New_York'
assert.deepEqual([['zh-CN'],['zh-TW'],['en-US'],['ja-JP'],[undefined],['en-US',null,2],['en-US','zh'],['zh-CN','en',2]].map(a=>device(...a)),['zh','zh','en','en','zh','zh','zh','en'])
console.log('PASS English words: '+have.size+' phrases, '+items.length+' notices, privacy policy')
