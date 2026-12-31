import {spellButtons} from './atlas.js'
import {routes} from '../world.js'
import {level,worn,runsText,WEEK_RUNS,SET_LV} from '../loot.js'
import {weekOf} from '../trial-calendar.js'
import {glowAt,line,lozenge,arc} from '../ink.js'
import {code,playable,dungeons,isRaid} from '../core.js'
import {affixLines,wearError,kindOf,DROPS,SET_SLOT,SETS,SLOTS,KINDS,QUALITY,QCOLOR,STATS,itemIcon,itemName,makeItem,materials,matter,setsFor} from '../gear.js'
import {echoPay,echoGain} from '../echo.js'
import {GEM_DROPS,GEM_LV,GEMS,GEM_MAX} from '../gems.js'
import {gemsOn} from './jewelcase.js'
import {either,tr,english} from '../tongue.js'
import {gold,jade,ivory,pale,antique,trim,vert,horiz,serif,ui,sides} from './base.js'

const pct=n=>Math.round(n*10000)/100+'%'
const list=names=>names.map(tr).join(either('、',', '))

// Match settle(): the dungeon's floor, not the hero's current level, selects sets.
export function dropInfo(v,i,echo=0){
 const d=dungeons[i],kind=isRaid(i)?'raid':'solo',t=DROPS[kind],pay=echoPay(echo)
 const orange=t.ranks[4]+t.ranks[3]*pay.orange
 const slots=list(SET_SLOT[i].map(k=>SLOTS[k]))
 const main=either('尾王主装备  史诗 ','Final Boss   Epic ')+pct(1-orange)+either(' · 传说 ',' · Legendary ')+pct(orange)
 const set=either('套装 · ','Sets · ')+slots+either('   二选一',' · pick 1 of 2')
 const practice=isRaid(i)?either('演练无掉落','No loot in practice'):''
 return {main,set,orange,practice}
}

// Preview a legal roll at both ends of its range. No live RNG, item IDs,
// saves or grants. The first call chooses the pattern on non-set gear.
export function previewPiece(hero,lv,slot,set=-1,rank=set<0?3:4,pattern=1){
 const sample=value=>{
  let choose=set<0
  return makeItem(rank,slot,lv,()=>{if(choose){choose=false;return pattern?.9:.1}return value},set,hero)
 }
 const lo=sample(0),hi=sample(.999999)
 const stats=lo.fx.map(([k,min],j)=>{
  if(k.startsWith('sk'))return [either('随机技能','Random skill'),'+1']
  const max=hi.fx[j][1]
  return [tr(STATS[k][0]),'+'+min+(min===max?'':'–'+max)+(STATS[k][2]?'%':'')]
 })
 return {t:lo,name:itemName(lo),icon:itemIcon(lo),c:QCOLOR[rank],stats,label:set<0?SLOTS[slot]:SETS[set].name}
}

function exampleHero(p,k){
 const who=SETS[k].heroes
 return who.includes(p.hero)?p.hero:who.find(h=>playable.includes(h))
}
export function catalog(v,i,echo,slot){
 const d=dungeons[i],floor=parseInt(d.level),p=v.profile,n=level(p)
 const lv=Math.max(floor,echo?n:Math.min(n,Math.max(30,floor+9)))
 const pool=setsFor(0,floor,d.id)
 const sets=pool.map(k=>previewPiece(exampleHero(p,k),lv,slot,k))
 const loose=SLOTS.map((_,k)=>previewPiece(p.hero,lv,k))
 const mats=['bless','soul','stone'].map(key=>({...materials[key],key,c:QCOLOR[materials[key].rank]}))
 if(gemsOn(v))GEMS.forEach((g,j)=>mats.push({...g,key:'gem',help:matter({material:'gem',gem:1+j*GEM_MAX}).help}))
 return {sets,loose,mats}
}

function portrait(v,q,x,y,n,hot=false){
 const g=v.g
 if(hot)glowAt(g,q.c,x+n/2,y+n/2,n*.98,.26)
 v.artIcon(q.t||q.icon,x,y,n,q.c,hot)
 if(hot){
  trim(g,x-3,y-3,n+6,n+6,ivory,null,5,2)
  lozenge(g,x+n/2,y+n+2,6,gold,'#4b321a')
 }
}

