/** Staged overlap in the live game renderer. Keep nameplates on so the
 * interrupt cue must coexist with the actual selection and cast bars. */
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const mobile=!process.argv.includes('--desktop'),out=process.argv[2]
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',mobile?852:1280,mobile?392:720,
  'window.LONGGE_MOBILE='+mobile+";localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 for(const quality of ['high','low']){
  const res=await page.evaluate(async quality=>{
   const a=qaGame,e=a.engine,v=e.detail,f=a.demo.advance(0)
   const x=440,y=320,focus={x,y},low=quality==='low'
   e.resize(innerWidth,innerHeight,1,quality)
   v.reset(e.zone);v.hideNames=true;v.hidden=false;v.mobile=window.LONGGE_MOBILE
   v.reduced=low;e.targetWidth=296
   f.t=1;f.events=[];f.points=[]
   const positions=[[-58,6],[-29,25],[0,0],[58,6],[28,25]]
   f.units=[10,7,1,11,13].map((h,i)=>({...f.me,model:h,kind:h,id:300+i,pose:'Q',phase:.27,x:x+positions[i][0],y:y+positions[i][1],glow:0}))
   f.me=f.units[2];f.me.lock=490
   f.fields=['heal','guard'].map((support,i)=>({type:'sanctuary',support,c:'#ff9fc0',start:0,end:4,r:i?61.25:52.5,x:x+(i?63:-63),y}))
   const mark={x:x+4,y:y-45,source:490,shape:'cone',a:0,angle:.6,cue:'cone',r:90,c:'#78d4fa',start:0,end:1.5}
   const group={shape:'soak',x:x-29,y:y+25,r:32,c:'#ffb65c',need:2,start:0,end:1.5}
   f.threats=[mark,group]
   const foe={x:mark.x,y:mark.y,id:490,foe:true,model:'soldier',name:'Sentinel',hp:115,mhp:150,a:0,radius:9,pose:'wind',phase:.67,cast:{blue:true,start:0,end:1.5}}
   f.units.push(foe)
   await e.settle(f,focus)
   e.draw(f,focus,.04,true)
   const spells=v.spells;spells.clear()
   for(const u of f.units.slice(0,5)){
    const target=u.kind===11?f.me:u.kind===13?foe:u
    spells.add({type:'cast',source:u.id,hero:u.kind,key:'H'+String(u.kind).padStart(2,'0')+'X',x:u.x,y:u.y,to:target,ally:target.id,a:2})
   }
   for(const q of spells.fx)q.age=.32
   const g=v.g,stroke=g.stroke
   let splits=0,rings=0
   g.stroke=function(){if(this.strokeStyle==='#92eeff')splits++;if(this.strokeStyle==='#ffe69c')rings++;stroke.call(this)}
   e.draw(f,focus,.016,true)
   if(rings!==2)throw Error('missing pair')
   const live=splits,risk=v.risk===mark,crowded=v.crowded,count=spells.fx.length
   const c=document.createElement('canvas'),ctx=c.getContext('2d')
   c.width=innerWidth;c.height=innerHeight
   for(const source of [document.getElementById('stage'),v.canvas])ctx.drawImage(source,0,0,c.width,c.height)
   const jpg=c.toDataURL('image/jpeg',.94).split(',')[1]
   // Toggle reduced motion independently of quality.
   v.reduced=!low;splits=0
   e.draw(f,focus,.016,true)
   if(splits!==live||v.risk!==mark||!v.crowded)throw Error('motion toggle')
   // Replacing a multiplayer soak with solo footprints clears that cue.
   splits=0;rings=0;foe.cast=null;f.threats=[{...group,shape:'circle',step:true,a:0}]
   e.draw(f,focus,.016,true)
   if(rings)throw Error('solo group call')
   g.stroke=stroke
   return {live,splits,risk,crowded,count,clear:!v.risk,gl:e.gpu.getContext().getError(),jpg}
  },quality)
  const {jpg,...state}=res
  console.log(mobile?'mobile':'desktop',quality,state)
  assert.deepEqual(state,{live:2,splits:0,risk:true,crowded:true,count:5,clear:true,gl:0})
  if(out&&!out.startsWith('--')){
   fs.mkdirSync(out,{recursive:true})
   fs.writeFileSync(out+'/'+(mobile?'party':'desktop')+(quality==='low'?'-low':'')+'.jpg',Buffer.from(jpg,'base64'))
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
