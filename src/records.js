/** Persistent characters and shared warehouses for the world host.
 * The reusable 192-bit login credential is never written to this database.
 * All affected account updates and victory receipts in a tick commit together.
 */
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {successor} from './core.js'
import {level} from './loot.js'
import {readProfile,readBank} from './saves.js'
/** Stands in for the name of someone who closed their account. */
export const GONE='已注销'
export const digest=key=>createHash('sha256').update('thirteenth-chime:room:v3:'+key).digest('hex')
export class Records{
 constructor(file,now=Date.now){
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true,mode:0o700})
  this.now=now
  this.db=new DatabaseSync(file)
  // With a write-ahead log NORMAL cannot corrupt the file, and a crash of the
  // game loses nothing. FULL made everybody wait for the disk at every pickup.
  this.db.exec(`
  PRAGMA journal_mode=WAL;
  PRAGMA synchronous=NORMAL;
  PRAGMA foreign_keys=ON;
  PRAGMA busy_timeout=4000;
  CREATE TABLE IF NOT EXISTS hero(
    owner TEXT NOT NULL, slot INTEGER NOT NULL, name TEXT NOT NULL, kind INTEGER NOT NULL,
    profile TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(owner,slot)
  ) STRICT;
  CREATE UNIQUE INDEX IF NOT EXISTS hero_name ON hero(name COLLATE NOCASE);
  CREATE TABLE IF NOT EXISTS bank(owner TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS receipt(
    tag TEXT NOT NULL, run TEXT NOT NULL, result TEXT NOT NULL, recorded INTEGER NOT NULL, PRIMARY KEY(tag,run)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS clear(
    run TEXT PRIMARY KEY, dungeon INTEGER NOT NULL, seconds INTEGER NOT NULL, team TEXT NOT NULL, at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS clear_time ON clear(dungeon,seconds);
  `)
  const q=sql=>this.db.prepare(sql)
  this.gift=q('INSERT INTO receipt VALUES(?,?,?,?) ON CONFLICT(tag,run) DO NOTHING')
  this.heroes=q('SELECT slot,name,kind,profile FROM hero WHERE owner = ? ORDER BY slot')
  this.heroAt=q('SELECT profile FROM hero WHERE owner = ? AND slot = ?')
  this.heroNamed=q('SELECT owner FROM hero WHERE name = ? COLLATE NOCASE')
  this.heroByName=q('SELECT profile FROM hero WHERE name = ? COLLATE NOCASE')
  this.heroPut=q('INSERT INTO hero VALUES(?,?,?,?,?,?) ON CONFLICT(owner,slot) DO UPDATE SET profile=excluded.profile, updated=excluded.updated')
  this.heroName=q('UPDATE hero SET name = ?, profile = ?, updated = ? WHERE owner = ? AND slot = ?')
  this.clearNamed=q("SELECT run,team FROM clear WHERE instr(team, ?) > 0")
  this.clearTeam=q('UPDATE clear SET team = ? WHERE run = ?')
  this.heroDrop=q('DELETE FROM hero WHERE owner = ? AND slot = ?')
  this.bankGet=q('SELECT data FROM bank WHERE owner = ?')
  this.clearPut=q('INSERT INTO clear VALUES(?,?,?,?,?) ON CONFLICT(run) DO UPDATE SET team=excluded.team')
  this.clearAll=q('SELECT dungeon,seconds,team,at FROM clear')
  this.everyHero=q('SELECT profile FROM hero')
  this.bankPut=q('INSERT INTO bank VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data, updated=excluded.updated')
 }
 /** The characters of one account (owner = digest of its key). */
 roster(owner){
  return this.heroes.all(owner).map(r=>{
   let lv=1,zone=1
   try{const p=JSON.parse(r.profile);lv=level(p);zone=p.pos?.zone||1}catch{}
   return {slot:r.slot,name:r.name,hero:successor(r.kind),lv,zone}
  })
 }
 nameTaken(name){return !!this.heroNamed.get(name)}
 create(owner,slot,profile){
  try{this.heroPut.run(owner,slot,profile.name,profile.hero,JSON.stringify(profile),this.now());return true}
  catch{return false}
 }
 /** 改名卡: the character, and its old runs on the boards, in one go. */
 rename(owner,slot,was,profile){
  const {name}=profile
  this.db.exec('BEGIN IMMEDIATE')
  try{
   if(this.heroName.run(name,JSON.stringify(profile),this.now(),owner,slot).changes!==1)throw Error('no such character')
   for(const r of this.clearNamed.all(JSON.stringify(was))){
    this.clearTeam.run(JSON.stringify(JSON.parse(r.team).map(m=>m.name===was?{...m,name}:m)),r.run)
   }
   this.db.exec('COMMIT');return true
  }catch{this.db.exec('ROLLBACK');return false}
 }
 loadHero(owner,slot){
  const row=this.heroAt.get(owner,slot)
  return row?readProfile(JSON.parse(row.profile)):null
 }
 loadNamed(name){
  const row=this.heroByName.get(name)
  try{return row?readProfile(JSON.parse(row.profile)):null}catch{return null}
 }
 drop(owner,slot){this.heroDrop.run(owner,slot)}
 /** 注销账号: everything kept about one account, in one go. Runs shared with
  * others stay on the boards without the name; reports made by them stay
  * without the sender, reports about them go. */
 erase(owner,account){
  const {db}=this,run=(sql,...v)=>db.prepare(sql).run(...v)
  // Overwrite what is freed instead of only forgetting where it was.
  db.exec('PRAGMA secure_delete=ON');db.exec('BEGIN IMMEDIATE')
  try{
   for(const {name} of this.heroes.all(owner))for(const r of this.clearNamed.all(JSON.stringify(name))){
    const team=JSON.parse(r.team).map(m=>m.name===name?{...m,name:GONE}:m)
    if(team.every(m=>m.name===GONE))run('DELETE FROM clear WHERE run=?',r.run)
    else this.clearTeam.run(JSON.stringify(team),r.run)
   }
   run('DELETE FROM hero WHERE owner=?',owner);run('DELETE FROM bank WHERE owner=?',owner)
   run('DELETE FROM receipt WHERE tag>=? AND tag<?',owner+'.',owner+'/')
   run('DELETE FROM friend WHERE a=? OR b=?',account,account) // private messages go with it
   run('DELETE FROM presence WHERE name=?',account)
   run('DELETE FROM block WHERE owner=? OR target=?',owner,owner)
   run('DELETE FROM verdict WHERE report IN (SELECT id FROM report WHERE target=?)',owner)
   run('DELETE FROM report WHERE target=?',owner)
   run("UPDATE report SET owner='',name=? WHERE owner=?",GONE,owner)
   run('DELETE FROM penalty WHERE owner=?',owner)
   if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='lot'").get())for(const t of ['lot','due'])run('DELETE FROM '+t+' WHERE owner=?',owner)
   run('DELETE FROM account WHERE owner=?',owner)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}finally{db.exec('PRAGMA secure_delete=OFF')}
 }
 loadBank(owner){
  const row=this.bankGet.get(owner)
  try{return readBank(row?JSON.parse(row.data):null)}catch{return readBank(null)}
 }
 /** also: further rows that must stand or fall with these. */
 commit(list,also){
  if(!list.length&&!also)return true
  const now=this.now()
  this.db.exec('BEGIN IMMEDIATE')
  try{
   for(const {tag,owner,slot,profile,bank,receipts=[]} of list){
    this.heroPut.run(owner,slot,profile.name,profile.hero,JSON.stringify(profile),now)
    if(bank)this.bankPut.run(owner,JSON.stringify(bank),now)
    for(const r of receipts){
     if(this.gift.run(tag,r.run,JSON.stringify(r.result),now).changes!==1){
      this.db.exec('ROLLBACK')
      return false
     }
    }
   }
   also?.()
   this.db.exec('COMMIT')
   return true
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 /** A finished dungeon run for the leaderboard: team is [{name,hero,lv}]. */
 addClear(run,dungeon,seconds,team){this.clearPut.run(run,dungeon,Math.round(seconds),JSON.stringify(team),this.now())}
 clears(){
  const out=[]
  for(const r of this.clearAll.all()){try{out.push({dungeon:r.dungeon,seconds:r.seconds,team:JSON.parse(r.team).map(m=>({...m,hero:successor(m.hero)})),at:r.at})}catch{}}
  return out
 }
 /** Every saved character that reads cleanly (for the leaderboards). */
 allHeroes(){
  const out=[]
  for(const r of this.everyHero.all()){try{const p=readProfile(JSON.parse(r.profile));if(!p.trial)out.push(p)}catch{}}
  return out
 }
 close(){this.db.close()}
}
