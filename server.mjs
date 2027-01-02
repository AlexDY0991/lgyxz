/**
 * 第十三声 · world host. Run with Node.js 22.13 or newer.
 * The default bind is local only. GAME_HOST=0.0.0.0 is opt-in for a private LAN.
 * Public deployment needs HTTPS termination and an explicit public origin.
 */
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:http'
import {basename,dirname,resolve} from 'node:path'
import {createReadStream,existsSync,statSync,readFileSync} from 'node:fs'
import {brotliCompress,gzip,constants as Z} from 'node:zlib'
import {randomUUID} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {WebSocketServer,WebSocket} from 'ws'
import {Game,frameDt} from './src/game.js'
import trio from './src/trio.js'
import {createProfile} from './src/loot.js'
import {playable,successor,PROTOCOL} from './src/core.js'
import {Records,digest,GONE} from './src/records.js'
import {secretRE,nameRE,cleanHeroName} from './src/saves.js'
import {Mirrors} from './src/mirrors.js'
import {Accounts,Limiter,callerOf,accountKey} from './src/accounts.js'
import {Cards} from './src/cards.js'
import {Auction} from './src/auction.js'
import {wearError} from './src/gear.js'
import {Words} from './src/words.js'
import {Wards,REASONS,FOREVER,when} from './src/wards.js'
import {weekView} from './src/decree.js'
import {build as buildRanks,entry as rankEntry,nextTurn,BOARDS} from './src/ranks.js'
import {level,touch} from './src/loot.js'
import {arrive} from './src/tales/list.js'
import {SKY_OPEN,SKY_TOP,COURSES,judge,keep,skyBoards} from './src/sky.js'
const ownFile=fileURLToPath(import.meta.url),base=dirname(ownFile)
const root=basename(base)==='build'?dirname(base):base
const assets=resolve(root,'public'),build=resolve(root,'build')
const mode=process.env
const send=(ws,data)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data),{compress:data.type==='frame'})}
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
// Scripts and pages shrink to about a third. Each is compressed once per
// build and kept; a reverse proxy leaves an already encoded reply alone.
const packed=new Map()
function pack(file,etag,kind){
 const key=file+kind,old=packed.get(key)
 if(old?.etag===etag)return old.data
 const data=new Promise((yes,no)=>{
  const raw=readFileSync(file),done=(e,b)=>e?no(e):yes(b)
  if(kind==='br')brotliCompress(raw,{params:{[Z.BROTLI_PARAM_QUALITY]:9}},done)
  else gzip(raw,{level:9},done)
 })
 // Forget parts of earlier builds.
 for(const [k,v] of packed)if(v.file!==file&&!existsSync(v.file))packed.delete(k)
 packed.set(key,{etag,data,file})
 data.catch(()=>packed.delete(key))
 return data
}
function publicFile(req,res){
 const reply=(code,message='')=>{res.statusCode=code;res.end(message)}
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self' blob: ws: wss:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 if(!['GET','HEAD'].includes(req.method))return reply(405)
 const key=req.url.split('?')[0]
 if(key==='/health'){
  res.setHeader('Content-Type','application/json')
  return reply(200,JSON.stringify({game:'thirteenth-chime',version:3}))
 }
 let file,mime
 if(key==='/'||key==='/index.html'){file=resolve(build,'index.html');mime='text/html; charset=utf-8'}
 else if(key==='/news.json'){file=resolve(assets,'news.json');mime='application/json'}
 else if(/^\/privacy(-en)?(\.html)?$/.test(key)){file=resolve(assets,key.includes('-en')?'privacy-en.html':'privacy.html');mime='text/html; charset=utf-8'}
 else if(/^\/support(\.html)?$/.test(key)){file=resolve(assets,'support.html');mime='text/html; charset=utf-8'}
 else if(key==='/public/fonts/brush.woff2'){file=resolve(assets,'fonts/brush.woff2');mime='font/woff2'}
 else if(/^\/public\/fonts\/(cinzel|serif|story)\.woff2$/.test(key)){file=resolve(assets,key.slice(8));mime='font/woff2'}
 else if(/^\/public\/audio\/(?:[psm]\d|film\d|(?:en_)?(?:pick|ult)\d{1,2}|ch\d+_[a-z]\d{2})\.mp3$/.test(key)){file=resolve(assets,key.slice(8));mime='audio/mpeg'}
 // The flying game (sky/): three files named by their content, plus pictures and fonts.
 else if(/^\/sky-[A-F0-9]{8}\.(js|css|html)$/.test(key)){file=resolve(build,key.slice(1));mime={js:'application/javascript',css:'text/css',html:'text/html'}[key.slice(key.lastIndexOf('.')+1)]+'; charset=utf-8'}
 else if(/^\/public\/sky\/[a-z0-9-]+\.(jpg|webp|woff2)$/.test(key)){file=resolve(assets,key.slice(8));mime={jpg:'image/jpeg',webp:'image/webp'}[key.split('.').pop()]||'font/woff2'}
 else if(/^\/part-[A-Z0-9]{8}\.js$/.test(key)){file=resolve(build,key.slice(1));mime='application/javascript; charset=utf-8'}
 else if(key==='/game.js'){file=resolve(build,'game.js');mime='application/javascript; charset=utf-8'}
 else if(/^\/public\/icon(48|180)\.png$/.test(key)){file=resolve(assets,key.slice(8));mime='image/png'}
 else if(/^\/public\/(sprites\/)?[a-zA-Z0-9_]+\.webp$/.test(key)){file=resolve(assets,key.slice(8));mime='image/webp'}
 else if(/^\/public\/film\/[a-z0-9]+\.mp4$/.test(key)){file=resolve(assets,key.slice(8));mime='video/mp4'}
 else if(/^\/public\/models\/[a-zA-Z0-9_]+\.glb$/.test(key)){file=resolve(assets,key.slice(8));mime='model/gltf-binary'}
 else return reply(404)
 if(!existsSync(file))return reply(404)
 const st=statSync(file),version=st.size.toString(16)+'-'+Math.floor(st.mtimeMs).toString(16)
 const accept=String(req.headers['accept-encoding']||'')
 const kind=/^(text|application)\//.test(mime)?/\bbr\b/.test(accept)?'br':/\bgzip\b/.test(accept)?'gzip':'':''
 const etag='"'+version+(kind&&'-'+kind)+'"'
 // Addresses with ?v= carry a content hash (build.mjs), so they never change.
 const fixed=/^\/(part|sky)-/.test(key)||key.startsWith('/public/')&&/[?&]v=[0-9a-f]{16}$/.test(req.url)
 res.setHeader('Content-Type',mime);res.setHeader('ETag',etag)
 res.setHeader('Cache-Control',fixed?'private, max-age=31536000, immutable':mime==='image/webp'||mime==='audio/mpeg'||mime==='video/mp4'||mime==='model/gltf-binary'?'private, max-age=600, must-revalidate':'no-cache')
 if(/^(text|application)\//.test(mime))res.setHeader('Vary','Accept-Encoding')
 if(req.headers['if-none-match']===etag)return reply(304)
 if(kind){
  pack(file,version,kind).then(data=>{
   res.setHeader('Content-Encoding',kind);res.setHeader('Content-Length',data.length)
   res.end(req.method==='HEAD'?undefined:data)
  }).catch(()=>res.destroy())
  return
 }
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
 const db=new Records(file),members=new Map()
 const accounts=new Accounts(db.db),cards=new Cards(db.db,opts.apple),mirrors=new Mirrors(db.db,accounts)
 const online=new Map() // account name -> member
 const wards=new Wards(db.db),words=new Words()
 // Everyone seen lately, by the number the players know them under, so that
 // somebody who said something and left can still be reported or blocked.
 const faces=new Map() // hero id -> {owner,slot,name,account,username,said}
 const met=m=>{
  faces.set(m.p.id,{owner:m.owner,slot:m.slot,name:m.display,account:m.account,username:m.account?m.username:'',said:[]})
  if(faces.size>600)for(const id of faces.keys()){if(!memberOf(id))faces.delete(id);if(faces.size<=500)break}
 }
 const clean=(t,form='NFKC')=>typeof t==='string'?t.normalize(form).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim():''
 const recent=(m,list,limit,ms)=>{
  const now=Date.now();while(list.length&&now-list[0]>ms)list.shift()
  if(list.length>=limit)return false
  list.push(now);return true
 }
 const chat=(m,text,channel)=>{
  text=clean(text).slice(0,60)
  if(!text)return
  const last=m.chatTimes.at(-1)||0
  if(Date.now()-last<600||!recent(m,m.chatTimes,6,10000))return send(m.ws,{type:'chat',sys:true,text:'发言太快了，稍等一下。',t:Date.now()})
  const party=channel==='party'?world.partyOf(m.p):null
  if(channel==='party'&&!party)return send(m.ws,{type:'chat',sys:true,text:'你还没有队伍。',t:Date.now()})
  if(hushed(m))return
  // Kept as it was typed, for a report; the others read it without the words.
  const said=faces.get(m.p.id)?.said
  if(said){said.push({t:Date.now(),text,party:party?.id||0});if(said.length>20)said.shift()}
  const msg={type:'chat',id:m.p.id,from:m.display,hero:m.p.hero,text:words.mask(text),t:Date.now(),party:!!party}
  if(party){for(const q of world.mates(m.p)){const r=members.get(q.tag);if(r&&!r.blocks.has(m.owner))send(r.ws,msg)}return}
  tellAll(msg,m.owner)
 }
 /** To everyone who has not blocked the one it is about. */
 const tellAll=(msg,owner='')=>{
  hall.chat.push({owner,msg});if(hall.chat.length>24)hall.chat.shift()
  for(const q of hall.people)if(!q.blocks.has(owner))send(q.ws,msg)
 }
 const hushed=m=>{
  const t=wards.until(m.owner,'mute')
  if(t)send(m.ws,{type:'chat',sys:true,text:'你因违反社区守则被禁言，'+(t>=FOREVER?'如有疑问请联系我们。':when(t)+' 解除。'),t:Date.now()})
  return !!t
 }
 const friendList=m=>{
  const f=accounts.friends(m.account)
  const status=r=>{
   const q=online.get(r.name)
   return {...mirrors.status(m.account,r.name),name:r.display,unread:r.unread,lastSeen:r.lastSeen,online:!!q?.ws,role:q?.ws?q.p.data.name:r.role||'',id:q?.ws?q.p.id:0,
    zone:q?.ws?q.p.scene?.z.id||0:0,mate:!!(q&&q.p.party&&q.p.party===m.p.party),hero:q?.p.hero||(r.kind?successor(r.kind):0),lv:q?q.p.stat.lv:0}
  }
  send(m.ws,{type:'friends',account:m.username,playerId:accounts.playerId(m.account),now:Date.now(),friends:f.friends.map(status),incoming:f.incoming.map(r=>r.display),outgoing:f.outgoing.map(r=>r.display),
   blocked:wards.blockList(m.owner).map(r=>({id:r.id,name:r.name,hero:r.kind?successor(r.kind):0})),
   roles:Object.fromEntries(f.incoming.concat(f.outgoing).map(r=>[r.display,{role:r.role||'',hero:r.kind?successor(r.kind):0}]))})
 }
 const memberOf=id=>{const p=world.people.get(id);return p&&members.get(p.tag)}
 /** What the card of another player shows. The account name goes to friends only. */
 const card=(m,id)=>{
  const q=Number.isInteger(id)?memberOf(id):null
  const seen=Number.isInteger(id)?faces.get(id):null,blocked=!!seen&&m.blocks.has(seen.owner)
  if(!q?.ws)return send(m.ws,{type:'card',id,gone:true,blocked})
  const party=world.partyOf(q.p),friend=m.account&&q.account&&m!==q?accounts.relation(m.account,q.account):'none'
  send(m.ws,{type:'card',id,name:q.display,hero:q.p.hero,lv:q.p.stat.lv,score:rankEntry(q.p.data).score,zone:q.p.scene?.z.id||0,
   party:party?.id||0,size:party?.members.length||0,friend,account:friend==='friend'?q.username:'',blocked})
 }
 /** Block, unblock and report. Someone is named by the number on their card,
  * or by account when they are a friend or have asked to be one. */
 const ward=(m,c)=>{
  const tell=text=>send(m.ws,{type:'social',text})
  if(!recent(m,m.wardTimes??=[],20,60000))return tell('操作太频繁，请稍后再试。')
  const settled=()=>{m.blocks=wards.blocks(m.owner);if(m.account)friendList(m)}
  if(c.op==='unblock'&&Number.isInteger(c.row)){
   if(wards.bDrop.run(m.owner,c.row).changes)tell('已解除屏蔽。')
   return settled()
  }
  let who=Number.isInteger(c.id)?faces.get(c.id):null
  if(!who&&typeof c.name==='string'&&m.account){
   const k=accountKey(c.name),row=accounts.relation(m.account,k)==='none'?null:accounts.find.get(k)
   if(row){
    const q=online.get(k),r=q?null:accounts.latest.get(row.owner)
    who=q&&faces.get(q.p.id)||{owner:row.owner,slot:r?.slot??0,name:r?.name||row.display,account:k,username:row.display,said:[]}
   }
  }
  if(!who||who.owner===m.owner)return tell('找不到这位玩家。')
  if(c.op==='unblock'){
   if(wards.bLift.run(m.owner,who.owner).changes)tell('已解除屏蔽。')
   settled();return Number.isInteger(c.id)&&card(m,c.id)
  }
  let text=''
  if(c.op==='report'){
   if(!Number.isInteger(c.why)||!REASONS[c.why])return tell('请选择举报原因。')
   // What this player could read of it: the world, their party, their own thread.
   const said=who.said.filter(s=>!s.party||s.party===m.p.party).slice(-10).map(s=>({t:s.t,text:s.text,at:s.party?'队伍':'世界'}))
   if(m.account&&who.account&&accounts.areFriends(m.account,who.account))
    said.push(...accounts.history(m.account,who.account).filter(w=>!w.mine).slice(-10).map(w=>({t:w.t,text:w.text,at:'私信'})))
   if(!recent(m,m.reportTimes??=[],6,600000))return tell('举报太频繁，请稍后再试。')
   text=wards.report({owner:m.owner,name:m.display,target:who.owner,slot:who.slot,targetName:who.name,targetAccount:who.username,
    reason:REASONS[c.why],note:clean(c.note).slice(0,100),said})?'举报已提交':'已经收到你的举报'
  }
  if(c.op==='block'||c.block===true){
   if(!wards.block(m.owner,who.owner,who.slot,who.name))return tell(text+(text?'，':'')+'屏蔽名单已满，请先解除一些')
   if(m.account&&who.account){
    accounts.unfriend(m.account,who.account)
    const q=online.get(who.account);if(q?.ws)friendList(q)
   }
   // What they asked for just now is off the table too.
   const p=m.p,q=playing.get(who.owner)?.p,not=id=>v=>v.from!==id&&v.id!==id&&v.party!==id
   if(q)for(const key of ['tradeAsks','duelAsks','applies'])if(p[key])p[key]=p[key].filter(not(q.id))
   if(q?.party&&q.party!==p.party&&world.partyOf(q)?.leader===q.id)p.invites=(p.invites||[]).filter(not(q.party))
   settled()
   text+=(text?'，':'')+'已屏蔽「'+who.name+'」'
   send(m.ws,{type:'blocked',id:c.id??q?.id,name:who.name})
  }
  tell(c.op==='report'&&!c.block?text+'，我们会尽快核实':text)
  if(Number.isInteger(c.id))card(m,c.id)
 }
 const social=(m,c)=>{
  if(!m.account)return send(m.ws,{type:'social',text:'注册账号后才能使用好友功能。'})
  const name=typeof c.name==='string'?c.name.slice(0,24):''
  const tell=text=>send(m.ws,{type:'social',text})
  if(c.op==='friends')return friendList(m)
  if(['whisper','history','read'].includes(c.op)){
   const peer=accountKey(name)
   if(!accounts.areFriends(m.account,peer))return tell('只能与已添加的好友私信。')
   const display=accounts.displayName.get(peer).display
   if(c.op==='read'){
    if(Number.isSafeInteger(c.id)&&accounts.dmRead.run(m.account,peer,c.id).changes)friendList(m)
    return
   }
   if(c.op==='history'){
    if(!recent(m,m.historyTimes,20,10000))return tell('切换对话太快了，请稍后再试。')
    return send(m.ws,{type:'history',name:display,list:accounts.history(m.account,peer)})
   }
   const text=clean(c.text,'NFC')
   if(!text||text.length>200)return tell('私信需要 1–200 个字符。')
   if(!recent(m,m.dmTimes,10,10000))return tell('发送太快，请稍后再试。')
   const quiet=wards.until(m.owner,'mute')
   if(quiet)return tell('你因违反社区守则被禁言'+(quiet>=FOREVER?'。':'，'+when(quiet)+' 解除。'))
   const msg=accounts.whisper(m.account,peer,words.mask(text))
   send(m.ws,{type:'whisper',name:display,mine:true,...msg})
   const q=online.get(peer)
   if(q?.ws){
    send(q.ws,{type:'whisper',name:m.username,mine:false,...msg})
    friendList(q)
   }
   return
  }
  if(!recent(m,m.socialTimes,20,60000))return tell('操作太频繁，请稍后再试。')
  if(c.op==='mirror'){
   const b=accountKey(name),msg=mirrors.change(m,b,c.act)
   if(msg)tell(msg)
   if(accounts.areFriends(m.account,b)){
    friendList(m)
    const q=online.get(b)
    if(q?.ws)friendList(q)
   }
   return
  }
  if(c.op==='friendAdd'||c.op==='friendAccept'){
   // A player tapped on the map or in the chat is named by id.
   const seen=Number.isInteger(c.id)?memberOf(c.id):null
   if(Number.isInteger(c.id)&&!seen?.account)return tell(seen?'对方还没有注册账号。':'找不到这位玩家。')
   const r=accounts.befriend(m.account,seen?seen.username:name)
   tell(seen?r.text.replace(r.display||seen.username,seen.display):r.text)
   const q=r.to&&online.get(r.to)
   if(q?.ws){
    if(r.state==='pending'){send(q.ws,{type:'friendRequest',from:m.username,role:m.display});friendList(q)}
    if(r.state==='friends'){send(q.ws,{type:'social',text:'「'+m.username+'」和你成为了好友。'});friendList(q)}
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
   world.partyOp(m.p,{act:'invite',id:q.p.id})
   return friendList(m)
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
 /** 月卡: the page hands over what the App Store signed for it (/card), and
  * Apple reports renewals and refunds itself (/apple). See src/cards.js. */
 const cardTries=new Limiter(60)
 const refresh=owner=>{const m=playing.get(owner);if(m)world.card(m.p,cards.until(owner))}
 const cardRoute=(req,res,apple)=>{
  const reply=(code,obj)=>{
   res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store')
   res.end(JSON.stringify(obj))
  }
  const from=callerOf(req)
  if(!String(req.headers['content-type']||'').startsWith('application/json')||!apple&&!checkOrigin(req,origin))return reply(403,{ok:false,error:'来源不被允许。'})
  if(cardTries.blocked(from))return reply(429,{ok:false,error:'尝试次数过多，请十分钟后再试。'})
  let size=0,chunks=[]
  req.on('data',b=>{size+=b.length;if(size>65536){reply(413,{ok:false,error:'请求过大。'});req.destroy()}else chunks.push(b)})
  req.on('end',()=>{
   if(size>65536)return
   try{
    let c
    try{c=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return reply(400,{ok:false,error:'请求格式不对。'})}
    if(apple){
     const r=cards.notice(c)
     if(!r)cardTries.fail(from)
     if(r?.owner)refresh(r.owner)
     return reply(r?200:400,{ok:!!r})
    }
    if(typeof c?.key!=='string'||!secretRE.test(c.key)){cardTries.fail(from);return reply(200,{ok:false,error:'请先登录。'})}
    const r=cards.accept(c.jws,digest(c.key))
    if(!r.ok)cardTries.fail(from)
    if(r.owner)refresh(r.owner)
    // known: the purchase is on record, here or with its own account.
    reply(200,r.ok?{ok:true,until:r.until}:{ok:false,known:!!r.owner,error:r.error})
   }catch(e){console.error('Card request failed',e.message);reply(500,{ok:false,error:'服务器暂时无法处理，请稍后再试。'})}
  })
 }
 const web=createServer((req,res)=>{
  if(req.url==='/card'&&req.method==='POST')return cardRoute(req,res)
  if(req.url==='/apple'&&req.method==='POST')return cardRoute(req,res,true)
  if(req.url==='/account'&&req.method==='POST')return accountRoute(req,res)
  publicFile(req,res)
 })
 const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:{
  // Consecutive snapshots repeat most of the same world. Keep a separate
  // sliding window per socket for frames only. Lobby, chat and private
  // messages never enter it. Honour peers requesting a fresh window.
  threshold:740,clientNoContextTakeover:true,concurrencyLimit:4,zlibDeflateOptions:{level:3}
 }})
 // One shared world. Characters belong to an account (owner = digest of its
 // key); each account plays one character at a time.
 const clears=new Map() // run id -> clear waiting to be written
 // opts.wild: open 野外 PK before its release, for the tests (src/pk.js).
 const world=new Game({online:true,trio,wild:!!opts.wild,tag:randomUUID(),onError:(e,z)=>reportError(e,'地图 '+z.z.id),paid:(p,run,result)=>{
  const m=members.get(p.tag)
  if(m)m.receipts.push({run:run.id,result})
  if(result.seconds>0){
   const c=clears.get(run.id)||{dungeon:result.idx,seconds:result.seconds,team:[]}
   c.team.push({...(run.solo?{solo:true}:run.ai?{ai:run.ai}:{}),...(run.week?{week:run.week}:{}),name:p.data.name,hero:p.hero,lv:level(p.data)})
   clears.set(run.id,c)
  }
 }})
 world.resolveMirrors=(team,ids)=>{
  const names=team.map(p=>members.get(p.tag)?.account)
  return mirrors.resolve(names[0],ids,names)
 }
 // Leaderboards: rebuilt on a fixed clock from the saved characters.
 const rankEvery=Math.max(1,Number(opts.rankMinutes||mode.GAME_RANK_MINUTES||30))*60000
 const ranks={at:0,next:0,boards:{},index:{}}
 // The flying boards change with every result instead of on the clock.
 let flyers=new Map(),sky=null
 const rebuildRanks=()=>{
  try{
   const now=Date.now()
   const live=new Map([...members.values()].map(m=>[m.p.data.name,m.p.data]))
   const list=db.allHeroes().map(p=>live.get(p.name)||p).map(rankEntry)
   Object.assign(ranks,buildRanks(list,db.clears()),{at:now,next:nextTurn(now,rankEvery)})
   flyers=new Map(list.filter(c=>c.fly).map(c=>[c.name,{name:c.name,hero:c.hero,sky:c.fly}]));sky=null
  }catch(e){reportError(e)}
 }
 // 改名卡: the database first, then everything that holds the old name.
 world.names={taken:name=>db.nameTaken(name),unfit:name=>words.name(name),change:(p,was,quiet)=>{
  const m=members.get(p.tag)
  if(!m||!db.rename(m.owner,m.slot,was,p.data))return false
  const now=p.data.name
  m.display=now;if(faces.has(p.id))faces.get(p.id).name=now
  for(const c of clears.values())for(const q of c.team)if(q.name===was)q.name=now
  rebuildRanks();if(!quiet)announce('「'+was+'」改名为「'+now+'」',m.owner)
  for(const q of members.values())if(q.account)friendList(q)
  return true
 }}
 world.barred=(p,q)=>{
  const a=members.get(p.tag),b=members.get(q.tag)
  return !a||!b?'':a.blocks.has(b.owner)?'你已屏蔽这位玩家':b.blocks.has(a.owner)?'对方暂不接受邀请':''
 }
 accounts.unfit=name=>words.name(name)
 accounts.refuse=(a,b)=>{
  const mine=accounts.find.get(a)?.owner,theirs=accounts.find.get(b)?.owner
  return wards.hasBlocked(mine,theirs)?'你已屏蔽这位玩家，请先解除屏蔽。':wards.hasBlocked(theirs,mine)?'对方暂不接受好友申请。':''
 }
 /** Every connection of one owner, in the world or in the character list. */
 const showOut=(owner,text)=>{
  const m=playing.get(owner)
  if(m){const ws=m.ws;if(ws)ws.member=null;retire(m);reject(ws,text)}
  for(const ws of wss.clients)if(ws.session?.owner===owner)reject(ws,text)
 }
 // 注销账号: out of the world first, then out of the database and the boards.
 accounts.erase=row=>{
  const names=db.roster(row.owner).map(r=>r.name),near=accounts.friends(row.name)
  showOut(row.owner,'这个账号已注销。')
  for(const c of clears.values())for(const q of c.team)if(names.includes(q.name))q.name=GONE
  db.erase(row.owner,row.name);cards.erase(row.owner);auction.erase(row.owner)
  hall.chat=hall.chat.filter(e=>e.owner!==row.owner)
  for(const [id,f] of faces)if(f.owner===row.owner)faces.delete(id)
  rebuildRanks()
  for(const f of [...near.friends,...near.incoming,...near.outgoing]){const q=online.get(f.name);if(q?.ws)friendList(q)}
 }
 /** 改名 as a decision: the reported name goes, whether they are here or not. */
 const strip=(owner,slot,was)=>{
  let name
  do name='旅人'+(1000+Math.random()*9000|0);while(db.nameTaken(name))
  const m=playing.get(owner)
  if(m?.slot===slot){
   const p=m.p
   if(p.data.name!==was)return false
   p.data.name=name
   if(!world.names.change(p,was,true)){p.data.name=was;return false}
   p.alias=name;touch(p.data)
   send(m.ws,{type:'social',text:'你的角色名违反社区守则，已改为「'+name+'」。'});return true
  }
  const profile=db.loadHero(owner,slot)
  if(profile?.name!==was)return false
  profile.name=name
  const ok=db.rename(owner,slot,was,profile);if(ok)rebuildRanks()
  return ok
 }
 // Decisions on reports (tools/deploy/reports.mjs) and the operator's own
 // words (words.txt beside the database) are picked up while the game runs.
 const list=file===':memory:'?'':resolve(dirname(file),'words.txt');let listed=0
 const review=()=>{
  try{
   if(list){
    const at=existsSync(list)?statSync(list).mtimeMs:0
    if(at!==listed){listed=at;words.more(at?readFileSync(list,'utf8'):'')}
   }
   for(let v;v=wards.vNext.get();wards.vDrop.run(v.id)){
    const r=wards.rOne.get(v.report)
    if(!r)continue
    const until=v.hours>0?Date.now()+Math.round(v.hours*3600000):FOREVER,m=playing.get(r.target)
    if(v.act==='mute'){wards.pPut.run(r.target,'mute',until);if(m)hushed(m)}
    if(v.act==='ban'){wards.pPut.run(r.target,'ban',until);showOut(r.target,barredText(until))}
    if(v.act==='rename')strip(r.target,r.slot,r.target_name)
    if(v.act==='lift'){wards.pDrop.run(r.target);if(m)send(m.ws,{type:'social',text:'你的禁言已解除。'})}
    const q=['mute','ban','rename'].includes(v.act)&&playing.get(r.owner)
    if(q)send(q.ws,{type:'social',text:'你举报的内容已核实处理，感谢你的反馈。'})
   }
  }catch(e){reportError(e,'举报')}
 }
 const barredText=t=>'这个账号因违反社区守则已停用'+(t>=FOREVER?'。':'，'+when(t)+' 恢复。')
 const rankView=m=>{
  const name=m.p.data.name,mine={}
  for(const b of BOARDS){const r=ranks.index[b.id]?.get(name);if(r)mine[b.id]=r}
  return {type:'ranks',at:ranks.at,next:ranks.next,every:rankEvery,boards:ranks.boards,mine,week:weekView(ranks.week,name)}
 }
 const flew=[] // when each course last had its record announced
 const fly=(m,c)=>{
  const p=m.p.data,now=Date.now()
  if(!SKY_OPEN||!recent(m,m.skyTimes??=[],30,10000))return
  if(c.act==='open'||c.act==='start')m.ws.busy=now+45000
  if(c.act==='open')return
  if(c.act==='start'){m.sky=COURSES[c.i]?{i:c.i,n:c.n,at:now}:null;return}
  if(!ranks.at)rebuildRanks()
  let done
  // A result asked about again (its answer was lost) gets the same answer.
  if(c.act==='end'&&m.skyLast&&m.skyLast.n===c.n)done=m.skyLast
  else if(c.act==='end'){
   const run=m.sky?.n===c.n?m.sky:null;if(run)m.sky=null
   if(!judge(run,c,now))done={i:c.i,bad:true}
   else{
    done=keep(p,c.i,c.cs)
    if(done.fresh){
     const top=sky?.[c.i+1][0]||skyBoards([...flyers.values()])[c.i+1][0]
     touch(p);flyers.set(p.name,{name:p.name,hero:p.hero,sky:p.sky});sky=null
     if((!top||c.cs<top.v)&&now-(flew[c.i]||0)>600000){flew[c.i]=now;announce('「'+p.name+'」在飞行挑战「'+COURSES[c.i].name+'」飞出 '+(c.cs/100).toFixed(2)+' 秒，位列第一')}
    }
   }
  }
  sky??=skyBoards([...flyers.values()])
  const mine=sky.map(b=>{const r=b.find(r=>r.name===p.name);return r?{rank:r.rank,v:r.v}:null})
  if(done&&done!==m.skyLast){done.n=c.n;if(!done.bad)done.rank=mine[c.i+1]?.rank;m.skyLast=done}
  send(m.ws,{type:'sky',boards:sky.map(b=>b.slice(0,SKY_TOP)),mine,done})
 }
 // Anyone on a board can be looked at, online or not.
 const rankPeek=(m,name)=>{
  if(typeof name!=='string'||!nameRE.test(name))return
  let d=[...members.values()].find(q=>q.p.data.name===name)?.p.data
  if(!d)d=db.loadNamed(name)
  if(!d)return send(m.ws,{type:'social',text:'找不到这个角色。'})
  const bag=d.equip.map(u=>d.bag.find(t=>t.uid===u)).filter(Boolean)
  m.p.mail.push({kind:'peek',data:{id:0,name:d.name,hero:d.hero,xp:d.xp,up:d.up.slice(),
   bag:JSON.parse(JSON.stringify(bag)),equip:d.equip.slice(),bot:false,away:true}})
 }
 const hall={chat:[],people:new Set(),frame:0}
 const playing=new Map() // owner -> member
 const tagOf=(owner,slot)=>owner+'.'+slot
 const save=(arr,force=false,must=null,also)=>{
  const list=[]
  for(const m of must?new Set([must,...arr]):arr){
   const p=m.p
   if(force||m===must||m.version!==p.data.v||world.time-m.saved>5||m.receipts.length||m.bank.v!==m.bankV){
    world.savePosition(p)
    list.push({owner:m.owner,slot:m.slot,profile:p.data,bank:m.bank,receipts:m.receipts,member:m})
   }
  }
  if(!list.length&&!also)return
  if(!db.commit(list.map(e=>({...e,tag:tagOf(e.owner,e.slot)})),also))throw Error('Settlement already recorded')
  for(const {member:m} of list){m.version=m.p.data.v;m.receipts=[];m.saved=world.time;m.bankV=m.bank.v}
 }
 // One hero on the way in or out. Everybody else who changed goes into the same
 // commit: a trade must never reach the disk with only one of its two sides.
 const saveWith=m=>save(members.values(),false,m)
 world.herald=text=>announce(text)
 const auction=new Auction(db.db,{save:(m,also)=>save(m?members.values():[],false,m,also),tell:(owner,text)=>{const q=playing.get(owner);if(q){world.tell(q.p,text,'g13');if(q.marketAt)market(q,{act:'look',...q.marketAt})}}})
 auction.wear=wearError
 /** 拍卖行: looking is free anywhere, dealing is done in the port. */
 function market(m,c){
  if(!recent(m,m.marketTimes??=[],24,8000))return
  if(c.act==='look')m.marketAt={tab:c.tab,sub:c.sub,page:c.page,fit:c.fit}
  else if(c.act==='away'){m.marketAt=null;return}
  else if(m.p.scene?.z.id!==8)world.tell(m.p,'拍卖行在云冠港，回港后再买卖','g13')
  else{
   const r=auction.act(m,c);if(r)world.tell(m.p,r,'g13')
   if(r?.startsWith('已买到'))console.log(JSON.stringify({lot:c.id,t:new Date().toISOString(),by:m.display,price:c.price,what:r}))
  }
  send(m.ws,auction.view(m,m.marketAt||{}))
 }
 const announce=(text,owner)=>tellAll({type:'chat',sys:true,text,t:Date.now()},owner)
 const retire=(m,leave=true)=>{
  if(leave)world.remove(m.p)
  saveWith(m)
  if(m.account&&online.get(m.account)===m){
   if(m.ws)accounts.markSeen(m.account)
   online.delete(m.account)
  }
  if(playing.get(m.owner)===m)playing.delete(m.owner)
  hall.people.delete(m)
  members.delete(m.tag);m.ws=null
 }
 // The same fault can repeat 30 times a second: log it once in ten seconds.
 const faults=new Map()
 const reportError=(err,where='')=>{
  const key=where+err.message,now=Date.now()
  if(now-(faults.get(key)||0)<10000)return
  if(faults.size>200)faults.clear()
  faults.set(key,now)
  console.error('World step failed.',where,err.stack||err.message)
 }
 let bound,baseUrl,share=''
 const rosterOf=s=>({type:'roster',list:db.roster(s.owner),max:5,account:s.display})
 const hello=(ws,c)=>{
  if(c?.op!=='hello'||c.version!==PROTOCOL||typeof c.key!=='string'||!secretRE.test(c.key))return reject(ws,'请刷新页面，使用最新版本登录。')
  const owner=digest(c.key),who=accounts.nameOf(c.key),shut=wards.until(owner,'ban')
  if(shut)return reject(ws,barredText(shut))
  ws.session={owner,account:who?.name||null,display:who?.display||'旅人'}
  clearTimeout(ws.authTimer)
  const m=playing.get(owner)
  if(m&&c.resume){
   if(m.ws&&m.ws!==ws)reject(m.ws,'此账号已在另一连接恢复。')
   world.resume(m.p);attach(ws,m,true);return
  }
  if(m){
   if(m.ws&&m.ws.readyState===1)return reject(ws,'这个账号已经在游戏中。')
   retire(m)
  }
  send(ws,rosterOf(ws.session))
 }
 const attach=(ws,m,resumed=false)=>{
  m.ws=ws;m.received=-1;ws.member=m
  send(ws,{type:'welcome',base:share,id:m.p.id,account:m.account?m.username:null,name:m.p.data.name,resumed,tag:cards.tagOf(m.owner)})
  send(ws,{type:'chatlog',list:hall.chat.filter(e=>!m.blocks.has(e.owner)).slice(-12).map(e=>e.msg)})
  if(m.account){accounts.markSeen(m.account);friendList(m)}
  deliver(m)
 }
 const lobbyOp=(ws,c)=>{
  const s=ws.session,tell=text=>send(ws,{type:'lobby',text})
  if(c.op==='roster')return send(ws,rosterOf(s))
  if(c.op==='create'){
   const name=cleanHeroName(c.name),list=db.roster(s.owner)
   if(!playable.includes(c.hero))return tell('请选择职业。')
   if(!nameRE.test(name))return tell('名字需要 2–8 个汉字、字母或数字。')
   const bad=words.name(name);if(bad)return tell(bad)
   if(list.length>=5)return tell('每个账号最多 5 个角色。')
   if(db.nameTaken(name))return tell('「'+name+'」已经被使用了。')
   const slot=[0,1,2,3,4].find(i=>!list.some(r=>r.slot===i))
   if(!db.create(s.owner,slot,createProfile(c.hero,false,name)))return tell('「'+name+'」已经被使用了。')
   send(ws,{...rosterOf(s),made:slot});return
  }
  if(c.op==='remove'){
   const row=db.roster(s.owner).find(r=>r.slot===c.slot)
   if(!row||c.name!==row.name)return tell('请输入完整的角色名确认删除。')
   if(playing.get(s.owner)?.slot===row.slot)return tell('请先退出这个角色。')
   if(flyers.delete(row.name))sky=null
   db.drop(s.owner,row.slot);return send(ws,rosterOf(s))
  }
  if(c.op==='play'){
   const profile=Number.isInteger(c.slot)?db.loadHero(s.owner,c.slot):null
   if(!profile)return tell('找不到这个角色。')
   if(playing.has(s.owner))return tell('这个账号已有角色在游戏中。')
   if(world.people.size>=world.capacity)return tell('服务器人数已满，请稍后再试。')
   arrive(profile,c.after)
   const until=cards.until(s.owner);if(until)profile.card=until
   const p=world.join(profile,profile.name),tag=tagOf(s.owner,c.slot)
   const m={p,tag,owner:s.owner,slot:c.slot,bank:db.loadBank(s.owner),bankV:-1,version:-1,received:-1,receipts:[],saved:0,ws:null,chatTimes:[],socialTimes:[],
    account:s.account,username:s.display,display:profile.name,dmTimes:[],historyTimes:[],cardTimes:[],blocks:wards.blocks(s.owner)}
   p.tag=tag;p.bank=m.bank;m.bank.v=m.bank.v||0
   members.set(tag,m);playing.set(s.owner,m);hall.people.add(m)
   if(m.account){const old=online.get(m.account);if(old&&old!==m&&old.ws)reject(old.ws,'账号已在其他地方登录。');online.set(m.account,m)}
   met(m);saveWith(m)
   attach(ws,m)
   announce(m.display+' 进入了世界',m.owner)
  }
 }
 const deliver=m=>{
  const ws=m.ws,p=m.p
  if(!ws||ws.readyState!==1||ws.rejected||p.disconnected)return
  if(ws.bufferedAmount>2*1024*1024){ws.terminate();return}
  // A line that has stopped moving gets no more until it does: it needs the
  // newest picture then, not half a minute of old ones.
  if(ws.bufferedAmount>48000){m.held=(m.held||0)+1;return}
  const fresh=m.received!==p.data.v||m.bankSeen!==m.bank.v
  const frame=world.snapshot(p,fresh)
  send(ws,{type:'frame',frame})
  m.received=p.data.v;m.bankSeen=m.bank.v
 }
 const message=(ws,buf,isBinary)=>{
  if(ws.rejected)return
  const now=Date.now()
  if(now-ws.since>1000){ws.since=now;ws.count=0}
  if(++ws.count>116||isBinary)return reject(ws,'操作过于频繁，请稍候重连。')
  let c
  try{c=JSON.parse(buf.toString('utf8'))}catch{return reject(ws,'无法识别的消息。')}
  if(!c||typeof c!=='object'||Array.isArray(c))return reject(ws,'无法识别的操作。')
  if(!ws.session)return hello(ws,c)
  if(c.op==='pingTime'){
   send(ws,{type:'pong'})
   if(ws.member&&Number.isFinite(c.ms))line.push([ws.member.p.id,clampTo(c.ms,9999),clampTo(c.slack,1000),clampTo(c.fps,240)])
   return
  }
  const m=ws.member
  if(!m||m.ws!==ws){
   if(['roster','create','remove','play'].includes(c.op))return lobbyOp(ws,c)
   return
  }
  if(c.op==='leave'){retire(m);ws.member=null;ws.close(1000,'left');return}
  if(c.op==='unplay'){retire(m);ws.member=null;send(ws,rosterOf(ws.session));return}
  if(c.op==='hello')return
  if(c.op==='chat')return chat(m,c.text,c.channel)
  if(c.op==='ranks'){
   if(Date.now()-(m.rankAt||0)<1500)return
   m.rankAt=Date.now();if(!ranks.at)rebuildRanks();return send(m.ws,rankView(m))
  }
  if(c.op==='sky')return fly(m,c)
  if(c.op==='market')return market(m,c)
  // A fault on a player's screen: what broke, never who it happened to.
  if(c.op==='oops'){
   if(recent(m,m.oopsTimes??=[],3,600000))console.log(JSON.stringify({oops:clean(String(c.text||'')).slice(0,600),t:new Date().toISOString()}))
   return
  }
  if(c.op==='rankPeek'){
   if(Date.now()-(m.peekAt||0)<600)return
   m.peekAt=Date.now();return rankPeek(m,c.name)
  }
  if(['block','unblock','report'].includes(c.op))return ward(m,c)
  if(c.op==='card')return recent(m,m.cardTimes,20,10000)&&card(m,c.id)
  if(['friends','mirror','history','whisper','read','friendAdd','friendAccept','friendRemove','invite'].includes(c.op))return social(m,c)
  if(c.op==='inspect'&&typeof c.name==='string'){
   // A friend in the list is named by account; look up their hero.
   const q=online.get(accountKey(c.name))
   if(!q?.ws||!m.account||!accounts.areFriends(m.account,accountKey(c.name)))return send(m.ws,{type:'social',text:'对方现在不在线。'})
   return world.send(m.p,{op:'inspect',id:q.p.id})
  }
  world.send(m.p,c)
 }
 web.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/chime'||!checkOrigin(req,origin)||wss.clients.size>=world.capacity+40){socket.destroy();return}
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
 })
 wss.on('connection',ws=>{
  ws.alive=true;ws.count=0;ws.since=Date.now()
  ws.authTimer=setTimeout(()=>reject(ws,'登录超时。'),12000)
  ws.on('error',()=>{})
  ws.on('pong',()=>{ws.alive=true})
  ws.on('message',(buf,bin)=>{
   try{message(ws,buf,bin)}
   catch(e){console.error('Invalid request',e.stack||e.message);reject(ws,'登录或处理请求失败，请稍后重新连接。')}
  })
  ws.on('close',()=>{
   clearTimeout(ws.authTimer)
   const m=ws.member
   if(!m||m.ws!==ws)return
   m.ws=null
   try{if(m.account)accounts.markSeen(m.account);world.disconnect(m.p);saveWith(m)}catch(e){reportError(e)}
  })
 })
 // How the lines are doing, once every five minutes, for longge-net: how many
 // play, their delay, how unsteady, how many frames a second they draw, and
 // the longest the world itself kept everybody waiting. Nobody is named.
 let line=[],slowest=0,lineAt=Date.now()
 const clampTo=(v,top)=>Math.round(Math.max(0,Math.min(top,Number(v)||0)))
 const lines=()=>{
  if(Date.now()-lineAt<300000)return
  lineAt=Date.now()
  const who=new Map();for(const r of line)(who.get(r[0])||who.set(r[0],[]).get(r[0])).push(r)
  const mid=(l,k)=>l.map(r=>r[k]).sort((a,b)=>a-b)[l.length>>1]
  const all=[...who.values()].map(l=>[0,mid(l,1),mid(l,2),mid(l,3)])
  if(all.length)console.log(JSON.stringify({net:{t:new Date().toISOString(),n:all.length,ms:mid(all,1),worst:Math.max(...all.map(r=>r[1])),far:all.filter(r=>r[1]>250).length,rough:all.filter(r=>r[2]>220).length,slow:all.filter(r=>r[3]<24).length,hitch:Math.round(slowest)}}))
  line=[];slowest=0
 }
 const tick=()=>{
  if(!members.size)return
  hall.frame++
  // Progress is saved and frames go out even if the simulation step failed.
  try{world.tick(frameDt)}catch(err){reportError(err,'世界')}
  try{
   if(clears.size){
    for(const [run,c] of clears)db.addClear(run,c.dungeon,c.seconds,c.team)
    clears.clear()
   }
   for(const m of [...members.values()])if(!world.people.has(m.p.id))retire(m,false)
   // Everyone who changed is written together, three times a second: both sides
   // of a trade are always in one commit. A finished dungeon does not wait.
   if(hall.frame%10===0||[...members.values()].some(m=>m.receipts.length))save(members.values())
  }catch(err){reportError(err,'存档')}
  try{
   if(hall.frame%2===0){
    for(const m of members.values())deliver(m)
    world.flush()
   }
  }catch(err){reportError(err)}
 }
 await new Promise((yes,no)=>{web.once('error',no);web.listen(port,host,yes)})
 bound=web.address().port
 baseUrl='http://127.0.0.1:'+bound
 const addr=host==='0.0.0.0'?listIPv4():[]
 share=origin||(addr[0]?'http://'+addr[0]+':'+bound:'')
 let last=performance.now(),clock=0
 const sim=setInterval(()=>{
  const now=performance.now();clock+=Math.min(.25,(now-last)/1000);last=now
  while(clock>=frameDt){clock-=frameDt;const t=performance.now();tick();slowest=Math.max(slowest,performance.now()-t)}
  lines()
 },13)
 rebuildRanks()
 const rankClock=setInterval(()=>{if(Date.now()>=ranks.next)rebuildRanks()},15000)
 wards.tidy();review()
 const reviewClock=setInterval(review,opts.reviewMs||3000),tidyClock=setInterval(()=>{try{wards.tidy()}catch(e){reportError(e,'举报')}},86400000)
 let step=0
 const pulse=setInterval(()=>{
  if(step%6===0)try{auction.sweep()}catch(e){reportError(e,'拍卖')}
  if(++step%6===0){for(const m of online.values())if(m.ws)accounts.markSeen(m.account);for(const owner of playing.keys())refresh(owner)}
  for(let ws of wss.clients){
   // A phone building the flying scenery is busy, not gone (see fly).
   if(!ws.alive&&!(ws.busy>Date.now())){ws.terminate();continue}
   ws.alive=false
   if(ws.readyState===1)ws.ping()
  }

 },10000)
 let stopped=false
 const close=async()=>{
  if(stopped)return
  stopped=true;clearInterval(sim);clearInterval(pulse);clearInterval(rankClock);clearInterval(reviewClock);clearInterval(tidyClock)
  save(members.values(),true)
  for(const m of online.values())if(m.ws)accounts.markSeen(m.account)
  for(const ws of wss.clients){ws.member=null;clearTimeout(ws.authTimer);ws.terminate()}
  wss.close()
  web.closeAllConnections()
  await new Promise(yes=>web.close(yes))
  db.close()
 }
 return {url:baseUrl,share,close,port:bound,rebuildRanks,world}
}
if(process.argv[1]&&resolve(process.argv[1])===ownFile){
 const proc=await startHost()
 console.log('第十三声 The Thirteenth Chime\n本机游玩 '+proc.url+'/')
 if(proc.share)console.log('队友可访问 '+proc.share+'/')
 console.log('世界运行中。按 Ctrl+C 保存并结束。')
 for(const sig of ['SIGTERM','SIGINT','SIGHUP'])process.once(sig,()=>proc.close().then(()=>process.exit(0)))
}
