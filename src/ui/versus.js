/** Duels on screen: the bar over a running duel with its countdown, and the
 * verdict when it ends. The arena page and everything three against three
 * needs (colosseum.js) is a part of its own that arrives when first opened. */
import {clamp,heroes} from '../core.js'
import {arc,dot,lozenge,glowAt} from '../ink.js'
import {TRIO_OPEN} from '../arena.js'
import {trim,vert,horiz,score,mark,ivory,antique,gold,jade,danger,pale,dim,serif,ui,number,timer} from './base.js'

const ask=(v,id,kind)=>v.app.send({op:'duel',act:'ask',id,kind})
/** Whether 3v3 shows for this player: opened, or a look round offline. */
const trioOn=v=>TRIO_OPEN||!!v.app.scout&&!v.app.online
const kit=v=>({clamp,heroes,arc,dot,lozenge,glowAt,trim,vert,horiz,score,mark,ivory,antique,gold,jade,danger,pale,dim,serif,ui,number,timer,ask,trioOn:trioOn(v)})
let part,state=''
function summon(){
 if(!state){state='正在打开…';import('./colosseum.js').then(m=>{part=m},()=>{state='没有打开，请检查网络'})}
 return part
}
export function arenaDoor(v){
 const m=summon()
 // Offline the game itself needs the rules of 3v3 too; the server has them.
 if(m){v.app.world?.duels.join(m.trio);return m.arenaPage(v,kit(v))}
 const {x,y,w}=v.shell('竞技场','',1180,690)
 v.center(state,x+w/2,y+330,26,antique,1)
 if(state[0]==='没')v.button('arenaRetry','重试',x+w/2-110,y+380,220,72,()=>state='',true)
}
/** The two actions on another player's card. */
export function duelDeeds(v,who,here){
 const f=v.frame,town=f.zone===8,fighting=!!here?.duel||!!f.duel
 return [['whoSpar',here?.duel?'正在比试':town?'切磋':'切磋 · 需在主城',()=>ask(v,who.id,'spar'),!!here&&town&&!fighting],
  ['whoArena','竞技场',()=>ask(v,who.id,'arena'),!fighting]]
}

