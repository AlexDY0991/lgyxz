/** Offline maintenance only. The deploy script stops the host to flush live characters. */
import {DatabaseSync} from 'node:sqlite'
import {realpathSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {level,required,MAX_LEVEL,touch} from '../../src/loot.js'
import {readProfile} from '../../src/saves.js'

const [file,user,name,target]=process.argv.slice(2)
const lv=Number(target)
if(!file||!user||!name||!Number.isInteger(lv)||lv<1||lv>MAX_LEVEL)throw Error('需要数据库、账号、角色名和目标等级')
process.umask(0o077)
const db=new DatabaseSync(realpathSync(file))
try{
 db.exec('PRAGMA busy_timeout=4000')
 const lookup=db.prepare('SELECT h.owner,h.slot,h.profile FROM hero h JOIN account a ON h.owner=a.owner WHERE a.name=? AND h.name=?')
 const rows=lookup.all(user.normalize('NFKC').trim().toLowerCase(),name)
 if(rows.length!==1)throw Error('账号和角色不匹配，未改动存档。')
 const row=rows[0],raw=JSON.parse(row.profile)
 const p=readProfile(JSON.parse(row.profile))
 if(p.trial||p.name!==name||level(p)>lv)throw Error('角色无效或已高于目标等级。')
 if(level(p)<lv){
  const backup=join(dirname(file),'backups','campaign-'+new Date().toISOString().replaceAll(':','-')+'-level.sqlite')
  db.prepare('VACUUM INTO ?').run(backup)
  console.log('已备份至 '+backup)
  raw.xp=required(lv);raw.curve=2;touch(raw)
  db.exec('BEGIN IMMEDIATE')
  try{
   const result=db.prepare('UPDATE hero SET profile=?,updated=? WHERE owner=? AND slot=? AND name=? AND profile=?')
    .run(JSON.stringify(raw),Date.now(),row.owner,row.slot,name,row.profile)
   if(result.changes!==1)throw Error('存档已变化，取消升级。')
   const check=readProfile(JSON.parse(db.prepare('SELECT profile FROM hero WHERE owner=? AND slot=?').get(row.owner,row.slot).profile))
   if(level(check)!==lv||check.name!==name)throw Error('存档校验失败。')
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 console.log('已核验「'+name+'」等级 '+level(p)+' → '+lv)
}finally{db.close()}
