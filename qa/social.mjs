/** Chat and friends over the real room protocol, with registered accounts. */
import WebSocket from 'ws'
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {createSecret} from '../src/saves.js'
import {until} from './rooms.mjs'

const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
const register=async(name,key)=>{
 const r=await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name,pass:'secret1',key})})
 assert.ok((await r.json()).ok)
}
class Player{
 constructor(name,hero){this.name=name;this.hero=hero;this.key=createSecret();this.got=[]}
 async join(room=''){
  this.got=[];this.room=null
  const ws=this.ws=new WebSocket(host.url.replace(/^http/,'ws')+'/chime',{origin:host.url})
  ws.on('open',()=>this.send({op:'hello',version:3,hero:this.hero,key:this.key,nick:this.name,trial:false,room}))
  ws.on('message',b=>{
   if(this.ws!==ws)return
   const m=JSON.parse(b.toString())
   if(m.type==='welcome')this.room=m.room
   else if(m.type==='frame')this.id??=m.frame.me.id
   else if(m.type==='error')this.error=m.text
   else this.got.push(m)
  })
  await until(()=>this.room||this.error,'join '+this.name)
  assert.ok(!this.error,this.error)
  return this
 }
 send(o){if(this.ws.readyState===1)this.ws.send(JSON.stringify(o))}
 last(type){return this.got.filter(m=>m.type===type).at(-1)}
 wait(fn,label){return until(()=>this.got.some(fn),label,4000)}
}
try{
 const a=new Player('阿龙',1),b=new Player('小卓',2),c=new Player('路人',3)
 await register('阿龙',a.key);await register('小卓',b.key)   // c has no account
 await a.join();await b.join(a.room)
 await a.wait(m=>m.type==='chat'&&m.sys&&m.text.includes('小卓 加入'),'join notice')

 // Chat reaches everyone in the room, cleaned and trimmed to 60 characters.
 b.send({op:'chat',text:'  你好\u202e呀  '+'哈'.repeat(80)})
 await a.wait(m=>m.type==='chat'&&m.from==='小卓','chat relayed')
 const msg=a.last('chat')
 assert.ok(msg.text.startsWith('你好呀')&&msg.text.length===60&&!msg.text.includes('\u202e'))
 // Too fast: the second line inside 0.6s is refused with a notice to the sender only.
 b.send({op:'chat',text:'一'});b.send({op:'chat',text:'二'})
 await b.wait(m=>m.type==='chat'&&m.sys&&/太快/.test(m.text),'rate limit')

 // A newcomer gets recent history.
 await c.join(a.room)
 const log=c.got.find(m=>m.type==='chatlog')
 assert.ok(log&&log.list.some(m=>m.from==='小卓'),'history on join')
 c.send({op:'friends'})
 await c.wait(m=>m.type==='social'&&/注册账号/.test(m.text),'friends need an account')

 // Friends: request, accept, list, invite to another room, remove.
 b.send({op:'leave'});await a.wait(m=>m.type==='chat'&&m.sys&&m.text.includes('小卓 离开'),'leave notice')
 b.got=[];await b.join()   // b now in its own room
 assert.notEqual(b.room,a.room)
 a.send({op:'friendAdd',name:'小卓'})
 await b.wait(m=>m.type==='friendRequest'&&m.from==='阿龙','request delivered')
 a.send({op:'friendAdd',name:'没有这个人'})
 await a.wait(m=>m.type==='social'&&/找不到/.test(m.text),'unknown user')
 b.send({op:'friendAccept',name:'阿龙'})
 await a.wait(m=>m.type==='social'&&/成为了好友/.test(m.text),'accept notice')
 a.send({op:'friends'})
 await until(()=>a.last('friends')?.friends.some(f=>f.name==='小卓'&&f.online&&f.room===b.room),'friend online with room',4000)
 a.send({op:'invite',name:'小卓'})
 await b.wait(m=>m.type==='invite'&&m.from==='阿龙'&&m.room===a.room,'invite delivered')
 c.send({op:'invite',name:'小卓'})
 // b follows the invite into a's room
 b.send({op:'leave'});await new Promise(r=>setTimeout(r,200));await b.join(a.room)
 assert.equal(b.room,a.room)
 a.send({op:'friendRemove',name:'小卓'})
 await until(()=>a.last('friends')&&!a.last('friends').friends.length,'removed',4000)
 console.log('Social: chat, history, limits, friend requests, invites and removal PASS')
}finally{await host.close()}
