/** 宝石镶嵌: six kinds of gem in five levels, three settings on each of the
 * seven gear slots. Like enhancement, a setting belongs to the slot, so it
 * stays when the piece in it is changed. Pure data and arithmetic.
 *   p.gems   30 counts, gem g is kind*5+level (1 to 30), kept at g-1
 *   p.inlay  21 settings, slot*3+k: -1 closed, 0 empty, else the gem in it */
/** Closed until the January release; ?isles tries it offline before that. */
export const GEMS_OPEN=false
export const GEM_LV=20,GEM_MAX=5,HOLES=3
/** name, icon, colour, stats raised, value at each level. main: str or int. */
export const GEMS=[
 ['红宝石','g52','#ff7a6b',['main'],[.7,1,1.5,2.2,3]],
 ['黄玉','g53','#ffc860',['crit'],[.2,.3,.4,.6,.9]],
 ['紫晶','g54','#c79bff',['cdmg'],[.7,1.1,1.6,2.2,3]],
 ['蓝宝石','g55','#7db4ff',['haste'],[.2,.3,.4,.6,.8]],
 ['翡翠','g56','#74dc9a',['hp'],[12,20,30,45,60]],
 ['月长石','g57','#dfe8ff',['arm','res'],[3,5,7,9,12]]
].map(([name,icon,c,keys,by])=>({name,icon,c,keys,by}))
export const kindAt=g=>(g-1)/GEM_MAX|0,sizeAt=g=>(g-1)%GEM_MAX+1
export const gemName=g=>sizeAt(g)+' 级'+GEMS[kindAt(g)].name
const names={str:'力量',int:'智力',crit:'致命',cdmg:'致命伤害',haste:'急速',hp:'生命',arm:'护甲',res:'魔抗'},share=new Set(['crit','cdmg','haste'])
const gives=(g,main)=>{const {keys,by}=GEMS[kindAt(g)];return keys.map(k=>[k==='main'?main:k,by[sizeAt(g)-1]])}
const word=([k,v])=>names[k]+' +'+Math.round(v*10)/10+(share.has(k)?'%':'')
export const gemText=(g,main)=>gives(g,main).map(word).join('、')
/** Every stat line the set gems give. An empty slot wakes none of its gems. */
export const gemLines=(inlay,list,main)=>(inlay||[]).flatMap((g,i)=>g>0&&list[i/HOLES|0]?gives(g,main):[])
export function gemTotals(inlay,list,main){
 const sum={};for(const [k,v] of gemLines(inlay,list,main))sum[k]=(sum[k]||0)+v
 return Object.entries(sum).map(word)
}
/** Gear score of the gems on one slot: about a tenth of a good piece each. */
export const gemScore=(inlay,s)=>(inlay||[]).slice(s*HOLES,s*HOLES+HOLES).reduce((n,g)=>n+(g>0?[6,10,15,22,30][sizeAt(g)-1]:0),0)
export const noGems=()=>Array(GEMS.length*GEM_MAX).fill(0)
export const bareInlay=()=>Array.from({length:21},(_,i)=>i%HOLES?-1:0)
/** Opening the second and third setting: gold, and the enhancement it takes. */
export const HOLE=[null,[3000,0],[10000,10]]
/** Three alike and this much gold make one of the next level (by its level). */
export const FUSE=[0,0,200,800,3000,10000]
/** One gem into another kind of the same level. */
export const TURN=[0,100,300,1000,3000,8000]
export const holesOk=a=>Array.isArray(a)&&a.length===21&&a.every((g,i)=>Number.isInteger(g)&&g>=(i%HOLES?-1:0)&&g<=30&&(g<1||!a.some((q,j)=>j<i&&q>0&&(j/HOLES|0)===(i/HOLES|0)&&kindAt(q)===kindAt(g))))
/** The kind already set elsewhere on this slot: each slot takes a kind once. */
export const twin=(inlay,at,g)=>inlay.some((q,j)=>j!==at&&q>0&&(j/HOLES|0)===(at/HOLES|0)&&kindAt(q)===kindAt(g))
/** [changed, words]. The caller has checked that gems are open. */
export function gemAction(p,c,lv){
 const at=c.at,g=c.g,hole=Number.isInteger(at)&&at>=0&&at<21,gem=Number.isInteger(g)&&g>=1&&g<=30
 const pay=n=>p.gold>=n&&(p.gold-=n,true),poor=n=>[false,'需要 '+n+' 金']
 if(lv<GEM_LV)return [false,GEM_LV+' 级开放宝石镶嵌']
 switch(c.op){
 case 'gemOpen':{
  if(!hole||p.inlay[at]!==-1)return []
  const k=at%HOLES,[gold,up]=HOLE[k]
  if(p.inlay[at-1]===-1)return [false,'请先开前一个孔']
  if((p.up[at/HOLES|0]||0)<up)return [false,'这个部位强化到 +'+up+' 才能开第三个孔']
  if(!pay(gold))return poor(gold)
  p.inlay[at]=0;return [true,'开孔成功']
 }
 case 'gemSet':{
  if(!hole||!gem||p.inlay[at]===-1||!p.gems[g-1])return []
  if(twin(p.inlay,at,g))return [false,'同一部位不能镶两颗同种宝石']
  const old=p.inlay[at]
  if(old)p.gems[old-1]++
  p.gems[g-1]--;p.inlay[at]=g;return [true,'已镶嵌 '+gemName(g)]
 }
 case 'gemOut':{
  const old=hole&&p.inlay[at]
  if(!(old>0))return []
  p.gems[old-1]++;p.inlay[at]=0;return [true,'已取下 '+gemName(old)]
 }
 // The set gem and two loose ones of its kind: it grows where it is.
 case 'gemRaise':{
  const old=hole&&p.inlay[at]
  if(!(old>0)||sizeAt(old)===GEM_MAX)return []
  if(p.gems[old-1]<2)return [false,'还需要 2 颗 '+gemName(old)]
  const n=FUSE[sizeAt(old)+1]
  if(!pay(n))return poor(n)
  p.gems[old-1]-=2;p.inlay[at]=old+1;return [true,'升级成功 · '+gemName(old+1)]
 }
 case 'gemFuse':{
  if(!gem||sizeAt(g)===GEM_MAX)return []
  const most=p.gems[g-1]/3|0,n=c.all===true?most:1,gold=FUSE[sizeAt(g)+1]
  if(!most)return [false,'需要 3 颗 '+gemName(g)]
  const times=Math.min(n,p.gold/gold|0)
  if(!times)return poor(gold)
  pay(gold*times);p.gems[g-1]-=3*times;p.gems[g]+=times;return [true,'合成 '+gemName(g+1)+' ×'+times]
 }
 case 'gemTurn':{
  const to=c.kind
  if(!gem||!p.gems[g-1]||!Number.isInteger(to)||!GEMS[to]||to===kindAt(g))return []
  const n=TURN[sizeAt(g)],next=to*GEM_MAX+sizeAt(g)
  if(!pay(n))return poor(n)
  p.gems[g-1]--;p.gems[next-1]++;return [true,gemName(g)+' 换成 '+gemName(next)]
 }
 }
 return []
}
/** Where they come from: chance and number for each victory or kill. */
export const GEM_DROPS={elite:[.03,1],chief:[.3,1],solo:[1,2],raid:[1,3]}
export const rawGem=rng=>Math.floor(rng()*GEMS.length)*GEM_MAX+1
