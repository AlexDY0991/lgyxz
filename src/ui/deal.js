/** Trading on a phone: both offers side by side on top, the pack below. */
import {gearName,rarity,protectedBy,ranks} from '../loot.js'
import {materials,MATS,typeOf,powerText,affixLines,gearScore} from '../gear.js'
import {tile,pager,room} from './armory.js'
import {serif,ui,number,gold,ivory,antique,jade,pale,dim,vert,horiz,coin,mark,trim} from './base.js'

const SLOTS=8,keys=['一','二','三','四']
function offer(v,o,who,x,y,w,index){
 const g=v.g,q=v.tradeState,H=226,c=o.ok?'#7fe3b4':o.lock?gold:'#5a4a36'
 trim(g,x,y,w,H,c,vert(g,y,H,o.lock?'#2c241a':'#17181b','#0c0e12'),6,o.lock?2.2:1.2)
 v.artIcon('face'+who.hero,x+14,y+12,58,index?antique:jade)
 v.text(who.name,x+88,y+32,26,ivory,'left',serif,600,1,w-330)
 v.text(index?'对方':'我',x+88,y+60,19,dim)
 const state=o.ok?'已确认':o.lock?'已锁定':'选择中'
 v.text(state,x+w-18,y+42,23,o.ok?jade:o.lock?gold:dim,'right',ui,600)
 if(o.lock)mark(g,o.ok?'check':'lock',x+w-108,y+41,24,o.ok?jade:gold,1.8)
 const step=(w-28)/SLOTS,n=Math.min(74,step-6)
 for(let j=0;j<SLOTS;j++){
  const t=o.items[j]
  tile(v,t,(index?'tt':'tm')+j,x+14+j*step,y+84,n,!!t&&!!q.other===!!index&&t.uid===q.uid,t?()=>{q.uid=t.uid;q.other=!!index}:null)
 }
 mark(g,'coin',x+28,y+194,27,o.gold?gold:dim,1.6)
 v.text(coin(o.gold),x+52,y+195,25,o.gold?gold:dim,'left',number,600)
 const own=!o.lock&&!index,ks=MATS.filter(k=>o.mats?.[k]),from=x+(o.gold>99999?170:140),gap=Math.min(62,(x+w-(own?296:20)-from)/Math.max(1,ks.length))
 ks.forEach((k,i)=>{v.artIcon(materials[k].icon,from+i*gap,y+176,38);v.text(o.mats[k],from+i*gap+37,y+212,17,ivory,'right',number,700,0,56,true)})
 if(!own)return
 v.button('tmMats','放材料',x+w-286,y+166,134,54,()=>{q.mats=!q.mats;q.uid=0},!!q.mats)
 if(o.gold)v.button('tgAsk','取回金币',x+w-146,y+166,134,54,()=>v.app.send({op:'trade',act:'gold',amount:0}))
 else v.button('tgAsk','放金币',x+w-146,y+166,134,54,()=>v.app.askAmount('交易金币','随身金币  '+coin(v.profile.gold),v.profile.gold,amount=>v.app.send({op:'trade',act:'gold',amount}),o.gold||''),false,false,v.profile.gold>0)
}
export function tradePage(v,tr){
 const p=v.profile,q=v.tradeState,g=v.g,more=room(v),W0=1280+more
 const send=(act,extra={})=>v.app.send({op:'trade',act,...extra})
 const {x,y}=v.shell('交易','',W0,756),a=x+30,W=W0-60,half=(W-20)/2
 const both=tr.mine.lock&&tr.theirs.lock,step=tr.mine.ok?3:both?2:tr.mine.lock?1:0
 // Where the deal stands.
 ;['放入物品','双方锁定','核对并确认'].forEach((s,i)=>{
  const X=x+W0/2-330+i*230,on=i===Math.min(step,2),past=i<step
  v.g.save();g.beginPath();g.arc(X,y+41,16,0,Math.PI*2);g.fillStyle=on?'#a87439':past?'#3f6b57':'#2a2620';g.fill();g.restore()
  if(past)mark(g,'check',X,y+41,18,'#d9ffe9',3);else v.text(i+1,X,y+42,20,on?'#fff3d6':dim,'center',number,700)
  v.text(s,X+27,y+42,23,on?gold:past?jade:dim,'left',ui,600)
 })
 offer(v,tr.mine,{name:v.frame.me.name,hero:p.hero},a,y+92,half,0)
 offer(v,tr.theirs,{name:tr.other.name,hero:tr.other.hero||v.frame.units.find(u=>u.id===tr.other.id)?.kind||1},a+half+20,y+92,half,1)
 // The pack on the left, what is picked on the right.
 const pack=p.bag.filter(t=>t.page===0&&!protectedBy(p,t)),offered=t=>tr.mine.items.some(u=>u.uid===t.uid)
 const sel=q.other?tr.theirs.items.find(t=>t.uid===q.uid):pack.find(t=>t.uid===q.uid)
 const Y=y+338,cols=9,n=Math.min(92,half/9-7),gap=half/cols
 v.text('我的背包',a,Y+14,24,gold,'left',serif,600,1)
 v.text('点两下放入或取回',a+half,Y+14,21,dim,'right')
 const items=pack.slice(18*(q.page||0),18*(q.page||0)+18)
 for(let i=0;i<18;i++){
  const t=items[i]
  tile(v,t,'tp'+t?.uid,a+i%cols*gap,Y+40+(i/cols|0)*(n+10),n,!!t&&sel===t,t?()=>{
   if(sel===t&&!tr.mine.lock)send('put',{uid:t.uid})
   q.uid=t.uid;q.other=false;q.mats=false
  }:null,t?t.lv+' 级':'',t&&offered(t)?'check':'')
 }
 const b=a+half+20
 trim(g,b,Y,half,238,'#4d4233','#0a0d1299',6,1.1)
 if(q.mats&&!tr.mine.lock){
  v.text('点一下放进去，再点一下取回',b+20,Y+28,21,dim)
  MATS.forEach((k,i)=>{
   const X=b+16+i%4*((half-24)/4),yy=Y+50+(i>>2)*92,w=(half-24)/4-8,n=tr.mine.mats?.[k]||0
   v.action('tk'+k,materials[k].name,X,yy,w,86,()=>n?send('mat',{k,n:0}):v.app.askAmount('放入 '+materials[k].name,'背包里有 '+(p[k]||0)+' 个',p[k]||0,n=>send('mat',{k,n}),'',{label:'数量',quick:[1,5,10].filter(n=>n<p[k]).concat(p[k]||0),none:'没有这种材料'}))
   trim(g,X,yy,w,86,n?gold:'#40382d',n?'#4a3722':'#0d0f1399',5,n?1.8:1)
   v.artIcon(materials[k].icon,X+8,yy+8,44);v.text(n?n+' / '+p[k]:p[k]||0,X+w-10,yy+32,21,n?gold:p[k]?ivory:dim,'right',number,600,0,w-62)
   v.text(materials[k].name,X+10,yy+69,18.5,antique,'left',ui,500,0,w-16)
  })
 }else if(sel){
  const c=rarity[sel.rank],{fixed,extra}=affixLines(sel,0,keys),lines=[...fixed,...extra],power=powerText(sel),action=!q.other&&!tr.mine.lock
  v.rect(b+2,Y+2,half-4,74,horiz(g,b,half,c+'33',c+'00'))
  v.artIcon(sel,b+12,Y+8,62,c)
  v.text(gearName(sel),b+88,Y+27,26,c,'left',serif,600,0,half-(action?250:110))
  v.text(ranks[sel.rank]+' · '+typeOf(sel)+' · '+sel.lv+' 级 · 评分 '+gearScore(sel),b+88,Y+59,20,antique,'left',ui,500,0,half-(action?250:110))
  if(action)v.button('tradeItem',offered(sel)?'取回':'放入',b+half-146,Y+10,134,58,()=>send('put',{uid:sel.uid}),true)
  if(power)v.para(power,b+20,Y+228-(power.length>34?26:0),half-40,20,sel.power?gold:dim,25,ui,2)
  lines.slice(0,8).forEach((l,i)=>v.text(l,b+20+i%2*(half/2-10),Y+103+(i>>1)*31,22,i<fixed.length?ivory:jade,'left',ui,500,0,half/2-34))
 }else v.para('点一件装备查看词条。\n穿戴中、上锁、绑定和预设里的装备不能交易。',b+22,Y+62,half-44,23,dim,38)
 const B=y+604,H=82
 pager(v,Object.assign(q,{page:q.page||0}),a,B+42,pack,18)
 v.text(both?tr.mine.ok?'等待对方确认':'请核对双方的物品和金币，确认后立即交换。':tr.mine.lock?'等待对方锁定':'任何一方改动，双方都要重新锁定。',b,B-16,21,both?gold:pale,'left',ui,500,0,half)
 const each=(half-24)/3.4
 v.button('tradeCancel','取消',b,B+36,each,H,()=>send('cancel'))
 v.button('tradeLock',tr.mine.lock?'已锁定':'锁定',b+each+12,B+36,each,H,()=>send('lock'),!tr.mine.lock,false,!tr.mine.lock)
 v.button('tradeOk',tr.mine.ok?'等待对方':'确认交易',b+2*each+24,B+36,half-2*each-24,H,()=>send('confirm'),both,false,both&&!tr.mine.ok)
}