export function lootStrip(v,i,echo,x,y,w,h){
 const slot=SET_SLOT[i][0],hero=v.profile.hero,lv=level(v.profile),key=[i,echo,hero,lv,gemsOn(v),english()].join('/')
 if(v.lootShelf?.key!==key)v.lootShelf={key,...catalog(v,i,echo,slot)}
 const {sets,loose,mats}=v.lootShelf
 const open=(group='sets',index=0)=>{
  v.bookLoot={i,echo,slot,group,index,items:v.lootShelf}
  v.open('lootBook')
 }
 const gap=h*.14
 for(const [j,[group,index,q]] of [['sets',0,sets[0]],['sets',1,sets[1]],['loose',0,loose[0]],['mats',0,mats[0]],['mats',1,mats[1]]].entries()){
  const X=x+j*(h+gap)
  portrait(v,q,X,y,h)
  v.action('preview'+j,q.name,X,y,h,h,()=>open(group,index))
 }
 const X=x+5*(h+gap)
 v.button('moreLoot','掉落详情',X,y,w-(X-x),h,()=>open(),true)
}

const center=(v,s,x,y,n,c,w)=>v.center(s,x,y,n,c,.4,ui,500,w)
export function sources(i,echo,key){
 const kind=isRaid(i)?'raid':'solo',t=DROPS[kind],{elite,chief}=DROPS
 if(key==='gem')return [['尾王','×'+GEM_DROPS[kind][1]],['小首领',pct(GEM_DROPS.chief[0])],['精英',pct(GEM_DROPS.elite[0])]]
 if(key==='stone')return [['尾王','×'+t.stone],['小首领',pct(chief.stone)],['精英',pct(elite.stone)]]
 if(key==='bless')return [['尾王','×'+(t.bless+echoPay(echo).bless)],['野外','所有怪物都会掉']]
 return [['尾王',pct(t.soul)],['野外','精英和首领']]
}

// Count distinct slots in this character's bag, including worn items. A
// duplicate, a warehouse item or an unclaimed overflow item adds no progress.
export function collection(p,k){
 return Object.keys(SETS[k].pieces).map(Number).map(slot=>{
  const equipped=worn(p,slot)?.set===k
  const owned=equipped||p.bag.some(t=>t.page===0&&t.set===k&&t.slot===slot)
  const places=dungeons.filter((d,i)=>SET_SLOT[i].includes(slot)&&setsFor(0,parseInt(d.level),d.id).includes(k))
  return {slot,equipped,owned,places}
 })
}
function collectionView(v,q,pieces,x,y,w){
 const {t}=q,k=t.set,set=SETS[k],n=pieces.filter(a=>a.equipped).length
 v.text(tr(set.name)+either('  ·  持有 ','  ·  Owned ')+pieces.filter(a=>a.owned).length+'/4',x+24,y+49,26,gold,'left',serif,600,1,w-192)
 for(const [j,{slot,owned,equipped,places}] of pieces.entries()){
  const Y=y+82+j*113,c=equipped?jade:owned?gold:pale
  const item={set:k,slot,kind:slot===0?kindOf(exampleHero(v.profile,k)):null}
  trim(v.g,x+20,Y,w-40,101,owned?'#967347':'#50483e',owned?'#49392977':'#0d111a',5)
  v.artIcon(item,x+30,Y+10,81,owned?c:'#8c7960')
  v.text(SLOTS[slot],x+129,Y+39,25,ivory)
  v.text(equipped?either('穿戴中','Equipped'):owned?either('背包中','In Inventory'):either('未持有','Missing'),x+w-37,Y+39,23,c,'right')
  v.text(list(places.map(d=>d.name)),x+129,Y+78,21,antique,'left',ui,500,0,w-167)
 }
 center(v,either('穿戴 '+n+'/4  ·  2 件、4 件激活效果',n+'/4 equipped  ·  Bonuses at 2 and 4'),x+w/2,y+567,22,jade,w-42)
}

