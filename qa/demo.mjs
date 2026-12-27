import {launch,execGame} from './browser.mjs'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {Playbill,reels,decks} from '../src/playbill.js'
import {masteryOpen} from '../src/core.js'
for(const key of reels){
 const d=new Playbill(key),events=[]
 while(d.time<d.duration)events.push(...d.advance(1/30).events)
 if(key.endsWith('P'))assert.ok(events.some(e=>e.type==='number'),key)
 else assert.ok(events.some(e=>e.type==='cast'&&e.key===key),key)
}
const game=process.argv[2]||pathToFileURL(resolve('build/龙哥英雄传-直接游玩.html')).href
const browser=await launch()
try{
 const {page,press,test,click,w,h,errors,data}=await execGame(browser,game+(game.includes('?')?'&':'?')+'qa#demo=H01R')
 await test('reel',1750)
 await press('Space')
 await press('ArrowRight')
 if(masteryOpen){assert.ok(page.url().endsWith('H01X'));await press('ArrowRight')}
 assert.ok(page.url().endsWith('H02P'))
 await press('8');await press('ArrowLeft')
 if(masteryOpen){assert.ok(page.url().endsWith('H09X'));await press('ArrowLeft')}
 await test('reel2',710)
 assert.ok(page.url().endsWith('H09R'))
 await press('x')
 await press('h');await press('h')
 // Rehearsals are opened by deep link. Test the current selector.
 const gap=Math.min((h-283)/decks.length,69)
 await click(83,111+gap*1.5)
 await test('reelBasket',720)
 assert.ok(page.url().endsWith('H02R'))
 await click(83,111+gap*(decks.length-1.5))
 await test('moonReel',850)
 assert.ok(page.url().endsWith('H13R'))
 await press('Escape')
 await test('reelHome')
 assert.equal(await data(),null);assert.equal(await data('trial'),null)
 await press('Enter');await press('Enter');await press('Enter')
 await page.locator('#hero-name').fill('演武归来');await press('Enter');await press('Enter')
 await page.waitForFunction(()=>qaGame.demo?.phase==='cast'&&!qaGame.loading,null,{timeout:60000})
 await press('Escape')
 await page.waitForFunction(()=>qaGame.ui.inGame,null,{timeout:60000})
 await test('afterReel',1300)
 assert.equal((await data()).hero,1)
 assert.deepEqual(errors,[])
 console.log('PASS '+reels.length+' rehearsals / keyboard / mouse / save isolation / return to campaign')
}finally{await browser.close()}
