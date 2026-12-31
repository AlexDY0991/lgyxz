// 成长路线推算：三种玩家从 20 级玩到 40 级，每周到哪、有什么。只用内存数据，不碰存档。
// node qa/economy-life.mjs [20-29级经验倍数] [30-35级] [36-39级] [每天攒几小时双倍经验]
// 倍数不写就用游戏里的 TUNE.climb。倍数只乘在 plainNeed 上，levelNeed 已经乘过一次，不能再乘。
// 假设写在这里，上架后用真实数据换掉：
const KILLS=1000        // 真人每小时打倒的小怪（12 月实测金币反推，脚本代打是 1600 以上）
const ELITES=40         // 其中的精英。野外每小时出的材料由掉落表算出，不算群岛、雪岭和深层的加成
const OTHER=.12         // 塔、交易、整理背包、跑路占掉的时间
import {seedRng} from '../src/core.js'
import {plainNeed,slowness,levelNeed,killXp} from '../src/loot.js'
import {upCost,DROPS,rerollGold} from '../src/gear.js'
import assert from 'node:assert/strict'
import {bounties,bountyPay,dailyPay,dailyChest,talePay} from '../src/quests.js'
import {WHOLE as tales} from '../src/tales/list.js'
const hourly=k=>(KILLS-ELITES)*DROPS.mob[k]+ELITES*DROPS.elite[k]
const BLESS=hourly('bless'),SOUL=hourly('soul'),STONE=hourly('stone'),RUN={min:14,bless:DROPS.solo.bless,soul:DROPS.solo.soul}
console.log('野外每小时：祝福',BLESS.toFixed(1),'灵魂',SOUL.toFixed(1),'洗炼石',STONE.toFixed(1),'· 传说洗一次',[20,30,40].map(lv=>lv+' 级 '+rerollGold({lv,rank:4})+' 金').join('，'))
const args=process.argv.slice(2)
const [m2=slowness(20),m3=slowness(30),m4=slowness(36),REST=0]=args.map(Number),need=n=>plainNeed(n)*(n<30?m2:n<36?m3:m4)
// With no arguments this must be the climb the game itself asks for.
if(m2===slowness(20)&&m3===slowness(30)&&m4===slowness(36))for(let n=20;n<40;n++)assert.equal(need(n),levelNeed(n),'level '+n)
const step=v=>upCost(v+1)[0]
const main=tales.filter(t=>t.part>5&&t.lv<=40),chance=[.8,.6,.4],rng=seedRng(5)
const share=[20,25,30,35].map(a=>{let hunt=0,quest=0;for(let n=a;n<a+5;n++)hunt+=need(n);for(const t of main)if(t.lv>=a&&t.lv<a+5)quest+=talePay(t).xp;for(const b of bounties)if(b.lv>=a&&b.lv<a+5)quest+=bountyPay(b).xp;return a+'→'+(a+5)+' 任务占 '+Math.round(quest/hunt*100)+'%'})
console.log('现在：',share.join('  '))
let raw=0;for(let n=20;n<40;n++)raw+=need(n)/(KILLS*1.16*killXp(n));console.log('倍数',m2,m3,m4,'· 每天双倍',REST,'小时','· 20→40 全靠打怪',Math.round(raw),'小时')
for(const [name,week,days] of [['一周 5 小时',5,5],['一周 10 小时',10,6],['一周 20 小时',20,7]]){
 const N=300,at={},hrs={},sum={set:0,b6:0,w9:0,all9:0}
 for(let k=0;k<N;k++){
  let lv=20,xp=0,h=0,rest=0,bless=0,soul=0,set=new Set(),tier=20,up=Array(7).fill(0),w=0,seenSet=0,seen6=0,seen9=0,seenAll=0
  const told=new Set()
  const gain=v=>{if(lv>=40)return;xp+=v;while(lv<40&&xp>=need(lv)){xp-=need(lv);lv++;(hrs[lv]??=[]).push(h);(at[lv]??=[]).push(w+1)}}
  for(w=0;w<80;w++){
   const hunt=week*(1-OTHER)-2*RUN.min/60-.3
   for(let d=0;d<days;d++){rest=Math.min(REST*4,rest+REST*7/days) // 没上线的日子也攒，最多攒四天
    for(let q=0;q<10;q++){h+=week/days/10;{const t=hunt/days/10,x=Math.min(t,rest);rest-=x;gain((t+x)*KILLS*1.16*killXp(Math.min(lv,40)))}
     for(const t of main)if(!told.has(t.id)&&t.lv<=lv){told.add(t.id);gain(talePay(t).xp)}
     for(const b of bounties)if(b.lv>=20&&!told.has(b.id)&&b.lv<=lv){told.add(b.id);gain(bountyPay(b).xp)}}
    gain(3*dailyPay(lv).xp);bless+=dailyChest(lv).bless
    const now=lv>=40?40:lv>=30?30:20
    if(now!==tier){tier=now;up.fill(0);set.clear()} // 换档，全部从 +0 开始
    bless+=BLESS*hunt/days;soul+=SOUL*hunt/days
    for(let i;(i=up.findIndex(v=>v<6))>=0&&bless>=step(up[i]);){bless-=step(up[i]);up[i]++}
    while(tier>=30&&soul>=1){const i=up.findIndex(v=>v>=6&&v<9);if(i<0)break;soul--;up[i]=rng()<chance[up[i]-6]?up[i]+1:6}
    if(tier===40){if(!seen6&&up.every(v=>v>=6))seen6=w+1;if(!seen9&&up[0]===9)seen9=w+1;if(!seenAll&&up.every(v=>v===9))seenAll=w+1}
   }
   for(let r=0;r<2;r++){bless+=RUN.bless;soul+=RUN.soul // 每次副本从两件里挑一件
    const a=Math.floor(rng()*4),b=(a+1+Math.floor(rng()*3))%4;set.add(set.has(a)?b:a)}
   if(tier===40&&!seenSet&&set.size===4)seenSet=w+1
   if(tier===40&&seenAll&&seenSet)break
  }
  const top=at[40][at[40].length-1];sum.set+=(seenSet-top)/N;sum.b6+=(seen6-top)/N;sum.w9+=(seen9-top)/N;sum.all9+=((seenAll||80)-top)/N
 }
 const avg=l=>(l.reduce((a,b)=>a+b)/l.length)
 console.log(name.padEnd(9),[25,30,36,40].map(l=>l+' 级：第 '+avg(at[l]).toFixed(1)+' 周（'+Math.round(avg(hrs[l]))+' 小时）').join('  '))
 console.log('          40 级以后：全身 +6 再要',sum.b6.toFixed(1),'周，四件套',sum.set.toFixed(1),'周，第一件 +9',sum.w9.toFixed(1),'周，七件全 +9',sum.all9.toFixed(1),'周')
}
