import {launch,execGame} from './browser.mjs'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {Playbill,reels,decks} from '../src/playbill.js'
import {masteryOpen} from '../src/core.js'
for(const key of reels){
 const d=new Playbill(key),events=[]
 while(d.time<d.duration)events.push(...d.advance(1/30).events)
 // A second kit still wears the pictures of the first: its events carry that key.
 const art=key.replace(/^K(?!08)/,'H')
 if(key.endsWith('P'))assert.ok(events.some(e=>e.type==='number'||e.key===key),key)
 else assert.ok(events.some(e=>e.type==='cast'&&e.key===art),key)
}
const game=process.argv[2]||pathToFileURL(resolve('build/龙哥英雄传-直接游玩.html')).href
const browser=await launch()
try{
 const {page,press,test,click,w,h,errors,data}=await execGame(browser,game+(game.includes('?')?'&':'?')+'qa#demo=H01R')
 await test('reel',1750)
 await press('Space')
 await press('ArrowRight')
 if(masteryOpen){assert.ok(page.url().endsWith('H01X'));await press('ArrowRight')}
 assert.ok(page.url().endsWith('K01P'));await press('ArrowLeft');await press('2')
 assert.ok(page.url().includes('#demo=H02'))
 const at=()=>new URL(page.url()).hash.slice(6),before=(k,n=1)=>reels[(reels.indexOf(k)+reels.length-n)%reels.length]
 await press('8');const eight=at();assert.ok(decks[7].includes(eight),eight);await press('ArrowLeft');assert.equal(at(),before(eight));await press('ArrowLeft')
 await test('reel2',710)
 assert.equal(at(),before(eight,2))
 await press('x')
 await press('h');await press('h')
 // Rehearsals are opened by deep link. Test the current selector.
 const gap=Math.min((h-283)/decks.length,69)
 await click(83,111+gap*1.5)
 await test('reelBasket',720)
 assert.ok(decks.find(l=>l.includes('H02R')).includes(at()),at())
 await click(83,111+gap*(decks.length-1.5))
 await test('moonReel',850)
 assert.ok(decks.find(l=>l.includes('H13R')).includes(at()),at())
 await press('Escape')
 await test('reelHome')
 assert.equal(await data(),null);assert.equal(await data('trial'),null)
 // In, pick the first hero, name them; then the prologue, which its skip button puts away.
 await press('Enter');await press('Enter')
 await page.locator('#hero-name').fill('演武归来');await press('Enter')
 await page.waitForFunction(()=>!!qaGame.episode&&!qaGame.loading,null,{timeout:60000}).then(()=>page.evaluate(()=>qaGame.finishStory()))
 await page.waitForFunction(()=>qaGame.ui.inGame&&!qaGame.episode&&!qaGame.loading,null,{timeout:60000})
 await test('afterReel',1300)
 assert.equal((await data()).hero,1)
 assert.deepEqual(errors,[])
 console.log('PASS '+reels.length+' rehearsals / keyboard / mouse / save isolation / return to campaign')
}finally{await browser.close()}
