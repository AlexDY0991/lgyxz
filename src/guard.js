/** Dialogs that keep the place civil and the player in charge: blocking and
 * reporting someone, closing the account, and the rules to read. A part of its
 * own (build.mjs), downloaded when first opened. */
import {english} from './tongue.js'
import {REASONS} from './manners.js'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let styled
function style(){
 if(styled)return
 styled=document.createElement('style')
 styled.textContent=`
#dialog.care{width:min(620px,100%)}
.care .why{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#dialog.care .why button{font:500 15px system-ui,"PingFang SC",sans-serif;letter-spacing:.02em;min-height:42px;padding:0 6px;color:#d8c9ae;border-color:#5b4d38;background:#171a1f}
#dialog.care .why [aria-pressed=true]{color:#ffe9bd;border-color:#e0b46d;background:linear-gradient(#5c422a,#38261a)}
.care .too{display:flex;align-items:center;gap:10px;min-height:40px;font-size:15px;color:#e6d8bf;cursor:pointer}
#dialog.care .too input{flex:none;width:22px;height:22px;min-height:0;margin:0;accent-color:#c99a55}
.care p,.leave p{margin:0;font-size:14px;line-height:1.55}
#dialog .harm{color:#ffd9cc;border-color:#b5593f;background:linear-gradient(#6b2c20,#401a14)}
#dialog.paper{width:min(760px,100%);grid-auto-rows:auto}
.paper .sheet{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;max-height:calc(var(--vh,100vh) - 150px);padding-right:8px;font:14.5px/1.75 system-ui,"PingFang SC",sans-serif;color:#d8ccb6}
.paper .sheet h1{display:none}
.paper .sheet h2{font-size:17px;margin:20px 0 4px;color:#f0ddb6}
.paper .sheet p,.paper .sheet li{font-size:14.5px;line-height:1.75;margin:4px 0}
.paper .sheet ul{padding-left:20px;margin:4px 0}
.paper .sheet .date{color:#9b907c;font-size:13px}`
 document.head.append(styled)
}
/** 屏蔽 / 举报. `who` is a player card ({id}) or a friend ({account}). */
export function care(app,who){
 style()
 if(app.friendsOpen)app.closeModal()
 const to=who.account&&!who.id?{name:who.account}:{id:who.id},friend=who.friend==='friend'
 let why=-1
 app.dialog('举报「'+who.name+'」',
  '<div class="why">'+REASONS.map((r,i)=>'<button type="button" data-why="'+i+'" aria-pressed="false">'+r+'</button>').join('')+'</div>'+
  '<input id="care-note" maxlength="100" autocomplete="off" placeholder="补充说明（选填）" aria-label="补充说明">'+
  (who.blocked?'<p>你已屏蔽这位玩家。</p>':
   '<label class="too"><input type="checkbox" id="care-block" checked>同时屏蔽对方</label>'+
   '<p>屏蔽后不再看到对方的聊天，也不会收到对方的任何邀请。可在「好友」页解除。'+(friend?'<b>好友关系和私信记录会一并清除。</b>':'')+'</p>'),
  ()=>{
   if(why<0)return app.say('请选择举报原因。')
   app.send({op:'report',...to,why,note:$('care-note').value,block:!!$('care-block')?.checked});app.closeModal()
  },'提交举报',who.blocked?'解除屏蔽':'只屏蔽')
 const f=$('dialog');f.className='care'
 for(const b of f.querySelectorAll('[data-why]'))b.onclick=()=>{
  why=Number(b.dataset.why);app.say('')
  for(const o of f.querySelectorAll('[data-why]'))o.setAttribute('aria-pressed',String(o===b))
 }
 $('cancel-modal').onclick=()=>{app.send({op:who.blocked?'unblock':'block',...to});app.closeModal()}
}
/** 注销账号: what goes, the password, and the word itself. */
export function farewell(app,who){
 style()
 app.dialog('注销账号',
  '<p>账号「'+esc(who)+'」下的全部角色、装备、仓库、好友、私信和排行成绩将被永久删除，<b>无法恢复</b>。</p>'+
  '<p>月卡由 Apple 自动续订，注销账号不会取消。请先在“设置 → Apple 账户 → 订阅”里取消。</p>'+
  '<div class="rows"><label>当前密码<input id="bye-pass" type="password" maxlength="64" autocomplete="current-password"></label>'+
  '<label>输入「注销」二字确认<input id="bye-word" maxlength="6" autocomplete="off" spellcheck="false"></label></div>',
  async()=>{
   const pass=$('bye-pass').value
   if(!pass)return app.say('请输入当前密码。')
   if(!['注销','DELETE'].includes($('bye-word').value.trim().toUpperCase()))return app.say('请输入「注销」二字。')
   $('accept').disabled=true;app.say('正在注销…')
   const r=await app.post({op:'close',name:who,pass})
   if(!r.ok){if($('accept'))$('accept').disabled=false;return app.say(r.error)}
   app.setAccount(null,null)
   app.closeModal();app.ui.close();app.ui.notice('账号已注销，全部数据已删除')
  },'永久注销')
 $('dialog').className='leave';$('accept').classList.add('harm')
}
/** The privacy policy and the rules, inside the game: the iPhone shell opens
 * no other page. `back` returns to where the reader came from. */
export async function rules(app,back){
 style()
 let sheet=''
 try{
  const r=await fetch(english()?'/privacy-en':'/privacy');if(!r.ok)throw 0
  sheet=new DOMParser().parseFromString(await r.text(),'text/html').querySelector('main').innerHTML
 }catch{return app.say('没有打开，请检查网络后再试。')}
 app.dialog('隐私政策与社区守则','<div class="sheet" tabindex="0">'+sheet+'</div>',null,'','返回')
 $('dialog').className='paper'
 $('close-modal').onclick=$('cancel-modal').onclick=()=>{app.closeModal();back?.()}
}
