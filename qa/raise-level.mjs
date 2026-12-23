import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {Records} from '../src/records.js'
import {Accounts} from '../src/accounts.js'
import {createProfile,level,required,pointsLeft,MAX_LEVEL} from '../src/loot.js'

const dir=mkdtempSync(join(tmpdir(),'longge-level-'))
const file=join(dir,'campaign.sqlite'),backups=join(dir,'backups')
const run=(...args)=>spawnSync(process.execPath,['tools/deploy/raise-level.mjs',file,...args],{encoding:'utf8'})
mkdirSync(backups)
try{
 const rec=new Records(file)
 new Accounts(rec.db)
 for(const user of ['甲号','乙号'])rec.db.prepare("INSERT INTO account VALUES(?,?,?,x'',x'',x'',x'',0,0)").run(user,user,user)
 const hero=createProfile(1,false,'骑士')
 hero.xp=required(8);hero.gold=321;hero.pts[0]=2
 rec.create('甲号',1,hero)
 rec.create('甲号',0,createProfile(1,false,'另一个'))
 rec.create('乙号',1,createProfile(1,false,'旁人'))
 const rows=()=>rec.db.prepare('SELECT * FROM hero ORDER BY name').all()
 const others=()=>rows().filter(r=>r.name!=='骑士')
 const before=rows(),untouched=others()
 rec.close()
 for(const args of [['乙号','骑士','20'],['甲号','骑士',String(MAX_LEVEL+1)],['甲号','骑士','5']])assert.notEqual(run(...args).status,0)
 assert.equal(readdirSync(backups).length,0)
 const ok=run('甲号','骑士','20')
 assert.equal(ok.status,0,ok.stderr)
 const again=run('甲号','骑士','20')
 assert.equal(again.status,0,again.stderr)
 const files=readdirSync(backups)
 assert.equal(files.length,1)
 const saved=new Records(join(backups,files[0]))
 assert.deepEqual(saved.db.prepare('SELECT * FROM hero ORDER BY name').all(),before)
 saved.close()
 const after=new Records(file)
 assert.deepEqual(after.db.prepare("SELECT * FROM hero WHERE name!='骑士' ORDER BY name").all(),untouched)
 const p=after.loadHero('甲号',1)
 assert.equal(level(p),20);assert.equal(pointsLeft(p),17)
 const actual=JSON.parse(after.db.prepare("SELECT profile FROM hero WHERE name='骑士'").get().profile)
 assert.deepEqual(actual,{...hero,v:hero.v+1,xp:required(20)})
 after.close()
 console.log('PASS targeted level change, backup, account mismatch, retry and untouched inventory')
}finally{rmSync(dir,{recursive:true,force:true})}