// Both pieces as they are, each with its own steps. The preview's generated extras
// are never displayed: they are only samples from the ends of the RNG range.
export function comparison(p,q,keys=null){
 const current=worn(p,q.t.slot),lines=current?affixLines(current,current.up||0,keys):null
 // Pair matching affixes first, then give each side its remaining lines.
 const left=current?.fx.map(([k],i)=>({k,text:lines.fixed[i]}))||[]
 const fixed=q.stats?q.stats.map(row=>row.join('  ')):affixLines(q.t,q.t.up||0,keys).fixed
 const right=q.t.fx.map(([k],i)=>({k,text:fixed[i]}))
 const pairs=[]
 for(const a of left){
  const j=right.findIndex(b=>b.k===a.k)
  if(j<0)continue
  pairs.push({a:a.text,b:right.splice(j,1)[0].text,matched:true})
  a.paired=true
 }
 const rest=left.filter(a=>!a.paired)
 for(let j=0;j<Math.max(rest.length,right.length);j++)pairs.push({a:rest[j]?.text,b:right[j]?.text})
 return {current,pairs,extra:lines?.extra||[],error:wearError(p.hero,level(p),q.t)}
}
function compareView(v,q,x,y,w){
 const {current,pairs,extra,error}=comparison(v.profile,q,spellButtons(v.app.settings.control)),a=x+w/4,b=x+3*w/4,W=w/2-28
 v.text(either('按各自强化算','With upgrades'),x+23,y+48,24,gold,'left',serif,600,0,w-189)
 line(v.g,[x+w/2,y+91,x+w/2,y+537],'#64543c',1.2)
 for(const [cx,item,label] of [[a,current,either('当前穿戴','Equipped')],[b,q.t,either('掉落示例','Possible Drop')]]){
  const color=item?QCOLOR[item.rank]:pale
  center(v,label+(item?either('  '+item.lv+' 级','  Lv '+item.lv):''),cx,y+101,22,pale,W)
  if(item)v.artIcon(item,cx-42,y+125,84,color)
  else trim(v.g,cx-42,y+125,84,84,'#66543c','#15141b',5)
  center(v,itemName(item),cx,y+237,25,color,W)
 }
 const row=(cx,s,j,c)=>center(v,s,cx,y+285+j*36,22,c,W)
 pairs.forEach(({a:left,b:right,matched},j)=>{
  if(matched){
   v.rect(x+20,y+268+j*36,w-40,34,'#eac5800d')
   lozenge(v.g,x+w/2,y+285+j*36,5,gold,'#816039')
  }
  if(left)row(a,left,j,ivory)
  if(right)row(b,right,j,ivory)
 })
 line(v.g,[x+25,y+411,x+w-25,y+411],'#64543c',1)
 extra.forEach((s,j)=>row(a,s,4+j,jade))
 const n=q.t.set>=0?'2–3':'1–2'
 row(b,either('随机附加 '+n+' 条',n+' bonus rolls'),4,jade)
 line(v.g,[x+25,y+543,x+w-25,y+543],'#64543c',1.2)
 center(v,error?tr(error):either('掉落数值随机 · 不含套装与特效','Random values · effects excluded'),x+w/2,y+574,22,error?'#ffad82':antique,w-42)
}

