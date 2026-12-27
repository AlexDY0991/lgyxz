/** Chat, friends and party invitations over the real world protocol. */
import {strict as assert} from 'node:assert'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'

import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'

const tmp=fs.mkdtempSync(path.join(tmpdir(),'chime-social-'))
const start=()=>startHost({port:0,file:path.join(tmp,'test.sqlite'),host:'127.0.0.1'})
let host=await start()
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

 const id=g=>last(g,'friends').playerId,aid=id(a),bid=id(b)
 assert.match(aid,/^#[1-9]\d{7}$/);assert.notEqual(aid,bid)
 assert(!JSON.stringify(b.frame).includes(aid))
 a.send({op:'friendAdd',name:aid})
 await wait(a,m=>m.type==='social'&&/自己/.test(m.text),'self by number')
 a.send({op:'friendAdd',name:'#1234'})
 await wait(a,m=>m.type==='social'&&/1234/.test(m.text),'bad number')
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
 await wait(b,m=>m.type==='friendRequest'&&m.from==='阿龙号'&&m.role==='阿龙','request delivered')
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
 // Whispers are separate from party, speech bubbles and public history.
 const dm=(g,name,text)=>g.send({op:'whisper',name,text})
 dm(a,'小卓号','私信一')
 await wait(b,m=>m.type==='whisper'&&!m.mine&&m.name==='阿龙号'&&m.text==='私信一','inbox')
 await wait(a,m=>m.type==='whisper'&&m.mine&&m.name==='小卓号','sender echo')
 assert.ok(!c.got.some(m=>JSON.stringify(m).includes('私信一')))
 assert.ok(!a.got.some(m=>m.type==='chat'&&m.text==='私信一'))
 const unread=g=>last(g,'friends')?.friends[0]?.unread
 await until(()=>unread(b)===1,'online unread')
 b.send({op:'read',name:'阿龙号',id:last(b,'whisper').id})
 await until(()=>unread(b)===0,'read receipt')
 const outsider=new Guest(host.url,3,'第三人')
 await register('旁观号',outsider.key);await outsider.join()
 assert.ok(!JSON.stringify(last(outsider,'chatlog')).includes('私信一'))
 outsider.send({op:'history',name:'阿龙号'})
 dm(outsider,'阿龙号','不允许发')
 await until(()=>outsider.got.filter(m=>m.type==='social'&&/只能与/.test(m.text)).length===2,'nonfriend denied')
 assert.ok(!last(outsider,'history'))
 dm(a,'小卓号','x'.repeat(201))
 await wait(a,m=>m.type==='social'&&/200/.test(m.text),'message size')
 const left=Date.now()
 b.cut()
 await until(()=>{a.send({op:'friends'});return last(a,'friends').friends[0].online===false},'disconnected')
 const seen=last(a,'friends').friends[0].lastSeen
 assert.ok(seen>=left&&seen<=Date.now())
 dm(a,'小卓号','离线留言')
 await wait(a,m=>m.type==='whisper'&&m.text==='离线留言','stored')
 await host.close();host=await start()
 const x=new Guest(host.url,1,'阿龙',a.key),y=new Guest(host.url,2,'小卓',b.key)
 await x.join()
 assert.equal(last(x,'friends').friends[0].lastSeen,seen)
 await y.join()
 assert.equal(unread(y),1)
 y.send({op:'history',name:'阿龙号'})
 await wait(y,m=>m.type==='history','history on restart')
 assert.deepEqual(last(y,'history').list.map(m=>m.text),['私信一','离线留言'])
 x.send({op:'friendRemove',name:'小卓号'})
 await until(()=>!last(x,'friends').friends.length&&!last(y,'friends').friends.length,'removed',4000)
 dm(y,'阿龙号','删除后不能发')
 await wait(y,m=>m.type==='social'&&/只能与/.test(m.text),'removed friend blocked')
 assert.equal(id(x),aid);assert.equal(id(y),bid)
 x.send({op:'friendAdd',name:bid})
 await wait(y,m=>m.type==='friendRequest','new request')
 y.send({op:'friendAccept',name:'阿龙号'})
 await until(()=>last(x,'friends').friends.length===1,'accepted again')
 x.send({op:'history',name:'小卓号'})
 await wait(x,m=>m.type==='history'&&m.list.length===0,'no history after removal')
 console.log('Social: chat, party, friends, private messages, last seen, offline delivery, restart and removal PASS')
}finally{await host.close();fs.rmSync(tmp,{recursive:true,force:true})}
