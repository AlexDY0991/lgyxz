/** 拿起宝石，点一下装备: a stone picked up stays in the hand, and every piece
 * touched after that takes one. The server decides; what it answers is played
 * on the piece itself (anvil-art.js, which arrives when the bag first opens). */
import {MAX_UP,SAFE_UP,upCost} from '../loot.js'
import {materials} from '../gear.js'
import {span} from '../tongue.js'
import {gold,ivory,jade,danger,dim,trim,ui,number,serif} from './base.js'
import {glowAt} from '../ink.js'

/** Seconds until the light, or the crack, tells how it went. */
export const LAND={bless:.36,soul:.78}
const tone={bless:'#ffd27a',soul:'#b48cff'}
let art=null,asked=false
const fetchArt=()=>{if(!asked){asked=true;import('./anvil-art.js').then(m=>art=m,()=>{asked=false})}}
const kit=v=>v.anvil??={held:'',sure:0,wait:0,play:[],spots:new Map(),from:{}}
export function stoneOrigin(v,k,x,y){kit(v).from[k]=[x,y]}
const still=(v,s)=>v.time<s.at+(v.app.settings.motion?LAND[s.stone]:.05)

/** The player's own bag, on a phone also reached from the character page. */
const own=v=>v.panel==='bag'||v.panel==='sheet'&&!v.peek
export const held=v=>{const a=v.anvil;if(a?.held&&!(v.profile?.[a.held]>0)&&!a.play.some(s=>still(v,s))&&v.time>a.wait)a.held='';return a?.held||''}
export const drop=v=>{if(v.anvil)v.anvil.held='',v.anvil.sure=0}
/** Until the stone has landed a piece still shows the steps it had. */
export const stepOf=(v,t)=>{const s=v.anvil?.play.findLast(s=>s.uid===t.uid);return s&&still(v,s)?s.was:t.up||0}

export function grab(v,k){
 const a=kit(v);fetchArt();a.sure=0
 if(a.held===k)a.held=''
 else if(v.profile[k]>0)a.held=k
 else v.notice(materials[k].name+'　'+materials[k].help,materials[k].icon)
}
/** Which stone the next step of a piece takes, '' at the top. */
export const wants=t=>{const at=t.up||0;return at>=MAX_UP?'':upCost(at+1)[0]?'bless':'soul'}
/** Puts the stone in the hand on a piece. False when there is none in it. */
export function use(v,t){
 const k=held(v),a=v.anvil;if(!k||!t)return false
 if(v.time<a.wait||a.play.some(s=>still(v,s)))return true
 const need=wants(t),at=t.up||0
 if(t.page!==0)v.notice('先把它放进背包')
 else if(!need)v.notice('已达最高强化')
 else if(need!==k)v.notice(need==='soul'?'+7 到 +9 要用灵魂之石':'+1 到 +6 用祝福之石',materials[need].icon)
 else if(at>SAFE_UP&&a.sure!==t.uid)a.sure=t.uid
 else strike(v,t)
 return true
}
export function strike(v,t){
 const a=kit(v);fetchArt();a.sure=0;a.wait=v.time+1.4
 v.gear({op:'upgrade',uid:t.uid,target:(t.up||0)+1})
}
/** What came of it, from the server. */
export function struck(v,m){
 const a=kit(v);a.wait=0
 if(!own(v)||!v.app.settings.motion&&!art)return v.notice(m.text)
 a.play.push({...m,at:v.time,said:false,seed:v.time*997%1e4|0});if(a.play.length>3)a.play.shift()
}

