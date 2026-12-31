/** 单件 +7、+8、+9 的光: the numbers, then (with a folder) pictures of the bag,
 * the character page, the wardrobe and heroes in the field.
 *   node qa/radiance.mjs [folder [phone|desk [zh|en]]] */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {edges,edgeOf,edgeStep,EDGE} from '../src/radiance.js'
import {Game} from '../src/game.js'
import {seedRng} from '../src/core.js'
import {touch} from '../src/loot.js'
import {geared} from './runs.mjs'
const [out,kind='phone',lang='zh']=process.argv.slice(2),phone=kind==='phone'
assert.deepEqual([0,6,7,8,9,12].map(edgeStep),[0,0,1,2,3,3])
const wear=(d,ups)=>{d.equip.forEach((u,i)=>{d.bag.find(t=>t.uid===u).up=ups[i]});touch(d);return d}
{
 const w=new Game({rng:seedRng(3),online:true}),p=w.join(wear(geared(1,30,3,6),[7,6,9,0,8,9,9])),q=w.join(geared(9,30,3,6)),seen=()=>w.snapshot(q).units.find(u=>u.id===p.id)
 w.tick();const e=seen().edge;assert.deepEqual([0,1,2,3,4].map(i=>edgeOf(e,i)),[1,0,3,0,2]);assert.equal(e,edges(p.data.up));assert.equal(seen().glow,undefined)
 assert.equal(w.snapshot(p).units.find(u=>u.id===q.id).edge,undefined)
 const off=p.data.equip[0];p.data.equip[0]=0;touch(p.data);assert.equal(edgeOf(seen().edge,0),0);p.data.equip[0]=off
 // Rings and amulets alone never light a body.
 wear(p.data,[6,6,6,6,6,9,9]);assert.equal(seen().edge,undefined)
}
console.log('PASS each raised piece is told to everybody, and only the raised ones')
if(out){
 const {launch,execGame}=await import('./browser.mjs'),{startHost}=await import('../server.mjs')
 fs.mkdirSync(out,{recursive:true})
 const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch(),errors=[]
 try{
  const shot=async(hero,ups,name,pages)=>{
   const d=wear(geared(hero,34,4,3,hero),ups);d.name='Aurelia'
   const c=await execGame(browser,host.url+'/?qa',phone?852:1366,phone?393:768,(phone?'window.LONGGE_MOBILE=true;':'')+"localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false}));localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(d)+'))')
   const {page}=c;page.setDefaultTimeout(50000);errors.push(c.errors)
   await page.waitForFunction(()=>qaGame.ui.screen==='home');await page.evaluate(()=>qaGame.enter(0))
   await page.waitForFunction(id=>!qaGame.loading&&qaGame.ui.inGame&&qaGame.engine.actors.get(qaGame.frame?.me?.id)?.painted,null)
   const snap=n=>page.screenshot({path:`${out}/${kind}-${lang}-${name}-${n}.jpg`,type:'jpeg',quality:92})
   await page.waitForTimeout(1200)
   if(pages.includes('field'))await snap('field')
   if(pages.includes('sheet')){await page.evaluate(()=>qaGame.ui.open('sheet'));await page.waitForTimeout(2500);await snap('sheet')}
   if(pages.includes('bag')){await page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('bag')});await page.waitForTimeout(1500);await snap('bag')}
   if(pages.includes('outfit')){await page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('outfit')});await page.waitForTimeout(3000);await snap('outfit')}
   await page.context().close()
  }
  // The three steps side by side, four heroes to a sheet, at a close and at the usual distance.
  const line=async ids=>{
   const {page,errors:e}=await execGame(browser,host.url+'/?qa#demo=H01R',852,392,"window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false}))");errors.push(e)
   await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
   const jpg=await page.evaluate(async ids=>{
    const a=qaGame,e=a.engine,f=a.demo.advance(0),x=1700,y=2190,stage=document.getElementById('stage'),c=document.createElement('canvas'),g=c.getContext('2d')
    a.drawing=false;e.shake=false;e.detail.hideNames=e.detail.hidden=true;await e.setZone(a.demo.world.scene(1).z,{x,y})
    for(let i=0;i<80;i++){e.pan(x,y,0,0,0,true);if(e.tiles.get('land30_1_3')?.tex&&!e.loading)break;await new Promise(r=>setTimeout(r,60))}
    c.width=1240;c.height=392*ids.length;Object.assign(f,{zone:1,points:[],fields:[],threats:[],events:[]})
    for(const [n,id] of ids.entries()){
     f.units=[0,1,2,3].map(i=>({...f.me,model:id,kind:id,id:id*10+i,x:x+(i-1.5)*37,y,a:-.4,pose:'',speed:0,glow:0,edge:[0,1,2,3][i],livery:0,phase:0,name:''}));f.me=f.units[1]
     const focus={x,y:y-5};await e.settle(f,focus)
     for(let i=0;i<60&&!f.units.every(u=>e.actors.get(u.id)?.painted);i++){e.draw(f,{...focus,near:{...focus,zoom:3}},.12,true);await new Promise(r=>setTimeout(r,80))}
     for(let i=0;i<6;i++)e.draw(f,{...focus,near:{...focus,zoom:3}},.12,true)
     g.drawImage(stage,0,0,852,392,0,n*392,852,392);for(let i=0;i<3;i++)e.draw(f,focus,.12,true);g.drawImage(stage,232,0,388,392,852,n*392,388,392)
    }
    return c.toDataURL('image/jpeg',.92).split(',')[1]
   },ids)
   fs.writeFileSync(`${out}/steps-${ids.join('-')}.jpg`,Buffer.from(jpg,'base64'));await page.context().close()
  }
  if(process.env.LINE)await line(process.env.LINE.split(',').map(Number))
  const sets=process.env.LINE?{}:{mix:[1,[7,8,9,0,6,7,9],['field','sheet','bag','outfit']],bow:[9,[9,0,0,0,0,0,0],['field','sheet']],blade:[12,[8,8,8,8,8,8,8],['field','sheet']]}
  for(const [n,[h,ups,pages]] of Object.entries(sets))if(!process.env.ONLY||process.env.ONLY.includes(n))await shot(h,ups,n,pages)
  assert.deepEqual(errors.flat(),[]);console.log('PASS pictures without errors')
 }finally{await browser.close();await host.close()}
}
