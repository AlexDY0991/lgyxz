/** Compare the actual selection painting, default rig (both sides) and
 * standard camera scale. No cosmetics, buffs, post-production or saved data. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {defaults} from '../src/saves.js'
import {heroes,playable} from '../src/core.js'
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
const refs={1:'longge2',2:'zhuoxing',3:'haowen',4:'cuimin',7:'haoshuai',8:'daqi',9:'moli',10:'xuaner',11:'qiaoqiao',12:'xiaocao',13:'mengmeng'}
const dir=process.argv[2]
if(dir)fs.mkdirSync(dir,{recursive:true})
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,host.url+'/?qa#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false}))")
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(async()=>{
  const a=qaGame,e=a.engine
  a.drawing=false;e.shake=false;e.detail.hideNames=e.detail.hidden=true
  const z=a.demo.world.scene(1).z
  await e.setZone(z,{x:1700,y:2190})
  for(let i=0;i<100;i++){
   e.pan(1700,2190,0,0,0,true)
   if(e.tiles.get('land30_1_3')?.tex&&!e.loading)return
   await new Promise(r=>setTimeout(r,60))
  }
  throw Error('Missing HD field')
 })
 for(const id of playable){
  const name=heroes[id-1].name
  const reference=fs.readFileSync('art/refs/3d/'+refs[id]+'_apose.jpg').toString('base64')
  const {jpg,model,gl}=await page.evaluate(async({id,name,reference,zoom})=>{
   const a=qaGame,e=a.engine,f=a.demo.advance(0),x=1700,y=2190
   const stage=document.getElementById('stage')
   const art=new Image()
   art.src=CHIME_FILES['hero'+id];await art.decode()
   const ref=new Image()
   ref.src='data:image/jpeg;base64,'+reference;await ref.decode()
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=1460;c.height=488
   g.fillStyle='#151719';g.fillRect(0,0,c.width,c.height)
   g.drawImage(art,0,62,294,392);g.drawImage(ref,298,62,261,392)
   const label=(s,x,y,size,color='#e7d4b3')=>{
    g.font='500 '+size+'px "Noto Sans CJK SC",sans-serif';g.fillStyle=color;g.fillText(s,x,y)
   }
   const focus={x,y:y-5}
   f.zone=1;f.points=[];f.fields=[];f.threats=[];f.events=[]
   f.units=[-.37,Math.PI-.33].map((a,i)=>({...f.me,model:id,kind:id,id:id*10+i,x:x+(i-.5)*39,y,a,pose:'',speed:0,glow:0,livery:0,phase:0}))
   f.me=f.units[0]
   e.targetWidth=zoom
   await e.settle(f,focus)
   const near={...focus,near:{...focus,zoom:3.55}}
   const draw=focus=>e.draw(f,focus,.12,true)
   for(let i=0;i<25;i++){
    draw(near)
    if(f.units.every(u=>!!e.actors.get(u.id)?.painted===[1,4,7,8,9,10,11,12,13].includes(id)))break
    await new Promise(r=>setTimeout(r,100))
   }
   const model=e.actors.get(f.me.id).painted
   g.drawImage(stage,68,0,716,392,563,62,716,392)
   f.units=[f.me];f.me.x=x;f.me.pose=[2,9].includes(id)?'shot':'attack';f.me.phase=.42
   draw(focus)
   g.drawImage(stage,338,0,177,392,1283,62,177,392)
   label(name,20,41,29,'#ffe6bc')
   label(model?'贴图模型':'程序模型',165,39,20)
   label('钟鸣原野    /    基础外观',580,40,21)
   label('原画',118,479,18);label('建模参考',390,479,18);label('模型正背面放大',852,479,18);label('默认距离',1334,479,18)
   return {model:!!model,gl:e.gpu.getContext().getError(),jpg:c.toDataURL('image/jpeg',.94).split(',')[1]}
  },{id,name,reference,zoom:defaults().zoom})
  assert.equal(model,[1,4,7,8,9,10,11,12,13].includes(id));assert.equal(gl,0)
  if(dir)fs.writeFileSync(dir+'/hero-'+id+'.jpg',Buffer.from(jpg,'base64'))
  console.log('PASS',id,name,model?'GLB':'procedural')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close()}
