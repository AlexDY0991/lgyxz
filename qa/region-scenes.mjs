/** Local WebGL captures with identical character, camera, clock and maps.
 * Run after build. MOVIE=1 produces 15 fps stills for the mobile reel. */
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
import {nav,zones} from '../src/world.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out=process.argv[2],old=!!process.env.BASELINE,movie=!!process.env.MOVIE
if(out)fs.mkdirSync(out,{recursive:true})
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
const shots=[
 [1,1235,2235,'林间日光','field'],[8,650,425,'码头灯影','harbour'],
 [13,571,322,'铜轮与湿石','tide'],[7,587,347,'熔岩余烬','throne'],
 [70,450,315,'逆行星轨','rift'],[52,570,2030,'阵雪','snow'],[53,1140,2020,'风沙','sand'],
 [3,445,340,'钟庭天光','tide'],[112,1700,2190,'暮色','dusk'],[113,1700,2190,'长夜','night']
]
try{
 const {page,errors}=await execGame(browser,host.url+'/?qa&xmas=0#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 for(const [idx,[zone,X,Y,note,theme]] of shots.entries()){
  if(process.env.ZONE&&!process.env.ZONE.split(',').includes(String(zone)))continue
  const {x,y}=nav(zone).nearest(X,Y)
  const title=zones[zone].name+'    /    '+note
  const res=await page.evaluate(async({zone,x,y,title,movie,old})=>{
   const a=qaGame,e=a.engine,v=e.detail,z=a.demo.world.scene(zone).z
   const f=a.demo.advance(0),focus={x,y:y-6}
   e.quality='high';e.strained=v.reduced=false
   e.targetWidth=zone===70?352:zone===13?324:288
   await e.setZone(z,focus)
   v.hidden=v.hideNames=true
   f.zone=zone;f.points=[];f.threats=[];f.fields=[];f.events=[]
   f.me={...f.me,x,y,model:1,kind:1,livery:0,glow:0,pose:'',phase:0,a:-.43,speed:0}
   f.units=[f.me]
   await e.settle(f,focus)
   for(let j=0;j<200&&e.big;j++){
    e.pan(x,y,0,0,0,true)
    if(!e.loading)break
    await new Promise(r=>setTimeout(r,40))
   }
   if(e.big&&!e.tiles.get('land'+z.art+'_'+Math.floor(x/900)+'_'+Math.floor(y/600))?.tex)throw Error('missing HD tile')
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=852;c.height=392
   const capture=()=>{
    g.drawImage(document.getElementById('stage'),0,0,c.width,c.height)
    g.drawImage(v.canvas,0,0,c.width,c.height)
    const gradient=g.createLinearGradient(0,306,0,392)
    gradient.addColorStop(0,'#090d1400');gradient.addColorStop(1,'#080a10ec')
    g.fillStyle=gradient;g.fillRect(0,306,852,86)
    g.fillStyle='#edbf74';g.fillRect(28,342,2,24)
    g.font='500 19px "Noto Sans CJK SC",sans-serif';g.fillStyle='#fff1da'
    g.fillText(title,43,361)
    g.textAlign='right';g.fillStyle='#e7bd7b';g.fillText(old?'第 16 轮':'第 17 轮',822,361);g.textAlign='left'
    return c.toDataURL('image/jpeg',.94).split(',')[1]
   }
   e.clock=3;f.t=3
   const pics=[]
   for(let i=0;i<(movie?24:1);i++){
    f.t+=1/15;e.draw(f,focus,1/15,true)
    pics.push(capture())
   }
   const report={x,y,normal:e.u.scenery?.value,theme:e.region?.id,gl:e.gpu.getContext().getError(),points:e.scene.children.filter(o=>o.isPointLight).length}
   if(!old){
    const mark={x:x+26,y:y-16,shape:'cone',cue:'cone',r:82,a:-.84,angle:1.1,c:'#ff6042',start:f.t-.7,end:f.t+.31}
    f.threats=[mark];e.draw(f,focus,.04,true)
    report.warning=v.risk===mark
    report.quiet=e.u.scenery.value
    if(zone===70||zone===7)report.danger=capture()
    f.threats=[];v.reduced=true;e.draw(f,focus,.04,true)
    report.reduced=e.u.scenery.value
    v.reduced=false;e.quality='low';e.draw(f,focus,.04,true)
    report.low=e.u.scenery.value
    e.quality='high';e.strained=true;e.draw(f,focus,.04,true)
    report.strained=e.u.scenery.value
    e.strained=false;e.draw(f,focus,.04,true)
    report.recovered=e.u.scenery.value
   }
   return {pics,...report}
  },{zone,x,y,title,movie:movie&&idx<7,old})
  const {pics,danger,...stats}=res
  console.log(zone,JSON.stringify(stats))
  assert.equal(stats.gl,0);assert.equal(stats.points,2)
  if(!old){
   assert.equal(stats.theme,theme);assert.equal(stats.normal,1);assert(stats.warning)
   assert.equal(stats.quiet,0);assert.equal(stats.low,0);assert.equal(stats.reduced,0)
   assert.equal(stats.strained,0);assert.equal(stats.recovered,1)
  }
  if(out){
   const write=(file,pic)=>fs.writeFileSync(out+'/'+file+'.jpg',Buffer.from(pic,'base64'))
   write('zone-'+zone,pics[0])
   if(danger)write('warning-'+zone,danger)
   if(pics.length>1)pics.forEach((p,i)=>write(String(idx*24+i).padStart(4,'0'),p))
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS regional scenes')
}finally{await browser.close();await host.close()}
