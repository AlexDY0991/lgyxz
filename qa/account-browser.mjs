/** Register in one fresh browser, sign in from another, and check both end up
 * with the same progress credential and the same character on the server. */
import {strict as assert} from 'node:assert'
import {tmpdir} from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {startHost} from '../server.mjs'
import {execGame,launch} from './browser.mjs'
import {until} from './rooms.mjs'

const dir=fs.mkdtempSync(path.join(tmpdir(),'longge-acctb-'))
const host=await startHost({port:0,file:path.join(dir,'c.sqlite'),host:'127.0.0.1'})
const browser=await launch()
const shots=process.argv.includes('--shots')?path.resolve(process.argv[process.argv.indexOf('--shots')+1]||'.'):null
const cred=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('longge.chimes.v3.credential')))
async function open(){
 const c=await execGame(browser,host.url+'/#lobby',1280,760)
 c.page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload.toString())
  if(m.type==='error')c.error=m.text
  if(m.type==='frame')c.frame=m.frame
 }))
 await c.page.waitForSelector('#acct-go')
 return c
}
const snap=async(c,name)=>{if(shots)await c.page.screenshot({path:path.join(shots,name+'.png')})}
try{
 // Browser A: register, then enter the game once so the server keeps a profile.
 const a=await open()
 assert.match(await a.page.textContent('#acct'),/还没有账号/)
 await snap(a,'acct-1-lobby')
 await a.page.click('#acct-go')
 await a.page.fill('#acct-name','龙哥');await a.page.fill('#acct-pass','chime13')
 await snap(a,'acct-2-form')
 await a.page.click('#acct-new')
 await a.page.waitForFunction(()=>document.getElementById('acct')?.textContent.includes('龙哥'))
 await snap(a,'acct-3-registered')
 const key=await cred(a.page)
 assert.match(key,/^LG-/)
 await a.page.click('#accept');await a.wait(450);await a.press('Enter')
 await until(()=>a.frame?.me,'A enters the game',15000)
 const hero=a.frame.me.name
 await a.ctx.close()

 // Browser B: a different device. Wrong password first, then the right one.
 const b=await open()
 await b.page.click('#acct-go')
 await b.page.fill('#acct-name','龙哥');await b.page.fill('#acct-pass','wrongpass')
 await b.page.click('#accept')
 await b.page.waitForFunction(()=>/不正确/.test(document.getElementById('modal-msg')?.textContent))
 await b.page.fill('#acct-pass','chime13');await b.page.click('#accept')
 await b.page.waitForFunction(()=>document.getElementById('acct')?.textContent.includes('龙哥'))
 assert.equal(await cred(b.page),key,'same credential after login')
 await b.page.click('#accept');await b.wait(450);await b.press('Enter')
 await until(()=>b.frame?.me,'B enters the game',15000)
 assert.equal(b.frame.me.name,hero)
 assert.ok(!b.error,b.error)
 await snap(b,'acct-4-in-game')
 console.log('Account browser flow PASS',hero)
}finally{
 await browser.close();await host.close()
 fs.rmSync(dir,{recursive:true,force:true})
}
