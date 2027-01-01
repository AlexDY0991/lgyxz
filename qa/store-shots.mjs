/** Pictures for the App Store: the real game against a real server, on the
 * largest iPhone held sideways (956×440 at 3× = 2868×1320), in either language.
 *   node qa/store-shots.mjs out-folder en dragon,field,port
 * Several are taken of each fight; pick by eye. */
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {setTimeout as pause} from 'node:timers/promises'
import {startHost} from '../server.mjs'
import {Records,digest} from '../src/records.js'
import {createSecret} from '../src/saves.js'
import {heroes} from '../src/core.js'
import {launch} from './browser.mjs'
import {Guest,until} from './rooms.mjs'
import {geared} from './runs.mjs'
import {TALENT_LV} from '../src/talents.js'
const [out='build/store',lang='en',wanted='dragon']=process.argv.slice(2),en=lang==='en'
fs.mkdirSync(out,{recursive:true})
const NAMES=en?{1:'Rowan',7:'Kestrel',8:'Isolde',9:'Aurelia',10:'Lyric',11:'Rosalind',12:'Ember',13:'Pip'}:{1:'长风',7:'听松',8:'霜降',9:'晨露',10:'弦歌',11:'赤棠',12:'燎原',13:'小满月'}
const SCENES={
 dragon:{team:[1,8,9,10,12],room:7,lv:20,boss:true,width:0,cast:[3,2,0]},
 colossus:{team:[11,7,9,10,8],room:3,lv:20,boss:true,cast:[3,1,2]},
 keeper:{team:[8,1,9,10,12],room:47,lv:28,boss:true,cast:[3,2,0]},
 watchman:{team:[7,1,10],room:43,lv:22,boss:true,cast:[3,0,2]},
 field:{team:[12,1,9,8],zone:1,lv:12,tide:9,cast:[3,2,1]},
 isles:{team:[13,9,1],zone:40,lv:24,tide:8,cast:[3,2,1]},
 hold:{team:[12,9,8,10],zone:75,lv:25,chief:true,cast:[3,1,0]},
 port:{team:[1,8,9,12],zone:8,whole:true,lv:20,stand:[[274,422],[294,398],[226,388],[222,417]],calm:true},
 map:{team:[1],zone:1,lv:18,calm:true,open:'map'},
 bag:{team:[9],zone:8,lv:20,calm:true,open:'bag'},
 book:{team:[8],zone:8,lv:20,calm:true,open:'skills'},
 hero:{team:[1],zone:8,lv:20,calm:true,open:'sheet'},
 talents:{team:[12],zone:8,lv:40,calm:true,open:'talents',forks:{'12.0':[1,2,1,1,1]}},
 choose:{pick:[9,8]}
}
import {WHOLE} from '../src/tales/list.js'
const TALES=WHOLE.map(t=>'tale.'+t.id)
const dir=fs.mkdtempSync(path.join(tmpdir(),'store-'))
for(const key of wanted.split(',')){
 const s=SCENES[key],team=s.team||[1],file=path.join(dir,key+'.sqlite'),errors=[]
 const host=await startHost({port:0,host:'127.0.0.1',file}),browser=await launch(),guests=[]
 let beat
 try{
  const own=createSecret(),join=await (await fetch(host.url+'/account',{method:'POST',headers:{'content-type':'application/json',origin:host.url},body:JSON.stringify({op:'register',name:'storefront',pass:'pass123456',key:own})})).json()
  if(!join.ok)throw Error(join.error)
  const keys=team.map((_,i)=>i?createSecret():own)
  if(s.team){const db=new Records(file);team.forEach((h,i)=>{const p=geared(h,s.lv,4,8,h);p.name=NAMES[h];p.tasks=[...new Set([...(p.tasks||[]),...TALES.slice(0,s.whole?999:TALES.indexOf('tale.'+(s.lv>20?'town':'lamp')))])];p.look&&delete p.look;if(s.forks)p.forks=s.forks;p.talent=[1,2,1,2].map((n,i)=>s.lv>=TALENT_LV[i]?n:0);if(s.lv>20)p.card=Date.now()+30*864e5;p.bounty=0;p.daily={...p.daily,list:[]};db.create(digest(keys[i]),0,p)})
   db.close()}
  // The others are in the world before the camera is, so nobody's arrival fills the chat.
  for(let i=1;i<team.length;i++){const g=await new Guest(host.url,team[i],NAMES[team[i]],keys[i]).join();if(g.error)throw Error(g.error);guests.push(g)}
  const ctx=await browser.newContext({viewport:{width:956,height:440},deviceScaleFactor:Number(process.env.SHARP)||3,isMobile:true,hasTouch:true,locale:en?'en-US':'zh-CN'})
  await ctx.addInitScript(`window.LONGGE_MOBILE=true;if(self===top){localStorage.setItem('longge.chimes.v3.lang','"${lang}"');localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high',hints:false}))}`)
  const page=await ctx.newPage();page.setDefaultTimeout(55000);page.on('pageerror',e=>errors.push(e.message))
  await page.goto(host.url+'/?qa')
  const tap=async id=>{await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id);const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id);await page.touchscreen.tap(x,y);await page.waitForTimeout(400)}
  let n=0;const shot=async(tag='')=>{
   // Long captures can span a trip back to port. Do not label that a fight.
   if(!tag&&!s.calm&&!s.pick){
    const zone=await page.evaluate(()=>qaGame.frame?.zone)
    if(zone!==(s.room||s.zone))throw Error('scene changed during capture: '+zone)
   }
   await page.screenshot({path:out+'/'+key+tag+'-'+(++n)+'.png'})
  }
  await tap('venture');await page.tap('#acct-login');await page.fill('#acct-name','storefront');await page.fill('#acct-pass','pass123456');await page.tap('#accept');await page.waitForSelector('#veil',{state:'hidden'})
  // Signed in, the hero list opens by itself, sometimes under the notices.
  await page.waitForFunction(()=>['roster','choose'].includes(qaGame.ui.screen)) // nobody yet: straight to choosing
  if(s.pick){
   if(await page.evaluate(()=>qaGame.ui.screen)==='roster')await tap('create');for(const h of s.pick){if(h>1)await tap('pick'+h);await page.waitForFunction(h=>qaGame.assets.get('hero'+h)?.naturalWidth>0,h);await page.waitForTimeout(5200);await shot('-'+h)}
   continue
  }
  await page.evaluate(()=>{qaGame.shown=true});await page.waitForTimeout(1500);await page.evaluate(()=>{if(qaGame.ui.panel)qaGame.ui.close()});await tap('row0').catch(async e=>{await shot('-stuck');throw Error(await page.evaluate(()=>[qaGame.ui.screen,qaGame.ui.panel,qaGame.ui.rosterList?.length,qaGame.ui.areas.map(a=>a.id)].join()))})
  await page.waitForFunction(()=>qaGame.ui.screen==='play'&&!qaGame.loading)
  const w=host.world,all=[...w.people.values()],lead=all.find(p=>p.hero===team[0]);if(!lead)throw Error('no lead')
  w.distribution.place=()=>{};w.card=()=>{}; // no pass was bought in this shop: nobody may be sent home for it
  if(s.lv>19)for(const p of all)p.data.card=Date.now()+30*864e5
  if(guests.length&&!s.crowd){w.partyOp(lead,{act:'create'});const party=w.partyOf(lead);for(const p of all)if(p!==lead){party.members.push(p.id);p.party=party.id;p.invites=[]}}
  let g
  if(s.room){
   const {zones}=await import('../src/world.js'),region=zones[s.room].region,first=Object.values(zones).find(z=>z.region===region)
   w.begin(all,first.id,false,0,0,[]);const run=lead.scene.run;g=w.scene(s.room,run)
   if(lead.scene!==g)for(const u of [...lead.scene.players]){u.scene.leave(u);g.enter(u)}
   for(const m of [...g.mobs])if(!m.boss)g.kill(m,lead)
   if(!g.bossActive)g.summon(lead)
  }else{g=w.scene(s.zone)
   // Where the most foes of this level stand together.
   let spot=s.at||g.z.spawn
   if(!s.calm){const list=g.mobs.filter(m=>!m.dead&&!m.boss&&Math.abs((m.lv||1)-s.lv)<4),near=m=>list.filter(q=>Math.hypot(q.x-m.x,q.y-m.y)<90).length,m=list.sort((a,b)=>near(b)-near(a))[0];if(m){spot=[m.x-30,m.y+20];console.log(key,'foes',near(m),m.name,m.x|0,m.y|0)}}
   all.forEach((p,i)=>{p.scene.leave(p);const [x,y]=s.stand?.[i]||[spot[0]+(i%4-1.5)*26,spot[1]+Math.floor(i/4)*24+(i%2)*12];g.enter(p,{x,y})})}
  const chief=s.chief&&g.mobs.find(m=>m.chief);if(s.chief){if(!chief)throw Error('no chief');all.forEach((p,i)=>{const q=g.grid.nearest(chief.x-70+i*30,chief.y+52-(i%2)*18);p.x=q.x;p.y=q.y;p.route=null})}
  // A beast tide (Scene.tickSurge) brings a pack like this one; here it need not be waited for.
  const tide=()=>{const c=lead;g.mobs.filter(m=>!m.dead&&!m.boss&&Math.abs((m.lv||1)-s.lv)<5).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y)).slice(0,s.tide).forEach((m,i)=>{const a=i*2.4;if(Math.hypot(m.x-c.x,m.y-c.y)>110){m.x=c.x+(48+i*4)*Math.cos(a);m.y=c.y+(34+i*3)*Math.sin(a);m.home&&(m.home={x:m.x,y:m.y})}m.hp=Math.max(m.hp,m.mhp*.5)})}
  await page.waitForFunction(z=>qaGame.frame?.zone===z&&!qaGame.loading,g.z.id).catch(async()=>{throw Error('camera is at '+await page.evaluate(()=>[qaGame.ui.screen,qaGame.frame?.zone,qaGame.loading])+' for '+g.z.id+' lead '+lead.scene.z.id)})
  for(const p of all)p.mail=[]
  await page.evaluate(()=>{const t=setInterval(()=>{const u=qaGame.ui;u.notes&&(u.notes.length=0)},60);window.quietNotes=t;for(const l of [qaGame.chatLog,qaGame.ui.chat?.log])Array.isArray(l)&&(l.length=0)})
  let k=0
  if(!s.calm)beat=setInterval(()=>{k++;if(s.tide&&k%6===1)tide()
   for(const [i,p] of all.entries()){
    if(p.dead){p.dead=false}p.hp=Math.max(p.hp,p.mhp*(.55+.08*i))
    if(p.dealt)w.send(p,{op:'mark',i:1})
    const foes=g.mobs.filter(v=>!v.dead).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)),v=chief&&!chief.dead?chief:g.bossActive?g.boss:foes[0];if(!v)continue
    if(v===chief||g.boss&&v===g.boss)v.hp=Math.max(v.hp,v.mhp*.42)
    w.send(p,{op:'go',id:v.id,x:v.x,y:v.y})
    if(k%7===i){const slot=i?Math.floor(k/7+i)%4:s.cast[Math.floor(k/7)%s.cast.length];w.send(p,{op:'cast',i:slot,x:v.x,y:v.y})}
   }},240)
  await page.waitForTimeout(s.calm?2500:6000)
  if(s.open){await page.evaluate(o=>qaGame.ui.open(o),s.open);await page.waitForTimeout(1800)}
  const count=s.calm?2:Number(process.env.SHOTS)||8
  for(let i=0;i<count;i++){await shot();await page.waitForTimeout(s.calm?1200:350)}
 }finally{clearInterval(beat);for(const g of guests)g.ws?.terminate();await browser.close();await host.close()}
 console.log(key,errors.length?errors:'ok')
}
