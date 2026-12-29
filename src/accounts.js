/** Name + password accounts for the room host.
 *
 * Progress is still keyed by the personal LG- secret. An account stores that
 * secret sealed with AES-256-GCM under a key derived from the password
 * (scrypt), so the database alone never reveals a usable credential and a
 * wrong password simply fails to open the box. Signing in returns the secret
 * to the browser, which then joins rooms exactly as before.
 */
import {scrypt,randomInt,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
import {secretRE} from './saves.js'
import {digest} from './records.js'

const nameRE=/^[\p{L}\p{N}_]{2,16}$/u
export const cleanName=s=>typeof s==='string'?s.normalize('NFKC').trim():''
const nameKey=s=>cleanName(s).toLowerCase()
const passOk=p=>typeof p==='string'&&p.length>=6&&p.length<=64
const derive=(pass,salt)=>new Promise((yes,no)=>scrypt(pass,salt,32,{N:16384,r:8,p:1,maxmem:64*1024*1024},(e,k)=>e?no(e):yes(k)))

async function seal(secret,pass){
 const salt=randomBytes(16),iv=randomBytes(12),key=await derive(pass,salt)
 const c=createCipheriv('aes-256-gcm',key,iv)
 const box=Buffer.concat([c.update(secret,'utf8'),c.final()])
 return {salt,iv,tag:c.getAuthTag(),box}
}
async function open(row,pass){
 const key=await derive(pass,row.salt)
 try{
  const d=createDecipheriv('aes-256-gcm',key,row.iv);d.setAuthTag(row.tag)
  return Buffer.concat([d.update(row.box),d.final()]).toString('utf8')
 }catch{return null}
}

/** Failed attempts per name and per address, forgotten after ten minutes. */
export class Limiter{
 constructor(max,ms=600000,now=Date.now){this.max=max;this.ms=ms;this.now=now;this.map=new Map()}
 blocked(k){const e=this.map.get(k);if(!e)return false;if(this.now()-e.t>this.ms){this.map.delete(k);return false}return e.n>=this.max}
 fail(k){const e=this.map.get(k);if(!e||this.now()-e.t>this.ms)this.map.set(k,{n:1,t:this.now()});else e.n++
  if(this.map.size>20000)this.map.clear()}
 clear(k){this.map.delete(k)}
}

export class Accounts{
 constructor(db,now=Date.now){
  db.exec(`CREATE TABLE IF NOT EXISTS account(
   name TEXT PRIMARY KEY, display TEXT NOT NULL, owner TEXT NOT NULL UNIQUE,
   salt BLOB NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, box BLOB NOT NULL,
   created INTEGER NOT NULL, seen INTEGER NOT NULL
  ) STRICT;`)
  const q=sql=>db.prepare(sql)
  this.now=now
  this.find=q('SELECT * FROM account WHERE name = ?')
  this.displayName=q('SELECT display FROM account WHERE name=?')
  this.byOwner=q('SELECT display FROM account WHERE owner = ?')
  this.findOwner=q('SELECT name,display FROM account WHERE owner = ?')
  this.insert=q('INSERT INTO account VALUES(?,?,?,?,?,?,?,?,?)')
  this.reseal=q('UPDATE account SET salt=?,iv=?,tag=?,box=?,seen=? WHERE name=?')
  this.touch=q('UPDATE account SET seen=? WHERE name=?')
  this.names=new Limiter(8,600000,now);this.addrs=new Limiter(40,600000,now)
  // Successful sign-ups, per address. Roomy: a whole household or a phone
  // carrier can share one address.
  this.births=new Limiter(10,3600000,now)
  // Friendships are stored as directed rows: (a,b,0) is a request from a to
  // b; an accepted pair has (a,b,1) and (b,a,1).
  // The public number is independent of login credentials and transient room ids.
  db.exec(`CREATE TABLE IF NOT EXISTS player_number(
   name TEXT PRIMARY KEY REFERENCES account(name) ON DELETE CASCADE,
   code INTEGER NOT NULL UNIQUE CHECK(code BETWEEN 10000000 AND 99999999)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS friend(
   a TEXT NOT NULL, b TEXT NOT NULL, state INTEGER NOT NULL, since INTEGER NOT NULL,
   PRIMARY KEY(a,b)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS friend_b ON friend(b);
  CREATE TABLE IF NOT EXISTS presence(
   name TEXT PRIMARY KEY, last_seen INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS whisper(
   id INTEGER PRIMARY KEY, thread TEXT NOT NULL, sender TEXT NOT NULL, recipient TEXT NOT NULL,
   body TEXT NOT NULL, sent INTEGER NOT NULL, unread INTEGER NOT NULL DEFAULT 1,
   FOREIGN KEY(sender,recipient) REFERENCES friend(a,b) ON DELETE CASCADE
  ) STRICT;
  CREATE INDEX IF NOT EXISTS whisper_history ON whisper(thread,id);
  CREATE INDEX IF NOT EXISTS whisper_inbox ON whisper(recipient,sender) WHERE unread=1;`)
  this.db=db
  this.numberFor=q('SELECT code FROM player_number WHERE name=?')
  this.newNumber=q('INSERT INTO player_number(name,code) VALUES(?,?) ON CONFLICT(code) DO NOTHING')
  this.numberOwner=q('SELECT a.name,a.display FROM player_number n JOIN account a USING(name) WHERE n.code=?')
  this.fOne=q('SELECT state FROM friend WHERE a=? AND b=?')
  this.fPut=q('INSERT INTO friend VALUES(?,?,?,?) ON CONFLICT(a,b) DO UPDATE SET state=excluded.state')
  this.fDel=q('DELETE FROM friend WHERE (a=? AND b=?) OR (a=? AND b=?)')
  this.fCount=q('SELECT count(*) n FROM friend WHERE a=?')
  this.seen=q('INSERT INTO presence VALUES(?,?) ON CONFLICT(name) DO UPDATE SET last_seen=excluded.last_seen')
  this.fMine=q(`SELECT f.b name,c.display,
   coalesce(p.last_seen,(SELECT max(updated) FROM hero WHERE owner=c.owner)) lastSeen,
   (SELECT count(*) FROM whisper WHERE recipient=f.a AND sender=f.b AND unread=1) unread,
   (SELECT name FROM hero WHERE owner=c.owner ORDER BY updated DESC LIMIT 1) role,
   (SELECT kind FROM hero WHERE owner=c.owner ORDER BY updated DESC LIMIT 1) kind
   FROM friend f JOIN account c ON c.name=f.b LEFT JOIN presence p ON p.name=f.b
   WHERE f.a=? AND f.state=1 ORDER BY c.display`)
  this.dmAdd=q('INSERT INTO whisper(thread,sender,recipient,body,sent) VALUES(?,?,?,?,?)')
  this.dmTrim=q('DELETE FROM whisper WHERE thread=? AND id <= (SELECT id FROM whisper WHERE thread=? ORDER BY id DESC LIMIT 1 OFFSET 100)')
  this.dmList=q('SELECT id,sender=? mine,body text,sent t FROM whisper WHERE thread=? ORDER BY id DESC LIMIT 100')
  this.dmRead=q('UPDATE whisper SET unread=0 WHERE recipient=? AND sender=? AND id<=? AND unread=1')
  this.latest=q('SELECT slot,name FROM hero WHERE owner=? ORDER BY updated DESC LIMIT 1')
  this.heroOwner=q('SELECT c.name,c.display FROM hero h JOIN account c ON c.owner=h.owner WHERE h.name=? COLLATE NOCASE')
  this.fIn=q('SELECT f.a name,c.display display,(SELECT name FROM hero WHERE owner=c.owner ORDER BY updated DESC LIMIT 1) role,(SELECT kind FROM hero WHERE owner=c.owner ORDER BY updated DESC LIMIT 1) kind FROM friend f JOIN account c ON c.name=f.a WHERE f.b=? AND f.state=0')
  this.fOut=q('SELECT f.b name,c.display display,(SELECT name FROM hero WHERE owner=c.owner ORDER BY updated DESC LIMIT 1) role,(SELECT kind FROM hero WHERE owner=c.owner ORDER BY updated DESC LIMIT 1) kind FROM friend f JOIN account c ON c.name=f.b WHERE f.a=? AND f.state=0')
 }
 // Lazily upgrade existing accounts on their first authenticated join.
 playerId(name){
  let code=this.numberFor.get(name)?.code
  if(!code){
   do{code=randomInt(10000000,100000000)}while(!this.newNumber.run(name,code).changes)
  }
  return '#'+code
 }
 markSeen(name){this.seen.run(name,this.now())}
 // Account names cannot contain ':'. The server supplies both identities.
 conversation(a,b){return [a,b].sort().join(':')}
 whisper(a,b,text){
  const thread=this.conversation(a,b),t=this.now()
  const {lastInsertRowid:id}=this.dmAdd.run(thread,a,b,text,t)
  this.dmTrim.run(thread,thread)
  return {id,t,text}
 }
 history(a,b){return this.dmList.all(a,this.conversation(a,b)).reverse()}
 /** The account a progress key belongs to, if any. */
 nameOf(key){
  const row=secretRE.test(key||'')?this.findOwner.get(digest(key)):null
  return row?{name:row.name,display:row.display}:null
 }
 friends(name){return {friends:this.fMine.all(name),incoming:this.fIn.all(name),outgoing:this.fOut.all(name)}}
 areFriends(a,b){return this.fOne.get(a,b)?.state===1}
 /** What b is to a: 'friend', 'sent', 'asked' or 'none'. */
 relation(a,b){return this.areFriends(a,b)?'friend':this.fOne.get(a,b)?'sent':this.fOne.get(b,a)?'asked':'none'}
 /** Send or accept a request. Returns {text, to?, state} where state is
  * 'pending', 'friends' or 'none'. */
 befriend(from,target){
  // A friend can be added by account or by character name; accounts win.
  const label=cleanName(target)
  // A leading # is reserved for player numbers, so numeric usernames still work.
  const row=label.startsWith('#')
   ?(/^#[1-9][0-9]{7}$/.test(label)&&this.numberOwner.get(Number(label.slice(1))))
   :this.find.get(nameKey(label))||this.heroOwner.get(label)
  if(!row)return {state:'none',text:'找不到用户「'+cleanName(target)+'」。'}
  const to=row.name
  if(to===from)return {state:'none',text:'不能添加自己。'}
  if(this.areFriends(from,to))return {state:'none',text:'你们已经是好友了。'}
  const no=this.refuse?.(from,to);if(no)return {state:'none',text:no}
  if(this.fCount.get(from).n>=200)return {state:'none',text:'好友数量已达上限。'}
  const t=this.now()
  if(this.fOne.get(to,from)?.state===0){
   this.db.exec('BEGIN');this.fPut.run(from,to,1,t);this.fPut.run(to,from,1,t);this.db.exec('COMMIT')
   return {state:'friends',to,display:row.display,text:'已和「'+row.display+'」成为好友。'}
  }
  this.fPut.run(from,to,0,t)
  return {state:'pending',to,display:row.display,text:'已向「'+row.display+'」发送好友申请。'}
 }
 unfriend(a,target){
  const b=nameKey(target)
  this.fDel.run(a,b,b,a)
  return b
 }
 /** Handles one request body; returns {ok,...} or {ok:false,error}. */
 async handle(c,addr){
  const no=error=>({ok:false,error})
  if(!c||typeof c!=='object')return no('请求格式不对。')
  const name=cleanName(c.name),k=nameKey(c.name)
  if(this.addrs.blocked(addr))return no('尝试次数过多，请十分钟后再试。')
  if(c.op==='register'){
   if(!nameRE.test(name))return no('用户名为 2–16 个汉字、字母、数字或下划线。')
   const bad=this.unfit?.(name);if(bad)return no(bad)
   if(!passOk(c.pass))return no('密码需要 6–64 个字符。')
   if(typeof c.key!=='string'||!secretRE.test(c.key))return no('缺少有效的进度密钥。')
   if(this.find.get(k))return no('这个用户名已被使用。')
   const bound=this.byOwner.get(digest(c.key))
   if(bound)return no('这份进度已绑定账号「'+bound.display+'」，请直接登录。')
   if(this.births.blocked(addr))return no('这个网络一小时内注册的账号太多，请晚些再试。')
   // Counted before the slow part, so a burst cannot slip through together.
   this.births.fail(addr)
   const s=await seal(c.key,c.pass)
   if(this.find.get(k))return no('这个用户名已被使用。')
   const t=this.now()
   this.insert.run(k,name,digest(c.key),s.salt,s.iv,s.tag,s.box,t,t)
   return {ok:true,name}
  }
  if(c.op==='login'||c.op==='password'||c.op==='close'){
   if(!name||!passOk(c.pass))return no(c.op==='close'?'密码不正确。':'用户名或密码不正确。')
   if(this.names.blocked(k))return no('这个账号尝试次数过多，请十分钟后再试。')
   const row=this.find.get(k)
   const key=row?await open(row,c.pass):null
   if(!key){this.names.fail(k);this.addrs.fail(addr);return no(c.op==='close'?'密码不正确。':'用户名或密码不正确。')}
   this.names.clear(k)
   // 注销账号: the host (server.mjs) takes everything of this account away.
   if(c.op==='close'){this.erase(row);return {ok:true,name:row.display}}
   if(c.op==='password'){
    if(!passOk(c.next))return no('新密码需要 6–64 个字符。')
    const s=await seal(key,c.next)
    this.reseal.run(s.salt,s.iv,s.tag,s.box,this.now(),k)
   }else this.touch.run(this.now(),k)
   return {ok:true,name:row.display,key}
  }
  if(c.op==='recover'){
   // The personal recovery key proves ownership; it resets the password.
   if(typeof c.key!=='string'||!secretRE.test(c.key)){this.addrs.fail(addr);return no('恢复密钥不正确。')}
   if(!passOk(c.next))return no('新密码需要 6–64 个字符。')
   const row=this.findOwner.get(digest(c.key))
   if(!row){this.addrs.fail(addr);return no('这个密钥没有绑定账号，可以直接注册。')}
   const s=await seal(c.key,c.next)
   this.reseal.run(s.salt,s.iv,s.tag,s.box,this.now(),row.name)
   this.names.clear(row.name)
   return {ok:true,name:row.display,key:c.key}
  }
  return no('未知操作。')
 }
}

/** Address of the caller: the proxy's last X-Forwarded-For hop when the
 * connection comes from a local reverse proxy, otherwise the socket peer. */
export function callerOf(req){
 const peer=req.socket.remoteAddress||''
 const local=peer==='127.0.0.1'||peer==='::1'||peer==='::ffff:127.0.0.1'
 const fwd=req.headers['x-forwarded-for']
 if(local&&typeof fwd==='string'&&fwd)return fwd.split(',').at(-1).trim()
 return peer
}

export const accountKey=nameKey
