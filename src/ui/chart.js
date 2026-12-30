/** The phone's map: it fills the screen, drags with one finger, zooms with
 * two, and a tap picks a place first and shows what it is. */
import {wayOf} from '../ways.js'
import {span,either} from '../tongue.js'
import {clamp,code,dst,sizeOf} from '../core.js'
import {level,reach,toll} from '../loot.js'
import {cardGate} from './nightdoor.js'
import {regions,routes,levels,zones,bands,packLevels,explored} from '../world.js'
import {walkMask} from './hud.js'
import {serif,ui,number,gold,ivory,antique,jade,danger,dim,dust,pale,vert,horiz,trim,score} from './base.js'
import {line,dot,star,lozenge,glowAt,arc,poly,PI} from '../ink.js'

const LEFT=276,RIGHT=330
const kinds={gate:'传送点',exit:'出口',service:'服务',practice:'练习',boss:'首领',chest:'宝箱',task:'任务地点',story:'见闻',mechanism:'机关'}

function frameOf(v){
 const l=v.safeL+18,r=v.W-v.safeR-18
 return {l,r,x0:l+LEFT+18,x1:r-RIGHT-18,y0:0,y1:v.H}
}
const limits=(v,z)=>{
 const {x0,x1}=frameOf(v),[w,h]=sizeOf(z),fit=Math.min((x1-x0)/w,v.H/h)
 return [fit,Math.max(1.25,fit*1.9)]
}
function hold(v,z){
 const c=v.chart,{x0,x1}=frameOf(v),[w,h]=sizeOf(z),[lo,hi]=limits(v,z)
 c.k=clamp(c.k,lo,hi)
 const fit=(at,size,len)=>size*c.k<=len+1?size/2:clamp(at,len/2/c.k,size-len/2/c.k)
 c.x=fit(c.x,w,x1-x0);c.y=fit(c.y,h,v.H)
}
/** Open a map centred on the hero, or whole when it is another one. */
function begin(v,z){
 const f=v.frame,here=f.zone===z.id,[w,h]=sizeOf(z)
 v.chart={zone:z.id,x:here?f.me.x:w/2,y:here?f.me.y:h/2,k:here&&w>1200?.58:0,pick:null,
  drag:(dx,dy)=>dragChart(v,dx,dy),zoom:(ratio,x,y)=>zoomChart(v,ratio,x,y)}
 hold(v,z)
}
const place=v=>{
 const c=v.chart,{x0,x1}=frameOf(v),ox=(x0+x1)/2,oy=v.H/2
 return {k:c.k,X:x=>ox+(x-c.x)*c.k,Y:y=>oy+(y-c.y)*c.k,back:(x,y)=>({x:c.x+(x-ox)/c.k,y:c.y+(y-oy)/c.k})}
}
/** Zoom about a screen point, so the spot under the fingers stays there. */
function zoomChart(v,ratio,x,y){
 const z=zones[v.chart.zone],before=place(v).back(x,y),[lo,hi]=limits(v,z)
 v.chart.k=clamp(v.chart.k*ratio,lo,hi)
 const after=place(v).back(x,y)
 v.chart.x+=before.x-after.x;v.chart.y+=before.y-after.y
 hold(v,z)
}
function dragChart(v,dx,dy){
 v.chart.x-=dx/v.chart.k;v.chart.y-=dy/v.chart.k
 hold(v,zones[v.chart.zone])
}

