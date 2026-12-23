import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {launch,execGame} from './browser.mjs'

const host=await startHost({file:':memory:',port:0,host:'127.0.0.1'})
const browser=await launch()
try{
 const c=await execGame(browser,host.url+'/?qa',852,393,()=>{window.LONGGE_MOBILE=true})
 const {page}=c
 assert.equal(await page.locator('#startup').getAttribute('aria-valuenow'),'100')
 const tap=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id)
  const [x,y]=await page.evaluate(id=>{
   const ui=qaGame.ui,a=ui.areas.find(a=>a.id===id)
   return [(a.x+a.w/2)*ui.scale,(a.y+a.h/2)*ui.scale]
  },id)
  await page.mouse.click(x,y)
 }
 await tap('venture')
 await page.click('#acct-new')
 await page.fill('#acct-name','试进度')
 await page.fill('#acct-pass','test123456')
 await page.click('#accept')
 await page.waitForSelector('#veil',{state:'hidden'})
 await tap('venture');await tap('create');await tap('pick8');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name','试进度')
 await page.click('#accept');await tap('row0')
 await page.waitForFunction(()=>qaGame.ui.screen==='play')
 let release
 const blocked=new Promise(resolve=>{release=resolve})
 await page.route('**/public/land08.webp*',async r=>{await blocked;await r.continue()})
 await page.evaluate(()=>{
  const ui=qaGame.ui,draw=ui.loading
  window.samples=[]
  ui.loading=function(){
   if(samples.at(-1)!==this.loadPercent)samples.push(this.loadPercent)
   return draw.call(this)
  }
  qaGame.send({op:'travel',zone:8})
 })
 try{
  await page.waitForFunction(()=>samples.at(-1)>30)
  assert(await page.evaluate(()=>qaGame.ui.screen==='loading'&&samples.at(-1)<95))
  if(process.env.LOAD_CAPTURE)await page.screenshot({path:process.env.LOAD_CAPTURE})
 }finally{release()}
 await page.waitForFunction(()=>qaGame.ui.screen==='play'&&qaGame.frame.zone===8)
 const values=await page.evaluate(()=>samples)
 assert.equal(values.at(-1),100)
 assert.deepEqual(values,[...values].sort((a,b)=>a-b))
 assert.deepEqual(c.errors,[])
 console.log('PASS mobile loading, delayed map, town ready',values)
}finally{await browser.close();await host.close()}
