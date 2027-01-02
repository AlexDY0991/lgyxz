import {MATERIALS} from '../gather.js'
import {ranks,rarity,gearName,worn,imprintError} from '../loot.js'
import {kindOf,armorOf} from '../gear.js'
import {lookSlots,pattern,sample,collected} from '../livery.js'
import {trim,serif,ui,gold,ivory,jade,antique,score,danger,dim} from './base.js'

const labels=['武器','衣服']
function template(p,slot,id){
 const t=sample(slot,id)
 if(slot===0)t.kind=kindOf(p.hero)
 else t.armor=armorOf(p.hero)
 return t
}
function confirmPrint(v,t){
 const {uid,slot}=t,id=pattern(t)
 v.ask('确认拓印',gearName(t)+'  ·  '+ranks[t.rank]+'  ·  Lv. '+t.lv+'  #'+uid+'\n会消耗这件装备，只保留外观，无法撤销。',()=>{
  v.back()
  v.gear({op:'imprint',uid,slot,pattern:id,consume:true})
 },'消耗并拓印')
}
export function outfit(v){
 const {g,profile:p}=v,q=v.collection??={slot:0,press:false,page:0}
 const i=q.slot,slot=lookSlots[i],gear=worn(p,slot),pin=p.pins?.[i]??null
 // Return to the actual map only when the requested pin is in the profile.
 if(q.pending){
  if((p.pins?.[q.pending.i]??null)===q.pending.key){v.close();return}
  if(v.time>q.pending.until)q.pending=null
 }
 if(q.press&&q.uid&&!p.bag.some(t=>t.uid===q.uid)&&collected(p,i,q.id)){
  q.press=false;q.choice=q.id;q.page=Math.floor((p.prints[i].indexOf(q.id)+1)/4)
 }
 const press=q.press
 const reset=()=>{q.page=0;q.choice=undefined;q.uid=null}
 const entries=press?p.bag.filter(t=>t.page===0&&t.slot===slot).map(t=>({t,key:t.uid})):
  [{key:null,t:gear},...(p.prints?.[i]||[]).map(id=>({key:id,t:template(p,slot,id)}))]
 const pages=Math.max(1,Math.ceil(entries.length/4))
 q.page=Math.min(q.page,pages-1)
 const choice=q.choice===undefined?pin:q.choice
 const picked=press?entries.find(a=>a.key===q.uid)?.t:null
 const err=t=>v.frame.trade?.mine.items.some(a=>a.uid===t.uid)?'这件物品正在交易中':imprintError(p,t)
 const empty=!press&&entries.length===1
 const rows=Math.min(4,Math.max(1,entries.length)),bottom=193+rows*84+(pages>1?68:0)
 const {x,y}=v.shell('外观册','',680,empty?444:bottom+122),X=x+36,w=608
 for(const [j,name] of ['穿戴','拓印'].entries())
  v.button('mode'+j,name,x+245+j*176,y+11,164,61,()=>{reset();q.press=!!j},false,press===!!j)
 labels.forEach((name,j)=>{
  const fixed=p.pins?.[j]!=null
  v.button('part'+j,name+' · '+(fixed?'已固定':'跟随装备'),X+j*310,y+103,298,68,()=>{reset();q.slot=j},false,i===j)
 })
 entries.slice(q.page*4,q.page*4+4).forEach(({key,t},j)=>{
  const Y=y+188+j*84,selected=press?picked===t:choice===key,auto=key===null
  const name=auto?'跟随装备':gearName(t)
  const on=v.action('look'+j,name,X,Y,w,77,()=>{
   if(press){q.uid=t.uid;q.id=pattern(t)}
   else q.choice=key
  })
  const tone=selected?gold:on?ivory:'#574938'
  trim(g,X,Y,w,77,tone,selected?'#3b3022':on?'#252525':'#11161b',5,selected?1.8:1)
  if(t)v.artIcon(t,X+12,Y+9,59,press?rarity[t.rank]:tone)
  const hint=press?err(t):auto?(t?gearName(t):'空位'):'已拓印'
  v.text(name,X+86,Y+24,23,press?rarity[t.rank]:ivory,'left',serif,600,0,374)
  v.text(press?ranks[t.rank]+'  ·  Lv. '+t.lv+'  ·  #'+key:hint,X+86,Y+54,20,antique,'left',ui,400,0,359)
  v.text(press?(hint||'可拓印'):pin===key?'使用中':'',X+w-14,Y+39,21,press&&hint?dim:jade,'right',ui,500,0,175)
 })
 if(empty){
  v.center('暂无外观',X+w/2,y+303,22,antique,0,ui,500,w-20)
  v.button('collect','从背包拓印',X+119,y+340,370,72,()=>{reset();q.press=true},true)
  return
 }
 if(!entries.length)v.center('背包里没有可用装备',X+w/2,y+226,23,antique,0,ui,500,w-20)
 if(pages>1){
  v.button('prev','上一页',X,y+528,148,59,()=>{q.page--;q.uid=null},false,false,q.page>0)
  v.center((q.page+1)+' / '+pages,X+w/2,y+557,22,antique)
  v.button('next','下一页',X+w-148,y+528,148,59,()=>{q.page++;q.uid=null},false,false,q.page<pages-1)
 }
 score(g,X,y+bottom,w)
 if(press){
  v.para('会消耗选中的装备',X,y+bottom+46,327,21,danger,27,ui,3)
  v.button('consume','拓印此件',X+346,y+bottom+20,262,77,()=>confirmPrint(v,picked),true,false,!!picked&&!q.pending&&!err(picked))
 }else{
  v.para(choice===null?'跟随装备':'换装备后外观不变',X,y+bottom+46,330,21,antique,27,ui,3)
  v.button('applyLook',choice===pin?'使用中':choice===null?'恢复跟随':'固定外观',X+346,y+bottom+20,262,77,()=>{
   q.pending={i,key:choice,until:v.time+4}
   v.gear({op:'pin',slot,pattern:choice})
  },true,false,!q.pending&&choice!==pin)
 }
}

export function pickup(v){
 const {g,pickDraft:d}=v,rank=d&7,changed=d!==(v.profile.gather||0)
 const {x,y}=v.shell('自动拾取','',864,714),X=x+44,w=776
 const title=(text,Y)=>{v.text(text,X,y+Y,27,gold,'left',serif,600,1);score(g,X+260,y+Y,w-260)}
 title('个人装备',113)
 v.text('自动拾取品质',X,y+158,23,ivory,'left',ui,500,0,w)
 for(const [i,label] of ['手动',...ranks].entries()){
  const l=X+i%3*264,t=y+187+Math.floor(i/3)*90
  v.button('quality'+i,label,l,t,248,78,()=>v.pickDraft=d&~7|i,false,i===rank)
  if(i)v.rect(l+24,t+66,200,4,rarity[i-1])
 }
 title('个人材料',397)
 for(const i of [0,1])v.button('mat'+i,i?'自动拾取':'手动',X+i*396,y+429,380,78,()=>v.pickDraft=d&~MATERIALS|i*MATERIALS,false,!!i===!!(d&MATERIALS))
 v.text('背包满时，装备进入待取区',X,y+547,22,antique,'left',ui,500,0,w)
 v.text('共享物品和遗落物需手动拾取',X,y+581,22,antique,'left',ui,500,0,w)
 v.button('disablePick','全部关闭',X,y+613,248,76,()=>v.pickDraft=0,false,false,!!d)
 v.button('savePick',changed?'保存设置':'已保存',X+264,y+613,w-264,76,()=>v.gear({op:'gather',value:d}),true,false,changed)
}
