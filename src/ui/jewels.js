/** 宝石镶嵌: the seven slots with their settings on the left, every gem owned
 * on the right, and what can be done with the picked one below. Same page on
 * phones and desktops. It arrives when first opened (a part of its own, see
 * build.mjs), so it borrows what the first screen already carries from `kit`
 * in jewelcase.js instead of importing it a second time. */
import {GEMS,GEM_LV,GEM_MAX,HOLES,HOLE,FUSE,TURN,kindAt,sizeAt,gemName,gemText,gemTotals,twin} from '../gems.js'
const ring=(g,x,y,r,c,w)=>{g.beginPath();g.arc(x,y,r,0,7);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function stone(v,g,x,y,n,on,dark=false){
 const c=v.g,{icon,c:color}=GEMS[kindAt(g)]
 c.save();if(dark)c.globalAlpha=.24
 c.beginPath();c.arc(x+n/2,y+n/2,n/2-2,0,7);c.clip();v.image(icon,x+1,y+1,n-2,n-2);c.restore()
 ring(c,x+n/2,y+n/2,n/2-2,dark?'#4d4233':color,on?3:1.6)
}
export function jewelPage(v,kit){
 const {purse,mainStat,level,slots,slotNames,gearIcon,gearName,rarity,trim,vert,horiz,mark,coin,ivory,antique,gold,jade,pale,dim,danger,serif,ui,number}=kit
 const p=v.profile,g=v.g,{x,y,w}=v.shell('宝石镶嵌','',1240,724),l=x+34,W=560,r=l+W+34,R=w-68-W-34
 purse(v,[['coin',p.gold,gold]],x+w-84,y+41)
 v.text('宝石跟着部位走，换装备不用重镶',x+222,y+42,21,dim,'left',ui,500)
 if(level(p)<GEM_LV||p.trial){v.center(p.trial?'试玩角色不能镶嵌宝石':GEM_LV+' 级开放',x+w/2,y+380,30,antique,2);return}
 const main=mainStat(p.hero),list=slots(p),q=v.jewel??={at:Math.max(0,p.inlay.indexOf(0)),g:0,turn:false},send=a=>v.gear(a)
 slotNames.forEach((name,i)=>{
  const Y=y+94+i*75,t=list[i],mine=(q.at/HOLES|0)===i
  v.rect(l,Y,W,70,horiz(g,l,W,mine?'#b9874638':'#ffffff0b','#ffffff03'));if(mine)v.rect(l,Y,4,70,gold)
  if(t)v.artIcon(gearIcon(t),l+12,Y+5,60,rarity[t.rank]);else trim(g,l+12,Y+5,60,60,'#4d4233','#0b0e13',4)
  v.text(name+(p.up[i]?'  +'+p.up[i]:''),l+88,Y+23,24,mine?gold:ivory,'left',serif,600,1,220)
  v.text(t?gearName(t):'没有装备，宝石不生效',l+88,Y+51,20,t?dim:danger,'left',ui,500,0,222)
  for(let k=0;k<HOLES;k++){
   const at=i*HOLES+k,s=p.inlay[at],X=l+W-HOLES*80+k*80,on=q.at===at
   v.action('hole'+at,name+' '+(k+1),X,Y-1,78,72,()=>{q.at=at;q.g=0;q.turn=false})
   if(s>0){
    stone(v,s,X+7,Y+3,64,on);v.text(sizeAt(s),X+66,Y+58,20,ivory,'right',number,700,0,30,true)
    if(sizeAt(s)<GEM_MAX&&p.gems[s-1]>1)mark(g,'plus',X+64,Y+13,18,jade,3)
   }else{
    ring(g,X+39,Y+35,28,on?gold:s?'#4d4233':'#8d7651',on?3:1.6)
    mark(g,s?'lock':'plus',X+39,Y+35,s?24:22,on?gold:s?'#6d5f4b':'#a08452',1.6)
   }
  }
 })
 const sum=gemTotals(p.inlay,list,main)
 v.text('宝石加成',l,y+642,23,gold,'left',serif,600,1)
 if(sum.length)sum.forEach((s,i)=>v.text(s,l+i%4*W/4,y+672+(i>>2)*29,20,jade,'left',ui,500,0,W/4-8))
 else v.text('还没有镶宝石。精英怪、副本首领和每日委托宝箱会给。',l,y+674,21,pale,'left',ui,500,0,W)
 // Every gem owned: a column for each kind, a row for each level.
 v.divider(l+W+17,y+94,610)
 const cw=(R-50)/6
 GEMS.forEach((k,j)=>v.center(k.name,r+50+cw*(j+.5),y+104,21,k.c,0,ui,600,cw-4))
 for(let s=1;s<=GEM_MAX;s++){
  const Y=y+124+(s-1)*66
  v.text(s+' 级',r,Y+32,21,antique)
  GEMS.forEach((k,j)=>{
   const id=j*GEM_MAX+s,n=p.gems[id-1],X=r+50+cw*j
   v.action('gem'+id,gemName(id),X,Y,cw,64,()=>{q.g=id;q.turn=false})
   if(q.g===id)trim(g,X+3,Y,cw-6,64,gold,'#5b422b88',6,2)
   stone(v,id,X+cw/2-28,Y+4,56,q.g===id,!n)
   if(n)v.text(n,X+cw-9,Y+52,21,ivory,'right',number,700,0,40,true)
  })
 }
 const Y=y+466,B=y+626,h=78,at=q.at,now=p.inlay[at],slot=slotNames[at/HOLES|0]
 trim(g,r,Y,R,150,'#554938',vert(g,Y,150,'#1c1b1a','#0e1014'),6,1.2)
 const card=(id,title,...lines)=>{
  if(id)stone(v,id,r+18,Y+26,98,true)
  const X=r+(id?138:24)
  v.text(title,X,Y+34,27,id?GEMS[kindAt(id)].c:ivory,'left',serif,600,1,R-(X-r)-20)
  lines.forEach((s,i)=>v.text(s,X,Y+74+i*36,22,i?pale:id?jade:pale,'left',ui,500,0,R-(X-r)-20))
 }
 const button=(i,n,id,label,cb,main,ok)=>{const each=(R+12)/n;v.button(id,label,r+i*each,B,each-12,h,cb,main,false,ok)}
 if(q.g&&q.turn){
  const s=sizeAt(q.g),cost=TURN[s],each=R/6
  v.text(gemName(q.g)+' 换成哪一种？',r+24,Y+32,24,ivory,'left',serif,600,1,R-200);v.text('每颗 '+coin(cost)+' 金',r+R-24,Y+32,22,p.gold>=cost?gold:danger,'right',ui,600)
  GEMS.forEach((k,j)=>{if(j===kindAt(q.g))return;const X=r+each*j;v.action('turn'+j,k.name,X,Y+52,each,96,()=>{if(p.gold<cost||!p.gems[q.g-1])return;send({op:'gemTurn',g:q.g,kind:j});q.g=j*GEM_MAX+s;q.turn=false});stone(v,j*GEM_MAX+s,X+each/2-31,Y+54,62,false);v.center(k.name,X+each/2,Y+132,20,k.c,0,ui,600)})
  return button(0,1,'turnBack','返回',()=>q.turn=false,false,true)
 }
 if(q.g){
  const id=q.g,n=p.gems[id-1],s=sizeAt(id),next=FUSE[s+1],same=now>=0&&twin(p.inlay,at,id),top=s===GEM_MAX
  card(id,gemName(id),gemText(id,main),'拥有 '+n+' 颗'+(top?'  ·  已是最高级':'  ·  3 颗合成 1 颗 '+(s+1)+' 级，'+coin(next)+' 金'))
  const many=Math.min(n/3|0,p.gold/(next||1)|0)
  button(0,3,'gemSet',now<0?'先开孔':same?slot+'已有同种':(now?'换到':'镶到')+slot,()=>{
   send({op:'gemSet',at,g:id})
   // On to the next setting that can take one of these.
   const to=p.inlay.findIndex((o,i)=>o===0&&i!==at&&(i/HOLES|0)!==(at/HOLES|0)&&list[i/HOLES|0]&&!twin(p.inlay,i,id))
   if(n>1&&to>=0)q.at=to;else q.g=0
  },true,n>0&&now>=0&&!same)
  button(1,3,'gemFuse',top?'已满级':many>1?'合成 '+many+' 颗':'合成',()=>send({op:'gemFuse',g:id,all:true}),false,!top&&many>0)
  button(2,3,'gemTurn','换种类',()=>q.turn=true,false,n>0)
  return
 }
 if(now>0){
  const s=sizeAt(now),top=s===GEM_MAX,have=p.gems[now-1],cost=FUSE[s+1]
  card(now,slot+' · '+gemName(now),gemText(now,main),top?'已是最高级':'再用 2 颗同样的（现有 '+have+'）和 '+coin(cost)+' 金，直接升级')
  button(0,2,'gemRaise',top?'已满级':'升到 '+(s+1)+' 级',()=>send({op:'gemRaise',at}),true,!top&&have>1&&p.gold>=cost)
  button(1,2,'gemOut','取下（免费）',()=>send({op:'gemOut',at}),false,true)
 }else if(now){
  const k=at%HOLES,[cost,up]=HOLE[k],first=p.inlay[at-1]<0,low=(p.up[at/HOLES|0]||0)<up
  card(0,slot+' · 第 '+(k+1)+' 个孔','开孔后可以多镶一颗宝石，换装备也保留。','需要 '+coin(cost)+' 金'+(up?'，并且'+slot+'强化到 +'+up:''))
  button(0,1,'gemOpen',first?'请先开第二个孔':low?slot+'强化到 +'+up+' 后可开':'开孔   '+coin(cost)+' 金',()=>send({op:'gemOpen',at}),true,!first&&!low&&p.gold>=cost)
 }else card(0,slot+' · 空孔','点上面的宝石，再点“镶到'+slot+'”。','同一个部位不能镶两颗同种宝石。')
}
