// 经济评审的独立测算（Claude）。只用内存数据，不碰存档和线上。
// 只对得上强化重做以前的版本（提交 66b70a9 之前）：先 git worktree 检出 66b70a9~1，再在那里运行。
// 现在的成长和强化花费看 qa/economy-life.mjs。
import {seedRng,dungeons,heroes} from '../src/core.js'
import {createProfile,settle,receiveItem,required,levelNeed,killXp,level} from '../src/loot.js'
import {makeItem,sumGear,worth,setsFor,SETS,upCost,UP_STEP,DROPS,TIERS,wearError,rerollExtras,REROLL_STONES,migrateGear,STATS,ascendCost,itemTier} from '../src/gear.js'
import {readProfile} from '../src/saves.js'
// 首发八人；另外三位暂停新建
const playable=[1,7,8,9,10,11,12,13]
const rng=seedRng(77),r1=n=>Math.round(n*10)/10,pct=n=>(n*100).toFixed(1)+'%'
const say=(...a)=>console.log(...a)
say('\n1 每一档装备能穿多久（纯打怪，分钟）')
for(let i=TIERS.indexOf(15);TIERS[i]<40;i++){let m=0;for(let n=TIERS[i];n<TIERS[i+1];n++)m+=levelNeed(n)/(19*killXp(n));say(' ',TIERS[i]+'→'+TIERS[i+1],Math.round(m),'分钟')}

say('\n2 同品质新一档 +0 和旧一档 +N 比（评分公式 worth，2000 件平均）')
const mean=(f,n=2000)=>{let s=0;for(let i=0;i<n;i++)s+=f(i);return s/n}
for(const [a,b] of [[20,25],[25,30],[30,35],[35,40]]){
 const v=(lv,up)=>mean(i=>worth(12,makeItem(4,i%5?[0,2,3,4][i%4]:0,lv,rng,2,12),up))
 const fresh=v(b,0);say(' ',b+'级 +0 是 '+a+'级 +0 的',pct(fresh/v(a,0)),'· +6 的',pct(fresh/v(a,6)),'· +9 的',pct(fresh/v(a,9)))
}

for(const u of [0,1,2,3,4,5,6])say('  25级 +'+u+' 是 20级 +6 的',pct(mean(i=>worth(12,makeItem(4,[0,2,3,4][i%4],25,rng,2,12),u))/mean(i=>worth(12,makeItem(4,[0,2,3,4][i%4],20,rng,2,12),6))))
say('\n3 强化对整个人的提升（八位首发平均，套装+传说，40 级）')
const might=(h,ups,lv=40)=>{ // damage: power x crit; toughness: hp
 const own=setsFor(h,lv,'S5').concat(setsFor(h,lv,'S4')),set=own[0]
 const list=[0,1,2,3,4,5,6].map(s=>makeItem(4,s,lv,rng,[0,2,3,4].includes(s)?set:-1,h))
 const run=u=>{const s=sumGear(h,lv,list,u,null);return [s.power*(1+s.crit*(s.cdmg-1))/(1-s.haste),s.hp]}
 return ups.map(run)
}
const all=n=>Array(7).fill(n),only=(n,k,base=6)=>all(base).map((v,i)=>i===k?n:v)
const cases={'全身 +0':all(0),'全身 +6':all(6),'武器 +9 其余 +6':only(9,0),'全身 +9':all(9),'旧制全身 +10':all(10),'旧制全身 +15':all(15),'建议幅度 武器 +9':only(13,0),'建议幅度 全身 +9':all(13)} // +65% 等于旧制 +13
const sum=Object.keys(cases).map(()=>[0,0]),N=400
for(let i=0;i<N;i++){const out=might(playable[i%playable.length],Object.values(cases)),b=out[1];out.forEach((o,k)=>{sum[k][0]+=o[0]/b[0]/N;sum[k][1]+=o[1]/b[1]/N})}
Object.keys(cases).forEach((k,i)=>say(' ',k.padEnd(12),'输出',pct(sum[i][0]),'生命',pct(sum[i][1]),'（以全身 +6 为 100%）'))

say('\n4 固定词条的浮动范围，和洗炼')
{const vals=[];for(let i=0;i<4000;i++){const t=makeItem(4,0,20,rng,2,12);vals.push(t.fx.find(f=>f[0]==='crit')?.[1])}
 say('  20 级赤霄战刃 固定暴击：最低',Math.min(...vals),'最高',Math.max(...vals))
 // One piece, how far do rerolls alone take it, against finding another of the same.
 const base=mean(()=>worth(12,makeItem(4,0,20,rng,2,12),0))
 // 洗炼会盖掉旧词条，所以按“洗到满意就停”算，不能按“留最好的一次”算。
 for(const top of [.2,.1,.05]){
  let used=0,sum=0;const M=600
  for(let k=0;k<M;k++){
   const t=makeItem(4,0,20,rng,2,12),can=Array.from({length:200},()=>{rerollExtras(t,rng,12);return worth(12,t)}).sort((a,b)=>b-a),bar=can[200*top|0]
   for(;;){used++;rerollExtras(t,rng,12);if(worth(12,t)>=bar)break}
   sum+=worth(12,t)
  }
  const n=Math.round(used/M),found=mean(()=>Math.max(...Array.from({length:n+1},()=>worth(12,makeItem(4,0,20,rng,2,12)))),600)
  say('  同一件洗到前',pct(top),'就停：平均洗',r1(used/M),'次，比平均件高',pct(sum/M/base-1),'· 捡',n+1,'件同款取最好，高',pct(found/base-1))
 }
 // stones an hour: 1000 plain kills, 40 of them elites
 say('  洗炼石大约每小时',Math.round(960*DROPS.mob.stone+40*DROPS.elite.stone),'颗（按每小时 1000 只、其中 40 精英），传说每次',REROLL_STONES[4],'颗')}

