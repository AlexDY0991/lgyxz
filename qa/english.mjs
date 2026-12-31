/** The English game, page by page: no Chinese left on the screen, no words on
 * top of each other, none running out of its button or its panel.
 * With --lang zh the same walk is made in Chinese. Either way no letter on a
 * page is smaller than an eye can read at arm's length.
 *   node qa/english.mjs [--shots dir] [--list] [--only online|online-desk|pages|later|pages-phone|pages-desk|later-phone|later-desk] [--lang zh] */
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {makeItem} from '../src/gear.js'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {table} from '../tools/tongue.mjs'
import {routes} from '../src/world.js'
import {current} from '../src/ui/news.js'

const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null,list=process.argv.includes('--list'),LANG=process.argv.includes('--lang')?process.argv[process.argv.indexOf('--lang')+1]:'en'
const profile=geared(13,14,2,3),mk=(rank,slot,set=-1)=>({...makeItem(rank,slot,8,()=>.5,set,13),uid:900+slot})
Object.assign(profile,{name:'Bell',gold:2600,bless:12,soul:3,stone:9})
const probe=()=>{
 const P=CanvasRenderingContext2D.prototype,fill=P.fillText,measure=P.measureText
 window.words=[];window.TINY=[8.3,9.7]
 P.fillText=function(s,x,y,max){
  if(this.canvas.id&&this.globalAlpha>.3){
   const t=this.getTransform(),size=+(this.font.match(/([\d.]+)px/)||[])[1]||16,w=Math.min(measure.call(this,s).width,max??1e9),l=this.textAlign==='center'?x-w/2:this.textAlign==='right'?x-w:x
   const mid=this.textBaseline==='middle'?y:y-size*.35
   words.push({s:String(s),on:this.canvas.id,x:(l*t.a+t.e),y:((mid-size*.42)*t.d+t.f),w:w*t.a,h:size*.84*t.d,size,css:size*Math.hypot(t.a,t.b)*innerWidth/this.canvas.width,tight:max!==undefined&&measure.call(this,s).width>max*1.12})
  }
  return max===undefined?fill.call(this,s,x,y):fill.call(this,s,x,y,max)
 }
}
const setup=lang=>"window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(profile)+"));("+probe+")()"
const browser=await launch(),wrong=[]
const checker=(page,name)=>{
 const check=async (label,chart=label==='map',left=false)=>{
  await page.waitForTimeout(120)
  const bad=await page.evaluate(async ([chart,zh,left])=>{
   const v=qaGame.ui,draw=v.draw,shell=v.shell,out=[],G=devicePixelRatio*0+v.canvas.width/v.W
   // One frame, from the panel upwards: what it covers does not count.
   // Nor do the messages that pass over a page; they are read on the play screen.
   if(v.panel)v.notes=[]
   // A paragraph with its last lines left out says something else.
   const para=v.para,plain=s=>s.replace(/\s/g,'');v.para=function(str,...a){const from=words.length,r=para.call(this,str,...a),all=plain(zh?String(str):globalThis.TONGUE?.tr(String(str))??String(str)),got=plain(words.slice(from).map(w=>w.s).join(''));if(got.length<all.length&&got.length)out.push('cut short: '+all.slice(got.length-20));return r}
   await new Promise(done=>{v.shell=function(...a){words.length=0;return shell.apply(this,a)};v.draw=function(t){words.length=0;const r=draw.call(this,t);v.draw=draw;v.shell=shell;v.para=para;done();return r}})
   const seen=words.filter(w=>w.on==='ui'&&w.s.trim()&&(!left||w.x+w.w<(v.bounds.x+230)*G)),han=s=>!zh&&/\p{Script=Han}/u.test(s)&&!/中文|远山|大家好|一起吗/.test(s)
   for(const w of seen)if(han(w.s))out.push('中文: '+w.s)
   for(const w of seen)if(w.tight)out.push('squeezed: '+w.s)
   if(!chart&&v.panel){const least=v.app.pad?TINY[0]:TINY[1];for(const w of seen)if(w.css<least&&!w.painted)out.push('too small ('+w.css.toFixed(1)+'): '+w.s)}
   if(!chart)for(const w of seen)if(w.x<-2||w.x+w.w>v.canvas.width+2)out.push('off screen: '+w.s)
   if(!chart&&v.panel&&v.bounds)for(const w of seen)if(w.x<v.bounds.x*G-3||w.x+w.w>(v.bounds.x+v.bounds.w)*G+3)out.push('out of the panel: '+w.s)
   if(!chart)for(const [i,a] of seen.entries())for(const b of seen.slice(i+1)){
    if(a.s===b.s)continue
    const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)
    if(ox>3*G&&oy>Math.min(a.h,b.h)*.3)out.push('overlap: '+a.s+' | '+b.s)
   }
   if(!chart)for(const a of v.areas){
    const inside=seen.filter(w=>w.y+w.h/2>a.y*G&&w.y+w.h/2<(a.y+a.h)*G&&w.x+w.w/2>a.x*G&&w.x+w.w/2<(a.x+a.w)*G)
    for(const w of inside)if(w.w>a.w*G+4&&a.w<400)out.push('wider than its button: '+w.s)
   }
   const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n
   while(n=walk.nextNode())if(han(n.data)&&!n.parentElement.closest('script,style,template,noscript,[data-own]')&&n.parentElement.getClientRects().length)out.push('中文 in a dialog: '+n.data.trim())
   return [...new Set(out)]
  },[chart,LANG==='zh',left])
  // Whatever the dialogs hold stays inside them.
  for(const w of await page.evaluate(()=>{
   const box=document.getElementById('dialog');if(document.getElementById('veil').hidden||!box)return []
   const b=box.getBoundingClientRect()
   return [...box.querySelectorAll('button,label,b,p,small,h2,input')].filter(e=>{if(e.closest('.social>.rows'))return false;const q=e.getBoundingClientRect();return q.width&&(q.right>b.right+2||q.left<b.left-2||e.localName==='button'&&e.scrollWidth>e.clientWidth+2)}).map(e=>'too wide in a dialog: '+(e.textContent||e.placeholder))
  }))bad.push(w)
  if(dir){await page.waitForTimeout(250);await page.screenshot({path:path.join(dir,name+'-'+label+'.jpg'),type:'jpeg',quality:88,timeout:40000})}
  for(const b of bad)wrong.push(name+' '+label+' · '+b)
 }
 return check
}
const one=async(name,width,height,phone=true)=>{
 const c=await execGame(browser,pathToFileURL(path.resolve('build/龙哥英雄传-直接游玩.html')).href+'?qa',width,height,(phone?setup(LANG):setup(LANG).replace('window.LONGGE_MOBILE=true;',''))),{page}=c
 const tap=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:25000}).catch(()=>{throw Error(name+': no button '+id)})
  const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
  await page.mouse.click(x,y);await page.waitForTimeout(90)
 }
 const check=checker(page,name)
 const open=async id=>{await page.evaluate(id=>{qaGame.ui.close();qaGame.ui.open(id)},id)}
 await check('home');await tap('settings');await check('settings0');await page.evaluate(()=>qaGame.ui.close())
 await tap('venture');await check('roster');await tap('create');await check('choose');await page.evaluate(()=>qaGame.ui.back())
 await tap('row0');if(!phone)await page.keyboard.press('Enter')
 await page.waitForFunction(()=>qaGame.ui.inGame&&qaGame.engine)
 await page.waitForTimeout(700);await check('play')
 await page.evaluate(()=>{qaGame.engine.draw=()=>{}})
 for(const id of ['camp','sheet','bag','skills','map','party','arena','quests','today','codex','settings','merchant','shop','practice','ranks','bank','duel']){
  await open(id);if(await page.evaluate(()=>qaGame.ui.panel))await check(id)
 }
 // The desktop's list of places, chapter by chapter; the painted map beside it
 // writes its own names and is left out.
 if(!phone){await open('map');for(let i=0;i<3;i++)if(await page.evaluate(i=>qaGame.ui.areas.some(a=>a.id==='chapter'+i),i)){await tap('chapter'+i);await check('chapter'+i,false,true)}}
 // The boards with people on them: every kind of table.
 await open('ranks');await page.evaluate(()=>{
  const a=qaGame,names=['Bell','Wintermoon','Quill','Ash','Longnamedhero','Finch','Reed','Mo'],who=i=>({name:names[i%8],hero:[13,8,9,10,11,12,7,1][i%8],lv:40-i})
  window.was=[a.online,a.send];a.online=true;a.send=()=>{}
  const boards={},mine={},solo=[...Array(14)].map((_,i)=>({...who(i),rank:i+1,score:3200-i*37,v:40e9-i*1e9})),team=[...Array(14)].map((_,i)=>({rank:i+1,v:371+i*23,at:Date.now(),team:[...Array(5)].map((_,k)=>who(i+k))}))
  for(const id of ['lv','score','atk','hp'])boards[id]=solo.map(r=>({...r,v:id==='lv'?r.v:4000-r.rank*31}))
  boards.crit=solo.map(r=>({...r,v:.4-r.rank*.01}));for(let d=0;d<11;d++){boards['d'+d]=[2,3,5,6,8,10].includes(d)?team:team.map(r=>({...r,team:r.team.slice(0,1)}));boards['ai'+d]=team.slice(0,2)}
  mine.lv={rank:1,v:40e9};mine.atk={rank:7,v:3700};mine.d2={rank:3,v:417};mine.ai3={rank:2,v:394}
  a.ranks={at:Date.now(),next:Date.now()+9e5,every:18e5,got:Date.now(),boards,mine}
 })
 await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='rankGroup1'))
 for(const [i,ids] of [['score'],['atk','crit'],['d0','d2']].entries()){await tap('rankGroup'+i);for(const id of ids){await tap('rank-'+id);await check('ranks-'+id)}}
 await tap('rankWay'+(await page.evaluate(()=>qaGame.ui.areas.filter(a=>/^rankWay\d$/.test(a.id)).length)-1));await check('ranks-ai')
 await page.evaluate(()=>{[qaGame.online,qaGame.send]=was;qaGame.ranks=null;qaGame.ui.close()})
 // 见闻录, with nothing met and with everything met, both sheets of sentences.
 await open('ways');await page.waitForFunction(()=>qaGame.ui.areas.some(a=>a.id==='words1'));await check('ways')
 await page.evaluate(()=>{const s=qaGame.ui.profile.seen;for(const k of ['moth','rescue','thief','voice','bells','star','peddler','friend'])s.push('way:'+k);for(let i=1;i<=24;i++)s.push('say:w'+i)})
 for(let i=0;i<4;i++){await tap('words'+i);await check('words'+i)}
 await open('codex')
 for(let i=0;i<7;i++){await tap('codex'+i);await check('codex'+i)}
 await tap('codex3');for(let i=0;i<4;i++){if(!await page.evaluate(id=>qaGame.ui.areas.some(a=>a.id===id),'boss'+i))await tap('bossNext');await tap('boss'+i);await check('boss'+i)}
 await tap('codex5');for(let i=0;i<10;i++){await tap('rule'+i);await check('rule'+i)}
 await open('merchant');await tap('equipmentShop');await check('stall');await tap('toCard');await check('card')
 if(phone){
  await open('skills');for(let i=0;i<3;i++){await tap('skillTab'+i);await check('skills'+i)}
  await open('bag');for(let i=0;i<4;i++){await tap('armory'+i);await check('armory'+i)}await tap('forgeTab1');await check('wash')
 }
 await page.evaluate(({robe,blade,boots})=>{
  const u=qaGame.ui,draw=u.draw;window.mock={}
  u.draw=function(t){
   const f=this.frame
   if(mock.roll)Object.assign(f,{rolls:[{id:7,item:robe,left:17,count:1,total:4}],lootResult:{line:'远山 掷出 87 点',details:'Bell 42'}})
   f.rewards={idx:0,picks:[boots,blade],prize:blade,first:true,seconds:372,xp:6000,gold:80,bless:5,soul:1,stone:2}
   return draw.call(this,t)
  }
 },{robe:mk(3,2),blade:mk(4,0),boots:mk(4,4,1)})
 await open('victory');await check('spoils')
 assert.equal(c.errors.length,0,String(c.errors))
 const missed=await page.evaluate(()=>[...globalThis.TONGUE?.missed||[]].slice(0,200));for(const m of missed)wrong.push(name+' never found · '+m)
 if(LANG==='zh')return c.ctx.close()
 // Back to Chinese on the spot.
 await page.evaluate(()=>{qaGame.ui.close();return qaGame.language('zh')});await open('settings')
 await page.waitForFunction(()=>words.slice(-400).some(w=>w.s==='游戏设置'),null,{timeout:6000}).catch(()=>{throw Error(name+': Chinese does not come back')})
 await c.ctx.close()
}
/** What is built but not open yet: every floor of the snow and the desert, and
 * the pages that come with them, on a look round with ?isles. */
