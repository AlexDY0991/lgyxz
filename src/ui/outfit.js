import {MATERIALS,WISP} from '../gather.js'
import {ranks,rarity} from '../loot.js'
import {unpackLivery,packLivery,cloakColors} from '../livery.js'
import {trim,vert,serif,ui,gold,ivory,jade,antique,score} from './base.js'
import {glowAt,tau,line,lozenge} from '../ink.js'
const groups=[
 ['武器',['方天戟','沧浪刀','曜芒枪']],
 ['盾牌',['龙纹盾','潮轮盾','日冕盾']],
 ['披风',['绛红','碧潮','靛青','月白']]
]
export function outfit(v){
 const {g,profile:p}=v,old=p.livery||0
 const q=v.fitting??={parts:unpackLivery(old),back:false}
 const value=packLivery(q.parts),changed=value!==old
 const {x,y}=v.shell('龙哥外观','',1216,738),cx=x+310,cy=y+366
 const X=x+616,w=560
 v.text('只改变外观，不影响装备和属性',x+1118,y+40,20,antique,'right',ui,500,0,600)
 trim(g,x+26,y+97,562,609,'#53483c',vert(g,y+97,609,'#131e25','#1a2b35','#0c1117'),6)
 g.save();g.translate(cx,cy)
 glowAt(g,'#68849a',0,-14,264,.85)
 for(const r of [204,211,242]){
  g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle='#d2b57840';g.stroke()
 }
 for(let i=0;i<72;i++){
  line(g,[0,-211,0,i%6?-217:-232],'#ebd4a966',1.1)
  if(!(i%6))lozenge(g,0,-242,4,'#e7c98f88')
  g.rotate(tau/72)
 }
 glowAt(g,'#010305',0,218,214,.95,34)
 g.restore()
 g.drawImage(v.app.engine.fitting(value,q.back),cx-265,cy-265,530,530)
 for(const [i,label] of ['正面','背面'].entries())
  v.button('view'+i,label,cx-166+i*169,y+626,161,63,()=>q.back=!!i,false,!!i===q.back)
 groups.forEach(([title,names],row)=>{
  const Y=y+126+row*145,step=(w+9)/names.length
  v.text(title,X,Y,24,gold,'left',serif,600,2)
  score(g,X+120,Y,w-120)
  names.forEach((label,i)=>{
   const left=X+i*step,selected=i===q.parts[row]
   v.button('look'+row+'-'+i,label,left,Y+31,step-9,77,()=>{
    q.parts[row]=i;q.back=row===2
   },false,selected)
   if(row===2)v.rect(left+16,Y+97,step-41,5,'#'+cloakColors[i].toString(16).padStart(6,'0'))
  })
 })
 v.text(changed?'试穿中 · 应用后队友可见':'当前穿戴',X,y+576,22,changed?ivory:jade,'left',ui,500,0,w)
 v.button('resetLook','恢复原样',X,y+625,208,78,()=>{q.parts=unpackLivery(0);q.back=false},false,false,value!==0)
 v.button('applyLook','应用外观',X+222,y+625,w-222,78,()=>v.gear({op:'livery',value}),true,false,changed)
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
