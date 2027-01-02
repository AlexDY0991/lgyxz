// Run after building the proposed release. With no URL, serve a new local
// in-memory world. With an origin, use only public, read-only requests.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {startHost} from '../server.mjs'
const target=process.argv[2]
const host=target?null:await startHost({file:':memory:',host:'127.0.0.1',port:0})
try{
 const origin=new URL(target||host.url).origin
 const read=async(path,method='GET')=>{
  const r=await fetch(origin+path,{method,headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(15000)})
  assert.equal(r.status,200,path)
  return r
 }
 const version=html=>html.match(/game\.js\?v=([0-9a-f]{16})/)?.[1]
 const expected=version(readFileSync('build/index.html','utf8'))
 const health=await (await read('/health')).json()
 assert.equal(health.game,'thirteenth-chime')
 const live=await (await read('/')).text()
 console.log(origin,health.game,'running',version(live),'expected',expected)
 assert.ok(expected)
 assert.equal(version(live),expected)
 const js=await read('/game.js?v='+expected)
 assert(Buffer.from(await js.arrayBuffer()).equals(readFileSync('build/game.js')))
 for(const asset of ['fonts/brush.woff2','fonts/story.woff2','fonts/cinzel.woff2','moonHarbor.webp']){
  const r=await read('/public/'+asset)
  assert(Buffer.from(await r.arrayBuffer()).equals(readFileSync('public/'+asset)),asset)
 }
 const clips=readdirSync('public/audio').filter(f=>/^ch1_[a-z]\d{2}\.mp3$/.test(f))
 assert(clips.length>0)
 for(const clip of host?clips:[clips[0],clips.at(-1),'en_ult1.mp3']){
  const r=await read('/public/audio/'+clip,'HEAD')
  assert.equal(r.headers.get('content-type'),'audio/mpeg',clip)
 }
 console.log('PASS release, script, fonts, art and dialogue routes')
}finally{await host?.close()}