function detail(v,b,q,x,y,w,h){
 const {t,c,name,stats}=q,g=v.g,set=t&&SETS[t.set],cx=x+w/2,cy=y+108
 trim(g,x,y,w,h,'#89714f',vert(g,y,h,'#24232a','#12161f','#0e1118'),9,1.5)
 sides(g,x,y,w,h)
 const pieces=set&&collection(v.profile,t.set)
 if(b.mode){
  v.button('itemView',either('看详情','Details'),x+w-156,y+15,135,54,()=>b.mode=null)
  if(b.mode==='compare')return compareView(v,q,x,y,w)
  return collectionView(v,q,pieces,x,y,w)
 }
 if(set){
  const n=pieces.filter(a=>a.owned).length
  v.button('showSet',either('持有 ','Owned ')+n+'/4',x+18,y+77,130,58,()=>b.mode='set')
  pieces.forEach((a,j)=>lozenge(g,x+43+j*26,y+151,7,a.owned?gold:'#746447',a.owned?gold:'#16161d'))
 }
 if(t)v.button('compare',either('对比装备','Compare'),x+w-148,y+77,130,58,()=>b.mode='compare')
 glowAt(g,c,cx,cy,236,.19,149)
 g.save();g.translate(cx,cy)
 for(const r of [93,99])arc(g,r,c+'66',1.2)
 for(let i=0;i<32;i++){
  g.rotate(Math.PI/16)
  if(i%8===0)lozenge(g,96,0,6,c)
  else line(g,[93,0,i%4?97:102,0],c+'83',1.5)
 }
 g.restore()
 portrait(v,q,cx-70,cy-70,140)
 v.center(name,cx,y+238,34,c,1,serif,600,w-44)
 const X=x+30,W=w-60
 if(!t){
  const gem=q.key==='gem'
  center(v,gem?either(GEM_LV+' 级起 · 一级宝石','Lv '+GEM_LV+'+ · Tier 1 gem'):either('个人材料','Personal material'),cx,y+284,23,jade,W)
  v.para(q.help,X,y+340,W,23,pale,31,ui,3)
  const rows=sources(b.i,b.echo,q.key)
  for(const [j,[label,value]] of rows.entries()){
   const Y=y+405+j*46
   if(!(j%2))v.rect(X,Y,W,44,'#89dfca0d')
   v.text(label,X+12,Y+30,22,pale)
   v.text(value,X+W-12,Y+30,22,jade,'right',ui,600,0,W*.6)
  }
  return
 }
 const tag=[tr(QUALITY[t.rank]),tr(t.armor||t.kind||SLOTS[t.slot]),either(t.lv+' 级示例','Lv '+t.lv+' sample')].join('   ·   ')
 center(v,tag,cx,y+281,22,pale,W)
 line(g,[X,y+308,X+W,y+308],'#806e53',1)
 stats.forEach(([label,value],j)=>{
  const X0=X+j%2*(W/2+14),Y=y+340+(j>>1)*38
  v.text(label,X0,Y,22,pale,'left',ui,500,0,W/4)
  v.text(value,X0+W/2-16,Y,22,ivory,'right',ui,600,0,W/4-10)
 })
 const extra=set?'2–3':'1–2'
 center(v,either('数值随机  ·  额外 '+extra+' 条随机属性','Random values  ·  '+extra+' bonus rolls'),cx,y+418,21,jade,W)
 line(g,[X,y+444,X+W,y+444],'#806e53',1)
 if(set){
  for(const [j,s] of [set.two,set.four].entries()){
   const Y=y+482+j*46
   trim(g,X,Y-24,73,33,'#907747','#3b3023',4)
   center(v,either((j?4:2)+' 件',(j?4:2)+' pc'),X+36,Y-7,20,gold,66)
   v.para(s,X+88,Y,W-88,21,ivory,27,ui,3)
  }
 }else{
  v.text(either('品质几率','Rarity Rates'),X,y+492,25,gold)
  v.para(b.info.main,X,y+540,W,22,ivory,30,ui,2)
 }
}

