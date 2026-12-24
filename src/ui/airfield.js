/** 飞行挑战: the page behind 凌空 at 云冠港. Seven lines on the left (all six
 * courses together, then each one), the board of the picked line on the right,
 * and the flight itself, which opens over the game. Same page on phones and
 * desktops; a part of its own (build.mjs) that borrows from the first screen
 * through `kit` in rankdoor.js. */
import {english,either} from '../tongue.js'
import {COURSES,SKY_TOP,starsOf,skyLine} from '../sky.js'
const MEDAL=['#f3cd72','#d3d7de','#d79a68'],SHOW=5
const secs=cs=>(cs/100).toFixed(2)+' 秒'
const field={at:0,page:0,who:'',asked:0}

export function fieldPage(v,kit){
 const {ivory,antique,gold,dim,pale,jade,serif,ui,number,horiz,vert,trim,mark,star,dot,heroes,roleOf}=kit,a=v.app,p=v.profile,g=v.g
 const {x,y,w}=v.shell('飞行挑战','',1240,724)
 if(!a.online||!SKY_PAGE){
  v.image('skyfield',x+34,y+92,w-68,420);v.center('飞行挑战在联机时开放',x+w/2,y+566,30,antique,2)
  v.center('登录账号、进入联机后，再来找凌空。',x+w/2,y+614,23,pale,1,ui,500);return
 }
 if(field.who!==p.name){Object.assign(field,{at:0,page:0,who:p.name,asked:0});a.sky=null}
 const now=Date.now(),q=a.sky
 if(now-field.asked>(q?20000:4000)){field.asked=now;a.send({op:'sky',act:'board'})}
 v.text('乘 CoolFly Dream ST，飞六条航线',x+either(222,290),y+42,21,dim,'left',ui,500)
 const L=372,l=x+34,H=80
 for(let i=0;i<7;i++){
  const Y=y+92+i*(H+7),on=field.at===i,m=q?.mine[i],c=COURSES[i-1]
  v.action('course'+i,c?c.name:'总榜',l,Y,L,H,()=>{field.at=i;field.page=0})
  trim(g,l,Y,L,H,on?gold:'#4d4233',on?horiz(g,l,L,'#5b422b','#2b211a'):'#0d0f1399',5,on?1.8:1.1)
  v.text(c?c.name:'总榜',l+18,Y+27,26,on?gold:ivory,'left',serif,600,1)
  v.text(m?c?secs(m.v):skyLine(m.v):c?'还没有飞完':'六条航线合计',l+18,Y+58,20,m?pale:dim,'left',m?number:ui,500,0,L-150)
  if(m)v.text('第 '+m.rank+' 名',l+L-18,Y+58,21,m.rank<=SKY_TOP?jade:dim,'right',ui,600)
  if(c)for(let s=0,n=starsOf(i-1,m?.v);s<3;s++)star(g,l+L-28-(2-s)*30,Y+27,12,s<n?gold:'#4d4233')
 }
 v.divider(l+L+16,y+94,600)
 // The picture, what it is about, and the way in.
 const r=l+L+34,R=x+w-34-r,c=COURSES[field.at-1]
 g.save();g.beginPath();g.rect(r,y+92,R,196);g.clip();v.image('skyfield',r,y+92,R,196,'cover',.5,.82);g.restore()
 v.rect(r,y+92,R,196,horiz(g,r,R,'#080a0ee8','#080a0e26'));trim(g,r,y+92,R,196,'#6d5a40',null,5,1.3)
 v.text(c?c.name:'凌空',r+24,y+126,30,gold,'left',serif,600,2)
 const told=c?['全程 '+c.len+' 米，躲开障碍，限时冲线','三星 '+c.t[0]+' 秒  ·  二星 '+c.t[1]+' 秒  ·  一星 '+c.t[2]+' 秒']:['“飞机我调好了。海岸、红杉谷、','雪岭……你想先飞哪一条？”']
 told.forEach((s,i)=>v.text(s,r+24,y+174+i*36,23,ivory,'left',ui,500,0,R-280,true))
 v.text(c?'超过一星时间，本次不计成绩':'飞完的航线越多，总榜越靠前',r+24,y+262,21,antique,'left',ui,500,0,R-280,true)
 v.button('takeoff',c?'飞这条航线':'开始飞行',r+R-244,y+196,224,76,()=>launch(v,kit,c?field.at-1:null),true)
 // The board.
 const rows=q?.boards[field.at]||[],pages=Math.max(1,Math.ceil(rows.length/SHOW)),show=n=>c?secs(n):skyLine(n)
 field.page=Math.max(0,Math.min(field.page,pages-1))
 if(!rows.length){mark(g,'trophy',r+R/2,y+400,76,'#6d5a40',1);v.center(!q?'正在读取排行':c?'还没有人飞完这条航线':'还没有人上榜，来飞第一个',r+R/2,y+478,24,dim,1)}
 rows.slice(field.page*SHOW,(field.page+1)*SHOW).forEach((row,j)=>{
  const h=61,Y=y+298+j*(h+3),mid=Y+h/2+1,mine=row.name===p.name
  v.rect(r,Y,R,h,mine?horiz(g,r,R,'#3f6b5766','#3f6b571a'):j%2?'#ffffff06':'#ffffff0e')
  if(row.rank<=3){dot(g,r+32,mid-1,18,MEDAL[row.rank-1]);v.text(row.rank,r+32,mid,22,'#22180f','center',number,700)}
  else v.text(row.rank,r+32,mid,24,pale,'center',number,600)
  v.artIcon('face'+row.hero,r+68,Y+6,h-12,mine?jade:antique)
  v.action('flyer'+j,row.name,r,Y,R,h,()=>a.send({op:'rankPeek',name:row.name}))
  v.text(row.name,r+134,mid,25,mine?jade:ivory,'left',serif,600,.5,R*.3)
  v.text(heroes[row.hero-1]?.name+'  ·  '+roleOf(row.hero),r+R*.5,mid,21,antique,'left',ui,500,0,R*.24)
  v.text(show(row.v),r+R-18,mid,25,mine?jade:gold,'right',number,600)
 })
 const T=y+626,m=q?.mine[field.at],W=pages>1?R-316:R
 trim(g,r,T,W,68,'#6d8f7c','#1a2a2499',5,1.2)
 v.text('我的排名',r+20,T+35,23,antique)
 v.text(m?m.rank<=SKY_TOP?'第 '+m.rank+' 名':'前 '+SKY_TOP+' 名以外':'飞完一条就能上榜',r+136,T+35,25,m?jade:dim,'left',ui,600)
 if(m)v.text(show(m.v),r+W-18,T+35,25,ivory,'right',number,600)
 if(pages>1){
  v.button('flyPrev','‹',r+R-300,T,92,68,()=>field.page--,false,false,field.page>0)
  v.center((field.page+1)+' / '+pages,r+R-150,T+35,25,ivory,0,number)
  v.button('flyNext','›',r+R-92,T,92,68,()=>field.page++,false,false,field.page+1<pages)
 }
}

