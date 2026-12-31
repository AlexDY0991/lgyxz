/** 单件的光: a piece at +7, +8 or +9 gives its own light, on its picture and on
 * the body that wears it. Ice, violet, then gold flame, each a step stronger. */
import {SAFE_UP} from './gear.js'
import {glowAt,shade,px} from './ink.js'

/** By step above the safe ones: light, near white, deep. */
export const EDGE=[null,['#8fd8ff','#eefaff','#4f9dff'],['#b48cff','#f3eaff','#7a4dff'],['#ffc65c','#fff6d6','#ff7a2e']]
export const edgeStep=up=>Math.max(0,Math.min(3,(up||0)-SAFE_UP))
/** What others see of a hero: weapon, helmet, chest, gloves and boots, two bits
 * each. Rings and amulets are too small to show on a body. */
export const edges=up=>(up||[]).slice(0,5).reduce((n,u,i)=>n|edgeStep(u)<<2*i,0)
export const edgeOf=(n,slot)=>n>>2*slot&3

/** A point a share of the way round a square, from its top left corner. */
const round=(f,x,y,n)=>{const d=((f%1)+1)%1*4,k=d%1*n;return d<1?[x+k,y]:d<2?[x+n,y+k]:d<3?[x+n-k,y+n]:[x,y+n-k]}
/** Over the picture of a piece: light in its corners and a spark that runs
 * around the frame, two of them at +8 and three, with flame below, at +9. */
export function sheen(g,x,y,n,step,time,still=false){
 const [c,hot,deep]=EDGE[step],beat=still?.6:.5+.5*Math.sin(time*2.3),m=n*.045,r=n-2*m
 g.save();g.beginPath();g.rect(x-n*.1,y-n*.1,n*1.2,n*1.2);g.clip();g.globalCompositeOperation='lighter'
 glowAt(g,deep,x+n/2,y+n,n*.62,.3+.1*step+.12*beat,n*(.26+.07*step))
 glowAt(g,c,x+n*.06,y+n*.06,n*.34,.22+.09*step);glowAt(g,c,x+n*.94,y+n*.94,n*.34,.22+.09*step)
 g.lineJoin='round';g.strokeStyle=shade(c,.5+.1*step+.18*beat);g.lineWidth=Math.max(1.2,n*.026);g.strokeRect(x+m,y+m,r,r)
 if(!still)for(let i=0;i<step;i++){
  const at=time*.23+i/step
  for(let k=0;k<7;k++){const [u,w]=round(at-k*.017,x+m,y+m,r);glowAt(g,k?c:hot,u,w,n*(.13-.012*k),.95-.12*k)}
 }
 if(step===3)for(let i=0;i<5;i++){
  const t=still?.35+.1*i:px((time*.55+i*.37)%1),u=x+n*(.14+.18*i)+Math.sin(time*2+i*2)*n*.02
  glowAt(g,i%2?c:deep,u,y+n*(.97-.42*t),n*.075*(1-t*.5),(1-t)*.85,n*.13*(1-t*.4))
 }
 g.restore()
}
