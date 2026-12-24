/** English words for everything the game draws. en.txt lists each Chinese
 * phrase with its English; {} stands for a part that changes. Nothing in the
 * rest of the game knows about this: fillText, measureText and the texts of
 * the dialogs are swapped on their way to the screen. */
import table from './en.txt'

const HAN=/\p{Script=Han}/u,WIDE=/[\u3000-\u303f\uff00-\uffef]/,OWN='\u2060'
// Spaces next to a Chinese character are only spacing.
const snug=s=>s.replace(/ *([\u3000-\u303f\u3400-\u9fff\uff00-\uffef“”…]) */g,'$1')
const hans=s=>{let n=0;for(const c of s)if(HAN.test(c))n++;return n}
const CUT=/(\s*[·\n]\s*|\s+\/\s+|\s{2,}|\t)/
// Taken apart at the strongest marks first.
const SOFT=[/([「」『』《》【】“”（）])/,/([。！？；]|…+)/,/(：)/,/(，)/,/([、 ])/]
const latin={'，':', ','。':'. ','！':'! ','？':'? ','；':'; ','：':': ','、':', ','（':' (','）':') ','「':' “','」':'” ','『':' ‘','』':'’ ','《':' ','》':' ','【':' [','】':'] ','“':' “','”':'” ','　':' '}
const neat=s=>s.replace(/ {2,}/g,' ').replace(/ ([,.!?;:)\]])/g,'$1').replace(/([(\[]) /g,'$1').trim()

const exact=new Map(),shapes=[],by=new Map()
for(const l of table.split('\n')){
 if(!l||l[0]==='#')continue
 const [zh,en]=l.split('\t');if(!en)continue
 const key=snug(zh)
 if(!zh.includes('{}')){if(!exact.has(key))exact.set(key,en);continue}
 const bits=key.split('{}'),fixed=bits.join('')
 shapes.push({bits,fixed,en,raw:zh.split('{}'),size:hans(fixed)*4+fixed.length})
}
{
 // Each phrase waits under its rarest character, so few are ever tried.
 const often=new Map()
 for(const q of shapes)for(const c of new Set(q.fixed))if(HAN.test(c))often.set(c,(often.get(c)||0)+1)
 for(const q of shapes){
  let rare='';for(const c of new Set(q.fixed))if(HAN.test(c)&&(!rare||often.get(c)<often.get(rare)))rare=c
  if(!by.has(rare))by.set(rare,[]);by.get(rare).push(q)
 }
}
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,' *')
const plural=s=>s.includes('[')?s.replace(/\[([^\]|]*)(?:\|([^\]]*))?\]/g,(m,one,many,at)=>{
 const n=s.slice(0,at).match(/(\d[\d,.]*)(?=\D*$)/),single=n&&+n[1].replace(/,/g,'')===1
 return many===undefined?single?'':one:single?one:many
}):s
const fill=(en,args)=>{let i=0;return plural(en.replace(/\{(\d?)\}/g,(m,k)=>args[k?k-1:i++]??''))}

