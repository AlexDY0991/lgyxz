/** Render the actual game canvases, stepping the exercise clock deterministically.
 * Use --frames /tmp/chime to capture a silent review reel at 24 fps. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
const args=process.argv.slice(2),hero=Number(args[0])||1
const folder=args.includes('--frames')?args[args.indexOf('--frames')+1]:null
if(folder)fs.mkdirSync(folder,{recursive:true})
const browser=await launch()
try{
 const setup="window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.firstChime','"+hero+"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'low',muted:true}))"
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',864,432,setup)
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(()=>qaGame.firstChime())
 await page.waitForFunction(()=>qaGame.demo?.phase==='cast'&&!qaGame.loading,null,{timeout:90000})
 await page.evaluate(()=>{
  const a=qaGame,d=a.demo
  a.drawing=false
  const gpu=a.engine.gpu,render=gpu.render.bind(gpu)
  let camera
  gpu.render=(s,c)=>{camera=c;return render(s,c)}
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  canvas.width=864;canvas.height=432
  window.renderSample=(dt,code,reduced)=>{
   if(code)d.command(code)
   a.settings.motion=!reduced
   const frame=d.advance(dt)
   a.receive(frame);a.clock+=dt
   a.paint(performance.now(),dt,true);a.ui.draw(a.clock)
   for(const id of ['stage','weather','ui'])g.drawImage(document.getElementById(id),0,0,864,432)
   if(!camera||!!(frame.chime&&!reduced)!==(camera===a.engine.shot?.cam))throw Error('Unexpected camera during '+d.phase)
   if(frame.chime?.solo&&!reduced){
    const neck=a.engine.shot.cast[0].bones.neck
    const pos=neck.getWorldPosition(neck.position.clone()).project(camera)
    if(Math.abs(pos.y)>.46||pos.x<0||pos.x>.8)throw Error('Hero outside portrait '+pos.toArray())
   }
   camera=null
   return {phase:d.phase,t:frame.chime?.t,hero:d.hero,pair:frame.chime&&!frame.chime.solo,err:a.engine.gpu.getContext().getError(),jpg:canvas.toDataURL('image/jpeg',.94).split(',')[1]}
  }
 })
 const sample=async(dt,code,name,reduced=false)=>{
  const {jpg,...m}=await page.evaluate(([dt,code,reduced])=>window.renderSample(dt,code,reduced),[dt,code,reduced])
  assert.equal(m.err,0);assert.equal(m.hero,hero)
  if(name)fs.writeFileSync(folder?folder+'/'+name+'.jpg':'qa/cap-chime-'+hero+'-'+name+'.jpg',Buffer.from(jpg,'base64'))
  if(!folder||Number(name)%24===0)console.log(name,m.phase,m.t)
  return m
 }
 if(folder){
  const phases=new Set()
  for(let n=0;n<294;n++){
   const m=await sample(1/24,({12:'KeyQ',85:'Space',198:'KeyF'})[n],String(n).padStart(4,'0'))
   phases.add(m.pair?'pair':m.phase)
  }
  for(const p of ['charge','hit','dodge','safe','pair','done'])assert(phases.has(p),p)
 }else{
  await sample(.1,null,'base')
  assert.equal((await sample(.62,'KeyQ','solo')).phase,'charge')
  await sample(.56,null,'skill')
  assert.equal((await sample(1.2,null,'wide')).phase,'dodge')
  assert.equal((await sample(5.35,'Space','fallen')).phase,'rescue')
  await sample(.35,'KeyF','start')
  const m=await sample(1.15,null,'pair')
  assert(m.pair)
  await sample(.75,null,'up')
  await sample(.03,null,'reduced',true)
  const last=await sample(2,null,'end')
  assert.equal(last.phase,'done');assert.equal(last.t,undefined)
  await page.evaluate(()=>qaGame.finishChime())
  assert(await page.evaluate(()=>!qaGame.engine.shot&&!qaGame.demo))
 }
 assert.deepEqual(errors,[])
 console.log('PASS cinematic rendering',hero)
}finally{await browser.close()}
