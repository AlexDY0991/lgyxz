import {MATERIALS} from '../gather.js'
import {aura,ranks,rarity,gearName,worn,imprintError} from '../loot.js'
import {edges} from '../radiance.js'
import {heroes} from '../core.js'
import {kindOf,armorOf} from '../gear.js'
import {lookSlots,pattern,sample,collected,appearance,unpackLivery,packLivery} from '../livery.js'
import {trim,horiz,vert,serif,ui,gold,ivory,jade,antique,score,danger,dim} from './base.js'
import {glowAt,line,lozenge} from '../ink.js'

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
// Keep the world camera pitch and cap the physical size at the live map's
// pixels per world unit. Fitting is a separate still, never an actor mutation.
function fittingScene(v,p,cx,y,look,back){
 const {g}=v,e=v.app.engine,cam=e.cam,x=cx-262
 const side=Math.min(126,2.68*v.H/(cam.top-cam.bottom))
 trim(g,x,y,524,609,'#826642',vert(g,y,609,'#15151a','#34404a','#0a0f15','#0d1015'),6)
 g.save();g.beginPath();g.rect(x+3,y+3,518,476);g.clip()
 v.image('hero'+p.hero,x+3,y+3,518,430,'cover',.5,.06)
 v.rect(x,y,524,415,horiz(g,x,524,'#0d0c13d8','#0e131400','#0a0d1080'))
 v.rect(x,y+134,524,290,vert(g,y+134,290,'#13192300','#17212b80','#475358','#19242d'))
 v.text(heroes[p.hero-1].name,x+26,y+42,27,ivory,'left',serif,600,3,210,true)
 // Layered ridges, copper rails and a small stone landing.
 for(let j=0;j<3;j++){
  g.beginPath();g.moveTo(x,y+479)
  for(let i=0;i<=526;i+=2){
   const a=i+j*55
   g.lineTo(x+i,y+316+j*38+Math.sin(i*.006)*42+22*Math.sin(a*.0173)+12*Math.cos(a*.049)+5*Math.sin(a*.131))
  }
  g.lineTo(x+526,y+479);g.fillStyle=['#33434b','#1e303a','#101c24'][j];g.fill()
 }
 const ground=y+429
 for(const offset of [-214,-156,156,214]){
  const X=cx+offset
  line(g,[X,ground,X,ground-62],'#101017',9)
  line(g,[X,ground-58,X,ground-62],'#aa7d54',6)
  lozenge(g,X,ground-67,7,'#ffd38c')
  glowAt(g,'#ef9a50',X,ground-67,44,.55)
 }
 for(const [r,h,c] of [[208,41,'#0a0e15'],[202,37,'#967654'],[200,36,'#20262c'],[158,27,'#746043'],[154,26,'#343335']]){
  g.beginPath();g.ellipse(cx,ground+3,r,h,0,0,Math.PI*2);g.fillStyle=c;g.fill()
 }
 glowAt(g,'#f4c17a',cx,ground-side*.37,118,.28)
 glowAt(g,'#050609',cx,ground,side*.64,.98,side*.14)
 const still=e.fitting(look,back,p.hero,edges(p.up),aura(p))
 g.drawImage(still,cx-side/2,ground-side*.79,side,side)
 g.restore()
}
export function outfit(v){
 const {g,profile:p}=v,q=v.fitting??={slot:0,press:false,page:0}
 const {x,y}=v.shell('外观册','',1216,738),cx=x+288,X=x+570,w=608
 const i=q.slot,slot=lookSlots[i],gear=worn(p,slot),pin=p.pins?.[i]??null
 // Wait for the server to return the print. Previewing never changes the profile.
 if(q.press&&q.uid&&!p.bag.some(t=>t.uid===q.uid)&&collected(p,i,q.id)){
  q.press=false;q.compare=false;q.choice=q.id;q.page=Math.floor((p.prints[i].indexOf(q.id)+1)/4)
 }
 const press=q.press
 const reset=()=>{q.page=0;q.choice=undefined;q.uid=null;q.compare=false}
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
 const current=appearance(p),preview=unpackLivery(current)
 if(picked)preview[i]=pattern(picked)
 if(!press)preview[i]=choice??pattern(gear)
 const next=packLivery(preview),trying=press?!!picked:choice!==pin
 const canCompare=trying&&current!==next
 const comparing=canCompare&&q.compare
 const source=pin===null?'跟随装备':'已固定'
 const state=!trying||comparing?source:next===current?'外观相同':press?'拓印预览':'试穿中'
 fittingScene(v,p,cx,y+98,comparing?current:next,!!q.back)
 v.center(state,cx,y+596,23,!trying||comparing?ivory:jade,1,ui,500,440)
 for(const [j,name] of ['正面','背面'].entries())
  v.button('view'+j,name,cx-244+j*143,y+626,135,62,()=>q.back=!!j,false,!!q.back===!!j)
 v.button('compare',comparing?'回到预览':'查看当前',cx+42,y+626,203,62,()=>q.compare=!q.compare,false,!!comparing,canCompare)
 entries.slice(q.page*4,q.page*4+4).forEach(({key,t},j)=>{
  const Y=y+188+j*84,selected=press?picked===t:choice===key,auto=key===null
  const name=auto?'跟随装备':gearName(t)
  const on=v.action('look'+j,name,X,Y,w,77,()=>{
   q.compare=false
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
 if(!press&&entries.length===1){
  v.center('暂无外观',X+w/2,y+350,24,ivory,0,ui,500,w-20)
  v.button('collect','从背包拓印',X+153,y+393,302,72,()=>{reset();q.press=true},true)
 }
 if(!entries.length)v.center('背包里没有可用装备',X+w/2,y+354,23,antique,0,ui,500,w-20)
 if(pages>1){
  v.button('prev','上一页',X,y+528,148,59,()=>{q.page--;q.uid=null;q.compare=false},false,false,q.page>0)
  v.center((q.page+1)+' / '+pages,X+w/2,y+557,22,antique)
  v.button('next','下一页',X+w-148,y+528,148,59,()=>{q.page++;q.uid=null;q.compare=false},false,false,q.page<pages-1)
 }
 score(g,X,y+602,w)
 if(press){
  v.para('会消耗选中的装备',X,y+635,327,21,danger,27,ui,3)
  v.button('consume','拓印此件',X+346,y+622,262,77,()=>confirmPrint(v,picked),true,false,!!picked&&!comparing&&!err(picked))
 }else{
  v.para('换装备后外观不变',X,y+635,330,21,antique,27,ui,3)
  v.button('applyLook',choice===pin?'使用中':choice===null?'恢复跟随':'固定外观',X+346,y+622,262,77,()=>v.gear({op:'pin',slot,pattern:choice}),true,false,!comparing&&choice!==pin)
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
