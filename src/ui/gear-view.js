import {affixLines,gearScore,SETS,QUALITY,QCOLOR,SLOTS,typeOf,powerText,itemName} from '../gear.js'
import {level,price} from '../loot.js'
import {arc,line,dot,glowAt,lozenge,shade} from '../ink.js'
import {labelFace} from './type.js'
import {spellButtons} from './atlas.js'
import {tr,either} from '../tongue.js'
import {gold,antique,ivory,jade,pale,danger,trim,vert,horiz,ui,serif,score,sides} from './base.js'
import {previewPiece,comparison} from './dungeon-loot.js'

export const itemTitle=t=>tr(itemName(t)).replace(/\s*·\s*/g,' · ')+(t.up?'  +'+t.up:'')

// Use this same lens for an actual item, unclaimed loot and a shop preview.
// Only the separate buy / equip controls on the originating page mutate state.
export function lens(v,id,item,x,y,n,source){
 const g=v.g,r=n*.195,cx=x+n-r,cy=y+n-r
 dot(g,cx,cy,r,'#0c111bee')
 g.save();g.translate(cx,cy)
 arc(g,r-1,gold,1.3)
 g.translate(-r*.12,-r*.12)
 arc(g,r*.39,ivory,Math.max(1.6,r*.13))
 line(g,[r*.26,r*.26,r*.65,r*.65],ivory,Math.max(2,r*.18))
 g.restore()
 v.action(id,either('查看属性','Inspect'),x,y,n,n,()=>{
  v.gearFocus={item,source,pattern:0}
  v.open('gearView')
 })
}

export function inspectGear(p,{item,source,pattern},keys=null){
 const shop=source==='shop',lv=level(p)
 const q=shop?previewPiece(p.hero,lv,item.slot,-1,item.rank,pattern):{t:item}
 const cmp=comparison(p,q,keys)
 const same=source==='bag'&&item.uid!=null&&item.uid===cmp.current?.uid
 const extra=shop?[either('随机附加 '+q.t.rank+' 条',q.t.rank+' bonus rolls')]:affixLines(q.t,q.t.up||0,keys).extra
 return {...cmp,t:q.t,same,shop,price:shop?price(item.rank-1,lv):null,bonus:extra}
}
const center=(v,s,x,y,n,c,w)=>v.center(s,x,y,n,c,.3,ui,500,w)
function showcase(v,m,x,y,w,h){
 const {t,shop}=m,g=v.g,c=QCOLOR[t.rank],cx=x+w/2,cy=y+144
 trim(g,x,y,w,h,'#796446',vert(g,y,h,shade(c,.13),'#14161f','#0d1017'),8,1.4)
 sides(g,x,y,w,h)
 glowAt(g,c,cx,cy,238,.27)
 g.save();g.translate(cx,cy)
 for(const r of [117,123])arc(g,r,shade(c,.43),1.2)
 for(let i=0;i<48;i++){
  g.rotate(Math.PI/24)
  if(i%12===0)lozenge(g,120,0,8,gold,'#9f733e')
  else line(g,[117,0,i%3===0?128:122,0],shade(c,.68),1.4)
 }
 g.restore()
 v.artIcon(t,cx-84,cy-84,168,c)
 v.center(itemTitle(t),cx,y+302,33,c,.2,labelFace,600,w-32)
 center(v,[tr(QUALITY[t.rank]),tr(typeOf(t)),either(t.lv+' 级','Lv '+t.lv)].join('   ·   '),cx,y+350,23,pale,w-42)
 score(g,x+25,y+385,w-50)
 const set=SETS[t.set]
 if(shop){
  center(v,either('随机款式 · 点选预览','Random style · tap to preview'),cx,y+420,23,gold,w-42)
  for(let j=0;j<2;j++)v.button('style'+j,either('款式 ','Style ')+(j?'B':'A'),x+25+j*(w/2-19),y+449,w/2-31,60,()=>v.gearFocus.pattern=j,false,v.gearFocus.pattern===j)
  center(v,m.price+either(' 金',' gold'),cx,y+552,25,ivory,w-38)
 }else if(set){
  for(const [i,s] of [set.two,set.four].entries()){
   const Y=y+422+i*58
   trim(g,x+22,Y-21,69,37,'#947447','#382e20',3)
   center(v,either((i?4:2)+' 件',(i?4:2)+' pc'),x+56,Y-2,21,gold,61)
   v.para(s,x+106,Y,w-127,21,ivory,28,ui,4)
  }
 }else if(powerText(t)){
  v.para(powerText(t),x+32,y+435,w-64,24,gold,32,ui,4)
 }else{
  center(v,tr(SLOTS[t.slot]),cx,y+448,25,gold,w-44)
  center(v,either('基础评分 ','Base score ')+gearScore(t),cx,y+506,30,ivory,w-44)
 }
}

