/** Render just the action effects to 48 kHz mono PCM. No score, voice
 * tracks or network fetches. The inputs are strike-reel's recorded events. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {launch} from './browser.mjs'
const [dir]=process.argv.slice(2)
const ranged=!!process.env.RANGED
const cases=process.env.WEIGHT?{H12P:'soldier',H01Q:'hound'}:ranged?{H09P:'soldier',H08Q:'mirror',H04Q:'hound',H02Q:'soldier',H07Q:'crab',H10Q:'hound',H13Q:'mirror'}:{H12P:'soldier',H09Q:'hound',H08Q:'mirror',H01Q:'crab'}
const code=(await build({stdin:{resolveDir:'.',contents:"export {rangedCue} from './src/ranged-audio.js';export {Bells} from './src/sound.js';export {contactSound} from './src/strike-response.js'"},globalName:'sound',format:'iife',bundle:true,write:false})).outputFiles[0].text
const browser=await launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:process.env.OLD_AUDIO?fs.readFileSync(process.env.OLD_AUDIO,'utf8'):code})
 for(const [key,model] of Object.entries(cases)){
  const data=dir+'/'+key+'/events.json'
  if(!fs.existsSync(data))continue
  const frames=JSON.parse(fs.readFileSync(data))
  for(const old of key==='H12P'?[true,false]:[false]){
   const result=await page.evaluate(async({frames,model,old})=>{
    let seed=7141
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const b=new sound.Bells(),ctx=new OfflineAudioContext(1,frames.length*2400,48000)
    // Use the production filters, master, compressor and envelopes.
    window.AudioContext=class{constructor(){return ctx}}
    b.enable(true);b.ranged=sound.rangedCue
    // Only the synthetic effects are part of this QA render.
    b.tracks={cast(){}}
    const actions=[]
    const p=frames.flat().find(e=>e.type==='slash'||e.type==='cast'||e.type==='bolt')
    for(const [i,events] of frames.entries()){
     const batch=events.filter(e=>['slash','cast','hit','bolt','rush','burst','wave','nova'].includes(e.type)&&!e.silent)
     if(!batch.length)continue
     actions.push(ctx.suspend(i/20).then(()=>{
      for(const e of batch){
       const a=Math.max(.02,1-Math.hypot(e.x-p.x,e.y-p.y)/240)
       b.cue(e.type,a,e,e.source===p.source)
       if(!old&&e.type==='hit')sound.contactSound(b,e,model,a)
      }
      return ctx.resume()
     }))
    }
    const rendered=ctx.startRendering()
    await Promise.all(actions)
    const buf=await rendered
    const channel=buf.getChannelData(0),pcm=new Int16Array(channel.length)
    let peak=0
    for(let i=0;i<channel.length;i++){
     peak=Math.max(peak,Math.abs(channel[i]))
     pcm[i]=Math.round(channel[i]*32767)
    }
    let raw=''
    const bytes=new Uint8Array(pcm.buffer)
    for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
    return {data:btoa(raw),peak}
   },{frames,model,old})
   assert(result.peak>.001&&result.peak<1)
   const pcm=Buffer.from(result.data,'base64')
   assert.equal(pcm.length,frames.length*4800)
   fs.writeFileSync(dir+'/'+key+(old?'-old':'')+'.pcm',pcm)
   console.log(key,old?'before':'after',frames.length,result.peak)
  }
 }
}finally{await browser.close()}
