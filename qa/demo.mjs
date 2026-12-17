import {launch,execGame} from './browser.mjs'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {Playbill,reels} from '../src/playbill.js'
for(const key of reels){
 const d=new Playbill(key),events=[]
 while(d.time<d.duration)events.push(...d.advance(1/30).events)
 if(key.endsWith('P'))assert.ok(events.some(e=>e.type==='number'),key)
 else assert.ok(events.some(e=>e.type==='cast'&&e.key===key),key)
}
const game=process.argv[2]||pathToFileURL(resolve('build/龙哥英雄传-直接游玩.html')).href
const browser=await launch()
try{
 const {page,press,test,click,w,h,errors,data}=await execGame(browser,game+'#demo=H01R')
 await test('reel',1750)
 await press('Space')
 await press('ArrowRight')
 assert.ok(page.url().endsWith('H02P'))
 await press('8');await press('ArrowLeft')
 await test('reel2',710)
 assert.ok(page.url().endsWith('H07R'))
 await press('x')
 await press('h');await press('h')
 await press('Escape')
 await test('reelHome')
 assert.equal(await data(),null);assert.equal(await data('trial'),null)
 await click(Math.max(343,(w-Math.min(w,h*2.17))/2+.245*Math.min(w,h*2.17)),h*.333+Math.min(193,h*.227)+165)
 await test('entered',1190)
 assert.ok(page.url().endsWith('H01R'))
 await click(83,111+Math.min((h-283)/8,69)+21)
 await test('reelBasket',720)
 assert.ok(page.url().endsWith('H02R'))
 await press('Escape')
 assert.equal(await data(),null);assert.equal(await data('trial'),null)
 await press('Enter');await press('Enter')
 await test('afterReel',1300)
 assert.ok((await data()).hero===1)
 assert.deepEqual(errors,[])
 console.log('PASS 43 rehearsals / keyboard / mouse / save isolation / return to campaign')
}finally{await browser.close()}
