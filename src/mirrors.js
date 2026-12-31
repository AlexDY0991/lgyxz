/** One frozen combat build per directed friendship. Never load or play the
 * lender's save. A revoked grant cannot be reused after a new share. */
import {randomUUID} from 'node:crypto'
import {active,stats,level} from './loot.js'
import {styleOfSave} from './styles.js'
import {forksAt} from './forks.js'

export class Mirrors{
 constructor(db,accounts){
  this.accounts=accounts
  db.exec(`CREATE TABLE IF NOT EXISTS mirror(
   a TEXT NOT NULL, b TEXT NOT NULL, owner TEXT NOT NULL, slot INTEGER NOT NULL,
   id TEXT UNIQUE NOT NULL, hero INTEGER NOT NULL, lv INTEGER NOT NULL, body TEXT NOT NULL,
   PRIMARY KEY(a,b),
   FOREIGN KEY(a,b) REFERENCES friend(a,b) ON DELETE CASCADE,
   FOREIGN KEY(owner,slot) REFERENCES hero(owner,slot) ON DELETE CASCADE
  ) STRICT`)
  this.put=db.prepare('INSERT OR REPLACE INTO mirror VALUES(?,?,?,?,?,?,?,?)')
  this.drop=db.prepare('DELETE FROM mirror WHERE a=? AND b=?')
  this.info=db.prepare("SELECT id,hero,lv,json_extract(body,'$.style') AS style FROM mirror WHERE a=? AND b=?")
  this.read=db.prepare('SELECT a,hero,lv,body FROM mirror WHERE id=? AND b=?')
 }
 status(a,b){
  return {mirror:this.info.get(b,a),sharing:this.info.get(a,b)?.hero}
 }
 change(m,b,act){
  const a=m.account,p=m.p.data
  if(!a||a===b||!this.accounts.areFriends(a,b))return '只能向已添加的好友开放镜像。'
  if(act==='revoke'){
   this.drop.run(a,b)
   return '已撤销镜像，已开局的挑战可打完。'
  }
  if(act!=='share')return
  if(level(p)<20)return '角色达到 20 级后可开放镜像。'
  // Gear effect keys, derived ranks and talent effects, never item instances.
  const {base,add,skill,sets,pts,...stat}=stats(p)
  this.put.run(a,b,m.owner,m.slot,randomUUID(),p.hero,stat.lv,JSON.stringify({stat,book:active(p),style:styleOfSave(p),fork:forksAt(p,stat.lv)}))
  return '已向这位好友开放当前战斗快照。'
 }
 resolve(b,ids,team){
  if(!b)return null
  const shots=[]
  for(const id of ids){
   const row=this.read.get(id,b)
   if(!row||team.includes(row.a)||!this.accounts.areFriends(row.a,b))return null
   shots.push({hero:row.hero,lv:row.lv,...JSON.parse(row.body)})
  }
  return shots
 }
}