const later=async(name,width,height,phone=true)=>{
 const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
 try{
  const ctx=await browser.newContext(phone?{viewport:{width,height},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true}:{viewport:{width,height}}),page=await ctx.newPage(),errors=[],check=checker(page,name)
  page.on('pageerror',e=>errors.push(e.stack));await page.addInitScript('globalThis.LONGGE_OFFLINE=true;'+(phone?setup(LANG):setup(LANG).replace('window.LONGGE_MOBILE=true;','')))
  const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000}).catch(()=>{throw Error(name+': no button '+id)})
  const tap=async id=>{await has(id);const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id);await page.mouse.click(x,y);await page.waitForTimeout(110)}
  await page.goto(host.url+'/?qa&isles');await tap('venture');await tap('row0');if(!phone)await page.keyboard.press('Enter')
  const playing=z=>page.waitForFunction(z=>qaGame.ui.screen==='play'&&!qaGame.loading&&qaGame.frame?.zone===z,z,{timeout:25000})
  await playing(await page.evaluate(()=>new Promise(r=>{const t=setInterval(()=>{if(qaGame.frame){clearInterval(t);r(qaGame.frame.zone)}},50)})))
  await page.evaluate(()=>{qaGame.told=new Proxy({},{get:()=>1,has:()=>true,ownKeys:()=>[]});qaGame.engine.draw=()=>{};const p=qaGame.actor,d=p.data;d.xp=9e9;d.gold=80000;d.bless=300;d.soul=40;d.ore1=d.ore2=d.ore3=60;d.scrap=3;d.seen.push(...[1,2,3,4,5,6,7,8].map(n=>'page:'+n));p.scene.updateLevel(p,1)})
  const open=async(id,then)=>{await page.evaluate(id=>{qaGame.ui.close();qaGame.ui.open(id)},id);await page.waitForTimeout(250);if(await page.evaluate(()=>qaGame.ui.panel))await check(then||id)}
  for(const z of [52,53]){await page.evaluate(z=>qaGame.world.returnHome(qaGame.actor,z),z);await playing(z);await page.waitForTimeout(900);await check('zone'+z);await open('map','map');await page.evaluate(()=>qaGame.ui.close())}
  for(const id of ['talents','night','bells','feud','quests','today','sheet','bag','skills','ranks','camp'])await open(id)
  // Every place the map can describe.
  if(!phone){await page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('map')});for(let i=0;i<3;i++){await tap('chapter'+i);for(const id of await page.evaluate(()=>qaGame.ui.areas.map(a=>a.id).filter(s=>/^region/.test(s)))){await tap(id);await check('map-'+id,true)}}}
  await page.evaluate(()=>{qaGame.actor.data.talent=[2,1,0,3]});await open('talents','talents-spent')
  await open('codex');await tap('codex'+await page.evaluate(()=>qaGame.ui.areas.filter(a=>/^codex\d$/.test(a.id)).length-1));if(await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='annal7'))){await tap('annal7');await check('page8')}
  for(const k of ['S4','M5','S5','M6']){await page.evaluate(i=>{qaGame.ui.close();qaGame.ui.partyAt=i;qaGame.ui.open('party')},k);await page.waitForTimeout(200);await check('party-'+k)}
  for(const k of ['S4','M5','S5','M6'])for(const z of routes[k]){
   await page.evaluate(([z,from])=>{const w=qaGame.world,p=qaGame.actor;qaGame.ui.close();if(p.scene.run?.origin!==from){if(p.scene.run)w.returnHome(p,1);w.travel(p,from,true,3)}
    if(from!==z){const g=p.scene,next=w.scene(z,g.run);for(const q of [...g.players]){g.leave(q);next.enter(q)}w.scenes.delete(g)}},[z,routes[k][0]])
   await playing(z);await page.waitForTimeout(700);await check('zone'+z)
   // The device of the floor under way, with its words on screen.
   await page.evaluate(()=>{const g=qaGame.actor.scene;for(const u of [...g.mobs])if(!u.boss&&!u.dead){u.hp=1;g.hit(qaGame.actor,u,9)}g.drops.clear()});await page.waitForTimeout(900);await check('zone'+z+'-clear')
  }
  for(const z of [68,69]){await page.evaluate(z=>{const w=qaGame.world,p=qaGame.actor;w.returnHome(p,52);w.travel(p,z,true,0)},z);await playing(z);await page.waitForTimeout(900);await check('zone'+z)}
  assert.deepEqual(errors,[]);for(const m of await page.evaluate(()=>[...globalThis.TONGUE?.missed||[]]))wrong.push(name+' never found · '+m)
  await ctx.close()
 }catch(e){if(dir)await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:path.join(dir,name+'-stopped.jpg'),type:'jpeg'}).catch(()=>{});throw e}finally{await host.close()}
}
/** With others: whoever arrives with an English device is greeted in English. */
const online=async(desk=false)=>{
 const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
 try{
  const name=desk?'online-desk':'online',ctx=await browser.newContext(desk?{viewport:{width:1366,height:768},locale:'en-US'}:{viewport:{width:852,height:393},deviceScaleFactor:dir?2:1,isMobile:true,hasTouch:true,locale:'en-US'})
  await ctx.addInitScript('('+probe+')()')
  const page=await ctx.newPage(),errors=[],check=checker(page,name);page.setDefaultTimeout(12000)
  if(desk)page.tap=page.click // the same walk with a mouse
  page.on('pageerror',e=>errors.push(e.stack))
  const register=async(account,key)=>assert.ok((await (await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name:account,pass:'secret1',key})})).json()).ok)
  const guest=async(hero,role,account)=>{const g=new Guest(host.url,hero,role);if(account)await register(account,g.key);return g.join()}
  const [b,c,d]=[await guest(2,'远山','远山号'),await guest(4,'Willow','willow9'),await guest(7,'Stranger')]
  const has=id=>page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:9000}).catch(()=>{throw Error(name+': no button '+id)})
  const tap=async id=>{await has(id);const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id);await (desk?page.mouse.click(x,y):page.touchscreen.tap(x,y));await page.waitForTimeout(140)}
  const shut=()=>page.waitForSelector('#veil',{state:'hidden'})
  await page.goto(host.url+'/?qa');await has('venture')
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'en')
  if(desk){
   await tap('venture');await check('register');await page.fill('#acct-name','bell13');await page.fill('#acct-pass','secret1');await page.click('#acct-new');await shut()
  }else{
   await tap('venture');await check('register');await page.tap('#acct-login');await check('login');await page.tap('#acct-reset');await check('recover');await page.tap('#acct-login');await page.tap('#acct-new')
   await page.tap('#acct-rules');await page.waitForSelector('.paper .sheet');await check('rules');await page.tap('#cancel-modal');await page.waitForSelector('#acct-pass')
   await page.fill('#acct-name','ab');await page.fill('#acct-pass','1');await page.tap('#accept');await check('register-wrong')
   await page.fill('#acct-name','bell13');await page.fill('#acct-pass','secret1');await page.tap('#accept');await shut()
  }
  await check('welcome');await tap('pick13');await tap('enter');await check('name')
  await page.evaluate(()=>{qaGame.shown=true});await page.fill('#hero-name','Bell');await page.tap('#accept');await shut()
  await page.waitForFunction(()=>qaGame.ui.inGame&&qaGame.engine.zone,null,{timeout:30000}) // software drawing is slow to load the first map
  await page.evaluate(()=>{qaGame.engine.draw=()=>{}})
  const me=await page.evaluate(()=>({id:qaGame.frame.id,x:qaGame.frame.me.x,y:qaGame.frame.me.y}))
  const card=async g=>{await page.evaluate(id=>{const u=qaGame.frame.units.find(u=>u.id===id);qaGame.ui.openCard?qaGame.ui.openCard({id,name:u.name,hero:u.kind,lv:u.lv}):qaGame.openCard({id,name:u.name,hero:u.kind,lv:u.lv})},g.id);await page.waitForFunction(id=>qaGame.ui.card?.id===id&&qaGame.ui.card.info,g.id)}
  await b.send({op:'go',x:me.x+42,y:me.y-4});await page.waitForTimeout(400)
  c.send({op:'chat',text:'大家好'});await page.waitForFunction(()=>qaGame.chatLog.some(m=>m.from==='Willow'));await check('port')
  // What people write is left alone.
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#chatlog [data-own]')].some(e=>e.textContent==='大家好')))
  await (desk?page.evaluate(()=>qaGame.openChat()):tap('touch-chat'));await check('chat');await page.evaluate(()=>qaGame.closeChat());await page.waitForTimeout(200)
  await card(b);await check('card',true);await tap('whoCare');await page.waitForSelector('.care');await check('report');await page.tap('#accept');await check('report-wrong');await page.tap('#close-modal');await shut()
  await card(b);await tap('whoAdd');await until(()=>b.got.some(m=>m.type==='friendRequest'),'friend request');b.send({op:'friendAccept',name:'bell13'})
  c.send({op:'friendAdd',name:'Bell'});await page.waitForFunction(()=>qaGame.friendData?.friends.length===1&&qaGame.friendData.incoming.length===1)
  await page.evaluate(()=>{qaGame.ui.card=null;qaGame.friends()});await page.waitForSelector('.friend');await check('friends')
  await page.tap('#around');await check('nearby');await page.tap('#requests');await check('requests');await page.tap('#my-friends')
  await page.tap('[data-op=whisper]');await page.waitForSelector('#dm-who');b.send({op:'whisper',name:'bell13',text:'一起吗'});await page.waitForFunction(()=>document.querySelectorAll('#dm-log>div').length===1);await check('whisper')
  await page.tap('#close-modal');await shut()
  await (desk?page.evaluate(()=>qaGame.ui.open('party')):tap('touch-party'));await check('party-empty');await page.waitForFunction(()=>document.getElementById('chatlog').hidden,null,{timeout:3000}).catch(()=>{throw Error('chat over a panel')});d.party('invite',{id:me.id});await page.evaluate(()=>qaGame.ui.close());await has('inviteYes');await check('banner');await tap('inviteYes')
  await page.waitForFunction(()=>qaGame.frame.party&&qaGame.frame.peers.length===2);await (desk?page.evaluate(()=>qaGame.ui.open('party')):tap('touch-party'));await check('party-two')
  await tap('leaveParty');await has('yes');await check('confirm');await tap('yes');await page.waitForFunction(()=>!qaGame.frame.party);await page.evaluate(()=>qaGame.ui.close())
  b.send({op:'trade',act:'ask',id:me.id});await page.waitForTimeout(500);await check('trade-ask')
  await page.evaluate(id=>qaGame.send({op:'trade',act:'accept',id}),b.id);await page.waitForFunction(()=>qaGame.ui.panel==='trade').catch(()=>{});await check('trade')
  await tap('tmMats');await check('trade-mats');await tap('tradeCancel')
  for(const id of ['arena','ranks','quests']){await page.evaluate(id=>{qaGame.ui.close();qaGame.ui.open(id)},id);await page.waitForTimeout(250);await check('online-'+id)}
  await page.evaluate(()=>{qaGame.ui.close();return qaGame.showNews()});// Every notice that is on today: a dated one leaves the board by itself.
  const board=Math.min(5,current(JSON.parse(fs.readFileSync('public/news.json','utf8')).items).length);assert.ok(board>0);await has('news'+(board-1));assert.equal(await page.evaluate(()=>qaGame.ui.areas.filter(a=>/^news\d$/.test(a.id)).length),board)
  for(let i=0;i<board;i++){await tap('news'+i);await check('news'+i)}
  // The flying game is a page inside the page.
  await page.evaluate(()=>{qaGame.ui.close();qaGame.ui.open('sky')});await page.waitForTimeout(500);await check('sky')
  if(await page.evaluate(()=>qaGame.ui.areas.some(a=>a.id==='takeoff'))){
   await tap('takeoff');await page.waitForFunction(()=>globalThis.CHIME_SKY&&!document.querySelector('#sky .wait'),null,{timeout:90000})
   const words=()=>page.evaluate(()=>{const d=document.querySelector('#sky iframe').contentDocument,w=d.createTreeWalker(d.body,4),out=[];let n;while(n=w.nextNode())if(/\p{Script=Han}/u.test(n.data)&&!n.parentElement.closest('script,style'))out.push('中文 in the flight: '+n.data.trim());return out})
   for(const w of await words())wrong.push(name+' flight · '+w)
   if(dir)await page.screenshot({path:path.join(dir,name+'-flight.jpg'),type:'jpeg',quality:88,timeout:90000})
   await page.evaluate(()=>CHIME_SKY.leave())
  }
  await page.evaluate(()=>qaGame.home());await tap('account');await check('account');await page.tap('#acct-close');await page.waitForSelector('.leave');await check('leave')
  await page.fill('#bye-pass','secret1');await page.fill('#bye-word','delete');await page.tap('#accept');await shut();await page.waitForTimeout(300);await check('gone')
  assert.deepEqual(errors,[])
  const own=['远山','大家好','一起吗'];for(const m of await page.evaluate(()=>[...globalThis.TONGUE?.missed||[]]))if(!own.some(o=>m.includes(o)))wrong.push(name+' never found · '+m)
  await ctx.close()
 }catch(e){if(dir)await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:path.join(dir,'online-stopped.jpg'),type:'jpeg'}).catch(()=>{});throw e}finally{await host.close()}
}
try{
 const at=process.argv.indexOf('--only'),only=at>0?process.argv[at+1]:'',run=(k,at='')=>!only||only===k||only===k+'-'+at
 await Promise.all([run('online')&&online(),run('online-desk')&&online(true),run('pages','phone')&&one('phone',852,393),run('pages','desk')&&one('desk',1336,790,false),run('later','phone')&&later('later',852,393),run('later','desk')&&later('later-desk',1366,768,false)])
 const all=[...new Set(wrong)]
 if(list)console.log(all.join('\n')+'\n'+all.length+' to mend')
 else{assert.deepEqual(all,[]);console.log('PASS English: '+table().size+' phrases, every page without Chinese, overlaps or squeezed words')}
}finally{await browser.close()}
