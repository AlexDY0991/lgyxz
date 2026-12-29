/** Account endpoint against a real local room server and a temporary database. */
import {startHost} from '../server.mjs'
import {Records} from '../src/records.js'
import {Accounts} from '../src/accounts.js'
import {createSecret} from '../src/saves.js'
import {strict as assert} from 'node:assert'
import {tmpdir} from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const dir=fs.mkdtempSync(path.join(tmpdir(),'longge-acct-'))
const file=path.join(dir,'c.sqlite')
let host=await startHost({port:0,file})
const call=async(body,headers={})=>{
 const r=await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)})
 return {status:r.status,...await r.json()}
}
try{
 // The privacy policy page (for the App Store listing) is served as HTML.
 const pp=await fetch(host.url+'/privacy')
 assert.equal(pp.status,200);assert.match(pp.headers.get('content-type'),/text\/html/)
 assert.match(await pp.text(),/隐私政策/)
 const help=await fetch(host.url+'/support');assert.equal(help.status,200);assert.match(await help.text(),/mailto:/)
 const key=createSecret(),other=createSecret()
 let r=await call({op:'register',name:'龙哥',pass:'chime13',key})
 assert.ok(r.ok,r.error);assert.equal(r.name,'龙哥')
 r=await call({op:'register',name:'龙哥',pass:'another1',key:other})
 assert.ok(!r.ok&&/已被使用/.test(r.error),'duplicate name')
 r=await call({op:'register',name:'Longge2',pass:'another1',key})
 assert.ok(!r.ok&&/已绑定/.test(r.error),'key bound twice')
 r=await call({op:'register',name:'x',pass:'another1',key:other})
 assert.ok(!r.ok,'short name')
 r=await call({op:'register',name:'Abc_1',pass:'12345',key:other})
 assert.ok(!r.ok,'short password')
 r=await call({op:'register',name:'Abc_1',pass:'123456',key:'nope'})
 assert.ok(!r.ok,'bad key')

 r=await call({op:'login',name:'龙哥',pass:'chime13'})
 assert.ok(r.ok);assert.equal(r.key,key)
 r=await call({op:'login',name:'龙哥',pass:'wrong-pass'})
 assert.ok(!r.ok&&r.key===undefined)

 // Names are case-insensitive for lookup; display keeps the original.
 r=await call({op:'register',name:'Zhuo',pass:'abcdef',key:other})
 assert.ok(r.ok)
 r=await call({op:'login',name:'zHUO',pass:'abcdef'})
 assert.ok(r.ok&&r.name==='Zhuo'&&r.key===other)

 r=await call({op:'password',name:'zhuo',pass:'abcdef',next:'ghijkl'})
 assert.ok(r.ok)
 assert.ok(!(await call({op:'login',name:'zhuo',pass:'abcdef'})).ok,'old password rejected')
 assert.ok((await call({op:'login',name:'zhuo',pass:'ghijkl'})).key===other,'new password works')

 // Cross-site requests are refused.
 r=await call({op:'login',name:'zhuo',pass:'ghijkl'},{Origin:'https://evil.example'})
 assert.equal(r.status,403)

 // Repeated failures lock the name for a while, even with the right password.
 for(let i=0;i<8;i++)await call({op:'login',name:'龙哥',pass:'badpass'+i})
 r=await call({op:'login',name:'龙哥',pass:'chime13'})
 assert.ok(!r.ok&&/次数过多/.test(r.error),'name locked')

 // The recovery key resets a forgotten password, and lifts the lock.
 r=await call({op:'recover',key,next:'newpass1'})
 assert.ok(r.ok&&r.name==='龙哥'&&r.key===key)
 assert.ok((await call({op:'login',name:'龙哥',pass:'newpass1'})).ok,'login after recovery')
 assert.ok(!(await call({op:'recover',key:createSecret(),next:'newpass1'})).ok,'unbound key')

 // One address may open ten accounts an hour, even all at once; others go on.
 const small=new Records(':memory:');let clock=1e12;const desk=new Accounts(small.db,()=>clock)
 const born=(i,addr='7.7.7.7')=>desk.handle({op:'register',name:'新人'+i,pass:'secret1',key:createSecret()},addr)
 const burst=await Promise.all(Array.from({length:14},(_,i)=>born(i)))
 assert.equal(burst.filter(r=>r.ok).length,10);assert.match(burst.find(r=>!r.ok).error,/注册的账号太多/)
 assert.ok((await born(20,'8.8.8.8')).ok);clock+=3600001;assert.ok((await born(21)).ok,'an hour later')
 small.db.close()

 // The secret is never stored in clear text.
 await host.close()
 const raw=fs.readFileSync(file).toString('latin1')+(fs.existsSync(file+'-wal')?fs.readFileSync(file+'-wal').toString('latin1'):'')
 assert.ok(!raw.includes(key)&&!raw.includes(other),'secret not stored in clear')
 const db=new DatabaseSync(file);assert.equal(db.prepare('SELECT count(*) n FROM account').get().n,2);db.close()

 // Accounts survive a restart.
 host=await startHost({port:0,file})
 r=await call({op:'login',name:'Zhuo',pass:'ghijkl'})
 assert.ok(r.ok&&r.key===other)
 console.log('Accounts: register, login, password change, limits, origin check and restart PASS')
}finally{
 await host.close().catch(()=>{})
 fs.rmSync(dir,{recursive:true,force:true})
}
