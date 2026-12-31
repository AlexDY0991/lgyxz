/** Phone comparison, one recording per branch, four 1.25 s takes.
 * node qa/peiran-reel.mjs out     QUICK=1 for only the selected frames. */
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
 const sets=[]
 for(let style of [0,1])for(let i=0;i<4;i++){
  const fork=Number(process.env.FORK??(style?[2,2,1,1]:[2,1,2,1])[i])
  sets.push(sequence(style,i,fork))
 }
 const meta=await page.evaluate(async({sets,fps})=>{
  const a=qaGame,e=a.engine,v=e.detail,focus={x:439,y:301}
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
   for(const source of [document.getElementById('stage'),v.canvas])g.drawImage(source,0,0,c.width,c.height)
   if(e.gpu.getContext().getError())throw Error('WebGL')
   return c.toDataURL('image/jpeg',.965).split(',')[1]
  }
  return [e.targetWidth,e.actors.get(initial.me.id)?.painted,e.scale,c.width]
 },{sets,fps:FPS})
 console.log(meta);assert(meta[1])
 for(const [idx,set] of sets.entries()){
  const dir=folder+'/'+Math.floor(idx/4),i=idx%4
  if(process.env.TAKES&&!process.env.TAKES.includes(String(idx)))continue
  fs.mkdirSync(dir,{recursive:true})
  for(let n=0;n<set.length;n++){
   const skip=quick&&![0,...[[7,9],[4,8],[5,7],[10,14]][i]].includes(n)
   const data=await page.evaluate(a=>take(...a),[idx,n,skip])
   if(!skip)fs.writeFileSync(dir+'/'+String(i*25+n).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
  }
  console.log(idx,set.flatMap((f,n)=>f.events.filter(q=>q.type==='hit').map(()=>n)))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close()}
