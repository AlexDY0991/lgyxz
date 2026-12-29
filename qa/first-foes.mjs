/** Compare four actors in the game camera at default zoom. No changes to saves
 * or unit definitions. FRAMES can capture a short movement / strike sequence. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {take,takes} from './foe-takes.mjs'
import {beasts} from '../src/encounters.js'
import {defaults} from '../src/saves.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [dir='build/first',file='build/龙哥英雄传-直接游玩.html']=process.argv.slice(2)
fs.mkdirSync(dir,{recursive:true})
const roster=process.env.CAST?.split(',')||['moss','hound','soldier']
assert.ok(roster.length===3&&roster.every(k=>beasts[k]),'CAST expects three encounter IDs')
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(file).href+'?qa#demo=H01R',852,393,
 "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading,null,{timeout:90000})
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 const count=Number(process.env.FRAMES||1)
 if(process.env.CAST)assert.equal(count,1,'the scripted movie is for the original trio')
 for(const scene of (process.env.SCENES||'7,8,1').split(',')){
  const zone=Number(scene),{d}=take(takes[4]),frame=d.advance(.05)
  const [x,y]=({6:[450,337],10:[421,307],7:[430,310],8:[404,325],1:[1680,2040]})[zone]
  frame.zone=zone;frame.threats=[];frame.events=[];frame.boss=null;frame.fields=[]
  Object.assign(frame.me,{x:x-75,y:y+6,a:.44,speed:0,pose:''})
  frame.units=[frame.me,...roster.map((k,j)=>{
   const [name,model,scale]=beasts[k]
   return {id:201+j,foe:true,model,scale,name,hp:100,mhp:100,x:x+(zone===6||zone===10?[-35,12,77]:[-30,22,80])[j],y:y+[6,7,5][j],a:[-.22,k==='scribe'?-.6:-.89,-.38][j],speed:0,radius:6}
  })]
  const focus={x,y}
  await page.evaluate(async({frame,focus,width})=>{
   const a=qaGame,e=a.engine
   e.resize(852,393,window.devicePixelRatio,'high')
   e.targetWidth=width;e.quality='high';e.strained=false;e.detail.hidden=e.detail.hideNames=true
   await e.setZone(a.demo.world.scene(frame.zone).z,focus)
   await e.settle(frame,focus)
   window.sampleFirst=(i,count)=>{
    const dt=1/15,t=i*dt
    frame.t=1+t;e.clock=2+t
    if(count>1){
     const turn=Math.sin(t*1.2),walk=Math.min(1,Math.max(0,(t-1)/1.4)),phase=t-2.8
     for(const [j,u] of frame.units.entries()){
      if(!j)continue
      u.a=[0,-.18,-.88,-.36][j]+.36*turn
      u.x=focus.x+[0,-30,22,80][j]-[0,2,13,8][j]*walk
      u.y=focus.y-10+walk*25
      u.speed=walk>0&&walk<1?20:0
      u.pose=phase<0?'':phase<.8?'wind':phase<1.25?'slam':''
      u.phase=u.pose==='wind'?phase/.8:u.pose==='slam'?(phase-.8)/.45:0
     }
     frame.threats=phase>=0&&phase<.8?[{shape:'cone',source:203,x:frame.units[3].x,y:frame.units[3].y,r:41,a:frame.units[3].a,angle:1.6,start:3.8,end:4.6}]:[]
    }
    e.draw(frame,focus,i?dt:1,true)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    if(!frame.units.every(q=>e.actors.get(q.id)?.group.visible))throw Error('missing subject')
    return document.getElementById('stage').toDataURL('image/jpeg',.98).split(',')[1]
   }
  },{frame,focus,width:defaults().zoom})
  for(let i=0;i<count;i++){
   const s=await page.evaluate(([i,n])=>window.sampleFirst(i,n),[i,count])
   fs.writeFileSync(dir+'/'+zone+'-'+String(i).padStart(3,'0')+'.jpg',Buffer.from(s,'base64'))
  }
  console.log('PASS',zone,count)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
