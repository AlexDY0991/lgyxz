import {Engine,W,H} from './engine.js'
import {shots,assets,post,LENGTH} from './shots.js'
let e,cv
window.LENGTH=LENGTH
window.open_=async(scale,times)=>{
 cv=document.getElementById('c');e=new Engine(cv,{scale})
 const range=times.at(-1)==='range',use=shots.filter(s=>range?s.at<times[1]&&s.at+s.len>times[0]:times.some(t=>t>=s.at&&t<s.at+s.len))
 await Promise.all(['100px Brush','40px Song','40px SongB','40px Cinzel'].map(f=>document.fonts.load(f,'龙A')))
 const want=new Map();for(const s of use)for(const n of [].concat(typeof s.need==='function'?s.need():s.need||[]))for(const [k,u,o] of assets(n))want.set(k,[u,o])
 await Promise.all([...want].map(([k,[u,o]])=>e.load(k,u,o).catch(()=>{throw Error('cannot load '+u)})))
 for(const s of use)await s.open?.(e)
}
const draw=(s,t,target)=>{e.clear(target);s.draw(e,t-s.at,t,target)}
window.shoot=async(t,q)=>{
 const on=shots.filter(s=>t>=s.at&&t<s.at+s.len);if(!on.length)on.push(shots.at(-1))
 for(const s of on)await s.ready?.(e,t-s.at)
 const n=Math.max(...on.map(s=>typeof s.sub==='function'?s.sub(t-s.at):s.sub||1))
 e.clear(e.sum)
 for(let i=0;i<n;i++){
  const u=t+i/n*.6/30
  draw(on[0],u,e.A)
  for(const s of on.slice(1)){const k=s.mix?s.mix(u-s.at):Math.min(1,Math.max(0,(u-s.at)/(s.fade||.001)));draw(s,u,e.B);e.pass('mixin',`varying vec2 vUv;uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(texture2D(a,vUv).rgb*k,k);}`,{a:e.B.texture,k},e.A,'over')}
  e.copy(e.A.texture,e.sum,1/n,'add')
 }
 e.finish(e.sum.texture,{t,...post(t,on)})
 return cv.toDataURL('image/jpeg',q)
}
window.ready=true