function side(v,q,x,y,w,right,c,k){
 const g=v.g,ratio=clamp(q.hp/q.mhp,0,1),h=20*k,r=33*k,face=right?x+w-r:x+r,bx=right?x:x+2*r+8,bw=w-2*r-8
 v.rect(bx-2,y-2,bw+4,h+4,'#090a0de8')
 const len=bw*ratio
 v.rect(right?bx:bx+bw-len,y,len,h,vert(g,y,h,c[0],c[1]))
 v.rect(right?bx:bx+bw-len,y+2,len,h*.24,'#ffffff30')
 if(q.shield)v.rect(right?bx:bx+bw-bw*Math.min(1,q.shield/q.mhp),y+h+2,bw*Math.min(1,q.shield/q.mhp),5*k,'#8cdafa')
 dot(g,face,y+h/2,r+3,'#0c0d11f2')
 g.save();g.beginPath();g.arc(face,y+h/2,r-2,0,7);g.clip();v.image('face'+q.hero,face-r,y+h/2-r,2*r,2*r);g.restore()
 g.save();g.translate(face,y+h/2);arc(g,r,c[0],2.4);g.restore()
 v.text(q.name+(q.away?' · 断线':''),right?bx+bw-4:bx+4,y+h+20*k,22*k,ivory,right?'right':'left',serif,600,0,bw*.62,true)
 v.text(Math.ceil(ratio*100)+'%',right?bx+6:bx+bw-6,y+h/2+1,16*k,'#fff6e3',right?'left':'right',number,600,0,60,true)
}
/** Drawn over the world while a duel runs. Returns true while it does. */
export function versusBar(v,f){
 const d=f.duel
 if(!d)return false
 if(d.trio){summon()?.trioBar(v,f,kit(v));return true}
 const g=v.g,w=v.W,h=v.H,pad=v.app.pad,k=pad?1:.82,mid=w/2,each=(pad?Math.min(330,w/2-430):300),y=30,t=f.t
 glowAt(g,'#040507',mid,40,each+120,.8,120)
 side(v,{...f.me,name:f.me.name,hero:f.me.model,shield:f.me.shield||0},mid-62*k-each,y,each,false,['#74d6cb','#23727b'],k)
 side(v,d.foe,mid+62*k,y,each,true,['#f28a66','#a02c2b'],k)
 const left=d.phase==='ready'?d.end-d.start:Math.max(0,d.end-t),late=d.phase==='fight'&&left<=30
 trim(g,mid-52*k,y-10*k,104*k,44*k,'#a98753','#11151bf4',5,1.4)
 v.center(timer(Math.ceil(left)),mid,y+13*k,25*k,late?danger:ivory,.5,number,600)
 v.text(d.kind==='arena'?'竞技场':'切磋',mid,y+52*k,19*k,gold,'center',ui,600,1,140,true)
 if(d.phase==='fight'&&t-d.start>60&&t-d.start<66)v.text('伤害逐渐提高，治疗逐渐减弱',mid,y+90,21,gold,'center',ui,600,0,520,true)
 if(d.phase!=='over'){
  const bw=pad?118:84,bh=pad?66:36,bx=pad?v.safeL+28:26,by=pad?24:112
  v.button('yield','认输',bx,by,bw,bh,()=>v.ask('认输','这场比试会算你输。',()=>{v.close();v.app.send({op:'duel',act:'yield'})},'认输'))
 }
 const n=d.start-t
 if(d.phase==='ready'||n>-.9){
  const go=d.phase!=='ready'||n<=0,str=go?'开始':String(Math.ceil(n)),part=go?clamp(-n/.9,0,1):1-(n%1||1),size=(go?96:128)*(1.25-.25*Math.min(1,part*4))
  g.save();g.globalAlpha=go?1-part:clamp((1-part)*2.2,.15,1)
  glowAt(g,'#0a0806',mid,h*.36,210,.8,150)
  v.center(str,mid,h*.36,size,go?gold:ivory,go?14:0,serif,700);g.restore()
 }
 return true
}
/** 胜利 / 落败, for a few seconds wherever the hero is by then. */
export function verdict(v){
 const m=v.duelEnd
 if(!m)return
 if(m.mode==='trio'){if(!v.frame.duel)v.duelEnd=null;return}
 const t=v.time-m.at,life=4.6
 if(t>life){v.duelEnd=null;return}
 const g=v.g,w=v.W,y=v.H*.34,c=m.win?gold:m.win===null?pale:'#c9b9b0',k=1+.35*Math.max(0,1-t*5)
 g.save();g.globalAlpha=clamp(Math.min(t*6,(life-t)*2),0,1)
 v.rect(0,y-92,w,184,horiz(g,0,w,'#08080b00','#08080bd8','#08080bee','#08080bd8','#08080b00'))
 for(const Y of [y-92,y+90])v.rect(w*.16,Y,w*.68,2,horiz(g,w*.16,w*.68,'#0000',m.win?'#e9c070':'#8a7a66','#0000'))
 if(m.win)glowAt(g,'#e9a94e',w/2,y-18,250,.42,90)
 v.center(m.win?'胜利':m.win===null?'平局':'落败',w/2,y-24,78*k,c,18,serif,700)
 const facts=[(m.win?'击败 ':m.win===null?'战平 ':'不敌 ')+m.name,m.why,'用时 '+m.secs+' 秒',m.win?'剩余生命 '+m.left+'%':''].filter(Boolean).join('   ·   ')
 v.text(facts,w/2,y+48,24,ivory,'center',ui,500,.5,w*.62,true)
 g.restore()
}
/** A reminder that matchmaking goes on while playing. */
export const waits=f=>f.queue!==undefined||!!f.trio
export function waitingPill(v,f,x,y){
 if(!waits(f)||f.duel)return
 const q=f.trio,w=q?300:240
 if(q)summon()
 v.button('arenaWait',(q?'3v3 匹配中  '+q.found+' / 6 人  ':'竞技场匹配中  ')+timer(q?q.wait:f.queue),x-w/2,y,w,v.app.pad?58:34,()=>v.open('arena'),true)
}
