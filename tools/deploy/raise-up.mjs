/** Offline maintenance only. The deploy script stops the host to flush live characters. */
import {DatabaseSync} from 'node:sqlite'
import {realpathSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {MAX_UP,touch} from '../../src/loot.js'
import {readProfile} from '../../src/saves.js'

const [file,user,name,target]=process.argv.slice(2)
const up=Number(target)
if(!file||!user||!name||!Number.isInteger(up)||up<1||up>MAX_UP)throw Error('需要数据库、账号、角色名和 1–'+MAX_UP+' 的强化等级')
process.umask(0o077)
const db=new DatabaseSync(realpathSync(file))
try{
 db.exec('PRAGMA busy_timeout=4000')
 const lookup=db.prepare('SELECT h.owner,h.slot,h.profile FROM hero h JOIN account a ON h.owner=a.owner WHERE a.name=? AND h.name=?')
 const rows=lookup.all(user.normalize('NFKC').trim().toLowerCase(),name)
 if(rows.length!==1)throw Error('账号和角色不匹配，未改动存档。')
 const row=rows[0],raw=JSON.parse(row.profile)
 const p=readProfile(JSON.parse(row.profile))
 if(p.trial||p.name!==name)throw Error('角色无效，未改动存档。')
 const want=p.up.map(n=>Math.max(n,up))
 if(want.some((n,i)=>n>p.up[i])){
  const backup=join(dirname(file),'backups','campaign-'+new Date().toISOString().replaceAll(':','-')+'-up.sqlite')
  db.prepare('VACUUM INTO ?').run(backup)
  console.log('已备份至 '+backup)
  raw.up=want;touch(raw)
  db.exec('BEGIN IMMEDIATE')
  try{
   const result=db.prepare('UPDATE hero SET profile=?,updated=? WHERE owner=? AND slot=? AND name=? AND profile=?')
    .run(JSON.stringify(raw),Date.now(),row.owner,row.slot,name,row.profile)
   if(result.changes!==1)throw Error('存档已变化，取消强化。')
   const check=readProfile(JSON.parse(db.prepare('SELECT profile FROM hero WHERE owner=? AND slot=?').get(row.owner,row.slot).profile))
   if(check.up.join()!==want.join()||check.name!==name)throw Error('存档校验失败。')
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 console.log('已核验「'+name+'」强化 '+p.up.join('/')+' → '+want.join('/'))
 if(!p.equip.every(Boolean))console.log('提醒：还有空的装备位，七个部位都穿上装备后光效才会亮。')
}finally{db.close()}
