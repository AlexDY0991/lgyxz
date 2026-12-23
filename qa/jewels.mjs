/** 宝石镶嵌: the rules, old saves, where gems come from, that the server keeps
 * them shut until the release, and the page on a phone and a desktop.
 *   node qa/jewels.mjs rules            only the rules, no browser
 *   node qa/jewels.mjs [folder for pictures] */
import {strict as assert} from 'node:assert'
import {readFileSync,existsSync} from 'node:fs'
import {GEMS,GEMS_OPEN,GEM_LV,GEM_DROPS,HOLE,FUSE,TURN,kindAt,sizeAt,gemName,gemText,gemLines,gemTotals,gemScore,noGems,bareInlay,holesOk,twin,rawGem} from '../src/gems.js'
import {createProfile,addItem,gearAction,stats,slots,level,required,cap} from '../src/loot.js'
import {scoreOf,matter} from '../src/gear.js'
import {readProfile} from '../src/saves.js'
import {dailyChest,payText} from '../src/quests.js'
import {Game} from '../src/game.js'
// The same dice every run (mulberry32).
const seeded=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const id=(kind,lv)=>kind*5+lv,ready=(hero=1)=>{
 const p=createProfile(hero,false,'甲乙');p.xp=cap;p.gold=1e6
 for(let s=0;s<7;s++)p.equip[s]=addItem(p,4,s,-1,seeded(s+1),20).uid
 return p
}
const act=(p,op,o={})=>gearAction(p,{op,...o})
{
 // The table: thirty gems, each level worth more than the last.
 assert.equal(GEMS.length,6);assert.equal(noGems().length,30);assert.equal(bareInlay().length,21)
 for(const [i,k] of GEMS.entries()){assert.equal(k.by.length,5);k.by.reduce((a,b)=>(assert.ok(b>a,k.name),b));assert.ok(existsSync('public/'+k.icon+'.webp'));assert.equal(kindAt(id(i,1)),i);assert.equal(kindAt(id(i,5)),i);assert.equal(sizeAt(id(i,5)),5)}
 assert.equal(gemName(8),'3 级黄玉');assert.equal(gemText(1,'int'),'智力 +0.7');assert.equal(gemText(28,'str'),'护甲 +7、魔抗 +7');assert.equal(gemText(8),'致命 +0.4%')
 assert.ok(FUSE.slice(2).every((n,i,a)=>!i||n>a[i-1])&&TURN.slice(1).every((n,i,a)=>!i||n>a[i-1]))
}
{
 // Setting, swapping, taking out: nothing is ever lost.
 const p=ready(),v=p.v;p.gems[0]=2;p.gems[id(4,2)-1]=1
 const all=()=>p.gems.reduce((a,b)=>a+b)+p.inlay.filter(g=>g>0).length
 assert.equal(all(),3)
 assert.equal(act(p,'gemSet',{at:0,g:1}),'已镶嵌 1 级红宝石');assert.equal(p.inlay[0],1);assert.equal(p.gems[0],1);assert.ok(p.v>v,'a change is saved')
 assert.equal(act(p,'gemSet',{at:1,g:id(4,2)}),undefined);assert.equal(p.inlay[1],-1,'a closed setting takes nothing')
 assert.match(act(p,'gemOpen',{at:2}),/先开前一个孔/)
 const gold=p.gold;assert.equal(act(p,'gemOpen',{at:1}),'开孔成功');assert.equal(p.gold,gold-HOLE[1][0]);assert.equal(act(p,'gemOpen',{at:1}),undefined);assert.equal(p.gold,gold-HOLE[1][0])
 assert.match(act(p,'gemSet',{at:1,g:1}),/不能镶两颗同种/);assert.equal(p.gems[0],1)
 assert.match(act(p,'gemOpen',{at:2}),/\+10/);p.up[0]=10;assert.equal(act(p,'gemOpen',{at:2}),'开孔成功')
 act(p,'gemSet',{at:1,g:id(4,2)});act(p,'gemSet',{at:0,g:1})
 assert.equal(all(),3);assert.equal(p.inlay[0],1)
 assert.equal(act(p,'gemOut',{at:0}),'已取下 1 级红宝石');assert.equal(act(p,'gemOut',{at:0}),undefined);assert.equal(p.gems[0],2);assert.equal(all(),3)
 // Swapping gives the old one back.
 act(p,'gemSet',{at:0,g:1});p.gems[id(1,1)-1]=1;act(p,'gemSet',{at:0,g:id(1,1)});assert.equal(p.gems[0],2);assert.equal(p.gems[id(1,1)-1],0);assert.equal(all(),4)
 // Changing the piece keeps the gems of the slot.
 const keep=p.inlay.slice();p.equip[0]=addItem(p,3,0,-1,seeded(9),20).uid;assert.deepEqual(p.inlay,keep)
}
{
 // Three make one; in place it takes two more; one kind into another.
 const p=ready();p.gems[0]=7;p.gold=350
 assert.equal(act(p,'gemFuse',{g:1}),'合成 2 级红宝石 ×1');assert.deepEqual([p.gems[0],p.gems[1],p.gold],[4,1,150])
 assert.match(act(p,'gemFuse',{g:1}),/需要 200 金/);assert.equal(p.gems[0],4)
 p.gold=250;p.gems[0]=9;act(p,'gemFuse',{g:1,all:true});assert.deepEqual([p.gems[0],p.gems[1],p.gold],[6,2,50],'as many as the gold allows')
 p.gems[0]=2;assert.match(act(p,'gemFuse',{g:1}),/需要 3 颗/);assert.equal(act(p,'gemFuse',{g:5}),undefined)
 p.gold=1e6;p.inlay[0]=2;p.gems[1]=2;assert.match(act(p,'gemRaise',{at:0}),/3 级红宝石/);assert.deepEqual([p.inlay[0],p.gems[1],p.gold],[3,0,1e6-FUSE[3]])
 assert.match(act(p,'gemRaise',{at:0}),/还需要 2 颗/);p.inlay[0]=5;p.gems[4]=9;assert.equal(act(p,'gemRaise',{at:0}),undefined)
 p.gems[2]=1;assert.equal(act(p,'gemTurn',{g:3,kind:4}),'3 级红宝石 换成 3 级翡翠');assert.equal(p.gems[id(4,3)-1],1);assert.equal(p.gems[2],0)
 for(const bad of [{g:3,kind:0},{g:id(4,3),kind:6},{g:id(4,3),kind:-1},{g:id(4,3),kind:'1'},{g:id(4,3)}])assert.equal(act(p,'gemTurn',bad),undefined)
 // Whatever a client sends, nothing breaks and nothing is made up.
 const before=JSON.stringify([p.gems,p.inlay,p.gold])
 for(const op of ['gemOpen','gemSet','gemOut','gemRaise','gemFuse','gemTurn','gemXX'])for(const w of [-1,21,99,1.5,NaN,'0',null,undefined,{}])act(p,op,{at:w,g:w,kind:w})
 assert.equal(JSON.stringify([p.gems,p.inlay,p.gold]),before)
 const young=ready();young.xp=required(GEM_LV-1);young.gems[0]=1;assert.equal(level(young),GEM_LV-1);assert.match(act(young,'gemSet',{at:0,g:1}),/20 级/);assert.equal(young.inlay[0],0)
}
{
 // What they give: the right stats, only under a piece that is worn.
 for(const hero of [1,4,9]){
  const p=ready(hero),a=stats(p),bare=scoreOf(slots(p),p.up),full=lv=>Array.from({length:21},(_,i)=>id([0,1,2][i%3],lv)),dps=s=>s.power*(1+s.crit*(s.cdmg-1))/(1-s.haste)
  p.inlay=full(5);const b=stats(p),gain=dps(b)/dps(a);assert.ok(gain>1.12&&gain<1.32,hero+' a full set of the best gives '+gain.toFixed(3))
  p.inlay=full(1);const small=dps(stats(p))/dps(a);assert.ok(small>1.02&&small<1.1,hero+' '+small)
  p.inlay=Array.from({length:21},(_,i)=>id([3,4,5][i%3],5));const c=stats(p);assert.ok(c.hp>a.hp&&c.arm>a.arm&&c.res>a.res&&c.haste>a.haste&&c.haste<=.45)
  assert.ok(c.hp/a.hp<1.4,'hp x'+c.hp/a.hp)
  assert.ok(scoreOf(slots(p),p.up,p.inlay)>bare);assert.equal(scoreOf(slots(p),p.up,bareInlay()),bare)
  p.equip[0]=0;assert.equal(gemLines(p.inlay,slots(p),'str').length,gemLines(full(1),[null,...Array(6).fill(1)],'str').length+6)
 }
 assert.deepEqual(gemTotals([1,8,...Array(19).fill(0)],[1],'int'),['智力 +0.7','致命 +0.4%']);assert.equal(gemScore([5,-1,0],0),30)
 const p=ready();delete p.inlay;assert.ok(stats(p).hp>0,'a profile without settings still counts')
}
{
 // Saves: old ones open with bare settings, good ones round-trip, forged ones are refused.
 const p=ready();p.gems[3]=5;p.inlay[0]=7;p.inlay[1]=0
 const back=readProfile(JSON.parse(JSON.stringify(p)));assert.deepEqual(back.gems,p.gems);assert.deepEqual(back.inlay,p.inlay)
 const old=JSON.parse(JSON.stringify(p));delete old.gems;delete old.inlay;const o=readProfile(old);assert.deepEqual(o.gems,noGems());assert.deepEqual(o.inlay,bareInlay())
 for(const bad of [q=>q.gems.pop(),q=>q.gems[0]=-1,q=>q.gems[0]=1.5,q=>q.inlay[0]=31,q=>q.inlay[0]=-1,q=>q.inlay.pop(),q=>{q.inlay[1]=8},q=>delete q.inlay]){const q=JSON.parse(JSON.stringify(p));bad(q);let r=null;try{r=readProfile(q)}catch{}assert.ok(!r,String(bad))}
 assert.ok(holesOk(bareInlay()));assert.ok(twin([1,2,0,...Array(18).fill(0)],2,3))
}
{
 // Shut for everyone online until the release; offline with ?isles it works.
 const join=preview=>{const w=new Game({preview,rng:seeded(5)}),p=w.join(ready(),'甲乙');return [w,p]}
 const [shut,a]=join(false),[open,b]=join(true)
 assert.equal(!!shut.gems,GEMS_OPEN);assert.equal(!!open.gems,true)
 for(const [w,p] of [[shut,a],[open,b]]){p.data.gems[0]=1;w.equip(p,{op:'gemSet',at:0,g:1})}
 assert.equal(a.data.inlay[0],GEMS_OPEN?1:0);assert.equal(b.data.inlay[0],1)
 // Drops: none while shut, not even a different roll of the dice.
 const tries=(w,p,from,n)=>{let got=0;const place=w.distribution.place;w.distribution.place=(s,e,item)=>{got+=item.count;assert.equal(item.material,'gem');assert.ok(item.gem%5===1);assert.ok(matter(item).name.startsWith('1 级'))};for(let i=0;i<n;i++)p.scene.gem(p,{x:0,y:0},from);w.distribution.place=place;return got}
 if(!GEMS_OPEN)for(const from in GEM_DROPS)assert.equal(tries(shut,a,from,200),0)
 assert.equal(tries(open,b,'solo',10),20);assert.equal(tries(open,b,'raid',10),30)
 // On the ground, then picked up: the right gem, in the right place.
 {const had=b.data.gems.reduce((x,y)=>x+y),{gem,count}=b.scene.gem(b,b,'solo'),was=b.data.gems[gem-1],d=[...b.scene.drops.values()].find(d=>d.item.gem);b.x=d.x;b.y=d.y;b.scene.t=d.start+5;open.distribution.pickup(b.scene,b,d);assert.equal(b.data.gems[gem-1],was+count);assert.equal(b.data.gems.reduce((x,y)=>x+y),had+count);assert.equal(b.scene.drops.has(d.id),false)}
 const n=tries(open,b,'elite',4000);assert.ok(n>80&&n<165,'elite '+n)
 b.data.xp=required(GEM_LV-1);assert.equal(tries(open,b,'solo',10),0,'below level 20 nothing drops')
 const kinds=new Set(Array.from({length:200},(_,i)=>rawGem(seeded(i+1))));assert.deepEqual([...kinds].sort((x,y)=>x-y),[1,6,11,16,21,26])
 assert.equal(dailyChest(20).gem,undefined);assert.equal(dailyChest(20,true).gem,2);assert.equal(dailyChest(19,true).gem,undefined);assert.ok(payText(dailyChest(20,true)).includes('宝石 ×2'))
 // The notice says nothing about it before it is on.
 if(!GEMS_OPEN)assert.ok(!/宝石|镶嵌/.test(readFileSync('public/news.json','utf8')))
}
console.log('PASS gems: rules, stats, saves, drops, shut online')
if(process.argv[2]!=='rules'){
 const {startHost}=await import('../server.mjs'),{launch}=await import('./browser.mjs'),shots=process.argv[2]
 const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
 try{
  const errors=[]
  const run=async(name,opts,hint)=>{
   const ctx=await browser.newContext(opts),page=await ctx.newPage(),parts=[]
   page.on('pageerror',e=>errors.push(name+' '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text())});page.on('request',r=>/\/part-/.test(r.url())&&parts.push(r.url()))
   await page.addInitScript(()=>{globalThis.LONGGE_OFFLINE=true})
   const tap=async id=>{
    await page.waitForFunction(id=>qaGame.ui.areas.some(a=>a.id===id),id,{timeout:15000}).catch(()=>{throw Error(name+' has no '+id)})
    const [x,y]=await page.evaluate(id=>{const v=qaGame.ui,a=v.areas.find(a=>a.id===id);return [(a.x+a.w/2)*v.scale,(a.y+a.h/2)*v.scale]},id)
    await (opts.hasTouch?page.touchscreen.tap(x,y):page.mouse.click(x,y));await page.waitForTimeout(250)
   }
   const enter=async q=>{await page.goto(host.url+'/?qa'+q);await tap('venture');await tap('create');await tap('enter');await page.fill('#hero-name',hint);await page.click('#accept');await page.waitForFunction(()=>qaGame.ui.screen==='roster');await tap('row0');await page.waitForFunction(()=>qaGame.ui.screen==='play'&&!qaGame.loading&&!qaGame.watching&&qaGame.frame?.me,null,{timeout:30000})}
   const read=f=>page.evaluate(f),shot=async n=>shots&&(await page.waitForTimeout(700),await page.screenshot({path:shots+'/gem-'+name+'-'+n+'.png'}))
   await enter('&isles')
   // A hero of level 20 with a full set and a handful of gems.
   await page.evaluate(([save])=>{const a=qaGame.actor,d=a.data,keep=[d.uid,d.hero];Object.assign(d,{xp:save.xp,bag:save.bag,equip:save.equip,up:[12,10,8,6,4,10,3],gold:86000,gems:save.gems,inlay:save.inlay});[d.uid,d.hero]=keep;qaGame.world.setHero?.(a,d.hero)},[(()=>{const p=ready();p.gems=noGems();for(const [g,n] of [[1,14],[2,5],[3,1],[6,7],[7,2],[11,4],[12,3],[16,9],[17,1],[21,11],[22,2],[23,1],[26,6]])p.gems[g-1]=n;p.inlay=bareInlay();p.inlay.splice(0,6,3,8,12,2,22,0);p.inlay[6]=7;p.inlay[7]=17;p.inlay[15]=16;return p})()])
   await page.waitForFunction(()=>qaGame.ui.profile.gems[0]===14)
   const before=parts.length
   if(opts.hasTouch){await page.evaluate(()=>qaGame.ui.open('camp'));await page.waitForTimeout(300);await shot('menu');await tap('jewels')}
   else{await page.evaluate(()=>qaGame.ui.open('bag'));await page.waitForTimeout(300);await shot('bag');await tap('jewels')}
   await page.waitForFunction(()=>qaGame.ui.panel==='gems'&&qaGame.ui.areas.some(a=>a.id==='gem1'),null,{timeout:10000});assert.equal(parts.length,before+1,'the page is fetched when first opened')
   await shot('empty');assert.equal(await read(()=>qaGame.ui.jewel.at),5)
   const p=()=>read(()=>({gems:qaGame.actor.data.gems,inlay:qaGame.actor.data.inlay,gold:qaGame.actor.data.gold}))
   await tap('gem11');await shot('gem');await tap('gemSet');let now=await p();assert.equal(now.inlay[5],11);assert.equal(now.gems[10],3)
   await tap('gem1');await tap('gemFuse');now=await p();assert.deepEqual([now.gems[0],now.gems[1]],[2,9])
   await tap('gem21');await tap('gemTurn');await shot('turn');await tap('turn5');now=await p();assert.deepEqual([now.gems[20],now.gems[25]],[10,7])
   await tap('hole3');await shot('set');await tap('gemRaise');now=await p();assert.deepEqual([now.inlay[3],now.gems[1]],[3,7])
   await tap('gemOut');now=await p();assert.deepEqual([now.inlay[3],now.gems[2]],[0,2])
   await tap('hole8');await shot('closed');assert.equal(await read(()=>qaGame.ui.areas.some(a=>a.id==='gemOpen')),false,'the third takes +10')
   await tap('hole10');await tap('gemOpen');now=await p();assert.equal(now.inlay[10],0)
   await page.evaluate(()=>qaGame.ui.back());await page.waitForTimeout(300)
   // Without ?isles, nothing anywhere speaks of gems.
   await enter('');await page.evaluate(()=>{qaGame.actor.data.xp=1e6;qaGame.ui.open('camp')});await page.waitForTimeout(400)
   if(!GEMS_OPEN){assert.equal(await read(()=>qaGame.ui.areas.some(a=>a.id==='jewels')),false);await page.evaluate(()=>{qaGame.ui.open('bag')});await page.waitForTimeout(400);assert.equal(await read(()=>qaGame.ui.areas.some(a=>a.id==='jewels')),false)}
   await ctx.close()
  }
  await Promise.all([run('手机',{viewport:{width:852,height:393},deviceScaleFactor:shots?2:1,isMobile:true,hasTouch:true},'看宝石'),run('电脑',{viewport:{width:1280,height:760},deviceScaleFactor:shots?2:1},'看宝石')])
  assert.deepEqual(errors,[]);console.log('PASS gems: page on phone and desktop, loaded on opening, hidden while shut')
 }finally{await browser.close();await host.close()}
}
