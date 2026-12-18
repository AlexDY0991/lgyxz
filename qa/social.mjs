/** Chat, friends and party invitations over the real world protocol. */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'

const host=await startHost({port:0,file:':memory:',host:'127.0.0.1'})
const register=async(name,key)=>{
 const r=await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',name,pass:'secret1',key})})
 assert.ok((await r.json()).ok)
}
const wait=(g,fn,label)=>until(()=>g.got.some(fn),label,4000)
const last=(g,type)=>g.got.filter(m=>m.type===type).at(-1)
try{
 const a=new Guest(host.url,1,'阿龙'),b=new Guest(host.url,2,'小卓'),c=new Guest(host.url,3,'路人')
 await register('阿龙号',a.key);await register('小卓号',b.key)   // c has no account
 await a.join();await b.join()
 await wait(a,m=>m.type==='chat'&&m.sys&&m.text.includes('小卓 进入'),'join notice')

 // World chat reaches everyone, cleaned and trimmed to 60 characters.
 b.send({op:'chat',text:'  你好\u202e呀  '+'哈'.repeat(80)})
 await wait(a,m=>m.type==='chat'&&m.from==='小卓','chat relayed')
 const msg=last(a,'chat')
 assert.ok(msg.text.startsWith('你好呀')&&msg.text.length===60&&!msg.text.includes('\u202e'))
 b.send({op:'chat',text:'一'});b.send({op:'chat',text:'二'})
 await wait(b,m=>m.type==='chat'&&m.sys&&/太快/.test(m.text),'rate limit')

 // A newcomer gets recent history; friends need an account.
 await c.join()
 const log=c.got.find(m=>m.type==='chatlog')
 assert.ok(log&&log.list.some(m=>m.from==='小卓'),'history on join')
 c.send({op:'friends'})
 await wait(c,m=>m.type==='social'&&/注册账号/.test(m.text),'friends need an account')

 // Friends by account name: request, accept, list, invite to party, remove.
 a.send({op:'friendAdd',name:'小卓号'})
 await wait(b,m=>m.type==='friendRequest'&&m.from==='阿龙','request delivered')
 a.send({op:'friendAdd',name:'没有这个人'})
 await wait(a,m=>m.type==='social'&&/找不到/.test(m.text),'unknown user')
 b.send({op:'friendAccept',name:'阿龙号'})
 await wait(a,m=>m.type==='social'&&/成为了好友/.test(m.text),'accept notice')
 a.send({op:'friends'})
 await until(()=>last(a,'friends')?.friends.some(f=>f.online&&f.role==='小卓'&&f.lv===1&&!f.mate),'friend online with role',4000)
 a.send({op:'invite',name:'小卓号'})
 await until(()=>b.frame.invites?.some(v=>v.from==='阿龙'),'party invite delivered')
 b.party('accept',{party:b.frame.invites[0].party})
 await until(()=>a.frame.party&&a.frame.party.id===b.frame.party?.id,'in one party')
 a.send({op:'friends'})
 await until(()=>last(a,'friends')?.friends.some(f=>f.mate),'shown as party mate',4000)
 c.send({op:'invite',name:'小卓号'})
 await wait(c,m=>m.type==='social','stranger cannot use friend invite')
 a.send({op:'friendRemove',name:'小卓号'})
 await until(()=>last(a,'friends')&&!last(a,'friends').friends.length,'removed',4000)
 console.log('Social: chat, history, limits, friend requests, party invites and removal PASS')
}finally{await host.close()}
