// Offline render: exercise the actual Web Audio graph with no device playback.
import {launch} from './browser.mjs'
import {build} from 'esbuild'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 const page=await browser.newPage()
 const result=await page.evaluate(async source=>{
  const {Bells}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})))
  const rate=24000,seconds=56,ctx=new OfflineAudioContext(1,rate*seconds,rate)
  let now=0
  window.AudioContext=function(){return new Proxy(ctx,{get(o,k){
   if(k==='state')return 'running'
   if(k==='currentTime')return now
   if(k==='resume'||k==='suspend')return ()=>Promise.resolve()
   return typeof o[k]==='function'?o[k].bind(o):o[k]
  }})}
  const music=new Bells(),themes=new Set()
  if(music.ctx)throw Error('Audio started without opt-in')
  music.enable(true)
  for(let i=0;i<seconds*30;i++){
   now=i/30
   const room=Math.floor(now/8),hero=[7,9,8,1][room%4]
   music.tick({zone:[8,1,20,3,40,52,53][room],me:{speed:room===3?61:0,kind:hero},boss:room===3},false,{dungeon:room===2||room===3,region:{4:'P3',5:'P4',6:'P5'}[room]})
   themes.add(music.theme)
   if(i%240===144)music.cue('cast',.9,{hero,key:hero===1?'H01W':''})
   if(i===810)music.cue('slash',1,{heavy:true,basic:1})
   if(i===814)music.cue('hit',1,{crit:true})
   if(i===213)music.enable(false)
   if(i===228)music.enable(true)
  }
  const buffer=(await ctx.startRendering()).getChannelData(0)
  const meters=[],bytes=new Uint8Array(buffer.length*2),out=new DataView(bytes.buffer)
  for(let j=0;j<7;j++){
   let peak=0,total=0
   for(let i=j*8*rate;i<(j+1)*8*rate;i++){
    peak=Math.max(peak,Math.abs(buffer[i]));total+=buffer[i]**2
    out.setInt16(i*2,Math.round(buffer[i]*32767),true)
   }
   meters.push([peak,Math.sqrt(total/(8*rate))])
  }
  let raw=''
  for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return {themes:[...themes],meters,pcm:btoa(raw)}
 },(await build({entryPoints:['src/sound.js'],format:'esm',bundle:true,write:false})).outputFiles[0].text)
 console.log(result.themes,result.meters)
 assert.deepEqual(result.themes,['port','wild','depth','boss','isles','snow','dune'])
 assert.ok(result.meters.every(([peak,rms])=>peak<1&&rms>.0005))
 const raw=Buffer.from(result.pcm,'base64'),header=Buffer.alloc(44)
 header.write('RIFF');header.writeUInt32LE(raw.length+36,4);header.write('WAVEfmt ',8)
 header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22)
 header.writeUInt32LE(24000,24);header.writeUInt32LE(48000,28);header.writeUInt16LE(2,32)
 header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(raw.length,40)
 mkdirSync('build',{recursive:true})
 writeFileSync('build/score.wav',Buffer.concat([header,raw]))
}finally{await browser.close()}
