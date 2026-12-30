/** What a playable story (src/episode.js) draws over the game: portraits with
 * their lines, short calls in the middle of a fight, chapter names, the hand
 * that points at a button, and the bell in the clouds. */
import {tr,own,span,either} from '../tongue.js'
import {layout} from '../touch.js'
import {clamp} from '../core.js'
import {arc,glowAt,shade,poly,px,sin,tau,lozenge,makeCanvas} from '../ink.js'
import {gold,ivory,antique,pale,serif,ui,vert,horiz,trim,score} from './base.js'
import {speaker} from '../episode.js'
import {KEEPS} from '../tales/list.js'
/** What is said. English titles are small capitals, which nobody wants to read
 * for a whole chapter: speech has a book face of its own, a little larger. */
const prose=()=>either(serif,'LonggeStory,Georgia,"Times New Roman",serif'),read=n=>either(n,n*1.13)

const out=t=>1-(1-px(t))**3
/** The head in a portrait sits at the same place in every picture. */
function head(v,who,x,y,r,rim=gold){
 const s=speaker(who),g=v.g,img=s.bust&&v.media.get(s.bust),folk=s.figure&&v.media.get(s.figure)
 g.save();g.beginPath();g.arc(x,y,r,0,tau);g.clip()
 v.rect(x-r,y-r,2*r,2*r,vert(g,y-r,2*r,shade(s.c,.5),'#15121c'))
 if(img){const n=img.naturalHeight*.27;g.drawImage(img,img.naturalWidth*.5-n/2,img.naturalHeight*.045,n,n,x-r,y-r,2*r,2*r)}
 else if(folk){const n=folk.naturalHeight*(s.at?.17:.2),[X,Y]=s.at||[.5,.12];g.drawImage(folk,folk.naturalWidth*X-n/2,folk.naturalHeight*Y-n/2,n,n,x-r,y-r,2*r,2*r)}
 else if(s.face)v.image(s.face,x-r,y-r,2*r,2*r)
 g.restore();g.save();g.translate(x,y);arc(g,r,rim,2.2);g.restore()
}
/** The bell in the clouds: a whole painting, pushed in slowly and shaken by
 * every stroke, with rings of light running out from its rim. */
