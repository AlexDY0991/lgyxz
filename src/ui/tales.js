/** 故事: the main chapters on the left, five to a volume, the eight heroes' own
 * chapters on the right, and below them what they left behind. A part of its
 * own (build.mjs), same page on phones and desktops. */
import {either} from '../tongue.js'
import {heroes} from '../core.js'
import {level} from '../loot.js'
import {TALES,KEEPS,told,shut,keepsOf,keepOf,CARD_SHUT} from '../tales/list.js'
import {BELLS} from '../marks.js'
import {glowAt,shade} from '../ink.js'
import {questTabs,offerTale} from './nightdoor.js'
import {trim,vert,horiz,score,mark,ivory,antique,gold,jade,pale,dim,serif,ui} from './base.js'

const VOLUMES=['第一卷 · 没有亮的天','第二卷 · 不肯放手的人','第三卷 · 没有人听见的话','港口 · 港口的人']
/** One tile of the sheet with the nine keepsakes. */
export function keepIcon(v,id,x,y,size,lit=true){
 const img=v.media.get('keeps'),g=v.g,k=KEEPS[id];if(!img||!k)return
 const n=img.naturalWidth/3;g.save();if(!lit)g.globalAlpha*=.16
 g.beginPath();g.roundRect(x,y,size,size,size*.09);g.clip();g.drawImage(img,k.art%3*n,Math.floor(k.art/3)*n,n,n,x,y,size,size);g.restore()
}
export const keepText=id=>id==='flint'?'带着进副本：每一局可以多换一次牌':KEEPS[id]?'带着进副本：第一次选钟印，必有一张'+BELLS[KEEPS[id].bell].name+'的牌':''
const start=offerTale
export function talePage(v){
 const p=v.profile,g=v.g,lv=level(p),n=TALES.filter(t=>told(p,t.id)).length,{x,y}=v.shell('故事',n+' / '+TALES.length,1240,724),l=x+34,w=540,r=l+w+26,rw=1240-68-w-26
 questTabs(v,x,y,2)
 const all=TALES.filter(t=>t.part),port=TALES.filter(t=>t.of),own=TALES.filter(t=>t.hero),next=TALES.find(t=>!told(p,t.id)&&!shut(p,t,lv))
 // Five chapters to a volume; it opens on the one being read.
 const chapters=Math.ceil(all.length/5),vols=chapters+(port.length?1:0),two=vols>1,vol=two?v.volume??(next?.of?chapters:Math.floor(((next?.part||1)-1)/5)):0,main=vol===chapters?port:all.slice(vol*5,vol*5+5),top=two?152:102,step=two?109:118,bw=(w+8)/vols
 if(two)for(const [i,name] of VOLUMES.slice(0,vols).entries())v.button('vol-'+i,vols>2?name.split(' · ')[1]:name,l+i*bw,y+94,bw-8,48,()=>{v.volume=i;v.refresh()},vol===i)
 main.forEach((t,i)=>{
  const h=step-10,Y=y+top+i*step,done=told(p,t.id),why=shut(p,t,lv),now=t===next,on=v.action('tale-'+t.id,t.name,l,Y,w,h,()=>start(v,t))
  g.save();g.beginPath();g.roundRect(l,Y,w,h,7);g.clip()
  v.rect(l,Y,w,h,'#0e1118')
  if(!why||done){g.globalAlpha=on?1:.86;v.image(t.pic||'tale'+t.part,l+w-300,Y,300,h,'cover',.5,.5);g.globalAlpha=1}
  v.rect(l+w-301,Y,301,h,horiz(g,l+w-301,301,'#0e1118','#0e1118c8','#0e111855','#0e111822'));g.restore()
  trim(g,l,Y,w,h,on||now?gold:done?'#3f6a55':why?'#3a332a':'#6d5636',null,7,on||now?2.2:1.3)
  const [chapter,name]=t.of?[t.of,t.name]:t.name.split(' · ')
  v.text(chapter,l+22,Y+22,20,why?dim:antique,'left',serif,600,2,330)
  v.text(name,l+22,Y+50,28,why?dim:done?'#cfe4d8':ivory,'left',serif,700,1.5,360)
  v.text(why||t.line,l+22,Y+79,18.5,why===CARD_SHUT?gold:why?'#b98a6a':pale,'left',ui,500,0,390)
  if(done)mark(g,'check',l+w-34,Y+28,26,jade,1.8)
  else if(why)mark(g,'lock',l+w-34,Y+28,24,dim)
  else{glowAt(g,'#ffcf73',l+w-34,Y+28,30,.5+.2*Math.sin(v.time*3));mark(g,'play',l+w-34,Y+28,26,gold,1.8)}
 })
 // 人物章: who, from which level, and what they left.
 const cw=(rw-3*10)/4,ch=196
 own.forEach((t,i)=>{
  const X=r+i%4*(cw+10),Y=y+102+Math.floor(i/4)*(ch+10),h=heroes[t.hero-1],done=told(p,t.id),why=shut(p,t,lv),on=v.action('tale-'+t.id,t.name,X,Y,cw,ch,()=>start(v,t))
  g.save();g.beginPath();g.roundRect(X,Y,cw,ch,7);g.clip()
  v.rect(X,Y,cw,ch,vert(g,Y,ch,shade(h.color,why?.12:.34),'#0d1017'))
  g.globalAlpha=why?.3:1;const s=ch*1.12;v.image('bust'+t.hero,X+cw/2-s/2,Y+6,s,s,'contain',.5,1);g.globalAlpha=1
  v.rect(X,Y+ch*.46,cw,ch*.54,vert(g,Y+ch*.46,ch*.54,'#0b0d1300','#0b0d13d8','#0b0d13fa'));g.restore()
  trim(g,X,Y,cw,ch,on||t===next?gold:done?'#3f6a55':why?'#3a332a':h.color,null,7,on||t===next?2.2:1.3)
  v.text(h.name,X+cw/2,Y+ch-60,18,why?dim:h.color,'center',serif,600,1,cw-12)
  v.text(t.name,X+cw/2,Y+ch-37,either(20,17),why?dim:ivory,'center',serif,700,either(.5,0),cw-10)
  v.text(why||(done?'已看过':'可以看了'),X+cw/2,Y+ch-14,16,why?'#b98a6a':done?jade:gold,'center',ui,600,0,cw-10)
 })
 // 信物: tap one to carry it.
 const K=y+102+2*(ch+10)+6,have=keepsOf(p),held=keepOf(p),ids=Object.keys(KEEPS),size=(rw-8*8)/9
 v.heading('信物',r,K+18,rw,have.length+' / '+ids.length)
 ids.forEach((id,i)=>{
  const X=r+i*(size+8),Y=K+38,mine=have.includes(id),sel=held===id
  const on=v.action('keep-'+id,KEEPS[id].name,X,Y,size,size,()=>{if(!mine)return v.notice('完成对应的故事后得到');v.keepAt=id;v.app.send({op:'keep',id})})
  trim(g,X,Y,size,size,sel?gold:on?antique:'#4b4132','#080b1c',6,sel?2.6:1.2);keepIcon(v,id,X+2,Y+2,size-4,mine);if(sel)glowAt(g,'#ffcf73',X+size/2,Y+size,24,.6,12)
 })
 const show=KEEPS[held]?held:have[0]
 if(show){v.text(KEEPS[show].name,r,K+size+62,21,gold,'left',serif,700,1,170);v.text(KEEPS[show].line,r+either(180,186),K+size+62,18,pale,'left',ui,500,0,rw-186);v.text(keepText(show),r,K+size+91,18.5,antique,'left',ui,500,0,rw)}
 else v.para('每看完一章人物章，会留下一件信物。带着它进副本，会先敲响那个人的钟。',r,K+size+64,rw,19,pale,28,ui,2)
}
