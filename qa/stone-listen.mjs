/** Enlarged QA sound check, without a battle track. Each strike is
 * scheduled by StoneDrops.step, not a replacement sample for the reel. */
import {launch} from './browser.mjs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out=process.argv[2],fps=20
const bundle=(await build({stdin:{resolveDir:'.',contents:"export {Bells} from './src/sound.js';export {StoneDrops} from './src/stone-drop.js'"},globalName:'review',bundle:true,write:false})).outputFiles[0].text
const browser=await launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:bundle})
 for(const kind of ['bless','soul']){
  const dest=out+'/listen-'+kind
  fs.mkdirSync(dest,{recursive:true})
  const sound=await page.evaluate(async({kind,fps})=>{
   const s=new review.StoneDrops(),b=new review.Bells()
   const ctx=new OfflineAudioContext(1,48*2400,48000)
   window.AudioContext=class{constructor(){return ctx}}
   b.enable(true)
   const scene={me:{id:1,x:0,y:0},t:0,drops:[]}
   const drop={id:2,x:0,y:0,start:.1,item:{material:kind}}
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=1278;c.height=588
   const soul=kind==='soul',color=soul?'#dbc8ff':'#ffdf9e'
   const bg=g.createRadialGradient(754,259,10,754,259,763)
   bg.addColorStop(0,soul?'#2b2144':'#3e2818');bg.addColorStop(1,'#08090f')
   window.draw=i=>{
    g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)
    g.strokeStyle=color+'40';g.lineWidth=1.5
    g.save();g.translate(830,274)
    for(const r of [192,202,246]){
     g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()
    }
    for(let j=0;j<60;j++){
     g.rotate(Math.PI/30)
     g.beginPath();g.moveTo(0,204);g.lineTo(0,j%5?210:222);g.stroke()
    }
    g.restore()
    g.fillStyle=color;g.font='600 28px "Noto Sans CJK SC"'
    g.fillText('掉落试听    /    '+(soul?'02':'01'),100,180)
    g.font='bold 86px "Noto Serif CJK SC"';g.fillStyle='#fff4df'
    g.fillText(soul?'灵魂之石':'祝福之石',96,305)
    g.fillStyle=color;g.fillRect(100,358,48,3)
    g.font='500 34px "Noto Sans CJK SC"'
    g.fillText(soul?'紫晶簇   ·   双声':'金色日轮   ·   单声',100,435)
    const stone=s.live.get(2)
    stone.age=Math.max(0,i/fps-.1)
    g.save();g.translate(830,390);g.scale(3.1,3.1)
    s.draw(g,stone,0,0,0,42,true,false,false,false,true)
    g.restore()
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
   const img=await page.evaluate(i=>draw(i),i)
   fs.writeFileSync(dest+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(img,'base64'))
  }
 }
}finally{await browser.close()}
