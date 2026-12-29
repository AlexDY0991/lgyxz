/** 见闻录 (a part of its own, see build.mjs): the eight things that happen on the
 * road, and the twenty-four sentences somebody never finished. What has not
 * been met keeps its picture dark; what has not been heard says where to look. */
import {trim,vert,ivory,antique,gold,jade,pale,dim,serif,ui,number} from './base.js'
import {questTabs} from './nightdoor.js'
import {WAYS,wayKinds,wayKey,met} from '../ways.js'
import {WORDS,WORD_GIFTS,wordKey,heard} from '../whispers.js'
import {zones} from '../world.js'
import {clamp,sizeOf} from '../core.js'
import {level} from '../loot.js'
import {either,english} from '../tongue.js'
import {glowAt,lozenge,star,line,arc,dot,tau,sin,cos} from '../ink.js'
import {moth} from '../knack-art.js'
const INK='#1a130d'
/** One small picture each. */
const pics={
 moth(g,t){moth(g,0,2,2.7,['#5a3a10','#ffc766','#fff2cc'],sin(t*3),.1*sin(t))},
 rescue(g){for(const [i,a] of [-2.3,-.8,.8,2.3].entries()){g.save();g.rotate(a);line(g,[0,-24,0,-13],'#ff7a55',3);line(g,[-4,-17,0,-12,4,-17],'#ff7a55',2.4);g.restore()}dot(g,0,-5,5,'#ffe2ad');g.fillStyle='#ffe2ad';g.beginPath();g.moveTo(-8,12);g.quadraticCurveTo(-7,0,0,0);g.quadraticCurveTo(7,0,8,12);g.fill()},
 thief(g){g.fillStyle=INK;g.beginPath();g.ellipse(0,5,16,15,0,0,tau);g.fill();g.fillStyle='#b5834c';g.beginPath();g.ellipse(0,5,14,13,0,0,tau);g.fill();g.fillStyle='#b5834c';g.beginPath();g.moveTo(-5,-6);g.lineTo(5,-6);g.lineTo(9,-16);g.lineTo(-9,-16);g.fill();line(g,[-7,-7,7,-7],'#5c2f1a',3);star(g,0,6,8,'#ffd45e')},
 voice(g,t){for(const d of [-1,1]){g.globalAlpha=.4;g.fillStyle='#8f79ea';body(g,d*(4+sin(t*3)))}g.globalAlpha=1;g.fillStyle='#2a1f52';body(g,0);dot(g,-3,-11,1.6,'#e8deff');dot(g,3,-11,1.6,'#e8deff')},
 bells(g,t){for(let i=0;i<3;i++){const h=1.15-i*.22,x=(i-1)*17,c=['#ff9f7a','#8fd8ff','#b8f29a'][i];g.save();g.translate(x,0);g.rotate(.1*sin(t*2.4+i));g.scale(h,h);g.fillStyle=c;g.beginPath();g.moveTo(-9,10);g.quadraticCurveTo(-6,6,-6,-3);g.quadraticCurveTo(-6,-11,0,-11);g.quadraticCurveTo(6,-11,6,-3);g.quadraticCurveTo(6,6,9,10);g.fill();dot(g,0,12,2.4,c);g.restore()}},
 star(g,t){for(let i=0;i<7;i++)dot(g,3-i*3.4,-3-i*3.4+2,5-i*.6,'#a8d8ff'+Math.round(200-i*26).toString(16).padStart(2,'0'));star(g,6,6,13,'#eaf6ff',t*.5)},
 peddler(g){g.fillStyle='#e0b070';g.beginPath();g.moveTo(-20,12);g.lineTo(-17,0);g.quadraticCurveTo(-13,-12,-7,-2);g.quadraticCurveTo(-2,-14,4,-2);g.lineTo(9,-4);g.lineTo(11,-15);g.lineTo(20,-13);g.lineTo(19,-9);g.lineTo(15,-9);g.lineTo(13,2);g.lineTo(13,12);g.lineTo(9,12);g.lineTo(8,4);g.lineTo(-12,4);g.lineTo(-13,12);g.fill();line(g,[-9,-6,6,-6],'#b0452e',4)},
 friend(g){for(const [x,c] of [[-8,'#8fdcb4'],[8,'#ffd27a']]){dot(g,x,-9,6,c);g.fillStyle=c;g.beginPath();g.moveTo(x-9,13);g.quadraticCurveTo(x-8,-1,x,-1);g.quadraticCurveTo(x+8,-1,x+9,13);g.fill()}}
}
function body(g,x){g.beginPath();g.arc(x,-11,7,0,tau);g.fill();g.beginPath();g.moveTo(x-10,14);g.quadraticCurveTo(x-10,-4,x,-4);g.quadraticCurveTo(x+10,-4,x+10,14);g.fill()}
/** Where to look for a sentence: the nearest place with a name, or the side of the map. */
export function whereabouts(o){
 const z=zones[o.zone],all=[...z.sites||[],...z.points.filter(b=>b.name&&['service','practice','chest','mechanism'].includes(b.kind))]
 const s=all.map(b=>[Math.hypot(b.x-o.x,b.y-o.y),b.name]).sort((a,b)=>a[0]-b[0])[0]
 if(s&&s[0]<380)return s[1]+'附近'
 const [w,h]=sizeOf(z),v=o.y<h*.36?'n':o.y>h*.64?'s':'',u=o.x<w*.36?'w':o.x>w*.64?'e':''
 return {wn:'地图西北角',en:'地图东北角',ws:'地图西南角',es:'地图东南角',n:'地图北边',s:'地图南边',w:'地图西边',e:'地图东边'}[u+v]||'地图中间'
}
export function wayPage(v){
 const g=v.g,p=v.profile,{x,y}=v.shell('见闻录','',1240,724),t=v.time,seen=p.seen||[],l=x+34,W=470
 questTabs(v,x,y,3)
 v.heading('路上的事',l,y+118,W,met(p).length+' / '+wayKinds.length)
 wayKinds.forEach((k,i)=>{
  const q=WAYS[k],on=seen.includes(wayKey(k)),w=228,h=122,X=l+i%2*(w+14),Y=y+142+(i>>1)*(h+10)
  trim(g,X,Y,w,h,on?q.c+'a0':'#3c362e',vert(g,Y,h,on?'#241d1a':'#16141a','#0f1114'),6,1.3)
  if(on)glowAt(g,q.c,X+40,Y+36,46,.34)
  g.save();g.translate(X+40,Y+36);if(!on){g.globalAlpha=.2;g.filter='grayscale(1)'}pics[k](g,on?t:0);g.restore()
  const name=on?q.name:'还没遇到',zn=either(on?24:22,18.5),part=english()?v.lines(name,w-88,zn,ui,600):[name]
  part.forEach((s,j)=>v.text(s,X+78,Y+36+(j-(part.length-1)/2)*21,zn,on?ivory:dim,'left',either(serif,ui),600,either(.6,0),w-84))
  const row=on?q.tip:level(p)<q.min?q.min+' 级后可能遇到':q.see
  const z=either(18,16),gap=either(24,19);v.lines(row,w-26,z,ui,500).slice(0,either(2,3)).forEach((s,j)=>v.text(s,X+14,Y+either(76,70)+j*gap,z,on?pale:dim,'left',ui,500,0,w-26))
 })
 v.text(met(p).length<wayKinds.length?'在野外走动时会自己碰上，八种都遇见有大奖':'八种都遇见过了，以后还会再碰上',l,y+690,18.5,met(p).length<wayKinds.length?antique:jade,'left',ui,500,0,W)
 // The sentences: twelve on a sheet.
 const r=l+W+28,rw=1240-68-W-28,at=v.wordSheet??(zones[v.frame.zone]&&[5,18,19].includes(v.frame.zone)?1:0),list=WORDS.slice(at*12,at*12+12),n=heard(p)
 v.heading('没说完的话',r,y+118,rw,n+' / '+WORDS.length)
 for(const [i,s] of [zones[1].name,'更远的地方'].entries())v.button('words'+i,s+'  '+WORDS.slice(i*12,i*12+12).filter(o=>seen.includes(wordKey(o))).length+'/12',r+i*(rw/2+4),y+140,rw/2-4,50,()=>{v.wordSheet=i},false,i===at)
 list.forEach((o,i)=>{
  const on=seen.includes(wordKey(o)),w=(rw-10)/2,h=66,X=r+(i>=6?w+10:0),Y=y+200+i%6*(h+5)
  trim(g,X,Y,w,h,on?'#7b8fb8':'#33343c',vert(g,Y,h,on?'#1a2033':'#14141a','#0e1016'),5,1.1)
  if(on){
   // English runs longer: three or four small rows in place of two.
   const face=either(serif,ui),cut=(s,z)=>english()?v.lines(s,w-22,z,face,500):[s]
   let z=either(18.5,15);if(cut(o.a,z).length+cut(o.b,z).length>3)z=13.2
   const all=[...cut(o.a,z).map(s=>[s,'#c3d2ee']),...cut(o.b,z).map(s=>[s,'#ffe2a6'])],gap=all.length>3?15:all.length>2?19:25
   all.forEach(([s,c],j)=>v.text(s,X+12,Y+h/2+(j-(all.length-1)/2)*gap+.5,z,c,'left',face,c==='#ffe2a6'?600:500,0,w-20))
  }else{
   v.text('……',X+13,Y+22,20,dim,'left',serif,500,2)
   v.text((at?zones[o.zone].name+' · ':'')+whereabouts(o),X+13,Y+46,17.5,antique,'left',ui,500,0,w-24)
  }
 })
 // What comes for six, twelve, eighteen and all of them.
 const Y=y+658,L=rw-110
 v.rect(r+30,Y,L,6,'#1b1f2c');v.rect(r+30,Y,L*clamp(n/WORDS.length,0,1),6,'#a9c6ff')
 for(const q of WORD_GIFTS){
  const X=r+30+L*q.n/WORDS.length,on=n>=q.n;lozenge(g,X,Y+3,9,on?'#eaf2ff':'#5f667a',on?'#7fa8ff':'#12141c')
  v.text(q.n+' 句 · '+(on?'已领取':q.rank?'装备':q.stone?'附魔石':'金币'),X,Y+30,17.5,on?jade:antique,'center',ui,500,0,144)
 }
}
