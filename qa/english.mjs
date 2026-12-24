/** The English game, page by page: no Chinese left on the screen, no words on
 * top of each other, none running out of its button or its panel.
 *   node qa/english.mjs [--shots dir] [--list] */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch,execGame} from './browser.mjs'
import {geared} from './runs.mjs'
import {makeItem} from '../src/gear.js'
import {collect,table} from '../tools/tongue.mjs'

const at=process.argv.indexOf('--shots'),dir=at>0?path.resolve(process.argv[at+1]):null,list=process.argv.includes('--list')
// 1. Every phrase in the source has its English, with the same moving parts.
const found=collect(),have=table(),holes=s=>(s.match(/\{\d?\}/g)||[]).length
assert.deepEqual([...found.keys()].filter(k=>!have.has(k)&&k!=='中文'),[],'phrases without English: node tools/tongue.mjs')
for(const [zh,en] of have){
 assert.ok(!/\p{Script=Han}/u.test(en),'still Chinese: '+en)
 assert.equal(holes(en),holes(zh),zh+' => '+en)
}
// 2. The pages.
const profile=geared(13,14,2,3),mk=(rank,slot,set=-1)=>({...makeItem(rank,slot,8,()=>.5,set,13),uid:900+slot})
Object.assign(profile,{name:'Bell',gold:2600,dust:80,stone:9,forgeStone:4})
const probe=()=>{
 const P=CanvasRenderingContext2D.prototype,fill=P.fillText,measure=P.measureText
 window.words=[]
 P.fillText=function(s,x,y,max){
  if(this.canvas.id&&this.globalAlpha>.3){
   const t=this.getTransform(),size=+(this.font.match(/([\d.]+)px/)||[])[1]||16,w=Math.min(measure.call(this,s).width,max??1e9),l=this.textAlign==='center'?x-w/2:this.textAlign==='right'?x-w:x
   const mid=this.textBaseline==='middle'?y:y-size*.35
   words.push({s:String(s),on:this.canvas.id,x:(l*t.a+t.e),y:((mid-size*.42)*t.d+t.f),w:w*t.a,h:size*.84*t.d,size,tight:max!==undefined&&measure.call(this,s).width>max*1.12})
  }
  return max===undefined?fill.call(this,s,x,y):fill.call(this,s,x,y,max)
 }
}
const setup=lang=>"window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.lang',JSON.stringify('"+lang+"'));localStorage.setItem('longge.chimes.v3.hero0',JSON.stringify("+JSON.stringify(profile)+"));("+probe+")()"
const browser=await launch(),wrong=[]
const one=async(name,width,height,phone=true)=>{
 const c=await execGame(browser,pathToFileURL(path.resolve('build/龙哥英雄传-直接游玩.html')).href+'?qa',width,height,(phone?setup('en'):setup('en').replace('window.LONGGE_MOBILE=true;',''))),{page}=c
 const tap=async id=>{
  await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:6000}).catch(()=>{throw Error(name+': no button '+id)})
  const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
  await page.mouse.click(x,y);await page.waitForTimeout(90)
 }
 const check=async (label,chart=label==='map')=>{
  await page.waitForTimeout(120)
  const bad=await page.evaluate(async chart=>{
   const v=qaGame.ui,draw=v.draw,shell=v.shell,out=[],G=devicePixelRatio*0+v.canvas.width/v.W
   // One frame, from the panel upwards: what it covers does not count.
   await new Promise(done=>{v.shell=function(...a){words.length=0;return shell.apply(this,a)};v.draw=function(t){words.length=0;const r=draw.call(this,t);v.draw=draw;v.shell=shell;done();return r}})
   const seen=words.filter(w=>w.on==='ui'&&w.s.trim()),han=s=>/\p{Script=Han}/u.test(s)&&s!=='中文'
   for(const w of seen)if(han(w.s))out.push('中文: '+w.s)
   for(const w of seen)if(w.tight)out.push('squeezed: '+w.s)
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
  },chart)
  if(dir){await page.waitForTimeout(250);await page.screenshot({path:path.join(dir,name+'-'+label+'.jpg'),type:'jpeg',quality:88})}
  for(const b of bad)wrong.push(name+' '+label+' · '+b)
 }
 const open=async id=>{await page.evaluate(id=>{qaGame.ui.close();qaGame.ui.open(id)},id)}
 await check('home');await tap('settings');await check('settings0');await page.evaluate(()=>qaGame.ui.close())
 await tap('venture');await check('roster');await tap('create');await check('choose');await page.evaluate(()=>qaGame.ui.back())
 await tap('row0');if(!phone)await page.keyboard.press('Enter')
 await page.waitForFunction(()=>qaGame.ui.inGame&&qaGame.engine)
 await page.waitForTimeout(700);await check('play')
 await page.evaluate(()=>{qaGame.engine.draw=()=>{}})
 for(const id of ['camp','sheet','bag','skills','map','party','arena','quests','codex','settings','merchant','shop','practice','ranks','bank','duel']){
  await open(id);if(await page.evaluate(()=>qaGame.ui.panel))await check(id)
 }
 await open('codex')
 for(let i=0;i<7;i++){await tap('codex'+i);await check('codex'+i)}
 await tap('codex3');for(let i=0;i<4;i++){await tap('boss'+i);await check('boss'+i)}
 if(phone){
  await tap('codex5');for(let i=0;i<11;i++){await tap('rule'+i);await check('rule'+i)}
  await open('merchant');await tap('equipmentShop');await check('stall');await tap('toCard');await check('card')
  await open('skills');for(let i=0;i<3;i++){await tap('skillTab'+i);await check('skills'+i)}
  await open('bag');for(let i=0;i<4;i++){await tap('armory'+i);await check('armory'+i)}await tap('forgeTab1');await check('wash')
 }
 await page.evaluate(({robe,blade,boots})=>{
  const u=qaGame.ui,draw=u.draw;window.mock={}
  u.draw=function(t){
   const f=this.frame
   if(mock.roll)Object.assign(f,{rolls:[{id:7,item:robe,left:17,count:1,total:4}],lootResult:{line:'远山 掷出 87 点',details:'Bell 42'}})
   f.rewards={idx:0,rel:boots,prize:blade,first:true,seconds:372,xp:6000,gold:80,dust:4,stone:2,forgeStone:1}
   return draw.call(this,t)
  }
 },{robe:mk(3,2),blade:mk(4,0),boots:mk(4,4,1)})
 await open('victory');await check('spoils')
 assert.equal(c.errors.length,0,String(c.errors))
 const missed=await page.evaluate(()=>[...TONGUE.missed].slice(0,200));for(const m of missed)wrong.push(name+' never found · '+m)
 // Back to Chinese on the spot.
 await page.evaluate(()=>{qaGame.ui.close();return qaGame.language('zh')});await open('settings');await page.waitForTimeout(200)
 assert.ok(await page.evaluate(()=>{words.length=0;return new Promise(r=>setTimeout(()=>r(words.some(w=>w.s==='游戏设置')),200))}),'Chinese comes back')
 await c.ctx.close()
}
try{
 await Promise.all([["phone",852,393],["desk",1336,790,false]].map(s=>one(...s)))
 const all=[...new Set(wrong)]
 if(list)console.log(all.join('\n')+'\n'+all.length+' to mend')
 else{assert.deepEqual(all,[]);console.log('PASS English: '+have.size+' phrases, every page without Chinese, overlaps or squeezed words')}
}finally{await browser.close()}
