/** Two fresh browsers: register, add each other as friends, join a friend's
 * room from the list, then chat. Everything through visible controls. */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {execGame,launch} from './browser.mjs'
import {until} from './rooms.mjs'

const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
const browser=await launch()
const shots=process.argv.includes('--shots')?path.resolve(process.argv[process.argv.indexOf('--shots')+1]||'.'):null
const snap=async(c,name)=>{if(shots)await c.page.screenshot({path:path.join(shots,name+'.png')})}
async function player(name,hero){
 const c=await execGame(browser,host.url+'/#lobby',1280,760)
 c.page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload.toString())
  if(m.type==='welcome')c.room=m.room
  if(m.type==='frame')c.frame=m.frame
  if(m.type==='error')c.error=m.text
  if(!['frame'].includes(m.type)&&process.env.DEBUG)console.log(name,JSON.stringify(m).slice(0,160))
 }))
 await c.page.waitForSelector('#acct-name')
 await c.page.fill('#acct-name',name);await c.page.fill('#acct-pass','secret1')
 await c.page.click('#acct-new')
 await c.page.waitForFunction(()=>document.getElementById('veil').hidden)
 await c.press('Enter');await c.wait(500);await c.press(String(hero));await c.press('Enter')
 await until(()=>c.frame?.me,name+' in game',15000)
 await c.wait(600)
 return c
}
try{
 const a=await player('阿龙',1),b=await player('小卓',2)
 assert.notEqual(a.room,b.room)

 // A sends a friend request from the friends panel (O).
 await a.press('o');await a.page.waitForSelector('#friend-name')
 await a.page.fill('#friend-name','小卓');await a.page.click('#accept')
 await a.page.waitForFunction(()=>/等待对方通过/.test(document.getElementById('friend-list')?.textContent))
 // B sees the request and accepts.
 await b.page.waitForFunction(()=>/想加你为好友/.test(document.getElementById('chatlog')?.textContent))
 await b.press('o');await b.page.waitForSelector('#friend-list button[data-op=friendAccept]')
 await b.page.click('#friend-list button[data-op=friendAccept]')
 await b.page.waitForFunction(()=>/阿龙/.test(document.getElementById('friend-list')?.textContent)&&/在线/.test(document.getElementById('friend-list')?.textContent))
 await snap(b,'social-1-friends')
 // B joins A's room straight from the list.
 await b.page.click('#friend-list button[data-op=join]')
 await until(()=>b.room===a.room&&b.frame?.peers?.length===2,'B joined A',15000)
 await a.wait(800)

 // Chat: A closes the friends panel, types with Enter, B sees it in the log.
 await a.press('Escape');await a.wait(200)
 await a.press('Enter');await a.page.waitForSelector('#chatline:not([hidden])')
 await a.page.keyboard.type('一起去打鲸鱼吗');await a.page.keyboard.press('Enter')
 await b.page.waitForFunction(()=>/阿龙.*一起去打鲸鱼吗/.test(document.getElementById('chatlog')?.textContent))
 await b.wait(300);await snap(b,'social-2-chat')
 // Movement keys do nothing while typing.
 const x0=b.frame.me.x
 await b.press('Enter');await b.page.keyboard.type('wwww 好');await b.wait(400)
 assert.ok(Math.abs(b.frame.me.x-x0)<1,'no movement while typing')
 await b.page.keyboard.press('Enter')
 await a.page.waitForFunction(()=>/小卓.*wwww 好/.test(document.getElementById('chatlog')?.textContent))
 assert.ok(!a.error&&!b.error,a.error||b.error)
 assert.ok(a.errors.length===0&&b.errors.length===0,[...a.errors,...b.errors].join('\n'))
 console.log('Social browser flow PASS',a.room)
}finally{await browser.close();await host.close()}
