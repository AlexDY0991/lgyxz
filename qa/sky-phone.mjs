/** 飞行挑战 on a phone, over a real server: walk up to 凌空, open the page, fly
 * with the thumb controls, read the place on the result page, come back to the
 * same spot, and be told when somebody calls. Then the controls on other screen
 * sizes, and the page on a computer and offline.
 *   node qa/sky-phone.mjs [--shots dir] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {launch} from './browser.mjs'
import {Guest,until} from './rooms.mjs'
import {zones} from '../src/world.js'

const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null
const real=Date.now;let ahead=0;Date.now=()=>real()+ahead
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch(),errors=[]
const post=zones[8].points.find(b=>b.value==='sky')
const helpers=page=>{
 page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const spot=id=>page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale,a.w*v.scale,a.h*v.scale]},id)
 return {spot,has:id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:12000}),
  say:(fn,arg,ms=30000)=>page.waitForFunction(fn,arg,{timeout:ms}),
  game:()=>page.frames().find(f=>f!==page.mainFrame()),
  shot:async name=>{if(dir){await page.waitForTimeout(300);await page.screenshot({path:path.join(dir,name+'.png')})}}}
}
/** Inside the flying game: wait for the run, then let it fly itself, unseen. */
const ride=async g=>{
 await g.waitForFunction(()=>G.Level.on&&!G.S.busy,null,{timeout:60000,polling:200})
 await g.evaluate(()=>{let n=0;while(G.Level.state==='ready'&&n++<600)G.dev.sim(1/60)})
}
const finish=g=>g.evaluate(()=>{G.S.auto=1;let n=0;while(G.Level.state==='run'&&n++<5400)G.dev.sim(1/60);return [G.Level.state,G.Level.t-G.Level.bonus]})
/** A new character, home to the port, up to the pilot on foot, page open. */
async function arrive(name){
 const ctx=await browser.newContext({viewport:{width:852,height:393},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true}),page=await ctx.newPage(),kit=helpers(page),{has,spot,say,shot}=kit
 // The iPhone app stops every frame that loads an address.
 const framed=[];page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()!==page.mainFrame())framed.push(r.url())})
 const tap=async id=>{await has(id);const [x,y,w,h]=await spot(id);assert.ok(Math.min(w,h)>=27,id+' is a small target '+[w|0,h|0]);await page.touchscreen.tap(x,y);await page.waitForTimeout(140)}
 await page.goto(host.url+'/?qa');await tap('venture');await page.tap('#acct-new')
 await page.fill('#acct-name',name+'号');await page.fill('#acct-pass','secret1');await page.tap('#accept');await page.waitForSelector('#veil',{state:'hidden'})
 await tap('venture');await tap('create');await tap('pick11');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name',name);await page.tap('#accept');await tap('row0')
 await say(()=>qaGame.ui.inGame&&qaGame.engine.zone)
 await page.evaluate(()=>qaGame.send({op:'travel',zone:8}));await say(()=>qaGame.frame?.zone===8&&!qaGame.loading&&qaGame.engine.zone?.id===8)
 await page.evaluate(b=>qaGame.send({op:'go',x:b.x,y:b.y,point:b.id}),post)
 await say(b=>qaGame.ui.panel==='sky'||Math.hypot(qaGame.frame.me.x-b.x,qaGame.frame.me.y-b.y)<130,post);await shot('sky-port')
 await say(()=>qaGame.ui.panel==='sky');await has('takeoff');await say(()=>qaGame.sky)
 const up=async()=>{await tap('takeoff');await say(()=>globalThis.CHIME_SKY&&!document.querySelector('#sky .wait'),null,60000);const g=kit.game()
  // Drawn small: without a graphics card a full picture takes most of a second.
  if(!dir)await g.evaluate(()=>G.dev.setScale(.3));return g}
 return {...kit,ctx,page,tap,up,framed}
}
const placed=(g,rank)=>g.waitForFunction(r=>document.body.classList.contains('result')&&document.getElementById('xK').textContent.includes('第 '+r+' 名'),rank,{timeout:20000})
async function phone(){
 const mate=await new Guest(host.url,4,'青禾').join(),{ctx,page,tap,up,framed,say,shot}=await arrive('银铃')
 const stood=await page.evaluate(()=>[qaGame.frame.me.x,qaGame.frame.me.y])
 await page.waitForTimeout(400);await shot('sky-page-empty')
 for(let i=0;i<7;i++)await tap('course'+i)
 await tap('course1');await shot('sky-course')
 const g=await up();assert.equal(await g.evaluate(()=>location.pathname),'/');assert.deepEqual(framed,[],'the frame never loads an address')
 await ride(g);await page.waitForTimeout(300);await shot('sky-coach');await g.evaluate(()=>{G.dev.setScale(.3);G.Level.t=0})
 // One thumb steers and climbs; the other keys are big and far from it.
 const box=async id=>{const b=await g.locator('#'+id).boundingBox();assert.ok(b,id+' '+await g.evaluate(()=>[G.S.mode,G.Level.state,G.Level.t,document.getElementById('bar').textContent].join()));return b}
 const s=await box('stick'),d=await box('tD'),cx=s.x+s.width/2,cy=s.y+s.height/2,cdp=await ctx.newCDPSession(page)
 const touch=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))})
 const feel=(what,test)=>g.waitForFunction(test,null,{timeout:6000}).catch(async()=>assert.fail(what+' '+JSON.stringify(await g.evaluate(()=>G.dev.touch))))
 await touch('touchStart',[cx,cy,1]);await touch('touchMove',[cx+40,cy,1]);await feel('right',()=>{const t=G.dev.touch;return t.r>.7&&!t.l&&!t.u&&!t.dn})
 await touch('touchMove',[cx+30,cy-10,1]);await feel('a slanted thumb does not climb',()=>{const t=G.dev.touch;return t.r>.3&&t.r<.7&&!t.u})
 await touch('touchMove',[cx-8,cy-44,1]);await feel('up',()=>{const t=G.dev.touch;return t.u>.7&&t.l<.1&&!t.r})
 await touch('touchStart',[cx-8,cy-44,1],[d.x+d.width/2,d.y+d.height/2,2]);await feel('both hands at once',()=>G.dev.touch.u>.7&&G.dev.touch.d);await shot('sky-fly')
 await touch('touchEnd');await feel('let go: straight on',()=>{const t=G.dev.touch;return !t.u&&!t.d&&!t.r&&!t.l})
 // Someone calls meanwhile: the clock stops and says who.
 mate.send({op:'party',act:'create'});await until(()=>mate.frame.party,'party');mate.send({op:'party',act:'invite',id:await page.evaluate(()=>qaGame.frame.id)})
 await g.waitForFunction(()=>!document.getElementById('bar').hidden,null,{timeout:8000});assert.match(await g.locator('#bar span').textContent(),/青禾 邀请你组队/)
 assert.equal(await g.evaluate(()=>G.S.mode),'pause');await page.waitForTimeout(700);await shot('sky-call')
 await page.evaluate(()=>{const i=qaGame.frame.invites[0];qaGame.send({op:'party',act:'decline',party:i.party})})
 await g.waitForFunction(()=>document.getElementById('bar').hidden,null,{timeout:8000});await g.locator('#resume').tap()
 await g.waitForFunction(()=>G.S.mode==='play');ahead+=90000
 const [state,time]=await finish(g);assert.notEqual(state,'run');await placed(g,1)
 if(dir){await g.evaluate(()=>G.dev.setScale(1));await page.waitForTimeout(1500);await shot('sky-result');await g.evaluate(()=>G.dev.setScale(.3))}
 // Back to the same spot in port, with the place on the page.
 await g.locator('#bOut').tap();await say(()=>!document.getElementById('sky')&&!qaGame.watching)
 assert.equal(await page.evaluate(()=>typeof CHIME_SKY),'undefined');assert.equal(page.frames().length,1)
 await say(()=>qaGame.sky?.mine[1]?.rank===1);await page.waitForTimeout(400);await shot('sky-page')
 const mine=await page.evaluate(()=>qaGame.sky.mine[1].v);assert.equal(mine,Math.round(time*100));await say(v=>qaGame.ui.profile.sky?.[0]===v,mine)
 await page.evaluate(()=>qaGame.ui.close());await say(()=>qaGame.ui.inGame)
 assert.deepEqual(await page.evaluate(()=>[qaGame.frame.me.x,qaGame.frame.me.y]),stood);await page.waitForTimeout(500);await shot('sky-back')
 await ctx.close();mate.ws.close()
}
/** From the flying game's own first page; an answer that gets lost; and the
 * port's own picture after opening and leaving again and again. */
