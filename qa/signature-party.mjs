/** Staged overlap in the live game renderer. Keep nameplates on so the
 * interrupt cue must coexist with the actual selection and cast bars. */
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const mobile=!process.argv.includes('--desktop'),out=process.argv[2]
const seven=!!process.env.SEVEN,blade=seven&&!!process.env.PEIRAN,trio=seven&&!blade&&!!process.env.TRIO,quartet=seven&&!trio&&!blade&&!!process.env.QUARTET
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(process.env.BUILD||'build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',mobile?852:1280,mobile?392:720,
  'window.LONGGE_MOBILE='+mobile+";localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{qaGame.drawing=false;qaGame.engine.shake=false})
 for(const quality of ['high','low']){
  const res=await page.evaluate(async ({quality,seven,blade,trio,quartet})=>{
   const a=qaGame,e=a.engine,v=e.detail,f=a.demo.advance(0)
   const x=440,y=320,focus={x,y},low=quality==='low'
   e.resize(innerWidth,innerHeight,1,quality)
   v.reset(e.zone);v.hideNames=true;v.hidden=false;v.mobile=window.LONGGE_MOBILE
   v.reduced=low;e.targetWidth=seven?350:296
   f.t=1;f.events=[];f.points=[]
   const positions=[[-58,6],[-29,25],[0,0],[58,6],[28,25]]
   if(seven)positions.push([-37,-9],[33,-6])
   f.units=(quartet?[11,7,10,13,9,8,1]:seven?[4,7,blade?12:1,8,trio?9:3,2,6]:[10,7,1,11,13]).map((h,i)=>({...f.me,model:h,kind:h,id:300+i,pose:'Q',phase:.27,x:x+positions[i][0],y:y+positions[i][1],glow:0}))
   f.me=f.units[2];f.me.lock=490;if(seven)f.peers=f.units.slice()
   f.fields=['heal','guard'].map((support,i)=>({type:'sanctuary',support,c:'#ff9fc0',start:0,end:4,r:i?61.25:52.5,x:x+(i?63:-63),y}))
   const mark={x:x+4,y:y-(seven?29:45),source:490,shape:'cone',a:0,angle:.6,cue:'cone',r:90,c:'#78d4fa',start:0,end:1.5}
   const group={shape:'soak',x:x-29,y:y+25,r:32,c:'#ffb65c',need:2,start:0,end:1.5}
   f.threats=[mark,group]
   const foe={x:mark.x,y:mark.y,id:490,foe:true,model:seven?'judge':'soldier',name:'Sentinel',boss:seven,hp:115,mhp:150,a:0,radius:9,pose:'wind',phase:.67,cast:{blue:true,start:0,end:1.5}}
   f.units.push(foe)
   await e.settle(f,focus)
   e.draw(f,focus,.04,true)
   const spells=v.spells;spells.clear()
   for(const u of f.units.slice(0,-1)){
    const target=u.kind===11||u.kind===8?f.me:u.kind===13?foe:u
    if(quartet){
     const id=u.kind,way=low?1:0
     const cue={type:'cast',x:u.x,y:u.y,source:u.id,hero:id,to:foe,key:'H'+String(id).padStart(2,'0')+'R',a:Math.PI,way}
     const links=f.units.slice(0,-1).map(q=>q.id)
     spells.add(!way&&(id===7||id===10)?{...cue,links}:cue)
     if([11,7,10,13].includes(id)){
      const r=17.5*({7:6,10:way?7:6,11:way?4:3.5,13:4})[id]
      spells.add({...cue,type:'nova',r,...id===13?{x:foe.x,y:foe.y,links:way?links:undefined}:{}})
     }
     if(way&&id===10)spells.add({...cue,type:'knack',key:'H10K'})
     continue
    }
    if(trio&&[1,8,9].includes(u.kind)){
     const cue={type:'cast',x:u.x,y:u.y,source:u.id,hero:u.kind,to:foe,a:Math.PI,way:low?1:0}
     spells.add({...cue,key:'H0'+u.kind+'R'})
     if(u.kind===8){
      if(low)spells.add({...cue,type:'beam',key:'H08R'})
      spells.add({...cue,type:'burst',key:'H08R',x:foe.x,y:foe.y,r:low?31.5:70})
     }
     continue
    }
    if(blade&&u===f.me){
     const cue={source:u.id,hero:12,key:'H12R',way:1,x:u.x,y:u.y,a:Math.PI}
     spells.add({...cue,type:'cast',to:foe})
     spells.add({...cue,type:'slash',r:87.5,angle:.8,heavy:true})
     spells.add({...cue,type:'knack',key:'H12K',r:52.5,y:u.y-35})
     continue
    }
    spells.add({type:'cast',source:u.id,hero:u.kind,key:'H'+String(u.kind).padStart(2,'0')+(u.kind===6?'R':'X'),x:u.x,y:u.y,to:target,ally:target.id,a:2})
   }
   for(const q of spells.fx)q.age=blade&&q.hero===12?(q.type==='cast'?.61:.11):.32
   const g=v.g,stroke=g.stroke
   let splits=0,rings=0
   g.stroke=function(){if(this.strokeStyle==='#92eeff')splits++;if(this.strokeStyle==='#ffe69c')rings++;stroke.call(this)}
   // Count real strokes in the spells layer separately from the warning UI.
   const draw=spells.draw,metrics={strokes:0}
   spells.draw=function(vis,ctx,...args){
    const old=ctx.stroke
    ctx.stroke=function(...v){metrics.strokes++;return old.apply(this,v)}
    try{return draw.call(this,vis,ctx,...args)}finally{ctx.stroke=old}
   }
   e.draw(f,focus,.016,true)
   spells.draw=draw
   if(rings!==2)throw Error('missing pair')
   const live=splits,risk=v.risk===mark,crowded=v.crowded,count=spells.fx.length
   const c=document.createElement('canvas'),ctx=c.getContext('2d')
   c.width=innerWidth;c.height=innerHeight
   for(const source of [document.getElementById('stage'),v.canvas])ctx.drawImage(source,0,0,c.width,c.height)
   const jpg=c.toDataURL('image/jpeg',.94).split(',')[1]
   if(seven){
    const was=e.targetWidth,fy=foe.y
    e.targetWidth=254;foe.y=y-49;splits=0
    e.draw(f,focus,.016,true)
    if(splits!==2)throw Error('lost interrupt cue at close zoom')
    foe.y=y-400;splits=0
    e.draw(f,focus,.016,true)
    if(splits)throw Error('offscreen interrupt cue')
    e.targetWidth=was;foe.y=fy
   }
   // Toggle reduced motion independently of quality.
   v.reduced=!low;splits=0
   e.draw(f,focus,.016,true)
   if(splits!==live||v.risk!==mark||!v.crowded)throw Error('motion toggle')
   // Replacing a multiplayer soak with solo footprints clears that cue.
   splits=0;rings=0;foe.cast=null;f.threats=[{...group,shape:'circle',step:true,a:0}]
   e.draw(f,focus,.016,true)
   if(rings)throw Error('solo group call')
   g.stroke=stroke
   let ensemble
   if(trio||quartet){
    // Switch the local guard or wave between a real mesh and its painted fallback
    // while the other six casters are still present.
    const hero=f.me
    const cue={source:hero.id,x:hero.x,y:hero.y,a:1}
    spells.add(quartet?{...cue,type:'wave',key:'H10Q',way:1,to:foe}:
     {...cue,type:'cast',key:'H01W',way:0})
    const stamp=spells.fx.at(-1)
    stamp.age=.16
    function expectDepth(wanted){
     e.draw(f,focus,.016,true)
     if(stamp.depth!==wanted||e.depthSkills.body.mesh.visible!==wanted)throw Error(stamp.key+' depth '+wanted)
    }
    v.reduced=false
    f.threats=[]
    expectDepth(!low)
    f.threats=[mark,group]
    expectDepth(false)
    f.threats=[];v.reduced=true
    expectDepth(false)
   }
   if(quartet&&!low){
    spells.clear();v.reduced=false
    const p=f.me=f.units.find(q=>q.kind===7)
    spells.add({type:'cast',key:'H07W',way:0,x:p.x,y:p.y,source:p.id,links:f.units.slice(0,7).map(u=>u.id)})
    spells.fx[0].age=.37
    e.draw(f,focus,.016,true)
    if(!spells.fx[0].depth||!e.depthSkills.body.mesh.visible)throw Error('missing ensemble')
    for(const source of [document.getElementById('stage'),v.canvas])ctx.drawImage(source,0,0,c.width,c.height)
    ensemble=c.toDataURL('image/jpeg',.94).split(',')[1]
   }
   return {metrics,live,splits,risk,crowded,count,clear:!v.risk,gl:e.gpu.getContext().getError(),jpg,ensemble}
  },{quality,seven,blade,trio,quartet})
  const {jpg,ensemble,metrics,...state}=res
  console.log(mobile?'mobile':'desktop',quality,state,metrics)
  if(seven)assert.ok(metrics.strokes>0&&metrics.strokes<80,"too many overlapping spell strokes")
  assert.deepEqual(state,{live:2,splits:0,risk:true,crowded:true,count:quartet?(quality==='low'?12:11):trio?(quality==='low'?9:8):blade?9:seven?7:5,clear:true,gl:0})
  if(out&&!out.startsWith('--')){
   fs.mkdirSync(out,{recursive:true})
   if(ensemble)fs.writeFileSync(out+'/ensemble.jpg',Buffer.from(ensemble,'base64'))
   fs.writeFileSync(out+'/'+(quartet?'quartet':trio?'trio':blade?'blade':seven?'seven':mobile?'party':'desktop')+(quality==='low'?'-low':'')+'.jpg',Buffer.from(jpg,'base64'))
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
