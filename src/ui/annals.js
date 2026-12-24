/** Pages of 《八钟志》: the popup when somebody tells one, and the handbook
 * tab that keeps them. One layout, sized for a thumb or a mouse. */
import {annals,page,known,pages,waiting,spot} from '../annals.js'
import {zones} from '../world.js'
import {serif,ui,number,gold,ivory,antique,jade,dim,pale,dust,horiz,vert,trim,score,emblem} from './base.js'

const digits='一二三四五六七八'
/** How many pages this hero had when the handbook was last opened, by device. */
const key='longge.annals'
const books=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
export const fresh=p=>p&&!p.trial?Math.max(0,pages(p)-(books()[p.name]||0)):0
export function markRead(p){
 const n=pages(p),b=books()
 if(b[p.name]===n)return
 b[p.name]=n;try{localStorage.setItem(key,JSON.stringify(b))}catch{}
}
const picture=(v,a,x,y,w,h)=>{
 v.rect(x,y,w,h,'#17130f');v.image('annal'+a.id,x,y,w,h,'cover',.5,.5);trim(v.g,x,y,w,h,'#8d7651',null,6,1.4)
}
/** Title, who said it, the plain summary. Returns where the text ended. */
function words(v,a,x,y,w,k){
 v.text(a.title,x,y,k*31,gold,'left',serif,600,2,w)
 v.text(a.by,x,y+k*38,k*21,antique,'left',ui,500,0,w)
 score(v.g,x,y+k*62,w)
 const end=y+k*102+v.para('“'+a.line+'”',x,y+k*102,w,k*26,ivory,k*42,serif,5)
 const tall=k*(66+31*v.lines(a.gist,w-k*40,k*23,ui,500).length)
 v.rect(x,end,w,tall,horiz(v.g,x,w,'#b9874640','#b987460c'));v.rect(x,end,4,tall,gold)
 v.text('也就是说',x+k*22,end+k*26,k*19,antique,'left',ui,600)
 v.para(a.gist,x+k*22,end+k*60,w-k*40,k*23,ivory,k*31,ui,3,500)
 return end+tall
}
/** Somebody has just told a page. */
export function toldPage(v,b){
 const a=page(b.page),pad=v.app.pad,k=pad?1:.76,W=pad?1020:800,H=pad?700:548
 const {x,y,w,h}=v.shell('八钟志','第'+digits[a.id-1]+'页',W,H),top=y+(pad?98:92),art=(h-(top-y)-k*34)
 picture(v,a,x+k*34,top,art*.66,art)
 const X=x+k*34+art*.66+k*36,L=x+w-k*38-X
 words(v,a,X,top+k*30,L,k)
 v.text('已经收进手册',X,y+h-k*78,k*20,dim)
 v.button('read','继续',x+w-k*38-k*240,y+h-k*118,k*240,k*84,()=>{v.back();if(b.then)v.app.service(b.then)},true)
}
/** The handbook tab: x, y, w, h is the free area right of (or below) the tabs. */
export function annalsTab(v,x,y,w,h){
 const p=v.profile,g=v.g,pad=v.app.pad,k=pad?1:.76,scout=v.app.scout
 if(!p){v.center('选好角色后，这里会记下你听来的事。',x+w/2,y+h/2,k*25,antique,0);return}
 markRead(p)
 const a=annals[v.entry]||annals[0],got=known(p,a),aw=h*.66,X=x+aw+k*36,L=w-aw-k*36,each=(L+k*8)/4,ch=k*62
 if(got)picture(v,a,x,y,aw,h)
 else{
  trim(g,x,y,aw,h,'#4d4233',vert(g,y,h,'#191714','#0d0f13'),6,1.3)
  emblem(g,x+aw/2,y+h*.42,k*1.6,.5);v.center('这一页还空着',x+aw/2,y+h*.68,k*25,dim,1)
 }
 annals.forEach((q,i)=>{
  const bx=X+i%4*each,by=y+(i>>2)*(ch+k*8),bw=each-k*8,on=q===a,have=known(p,q)
  v.action('annal'+i,q.title,bx,by,bw,ch,()=>v.entry=i)
  trim(g,bx,by,bw,ch,on?gold:'#4d4233',on?'#3a2d1f99':'#0a0d1299',5,on?2:1.1)
  v.center('第'+digits[i]+'页',bx+bw/2,by+ch/2+1,k*23,have?on?gold:ivory:dust,0,serif,600,bw-8)
 })
 const Y=y+2*(ch+k*8)+k*38
 if(got){
  words(v,a,X,Y,L,k)
  v.text('已找到 '+pages(p)+' / '+annals.length,X+L,Y,k*21,dim,'right',number,500)
  return
 }
 const shut=waiting(a,scout),z=zones[a.zone],here=v.frame?.zone===a.zone
 v.text(shut?'还没有开放':'在哪里能找到',X,Y,k*31,shut?dim:gold,'left',serif,600,2,L-k*130)
 v.text('已找到 '+pages(p)+' / '+annals.length,X+L,Y,k*21,dim,'right',number,500)
 score(g,X,Y+k*28,L)
 v.para(shut?a.id<8?'这一页在坠星群岛上。等云海退潮，那里开放以后就能找到。':'这一页被人撕走了，还没有人见过它。':a.where,X,Y+k*72,L,k*25,pale,k*40,ui,4)
 if(shut||!v.frame||!z)return
 const at=spot(a),ok=a.ready?a.ready(p):true
 v.button('annalGo',here?'带我过去':z.dungeon?'查看副本':'前往'+z.name,X+L-k*330,y+h-k*78,k*330,k*78,()=>{
  if(z.dungeon){v.open('party');v.partyAt=z.region;return}
  if(here&&at){v.close();v.app.send({op:'go',x:at.x,y:at.y,point:at.id})}
  else v.propose({op:'travel',zone:a.zone})
 },true,false,ok)
}
