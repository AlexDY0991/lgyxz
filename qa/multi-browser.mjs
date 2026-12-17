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
  const c=await execGame(browser,host.url+'/'+(i?'#join=trial-'+code:'#lobby'),count>=4?992:1340,count>=4?610:796)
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
  await page.fill('#nick','旅伴'+(i+1))
  if(!i)await page.selectOption('#mode','trial')
  if(i){assert.equal(await page.inputValue('#mode'),'trial');assert.equal(await page.inputValue('#room'),code)}
  if(i===0)await test('lobby')
  await page.click('#accept');await test('',450)
  if(i)await press(String(i+1))
  await press('Enter')
  await until(()=>c.frame?.zone===1,'opening '+(i+1),14000)
  if(!code)code=c.code
  assert.equal(c.code,code)
  console.log('Game browser',i+1,c.frame.me.name)
  assert.equal(c.frame.me.stat.lv,20)
  await until(()=>c.frame.peers.length===i+1,'peers')
  await c.wait(780)
 }
 const lead=clients[0]
 await lead.test('onlineGate',1100)
 for(let [i,c] of clients.entries()){
  await c.press('p')
  await c.test(i===0?'team':'',570)
  await c.click(c.w/2+275,c.h/2+277)
  await until(()=>lead.frame?.prep?.ready?.length===i+1,'ready '+i,10000)
  await c.wait(290)
 }
 await lead.press('p');await lead.test('teamfull',610)
 await lead.click(lead.w/2+365,lead.h/2+276)
 await until(()=>clients.every(c=>c.frame.zone===11&&c.frame.peers.filter(q=>q.same).length===count),'joint entry',11000)
 for(const [i,c] of clients.entries())await c.test(i===0?'teamPlay':'',1100)
 await lead.press('g')
 await lead.test('teamWalk',1800)
 console.log('Party assembled and launched',clients.length,lead.frame.zone)
 assert.ok(clients.every(c=>c.errors.length===0))
 console.log('PASS')
} finally{await browser.close();await host.close()}
