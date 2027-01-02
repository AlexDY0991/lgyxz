/** Shared landscape armory. All positions are a local view over the room inventory. */
import {heroes,clamp,LEVEL_CAP} from '../core.js'
import {wayText} from '../styles.js'
import {MATS,materials,armorOf,scoreOf,wearError,STAT_HELP,SAFE_UP,upCost,sellGold} from '../gear.js'
import {level,full,required,stats,slots,gearName,rarity,slotNames,better,protectedBy,haulText,salvageAll} from '../loot.js'
import {either} from '../tongue.js'
import {COLS,ROWS,footprint,entries,pack,fits} from './bag-grid.js'
import {wants,grab,held,use,over,play,drop,stepOf,stoneOrigin} from './anvil.js'
import {openArmory,bulkActions,upgrades,itemInfo,compare,tabs} from './armory.js'
import {gold,ivory,antique,jade,danger,pale,dim,mark,coin,trim,ui,serif,number,vert,horiz,emblem,cutPath} from './base.js'
import {line,lozenge} from '../ink.js'

const metal='#a98757',rub='#5a4837',black='#090c10',amber='#f8d58c'
const stone=k=>k==='soul'||k==='bless'
const box=(g,x,y,w,h,ink=rub,fill=black)=>{
 trim(g,x,y,w,h,ink,fill,4,1.6)
 trim(g,x+3,y+3,w-6,h-6,'#fdf1be18',null,2)
}
function rail(g,x,y,w){
 line(g,[x,y,x+w,y],horiz(g,x,w,'#49372340','#c2a26f','#49372340'),1.5)
 lozenge(g,x+w/2,y,5,metal)
}
const text=(v,s,x,y,n,c,w)=>v.center(s,x,y,n,c,0,ui,500,w)
function button(v,id,label,x,y,w,cb,on=true,main=false){
 const h=v.app.pad?58:38
 const hot=v.action(id,label,x,y,w,h,cb,null,on)
 const ink=!on?'#49453e':main||hot?amber:metal
 box(v.g,x+2,y+2,w-4,h-4,ink,vert(v.g,y,h-2,...(main?['#70532e','#412d19','#382417']:['#2c3034','#191c21','#111316'])))
 v.center(label,x+w/2,y+h/2,v.app.pad?22:17,on?main?amber:ivory:dim,1,serif,600,w-14)
}
const zone=(v,id,label,x,y,w,h,cb,piece)=>{
 if(!v.active)return
 v.action(id,label,x,y,w,h,cb)
 v.areas.at(-1).piece=piece
}
const resolve=(v,key)=>v.profile.bag.find(t=>t.uid===key&&t.page===0)
const live=v=>['bag','sheet'].includes(v.panel)&&!v.peek&&v.armory?.tab<=1&&!v.armory.bulk&&!v.armory.extra&&!v.app.modal&&!v.app.typing&&!v.app.rejoining
function select(v,key){
 const q=v.armory
 if(typeof key==='string'){
  if(stone(key)){grab(v,key);q.uid=null;q.material=null}
  else {drop(v);q.material=q.material===key?null:key;q.uid=null}
  return
 }
 const t=resolve(v,key)
 if(!t)return
 if(!use(v,t)){q.material=null;q.uid=q.uid===key?null:key}
}
function destination(v,hand){
 const {x,y,s,layout}=v.armory.grid,at=layout.find(t=>t.key===hand.key)
 if(!at){
  const t=resolve(v,hand.key)
  if(!t||!v.profile.equip.includes(t.uid))return null
  const [w,h]=footprint(t),piece={key:t.uid,w,h}
  const i=clamp(Math.floor((hand.x-x)/s),0,COLS-w),j=clamp(Math.floor((hand.y-y)/s),0,ROWS-h)
  return {at:piece,i,j,ok:fits(layout,piece,i,j,v.armory.page)}
 }
 const i=Math.floor((hand.x-x)/s)-hand.dx,j=Math.floor((hand.y-y)/s)-hand.dy
 return {at,i,j,ok:fits(layout,at,i,j,v.armory.page)}
}
function release(v,h){
 const q=v.armory,b=v.hit(h.x,h.y)?.piece
 if(!h.moved)return h.key==null?openArmory(v,1):select(v,h.key)
 const t=resolve(v,h.key),target=b&&resolve(v,b.key)
 if(stone(h.key)&&target){
  if(!(v.profile[h.key]>0))return
  if(held(v)!==h.key)grab(v,h.key)
  q.uid=null;q.material=null;use(v,target);return
 }
 if(t&&b?.slot===t.slot&&!v.profile.equip.includes(t.uid)){
  const reason=wearError(v.profile.hero,level(v.profile),t)
  if(reason)return v.notice(reason)
  drop(v);q.uid=null;v.gear({op:'equip',uid:t.uid});return
 }
 const {x,y,s}=q.grid
 if(h.x<x||h.x>=x+COLS*s||h.y<y||h.y>=y+ROWS*s)return
 const d=destination(v,h)
 if(t&&v.profile.equip.includes(t.uid)){
  if(d?.ok){
   q.returning={...d.at,x:d.i,y:d.j,page:q.page}
   drop(v);q.uid=null;v.gear({op:'equip',uid:t.uid})
  }
  return
 }
 if(d?.ok)Object.assign(d.at,{x:d.i,y:d.j,page:q.page})
}
// Capture only item gestures before the game's tap-on-down handler.
// A cancelled pointer can never consume a stone or commit a swap.
function bind(v){
 if(v.bagInput)return
 let h
 const handle=e=>{
  const q=v.armory,x=e.clientX/v.scale,y=e.clientY/v.scale
  if(e.type==='pointerdown'){
   if(e.target!==v.canvas||!live(v)||!q.grid)return
   const a=v.hit(x,y)
   if(h){e.stopPropagation();return}
   if(e.button===2&&!v.app.pad){
    e.stopPropagation();e.preventDefault()
    if(held(v)){drop(v);return}
    const t=resolve(v,a?.piece?.key)
    if(!t)return
    const why=!v.profile.equip.includes(t.uid)&&wearError(v.profile.hero,level(v.profile),t)
    if(why)return v.notice(why)
    q.uid=null;q.material=null;v.gear({op:'equip',uid:t.uid});return
   }
   if(e.button!==0||!a?.piece)return
   const s=q.grid.s
   q.hand=h={q,id:e.pointerId,key:a.piece.key,x,y,ox:x,oy:y,dx:Math.floor((x-a.x)/s),dy:Math.floor((y-a.y)/s)}
   try{v.canvas.setPointerCapture(e.pointerId)}catch{}
  }else if(h?.id!==e.pointerId)return
  e.stopPropagation()
  if(e.cancelable)e.preventDefault()
  h.x=x;h.y=y
  if(Math.hypot(x-h.ox,y-h.oy)>15)h.moved=true
  if(e.type==='pointerdown'||e.type==='pointermove')return
  const end=h;h=null;end.q.hand=null
  if(e.type==='pointerup'&&live(v)&&q===end.q){v.app.cue?.('tap');release(v,end)}
 }
 for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,handle,true)
 window.addEventListener('blur',()=>{if(h)h.q.hand=null;h=null})
 v.bagInput=true
}