/** Everything on this map a finger can pick, most important first. */
function pins(v,z,here){
 const f=v.frame,p=v.profile,out=[]
 for(const b of here?f.points:z.points)out.push({at:b,x:b.x,y:b.y,name:b.name||b.title||'地点',kind:b.kind,spent:b.spent,go:{point:b.id},key:'p'+b.id})
 for(const s of z.sites||[]){
  const known=p.seen?.includes('site:'+s.id)
  out.push({x:s.x,y:s.y,name:known?s.name:'未探索',kind:'site',known,go:{},key:'s'+s.id})
 }
 if(here&&f.way?.kind&&f.way.kind!=='friend')out.push({x:f.way.x,y:f.way.y,name:wayOf(f.way.kind).name,kind:'story',go:{},key:'way'})
 if(here&&f.way?.tip)out.push({x:f.way.tip.x,y:f.way.tip.y,name:f.way.tip.name,kind:'story',go:{},key:'tip'})
 if(here&&f.surge)out.push({x:f.surge.x,y:f.surge.y,name:'兽潮 · '+f.surge.name,kind:'boss',go:{},key:'surge'})
 if(here&&f.guest)out.push({x:f.guest.x,y:f.guest.y,name:'金色来客',kind:'boss',go:{},key:'guest'})
 if(here)for(const m of f.units)if(m.foe&&!m.dead&&!m.dummy&&m.affix!=='gold'&&(m.boss||m.elite))out.push({x:m.x,y:m.y,name:m.name||'精英',kind:'foe',go:{id:m.id},key:'m'+m.id})
 return out
}
function pickAt(v,z,here,list){
 const {X,Y,back}=place(v),{x,y}=v.tap||{x:0,y:0}
 const near=list.map(q=>({q,d:Math.hypot(X(q.x)-x,Y(q.y)-y)})).filter(n=>n.d<44).sort((a,b)=>a.d-b.d)[0]
 if(near)return near.q
 const at=back(x,y),[w,h]=sizeOf(z)
 return here&&at.x>0&&at.y>0&&at.x<w&&at.y<h?{...at,name:'地图位置',kind:'spot',go:{},key:'spot'}:null
}
const colorOf=q=>q.spent?dust:q.kind==='boss'?gold:q.kind==='foe'?danger:q.kind==='gate'||q.kind==='exit'?jade:q.kind==='story'?ivory:antique

function ground(v,z,here,list){
 const g=v.g,f=v.frame,c=v.chart,{X,Y,k}=place(v),[w,h]=sizeOf(z),me=level(v.profile)
 v.rect(0,0,v.W,v.H,'#07090d')
 v.image('map'+code(z.art||z.id),X(0),Y(0),w*k,h*k,'stretch')
 v.rect(X(0),Y(0),w*k,h*k,'#04050b45')
 g.save();g.globalAlpha=.42;g.drawImage(walkMask(z.id),X(0),Y(0),w*k,h*k);g.restore()
 trim(g,X(0),Y(0),w*k,h*k,'#8d7651',null,2,2)
 // Packs carry their level, so a player can see where to hunt next.
 const lv=bands[z.id]?packLevels(z):{}
 if(bands[z.id])for(const a of z.packs){
  const n=lv[a.id];if(!n||w>1200&&k<.4)continue
  const color=n>me+2?danger:n<me-3?dim:gold
  dot(g,X(a.x),Y(a.y),17,'#0a0a0dbb');arc2(g,X(a.x),Y(a.y),17,color)
  v.text(n,X(a.x),Y(a.y)+1,20,color,'center',number,700)
 }
 if(here&&f.path?.length){
  g.save();g.setLineDash([9,9]);line(g,[X(f.me.x),Y(f.me.y),...f.path.flatMap(q=>[X(q.x),Y(q.y)])],'#ffe9bd',4);g.restore()
 }
 const boxes=[],goal=here&&f.objective,shown=c.pick
 const label=(q,color,size,force)=>{
  const x=X(q.x),y=Y(q.y)+31,half=span(q.name)*size/2+4
  if(!force&&boxes.some(b=>Math.abs(b.x-x)<b.half+half&&Math.abs(b.y-y)<27))return
  boxes.push({x,y,half});v.text(q.name,x,y,size,color,'center',serif,700,.5,undefined,true)
 }
 if(shown)label(shown,gold,24,true)
 for(const q of list){
  const x=X(q.x),y=Y(q.y),color=colorOf(q),aim=goal&&q.at&&goal.id===q.at.id
  if(q.kind==='site'){
   if(!q.known){dot(g,x,y,13,'#0b0a0bcc');v.text('?',x,y+1,22,'#e3cf9e','center',serif,700)}
   else if(q!==shown&&q.key!==shown?.key){
    const size=22,half=span(q.name)*size/2
    if(!boxes.some(b=>Math.abs(b.x-x)<b.half+half&&Math.abs(b.y-y)<27)){boxes.push({x,y,half});v.text(q.name,x,y,size,'#eadfc8','center',serif,700,.5,undefined,true)}
   }
   continue
  }
  dot(g,x,y,14,'#0b0a0bdd')
  if(aim){glowAt(g,gold,x,y,40,.7);star(g,x,y,15,ivory)}
  else if(q.kind==='foe')dot(g,x,y,9,color)
  else lozenge(g,x,y,9,'#fff3d6',color)
  if(q.key!==shown?.key&&(aim||['gate','exit','boss','service','practice'].includes(q.kind)))label(q,ivory,22)
 }
 if(shown){
  const x=X(shown.x),y=Y(shown.y)
  glowAt(g,gold,x,y,50,.55);arc2(g,x,y,22+2*Math.sin(v.time*4),gold,3)
 }
 if(!here)return
 for(const m of f.units)if(m.player&&!m.dead&&m.id!==f.me.id){dot(g,X(m.x),Y(m.y),9,'#061315');dot(g,X(m.x),Y(m.y),7,jade)}
 if(f.star)star(g,X(f.star.x),Y(f.star.y),14,jade)
 const x=X(f.me.x),y=Y(f.me.y)
 glowAt(g,'#ffb448',x,y,46,.8);arc2(g,x,y,20,'#ffe69a',2.5)
 g.save();g.translate(x,y);g.rotate(PI-f.me.a);poly(g,[0,-17,11,14,0,8,-11,14],ivory);g.restore()
}
function arc2(g,x,y,r,c,w=2){g.save();g.translate(x,y);arc(g,r,c,w);g.restore()}

