/** Enlarged QA sound check, without a battle track. Each strike is
 * scheduled by StoneDrops.step, not a replacement sample for the reel. */
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out=process.argv[2],fps=20
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,music:false,quality:'high'}))")
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(async()=>{qaGame.drawing=false;await qaGame.stage()})
 for(const kind of ['bless','soul']){
  const dest=out+'/listen-'+kind
  fs.mkdirSync(dest,{recursive:true})
  const sound=await page.evaluate(async({kind,fps})=>{
   const e=qaGame.engine,s=e.stones,b=new qaGame.bells.constructor()
   s.reset()
   e.gpu.setPixelRatio(1);e.gpu.setSize(1278,588,false)
   e.scale=3.1;e.x=-80;e.y=-40
   e.scene.background.setHex(0x10111a)
   e.ground.position.set(0,.002,0);e.sun.position.set(-20,42,-25)
   e.cam.left=-2.82;e.cam.right=1.44;e.cam.top=.98;e.cam.bottom=-.98;e.cam.updateProjectionMatrix()
   const ctx=new OfflineAudioContext(1,48*2400,48000)
   window.AudioContext=class{constructor(){return ctx}}
   b.enable(true)
   const scene={me:{id:1,x:0,y:0},t:0,drops:[]}
   const drop={origin:{x:0,y:0},id:2,x:0,y:0,start:.1,item:{material:kind}}
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=1278;c.height=588
   const soul=kind==='soul',color=soul?'#dbc8ff':'#ffdf9e'
   window.draw=i=>{
    const stone=s.live.get(2)
    stone.age=Math.max(0,i/fps-.1)
    const a=(i-12)*.022,h=.52+.17*Math.sin(i*.105)
    const follow=.42+.98*Math.max(0,Math.sin(Math.PI*Math.min(1,stone.age/.32)))
    e.cam.position.set(Math.sin(a)*10,10*h+follow,Math.cos(a)*10)
    e.cam.lookAt(0,follow,0)
    e.crystals.paint(e,false,false)
    e.gpu.render(e.scene,e.cam)
    g.drawImage(e.gpu.domElement,0,0)
    g.fillStyle=color;g.font='600 28px "Noto Sans CJK SC"'
    g.fillText('掉落试听    /    '+(soul?'02':'01'),100,180)
    g.font='bold 86px "Noto Serif CJK SC"';g.fillStyle='#fff4df'
    g.fillText(soul?'灵魂之石':'祝福之石',96,305)
    g.fillStyle=color;g.fillRect(100,358,48,3)
    g.font='500 34px "Noto Sans CJK SC"'
    g.fillText(soul?'紫晶簇   ·   双声':'金色明钻   ·   单声',100,435)
    return c.toDataURL('image/jpeg',.96).split(',')[1]
   }
   const actions=Array.from({length:48},(_,i)=>ctx.suspend(i/fps).then(()=>{
    s.step({...scene,t:i/fps,drops:i>=2?[drop]:[]},[],b,i*1000/fps,true)
    return ctx.resume()
   }))
   const rendered=ctx.startRendering()
   await Promise.all(actions)
   const samples=(await rendered).getChannelData(0),pcm=new Int16Array(samples.length)
   let peak=0,first=-1
   for(let i=0;i<samples.length;i++){
    peak=Math.max(peak,Math.abs(samples[i]))
    if(first<0&&Math.abs(samples[i])>.001)first=i/48000
    pcm[i]=Math.round(samples[i]*32767)
   }
   let raw=''
   const bytes=new Uint8Array(pcm.buffer)
   for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
   return {data:btoa(raw),peak,first}
  },{kind,fps})
  assert(sound.peak>.01&&sound.peak<.5&&Math.abs(sound.first-.45)<.025)
  console.log(kind,'peak',sound.peak,'first',sound.first)
  fs.writeFileSync(dest+'/sound.pcm',Buffer.from(sound.data,'base64'))
  for(let i=0;i<48;i++){
   if(process.env.QUICK&&![9,16,23,31,45].includes(i))continue
   const img=await page.evaluate(i=>draw(i),i)
   fs.writeFileSync(dest+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(img,'base64'))
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
