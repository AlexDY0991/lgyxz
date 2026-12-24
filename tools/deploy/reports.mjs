/** 查看和处理玩家举报。在服务器上用 longge-reports 运行，游戏不用停。
 *   longge-reports                列出没处理的举报
 *   longge-reports 全部           最近 50 条，包括处理过的
 *   longge-reports 12 禁言 24     禁言 24 小时（不写数字就是永久）
 *   longge-reports 12 封号 7      封号 7 天（不写数字就是永久）
 *   longge-reports 12 改名        把违规角色名换成「旅人1234」
 *   longge-reports 12 忽略        没有问题
 *   longge-reports 12 解除        解除对方的禁言和封号
 * 决定写进数据库，正在运行的游戏几秒内执行（server.mjs review）。 */
import {DatabaseSync} from 'node:sqlite'
import {realpathSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {Wards,ACTS,FOREVER,when} from '../../src/wards.js'

const HOW=`处理办法（把 12 换成举报编号）：
  longge-reports 12 禁言 24     禁言 24 小时
  longge-reports 12 封号 7      封号 7 天
  longge-reports 12 改名        换掉违规的角色名
  longge-reports 12 忽略        没有问题
  longge-reports 12 解除        解除禁言和封号`
const safe=t=>String(t).replace(/[\u0000-\u001f\u007f-\u009f]/g,'')
function show(w,r){
 const n=w.count.get(r.target).n,mute=w.until(r.target,'mute'),ban=w.until(r.target,'ban')
 const lines=['#'+r.id+'  '+when(r.at)+'  '+r.reason+(r.done?'  【已处理：'+r.outcome+'】':''),
  '  被举报：'+safe(r.target_name)+(r.target_account?'（账号 '+safe(r.target_account)+'）':'')+(n>1?'  共被举报 '+n+' 次':''),
  '  举报人：'+safe(r.name)]
 if(r.note)lines.push('  说明：'+safe(r.note))
 for(const s of JSON.parse(r.said))lines.push('  '+when(s.t).split(' ').at(-1)+' ['+s.at+'] '+safe(s.text))
 if(mute)lines.push('  正在禁言：'+(mute>=FOREVER?'永久':'到 '+when(mute)))
 if(ban)lines.push('  正在封号：'+(ban>=FOREVER?'永久':'到 '+when(ban)))
 return lines.join('\n')
}
/** One command; returns what to print. */
export function run(db,args,now=Date.now){
 const w=new Wards(db,now)
 w.count=db.prepare('SELECT count(*) n FROM report WHERE target=?')
 const [id,word,num]=args
 if(!id||id==='全部'||id==='all'){
  const all=!!id,rows=db.prepare('SELECT * FROM report '+(all?'':'WHERE done=0 ')+'ORDER BY id DESC LIMIT 50').all().reverse()
  if(!rows.length)return all?'还没有举报。':'没有待处理的举报。'
  return rows.map(r=>show(w,r)).join('\n\n')+'\n\n'+HOW
 }
 const r=/^\d+$/.test(id)?w.rOne.get(Number(id)):null
 if(!r)return '找不到编号 '+safe(id)+' 的举报。运行 longge-reports 查看编号。'
 if(!word)return show(w,r)+'\n\n'+HOW
 const act=Object.keys(ACTS).find(k=>k===word||ACTS[k]===word)
 if(!act)return '没有「'+safe(word)+'」这种处理办法。\n'+HOW
 const n=num===undefined?0:Number(num)
 if(!Number.isFinite(n)||n<0||num!==undefined&&!n)return '时间要写成数字，例如 24。'
 const timed=act==='mute'||act==='ban',outcome=ACTS[act]+(timed?n?' '+n+(act==='mute'?' 小时':' 天'):'（永久）':'')
 db.exec('BEGIN IMMEDIATE')
 try{
  if(act!=='ignore')db.prepare('INSERT INTO verdict(report,act,hours,at) VALUES(?,?,?,?)').run(r.id,act,timed?n*(act==='ban'?24:1):0,now())
  // One decision answers every open report about the same player.
  if(act==='ignore')w.rClose.run(now(),outcome,r.id)
  else if(act!=='lift')db.prepare('UPDATE report SET done=?,outcome=? WHERE target=? AND done=0').run(now(),outcome,r.target)
  db.prepare('UPDATE report SET outcome=?,done=? WHERE id=?').run(outcome,now(),r.id)
  db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
 return '#'+r.id+'「'+safe(r.target_name)+'」：'+outcome+(act==='ignore'?'。':'。游戏会在几秒内执行。')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
 const [file,...args]=process.argv.slice(2)
 if(!file)throw Error('需要数据库路径')
 process.umask(0o077)
 const db=new DatabaseSync(realpathSync(file))
 try{db.exec('PRAGMA busy_timeout=4000');console.log(run(db,args))}finally{db.close()}
}
