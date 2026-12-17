/**
 * 龙哥英雄传 · room host. Run with Node.js 22.13 or newer.
 * The default bind is local only. GAME_HOST=0.0.0.0 is opt-in for a private LAN.
 * Public deployment needs HTTPS termination and an explicit public origin.
 */
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:http'
import {basename,dirname,resolve} from 'node:path'
import {createReadStream,existsSync,statSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {WebSocketServer,WebSocket} from 'ws'
import {Game,frameDt} from './src/game.js'
import {Records,userId} from './src/records.js'
import {codeRE,secretRE} from './src/saves.js'
import {Accounts,callerOf,accountKey} from './src/accounts.js'
const ownFile=fileURLToPath(import.meta.url),base=dirname(ownFile)
const root=basename(base)==='build'?dirname(base):base
const assets=resolve(root,'public'),build=resolve(root,'build')
const mode=process.env
const send=(ws,data)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))}
function reject(ws,text){
 if(!ws||ws.rejected)return
 ws.rejected=true
 send(ws,{type:'error',text})
 try{ws.close(1008,'declined')}catch{}
}
const checkOrigin=(req,origin)=>{
 const v=req.headers.origin
 if(!v)return true // non-browser clients still need a valid personal key
 if(origin&&v===origin)return true
 if(!req.headers.host)return false
 try{
  const url=new URL(v)
  return ['http:','https:'].includes(url.protocol)&&url.host.toLowerCase()===req.headers.host.toLowerCase()
 }catch{return false}
}
function publicFile(req,res){
 const reply=(code,message='')=>{res.statusCode=code;res.end(message)}
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self' blob: ws: wss:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 if(!['GET','HEAD'].includes(req.method))return reply(405)
 const key=req.url.split('?')[0]
 if(key==='/health'){
  res.setHeader('Content-Type','application/json')
  return reply(200,JSON.stringify({game:'thirteenth-chime',version:3}))
 }
 let file,mime
 if(key==='/'||key==='/index.html'){file=resolve(build,'index.html');mime='text/html; charset=utf-8'}
 else if(key==='/game.js'){file=resolve(build,'game.js');mime='application/javascript; charset=utf-8'}
 else if(/^\/public\/(sprites\/)?[a-zA-Z0-9_]+\.webp$/.test(key)){file=resolve(assets,key.slice(8));mime='image/webp'}
 else if(/^\/public\/models\/[a-zA-Z0-9_]+\.glb$/.test(key)){file=resolve(assets,key.slice(8));mime='model/gltf-binary'}
 else return reply(404)
 if(!existsSync(file))return reply(404)
 const st=statSync(file),etag='"'+st.size.toString(16)+'-'+Math.floor(st.mtimeMs).toString(16)+'"'
 res.setHeader('Content-Type',mime);res.setHeader('ETag',etag)
 res.setHeader('Cache-Control',mime==='image/webp'||mime==='model/gltf-binary'?'private, max-age=600, must-revalidate':'no-cache')
 if(req.headers['if-none-match']===etag)return reply(304)
 res.setHeader('Content-Length',st.size)
 if(req.method==='HEAD')return res.end()
 createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}
const listIPv4=()=>Object.entries(networkInterfaces()).filter(([k])=>!/^utun|^lo|^bridge|^docker|^veth/.test(k))
 .flatMap(([,v])=>v.filter(t=>t.family==='IPv4'&&!t.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(t.address)).map(t=>t.address))

