/** The left margin is a little painted stage. All controls paint above it. */
import {ivory,serif,ui} from './base.js'
import {heroes,skills} from '../core.js'
import {english,tr} from '../tongue.js'
import {glowAt,line,poly,px,out,shade,sin,star,arc,dot} from '../ink.js'
import {spirits,tones,wash} from '../apparitions.js'

const LONG=1130,SIDE=1250
function portrait(v,id,x,y,w){
 const g=v.g,card=id>=2&&id<=4
 const img=v.media.get((card?'hero':'bust')+id)||v.media.get('face'+id)
 if(!img)return
 g.save()
 if(card||img===v.media.items['face'+id]){
  g.beginPath();g.ellipse(x,y+w*.45,w*.41,w*.46,.2,0,Math.PI*2);g.clip()
 }
 v.image(img,x-w/2,y,w,w*.982,'cover',.5,0)
 g.restore()
}
// Reserve the two rows of party portraits below the objective on phones.
function crew(v,f){
 return v.app.pad&&f.peers?.some(q=>q.id!==f.id)
}
// Smaller sign for the whole cast if danger appears, including mid-reveal.
function seal(v,q,t,i,mine){
 const id=q.hero,g=v.g,[dark,,light]=tones[id],end=mine?LONG:SIDE
 const k=px(t/.09)*px((end/1000-t)/.16)
 const f=v.frame,party=crew(v,f),rows=party&&f.peers.filter(q=>q.id!==f.id).length>3?2:1
 const s=Math.min(v.H/392,v.W/820),x=(v.safeL||0)
 const y=v.app.pad&&f.boss?120:party?330+(rows-1)*114+(f.marks?56:0):v.H*.32+i*42*s
 g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha=k
 poly(g,[0,0,176,0,150,37,0,37],wash(g,0,0,172,0,dark,shade(dark,.9),shade(dark,0)))
 line(g,[0,0,148,0],light,.7)
 g.save();g.translate(25,18);g.scale(.2,.2);spirits[id](g,.5);g.restore()
 v.text(q.name||heroes[id-1].name,48,9,11,light,'left',ui,500,0,102)
 v.text(skills[q.key].name,48,25,16,ivory,'left',serif,700,1,112)
 g.restore()
}
function title(v,q,t,C){
 const g=v.g,en=english(),name=tr(heroes[q.hero-1].name),spell=tr(skills[q.key].name)
 const z=spell.length<=2?53:38
 // Keep whole words in English. Brush letters follow the falling stroke.
 g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
 g.globalAlpha*=out(px((t-.05)*6))
 g.shadowColor='#0b0915';g.shadowBlur=5
 if(en){
  g.translate(193,214)
  g.fillStyle=wash(g,-135,0,135,0,'#09091a00','#09091aef','#09091a00')
  g.fillRect(-135,-32,270,61)
  g.font='600 13px '+ui;g.fillStyle=C[3];g.fillText(name,0,-18,147)
  g.font='700 24px '+serif;g.fillStyle=ivory
  g.strokeStyle=C[0];g.lineWidth=3;g.strokeText(spell,0,6,231);g.fillText(spell,0,6,231)
 }else{
  g.translate(243,77)
  const y=9,h=16*name.length+11
  poly(g,[-46,y,-25,y-2,-26,y+h,-47,y+h+2],'#a32e23')
  g.strokeStyle='#ffd38a';g.lineWidth=.7;g.strokeRect(-45,y+1,18,h-1)
  g.font='600 13px '+serif;g.fillStyle='#fff3cf'
  for(let i=0;i<name.length;i++)g.fillText(name[i],-36,y+13+i*16)
  g.font='700 '+z+'px '+serif
  for(let i=0;i<spell.length;i++){
   const b=out(px((t-.06-i*.034)*6.5))
   g.save();g.globalAlpha*=b;g.translate(-4*i,22+(i+.12)*z*1.08-(1-b)*36)
   g.transform(1,-.05,-.09,1,0,0)
   g.strokeStyle=shade(C[0],.9);g.lineWidth=3
   g.strokeText(spell[i],0,0)
   g.fillStyle=wash(g,0,-z*.5,0,z*.5,'#fff6cd','#ffffff',C[3],C[2])
   g.fillText(spell[i],0,0);g.restore()
  }
  star(g,-spell.length*4,35+z*spell.length*1.08,6,C[3])
 }
 g.restore()
}
function scroll(v,q,age){
 const id=q.hero,g=v.g,C=tones[id],[dark,mid,light,rim]=C,t=age/1000
 const show=out(px(age/183)),exit=px((age-LONG+275)/275)**2
 const s=Math.min(v.H/392,(v.W-(v.safeL||0)-(v.safeR||0))/898)
 g.save();g.translate((v.safeL||0)-119*(1-show)-91*exit,v.H*.441);g.scale(s,s);g.translate(0,-168)
 g.globalAlpha=show*(1-exit)
 // Torn wash. Feather the leading edge into the environment.
 const ink=wash(g,0,0,277,114,dark,shade(mid,.8),shade(dark,.96),shade(dark,0))
 for(let j=0;j<18;j++){
  const x=204+81*sin(j*39)+25*sin(t*3+j),y=42+j*15.3
  poly(g,[-80,y,x+74,y-81,x+10,y-46,x+38,y-50,-80,y+25],ink)
 }
 glowAt(g,mid,128,145,194,.97)
 g.save();g.translate(126,150)
 g.rotate((id%2?1:-1)*t*.27)
 for(let j=0;j<12;j++){g.rotate(Math.PI/6);arc(g,121,rim,.65,.02,.489);star(g,125,0,j%3?2.5:7,rim)}
 arc(g,128,shade(light,.7),1.4,.2,5.4)
 const size=1.24*(.56+.44*show+.13*t)
 g.scale(size,size)
 if(id===10||id===4){
  for(let i=0;i<11;i++){
   g.save();g.translate(-83+i*16,-40-44*sin(i*1.45+t*3))
   const r=4+i%4*3
   arc(g,r,light,.9);dot(g,-r*.35,-r*.48,r*.2,ivory);glowAt(g,light,0,0,r,.5);g.restore()
  }
 }else if(id===1||id===12){
  for(let i=0;i<14;i++){
   g.rotate(Math.PI/7)
   const r=92+21*sin(i*12+t*4)
   poly(g,[-16,-24,-12,-78,0,-r,7,-69,12,-24],wash(g,0,-r,0,-23,rim,mid,dark))
   line(g,[0,-r,0,-35],light,.9)
  }
 }else spirits[id](g,t)
 g.restore()
 // Hand-tuned framing keeps weapons and the brow out of the name seal.
 const width=id===12?257:id===13?224:id===11?236:216
 const fly=id===8||id===13||id===10?1:0
 portrait(v,id,105-(1-show)*(fly?9:100)+8*t,54+(1-show)*(fly?81:12)-8*t,width)
 glowAt(g,dark,226,158,91,.91,170)
 // Two ribbons curl in front. A different silhouette breaks the rim on each scroll.
 g.save();g.translate(53+10*sin(t*3),218+6*sin(t*5));g.scale(.47,.47);g.rotate(-.26)
 spirits[id](g,t+.18);g.restore()
 for(let j=0;j<6;j++){
  const y=276+j*3
  g.beginPath();g.moveTo(-30,y);g.quadraticCurveTo(132,319-j*5,311,184+j*6)
  g.quadraticCurveTo(136,326-j*6,-28,y+4)
  g.fillStyle=j===1?rim:shade(light,.51);g.fill()
 }
 for(let j=0;j<27;j++){
  const x=(j*153+t*(38+j%6*27))%300,y=278-x*.29+43*sin(j*39-t*3)
  star(g,x,y,1+j%4,j%3?light:rim,t+j)
 }
 title(v,q,t,C)
 g.restore()
}
export function cutIn(v,f){
 const now=performance.now(),list=v.cuts
 if(!list?.length)return
 v.cuts=list.filter(q=>now-q.at<(q.mine?LONG:SIDE)&&q.zone===f.zone&&tones[q.hero])
 if(v.panel||f.hush||f.me?.dead)return
 const mine=v.cuts.findLast(q=>q.mine)
 if(mine){
  mine.small||=!!(crew(v,f)||f.boss||f.threats?.length||f.trial||f.duel||f.pk?.on||!v.app.settings.motion||v.app.pad?.moveId!=null)
  if(mine.small)seal(v,mine,(now-mine.at)/1000,0,true)
  else scroll(v,mine,now-mine.at)
 }
 // The roster occupies the next two rows in a raid.
 if(v.app.pad&&(f.boss||crew(v,f))){
  if(!mine&&v.cuts.length){const q=v.cuts.at(-1);seal(v,q,(now-q.at)/1000,0,false)}
  return
 }
 if(mine&&!mine.small)return
 let i=mine?1:0
 for(const q of v.cuts)if(!q.mine&&i<3)seal(v,q,(now-q.at)/1000,i++,false)
}
