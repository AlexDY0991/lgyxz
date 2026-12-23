/** Fresh browser contexts, all changes through visible controls: each one
 * registers, creates a character and enters the shared world; the first
 * invites the others by name from the party panel and they accept there. */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {execGame,launch,enterOnline} from './browser.mjs'
import {until} from './rooms.mjs'
import {PARTY_MAX} from '../src/core.js'
const count=Math.min(PARTY_MAX,Math.max(2,Number(process.argv[2])||2))
const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
const browser=await launch(),clients=[]
try{
 for(let i=0;i<count;i++){
  const c=await execGame(browser,host.url+'/?qa',count>=4?992:1340,count>=4?610:796)
  const {page,test}=c
  clients.push(c)
  page.on('websocket',ws=>{
   ws.on('framereceived',({payload})=>{
    const m=JSON.parse(payload.toString())
    if(m.type==='error')throw Error(m.text)
    if(m.type==='frame'){c.frame=m.frame;c.zones||=new Set();c.zones.add(m.frame.zone)}
   })
  })
  c.name='角色'+(i+1)
  await enterOnline(c,'旅伴'+(i+1),c.name,i+1)
  if(!i)await test('entering',300)
  await until(()=>c.frame?.zone===1,'opening '+(i+1),14000)
  assert.equal(c.frame.me.name,c.name)
  console.log('Game browser',i+1,c.frame.me.name)
  await c.wait(500)
 }
 const lead=clients[0]
 for(const c of clients.slice(1)){
  await lead.press('p');await lead.wait(300)
  await lead.click(lead.w/2-458,lead.h/2+276)          // 邀请玩家
  await lead.page.waitForSelector('#invite-name')
  await lead.page.fill('#invite-name',c.name);await lead.press('Enter')
  await lead.press('Escape')                           // close the party panel again
  await until(()=>c.frame.invites?.length,'invite reached '+c.name)
  await c.press('p');await c.wait(300)
  if(c===clients[1])await c.test('invited',100)
  await c.click(c.w/2-172,c.h/2+74)                    // 加入
  await until(()=>c.frame.party&&c.frame.party.id===lead.frame.party?.id,c.name+' joined')
  await c.press('Escape')
 }
 await until(()=>clients.every(c=>c.frame.peers.length===count),'everyone sees the party')
 await lead.test('team',610)
 console.log('Party assembled',clients.length)
 assert.ok(clients.every(c=>c.errors.length===0))
 console.log('PASS')
} finally{await browser.close();await host.close()}
