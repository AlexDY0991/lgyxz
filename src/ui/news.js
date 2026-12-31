/** 公告: what is on and what is new. The words live in public/news.json, apart
 * from the game, so a new notice needs no change here. The board opens by
 * itself when an account signs in, unless put away for the day. */
import {english,either} from '../tongue.js'
import {serif,ui,gold,ivory,antique,dim,pale,horiz,vert,trim,score} from './base.js'

const key='longge.news'
export const today=(now=Date.now())=>new Date(now+288e5).toISOString().slice(0,10)
/** Notices to show on a Beijing date, events first; an event leaves by itself. */
export const current=(items,day=today())=>(Array.isArray(items)?items:[])
 .filter(n=>n?.id&&n.title&&n.text&&(!n.from||n.from<=day)&&(!n.until||n.until>=day))
 .sort((a,b)=>(b.kind==='活动')-(a.kind==='活动'))
const ids=list=>list.map(n=>n.id).join()
/** Put away for today, and nothing has been added since. */
export const quiet=list=>{try{return localStorage.getItem(key)===today()+' '+ids(list)}catch{return false}}
const hush=(list,on)=>{try{on?localStorage.setItem(key,today()+' '+ids(list)):localStorage.removeItem(key)}catch{}}
export async function fetchNews(){
 if(globalThis.CHIME_NEWS)return current(globalThis.CHIME_NEWS.items)
 const r=await fetch('/news.json',{cache:'no-cache'})
 return r.ok?current((await r.json()).items):[]
}
/** A notice carries its own English. */
const read=n=>n&&english()&&n.en?{...n,...n.en}:n
export function newsPanel(v){
 const list=(v.newsList||[]).map(read),pad=v.app.pad,k=pad?1:.76,W=pad?1200:912,H=pad?714:548,g=v.g
 const {x,y,w,h}=v.shell('公告','',W,H),n=list[v.newsAt]||list[0],top=y+(pad?98:90),foot=y+h-k*110
 if(!n){v.center('现在没有新公告',x+w/2,y+h/2,k*28,antique);return}
 // Five notices are closer together than four, and still end above the foot.
 const lw=k*318,shown=list.slice(0,5),row=Math.min(k*110,(foot-top-k*8)/shown.length-k*10),r=row/(k*110),X=x+k*34+lw+k*36,L=x+w-k*38-X
 shown.forEach((q,i)=>{
  const Y=top+i*(row+k*10),on=q===n,event=q.kind==='活动'
  const hot=v.action('news'+i,q.title,x+k*34,Y,lw,row,()=>{v.newsAt=i})
  trim(g,x+k*34,Y,lw,row,on?gold:hot?ivory:'#4d4233',on?horiz(g,x+k*34,lw,'#5b422b','#2b211a'):'#0d0f1399',6,on?1.8:1.1)
  trim(g,x+k*50,Y+k*18*r*r,k*either(62,84),k*30,event?'#e0604f':'#7d6a4b',event?'#6e1f1c':'#2a241c',4,1)
  v.center(either(q.kind,event?'Event':'Update'),x+k*either(81,92),Y+k*(18*r*r+16),k*either(20,15),event?'#ffd9c9':antique,0,ui,600,k*either(58,78))
  v.text(q.when||'',x+k*either(124,146),Y+k*(18*r*r+16),k*19,dim,'left',ui,500,0,lw-k*either(106,128))
  v.text(q.title,x+k*50,Y+k*(77*r+1-r),k*27,on?gold:ivory,'left',serif,600,1,lw-k*32)
 })
 let Y=top
 if(n.image){
  const ph=k*262;v.rect(X,Y,L,ph,'#12151b');v.image(n.image,X,Y,L,ph,'cover',.5,.5)
  v.rect(X,Y+ph-k*92,L,k*92,vert(g,Y+ph-k*92,k*92,'#0a0c1100','#0a0c11e6'));trim(g,X,Y,L,ph,'#8d7651',null,6,1.4)
  v.text(n.title,X+k*22,Y+ph-k*30,k*34,ivory,'left',serif,600,2,L-k*44,true);Y+=ph+k*36
 }else{v.text(n.title,X,Y+k*26,k*34,gold,'left',serif,600,2,L);score(g,X,Y+k*58,L);Y+=k*92}
 // A line that starts "名称：" gets its name in gold; one that starts "——" signs
 // the notice, on the right.
 const size=k*24,gap=k*37
 for(const s of n.text.split('\n')){
  if(Y>foot-k*14)break
  if(!s){Y+=gap*.45;continue}
  if(/^—/.test(s)){v.text(s.replace(/^—+ ?/,''),X+L,Y,size,antique,'right',serif,500,1);Y+=gap;continue}
  const m=s.match(either(/^([^：，。]{2,8})：(.+)$/,/^([^:,.]{2,14}): (.+)$/))
  if(m){v.text(m[1],X,Y,size,gold,'left',ui,600,0,k*128);Y+=v.para(m[2],X+k*138,Y,L-k*138,size,pale,gap,ui,2)+k*9}
  else Y+=v.para(s,X,Y,L,size,pale,gap,ui,4)
 }
 score(g,x+k*34,foot,w-k*72)
 const box=k*34,by=foot+k*54,off=quiet(list)
 const hot=v.action('newsQuiet','今天不再弹出',x+k*30,by-k*36,k*300,k*72,()=>hush(list,!off))
 trim(g,x+k*38,by-box/2,box,box,hot||off?gold:'#7d6a4b','#0d0f13',4,1.5)
 if(off){g.save();g.strokeStyle=gold;g.lineWidth=k*4;g.lineCap='round';g.beginPath();g.moveTo(x+k*46,by);g.lineTo(x+k*53,by+k*8);g.lineTo(x+k*65,by-k*9);g.stroke();g.restore()}
 v.text('今天不再弹出',x+k*86,by+1,k*23,off?gold:antique,'left',ui,500)
 v.button('newsOk','知道了',x+w-k*38-k*250,by-k*38,k*250,k*76,()=>v.back(),true)
}