function socket(v,p,item,i,x,y,w,h){
 const g=v.g,q=v.armory,k=item?.uid,c=item?rarity[item.rank]:rub
 const carrying=q.hand?.moved&&resolve(v,q.hand.key)
 const legal=carrying&&carrying.slot===i
 box(g,x,y,w,h,legal?jade:c,vert(g,y,h,'#272728','#090a0d','#211f20'))
 if(item){
  v.gearPicture(item,x+4,y+4,w-8,h-8)
  const up=stepOf(v,item)
  if(up)v.text('+'+up,x+w-5,y+(w<60?12:18),w<60?15:21,up>6?amber:ivory,'right',number,700,0,w-8,true)
 }else mark(g,['duel','hero','gear','hero','hero','skill','skill'][i],x+w/2,y+h*.41,33,'#776958')
 if(w>=60){
  v.rect(x+3,y+h-33,w-6,30,vert(g,y+h-33,30,'#05070b00','#05070bdb','#05070bf7'))
  v.text(slotNames[i],x+w/2,y+h-15,18,item?ivory:antique,'center',ui,500,0,w-8,true)
 }
 if(item&&(q.tab===1||!v.app.pad))over(v,item,x+(w-Math.min(w,h))/2,y+(h-Math.min(w,h))/2,Math.min(w,h))
 if(legal)trim(g,x-3,y-3,w+6,h+6,jade,null,4,3)
 zone(v,q.tab===1&&item?'item'+k:'worn'+i,item?gearName(item):slotNames[i],x,y,w,h,()=>item?select(v,k):openArmory(v,1),{key:k,slot:i})
}
function portrait(v,p,x,y,w){
 const g=v.g,q=v.armory,hero=heroes[p.hero-1],st=stats(p),cx=x+w/2,items=slots(p),high=624
 box(g,x,y,w,high,metal)
 g.save();cutPath(g,x+4,y+4,w-8,high-8,3);g.clip()
 v.image('hero'+p.hero,x+2,y+2,w-4,high-4,'cover',.5,.03)
 v.rect(x,y,w,high,horiz(g,x,w,'#050609e6','#10111700','#10111700','#050609e6'))
 v.rect(x,y+340,w,285,vert(g,y+340,285,'#080a0e00','#0a0e16cf','#08090dfd'))
 for(let i=0;i<2;i++){
  g.beginPath();g.arc(cx,y+264,w*.44+i*7,3.49,5.94)
  g.strokeStyle=i?'#eac28159':'#b1976a44';g.lineWidth=i?1.7:1;g.stroke()
 }
 for(let i=0;i<=32;i++){
  const a=3.49+i*2.45/32,r=w*.44+7,l=i%4?4:10
  line(g,[cx+r*Math.cos(a),y+264+r*Math.sin(a),cx+(r+l)*Math.cos(a),y+264+(r+l)*Math.sin(a)],'#dfbd7d96',1.3)
 }
 g.restore()
 const n=98
 for(let i=0;i<7;i++){
  const [side,row]=[[0,1],[0,0],[1,1],[0,2],[1,2],[1,0],[1,3]][i]
  socket(v,p,items[i],i,x+(side?w-n-20:20),y+22+row*113,n,n)
 }
 v.text(p.name||hero.name,cx,y+418,36,ivory,'center',serif,600,2,w-254,true)
 v.text('Lv. '+st.lv+'  ·  '+wayText(p,hero),cx,y+459,22,gold,'center',ui,500,0,w-205,true)
 rail(g,x+40,y+491,w-80)
 const row=[['生命',st.hp],['威力',Math.round(st.power)],['护甲',st.arm],['评分',scoreOf(items,p.inlay)]]
 row.forEach(([s,z],i)=>{
  const X=x+24+(i+.5)*(w-48)/4
  text(v,s,X,y+528,20,antique,(w-52)/4)
  v.center(coin(z),X,y+567,30,i===3?amber:ivory,0,number,600,w/4-20)
  if(i)v.divider(X-(w-48)/8,y+523,55)
 })

 v.rect(x+30,y+601,w-60,2,rub)
 lozenge(g,cx,y+602,5,gold)
}
function attributes(v,p,x,y,w){
 const q=v.armory,st=stats(p),g=v.g
 v.text('角色属性',x,y+26,28,gold,'left',serif,600,2)
 v.text(armorOf(p.hero),x+w,y+26,21,pale,'right',ui)
 rail(g,x,y+57,w)
 tabs(v,'statTab',['基础','进阶'],q.extraStats?1:0,x,y+60,w,i=>{q.extraStats=!!i;q.stat=null},56)
 const at=q.extraStats?10:0
 v.attributeRows(st).slice(at,at+10).forEach(([label,value,key,source,,main],i)=>{
  const X=x+i%2*(w/2+8),Y=y+160+Math.floor(i/2)*61,a=w/2-8
  const hot=v.action('stat'+key,label,X,Y-26,a,52,()=>q.stat={key,source})
  v.rect(X,Y-26,a,52,horiz(g,X,a,q.stat?.key===key||hot?'#85633780':'#37455355','#191a20'))
  v.text(label,X+14,Y,21,main?jade:antique,'left',ui,500,0,a*.59)
  v.text(value,X+a-12,Y,23,ivory,'right',number,500,0,a*.35)
 })
 if(q.stat){
  text(v,q.stat.source,x+w/2,y+456,22,amber,w)
  v.para(STAT_HELP[q.stat.key]||'',x,y+493,w,20,pale,25,ui,2)
 }else{
  const lo=required(st.lv),total=Math.max(1,required(st.lv+1)-lo),part=full(p)?1:clamp((p.xp-lo)/total,0,1)
  const label=full(p)?st.lv<LEVEL_CAP?'有月卡才能继续升级':'已满级':'经验  '+Math.floor(p.xp-lo)+' / '+total
  v.text(label,x+12,y+480,22,antique,'left',ui,500,0,w-115)
  v.text(Math.floor(part*100)+'%',x+w-12,y+480,22,jade,'right',number)
  const a=x+14,b=y+516,width=w-28
  box(g,a-4,b-4,width+8,17)
  v.rect(a,b,width*part,9,horiz(g,a,width,'#285c55','#77c6ad','#e2cd97'))
  lozenge(g,a+part*width,b+4,6,ivory)
 }
 button(v,'detailsBag','更换装备',x,y+567,w/2-7,()=>openArmory(v,1),true,true)
 button(v,'detailsSkills','招式配置',x+w/2+7,y+567,w/2-7,()=>v.open('skills'))
}
function detail(v,p,t,x,y,w){
 const q=v.armory,g=v.g,wear=p.equip.includes(t.uid),hub=v.frame.zone===8
 box(g,x-6,y-6,w+12,648,metal,vert(g,y,648,'#201d1a','#101319','#111116'))
 const b=w>=668?652:552,a=x+(w-b)/2
 if(b===652)compare(v,p,t,a,y,false)
 else itemInfo(v,p,t,a,y)
 if(wear&&q.tab===1&&v.app.pad)zone(v,'item'+t.uid,gearName(t),a+126,y+10,b-140,95,()=>select(v,t.uid),{key:t.uid,slot:t.slot})
 const why=wear?'':wearError(p.hero,level(p),t),locked=protectedBy(p,t)
 const send=op=>v.gear({op,uid:t.uid})
 button(v,'showStats',q.tab?'收起':'返回属性',a,y+505,b*.23,()=>q.uid=null)
 button(v,'equip',wear?'卸下':why||'装备',a+b*.24,y+505,b*.43,()=>send('equip'),!why,true)
 button(v,'forge','前往锻造',a+b*.68,y+505,b*.32,()=>openArmory(v,3,t.uid))
 button(v,'lock',t.lock?'解锁':'上锁',a,y+572,b*.19,()=>send('lock'))
 button(v,'store','存入仓库',a+b*.2,y+572,b*.28,()=>send('deposit'),hub&&!locked&&!t.bind)
 button(v,'dismantle','拆解',a+b*.49,y+572,b*.2,()=>v.ask('确认拆解',gearName(t)+' 将被永久拆解，获得 '+haulText(salvageAll([t]))+'。',()=>{v.back();send('dismantle')},'确认拆解'),!locked)
 button(v,'sell',hub?'卖 '+coin(sellGold(t))+' 金':'回港可卖',a+b*.7,y+572,b*.3,()=>v.ask('卖给红绫',gearName(t)+' 卖 '+coin(sellGold(t))+' 金，无法买回。',()=>{v.back();v.gear({op:'sell',uids:[t.uid]})},'卖出'),hub&&!locked)
}
function grid(v,p,x,y,w){
 const q=v.armory,g=v.g,items=entries(p,MATS)
 const owner=[v.app.online,p.uid,p.name,p.hero].join(':')
 const key=owner+'|'+items.map(t=>[t.key,t.w,t.h].join('/')).join(',')
 if(v.satchel?.key!==key){
  const previous=v.satchel?.owner===owner?v.satchel.layout:[]
  const layout=pack(items,q.returning?[...previous,q.returning]:previous)
  if(q.returning&&layout.some(b=>b.key===q.returning.key))q.returning=null
  v.satchel={key,owner,layout}
 }
 const layout=v.satchel.layout,pages=Math.max(1,...layout.map(t=>t.page+1))
 if(q.at>=0){q.page=layout.find(t=>t.key===q.uid)?.page??0;q.at=-1}
 q.page=clamp(q.page,0,pages-1)
 const pc=!v.app.pad,s=Math.min((w-10)/COLS,80),X=x+(w-s*COLS)/2,Y=y+(pc?52:78)
 q.grid={x:X,y:Y,s,layout}
 if(q.bulk){
  const list=layout.map(b=>resolve(v,b.key)).filter(Boolean)
  const visible=layout.filter(b=>b.page===q.page).map(b=>resolve(v,b.key)).filter(Boolean)
  bulkActions(v,p,list,q.bulkX,pc?q.bulkY:y,false,v.frame.zone===8,false,0,visible)
 }
 const pending=p.bag.filter(t=>t.page===2).length
 const bar=y+(pc?20:32),end=X+s*COLS
 v.text('随身行囊',X,bar,pc?20:27,gold,'left',serif,600,2,pc?109:170)
 v.text((p.bag.length-pending)+' / 36',X+(pc?115:178),bar+1,pc?17:23,ivory,'left',number,500,0,pc?80:103)
 if(pc){
  mark(g,'coin',X+218,bar,20,gold)
  v.text(coin(p.gold),X+236,bar,17,amber,'left',number,600,0,88)
 }
 button(v,'pack1','待取  '+pending,end-(pc?171:256),y+2,pc?89:132,()=>{drop(v);q.uid=null;q.bulk=false;q.extra=true;q.page=0})
 button(v,'sortPack','整理',end-(pc?78:114),y+2,pc?78:114,()=>{v.satchel=null;q.page=0;v.gear({op:'sort'})})
 box(g,X-5,Y-5,s*COLS+10,s*ROWS+10,metal,'#090a0e')
 for(let i=0;i<COLS;i++)for(let j=0;j<ROWS;j++){
  const a=X+i*s,b=Y+j*s
  v.rect(a+1,b+1,s-2,s-2,(i+j)%2?'#15171a':'#131419')
  line(g,[a,b+s,a,b,a+s,b],'#463e34',1)
  lozenge(g,a,b,2,'#8b7049')
 }
 const hand=q.hand?.moved?q.hand:null,selected=held(v)
 for(const b of layout){
  if(b.page!==q.page)continue
  const t=resolve(v,b.key),m=materials[b.key],isGem=stone(b.key)
  const a=X+b.x*s,c=Y+b.y*s,W=s*b.w,H=s*b.h,active=t?(q.bulk?q.picks.has(t.uid):q.uid===t.uid):selected===b.key||q.material===b.key
  const ink=active?amber:t?rarity[t.rank]:isGem?b.key==='bless'?'#eeb556':'#b190fc':'#85745d'
  const id=t?'item'+t.uid:isGem?v.app.pad?'stone-'+b.key:'currency'+(MATS.indexOf(b.key)+1):'mat-'+b.key
  if(q.bulk){
   if(t)v.action(id,gearName(t),a,c,W,H,()=>active?q.picks.delete(t.uid):q.picks.add(t.uid))
  }else zone(v,id,t?gearName(t):m.name,a,c,W,H,()=>select(v,b.key),{key:b.key})
  if(isGem)stoneOrigin(v,b.key,a+W/2,c+H/2)
  g.save()
  if(hand?.key===b.key||q.bulk&&!t)g.globalAlpha=.4
  trim(g,a+1,c+1,W-2,H-2,ink,black,3,active?3:1)
  const pad=Math.max(0,(H-W*1.46)/2)
  if(pad)v.rect(a+4,c+4,W-8,H-8,vert(g,c,H,'#16161a','#090b10','#16161a'))
  if(t)v.gearPicture(t,a+4,c+4+pad,W-8,H-8-2*pad)
  else v.image(m.icon,a+4,c+4,W-8,H-8,'contain')
  v.rect(a+3,c+3,W-6,H-6,vert(g,c,H,'#00000000','#00000000','#0504087a'))
  if(t){
   const up=stepOf(v,t)
   if(up)v.text('+'+up,a+W-6,c+14,pc?15:20,up>6?amber:ivory,'right',number,600,0,W-10,true)
   if(t.lock||better(p,t))mark(g,t.lock?'lock':'plus',a+15,c+16,21,t.lock?gold:jade,2.5)
   if(t.set>=0)lozenge(g,a+W/2,c+H-6,5,amber)
   if(selected)trim(g,a+2,c+2,W-4,H-4,ink,null,3,2)
   over(v,t,a,c,W,H)
   if(q.bulk&&active){
    v.rect(a+3,c+3,W-6,H-6,'#082523ad')
    mark(g,'check',a+W/2,c+H/2,50,jade,4)
   }
  }else v.text(coin(p[b.key]),a+W-6,c+H-13,pc?16:20,ivory,'right',number,700,0,W-12,true)
  g.restore()
 }
 const Y2=Y+ROWS*s+13
 if(pages>1){
  const page=delta=>{q.page+=delta;q.material=null;q.uid=null}
  button(v,'prev','‹',X+COLS*s-207,Y2,62,()=>page(-1),q.page>0)
  text(v,(q.page+1)+' / '+pages,X+COLS*s-104,Y2+(pc?19:29),pc?17:21,pale,78)
  button(v,'next','›',X+COLS*s-63,Y2,62,()=>page(1),q.page<pages-1)
 }
 const best=upgrades(p),ww=pages>1?(s*COLS-222)/2:(s*COLS-14)/2
 button(v,'multi',q.bulk?'完成':'批量管理',X,Y2,ww,()=>{drop(v);q.uid=null;q.material=null;q.bulk=!q.bulk;q.picks.clear()},true,q.bulk)
 button(v,'wearBest',best.length?'一键换装':'已是最佳',X+ww+14,Y2,ww,()=>{for(const u of best)v.gear({op:'equip',uid:u.uid});q.uid=null},!q.bulk&&best.length>0)
 const note=q.material&&materials[q.material],footer=pc?Y2+61:y+648
 if(pc)button(v,'pickup','自动拾取',X,footer-19,113,()=>v.open('pickup'))
 const hintX=pc?X+122:x,hintW=pc?w-130:w
 if(q.bulk)return
 if(note)text(v,note.name+' · '+note.help,hintX+hintW/2,footer,pc?16:20,gold,hintW)
 else if(selected){
  const sure=v.anvil.sure&&resolve(v,v.anvil.sure)
  const msg=sure?gearName(sure)+' · '+either('失败回到 +6。再点一次强化','Failure returns to +6. Tap again to confirm.'):materials[selected].name+' · '+either('拖到装备或轻点强化','Drop or tap to enhance')
  v.text(msg,hintX,footer,pc?16:21,sure?danger:gold,'left',ui,600,0,hintW-103)
  v.action('releaseStone','放回',x+w-100,footer-23,102,46,()=>drop(v))
  text(v,'放回',x+w-50,footer,pc?17:22,jade,90)
 }else if(pc)text(v,either('左键查看   ·   右键穿脱   ·   拖宝石强化','Inspect  ·  Right-click to equip  ·  Drag to enhance'),hintX+hintW/2,footer,16,antique,hintW)
 else text(v,'拖动装备穿戴，宝石拖到装备上强化',x+w/2,y+648,19,antique,w)
 if(hand){
  const to=destination(v,hand),t=resolve(v,hand.key)
  if(to&&hand.x>=X&&hand.y>=Y&&hand.x<X+COLS*s&&hand.y<Y+ROWS*s){
   const {i,j,at,ok}=to
   if(i>=0&&j>=0&&i+at.w<=COLS&&j+at.h<=ROWS)trim(g,X+s*i+2,Y+s*j+2,s*at.w-4,s*at.h-4,ok?jade:danger,ok?'#48dfac32':'#ff795222',3,2)
  }
  const b=v.hit(hand.x,hand.y),target=resolve(v,b?.piece?.key)
  const hover=stone(hand.key)&&target
  const cx=clamp(hand.x,49,v.W-49),cy=hand.y<105?hand.y+58:hand.y-64
  if(hover){
   const need=wants(target),valid=need===hand.key,at=target.up||0
   const color=valid?at>SAFE_UP?danger:amber:danger
   trim(g,b.x,b.y,b.w,b.h,color,valid?'#f7d88d44':'#ec44332a',3,3)
   const msg=valid?'+'+at+'  →  +'+(at+1)+'    '+upCost(at+1)[2]+'%':need?materials[need].name:'已达最高强化'
   const x=clamp(cx+(cx>v.W/2?-342:62),10,v.W-290)
   box(g,x,cy-47,280,94,color,'#0d1016f5')
   text(v,gearName(target),x+140,cy-18,21,ivory,256)
   text(v,msg,x+140,cy+19,24,color,260)
  }
  if(t||materials[hand.key])v.artIcon(t||materials[hand.key].icon,cx-45,cy-45,90,gold,true)
 }
 play(v)
}
// Desktop leaves the map visible. B and C share one right dock. A mouse
// preview has no controls and cannot steal a hit from the item under it.
function desktop(v,p){
 const q=v.armory,g=v.g,w=552,h=760,x=v.W-v.safeR-w-14,y=Math.round((v.H-v.safeBottom-h)/2)
 const cx=x+w/2,top=y+58
 v.bounds={x,y,w,h}
 v.rect(0,0,v.W,v.H,'#04060933')
 v.rect(x-68,0,w+88,v.H,horiz(g,x-68,70,'#07090d00','#07090da8'))
 box(g,x,y,w,h,metal,vert(g,y,h,'#241e19','#101317','#101014','#211a16'))
 tabs(v,'armory',['角色','背包','仓库','锻造'],q.tab,x+10,y+3,474,i=>{
  if(q.tab===i){q.uid=null;return}
  openArmory(v,i,i===3?q.uid:undefined,q.mode)
 },46)
 v.iconButton('close','close','返回',x+w-34,y+27,()=>v.back(),38)
 g.save()
 g.beginPath();g.rect(x+9,top,w-18,214);g.clip()
 v.image('hero'+p.hero,cx-175,top,350,294,'cover',.5,.21)
 v.rect(x,top,w,220,horiz(g,x,w,'#101116','#101116','#13131800','#13131800','#13131800','#101116','#101116'))
 v.rect(x,top+96,w,122,vert(g,top+96,122,'#0a0e1300','#0b0e14c8','#0c1016'))
 g.restore()
 const hero=heroes[p.hero-1],gear=slots(p)
 const coords=[[0,1],[0,0],[1,0],[0,2],[1,1],[2,0],[2,1]]
 for(const [i,t] of gear.entries()){
  const [col,row]=coords[i]
  const a=x+[21,415,477][col]
  socket(v,p,t,i,a,top+12+row*62,54,54)
 }
 v.text(p.name||hero.name,cx,top+161,24,ivory,'center',serif,600,2,268,true)
 v.text('Lv. '+level(p)+'  ·  '+wayText(p,hero),cx,top+190,17,gold,'center',ui,500,0,270,true)
 button(v,'outfit','外观',x+417,top+148,112,()=>v.open('outfit'))
 rail(g,x+16,y+268,w-32)
 const pick=resolve(v,q.uid),left=x-706
 if(q.bulk){
  box(g,x-608,y+62,594,630,metal)
  q.bulkX=x-586;q.bulkY=y+66
 }else if(pick){
  detail(v,p,pick,left+12,y+62,682)
 }else if(!q.tab){
  box(g,v.safeL+15,y+46,524,666,metal,vert(g,y,666,'#211f1d','#0d1219','#100f12'))
  attributes(v,p,v.safeL+34,y+63,486)
 }
 grid(v,p,x+21,y+274,510)
 const hover=v.hit(v.mouse.x,v.mouse.y),key=hover?.piece?.key
 if(!q.bulk&&!q.hand&&key!=null){
  const t=resolve(v,key),m=materials[key]
  trim(g,hover.x,hover.y,hover.w,hover.h,amber,'#fcd39016',3,2)
  if(t&&!pick&&q.tab&&!held(v)){
   const Y=clamp(v.mouse.y-192,y+14,y+306)
   g.save();g.translate(x-582,Y);g.scale(.82,.82)
   box(g,0,0,688,512,metal,'#0f1014f7')
   compare(v,p,t,18,3,false,true)
   g.restore()
  }else if(m&&!held(v)&&q.tab&&!pick){
   const Y=clamp(v.mouse.y-65,y+18,y+570)
   box(g,x-400,Y,386,158,metal,'#101116f7')
   v.artIcon(m.icon,x-384,Y+16,52)
   v.text(m.name,x-318,Y+41,22,gold,'left',serif,600,1,290)
   v.para(m.help,x-382,Y+85,350,17,pale,22,ui,3)
  }
 }
}
export function satchel(v){
 bind(v)
 if(!v.app.pad)return desktop(v,v.profile)
 const q=v.armory,p=v.profile,g=v.g,W=clamp(v.W-2*Math.max(v.safeL,v.safeR)-20,1300,1560)
 const {x,y}=v.shell('','',W,760),left=W-60-Math.min(810,(W-60)*.52),right=W-left-60

 emblem(g,x+69,y+39,.75)
 tabs(v,'armory',['角色','背包','仓库','锻造'],q.tab,x+130,y+3,635,i=>{
  if(q.tab===i){q.uid=null;return}
  openArmory(v,i,i===3?q.uid:undefined,q.mode)
 })
 mark(g,'coin',x+807,y+38,29,gold)
 v.text(coin(p.gold),x+832,y+40,24,amber,'left',number,600,0,W-1208)
 button(v,'outfit','外观',x+W-370,y+10,116,()=>v.open('outfit'))
 button(v,'pickup','自动拾取',x+W-245,y+10,158,()=>v.open('pickup'))
 const L=x+22,R=x+left+41,T=y+93
 v.divider(R-11,T+8,610)
 const t=resolve(v,q.uid)
 if(q.bulk)q.bulkX=L+(left-552)/2
 else if(t&&q.tab)detail(v,p,t,L,T,left)
 else portrait(v,p,L,T,left)
 if(!q.tab){
  if(t)detail(v,p,t,R,T,right)
  else attributes(v,p,R,T,right)
 }else grid(v,p,R,T,right)
}