// Every step answers [English, how many Chinese characters are left].
const none=s=>[s,hans(s)]
function phrase(s,deep){
 if(!HAN.test(s))return [WIDE.test(s)?neat(s.replace(/[\u3000-\u303f\uff00-\uffef]/g,c=>latin[c]??c)):s,0]
 const key=snug(s.trim()),hit=exact.get(key)
 if(hit!==undefined)return [hit,0]
 let best=none(s)
 const better=q=>{if(q[1]<best[1])best=q;return !q[1]}
 if(deep<4){
  const tries=[];for(const c of new Set(key))for(const q of by.get(c)||[])if(q.bits.every(b=>!b||key.includes(b.trim())))tries.push(q)
  tries.sort((a,b)=>b.size-a.size)
  for(const q of tries.slice(0,14)){
   // As written first, spaces and all, which keeps two moving parts apart.
   const m=s.trim().match(q.as||=new RegExp('^'+q.raw.map(b=>b.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('(.*?)')+'$','s'))||key.match(q.re||=new RegExp('^'+q.bits.map(escape).join('(.*?)')+'$','s'))
   if(!m)continue
   let left=0;const args=m.slice(1).map(a=>{const [e,n]=whole(a,deep+1);left+=n;return e})
   if(better([fill(q.en,args),left]))return best
  }
 }
 const two=pair(key);if(two)return [two,0]
 for(const mark of SOFT)if(mark.test(s.trim())){
  let left=0;const out=s.trim().split(mark).map(b=>{if(!b)return '';if(latin[b])return latin[b];if(b===' '||b[0]==='…')return b;const [e,n]=phrase(b,deep+1);left+=n;return e})
  if(better([neat(out.join('')),left]))return best
 }
 return best
}
/** Gear is named from two words: 锻铁 + 重甲. */
function pair(s){
 if(s.length>8)return ''
 for(let i=s.length-1;i>0;i--){const a=exact.get(s.slice(0,i)),b=exact.get(s.slice(i));if(a&&b)return a+' '+b}
 return ''
}
function whole(s,deep=0){
 if(!CUT.test(s))return phrase(s,deep)
 let left=0
 const out=s.split(CUT).map((b,i)=>{if(i%2)return b;const [e,n]=phrase(b,deep);left+=n;return e}).join('')
 if(left){const q=phrase(s.replace(CUT,m=>m),deep+1);if(q[1]<left)return q}
 return [out,left]
}
const known=new Map(),missed=new Set()
export function tr(s){
 if(s[0]===OWN)return s.slice(1)
 let e=known.get(s)
 if(e===undefined){
  if(!HAN.test(s)&&!WIDE.test(s))e=s
  else{
   const [a,z]=[s.match(/^\s*/)[0],s.match(/\s*$/)[0]],[t,left]=whole(s)
   e=a+t.trim()+z
   if(left)missed.add(s)
  }
  if(known.size>5000)known.clear()
  known.set(s,e)
 }
 return e
}

let ruler
const widths=new Map()
/** Width in ems, which is what a count of Chinese characters stands for. */
function span(s){
 const e=tr(s);if(e===s)return s.length
 let w=widths.get(e)
 if(w===undefined){
  if(!ruler){ruler=document.createElement('canvas').getContext('2d');ruler.font='600 100px system-ui,sans-serif'}
  widths.set(e,w=measure.call(ruler,e).width/100)
 }
 return w
}
const P=CanvasRenderingContext2D.prototype,plainly=P.measureText,plain=new Map()
/** Small capitals cannot be read on a phone: below this size the title letters
 * give way to the ordinary ones. */
const READ=15.5
const face=(g,always)=>{
 const f=g.font;if(!f.includes('Cinzel'))return f
 const t=g.getTransform(),size=sizeOf(f)*Math.hypot(t.a,t.b)/(g.canvas.id==='ui'?devicePixelRatio||1:1)
 if(!always&&(size>=READ||!g.canvas.id))return f
 let q=plain.get(f);if(!q){if(plain.size>400)plain.clear();plain.set(f,q=f.replace(/([\d.]+)px.*$/s,'$1px system-ui,-apple-system,"PingFang SC",sans-serif'))}
 return q
}
const measure=function(s){const f=this.font,q=face(this);if(q===f)return plainly.call(this,s);this.font=q;const m=plainly.call(this,s);this.font=f;return m}
const sizeOf=font=>+(font.match(/([\d.]+)px/)?.[1]||16)
/** English takes more room than Chinese: first smaller, then narrower. */
const draw=old=>function(s,x,y,max){
 s=String(s);const e=tr(s)
 const was=this.font;let font=face(this);if(font!==was)this.font=font
 if(e===s||s[0]===OWN){if(max===undefined)old.call(this,e,x,y);else old.call(this,e,x,y,max);if(font!==was)this.font=was;return}
 const size=sizeOf(font),gap=parseFloat(this.letterSpacing)||0
 let room=max??measure.call(this,s).width*1.55+size*1.2
 if(gap)this.letterSpacing=gap*.3+'px'
 let w=measure.call(this,e).width
 if(room/w<.82){const q=face(this,true);if(q!==font){this.font=font=q;w=measure.call(this,e).width}}
 if(w>room){
  const k=Math.max(room/w,.7);this.font=font.replace(/([\d.]+)px/,(size*k).toFixed(2)+'px')
 }
 if(max===undefined)old.call(this,e,x,y);else old.call(this,e,x,y,max)
 this.font=was;if(gap)this.letterSpacing=gap+'px'
}
/** Lines break between words. */
function lines(str,width,size=15.5,font,weight=400){
 const g=this.g,out=[];g.save()
 if(this.app.mobile&&size<22)size=Math.max(size,Math.min(22,Math.round(size*1.22)))
 g.font=weight+' '+size+'px '+(font||'system-ui,sans-serif')
 for(const s of tr(String(str)).split('\n')){
  let line=''
  for(const word of s.split(' ')){
   const more=line?line+' '+word:word
   if(line&&measure.call(g,more).width>width){out.push(line);line=word}else line=more
  }
  if(line||!s)out.push(line)
 }
 g.restore();return out
}

const attrs=['placeholder','aria-label','title','alt','data-none'],swapped=new Map()
const mine=n=>(n.nodeType===1?n:n.parentElement)?.closest('[data-own],script,style,template')
function text(n){
 if(!HAN.test(n.data)||mine(n))return
 const zh=n.data,en=tr(zh);if(en!==zh){swapped.set(n,[zh,en]);n.data=en}
}
function element(n){
 for(const a of attrs){const zh=n.getAttribute(a);if(zh&&HAN.test(zh)&&!mine(n)){const en=tr(zh);if(en!==zh){const old=swapped.get(n)||{};old[a]=[zh,en];swapped.set(n,old);n.setAttribute(a,en)}}}
}
function walk(n){
 if(n.nodeType===3)return text(n)
 if(n.nodeType!==1||n.localName==='script'||n.localName==='style'||n.localName==='template')return
 element(n);for(const c of n.childNodes)walk(c)
}
export function start(Base){
 const old={fillText:P.fillText,strokeText:P.strokeText,measureText:plainly,lines:Base.prototype.lines,para:Base.prototype.para}
 P.fillText=draw(old.fillText);P.strokeText=draw(old.strokeText);P.measureText=function(s){return measure.call(this,tr(String(s)))}
 Base.prototype.lines=lines
 // A paragraph keeps to the height its Chinese has, by smaller type.
 Base.prototype.para=function(str,x,y,width,size=15.4,c,gap=25,font,most=20,weight=400){
  const g=this.g;g.save();g.font=weight+' '+size+'px '+(font||'system-ui,sans-serif')
  const rows=String(str).split('\n').reduce((n,s)=>n+Math.max(1,Math.ceil(measure.call(g,s).width/width)),0);g.restore()
  const tall=Math.min(most,rows)*gap*1.12+2
  let k=1,list=lines.call(this,str,width,size,font,weight)
  while(list.length*gap*k>tall&&k>.72){k-=.07;list=lines.call(this,str,width,size*k,font,weight)}
  if(list.length*k>most+.5)list=list.slice(0,Math.ceil(most/k))
  list.forEach((line,i)=>this.text(line,x,y+gap*k*i,size*k,c,'left',font,weight,0,width))
  return list.length*gap*k
 }
 const eye=new MutationObserver(list=>{
  for(const m of list){
   if(m.type==='characterData')text(m.target)
   else if(m.type==='attributes')element(m.target)
   else m.addedNodes.forEach(walk)
  }
  if(swapped.size>900)for(const n of swapped.keys())if(!n.isConnected)swapped.delete(n)
 })
 walk(document.body);const title=document.title;document.title='Legends of Longge'
 eye.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs})
 return {tr,span,missed,stop(){
  eye.disconnect();document.title=title
  for(const [n,q] of swapped)if(n.isConnected){if(n.nodeType===3){if(n.data===q[1])n.data=q[0]}else for(const a in q)if(n.getAttribute(a)===q[a][1])n.setAttribute(a,q[a][0])}
  swapped.clear()
  P.fillText=old.fillText;P.strokeText=old.strokeText;P.measureText=old.measureText;Base.prototype.lines=old.lines;Base.prototype.para=old.para
 }}
}