export function lootBook(v){
 const b=v.bookLoot,{i,echo,items}=b,d=dungeons[i],slots=SET_SLOT[i]
 const {x,y}=v.shell(tr(d.name)+'   ·   '+tr('掉落详情'),'',1260,736)
 const X=x+32,W=656,g=v.g,Y=y+98
 v.button('rates',b.rates?either('装备预览','Items'):either('掉落几率','Drop Rates'),x+796,y+12,175,54,()=>b.rates=!b.rates,false,b.rates)
 v.button('dunDrops','返回',x+984,y+12,179,54,()=>v.back())
 const info=b.info??=dropInfo(v,i,echo)
 if(b.rates){
  const {orange}=info
  const cards=[
   [items.sets[0],'传说套装',[[tr('套装')+' · '+list(slots.map(k=>SLOTS[k])),''],['两件里挑一件 · 绑定自用',''],['每周 '+WEEK_RUNS+' 次 · '+SET_LV+' 级起','']]],
   [items.loose[0],'尾王主装备',[['史诗',pct(1-orange)],['传说',pct(orange)]]],
   [items.mats[0],'祝福之石',sources(i,echo,'bless')],
   [items.mats[1],'灵魂之石',sources(i,echo,'soul')],
   [items.loose[6],'小首领',DROPS.chief.ranks.flatMap((n,k)=>n?[[QUALITY[k],pct(n)]]:[])],
   [items.loose[1],'装备基础掉率',[['小怪',pct(DROPS.mob.chance)],['精英',pct(DROPS.elite.chance)]]]
  ]
  cards.forEach(([q,title,lines],j)=>{
   const a=X+(j%3)*405,top=Y+Math.floor(j/3)*266
   trim(g,a,top,386,249,'#675539',vert(g,top,249,'#26232a','#10141c'),6)
   v.action('rateItem'+j,q.name,a,top,386,249,()=>{
    b.group=q.key?'mats':q.t.set>=0?'sets':'loose'
    b.index=items[b.group].indexOf(q);b.rates=false;b.mode=null
   })
   portrait(v,q,a+16,top+15,64)
   v.text(title,a+98,top+57,25,gold,'left',serif,600,1,270)
   lines.forEach(([label,val],n)=>{
    v.text(label,a+18,top+119+35*n,21,pale,'left',ui,500,0,val?234:349)
    v.text(val,a+368,top+119+35*n,21,ivory,'right',ui,600,0,110)
   })
  })
  center(v,either('以上是完整奖励，每周 '+WEEK_RUNS+' 次 · 每队另掉优秀、精良各 1 件','Full rewards '+WEEK_RUNS+'x a week · Party bonus  1 Uncommon + 1 Rare')+(info.practice?' · '+info.practice:''),x+630,y+655,22,antique,1160)
  if(slots.includes(0))center(v,tr('武器类型')+'  '+list(KINDS),x+630,y+625,20,jade,1160)
  if(echo>0)center(v,echoGain(echo),x+630,y+692,22,jade,1160)
  return
 }
 v.image('map'+code(routes[d.id].at(-1)),X,Y,W,126,'cover',.5,.41)
 v.rect(X,Y,W,126,horiz(g,X,W,'#090d15f5','#090d15a0','#090d1520'))
 trim(g,X,Y,W,126,'#836d4d',null,6)
 v.text(d.boss,X+21,Y+51,33,ivory,'left',serif,600,2,W*.64)
 v.text(info.set,X+21,Y+99,23,gold,'left',ui,500,0,W-40)
 if(echo>0)v.text('共鸣 '+echo,X+W-22,Y+48,23,ivory,'right')
 const header=(title,top,sub)=>{
  v.text(title,X,top,25,gold,'left',serif,600,.8,205)
  if(sub)v.text(sub,X+W,top,20,antique,'right',ui,500,0,W-220)
 }
 const row=(key,top,cap)=>{
  const arr=items[key],step=(W+10)/arr.length,n=Math.min(cap,step-10)
  arr.forEach((q,j)=>{
   const xx=X+j*step,on=b.group===key&&b.index===j
   const pick=()=>{b.group=key;b.index=j;if(key==='mats'||key!=='sets'&&b.mode==='set')b.mode=null}
   v.action('pick-'+key+j,q.name,xx,top,step-8,n+30,pick)
   portrait(v,q,xx,top,n,on)
   if(key==='mats'&&arr.length<4)v.text(q.name,xx+n+16,top+n*.61,24,on?ivory:pale,'left',ui,500,0,step-n-24)
   else center(v,q.label||q.name,xx+n/2,top+n+22,21,on?ivory:pale,step-5)
  })
 }
 header(either('传说套装','Legendary Sets'),y+267,slots.length===1?runsText(v.profile,weekOf(Date.now())):'')
 if(slots.length>1)slots.forEach((slot,j)=>{
  const step=433/slots.length
  v.button('setSlot'+slot,SLOTS[slot],X+W-433+step*j,y+231,step-6,50,()=>{
   b.items=catalog(v,i,echo,slot);b.slot=slot;b.group='sets';b.index=Math.min(b.index,b.items.sets.length-1)
  },false,slot===b.slot)
 })
 row('sets',y+291,99)
 header(either('史诗散件','Epic Gear'),y+464,either('按当前职业举例','Examples for your class'))
 row('loose',y+484,85)
 header(either('材料','Materials'),y+634,info.practice)
 row('mats',y+646,items.mats.length>3?55:65)
 detail(v,b,items[b.group][b.index],x+715,Y,513,612)
}
