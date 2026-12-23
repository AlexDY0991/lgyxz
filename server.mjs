/**
 * 龙哥传说 · world host. Run with Node.js 22.13 or newer.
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
import {Records,digest} from './src/records.js'
import {secretRE,nameRE,cleanHeroName} from './src/saves.js'
import {Accounts,callerOf,accountKey} from './src/accounts.js'
import {build as buildRanks,entry as rankEntry,nextTurn,BOARDS} from './src/ranks.js'
import {level,touch} from './src/loot.js'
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
 else if(key==='/privacy'||key==='/privacy.html'){file=resolve(assets,'privacy.html');mime='text/html; charset=utf-8'}
 else if(/^\/public\/fonts\/(cinzel|serif)\.woff2$/.test(key)){file=resolve(assets,key.slice(8));mime='font/woff2'}
 else if(/^\/public\/audio\/(?:[psm]\d|film\d|(?:pick|ult)\d{1,2})\.mp3$/.test(key)){file=resolve(assets,key.slice(8));mime='audio/mpeg'}
 // The flying game (sky/): three files named by their content, plus pictures and fonts.
 else if(/^\/sky-[A-F0-9]{8}\.(js|css|html)$/.test(key)){file=resolve(build,key.slice(1));mime={js:'application/javascript',css:'text/css',html:'text/html'}[key.slice(key.lastIndexOf('.')+1)]+'; charset=utf-8'}
 else if(/^\/public\/sky\/[a-z0-9-]+\.(jpg|webp|woff2)$/.test(key)){file=resolve(assets,key.slice(8));mime={jpg:'image/jpeg',webp:'image/webp'}[key.split('.').pop()]||'font/woff2'}
 else if(/^\/part-[A-Z0-9]{8}\.js$/.test(key)){file=resolve(build,key.slice(1));mime='application/javascript; charset=utf-8'}
 else if(key==='/game.js'){file=resolve(build,'game.js');mime='application/javascript; charset=utf-8'}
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
 const accounts=new Accounts(db.db)
 const online=new Map() // account name -> member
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
  const msg={type:'chat',id:m.p.id,from:m.display,hero:m.p.hero,text,t:Date.now(),party:!!party}
  if(party){for(const q of world.mates(m.p))send(members.get(q.tag)?.ws,msg);return}
  hall.chat.push(msg);if(hall.chat.length>24)hall.chat.shift()
  for(const q of hall.people)send(q.ws,msg)
 }
 const friendList=m=>{
  const f=accounts.friends(m.account)
  const status=r=>{
   const q=online.get(r.name)
   return {name:r.display,unread:r.unread,lastSeen:r.lastSeen,online:!!q?.ws,role:q?.ws?q.p.data.name:r.role||'',id:q?.ws?q.p.id:0,
    zone:q?.ws?q.p.scene?.z.id||0:0,mate:!!(q&&q.p.party&&q.p.party===m.p.party),hero:q?.p.hero||(r.kind?successor(r.kind):0),lv:q?q.p.stat.lv:0}
  }
  send(m.ws,{type:'friends',account:m.username,now:Date.now(),friends:f.friends.map(status),incoming:f.incoming.map(r=>r.display),outgoing:f.outgoing.map(r=>r.display),
   roles:Object.fromEntries(f.incoming.concat(f.outgoing).map(r=>[r.display,{role:r.role||'',hero:r.kind?successor(r.kind):0}]))})
 }
 const memberOf=id=>{const p=world.people.get(id);return p&&members.get(p.tag)}
 /** What the card of another player shows. The account name goes to friends only. */
 const card=(m,id)=>{
  const q=Number.isInteger(id)?memberOf(id):null
  if(!q?.ws)return send(m.ws,{type:'card',id,gone:true})
  const party=world.partyOf(q.p),friend=m.account&&q.account&&m!==q?accounts.relation(m.account,q.account):'none'
  send(m.ws,{type:'card',id,name:q.display,hero:q.p.hero,lv:q.p.stat.lv,score:rankEntry(q.p.data).score,zone:q.p.scene?.z.id||0,
   party:party?.id||0,size:party?.members.length||0,friend,account:friend==='friend'?q.username:''})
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
   const msg=accounts.whisper(m.account,peer,text)
   send(m.ws,{type:'whisper',name:display,mine:true,...msg})
   const q=online.get(peer)
   if(q?.ws){
    send(q.ws,{type:'whisper',name:m.username,mine:false,...msg})
    friendList(q)
   }
   return
  }
  if(!recent(m,m.socialTimes,20,60000))return tell('操作太频繁，请稍后再试。')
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
 const web=createServer((req,res)=>{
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
 const world=new Game({online:true,trio,tag:randomUUID(),onError:(e,z)=>reportError(e,'地图 '+z.z.id),paid:(p,run,result)=>{
  const m=members.get(p.tag)
  if(m)m.receipts.push({run:run.id,result})
  if(result.seconds>0){
   const c=clears.get(run.id)||{dungeon:result.idx,seconds:result.seconds,team:[]}
   c.team.push({name:p.data.name,hero:p.hero,lv:level(p.data)})
   clears.set(run.id,c)
  }
 }})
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
 world.names={taken:name=>db.nameTaken(name),change:(p,was)=>{
  const m=members.get(p.tag)
  if(!m||!db.rename(m.owner,m.slot,was,p.data))return false
  const now=p.data.name
  m.display=now
  for(const c of clears.values())for(const q of c.team)if(q.name===was)q.name=now
  rebuildRanks();announce('「'+was+'」改名为「'+now+'」')
  for(const q of members.values())if(q.account)friendList(q)
  return true
 }}
 const rankView=m=>{
  const name=m.p.data.name,mine={}
  for(const b of BOARDS){const r=ranks.index[b.id]?.get(name);if(r)mine[b.id]=r}
  return {type:'ranks',at:ranks.at,next:ranks.next,every:rankEvery,boards:ranks.boards,mine}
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
  m.p.mail.push({kind:'peek',data:{id:0,name:d.name,hero:d.hero,xp:d.xp,up:d.up.slice(),pts:(d.pts||[0,0,0,0]).slice(),
   bag:JSON.parse(JSON.stringify(bag)),equip:d.equip.slice(),bot:false,away:true}})
 }
 const hall={chat:[],people:new Set(),frame:0}
 const playing=new Map() // owner -> member
 const tagOf=(owner,slot)=>owner+'.'+slot
 const save=(arr,force=false)=>{
  const list=[]
  for(const m of arr){
   const p=m.p
   if(force||m.version!==p.data.v||world.time-m.saved>5||m.receipts.length||m.bank.v!==m.bankV){
    world.savePosition(p)
    list.push({owner:m.owner,slot:m.slot,profile:p.data,bank:m.bank,receipts:m.receipts,member:m})
   }
  }
  if(!list.length)return
  if(!db.commit(list.map(e=>({...e,tag:tagOf(e.owner,e.slot)}))))throw Error('Settlement already recorded')
  for(const {member:m} of list){m.version=m.p.data.v;m.receipts=[];m.saved=world.time;m.bankV=m.bank.v}
 }
 const announce=(text)=>{
  const msg={type:'chat',sys:true,text,t:Date.now()}
  hall.chat.push(msg);if(hall.chat.length>24)hall.chat.shift()
  for(const q of hall.people)send(q.ws,msg)
 }
 const retire=(m,leave=true)=>{
  if(leave)world.remove(m.p)
  save([m],true)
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
  const owner=digest(c.key),who=accounts.nameOf(c.key)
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
  send(ws,{type:'welcome',base:share,id:m.p.id,account:m.account?m.username:null,name:m.p.data.name,resumed})
  send(ws,{type:'chatlog',list:hall.chat.slice(-12)})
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
   const p=world.join(profile,profile.name),tag=tagOf(s.owner,c.slot)
   const m={p,tag,owner:s.owner,slot:c.slot,bank:db.loadBank(s.owner),bankV:-1,version:-1,received:-1,receipts:[],saved:0,ws:null,chatTimes:[],socialTimes:[],
    account:s.account,username:s.display,display:profile.name,dmTimes:[],historyTimes:[],cardTimes:[]}
   p.tag=tag;p.bank=m.bank;m.bank.v=m.bank.v||0
   members.set(tag,m);playing.set(s.owner,m);hall.people.add(m)
   if(m.account){const old=online.get(m.account);if(old&&old!==m&&old.ws)reject(old.ws,'账号已在其他地方登录。');online.set(m.account,m)}
   save([m],true)
   attach(ws,m)
   announce(m.display+' 进入了世界')
  }
 }
 const deliver=m=>{
  const ws=m.ws,p=m.p
  if(!ws||ws.readyState!==1||ws.rejected||p.disconnected)return
  if(ws.bufferedAmount>2*1024*1024){ws.terminate();return}
  if(ws.bufferedAmount>210000)return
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
  if(c.op==='pingTime'){send(ws,{type:'pong'});return}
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
  if(c.op==='rankPeek'){
   if(Date.now()-(m.peekAt||0)<600)return
   m.peekAt=Date.now();return rankPeek(m,c.name)
  }
  if(c.op==='card')return recent(m,m.cardTimes,20,10000)&&card(m,c.id)
  if(['friends','history','whisper','read','friendAdd','friendAccept','friendRemove','invite'].includes(c.op))return social(m,c)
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
   try{if(m.account)accounts.markSeen(m.account);world.disconnect(m.p);save([m],true)}catch(e){reportError(e)}
  })
 })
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
   save(members.values())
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
  while(clock>=frameDt){clock-=frameDt;tick()}
 },13)
 rebuildRanks()
 const rankClock=setInterval(()=>{if(Date.now()>=ranks.next)rebuildRanks()},15000)
 let step=0
 const pulse=setInterval(()=>{
  if(++step%6===0)for(const m of online.values())if(m.ws)accounts.markSeen(m.account)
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
  stopped=true;clearInterval(sim);clearInterval(pulse);clearInterval(rankClock)
  save(members.values(),true)
  for(const m of online.values())if(m.ws)accounts.markSeen(m.account)
  for(const ws of wss.clients){ws.member=null;clearTimeout(ws.authTimer);ws.terminate()}
  wss.close()
  web.closeAllConnections()
  await new Promise(yes=>web.close(yes))
  db.close()
 }
 return {url:baseUrl,share,close,port:bound,rebuildRanks}
}
if(process.argv[1]&&resolve(process.argv[1])===ownFile){
 const proc=await startHost()
 console.log('龙哥传说 Legends of Longge\n本机游玩 '+proc.url+'/')
 if(proc.share)console.log('队友可访问 '+proc.share+'/')
 console.log('世界运行中。按 Ctrl+C 保存并结束。')
 for(const sig of ['SIGTERM','SIGINT','SIGHUP'])process.once(sig,()=>proc.close().then(()=>process.exit(0)))
}
