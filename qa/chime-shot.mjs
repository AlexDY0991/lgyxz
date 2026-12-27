/** In-world camera and Web Audio regression. --frames DIR records 15 fps. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
const args=process.argv.slice(2),hero=Number(args[0])||1
const folder=args.includes('--frames')?args[args.indexOf('--frames')+1]:null
if(folder)fs.mkdirSync(folder,{recursive:true})
const browser=await launch()
try{
 const setup="window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.firstChime','"+hero+"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',music:false,sound:true}))"
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',864,432,setup)
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.mouse.click(5,5)
 await page.waitForFunction(()=>qaGame.bells.ctx?.state==='running')
 await page.evaluate(()=>qaGame.firstChime())
 await page.waitForFunction(()=>qaGame.demo?.phase==='cast'&&!qaGame.loading,null,{timeout:90000})
 await page.evaluate(async()=>{
  const a=qaGame,d=a.demo,e=a.engine
  a.drawing=false
  const tr=a.bells.tracks,buf=await tr.buffer(d.voice[0])
  if(!buf)throw Error('Voice failed to decode')
  const start=AudioBufferSourceNode.prototype.start
  window.calls=[]
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer===buf)window.calls.push([d.voice[0],...args])
   return start.apply(this,args)
  }
  const gpu=e.gpu,render=gpu.render.bind(gpu),scene=e.scene,cam=e.cam
  let drawn
  gpu.render=(s,c)=>{drawn=s===scene&&c===cam;return render(s,c)}
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  canvas.width=864;canvas.height=432
  window.renderSample=(dt,code,reduced)=>{
   a.settings.motion=!reduced
   if(code)a.demoKey(code)
   const f=d.advance(dt)
   a.receive(f);a.clock+=dt
   a.paint(performance.now(),dt,true);a.ui.draw(a.clock)
   if(!drawn||!a.ui.areas.some(r=>r.id==='chimeSkip'||r.id==='chimeAgain'))throw Error('Battle view replaced')
   drawn=false
   for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,864,432)
   const p=e.screen(f.me.x,f.me.y)
   const uv=[p[0]/e.W,p[1]/e.H]
   if(uv[0]<.1||uv[0]>.9||uv[1]<.18||uv[1]>.8)throw Error('Player out of frame '+uv)
   return {phase:d.phase,pose:f.me.pose,scale:e.scale,hero:d.hero,call:f.events.find(o=>o.opening)?.opening,
    err:gpu.getContext().getError(),jpg:canvas.toDataURL('image/jpeg',.94).split(',')[1]}
  }
 })
 const sample=async(dt,code,name,reduced=false)=>{
  const {jpg,...m}=await page.evaluate(([dt,code,reduced])=>window.renderSample(dt,code,reduced),[dt,code,reduced])
  assert.equal(m.err,0);assert.equal(m.hero,hero)
  fs.writeFileSync(folder?folder+'/'+name+'.jpg':'qa/cap-chime-'+hero+'-'+name+'.jpg',Buffer.from(jpg,'base64'))
  if(m.call||!folder||Number(name)%15===0)console.log(name,m.phase,m.pose,m.scale.toFixed(2),m.call)
  return m
 }
 if(folder){
  const phases=new Set()
  for(let n=0;n<(args.includes('--attack')?43:174);n++){
   const m=await sample(1/15,({8:'KeyQ',45:'Space',116:'KeyF'})[n],String(n).padStart(4,'0'))
   phases.add(m.phase)
   if(m.call)fs.writeFileSync(folder+'/voice.json',JSON.stringify([n/15,...m.call]))
  }
  for(const p of ['charge','hit','dodge',...args.includes('--attack')?[]:['safe','rescue','done']])assert(phases.has(p),p)
 }else{
  const base=await sample(.1,null,'base')
  assert.equal((await sample(.2,'KeyQ','wind')).pose,'wind')
  const cast=await sample(.18,null,'cast')
  assert(cast.scale>2*base.scale&&cast.call)
  const hit=await sample(.15,null,'skill')
  assert(hit.pose&&hit.scale>2*base.scale)
  const wide=await sample(1.35,null,'wide')
  assert.equal(wide.phase,'dodge');assert.equal(wide.scale,base.scale)
  assert.equal((await sample(5.35,'Space','fallen')).phase,'rescue')
  await sample(.35,'KeyF','start')
  const m=await sample(1.15,null,'pair')
  assert(m.scale>1.6*base.scale)
  assert.equal((await sample(.03,null,'reduced',true)).scale,base.scale)
  const last=await sample(2,null,'end')
  assert.equal(last.phase,'done');assert.equal(last.scale,base.scale)
 }
 const {calls,voice}=await page.evaluate(()=>({calls:window.calls,voice:qaGame.demo.voice}))
 assert.equal(calls.length,1)
 assert.equal(calls[0][0],voice[0]);assert.equal(calls[0][2],voice[1])
 assert(Math.abs(calls[0][3]-(voice[2]-voice[1]))<.02)
 await page.evaluate(()=>qaGame.finishChime())
 assert(await page.evaluate(()=>!qaGame.demo))
 assert.deepEqual(errors,[])
 console.log('PASS continuous battle camera and single recorded voice',hero,calls)
}finally{await browser.close()}
