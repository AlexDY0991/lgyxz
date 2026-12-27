/** Verify gear requests and transient loan across a real websocket + DB restart. */
import {strict as assert} from 'node:assert'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Guest,until} from './rooms.mjs'
import {startHost} from '../server.mjs'
import {createSecret} from '../src/saves.js'
import {ownSkills} from '../src/loot.js'
const dir=mkdtempSync(join(tmpdir(),'chime-gather-')),key=createSecret()
const start=()=>startHost({host:'127.0.0.1',port:0,file:join(dir,'test.sqlite')})
let host
try{
 host=await start()
 const a=await new Guest(host.url,1,'试招一',key).join(),b=await new Guest(host.url,9,'试招二').join()
 for(const u of [a,b])u.send({op:'travel',zone:8})
 await until(()=>a.frame.zone===8&&b.frame.zone===8,'port')
 const gear=action=>a.send({op:'gear',action})
 gear({op:'gather',value:27})
 await until(()=>a.profile.gather===11,'legacy pickup preference')
 assert(!('wisp' in a.frame.me))
 assert(!b.frame.units.find(x=>x.id===a.id).wisp)
 const p=host.world.people.get(a.id),stage=p.scene
 const amount=a.profile.stone
 host.world.distribution.material(stage,{x:p.x,y:p.y},p,'stone',3)
 await until(()=>a.profile.stone===amount+3,'personal pickup')
 assert.equal(b.profile.stone,0)
 gear({op:'loan',ids:['H01Q','H01X','T01','H01R']})
 await until(()=>a.frame.me.loan&&a.frame.me.book[2]==='T01','practice')
 a.send({op:'cast',i:1})
 await until(()=>a.frame.me.status.rewindUntil>a.frame.t,'window')
 await until(()=>a.frame.me.status.rewindUntil-a.frame.t<2.5,'recovery')
 a.send({op:'cast',i:2})
 await until(()=>a.frame.me.cd.T01>a.frame.t&&a.frame.me.cd.H01X<=a.frame.t+.01,'rewound')
 await host.close();host=await start()
 const after=await new Guest(host.url,1,'',key).join()
 assert.equal(after.profile.stone,amount+3);assert.equal(after.profile.gather,11)
 assert(!('wisp' in after.frame.me)&&!after.frame.me.loan)
 assert.deepEqual(after.frame.me.book,ownSkills(1))
 console.log('PASS WebSocket drop, time skill, retired follower, SQLite preferences and no saved practice book')
}finally{await host?.close();rmSync(dir,{recursive:true,force:true})}
