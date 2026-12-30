/** 拍卖行: gear and materials put up for gold, kept in the world host's own
 * database so that lots stand while their owners are away. Gold only; the
 * house takes its share when something is sold. A lot, the bag it came from
 * and the purse that pays for it always reach the disk in one commit. */
import {MATS,materials} from './gear.js'
import {touch,findItem,protectedBy,receiveItem,bagFull,gearName,level} from './loot.js'

import {FEE,LOTS,HOURS,AUCTION_LV,PRICE_MAX,PER,feeOf} from './market-rules.js'
export {FEE,LOTS,HOURS,AUCTION_LV,PRICE_MAX,PER,feeOf}
export const lotName=l=>l.mat?materials[l.mat].name+' ×'+l.n:gearName(l.item)+(l.item.up?' +'+l.item.up:'')
const whole=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi

export class Auction{
 /** save(m,also): writes m and everybody who changed, with `also` run inside
  * the same transaction. tell(owner,text): a line to a seller who is online. */
 constructor(db,{save,tell=()=>{},now=Date.now}){
  this.save=save;this.tell=tell;this.now=now
  db.exec(`CREATE TABLE IF NOT EXISTS lot(
   id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, seller TEXT NOT NULL, mat TEXT NOT NULL,
   item TEXT NOT NULL, n INTEGER NOT NULL, price INTEGER NOT NULL, ends INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS due(
   id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, gold INTEGER NOT NULL, mat TEXT NOT NULL,
   item TEXT NOT NULL, n INTEGER NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS due_owner ON due(owner);
  CREATE TABLE IF NOT EXISTS sale(mat TEXT NOT NULL, unit REAL NOT NULL, at INTEGER NOT NULL) STRICT;`)
  const q=s=>db.prepare(s)
  this.q={put:q('INSERT INTO lot(owner,seller,mat,item,n,price,ends) VALUES(?,?,?,?,?,?,?)'),drop:q('DELETE FROM lot WHERE id=?'),
   owe:q('INSERT INTO due(owner,gold,mat,item,n,text,at) VALUES(?,?,?,?,?,?,?)'),dues:q('SELECT * FROM due WHERE owner=? ORDER BY id'),paid:q('DELETE FROM due WHERE id=?'),
   sold:q('INSERT INTO sale VALUES(?,?,?)'),forget:q('DELETE FROM sale WHERE at<?')}
  this.lots=new Map()
  for(const r of q('SELECT * FROM lot').all())this.keep(r)
  this.sales={}
  for(const r of q('SELECT mat,unit FROM sale ORDER BY at').all())this.remember(r.mat,r.unit)
 }
 keep(r){this.lots.set(Number(r.id),{id:Number(r.id),owner:r.owner,seller:r.seller,mat:r.mat,item:r.item?JSON.parse(r.item):null,n:r.n,price:r.price,ends:r.ends})}
 remember(mat,unit){const l=this.sales[mat]??=[];l.push(unit);if(l.length>20)l.shift()}
 /** The middle of the last twenty sales of a material, for one of it. */
 usual(mat){const l=[...this.sales[mat]||[]].sort((a,b)=>a-b);return l.length?Math.round(l[l.length>>1]):0}
 erase(owner){for(const l of [...this.lots.values()])if(l.owner===owner)this.lots.delete(l.id)}
 /** What ran out goes back to its owner's counter. */
 sweep(){
  const now=this.now(),old=[...this.lots.values()].filter(l=>l.ends<=now)
  for(const l of old){
   this.save(null,()=>{this.q.drop.run(l.id);this.q.owe.run(l.owner,0,l.mat,l.item?JSON.stringify(l.item):'',l.n,'没有卖出',now)})
   this.lots.delete(l.id);this.tell(l.owner,'拍卖行 · '+lotName(l)+' 没有卖出，已退回')
  }
  this.q.forget.run(now-30*864e5)
 }
 /** tab: 'gear' (sub: slot 0-6 or -1 for all) or 'mats' (sub: which). */
 view(m,{tab='mats',sub=-1,page=0,fit=false}={}){
  const gear=tab==='gear',k=Number.isInteger(sub)?sub:-1,p=m.p.data,now=this.now()
  let list=[...this.lots.values()].filter(l=>l.ends>now&&(gear?l.item&&(k<0||l.item.slot===k)&&(!fit||this.fits(p,l.item)):l.mat&&(k<0||l.mat===MATS[k])))
  list=gear?list.sort((a,b)=>b.item.rank-a.item.rank||b.item.lv-a.item.lv||a.price-b.price):list.sort((a,b)=>MATS.indexOf(a.mat)-MATS.indexOf(b.mat)||a.price/a.n-b.price/b.n)
  const pages=Math.max(1,Math.ceil(list.length/PER)),at=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0))
  const show=({owner,...l})=>({...l,mine:owner===m.owner,left:Math.max(0,l.ends-now)})
  return {type:'market',tab:gear?'gear':'mats',sub:k,page:at,pages,fit:!!fit,lots:list.slice(at*PER,at*PER+PER).map(show),
   mine:[...this.lots.values()].filter(l=>l.owner===m.owner).map(show),
   due:this.q.dues.all(m.owner).map(d=>({gold:d.gold,mat:d.mat,item:d.item?JSON.parse(d.item):null,n:d.n,text:d.text})),
   usual:Object.fromEntries(MATS.map(k=>[k,this.usual(k)]))}
 }
 fits(p,t){return !this.wear||!this.wear(p.hero,level(p),t)}
 /** Runs one change of a profile together with its rows. If the disk says no,
  * the profile is put back as it was. */
 deal(m,change,rows){
  const p=m.p.data,was=JSON.stringify({bag:p.bag,serial:p.serial,gold:p.gold,...Object.fromEntries(MATS.map(k=>[k,p[k]]))})
  change(p);touch(p)
  try{this.save(m,rows);return true}
  catch(e){Object.assign(p,JSON.parse(was));touch(p);console.error('Auction refused',e.message);return false}
 }
 act(m,c){
  const p=m.p.data,now=this.now()
  if(p.trial)return '试玩角色不能使用拍卖行'
  if(level(p)<AUCTION_LV)return AUCTION_LV+' 级后可以使用拍卖行'
  if(m.p.trade)return '交易时不能使用拍卖行'
  switch(c.act){
  case 'sell':{
   const price=c.price,n=c.mat?c.n:1
   if(!whole(price,1,PRICE_MAX))return '价格要在 1 到 '+PRICE_MAX+' 金之间'
   if([...this.lots.values()].filter(l=>l.owner===m.owner).length>=LOTS)return '每个账号最多同时上架 '+LOTS+' 件'
   let body='',change
   if(c.mat){
    if(!MATS.includes(c.mat)||!whole(n,1,9999))return
    if((p[c.mat]||0)<n)return materials[c.mat].name+'不够'
    change=p=>{p[c.mat]-=n}
   }else{
    const t=findItem(p,c.uid)
    if(!t||t.page!==0)return '请选择背包里的装备'
    const why=protectedBy(p,t);if(why)return why
    if(t.bind)return '绑定的装备不能上架'
    const {uid,page,lock,...item}=t
    body=JSON.stringify({...item,lock:false});change=p=>{p.bag=p.bag.filter(a=>a.uid!==c.uid)}
   }
   let id=0;const ends=now+HOURS*36e5
   if(!this.deal(m,change,()=>{id=Number(this.q.put.run(m.owner,p.name,c.mat||'',body,n,price,ends).lastInsertRowid)}))return '没有上架成功，东西还在你身上'
   this.keep({id,owner:m.owner,seller:p.name,mat:c.mat||'',item:body,n,price,ends})
   return '已上架 · '+lotName(this.lots.get(id))+' · '+price+' 金'
  }
  case 'buy':{
   const l=this.lots.get(c.id)
   if(!l||l.ends<=now)return '这件已经被买走或者下架了'
   if(l.owner===m.owner)return '这是你自己上架的'
   if(c.price!==l.price)return '价格有变化，请重新确认'
   if(p.gold<l.price)return '金币不足'
   if(l.item&&bagFull(p))return '背包已满'
   const get=l.price-feeOf(l.price),name=lotName(l),unit=l.price/l.n
   if(!this.deal(m,p=>{p.gold-=l.price;if(l.mat)p[l.mat]+=l.n;else receiveItem(p,l.item)},()=>{
    if(this.q.drop.run(l.id).changes!==1)throw Error('lot '+l.id+' is gone')
    this.q.owe.run(l.owner,get,'','',0,'卖出 '+name,now)
    if(l.mat)this.q.sold.run(l.mat,unit,now)
   }))return '没有买成，金币没有扣'
   this.lots.delete(l.id);if(l.mat)this.remember(l.mat,unit)
   this.tell(l.owner,'拍卖行 · '+name+' 卖出了，扣除手续费后得 '+get+' 金，去拍卖行领取')
   return '已买到 · '+name
  }
  case 'back':{
   const l=this.lots.get(c.id)
   if(!l||l.owner!==m.owner)return '这件已经不在架上了'
   if(l.item&&bagFull(p))return '背包已满'
   if(!this.deal(m,p=>{if(l.mat)p[l.mat]+=l.n;else receiveItem(p,l.item)},()=>{if(this.q.drop.run(l.id).changes!==1)throw Error('lot '+l.id+' is gone')}))return '没有取回，请再试一次'
   this.lots.delete(l.id);return '已取回 · '+lotName(l)
  }
  case 'take':{
   const all=this.q.dues.all(m.owner);let room=36-p.bag.filter(t=>t.page===0).length
   const got=all.filter(d=>!d.item||room-->0)
   if(!got.length)return all.length?'背包已满':'没有要领的东西'
   const gold=got.reduce((n,d)=>n+d.gold,0),things=got.filter(d=>d.item||d.mat).length
   if(!this.deal(m,p=>{for(const d of got){p.gold+=d.gold;if(d.mat)p[d.mat]+=d.n;if(d.item)receiveItem(p,JSON.parse(d.item))}},()=>{for(const d of got)if(this.q.paid.run(d.id).changes!==1)throw Error('paid twice')}))return '没有领到，请再试一次'
   return '已领取'+(gold?' · '+gold+' 金':'')+(things?' · 退回 '+things+' 件':'')
  }
  }
 }
}