const CSS=`#sky{position:fixed;inset:0;z-index:4;background:#0b0e13;touch-action:none;user-select:none;-webkit-user-select:none}
#sky iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
#sky .wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;background:#0b0e13;color:#ead9b5;font:600 20px Cinzel,LonggeSerif,"Songti SC",serif;letter-spacing:.12em}
#sky .wait p{margin:0;font:inherit;letter-spacing:inherit;color:inherit}#sky .wait div{display:flex;gap:14px}
#sky .wait button{min-width:132px;min-height:50px;padding:0 22px;border:1px solid #8d7145;border-radius:3px;background:#2b1d18;color:#ead9b5;font:600 17px Cinzel,LonggeSerif,"Songti SC",serif;letter-spacing:.12em}`
/** Hands a result to the host until it answers; an answer lost on the way is
 * asked for again, and the host gives the same one (server.mjs fly). */
function report(a,run,heard){
 let left=12,beat=0
 const send=()=>{if(!a.rejoining){left--;a.send({op:'sky',act:'end',...run})}}
 const look=setInterval(()=>{
  const d=a.sky?.done,mine=d?.n===run.n
  if(mine||!a.online||!left){clearInterval(look);return heard(mine?d:{i:run.i,bad:true})}
  if(++beat%16===0)send()
 },250)
 send()
}
/** The flight over the game. The iPhone app stops any frame that loads an
 * address, so the page's text is fetched here and written into a frame that
 * never goes anywhere. */