export function gearView(v){
 const focus=v.gearFocus,p=v.profile,m=inspectGear(p,focus,spellButtons(v.app.settings.control))
 const {t,current,shop,same,pairs,extra,bonus,error}=m
 const title=shop?either('商店预览','Shop preview'):focus.source==='loot'?either('掉落装备','Dungeon loot'):either('装备详情','Gear details')
 const {x,y}=v.shell(title,'',1210,716),g=v.g,Y=y+98,X=x+491,W=688
 v.button('backGear','返回',x+939,y+12,170,54,()=>v.back())
 showcase(v,m,x+29,Y,438,590)
 const compare=current&&!same
 const header=compare?either('同部位对比','Slot comparison'):either('装备属性','Item stats')
 v.text(header,X,Y+30,28,gold,'left',serif,600,1,W*.48)
 v.text(either('含现有强化','Includes upgrades'),X+W,Y+30,21,antique,'right',ui,500,0,W*.5)
 const card=(piece,label,j,rows,extras)=>{
  const left=X+j*354,w=compare?334:W,top=Y+62,c=QCOLOR[piece.rank]
  trim(g,left,top,w,451,piece===t?c:'#675742',vert(g,top,451,'#21232b','#10141d','#10131a'),7,1.4)
  v.rect(left+3,top+3,w-6,115,horiz(g,left,w,shade(c,.11),shade(c,.015)))
  v.artIcon(piece,left+16,top+11,68,c)
  v.text(label,left+102,top+28,23,antique,'left',labelFace,600,0,w-116)
  v.center(itemTitle(piece),left+w/2,top+99,24,c,.2,labelFace,600,w-24)
  const note=either(piece.lv+' 级','Lv '+piece.lv)+(shop&&piece===t?'   ·   '+either('数值随机','Random rolls'):'   ·   '+either('评分 ','Score ')+gearScore(piece))
  v.text(note,left+102,top+60,21,pale,'left',labelFace,500,0,w-116)
  const row=(s,i,ink,highlight)=>{
   const y0=top+145+42*i
   if(highlight)v.rect(left+9,y0-18,w-18,36,'#f6cc760d')
   if(!s)return
   lozenge(g,left+27,y0,5,ink,highlight?gold:null)
   v.text(s,left+47,y0,24,ink,'left',labelFace,500,0,w-63)
  }
  rows.forEach((s,i)=>row(s,i,ivory,compare&&pairs[i].matched))
  score(g,left+18,top+293,w-36)
  extras.forEach((s,i)=>row(s,i+4,jade))
 }
 const first=compare&&focus.source==='bag'
 if(compare)card(current,either('当前穿戴','Equipped'),first?1:0,pairs.map(r=>r.a),extra)
 const label=shop?either('可能获得','Possible roll'):same?either('当前穿戴','Equipped'):focus.source==='loot'?either('本次掉落','Dropped'):either('选中装备','Selected')
 card(t,label,compare&&!first?1:0,pairs.map(r=>r.b),bonus)
 const hint=shop?either('购买后随机生成款式、数值与附加属性','Style, values and bonuses roll on purchase'):focus.source==='loot'?either('在战场拾取或掷骰分配','Collect on the field or roll in a party'):either('青色为附加属性','Bonus stats shown in teal')
 center(v,error?tr(error):hint,X+W/2,Y+554,23,error?danger:jade,W-14)
}
