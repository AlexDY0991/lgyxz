import {MATERIALS,WISP} from '../gather.js'
import {ranks,rarity,gearIcon,gearName,worn,imprintError} from '../loot.js'
import {kindOf,armorOf} from '../gear.js'
import {lookSlots,pattern,sample,collected,appearance,unpackLivery,packLivery} from '../livery.js'
import {trim,vert,serif,ui,gold,ivory,jade,antique,score,danger,dim} from './base.js'
import {glowAt,tau,line,lozenge} from '../ink.js'

const labels=['武器','衣服']
function template(p,slot,id){
 const t=sample(slot,id)
 if(slot===0)t.kind=kindOf(p.hero)
 else t.armor=armorOf(p.hero)
 return t
}
function confirmPrint(v,t){
 const {uid,slot}=t,id=pattern(t)
 v.ask('确认拓印',gearName(t)+'  ·  '+ranks[t.rank]+'  ·  Lv. '+t.lv+'  #'+uid+'\n拓印将永久消耗这件装备，只保留外观。属性不会转移，无法撤销。',()=>{
  v.back()
  v.gear({op:'imprint',uid,slot,pattern:id,consume:true})
 },'消耗并拓印')
}
export function outfit(v){
 const {g,profile:p}=v,q=v.fitting??={slot:0,press:false,page:0}
 const {x,y}=v.shell('外观册','',1216,738),cx=x+288,cy=y+355,X=x+570,w=608
 const i=q.slot,slot=lookSlots[i],gear=worn(p,slot),pin=p.pins?.[i]??null
 // Wait for the server to return the print. Previewing never changes the profile.
 if(q.press&&q.uid&&!p.bag.some(t=>t.uid===q.uid)&&collected(p,i,q.id)){
  q.press=false;q.choice=q.id;q.page=Math.floor((p.prints[i].indexOf(q.id)+1)/4)
 }
 const press=q.press
 const reset=()=>{q.page=0;q.choice=undefined;q.uid=null}
 for(const [j,name] of ['穿戴','拓印'].entries())
  v.button('mode'+j,name,x+610+j*238,y+11,226,61,()=>{reset();q.press=!!j},false,press===!!j)
 labels.forEach((name,j)=>{
  const fixed=p.pins?.[j]!=null
  v.button('part'+j,name+' · '+(fixed?'已固定':'跟随装备'),X+j*310,y+103,298,68,()=>{reset();q.slot=j},false,i===j)
 })
 const entries=press?p.bag.filter(t=>t.page===0&&t.slot===slot).map(t=>({t,key:t.uid})):
  [{key:null,t:gear},...(p.prints?.[i]||[]).map(id=>({key:id,t:template(p,slot,id)}))]
 const pages=Math.max(1,Math.ceil(entries.length/4))
 q.page=Math.min(q.page,pages-1)
 const choice=q.choice===undefined?pin:q.choice
 const picked=press?entries.find(a=>a.key===q.uid)?.t:null
 const err=t=>v.frame.trade?.mine.items.some(a=>a.uid===t.uid)?'这件物品正在交易中':imprintError(p,t)
 const preview=unpackLivery(appearance(p))
 if(picked)preview[i]=pattern(picked)
 if(!press)preview[i]=choice??pattern(gear)
 trim(g,x+26,y+97,524,609,'#655841',vert(g,y+97,609,'#101a21','#1a303b','#0c1117'),6)
 g.save();g.translate(cx,cy)
 glowAt(g,'#68849a',0,-14,245,.8)
 for(const r of [182,187,218]){
  g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle='#d2b57855';g.stroke()
 }
 for(let j=0;j<72;j++){
  line(g,[0,-187,0,j%6?-193:-207],'#ebd4a966',1)
  if(!(j%6))lozenge(g,0,-218,4,'#e7c98f88')
  g.rotate(tau/72)
 }
 glowAt(g,'#010305',0,197,193,.95,32)
 g.restore()
 g.drawImage(v.app.engine.fitting(packLivery(preview),!!q.back,p.hero),cx-238,cy-238,476,476)
 v.center(picked?'拓印预览':!press&&choice!==pin?'试穿中':'当前穿戴',cx,y+596,22,jade,1,ui,500,440)
 for(const [j,name] of ['正面','背面'].entries())
  v.button('view'+j,name,cx-165+j*170,y+626,160,62,()=>q.back=!!j,false,!!q.back===!!j)
 entries.slice(q.page*4,q.page*4+4).forEach(({key,t},j)=>{
  const Y=y+188+j*84,selected=press?picked===t:choice===key,auto=key===null
  const name=auto?'跟随装备':gearName(t)
  const on=v.action('look'+j,name,X,Y,w,77,()=>{
   if(press){q.uid=t.uid;q.id=pattern(t)}
   else q.choice=key
  })
  const tone=selected?gold:on?ivory:'#574938'
  trim(g,X,Y,w,77,tone,selected?'#3b3022':on?'#252525':'#11161b',5,selected?1.8:1)
  if(t)v.artIcon(gearIcon(t),X+12,Y+9,59,press?rarity[t.rank]:tone)
  const hint=press?err(t):auto?(t?gearName(t):'空位'):'已拓印'
  v.text(name,X+86,Y+24,23,press?rarity[t.rank]:ivory,'left',serif,600,0,374)
  v.text(press?ranks[t.rank]+'  ·  Lv. '+t.lv+'  ·  #'+key:hint,X+86,Y+54,20,antique,'left',ui,400,0,359)
  v.text(press?(hint||'可拓印'):pin===key?'使用中':'',X+w-14,Y+39,21,press&&hint?dim:jade,'right',ui,500,0,175)
 })
 if(!press&&entries.length===1){
  v.center('还没有收录这个部位的外观',X+w/2,y+350,24,ivory,0,ui,500,w-20)
  v.button('collect','从背包拓印',X+153,y+393,302,72,()=>{reset();q.press=true},true)
 }
 if(!entries.length)v.center('背包里没有该部位的装备',X+w/2,y+354,23,antique,0,ui,500,w-20)
 if(pages>1){
  v.button('prev','上一页',X,y+528,148,59,()=>q.page--,false,false,q.page>0)
  v.center((q.page+1)+' / '+pages,X+w/2,y+557,22,antique)
  v.button('next','下一页',X+w-148,y+528,148,59,()=>q.page++,false,false,q.page<pages-1)
 }
 score(g,X,y+602,w)
 if(press){
  v.para('拓印会消耗选中的装备，同款只需收录一次。',X,y+635,327,21,danger,27,ui,3)
  v.button('consume','拓印此件',X+346,y+622,262,77,()=>confirmPrint(v,picked),true,false,!!picked&&!err(picked))
 }else{
  v.para('固定后更换装备仍保留外观，不影响属性。',X,y+635,330,21,antique,27,ui,3)
  v.button('applyLook',choice===pin?'使用中':choice===null?'恢复跟随':'固定外观',X+346,y+622,262,77,()=>v.gear({op:'pin',slot,pattern:choice}),true,false,choice!==pin)
 }
}

