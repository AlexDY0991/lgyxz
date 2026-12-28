/** The Christmas harbour: on and off by Beijing's calendar, only at the port,
 * and nothing about the ground people walk on changes.
 * "node qa/season.mjs browser" also looks at the drawn scene. */
import {strict as assert} from 'node:assert'
import {existsSync} from 'node:fs'
import {isWinter,wintry,winter,forceWinter} from '../src/season.js'
import {Game} from '../src/game.js'
import {geared} from './runs.mjs'
import {zones} from '../src/world.js'

const at=s=>Date.parse(s+'+08:00')
for(const [when,on] of [['2026-12-22T23:59:59',false],['2026-12-23T00:00:00',true],['2026-12-25T12:00:00',true],['2026-12-28T23:59:59',true],['2026-12-29T00:00:00',false],['2026-12-31T00:00:00',false],['2027-12-25T12:00:00',false]])assert.equal(isWinter(at(when)),on,when)
assert(wintry(8,at('2026-12-25T12:00:00'))&&!wintry(1,at('2026-12-25T12:00:00')))
assert(existsSync(new URL('../public/snow08.webp',import.meta.url)))

const old=zones[8].points.find(b=>b.id==='fountain')
for(const on of [true,false]){
 forceWinter(on)
 const w=new Game({online:true}),p=w.join(geared(1,20,2,3))
 w.send(p,{op:'travel',zone:8});for(let i=0;i<40;i++)w.tick()
 assert.equal(p.scene.z.id,8)
 const b=p.scene.point('fountain'),seen=()=>w.snapshot(p).points.find(q=>q.id==='fountain').name
 assert.equal(seen(),on?winter.name:old.name)
 p.x=b.x;p.y=b.y+4;p.mail.length=0;w.send(p,{op:'use',id:'fountain'});for(let i=0;i<20;i++)w.tick()
 const story=[...p.mail,...w.snapshot(p).mail||[]].find(m=>m.kind==='story')
 assert.equal(story?.text,on?winter.text:old.value)
 // The handbook keeps the sundial's own page either way.
 assert(p.data.seen.includes('fountain'))
}
forceWinter(null)
if(process.argv.includes('browser')){
 const [{build},{chromium},{readFileSync}]=await Promise.all([import('esbuild'),import('playwright'),import('node:fs')])
 const entry=`import {Theatre} from './src/terrain.js';import {zones} from './src/world.js';import {forceWinter} from './src/season.js'
 globalThis.look=async on=>{
  forceWinter(on);const make=()=>document.createElement('canvas'),e=new Theatre(make(),make());e.resize(852,393,1,'high')
  const f={t:1,units:[],me:{id:1,x:334,y:392,a:0},points:zones[8].points,fields:[],threats:[],drops:[],peers:[]},out=[]
  for(const id of [8,3,8]){const at={x:334,y:392};await e.setZone(zones[id],at);e.draw(f,at,.016,true);out.push([!!e.yule,e.u.yule.value,e.scene.children.length,e.gpu.info.memory.geometries])}
  return out
 }`
 const code=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'iife',write:false,minify:true,charset:'utf8'})).outputFiles[0].text
 const files={};for(const n of ['snow08','land08','land03','surface0','surface1','surface2','surface3',...Array.from({length:8},(_,i)=>'npc'+(i+1))])files[n]='data:image/webp;base64,'+readFileSync('public/'+n+'.webp').toString('base64')
 const browser=await chromium.launch({executablePath:process.env.BROWSER_BIN||undefined,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage(),bad=[]
  page.on('pageerror',e=>bad.push(e.message));page.on('console',m=>{if(m.type()==='error')bad.push(m.text())})
  await page.setContent('<!doctype html>');await page.addScriptTag({content:'globalThis.CHIME_FILES='+JSON.stringify(files)});await page.addScriptTag({content:code})
  const on=await page.evaluate(()=>look(true)),off=await page.evaluate(()=>look(false))
  assert.deepEqual(on.map(a=>a.slice(0,2)),[[true,1],[false,0],[true,1]]);assert.deepEqual(off.map(a=>a.slice(0,2)),[[false,0],[false,0],[false,0]])
  // Leaving takes everything down; coming back puts up one set, not two.
  assert.equal(on[0][2],on[2][2]);assert(on[2][3]-on[0][3]<=off[2][3]-off[0][3],'geometry left behind '+on+' / '+off)
  assert.equal(off[0][2],on[0][2]-1)
  assert.deepEqual(bad,[])
 }finally{await browser.close()}
}
console.log('PASS winter: 23-28 December in Beijing, only the port, words, scene on and off')
