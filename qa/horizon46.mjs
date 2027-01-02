// Run after building the offline game. Use real mouse events and the game's controls.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {addItem,touch} from '../src/loot.js'
import {seedRng} from '../src/core.js'
const field=!!process.env.FIELD
const [out='build/hud',device='pc',lang='en']=process.argv.slice(2),phone=device==='phone',frames=process.env.REEL
mkdirSync(out,{recursive:true})
if(frames)mkdirSync(frames,{recursive:true})
const browser=await launch()
let page,frame=0
try{
 const mage=!!process.env.FOLIO_MAGE,p=geared(mage?8:12,20,4,6,5),rng=seedRng(27)
 Object.assign(p,{name:lang==='zh'?mage?'温雪':'裴燃':'Rhiannon',gold:17380,bless:14,soul:5,stone:9,ore1:18,pos:field?{zone:1,x:1700,y:2170}:{zone:8,x:450,y:350}})
 ;[0,2,1,4,3,5,6].forEach((s,i)=>addItem(p,i<2?4:2+i%3,s,-1,rng,15))
 touch(p)
 const setup="window.LONGGE_MOBILE="+phone+";"+Object.entries({hero0:p,lang,config:{quality:'low',sound:false,hints:false}}).map(([k,v])=>'localStorage.setItem("longge.chimes.v3.'+k+'",JSON.stringify('+JSON.stringify(v)+'))').join(';')
 const c=await execGame(browser,pathToFileURL('build/龙哥英雄传-直接游玩.html').href+'?qa',phone?852:1440,phone?393:810,setup)
 page=c.page;page.setDefaultTimeout(60000)
 const wait=ms=>page.waitForTimeout(ms)
 const ready=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:8000})
 const point=async id=>{
  await ready(id)
  return page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
 }
 const click=async(id,button='left')=>{await page.mouse.click(...await point(id),{button});await wait(220)}
 const snap=async(name,n=14)=>{
  await wait(300)
  await page.evaluate(()=>Promise.all(Object.values(qaGame.ui.media.loading)))
  await wait(180)
  const buf=await page.screenshot({type:'jpeg',quality:95,path:out+'/'+device+'-'+lang+'-'+name+'.jpg'})
  if(frames)for(let i=0;i<n;i++)writeFileSync(frames+'/'+String(frame++).padStart(4,'0')+'.jpg',buf)
 }
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 assert(await page.evaluate(()=>!!qaGame.vault.heroes[0]))
 await page.evaluate(()=>qaGame.enter(0))
 await page.waitForFunction(()=>!qaGame.loading&&qaGame.ui.inGame)

 // Keep one world frame behind the menu shots on software WebGL. FIELD
 // exercises the live renderer and sends a real keyboard cast.
 await page.evaluate(field=>{const a=qaGame;a.ui.close();if(!field)a.engine.draw=()=>{}},field)
 await ready(phone?'touch-bag':'cast0')
 if(field){
  await page.waitForFunction(()=>qaGame.frame.zone===1)
  await page.mouse.move(720,290)
  await page.keyboard.press('q')
  await page.waitForFunction(()=>{const f=qaGame.frame;return f.me.cd[f.me.book[0]]>f.t})
  for(let i=0;i<12;i++){
   await page.screenshot({type:'jpeg',quality:93,path:out+'/cast-'+String(i).padStart(2,'0')+'.jpg'})
  }
  await snap('field',14)
 }else await snap('arrival',20)
 await page.waitForFunction(()=>qaGame.ui.time-qaGame.ui.startTime>4.3)
 await snap('hud',22)
 await page.evaluate(()=>document.fonts.ready.then(()=>true))
 if(lang==='en'){
  const fonts=await page.evaluate(()=>[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family))
  assert(fonts.includes('LonggeStory')&&fonts.includes('Cinzel'),fonts.join(','))
 }
 if(!field)for(const id of ['objective','minimap',phone?'touch-skills':'cast3']){
  const [x,y]=await point(id)
  assert.equal(await page.evaluate(([x,y])=>{const v=qaGame.ui;return v.hit(x/v.scale,y/v.scale)?.id},[x,y]),id)
 }
 if(field){
  assert.deepEqual(c.errors,[])
  console.log('PASS field, live keyboard cast and cooldown')
 }else{
  if(!phone){
   // The roster moved to Backquote upstream. Tab must reach the
   // targeting handler in both directions even on a map without foes.
   await page.evaluate(()=>{
    const a=qaGame,cycle=a.cycleTarget.bind(a)
    window.cycles=[]
    a.cycleTarget=dir=>{cycles.push(dir);cycle(dir)}
   })
   await page.keyboard.press('Tab')
   await page.keyboard.press('Shift+Tab')
   assert.deepEqual(await page.evaluate(()=>window.cycles),[1,-1])
   await page.keyboard.down('Backquote')
   assert(await page.evaluate(()=>qaGame.ui.tab))
   await page.keyboard.up('Backquote')
   assert(!await page.evaluate(()=>qaGame.ui.tab))
   if(frames)for(let i=0;i<3;i++){
    await page.mouse.move(...await point('cast'+i))
    await snap('skill'+i,11)
   }
   await page.mouse.move(...await point('cast3'))
   await snap('skill',20)
   await page.mouse.move(70,320)
  }
  if(phone)await click('touch-bag')
  else await page.keyboard.press('b')
  await ready('sortPack')
  await snap('bag')
  if(phone)await click('armory0')
  else await page.keyboard.press('c')
  await ready('statarm')
  if(!phone)await page.mouse.move(650,360)
  await snap('hero',21)
  if(phone)await click('stathaste')
  else await page.mouse.move(...await point('stathaste'))
  await snap('cooldown')
  assert.deepEqual(c.errors,[])
  console.log('PASS',device,lang,frame,'frames')
 }
}finally{await browser.close()}
