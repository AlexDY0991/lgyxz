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
