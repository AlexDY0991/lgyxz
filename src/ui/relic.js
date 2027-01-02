import {affixLines,gearScore,wearError,SETS} from '../gear.js'
import {level,stats,worn,slots,ranks,rarity,suitText} from '../loot.js'
import {either} from '../tongue.js'
import {line,lozenge,shade} from '../ink.js'
import {trim,vert,horiz,gold,ivory,antique,jade,pale,danger,ui} from './base.js'
import {brush,labelFace,figures} from './folio.js'
import {spellKeys} from './atlas.js'
import {lens,itemTitle} from './gear-view.js'

const keyOf=(v,i)=>v.app&&!v.app.pad?spellKeys(v.app.settings.control)[i]:i+1

// The same rounded, capped values as Character, including talents and set breaks.
// Keep skill levels separate: losing rank on one skill and gaining another isn't zero.
export function impact(v,p,t){
 const wear=p.equip[t.slot]===t.uid,reason=!wear&&wearError(p.hero,level(p),t),diffs=[]
 const equip=p.equip.slice()
 equip[t.slot]=wear?0:t.uid
 if(!reason){
  const before=stats(p),after=stats({...p,equip}),rows=v.attributeRows(after)
  function push(name,n,value,key){
   if(n===value)return
   const d=Math.round((parseFloat(value)-parseFloat(n))*10)/10
   const primary=before.main==='str'?'atk':'mag'
   const priority=key===primary?0:key==='atk'||key==='mag'?3:key==='str'||key==='int'?2:1
   diffs.push({name,n,value,priority,delta:(d>0?'+':'')+d+String(value).replace(/^[+\d.]+/,''),color:d>0?jade:danger})
  }
  v.attributeRows(before).forEach(([name,n,key],i)=>{
   if(key!=='sk')push(name,n,rows[i][1],key)
   else before.rank.forEach((r,j)=>push(either('技能 '+keyOf(v,j),'Skill '+keyOf(v,j)),r,after.rank[j]))
  })
 }
 return {wear,reason,diffs,equip:reason?p.equip:equip}
}
function card(v,p,item,tag,x,y,w,id,preview,open,equip){
 const g=v.g,c=rarity[item.rank],alt=id==='inspectCurrent',cx=x+w/2
 const ink=alt?'#877558':c
 const h=open?150:414
 trim(g,x,y,w,h,ink,vert(g,y,h,alt?'#1c2b33':'#35261e','#101921','#0a1016'),8,1.6)
 trim(g,x+4,y+4,w-8,h-8,shade(ink,.24),null,5)
 line(g,[x+10,y+1,x+w-10,y+1],horiz(g,x,w,shade(ink,0),ivory,shade(ink,0)),2)
 for(const s of [-1,1]){
  const a=cx+s*(w/2-11)
  line(g,[a-s*30,y+8,a-s*11,y+8,a,y+19,a,y+44],shade(ink,.64),1.4)
  lozenge(g,a,y+8,3,ink)
 }
 const a=x+21,b=x+124,width=w-142
 v.artIcon(item,a,y+15,89,c)
 if(!preview)lens(v,id,item,a,y+15,89,'bag')
 v.text(tag,b,y+28,20,alt?pale:gold,'left',brush,600,.7,width)
 v.text(ranks[item.rank]+' · '+item.lv+' 级',b,y+60,22,c,'left',labelFace,500,0,width)
 v.text('评分 '+gearScore(item),b,y+90,24,ivory,'left',figures,600,0,width)
 v.center(itemTitle(item),cx,y+127,25,c,.2,labelFace,600,w-28)
 if(open)return
 const rule=horiz(g,x,w,shade(ink,0),ink,shade(ink,0))
 line(g,[x+9,y+150,x+w-9,y+150],rule,1.4)
 lozenge(g,cx,y+150,5,'#111920',ink)
 const {fixed,extra}=affixLines(item,item.up||0,[0,1,2,3].map(j=>keyOf(v,j)),p.hero)
 const set=SETS[item.set],suit=suitText(p,item)
 const meta=[item.bind?'绑定':'',set?set.name+' '+slots({...p,equip}).filter(i=>i?.set===item.set).length+'/4':suit].filter(Boolean)
 const list=fixed.concat(extra),cols=w>450?2:1,count=Math.ceil(list.length/cols)
 const pitch=Math.min(39,(meta.length?210:245)/count),widthCol=(w-24)/cols
 list.forEach((l,i)=>{
  const X=x+12+(i%cols)*widthCol,Y=y+159+(Math.floor(i/cols)+.5)*pitch,bonus=i>=fixed.length
  if(Math.floor(i/cols)%2===0)v.rect(X,Y-pitch/2,widthCol,pitch,'#c2deff08')
  lozenge(g,X+12,Y,4,bonus?jade:'#110f0c',bonus?jade:antique)
  const [key,level]=item.fx[i]||item.ex[i-item.fx.length]
  const label=key.startsWith('sk')?either(l,'+'+level+' to Skill '+keyOf(v,+key[2])):l
  v.text(label,X+27,Y,Math.min(24,pitch-3),bonus?jade:ivory,'left',labelFace,500,0,widthCol-34)
 })
 if(meta.length)v.center(meta.join(' · '),cx,y+389,20,gold,0,labelFace,500,w-30)
}
function breakdown(v,x,y,w,diffs){
 const cols=diffs.length>7?2:1,rows=Math.ceil(diffs.length/cols),pitch=Math.min(37,247/rows),cell=w/cols
 diffs.forEach(({name,n,value,color},i)=>{
  const a=x+Math.floor(i/rows)*cell,b=y+159+(i%rows+.5)*pitch,size=Math.min(21,pitch-1)
  if(i%2===0)v.rect(a+4,b-pitch/2,cell-8,pitch,'#bddbff0b')
  v.text(name,a+13,b,size,ivory,'left',labelFace,500,0,cell*.43)
  v.text(n,a+cell*.665,b,size,pale,'right',figures,500,0,cell*.20)
  v.center('→',a+cell*.72,b,size,antique,0,ui)
  v.text(value,a+cell-12,b,size,color,'right',figures,600,0,cell*.20)
 })
}
export function relic(v,p,t,x,y,w,preview=false){
 const {wear,reason,diffs,equip}=impact(v,p,t),current=!wear&&worn(p,t.slot)
 const open=!preview&&diffs.length&&v.armory.breakdown===t.uid
 const half=current?(w-12)/2:w
 card(v,p,t,wear?'已装备':current?'选中':'新装备',x,y+6,half,'inspectGear',preview,open,equip)
 if(current)card(v,p,current,'当前装备',x+half+12,y+6,half,'inspectCurrent',preview,open,p.equip)
 if(open)breakdown(v,x,y+6,w,diffs)
 const g=v.g,b=y+428,caption=wear?'卸下后':'穿戴后'
 const hot=!preview&&diffs.length&&v.action('gearImpact',caption,x,b,w,66,()=>v.armory.breakdown=open?null:t.uid)
 trim(g,x,b,w,66,hot?gold:'#766248',vert(g,b,66,hot?'#324249':'#1d2a33','#10161c'),5)
 if(!diffs.length)return v.center(reason||'属性没有变化',x+w/2,b+33,22,reason?danger:pale,0,labelFace,500,w-30)
 if(open){
  v.text(caption,x+20,b+33,22,gold,'left',brush,600,0,w*.47)
  v.text(either('返回词条','Back to affixes'),x+w-22,b+33,22,ivory,'right',labelFace,500,0,w*.43)
  return
 }
 v.center(caption,x+63,b+33,19,gold,0,labelFace,600,105)
 const ranked=[...diffs].sort((a,b)=>a.priority-b.priority)
 const shown=ranked.slice(0,3),cell=(w-190)/shown.length
 // Always show both directions for a trade-off, even with many gains.
 const trade=ranked.find(r=>r.color!==shown[0].color)
 if(trade&&!shown.includes(trade))shown[shown.length-1]=trade
 shown.forEach(({name,delta,color},i)=>{
  const a=x+122+i*cell
  line(g,[a,b+9,a,b+57],'#524736',1)
  v.center(name,a+cell/2,b+18,19,pale,0,labelFace,500,cell-14)
  v.center(delta,a+cell/2,b+45,24,color,0,figures,600,cell-10)
 })
 if(!preview)v.center(either('全部','All'),x+w-46,b+33,20,gold,0,labelFace,600,40)
 if(!preview)line(g,[x+w-24,b+24,x+w-15,b+33,x+w-24,b+42],gold,2)
}
