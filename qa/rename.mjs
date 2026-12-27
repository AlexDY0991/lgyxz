/** 改名卡: 1000 gold at the port, a free and legal name, and the new name
 * everywhere the old one was: register, boards, friends, chat and restarts. */
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {Guest,until} from './rooms.mjs'
import {startHost} from '../server.mjs'
import {createSecret} from '../src/saves.js'
import {createProfile,cap,gearAction,RENAME_GOLD} from '../src/loot.js'
import {Records,digest} from '../src/records.js'
import {Game} from '../src/game.js'

const hero=(kind,name,gold)=>{const p=createProfile(kind,false,name);p.xp=cap;p.gold=gold;return p}
{// The rules, without a server.
 const p=hero(1,'旧名',2500)
 for(const name of ['x','太长太长太长太长太长','有 空格','<b>',undefined,'旧名']){gearAction(p,{op:'rename',name});assert.equal(p.name,'旧名')}
 assert.equal(p.gold,2500);assert.match(gearAction(p,{op:'rename',name:' 新名 '}),/新名/);assert.deepEqual([p.name,p.gold],['新名',2500-RENAME_GOLD])
 p.gold=RENAME_GOLD-1;assert.match(gearAction(p,{op:'rename',name:'再改'}),/1000 金/);assert.equal(p.name,'新名')
 assert.match(gearAction(createProfile(1,true),{op:'rename',name:'试玩'}),/试玩/)
 // Alone: only at the port, and not a name another of your characters has.
 const w=new Game(),q=w.join(hero(4,'独行',5000)),ask=name=>w.send(q,{op:'gear',action:{op:'rename',name}})
 w.names={taken:n=>n==='同住'};ask('新家');assert.equal(q.data.name,'独行')
 w.send(q,{op:'travel',zone:8});for(let i=0;i<60;i++)w.tick()
 assert.equal(q.scene.z.id,8);ask('同住');assert.equal(q.data.name,'独行');ask('新家');assert.deepEqual([q.data.name,q.alias,q.data.gold],['新家','新家',4000])
 // A register that refuses costs nothing.
 w.names.change=()=>false;ask('没成');assert.deepEqual([q.data.name,q.data.gold],['新家',4000])
}
const dir=fs.mkdtempSync(path.join(tmpdir(),'longge-rename-')),file=path.join(dir,'play.sqlite')
let host
try{
 const [a,b]=[createSecret(),createSecret()]
 {const db=new Records(file)
  // Start with the road discovered. A slow trip to port must not add a
  // first-visit reward to the exact balance checked here and after restart.
  const owner=hero(1,'老名字',1500)
  owner.seen.push('site:post')
  db.create(digest(a),0,owner);db.create(digest(b),0,hero(4,'邻居',500))
  db.addClear('run1',0,400,[{name:'老名字',hero:1,lv:20},{name:'老名字二',hero:4,lv:20}]);db.close()}
 host=await startHost({port:0,host:'127.0.0.1',file})
 const p=await new Guest(host.url,1,'',a).join(),q=await new Guest(host.url,4,'',b).join()
 for(const g of [p,q]){g.send({op:'travel',zone:8});await until(()=>g.frame.zone===8,'port')}
 const ask=(g,name)=>g.send({op:'gear',action:{op:'rename',name}})
 ask(q,'穷人');await until(()=>q.noted(/需要 1000 金/),'poor')
 ask(p,'邻居');await until(()=>p.noted(/已经被使用/),'taken')
 assert.equal(p.profile.name,'老名字')
 ask(p,'新名字');await until(()=>p.profile?.name==='新名字','renamed')
 assert.equal(p.profile.gold,500)
 await until(()=>q.got.some(m=>JSON.stringify(m).includes('「老名字」改名为「新名字」')),'announced')
 q.send({op:'ranks'});await until(()=>q.got.some(m=>m.type==='ranks'),'ranks')
 const boards=JSON.stringify(q.got.findLast(m=>m.type==='ranks'));assert(boards.includes('新名字')&&!boards.includes('"老名字"')&&boards.includes('老名字二'))
 // The old name is free again; the new one is not.
 const c=await new Guest(host.url,3,'新名字').connect();c.send({op:'create',hero:3,name:'新名字'});await until(()=>c.lobby,'refused');assert.match(c.lobby,/已经被使用/)
 c.roster=null;c.send({op:'create',hero:3,name:'老名字'});await until(()=>c.roster,'old name free')
 await host.close();host=await startHost({port:0,host:'127.0.0.1',file})
 const back=await new Guest(host.url,1,'',a).connect();assert.equal(back.roster.list[0].name,'新名字')
 await back.play(0);assert.deepEqual([back.profile.name,back.profile.gold],['新名字',500]);back.cut()
 console.log('PASS rename card: price, rules, port only, free names, boards, announcement and restart')
}finally{await host?.close();fs.rmSync(dir,{recursive:true,force:true})}
process.exit()
