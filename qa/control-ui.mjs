/** Exercise actual controls on the local HTML build. Use a private profile,
 * a staged pull and a fixed 30 Hz room clock for reproducible button timing.
 * An optional directory receives a 15 fps mobile replay. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {layout} from '../src/touch.js'

const out=process.argv[2]
if(out)fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 for(const tag of ['phone-zh','phone-en','desktop-zh','desktop-en']){
  if(process.env.TAKE&&!tag.includes(process.env.TAKE))continue
  const mobile=tag.startsWith('phone'),lang=tag.slice(-2),capture=out&&tag==='phone-zh'
  const config={saver:true,sound:false,quality:'low',zoom:300}
  const setup='window.LONGGE_MOBILE='+mobile+';'+Object.entries({hero0:geared(1,20,2,7),config,lang})
   .map(([k,v])=>'localStorage.setItem("longge.chimes.v3.'+k+'",JSON.stringify('+JSON.stringify(v)+'))').join(';')
  const {page,ctx,scale,w,h,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',mobile?852:1366,mobile?392:768,setup)
  const s=await ctx.newCDPSession(page)
  if(mobile)await s.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  const tap=async(x,y)=>{
   if(!mobile)return page.mouse.click(x*scale,y*scale)
   await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:x*scale,y:y*scale}]})
   await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  const area=async id=>{
   await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id)
   const pt=await page.evaluate(id=>{const a=qaGame.ui.areas.find(a=>a.id===id);return [a.x+a.w/2,a.y+a.h/2]},id)
   await tap(...pt)
  }
  await area('venture');await area('row0')
  await page.waitForFunction(()=>qaGame.ui.inGame&&!qaGame.loading)
  const ids=await page.evaluate(async()=>{
   const a=qaGame,p=a.actor,g=p.scene,e=a.engine
   a.drawing=false;g.mobs=[];g.pending=[];g.fxQueue=[]
   const left=g.spawn('soldier',{x:p.x-42,y:p.y+4},'test')
   const right=g.spawn('acolyte',{x:p.x+39,y:p.y-5},'test')
   p.invuln=0;p.attackAt=g.t+9;p.a=1.57
   for(const m of [left,right]){m.hp=m.mhp=10000;m.a=m===left?1.57:-1.57}
   await e.settle(a.world.snapshot(p),p)
   const c=document.createElement('canvas'),b=c.getContext('2d')
   c.width=innerWidth;c.height=innerHeight
   window.drawFrame=(n,record)=>{
    for(let j=0;j<n;j++){g.t+=1/30;g.drainActions();g.tickPlayer(p,1/30)}
    a.receive(a.world.snapshot(p));a.world.flush();a.previous=null
    a.clock+=n/30
    a.paint(performance.now(),n/30,true);a.ui.draw(a.clock)
    if(record){
     for(const layer of [document.getElementById('stage'),e.detail.canvas,a.ui.canvas])b.drawImage(layer,0,0,c.width,c.height)
     return c.toDataURL('image/jpeg',.94).split(',')[1]
    }
   }
   drawFrame(1,false)
   return [left.id,right.id]
  })
  let count=0
  const frames=async(n,shot)=>{
   for(let i=0;i<(capture?n:1);i++){
    const pic=await page.evaluate(([n,record])=>drawFrame(n,record),[capture?2:2*n,!!(capture||shot)])
    if(capture)fs.writeFileSync(out+'/'+String(count++).padStart(4,'0')+'.jpg',Buffer.from(pic,'base64'))
    if(shot)fs.writeFileSync('qa/cap-controls-'+tag+'-'+shot+'.jpg',Buffer.from(pic,'base64'))
   }
  }
  const {buttons}=layout({W:w,H:h,safeL:0,safeR:0})
  const change=()=>mobile?area('cycle'):page.keyboard.press('y')
  const lock=()=>page.evaluate(()=>qaGame.frame.me.lock)
  await change();await frames(11,'target');assert.equal(await lock(),ids[1])
  await change();await frames(11);assert.equal(await lock(),ids[0])
  await change();await frames(6)
  // Start a real melee wind-up, then press the skill on frame two.
  await page.evaluate(()=>{const p=qaGame.actor;p.attackAt=p.scene.t})
  await frames(1)
  if(mobile)await tap(...buttons[0]);else await page.keyboard.press('q')
  assert.equal(await page.evaluate(()=>qaGame.actor.buffer?.i),0)
  await frames(10,'skill')
  assert.equal(await page.evaluate(()=>qaGame.actor.data.counts.casts),1)
  await page.evaluate(()=>{
   const p=qaGame.actor,g=p.scene,m=g.mobs[1]
   p.a=Math.atan2(m.x-p.x,(m.y-p.y)/.676)
   g.strikeWind(m,.72,'劈击',false,[{x:m.x,y:m.y,shape:'circle',r:62}],h=>g.harmful(m,h,.12))
  })
  await frames(9)
  if(mobile)await tap(...buttons[4])
  else{
   // Desktop rolls toward the pointer, mobile rolls along the facing.
   const [x,y]=await page.evaluate(()=>{
    const p=qaGame.actor,m=p.scene.mobs[1]
    return qaGame.engine.screen(m.x,m.y)
   })
   await page.mouse.move(x,y);await page.keyboard.press('Space')
  }
  await frames(5,'counter')
  assert(await page.evaluate(()=>qaGame.actor.state.counterUntil>qaGame.actor.scene.t))
  await frames(12,'hit')
  assert(!await page.evaluate(()=>qaGame.actor.state.counterUntil))
  assert.deepEqual(errors,[])
  console.log('PASS',tag,'switch, buffered skill, precise dodge, counter',count)
  await ctx.close()
 }
}finally{await browser.close()}
