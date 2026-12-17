/** Persistent authoritative profiles for a private room host.
 * The reusable 192-bit login credential is never written to this database.
 * All affected account updates and victory receipts in a tick commit together.
 */
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomInt} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {createProfile,gearAction} from './loot.js'
import {readProfile} from './saves.js'
const digits='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const generateRoom=()=>Array.from({length:6},()=>digits[randomInt(digits.length)]).join('')
export const digest=key=>createHash('sha256').update('thirteenth-chime:room:v3:'+key).digest('hex')
export const userId=(key,trial)=>digest(key)+(trial?'.T':'.A')
export class Records{
 constructor(file,now=Date.now){
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true,mode:0o700})
  this.now=now
  this.db=new DatabaseSync(file)
  this.db.exec(`
  PRAGMA journal_mode=WAL;
  PRAGMA foreign_keys=ON;
  PRAGMA synchronous=FULL;
  PRAGMA busy_timeout=4000;
  CREATE TABLE IF NOT EXISTS player(
    tag TEXT PRIMARY KEY, profile TEXT NOT NULL, updated INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS victory(
    tag TEXT NOT NULL, run TEXT NOT NULL, result TEXT NOT NULL, recorded INTEGER NOT NULL,
    PRIMARY KEY(tag,run),
    FOREIGN KEY(tag) REFERENCES player(tag)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS party(
    code TEXT PRIMARY KEY, trial INTEGER NOT NULL, last_active INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS by_time ON party(last_active);
  `)
  const q=sql=>this.db.prepare(sql)
  this.read=q('SELECT profile,updated FROM player WHERE tag = ?')
  this.findParty=q('SELECT * FROM party WHERE code = ?')
  this.newParty=q('INSERT INTO party VALUES(?,?,?)')
  this.dropOld=q('DELETE FROM party WHERE last_active < ?')
  this.updateParty=q('UPDATE party SET last_active = ? WHERE code = ?')
  this.write=q('INSERT INTO player VALUES(?,?,?) ON CONFLICT(tag) DO UPDATE SET profile=excluded.profile, updated=excluded.updated')
  this.gift=q('INSERT INTO victory VALUES(?,?,?,?) ON CONFLICT(tag,run) DO NOTHING')
  this.prune()
 }
 prune(){this.dropOld.run(this.now()-48*3600000)}
 make(trial){
  let code
  do{code=generateRoom()}while(this.findParty.get(code))
  this.newParty.run(code,Number(trial),this.now())
  return code
 }
 exists(key){return !!(this.read.get(userId(key,false))||this.read.get(userId(key,true)))}
 load(tag,hero,trial){
  const row=this.read.get(tag)
  if(!row)return createProfile(hero,trial)
  const p=readProfile(JSON.parse(row.profile))
  if(p.trial!==trial)throw Error('Invalid mode')
  if(hero!==p.hero)gearAction(p,{op:'hero',i:hero})
  return p
 }
 commit(list){
  if(!list.length)return true
  const now=this.now()
  this.db.exec('BEGIN IMMEDIATE')
  try{
   for(const {tag,profile,receipts=[]} of list){
    this.write.run(tag,JSON.stringify(profile),now)
    for(const r of receipts){
     if(this.gift.run(tag,r.run,JSON.stringify(r.result),now).changes!==1){
      this.db.exec('ROLLBACK')
      return false
     }
    }
   }
   this.db.exec('COMMIT')
   return true
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 close(){this.db.close()}
}
