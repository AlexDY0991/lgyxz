import {labelFace,reading} from './type.js'
import {itemIcon} from '../gear.js'
import {setArt} from './set-art.js'
import {stepOf} from './anvil.js'
import {sheen,edgeStep} from '../radiance.js'
import {clamp,link,code,lerp,seedRng} from '../core.js'
import {span,either} from '../tongue.js'
import {makeCanvas,star,arc,line,dot,poly,path,lozenge,shade,glowAt,cloudLayer,appleTouch,textFace,uiFace,PI,cos,sin,tau,px,wrap} from '../ink.js'
export const ivory='#f4e8d0',antique='#dcc197',gold='#ecce92',dim='#ada495',dust='#8f8575',faint='#6e5a40',jade='#92cbbd',danger='#f18c71',pale='#c8c1b2'
export const serif=textFace,ui=uiFace,latin='Cinzel,Georgia,"Times New Roman",serif',number='"Avenir Next",Georgia,"Songti SC",sans-serif'
export const timer=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
export const coin=n=>Number(n.toFixed(2)).toLocaleString('zh-CN')
export const inBox=(p,x,y,w,h)=>p.x>=x&&p.y>=y&&p.x<=x+w&&p.y<=y+h
const grd=(g,x,y,u,v,stops)=>{
 let l=g.createLinearGradient(x,y,u,v)
 for(let i=0;i<stops.length;i++){
  const a=stops[i]
  if(Array.isArray(a))l.addColorStop(a[0],a[1])
  else l.addColorStop(i/(stops.length-1),a)
 }
 return l
}
export const horiz=(g,x,w,...stops)=>grd(g,x,0,x+w,0,stops)
export const vert=(g,y,h,...stops)=>grd(g,0,y,0,y+h,stops)
function rewindIcon(){
 const art=makeCanvas(144),g=art.getContext('2d')
 g.translate(72,72)
 g.fillStyle=vert(g,-72,144,'#142a3c','#105453','#101321')
 g.fillRect(-72,-72,144,144)
 glowAt(g,'#5cf7f5',0,0,81,.66)
 arc(g,62,'#e0ad68',2)
 for(let i=0;i<24;i++){
  line(g,[0,-59,0,i%3?-55:-51],gold,2)
  g.rotate(PI/12)
 }
 arc(g,47,'#fff0b5',6,-2.58,2.96)
 poly(g,[-48,-13,-49,-41,-24,-25],'#ffdc80')
 g.rotate(.23)
 for(let i=0;i<2;i++){
  poly(g,[-20,-24,20,-24,0,1],'#c7fffb')
  line(g,[-24,-29,24,-29],gold,6)
  poly(g,[-9,-20,10,-20,0,-7],'#26b6b4')
  g.rotate(PI)
 }
 star(g,0,0,11,ivory)
 return art
}
export class Media {
 constructor(){this.items={};this.loading={};this.retry=new Map();this.large=new Set()}
 load(k){
  if(this.loading[k])return this.loading[k]
  const image=this.items[k]=new Image()
  image.decoding='async';image.src=link(k)
  return this.loading[k]=image.decode().catch(()=>{}).then(()=>{
   if(image.naturalWidth){
    this.retry.delete(k)
    // A player may have already scrolled past this portrait before decode.
    // Bound the UI cache even if the image is never drawn. The terrain
    // renderer manages its own GPU textures independently.
    if(/^(hero|land)\d+$/.test(k)&&k!=='land15'){
     this.large.add(k)
     if(this.large.size>4){
      const old=this.large.values().next().value
      this.large.delete(old);delete this.items[old];delete this.loading[old]
     }
    }
   }
   else{
    const delay=Math.min((this.retry.get(k)?.delay||1000)*2,30000)
    this.retry.set(k,{delay,after:Date.now()+delay})
   }
   return image
  })
 }
 get(k){
  if(k==='rewind')return this.clockIcon??=rewindIcon()
  const failure=this.retry.get(k)
  if(failure&&Date.now()>=failure.after){
   this.retry.set(k,{...failure,after:Infinity});delete this.loading[k];delete this.items[k]
  }
  if(!this.items[k])this.load(k)
  const a=this.items[k]
  if(!a.complete||!a.naturalWidth)return null
  if(this.large.delete(k))this.large.add(k)
  return a
 }
 async start(){
  // The native shell waits for navigation AND the first game frame.
  // Let slow artwork and fonts arrive behind a usable title and login.
  const art=()=>Promise.all([this.load('land15'),...['LonggeSerif','Cinzel'].map(font=>document.fonts.load('600 24px '+font).catch(()=>[]))])
  if(globalThis.LONGGE_MOBILE&&!globalThis.LONGGE_OFFLINE){
   // A task after load avoids adding image and font requests to the
   // navigation that the installed WKWebView is still waiting on.
   if(document.readyState!=='complete')await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}))
   await new Promise(resolve=>setTimeout(resolve,100))
   art()
   return
  }
  await Promise.race([art(),new Promise(resolve=>setTimeout(resolve,650))])
 }
}
export function cutPath(g,x,y,w,h,k=5){
 k=Math.min(k,h/2,w/2)
 path(g,[x+k,y,x+w-k,y,x+w,y+k,x+w,y+h-k,x+w-k,y+h,x+k,y+h,x,y+h-k,x,y+k],true)
}
export function trim(g,x,y,w,h,c=faint,bg=null,k=5,thick=1){
 cutPath(g,x,y,w,h,k)
 if(bg){g.fillStyle=bg;g.fill()}
 if(c){g.strokeStyle=c;g.lineWidth=thick;g.stroke()}
}
export function gild(g,x,y,w,h,hot=false,k=5){
 trim(g,x,y,w,h,'#070809','#191713',k+1,2)
 trim(g,x+1,y+1,w-2,h-2,vert(g,y,h,hot?'#ffe297':'#b69b72','#51402c','#2a221b',hot?'#bf8f57':'#846749'),vert(g,y,h,'#39342e','#19191a','#0b0c0e','#181613'),k,1.3)
 trim(g,x+3,y+3,w-6,h-6,hot?'#aa8b5e':'#433727','#111114',k-1,.83)
}
export function score(g,x,y,w,c=antique){
 const l=horiz(g,x,w,shade(c,0),shade(c,.37),shade(c,0))
 line(g,[x,y,x+w,y],l,1)
}
export function sides(g,x,y,w,h,hot=false){
 const c=hot?gold:'#986f42'
 for(let i of [-1,1])for(let j of [-1,1]){
  g.save();g.translate(i<0?x:x+w,j<0?y:y+h);g.scale(-i,-j)
  line(g,[0,18,0,6,6,0,30,0],shade(c,.89),1)
  poly(g,[3,11,4,4,20,3,10,6],shade(c,.61))
  dot(g,13,9,1,c);g.restore()
 }
}
export function emblem(g,x,y,scale=1,alpha=1){
 g.save();g.translate(x,y);g.scale(scale,scale);g.globalAlpha*=alpha
 const fill=vert(g,-39,86,'#a57841','#f8dca1','#997848','#fff0bd','#6c5030')
 g.lineJoin='round'
 arc(g,23,fill,1.25,PI*.66,PI*2.34)
 arc(g,26,fill,.62,PI*.69,PI*2.31)
 for(let s of [-1,1]){
  g.save();g.scale(s,1)
  for(let i=0;i<4;i++){
   const a=i*6.25
   path(g,[17+a*.45,15-a*.56,28+a*.71,8-a*.52,46+a*1.22,3-a*.85,38+a*1.21,10-a*.86,24+a*.71,13-a*.58],true)
   g.fillStyle=fill;g.fill()
  }
  line(g,[0,-35,5,-21,10,-23,6,-12,13,5,8,16,0,33],fill,1.3)
  line(g,[0,-11,4,-5,7,6,5,11,0,17],fill,.9)
  path(g,[0,-19,2,-13,1.5,-4,0,13],true);g.fillStyle=fill;g.fill()
  line(g,[0,35,8,21,15,16,12,24,0,39],fill,.69)
  g.restore()
 }
 lozenge(g,0,19,3,'#fce7b2','#744124')
 for(let j of [-1,1])star(g,32*j,-12,3,'#fff1ca')
 g.restore()
}
const shapes={
 scroll:['M6 3h12a2 2 0 0 1 2 2v2h-4V5a2 2 0 0 0-2-2M16 7v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2h10v2a2 2 0 0 0 2 2','M6 3a2 2 0 0 0-2 2v12M7.500 8h5M7.500 12h5'],
 duel:['M4 3l13 13M20 3 7 16','M14 19l6-6M19 18l2 3M4 13l6 6M5 18l-2 3'],
 scale:['M12 5v14 M8 20.500h8 M4.500 7.500q7.500-3 15 0 M4.500 7.500 2 14h5z M19.500 7.500 17 14h5z','M2 14a2.500 2.500 0 0 0 5 0 M17 14a2.500 2.500 0 0 0 5 0'],
 trophy:['M7 3h10v5a5 5 0 0 1-10 0z M7 5H4q0 5 4.5 5.5 M17 5h3q0 5-4.5 5.5','M12 13v3 M9 16h6l1 5H8z'],
 map:['M3 5 9 2l7 3 5-3v17l-5 3-7-3-6 3z M9 2v17m7-14v17','M5 12l2-2m4-1 2 3 1 0m4 0 1-2'],
 hero:['M8 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M4 21q0-7 8-7t8 7z','M9 17l3 2 3-2'],
 bag:['M5 8 3 20l3 2h12l3-2-2-12-3-1-1-3H9L8 7z M5 9l4 4h6l4-4M7 15v4m10-4v4','M10 12v3h4v-3M9 4l2-2h2l2 2'],
 book:['M2 5q5-2 10 2 5-4 10-2v15q-5-2-10 1-5-3-10-1z M12 7v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1'],
 skill:['M12 1 15 8l7 4-7 3-3 8-3-8-7-3 7-4z M12 7l2 5-2 4-2-4z','M4 4l2 2m12 0 2-2M4 20l2-2m12 0 2 2'],
 anvil:['M3 8h14q0 3 4 3-1 4-7 4v2l3 4H7l3-4v-2Q5 14 3 8z','M8 8V4h9V2m0 0v5'],
 chat:['M3 4h18v12H11l-5 5v-5H3z','M7 8h10M7 12h7'],
 key:['M3 8a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0M11 11l9 9M16 16l3-3M18 18l2-2'],
 swap:['M4 9h15l-4-4M20 15H5l4 4'],
 home:['M3 12 12 3l9 9M6 10v11h12V10M10 21v-6h4v6'],
 mail:['M2 5h20v14H2z M2 6l10 8L22 6 M2 19l7-7m6 0 7 7'],
 party:['M9 8a3 3 0 1 1 6 0 3 3 0 0 1-6 0M6 21v-4q6-9 12 0v4z','M6 7a3 3 0 0 0 0 6L2 16v3h2M18 7a3 3 0 0 1 0 6l4 3v3h-2'],
 audio:['M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14'],
 bell:['M12 3q6 1 6 8v4l3 3H3l3-3v-4q0-7 6-8z','M10 21h4M12 1v2'],
 film:['M3 9h18v12H3z M3 9 2 5l17-4 1 4z M8 4l3 4M13 2.7l3 4','M10 12.5v5l4.5-2.5z'],
 mute:['M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6'],
 gear:['M10 2h4l1 3 3 1 2-1 2 4-2 2v3l2 2-2 3-3-1-2 2-1 2h-4l-1-3-3-1-2 1-2-4 2-2v-3L2 8l2-3 3 1 2-1z M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0'],
 full:['M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'],
 close:['M5 5l14 14M19 5 5 19'],
 left:['M15 4 7 12l8 8'],right:['M9 4l8 8-8 8'],
 back:['M4 12h16M11 5l-7 7 7 7'],
 save:['M3 20h18v-5M12 2v13M7 10l5 5 5-5'],
 reload:['M19 8a8 8 0 1 0 1 7 M19 2v7h-7'],
 coin:['M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M12 6l4 6-4 6-4-6z'],
 star:['M12 1 6 9l6 14 6-14z M6 9h12m-6-8v22M3 14l-2 2 2 4 2-4z M21 13l-2 2 2 3 2-3z'],
 gem:['M7 3h10l5 6-10 12L2 9z','M2 9h20M12 3 8 9l4 12 4-12z'],
 lock:['M5 11h14v10H5z M8 11V8a4 5 0 1 1 8 0v3M12 14v4'],
 check:['M4 12l6 6L21 5'],plus:['M4 12h16M12 4v16'],
 eye:['M1 12q11-15 22 0-11 15-22 0M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0']
}
const paths={}
export function mark(g,key,x,y,r,c=antique,thick=1.3){
 g.save();g.translate(x-r/2,y-r/2);g.scale(r/24,r/24)
 g.strokeStyle=c;g.lineWidth=thick;g.lineJoin='round';g.lineCap='round'
 if(!paths[key])paths[key]=(shapes[key]||shapes.skill).map(a=>new Path2D(a))
 for(const p of paths[key])g.stroke(p)
 g.restore()
}
export class Base {
 constructor(app,canvas,media){
  this.app=app;this.canvas=canvas;this.g=canvas.getContext('2d');this.media=media
  this.mouse={x:-1,y:-1};this.areas=[];this.panel='';this.screen='home';this.focusId='';this.hidden=false
  this.time=0;this.notes=[];this.keyTips=true;this.select=1;this.trial=false;this.inv={};this.sheet={}
  this.fade=0;this.panelAt=0
  const rnd=seedRng(322)
  this.dust=Array.from({length:126},()=>({x:rnd(),y:rnd(),z:rnd(),q:rnd()*tau}))
 }
 resize(w,h,dpr,style){
  // Keep the canvas full bleed. Fit centred sheets inside both landscape notches.
  const l=parseFloat(style?.paddingLeft)||0,r=parseFloat(style?.paddingRight)||0,b=parseFloat(style?.paddingBottom)||0
  this.scale=Math.min(Math.max(1,w-2*Math.max(l,r))/1336,Math.max(1,h-b)/790,1.6)
  this.safeL=l/this.scale;this.safeR=r/this.scale;this.safeBottom=b/this.scale
  this.W=w/this.scale;this.H=h/this.scale
  const ratio=Math.min(dpr,this.app.mobile?3:2,Math.sqrt(4400000/(w*h)))
  this.canvas.width=Math.floor(w*ratio);this.canvas.height=Math.floor(h*ratio)
  this.g.setTransform(this.canvas.width/this.W,0,0,this.canvas.height/this.H,0,0)
 }
 image(k,x,y,w,h,fit='cover',fx=.5,fy=.5){
  const img=typeof k==='string'?this.media.get(k):k
  if(!img)return
  const a=img.naturalWidth||img.width,b=img.naturalHeight||img.height,g=this.g
  if(fit==='stretch'){g.drawImage(img,x,y,w,h);return}
  if(fit==='contain'){
   let f=Math.min(w/a,h/b)
   g.drawImage(img,x+(w-a*f)*fx,y+(h-b*f)*fy,a*f,b*f);return
  }
  const f=Math.max(w/a,h/b),aw=w/f,bh=h/f
  g.drawImage(img,(a-aw)*fx,(b-bh)*fy,aw,bh,x,y,w,h)
 }
 rect(x,y,w,h,c){this.g.fillStyle=c;this.g.fillRect(x,y,w,h)}
 /** On a page nothing is written smaller than this: a phone, and a browser
  * window that is not tall, shrink every page. */
 least(){return this.panel?this.app.pad?19:14:0}
 canvasFont(size,font=ui,weight=400){
  size=Math.max(size,this.least())
  if(this.app.mobile){
   if(size<22){
    size=Math.min(22,Math.round(size*1.22))
    if(!appleTouch)weight=Math.max(weight,500)
   }
   if((size<24||appleTouch)&&font===serif)font=ui
   if(appleTouch)weight=weight>400?500:400
  }
  return weight+' '+size+'px '+font
 }
 text(str,x,y,size=16,color=ivory,align='left',font=ui,weight=400,sp=0,limit=undefined,shadow=false){
  const g=this.g;g.save();g.textAlign=align;g.textBaseline='middle';g.font=this.canvasFont(size,font,weight)
  if(sp)g.letterSpacing=sp+'px'
  if(shadow){
   // Straight on the ground, which can be as bright as the letters: a thin dark
   // edge carries the soft shadow, and the letters stay clean on top of both.
   g.shadowColor='rgba(3,4,6,.97)';g.shadowBlur=5;g.shadowOffsetY=1
   g.strokeStyle='rgba(9,8,14,.62)';g.lineWidth=1.6+size*.07;g.lineJoin='round'
   if(limit)g.strokeText(String(str),x,y,limit);else g.strokeText(String(str),x,y)
   g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0
  }
  g.fillStyle=color
  if(limit)g.fillText(String(str),x,y,limit);else g.fillText(String(str),x,y)
  g.restore()
 }
 center(t,x,y,size=17,c=ivory,spacing=0,font=serif,weight=600,w=undefined){this.text(t,x,y,size,c,'center',font,weight,spacing,w)}
 lines(str,width,size=15.5,font=ui,weight=400){
  const g=this.g;g.save();g.font=this.canvasFont(size,font,weight)
  const out=[]
  for(const s of String(str).split('\n')){
   let line=''
   for(const c of [...s]){
    if(line&&g.measureText(line+c).width>width&&!/[%。，、！？；：）」』”’…]/.test(c)){
     // A number stays whole: it goes to the next line with its last digit.
     const n=/[\d.]/.test(c)&&line.match(/^(.+?)([+-]?[\d.]+)$/);if(n){out.push(n[1]);line=n[2]+c}else{out.push(line);line=c===' '?'':c}
    }
    else line+=c
   }
   if(line||!s)out.push(line)
  }
  g.restore();return out
 }
 para(str,x,y,width,size=15.4,c=pale,gap=25,font=ui,maxLines=20,weight=400){
  const lines=this.lines(str,width,size,font,weight).slice(0,maxLines)
  lines.forEach((line,i)=>this.text(line,x,y+gap*i,size,c,'left',font,weight,0,width))
  return lines.length*gap
 }
 hot(x,y,w,h){return inBox(this.mouse,x,y,w,h)}
 action(id,label,x,y,w,h,cb,tip=null,enabled=true){
  if(!this.active)return false
  const hover=this.hot(x,y,w,h)
  if(enabled)this.areas.push({x,y,w,h,id,label,cb})
  if(hover&&tip)this.tip={...tip,x:Math.min(x+w,this.W-26),y:y+h/2}
  if(hover&&enabled)this.moused=id
  return (hover||this.focusId===id)&&enabled
 }
 hit(x,y){
  for(let i=this.areas.length-1;i>=0;i--){const a=this.areas[i];if(inBox({x,y},a.x,a.y,a.w,a.h))return a}
 }
 button(id,label,x,y,w,h,cb,primary=false,chosen=false,enabled=true,tip=null){
  const g=this.g,on=this.action(id,label,x,y,w,h,cb,tip,enabled),bright=on||chosen,slim=w<84&&label.length>3
  g.save();if(!enabled)g.globalAlpha*=.46
  const warm=primary||chosen
  const f=vert(g,y,h,...(warm?on?['#b36539','#883a20','#522522']:['#91482b','#612922','#38191a']:on?['#446960','#26474b','#142f33']:['#304953','#192f38','#10202a']))
  trim(g,x,y,w,h,bright?'#ebc78d':primary?'#c28e51':'#786344',f,3.7)
  if(primary||chosen){
   trim(g,x+3,y+3,w-6,h-6,bright?'#aa8254':'#745837',null,1.9,.77)
   if(!slim)for(let i of [-1,1]){const pos=x+w/2+(w/2-12)*i;lozenge(g,pos,y+h/2,2.9,bright?ivory:antique)}
  }
  if(on&&w>90){g.globalCompositeOperation='lighter';glowAt(g,'#b27436',x+w/2,y+h,w*.48,.14,h*.65);g.globalCompositeOperation='source-over'}
  this.center(label,x+w/2,y+h/2+.8,this.app.mobile&&h>=54?slim?17.5:25:h>=45?19:15.6,bright||primary?ivory:'#e0d5bf',h>=46&&!slim?1.4:.35,labelFace,600,w-(primary?32:13))
  g.restore();return on
 }
 iconButton(id,icon,label,x,y,cb,s=36,tip=null){
  const on=this.action(id,label,x-s*.5,y-s*.5,s,s,cb,tip||{title:label})
  if(on)glowAt(this.g,'#c29055',x,y,s*.76,.44)
  mark(this.g,icon,x,y,s*.55,on?ivory:antique)
  return on
 }
 // The 15/20 blade and leather samples have their own transparent art.
 // Named sets retain the set picture. No effect on the equipped 3D pattern.
 gearPicture(item,x,y,w,h){
  const art=item.slot===0&&item.kind==='利刃'?'riverBlade':item.slot===2&&item.armor==='皮甲'?'riverCoat':''
  if(!art||item.set>=0||![15,20].includes(item.lv))return this.image(itemIcon(item),x,y,w,h,'contain')
  const key=art+(item.lv===15?'Steel':'')
  if(!this.media.get(key))return this.image(itemIcon(item),x,y,w,h,'contain')
  const g=this.g
  this.rect(x,y,w,h,'#100c0f')
  glowAt(g,item.lv===15?'#757f98':'#98411f',x+w/2,y+h*.54,w*.76,.55,h*.64)
  this.image(key,x,y,w,h,'contain')
 }
 artIcon(key,x,y,w,color,focus=false){
  const g=this.g
  gild(g,x,y,w,w,focus,3.5)
  const item=Number.isInteger(key?.slot)?key:null
  if(item)this.gearPicture(item,x+4,y+4,w-8,w-8)
  else this.image(key,x+4,y+4,w-8,w-8)
  if(item?.set>=0)setArt(g,item,x+4,y+4,w-8)
  if(w>=40){
   this.rect(x+4,y+4,w-8,w-8,vert(g,y,w,'#ffe2ad26','#ffde9400','#100a072e'))
   this.rect(x+6,y+4,w-12,1.5,focus?'#fff3bb':'#f9d59e66')
  }
  if(color)trim(g,x+2.7,y+2.7,w-5.4,w-5.4,color,null,2,.89)
  const step=item&&w>=28?edgeStep(stepOf(this,item)):0
  if(step)sheen(g,x,y,w,step,this.time,!this.app.settings.motion)
  if(focus){sides(g,x,y,w,w,true);this.rect(x+6,y+w-2,w-12,1.38,gold)}
 }
 tipDraw(){
  if(!this.tip)return
  const {title,line:subtitle,detail,icon,note}=this.tip,g=this.g
  const w=detail?either(334,357):Math.min(358,Math.max(108,span(title)*17+39))
  const prose=either(15.2,18)
  let a=detail?this.lines(detail,w-38,prose,reading,500):[]
  const h=(icon?83:51)+a.length*23+(note?37:0)+(subtitle&&!icon?21:0)
  let x=clamp(this.mouse.x+21,12,this.W-w-14),y=this.mouse.y-h-15
  if(this.mouse.x>this.W-w-18)x=this.mouse.x-w-13
  if(!this.panel&&/^cast[0-6]$/.test(this.moused)){
   x=clamp(this.tip.x-w/2-26,12,this.W-w-14)
   y=this.H-146-h
  }
  if(y<10)y=this.mouse.y+21
  y=clamp(y,10,this.H-h-10)
  g.save();g.shadowBlur=16;g.shadowColor='#000c'
  trim(g,x,y,w,h,'#ac8754',vert(g,y,h,'#20323b','#101c25','#0a121afc'),6);g.restore()
  if(detail){
   trim(g,x+3,y+3,w-6,h-6,'#d7b27142',null,4,.8)
   if(icon)this.rect(x+15,y+65,w-30,1,horiz(g,x,w,'#ac835366','#eacd9388','#ac835311'))
  }
  if(icon)this.artIcon(icon,x+13,y+14,45)
  this.text(title,x+(icon?71:18),y+(icon?26:25),17.3,gold,'left',serif,600,.45,w-(icon?81:36))
  if(subtitle)this.text(subtitle,x+(icon?71:18),y+49,either(13,16),jade,'left',reading,500,0,w-(icon?86:36))
  for(let [i,l] of a.entries())this.text(l,x+18,y+(!icon?56+(subtitle?21:0):81)+23*i,prose,'#ece2cc','left',reading,500,0,w-34)
  if(note)this.text(note,x+18,y+h-22,13.26,antique,'left',ui,400,0,w-35)
 }
 notice(text,icon='',mode='info',materials=0){
  if(!text)return
  if(materials>0&&mode==='loot'){
   // Fold only consecutive automatic material receipts. Never swallow
   // gear, tray warnings, manual pickup details or a later encounter.
   const last=this.notes.at(-1)
   if(last?.materials&&this.time-last.t<1.25){
    last.materials+=materials
    last.text='材料 ×'+last.materials
    return
   }
  }else if(this.notes.some(q=>q.text===text&&this.time-q.t<1))return
  // A midnight refresh can arrive as three separate server events. Only
  // combine the matching pair, preserving the named bounty and all loot.
  const last=this.notes.at(-1)
  if(mode==='learn'&&last?.mode==='learn'&&this.time-last.t<1&&
     last.text==='今日委托已更新 · 打开菜单 → 委托'&&text==='新的通缉贴出来了 · 打开菜单 → 委托 → 今日活动'){
   last.text='委托和通缉已更新 · 菜单 → 委托 → 今日活动'
   return
  }
  this.notes.push({text,icon,t:this.time,mode,materials})
  if(this.notes.length>4)this.notes.shift()
 }
 floating(){
  const g=this.g,w=this.W,h=this.H
  // A floor briefing stays up long enough to read; other notices are brief.
  const life=n=>n.mode==='brief'?7.2:3.87
  // A boss's name has the floor: what is new waits until it has been read.
  if(this.beat&&!this.panel){for(const n of this.notes)n.t=this.time;return}
  this.notes=this.notes.filter(n=>this.time-n.t<life(n))
  // Keep feedback off the inventory controls and their material costs.
  const compact=this.app.pad&&(this.panel==='bag'||this.panel==='sheet')
  const inventory=this.panel==='bag'||compact
  const dock=!this.app.pad&&(this.panel==='bag'||this.panel==='sheet')&&this.bounds?.dock
  const gapLeft=this.bounds?.second
  const space=dock==='right'?this.bounds.x-(gapLeft?gapLeft.x+gapLeft.w:this.safeL):0
  let rise=this.risen=0
  for(const n of this.notes.slice(dock||inventory||this.app.pad&&this.panel?-1:-3).reverse()){
   let t=this.time-n.t,alpha=px((life(n)-.04-t)*2)*px(t*9+.16),size=n.mode==='level'||n.mode==='learn'?17:15.6
   if((dock||this.app.pad)&&this.panel&&n.t<this.panelAt)continue
   if(inventory&&this.app.pad)size=20
   const len=Math.min(dock?Math.min(408,space?space-34:408):compact?470:inventory?400:either(600,700),76+span(n.text)*size*either(1,this.app.pad?1.25:1.06))
   const x=dock?space?this.bounds.x-space/2:(this.bounds.x+this.bounds.w+w)/2:inventory?this.bounds.x+(compact?954:380):w/2
   const rows=n.mode==='brief'?this.lines(n.text,len-46,size,ui,500).slice(0,3):[n.text],step=size*1.42,tall=34+(rows.length-1)*step
   const y=this.screen==='choose'?102+rise:(dock?h-74:inventory?this.bounds.y+40:this.app.pad&&this.panel?h-20-rise:h-(this.panel?68:162)-rise-6*px(t))-(rows.length-1)*step
   this.risen=rise+=tall+3
   g.save();g.globalAlpha=alpha
   this.rect(x-len/2-20,y-17,len+40,tall,horiz(g,x-len/2-20,len+40,'#08080b00','#07080bbb','#07080bc1','#07080bbb','#08080b00'))
   if(n.icon)this.artIcon(n.icon,x-len/2+14,y-13,26)
   rows.forEach((row,i)=>this.text(row,x+(n.icon?10:0),y+i*step,size,n.mode==='loot'?jade:n.mode==='level'||n.mode==='learn'?gold:ivory,'center',ui,500,0,len-46,true))
   g.restore()
  }
 }
}
