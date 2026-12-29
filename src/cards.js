/** 月卡 on the server. Apple signs every purchase (StoreKit 2: a JWS whose
 * header carries its certificates); nothing the page says about one is
 * believed without that signature. A subscription belongs to one game account
 * and counts on the web as well. No Apple password, name or card number ever
 * reaches this game. */
import {createHash,verify,X509Certificate} from 'node:crypto'

export const BUNDLE='com.pipimj.longge',PRODUCT='com.pipimj.longge.monthly'
/** Apple Root CA - G3, https://www.apple.com/certificateauthority/ */
export const APPLE_ROOT='63343ABFB89A6A03EBB57E9B3F5FA7BE7C4F5C756F3017B3A8C488C3653E9179'
/** How long a card outlives its date, for a renewal that arrives late. */
const LATE={Production:24*3600e3,Sandbox:15*60e3},GIFT='Gift'
// Object identifiers that Apple puts into the certificates which sign for the App Store.
const LEAF=Buffer.from('060a2a864886f76364060b01','hex'),MIDDLE=Buffer.from('060a2a864886f76364060201','hex')

/** The contents of a JWS signed by the App Store, or null. */
export function readSigned(jws,root=APPLE_ROOT){
 try{
  if(typeof jws!=='string'||jws.length>24000)return null
  const part=jws.split('.');if(part.length!==3)return null
  const head=JSON.parse(Buffer.from(part[0],'base64url'))
  if(head.alg!=='ES256'||!Array.isArray(head.x5c)||head.x5c.length!==3)return null
  const [leaf,mid,top]=head.x5c.map(c=>new X509Certificate(Buffer.from(String(c),'base64')))
  if(top.fingerprint256.replaceAll(':','')!==root)return null
  if(!top.ca||!mid.ca||leaf.ca||!top.verify(top.publicKey)||!mid.verify(top.publicKey)||!leaf.verify(mid.publicKey))return null
  if(!mid.checkIssued(top)||!leaf.checkIssued(mid)||!leaf.raw.includes(LEAF)||!mid.raw.includes(MIDDLE))return null
  if(leaf.publicKey.asymmetricKeyType!=='ec'||leaf.publicKey.asymmetricKeyDetails.namedCurve!=='prime256v1')return null
  if(!verify('sha256',Buffer.from(part[0]+'.'+part[1]),{key:leaf.publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(part[2],'base64url')))return null
  const body=JSON.parse(Buffer.from(part[1],'base64url'))
  // The certificates must have been good on the day it was signed.
  const at=body?.signedDate
  if(!Number.isSafeInteger(at)||[leaf,mid,top].some(c=>at<Date.parse(c.validFrom)||at>Date.parse(c.validTo)))return null
  return body
 }catch{return null}
}

export class Cards{
 constructor(db,{root=APPLE_ROOT,now=Date.now}={}){
  this.db=db;this.root=root;this.now=now
  db.exec(`CREATE TABLE IF NOT EXISTS card(
   origin TEXT PRIMARY KEY, owner TEXT NOT NULL, until INTEGER NOT NULL, voided INTEGER NOT NULL DEFAULT 0,
   env TEXT NOT NULL, updated INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS card_owner ON card(owner);
  CREATE TABLE IF NOT EXISTS card_tag(tag TEXT PRIMARY KEY, owner TEXT NOT NULL) STRICT;`)
  const q=sql=>db.prepare(sql)
  this.one=q('SELECT * FROM card WHERE origin=?')
  this.mine=q('SELECT until,env FROM card WHERE owner=?')
  this.put=q('INSERT INTO card VALUES(?,?,?,?,?,?) ON CONFLICT(origin) DO UPDATE SET owner=excluded.owner,until=excluded.until,voided=excluded.voided,env=excluded.env,updated=excluded.updated')
  this.tagged=q('SELECT owner FROM card_tag WHERE tag=?')
  this.keep=q('INSERT OR IGNORE INTO card_tag VALUES(?,?)')
 }
 /** The number (a UUID) under which the App Store knows this account: Apple
  * hands it back with each purchase, so a renewal finds its way home. */
 tagOf(owner){
  const h=createHash('sha256').update('card:'+owner).digest('hex')
  const tag=[h.slice(0,8),h.slice(8,12),'4'+h.slice(13,16),'a'+h.slice(17,20),h.slice(20,32)].join('-')
  this.keep.run(tag,owner);return tag
 }
 /** Until when this account's card is paid, or 0 once it has run out. */
 until(owner){
  let best=0
  for(const r of this.mine.all(owner))if(r.until+(LATE[r.env]||0)>this.now())best=Math.max(best,r.until)
  return best
 }
 /** Takes in one purchase as Apple signed it. `asked` is the account that
  * sent it, or '' when Apple itself reports. -> {ok,owner,error} */
 accept(jws,asked=''){
  const t=readSigned(jws,this.root),no=error=>({ok:false,error})
  if(!t||t.bundleId!==BUNDLE||t.productId!==PRODUCT||t.type!=='Auto-Renewable Subscription'||!LATE[t.environment]
   ||typeof t.originalTransactionId!=='string'||!/^\d{1,32}$/.test(t.originalTransactionId)||!Number.isSafeInteger(t.expiresDate))return no('没有核对到有效的购买记录。')
  const origin=t.environment[0]+t.originalTransactionId,was=this.one.get(origin)
  const named=typeof t.appAccountToken==='string'?this.tagged.get(t.appAccountToken.toLowerCase())?.owner:''
  const owner=named||was?.owner||asked
  if(!owner)return no('这笔购买还没有对应的游戏账号。')
  let until=was?.until||0,voided=was?.voided||0
  if(t.revocationDate){
   // Refunded: what it paid for is over, and an older copy cannot bring it back.
   voided=Math.max(voided,t.expiresDate)
   if(t.expiresDate>=until)until=0
  }else if(t.expiresDate>voided)until=Math.max(until,t.expiresDate)
  this.put.run(origin,owner,until,voided,t.environment,this.now())
  if(asked&&owner!==asked)return {ok:false,owner,error:'这张月卡属于另一个游戏账号，请登录开通时的账号。'}
  return {ok:true,owner,until:this.until(owner)}
 }
 /** Days given by hand (tools/deploy/gift-card.mjs), added to what is left of
  * an earlier gift; 0 takes the gift back. A bought card is never touched. */
 gift(owner,days){
  const origin=GIFT+owner,was=this.one.get(origin)?.until||0,until=days?Math.max(was,this.now())+days*864e5:0
  this.put.run(origin,owner,until,0,GIFT,this.now());return until
 }
 /** App Store Server Notifications, version 2: renewals, refunds, expiry. */
 notice(body){
  const m=readSigned(body?.signedPayload,this.root)
  if(!m)return null
  if(m.notificationType==='TEST')return {ok:true}
  if(m.data?.bundleId!==BUNDLE||!m.data.signedTransactionInfo)return {ok:true}
  return this.accept(m.data.signedTransactionInfo)
 }
 erase(owner){for(const t of ['card','card_tag'])this.db.prepare('DELETE FROM '+t+' WHERE owner=?').run(owner)}
}
