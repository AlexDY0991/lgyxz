/** 拍卖行 (src/auction.js): a lot, the bag it left and the purse that paid for
 * it are on the disk together or not at all; nothing bound, worn or locked is
 * sold; a refused write changes nobody; trades carry materials.
 * Run: node qa/auction.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {Records} from '../src/records.js'
import {Accounts} from '../src/accounts.js'
import {Wards} from '../src/wards.js'
import {Auction} from '../src/auction.js'
import {FEE,LOTS,HOURS,feeOf} from '../src/market-rules.js'
import {createProfile,addItem,touch,required} from '../src/loot.js'
import {MATS,wearError} from '../src/gear.js'
import {swap,tradeable} from '../src/trade.js'

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'auction-')),file=path.join(dir,'t.db')
let db=new Records(file),clock=1e12,fail=false
const hero=(owner,name)=>{const d=createProfile(1,false,name);d.xp=required(24);d.gold=5000;d.bless=20;d.bag=[];d.equip=d.equip.map(()=>0);db.create(owner,0,d);return {owner,p:{data:db.loadHero(owner,0)}}}
const open=()=>{const a=new Auction(db.db,{now:()=>clock,tell:(o,t)=>told.push([o,t]),save:(m,also)=>{if(fail)throw Error('disk');db.commit(m?[{owner:m.owner,slot:0,profile:m.p.data}]:[],also)}});a.wear=wearError;return a}
const told=[]
try{
 const a=hero('A','卖家'),b=hero('B','买家');let house=open()
 const t=addItem(a.p.data,3,0,-1,Math.random,24);t.up=5;const t2=addItem(a.p.data,3,1,-1,Math.random,24)
 const disk=o=>db.loadHero(o,0),total=()=>[a,b].reduce((n,m)=>n+m.p.data.bag.length,0)
 // What may not be sold.
 t2.bind=true;assert.match(house.act(a,{act:'sell',uid:t2.uid,price:10}),/绑定/);delete t2.bind
 t2.lock=true;assert.match(house.act(a,{act:'sell',uid:t2.uid,price:10}),/锁/);t2.lock=false
 a.p.data.equip[1]=t2.uid;assert.ok(!/已上架/.test(house.act(a,{act:'sell',uid:t2.uid,price:10})));a.p.data.equip[1]=0
 for(const price of [0,-5,1.5,1e9,'9',NaN,undefined])assert.match(house.act(a,{act:'sell',uid:t.uid,price}),/价格/)
 for(const n of [0,-3,2.5,1e6,'2'])assert.ok(!house.act(a,{act:'sell',mat:'bless',n,price:10}))
 assert.match(house.act(a,{act:'sell',mat:'bless',n:21,price:10}),/不够/);assert.ok(!house.act(a,{act:'sell',mat:'gold',n:1,price:10}))
 assert.equal(house.lots.size,0)
 // Up for sale: gone from the bag, both on the disk.
 assert.match(house.act(a,{act:'sell',uid:t.uid,price:1000}),/已上架/)
 assert.match(house.act(a,{act:'sell',mat:'bless',n:5,price:500}),/已上架/)
 assert.equal(disk('A').bless,15);assert.ok(!disk('A').bag.some(x=>x.uid===t.uid));assert.equal(db.db.prepare('SELECT count(*) n FROM lot').get().n,2)
 const [g1,m1]=[...house.lots.values()]
 let v=house.view(b,{tab:'gear'});assert.equal(v.lots.length,1);assert.equal(v.lots[0].item.up,5);assert.ok(!('owner' in v.lots[0]),'no account goes out')
 assert.equal(house.view(b,{tab:'gear',sub:3}).lots.length,0);assert.equal(house.view(b,{tab:'mats',sub:0}).lots.length,1)
 for(const page of [-4,99,1.5,'x'])house.view(b,{tab:'mats',page})
 assert.match(house.act(a,{act:'buy',id:g1.id,price:1000}),/自己/);assert.match(house.act(b,{act:'buy',id:g1.id,price:900}),/变化/)
 b.p.data.gold=10;assert.match(house.act(b,{act:'buy',id:g1.id,price:1000}),/金币不足/);b.p.data.gold=5000;touch(b.p.data)
 // The disk says no: nobody has changed.
 fail=true;const was=JSON.stringify([b.p.data.gold,b.p.data.bag,b.p.data.bless]);console.error=()=>{}
 assert.match(house.act(b,{act:'buy',id:g1.id,price:1000}),/没有买成/);assert.equal(JSON.stringify([b.p.data.gold,b.p.data.bag,b.p.data.bless]),was)
 assert.match(house.act(a,{act:'sell',mat:'bless',n:5,price:500}),/还在你身上/);assert.equal(a.p.data.bless,15);assert.match(house.act(a,{act:'back',id:m1.id}),/没有取回/);assert.equal(house.lots.size,2);fail=false
 // Bought once, whatever is pressed twice; the seller's share waits.
 assert.match(house.act(b,{act:'buy',id:g1.id,price:1000}),/已买到/);assert.match(house.act(b,{act:'buy',id:g1.id,price:1000}),/买走/)
 assert.equal(b.p.data.gold,4000);assert.equal(disk('B').gold,4000);assert.equal(disk('B').bag.length,1);assert.equal(disk('B').bag[0].up,5);assert.equal(total(),2)
 assert.equal(told.at(-1)[0],'A');assert.equal(house.view(a,{}).due[0].gold,1000-feeOf(1000));assert.equal(feeOf(1000),1000*FEE)
 // Everything stands after a restart.
 db.close();db=new Records(file);house=open();assert.equal(house.lots.size,1)
 assert.match(house.act(b,{act:'buy',id:m1.id,price:500}),/已买到/);assert.equal(b.p.data.bless,25);assert.equal(house.usual('bless'),100)
 const gold=a.p.data.gold;assert.match(house.act(a,{act:'take'}),/已领取/);assert.equal(a.p.data.gold,gold+1500-feeOf(1000)-feeOf(500));assert.equal(disk('A').gold,a.p.data.gold);assert.match(house.act(a,{act:'take'}),/没有/)
 // Unsold comes home; taking back early works; a full bag keeps it waiting.
 house.act(a,{act:'sell',uid:t2.uid,price:50});house.act(a,{act:'sell',mat:'bless',n:2,price:50});const [x]=[...house.lots.values()]
 assert.match(house.act(b,{act:'back',id:x.id}),/不在/);clock+=HOURS*36e5+1;assert.match(house.act(b,{act:'buy',id:x.id,price:50}),/买走|下架/);house.sweep();assert.equal(house.lots.size,0)
 assert.equal(house.view(a,{}).due.length,2);while(a.p.data.bag.filter(q=>q.page===0).length<36)addItem(a.p.data,1,2,-1,Math.random,20)
 assert.match(house.act(a,{act:'take'}),/已领取/);assert.equal(house.view(a,{}).due.length,1);assert.match(house.act(a,{act:'take'}),/背包已满/)
 a.p.data.bag.splice(5,3);assert.match(house.act(a,{act:'take'}),/已领取/);assert.equal(house.view(a,{}).due.length,0)
 for(let i=0;i<LOTS;i++)assert.match(house.act(a,{act:'sell',mat:'bless',n:1,price:9}),/已上架/);assert.match(house.act(a,{act:'sell',mat:'bless',n:1,price:9}),/最多/)
 assert.match(house.act({...a,p:{data:{...a.p.data,trial:true}}},{act:'sell'}),/试玩/)
 new Accounts(db.db);new Wards(db.db)
 db.erase('A','卖家');house.erase('A');assert.equal(db.db.prepare('SELECT count(*) n FROM lot').get().n,0);assert.equal(house.lots.size,0)
 // Hand to hand: materials move with the gear, or nothing does.
 const c=createProfile(1,false,'甲'),d=createProfile(2,false,'乙');c.bless=5;d.soul=2;d.gold=50
 const o=(mats,gold=0)=>({items:[],gold,mats})
 for(const bad of [{bless:6},{bless:-1},{bless:1.5},{gold:3},{bless:'2'}])assert.ok(swap(c,d,o(bad),o({})));assert.equal(c.bless,5)
 assert.equal(swap(c,d,o({bless:3}),o({soul:1},50)),null);assert.deepEqual([c.bless,d.bless,c.soul,d.soul],[2,3,1,1].map((n,i)=>n));assert.equal(d.gold,0)
 const u=addItem(c,3,0,-1,Math.random,20);assert.ok(tradeable(c,u));u.bind=true;assert.ok(!tradeable(c,u))
 console.log('PASS auction')
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true})}
