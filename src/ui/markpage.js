/** 钟印 on the screen: what the hero carries, and the choice of three. Drawn
 * over the world in the game's own canvas units. */
export {bossCard} from './bosscard.js'
import {BELLS,SLOTS,MARK_MAX,PEAL,readMark,replaced,ringing} from '../marks.js'
import {ivory,gold,dim,jade,serif,ui,number,vert,trim,score,timer} from './base.js'
import {glowAt,shade,star,lozenge,arc,dot,sin,tau} from '../ink.js'
const ease=t=>1-(1-Math.min(1,Math.max(0,t)))**3
const send=(v,i)=>()=>{v.app.cue?.('tap');v.app.send({op:'mark',i})}
/** A bell in its own light; a pair shows both. */
function bell(v,m,x,y,r,t){
 const g=v.g,pair=m.of?m.of.map(k=>BELLS[k]):[BELLS[m.bell]]
 pair.forEach((b,i)=>{
  const X=x+(pair.length>1?(i?1:-1)*r*.42:0),R=pair.length>1?r*.76:r
  glowAt(g,b.c,X,y,R*1.7,.42+.08*sin(t*2+i))
  g.save();g.beginPath();g.arc(X,y,R,0,tau);g.clip();v.image(b.icon,X-R,y-R,2*R,2*R);g.restore()
  g.save();g.translate(X,y);arc(g,R,shade(b.c,.95),2.4);arc(g,R+5,shade(b.c,.35),1.2);g.restore()
 })
}
const pips=(g,x,y,lv,c,k=7)=>{for(let i=0;i<MARK_MAX;i++)lozenge(g,x+(i-(MARK_MAX-1)/2)*k*2.7,y,k,i<lv?c:'#4a4550',i<lv?'#fff6':'#17151d')}
/** 连斩: how many in a row, how long is left to go on, how far to the bell. */
export function rushHud(v,f){
 const p=v.app.pad,g=v.g,now=v.time
 let r=v.rushAt
 if(f.rush){if(!r||f.rush.n!==r.n)r=v.rushAt={n:f.rush.n,at:now,left:f.rush.left};r.seen=now;r.left=f.rush.left}
 if(!r)return
 const gone=f.rush?0:(now-r.seen)/.7
 if(gone>=1){v.rushAt=null;return}
 const n=r.n,x=p?v.W-124:v.W-172,y=p?318:286,pop=Math.max(0,1-(now-r.at)/.22),big=n%10===0&&now-r.at<.9
 const c=n>=50?'#ff9a6a':n>=30?'#ffc46b':n>=10?'#ffe0a0':'#f3e8d4',k=1+.32*pop*pop+(big?.12:0)
 g.save();g.globalAlpha*=1-gone
 glowAt(g,c,x,y-8,p?62:52,.16+.3*pop)
 const foot=p?23:19;g.translate(x,y+foot);g.scale(k,k) // it grows upward, away from its word
 v.text(String(n),0,-foot,p?50:42,c,'center',number,700,0,160,true);g.restore()
 g.save();g.globalAlpha*=1-gone
 v.text(big?'钟鸣':'连斩',x,y+(p?33:26),p?19:14.5,big?gold:ivory,'center',serif,600,3,130,true)
 // Ten beads: the tenth is the bell.
 const lit=n%10||(big?10:0),w=p?11.5:9.6
 for(let i=0;i<10;i++)i===9?star(g,x+4.5*w,y+(p?53:42),i<lit?7:5,i<lit?gold:'#6b6170'):dot(g,x+(i-4.5)*w,y+(p?53:42),2.6,i<lit?c:'#5a5262')
 const part=f.rush?r.left/5:0;v.rect(x-w*5,y+(p?63:52),w*10*Math.max(0,part),2,shade(c,.8))
 g.restore()
}
let key='',from=0
export function markHud(v,f){
 const m=f.marks,p=v.app.pad
 if(!m.offer){key='';v.markLater=false;carried(v,f);return}
 const now=v.time,id=m.offer.map(c=>c.id+c.lv).join()
 if(id!==key){key=id;from=now;v.markLater=false;v.app.cue?.('bell')}
 // The bells already carried stay out from under the cards.
 if(v.markLater){
  carried(v,f)
  const w=p?236:190,h=p?64:40
  v.button('markOpen','选钟印 · '+m.left,v.W/2-w/2,p?96:78,w,h,()=>{v.markLater=false},true);return
 }
 choose(v,f,now-from)
}
function choose(v,f,age){
 const m=f.marks,g=v.g,W=v.W,H=v.H,mid=W/2,p=v.app.pad,open=ease(age*3.2)
 const alone=!f.peers?.some(q=>q.id!==f.id&&!q.bot&&q.same)
 v.action('markShade','',0,0,W,H,()=>{})
 g.save();g.globalAlpha=open;v.rect(0,0,W,H,vert(g,0,H,'#07070ed9','#0a0914c4','#07070ee6'));g.restore()
 const cw=p?330:286,ch=p?430:396,gap=p?34:28,X0=mid-(3*cw+2*gap)/2,Y=H/2-ch/2+(p?34:30)
 // Rings of sound spread from the middle while the cards arrive.
 g.save();g.translate(mid,Y+ch*.36);for(let i=0;i<3;i++){const r=(age*150+i*170)%620;arc(g,r,shade('#ffe6b4',.16*(1-r/620)),2)}g.restore()
 v.text(f.zone&&m.n===0?'钟声回应了你':'又一道钟声',mid,Y-88,p?25:20,'#cdbb95','center',ui,500,4,500,true)
 v.text('选一道钟印',mid,Y-48,p?42:36,gold,'center',serif,700,7,600,true)
 score(g,mid-230,Y-20,460,gold)
 m.offer.forEach((c,i)=>{
  const q=readMark(c.id),a=ease((age-.08-.09*i)*3),x=X0+i*(cw+gap),y=Y+46*(1-a)
  if(a<=0)return
  const on=v.action('mark'+i,q.name,x,Y,cw,ch,send(v,i)),old=replaced(m,c.id),was=m.have[c.id]||0,duo=!!q.duo
  g.save();g.globalAlpha=a;if(on){g.translate(x+cw/2,y+ch/2);g.scale(1.025,1.025);g.translate(-x-cw/2,-y-ch/2)}
  g.save();g.shadowColor=shade(q.c,on?.75:.35);g.shadowBlur=on?34:18;trim(g,x,y,cw,ch,null,'#14131c',12);g.restore()
  trim(g,x,y,cw,ch,duo?'#ffeab8':on?q.c:shade(q.c,.62),vert(g,y,ch,shade(q.c,.30),'#1a1824','#0f0e16'),12,on||duo?3:1.8)
  trim(g,x+6,y+6,cw-12,ch-12,shade(q.c,.22),null,9,1)
  const cy=y+(p?92:86),R=p?62:56
  bell(v,q,x+cw/2,cy,R,v.time+i)
  const tag=duo?'双钟合鸣':BELLS[q.bell].name+' · '+SLOTS[q.slot]
  v.text(tag,x+cw/2,cy+R+27,p?21:17,q.c,'center',ui,600,1.5,cw-30,true)
  v.text(q.name,x+cw/2,cy+R+62,p?36:31,ivory,'center',serif,700,5,cw-30,true)
  if(!duo)pips(g,x+cw/2,cy+R+93,c.lv,q.c)
  else star(g,x+cw/2,cy+R+93,9,'#fff0c0')
  const rows=v.lines(q.text(c.lv),cw-44,p?23:18.5,ui,500).slice(0,4),lh=p?31:26
  rows.forEach((t,j)=>v.text(t,x+cw/2,cy+R+(p?130:126)+j*lh,p?23:18.5,'#e9e4f2','center',ui,500,0,cw-36))
  const foot=was?'升级  '+was+' → '+c.lv+' 级':old?'换下「'+readMark(old).name+'」':''
  const count=duo?0:ringing(m,q.bell)+(was?0:1)-(old.startsWith(q.bell+'.')?1:0),full=count>=PEAL&&m.peal!==q.bell
  if(!duo&&count>1&&m.peal!==q.bell)v.text(full?'集齐满钟！':BELLS[q.bell].name+' '+count+' / '+PEAL,x+cw/2,y+ch-(foot?p?56:48:p?26:22),p?20:16,full?gold:shade(q.c,.8),'center',ui,600,.5,cw-30,true)
  if(foot)v.text(foot,x+cw/2,y+ch-(p?26:22),p?20:16,was?jade:'#ffb48a','center',ui,600,.5,cw-30,true)
  if(!p){dot(g,x+24,y+24,13,'#0b0a12');v.text(String(i+1),x+24,y+25,16,gold,'center',number,700,0,20)}
  g.restore()
 })
 const by=Y+ch+(p?16:20),bh=p?60:42
 if(m.again)v.button('markAgain','重抽一次'+(p?'':'  T'),mid-(alone?115:240),by,230,bh,send(v,'again'))
 if(!alone)v.button('markLater','先打怪，等会儿选',mid+(m.again?10:-115),by,230,bh,()=>{v.markLater=true})
 if(m.left<999)v.text(alone?'时间停住了 · '+m.left+' 秒后自动选':m.left+' 秒后自动选',mid,by+bh+(p?24:26),p?20:15.5,dim,'center',ui,400,.5,460,true)
}
/** A row of small bells: the five places, pairs after them. */
function carried(v,f){
 const m=f.marks,ids=Object.keys(m.have).sort((a,b)=>Object.keys(SLOTS).indexOf(a.split('.')[1])-Object.keys(SLOTS).indexOf(b.split('.')[1])).concat(m.duo.map(k=>'duo.'+k))
 if(!ids.length||f.boss&&v.app.pad&&f.trial)return
 const g=v.g,p=v.app.pad,z=p?44:34,gap=p?7:6,w=ids.length*(z+gap)-gap
 const {x:left,y:top}=v.markAt||{x:v.W-46-w,y:f.pk?.wild?262:244},x0=v.markAt?left:left
 ids.forEach((id,i)=>{
  const q=readMark(id),x=x0+i*(z+gap),lv=m.have[id]||0,r=z/2,c=q.c
  v.action('own'+id,q.name,x,top,z,z+6,()=>{v.markTip=v.markTip===id?'':id},{title:q.name+(lv?' · '+lv+' 级':''),line:q.duo?'双钟合鸣':BELLS[q.bell].name+' · '+SLOTS[q.slot],detail:q.text(lv)})
  g.save();g.beginPath();g.arc(x+r,top+r,r,0,tau);g.clip();v.rect(x,top,z,z,'#0d0d15');v.image(q.duo?BELLS[q.of[0]].icon:q.icon,x,top,z,z);g.restore()
  g.save();g.translate(x+r,top+r);arc(g,r,m.peal&&m.peal===q.bell?shade(c,.7+.3*sin(v.time*4)):shade(c,.75),m.peal===q.bell?3:1.6);g.restore()
  for(let k=0;k<lv;k++)dot(g,x+r+(k-(lv-1)/2)*7,top+z+5,2.4,c)
  if(q.duo)star(g,x+r,top+z+5,4,'#fff0c0')
 })
 if(m.fades)v.text('钟印还剩 '+timer(m.fades),x0+w,top+z+24,p?18:13,dim,'right',ui,400,.3,220,true)
}
