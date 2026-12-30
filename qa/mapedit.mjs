// Map editor in the browser: shows a world.js map with the same walkable grid
// the server builds; drawing a wall cuts the grid and undo restores it; a pack
// dragged off the walkable ground is flagged; a new 2 × 2 large map is made,
// saved to a scratch folder and loads back into the game's own Grid.
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Grid} from '../src/nav.js'
import '../src/lands.js'
import {nav} from '../src/world.js'
const dir=mkdtempSync(join(tmpdir(),'maps-'))
const server=spawn(process.execPath,['tools/mapedit/serve.mjs','0'],{env:{...process.env,MAPS_DIR:dir},stdio:['ignore','pipe','inherit']})
const port=await new Promise((ok,no)=>{server.stdout.once('data',d=>ok(String(d).match(/localhost:(\d+)/)[1]));server.once('exit',no)})
process.on('exit',()=>server.kill())
const browser=await chromium.launch(process.env.BROWSER_BIN?{executablePath:process.env.BROWSER_BIN}:{})
const fail=m=>{throw new Error(m)}
try{
 const page=await browser.newPage({viewport:{width:1400,height:900}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const answers=[]
 page.on('dialog',d=>d.accept(answers.shift()??''))
 await page.goto('http://127.0.0.1:'+port+'/?map=1');await page.waitForFunction(()=>document.title==='地图编辑器')
 const ed=f=>page.evaluate(f),settle=()=>page.waitForTimeout(400)
 await settle()
 let count=await ed(()=>editor.grid.count)
 if(count!==nav(1).count)fail('grid '+count+' differs from the game '+nav(1).count)
 // Map point → page pixel.
 const at=async(x,y)=>{const v=await ed(()=>editor.view()),r=await page.locator('#view').boundingBox();return [r.x+(x-v.ox)*v.zoom,r.y+(y-v.oy)*v.zoom]}
 const click=async(x,y,o)=>{const [a,b]=await at(x,y);await page.mouse.click(a,b,o)}
 // A wall across the road near the first pack.
 await page.keyboard.press('3')
 // Coordinates come from the map itself, so redrawing it does not break this.
 const near=await ed(()=>editor.map.packs.find(p=>p.id==='first')),walls=await ed(()=>editor.map.block.length)
 for(const [x,y] of [[-60,-50],[60,-50],[60,50],[-60,50]])await click(near.x+x,near.y+y)
 await page.keyboard.press('Enter');await settle()
 const walled=await ed(()=>editor.grid.count)
 if(!(walled<count-100))fail('wall did not cut the grid '+walled+' vs '+count)
 if((await ed(()=>editor.offGround)).join()!=='first')fail('pack under the wall not flagged '+await ed(()=>editor.offGround))
 await page.keyboard.press('Control+z');await settle()
 if(await ed(()=>editor.grid.count)!==count||(await ed(()=>editor.map.block.length))!==walls)fail('undo did not restore the wall')
 // Drag a pack into the river: flagged.
 await page.keyboard.press('Escape');await ed(()=>editor.layer='packs')
 const pack=await ed(()=>editor.map.packs.find(p=>p.id==='bridge')),grid1=nav(1)
 let river=null
 for(let r=30;!river&&r<400;r+=10)for(let k=0;k<16&&!river;k++){
  const x=pack.x+Math.cos(k*Math.PI/8)*r,y=pack.y+Math.sin(k*Math.PI/8)*r
  if([[0,0],[25,0],[-25,0],[0,25],[0,-25]].every(([i,j])=>!grid1.open(x+i,y+j)))river=[x,y]
 }
 const [a,b]=await at(pack.x,pack.y),[c,d]=await at(...river)
 await page.mouse.move(a,b);await page.mouse.down();await page.mouse.move(c,d,{steps:6});await page.mouse.up();await settle()
 if(!(await ed(()=>editor.offGround)).includes('bridge'))fail('pack in the river not flagged')
 // A new 2 × 2 large map: draw a floor reaching east, a pack on it, save.
 // 'Not saved, switch anyway?', then id, columns, rows.
 answers.push('','31','2','2')
 await page.click('#new');await settle()
 if((await ed(()=>[editor.map.w,editor.map.h].join()))!=='1800,1200')fail('new map size')
 await page.keyboard.press('1')
 await page.keyboard.down('Shift');await click(800,560);await page.keyboard.up('Shift')
 for(const [x,y] of [[1600,560],[1600,640],[800,640]])await click(x,y)
 await page.keyboard.press('Enter')
 await ed(()=>editor.layer='packs');await click(1500,600);await settle()
 count=await ed(()=>editor.grid.count)
 if(await ed(()=>editor.offGround.length))fail('new pack flagged '+await ed(()=>JSON.stringify(editor.map.floors)))
 await page.keyboard.press('Control+s');await page.waitForFunction(()=>!editor.dirty)
 const saved=JSON.parse(readFileSync(join(dir,'field31.json'),'utf8'))
 const grid=new Grid(saved)
 if(saved.w!==1800||grid.count!==count||!grid.open(1500,600)||saved.packs.length!==1)fail('saved map differs '+JSON.stringify({w:saved.w,count:grid.count,packs:saved.packs.length}))
 // It is listed and opens again.
 await page.reload();await page.waitForFunction(()=>document.title==='地图编辑器')
 await ed(()=>editor.choose('file:field31.json'));await settle()
 if(await ed(()=>editor.map.packs.length)!==1)fail('reopened map lost its pack')
 if(process.argv.includes('--shot'))await page.screenshot({path:'build/mapedit.jpg',quality:85})
 if(errors.length)fail('page errors: '+errors.join(' | '))
 console.log('Map editor: same grid as the game, wall and undo, off-ground packs flagged, new large map saved and reopened PASS')
}finally{await browser.close();server.kill();rmSync(dir,{recursive:true,force:true})}
