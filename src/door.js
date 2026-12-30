import {Vault,readProfile,createSecret,secretRE,defaults,nameRE,cleanHeroName,MAX_HEROES} from './saves.js'
import {level,createProfile} from './loot.js'
import {heroes} from './core.js'
import {zones} from './world.js'
import {Bells} from './sound.js'
import {english} from './tongue.js'
import {fetchNews,quiet,today} from './ui/news.js'

const $=id=>document.getElementById(id)
const pick=s=>{const a=s.split(' ');return a[Math.random()*a.length|0]}
const wordName=()=>english()
 ?pick('Ash Elm Sky Fog Dew Oak Ivy Fen Sun Wyn Rue Bay')+pick('wren vale bell fern reed lark moth tide wood mere fall gale')
 :pick('听 归 长 晚 青 南 星 云 孤 夜 小 阿')+pick('风 舟 灯 雪 川 笛 桥 桐 渡 岚 禾 砚')+pick('客 生 行 歌 来 远 声 眠')
const isoDate=()=>new Date().toISOString().slice(0,10)
function download(obj,file){
 const link=document.createElement('a')
 const target=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))
 link.href=target;link.download=file;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(target),5000)
}
export async function copy(v){
 try{await navigator.clipboard.writeText(v);return true}catch{return false}
}
export class Door {
 constructor(){
  this.vault=new Vault()
  this.settings=this.vault.settings;this.bells=new Bells()
  this.modal=false;this.online=false;this.latency=0;this.playTime=0
  this.local=location.protocol==='file:'||!!globalThis.LONGGE_OFFLINE
  // Served by a room host: everything goes through a registered account.
  this.net=!this.local&&!globalThis.CATALOG_PREVIEW
  this.who=this.vault.get('account')
 }
 cue(id){this.bells.cue(id)}
 sound(){this.setting('sound',!this.settings.sound)}
 setting(id,value){
  if(id==='control')this.release()
  if(id==='sound'){
   this.bells.enable(value)
   if(value&&this.bells.active)this.cue('shine')
   value=this.bells.active
  }
  this.settings[id]=value
  if(id==='quality')this.resize()
  if(id==='zoom'&&this.engine)this.engine.targetWidth=value
  this.vault.settingsChanged()
 }
 defaults(){
  Object.assign(this.settings,defaults());this.setting('sound',this.settings.sound);this.resize()
  if(this.engine)this.engine.targetWidth=this.settings.zoom
 }
 async fullscreen(){
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
  }catch{this.ui.notice('浏览器未允许全屏，可使用系统全屏快捷键')}
 }
 dialog(title,body,submit,primary='确认',cancel='返回'){
  this.modal=true;this.release()
  const f=$('dialog'),layer=$('veil')
  f.className='';f.scrollTop=0
  layer.hidden=false
  f.innerHTML='<h2 id="heading"></h2><button type="button" class="close" id="close-modal" aria-label="关闭">×</button>'+body+'<p class="warn" id="modal-msg" role="alert"></p><div class="rows"><button type="button" id="cancel-modal"></button>'+(submit?'<button class="go" type="submit" id="accept"></button>':'')+'</div>'
  $('heading').textContent=title
  $('cancel-modal').textContent=cancel
  if(submit)$('accept').textContent=primary
  $('close-modal').onclick=$('cancel-modal').onclick=()=>this.closeModal()
  f.onsubmit=e=>{e.preventDefault();if(submit)submit(f)}
  layer.onpointerdown=e=>{if(e.target===layer)this.closeModal()}
  // The tap that opened this on a phone may still end as a click on whatever
  // has appeared under the finger: only a press that began in here counts.
  layer.pressed=false
  if(!layer.guarded){
   layer.guarded=true
   layer.addEventListener('pointerdown',()=>{layer.pressed=true},true)
   layer.addEventListener('click',e=>{if(!layer.pressed&&e.detail){e.preventDefault();e.stopPropagation()}},true)
  }
  if(!this.mobile)requestAnimationFrame(()=>{(f.querySelector('input:not([type=file])')||$('accept')||$('cancel-modal'))?.focus({preventScroll:true})})
 }
 /** Ask for a gold amount from 1 to max; quick buttons fill common values. */
 askAmount(title,text,max,done,start='',o={}){
  max=Math.max(0,Math.floor(max))
  if(!max)return this.ui.notice(o.none||'金币不足')
  const one=(n,s=n)=>'<button type="button" data-n="'+n+'">'+s+'</button>',quick=o.quick?o.quick.map(n=>one(n)).join(''):[100,1000,10000].filter(n=>n<max).map(n=>one(n)).join('')+one(max,'全部 '+max)
  this.dialog(title,'<p>'+text+'</p><label>'+(o.label||'金额')+'（1 – '+max+'）<input id="amount" type="number" inputmode="numeric" min="1" max="'+max+'" step="1" value="'+start+'" autocomplete="off"></label><div class="rows quick">'+quick+'</div>',()=>{
   const n=Math.floor(Number($('amount').value))
   if(!Number.isFinite(n)||n<1||n>max)return this.say('请输入 1 到 '+max+' 之间的整数。')
   this.closeModal();done(n)
  },'确定')
  for(const b of document.querySelectorAll('#dialog .quick button'))b.onclick=()=>{$('amount').value=b.dataset.n;$('amount').focus()}
 }
 /** Blocking and reporting, closing the account, the rules: src/guard.js,
  * which arrives when first opened. */
 guard(page,...rest){
  import('./guard.js').then(m=>m[page](this,...rest),()=>this.say('没有打开，请检查网络后再试。'))
 }
 say(str){if($('modal-msg'))$('modal-msg').textContent=str;else this.ui.notice(str)}
 closeModal(){
  this.modal=false;$('veil').hidden=true;$('dialog').innerHTML=''
  this.ui.canvas.focus({preventScroll:true})
 }
 /** The account's characters: from the server when online, else this browser. */
 openRoster(){
  if(this.net){
   if(!this.who)return this.account()
   if(this.ws?.readyState===1&&!this.inWorld)return this.lobbySend({op:'roster'})
   return this.connect()
  }
  this.showRoster(this.vault.roster())
 }
 showRoster(list,made){
  this.roster=list
  if(this.modal)this.closeModal()
  this.ui.rosterScreen(list,made)
  if(this.net)this.greet(list)
  // Nobody here yet: straight to the choice. The first one made: straight in.
  if(!list?.length)this.ui.choose()
  else if(made!==undefined&&list.length===1)this.play(list[0])
 }
 /** 公告: once per sign-in, and again when a new day finds the page still open.
  * Somebody who is only just making a first character is left alone. */
 greet(list){
  const day=today()
  if(this.newsDay===day)return
  this.newsDay=day
  if(list?.length)this.showNews(true)
 }
 async showNews(self){
  const u=this.ui,where=u.screen
  let news=[]
  try{news=await fetchNews()}catch{if(!self)u.notice('公告暂时打不开，请稍后再试')}
  // The page may have moved on while the notice was on its way.
  if(u.screen!==where||u.panel==='news'||self&&(u.panel||this.modal||!news.length||quiet(news)))return
  u.newsList=news;u.newsAt=0
  if(news.length||!self)u.open('news')
 }
 /** Pick a class on the choose screen, then name the character here. */
 nameHero(hero){
  const first=this.net&&!this.shown&&!this.vault.get('prologue')&&!this.roster?.length
  if(first)
   import('./showreel.js').then(f=>f.fetchAhead(f.prologue)).catch(()=>{})
  this.dialog('创建角色 · '+heroes[hero-1].name,'<p>职业创建后不能更改。名字以后可以在云冠港用改名卡更换。</p>'+
   '<label>角色名<input id="hero-name" maxlength="8" autocomplete="off" spellcheck="false" placeholder="2–8 个字"></label><button type="button" id="name-dice">换一个名字</button>',()=>{
    const name=cleanHeroName($('hero-name').value)
    if(!nameRE.test(name))return this.say('名字需要 2–8 个汉字、字母或数字。')
    // The prologue starts by itself once the server agrees; the phone only
    // lets it sound if its sound was opened by this very tap.
    if(first&&this.settings.sound)try{this.early||=new AudioContext();this.early.resume().catch(()=>{})}catch{}
    if(this.net)return this.lobbySend({op:'create',hero,name})
    const v=this.vault,slot=v.heroes.findIndex(p=>!p)
    if(slot<0||slot>=MAX_HEROES)return this.say('最多 '+MAX_HEROES+' 个角色。')
    if(v.heroes.some(p=>p&&p.name.toLowerCase()===name.toLowerCase()))return this.say('已经有叫「'+name+'」的角色了。')
    if(!v.saveHero(slot,createProfile(hero,false,name)))return this.say('浏览器无法保存，请检查存储空间。')
    if(!this.scout&&!this.roster?.length&&!v.get('firstChime'))this.newLocal=slot
    this.showRoster(v.roster(),slot)
   },'创建角色')
  // A name is already there, so nobody has to type one to begin.
  const dice=()=>{$('hero-name').value=wordName();this.say('')}
  dice();$('name-dice').onclick=dice
 }
 /** 改名卡: type the new name, pay, done. */
 askRename(cost){
  const p=this.ui.profile
  if(p.trial)return this.ui.notice('试玩角色不能改名')
  if(p.gold<cost)return this.ui.notice('需要 '+cost+' 金，还差 '+(cost-p.gold)+' 金')
  this.dialog('改名卡','<p>现在的名字：<b id="old-name"></b>。改名后好友、队伍和排行榜都会显示新名字。</p>'+
   '<label>新名字<input id="hero-name" maxlength="8" autocomplete="off" spellcheck="false" placeholder="2–8 个字"></label>',()=>{
    const name=cleanHeroName($('hero-name').value)
    if(!nameRE.test(name))return this.say('名字需要 2–8 个汉字、字母或数字。')
    if(name===p.name)return this.say('和现在的名字一样。')
    this.closeModal();this.ui.gear({op:'rename',name})
   },'花 '+cost+' 金改名')
  $('old-name').textContent=p.name
 }
 /** Only a new player: one character, still level 1, prologue never shown. */
 fresh(row){return this.net&&!this.shown&&!this.vault.get('prologue')&&row.lv===1&&this.roster?.length===1}
 /** Shows the prologue over the current screen. Call it straight from a tap,
  * or the phone will not let it sound. */
 async prologue(name='prologue'){
  if(this.watching)return
  this.watching=true;let ctx=null
  const sound=this.settings.sound,first=name==='prologue',lent=!first&&this.bells.ctx
  if(sound)try{ctx=lent||this.early||new AudioContext()}catch{}
  this.early=null
  this.bells.enable(false);ctx?.resume().catch(()=>{})
  try{
   const reels=await import('./showreel.js')
   this.film=await reels.screen(reels[name],{sound,ctx,lent,auto:true})
  }catch(e){console.warn('film',e);this.film='failed'}
  // Shown is shown, skipped or not; a film that never loaded gets another go.
  if(this.film!=='failed'){if(first)this.shown=true;(this.told||={})[name]=1;if(!this.scout)this.vault.put(name,1)}
  this.watching=false;this.bells.enable(this.settings.sound)
 }
 /** A film of the islands, once on this phone. No tap leads to it, so it plays
  * through the sound the game already has. */
 async tale(name){if(name&&!this.demo&&!this.told?.[name]&&!this.vault.get(name))await this.prologue(name)}
 removeHero(row){
  if(!row)return
  this.dialog('删除角色','<p>删除后「'+row.name+'」的等级、背包与装备都会消失，无法恢复。仓库里的东西会保留。</p><label>输入角色名确认<input id="hero-name" maxlength="8" autocomplete="off" spellcheck="false"></label>',()=>{
   const name=cleanHeroName($('hero-name').value)
   if(name!==row.name)return this.say('请输入完整的角色名。')
   if(this.net)return this.lobbySend({op:'remove',slot:row.slot,name})
   this.vault.dropHero(row.slot);this.showRoster(this.vault.roster())
  },'永久删除')
 }
 play(row){
  if(!row||this.watching)return
  // A first character's first steps open with the prologue, once. Whoever
  // skips the film still plays the first chapter; it has its own way out.
  if(this.fresh(row))return this.prologue().then(()=>{if(this.ui.screen==='roster')this.story('opening',row)})
  if(!this.net&&this.newLocal===row.slot){
   this.newLocal=null
   return this.story('opening',row)
  }
  this.enterRow(row)
 }
 enterRow(row){
  this.slotNow=row.slot
  if(this.net){this.wantedZone=null;this.ui.present('loading');this.lobbySend({op:'play',slot:row.slot,after:this.taleDone||undefined});return}
  this.enter(row.slot)
 }
 /** Esc menu: save and go back to the character list. */
 toRoster(){
  const f=this.ui.frame
  const go=()=>{
   if(this.online){this.ui.close();this.send({op:'unplay'});return}
   this.persist(true);this.leaveWorld();this.showRoster(this.vault.roster())
  }
  if(f&&zones[f.zone].dungeon&&!f.clear)this.ui.ask('返回角色选择？','会保存进度，但这次副本会中断。',go,'返回角色选择')
  else go()
 }
 setAccount(name,key){
  this.who=name||null;this.newsDay=''
  this.vault.put('account',this.who)
  if(key!==undefined)this.vault.put('credential',key)
 }
 afterLogin(text){
  this.closeModal()
  this.ui.notice(text)
 }
 async post(body){
  try{
   const r=await fetch('/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   return await r.json()
  }catch{return {ok:false,error:'连不上游戏服务器，请检查网络。'}}
 }
 account(){
  if(this.who)return this.accountMenu(this.who)
  // A phone nobody has signed in on belongs to somebody new.
  if(this.mobile)return this.mobileAccount(this.vault.get('credential')?'login':'register')
  this.dialog('登录 / 注册',
   '<p>用同一个账号，换电脑、换手机都能继续同一份进度。</p>'+
   '<label>用户名<input id="acct-name" maxlength="16" autocomplete="username" spellcheck="false" placeholder="2–16 个汉字、字母或数字"></label>'+
   '<label>密码<input id="acct-pass" type="password" maxlength="64" autocomplete="current-password" placeholder="至少 6 位"></label>'+
   '<div class="rows"><button type="button" id="acct-rules">隐私政策与社区守则</button><button type="button" id="acct-new">同意并注册新账号</button></div>'+
   '<details><summary>忘记密码？用恢复密钥重设</summary>'+
   '<label>进度恢复密钥<input id="acct-key" type="password" autocomplete="off" placeholder="LG- 开头，可在游戏内 P 队伍页查看"></label>'+
   '<label>新密码<input id="acct-next" type="password" maxlength="64" autocomplete="new-password" placeholder="至少 6 位"></label>'+
   '<button type="button" id="acct-reset">重设密码并登录</button></details>',
   ()=>signup?this.register():this.signIn(),'登录')
  // Asked for a new account before filling anything in: the big button makes one.
  let signup=false
  $('acct-new').onclick=()=>{
   if(!signup){const {name,pass}=this.fields();if(name.length<2||pass.length<6){signup=true;$('accept').textContent='创建账号'}}
   this.register()
  }
  $('acct-rules').onclick=()=>this.guard('rules',()=>this.account())
  $('acct-reset').onclick=()=>this.recover()
 }
 mobileAccount(mode,name=''){
  const reset=mode==='recover',signup=mode==='register'
  const label=reset?'重设密码':signup?'注册账号':'账号登录'
  const fields=reset?
   '<label><span>密钥</span><input id="acct-key" type="password" autocomplete="off" placeholder="恢复密钥"></label><label><span>新密码</span><input id="acct-next" type="password" maxlength="64" autocomplete="new-password" placeholder="至少 6 位"></label>':
   '<label><span>账号</span><input id="acct-name" name="username" maxlength="16" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="'+(signup?'2–16 个汉字、字母或数字':'请输入账号')+'"></label>'+
   '<label><span>密码</span><input id="acct-pass" name="password" type="password" maxlength="64" autocomplete="'+(signup?'new-password':'current-password')+'" placeholder="'+(signup?'至少 6 位':'请输入密码')+'"></label>'
  this.dialog(label,fields,()=>reset?this.recover():signup?this.register():this.signIn(),reset?'重设并登录':signup?'创建账号':'登录')
  const f=$('dialog'),inputs=f.querySelectorAll('input')
  f.className='gate'
  if(!reset)inputs[0].value=name
  inputs[0].enterKeyHint='next';inputs[1].enterKeyHint='go'
  inputs[0].onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();inputs[1].focus()}}
  $('cancel-modal').hidden=true
  f.insertAdjacentHTML('beforeend','<div class="gate-links">'+(signup||reset?
   '<button type="button" id="acct-login">'+(signup?'已有账号':'返回登录')+'</button>':
   '<button type="button" id="acct-new">注册账号</button><button type="button" id="acct-reset">忘记密码</button>')+'</div>')
  if(signup){
   $('acct-login').insertAdjacentHTML('afterend','<button type="button" id="acct-rules">同意《隐私政策与守则》</button>')
   $('acct-rules').onclick=()=>this.guard('rules',()=>this.mobileAccount('register',inputs[0].value))
  }
  if(signup||reset)$('acct-login').onclick=()=>this.mobileAccount('login',reset?name:inputs[0].value)
  else{
   $('acct-new').onclick=()=>this.mobileAccount('register',inputs[0].value)
   $('acct-reset').onclick=()=>this.mobileAccount('recover',inputs[0].value)
  }
 }
 async recover(){
  const key=$('acct-key').value.trim(),next=$('acct-next').value
  if(!secretRE.test(key))return this.say('请粘贴完整的恢复密钥。')
  if(next.length<6)return this.say('新密码至少 6 位。')
  this.busy(true);this.say('正在重设…')
  const r=await this.post({op:'recover',key,next})
  this.busy(false)
  if(!r.ok)return this.say(r.error)
  this.setAccount(r.name,r.key)
  this.afterLogin('密码已重设，欢迎回来，'+r.name+'。')
  this.openRoster()
 }
 fields(){return {name:$('acct-name').value.trim(),pass:$('acct-pass').value}}
 busy(on){for(const id of ['accept','acct-new','acct-reset','acct-login'])if($(id))$(id).disabled=on}
 async register(){
  const {name,pass}=this.fields()
  if(name.length<2)return this.say('请输入用户名。')
  if(pass.length<6)return this.say('密码至少 6 位。')
  const key=this.vault.get('credential')||createSecret()
  this.busy(true);this.say('正在注册…')
  const r=await this.post({op:'register',name,pass,key})
  this.busy(false)
  if(!r.ok)return this.say(r.error)
  this.setAccount(r.name,key)
  this.afterLogin('注册成功，已登录「'+r.name+'」')
  this.openRoster()
 }
 async signIn(){
  const {name,pass}=this.fields()
  if(!name||!pass)return this.say('请输入用户名和密码。')
  this.busy(true);this.say('正在登录…')
  const r=await this.post({op:'login',name,pass})
  this.busy(false)
  if(!r.ok)return this.say(r.error)
  const old=this.vault.get('credential')
  if(old&&old!==r.key)this.vault.put('credential.prev',old)
  this.setAccount(r.name,r.key)
  this.afterLogin('欢迎回来，'+r.name)
  this.openRoster()
 }
 accountMenu(who){
  this.dialog('账号  '+who,
   '<p>修改密码需要先输入当前密码。</p>'+
   '<div class="rows"><label>当前密码<input id="acct-pass" type="password" maxlength="64" autocomplete="current-password"></label>'+
   '<label>新密码<input id="acct-next" type="password" maxlength="64" autocomplete="new-password" placeholder="至少 6 位"></label></div>'+
   '<button type="button" id="acct-out">在这台设备上退出登录</button>'+
   '<div class="rows"><button type="button" id="acct-rules">隐私政策与社区守则</button><button type="button" id="acct-close">注销账号</button></div>',
   async()=>{
    const pass=$('acct-pass').value,next=$('acct-next').value
    if(next.length<6)return this.say('新密码至少 6 位。')
    this.busy(true);this.say('正在修改…')
    const r=await this.post({op:'password',name:who,pass,next})
    this.busy(false)
    if(!r.ok)return this.say(r.error)
    this.say('密码已修改。')
   },'修改密码')
  $('acct-rules').onclick=()=>this.guard('rules',()=>this.accountMenu(who))
  $('acct-close').onclick=()=>this.guard('farewell',who)
  $('acct-out').onclick=()=>{
   this.closeModal()
   this.ui.ask('退出登录？','这台设备将不再记住你的联机进度，之后可用用户名和密码重新登录。',()=>{
    this.setAccount(null,null)
    this.ui.close();this.ui.notice('已退出账号')
   },'退出登录')
  }
 }
 accountKey(){
  if(!this.online)return
  this.dialog('进度恢复密钥','<p>换设备时，打开同一个游戏服务器的好友联机，展开「换设备或恢复联机进度」，粘贴以下密钥。请勿把它发给队友。</p><label>只在此设备上显示<input readonly class="key" id="secret" type="password" autocomplete="off"></label><button type="button" id="reveal">显示或隐藏</button>',async()=>{
   const a=$('secret')
   if(await copy(a.value))this.say('已复制个人密钥，请妥善保管。')
   else{a.type='text';a.focus();a.select();this.say('请用系统复制快捷键保存密钥。')}
  },'复制密钥')
  $('secret').value=this.vault.get('credential')||''
  $('reveal').onclick=()=>{$('secret').type=$('secret').type==='text'?'password':'text'}
 }
 exportSave(){
  if(!this.actor)return
  this.persist(true)
  this.exportObject(this.actor.data)
  this.ui.notice('已请求下载存档 · 更换浏览器前请保存文件')
 }
 exportObject(p){download(p,'龙哥传说-'+p.name+'-'+heroes[p.hero-1].name+'-'+isoDate()+'.json')}
 manage(){
  const v=this.vault,list=v.heroes.map((p,i)=>p&&{p,i}).filter(Boolean)
  this.dialog('本地存档','<p>单机角色自动保存在当前浏览器。换浏览器或清理网站数据前，请逐个导出角色。</p><div class="rows" id="exports"></div>'+
   '<label>导入角色<input id="import" type="file" accept=".json,application/json"></label>',async()=>{
    try{
     const file=$('import').files[0]
     if(!file||file.size>12e6)return this.say('请选择导出的 JSON 存档文件。')
     const p=readProfile(JSON.parse(await file.text()))
     if(p.trial)return this.say('试炼存档已不再使用。')
     const same=v.heroes.findIndex(q=>q&&q.name===p.name),slot=same>=0?same:v.heroes.findIndex(q=>!q)
     if(slot<0)return this.say('已有 '+MAX_HEROES+' 个角色，请先删除一个。')
     const title=p.name+'  ·  '+heroes[p.hero-1].name+'  '+level(p)+' 级'
     this.closeModal()
     this.ui.ask('导入角色？',title+(same>=0?'。将覆盖同名角色，原存档会先导出备份。':'。'),()=>{
      if(same>=0)this.exportObject(v.heroes[same])
      const ok=v.saveHero(slot,p)
      this.ui.close();this.ui.notice(ok?'已导入 '+title:'暂时无法写入浏览器。')
      if(this.ui.screen==='roster')this.showRoster(v.roster())
     },'确认导入')
    }catch{this.say('无法验证这份存档，请使用游戏导出的完整文件。')}
   },'检查存档')
  const box=$('exports')
  if(!list.length)box.textContent='还没有角色'
  for(const {p} of list){
   const b=document.createElement('button');b.type='button'
   b.textContent='导出 '+p.name+' · '+level(p)+' 级'
   b.onclick=()=>this.exportObject(p);box.append(b)
  }
 }
 error(message,again){
  this.dialog('钟声中断','<p id="problem"></p>',()=>{this.closeModal();if(again)again();else this.home()},again?'重新连接':'回到标题')
  $('problem').textContent=message
 }
 homeAsk(){
  const finish=()=>this.home(),f=this.ui.frame
  if(f&&zones[f.zone].dungeon&&!f.clear)this.ui.ask('返回标题？','会保留已取得的进度，但本次副本将中断，队友可能需要重新集结。',finish,'保存并退出')
  else finish()
 }
}