const shades=new Map()
/** The same portrait gone dark, for whoever has just stopped speaking. */
function dimmed(v,key){
 let c=shades.get(key);const img=v.media.get(key)
 if(!c&&img){
  c=makeCanvas(img.naturalWidth>>1,img.naturalHeight>>1);const g=c.getContext('2d')
  g.drawImage(img,0,0,c.width,c.height);g.globalCompositeOperation='source-atop';g.fillStyle='#0b1020b4';g.fillRect(0,0,c.width,c.height);shades.set(key,c)
 }
 return c
}
function omen(v,e){
 const k=e.omenK;if(k<=.005)return
 const {g,W,H}=v,o=e.omenNow,since=e.time-o.strike,hit=Math.exp(-Math.max(0,since)*2.6),art=v.media.get('omen')
 const push=1.03+.012*Math.min(14,e.time-(o.born??=e.time)),w=Math.max(W,H*16/9)*push,h=w*9/16,x=(W-w)*.5+7*hit*sin(since*47),y=(H-h)*.3+9*hit*sin(since*61)
 g.save();g.globalAlpha=k;v.rect(0,0,W,H,'#070a18')
 if(art)g.drawImage(art,x,y,w,h)
 const cx=x+w*.566,cy=y+h*.51
 g.globalCompositeOperation='lighter'
 glowAt(g,'#6f9bff',cx,cy,w*.36,(.05+.3*hit)*k)
 for(let i=0;i<4;i++){
  const q=px((since-i*.17)/1.7);if(q<=0||q>=1)continue
  g.beginPath();g.ellipse(cx,cy,w*(.26+.6*out(q)),h*(.107+.42*out(q)),0,0,tau);g.strokeStyle=shade('#9fc0ff',.55*(1-q)*k);g.lineWidth=2+7*(1-q);g.stroke()
 }
 g.restore()
}
function chapter(v,e){
 const t=e.titleNow;if(!t)return
 const u=e.time-t.at,left=t.until-e.time;if(left<=0){e.titleNow=null;return}
 const {g,W,H}=v,phone=v.app.mobile,a=clamp(Math.min(u*2.2,left*1.6),0,1),y=H*(t.small?.27:.36),said=!!globalThis.TONGUE&&/[.?!]$/.test(tr(t.text)),size=(phone?1.35:1)*(t.small?t.sub?34:64:50)*(said?.72:1)
 g.save();g.globalAlpha=a
 g.save();g.translate(W/2,y);g.scale(1,.24);const s=g.createRadialGradient(0,0,0,0,0,W*.4);s.addColorStop(0,'#04050ad8');s.addColorStop(.6,'#04050a80');s.addColorStop(1,'#04050a00');g.fillStyle=s;g.fillRect(-W*.4,-W*.4,W*.8,W*.8);g.restore()
 v.text(t.text,W/2,y-(t.sub?size*.32:0),size,vert(g,y-size,size*1.4,'#fff8e6','#efcf93'),'center',said?prose():serif,said?500:700,said?0:size*.12,W*.8,true)
 if(t.sub){const w=Math.min(W*.5,520)*out(u*.9);score(g,W/2-w/2,y+size*.52,w,gold);v.text(t.sub,W/2,y+size*1.05,read(size*.42),'#e6dcc6','center',prose(),500,either(2,.2),W*.8,true)}
 g.restore()
}
function bark(v,e){
 const b=e.barkNow;if(!b)return
 const u=e.time-b.at,left=b.until-e.time;if(left<=0){e.barkNow=null;return}
 const {g,W}=v,phone=v.app.mobile,s=speaker(b.who),n=phone?27:19,r=phone?38:28,w=Math.min(W*.5,span(b.text)*n*1.06+r*2+70),h=r*2+4,x=W/2-w/2,y=(phone?30:96)+(v.frame.boss?20:0)+(e.bars||0)*v.H*.06-14*(1-out(u*5))
 g.save();g.globalAlpha=clamp(Math.min(u*6,left*3),0,1)
 v.rect(x+r,y,w-r,h,horiz(g,x+r,w-r,'#0b0d14ee','#0b0d14d8','#0b0d1400'));v.rect(x+r,y,(w-r)*.8,2,horiz(g,x+r,w*.8,s.c,shade(s.c,0)))
 if(!s.name){v.text(b.text,x+r+14,y+h*.5,read(n),s.c,'left',prose(),500,either(.3,0),w-r-30);g.restore();return}
 head(v,b.who,x+r,y+h/2,r,s.c)
 v.text(s.name,x+r*2+14,y+h*.27,n*.72,s.c,'left',serif,600,1,w*.5)
 v.text(b.text,x+r*2+14,y+h*.66,read(n),ivory,'left',prose(),500,either(.3,0),w-r*2-30)
 g.restore()
}
function pointer(v,e){
 const q=e.hintNow;if(!q||e.ending)return
 const {g,W,H}=v,pad=v.app.pad,u=e.time-q.since,beat=.5+.5*sin(v.time*4.6),c=shade('#ffe39a',.5+.5*beat),text=pad?q.phone:q.desk
 let x=W/2,y=H*.73
 if(pad){
  const {stick,buttons,right}=layout(v),h=H-(v.safeBottom||0)
  let r=80
  if(q.at==='stick'){({x,y}=stick);r=122}
  else if(q.at==='use'){x=right-392;y=h-274;r=74}
  else [x,y,r]=buttons[q.at]
  g.save();g.translate(x,y);arc(g,r+8+7*beat,c,5);arc(g,r+24+18*beat,shade('#ffe39a',.35*(1-beat)),3)
  if(q.at==='stick'){const a=-.7+.25*sin(v.time*2.2);g.rotate(a);poly(g,[r+18,-13,r+44,0,r+18,13],c)}
  g.restore();y-=r+56
 }
 const size=pad?26:20,w=span(text)*size*1.04+54
 x=clamp(x,w/2+20+(v.safeL||0),W-w/2-20-(v.safeR||0))
 g.save();g.globalAlpha=px(u*4);trim(g,x-w/2,y-size,w,size*2,gold,'#1b140bee',7,1.6);v.text(text,x,y+1,size,ivory,'center',ui,600,0,w-20);g.restore()
}
function talk(v,e){
 const l=e.lines[e.line],{g,W,H}=v,phone=v.app.mobile,s=speaker(l.who),mine=l.who===e.hero,u=e.time-e.lineAt
 const key=l.who+'/'+mine;if(e.seenWho!==key){e.lastWho=e.seenWho;e.seenWho=key;e.whoAt=v.time}
 const slide=out((v.time-e.whoAt)*4.2),size=H*(phone?.98:.86),band=phone?232:196
 const show=(who,right,k,dim)=>{
  const q=speaker(who),x=right?W-size*.93-(v.safeR||0)*.5+70*(1-k):-size*.07+(v.safeL||0)*.5-70*(1-k)
  // People of the port stand there whole, a little smaller than a portrait.
  if(q.figure){
   if(dim)return
   const h=H*(phone?.8:.74),w=h*2/3;g.save();g.globalAlpha=k;v.image(q.figure,(right?W-w*1.1:w*.12)+(v.safeL||0)*.5+(right?70:-70)*(1-k),H-h-(phone?34:40),w,h,'contain',.5,1);g.restore();return
  }
  if(!q.bust)return
  g.save();g.globalAlpha=k;const c=dim&&dimmed(v,q.bust);if(c)g.drawImage(c,x,H-size*.96,size*c.width/c.height,size);else if(!dim)v.image(q.bust,x,H-size,size,size,'contain',.5,1);g.restore()
 }
 // A close look at something: the painting fills the screen, nobody stands before it.
 const pic=l.pic&&v.media.get(l.pic)
 if(l.pic!==e.seenPic){e.seenPic=l.pic;e.picAt=v.time}
 if(pic){const k=out((v.time-e.picAt)*1.5),big=1.02+.0022*Math.min(24,v.time-e.picAt),w=Math.max(W,H*16/9)*big,h=w*9/16;g.save();g.globalAlpha=k;v.rect(0,0,W,H,'#06070c');g.drawImage(pic,(W-w)/2,(H-h)*.42,w,h);g.restore()}
 if(!pic&&e.lastWho&&e.lastWho!==key){const [w,m]=e.lastWho.split('/'),was=m==='true';if(was!==mine)show(isNaN(w)?w:+w,was,1,true)}
 if(!pic)show(l.who,mine,slide,false)
 v.rect(0,H-band*1.5,W,band*1.5,vert(g,H-band*1.5,band*1.5,'#06070c00','#06070cd6','#06070cf4'))
 const n=phone?34:25,x0=mine||pic?W*.1+(v.safeL||0):size*(s.bust?.74:s.figure?.62:.2)+(v.safeL||0)*.5,wide=(mine&&!pic?W-size*.72-x0:W*.94-x0)-(v.safeR||0)*.5,y=H-band
 v.text(s.name,x0,y+6,n*.86,s.c,'left',serif,700,2.5,wide)
 if(s.name)v.rect(x0,y+n*.86,Math.min(wide,300)*slide,2,horiz(g,x0,300,s.c,shade(s.c,0)))
 // Typed out letter by letter, in whichever language is shown.
 const rows=v.lines(l.text,wide,read(n),prose(),500);let left=Math.floor(u*e.speed*(globalThis.TONGUE?2.1:1))
 rows.slice(0,3).forEach((row,i)=>{const part=[...row].slice(0,Math.max(0,left)).join('');left-=[...row].length;if(part)v.text(own(part),x0,y+n*1.95+i*n*1.42,read(n),s.name?ivory:s.c,'left',prose(),500,either(.4,.1),undefined,true)})
 if(left>=0){const b=.5+.5*sin(v.time*5),X=x0+wide-14,Y=H-34-4*b;poly(g,[X-11,Y-7,X+11,Y-7,X,Y+7],shade(gold,.5+.5*b))}
 v.action('talkNext','继续',0,0,W,H,()=>e.advance())
}
/** Small bars at the top: an ember going cold, a wound, a held breath. */
function meters(v,e){
 const list=[...e.meters];if(!list.length)return
 const {g,W}=v,phone=v.app.mobile,w=phone?300:210,n=phone?23:16,gap=phone?26:18,total=list.length*w+(list.length-1)*gap,y=(phone?150:192)+(v.frame.boss?phone?70:0:0)
 list.forEach(([name,{k,c}],i)=>{
  const x=W/2-total/2+i*(w+gap),low=k<.28&&.5+.5*sin(v.time*9)
  v.rect(x-10,y-n*.9,w+20,n*2.3,'#07090dcc');v.text(name,x,y,n,low?shade('#ffd0c0',.6+.4*low):ivory,'left',serif,600,1,w-8)
  v.rect(x,y+n*.72,w,phone?9:6,'#000a');v.rect(x,y+n*.72,w*k,phone?9:6,horiz(g,x,w,shade(c,.55),c))
 })
}
function curtain(v,e){
 const {W,H,g}=v,a=e.dark
 if(a>.003)v.rect(0,0,W,H,'rgba(4,5,10,'+a.toFixed(3)+')')
 const end=e.ending;if(!end)return
 const u=e.time-end.at,phone=v.app.mobile,k=px(u*1.1),n=phone?58:46,y=H*(end.keep&&e.row?.22:.36)
 v.rect(0,0,W,H,'rgba(4,5,10,'+(.42*k).toFixed(3)+')')
 g.save();g.globalAlpha=k
 v.text(end.text,W/2,y,n*.66,antique,'center',serif,600,4,W*.8,true)
 score(g,W/2-300*out(u),y+n*.8,600*out(u),gold);lozenge(g,W/2,y+n*.8,6,'#ffdda8','#a26b3d')
 g.globalAlpha=px((u-.7)*1.2);v.text(end.ask,W/2,y+n*1.9,n,vert(g,y+n,n*1.6,'#fff8e6','#efcf93'),'center',prose(),either(700,500),either(3,.2),W*.86,true)
 g.restore()
 // What is left in the hand afterwards.
 const keep=e.row&&end.keep&&KEEPS[end.keep],s=keep?phone?150:118:0
 if(keep&&u>1.3){
  const a=px((u-1.3)*1.4),w=Math.min(W*.8,phone?720:560),x=W/2-w/2,Y=y+n*2.7,img=v.media.get('keeps');g.save();g.globalAlpha=a
  glowAt(g,'#ffcf73',x+s/2,Y+s/2,s*.9,.3*a)
  if(img){const q=img.naturalWidth/3;g.beginPath();g.roundRect(x,Y,s,s,10);g.save();g.clip();g.drawImage(img,keep.art%3*q,Math.floor(keep.art/3)*q,q,q,x,Y,s,s);g.restore();g.strokeStyle=shade('#e4bf79',.8);g.lineWidth=1.6;g.stroke()}
  v.text('得到信物',x+s+26,Y+s*.2,n*.36,antique,'left',serif,600,2);v.text(keep.name,x+s+26,Y+s*.5,n*.6,ivory,'left',serif,700,1.5,w-s-26);v.text(keep.line,x+s+26,Y+s*.82,read(n*.4),pale,'left',prose(),500,either(.4,0),w-s-26);g.restore()
 }
 if(u>1.5){const w=phone?360:270,h=phone?86:58;v.button('storyDone',!e.row?'返回标题':e.id==='opening'?'开始冒险':'回到冒险',W/2-w/2,keep?Math.min(H-h-26,y+n*2.7+s+(phone?34:44)):H*.72,w,h,()=>v.app.finishStory(),true)}
}
/** Drawn after the ordinary interface, or alone while nobody may act. */
export function drawStory(v,e){
 const {W,H,g}=v,phone=v.app.mobile,still=e.quiet||e.talking
 e.bars=clamp((e.bars||0)+(still?1:-1)*.07,0,1)
 omen(v,e)
 if(still&&!e.talking)v.action('storyWait','',0,0,W,H,()=>{})
 if(e.bars>0){const h=H*.075*out(e.bars);v.rect(0,0,W,h,'#05060a');v.rect(0,H-h,W,h,'#05060a')}
 if(e.talking)talk(v,e)
 else if(!v.panel&&!e.actor.dealt)pointer(v,e)
 if(!still)meters(v,e)
 chapter(v,e);if(!e.talking)bark(v,e)
 curtain(v,e)
 if(!e.ending&&!v.panel&&!e.actor.dealt){const w=phone?142:104,h=phone?60:40;v.button(e.leap?'introSkip':'storySkip','跳过',W-(v.safeR||0)-w-(phone?28:24),phone?(still?16:246):(still?14:210),w,h,()=>e.leap?e.leap():v.ask('跳过这一段？',e.row?'跳过不会得到奖励和信物。以后随时可以从“故事”里重看。':'以后可以在标题页的“第一章”重看。',()=>v.app.finishStory(),'跳过'))}
}
