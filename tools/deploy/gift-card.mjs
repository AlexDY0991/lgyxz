/** 送月卡，不经过苹果。在服务器上用 longge-card 运行，游戏不用停。
 *   longge-card               列出送出去、还没到期的月卡
 *   longge-card 账号 30       送 30 天；已经送过的，在原来的日子上加
 *   longge-card 账号 收回     收回送的月卡，玩家自己买的不受影响
 *   longge-card 所有人 30     给每一个账号都送
 * 正在玩的人一分钟内生效（server.mjs）。 */
import {DatabaseSync} from 'node:sqlite'
import {realpathSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {Cards} from '../../src/cards.js'

const HOW=`用法：
  longge-card               看送出去的月卡
  longge-card 账号 30       送 30 天
  longge-card 账号 收回     收回送的月卡
  longge-card 所有人 30     给每一个账号都送`
const day=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})
/** One command; returns what to print. */
export function run(db,args,now=Date.now){
 const cards=new Cards(db,{now}),[who,what]=args
 if(!who){
  const rows=db.prepare("SELECT a.display,c.until FROM card c JOIN account a ON a.owner=c.owner WHERE c.env='Gift' AND c.until>? ORDER BY c.until").all(now())
  return rows.length?rows.map(r=>r.display+'  到 '+day(r.until)).join('\n'):'还没有送出去的月卡。\n'+HOW
 }
 const days=Number(what),back=what==='收回'
 if(!back&&!(Number.isInteger(days)&&days>=1&&days<=3660))return HOW
 const name=who.normalize('NFKC').trim().toLowerCase(),all=who==='所有人'
 const rows=all?db.prepare('SELECT owner,display FROM account').all():db.prepare('SELECT owner,display FROM account WHERE name=?').all(name)
 if(!rows.length)return all?'还没有账号。':'没有找到账号「'+who+'」。要写登录用的账号，不是角色名。'
 if(all&&back)return HOW
 let last=0
 db.exec('BEGIN IMMEDIATE')
 try{for(const r of rows)last=cards.gift(r.owner,back?0:days);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 if(all)return '已给 '+rows.length+' 个账号各送 '+days+' 天月卡。'
 return back?'已收回送给「'+rows[0].display+'」的月卡。':'已送给「'+rows[0].display+'」，到 '+day(last)+'。'
}
if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
 const [file,...args]=process.argv.slice(2)
 const db=new DatabaseSync(realpathSync(file));db.exec('PRAGMA busy_timeout=4000')
 try{console.log(run(db,args))}finally{db.close()}
}