say('\n5 金币：旧强化吃掉多少，新表吃掉多少')
{let g=0,d=0,out=[];for(let k=1;k<=15;k++){const [gold,dust,,c]=upCost(k);g+=gold*100/c;d+=dust*100/c;if([6,7,10,15].includes(k))out.push('到 +'+k+' 每格约 '+Math.round(g)+' 金 '+Math.round(d)+' 星尘，七格 '+Math.round(g*7)+' 金')}
 out.forEach(x=>say(' ',x));say('  提案新表：0 金 0 星尘')
 const pay=lv=>{const mob=1+.3*lv;return 960*mob*1.25+40*5*mob*1.25};for(const lv of [20,30,40])say('  '+lv+' 级野外打怪每小时约',Math.round(pay(lv)),'金（不算卖装备）')}

say('\n6 同一款能不能凑到第二件（单人反复刷，40 级，裴燃）')
for(const [id,echo] of [['S5',0],['M6',0]]){
 const i=dungeons.findIndex(d=>d.id===id);if(i<0)continue
 const p=createProfile(12,false,'甲');p.xp=required(40);p.quest=127;p.card=1;const seen={};let own=0;const runs=20000
 for(let k=0;k<runs;k++){p.journal.length=0;const {rel}=settle(p,i,rng,60,true,echo);if(rel&&!wearError(12,40,rel)&&SETS[rel.set].heroes.includes(12)){own++;const key=[rel.set,rel.slot,rel.kind,rel.armor,rel.lv].join();seen[key]=(seen[key]||0)+1}}
 say(' ',id,'能穿的套装件每',r1(runs/own),'次一件；指定同一款平均每',Object.values(seen).map(n=>Math.round(runs/n)).join(' / '),'次一件')
}

say('\n7 二十级凑齐任意一套四件（八位首发，单人，不交易）')
for(const h of playable){
 const got=[];for(let k=0;k<400;k++){
  const p=createProfile(h,false,'甲');p.xp=required(20);p.quest=127;let n=0
  const need=s=>[0,2,3,4].filter(x=>!p.bag.some(t=>t.set===s&&t.slot===x&&!wearError(h,20,t)))
  for(;;){const sets=setsFor(h,20,'S1').filter(s=>!SETS[s].from);const s=sets.sort((a,b)=>need(a).length-need(b).length)[0],miss=need(s);if(!miss.length)break
   const i={4:0,3:1,2:2,0:3}[miss.at(-1)];n++;const {rel}=settle(p,i,rng,60,true);if(rel)receiveItem(p,rel)}
  got.push(n)}
 got.sort((a,b)=>a-b);say(' ',heroes[h-1].name,'平均',r1(got.reduce((a,b)=>a+b)/got.length),'中位',got[200],'九成',got[360])
}

say('\n8 灵魂冲 +9：第几颗必成')
for(const cap of [999,30,25,20]){const l=[];for(let k=0;k<60000;k++){let n=0,up=6;while(up<9){if(++n>=cap)break;up=rng()<[.8,.6,.4][up-6]?up+1:6}l.push(n)}l.sort((a,b)=>a-b);say(' ',cap===999?'不设':'第 '+cap+' 颗必成','平均',r1(l.reduce((a,b)=>a+b)/l.length),'中位',l[30000],'九成',l[54000],'最惨百分之一',l[59400])}

say('\n9 旧程序读新存档（若把 gearV 升到 3）')
{const p=createProfile(12,false,'甲乙');p.xp=required(20);const t=receiveItem(p,makeItem(4,0,20,rng,2,12));t.up=9;p.equip[0]=t.uid;p.up[0]=9
 const load=v=>{try{const q=readProfile(JSON.parse(JSON.stringify({...p,gearV:v}))),w=q.bag.find(x=>x.uid===t.uid);return w?JSON.stringify({set:w.set,rank:w.rank,up:w.up,同一件:JSON.stringify(w.fx)===JSON.stringify(t.fx)}):'这件不见了（星尘 '+q.dust+'）'}catch(e){return '打不开：'+e.message}}
 say('  gearV=2：',load(2));say('  gearV=3：',load(3))
 t.up=99;say('  把强化改成 +99，现在的读档检查放行吗：',load(2))}
