/** 月卡: Apple's signature on a purchase, whose it is, renewals, refunds and
 * expiry, and that levels 1-20 are the same with and without one. A signing
 * chain of the same shape as Apple's is made here for the test. */
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createHash,createPrivateKey,sign,X509Certificate,randomUUID} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {WebSocket} from 'ws'
import {Cards,readSigned,BUNDLE,PRODUCT} from '../src/cards.js'
import {createSecret,readProfile} from '../src/saves.js'
import {digest,Records} from '../src/records.js'
import {createProfile,grant,level,required,reach,full,toll,cap,MAX_LEVEL} from '../src/loot.js'
import {FREE_LEVEL,PROTOCOL} from '../src/core.js'
import {TALES,shut,CARD_SHUT} from '../src/tales/list.js'
import {Game} from '../src/game.js'
import {startHost} from '../server.mjs'
import {DatabaseSync} from 'node:sqlite'
import {run as gift} from '../tools/deploy/gift-card.mjs'
const dir=mkdtempSync(join(tmpdir(),'card-')),HOUR=3600e3,DAY=24*HOUR
const ssl=(...a)=>execFileSync('openssl',a,{cwd:dir,stdio:['ignore','pipe','ignore']})
/** root, intermediate and leaf; `plain` leaves out Apple's marks. */
function chain(name,plain=false){
 const ext=(oid,ca)=>'basicConstraints=critical,CA:'+(ca?'TRUE':'FALSE')+'\n'+(plain||!oid?'':oid+'=DER:0500\n')
 for(const k of ['root','mid','leaf'])ssl('ecparam','-name','prime256v1','-genkey','-noout','-out',name+k+'.key')
 writeFileSync(join(dir,name+'mid.ext'),ext('1.2.840.113635.100.6.2.1',true));writeFileSync(join(dir,name+'leaf.ext'),ext('1.2.840.113635.100.6.11.1',false))
 ssl('req','-x509','-new','-key',name+'root.key','-subj','/CN=Root '+name,'-days','30','-out',name+'root.pem')
 for(const [k,by] of [['mid','root'],['leaf','mid']]){
  ssl('req','-new','-key',name+k+'.key','-subj','/CN='+k+' '+name,'-out',name+k+'.csr')
  ssl('x509','-req','-in',name+k+'.csr','-CA',name+by+'.pem','-CAkey',name+by+'.key','-CAcreateserial','-days','20','-extfile',name+k+'.ext','-out',name+k+'.pem')
 }
 const certs=['leaf','mid','root'].map(k=>new X509Certificate(readFileSync(join(dir,name+k+'.pem')))),key=createPrivateKey(readFileSync(join(dir,name+'leaf.key')))
 const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
 return {root:certs[2].fingerprint256.replaceAll(':',''),certs,jws(body,head={}){
  const text=b({alg:'ES256',x5c:certs.map(c=>c.raw.toString('base64')),...head})+'.'+b({signedDate:Date.now()+1000,...body})
  return text+'.'+sign('sha256',Buffer.from(text),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
 }}
}
const good=chain('a'),bad=chain('b'),plain=chain('c',true)
const buy=(more={},by=good)=>by.jws({bundleId:BUNDLE,productId:PRODUCT,type:'Auto-Renewable Subscription',environment:'Production',transactionId:'1001',originalTransactionId:'1000',purchaseDate:Date.now(),expiresDate:Date.now()+30*DAY,...more})

// 1. Only what Apple's own chain signed is read, and only unchanged.
assert.equal(readSigned(buy(),good.root).productId,PRODUCT)
assert.equal(readSigned(buy()),null,'the shipped root is Apple\'s, not this one')
assert.equal(readSigned(buy({},bad),good.root),null,'a foreign chain')
assert.equal(readSigned(buy({},plain),plain.root),null,'no App Store mark in the certificates')
{const [h,,s]=buy().split('.'),fake=Buffer.from(JSON.stringify({bundleId:BUNDLE,productId:PRODUCT,expiresDate:9e15})).toString('base64url');assert.equal(readSigned([h,fake,s].join('.'),good.root),null,'altered contents')}
assert.equal(readSigned(good.jws({},{alg:'none'}),good.root),null);assert.equal(readSigned(good.jws({},{alg:'HS256'}),good.root),null)
{const forged=bad.jws({productId:PRODUCT},{x5c:[bad.certs[0],good.certs[1],good.certs[2]].map(c=>c.raw.toString('base64'))});assert.equal(readSigned(forged,good.root),null,'a foreign leaf under the right root')}
assert.equal(readSigned(good.jws({signedDate:Date.now()+400*DAY}),good.root),null,'signed after the certificates ended')
for(const v of [null,'','a.b.c',{},'x'.repeat(30000)])assert.equal(readSigned(v,good.root),null)

// 2. Whose it is, how long, renewals, refunds.
{
 let now=Date.now();const db=new Records(':memory:'),c=new Cards(db.db,{root:good.root,now:()=>now}),A='a'.repeat(64),B='b'.repeat(64),end=now+30*DAY
 assert.equal(c.until(A),0)
 for(const more of [{bundleId:'com.other'},{productId:'x'},{type:'Consumable'},{environment:'Xcode'},{expiresDate:undefined},{originalTransactionId:undefined}])assert.equal(c.accept(buy(more),A).ok,false)
 assert.equal(c.until(A),0)
 const tag=c.tagOf(A);assert.match(tag,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);assert.equal(tag,c.tagOf(A));assert.notEqual(tag,c.tagOf(B))
 const first=buy({appAccountToken:tag,expiresDate:end});assert.deepEqual(c.accept(first,A),{ok:true,owner:A,until:end})
 // Another account cannot take it, whether it names the first or not.
 for(const more of [{appAccountToken:tag},{}]){const r=c.accept(buy({...more,expiresDate:end}),B);assert.equal(r.ok,false);assert.equal(r.owner,A);assert.equal(c.until(B),0)}
 // Sent in by B, but bought for A: it is A's.
 c.accept(buy({appAccountToken:tag,originalTransactionId:'2000',expiresDate:end+DAY}),B);assert.equal(c.until(A),end+DAY);assert.equal(c.until(B),0)
 // Apple reports a renewal; an old copy does not shorten it.
 const note=(tx,type='DID_RENEW')=>({signedPayload:good.jws({notificationType:type,data:{bundleId:BUNDLE,signedTransactionInfo:tx}})})
 assert.equal(c.notice({signedPayload:'x'}),null);assert.equal(c.notice(note(buy({},bad))).ok,false)
 const next=buy({transactionId:'1002',expiresDate:end+31*DAY});assert.ok(c.notice(note(next)).ok);c.accept(first,A);assert.equal(c.until(A),end+31*DAY)
 // Refunded: gone, and the copy from before the refund brings nothing back.
 assert.ok(c.notice(note(buy({transactionId:'1002',expiresDate:end+31*DAY,revocationDate:now}),'REFUND')).ok);assert.equal(c.until(A),end+DAY,'the other purchase still counts')
 c.accept(next,A);assert.equal(c.until(A),end+DAY)
 // A day of grace for a late renewal, then it is over.
 now=end+DAY+23*HOUR;assert.equal(c.until(A),end+DAY);now=end+3*DAY;assert.equal(c.until(A),0)
 // The account is closed: nothing of it stays, and the card can be used by a new one.
 now=Date.now();c.erase(A);assert.equal(c.until(A),0);assert.equal(c.accept(first,B).ok,true);assert.equal(c.until(B),end)
 db.close?.()
}

// 3. The rules: 1-20 alike for everyone; above that only with the card.
if(MAX_LEVEL>FREE_LEVEL){
 const p=createProfile(1,false,'免费');grant(p,1e9);assert.equal(level(p),20);assert.equal(p.xp,required(20));assert.ok(full(p)&&toll(p,21)&&!toll(p,20))
 const young=createProfile(1,false,'新人');young.xp=required(10);assert.ok(!toll(young,21)&&!full(young));assert.equal(reach(young),10)
 p.card=Date.now()+DAY;assert.ok(!full(p)&&!toll(p,21));grant(p,required(25)-p.xp);assert.equal(level(p),25);assert.equal(reach(p),25)
 delete p.card;const was=p.xp;grant(p,5000,10);assert.equal(p.xp,was,'nothing lost, nothing gained');assert.equal(level(p),25);assert.equal(reach(p),20)
 // No save can carry a card in.
 assert.equal(readProfile({...structuredClone(p),card:9e15}).card,undefined)
 const shore=TALES.find(t=>t.lv===21),bells=TALES.find(t=>t.part===2)
 assert.equal(shut(p,shore,20),CARD_SHUT);assert.equal(shut(p,shore,12),'21 级开放');assert.notEqual(shut(p,bells,20),CARD_SHUT)
 const g=new Game({online:true}),q=g.join(p,'免费');q.canTravel=0;g.travel(q,40);assert.notEqual(q.scene.z.id,40);g.travel(q,5);assert.equal(q.scene.z.id,5)
 g.travel(q,41);assert.equal(q.scene.z.id,5)
 g.card(q,Date.now()+DAY);g.travel(q,40);assert.equal(q.scene.z.id,40)
 // It runs out while standing there: back to the harbour, level kept.
 g.card(q,0);assert.equal(q.scene.z.id,8);assert.equal(level(q.data),25)
 q.data.pos={zone:40,x:1000,y:2200,m:1};const again=new Game({online:true}).join(q.data,'免费');assert.notEqual(again.scene.z.id,40,'a save from there opens at home')
}

// 4. The real server: buy, play, log in again, refund.
{
 const host=await startHost({file:':memory:',port:0,host:'127.0.0.1',origin:'',apple:{root:good.root}}),key=createSecret(),url=host.url
 const post=(path,body,head={})=>fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json',...head},body:JSON.stringify(body)}).then(async r=>[r.status,await r.json()])
 try{
  const enter=async slot=>{
   const ws=new WebSocket(url.replace('http','ws')+'/chime'),box=[];ws.on('message',m=>box.push(JSON.parse(m)))
   const wait=async f=>{for(let i=0;i<200;i++){const m=box.find(f);if(m)return m;await new Promise(r=>setTimeout(r,20))}throw Error('no answer: '+f)}
   await new Promise(r=>ws.once('open',r));ws.send(JSON.stringify({op:'hello',version:PROTOCOL,key}));await wait(m=>m.type==='roster')
   if(slot===undefined){ws.send(JSON.stringify({op:'create',hero:1,name:'持卡人'}));slot=(await wait(m=>m.made!==undefined)).made}
   ws.send(JSON.stringify({op:'play',slot}));const hi=await wait(m=>m.type==='welcome')
   return {ws,box,wait,hi,leave:()=>new Promise(r=>{ws.once('close',r);ws.send(JSON.stringify({op:'leave'}))})}
  }
  const a=await enter(),me=()=>[...host.world.people.values()].find(p=>p.name==='持卡人')
  assert.match(a.hi.tag,/^[0-9a-f-]{36}$/);assert.equal(me().data.card,undefined)
  const end=Date.now()+30*DAY,tx=buy({appAccountToken:a.hi.tag,expiresDate:end})
  assert.deepEqual(await post('/card',{key,jws:buy({},bad)}),[200,{ok:false,known:false,error:'没有核对到有效的购买记录。'}])
  assert.equal((await post('/card',{key:'x',jws:tx}))[1].ok,false);assert.equal((await post('/card',{key,jws:tx},{Origin:'https://evil.example'}))[0],403)
  assert.equal(me().data.card,undefined)
  assert.deepEqual(await post('/card',{key,jws:tx}),[200,{ok:true,until:end}]);assert.equal(me().data.card,end)
  await a.wait(m=>m.type==='frame'&&m.frame.data?.card===end)
  const other=(await post('/card',{key:createSecret(),jws:tx}))[1];assert.ok(!other.ok&&other.known)
  await a.leave();const b=await enter(0);assert.equal(me().data.card,end,'still there after logging in again')
  assert.equal((await post('/apple',{signedPayload:'nonsense'}))[0],400)
  assert.equal((await post('/apple',{signedPayload:good.jws({notificationType:'REFUND',data:{bundleId:BUNDLE,signedTransactionInfo:buy({appAccountToken:a.hi.tag,expiresDate:end,revocationDate:Date.now()})}})}))[0],200)
  assert.equal(me().data.card,undefined,'refunded while playing');await b.leave()
 }finally{await host.close()}
}

// 5. Given by hand: adds up, runs out on the day, leaves a bought card alone.
{
 let t=1.8e12;const now=()=>t,db=new DatabaseSync(':memory:'),cards=new Cards(db,{root:good.root,now});db.exec('CREATE TABLE account(name TEXT PRIMARY KEY,display TEXT,owner TEXT)')
 const put=db.prepare('INSERT INTO account VALUES(?,?,?)');for(const n of ['one','two'])put.run(n,n.toUpperCase(),'o-'+n)
 assert.match(gift(db,['nobody','30'],now),/没有找到/);for(const bad of ['0','-3','1.5','x',undefined])assert.match(gift(db,['one',bad],now),/用法/);assert.equal(cards.until('o-one'),0)
 gift(db,['ONE','30'],now);assert.equal(cards.until('o-one'),t+30*DAY);assert.equal(cards.until('o-two'),0)
 gift(db,['one','10'],now);assert.equal(cards.until('o-one'),t+40*DAY);assert.match(gift(db,[],now),/ONE/)
 t+=40*DAY;assert.equal(cards.until('o-one'),0);gift(db,['所有人','7'],now);for(const n of ['one','two'])assert.equal(cards.until('o-'+n),t+7*DAY)
 cards.put.run('P1','o-one',t+20*DAY,0,'Production',t);gift(db,['one','收回'],now);assert.equal(cards.until('o-one'),t+20*DAY);assert.match(gift(db,['所有人','收回'],now),/用法/)
}
rmSync(dir,{recursive:true,force:true})
console.log('PASS 月卡：签名、归属、续期、退款、到期、1–20 级不变')
