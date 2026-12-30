/** Run after build. Output directory, then optional previous HTML.
 * MOVIE=1 writes a 20 fps JPEG sequence as well as comparison frames. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {duel} from './stag-reel.mjs'
import {animate} from '../src/combat.js'
import {take,takes,isles} from './foe-takes.mjs'
// FIRST=1 uses three introductory enemies and the same live cast checks.
// FIELD=1 covers the gate encounter, the young stag and the lantern ray.
// ARCHIVE=1 runs all three casts in the actual library courtyard.
const archive=!!process.env.ARCHIVE,field=!!process.env.FIELD
const guard=!!process.env.GUARD
const officers=!!process.env.ISLES
const first=officers||archive||guard||field||!!process.env.FIRST
const edition=guard?'龙侍与守卫':archive?'倒影书库':field?'第二批':'第三版'
const opening=officers?isles:guard?[
 ['acolyte','龙侍','劈击',26,184],['wing','碎晶翼兽','碎晶扇浪',47,211],
 ['anchor','抛锚人','蓄势冲撞',53,219],takes[3],takes[4]
]:archive?[
 ['mirror','镜仆','碎晶扇浪',48,214],['scribe','影书吏','针雨',52,212],['curator','无面馆长','抄写 · 墨刃',65,312]
]:field?[
 ['iron','铁背蟹','蓄势冲撞',56,233],['bee','针尾铃蜂','针雨',50,221],
 ['moth','织星蛾','针雨',51,231],['wind','鸣风鹿','蓄势冲撞',55,226],['ray','灯鳐','坠星',51,223]
]:[['moss','苔团','飞扑',42,185],['hound','暮林狼','飞扑',42,185],['soldier','失声巡守','劈击',26,185]]
const out=process.argv[2],prior=process.argv[3],movie=!!process.env.MOVIE
fs.mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const {page,errors}=await execGame(browser,pathToFileURL(prior||'build/龙哥英雄传-直接游玩.html').href+'?qa#demo=H01R',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'high'}))")
 page.setDefaultTimeout(90000)
 await page.waitForFunction(()=>qaGame.demo&&qaGame.engine?.zone?.id===7&&!qaGame.loading)
 await page.evaluate(()=>{
  const a=qaGame,e=a.engine,v=e.detail
  a.drawing=false;e.shake=false
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=852;c.height=392
  window.film=async({list,focus,title,prior,first,edition})=>{
   const f=list[0].frame
   e.targetWidth=focus.width;e.quality='high';e.strained=false
   await e.setZone(a.demo.world.scene(f.zone).z,focus)
   v.hidden=v.hideNames=true;e.clock=2
   await e.settle(f,focus)
   const pics=[]
   for(const {frame,label,dt} of list){
    for(const q of frame.events)e.event(q)
    e.draw(frame,focus,dt,true)
    g.drawImage(document.getElementById('stage'),0,0,c.width,c.height)
    g.drawImage(v.canvas,0,0,c.width,c.height)
    const shade=g.createLinearGradient(0,306,0,392)
    shade.addColorStop(0,'#090d1400');shade.addColorStop(1,'#080a10ed')
    g.fillStyle=shade;g.fillRect(0,306,852,86)
    g.fillStyle='#edbf74';g.fillRect(28,342,2,24)
    g.font='500 19px "Noto Sans CJK SC",sans-serif';g.fillStyle='#fff1da'
    g.fillText(title+'    /    '+label,43,361)
    g.textAlign='right';g.fillStyle='#e7bd7b';g.fillText(first?(prior?'对照版':edition):prior?'第 17 轮':'第 18 轮',822,361);g.textAlign='left'
    pics.push(c.toDataURL('image/jpeg',.94).split(',')[1])
   }
   if(e.gpu.getContext().getError())throw Error('WebGL error')
   return pics
  }
 })
 let num=0
 if(process.env.STAG){
  const {frames,focus}=duel()
  const list=[]
  let dt=0
  const ids=[]
  for(const [i,q] of frames.entries()){
   dt+=q.dt
   if(movie||[0,19,28,32,38,40,52,54,67,69,85,89,94,101].includes(i)){
    ids.push(i);list.push({...q,dt});dt=0
   }
  }
  const pics=await page.evaluate(args=>film(args),{list,focus,title:'荆冠鹿王',first:true,edition:prior?'第 28 轮':'第 29 轮'})
  for(const [i,pic] of pics.entries())fs.writeFileSync(out+'/'+String(ids[i]).padStart(4,'0')+'.jpg',Buffer.from(pic,'base64'))
  console.log('PASS stag',pics.length)
 }else for(const row of first?opening:takes){
  if(process.env.TAKE&&!process.env.TAKE.split(',').includes(row[0]))continue
  const {d,b,p,m,focus,title,kind,cast,duration}=take(row)
  if(officers)focus.y-=kind==='whale'?14:6
  if(guard)focus.y-=m.boss?8:6
  if(archive)focus.y-=kind==='curator'?3:8
  if(field)focus.y-=kind==='moth'||kind==='bee'?14:6
  const list=[]
  let dt=0,touched=false,loaded=false,ready=false
  for(let i=0;i<Math.ceil((duration+.73)*20);i++){
   const frame=d.advance(.05),u=frame.units.find(q=>q.id===m.id)
   dt+=.05
   const label=u.pose==='wind'?(u.cast.blue?'蓄力 · 可打断':'蓄力'):u.pose==='slam'&&u.phase<.29?'命中':'收招'
   let tag=''
   if(!loaded&&u.pose==='wind'&&u.phase>=.62){loaded=true;tag='load'}
   if(!touched&&u.pose==='slam'){touched=true;tag='hit'}
   if(!ready&&touched&&u.pose==='slam'&&u.phase>.52){ready=true;tag='return'}
   if(movie||tag||!i){list.push({frame:structuredClone(frame),label,tag,dt});dt=0}
  }
  assert(loaded&&touched&&ready&&m.swing.name===cast&&p.hp<p.mhp)
  if(kind==='curator')assert(b.mobs.some(u=>u.kind==='double'),'missing reflection')
  const pics=await page.evaluate(args=>film(args),{list,focus,title:title+'    '+cast,prior:!!prior,first,edition:officers?'第 28 轮 · 首领':process.env.FIRST?'第 32 轮 · 起手':'第 27 轮 · '+edition})
  for(const [i,pic] of pics.entries()){
   const write=k=>fs.writeFileSync(out+'/'+k+'.jpg',Buffer.from(pic,'base64'))
   if(list[i].tag)write(kind+'-'+list[i].tag)
   if(movie)write(String(num++).padStart(4,'0'))
  }
  console.log(kind,m.swing.at,pics.length,num)
 }
 if(movie&&!process.env.STAG&&!first&&(!process.env.TAKE||process.env.TAKE==='break')){
  const {d,b,p,m,focus}=take(takes[2]),list=[],seen=new Set()
  b.cancel(m);m.attackAt=Infinity
  for(let i=0;i<56;i++){
   if(i===0||i===18||i===33)animate(p,'attack',b.t,.35)
   if(i===3)b.hit(p,m,1,null,'basic')
   if(i===10){m.attackAt=0;m.step=0;b.tickMob(m,1/30)}
   if(i===21)b.fracture(p,m)
   if(i===36){m.hp=1;b.hit(p,m,3,null,'crit',true)}
   const frame=d.advance(.05)
   for(const q of frame.events)seen.add(q.type)
   const label=i<10?'普通受击':i<21?'蓄力 · 可打断':i<36?'破韧中断':'倒地'
   list.push({frame:structuredClone(frame),label,dt:.05})
  }
  assert(!m.swing&&['hit','break','death'].every(k=>seen.has(k)))
  const pics=await page.evaluate(args=>film(args),{list,focus,title:'碎晶翼兽',prior:!!prior})
  for(const [i,pic] of pics.entries()){
   const buf=Buffer.from(pic,'base64')
   fs.writeFileSync(out+'/'+String(num++).padStart(4,'0')+'.jpg',buf)
   if([5,30,44].includes(i))fs.writeFileSync(out+'/break-'+i+'.jpg',buf)
  }
  console.log('PASS interrupted cast, break and defeat',num)
 }
 assert.deepEqual(errors,[])
 console.log('PASS foe rehearsal')
}finally{await browser.close()}
