/** Fixed camera/model checks in the game's own renderer. Same scene on both
 * builds. Optional TURN=1 captures a turntable with the phase transition. */
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {take,takes} from './foe-takes.mjs'
import {beasts} from '../src/encounters.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [dir='build/stage',file='build/龙哥英雄传-直接游玩.html']=process.argv.slice(2)
fs.mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(file).href+'?qa#demo=H01R',852,392,
 "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading,null,{timeout:90000})
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 const cases=[
  ['broadside',428,44],['isle',478,42],
  ['shoal',196,14,'shell','spark','shard'],['bay',253,18,'lantern','skiff','crystal'],
  ['quarry',251,15,'drowned','miner','echoes'],['seal',247,16,'verger','juror'],
  ['tribunal',338,21,'dial','gavel','upstream'],
  ['host',225,24],['mute',250,26],['peddler',244,24],['sandman',267,30],
  ['winter',288,17,'soldier','miner','echoes','frozen'],['desert',246,17,'patron','sander','hawker'],
  ['odd',241,19,'jar','standin','hood'],
  ['twilight',328,19,'frozen','patron','burier','hourguard'],
  ['watch',186,21],['keeper',242,24],['judge',245,25],
  ['ink',297,16,'scribe','librarian','siren','drowned'],
  ['court',302,16,'verger','juror','hanger','mourner','buyer'],
  ['stag',226,30],['curator',193,20],['warden',258,33],['wyrm',298,36],['whale',330,41],
  ['field',210,14,'hound','bee','wind','iron'],['archive',207,13,'soldier','moth','scribe','ray'],
  ['pack',376,0,'hound','soldier','wind','bee','iron']
 ]
 for(const [kind,width,dy,...types] of cases){
  if(process.env.TAKE&&!process.env.TAKE.split(',').includes(kind))continue
  const {d,m}=take(takes[4]),frame=d.advance(.05),x=430,y=310,focus={x,y:y-dy,width}
  const base=frame.units.find(u=>u.id===m.id),boss=!types.length
  const group=boss?[['broadside','isle'].includes(kind)?'whale':kind]:types
  frame.threats=[];frame.events=[];frame.boss=null
  frame.units=group.map((k,j)=>{
   const [name,model,scale,,,elite]=beasts[k]
   return {id:1000+j,foe:true,model,scale,name,geode:k==='crystal',elite:!!elite,boss,hp:100,mhp:100,x:x+(j-(group.length-1)/2)*width*.89/group.length,y,a:kind==='broadside'?-1.19:-.53,speed:0,radius:base.radius}
  })
  if(kind==='pack'){
   for(let j=0;j<8;j++)frame.units.push({id:1050+j,foe:true,model:'shard2',shard:true,name:'碎影',scale:beasts.shade[2],hp:6,mhp:6,x:x+30*(j-3.5),y:y+24+(j%2)*6,a:0,speed:0,radius:4})
   frame.units.push({...frame.me,x,y:y+48})
  }
  const fall=kind==='stag'&&!!process.env.FALL,turn=!!process.env.TURN&&!fall
  if(fall){focus.width=334;focus.y=y-8}
  if(process.env.PORTRAIT&&['stag','host'].includes(kind)){
   focus.width=kind==='stag'?302:190
   focus.y=y-(kind==='stag'?21:19)
  }
  const images=await page.evaluate(async({frame,focus,turn,boss,fall,steps,island})=>{
   const a=qaGame,e=a.engine,v=e.detail
   e.targetWidth=focus.width;e.quality='high';e.strained=false;v.hidden=v.hideNames=true
   await e.setZone(a.demo.world.scene(frame.zone).z,focus)
   // Use the production regional fittings against the same stage floor.
   if(island)for(const u of frame.units){
    e.actors.get(u.id)?.dispose()
    e.actors.set(u.id,e.cast(u,40))
   }
   await e.settle(frame,focus)
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=852;c.height=392
   const pics=[]
   for(let i=0;i<(fall?steps:turn?26:boss?2:1);i++){
    frame.t=1+i*.06;e.clock=2+i*.06
    for(const u of frame.units){
     if(boss)u.hp=i>=(turn?9:1)?39:91
     if(fall)u.dead=i>0
     if(turn)u.a=-.84+i*.057
    }
    e.draw(frame,focus,fall?.08:turn?.06:1,true)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    if(!frame.units.every(q=>e.actors.get(q.id)?.group.visible))throw Error('missing subject')
    g.drawImage(document.getElementById('stage'),0,0,c.width,c.height)
    pics.push(c.toDataURL('image/jpeg',.97).split(',')[1])
   }
   return pics
  },{frame,focus,turn,boss,fall,steps:Number(process.env.STEPS)||11,island:['shoal','quarry','bay','tribunal','seal'].includes(kind)})
  for(const [i,s] of images.entries())fs.writeFileSync(dir+'/'+kind+'-'+String(i).padStart(2,'0')+'.jpg',Buffer.from(s,'base64'))
  console.log(kind,images.length)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
