/** The films of the islands (src/films/isles.js) and of the snow and the desert
 * (src/films/bells.js): each plays by itself the first time, never twice, those
 * after a last fight only when the dice are done. Played offline with ?isles
 * while those levels are closed.
 *   node qa/tales.mjs [folder for screenshots] */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {ebb,watch,keeper,dawn} from '../src/films/isles.js'
import * as later from '../src/films/bells.js'
import {LEVEL_CAP} from '../src/core.js'
const reels={ebb,watch,keeper,dawn,...later}
assert.equal(Object.keys(reels).length,12)
for(const [name,r] of Object.entries(reels)){
 let end=0;for(const s of r.shots){assert.ok(s.at<=end+.02,name+': a gap before '+s.at);end=Math.max(end,s.at+s.len)}
 assert.ok(Math.abs(end-r.length)<.05&&r.length<30,name+' ends at '+end)
 let last=0;for(const c of r.captions){assert.ok(c.at>=last-.01,name+': two lines at once, '+c.text);last=c.at+c.len;assert.ok(last<=r.length+.01,c.text);assert.ok([...c.text].length<=14,c.text);assert.ok(c.len>=1.5,'too short to read: '+c.text)}
 // Who the keeper is stays unsaid until level 60.
 assert.ok(!r.captions.some(c=>/龙哥|龙骁|未来|多年以后/.test(c.text+(c.by||''))),name)
}
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
try{
 const errors=[],ctx=await browser.newContext({viewport:{width:852,height:393},isMobile:true,hasTouch:true}),page=await ctx.newPage(),shots=process.argv[2]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text())});await page.addInitScript(()=>{globalThis.LONGGE_OFFLINE=true})
 const open=async q=>{await page.goto(host.url+'/?qa'+q);await page.waitForFunction(()=>window.qaGame?.ui.areas.some(a=>a.id==='venture'),null,{timeout:20000})}
 const tap=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:15000})
  const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
  await page.touchscreen.tap(x,y);await page.waitForTimeout(300)
 }
 const playing=z=>page.waitForFunction(z=>qaGame.ui.screen==='play'&&!qaGame.loading&&!qaGame.watching&&qaGame.frame?.zone===z,z,{timeout:20000}).catch(async e=>{throw Error("not in "+z+": "+JSON.stringify(await page.evaluate(()=>[qaGame.ui.screen,qaGame.loading,qaGame.watching,qaGame.frame?.zone,qaGame.film]))+e.message)})
 // The film is on: its own name, no play button, and out through the skip button.
 const shown=async(name,quit=true)=>{
  await page.locator('.cinema[aria-label="过场动画 '+reels[name].title+'"]').waitFor({timeout:30000})
  await page.waitForFunction(()=>document.querySelector('.cinema')&&!document.querySelector('.cinema p'),null,{timeout:45000})
  assert.equal(await page.locator('.cinema .begin').count(),0,name+' needs no tap')
  // It moves: a picture that stopped on its first black frame is no film.
  const look=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{const c=document.createElement('canvas');c.width=64;c.height=30;const g=c.getContext('2d');for(const l of document.querySelectorAll('.cinema canvas'))g.drawImage(l,0,0,64,30);r([...g.getImageData(0,0,64,30).data].reduce((a,b,i)=>i%4===3?a:a+b,0)/5760)})))
  let lit=0;for(let i=0;i<20&&lit<4;i++){await page.waitForTimeout(500);lit=Math.max(lit,await look())}
  assert.ok(lit>=4,name+' stays black: '+lit)
  if(shots){await page.waitForTimeout(3000);await page.screenshot({path:shots+'/game-'+name+'.png'})}
  if(quit){await page.locator('.cinema .skip').tap();await page.waitForFunction(()=>!qaGame.watching)}
 }
 const go=z=>page.evaluate(z=>{const w=qaGame.world,p=qaGame.actor;[43,47,56,60,63,67].includes(z)?w.begin([p],z,false):w.returnHome(p,z)},z)
 await open('&isles');await tap('venture');await tap('create');await tap('enter');await page.fill('#hero-name','看海');await page.tap('#accept')
 await page.waitForFunction(()=>qaGame.ui.screen==='roster');await tap('row0');await playing(1)
 assert.equal(await page.locator('.cinema').count(),0)
 await go(40);await shown('ebb');await playing(40)
 assert.deepEqual(await page.evaluate(()=>[qaGame.film,qaGame.bells.active,qaGame.bells.ctx.state]),['skipped',true,'running'],'the game has its sound back')
 await go(8);await playing(8);await go(40);await playing(40);assert.equal(await page.evaluate(()=>Object.keys(qaGame.told).join()),'ebb')
 await go(43);await shown('watch');await playing(43)
 await go(47);await shown('keeper');await playing(47)
 // Won: the film waits while dice are still rolling, then it plays.
 await page.evaluate(()=>{const g=qaGame.actor.scene,q=qaGame.receive.bind(qaGame);window.dice=true;const d=qaGame.actor.data;window.piece=[...Object.values(d.gear||{}),...(d.bag||[])].find(t=>t?.slot!==undefined||t?.uid);qaGame.receive=f=>{if(window.dice)f.rolls=[{id:1,left:9,item:window.piece,count:0,total:2}];q(f)};g.players.forEach(p=>{p.hp=p.mhp});g.summon(qaGame.actor);g.boss.hp=0;g.boss.dead=true;g.victory();g.clear=true})
 assert.ok(await page.evaluate(()=>!!window.piece));await page.waitForFunction(()=>qaGame.frame.clear&&qaGame.coda);await page.waitForTimeout(3600);assert.equal(await page.evaluate(()=>!!qaGame.watching),false,'dice first')
 await page.evaluate(()=>{window.dice=false});await shown('dawn');await playing(47)
 assert.deepEqual(await page.evaluate(()=>Object.keys(qaGame.told).sort()),['dawn','ebb','keeper','watch'])
 // A look round with ?isles does not use up the real first time.
 assert.deepEqual(await page.evaluate(()=>['ebb','watch','keeper','dawn','snow','eighth'].map(k=>qaGame.vault.get(k))),Array(6).fill(null))
 // Leaving before the dice are done: the film plays on the way out.
 await page.evaluate(()=>{delete qaGame.told.dawn;qaGame.coda=performance.now()+1e6});await go(8);await shown('dawn');await playing(8)
 // The snow and the desert: on arrival, before each last fight, and after the two keepers.
 for(const [z,name] of [[52,'snow'],[56,'inn'],[60,'mute'],[53,'dune'],[63,'peddler'],[67,'sands']]){await go(z);await shown(name);await playing(z)}
 for(const [z,name] of [[60,'thaw'],[67,'eighth']]){
  await go(8);await playing(8);await go(z);await playing(z);assert.equal(await page.locator('.cinema').count(),0,'not twice')
  await page.evaluate(()=>{const g=qaGame.actor.scene;g.clear=true});await shown(name);await playing(z)
 }
 assert.equal(await page.evaluate(()=>Object.keys(qaGame.told).length),12)
 await open('&film=keeper');await page.locator('.cinema[aria-label="过场动画 第八守钟人"] .begin').waitFor({timeout:30000});await page.locator('.cinema .skip').tap()
 if(LEVEL_CAP<30){const {ui}=await page.evaluate(()=>({ui:qaGame.scout}));assert.equal(ui,false)}
 assert.deepEqual(errors,[]);console.log('PASS tales: twelve films, once each, after the dice, sound handed back')
}finally{await browser.close();await host.close()}
