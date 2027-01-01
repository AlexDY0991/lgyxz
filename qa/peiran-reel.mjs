/** Phone comparison, one recording per branch, four 1.25 s takes.
 * node qa/peiran-reel.mjs out     QUICK=1 for only the selected frames.
 * HERO=1, 7, 8, 9, 10, 11 or 13 for the next group. REEL=1 records highlights plus stills. */
import {launch,execGame} from './browser.mjs'
import {sequence,FPS} from './peiran-sequence.mjs'
import {startHost} from '../server.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const folder=process.argv[2],quick=!!process.env.QUICK
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,host.url+'/?qa#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false,music:false}))")
 page.setDefaultTimeout(120000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 const hero=Number(process.env.HERO||12),sets=[]
 // DEPTH=1 captures the same shot against two builds of the renderer.
 // DEPTH=extra captures one additional support skill per hero.
 const depth=!!process.env.DEPTH,extra=process.env.DEPTH==='extra'
 // SLOT=0,1,2 selects Q,W,E for an individual side-by-side take.
 const slot=process.env.SLOT
 const shot=slot!=null?Number(slot):extra?{11:2,13:2,7:0,10:2}[hero]:{11:1,13:0,7:1,10:0,1:1,9:0,8:3,12:0}[hero]
 if(depth)assert(shot!=null,'missing shot for hero '+hero)
 const lengths={7:[20,30,18,30],10:[20,32,22,31],11:[16,30,19,31],13:[30,20,23,32],1:[16,52,16,115],9:[17,45,15,29],8:[18,29,20,84]}[hero]
 for(let style of [0,1])for(let i=0;i<4;i++){
  const fork=Number(process.env.FORK??(style?[2,2,1,1]:[2,1,2,1])[i])
  sets.push(sequence(style,i,hero===12?fork:0,{hero,count:lengths?.[i]}))
 }
 const meta=await page.evaluate(async({sets,fps,initialHero})=>{
  const a=qaGame,e=a.engine,v=e.detail,focus={x:initialHero===9?477:initialHero===8?452:initialHero===11?419:439,y:301}
  a.drawing=false;e.shake=false;e.targetWidth=a.settings.zoom
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=innerWidth*devicePixelRatio;c.height=innerHeight*devicePixelRatio
  const blank=()=>{v.reset(e.zone);v.hideText=v.hideNames=v.hidden=true;v.reduced=false;e.clock=2;e.kicks.clear();e.strained=false;e.light=e.nextLight=null}
  blank()
  const initial=sets[0][0]
  await e.settle(initial,focus)
  for(let i=0;i<40;i++){
   e.draw(initial,focus,.05,true)
   if(e.actors.get(initial.me.id)?.painted)break
   await new Promise(r=>setTimeout(r,100))
  }
  await Promise.all([...e.tiles.values()].map(q=>q.promise))
  window.depthFrames={}
  window.take=(idx,n,skip)=>{
   if(!n)blank()
   const f=sets[idx][n]
   for(const o of f.events)e.event(o)
   if(skip){
    e.clock+=1/fps
    for(const e of v.spells.fx)e.age+=1/fps
    v.spells.fx=v.spells.fx.filter(q=>q.age<q.life)
    return
   }
   e.draw(f,focus,1/fps,true)
   if(e.depthSkills?.body.mesh.visible&&v.spells.fx.some(q=>q.depth&&q.type!=='hit')){
    depthFrames[idx]=(depthFrames[idx]||0)+1
   }
   for(const source of [document.getElementById('stage'),v.canvas])g.drawImage(source,0,0,c.width,c.height)
   if(e.gpu.getContext().getError())throw Error('WebGL')
   return c.toDataURL('image/jpeg',.965).split(',')[1]
  }
  return [e.targetWidth,e.actors.get(initial.me.id)?.painted,e.scale,c.width]
 },{sets,fps:FPS,initialHero:hero})
 console.log(meta);assert(meta[1])
 for(const [idx,set] of sets.entries()){
  const i=idx%4
  if(depth&&i!==shot)continue
  const dir=folder+'/'+Math.floor(idx/4)+(lengths&&!depth?'/'+i:'')
  if(process.env.TAKES&&!process.env.TAKES.includes(String(idx)))continue
  fs.mkdirSync(dir,{recursive:true})
  const sample={11:[[5],[12],[7],[10,26]],13:[[11],[7],[10],[8]],7:[[6],[11],[7],[9,17]],10:[[7],[12,26],[12],[10]],1:[[6],[11],[5],[10,106]],9:[[5],[13],[5],[10]],8:[[8],[12,21],[8],[10,30,50]]}[hero]
  const reel={11:[0,30,0,0],13:[30,0,0,0],7:[0,0,0,30],10:[0,0,0,31],1:[0,52,0,0],9:[17,0,0,0],8:[0,0,0,36]}[hero]
  const picks=slot!=null?[4,6,8,10,13,15]:extra?{11:[6,12],13:[11],7:[4,6],10:[10]}[hero]:{11:[7,12,17],13:[9,11,12,14],7:[8,11,16],10:[5,6,7,8],1:[7,11,16,24],8:[10,14,20,24],9:[3,4,5,7],12:[5,7,9,10,11,12]}[hero]
  const limit=slot!=null?Math.min(set.length,Number(process.env.LIMIT||21)):depth?Math.min(set.length,hero===9?17:25):set.length
  for(let n=0;n<limit;n++){
   const skip=depth?quick&&n&&!picks.includes(n):(quick||process.env.REEL&&n>=reel?.[i])&&![0,...(sample||[[7,9],[4,8],[5,7],[10,14]])[i]].includes(n)
   const data=await page.evaluate(a=>take(...a),[idx,n,skip])
   if(!skip)fs.writeFileSync(dir+'/'+String(lengths||depth?n:i*25+n).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
  }
  if(depth&&process.env.CHECK_DEPTH){
   const used=await page.evaluate(i=>depthFrames[i],idx)
   assert(used>0,'missing 3D skill '+idx)
   console.log('3D frames',used)
  }
  console.log(idx,set.flatMap((f,n)=>f.events.filter(q=>q.type==='hit').map(()=>n)))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close()}