/** On a piece while a stone is in the hand: does it fit, and what are the odds. */
export function over(v,t,x,y,w,h=w){
 const n=Math.min(w,h),cx=x+w/2,cy=y+h/2
 if(!own(v)||!t||t.page!==0)return
 const a=kit(v),old=a.spots.get(t.uid),g=v.g
 if(!old||old.n<=n||old.frame!==v.time)a.spots.set(t.uid,{x:cx-n/2,y:cy-n/2,n,frame:v.time})
 const k=held(v);if(!k)return
 const fits=wants(t)===k
 if(!fits){g.save();g.globalAlpha=.62;v.rect(x,y,w,h,'#07070b');g.restore();return}
 const pulse=v.app.settings.motion?.5+.5*Math.sin(v.time*5):.7,sure=a.sure===t.uid
 g.save();g.globalCompositeOperation='lighter';glowAt(g,tone[k],cx,cy,n*.8,.16+.16*pulse);g.restore()
 trim(g,x-2,y-2,w+4,h+4,sure?danger:tone[k],null,5,sure?3.4:2+pulse)
 if(sure||k==='soul'){
  const size=Math.max(12,n*.2)
  v.rect(x+3,cy-n*.14,w-6,n*.3,'#0a0710d8');v.center(sure?'再点一下':upCost((t.up||0)+1)[2]+'%',cx,cy,size,sure?'#ffb3a0':'#e6d8ff',0,ui,700,n-10)
 }
}
/** A stone to pick up: its picture, its count. */
export function stone(v,k,x,y,w,h,note=''){
 const g=v.g,on=held(v)===k,n=v.profile[k]||0,m=materials[k],size=Math.min(h-12,68)
 kit(v).from[k]=[x+6+size/2,y+h/2]
 const hot=v.action('stone-'+k,m.name,x,y,w,h,()=>grab(v,k),{icon:m.icon,title:m.name,detail:m.help,note:'点宝石，再点装备'})
 trim(g,x,y,w,h,on?tone[k]:hot?'#a98a5c':'#54483a',on?tone[k]+'2b':'#0c0e13d0',5,on?2.6:1.2)
 if(on){g.save();g.globalCompositeOperation='lighter';glowAt(g,tone[k],...kit(v).from[k],size,.42);g.restore()}
 const small=w<130&&h>50,ix=small?x+(w-size)/2:x+6
 if(small)kit(v).from[k][0]=ix+size/2
 g.save();if(!n)g.globalAlpha*=.5
 v.artIcon(m.icon,ix,y+(h-size)/2,size)
 g.restore()
 if(small)return v.text(String(n),x+w-7,y+h-15,22,n?gold:danger,'right',number,700,0,w-10,true)
 const X=x+size+15,W=w-size-21
 if(note){
  v.text(m.name,X,y+h*.3,h*.25,on?tone[k]:ivory,'left',serif,600,0,W-4)
  v.text(note,X,y+h*.7,h*.22,dim,'left',ui,400,0,W-70);v.text(String(n),x+w-14,y+h*.7,h*.29,n?gold:danger,'right',number,700,0,64)
 }else v.text(String(n),x+w-10,y+h/2+1,h*.4,n?gold:dim,'right',number,700,0,W)
}
/** The line that says what is in the hand. */
export function inHand(v,x,y,w,size){
 const k=held(v);if(!k)return
 const a=v.anvil,t=a.sure&&v.profile.bag.find(t=>t.uid===a.sure)
 const text=t?'失败回到 +'+SAFE_UP+'。再点一次强化':'已拿起'+materials[k].name+'，点装备强化'
 v.rect(x,y-size,w,size*2,'#0a0910d9');v.center(text,x+w/2,y,size,t?'#ffb38f':tone[k],0,ui,500,w-20)
}
/** Last of all, over the page. */
export function play(v){
 const a=v.anvil;if(!a)return
 fetchArt()
 a.play=a.play.filter(s=>{
  const age=v.time-s.at,spot=a.spots.get(s.uid)
  if(!s.said&&!still(v,s)){s.said=true;v.notice(s.text)}
  if(age>2.1)return false
  if(art&&spot&&v.time-spot.frame<.2)art.draw(v,s,age,spot,a.from[s.stone])
  return true
 })
}
