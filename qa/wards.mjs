/** Words that may not be said, blocking, reports with their decisions, and
 * closing an account, over the real world protocol. */
import {strict as assert} from 'node:assert'
import {DatabaseSync} from 'node:sqlite'
import {tmpdir} from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {startHost} from '../server.mjs'
import {Words} from '../src/words.js'
import {GONE,digest} from '../src/records.js'
import {run} from '../tools/deploy/reports.mjs'
import {Guest,until} from './rooms.mjs'

// --- The words ---------------------------------------------------------
const w=new Words(),kept=t=>assert.equal(w.mask(t),t,t),masked=(t,to)=>assert.equal(w.mask(t),to,t)
masked('你个傻逼','你个**');masked('傻 逼','***');masked('傻*逼啊','***啊');masked('幹你媽','***')
masked('ｓｂ','**');masked('你是sb吗','你是**吗');masked('F.U.C.K you','******* you');masked('f*ck','****');masked('motherfucking hell','************* hell')
// The words are inside ordinary ones too.
for(const t of ['港口交易在哪','这是个大麻烦','体操你先做','今日你妈妈来了吗','男性交友','水乳交融','做爱心早餐','打了几把','抢了几把武器','我操作一下','乌龟头盔','DNA片段','傻baby',
 'usb 线','5B 区','class assassin','Scunthorpe','grape juice','heroine','Niger','shabby','poorness','rapping','spice','badminton'])kept(t)
