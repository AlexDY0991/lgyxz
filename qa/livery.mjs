import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {Game} from '../src/game.js'
import {createProfile,stats} from '../src/loot.js'
import {readProfile,createSecret} from '../src/saves.js'
import {packLivery,unpackLivery} from '../src/livery.js'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'

const command=value=>({op:'gear',action:{op:'livery',value}})
const game=new Game(),a=game.join(createProfile(1,false,'试装甲')),b=game.join(createProfile(9,false,'试装乙'))
const v=a.data.v,original=structuredClone(a.data),before=stats(a.data)
const invalid=[-1,36,65535,3.14,NaN,Infinity,null,undefined,true,'1',{},[1]]
for(const n of invalid){
 game.send(a,command(n))
 assert.equal(a.data.v,v)
 assert.equal(readProfile({...a.data,livery:n}).livery,undefined)
}
game.send(b,command(1));assert.equal(b.data.livery,undefined)
const hp=--a.hp
for(let i=1;i<=36;i++){
 const n=i%36
 assert.equal(packLivery(unpackLivery(n)),n)
 game.send(a,command(n));game.send(a,command(n))
 assert.equal(a.data.v,v+i)
 assert.equal(a.hp,hp)
 assert.equal(game.snapshot(b).units.find(x=>x.id===a.id).livery||0,n)
 const saved=readProfile(structuredClone(a.data))
 assert.equal(saved.livery||0,n)
 assert.deepEqual(stats(saved),before)
 assert.deepEqual({...a.data,v,livery:undefined},{...original,livery:undefined})
}
assert(!('livery' in a.data))
const old=readProfile({...original,dye:1,dyes:[0,1,2,2]})
assert.equal(old.gold,original.gold+1000)
assert.equal(old.dust,original.dust+40)
const again=readProfile({...old,livery:32})
assert.deepEqual([again.gold,again.dust,again.livery],[old.gold,old.dust,32])
a.lastHit=a.scene.t;game.send(a,command(35));assert(!a.data.livery)
console.log('PASS 36 outfits, HP, attributes, original save, refunds, other heroes, invalid requests and combat lock')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chime-looks-')),file=path.join(dir,'test.sqlite')
let host
try{
 const launch=()=>startHost({file,host:'127.0.0.1',port:0})
 host=await launch()
 const key=createSecret()
 const p=await new Guest(host.url,1,'试装一',key).join(),q=await new Guest(host.url,1,'试装二').join()
 for(const g of [p,q]){g.send({op:'travel',zone:8});await until(()=>g.frame.zone===8,'port')}
 p.party('create')
 await until(()=>p.frame.me.party,'party')
 p.party('invite',{name:q.profile.name})
 await until(()=>q.frame.invites?.length,'invite')
 q.party('accept',{party:q.frame.invites[0].party})
 await until(()=>q.frame.me.party===p.frame.me.party,'paired')
 const seen=(g,id)=>g.frame.units.find(x=>x.id===id)?.livery
 const base=stats(p.profile)
 p.send(command(13));q.send(command(35))
 await until(()=>seen(q,p.id)===13&&seen(p,q.id)===35&&p.profile.livery===13,'simultaneous kits')
 assert.deepEqual(stats(p.profile),base)
 p.send(command(0));await until(()=>seen(q,p.id)===undefined&&!p.profile.livery,'reset')
 assert.equal(q.profile.livery,35)
 p.send(command(26));await until(()=>seen(q,p.id)===26,'changed again')
 await host.close();host=await launch()
 const back=await new Guest(host.url,1,'',key).join()
 assert.equal(back.profile.livery,26);assert.equal(back.frame.me.livery,26)
 assert.deepEqual(stats(back.profile),base)
 back.send(command(0));await until(()=>!back.profile.livery,'reset for restart')
 await host.close();host=await launch()
 const reset=await new Guest(host.url,1,'',key).join()
 assert.equal(reset.profile.livery,undefined);assert.equal(reset.frame.me.livery,undefined)
 console.log('PASS WebSocket party visibility, independent looks, SQLite restart and saved reset')
}finally{await host?.close();fs.rmSync(dir,{recursive:true,force:true})}
