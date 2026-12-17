import {Vault,readProfile,createSecret,codeRE,secretRE,defaults,saveName} from './saves.js'
import {level} from './loot.js'
import {heroes} from './core.js'
import {Bells} from './sound.js'

const $=id=>document.getElementById(id)
const isoDate=()=>new Date().toISOString().slice(0,10)
function download(obj,file){
 const link=document.createElement('a')
 const target=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))
 link.href=target;link.download=file;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(target),5000)
}
async function copy(v){
 try{await navigator.clipboard.writeText(v);return true}catch{return false}
}
export class Door {
 constructor(){
  this.vault=new Vault()
  this.settings=this.vault.settings;this.bells=new Bells()
  this.modal=false;this.online=false;this.latency=0;this.playTime=0
  this.invitation=location.hash.slice(1).match(/^join=(adventure|trial)-([0-9A-Z]{6})$/)
  this.local=location.protocol==='file:'
 }
 saved(t=false){return this.vault.profiles[Number(t)]}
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
  Object.assign(this.settings,defaults());this.setting('sound',false);this.resize()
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
  layer.hidden=false
  f.innerHTML='<h2 id="heading"></h2><button type="button" class="close" id="close-modal" aria-label="关闭">×</button>'+body+'<p class="warn" id="modal-msg" role="alert"></p><div class="rows"><button type="button" id="cancel-modal"></button>'+(submit?'<button class="go" type="submit" id="accept"></button>':'')+'</div>'
  $('heading').textContent=title
  $('cancel-modal').textContent=cancel
  if(submit)$('accept').textContent=primary
  $('close-modal').onclick=$('cancel-modal').onclick=()=>this.closeModal()
  f.onsubmit=e=>{e.preventDefault();if(submit)submit(f)}
  layer.onpointerdown=e=>{if(e.target===layer)this.closeModal()}
  requestAnimationFrame(()=>{(f.querySelector('input:not([type=file])')||$('accept')||$('cancel-modal'))?.focus({preventScroll:true})})
 }
 say(str){if($('modal-msg'))$('modal-msg').textContent=str;else this.ui.notice(str)}
 closeModal(){
  this.modal=false;$('veil').hidden=true;$('dialog').innerHTML=''
  this.ui.canvas.focus({preventScroll:true})
 }
 lobby(){
  if(globalThis.CATALOG_PREVIEW){
   this.dialog('网页审查版','<p>这里可体验单机冒险、满级试炼和随行演练。好友联机需要所有人访问同一个独立游戏服务器。</p><p>请在完整工程中运行启动脚本，或查看服务端源码和部署说明。</p><a class="btn go" href="/#code/README.md" target="_blank" rel="noopener">查看联机说明</a>')
   return
  }
  if(this.local){
   this.dialog('好友联机','<p>单文件版支持离线冒险与随行演练。真人组队需要连接游戏房主。</p><p>本机开房请先运行完整工程内的「启动游戏.command」。也可以在浏览器里直接打开朋友的邀请链接。</p><a class="btn go" href="http://127.0.0.1:43971/#lobby" target="_blank" rel="noopener">打开本机联机入口</a><p>本地单人存档与联机进度分开保存。</p>')
   return
  }
  const choice=this.invitation,remember=this.vault.get('last')||{}
  this.dialog('好友联机',
   '<div class="rows" id="acct-row"><p id="acct"></p><button type="button" id="acct-go"></button></div>'+
   '<p>每个房间最多七人。满级试炼与 1 级冒险进度分开保存。</p>'+
   '<div class="rows"><label>称呼（可留空）<input type="text" id="nick" placeholder="默认使用英雄名" maxlength="9"></label>'+
   '<label>进度<select id="mode"><option value="adventure">冒险 · 1 级起</option><option value="trial">试炼 · 20 级起</option></select></label></div>'+
   '<label>好友房间码<input id="room" autocomplete="off" placeholder="留空新建，或输入六位房间码" maxlength="6" autocapitalize="characters" spellcheck="false"></label>'+
   '<details><summary>换设备或恢复联机进度</summary><label>进度恢复密钥<input type="password" id="key" autocomplete="off" placeholder="新设备上粘贴 LG- 开头的密钥"></label><p>密钥等同密码，请单独保管。加入朋友的房间只需房间码。个人密钥仅适用于同一台游戏服务器。</p></details>'+
   '<p id="netdesc"></p>',()=>{
    const nick=$('nick').value.trim().slice(0,9),room=$('room').value.trim().toUpperCase()
    const trial=$('mode').value==='trial',other=$('key').value.trim()
    if(room&&!codeRE.test(room))return this.say('房间码应为六位大写字母或数字。')
    if(other&&!secretRE.test(other))return this.say('请检查完整的个人密钥。')
    const key=other||this.vault.get('credential')||createSecret()
    // A pasted recovery key may belong to a different account than the one shown.
    if(other&&other!==this.vault.get('credential'))this.vault.put('account',null)
    this.connection={room,trial,nick,key,restore:!!other}
    this.closeModal()
    if(this.world)this.home()
    this.ui.choose(trial,true)
   },'选择英雄')
  $('nick').value=remember.nick||''
  $('room').value=choice?.[2]||''
  $('mode').value=choice?.[1]||(remember.trial?'trial':'adventure')
  const who=this.vault.get('account')
  $('acct').textContent=who?'账号  '+who:'还没有账号。注册后换电脑、换手机都能用用户名和密码登录。'
  $('acct-go').textContent=who?'账号管理':'登录 / 注册'
  $('acct-go').onclick=()=>this.account()
  if(who)$('netdesc').textContent='进度保存在账号「'+who+'」中。'
  else if(!this.vault.get('credential'))$('netdesc').textContent='首次进入后建议注册账号，避免清理浏览器后丢失进度。'
  else $('netdesc').textContent='这台设备已记住联机进度。注册账号后即可在其他设备登录。'
  if(location.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
   $('netdesc').textContent+=' 当前为明文局域网连接，仅在可信网络中使用。'
  }
 }
 async post(body){
  try{
   const r=await fetch('/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   return await r.json()
  }catch{return {ok:false,error:'连不上游戏服务器，请检查网络。'}}
 }
 account(){
  const who=this.vault.get('account')
  if(who)return this.accountMenu(who)
  this.dialog('登录 / 注册',
   '<p>用户名和密码可在任何设备登录同一份联机进度。注册会把<strong>这台设备当前的联机进度</strong>存进新账号。</p>'+
   '<label>用户名<input id="acct-name" maxlength="16" autocomplete="username" spellcheck="false" placeholder="2–16 个汉字、字母或数字"></label>'+
   '<label>密码<input id="acct-pass" type="password" maxlength="64" autocomplete="current-password" placeholder="至少 6 位"></label>'+
   '<button type="button" id="acct-new">注册新账号</button>'+
   '<p>忘记密码无法找回，但仍可用「进度恢复密钥」恢复进度。</p>',
   ()=>this.signIn(),'登录')
  $('acct-new').onclick=()=>this.register()
 }
 fields(){return {name:$('acct-name').value.trim(),pass:$('acct-pass').value}}
 busy(on){for(const id of ['accept','acct-new'])if($(id))$(id).disabled=on}
 async register(){
  const {name,pass}=this.fields()
  if(name.length<2)return this.say('请输入用户名。')
  if(pass.length<6)return this.say('密码至少 6 位。')
  const key=this.vault.get('credential')||createSecret()
  this.busy(true);this.say('正在注册…')
  const r=await this.post({op:'register',name,pass,key})
  this.busy(false)
  if(!r.ok)return this.say(r.error)
  this.vault.put('credential',key);this.vault.put('account',r.name)
  this.closeModal();this.lobby();this.say('注册成功，已登录「'+r.name+'」。')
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
  this.vault.put('credential',r.key);this.vault.put('account',r.name)
  this.closeModal();this.lobby();this.say('欢迎回来，'+r.name+'。')
 }
 accountMenu(who){
  this.dialog('账号  '+who,
   '<p>修改密码需要先输入当前密码。</p>'+
   '<label>当前密码<input id="acct-pass" type="password" maxlength="64" autocomplete="current-password"></label>'+
   '<label>新密码<input id="acct-next" type="password" maxlength="64" autocomplete="new-password" placeholder="至少 6 位"></label>'+
   '<button type="button" id="acct-out">在这台设备上退出登录</button>',
   async()=>{
    const pass=$('acct-pass').value,next=$('acct-next').value
    if(next.length<6)return this.say('新密码至少 6 位。')
    this.busy(true);this.say('正在修改…')
    const r=await this.post({op:'password',name:who,pass,next})
    this.busy(false)
    if(!r.ok)return this.say(r.error)
    this.say('密码已修改。')
   },'修改密码')
  $('acct-out').onclick=()=>{
   this.closeModal()
   this.ui.ask('退出登录？','这台设备将不再记住你的联机进度，之后可用用户名和密码重新登录。',()=>{
    this.vault.put('credential',null);this.vault.put('account',null)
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
  $('secret').value=this.connection.key
  $('reveal').onclick=()=>{$('secret').type=$('secret').type==='text'?'password':'text'}
 }
 invite(){
  const c=this.connection,hash='#join='+(c.trial?'trial':'adventure')+'-'+this.room
  const url=(this.roomBase||location.origin)+'/'+hash
  const loop=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&!this.roomBase
  this.dialog('邀请队友','<p id="what"></p><label>邀请地址<input id="invite-link" class="key" readonly></label><p id="sharemsg"></p>',async()=>{
   let a=$('invite-link')
   if(await copy(a.value))this.say('邀请链接已复制。')
   else{a.focus();a.select();this.say('请用系统复制快捷键复制地址。')}
  },'复制地址')
  $('what').textContent=(c.trial?'满级试炼':'冒险')+'房间  '+this.room+'。在同一台服务器上打开链接，或选择相同模式并输入房间码。'
  $('invite-link').value=url
  $('sharemsg').textContent=loop?'现在仅限本机。和朋友在同一网络玩，请从完整工程运行局域网启动脚本，使用它给出的地址。':'链接只包含房间码。每位玩家从自己的浏览器进入并选人。'
 }
 exportSave(){
  if(!this.actor)return
  this.persist(true)
  this.exportObject(this.actor.data)
  this.ui.notice('已请求下载存档 · 更换浏览器前请保存文件')
 }
 exportObject(p){download(p,'龙哥英雄传-'+saveName(p.trial)+'-'+heroes[p.hero-1].name+'-'+isoDate()+'.json')}
 manage(){
  const p=this.saved(false),q=this.saved(true)
  const line=t=>t?heroes[t.hero-1].name+' · '+level(t)+' 级':'尚未开始'
  this.dialog('本地存档','<p>游戏自动保存到当前浏览器。移动单文件、换浏览器或清理网站数据前，请导出存档。联机进度使用独立密钥。</p>'+
   '<div class="rows"><button type="button" id="saveA">导出冒险</button><button type="button" id="saveB">导出试炼</button></div>'+
   '<p id="save-info"></p><label>导入本地存档<input id="import" type="file" accept=".json,application/json"></label>',async()=>{
    try{
     const file=$('import').files[0]
     if(!file||file.size>12e6)return this.say('请选择导出的 JSON 存档文件。')
     const p=readProfile(JSON.parse(await file.text()))
     const title=saveName(p.trial)+'  '+heroes[p.hero-1].name+'   '+level(p)+' 级'
     this.closeModal()
     this.ui.ask('导入存档？',title+'。将替换本机同类型进度，原有存档会先尝试导出备份。',()=>{
      const old=this.saved(p.trial)
      if(old)this.exportObject(old)
      const ok=this.vault.save(p,true)
      this.ui.close();this.ui.notice(ok?'已导入 '+title:'暂时无法写入浏览器，进度仅在本次打开时有效。')
     },'确认导入')
    }catch{this.say('无法验证这份存档，请使用游戏导出的完整文件。')}
   },'检查存档')
  $('save-info').textContent='冒险  '+line(p)+'    /    试炼  '+line(q)
  for(let [el,t] of [[$('saveA'),p],[$('saveB'),q]]){
   el.disabled=!t;el.style.opacity=t?'1':'.45'
   el.onclick=()=>this.exportObject(t)
  }
 }
 error(message){
  this.dialog('钟声中断','<p id="problem"></p>',()=>{this.closeModal();this.home()},'回到标题')
  $('problem').textContent=message
 }
 homeAsk(){
  const finish=()=>this.home(),f=this.ui.frame
  if(f&&zonesOf(f).dungeon&&!f.clear)this.ui.ask('返回标题？','会保留已取得的进度，但本次副本将中断，队友可能需要重新集结。',finish,'保存并退出')
  else finish()
 }
}
import {zones} from './world.js'
const zonesOf=f=>zones[f.zone]
