/** Deterministic 5-character stress scene. Count actual paint calls, not
 * wall-clock FPS on a software GPU. Nothing is written to a player's save. */
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const mobile=!process.argv.includes('--desktop')
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',mobile?852:1420,mobile?393:820,
  'window.LONGGE_MOBILE='+mobile+";localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,saver:true,quality:'low'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 for(const zone of [1,3,52]){
  const res=await page.evaluate(async zone=>{
   const a=qaGame,e=a.engine,v=e.detail,world=a.demo.world,z=world.scene(zone).z
   const f=a.demo.advance(0),[x,y]=z.spawn,focus={x,y}
   await e.setZone(z,focus)
   v.hideNames=true;v.mobile=window.LONGGE_MOBILE;e.targetWidth=310
   f.zone=zone;f.t=1;f.events=[]
   const positions=[[-69,2],[-34,27],[0,0],[46,19],[76,-12]]
   f.units=[4,2,1,8,7].map((h,i)=>({...f.me,model:h,kind:h,id:300+i,pose:'Q',phase:.27,x:x+positions[i][0],y:y+positions[i][1],glow:0}))
   f.me=f.units[2];const me=f.me
   const mark={x:x+36,y:y-30,shape:'cone',a:-.66,angle:1.04,cue:'cone',r:82,c:'#ff6042',start:0,end:1.21}
   f.threats=[mark]
   const foe={x:mark.x,y:mark.y,id:490,foe:true,model:'hound',hp:150,mhp:150,a:mark.a,radius:9,pose:'wind',phase:.83}
   f.units.push(foe)
   await e.settle(f,focus)
   e.draw(f,focus,.04,true)
   // 32 companion hits before the local crit plus five real spell keys.
   const spells=v.spells;spells.clear()
   for(const u of f.units.filter(q=>q.player)){
    spells.add({type:'cast',source:u.id,hero:u.kind,key:'H'+String(u.kind).padStart(2,'0')+'Q',x:u.x,y:u.y,to:foe,a:2})
    if(u===me)continue
    for(let j=0;j<8;j++)spells.add({type:'hit',hero:u.kind,source:u.id,x:foe.x+j,y:foe.y,heavy:true,a:2})
   }
   spells.add({type:'hit',source:me.id,hero:me.kind,crit:true,x:foe.x,y:foe.y,a:2})
   for(const q of spells.fx)q.age=.14
   const seen=[],screen=v.screen
   v.screen=(p,h)=>{if(p.type==='hit'||p.type==='cast')seen.push(p);return screen(p,h)}
   spells.draw(v,v.g,false,0)
   v.screen=screen
   const hits=seen.filter(p=>p.type==='hit')
   // A weaker local skill retains the light even when a teammate's
   // stronger burst arrives last. Do not allocate another point light.
   for(const [u,flash] of [[me,.31],[f.units[1],.72]])e.event({type:'burst',x:u.x,y:u.y,source:u.id,flash,r:22,c:'#77bbff'})
   e.draw(f,focus,.016,true)
   const dimmed=e.u.flash.value.x===me.x&&e.u.pulse.value>0&&e.u.pulse.value<.12&&e.u.sheen.value===0&&
    e.u.haze.value.w===0&&e.scene.children.filter(u=>u.isPointLight).length===2
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=852;c.height=393;g.drawImage(document.getElementById('stage'),0,0,852,393);g.drawImage(v.canvas,0,0,852,393)
   const jpg=c.toDataURL('image/jpeg',.94).split(',')[1],risk=v.risk===mark
   for(let i=0;i<40;i++){
    const at={x:x-80+i%10*18,y:y-40+Math.floor(i/10)*22}
    v.event({...at,type:'burst'})
    v.event({...at,type:'hit',source:i%2?me.id:300,heavy:true,hero:1,a:2})
   }
   for(const [i,text] of ['12','25','43'].entries()){
    v.event({type:'number',x,y,source:me.id,who:foe.id,text,style:i===1?'crit':''})
   }
   e.draw(f,focus,.016,true)
   const number=v.fx.find(o=>o.type==='number'&&o.who===foe.id)
   const budget=[v.particles.length,v.marks.length,number.count,number.text,number.style,v.risk===mark]
   const labels=[],fill=v.g.fillText
   v.g.fillText=function(text,...args){labels.push(text);return fill.call(this,text,...args)}
   v.textHit(v.g,number)
   v.g.fillText=fill
   const localized=labels.includes(window.TONGUE?'3 hits':'3击')
   v.reduced=true
   for(const phase of [0,.4,1]){
    foe.pose='slam';foe.phase=phase;f.threats=[]
    e.draw(f,focus,.05,true)
   }
   const valid=e.actors.get(foe.id).mesh.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite))
   v.reduced=false
   // Death is visual only. The same pooled actor must be visible on revival.
   foe.dead=true;foe.pose=''
   e.draw(f,focus,.04,true);e.draw(f,focus,1.6,true)
   const actor=e.actors.get(foe.id),gone=!actor.group.visible
   foe.dead=false;e.draw(f,focus,.04,true)
   const revived=gone&&actor.group.visible&&actor.group.scale.x===1
   return {jpg,dimmed,risk,valid,budget,localized,revived,marks:v.marks.length,cleared:v.risk===null,hits:hits.length,own:hits.some(p=>p.source===me.id),
    casts:seen.length-hits.length,error:e.gpu.getContext().getError()}
  },zone)
  const {jpg,...report}=res
  console.log(zone,report)
  assert.deepEqual(report,{dimmed:true,risk:true,valid:true,budget:[116,5,3,'80','crit',true],localized:true,revived:true,marks:0,cleared:true,hits:7,own:true,casts:5,error:0})
  fs.writeFileSync('qa/cap-battle-party-'+(mobile?'':'desktop-')+zone+'.jpg',Buffer.from(jpg,'base64'))
 }
 assert.deepEqual(errors,[])
 console.log('PASS party FX budget, four allies, own hit last, motion, warning cleanup, three maps')
}finally{await browser.close()}
