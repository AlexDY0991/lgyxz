import {clamp,seedRng} from './core.js'
export const tau=2*Math.PI,PI=Math.PI,cos=Math.cos,sin=Math.sin
export const px=t=>clamp(t,0,1),out=t=>1-(1-t)**3
export const wrap=(v,m)=>(v%m+m)%m
export const GOLD='#ffda94',FIRE='#ff853b',MINT='#87f1d2',ICE='#aee9ff',LILAC='#d0b9ff'
const device=globalThis.navigator
export const appleTouch=/iPhone|iPod|iPad/.test(device?.userAgent)||device?.platform==='MacIntel'&&device.maxTouchPoints>1
export const textFace=appleTouch?'Cinzel,"PingFang SC",system-ui,sans-serif':'Cinzel,LonggeSerif,"Songti SC","STSong","SimSun",serif',uiFace='"PingFang SC","Microsoft YaHei",system-ui,sans-serif'
const colors=new Map(),mist=[]
export const shade=(c,a)=>c+Math.round(px(a)*255).toString(16).padStart(2,'0')
/** The ground is bright. Every warning first darkens the floor it lies on, so
 * its colour reads the same on snow, sand, autumn grass and night stone. */
export function sink(g,a=.3){g.fillStyle='rgba(16,6,22,'+a+')';g.fill('evenodd')}
/** A dark casing under a thin coloured outline (the path is already set). */
export function casing(g,c,w){g.strokeStyle='rgba(16,6,22,.72)';g.lineWidth=w+2.4;g.stroke();g.strokeStyle=c;g.lineWidth=w;g.stroke()}
export function makeCanvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function glow(c){
 if(!colors.has(c)){
  const sprite=makeCanvas(96),g=sprite.getContext('2d')
  const grad=g.createRadialGradient(48,48,.1,48,48,47)
  for(let [s,n] of [[0,.92],[.095,.77],[.24,.45],[.44,.25],[.68,.1],[.86,.03],[1,0]])grad.addColorStop(s,shade(c,n))
  g.fillStyle=grad;g.fillRect(0,0,96,96);colors.set(c,sprite)
 }
 return colors.get(c)
}
export function cloudLayer(i){
 if(mist[i])return mist[i]
 const r=seedRng(i*337+4),c=mist[i]=makeCanvas(380,190),ctx=c.getContext('2d')
 const g=glow(i===1?'#bd9375':i===2?'#665a52':'#abc3d0')
 for(let j=0;j<104;j++){
  const a=r()*tau,h=r()**.48,s=23+r()*73
  ctx.globalAlpha=.12+r()*.15
  ctx.drawImage(g,190+cos(a)*134*h-s*.5,94+sin(a)*47*h-s*.5,s,s)
 }
 return c
}
export function glowAt(g,c,x,y,r,a=1,h=r){
 if(a<=0||r<=0)return
 const old=g.globalAlpha
 g.globalAlpha=old*px(a)
 g.drawImage(glow(c),x-r,y-h,r*2,h*2)
 g.globalAlpha=old
}
export function path(g,arr,close=false){
 g.beginPath();g.moveTo(arr[0],arr[1])
 for(let i=2;i<arr.length;i+=2)g.lineTo(arr[i],arr[i+1])
 if(close)g.closePath()
}
export function line(g,arr,c,w=1){
 path(g,arr);g.strokeStyle=c;g.lineWidth=w;g.stroke()
}
export function poly(g,arr,c){
 path(g,arr,true);g.fillStyle=c;g.fill()
}
export function dot(g,x,y,r,c){
 if(r<.02)return
 g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()
}
export function arc(g,r,c,w=1,a=0,b=tau){
 if(r<.01)return
 g.beginPath();g.arc(0,0,r,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke()
}
export function star(g,x,y,r,c,a=0){
 g.save();g.translate(x,y);g.rotate(a)
 poly(g,[0,-r,r*.14,-r*.18,r*.76,0,r*.14,r*.18,0,r,-r*.14,r*.18,-r*.76,0,-r*.14,-r*.18],c)
 g.restore()
}
export function lozenge(g,x,y,r,c,fill){
 path(g,[x,y-r,x+r*.75,y,x,y+r,x-r*.75,y],true)
 if(fill){g.fillStyle=fill;g.fill()}
 g.strokeStyle=c;g.lineWidth=1;g.stroke()
}
export function rune(g,r,c,time,count=9){
 const w=clamp(r*.01,.66,1.6)
 arc(g,r,shade(c,.72),w)
 arc(g,r*.923,shade(c,.29),w*.72)
 g.save();g.rotate(time)
 for(let j=0;j<count;j++){
  let span=tau/count
  arc(g,r*.968,shade(c,.72),w*1.43,-span*.38,span*.26)
  if(j%2===0){
   const x=cos(span*.42)*r*.967,y=sin(span*.42)*r*.967
   lozenge(g,x,y,w*2.15,shade(c,.85),shade(c,.29))
   line(g,[r*.896,0,r*.956,0],shade(c,.66),w)
  }else line(g,[r*.91,0,r*1.028,0],shade(c,.45),w*.7)
  g.rotate(span)
 }
 g.restore()
}
