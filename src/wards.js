/** Who does not want to hear from whom, what was reported, and what the people
 * who run the game decided about it. Everyone is named by `owner`, the digest
 * their characters are kept under; it never leaves the server.
 *
 * Decisions are made outside the running game (tools/deploy/reports.mjs) and
 * wait in `verdict`; the host carries them out a few seconds later. */
export const REASONS=['辱骂骚扰','色情低俗','广告诈骗','作弊外挂','名字不当','其他']
const DAY=86400000
export const KEEP=90*DAY,BLOCKS=200
export const FOREVER=8.64e15
/** The two kinds of penalty and the name each goes by. */
export const ACTS={mute:'禁言',ban:'封号',rename:'改名',ignore:'忽略',lift:'解除'}

export class Wards{
 constructor(db,now=Date.now){
  db.exec(`CREATE TABLE IF NOT EXISTS block(
   id INTEGER PRIMARY KEY, owner TEXT NOT NULL, target TEXT NOT NULL, slot INTEGER NOT NULL,
   name TEXT NOT NULL, since INTEGER NOT NULL, UNIQUE(owner,target)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS block_target ON block(target);
  CREATE TABLE IF NOT EXISTS report(
   id INTEGER PRIMARY KEY, at INTEGER NOT NULL, owner TEXT NOT NULL, name TEXT NOT NULL,
   target TEXT NOT NULL, slot INTEGER NOT NULL, target_name TEXT NOT NULL, target_account TEXT NOT NULL,
   reason TEXT NOT NULL, note TEXT NOT NULL, said TEXT NOT NULL,
   done INTEGER NOT NULL DEFAULT 0, outcome TEXT NOT NULL DEFAULT ''
  ) STRICT;
  CREATE INDEX IF NOT EXISTS report_open ON report(done,id);
  CREATE INDEX IF NOT EXISTS report_target ON report(target);
  CREATE TABLE IF NOT EXISTS penalty(
   owner TEXT NOT NULL, kind TEXT NOT NULL, until INTEGER NOT NULL, PRIMARY KEY(owner,kind)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS verdict(
   id INTEGER PRIMARY KEY, report INTEGER NOT NULL, act TEXT NOT NULL, hours REAL NOT NULL, at INTEGER NOT NULL
  ) STRICT;`)
  const q=sql=>db.prepare(sql)
  this.now=now
  this.bAdd=q('INSERT INTO block(owner,target,slot,name,since) VALUES(?,?,?,?,?) ON CONFLICT(owner,target) DO NOTHING')
  this.bDrop=q('DELETE FROM block WHERE owner=? AND id=?')
  this.bLift=q('DELETE FROM block WHERE owner=? AND target=?')
  this.bOne=q('SELECT 1 FROM block WHERE owner=? AND target=?')
  this.bCount=q('SELECT count(*) n FROM block WHERE owner=?')
  this.bTargets=q('SELECT target FROM block WHERE owner=?')
  // The name of today, should they have bought a new one.
  this.bList=q(`SELECT b.id,coalesce(h.name,b.name) name,h.kind FROM block b
   LEFT JOIN hero h ON h.owner=b.target AND h.slot=b.slot WHERE b.owner=? ORDER BY b.id DESC`)
  this.rAdd=q('INSERT INTO report(at,owner,name,target,slot,target_name,target_account,reason,note,said) VALUES(?,?,?,?,?,?,?,?,?,?)')
  this.rOne=q('SELECT * FROM report WHERE id=?')
  this.rLast=q('SELECT max(at) t FROM report WHERE owner=? AND target=?')
  this.rClose=q('UPDATE report SET done=?,outcome=? WHERE id=? AND done=0')
  this.rClear=q('DELETE FROM report WHERE done>0 AND done<?')
  this.rOpen=q('SELECT count(*) n FROM report WHERE done=0')
  this.pPut=q('INSERT INTO penalty VALUES(?,?,?) ON CONFLICT(owner,kind) DO UPDATE SET until=excluded.until')
  this.pGet=q('SELECT until FROM penalty WHERE owner=? AND kind=?')
  this.pDrop=q('DELETE FROM penalty WHERE owner=?')
  this.vNext=q('SELECT * FROM verdict ORDER BY id LIMIT 1')
  this.vDrop=q('DELETE FROM verdict WHERE id=?')
 }
 blocks(owner){return new Set(this.bTargets.all(owner).map(r=>r.target))}
 blockList(owner){return this.bList.all(owner)}
 hasBlocked(owner,target){return !!this.bOne.get(owner,target)}
 /** False when the list is full. */
 block(owner,target,slot,name){
  if(this.bCount.get(owner).n>=BLOCKS&&!this.hasBlocked(owner,target))return false
  this.bAdd.run(owner,target,slot,name,this.now());return true
 }
 /** When this owner may speak or sign in again, or 0. */
 until(owner,kind){const t=this.pGet.get(owner,kind)?.until||0;return t>this.now()?t:0}
 /** False when the same report was made within the hour. */
 report(r){
  const now=this.now()
  if(now-(this.rLast.get(r.owner,r.target).t||0)<3600000)return false
  this.rAdd.run(now,r.owner,r.name,r.target,r.slot,r.targetName,r.targetAccount,r.reason,r.note,JSON.stringify(r.said))
  return true
 }
 /** Forget reports settled long ago (the privacy page promises it). */
 tidy(){this.rClear.run(this.now()-KEEP)}
}
/** "12 月 24 日 20:30" in the players' clock (UTC+8). */
export const when=t=>{
 if(t>=FOREVER)return '永久'
 const d=new Date(t+8*3600000),two=n=>String(n).padStart(2,'0')
 return (d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日 '+two(d.getUTCHours())+':'+two(d.getUTCMinutes())
}