function launch(v,kit,course){
 const a=v.app,u=a.ui,zone=a.frame?.zone
 if(a.watching||!a.online||a.rejoining)return
 a.watching=true;a.release?.();a.send({op:'sky',act:'open'});a.bells.enable(false)
 const box=document.createElement('section'),make=(tag,to,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;to.append(e);return e}
 box.id='sky';box.setAttribute('aria-label','飞行挑战');make('style',box,CSS)
 const frame=make('iframe',box);frame.title='飞行挑战'
 const wait=make('div',box);wait.className='wait';const line=make('p',wait,'凌空正在做起飞检查…'),keys=make('div',wait)
 make('button',keys,'返回').onclick=()=>leave()
 document.body.append(box)
 let over=false,ready=false,word='',tries=0
 const pad=()=>frame.contentWindow?.SKY_PAD
 const fit=()=>pad()?.safe(host.safe())
 const host=globalThis.CHIME_SKY={
  best:COURSES.map((_,i)=>a.sky?.mine[i+1]?.v||0),sound:a.settings.sound,course,
  safe(){const side=n=>Math.round((n||0)*u.scale);return {left:side(u.safeL),right:side(u.safeR)}},
  ready(){if(over)return;ready=true;wait.remove();try{frame.contentWindow.focus()}catch{}},
  leave:()=>leave(),
  start(i){if(over)return;host.n=Date.now();a.send({op:'sky',act:'start',i,n:host.n})},
  end(i,cs,cut){report(a,{i,cs,cut,n:host.n},d=>{if(!over)pad()?.result(d)})},
  buzz(kind){a.buzz.play(kind==='hit'?'hurt':'medium')}
 }
 const leave=text=>{
  if(over)return;over=true;clearInterval(watch);removeEventListener('keydown',keysDown,true);removeEventListener('resize',fit)
  // Phones keep few 3D pictures alive at a time: give this one back at once.
  try{pad()?.close()}catch{}
  frame.remove();box.remove();delete globalThis.CHIME_SKY
  a.queue=[];a.watching=false;a.bells.enable(a.settings.sound);field.asked=0;window.focus();if(text)u.notice(text)
 }
 const keysDown=e=>{e.stopPropagation();if(e.key==='Escape')leave()}
 addEventListener('keydown',keysDown,true);addEventListener('resize',fit)
 const watch=setInterval(()=>{
  // Nothing is drawn meanwhile: what happened in port is not worth keeping.
  a.queue=[]
  const f=a.frame
  if(!a.online||u.screen!=='play'||a.loading||a.modal||!f||f.zone!==zone||f.duel||f.me.dead)return leave(a.online?'飞行已结束':'连接中断，飞行已结束')
  if(!ready)return
  const ask=kit.requests(v,f)[0],say=a.rejoining?'连接断开，正在重新连接':f.prep&&!f.prep.ready.includes(f.id)?'队伍准备出发，请返回确认':ask?ask.text:''
  if(say!==word){word=say;say?pad()?.tell(say):pad()?.hush()}
 },400)
 const open=async()=>{
  const mine=++tries
  try{
   const r=await fetch(SKY_PAGE);if(!r.ok)throw new Error(r.status)
   const text=await r.text();if(over||mine!==tries)return
   const d=frame.contentDocument;d.open();globalThis.TONGUE?.dress(d);d.write(text);d.close();if(english())d.documentElement.lang='en'
  }catch(e){
   if(over)return
   console.warn('sky',e);line.textContent='没有打开，请检查网络后重试'
   const again=make('button',keys,'重试');again.onclick=()=>{again.remove();line.textContent='凌空正在做起飞检查…';open()}
  }
 }
 open()
}