export function travelMap(v,groups){
 const f=v.frame,p=v.profile,z=zones[v.mapAt]||zones[f.zone],here=z.id===f.zone,g=v.g
 if(v.chart?.zone!==z.id)begin(v,z)
 hold(v,z)
 const {l,r,x0,x1}=frameOf(v),c=v.chart,list=pins(v,z,here)
 // Points move and get used while the map is open; follow the picked one.
 if(c.pick&&c.pick.kind!=='spot')c.pick=list.find(q=>q.key===c.pick.key)||null
 ground(v,z,here,list)
 v.action('pickSpot','地图',0,0,v.W,v.H,()=>{c.pick=pickAt(v,z,here,list)})
 v.bounds={x:0,y:0,w:v.W,h:v.H}

 // Regions on the left.
 v.rect(0,0,l+LEFT,v.H,horiz(g,0,l+LEFT,[0,'#080b10f5'],[.8,'#080b10e0'],[1,'#080b1000']))
 v.text('旅图',l+6,44,31,ivory,'left',serif,600,3)
 // Ten places or more go one to a line, with a rule between fields, solo and party.
 // Past a dozen they come a chapter at a time: 1–20, 21–30, 31–40 and so on.
 const chapter=id=>Math.max(0,Math.ceil(levels[id]/10)-2),many=groups.length>12,last=Math.max(...groups.map(chapter))
 let head=92
 if(many){
  const at=c.chapter??(z.trial?0:chapter(z.region)),each=(LEFT-6)/(last+1)
  for(let i=0;i<=last;i++)v.button('chapter'+i,(i?i*10+11:1)+'–'+(i*10+20),l+i*each,72,each-6,60,()=>{c.chapter=i},false,i===at)
  groups=groups.filter(id=>chapter(id)===at);head=152
 }
 const slim=groups.length>8,cut=i=>i>0&&groups[i][0]!==groups[i-1][0],rule=16
 const pitch=slim?Math.min(72,(v.H-20-head-rule*2)/groups.length):Math.min(96,(v.H-6-head)/groups.length),tall=pitch-(slim?4:8),mid=pitch<88?-5:0
 let drop=0
 groups.forEach((id,i)=>{
  if(slim&&cut(i)){drop+=rule;v.rect(l+20,head+i*pitch+drop-rule/2-3,LEFT-50,1,'#8d765155')}
  const need=levels[id],Y=head+i*pitch+drop,on=z.region===id,open=reach(p)>=need,home=zones[f.zone].region===id
  v.action('region'+id,regions[id].name,l,Y,LEFT-10,tall,()=>{v.mapAt=home?f.zone:routes[id][0]})
  if(on){v.rect(l,Y,LEFT-10,tall,horiz(g,l,LEFT-10,'#a9763dbb','#a9763d00'));v.rect(l,Y,4,tall,gold)}
  const tint=home?jade:open?antique:danger
  if(slim){
   v.text(regions[id].name,l+20,Y+tall/2+1,either(25,21),on?gold:open?ivory:dim,'left',serif,600,either(1,0),LEFT-either(104,92))
   v.text(home?'这里':need+' 级',l+LEFT-either(24,16),Y+tall/2+1,either(20,18),tint,'right')
   return
  }
  v.text(regions[id].name,l+20,Y+31+mid,26,on?gold:open?ivory:dim,'left',serif,600,1)
  v.text(home?'所在地':toll(p,need)?'月卡开放':need+' 级'+(open?'':'开启'),l+20,Y+63+2*mid,20,tint)
 })

 // Sections of a dungeon or region along the top.
 const ids=z.trial?[z.id]:routes[z.region]
 if(ids.length>1){
  const wide=Math.min(186,(x1-x0)/ids.length)
  ids.forEach((id,i)=>v.button('route'+i,zones[id].name,x0+i*wide,14,wide-8,68,()=>v.mapAt=id,false,id===z.id))
 }

 // The chosen place on the right.
 const a=r-RIGHT,w=RIGHT-2
 v.rect(a-26,0,v.W-a+26,v.H,horiz(g,a-26,v.W-a+26,[0,'#080b1000'],[.12,'#080b10e2'],[1,'#080b10f6']))
 v.text(z.name,a,44,28,gold,'left',serif,600,1,w-76)
 v.iconButton('close','close','返回',r-34,44,()=>v.back(),72)
 const seen=z.sites&&explored(z,p)
 v.text((bands[z.id]?'怪物 '+bands[z.id].join('–')+' 级':z.dungeon?'副本':'公共区域')+(seen?'    探索 '+seen.got+'/'+seen.all:''),a,88,22,jade,'left',ui,500,0,w)
 score(g,a,114,w)
 const quick=list.filter(q=>['gate','exit','service','practice','boss'].includes(q.kind)||q.kind==='foe')
  .sort((s,t)=>(t.key==='guest')-(s.key==='guest')||(t.key==='surge')-(s.key==='surge')||(here?dst(f.me,s)-dst(f.me,t):0)).slice(0,c.pick?3:5)
 v.text(quick.length?'快捷地点':z.subtitle||'',a,146,22,antique,'left',ui,500,0,w)
 quick.forEach((q,i)=>{
  const Y=168+i*76
  v.button('quick'+i,q.name,a,Y,w,68,()=>{c.pick=q;c.x=q.x;c.y=q.y;hold(v,z)},false,c.pick?.key===q.key)
 })
 const need=z.minLevel??levels[z.region],open=reach(p)>=need,q=c.pick
 if(q){
  const Y=v.H-338
  trim(g,a-8,Y,w+10,146,'#8d7651','#0d1117e6',6)
  v.text(q.name,a+8,Y+38,27,gold,'left',serif,600,1,w-22)
  v.para(q.kind==='site'?q.known?'已到过的地点':'走到附近就会记录在旅图上':q.kind==='spot'?'自动寻路到这里':q.kind==='foe'?'前往并攻击':(kinds[q.kind]||'地点')+(q.spent?'，已使用':'，到达后自动互动'),a+8,Y+82,w-20,22,pale,32,ui,2)
 }
 v.button('followGoal','追踪任务',a,v.H-176,w,68,()=>{v.close();v.app.track()})
 if(here&&q)v.button('goPick','前往',a,v.H-98,w,80,()=>{v.close();v.app.send({op:'go',x:q.x,y:q.y,...q.go})},true)
 else if(cardGate(v,need,a,v.H-98,w,80)){}
 else v.button('depart',!open?need+' 级开启':z.trial?'继续旅程':z.dungeon?'查看副本':here?'继续探索':'启程前往',a,v.H-98,w,80,()=>{
  if(z.trial)v.close()
  else if(z.dungeon){v.open('party');v.partyAt=z.region}
  else if(here)v.close()
  else v.propose({op:'travel',zone:z.id})
 },true,false,open)

 // Zoom for one hand, and the way back to the hero.
 const zx=x1-74,zy=v.H-262
 v.button('zoomIn','＋',zx,zy,74,74,()=>zoomChart(v,1.45,(x0+x1)/2,v.H/2))
 v.button('zoomOut','－',zx,zy+82,74,74,()=>zoomChart(v,1/1.45,(x0+x1)/2,v.H/2))
 v.button('locate','定位',zx,zy+164,74,74,()=>{v.mapAt=f.zone;begin(v,zones[f.zone])})
}