async function again(){
 const {ctx,page,up,say,shot,has}=await arrive('云雀')
 let g=await up();await g.waitForFunction(()=>G.S.mode==='intro');await page.waitForTimeout(500);await shot('sky-home')
 await g.evaluate(()=>{G.dev.setScale(.3);G.dev.level(1)});await ride(g);ahead+=90000
 await page.evaluate(()=>{const f=qaGame.send;qaGame.send=function(c){if(c.op==='sky'&&c.act==='end'&&!globalThis.lost){globalThis.lost=1;return}return f.call(this,c)}})
 await finish(g);await placed(g,1);assert.equal(await page.evaluate(()=>globalThis.lost),1)
 await g.locator('#xR').tap();await ride(g);ahead+=90000;await finish(g);await placed(g,1)
 // Leaving hands the 3D picture back at once, and it opens again.
 const leave=()=>page.evaluate(()=>{const gl=document.querySelector('#sky iframe').contentWindow.G.dev.R.getContext();CHIME_SKY.leave();return gl.isContextLost()})
 assert.equal(await leave(),true);await has('takeoff');g=await up();assert.equal(await g.evaluate(()=>G.S.ready),true);assert.equal(await leave(),true)
 await page.evaluate(()=>qaGame.ui.close());await page.waitForTimeout(600)
 assert.equal(await page.evaluate(()=>document.getElementById('stage').getContext('webgl2').isContextLost()),false);assert.ok(await page.evaluate(()=>qaGame.ui.inGame))
 await ctx.close()
}
/** The controls on other screens: inside the glass, big enough, never touching. */
async function sizes(){
 const {readdirSync,statSync}=await import('node:fs'),file=readdirSync('build').filter(f=>/^sky-.*\.html$/.test(f)).map(f=>[statSync('build/'+f).mtimeMs,f]).sort((a,b)=>b[0]-a[0])[0][1]
 const page=await (await browser.newContext({viewport:{width:667,height:375},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true})).newPage()
 page.on('pageerror',e=>errors.push(e.stack));await page.goto(host.url+'/'+file);await page.waitForFunction(()=>window.G?.S?.ready,null,{timeout:60000,polling:200})
 await page.evaluate(()=>G.dev.level(0));await ride(page)
 for(const [w,h,l,r] of [[667,375,0,0],[852,393,59,59],[932,430,59,59],[1024,768,0,0]]){
  await page.setViewportSize({width:w,height:h});await page.evaluate(([l,r])=>{const s=document.documentElement.style;s.setProperty('--safe-left',l+'px');s.setProperty('--safe-right',r+'px')},[l,r]);await page.waitForTimeout(250)
  const b=await page.evaluate(()=>Object.fromEntries(['stick','tN','tD','tB'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id,[r.left,r.top,r.right,r.bottom]]})))
  const name=w+'x'+h+' ';for(const [id,[x0,y0,x1,y1]] of Object.entries(b)){
   assert.ok(x0>=l&&x1<=w-r&&y0>=0&&y1<=h,name+id+' is off the glass '+[x0,y0,x1,y1].map(Math.round));assert.ok(x1-x0>=56&&y1-y0>=48,name+id+' is small')
   for(const [o,[a0,c0,a1,c1]] of Object.entries(b))if(o!==id)assert.ok(x0>=a1||x1<=a0||y0>=c1||y1<=c0,name+id+' overlaps '+o)
  }
  if(dir)await page.screenshot({path:path.join(dir,'sky-size-'+w+'.png')})
 }
 await page.context().close()
}
/** On a computer: the page online, and without a server a word about why not. */
async function desk(){
 const ctx=await browser.newContext({viewport:{width:1280,height:760},deviceScaleFactor:dir?2:1}),page=await ctx.newPage(),{has,spot,say,shot}=helpers(page)
 await page.addInitScript(()=>{globalThis.LONGGE_OFFLINE=true})
 const tap=async id=>{await has(id);const [x,y]=await spot(id);await page.mouse.click(x,y);await page.waitForTimeout(200)}
 await page.goto(host.url+'/?qa');await tap('venture');await tap('create');await tap('pick3');await tap('enter')
 await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name','阿青');await page.click('#accept');await tap('row0').catch(()=>{})
 await say(()=>qaGame.ui.inGame&&qaGame.engine.zone);await page.evaluate(()=>qaGame.ui.open('sky'));await page.waitForTimeout(1200);await shot('sky-offline')
 assert.equal(await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='takeoff')),false);await ctx.close()
}
const only=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:''
try{for(const [k,f] of Object.entries({phone,again,sizes,desk}))if(!only||only===k){await f();console.log('sky '+k+': ok')}
 assert.deepEqual(errors,[])}
finally{Date.now=real;await browser.close();await host.close()}
