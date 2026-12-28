/** Offline, scripted lighting checks. No profile, combat rewards or network.
 * Optional arguments: output directory, baseline offline HTML. MOVIE=1 for 15fps. */
import {launch,execGame} from './browser.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const out=process.argv[2],prior=process.argv[3],movie=!!process.env.MOVIE
if(out)fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(prior||'build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 let n=0
 for(const [zone,title,shot] of [[1,'钟鸣原野   /   精英轮廓',4],[11,'淹没的引水桥   /   水边受击',10],[3,'逆潮大殿   /   五人施法',11],[7,'黑日王座   /   首领蓄力',5]]){
  if(process.env.ZONE&&+process.env.ZONE!==zone){n+=24;continue}
  const result=await page.evaluate(async({zone,title,prior,movie,shot})=>{
   const a=qaGame,e=a.engine,v=e.detail,z=a.demo.world.scene(zone).z
   const f=a.demo.advance(0),party=zone===3,boss=zone===7,sea=zone===11
   const [x,y]=zone===1?z.spawn:sea?[327,418]:[450,300]
   const focus={x,y:y-(boss?16:zone===1?9:0)}
   await e.setZone(z,focus)
   const reset=e.u.pulse.value===0&&e.spark.intensity===0
   if(sea&&!prior){
    const mask=e.u.dynamics.value.image.getContext('2d')
    if(mask.getImageData(346,348,1,1).data[0]>5||mask.getImageData(300,381,1,1).data[0]<250)throw Error('Parapet or water incorrectly masked')
   }
   e.targetWidth=party?252:boss?255:182;v.hideNames=true;v.hidden=false
   e.strained=false;e.quality='high'
   f.zone=zone;f.events=[];f.fields=[];f.points=[];f.threats=[]
   const spots=[[sea?-19:-21,sea?15:5],[-38,28],[13,21],[-67,-13],[63,10]]
   f.units=(party?[1,2,4,8,7]:[sea?2:1]).map((h,i)=>({...f.me,id:300+i,kind:h,model:h,livery:0,name:'',pose:'',phase:0,a:1.93,x:x+spots[i][0],y:y+spots[i][1],glow:0}))
   const p=f.me=f.units[0]
   const m={id:411,foe:true,model:boss?'wyrm':sea?'crab':'warden',name:'',boss,elite:!boss,hp:8000,mhp:8000,scale:boss?1.13:sea?1.27:zone===1?.66:.84,x:x+(sea?3:24),y:y-(sea?3:7),radius:boss?18:11,a:-1.24,aggressive:true,pose:'',phase:0}
   f.units.push(m)
   const mark={x:m.x,y:m.y,shape:'cone',cue:'cone',r:81,a:m.a,angle:1.07,c:'#ff6042',start:0,end:1.6}
   await e.settle(f,focus)
   e.clock=2;e.draw(f,focus,.01,true)
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=852;c.height=392
   const pics=[]
   let risk=false,pulse=0,owner=false
   for(let i=0;i<24;i++){
    f.t=i/15
    if(party||boss){
     m.pose='wind';m.phase=i/24
     f.threats=[mark]
    }
    if(i>=6&&i<=15)for(const u of f.units)if(u.player){u.pose=party?'Q':'attack3';u.phase=(i-5)/11}
    if(i===8&&party)for(const u of f.units)if(u.player){
     e.event({type:'cast',source:u.id,key:'H'+String(u.kind).padStart(2,'0')+'Q',hero:u.kind,x:u.x,y:u.y,a:u.a,to:m,r:24,c:u===p?'#ffd07e':'#67cdff',flash:u===p?.28:.53})
    }
    if(i===10&&!party){
     m.hp-=950
     e.event({type:'hit',source:p.id,who:m.id,heavy:true,x:m.x,y:m.y,hero:p.kind,a:p.a,c:sea?'#6eeaff':'#ffb742',r:26})
    }
    if(i===12&&party)for(const u of f.units)if(u.player)e.event({type:'hit',hero:u.kind,source:u.id,who:m.id,x:m.x,y:m.y,heavy:true,a:1.9})
    e.draw(f,focus,1/15,true)
    if(i===8&&party)owner=e.u.flash.value.x===p.x
    if(v.risk===mark)risk=true
    pulse=Math.max(pulse,e.u.pulse.value)
    if(movie||i===shot){
     g.drawImage(document.getElementById('stage'),0,0,852,392)
     g.drawImage(v.canvas,0,0,852,392)
     const gradient=g.createLinearGradient(0,309,0,392)
     gradient.addColorStop(0,'#06091700');gradient.addColorStop(1,'#060917ef')
     g.fillStyle=gradient;g.fillRect(0,309,852,83)
     g.fillStyle='#ebbc74';g.fillRect(29,342,2,24)
     g.font='500 18px "Noto Sans CJK SC",sans-serif';g.fillStyle='#fff1da'
     g.fillText(title,44,361)
     g.textAlign='right';g.fillStyle='#edc490';g.fillText(prior?'第 14 轮':'第 15 轮',822,361);g.textAlign='left'
     pics.push(c.toDataURL('image/jpeg',.94).split(',')[1])
    }
   }
   const rank=e.actors.get(m.id).finish?.value
   v.reduced=true
   e.event({type:'burst',x,y,source:p.id,c:'#ffffff',flash:.7,r:26})
   e.draw(f,focus,.04,true)
   const muted=e.u.pulse.value===0&&e.spark.intensity===0
   v.reduced=false
   return {pics,risk,reset,pulse,owner,rank,muted,gl:e.gpu.getContext().getError()}
  },{zone,title,prior:!!prior,movie,shot})
  const {pics,...stats}=result
  console.log(zone,JSON.stringify(stats))
  assert.equal(stats.gl,0)
  assert.equal(stats.risk,zone===3||zone===7)
  if(!prior){
   assert(stats.muted&&stats.reset&&stats.pulse>0)
   assert.equal(stats.rank,zone===7?2:1)
   if(zone===3)assert(stats.owner)
  }
  if(out){
   fs.writeFileSync(out+'/zone-'+zone+'.jpg',Buffer.from(pics[movie?shot:0],'base64'))
   if(movie)for(const pic of pics)fs.writeFileSync(out+'/'+String(n++).padStart(4,'0')+'.jpg',Buffer.from(pic,'base64'))
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS WebGL, warnings, four scenes',n)
}finally{await browser.close()}
