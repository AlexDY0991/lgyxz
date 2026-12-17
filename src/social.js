/** Room chat, speech bubbles and the friends list (online play only).
 *
 * Enter opens the chat line, Enter sends, Escape closes. O opens friends.
 * All of it rides on the room's WebSocket; the server relays chat to the
 * room and keeps friendships per account.
 */
import {Door} from './door.js'
import {heroes} from './core.js'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const HOLD=15000

export class Social extends Door {
 socialSetup(){
  if(this.chatLog)return
  this.chatLog=[];this.bubbles=new Map();this.typing=false;this.friendData=null;this.friendsOpen=false
  const css=document.createElement('style')
  css.textContent=`
#chatlog{position:fixed;left:22px;bottom:150px;width:min(380px,46vw);z-index:5;pointer-events:none;font:14px/1.55 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;color:#efe4d0;text-shadow:0 1px 2px #000,0 0 6px #000}
#chatlog div{transition:opacity .6s;padding:1px 0;word-break:break-all}
#chatlog b{color:#e8c98e;font-weight:600}
#chatlog .sys{color:#a9c7bd}
#chatlog.open{background:rgba(8,9,11,.55);border-radius:8px;padding:8px 10px}
#chatlog.open div{opacity:1!important}
#chatline{position:fixed;left:22px;bottom:112px;width:min(380px,46vw);z-index:6;font:14px system-ui,"PingFang SC","Microsoft YaHei",sans-serif;padding:7px 10px;border-radius:7px;border:1px solid #8d7350;background:rgba(12,12,13,.92);color:#f4e8d2;outline:none}
#friend-list{display:grid;max-height:42vh;overflow-y:auto}
.friend{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #ffffff14}
.friend .who{flex:1 1 auto;min-width:0;color:#e9dcc6;font-size:15px;line-height:1.4}
.friend .who b{font-weight:600;margin-right:6px}
.friend small{color:#9f9583;font-size:12.5px;white-space:nowrap}
.friend .on{color:#8fd3b6}
#dialog .friend button{flex:0 0 auto;width:auto;font-size:14px;padding:5px 12px}`
  document.head.append(css)
  const log=document.createElement('div');log.id='chatlog';log.hidden=true
  const line=document.createElement('input');line.id='chatline';line.maxLength=60;line.hidden=true
  line.placeholder='说点什么，Enter 发送，Esc 取消';line.autocomplete='off'
  document.body.append(log,line)
  line.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.isComposing||e.keyCode===229)return
   if(e.key==='Enter'){e.preventDefault();this.sendChat(line.value)}
   else if(e.key==='Escape'){e.preventDefault();this.closeChat()}
  })
  line.addEventListener('blur',()=>{if(this.typing)setTimeout(()=>this.closeChat(),0)})
  setInterval(()=>this.fadeChat(),1000)
 }
 /** Called for every server message; returns true when it was a social one. */
 social(m){
  if(!['chat','chatlog','friends','social','friendRequest','invite'].includes(m.type))return false
  this.socialSetup()
  switch(m.type){
  case 'chat':this.addChat(m);return true
  case 'chatlog':this.chatLog=[];for(const x of m.list||[])this.addChat(x,true);return true
  case 'friends':this.friendData=m;if(this.friendsOpen)this.renderFriends();return true
  case 'social':
   if(this.friendsOpen&&$('modal-msg'))this.say(m.text);else this.ui.notice(m.text)
   return true
  case 'friendRequest':
   this.addChat({sys:true,text:'「'+m.from+'」想加你为好友 · 按 O 处理',t:Date.now()})
   this.ui.notice('「'+m.from+'」想加你为好友 · 按 O 处理')
   if(this.friendsOpen)this.send({op:'friends'})
   return true
  case 'invite':this.invited(m);return true
  }
  return false
 }
 addChat(m,quiet=false){
  this.socialSetup()
  this.chatLog.push({...m,at:quiet?Date.now()-HOLD+3000:Date.now()})
  if(this.chatLog.length>40)this.chatLog.shift()
  if(!m.sys&&m.id!=null&&!quiet)this.bubbles.set(m.id,{text:m.text,until:performance.now()+5200})
  if(!quiet&&!m.sys&&m.id!==this.frame?.me?.id)this.cue?.('tap')
  this.renderChat()
 }
 renderChat(){
  const log=$('chatlog');if(!log)return
  log.hidden=!this.online
  log.innerHTML=this.chatLog.slice(-8).map(m=>m.sys
   ?'<div class="sys" data-at="'+m.at+'">'+esc(m.text)+'</div>'
   :'<div data-at="'+m.at+'"><b>'+esc(m.from)+'</b>：'+esc(m.text)+'</div>').join('')
  this.fadeChat()
 }
 fadeChat(){
  const log=$('chatlog');if(!log)return
  log.hidden=!this.online||this.ui?.screen!=='play'
  const now=Date.now()
  for(const d of log.children)d.style.opacity=Math.max(0,Math.min(1,(HOLD-(now-Number(d.dataset.at)))/2000))
  if(this.engine)this.engine.detail.bubbles=this.bubbles
 }
 openChat(){
  if(!this.online)return this.ui.notice('联机时才能聊天')
  this.socialSetup()
  this.release();this.typing=true
  const line=$('chatline');line.hidden=false;line.value='';line.focus()
  $('chatlog').classList.add('open');this.renderChat()
 }
 closeChat(){
  const line=$('chatline');if(!line)return
  this.typing=false;line.hidden=true;line.blur()
  $('chatlog').classList.remove('open')
  this.ui.canvas.focus({preventScroll:true})
 }
 sendChat(text){
  text=text.trim()
  if(text)this.send({op:'chat',text})
  this.closeChat()
 }
 invited(m){
  this.addChat({sys:true,text:'「'+m.from+'」邀请你加入房间 '+m.room,t:Date.now()})
  if(this.modal||this.ui.panel){this.ui.notice('「'+m.from+'」邀请你加入 · 按 O 查看');this.pendingInvite=m;return}
  this.ui.ask('好友邀请','「'+m.from+'」邀请你加入房间 '+m.room+'。离开当前房间时会自动保存进度。',()=>{this.ui.close();this.joinFriend(m.room)},'加入')
 }
 joinFriend(room){
  const hero=this.connection?.hero||this.vault.get('last')?.hero||1
  const c={...this.connection,room,restore:false}
  if(this.modal)this.closeModal()
  this.friendsOpen=false
  this.home()
  this.connection=c
  // Let the old room process our leave before the new hello arrives.
  setTimeout(()=>this.connect(hero),350)
 }
 friends(){
  if(!this.online)return this.ui.notice('联机时才能使用好友')
  this.friendsOpen=true
  this.dialog('好友',
   '<div class="rows"><label>添加好友<input id="friend-name" maxlength="16" autocomplete="off" spellcheck="false" placeholder="对方的用户名"></label></div>'+
   '<div id="friend-list"><p>正在读取…</p></div>',
   ()=>{
    const name=$('friend-name').value.trim()
    if(!name)return this.say('请输入对方的用户名。')
    this.send({op:'friendAdd',name});$('friend-name').value=''
   },'发送申请','关闭')
  const close=this.closeModal
  this.closeModal=()=>{this.friendsOpen=false;clearInterval(this.friendTimer);this.closeModal=close;close.call(this)}
  this.send({op:'friends'})
  clearInterval(this.friendTimer)
  this.friendTimer=setInterval(()=>{if(this.friendsOpen&&this.online)this.send({op:'friends'})},8000)
  if(this.friendData)this.renderFriends()
  if(this.pendingInvite){const m=this.pendingInvite;this.pendingInvite=null;this.friendData&&this.renderFriends();this.say('「'+m.from+'」邀请你加入房间 '+m.room)}
 }
 renderFriends(){
  const box=$('friend-list');if(!box)return
  const d=this.friendData,rows=[]
  for(const n of d.incoming)rows.push('<div class="friend"><span class="who"><b>'+esc(n)+'</b> <small>想加你为好友</small></span>'+
   '<button type="button" data-op="friendAccept" data-name="'+esc(n)+'">接受</button><button type="button" data-op="friendRemove" data-name="'+esc(n)+'">拒绝</button></div>')
  for(const f of d.friends){
   const where=f.online?(f.here?'<small class="on">同一房间</small>':'<small class="on">在线 · '+(heroes[f.hero-1]?.name||'')+' '+f.lv+' 级</small>'):'<small>离线</small>'
   const acts=f.online&&!f.here
    ?'<button type="button" data-op="join" data-room="'+esc(f.room)+'">加入</button><button type="button" data-op="invite" data-name="'+esc(f.name)+'">邀请</button>':''
   rows.push('<div class="friend"><span class="who"><b>'+esc(f.name)+'</b> '+where+'</span>'+acts+
    '<button type="button" data-op="friendRemove" data-name="'+esc(f.name)+'" data-ask="1">删除</button></div>')
  }
  for(const n of d.outgoing)rows.push('<div class="friend"><span class="who">'+esc(n)+' <small>等待对方通过</small></span>'+
   '<button type="button" data-op="friendRemove" data-name="'+esc(n)+'">撤回</button></div>')
  box.innerHTML=rows.length?rows.join(''):'<p>还没有好友。输入朋友注册时用的用户名即可发送申请。</p>'
  for(const b of box.querySelectorAll('button')){
   b.onclick=()=>{
    const {op,name,room}=b.dataset
    if(op==='join')return this.joinFriend(room)
    if(b.dataset.ask&&b.textContent!=='确认删除'){b.textContent='确认删除';return}
    this.send({op,name})
   }
  }
 }
}
