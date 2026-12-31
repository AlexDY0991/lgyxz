/** World and party chat, speech bubbles and the friends list (online only).
 *
 * Enter opens the chat line, Enter sends, Escape closes. O opens friends.
 * Lines starting with /p go to the party only. The server relays chat to
 * the world (or party) and keeps friendships per account.
 */
import {Door,copy} from './door.js'
import {heroes,link} from './core.js'
import {zones} from './world.js'
import {tr} from './tongue.js'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const HOLD=15000
function presence(f,now){
 if(f.online)return (zones[f.zone]?.name||'在线')+(f.mate?' · 队友':'')
 if(!f.lastSeen)return '离线'
 const min=Math.max(0,Math.floor((now-f.lastSeen)/60000))
 return min<1?'刚刚离线':'离线 '+(min<60?min+' 分钟':min<1440?Math.floor(min/60)+' 小时':Math.floor(min/1440)+' 天')
}
/** A round portrait; a letter stands in when the hero is unknown. */
const face=(hero,name,on)=>'<span class="ava'+(on?' on':'')+'">'+(hero?'<img alt="" src="'+esc(link('face'+hero))+'">':esc([...name][0]||'?'))+'</span>'
const btn=(op,data,text,cls='')=>'<button type="button" class="'+cls+'" data-op="'+op+'" '+Object.entries(data).map(([k,v])=>'data-'+k+'="'+esc(v)+'"').join(' ')+'>'+text+'</button>'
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
#chatlog .channel{color:#e4ba7d}
#chatlog .sys .channel{color:#90caa9}
#chatlog .pty .channel{color:#8bcaff}
#chatlog .mine b{color:#9ce9cc}
#chatlog .pty{color:#9fd0ff}
#chatlog.open{background:rgba(8,9,11,.55);border-radius:8px;padding:8px 10px}
#chatlog.open div{opacity:1!important}
#chatline{position:fixed;left:22px;bottom:112px;width:min(380px,46vw);z-index:6;font:14px system-ui,"PingFang SC","Microsoft YaHei",sans-serif;padding:7px 10px;border-radius:7px;border:1px solid #8d7350;background:rgba(12,12,13,.92);color:#f4e8d2;outline:none}
#chatlog b[data-id]{cursor:pointer}
#dialog.social{width:min(940px,96vw);height:min(600px,calc(var(--vh,100vh) - 24px));max-height:none;padding:0;gap:0;overflow:hidden;outline:0;grid-template:minmax(0,1fr)/minmax(230px,35%) minmax(0,1fr);background:linear-gradient(135deg,#171a1f,#0e1116 70%)}
.social #heading,.social>.rows{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);padding:0;border:0}
.social .close{z-index:2;right:8px;top:6px;min-height:44px;width:44px;padding:0;font-size:27px}
.social aside{display:flex;flex-direction:column;min-height:0;min-width:0;background:#0a0d12b8;border-right:1px solid #5d4a32}
#friend-tabs{display:flex;flex:none;border-bottom:1px solid #5d4a32}
#dialog #friend-tabs button{flex:1;position:relative;border:0;background:none;color:#a99a82;padding:0 2px;min-height:48px;font-size:16px;letter-spacing:.04em}
#dialog #friend-tabs button.active{color:#ffe4ab;background:linear-gradient(#c5934800,#c593482e);box-shadow:inset 0 -2px #e2b976}
.social .badge{display:inline-block;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:#d9573a;color:#fff;font:600 12px/19px system-ui,sans-serif;letter-spacing:0;text-align:center;box-sizing:border-box}
#friend-tabs .badge{position:absolute;right:6px;top:6px}
#friend-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}
#friend-list p{padding:26px 18px;text-align:center;font-size:14px}
#dialog .friend{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:60px;padding:7px 12px;border:0;border-bottom:1px solid #ffffff0f;background:none;text-align:left;letter-spacing:0;font:400 15px/1.35 system-ui,"PingFang SC",sans-serif;color:#eee0c8;filter:none}
#dialog .friend.active{background:linear-gradient(90deg,#8a633070,#8a633012);box-shadow:inset 3px 0 #e8bd77}
.friend.off{color:#a49a8a!important}
.social .ava{flex:none;position:relative;width:44px;height:44px;border-radius:50%;border:1.5px solid #6d5b42;background:#252121;color:#d9bc89;display:grid;place-items:center;font:20px serif}
.social .ava img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.social .off .ava img{filter:grayscale(.85) brightness(.68)}
.social .ava.on{border-color:#d9b06c}
.social .ava.on::after{content:"";position:absolute;right:-1px;bottom:1px;width:10px;height:10px;border-radius:50%;background:#5fd08f;border:2px solid #0d1015}
.friend .who{flex:1 1 auto;min-width:0}
.friend .who b{display:block;font-weight:600;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.friend .who b em{font:500 13px system-ui,sans-serif;color:#e3bd7c;margin-left:7px}
.friend .who small{display:block;font-size:12.5px;color:#9a9184;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.friend:not(.off) .who small{color:#8fcbb2}
#dialog .friend button,#dialog #dm-acts button{flex:none;width:auto;min-height:38px;padding:0 13px;font-size:14px;letter-spacing:.03em;border-radius:3px;white-space:nowrap}
#dialog .shut{width:100%;border:0;background:none;color:#a99a82;font:500 14px system-ui,"PingFang SC",sans-serif;letter-spacing:.03em;min-height:46px}
#player-tag{display:flex;white-space:nowrap;align-items:center;gap:8px;padding:0 10px;border-top:1px solid #5d4a32;color:#e6d1aa;font-size:14px}
#player-tag b{font:600 15px system-ui;font-variant-numeric:tabular-nums;user-select:text;-webkit-user-select:text}
#dialog #copy-id{flex:none;width:auto;margin-left:auto;min-height:39px;padding:0 4px;background:none;border:0;font-size:14px;color:#91d8c6}
#friend-add{flex:none;display:flex;gap:8px;padding:8px 10px;border-top:1px solid #5d4a32}
#friend-add input{flex:1;min-width:0}
#dialog #friend-add button{flex:none;width:auto;padding:0 14px;font-size:15px}
#friend-main{display:flex;flex-direction:column;min-height:0;min-width:0}
#dm-head{flex:none;display:flex;align-items:center;gap:10px;min-height:48px;padding:5px 58px 5px 14px;border-bottom:1px solid #5d4a32}
#dm-head .ava{width:36px;height:36px}
#dm-who{flex:1;min-width:0}
#dialog #copy-role{display:block;text-align:left;min-height:0;border:none;background:none;padding:7px 0;margin:-7px 0;max-width:100%;user-select:text;-webkit-user-select:text}
#dm-who b{display:block;font:600 16px/1.3 system-ui,"PingFang SC",sans-serif;color:#ffe9c2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dm-status{font-size:12.5px;line-height:1.3;color:#8fcbb2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dm-acts{display:flex;gap:7px}
#dm-mirror{display:flex;align-items:center;gap:8px;padding:5px 12px;background:#192527;color:#b4d9ce;font-size:13px;line-height:1.35}
#dm-mirror span{flex:1}
#dialog #dm-mirror button{flex:none;width:auto;font-size:14px;padding:0 10px;min-height:34px}
.key-open .social[data-typing=chat] #dm-mirror{display:none}
#dialog #dm-acts :is([data-ask],[data-op=care]){color:#c79a86;border-color:#5b4034;background:none}
#dm-log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:12px 16px;user-select:text;-webkit-user-select:text}
#dm-log>p{text-align:center;padding-top:24px}
#dm-log>div{display:flex;flex-direction:column;align-items:flex-start;margin-bottom:11px}
#dm-log>div.mine{align-items:flex-end}
#dm-log small{color:#958c7d;font-size:12px;margin:0 4px 3px}
#dm-log span{background:#23313a;color:#e0efec;padding:8px 13px;max-width:82%;border-radius:3px 13px 13px 13px;font-size:15px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
#dm-log .mine span{background:#5a4128;color:#ffefcf;border-radius:13px 3px 13px 13px}
#dm-compose{flex:none;display:flex;gap:8px;padding:8px 12px;border-top:1px solid #5d4a32;background:#0d1015}
#dm-compose input{flex:1}
#dialog.social #accept{flex:none;width:auto;min-width:78px;font-size:16px}
#friend-main.idle>*{display:none}
#friend-main.idle::after{content:attr(data-none);margin:auto;color:#8d8475;font-size:15px}
.social #modal-msg{position:absolute;z-index:3;left:50%;bottom:66px;transform:translateX(-50%);max-width:80%;padding:7px 16px;background:#20150ff2;border:1px solid #9a6a45;border-radius:4px;font-size:14px;text-align:center}
#dialog.invite{grid-template:minmax(0,1fr)/minmax(0,1fr);width:min(600px,96vw)}
.invite aside{border:0}
.invite #friend-tabs{padding-left:52px;padding-right:52px}
#dialog.invite #friend-tabs button.active{background:none;box-shadow:none;font-size:18px;letter-spacing:.14em}
.invite #friend-main{display:none}
@media(max-width:620px){#dialog.social{grid-template-columns:minmax(0,42%) minmax(0,1fr)}}@media(max-width:760px){#dm-acts [data-op=inspect]{display:none}}
.handheld #dialog.social{width:100%;height:calc(var(--vh) - 12px);max-height:none}
.handheld #dialog.invite{width:min(620px,100%)}
/* The keyboard leaves about a third of a phone screen: show only what is being typed into. */
.key-open .social[data-typing]{grid-template-columns:minmax(0,1fr)!important}
.key-open .social[data-typing=chat] :is(aside,#dm-head){display:none}
.key-open .social[data-typing=chat] #dm-log{padding-right:56px}
.key-open .social[data-typing=name] :is(#friend-main,#friend-tabs,#player-tag){display:none}
.key-open .social #modal-msg{bottom:58px}`
  document.head.append(css)
  const log=document.createElement('div');log.id='chatlog';log.hidden=true
  const line=document.createElement('input');line.id='chatline';line.maxLength=60;line.hidden=true
  line.enterKeyHint='send';line.placeholder=this.mobile?'世界聊天  ·  /p 队伍聊天':'说点什么，/p 开头发给队伍，Enter 发送';line.autocomplete='off'
  log.setAttribute('role','log')
  line.setAttribute('aria-label','聊天内容')
  if(this.mobile){
   const dock=document.createElement('section');dock.id='chatdock'
   const bar=document.createElement('div');bar.id='chatbar';bar.hidden=true
   // A tap instead of typing, for when there is a fight on. The tap that opens
   // the chat may end on a word: only a touch that began there counts.
   const quick=document.createElement('div');quick.id='chatquick';quick.hidden=true
   let held=null
   for(const word of ['集合','救我','开打','等一下','打得好','谢谢']){const b=document.createElement('button');b.type='button';b.textContent=word;b.onpointerdown=()=>{held=b};b.onclick=e=>{if(held===b||!e.detail)this.sendChat(tr(word));held=null};quick.append(b)}
   bar.innerHTML='<button id="chat-world">世界</button><button id="chat-party">队伍</button><button id="chat-send">发送</button><button id="chat-close" aria-label="收起聊天">×</button>'
   dock.append(log,quick,bar);document.body.append(dock)
   $('chat-send').before(line)
   for(const b of bar.querySelectorAll('button'))b.onpointerdown=e=>e.preventDefault()
   $('chat-world').onclick=()=>this.selectChannel(false)
   $('chat-party').onclick=()=>this.selectChannel(true)
   $('chat-send').onclick=()=>this.sendChat(line.value)
   $('chat-close').onclick=()=>this.closeChat()
   // A name in the open chat leads to that player's card.
   log.onclick=e=>{
    const b=e.target.closest('b[data-id]'),id=Number(b?.dataset.id),m=b&&this.chatLog.find(m=>m.id===id)
    if(!m||id===this.frame?.id)return
    this.closeChat();this.openCard({id,name:m.from,hero:m.hero})
   }
   dock.onclick=e=>{if(e.target===dock)this.closeChat()}
   const follow=()=>{
    if(this.typing&&this.followChat)log.scrollTop=log.scrollHeight
   }
   new ResizeObserver(follow).observe(log)
   log.onscroll=()=>{this.followChat=log.scrollHeight-log.clientHeight-log.scrollTop<12}
  }else document.body.append(log,line)
  line.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.isComposing||e.keyCode===229)return
   if(e.key==='Enter'){e.preventDefault();this.sendChat(line.value)}
   else if(e.key==='Escape'){e.preventDefault();this.closeChat()}
  })
  if(!this.mobile)line.addEventListener('blur',()=>{if(this.typing)setTimeout(()=>{if(this.typing&&document.activeElement!==line)this.closeChat()},0)})
  setInterval(()=>this.fadeChat(),250)
  document.addEventListener('visibilitychange',()=>this.readThread())
 }
 /** Heroes on this map who are neither me nor in my party. */
 nearby(){
  const f=this.frame
  return f?f.units.filter(u=>u.player&&!u.bot&&!u.away&&u.id!==f.id&&!f.peers.some(m=>m.id===u.id)):[]
 }
 personRow(u,actions,note='',on=true){
  return '<div class="friend'+(on?'':' off')+'">'+face(u.hero||u.kind,u.name,on)+'<span class="who"><b>'+esc(u.name)+(u.lv?'<em>'+u.lv+' 级</em>':'')+'</b><small>'+esc(note)+'</small></span>'+actions+'</div>'
 }
 /** Pick from the people around and the friends online, or type a name. */
 invitePlayer(){
  this.socialSetup()
  this.dialog('邀请组队','<aside><nav id="friend-tabs"><button type="button" class="active">邀请组队</button></nav><div id="friend-list"></div>'+
   '<div id="friend-add"><input id="invite-name" maxlength="8" autocomplete="off" spellcheck="false" aria-label="角色名" placeholder="输入角色名"></div></aside>',()=>{
   const name=$('invite-name').value.trim()
   if(!name)return this.say('请输入角色名。')
   this.send({op:'party',act:'invite',name});this.closeModal()
  },'邀请')
  $('dialog').className='social invite';delete $('dialog').dataset.typing;$('invite-name').after($('accept'))
  this.typingIn('invite-name','name')
  const box=$('friend-list'),near=this.nearby()
  const friends=(this.friendData?.friends||[]).filter(f=>f.online&&!f.mate&&!near.some(u=>u.id===f.id))
  box.innerHTML=near.map(u=>this.personRow(u,u.party?'<small>已有队伍</small>':btn('ask',{id:u.id},'邀请','go'),'同一张地图')).join('')+
   friends.map(f=>this.personRow({...f,name:f.role||f.name},btn('invite',{name:f.name},'邀请','go'),'好友 · '+presence(f,0))).join('')||
   '<p>附近没有可邀请的玩家，也没有在线好友。可在下方输入角色名邀请。</p>'
  box.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   this.send(b.dataset.op==='ask'?{op:'party',act:'invite',id:Number(b.dataset.id)}:{op:'invite',name:b.dataset.name})
   b.textContent='已邀请';b.disabled=true
  }
 }
 /** Tells the style sheet which field the phone keyboard is open for. */
 typingIn(id,kind){
  $(id).addEventListener('focus',()=>{$('dialog').dataset.typing=kind})
 }
 /** Called for every server message; returns true when it was a social one. */
 social(m){
  if(!['chat','chatlog','friends','whisper','history','social','friendRequest','invite','card','blocked'].includes(m.type))return false
  this.socialSetup()
  switch(m.type){
  case 'chat':this.addChat(m);return true
  case 'chatlog':this.chatLog=[];for(const x of m.list||[])this.addChat(x,true);this.renderChat();return true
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
   }else if(!m.mine)this.ui.notice('「'+m.name+'」发来私信'+(this.mobile?'':' · 按 O 查看'))
   return true
  case 'social':
   this.pendingText=null
   if(this.friendsOpen&&$('modal-msg'))this.say(m.text);else this.ui.notice(m.text)
   return true
  case 'friendRequest':
   this.addChat({sys:true,text:'「'+m.from+'」想加你为好友'+(this.mobile?'':' · 按 O 处理'),t:Date.now()})
   this.ui.notice('「'+m.from+'」想加你为好友'+(this.mobile?'':' · 按 O 处理'))
   return true
  case 'invite':this.invited(m);return true
  case 'blocked':
   this.chatLog=this.chatLog.filter(x=>x.id==null||x.id!==m.id);this.bubbles.delete(m.id);this.renderChat()
   return true
  case 'card':
   if(this.ui.card?.id===m.id)this.ui.card.info=m
   if(this.ui.partyPick===m.id)this.ui.partyInfo=m
   return true
  }
  return false
 }
 addChat(m,quiet=false){
  this.socialSetup()
  this.chatLog.push({...m,mine:!quiet&&m.id!=null&&m.id===this.frame?.id,at:quiet?Date.now()-HOLD+3000:Date.now()})
  if(this.chatLog.length>40)this.chatLog.shift()
  if(!m.sys&&m.id!=null&&!quiet)this.bubbles.set(m.id,{text:m.text,until:performance.now()+5200})
  if(!quiet&&!m.sys&&m.id!==this.frame?.me?.id)this.cue?.('tap')
  if(!quiet)this.renderChat()
 }
 renderChat(){
  const log=$('chatlog');if(!log)return
  log.hidden=!this.online
  const wasAt=log.scrollTop
  const count=this.mobile?(this.typing?40:2):8
  log.innerHTML=this.chatLog.slice(-count).map(m=>{
   const label=m.sys?'系统':m.party?'队伍':'世界'
   const cls=(m.sys?'sys':m.party?'pty':'')+(m.mine?' mine':'')
   const who=m.sys?'':'<b data-own'+(m.id!=null?' data-id="'+esc(m.id)+'"':'')+'>'+esc(m.from)+'</b>：'
   const pic=this.mobile&&this.typing&&!m.sys&&m.hero?'<img alt="" src="'+esc(link('face'+m.hero))+'">':''
   return '<div class="'+cls+'" data-at="'+m.at+'">'+pic+'<span class="channel">['+label+']</span> '+who+(m.sys?esc(m.text):'<span data-own>'+esc(m.text)+'</span>')+'</div>'
  }).join('')
  if(this.typing&&this.mobile)log.scrollTop=this.followChat?log.scrollHeight:wasAt
  this.fadeChat()
 }
 fadeChat(){
  const log=$('chatlog');if(!log)return
  log.hidden=!this.online||this.ui?.screen!=='play'||!!this.ui?.panel&&!this.typing
  const now=Date.now()
  for(const d of log.children)d.style.opacity=Math.max(0,Math.min(1,(HOLD-(now-Number(d.dataset.at)))/2000))
  if(this.engine)this.engine.detail.bubbles=this.bubbles
 }
 selectChannel(party){
  this.partyChat=party
  $('chat-world').setAttribute('aria-pressed',String(!party))
  $('chat-party').setAttribute('aria-pressed',String(party))
  const line=$('chatline')
  line.placeholder=party?'发送至队伍':'发送至世界'
 }
 openChat(){
  if(!this.online)return this.ui.notice('联机时才能聊天')
  this.socialSetup()
  this.release();this.typing=true;this.followChat=true
  const line=$('chatline');line.hidden=false
  if(this.mobile){
   $('chatdock').classList.add('active');$('chatbar').hidden=$('chatquick').hidden=false
   this.selectChannel(this.partyChat??!!this.frame?.party)
  }else{line.value='';line.focus()}
  $('chatlog').classList.add('open');this.renderChat()
 }
 closeChat(){
  const line=$('chatline');if(!line)return
  this.typing=false;line.hidden=true;line.blur()
  if(this.mobile){$('chatbar').hidden=$('chatquick').hidden=true;$('chatdock').classList.remove('active')}
  $('chatlog').classList.remove('open');this.renderChat()
  this.ui.canvas.focus({preventScroll:true})
 }
 sendChat(text){
  text=text.trim()
  const prefix=/^\/p\s/i.test(text)
  const party=prefix||this.partyChat
  if(prefix)text=text.slice(3).trim()
  if(!text){if(!this.mobile)this.closeChat();return}
  if(this.rejoining||this.ws?.readyState!==1||party&&!this.frame?.party){
   this.followChat=true
   this.addChat({sys:true,text:this.rejoining||this.ws?.readyState!==1?'连接中断，消息未发送。':'尚未组队，消息未发送。'})
   return
  }
  this.send({op:'chat',text,channel:party?'party':'world'})
  $('chatline').value=''
  this.closeChat()
 }
 invited(m){this.ui.notice('「'+m.from+'」邀请你组队')}
 closeModal(){
  this.dmResize?.disconnect()
  this.friendsOpen=false;clearInterval(this.friendTimer)
  this.peer=null;this.thread=[];this.pendingText=null
  super.closeModal()
 }
 /** Friends, requests and people nearby on the left, the conversation on the right. */
 friends(tab='list',peer=''){
  this.dmResize?.disconnect()
  if(!this.online||!this.inWorld)return this.ui.notice('进入联机世界后才能使用好友')
  this.socialSetup()
  this.friendsOpen=true;this.friendTab=tab;this.peer=null;this.thread=[];this.pendingText=null
  this.dialog('好友',
   '<aside><nav id="friend-tabs"><button type="button" id="my-friends"></button><button type="button" id="requests"></button><button type="button" id="around"></button></nav>'+
   '<div id="friend-list"><p>正在读取…</p></div>'+
   '<div id="player-tag" hidden>我的 ID<b data-own id="player-number"></b><button type="button" id="copy-id">复制</button></div>'+
   '<div id="friend-add"><input id="friend-name" aria-label="角色名、账号或 #ID" maxlength="16" autocomplete="off" spellcheck="false" placeholder="名字或 #ID"><button type="button" id="friend-send">加好友</button></div></aside>'+
   '<section id="friend-main" class="idle" data-none="选择一位好友开始聊天"><div id="dm-head"></div><div id="dm-mirror"></div><div id="dm-log" role="log"></div>'+
   '<div id="dm-compose"><input id="dm-text" maxlength="200" placeholder="输入私信" aria-label="私信内容" autocomplete="off"></div></section>',
   ()=>this.sendWhisper(),'发送','关闭')
  $('dialog').className='social';delete $('dialog').dataset.typing
  const text=$('dm-text'),add=$('friend-name')
  text.after($('accept'));text.enterKeyHint='send';add.enterKeyHint='send'
  this.typingIn('dm-text','chat');this.typingIn('friend-name','name')
  $('copy-id').onclick=()=>this.copyPlayer($('player-number').textContent)
  $('friend-send').onclick=()=>{
   const name=add.value.trim()
   if(!name)return this.say('请输入角色名、账号或带 # 的玩家 ID。')
   this.send({op:'friendAdd',name});add.value=''
   this.friendTab='requests';this.renderFriends()
  }
  add.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('friend-send').click()}}
  for(const [key,id] of [['list','my-friends'],['requests','requests'],['near','around']])
   $(id).onclick=()=>{this.friendTab=key;this.say('');this.renderFriends()}
  $('friend-list').onclick=$('dm-mirror').onclick=$('dm-head').onclick=e=>{const b=e.target.closest('[data-op]');if(b)this.friendAct(b)}
  this.dmResize??=new ResizeObserver(([e])=>{if(e.target.isConnected)e.target.scrollTop=e.target.scrollHeight})
  this.dmResize.observe($('dm-log'))
  this.send({op:'friends'})
  clearInterval(this.friendTimer)
  this.friendTimer=setInterval(()=>{if(this.friendsOpen&&this.online)this.send({op:'friends'})},8000)
  if(this.friendData)this.renderFriends()
  if(peer)this.openThread(peer)
 }
 async copyPlayer(value){
  if(!value)return
  const ok=await copy(value)
  if(this.friendsOpen)this.say(ok?'已复制':'请长按或选中文字复制')
 }
 friendAct(b){
  const {op,name,id}=b.dataset
  if(op==='copyRole')return this.copyPlayer(b.dataset.role)
  if(op==='mirror'){
   if(!b.dataset.revoke&&!b.dataset.sure){
    b.dataset.sure=1;b.textContent=tr('确认开放')
    $('dm-mirror').querySelector('span').textContent=tr('仅此好友可借用当前技能和属性，离线可用，撤销不影响已开局。')
    return
   }
   return this.send({op,name,act:b.dataset.revoke?'revoke':'share'})
  }
  if(b.dataset.ask&&!b.dataset.sure){
   b.dataset.sure=1;b.textContent='确认删除';this.say('删除好友将同时清除双方的私信记录。');return
  }
  this.say('')
  if(op==='whisper')return this.openThread(name)
  if(op==='blocked'||op==='list'){this.friendTab=op;return this.renderFriends()}
  if(op==='unblock')return this.send({op,row:Number(id)})
  if(op==='care')return this.guard('care',{account:name,name:b.dataset.role,friend:'friend'})
  if(op==='card'){
   const u=this.frame?.units.find(u=>u.id===Number(id))
   this.closeModal();if(u)this.openCard({id:u.id,name:u.name,hero:u.kind,lv:u.lv})
   return
  }
  if(op==='inspect'){this.closeModal();this.send({op,name});return}
  if(op==='near')return this.send({op:'party',act:'invite',id:Number(id)})
  if(op==='nearAdd'){this.send({op:'friendAdd',id:Number(id)});b.textContent='已申请';b.disabled=true;return}
  if(op==='friendAccept')this.friendTab='list'
  this.send({op,name})
 }
 renderFriends(){
  const d=this.friendData,box=$('friend-list')
  if(!d||!$('friend-main')||!box)return
  $('player-tag').hidden=!d.playerId
  $('player-number').textContent=d.playerId||''
  const list=d.friends.slice().sort((a,b)=>Number(!!b.unread)-Number(!!a.unread)||b.online-a.online||b.lastSeen-a.lastSeen)
  const near=this.nearby(),tab=this.friendTab,badge=n=>n?'<i class="badge">'+n+'</i>':''
  const label=(id,key,html)=>{const e=$(id);if(e.innerHTML!==html)e.innerHTML=html;e.classList.toggle('active',tab===key)}
  label('my-friends','list','好友 '+list.filter(f=>f.online).length+'/'+list.length)
  label('requests','requests','申请'+badge(d.incoming.length))
  label('around','near','附近 '+near.length)
  const role=n=>d.roles?.[n]||{}
  let html=''
  if(tab==='list')html=list.map(f=>'<button type="button" class="friend'+(f.online?'':' off')+(f.name===this.peer?' active':'')+'" data-op="whisper" data-name="'+esc(f.name)+'">'+
    face(f.hero,f.role||f.name,f.online)+'<span class="who"><b><span data-own>'+esc(f.role||f.name)+'</span>'+(f.lv?'<em>'+f.lv+' 级</em>':'')+'</b><small>'+esc((f.online?'在线 · ':'')+presence(f,d.now)+' · '+f.name)+'</small></span>'+badge(f.unread)+'</button>').join('')||
   '<p>还没有好友。可以从附近添加，也可以输入 #ID、角色名或账号。</p>'
  else if(tab==='blocked')html=btn('list',{},'‹ 返回好友','shut')+(d.blocked.map(b=>this.personRow(b,btn('unblock',{id:b.id},'解除'),'已屏蔽',false)).join('')||'<p>没有屏蔽任何人。</p>')
  else if(tab==='near')html=near.map(u=>this.personRow(u,btn('card',{id:u.id},'资料')+(d.friends.some(f=>f.id===u.id)?'':btn('nearAdd',{id:u.id},'加好友','go')),u.party?'已有队伍':'未组队')).join('')||
   '<p>这张地图上没有其他玩家。</p>'
  else html=d.incoming.map(n=>this.personRow({name:role(n).role||n,hero:role(n).hero},btn('friendRemove',{name:n},'拒绝')+btn('friendAccept',{name:n},'接受','go'),'账号 '+n+' · 想加你为好友')).join('')+
    d.outgoing.map(n=>this.personRow({name:role(n).role||n,hero:role(n).hero},btn('friendRemove',{name:n},'撤回'),'等待对方通过 · '+n)).join('')||
   '<p>暂无待处理的好友申请。</p>'
  if(tab==='list'&&d.blocked?.length)html+=btn('blocked',{},'已屏蔽的玩家  '+d.blocked.length+'  ›','shut')
  if(box.innerHTML!==html&&box.dataset.html!==html){box.innerHTML=html;box.dataset.html=html}
  this.renderPeer(d)
 }
 /** The header of the open conversation: who it is and what can be done. */
 renderPeer(d){
  if(!this.peer)return
  const f=d.friends.find(f=>f.name===this.peer)
  if(!f){
   this.peer=null;this.thread=[];$('friend-main').className='idle'
   this.say('好友关系已解除，对话已关闭。');return
  }
  const strip=$('dm-mirror')
  const status=f.sharing?'已开放镜像 · '+heroes[f.sharing-1].name:'可向这位好友开放 20 级角色的只读镜像。'
  const row='<span>'+esc(tr(status))+'</span>'+btn('mirror',{name:f.name,...(f.sharing?{revoke:1}:{})},tr(f.sharing?'撤销镜像':'开放镜像'))
  if(strip.dataset.html!==row){strip.dataset.html=row;strip.innerHTML=row}
  const head=$('dm-head')
  const html=face(f.hero,f.role||f.name,f.online)+'<div id="dm-who"><button type="button" id="copy-role" title="'+tr('复制名字')+'" aria-label="'+tr('复制名字')+'" data-op="copyRole" data-role="'+esc(f.role||f.name)+'"><b data-own>'+esc(f.role||f.name)+' ⧉</b></button><p id="dm-status">'+esc(presence(f,d.now))+'</p></div><div id="dm-acts">'+
   (f.online?btn('inspect',{name:f.name},'装备')+(f.mate?'':btn('invite',{name:f.name},'组队')):'')+btn('care',{name:f.name,role:f.role||f.name},'举报')+btn('friendRemove',{name:f.name,ask:1},'删除')+'</div>'
  if(head.dataset.html!==html){head.innerHTML=html;head.dataset.html=html}
 }
 openThread(name){
  if(this.peer===name)return
  this.peer=name;this.thread=[];this.pendingText=null
  $('friend-main').className='';$('dm-text').value=''
  $('dm-log').innerHTML='<p>正在读取…</p>'
  if(this.friendData)this.renderFriends()
  this.send({op:'history',name})
  if(!this.mobile)$('dm-text').focus()
 }
 sendWhisper(){
  const text=$('dm-text').value,name=this.peer
  if(!name)return
  if(this.rejoining||this.ws?.readyState!==1)return this.say('网络正在重连，请稍后再发。')
  if(!text.trim())return this.say('请输入私信内容。')
  if(this.pendingText)return
  this.pendingText=text;this.send({op:'whisper',name,text})
 }
 showThread(){
  const box=$('dm-log')
  if(!box)return
  box.innerHTML=this.thread.map(m=>'<div class="'+(m.mine?'mine':'')+'"><small>'+stamp(m.t)+'</small><span data-own>'+esc(m.text)+'</span></div>').join('')||'<p>还没有私信，打个招呼吧。</p>'
  box.scrollTop=box.scrollHeight
  this.readThread()
 }
 readThread(){
  if(!this.peer||document.hidden)return
  const last=this.thread.findLast(m=>!m.mine)
  if(last)this.send({op:'read',name:this.peer,id:last.id})
 }
}