// Nothing the game itself says is on the list.
const said=[]
for(const f of ['src/design.json','public/news.json','src/npcs.js','src/quests.js','src/annals.js','src/journey.js','src/world.js','src/moments.js'].filter(f=>fs.existsSync(f)))
 said.push(...fs.readFileSync(f,'utf8').match(/[^'"`<>\n]*\p{Script=Han}[^'"`<>\n]*/gu)||[])
assert.ok(said.length>500);for(const t of said)kept(t)
for(const n of ['傻1逼','f_u_c_k','官方客服','管理員','GM01','系统',GONE])assert.ok(w.name(n),n)
for(const n of ['龙哥','小卓','远山','badminton','运营之神'])assert.equal(w.name(n),'',n)
w.more('# 注释\n大笨蛋~大笨蛋糕\nfoo*');masked('你这大笨蛋','你这***');kept('大笨蛋糕');masked('food','****');w.more('');kept('你这大笨蛋')
{const t=performance.now();w.mask('a'.repeat(200));w.mask('fu'.repeat(100));w.mask('做爱'.repeat(100));assert.ok(performance.now()-t<80,'slow filter')}

// --- On the server -----------------------------------------------------
const tmp=fs.mkdtempSync(path.join(tmpdir(),'longge-wards-')),file=path.join(tmp,'c.sqlite')
fs.writeFileSync(path.join(tmp,'words.txt'),'自家黑话\n')
const start=()=>startHost({port:0,file,host:'127.0.0.1',reviewMs:120})
let host=await start()
const post=async body=>(await fetch(host.url+'/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json()
const register=(name,key)=>post({op:'register',name,pass:'secret1',key})
const wait=(g,fn,label)=>until(()=>g.got.some(fn),label,4000)
const last=(g,type)=>g.got.filter(m=>m.type===type).at(-1)
const social=(g,re)=>wait(g,m=>m.type==='social'&&re.test(m.text),String(re))
const quietly=async(g,fn,label)=>{await new Promise(r=>setTimeout(r,260));assert.ok(!g.got.some(fn),label)}
const cli=(...args)=>{const db=new DatabaseSync(file);try{db.exec('PRAGMA busy_timeout=4000');return run(db,args)}finally{db.close()}}
const read=(sql,...v)=>{const db=new DatabaseSync(file);try{return db.prepare(sql).all(...v)}finally{db.close()}}
// The server takes one line every .6 s from each player.
const spoke=new Map(),talk=async(g,m)=>{await new Promise(r=>setTimeout(r,Math.max(0,(spoke.get(g.key)||0)+640-Date.now())));spoke.set(g.key,Date.now());g.send(m)}
const enter=async(hero,name,account)=>{const g=new Guest(host.url,hero,name);assert.ok((await register(account,g.key)).ok);await g.join();assert.equal(g.error,null);return g}
try{
 // Names: account, new character, rename.
 const bad=new Guest(host.url)
 assert.match((await register('官方客服',bad.key)).error,/官方人员/);assert.match((await register('shit_king',bad.key)).error,/不合适/)
 const rude=new Guest(host.url,1,'大傻逼');await rude.join();assert.match(rude.error,/不合适/)
 rude.lobby=null;rude.send({op:'create',hero:1,name:'自家黑话'});await until(()=>rude.lobby,'operator words');assert.match(rude.lobby,/不合适/);rude.ws.close()

 const a=await enter(1,'阿青','青号'),b=await enter(2,'老鬼','鬼号'),c=await enter(4,'路过','路号')
 // Said in public and in private, the words arrive starred.
 await talk(b,{op:'chat',text:'你个傻 逼 快来'})
 await wait(a,m=>m.type==='chat'&&m.id===b.id&&m.text==='你个*** 快来','masked chat');assert.equal(last(b,'chat').text,'你个*** 快来')
 a.send({op:'friendAdd',name:'鬼号'});await wait(b,m=>m.type==='friendRequest','request');b.send({op:'friendAccept',name:'青号'})
 await until(()=>last(a,'friends')?.friends.length===1,'friends')
 b.send({op:'whisper',name:'青号',text:'fuck off'})
 await wait(a,m=>m.type==='whisper'&&m.text==='**** off','masked whisper')

 // A report carries what the reporter could read: world, own party, own thread.
 b.send({op:'party',act:'invite',id:c.id});await until(()=>c.frame.invites?.length,'invited');c.party('accept',{party:c.frame.invites[0].party})
 await until(()=>b.frame.party&&b.frame.party.id===c.frame.party?.id,'party')
 await talk(b,{op:'chat',text:'只给队伍的话',channel:'party'});await wait(c,m=>m.type==='chat'&&m.party,'party line')
 for(const why of [9,-1,'length',null])a.send({op:'report',id:b.id,why});await until(()=>a.got.filter(m=>m.type==='social'&&/选择举报原因/.test(m.text)).length===4,'reasons only')
 a.send({op:'report',id:b.id,why:0,note:'一直骂人\u202e'});await social(a,/举报已提交/)
 a.send({op:'report',id:b.id,why:0});await social(a,/已经收到/)
 a.send({op:'report',id:a.id,why:0});await social(a,/找不到这位玩家/)
 let row=read('SELECT * FROM report')
 assert.equal(row.length,1);row=row[0];assert.equal(row.note,'一直骂人');assert.equal(row.target_account,'鬼号')
 assert.deepEqual(JSON.parse(row.said).map(s=>s.at+s.text),['世界你个傻 逼 快来','私信**** off'],'evidence is as typed, without the party line')

 // Blocking ends the friendship and silences one side only.
 const chats=()=>a.got.filter(m=>m.type==='chat'&&m.id===b.id).length,had=chats()
 a.send({op:'block',id:b.id});await social(a,/已屏蔽「老鬼」/)
 await wait(a,m=>m.type==='blocked'&&m.id===b.id,'client told');await until(()=>last(a,'friends').blocked.length===1&&!last(a,'friends').friends.length&&!last(b,'friends').friends.length,'unfriended')
 assert.equal(last(a,'friends').blocked[0].name,'老鬼');assert.equal(last(b,'friends').blocked.length,0)
 await talk(b,{op:'chat',text:'还听得见吗'});await wait(c,m=>m.type==='chat'&&m.text==='还听得见吗','others hear');await quietly(a,m=>m.type==='chat'&&m.text==='还听得见吗','blocked chat')
 assert.equal(chats(),had)
 await talk(a,{op:'chat',text:'大家好'});await wait(b,m=>m.type==='chat'&&m.text==='大家好','the other way still open')
 b.send({op:'friendAdd',name:'青号'});await social(b,/暂不接受好友申请/)
 a.send({op:'friendAdd',id:b.id});await social(a,/请先解除屏蔽/)
 const noted=(g,re)=>until(()=>g.mail.some(m=>re.test(m.text||'')),String(re),4000)
 b.send({op:'party',act:'invite',id:a.id});await noted(b,/暂不接受邀请/)
 a.send({op:'party',act:'apply',id:b.id});await noted(a,/你已屏蔽这位玩家/)
 b.mail=[];b.send({op:'trade',act:'ask',id:a.id});await noted(b,/暂不接受邀请/)
 b.mail=[];b.send({op:'duel',act:'ask',kind:'arena',id:a.id});await noted(b,/暂不接受邀请/)
 assert.ok(!a.frame.invites?.length&&!a.frame.asks?.length&&!a.frame.duelAsks?.length)
 a.send({op:'card',id:b.id});await until(()=>last(a,'card')?.blocked===true,'card knows')

 // It lasts through a restart; the chat of that day stays out of the log.
 const keys=[a,b,c].map(g=>g.key)
 for(const g of [a,b,c])g.cut();await host.close();host=await start()
 const again=async(i,hero,name)=>{const g=new Guest(host.url,hero,name,keys[i]);await g.join();return g}
 const B=await again(1,2,'老鬼');await talk(B,{op:'chat',text:'今天也在'});await wait(B,m=>m.type==='chat'&&m.text==='今天也在','said')
 const A=await again(0,1,'阿青'),C=await again(2,4,'路过')
 assert.ok(!last(A,'chatlog').list.some(m=>m.id===B.id)&&last(C,'chatlog').list.some(m=>m.id===B.id),'log filtered')
 A.send({op:'unblock',row:last(A,'friends').blocked[0].id});await social(A,/已解除屏蔽/)
 await talk(B,{op:'chat',text:'又见面了'});await wait(A,m=>m.type==='chat'&&m.text==='又见面了','heard again')
 // Blocked from the card and lifted from the card; report and block in one go.
 C.send({op:'report',id:B.id,why:4,block:true});await social(C,/举报已提交，已屏蔽「老鬼」/);await until(()=>last(C,'friends').blocked.length===1,'blocked by report')
 C.send({op:'unblock',id:B.id});await until(()=>last(C,'friends').blocked.length===0&&last(C,'card')?.blocked===false,'lifted from the card')
 // Somebody who said it and left can still be reported.
 const d=await enter(7,'一阵风','风号');await talk(d,{op:'chat',text:'操你妈，走了'});await wait(A,m=>m.id===d.id&&m.type==='chat'&&m.text==='***,走了','gone soon')
 const gone=d.id;d.send({op:'leave'});await until(()=>d.ws.readyState>1,'left')
 A.send({op:'report',id:gone,why:0,block:true});await until(()=>A.got.filter(m=>m.type==='social'&&/举报已提交.*已屏蔽「一阵风」/.test(m.text)).length===1,'late report')

 // --- Decisions ---------------------------------------------------------
 const text=cli();assert.match(text,/#1 .*辱骂骚扰/);assert.match(text,/被举报：老鬼（账号 鬼号）  共被举报 2 次/);assert.match(text,/\[世界\] 你个傻 逼 快来/);assert.match(text,/longge-reports 12 禁言 24/)
 assert.match(cli('99','禁言'),/找不到编号/);assert.match(cli('1','胡说'),/没有「胡说」/);assert.match(cli('1','禁言','abc'),/写成数字/)
 assert.match(cli('1','禁言','24'),/禁言 24 小时/)
 await wait(B,m=>m.type==='chat'&&m.sys&&/被禁言，.*解除/.test(m.text),'muted');await social(A,/已核实处理/)
 await talk(B,{op:'chat',text:'说不出口'});await quietly(C,m=>m.text==='说不出口','muted chat')
 assert.equal(read('SELECT count(*) n FROM report WHERE done=0')[0].n,1,'one decision answers both reports about the same player')
 cli('1','解除');await social(B,/禁言已解除/);await talk(B,{op:'chat',text:'回来了'});await wait(C,m=>m.type==='chat'&&m.text==='回来了','unmuted')
 cli('2','改名');await social(B,/已改为「旅人\d{4}」/)
 const now=last(B,'social').text.match(/旅人\d{4}/)[0]
 await until(()=>B.profile?.name===now,'new name in hand');assert.ok(!C.got.some(m=>/「老鬼」改名/.test(m.text||'')),'not announced')
 // The one who left: out of the game for a week, then renamed while away.
 assert.match(cli('3','封号','7'),/封号 7 天/)
 await until(()=>!read('SELECT * FROM verdict').length,'carried out')
 await d.connect();assert.match(d.error,/违反社区守则已停用，.*恢复/)
 cli('3','改名');await until(()=>read('SELECT name FROM hero WHERE owner=?',digest(d.key))[0].name.startsWith('旅人'),'renamed while away')
 cli('3','解除');await until(()=>!read('SELECT * FROM penalty').length,'lifted');await d.join();assert.equal(d.error,null)
 cli('3','封号');await until(()=>/已停用。/.test(d.error||''),'thrown out at once')
 assert.match(cli(),/没有待处理/);assert.match(cli('全部'),/已处理：封号（永久）/);assert.match(cli('1','忽略'),/忽略/)

 // --- 注销账号 -------------------------------------------------------------
 A.send({op:'friendAdd',name:'路号'});await wait(C,m=>m.type==='friendRequest','ask');C.send({op:'friendAccept',name:'青号'});await until(()=>last(C,'friends').friends.length===1,'friends again')
 A.send({op:'whisper',name:'路号',text:'后会有期'});await wait(C,m=>m.type==='whisper','goodbye')
 B.send({op:'report',id:A.id,why:1});await social(B,/举报已提交/)
 {const db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=4000')
  const put=db.prepare('INSERT INTO clear VALUES(?,?,?,?,1)'),man=n=>({name:n,hero:1,lv:9})
  put.run('solo',0,300,JSON.stringify([man('阿青')]));put.run('pair',1,400,JSON.stringify([man('阿青'),man('路过')]));put.run('other',0,500,JSON.stringify([man('路过')]))
  db.close()}
 const owner=digest(keys[0]),mine=()=>['SELECT 1 FROM hero WHERE owner=?','SELECT 1 FROM bank WHERE owner=?','SELECT 1 FROM account WHERE owner=?','SELECT 1 FROM block WHERE owner=?','SELECT 1 FROM report WHERE target=?','SELECT 1 FROM report WHERE owner=?']
  .reduce((n,sql)=>n+read(sql,owner).length,0)
 assert.ok(mine()>=5)
 assert.match((await post({op:'close',name:'青号',pass:'wrong-one'})).error,/密码不正确/);assert.ok(mine()>=5&&A.frame)
 const lobby=await new Guest(host.url,1,'',keys[0]).connect();assert.match(lobby.error||'',/已经在游戏中/)
 const codes=()=>read("SELECT code FROM player_number WHERE name='青号'")
 assert.equal(codes().length,1)
 assert.ok((await post({op:'close',name:'青号',pass:'secret1'})).ok)
 assert.equal(codes().length,0)
 await until(()=>/已注销/.test(A.error||''),'shown out')
 assert.equal(mine(),0);assert.equal(read("SELECT 1 FROM friend WHERE a='青号' OR b='青号'").length,0);assert.equal(read('SELECT 1 FROM whisper').length,0);assert.equal(read("SELECT 1 FROM presence WHERE name='青号'").length,0)
 assert.equal(read("SELECT 1 FROM report WHERE owner='' AND name=?",GONE).length,2,'reports stay without their sender')
 assert.deepEqual(read('SELECT run,team FROM clear ORDER BY run').map(r=>r.run+JSON.parse(r.team).map(m=>m.name)),['other路过','pair'+GONE+',路过'])
 await until(()=>last(C,'friends').friends.length===0,'gone from the friends list')
 assert.match((await post({op:'login',name:'青号',pass:'secret1'})).error,/不正确/)
 // The name is free, the old key opens nothing, everybody else is untouched.
 const next=new Guest(host.url,1,'阿青');assert.ok((await register('青号',next.key)).ok);await next.connect()
 assert.deepEqual(next.roster.list,[])
 // Check the new save before entering the live world, where XP can already change.
 next.roster=null;next.send({op:'create',hero:next.hero,name:next.name})
 await until(()=>next.roster||next.lobby,'reused name');assert.equal(next.lobby,null)
 const fresh=read('SELECT profile FROM hero WHERE owner=? AND name=?',digest(next.key),next.name)
 assert.equal(fresh.length,1);assert.equal(JSON.parse(fresh[0].profile).xp,0)
 await next.play(next.roster.list[0].slot);assert.equal(next.error,null);assert.equal(next.profile.name,next.name)
 const old=await new Guest(host.url,1,'',keys[0]).connect();assert.equal(old.roster.list.length,0)
 assert.ok(C.frame&&!C.error&&read("SELECT 1 FROM hero WHERE name='路过'").length===1)
 console.log('Wards: words, names, blocking, reports, decisions and closing an account PASS')
}finally{await host.close().catch(()=>{});fs.rmSync(tmp,{recursive:true,force:true})}
