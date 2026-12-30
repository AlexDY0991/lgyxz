/** The wide pictures of the story page (public/tale1..15.webp), taken in the
 * real game: node tools/talepics.mjs [part ...] after a build. The hand of the
 * tests plays each chapter up to a second; the screen's own drawing is left out. */
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import esbuild from 'esbuild'
import {launch} from '../qa/browser.mjs'
/** part: chapter, hero, second, then the middle and width of the cut on an 852 x 393 screen;
 * 'talk' goes on to where somebody speaks beside a foe. */
const SHOTS={1:['opening',1,100,470,165,560],2:['bells',1,47,470,190,560],3:['eighth',10,120,280,205,560],4:['morning',9,60,430,150,700],5:['lamp',12,40,390,190,600],
 6:['shore',7,95,300,185,600],7:['whale',10,8,560,190,800],8:['town',12,80,430,205,560],9:['stones',7,40,560,275,600],10:['last',1,72,440,205,820],
 11:['dusk',1,50,470,190,600],12:['inn',7,51,440,150,620],13:['mute',9,31,470,190,520],14:['market',12,12,470,140,560],15:['sands',1,35,400,160,640]}
const code=esbuild.buildSync({entryPoints:['qa/tale-hand.mjs'],bundle:true,format:'iife',globalName:'Hand',write:false}).outputFiles[0].text
const parts=process.argv.slice(2).map(Number),out=process.env.OUT||'public',b=await launch()
await Promise.all((parts.length?parts:Object.keys(SHOTS)).map(async part=>{
 const [id,hero,t,cx,cy,width,talk]=SHOTS[part],height=width*3/8,ctx=await b.newContext({viewport:{width:852,height:393},deviceScaleFactor:1.5,isMobile:true,hasTouch:true})
 await ctx.addInitScript(`localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',saver:false}))`)
 const page=await ctx.newPage();page.setDefaultTimeout(90000)
 await page.goto(pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa');await page.waitForFunction(()=>qaGame.ui.screen==='home')
 await page.evaluate(c=>{(0,eval)(c+';globalThis.Hand=Hand')},code)
 await page.evaluate(([id,h])=>{qaGame.story(id,{hero:h,name:'Rowan',slot:0})},[id,hero]);await page.waitForFunction(()=>qaGame.episode&&!qaGame.loading)
 await page.evaluate(([t,talk])=>{const e=qaGame.episode;let n=globalThis.N||0;for(;(e.time<t||talk&&!(e.lines&&e.g.mobs.length))&&!e.ending;n++){Hand.hand(e,n);e.tick();e.flush()}globalThis.N=n},[t,talk])
 await page.waitForFunction(()=>!qaGame.loading);await page.waitForTimeout(1500)
 await page.evaluate(()=>{for(const c of document.querySelectorAll('canvas'))if(c.getContext('2d'))c.style.opacity=0});await page.waitForTimeout(80)
 const shot=await page.screenshot({clip:{x:Math.max(0,cx-width/2),y:Math.max(0,cy-height/2),width,height}})
 const webp=await page.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();const c=Object.assign(document.createElement('canvas'),{width:640,height:240});c.getContext('2d').drawImage(i,0,0,640,240);return c.toDataURL('image/webp',.8)},'data:image/png;base64,'+shot.toString('base64'))
 fs.writeFileSync(`${out}/tale${part}.webp`,Buffer.from(webp.split(',')[1],'base64'))
 await ctx.close()
}))
await b.close()
