/** Inspect the contact brush alone on a dark plate. Colours and bearings
 * come from the actual first Q hits. This is not a screenshot of the HUD. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {build} from 'esbuild'
import {launch} from './browser.mjs'
import {Playbill} from '../src/playbill.js'
import {heroes,playable,debut} from '../src/core.js'
import {hues} from '../src/sorcery.js'

const hits=playable.map(id=>{
 const key='H'+String(id).padStart(2,'0')+'Q',b=new Playbill(key)
 for(let i=0;i<18;i++){
  const f=b.advance(i?.05:.4)
  const e=f.events.find(o=>o.type==='hit'&&o.source===f.me.id&&o.key===key)
  if(e)return {name:heroes[id-1].name,main:debut.includes(id),e:{...e,salt:37},palette:hues(id)}
 }
 assert.fail(key+' missing contact')
})
const code=(await build({entryPoints:['src/combat-strokes.js'],globalName:'pen',bundle:true,write:false,format:'iife'})).outputFiles[0].text
const browser=await launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:code})
 const result=await page.evaluate(hits=>{
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=900;c.height=170+hits.filter(h=>h.main).length*183
  g.fillStyle='#101720';g.fillRect(0,0,c.width,c.height)
  const label=(s,x,y,z,color='#ffebcc')=>{
   g.fillStyle=color;g.font='600 '+z+'px "Noto Serif CJK SC",serif';g.fillText(s,x,y)
  }
  label('八人命中笔触',36,58,37)
  label('龙哥传说   30',685,54,23,'#d3b079')
  const steps=[.16,.38,.62]
  for(const [i,s] of ['起势','展开','收尾'].entries())label(s,246+240*i,118,25,'#a5bdcf')
  let y=227
  const test=document.createElement('canvas')
  test.width=test.height=128
  const ctx=test.getContext('2d',{willReadFrequently:true}),seen=new Set()
  for(const {name,e,palette,main} of hits){
   const v={actors:new Map(),frame:{threats:[]}}
   const draw=(g,x,y,k,scale,colors)=>{
    g.save();g.translate(x,y);g.scale(scale,scale);g.globalAlpha=1-k
    pen.contactStroke(g,e,k,colors,v);g.restore()
   }
   // Identical direction, salt and colours. Check the silhouettes too.
   ctx.clearRect(0,0,128,128)
   const old=e.a;e.a=1.57
   draw(ctx,64,64,.32,1,['#ff0000','#feff00','#ffffff'])
   seen.add(ctx.getImageData(0,0,128,128).data.join(','))
   e.a=old
   if(!main)continue
   g.fillStyle='#2f3943';g.fillRect(32,y-87,836,1)
   label(name,37,y+10,28)
   for(const [i,k] of steps.entries())draw(g,270+238*i,y,k,1.93,palette)
   y+=183
  }
  return {n:seen.size,jpg:c.toDataURL('image/jpeg',.96).split(',')[1]}
 },hits)
 assert.equal(result.n,hits.length)
 if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(result.jpg,'base64'))
 console.log('PASS',result.n,'Q contacts with identical test palette, timing and bearing')
}finally{await browser.close()}
