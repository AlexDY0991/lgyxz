/** Silent, fixed-step capture. Run after build with an output directory,
 * then encode the numbered JPEGs with ffmpeg -framerate 20. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {Playbill} from '../src/playbill.js'
import {animate} from '../src/combat.js'
import {step,dir} from '../src/core.js'

const out=process.argv[2],prior=process.argv[3]
assert(out,'output directory required')
fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(prior||'build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',768,360,
  "localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{
  const a=qaGame,e=a.engine,v=e.detail
  a.drawing=false;e.shake=false;e.targetWidth=199;v.hideNames=true
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=768;c.height=360
  window.renderTake=async({frame,focus,title,first})=>{
   if(first){
    e.targetWidth=focus.width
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
 for(const [key,title,kind] of [
  ['combo','连击与暴击','soldier'],['elite','精英蓄力与破韧','iron'],['boss','首领出手与破韧','warden']
 ]){
  if(process.env.TAKE&&process.env.TAKE!==key){num+=56;continue}
  const d=new Playbill('H12Q'),p=d.actor,b=p.scene
  b.pending=[];b.mobs=[]
  const boss=key==='boss',combo=key==='combo'
  const m=b.spawn(kind,step(p,1.96,boss?49:36),'demo')
  m.boss=boss;m.a=dir(m,p);m.aggro=p.id;m.mhp=m.hp=8000
  p.a=dir(p,m);p.hp=p.mhp
  const focus={x:(p.x+m.x)/2,y:(p.y+m.y)/2-(boss?15:0),width:boss?264:199}
  const strike=(i,kill=false)=>{
   if(kill)m.hp=1
   animate(p,i===0?'attack':i===1?'attack2':'attack3',b.t,.35)
   b.after(.12,()=>b.hit(p,m,i===2?3.5:1.3,null,i===2?'crit':'basic',i===2),p)
  }
  if(!combo)b.strikeWind(m,1.2,'',false,[{shape:'cone',x:m.x,y:m.y,r:58,a:m.a,angle:.87}],marks=>b.harmful(m,marks,.02))
  let done=false
  for(let i=0;i<56;i++){
   if(combo){
    if(i===3||i===13||i===30)strike(i===3?0:2,i===30)
    if(i===7)strike(1)
   }else{
    if(i===30)strike(2)
    if(i===33)b.fracture(p,m)
   }
   const frame=d.advance(.05)
   if(frame.events.some(q=>q.type===(combo?'death':'break')))done=true
   const data=await page.evaluate(args=>renderTake(args),{frame,focus,title:(prior?'第 11 轮     ':'第 12 轮     ')+title,first:!i})
   fs.writeFileSync(out+'/'+String(num++).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
  }
  assert(done,title);console.log('PASS',title,num)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
