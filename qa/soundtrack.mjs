import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {startHost} from '../server.mjs'
import {launch,execGame,enterOnline} from './browser.mjs'
import {playable} from '../src/core.js'
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
try{
 for(const name of ['p0','p1','p2','s1','s2','m1','m2',...playable.flatMap(i=>['pick'+i,'ult'+i])]){
  const r=await fetch(host.url+'/public/audio/'+name+'.mp3',{method:'HEAD'})
  assert.equal(r.headers.get('content-type'),'audio/mpeg')
 }
 for(const url of [host.url+'/?qa',pathToFileURL(resolve('build/龙哥英雄传-直接游玩.html')).href+'?qa']){
  const c=await execGame(browser,url),{page,errors,requests,press,wait}=c
  await page.waitForFunction(()=>globalThis.qaGame?.ui.areas.some(a=>a.id==='sound'))
  assert.ok(!requests.some(s=>s.includes('/public/audio/')))
  const toggle=async()=>page.evaluate(()=>qaGame.sound())
  assert.ok(await page.evaluate(()=>qaGame.settings.sound&&!qaGame.bells.active))
  await page.mouse.click(5,5)
  await page.waitForFunction(()=>qaGame.bells.ctx?.state==='running'&&qaGame.bells.tracks.track==='p0'&&qaGame.bells.tracks.song)
  if(url.startsWith('file:')){
   await press('Enter');await press('Enter')
   await page.waitForFunction(()=>qaGame.bells.tracks.line==='pick1')
   await press('ArrowRight')
   await page.waitForFunction(()=>qaGame.bells.tracks.line==='pick9'&&qaGame.bells.tracks.speech)
  }
  const result=await page.evaluate(async ids=>{
   const b=qaGame.bells,tr=b.tracks,decoded=[]
   for(const k of ['p0','p1','p2','s1','s2','m1','m2',...ids.flatMap(i=>['pick'+i,'ult'+i])]){
    const a=await tr.buffer(k)
    if(!a||!(a.duration>.45&&a.duration<62))throw Error('decode '+k)
    decoded.push(k)
   }
   return decoded.length
  },playable)
  assert.equal(result,29)
  if(url.startsWith('file:')){
   await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight')
   await page.waitForFunction(()=>qaGame.bells.tracks.line==='pick2'&&qaGame.bells.tracks.speech)
   await press('Enter');await page.fill('#hero-name','试音');await press('Enter')
   await page.waitForFunction(()=>qaGame.ui.screen==='roster')
   await press('Enter')
   await page.waitForFunction(()=>qaGame.demo?.phase==='cast'&&!qaGame.loading)
   await press('Escape')
  }else await enterOnline(c,'演武音律','试音',1)
  await page.waitForFunction(()=>qaGame.ui.screen==='play'&&qaGame.bells.tracks.track==='p1'&&qaGame.bells.tracks.song)
  await page.evaluate(()=>qaGame.bells.cue('cast',1,{hero:13,key:'H13R'},false))
  assert.equal(await page.evaluate(()=>qaGame.bells.tracks.line),'')
  const hero=url.startsWith('file:')?2:1
  await page.evaluate(id=>qaGame.bells.cue('cast',1,{hero:id,key:'H0'+id+'R'},true),hero)
  await page.waitForFunction(id=>qaGame.bells.tracks.line==='ult'+id&&qaGame.bells.tracks.speech,hero)
  await wait(180)
  assert.equal(await page.evaluate(()=>qaGame.bells.tracks.line),'ult'+hero)
  await toggle();await wait(70)
  assert.ok(await page.evaluate(()=>!qaGame.bells.tracks.song&&!qaGame.bells.tracks.speech))
  await page.reload()
  await page.waitForFunction(()=>globalThis.qaGame?.ready)
  await page.mouse.click(5,5)
  assert.ok(await page.evaluate(()=>!qaGame.settings.sound&&!qaGame.bells.active))
  await toggle()
  await page.waitForFunction(()=>qaGame.bells.tracks?.song)
  assert.deepEqual(errors,[])
  console.log(url.split(':')[0],result,'decoded, mute, selection and own-only ultimate PASS')
  await page.close()
 }
}finally{await browser.close();await host.close()}
