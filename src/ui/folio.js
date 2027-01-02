/** Matte indigo lacquer, brass bindings and carved jade. These are purely
 * drawing helpers. Hit areas and keyboard routing stay with each panel. */
import {line,lozenge,path,glowAt} from '../ink.js'
import {vert,horiz,cutPath,trim,gold,ivory} from './base.js'
import {either} from '../tongue.js'

// The brush subset is for short chapter labels. Never mix two Chinese
// typefaces in a custom player name if a glyph falls outside that subset.
import {brush,labelFace} from './type.js'
export {brush,labelFace}
export const figures='LonggeStory,LonggeSerif,Georgia,"Songti SC",serif'
export const displayDigits='Cinzel,LonggeStory,Georgia,serif'
export const nameFace=(p,h)=>!p.name||p.name===h.name?brush:labelFace
const edge=(g,y,h)=>vert(g,y,h,'#fff0b0','#b48145','#593f27','#9f7749','#d8ae70','#624426')
export function lacquer(v,x,y,w,h,header=0){
 const g=v.g
 g.save();g.shadowColor='#020607e0';g.shadowBlur=20;g.shadowOffsetY=6
 trim(g,x-2,y-2,w+4,h+4,'#040607','#070d10',9,2)
 g.restore()
 trim(g,x,y,w,h,edge(g,y,h),vert(g,y,h,'#20363d','#0f2028','#0c171f','#101c21','#081117'),8,2)
 trim(g,x+4,y+4,w-8,h-8,'#5a4831',null,5,1)
 g.save();cutPath(g,x+6,y+6,w-12,h-12,3);g.clip()
 g.globalAlpha=.078
 v.image('surface3',x,y,w,h)
 g.globalAlpha=.055
 for(const k of [0,1])v.image('surface2',k?x+w-121:x,y,121,h)
 g.globalAlpha=1
 v.rect(x,y,w,h,horiz(g,x,w,'#00070b8e','#08111500','#09131900','#00060b89'))
 if(header){
  v.rect(x,y,w,header,vert(g,y,header,'#30606c','#1b3640','#11212a'))
  g.globalAlpha=.12;v.image('surface2',x,y,w,header);g.globalAlpha=1
  v.rect(x,y,w,header,horiz(g,x,w,'#07202b20','#07131b75','#07131b80'))
  v.rect(x+9,y+header-1,w-18,2,horiz(g,x,w,'#654621','#e4c088','#93693b','#e5c587','#523c25'))
 }
 g.restore()
}
export function bindings(v,x,y,w,h,sz=65){
 const g=v.g,img=v.media.get('giltCorner')
 if(!img)return
 for(const sx of [1,-1])for(const sy of [1,-1]){
  g.save();g.translate(sx===1?x:x+w,sy===1?y:y+h);g.scale(sx,sy)
  g.drawImage(img,-1,-1,sz,sz*.563)
  g.restore()
 }
}
export function panelTitle(v,text,x,y,width,h){
 const g=v.g,cx=x+width/2,scale=h/36
 v.rect(x,y+1,width,h-2,horiz(g,x,width,'#12293100','#26414aab','#294b54','#26414aab','#12293100'))
 for(const d of [-1,1]){
  const X=cx+d*width*.49,tx=cx+d*65*scale
  line(g,[tx,y+h/2,X,y+h/2],horiz(g,Math.min(X,tx),Math.abs(tx-X),...(d>0?['#d8b677','#96754300']:['#96754300','#d8b677'])),1.3)
  lozenge(g,tx,y+h/2,4.5*scale,'#f4d193','#8a5e2d')
  const right=tx+d*13*scale
  line(g,[right+d*24,y+h/2-4*scale,right,y+h/2-4*scale,tx+d*8,y+h/2,right,y+h/2+4*scale,right+d*24,y+h/2+4*scale],'#c59853a8',1)
 }
 v.text(text,cx,y+h*.51,either(24,17)*scale,'#ffe5ac','center',brush,400,either(3,1),114*scale,true)
}
export function lacquerButton(v,x,y,w,h,hot=false,on=true,primary=false){
 const g=v.g
 const color=!on?'#47484b':hot?'#ffe9a9':primary?'#daa35b':'#967750'
 const stops=!on?['#262b30','#191d22','#12181c']:hot?['#4c827a','#285750','#153735']:primary?['#97512d','#672c21','#39161a']:['#38535b','#1c343c','#11252f']
 trim(g,x+1,y+2,w-2,h-1,'#040b0e','#070f11',5,2)
 trim(g,x,y,w,h,color,vert(g,y,h,...stops),5,1.3)
 trim(g,x+3,y+3,w-6,h-6,'#ffeec62c',null,4,1)
 v.rect(x+6,y+2,w-12,1,horiz(g,x,w,'#eedbb000','#fff0bd99','#eedbb000'))
 if(w>=125&&on)for(const d of [-1,1])lozenge(g,x+w/2+d*(w/2-10),y+h/2,2.6,color)
}
export function silkTab(v,title,x,y,w,h,selected,hot){
 const g=v.g,cy=y+h/2,cx=x+w/2
 if(selected||hot){
  const cloth=selected?['#46191a','#a24728','#64211d']:['#254e53','#2a4c50','#102732']
  path(g,[x+3,y+4,x+w-3,y+4,x+w-3,y+h-7,cx,y+h+1,x+3,y+h-7],true)
  g.fillStyle=vert(g,y,h,...cloth);g.fill()
  g.strokeStyle=selected?'#d5a162':'#87a79b';g.lineWidth=1.2;g.stroke()
  line(g,[x+9,y+6,x+9,y+h-10,cx,y+h-3,x+w-9,y+h-10,x+w-9,y+6],'#f6d79855',1)
  if(selected){glowAt(g,'#ffad68',cx,cy,w*.46,.22,h*.52);lozenge(g,cx,y+h,4,gold,'#fff3bf')}
 }
 v.text(title,cx,cy+1,either(h>55?34:28,h>55?22:18),selected?'#fff1ca':hot?ivory:'#e2d9c6','center',brush,400,either(2,0),w-12,true)
}
