/** tools/deploy/raise-up.mjs: one character's gear upgrades, nothing else. */
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {Records} from '../src/records.js'
import {Accounts} from '../src/accounts.js'
import {createProfile,aura} from '../src/loot.js'
import {geared} from './runs.mjs'

const dir=mkdtempSync(join(tmpdir(),'longge-up-')),file=join(dir,'campaign.sqlite'),backups=join(dir,'backups')
const run=(...args)=>spawnSync(process.execPath,['tools/deploy/raise-up.mjs',file,...args],{encoding:'utf8'})
mkdirSync(backups)
try{
 const rec=new Records(file);new Accounts(rec.db)
 for(const user of ['甲号','乙号'])rec.db.prepare("INSERT INTO account VALUES(?,?,?,x'',x'',x'',x'',0,0)").run(user,user,user)
 const hero=geared(1,20,2,3);hero.name='骑士';hero.up[2]=12;hero.gold=321
 rec.create('甲号',1,hero);rec.create('甲号',0,createProfile(1,false,'另一个'))
 const others=()=>rec.db.prepare("SELECT * FROM hero WHERE name!='骑士'").all(),before=others()
 for(const args of [['乙号','骑士','10'],['甲号','骑士','16'],['甲号','骑士','0'],['甲号','没有','10']])assert.notEqual(run(...args).status,0)
 assert.equal(readdirSync(backups).length,0)
 for(let i=0;i<2;i++){const r=run('甲号','骑士','10');assert.equal(r.status,0,r.stderr)}
 assert.equal(readdirSync(backups).length,1,'the second run changes nothing')
 const p=rec.loadHero('甲号',1)
 assert.deepEqual(p.up,[10,10,12,10,10,10,10]);assert.equal(aura(p),1);assert.equal(p.gold,321);assert.deepEqual(p.bag,hero.bag)
 assert.deepEqual(others(),before)
 rec.close()
 console.log('PASS targeted upgrades: +10 everywhere, higher pieces kept, backup, retry, others untouched')
}finally{rmSync(dir,{recursive:true,force:true})}
