import {brush,figures,labelFace,nameFace,lacquer,bindings,lacquerButton} from './folio.js'
/** Shared landscape armory. All positions are a local view over the room inventory. */
import {heroes,clamp} from '../core.js'
import {wayText} from '../styles.js'
import {MATS,materials,armorOf,scoreOf,gearScore,wearError,SAFE_UP,upCost,sellGold} from '../gear.js'
import {level,stats,slots,gearName,rarity,slotNames,better,protectedBy,haulText,salvageAll} from '../loot.js'
import {either,tr} from '../tongue.js'
import {COLS,ROWS,footprint,entries,pack,fits} from './bag-grid.js'
import {wants,grab,held,use,over,play,drop,stepOf,stoneOrigin} from './anvil.js'
import {impact,relic} from './relic.js'
import {character} from './character.js'
import {openArmory,toggleDock,inspectStats,bulkActions,upgrades,tabs} from './armory.js'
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
 lacquerButton(v,x+2,y+2,w-4,h-4,hot,on,main)
 v.center(label,x+w/2,y+h/2,v.app.pad?either(22,25):either(17,19),on?main||hot?amber:ivory:dim,1,labelFace,600,w-17)
}
const zone=(v,id,label,x,y,w,h,cb,piece)=>{
 if(!v.active)return
 v.action(id,label,x,y,w,h,cb)
 v.areas.at(-1).piece=piece
}
const resolve=(v,key)=>v.profile.bag.find(t=>t.uid===key&&t.page===0)
const live=v=>['bag','sheet'].includes(v.panel)&&!v.peek&&v.armory?.tab===1&&!v.armory.bulk&&!v.armory.extra&&!v.app.modal&&!v.app.typing&&!v.app.rejoining
function select(v,key){
 const q=v.armory
 if(typeof key==='string'){
  if(stone(key)){grab(v,key);q.uid=null;q.material=null}
  else {drop(v);q.material=q.material===key?null:key;q.uid=null}
  return
 }
 const t=resolve(v,key)
 if(!t)return
 if(!use(v,t)){q.material=null;q.breakdown=null;q.uid=q.uid===key?null:key}
}
// Empty slots find a candidate, never equip it or spend a held gem.
function findGear(v,slot){
 const p=v.profile,lv=level(p)
 let pick
 for(const t of p.bag){
  if(t.page!==0||t.slot!==slot||p.equip.includes(t.uid)||wearError(p.hero,lv,t))continue
  if(!pick||gearScore(t)>gearScore(pick))pick=t
 }
 if(pick)openArmory(v,1,pick.uid)
 else v.notice('背包里没有可用装备')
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
 if(!h.moved)return h.key==null?findGear(v,h.slot):select(v,h.key)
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
   q.hand=h={q,id:e.pointerId,key:a.piece.key,slot:a.piece.slot,x,y,ox:x,oy:y,dx:Math.floor((x-a.x)/s),dy:Math.floor((y-a.y)/s)}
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

// Large slots remain the drag targets. The owner and inspected player share
// the drawing, never the actions or inventory ids.
function socket(v,p,item,i,x,y,w,h){
 const g=v.g,q=v.armory,k=item?.uid,pc=!v.app.pad,other=!!v.peek
 const carrying=!other&&q.hand?.moved&&resolve(v,q.hand.key)
 const legal=carrying&&carrying.slot===i&&!wearError(p.hero,level(p),carrying)
 const active=!!item&&q.uid===k,ink=legal?jade:active?amber:item?rarity[item.rank]:rub
 const cx=x+w/2,cy=y+h/2,r=pc?5:8
 trim(g,x-3,y-3,w+6,h+6,'#090808','#141215',r+1,2)
 trim(g,x,y,w,h,ink,vert(g,y,h,'#2e2820','#111217','#080a0c'),r,active?2.8:1.4)
 const label=!pc||!item,foot=label?(pc?19:26):0
 if(item){
  const W=w-10,H=h-10-foot
  if(i===0||i===2)v.gearPicture(item,x+5,y+5,W,H)
  else {
   const side=Math.min(W,H)
   v.gearPicture(item,cx-side/2,y+5+(H-side)/2,side,side)
  }
  const up=other?item.up:stepOf(v,item)
  if(up){
   const a=pc?33:46,b=pc?20:27
   v.rect(x+w-a-4,y+4,a,b,horiz(g,x+w-a-4,a,'#07060820','#060609d9','#060609df'))
   v.text('+'+up,x+w-7,y+4+b/2,pc?16:23,up>6?amber:ivory,'right',number,700,0,a,true)
  }
 }else mark(g,['duel','hero','gear','hero','hero','skill','skill'][i],cx,cy-foot*.4,pc?24:40,'#88735a')
 if(label){
  v.rect(x+5,y+h-foot-6,w-10,foot+2,vert(g,y+h-foot-6,foot+2,'#1d191988','#0b0b0ef5'))
  v.text(slotNames[i],cx,y+h-foot/2-4,pc?15:either(19,23),item?ivory:antique,'center',labelFace,500,0,w-10,true)
 }
 for(const side of [-1,1]){
  const a=cx+side*(w/2-4)
  line(g,[a-side*13,y+3,a-side*4,y+3,a,y+7,a,y+16],ink,1.4)
  line(g,[a-side*13,y+h-3,a-side*4,y+h-3,a,y+h-7,a,y+h-16],ink,1.4)
 }
 if(other){
  if(item)v.action('worn'+i,gearName(item),x,y,w,h,()=>{q.uid=active?null:k;q.stat=null})
  return
 }
 if(q.bulk)return
 if(item&&(q.tab===1||pc))over(v,item,x,y,w,h)
 if(legal)trim(g,x-3,y-3,w+6,h+6,jade,null,4,3)
 zone(v,q.tab===1&&item?'item'+k:'worn'+i,item?gearName(item):slotNames[i],x,y,w,h,()=>item?select(v,k):findGear(v,i),{key:k,slot:i})
}
function loadout(v,p,x,y,w){
 const g=v.g,st=stats(p),cx=x+w/2,items=slots(p),hero=heroes[p.hero-1]
 lacquer(v,x,y,w,624)
 bindings(v,x,y,w,624,70)
 g.save();cutPath(g,x+5,y+5,w-10,614,4);g.clip()
 g.globalAlpha=.11;v.image('surface3',x,y,w,624);g.globalAlpha=1
 // A fine chased bronze ring ties the three columns together behind the gear.
 for(const r of [182,205,210,249]){
  g.beginPath();g.arc(cx,y+290,r,0,Math.PI*2);g.strokeStyle='#d6aa6730';g.lineWidth=1.7;g.stroke()
 }
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32,l=i%4?4:12
  line(g,[cx+211*Math.cos(a),y+290+211*Math.sin(a),cx+(211+l)*Math.cos(a),y+290+(211+l)*Math.sin(a)],'#c79f654f',1.6)
 }
 g.restore()
 v.text(p.name||hero.name,x+30,y+43,39,ivory,'left',nameFace(p,hero),400,2,w*.35)
 v.text('Lv. '+st.lv+'  ·  '+wayText(p,hero),x+w-30,y+44,either(22,25),gold,'right',labelFace,500,0,w*.55)
 rail(g,x+24,y+79,w-48)
 const side=Math.min(167,(w-90)/3),mid=side+16,offset=(w-mid)/4+mid/2-5
 const positions=[
  [-1,103,side,244],[0,103,133,128],[0,247,mid,244],
  [-1,363,133,128],[1,363,133,128],[1,103,116,114],[1,233,116,114]
 ]
 for(const [i,t] of items.entries()){
  const [col,top,W,H]=positions[i]
  socket(v,p,t,i,cx+col*offset-W/2,y+top,W,H)
 }
 rail(g,x+24,y+515,w-48)
 const row=[['生命',st.hp],['威力',Math.round(st.power)],['护甲',st.arm],['评分',scoreOf(items,p.inlay)]]
 row.forEach(([s,z],i)=>{
  const X=x+21+(i+.5)*(w-42)/4
  text(v,s,X,y+547,20,antique,(w-48)/4)
  v.center(coin(z),X,y+584,30,i===3?amber:ivory,0,figures,600,w/4-20)
  if(i)v.divider(X-(w-42)/8,y+540,52)
 })
}
function detail(v,p,t,x,y,w){
 const q=v.armory,g=v.g,wear=p.equip.includes(t.uid),hub=v.frame.zone===8
 box(g,x-6,y-6,w+12,648,metal,vert(g,y,648,'#201d1a','#101319','#111116'))
 const b=w-12,a=x+6
 relic(v,p,t,a,y,b)
 if(wear&&q.tab===1&&v.app.pad)zone(v,'item'+t.uid,gearName(t),a+126,y+10,b-140,95,()=>select(v,t.uid),{key:t.uid,slot:t.slot})
 const why=wear?'':wearError(p.hero,level(p),t),locked=protectedBy(p,t)
 const send=op=>v.gear({op,uid:t.uid})
 button(v,'showStats',q.tab?'收起':'返回属性',a,y+505,b*.23,()=>q.uid=null)
 button(v,'equip',wear?'卸下':why||either('装备','Equip'),a+b*.24,y+505,b*.43,()=>send('equip'),!why,true)
 button(v,'forge','前往锻造',a+b*.68,y+505,b*.32,()=>openArmory(v,3,t.uid))
 button(v,'lock',t.lock?'解锁':'上锁',a,y+572,b*.19,()=>send('lock'))
 button(v,'store',either('存入仓库','Stash'),a+b*.2,y+572,b*.28,()=>send('deposit'),hub&&!locked&&!t.bind)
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
 v.text(either('随身行囊','Bag'),X,bar,pc?23:30,gold,'left',brush,600,either(2,1),pc?109:170)
 v.text((p.bag.length-pending)+' / 36',X+(pc?either(115,88):either(178,124)),bar+1,pc?19:25,ivory,'left',figures,500,0,pc?80:103)
 if(pc){
  mark(g,'coin',X+218,bar,20,gold)
  v.text(coin(p.gold),X+236,bar,19,amber,'left',figures,600,0,88)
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
  trim(g,a+1,c+1,W-2,H-2,ink,'#07131a',3,active?3:1)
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
  const msg=sure?'+'+sure.up+' → +'+(sure.up+1)+'   '+upCost(sure.up+1)[2]+'%   ·   '+either('失败退回 +6，再点装备确认','Failure drops to +6. Tap again.'):materials[selected].name+' · '+either('拖到装备或轻点强化','Drop or tap to enhance')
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
   const x=clamp(cx+(cx>v.W/2?-432:62),10,v.W-380),y=clamp(cy-78,10,v.H-168)
   const chance=valid?upCost(at+1)[2]:0
   box(g,x,y,370,156,color,vert(g,y,156,'#20232b','#090d15','#121c23'))
   v.center(gearName(target),x+185,y+25,23,ivory,0,labelFace,600,336)
   rail(g,x+14,y+48,342)
   if(valid){
    v.text('+'+at+'  →  +'+(at+1),x+22,y+77,32,amber,'left',figures,600)
    v.text(chance+'%',x+348,y+77,32,chance===100?jade:amber,'right',figures,600)
    for(let j=0;j<5;j++)v.rect(x+20+67*j,y+98,62,5,j*20<chance?hand.key==='soul'?'#cfaffe':amber:'#484451')
    const fail=at>SAFE_UP?either('失败退回 +6','Failure drops to +6'):either('失败保留 +6','Failure keeps +6')
    v.center(chance===100?materials[need].name+' ×1':fail,x+185,y+128,23,at>SAFE_UP?danger:ivory,0,labelFace,600,330)
   }else v.center(need?either('需要','Requires ')+tr(materials[need].name):'已达最高强化',x+185,y+94,24,color,0,labelFace,600,340)
  }
  if(t||materials[hand.key])v.artIcon(t||materials[hand.key].icon,cx-45,cy-45,90,gold,true)
 }
 play(v)
}
// Use the same capped, talent-aware numbers as the sheet. Only replace the
// slot in a temporary list. Hovering never sends a gear command.
function compareInGap(v,p,t){
 const g=v.g,{x,y,second}=v.bounds,w=Math.min(382,x-second.x-second.w-22),a=x-w-11
 const {wear:worn,reason,diffs}=impact(v,p,t)
 const h=139+Math.max(1,diffs.length)*26,b=clamp(v.mouse.y-h/2,y+7,y+752-h)
 box(g,a,b,w,h,metal,'#0a171ffa')
 v.artIcon(t,a+14,b+13,57,rarity[t.rank])
 v.text(gearName(t)+(t.up?'  +'+t.up:''),a+83,b+28,20,rarity[t.rank],'left',serif,600,0,w-98)
 v.text(worn?'卸下后':'穿戴后',a+83,b+57,16,ivory,'left',ui,500,0,w*.32)
 v.text('评分 '+gearScore(t),a+w-15,b+57,16,gold,'right',number,600,0,w*.30)
 rail(g,a+9,b+80,w-18)
 for(const [i,{name,n,value,color}] of diffs.entries()){
  const z=b+100+i*26
  v.text(name,a+14,z,16,antique,'left',ui,500,0,w*.35)
  v.text(n,a+w*.61,z,16,pale,'right',number,500,0,w*.22)
  v.center('→',a+w*.665,z,16,antique,0,ui)
  v.text(value,a+w-14,z,17,color,'right',number,600,0,w*.24)
 }
 if(!diffs.length)v.center(reason||'属性没有变化',a+w/2,b+101,16,reason?danger:pale,0,ui,500,w-22)
 if(!reason)ruleHint(v,a,b+h-25,w,worn)
}
function ruleHint(v,x,y,w,worn){
 rail(v.g,x+9,y-20,w-18)
 v.center(worn?'左键查看  ·  右键卸下':'左键查看  ·  右键穿戴',x+w/2,y,15,antique,0,ui,500,w-16)
}
// Desktop leaves the map visible. B opens the right dock. A mouse
// preview has no controls and cannot steal a hit from the item under it.
function desktop(v,p){
 const q=v.armory,g=v.g,w=552,h=760,x=v.W-v.safeR-w-14,y=Math.round((v.H-v.safeBottom-h)/2)
 const cx=x+w/2
 v.bounds={x,y,w,h,dock:'right'}
 v.rect(x-68,0,w+88,v.H,horiz(g,x-68,70,'#07090d00','#07090da8'))
 if(q.paired&&!q.bulk&&!resolve(v,q.uid))character(v,p,true)
 lacquer(v,x,y,w,h,51)
 bindings(v,x,y,w,h,56)
 tabs(v,'armory',['角色','背包','仓库','锻造'],q.tab,x+10,y+3,474,i=>{
  if(i===0){toggleDock(v,0);return}
  if(q.tab===i){q.uid=null;return}
  openArmory(v,i,i===3?q.uid:undefined,q.mode)
 },46)
 v.iconButton('close','close','返回',x+w-34,y+27,()=>toggleDock(v,1),38)
 const hero=heroes[p.hero-1],gear=slots(p)
 v.text(p.name||hero.name,x+24,y+76,27,ivory,'left',nameFace(p,hero),400,1,145)
 v.text('Lv. '+level(p)+'  ·  '+wayText(p,hero),cx,y+76,16,gold,'center',ui,500,0,208)
 v.text('评分 '+coin(scoreOf(gear,p.inlay)),x+w-24,y+76,19,amber,'right',figures,600,0,134)
 const coords=[[0,0,103,154],[115,0,72,72],[199,0,106,154],[115,82,72,72],
  [400,0,104,106],[317,0,71,72],[317,82,71,72]]
 for(const [i,t] of gear.entries()){
  const [a,b,W,H]=coords[i]
  socket(v,p,t,i,x+24+a,y+99+b,W,H)
 }
 button(v,'outfit','外观册',x+423,y+215,106,()=>v.open('outfit'))
 rail(g,x+16,y+268,w-32)
 const pick=resolve(v,q.uid),left=x-706
 if(q.bulk){
  box(g,x-608,y+62,594,630,metal)
  q.bulkX=x-586;q.bulkY=y+66
 }else if(pick){
  detail(v,p,pick,left+12,y+62,682)
 }
 grid(v,p,x+21,y+274,510)
 const hover=v.hit(v.mouse.x,v.mouse.y),key=hover?.piece?.key
 if(!q.bulk&&!q.hand&&key!=null){
  const t=resolve(v,key),m=materials[key]
  trim(g,hover.x,hover.y,hover.w,hover.h,amber,'#fcd39016',3,2)
  if(t&&!pick&&q.tab&&!held(v)){
   if(q.paired)return compareInGap(v,p,t)
   const Y=clamp(v.mouse.y-192,y+14,y+306)
   g.save();g.translate(x-582,Y);g.scale(.82,.82)
   box(g,0,0,688,512,metal,'#0f1014f7')
   relic(v,p,t,18,3,652,true)
   g.restore()
  }else if(m&&!held(v)&&q.tab&&!pick){
   const Y=clamp(v.mouse.y-65,y+18,y+570)
   if(q.paired){
    const width=Math.min(386,x-v.bounds.second.x-v.bounds.second.w-20),a=x-width-10
    box(g,a,Y,width,158,metal,'#101116f7')
    v.artIcon(m.icon,a+13,Y+15,48)
    v.text(m.name,a+72,Y+39,21,gold,'left',serif,600,1,width-88)
    v.para(m.help,a+15,Y+83,width-30,16,pale,21,ui,3)
    return
   }
   box(g,x-400,Y,386,158,metal,'#101116f7')
   v.artIcon(m.icon,x-384,Y+16,52)
   v.text(m.name,x-318,Y+41,22,gold,'left',serif,600,1,290)
   v.para(m.help,x-382,Y+85,350,17,pale,22,ui,3)
  }
 }
}
export function satchel(v){
 if(v.peek){
  const {x,y,w}=v.shell('查看装备','',clamp(v.W-2*Math.max(v.safeL,v.safeR)-24,1280,1500),760)
  loadout(v,v.peek,x+30,y+96,w-670)
  inspectStats(v,v.peek,x+w-590,y+92)
  return
 }
 if(v.armory.tab===0)return character(v,v.profile)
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
 button(v,'outfit','外观册',x+W-370,y+10,116,()=>v.open('outfit'))
 button(v,'pickup','自动拾取',x+W-245,y+10,158,()=>v.open('pickup'))
 const L=x+22,R=x+left+41,T=y+93
 v.divider(R-11,T+8,610)
 const t=resolve(v,q.uid)
 if(q.bulk)q.bulkX=L+(left-552)/2
 else if(t)detail(v,p,t,L,T,left)
 else loadout(v,p,L,T,left)
 grid(v,p,R,T,right)
}
