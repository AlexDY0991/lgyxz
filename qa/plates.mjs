// Large-map plates in the browser: a 3 x 3 tiled map streams only the tiles
// near the camera (at most six in memory), binds the four in view, falls back
// to the overview for a missing tile, clamps the camera to the map's own size
// and picks the eight fires nearest the view. A single-plate map is unchanged.
import '../src/lands.js'
import {zones} from '../src/world.js'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
const code=(await build({entryPoints:['qa/plates-stage.js'],bundle:true,format:'iife',write:false,minify:true,charset:'utf8'})).outputFiles[0].text
const url=name=>'data:image/webp;base64,'+readFileSync('public/'+name+'.webp').toString('base64')
const files={map98:url('map01'),land01:url('land01'),map01:url('map01')}
for(const k of ['map30','land30_2_1','land30_3_1'])files[k]=url(k)
for(let i=0;i<4;i++)files['surface'+i]=url('surface'+i)
// Tile (c,r) borrows plate 1 + c + 3r; tile 2,2 is left out on purpose.
for(let r=0;r<3;r++)for(let c=0;c<3;c++)if(c+r<4)files['land98_'+c+'_'+r]=url('land'+String(1+c+3*r).padStart(2,'0'))
mkdirSync('build',{recursive:true})
writeFileSync('build/plates-test.html',`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="stage" style="position:fixed;inset:0;width:100vw;height:100vh"></canvas><canvas id="weather" style="position:fixed;inset:0;width:100vw;height:100vh"></canvas>
<script>globalThis.CHIME_FILES=${JSON.stringify(files)}</script><script>${code.replace(/<\/script/gi,'<\\/script')}</script>`)
const browser=await chromium.launch(process.env.BROWSER_BIN?{executablePath:process.env.BROWSER_BIN}:{})
const page=await browser.newPage({viewport:{width:1280,height:720}})
// Missing files (the left-out tile, model bodies) only log; script errors fail.
const errors=[],asked={};page.on('pageerror',e=>errors.push(e.message))
page.on('request',q=>{const n=q.url().match(/land98_\d_\d/)?.[0];if(n)asked[n]=(asked[n]||0)+1})
await page.goto('file://'+process.cwd()+'/build/plates-test.html');await page.waitForFunction(()=>document.title==='ready')
const fail=m=>{throw new Error(m)},run=(f,...a)=>page.evaluate(f,...a)
const state=()=>run(()=>plates.state())
const shot=process.argv.includes('--shots')
// Single plate: one tile, always bound, camera inside 900 x 600.
await run(()=>plates.zone('small',880,590))
let s=await state()
if(s.big||s.window.join()!=='0,0,1,1'||s.have.join()!=='1,0,0,0'||!s.image||s.tiles.length)fail('single plate changed '+JSON.stringify(s))
if(s.x+1280/s.scale>900.5||s.y+720/s.scale>600.5)fail('single plate camera off the map '+JSON.stringify(s))
// Large map, top-left corner: overview first, then the tile underfoot.
await run(()=>plates.zone('big',100,100))
s=await state()
if(!s.big||!s.overview||s.size.join()!=='2700,1800')fail('large map not set '+JSON.stringify(s))
await run(()=>plates.settle());s=await state()
if(s.window.slice(0,2).join()!=='0,0'||!s.have[0])fail('first tile not bound '+JSON.stringify(s))
if(shot)await page.screenshot({path:'build/plates-a.jpg',quality:80})
// Walk across the map: never more than six tiles, the four nearest bound.
let most=0
for(const [x,y] of [[800,500],[1350,900],[1800,300],[2600,600],[1350,1700],[200,1700],[2650,1750]]){
 await run(([x,y])=>plates.go(x,y),[x,y]);await run(()=>plates.settle())
 s=await state();most=Math.max(most,s.tiles.length)
 if(s.tiles.length>6)fail('too many tiles at '+x+','+y+' '+JSON.stringify(s))
 const vw=1280/s.scale,vh=720/s.scale,cx=s.x+vw/2,cy=s.y+vh/2
 const c0=Math.min(1,Math.max(0,Math.floor(cx/900-.5))),r0=Math.min(1,Math.max(0,Math.floor(cy/600-.5)))
 if(s.window[0]!==c0||s.window[1]!==r0)fail('wrong window at '+x+','+y+' '+JSON.stringify(s))
 if(s.x<-.5||s.y<-.5||s.x+vw>2700.5||s.y+vh>1800.5)fail('camera off the map '+JSON.stringify(s))
 // Every tile the view touches is in the window, and bound unless missing.
 for(let r=Math.floor(s.y/600);r<=Math.floor((s.y+vh-.01)/600);r++)for(let c=Math.floor(s.x/900);c<=Math.floor((s.x+vw-.01)/900);c++){
  const i=(c-c0)+2*(r-r0)
  if(i<0||i>3)fail('view outside window '+JSON.stringify(s))
  if(c+r<4&&!s.have[i])fail('tile '+c+','+r+' not bound at '+x+','+y+' '+JSON.stringify(s))
  if(c+r>=4&&s.have[i])fail('missing tile bound '+JSON.stringify(s))
 }
 if(shot)await page.screenshot({path:`build/plates-${x}-${y}.jpg`,quality:80})
}
if(s.x+1280/s.scale<2699||s.y+720/s.scale<1799)fail('camera did not reach the far corner '+JSON.stringify(s))
if(!s.tiles.includes('2,2!'))fail('missing tile not marked '+JSON.stringify(s))
// Eight nearest fires: at the far corner the first ones are out.
if(s.fires.length!==8||s.fires.includes(200))fail('fires not nearest '+JSON.stringify(s.fires))
// Back to an ordinary map: tiles freed.
await run(()=>plates.zone('small',450,300));s=await state()
if(s.tiles.length||s.big||!s.have[0])fail('tiles left after leaving '+JSON.stringify(s))
if(asked.land98_2_2>3)fail('missing tile asked '+asked.land98_2_2+' times')
// Real field layers must load the same HD tiles as the map the grid describes.
for(const id of [1,112,113]){
 if(id===112){
  await page.setViewportSize({width:844,height:390})
  await run(()=>plates.resize())
 }
 await run(z=>plates.zone(z,2660,764),zones[id])
 await run(()=>plates.settle(10000))
 s=await state()
 if(!s.overview||!s.planks||!s.tiles.includes('2,1')||!s.have.some(Boolean))fail('field '+id+' '+JSON.stringify(s))
 if(shot)await page.screenshot({path:`build/field-${id}.jpg`,quality:90})
}
console.log('Field: desktop and phone viewports, all three layers load the mine road tiles and planks')
if(errors.length)fail('page errors: '+errors.join(' | '))
await browser.close()
console.log('Plates: single plate unchanged; 3×3 map streams ≤'+most+' tiles, binds the view, overview for a missing tile, camera clamp, nearest fires PASS')
