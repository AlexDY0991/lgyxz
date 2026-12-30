/** Register in one fresh browser, sign in from another, and check both end up
 * with the same progress credential and the same character on the server;
 * then reset the password with the recovery key from a third. */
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
 const c=await execGame(browser,host.url+'/',1280,760)
 c.page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload.toString())
  if(m.type==='error')c.error=m.text
  if(m.type==='frame')c.frame=m.frame
 }))
 // Without an account the home screen offers only sign-in.
 // Keys count from the first drawn frame on, a moment after loading ends.
 for(let i=0;i<8&&!await c.page.locator('#acct-name').count();i++)await c.press('Enter')
 await c.page.waitForSelector('#acct-name')
 return c
}
// Asking for a new account first and filling the form in after that works too.
const early=async()=>{
 const c=await open();await c.page.click('#acct-new');assert.match(await c.page.textContent('#accept'),/创建账号/)
 await c.page.fill('#acct-name','先点注册');await c.page.fill('#acct-pass','chime13');await c.page.click('#accept');await signedIn(c.page);await c.page.context().close()
}
// After the prologue comes the first chapter, which has its own way out.
const past=async c=>{await c.wait(6000);await c.press('Escape');await c.wait(4000);await c.press('Escape');await c.wait(500);await c.page.mouse.click(778,474)}
const snap=async(c,name)=>{if(shots)await c.page.screenshot({path:path.join(shots,name+'.png')})}
const signedIn=page=>page.waitForFunction(()=>JSON.parse(localStorage.getItem('longge.chimes.v3.account'))&&document.getElementById('veil').hidden)
try{
 await early()
 // Browser A: register, then start the adventure from the home screen.
 const a=await open()
 await a.page.fill('#acct-name','龙哥');await a.page.fill('#acct-pass','chime13')
 await snap(a,'acct-1-form')
 await a.page.click('#acct-new')
 await signedIn(a.page);await a.wait(400)
 await snap(a,'acct-2-home')
 const key=await cred(a.page)
 assert.match(key,/^LG-/)
 // Straight from the form to the class choice.
 await a.wait(900)
 await a.press('Enter')                     // pick the class → name it
 await a.page.fill('#hero-name','铁拳龙哥');await a.press('Enter')
 // Into the world with no further step: the prologue comes first.
 await a.page.click('.cinema .skip',{timeout:15000})
 await past(a)
 await until(()=>a.frame?.me,'A enters the game',15000)
 const hero=a.frame.me.name
 await a.ctx.close()

 // Browser B: a different device. Wrong password first, then the right one.
 const b=await open()
 await b.page.fill('#acct-name','龙哥');await b.page.fill('#acct-pass','wrongpass')
 await b.page.click('#accept')
 await b.page.waitForFunction(()=>/不正确/.test(document.getElementById('modal-msg')?.textContent))
 await b.page.fill('#acct-pass','chime13');await b.page.click('#accept')
 await signedIn(b.page)
 assert.equal(await cred(b.page),key,'same credential after login')
 await b.press('Enter')                     // list, with the notice board over it
 await b.wait(1200)
 await b.press('Enter');await b.wait(500);await b.press('Enter')   // read → same character
 // Still level 1 and new to this device, so the prologue shows here too.
 await b.page.click('.cinema .skip',{timeout:15000})
 await past(b)
 await until(()=>b.frame?.me,'B enters the game',15000)
 assert.equal(b.frame.me.name,hero);assert.equal(hero,'铁拳龙哥')
 assert.ok(!b.error,b.error)
 await snap(b,'acct-3-in-game')

 // Forgotten password: reset with the recovery key on a third device.
 const c=await open()
 await c.page.click('summary')
 await c.page.fill('#acct-key',key);await c.page.fill('#acct-next','fresh123')
 await c.page.click('#acct-reset')
 // The characters open by themselves, with the notice board over them.
 await c.page.waitForFunction(()=>JSON.parse(localStorage.getItem('longge.chimes.v3.account')))
 assert.equal(await cred(c.page),key)
 console.log('Account browser flow PASS',hero)
}finally{
 await browser.close();await host.close()
 fs.rmSync(dir,{recursive:true,force:true})
}