export function pickup(v){
 const {g,pickDraft:d}=v,rank=d&7,changed=d!==(v.profile.gather||0)
 const {x,y}=v.shell('自动拾取','',1216,738),cx=x+274,cy=y+343
 const X=x+562,w=613
 trim(g,x+30,y+99,488,603,'#675135',vert(g,y+99,603,'#111e28','#18363b','#0a1119'),7)
 v.center('拾光',cx,y+151,35,gold,4,serif,600)
 g.save();g.translate(cx,cy)
 glowAt(g,'#4dd8ce',0,0,167,.37)
 for(const r of [134,140,160]){
  g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle='#e1c58c59';g.stroke()
 }
 for(let i=0;i<60;i++){
  line(g,[0,140,0,i%5?146:157],'#ebd4a977',1.2)
  if(!(i%5))lozenge(g,0,160,4,'#fdd891')
  g.rotate(tau/60)
 }
 g.restore()
 g.drawImage(v.app.engine.fitting('wisp',false),cx-220,cy-220,440,440)
 v.center('仅自己可见，不影响拾取和战斗',cx,y+545,21,antique,0,ui,500,444)
 for(const i of [0,1])v.button('wisp'+i,i?'跟随':'收起',x+54+226*i,y+592,214,78,()=>v.pickDraft=d&~WISP|i*WISP,false,!!i===!!(d&WISP))
 const title=(text,Y)=>{v.text(text,X,y+Y,26,gold,'left',serif,600,1);score(g,X+256,y+Y,w-256)}
 title('个人装备',129)
 v.text('自动拾取所选品质及以上的装备',X,y+177,22,ivory,'left',ui,500,0,w)
 for(const [i,label] of ['手动',...ranks].entries()){
  const l=X+i%3*207,t=y+208+Math.floor(i/3)*86
  v.button('quality'+i,label,l,t,197,75,()=>v.pickDraft=d&~7|i,false,i===rank)
  if(i)v.rect(l+22,t+64,153,4,rarity[i-1])
 }
 title('个人材料',415)
 for(const i of [0,1])v.button('mat'+i,i?'自动拾取':'手动',X+i*312,y+450,300,74,()=>v.pickDraft=d&~MATERIALS|i*MATERIALS,false,!!i===!!(d&MATERIALS))
 v.text('共享物品和遗落物手动捡，掷骰规则不变。',X,y+561,21,antique,'left',ui,500,0,w)
 v.text('靠近后拾取，背包满时装备进入待取区。',X,y+597,21,antique,'left',ui,500,0,w)
 v.button('disablePick','全部关闭',X,y+627,210,75,()=>v.pickDraft=0,false,false,!!d)
 v.button('savePick',changed?'保存设置':'已保存',X+224,y+627,w-224,75,()=>v.gear({op:'gather',value:d}),true,false,changed)
}
