/** Silent, fixed-step capture. Run after build with an output directory,
 * then encode the numbered JPEGs with ffmpeg -framerate 20. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {Playbill} from '../src/playbill.js'
import {step} from '../src/core.js'

const out=process.argv[2]
assert(out,'output directory required')
fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',768,360,
  "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{
  const a=qaGame,e=a.engine,v=e.detail
  a.drawing=false;e.shake=false;e.targetWidth=240;v.hideNames=true
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=768;c.height=360
  window.renderTake=async({frame,focus,title,first})=>{
   if(first){
    v.reset(e.zone)
    await e.settle(frame,focus)
    for(let i=0;i<4;i++)e.draw(frame,focus,.04,true)
   }
   for(const q of frame.events)e.event(q)
   e.draw(frame,focus,.05,true)
   g.drawImage(document.getElementById('stage'),0,0,768,360);g.drawImage(v.canvas,0,0,768,360)
   const shade=g.createLinearGradient(0,274,0,360)
   shade.addColorStop(0,'#07081100');shade.addColorStop(1,'#070811dc')
   g.fillStyle=shade;g.fillRect(0,274,768,86)
   g.fillStyle='#ffc77c';g.fillRect(24,310,2,26)
   g.font='500 20px "Noto Sans CJK SC",sans-serif';g.fillStyle='#fff1d6'
   g.fillText(title,38,331)
   return c.toDataURL('image/jpeg',.94).split(',')[1]
  }
 })
 let num=0
 for(const [key,title,length] of [
  ['iron','铁背蟹  ·  冲撞范围与方向',46],['ray','灯鳐  ·  坠星落点',47],['soldier','失声巡守  ·  扇形劈击',34],
  ['H02X','陆弦  ·  空位',34],['H03X','贺一鸣  ·  再来一次',30],['H04X','沈汐  ·  拉你一把',32],
  ['H08X','温雪  ·  冰桥',39],['H13X','龙小月  ·  引路蝶',48]
 ]){
  if(process.argv[3]&&process.argv[3]!==key)continue
  const monster=!key.startsWith('H'),d=new Playbill(monster?'H01Q':key),p=d.actor,b=p.scene
  if(monster){
   b.pending=[];b.mobs=[];b.clear=false
   const m=b.spawn(key,step(p,2.1,key==='soldier'?26:68),'demo')
   m.aggro=p.id;m.attackAt=.3
  }
  let released=false,warned=false
  for(let i=0;i<length;i++){
   const frame=d.advance(.05)
   if(frame.threats?.some(h=>h.cue))warned=true
   if(frame.events.some(q=>monster?q.mob:q.key===key&&q.type==='cast'))released=true
   const data=await page.evaluate(args=>renderTake(args),{frame,focus:d.focus,title,first:!i})
   fs.writeFileSync(out+'/'+String(num++).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
  }
  assert(released&&(!monster||warned),title)
  console.log('PASS',title,num)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
