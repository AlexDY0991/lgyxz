import {dungeons,isRaid} from '../core.js'
import {DROPS,SET_CHANCE,SET_SLOT,SETS,SLOTS,KINDS,QUALITY,setsFor,PITY} from '../gear.js'
import {echoPay} from '../echo.js'
import {GEM_DROPS,GEM_LV,GEMS} from '../gems.js'
import {gemsOn} from './jewelcase.js'
import {either,tr,english} from '../tongue.js'
import {gold,jade,ivory,pale,antique,trim,vert,ui} from './base.js'

const pct=n=>Math.round(n*10000)/100+'%'
const list=names=>names.map(tr).join(either('、',', '))

// Match settle(): the dungeon's floor, not the hero's current level, selects sets.
export function dropInfo(v,i,echo=0){
 const d=dungeons[i],kind=isRaid(i)?'raid':'solo',t=DROPS[kind],pay=echoPay(echo)
 const {mob,elite,chief}=DROPS,orange=t.ranks[4]+t.ranks[3]*pay.orange
 const slots=list(SET_SLOT[i].map(k=>SLOTS[k]))
 // A weapon takes its name from the recipient's family, not the legacy piece.
 const single=SET_SLOT[i].length===1?SET_SLOT[i][0]:0
 const sets=setsFor(0,parseInt(d.level),d.id).map(k=>single?SETS[k].pieces[single][0]:SETS[k].name)
 const chance=pct(SET_CHANCE[i]*pay.set),due=v.profile.dry?.[d.id]>=PITY
 const main=either('尾王主装备  史诗 ','Final boss   Epic ')+pct(1-orange)+either(' · 传说 ',' · Legendary ')+pct(orange)
 const set=either('套装 · ','Sets · ')+slots+'   '+(due?either('本次保底','Guaranteed'):chance)
 const split=single?3:4,lines=english()&&sets.length>4?[sets.slice(0,split),sets.slice(split)]:[sets]
 const rows=[
  [set+either('  ·  偏向本职业','  ·  Class favored'),gold],
  ...lines.map(a=>[list(a),ivory]),
  ...(SET_SLOT[i].includes(0)?[[tr('武器类型')+'  '+list(KINDS),pale]]:[]),
  [either('散件  ','Non-set   ')+list(SLOTS),pale],
  [main+either('  ·  传说自带特效','  ·  Legendary power'),gold],
  [either('每队另掉优秀、精良各 1 件','Party bonus  1 Uncommon + 1 Rare')+(isRaid(i)?either(' · 演练无掉落',' · No practice loot'):''),antique],
  [either('洗炼石  尾王','Reforge stones  Boss')+' ×'+t.stone+either(' · 小首领 ×1 · 精英 ',' · Mini ×1 · Elite ')+pct(elite.stone)+either(' · 小怪 ',' · Mob ')+pct(mob.stone),jade],
  [either('强化石  尾王 ','Upgrade stones  Boss ')+pct(t.forge)+' ×'+t.amount+(pay.forge?' +'+pay.forge:'')+either(' · 小首领 ',' · Mini ')+pct(chief.forge)+either(' · 精英 ',' · Elite ')+pct(elite.forge),jade],
  [either('小首领每只 1 件  ','Mini ×1  ')+chief.ranks.map((n,k)=>n?tr(QUALITY[k])+' '+pct(n):'').filter(Boolean).join(' · '),pale],
  [either('装备基础掉率  小怪 ','Base gear rate  Mob ')+pct(mob.chance)+either(' · 精英 ',' · Elite ')+pct(elite.chance),pale]
 ]
 if(gemsOn(v)){
  rows.push([either(GEM_LV+' 级起 · 一级宝石  尾王','Lv '+GEM_LV+'+ · Tier 1 gems  Boss')+' ×'+GEM_DROPS[kind][1]+either(' · 小首领 ',' · Mini ')+pct(GEM_DROPS.chief[0])+either(' · 精英 ',' · Elite ')+pct(GEM_DROPS.elite[0]),jade],
   [list(GEMS.map(g=>g.name)),pale])
 }
 return {main,set,rows}
}

export function lootCard(v,i,echo,x,y,w,h){
 const {rows}=dropInfo(v,i,echo),big=v.app.pad,head=big?58:42,step=(h-head-6)/rows.length
 trim(v.g,x,y,w,h,'#896b41',vert(v.g,y,h,'#30271e','#13151e','#0d1119'),6)
 v.text(tr(dungeons[i].name)+' · '+tr('掉落详情')+(echo?'  '+tr('共鸣 '+echo):''),x+14,y+head*.65,big?25:18,gold,'left',ui,600,0,w*.7)
 v.button('dunDrops',either('收起','Back'),x+w*.76,y+5,w*.23,head-6,()=>v.moreLoot=false)
 rows.forEach(([line,c],j)=>{
  const top=y+head+j*step
  if(c===gold||c===jade)v.rect(x+2,top,w-4,step,c===gold?'#ffc26b13':'#80ecd609')
  v.text(line,x+14,top+step*.73,big?22:15,c,'left',ui,500,0,w-28)
 })
}
