/** 套装二选一 and 拍卖行: a part of its own (see build.mjs), the same page on
 * phones and desktops. */
import {trim,vert,horiz,ivory,antique,gold,jade,danger,pale,dim,serif,ui,number,coin,mark} from './base.js'
import {tile,plus,title,tabs} from './armory.js'
import {lozenge} from '../ink.js'
import {affixLines,gearScore,typeOf,SETS,materials,MATS,fitsText,powerText,wearError} from '../gear.js'
import {dungeons} from '../core.js'
import {gearName,rarity,ranks,slots,worn,level,protectedBy} from '../loot.js'
import {FEE,LOTS,HOURS,AUCTION_LV,PRICE_MAX,feeOf} from '../market-rules.js'
import {either} from '../tongue.js'
const keys=['一','二','三','四'],slotShort=['武器','头','衣','手','鞋','项链','戒指']

/** All a piece says about itself, in a box. Returns where it ended. */
function lines(v,p,t,x,y,w,z=22,cols=2){
 const {fixed,extra}=affixLines(t,t.up||0,keys,p.hero),all=[...fixed,...extra],step=w/cols,row=z+15
 all.forEach((l,i)=>{const X=x+i%cols*step,Y=y+(i/cols|0)*row;lozenge(v.g,X+5,Y,4,i<fixed.length?antique:jade);v.text(l,X+20,Y,z,i<fixed.length?ivory:jade,'left',ui,500,0,step-28)})
 return y+Math.ceil(all.length/cols)*row
}
/** Two pieces of one dungeon's set: one of them is yours to keep. */
export function pickPage(v){
 const p=v.profile,q=p.picks?.[0]
 if(!q){v.close();return}
 const {x,y,w}=v.shell('套装二选一',(dungeons.find(d=>d.id===q.place)?.name||'')+(p.picks.length>1?'  ·  后面还有 '+(p.picks.length-1)+' 次':''),1180,724),g=v.g,W=(w-90)/2
 v.center('挑一件留下，另一件不要了。选中的绑定自用，可以强化和洗炼，不能交易。',x+w/2,y+106,22,pale,.4,ui,500,w-80)
 q.items.forEach((t,i)=>{
  const X=x+34+i*(W+22),Y=y+136,c=rarity[t.rank],now=worn(p,t.slot)
  trim(g,X,Y,W,478,c+'aa',vert(g,Y,478,'#221d1a','#0d0f13'),7,1.5)
  v.artIcon(t,X+22,Y+22,104,c)
  v.text(gearName(t),X+146,Y+48,30,c,'left',serif,600,1,W-164)
  v.text(slotShort[t.slot]+' · '+typeOf(t)+' · '+t.lv+' 级',X+146,Y+84,21,antique,'left',ui,500,0,W-164)
  v.text('评分 '+gearScore(t),X+146,Y+114,21,gold,'left',ui,600,0,W-164);if(now)v.text('身上这件 '+gearScore(now),X+290,Y+114,21,antique,'left',ui,600,0,W-306)
  let Z=lines(v,p,t,X+24,Y+164,W-40)
  const set=SETS[t.set],have=slots(p).filter(a=>a?.set===t.set&&a.slot!==t.slot).length+1
  if(set){
   v.text(set.name+'  '+have+'/4',X+24,Z+16,23,gold,'left',serif,600,1)
   v.para('2 件  '+set.two,X+24,Z+46,W-48,20,have>=2?gold:dim,25,ui,2)
   v.para('4 件  '+set.four,X+24,Z+76,W-48,20,have>=4?gold:dim,25,ui,3)
  }
  v.button('pick'+i,'选这件',X+W/2-130,Y+400,260,68,()=>{v.gear({op:'pick',i});if(p.picks.length<2)v.pickedAt=v.time},true)
 })
 v.button('pickLater','以后再选',x+w/2-110,y+636,220,62,()=>v.close())
}

