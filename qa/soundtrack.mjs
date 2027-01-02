import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {startHost} from '../server.mjs'
import {launch,execGame,enterOnline} from './browser.mjs'
import {playable,debut,billing} from '../src/core.js'
// Three steps to the right of the first hero.
const third=billing[3]
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
try{
 for(const name of ['p0','p1','p2','s1','s2','m1','m2','ch1_s01',...playable.flatMap(i=>['pick'+i,'ult'+i]),...debut.flatMap(i=>['en_pick'+i,'en_ult'+i])]){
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
   // One key from the title to the heroes: nobody is saved here yet.
   await press('Enter')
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
   await page.waitForFunction(third=>qaGame.bells.tracks.line==='pick'+third&&qaGame.bells.tracks.speech,third)
   await press('Enter');await page.fill('#hero-name','试音');await press('Enter')
   // A first character's first steps are chapter one; leave it by its own way out.
   await page.waitForFunction(()=>qaGame.episode&&!qaGame.loading)
   await page.evaluate(()=>qaGame.finishStory())
  }else await enterOnline(c,'演武音律','试音',1)
  await page.waitForFunction(()=>qaGame.ui.screen==='play'&&qaGame.bells.tracks.track==='p1'&&qaGame.bells.tracks.song)
  await page.evaluate(()=>qaGame.bells.cue('cast',1,{hero:13,key:'H13R'},false))
  assert.equal(await page.evaluate(()=>qaGame.bells.tracks.line),'')
  const hero=url.startsWith('file:')?third:1
  await page.evaluate(id=>qaGame.bells.cue('cast',1,{hero:id,key:'H'+String(id).padStart(2,'0')+'R'},true),hero)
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
 // English: the eight launch heroes speak it, an older friend keeps the first voice.
 {
  const page=await browser.newPage(),asked=[];page.on('request',r=>{if(r.url().includes('/audio/'))asked.push(r.url().match(/audio\/([\w-]+)/)[1])})
  await page.addInitScript(()=>localStorage.setItem('longge.chimes.v3.lang','"en"'))
  await page.goto(host.url+'/?qa&voice');await page.waitForFunction(()=>globalThis.TONGUE&&globalThis.qaGame?.ui.areas.some(a=>a.id==='sound'));await page.mouse.click(5,5)
  await page.waitForFunction(()=>qaGame.bells.tracks?.song)
  const long=await page.evaluate(async ids=>{const t=qaGame.bells.tracks,out=[];for(const i of ids)for(const k of ['pick','ult'])out.push((await t.buffer(k+i)).duration);return out},debut)
  assert.equal(long.length,16);assert.ok(long.every(n=>n>1.2&&n<5.6),long.join())
  await page.evaluate(()=>qaGame.bells.tracks.buffer('pick3'))
  assert.deepEqual(asked.filter(k=>/pick|ult/.test(k)),[...debut.flatMap(i=>['en_pick'+i,'en_ult'+i]),'pick3'])
  // English selection and ultimate lines play whenever that file exists, with or without ?voice.
  // An older hero with no English file still uses the Chinese selection line.
  asked.length=0;await page.goto(host.url+'/?qa');await page.waitForFunction(()=>globalThis.TONGUE&&globalThis.qaGame?.ui.areas.some(a=>a.id==='sound'));await page.mouse.click(5,5)
  await page.waitForFunction(()=>qaGame.bells.tracks?.song);await page.evaluate(()=>qaGame.bells.tracks.buffer('ult1'))
  assert.ok(asked.includes('en_ult1')&&!asked.includes('ult1'),asked.join())
  await page.close();console.log('English voices PASS')
 }
}finally{await browser.close();await host.close()}
