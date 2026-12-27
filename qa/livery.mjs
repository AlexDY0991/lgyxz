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
const invalid=[-1,42,65535,3.14,NaN,Infinity,null,undefined,true,'1',{},[1]]
for(const n of invalid){
 game.send(a,command(n))
 assert.equal(a.data.v,v)
 assert.equal(readProfile({...a.data,livery:n}).livery,undefined)
}
game.send(b,command(1));assert.equal(b.data.livery,undefined)
const hp=--a.hp
for(let i=1;i<=9;i++){
 const n=[0,1,2,36,37,38,39,40,41][i%9]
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
assert.deepEqual([again.gold,again.dust,again.livery],[old.gold,old.dust,2])
for(let n=0;n<36;n++){
 assert.equal(readProfile({...original,livery:n}).livery||0,n%3)
 if(n>=3){game.send(a,command(n));assert(!a.data.livery)}
}
game.send(a,command(37))
for(const i of [1,3,4,5,6,0,2]){
 game.send(a,{op:'gear',action:{op:'equip',uid:a.data.equip[i]}})
 assert.equal(a.data.livery||0,i===2?0:i===0?36:37)
}
const geared=game.join(createProfile(1,true,'换装'))
const action=(op,uid)=>game.send(geared,{op:'gear',action:{op,i:0,uid}})
action('preset')
const orig=geared.data.equip.slice()
game.send(geared,command(37))
action('equip',orig[0]);assert.equal(geared.data.livery,36)
action('load');assert.equal(geared.data.livery,38,'only weapon follows the epic preset')
action('equip',orig[2]);assert.equal(geared.data.livery,2)
action('load');assert.equal(geared.data.livery,41,'chest follows the epic preset')
action('equip',orig[1]);action('load');assert.equal(geared.data.livery,41)
a.lastHit=a.scene.t;game.send(a,command(41));assert(!a.data.livery)
console.log('PASS 9 outfits, 36 legacy looks, HP, attributes, original save, refunds, other heroes, invalid requests and combat lock')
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
 p.send(command(37));q.send(command(41))
 await until(()=>seen(q,p.id)===37&&seen(p,q.id)===41&&p.profile.livery===37,'simultaneous kits')
 assert.deepEqual(stats(p.profile),base)
 p.send(command(0));await until(()=>seen(q,p.id)===undefined&&!p.profile.livery,'reset')
 assert.equal(q.profile.livery,41)
 p.send(command(39));await until(()=>seen(q,p.id)===39,'changed again')
 await host.close();host=await launch()
 const back=await new Guest(host.url,1,'',key).join()
 assert.equal(back.profile.livery,39);assert.equal(back.frame.me.livery,39)
 assert.deepEqual(stats(back.profile),base)
 back.send(command(0));await until(()=>!back.profile.livery,'reset for restart')
 await host.close();host=await launch()
 const reset=await new Guest(host.url,1,'',key).join()
 assert.equal(reset.profile.livery,undefined);assert.equal(reset.frame.me.livery,undefined)
 console.log('PASS WebSocket party visibility, independent looks, SQLite restart and saved reset')
}finally{await host?.close();fs.rmSync(dir,{recursive:true,force:true})}
