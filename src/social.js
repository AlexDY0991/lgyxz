/** World and party chat, speech bubbles and the friends list (online only).
 *
 * Enter opens the chat line, Enter sends, Escape closes. O opens friends.
 * Lines starting with /p go to the party only. The server relays chat to
 * the world (or party) and keeps friendships per account.
 */
import {Door} from './door.js'
import {heroes,link} from './core.js'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const HOLD=15000
function presence(f,now){
 if(f.online)return '在线 · '+f.role+' · '+(heroes[f.hero-1]?.role||'')+' '+f.lv+' 级'+(f.mate?' · 队友':'')
 if(!f.lastSeen)return '离线 · 暂无上线记录'
 const min=Math.max(0,Math.floor((now-f.lastSeen)/60000))
 return min<1?'刚刚离线':'离线 '+(min<60?min+' 分钟':min<1440?Math.floor(min/60)+' 小时':Math.floor(min/1440)+' 天')
}
const stamp=t=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})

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
#chatlog .pty{color:#9fd0ff}
#chatlog.open{background:rgba(8,9,11,.55);border-radius:8px;padding:8px 10px}
#chatlog.open div{opacity:1!important}
#chatline{position:fixed;left:22px;bottom:112px;width:min(380px,46vw);z-index:6;font:14px system-ui,"PingFang SC","Microsoft YaHei",sans-serif;padding:7px 10px;border-radius:7px;border:1px solid #8d7350;background:rgba(12,12,13,.92);color:#f4e8d2;outline:none}
#dialog:has(#friend-list),#dialog:has(#dm-log){width:min(710px,94vw);grid-template-columns:minmax(0,1fr)}
#friend-tabs{display:flex;gap:22px;border-bottom:1px solid #ffffff17;align-items:center}
#friend-tabs button{font-size:16px;padding:7px 0 12px;border:0;background:none;color:#af9d83;width:auto;letter-spacing:.04em}
#friend-tabs button.active{color:#ffe4ab;box-shadow:inset 0 -2px #d8b379}
#friend-tabs small{margin-left:auto;color:#b1c8bf}
#friend-list{max-height:38vh;min-height:min(184px,25vh);overflow-y:auto}
#friend-list p{padding:26px 0;text-align:center}
.friend .portrait{flex:none;width:42px;height:42px;border:1px solid #866a44;background:#252121;color:#d9bc89;display:grid;place-items:center;font:22px serif;border-radius:50%}
.friend .who{overflow-wrap:anywhere}
.friend .who small{display:block}
#dialog .friend button[data-op=whisper]{color:#ffdb9f;border-color:#967649}
#dialog .friend button[data-ask]{color:#bf9985;border-color:transparent;background:none}
#dm-log{height:min(330px,41vh);overflow-y:auto;background:#0a0d116e;padding:14px;border:1px solid #463c30}
#dm-log>div{display:flex;flex-direction:column;align-items:flex-start;margin-bottom:14px}
#dm-log>div.mine{align-items:flex-end}
#dm-log small{color:#b7ab93;margin:0 4px 4px}
#dm-log span{background:#243237;color:#daeee9;padding:8px 14px;max-width:84%;border-radius:2px 12px 12px 12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
#dm-log .mine span{background:#3e3224;color:#f6e4bd;border-radius:12px 2px 12px 12px}
#dm-status{color:#9dd4c4}
#dialog .compose{align-items:center;gap:10px}
#dialog .compose button{flex:0 0 auto;width:auto;padding:9px 16px;font-size:15px}
#dialog .compose input{flex:auto}
@media(max-width:670px){.friend{flex-wrap:wrap}.friend .who{min-width:65%!important}#friend-tabs{gap:10px}}
.friend{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #ffffff14}
.friend .who{flex:1 1 auto;min-width:0;color:#e9dcc6;font-size:15px;line-height:1.4}
.friend .who b{font-weight:600;margin-right:6px}
.friend small{color:#9f9583;font-size:12.5px;white-space:normal}
.friend .on{color:#8fd3b6}
#dialog .friend button{flex:0 0 auto;width:auto;font-size:14px;padding:6px 10px}`
  document.head.append(css)
  const log=document.createElement('div');log.id='chatlog';log.hidden=true
  const line=document.createElement('input');line.id='chatline';line.maxLength=60;line.hidden=true
  line.enterKeyHint='send';line.placeholder=this.mobile?'世界聊天  ·  /p 队伍聊天':'说点什么，/p 开头发给队伍，Enter 发送';line.autocomplete='off'
  document.body.append(log,line)
  line.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.isComposing||e.keyCode===229)return
   if(e.key==='Enter'){e.preventDefault();this.sendChat(line.value)}
   else if(e.key==='Escape'){e.preventDefault();this.closeChat()}
  })
  line.addEventListener('blur',()=>{if(this.typing)setTimeout(()=>this.closeChat(),0)})
  setInterval(()=>this.fadeChat(),1000)
  document.addEventListener('visibilitychange',()=>this.readThread())
 }
 /** Invite any online character by name (friends can also be invited from O). */
 invitePlayer(){
  this.dialog('邀请组队','<p>邀请有效期 60 秒。</p><label>角色名<input id="invite-name" maxlength="8" autocomplete="off" spellcheck="false"></label>',()=>{
   const name=$('invite-name').value.trim()
   if(!name)return this.say('请输入角色名。')
   this.send({op:'party',act:'invite',name});this.closeModal()
  },'发送邀请')
 }
 /** Called for every server message; returns true when it was a social one. */
 social(m){
  if(!['chat','chatlog','friends','whisper','history','social','friendRequest','invite'].includes(m.type))return false
  this.socialSetup()
  switch(m.type){
  case 'chat':this.addChat(m);return true
  case 'chatlog':this.chatLog=[];for(const x of m.list||[])this.addChat(x,true);return true
  case 'friends':
   this.friendData=m
   this.friendAlerts=m.incoming.length+m.friends.reduce((sum,f)=>sum+f.unread,0)
   if(this.friendsOpen)this.renderFriends()
   return true
  case 'history':
   if(m.name===this.peer){this.thread=m.list;this.showThread()}
   return true
  case 'whisper':
   if(this.peer===m.name){
    if(m.mine){
     if($('dm-text').value===this.pendingText)$('dm-text').value=''
     this.pendingText=null;this.say('')
    }
    this.thread.push(m)
    if(this.thread.length>100)this.thread.shift()
    this.showThread()
   }else if(!m.mine)this.ui.notice('「'+m.name+'」发来私信 · 按 O 查看')
   return true
  case 'social':
   this.pendingText=null
   if(this.friendsOpen&&$('modal-msg'))this.say(m.text);else this.ui.notice(m.text)
   return true
  case 'friendRequest':
   this.addChat({sys:true,text:'「'+m.from+'」想加你为好友 · 按 O 处理',t:Date.now()})
   this.ui.notice('「'+m.from+'」想加你为好友 · 按 O 处理')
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
   :'<div data-at="'+m.at+'"'+(m.party?' class="pty"':'')+'>'+(m.party?'[队伍] ':'')+'<b>'+esc(m.from)+'</b>：'+esc(m.text)+'</div>').join('')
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
  const party=/^\/p\s/i.test(text)
  if(party)text=text.slice(3).trim()
  if(text)this.send({op:'chat',text,channel:party?'party':'world'})
  this.closeChat()
 }
 invited(m){this.ui.notice('「'+m.from+'」邀请你组队')}
 closeModal(){
  this.friendsOpen=false;clearInterval(this.friendTimer)
  this.peer=null;this.thread=[];this.pendingText=null
  super.closeModal()
 }
 friends(tab='list'){
  if(!this.online||!this.inWorld)return this.ui.notice('进入联机世界后才能使用好友')
  this.socialSetup()
  this.friendsOpen=true;this.friendTab=tab;this.peer=null;this.thread=[];this.pendingText=null
  this.dialog('好友与私信',
   '<div id="friend-tabs"><button type="button" id="my-friends">我的好友</button><button type="button" id="requests">好友申请</button><small></small></div>'+
   '<div id="friend-list"><p>正在读取…</p></div>'+
   '<div class="rows compose"><input id="friend-name" aria-label="好友账号" maxlength="16" autocomplete="off" spellcheck="false" placeholder="输入好友的注册账号"></div>',
   ()=>{
    const name=$('friend-name').value.trim()
    if(!name)return this.say('请输入朋友的注册账号。')
    this.send({op:'friendAdd',name});$('friend-name').value=''
    this.friendTab='requests'
   },'发送申请','关闭')
  $('friend-name').after($('accept'))
  $('cancel-modal').parentElement.hidden=true
  for(const [key,id] of [['list','my-friends'],['requests','requests']]){
   $(id).onclick=()=>{this.friendTab=key;this.say('');this.renderFriends()}
  }
  this.send({op:'friends'})
  clearInterval(this.friendTimer)
  this.friendTimer=setInterval(()=>{if(this.friendsOpen&&this.online)this.send({op:'friends'})},8000)
  if(this.friendData)this.renderFriends()
 }
 renderFriends(){
  const d=this.friendData
  if(!d)return
  if(this.peer){
   const f=d.friends.find(f=>f.name===this.peer)
   if(!f){this.friends();this.say('好友关系已解除，对话已关闭。');return}
   $('dm-status').textContent=presence(f,d.now)
   return
  }
  const box=$('friend-list');if(!box)return
  const mine=this.friendTab==='list',rows=[]
  const list=d.friends.slice().sort((a,b)=>Number(!!b.unread)-Number(!!a.unread)||b.online-a.online||b.lastSeen-a.lastSeen)
  $('my-friends').textContent='我的好友  '+list.filter(f=>f.online).length+' / '+list.length
  $('requests').textContent='好友申请  '+d.incoming.length+(d.outgoing.length?' · 已发 '+d.outgoing.length:'')
  $('my-friends').classList.toggle('active',mine)
  $('requests').classList.toggle('active',!mine)
  $('friend-tabs').querySelector('small').textContent='我的账号  '+d.account
  const btn=(op,name,text,ask=false)=>'<button type="button" data-op="'+op+'" data-name="'+esc(name)+'"'+(ask?' data-ask="1"':'')+'>'+text+'</button>'
  if(mine){
   for(const f of list){
    const face=f.online?'<img class="portrait" alt="" src="'+esc(link('face'+f.hero))+'">':'<span class="portrait">'+esc([...f.name][0])+'</span>'
    const info='<small class="'+(f.online?'on':'')+'">'+esc(presence(f,d.now))+'</small>'
    const actions=btn('whisper',f.name,'私信'+(f.unread?' · '+f.unread:''))+
     (f.online?btn('inspect',f.name,'查看装备'):'')+(f.online&&!f.mate?btn('invite',f.name,'邀请组队'):'')+
     btn('friendRemove',f.name,'删除',true)
    rows.push('<div class="friend">'+face+'<span class="who"><b>'+esc(f.name)+'</b>'+info+'</span>'+actions+'</div>')
   }
  }else{
   for(const n of d.incoming)rows.push('<div class="friend"><span class="who"><b>'+esc(n)+'</b> 想加你为好友</span>'+
    btn('friendAccept',n,'接受')+btn('friendRemove',n,'拒绝')+'</div>')
   for(const n of d.outgoing)rows.push('<div class="friend"><span class="who">'+esc(n)+' <small>等待对方通过</small></span>'+
    btn('friendRemove',n,'撤回')+'</div>')
  }
  const content=rows.join('')||'<p>'+(mine?'还没有好友。输入注册账号添加朋友，或在「好友申请」中接受邀请。':'暂无待处理的好友申请。')+'</p>'
  if(box.innerHTML!==content)box.innerHTML=content
  box.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const {op,name}=b.dataset
   if(b.dataset.ask&&b.textContent!=='确认删除'){
    b.textContent='确认删除';this.say('删除好友将同时清除双方的私信记录。');return
   }
   if(op==='whisper')return this.openThread(name)
   if(op==='inspect'){this.closeModal();this.send({op,name});return}
   if(op==='friendAccept')this.friendTab='list'
   this.say('');this.send({op,name})
  }
 }
 openThread(name){
  this.peer=name;this.thread=[];this.pendingText=null
  this.dialog('私信 · '+name,
   '<p id="dm-status"></p><div id="dm-log" role="log"><p>正在读取…</p></div>'+
   '<div class="rows compose"><input id="dm-text" maxlength="200" placeholder="输入私信" aria-label="私信内容" autocomplete="off"></div>'+
   (this.mobile?'':'<p>仅双方可在游戏中查看，离线也能留言。服务器保存最近 100 条。</p>'),
   ()=>{
    const text=$('dm-text').value
    if(this.rejoining||this.ws?.readyState!==1)return this.say('网络正在重连，请稍后再发。')
    if(!text.trim())return this.say('请输入私信内容。')
    if(this.pendingText)return
    this.pendingText=text;this.send({op:'whisper',name,text})
   },'发送','返回好友')
  $('dm-text').after($('accept'))
  $('cancel-modal').onclick=()=>this.friends()
  this.renderFriends()
  this.send({op:'history',name})
 }
 showThread(){
  const box=$('dm-log')
  if(!box)return
  box.innerHTML=this.thread.map(m=>'<div class="'+(m.mine?'mine':'')+'"><small>'+esc(m.mine?'我':this.peer)+' · '+stamp(m.t)+'</small><span>'+esc(m.text)+'</span></div>').join('')||'<p>还没有私信，打个招呼吧。</p>'
  box.scrollTop=box.scrollHeight
  this.readThread()
 }
 readThread(){
  if(!this.peer||document.hidden)return
  const last=this.thread.findLast(m=>!m.mine)
  if(last)this.send({op:'read',name:this.peer,id:last.id})
 }
}
