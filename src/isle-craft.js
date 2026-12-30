// Add fittings to existing bones before the one mesh is baked. No new
// textures, draw calls, runtime attachments or changes to encounter IDs.
import {curve,link,lozenge,oval,ring,webbing} from './models.js'
const brass=0xb68b4e,verdigris=0x497a71,red=0x9e3928,dark=0x233137,ivory=0xe0cf9f
const {sin,cos,PI}=Math
const sides=[-1,1]
const variants=new Set(['crab','wisp','hound','moth','ray','scribe','soldier','wyrm','warden'])
export function islandKit(type,model,grade){
 if(type==='judge')return 'judge'
 if(!grade||!variants.has(type))return ''
 return type==='crab'&&grade===2?'geode':model
}
function stud(b,p,c,r){lozenge(b,c,p,[r,r,r])}
function shard(b,p,s,h){
 const [x,y,z]=p,tip=[x+s*h*.41,y+h,z-h*.21]
 link(b,verdigris,p,tip,h*.24,.005,'leather',5)
 link(b,0xaccdcc,[x+s*.02,y,z+.021],tip,h*.101,.001,'metal',4)
}
function braid(b,a,c,r=.009){
 const path=Array.from({length:9},(_,i)=>{
  const t=i/8
  return a.map((x,j)=>x+(c[j]-x)*t+(j===1?-.082*sin(t*PI):0))
 })
 curve(b,brass,path,r,'metal',8)
 for(let i=1;i<8;i+=2)stud(b,path[i],i===3?red:ivory,.016)
}
export function fittings(root,kit){
 const get=k=>root.getObjectByName(k)
 const head=get('neck'),body=get('chest')
 const type=kit.split('.')[0]
 if(type==='crab'||kit==='geode'){
  const b=get('shell')
  for(let i=0;i<13;i++){
   const x=sin(i*2.4),z=cos(i*2.4),r=.22+.13*sin(7*i)
   const p=[x*r,.49-r*.79,z*r*.86]
   if(kit==='geode')shard(b,p,x,.18+.23*(1+sin(i*3.7))*.5)
   else{
    const q=[p[0]*1.22,p[1]+.17,p[2]*1.22]
    link(b,i%2?0x9f9279:0x788579,p,q,.082,.056,'leather',7)
    link(b,dark,q,[q[0],q[1]+.009,q[2]],.042,.033,'leather',7)
   }
  }
 }else if(type==='hound'){
  for(const s of sides)for(let j=0;j<5;j++)shard(body,[s*(.1+j*.027),.28,.33-j*.136],s,.37-j*.037)
 }else if(type==='wisp'||type==='moth'||type==='ray'){
  const tail=get('tail')
  for(const s of sides){
   const point=[.12*s,.08,-.07],end=[.36*s,-.26,-.57]
   braid(body,point,end)
   const r=type==='moth'?.092:.064
   oval(body,brass,end,[r,r*1.36,r],[0,0,s*.28],'metal',7)
   oval(body,type==='ray'?0x59ddd0:0xffac4e,end,[r*1.08,r,r*1.08],[0,0,s*.28],'glow',7)
   curve(body,red,[end,[s*.39,-.42,-.6],[s*.42,-.51,-.7]],.014,'cloth',5)
  }
  if(type==='ray')for(let i=0;i<3;i++)stud(tail,[.022,.087,-.44-i*.11],ivory,.038)
  if(type==='wisp')for(let i=0;i<4;i++)shard(body,[(i-1.5)*.075,.11,-.09],i%2?1:-1,.24)
 }else if(type==='soldier'){
  if(kit==='soldier.mine'){
   for(const s of sides){
    const x=s*.143
    link(get('pack'),brass,[x,-.188,.116],[x,.192,.116],.022,.022)
    curve(head,brass,[[s*.145,.1,.082],[s*.131,.28,.06],[0,.335,.063]],.016,'metal',6)
    shard(get('pack'),[x,.167,.02],s,.24)
   }
  }else{
   const b=get('pennon')
   for(let i=0;i<3;i++){
    const x=-.102-i*.095
    webbing(b,i===1?red:0x365868,(u,v)=>[x-.056*u-.082*v,.635-.41*v+.053*i,.037*sin(u*PI+v*4)],3,4,'cloth')
   }
   for(const s of sides)braid(body,[0,.395,.233],[s*.315,.368,.148])
  }
 }else if(type==='scribe'){
  if(kit==='scribe.seal'){
   for(const s of sides){
    const b=get('veil')
    curve(b,brass,[[0,.135,.047],[s*.096,.065,.067],[s*.134,.033,.056]],.015,'metal',7)
    braid(b,[0,-.082,.07],[s*.175,-.078,.008])
    for(let i=0;i<3;i++)stud(b,[s*.044*(i+1),.09-.034*i,.064],red,.023)
   }
  }else{
   const hat=get('reedHat'),salt=kit==='scribe.wreck'
   for(let i=0;i<3;i++){
    const r=.264+.077*i
    ring(hat,i===1?dark:salt?verdigris:red,[0,.102-.046*i,0],r,.011,[PI/2,0,0],[1,.96,1],'leather')
   }
   for(const s of sides){
    const x=.377*s
    curve(hat,salt?verdigris:red,[[.061*s,.228,0],[.21*s,.147,.09],[x,.032,.163],[x,-.165,.158]],.019,'cloth',7)
    stud(hat,[x,-.177,.158],brass,.035)
   }
  }
 }else if(type==='warden'){
  for(const s of sides)for(let i=0;i<4;i++)
   stud(head,[s*.157,.155+i*.079,.266],i%2?0xbda36a:verdigris,.043)
 }else if(type==='wyrm'){
  for(const s of sides)for(let i=0;i<3;i++)shard(body,[s*.135,.24,.18-i*.16],s,.26-i*.041)
 }else if(type==='judge'){
  // Seven individually repaired ivory seals. The lines follow each convex mask.
  for(let i=0;i<7;i++){
   const b=get('seat'+i),s=i%2?1:-1
   for(const k of sides){
    curve(b,brass,[[0,.151,.055],[k*.096,.121,.058],[k*.135,0,.044],[k*.098,-.119,.055],[0,-.171,.041]],.008,'metal',9)
    curve(b,dark,[[k*.011,.018,.088],[k*.06,.049,.084],[k*.104,.067,.064]],.009,'leather',6)
    curve(b,red,[[k*.043,-.015,.085],[k*.067,-.044,.081],[k*.062,-.091,.072]],.006,'leather',5)
   }
   curve(b,brass,[[s*.056,.141,.059],[s*.033,.087,.078],[s*.076,.058,.076],[s*.022,.026,.088]],.005,'metal',5)
   if(i!==6)braid(b,[.12,0,0],[.29,-.035,0])
   link(b,red,[0,-.15,0],[0,-.29,0],.007,.014,'cloth',5)
   stud(b,[0,-.205,0],ivory,.024)
  }
  for(const s of sides){
   braid(head,[s*.205,.423,-.232],[s*.205,.362,.245])
   link(head,brass,[s*.214,.442,-.235],[s*.214,.381,.243],.013,.013)
   link(head,brass,[s*.214,.381,.243],[s*.214,.22,.243],.008,.009)
  }
  link(head,brass,[-.214,.381,.243],[.214,.381,.243],.012,.012)
  for(let i=-2;i<=2;i++)stud(head,[.062*i,.39+.008*cos(i),.183],i===0?red:brass,.022)
 }
 return root
}
