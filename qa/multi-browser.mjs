/** Fresh browser contexts, all changes through visible controls. Only outgoing
 * room codes and protocol results are retained. The host uses a temporary DB. */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {execGame,launch} from './browser.mjs'
import {until} from './rooms.mjs'
const count=Math.min(7,Math.max(2,Number(process.argv[2])||2))
const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
const browser=await launch(),clients=[]
let code
try{
 for(let i=0;i<count;i++){
  const c=await execGame(browser,host.url+'/'+(i?'#join=adventure-'+code:'#lobby'),count>=4?992:1340,count>=4?610:796)
  const {page,press,test}=c
  clients.push(c)
  page.on('websocket',ws=>{
   ws.on('framereceived',({payload})=>{
    let m=JSON.parse(payload.toString())
    if(m.type==='error')throw Error(m.text)
    if(m.type==='welcome')c.code=m.room
    if(m.type==='frame'){c.frame=m.frame;c.zones||=new Set();c.zones.add(m.frame.zone)}
   })
  })
  // Each browser registers its own account; guests arrive by invitation link.
  await page.waitForSelector('#acct-name')
  await page.fill('#acct-name','旅伴'+(i+1));await page.fill('#acct-pass','party'+(i+1)+'pw')
  await page.click('#acct-new')
  if(i){
   await page.waitForSelector('#room')
   assert.equal(await page.inputValue('#room'),code)
   await page.click('#accept')
  }else{
   await page.waitForFunction(()=>document.getElementById('veil').hidden)
   await test('home',400)
   await press('Enter')
  }
  await test('',450)
  await press(String(i+1))
  await press('Enter')
  await until(()=>c.frame?.zone===1,'opening '+(i+1),14000)
  if(!code)code=c.code
  assert.equal(c.code,code)
  console.log('Game browser',i+1,c.frame.me.name)
  await until(()=>c.frame.peers.length===i+1,'peers')
  await c.wait(780)
 }
 const lead=clients[0]
 await lead.press('p');await lead.test('team',610)
 for(const c of clients)assert.equal(c.frame.peers.length,count)
 console.log('Party assembled',clients.length,'in room',code)
 assert.ok(clients.every(c=>c.errors.length===0))
 console.log('PASS')
} finally{await browser.close();await host.close()}
