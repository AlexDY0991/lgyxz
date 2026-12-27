/** Two fresh browsers: register, add each other as friends, invite a friend
 * into a party from the list, then chat. Everything through visible controls. */
import {strict as assert} from 'node:assert'
import path from 'node:path'
import {startHost} from '../server.mjs'
import {execGame,launch,enterOnline} from './browser.mjs'
import {until} from './rooms.mjs'

const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
const browser=await launch()
const shots=process.argv.includes('--shots')?path.resolve(process.argv[process.argv.indexOf('--shots')+1]||'.'):null
// For software GPUs running two clients, keep the first world image under
// the live HUD. The normal run and screenshot mode always render both maps.
const still=process.argv.includes('--static-scene')&&!shots
const snap=async(c,name)=>{if(shots)await c.page.screenshot({path:path.join(shots,name+'.png')})}
async function player(name,hero){
 const c=await execGame(browser,host.url+'/?qa',1280,760,
  still?"localStorage.setItem('longge.chimes.v3.config',JSON.stringify({sound:false,quality:'low',saver:true}))":null)
 c.page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload.toString())
  if(m.type==='frame')c.frame=m.frame
  if(m.type==='error')c.error=m.text
  if(!['frame'].includes(m.type)&&process.env.DEBUG)console.log(name,JSON.stringify(m).slice(0,160))
 }))
 await enterOnline(c,name,name+'侠',hero)
 await until(()=>c.frame?.me,name+' in game',15000)
 await c.page.waitForFunction(()=>qaGame.inWorld&&!qaGame.loading&&qaGame.friendData)
 if(still)await c.page.evaluate(()=>{qaGame.engine.draw=()=>{}})
 await c.wait(600)
 return c
}
try{
 const a=await player('阿龙',1),b=await player('小卓',2)

 // A sends a friend request from the friends panel (O).
 await a.press('o');await a.page.waitForSelector('#friend-name')
 await a.page.fill('#friend-name','小卓');await a.page.click('#friend-send')
 await a.page.waitForFunction(()=>/等待对方通过/.test(document.getElementById('friend-list')?.textContent))
 // B sees the request and accepts.
 await b.page.waitForFunction(()=>/想加你为好友/.test(document.getElementById('chatlog')?.textContent))
 await b.press('o');await b.page.click('#requests');await b.page.waitForSelector('#friend-list button[data-op=friendAccept]')
 await b.page.click('#friend-list button[data-op=friendAccept]')
 await b.page.waitForFunction(()=>/阿龙/.test(document.getElementById('friend-list')?.textContent)&&/在线/.test(document.getElementById('friend-list')?.textContent))
 await snap(b,'social-1-friends')
 await b.page.click('[data-op=whisper]')
 await b.page.fill('#dm-text','今晚一起打黑日王座吗？')
 await b.press('Enter')
 await b.page.waitForFunction(()=>document.querySelector('#dm-log .mine')?.textContent.includes('黑日王座'))
 await a.page.click('#my-friends')
 await a.page.waitForFunction(()=>document.querySelector('[data-op=whisper]')?.textContent.includes('1'))
 await a.page.click('[data-op=whisper]')
 await a.page.waitForFunction(()=>document.querySelector('#dm-log')?.textContent.includes('黑日王座'))
 await a.page.fill('#dm-text','八点见，我带治疗。')
 await a.page.click('#accept')
 await b.page.waitForFunction(()=>document.querySelector('#dm-log')?.textContent.includes('八点见'))
 await b.page.fill('#dm-text','好，我玩小曹。')
 await b.page.evaluate(()=>qaGame.send({op:'friends'}))
 await b.wait(500)
 assert.equal(await b.page.inputValue('#dm-text'),'好，我玩小曹。')
 assert.ok(!(await b.page.textContent('#chatlog')).includes('八点见'))
 await snap(b,'social-3-private')
 // B invites A into a party straight from the list; A accepts in the P panel.
 await b.page.click('#dm-acts button[data-op=invite]')
 await until(()=>a.frame.invites?.length,'invite reached A',8000)
 await b.press('Escape')
 await a.press('Escape');await a.wait(200)     // A still has the friends panel open
 await a.press('p');await a.wait(300)
 await a.click(a.w/2-172,a.h/2+74)
 await until(()=>a.frame.party&&a.frame.party.id===b.frame.party?.id&&b.frame.peers.length===2,'A joined B',15000)
 await a.press('Escape')
 await a.wait(800)

 // Chat: A types with Enter, B sees it in the log.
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
 await a.ctx.close()
 const mail=await b.page.evaluate(()=>{const a=qaGame.ui.areas.find(a=>a.id==='panelfriends');return [a.x+a.w/2,a.y+a.h/2]})
 await b.click(...mail)
 await b.page.waitForFunction(()=>document.querySelector('#friend-list')?.textContent.includes('离线'))
 await snap(b,'social-4-offline')
 await b.page.click('[data-op=whisper]')
 await b.page.fill('#dm-text','上线后记得带强化石')
 await b.press('Enter')
 await b.page.waitForFunction(()=>document.querySelector('#dm-log')?.textContent.includes('上线后'))
 assert.ok(!b.errors.length,b.errors.join('\\n'))
 console.log('Social browser flow PASS')
}finally{await browser.close();await host.close()}