const time=ms=>ms>=36e5?Math.ceil(ms/36e5)+' 小时':Math.max(1,Math.ceil(ms/6e4))+' 分钟'
function look(v,q){v.app.send({op:'market',act:'look',tab:q.tab==='gear'?'gear':'mats',sub:q.tab==='gear'?q.slot:q.mat,page:q.page,fit:q.fit});q.asked=v.time}
export function auctionPage(v){
 const p=v.profile,g=v.g,{x,y}=v.shell('拍卖行','',1240,724),W0=1240,l=x+34
 v.text('只收金币 · 成交收 '+Math.round(FEE*100)+'% 手续费',x+either(206,264),y+42,21,dim,'left',ui,500)
 mark(g,'coin',x+W0-262,y+41,29,gold,1.6);v.text(coin(p.gold),x+W0-240,y+42,25,gold,'left',number,600,0,150)
 const say=(a,b='')=>{v.center(a,x+W0/2,y+350,28,antique,1,serif,600,W0-90);if(b)v.center(b,x+W0/2,y+396,22,dim,.4,ui,500,W0-90)}
 if(!v.app.online)return say('联机时开放','拍卖行里是其他玩家上架的东西。')
 if(level(p)<AUCTION_LV)return say(AUCTION_LV+' 级开放','到时候可以把用不上的装备和材料卖给别人。')
 const q=v.auction??={tab:'mats',mat:-1,slot:-1,page:0,fit:true,asked:-99,sell:null},m=v.app.market,port=v.frame.zone===8
 if(v.time-q.asked>(m?6:2.5))look(v,q)
 const go=o=>{Object.assign(q,{page:0,at:0},o);look(v,q)}
 tabs(v,'auc',['材料','装备','我的'+(m?.due.length?' · 可领取':'')],['mats','gear','mine'].indexOf(q.tab),l,y+82,560,i=>go({tab:['mats','gear','mine'][i]}),60)
 if(!port)v.text('这里只能看，回云冠港才能买卖',x+W0-34,y+113,21,danger,'right',ui,500,0,560)
 else v.text('上架 '+HOURS+' 小时没卖出会退回',x+W0-34,y+113,21,dim,'right',ui,500,0,560)
 if(!m)return say('正在读取…')
 if(q.tab==='mine')return mine(v,q,m,l,y+160,W0-68,port)
 const gear=q.tab==='gear',side=186,kinds=gear?['全部',...slotShort]:['全部',...MATS.map(k=>materials[k].name)],now=gear?q.slot:q.mat
 const step=Math.min(64,(gear?470:530)/kinds.length)
 kinds.forEach((s,i)=>{
  const Y=y+158+i*step,on=now===i-1,h=step-6
  v.action('kind'+i,s,l,Y,side,h,()=>go(gear?{slot:i-1}:{mat:i-1}))
  trim(g,l,Y,side,h,on?gold:'#40382d',on?horiz(g,l,side,'#5b422b','#2b211a'):'#0d0f1399',5,on?1.7:1)
  const im=!gear&&i?materials[MATS[i-1]].icon:0
  if(im)v.artIcon(im,l+8,Y+h/2-19,38)
  v.text(s,l+(im?56:18),Y+h/2+1,23,on?gold:ivory,'left',serif,600,.5,side-(im?64:28))
 })
 if(gear)v.button('fit','只看能穿的',l,y+158+470+8,side,54,()=>go({fit:!q.fit}),q.fit)
 const a=l+side+20,W=gear?600:W0-68-side-20,row=64,list=m.tab===(gear?'gear':'mats')&&m.sub===now?m.lots:null
 if(!list)v.center('正在读取…',a+W/2,y+390,24,dim)
 else if(!list.length)v.center('现在没有人卖这个',a+W/2,y+380,26,antique,1,serif,600)
 for(const [i,o] of (list||[]).entries()){
  const Y=y+158+i*row,on=gear&&q.at===i,c=o.item?rarity[o.item.rank]:ivory
  v.rect(a,Y,W,row-5,horiz(g,a,W,on?'#b9874645':'#ffffff10','#ffffff03'));if(on)v.rect(a,Y,4,row-5,gold)
  if(gear)v.action('lot'+o.id,gearName(o.item),a,Y,W-150,row-5,()=>{q.at=i})
  if(o.item){v.artIcon(o.item,a+10,Y+5,49,c);plus(v,o.item,a+56,Y+14,18)}else v.artIcon(materials[o.mat].icon,a+10,Y+5,49)
  if(gear){
   v.text(gearName(o.item),a+72,Y+20,23,c,'left',serif,600,.3,W-370)
   v.text(typeOf(o.item)+' · '+o.item.lv+' 级 · 评分 '+gearScore(o.item),a+72,Y+45,18.5,dim,'left',ui,500,0,W-370)
  }else{
   v.text(materials[o.mat].name+'  ×'+o.n,a+72,Y+20,24,c,'left',serif,600,.3,260)
   v.text('每个 '+(o.price/o.n<10?(o.price/o.n).toFixed(1):Math.round(o.price/o.n))+' 金',a+72,Y+45,19,dim,'left',ui,500,0,260)
   v.text(o.seller,a+340,Y+30,20,antique,'left',ui,500,0,150);v.text('还剩 '+time(o.left),a+504,Y+30,19,dim,'left',ui,500,0,136)
  }
  const poor=p.gold<o.price
  mark(g,'coin',a+W-(gear?276:290),Y+30,24,poor?danger:gold,1.6);v.text(coin(o.price),a+W-(gear?258:270),Y+31,23,poor?danger:gold,'left',number,600,0,106)
  if(o.mine)v.center('你上架的',a+W-72,Y+30,20,jade,0,ui,600,130)
  else v.button('buy'+o.id,'购买',a+W-134,Y+4,124,row-13,()=>buy(v,o),!poor&&port,false,!poor&&port)
 }
 if(m.pages>1){
  const Y=y+674,X=a+W/2
  v.button('mkPrev','上一页',X-210,Y,130,46,()=>{q.page=Math.max(0,m.page-1);look(v,q)},false,false,m.page>0)
  v.center((m.page+1)+' / '+m.pages,X,Y+23,22,pale,1,number,600)
  v.button('mkNext','下一页',X+80,Y,130,46,()=>{q.page=m.page+1;look(v,q)},false,false,m.page<m.pages-1)
 }
 if(!gear)return
 const b=a+W+22,R=x+W0-34-b,o=list?.[q.at||0],t=o?.item
 trim(g,b,y+158,R,508,'#4d4233','#0a0d1299',6,1.1)
 if(!t)return
 const c=rarity[t.rank],cur=worn(p,t.slot),bad=wearError(p.hero,level(p),t)
 v.artIcon(t,b+16,y+174,80,c)
 v.text(gearName(t)+(t.up?' +'+t.up:''),b+110,y+194,25,c,'left',serif,600,.4,R-124)
 v.text(typeOf(t)+' · '+t.lv+' 级',b+110,y+224,20,antique,'left',ui,500,0,R-124)
 v.text('评分 '+gearScore(t),b+110,y+250,20,gold,'left',ui,600,0,R-124);if(cur)v.text('身上 '+gearScore(cur),b+226,y+250,20,antique,'left',ui,600,0,R-240)
 let Y=lines(v,p,t,b+16,y+292,R-24,20,1)
 const set=SETS[t.set],pow=powerText(t)
 if(set){v.para(set.name+' · 2 件  '+set.two,b+16,Y+8,R-32,18.5,gold,25,ui,3);Y+=74}
 else if(pow){v.para(pow,b+16,Y+8,R-32,18.5,t.power?gold:dim,25,ui,3);Y+=74}
 v.text(bad||'你能穿',b+16,y+610,20,bad?danger:jade,'left',ui,600,0,R-30)
 v.text('卖家  '+o.seller+'　还剩 '+time(o.left),b+16,y+642,18.5,dim,'left',ui,500,0,R-30)
}
function buy(v,o){
 const name=o.item?gearName(o.item)+(o.item.up?' +'+o.item.up:''):materials[o.mat].name+' ×'+o.n
 v.ask('购买 '+name,'花 '+coin(o.price)+' 金，买下后不能退。',()=>{v.app.send({op:'market',act:'buy',id:o.id,price:o.price});v.back()},'购买')
}
/** What I have on the shelves, what is waiting for me, and putting up more. */
function mine(v,q,m,l,y,W,port){
 const g=v.g,p=v.profile,L=548,r=l+L+30,R=W-L-30
 title(v,'正在上架',l,y+14,L,m.mine.length+' / '+LOTS)
 m.mine.slice(0,12).forEach((o,i)=>{
  const X=l+i%2*(L/2+4),w=L/2-4,Y=y+50+(i>>1)*72,c=o.item?rarity[o.item.rank]:ivory
  trim(g,X,Y,w,66,'#463c2f','#0d0f1399',5,1)
  if(o.item)v.artIcon(o.item,X+7,Y+8,50,c);else v.artIcon(materials[o.mat].icon,X+7,Y+8,50)
  v.text(o.item?gearName(o.item):materials[o.mat].name+' ×'+o.n,X+65,Y+20,19.5,c,'left',serif,600,0,w-136)
  v.text(coin(o.price)+' 金 · '+time(o.left),X+65,Y+46,17.5,dim,'left',ui,500,0,w-136)
  v.button('back'+o.id,'取回',X+w-68,Y+8,62,50,()=>v.app.send({op:'market',act:'back',id:o.id}),false,false,port)
 })
 if(!m.mine.length)v.center('还没有上架东西',l+L/2,y+180,23,dim)
 const gold_=m.due.reduce((n,d)=>n+d.gold,0),back=m.due.filter(d=>d.item||d.mat).length
 if(m.due.length){
  trim(g,l,y+488,L,64,gold,horiz(g,l,L,'#4a3722','#1c1712'),6,1.6)
  v.text('待领取   '+[gold_&&coin(gold_)+' 金',back&&'退回 '+back+' 件'].filter(Boolean).join('  ·  '),l+20,y+520,23,gold,'left',ui,600,0,L-190)
  v.button('take','领取',l+L-158,y+494,150,52,()=>v.app.send({op:'market',act:'take'}),true,false,port)
 }else v.text('卖出后的金币和没卖出的东西，会在这里等你领。',l,y+520,20,dim,'left',ui,500,0,L)
 v.divider(l+L+15,y,540)
 title(v,'我要上架',r,y+14,R,'先选一样')
 const pack=p.bag.filter(t=>t.page===0&&!t.bind&&!protectedBy(p,t)),have=MATS.filter(k=>p[k]>0),n=70,cols=8,gap=R/cols
 have.forEach((k,i)=>{const X=r+i*gap;v.artIcon(materials[k].icon,X,y+48,n-6,undefined,q.sell===k);v.action('sm'+k,materials[k].name,X-2,y+46,n,n,()=>q.sell=k);if(q.sell===k)trim(g,X-2,y+46,n-2,n-2,gold,null,5,2.6);v.text(p[k],X+n-10,y+104,18,ivory,'right',number,700,0,60,true)})
 if(!have.length)v.text('没有材料',r,y+80,20,dim)
 const per=cols*4,pages=Math.max(1,Math.ceil(pack.length/per));q.bagAt=Math.min(q.bagAt||0,pages-1)
 pack.slice(q.bagAt*per,q.bagAt*per+per).forEach((t,i)=>{tile(v,t,'sg'+t.uid,r+i%cols*gap,y+128+(i/cols|0)*(n+4),n-6,q.sell===t.uid,()=>q.sell=t.uid);plus(v,t,r+i%cols*gap+n-10,y+142+(i/cols|0)*(n+4),16)})
 if(pages>1)v.button('bagNext',(q.bagAt+1)+' / '+pages+'  下一页',r+R-190,y+428,190,44,()=>q.bagAt=(q.bagAt+1)%pages)
 const mat=materials[q.sell],t=pack.find(a=>a.uid===q.sell),name=mat?mat.name:t?gearName(t):''
 if(!mat&&!t)return v.para('穿着的、上锁的、绑定的和预设里的装备不能上架。',r,y+494,R,20,dim,27,ui,2)
 v.text(name,r,y+452,24,t?rarity[t.rank]:ivory,'left',serif,600,.4,pages>1?R-200:R)
 const usual=mat&&m.usual[q.sell]
 v.text(usual?'最近大约每个 '+coin(usual)+' 金':mat?'最近还没有人卖过':'评分 '+gearScore(t)+' · '+typeOf(t)+' · '+t.lv+' 级',r,y+484,20,antique,'left',ui,500,0,R)
 const put=n=>v.app.askAmount('上架 '+name+(mat?' ×'+n:''),'填总价。卖出后收 '+Math.round(FEE*100)+'% 手续费，其余归你。',PRICE_MAX,price=>v.app.send({op:'market',act:'sell',...mat?{mat:q.sell,n}:{uid:t.uid},price}),usual?usual*n:'',{label:'总价（金币）',quick:[100,1000,10000,100000]})
 v.button('sell',mat?'填数量和价格':'填价格并上架',r,y+502,R,56,()=>mat?v.app.askAmount('上架 '+name,'一次上架几个？买的人要整份买下。',p[q.sell],put,'',{label:'数量',quick:[1,5,10,50].filter(n=>n<p[q.sell]).concat(p[q.sell])}):put(1),true,false,port&&m.mine.length<LOTS)
}