export async function startHost(opts={}){
 const host=opts.host||mode.GAME_HOST||'127.0.0.1'
 const port=Number(opts.port??mode.GAME_PORT??43971)
 const address=opts.origin||mode.GAME_ORIGIN||''
 const origin=address?new URL(address).origin:''
 const file=opts.file||mode.GAME_DB||resolve(root,'state','campaign.sqlite')
 const slots=Number(opts.slots||mode.GAME_ROOMS||24)
 const db=new Records(file),rooms=new Map(),members=new Map()
 const accounts=new Accounts(db.db)
 const online=new Map() // account name -> member
 const clean=t=>typeof t==='string'?t.normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim():''
 const announce=(room,text)=>{
  const msg={type:'chat',sys:true,text,t:Date.now()}
  room.chat.push(msg);if(room.chat.length>24)room.chat.shift()
  for(const q of room.people)send(q.ws,msg)
 }
 const recent=(m,list,limit,ms)=>{
  const now=Date.now();while(list.length&&now-list[0]>ms)list.shift()
  if(list.length>=limit)return false
  list.push(now);return true
 }
 const chat=(m,text)=>{
  text=clean(text).slice(0,60)
  if(!text)return
  const last=m.chatTimes.at(-1)||0
  if(Date.now()-last<600||!recent(m,m.chatTimes,6,10000))return send(m.ws,{type:'chat',sys:true,text:'发言太快了，稍等一下。',t:Date.now()})
  const msg={type:'chat',id:m.p.id,from:m.display,hero:m.p.hero,text,t:Date.now()}
  m.room.chat.push(msg);if(m.room.chat.length>24)m.room.chat.shift()
  for(const q of m.room.people)send(q.ws,msg)
 }
 const friendList=m=>{
  const f=accounts.friends(m.account)
  const status=r=>{
   const q=online.get(r.name)
   return {name:r.display,online:!!q?.ws,room:q?.ws?q.room.code:'',here:q?.room===m.room,hero:q?.p.hero||0,lv:q?q.p.stat.lv:0}
  }
  send(m.ws,{type:'friends',friends:f.friends.map(status),incoming:f.incoming.map(r=>r.display),outgoing:f.outgoing.map(r=>r.display)})
 }
 const social=(m,c)=>{
  if(!m.account)return send(m.ws,{type:'social',text:'注册账号后才能使用好友功能。'})
  if(c.op!=='friends'&&!recent(m,m.socialTimes,20,60000))return send(m.ws,{type:'social',text:'操作太频繁，请稍后再试。'})
  const name=typeof c.name==='string'?c.name.slice(0,24):''
  const tell=text=>send(m.ws,{type:'social',text})
  if(c.op==='friends')return friendList(m)
  if(c.op==='friendAdd'||c.op==='friendAccept'){
   const r=accounts.befriend(m.account,name)
   tell(r.text)
   const q=r.to&&online.get(r.to)
   if(q?.ws){
    if(r.state==='pending')send(q.ws,{type:'friendRequest',from:m.display})
    if(r.state==='friends'){send(q.ws,{type:'social',text:'「'+m.display+'」和你成为了好友。'});friendList(q)}
   }
   return friendList(m)
  }
  if(c.op==='friendRemove'){
   const b=accounts.unfriend(m.account,name)
   const q=online.get(b);if(q?.ws)friendList(q)
   return friendList(m)
  }
  if(c.op==='invite'){
   const b=accountKey(name),q=online.get(b)
   if(!accounts.areFriends(m.account,b))return tell('只能邀请好友。')
   if(!q?.ws)return tell('对方现在不在线。')
   if(q.room===m.room)return tell('对方已经在这个房间里。')
   send(q.ws,{type:'invite',from:m.display,room:m.room.code})
   return tell('已邀请「'+q.display+'」。')
  }
 }
 const accountRoute=(req,res)=>{
  const reply=(code,obj)=>{
   res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store')
   res.end(JSON.stringify(obj))
  }
  if(!checkOrigin(req,origin)||!String(req.headers['content-type']||'').startsWith('application/json'))return reply(403,{ok:false,error:'来源不被允许。'})
  let size=0,chunks=[]
  req.on('data',b=>{size+=b.length;if(size>2048){reply(413,{ok:false,error:'请求过大。'});req.destroy()}else chunks.push(b)})
  req.on('end',async()=>{
   if(size>2048)return
   let c
   try{c=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return reply(400,{ok:false,error:'请求格式不对。'})}
   try{reply(200,await accounts.handle(c,callerOf(req)))}
   catch(e){console.error('Account request failed',e.message);reply(500,{ok:false,error:'服务器暂时无法处理，请稍后再试。'})}
  })
 }
 const web=createServer((req,res)=>{
  if(req.url==='/account'&&req.method==='POST')return accountRoute(req,res)
  publicFile(req,res)
 })
 const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:{
  threshold:740,serverNoContextTakeover:true,clientNoContextTakeover:true,concurrencyLimit:4,zlibDeflateOptions:{level:3}
 }})
 const newRoom=(code,trial)=>{
  const match={code,trial,people:new Set(),empty:0,frame:0,chat:[]}
  const game=match.game=new Game({online:true,tag:randomUUID(),paid:(p,run,result)=>{
   const m=members.get(p.tag)
   if(m)m.receipts.push({run:run.id,result})
  }})
  rooms.set(code,match)
  return match
 }
 const save=(arr,force=false)=>{
  const list=[]
  for(const m of arr){
   const p=m.p,g=m.room.game
   if(force||m.version!==p.data.v||g.time-m.saved>5||m.receipts.length){
    g.savePosition(p)
    list.push({tag:m.tag,profile:p.data,receipts:m.receipts,member:m})
   }
  }
  if(!list.length)return
  if(!db.commit(list))throw Error('Settlement already recorded')
  for(const {member:m} of list){
   m.version=m.p.data.v;m.receipts=[];m.saved=m.room.game.time
  }
 }
 const retire=(m,leave=true)=>{
  if(leave)m.room.game.remove(m.p)
  save([m],true)
  if(m.account&&online.get(m.account)===m)online.delete(m.account)
  m.room.people.delete(m)
  if(m.room.people.size)announce(m.room,m.display+' 离开了房间')
  members.delete(m.tag);m.room.people.delete(m);m.ws=null
 }
 const reportError=(err,room)=>{
  console.error('Room halted.',err.message)
  if(!room)return
  for(const m of room.people){members.delete(m.tag);if(online.get(m.account)===m)online.delete(m.account);reject(m.ws,'房间已中止，请重新连接读取最后一次成功保存的进度。');m.ws=null}
  rooms.delete(room.code);room.people.clear()
 }
 let bound,baseUrl,share=''
 const hello=(ws,c)=>{
  if(c?.op!=='hello'||c.version!==3||typeof c.room!=='string'||c.room&&!codeRE.test(c.room)||
   typeof c.key!=='string'||!secretRE.test(c.key)||typeof c.trial!=='boolean'||!Number.isInteger(c.hero)||c.hero<1||c.hero>7||
   typeof c.nick!=='string'||c.nick.length>18)return reject(ws,'请检查版本和登录信息。')
  const tag=userId(c.key,c.trial)
  let m=members.get(tag),code=c.room
  if(m){
   if(m.ws&&m.ws.readyState===1&&!c.resume)return reject(ws,'这份进度已在游戏中。不同玩家请使用各自的浏览器资料。')
   if(m.room.code!==code&&code&&c.resume)return reject(ws,'重连房间已变化，请从标题重新进入。')
   if(code!==m.room.code&&!c.resume){
    if(m.ws&&m.ws.readyState===1)return reject(ws,'同一账号不能同时进入两个房间。')
    retire(m);m=null
   }
  }
  if(!m){
   if(c.restore&&!db.exists(c.key))return reject(ws,'这台服务器找不到该密钥，请检查是否连接了原来的房主。')
   if(c.resume&&!db.read.get(tag))return reject(ws,'找不到原来的进度，请重新登录。')
   if(!rooms.has(code)&&rooms.size>=slots)return reject(ws,'服务器房间已满，稍后再试。')
   if(code){
    const row=db.findParty.get(code)
    if(!row)return reject(ws,'找不到这个房间，请核对房间码与游戏服务器。')
    if(!!row.trial!==c.trial)return reject(ws,'请切换到与房主相同的进度模式。')
   }else code=db.make(c.trial)
   const room=rooms.get(code)||newRoom(code,c.trial)
   if(room.people.size>=7)return reject(ws,'房间已有 7 人，断线的成员保留席位 60 秒。')
   const name=c.nick.trim().replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,9)
   const p=room.game.join(db.load(tag,c.hero,c.trial),name)
   const who=accounts.nameOf(c.key)
   m={p,tag,room,version:-1,received:-1,receipts:[],saved:0,ws:null,chatTimes:[],socialTimes:[],
    account:who?.name||null,display:who?.display||name||p.name}
   p.tag=tag;members.set(tag,m);room.people.add(m)
   if(m.account){const old=online.get(m.account);if(old&&old!==m&&old.ws)reject(old.ws,'账号已在其他地方登录。');online.set(m.account,m)}
   save([m],true)
   announce(room,m.display+' 加入了房间')
  }else{
   code=m.room.code
   if(m.ws&&m.ws!==ws)reject(m.ws,'此账号已在另一连接恢复。')
   m.room.game.resume(m.p)
  }
  db.updateParty.run(Date.now(),code)
  m.ws=ws;m.received=-1;ws.member=m
  clearTimeout(ws.authTimer)
  send(ws,{type:'welcome',room:code,trial:c.trial,base:share,id:m.p.id,account:m.account?m.display:null})
  send(ws,{type:'chatlog',list:m.room.chat.slice(-12)})
  deliver(m)
 }
 const deliver=m=>{
  const ws=m.ws,p=m.p
  if(!ws||ws.readyState!==1||ws.rejected||p.disconnected)return
  if(ws.bufferedAmount>2*1024*1024){ws.terminate();return}
  if(ws.bufferedAmount>210000)return
  const frame=m.room.game.snapshot(p,m.received!==p.data.v)
  send(ws,{type:'frame',frame})
  m.received=p.data.v
 }
 const message=(ws,buf,isBinary)=>{
  if(ws.rejected)return
  const now=Date.now()
  if(now-ws.since>1000){ws.since=now;ws.count=0}
  if(++ws.count>116||isBinary)return reject(ws,'操作过于频繁，请稍候重连。')
  let c
  try{c=JSON.parse(buf.toString('utf8'))}catch{return reject(ws,'无法识别的消息。')}
  if(!c||typeof c!=='object'||Array.isArray(c))return reject(ws,'无法识别的操作。')
  if(!ws.member)return hello(ws,c)
  const m=ws.member
  if(m.ws!==ws)return
  if(c.op==='pingTime'){send(ws,{type:'pong'});return}
  if(c.op==='leave'){
   retire(m);ws.member=null;ws.close(1000,'left');return
  }
  if(c.op==='hello')return
  if(c.op==='chat')return chat(m,c.text)
  if(c.op==='friends'||c.op==='friendAdd'||c.op==='friendAccept'||c.op==='friendRemove'||c.op==='invite')return social(m,c)
  m.room.game.send(m.p,c)
 }
 web.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/chime'||!checkOrigin(req,origin)||wss.clients.size>=slots*7+24){socket.destroy();return}
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
 })
 wss.on('connection',ws=>{
  ws.alive=true;ws.count=0;ws.since=Date.now()
  ws.authTimer=setTimeout(()=>reject(ws,'登录超时。'),12000)
  ws.on('error',()=>{})
  ws.on('pong',()=>{ws.alive=true})
  ws.on('message',(buf,bin)=>{
   try{message(ws,buf,bin)}
   catch(e){console.error('Invalid request',e.message);reject(ws,'登录或处理请求失败，请稍后重新连接。')}
  })
  ws.on('close',()=>{
   clearTimeout(ws.authTimer)
   const m=ws.member
   if(!m||m.ws!==ws)return
   m.ws=null
   try{m.room.game.disconnect(m.p);save([m],true)}catch(e){reportError(e,m.room)}
  })
 })
 const tick=()=>{
  for(const room of rooms.values()){
   if(!room.people.size){
    if(++room.empty>30*20)rooms.delete(room.code)
    continue
   }
   try{
    room.empty=0
    const game=room.game
    game.tick(frameDt);room.frame++
    for(const m of room.people)if(!game.people.has(m.p.id))retire(m,false)
    save(room.people)
    if(room.frame%2===0){
     for(const m of room.people)deliver(m)
     game.flush()
    }
   }catch(err){reportError(err,room)}
  }
 }
 await new Promise((yes,no)=>{web.once('error',no);web.listen(port,host,yes)})
 bound=web.address().port
 baseUrl='http://127.0.0.1:'+bound
 const addr=host==='0.0.0.0'?listIPv4():[]
 share=origin||(addr[0]?'http://'+addr[0]+':'+bound:'')
 let last=performance.now(),clock=0
 const sim=setInterval(()=>{
  const now=performance.now();clock+=Math.min(.25,(now-last)/1000);last=now
  while(clock>=frameDt){clock-=frameDt;tick()}
 },13)
 let step=0
 const pulse=setInterval(()=>{
  for(let ws of wss.clients){
   if(!ws.alive){ws.terminate();continue}
   ws.alive=false
   if(ws.readyState===1)ws.ping()
  }
  if(++step%180===0){
   for(const r of rooms.values())db.updateParty.run(Date.now(),r.code)
   db.prune()
  }
 },10000)
 let stopped=false
 const close=async()=>{
  if(stopped)return
  stopped=true;clearInterval(sim);clearInterval(pulse)
  save(members.values(),true)
  for(const ws of wss.clients){ws.member=null;clearTimeout(ws.authTimer);ws.terminate()}
  wss.close()
  web.closeAllConnections()
  await new Promise(yes=>web.close(yes))
  db.close()
 }
 return {url:baseUrl,share,close,port:bound}
}
if(process.argv[1]&&resolve(process.argv[1])===ownFile){
 const proc=await startHost()
 console.log('龙哥英雄传 · 第十三响\n本机游玩 '+proc.url+'/')
 if(proc.share)console.log('队友可访问 '+proc.share+'/')
 console.log('房间运行中。按 Ctrl+C 保存并结束。')
 for(const sig of ['SIGTERM','SIGINT','SIGHUP'])process.once(sig,()=>proc.close().then(()=>process.exit(0)))
}
