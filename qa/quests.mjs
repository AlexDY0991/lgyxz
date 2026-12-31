/** 委托、悬赏、词缀精英和兽潮: rules, saves, and each played through on the
 * real map by a hero who strikes hard enough to be quick.
 * Run: node qa/quests.mjs */
import {strict as assert} from 'node:assert'
import {Game,frameDt} from '../src/game.js'
import {seedRng,step,dst} from '../src/core.js'
import {live} from '../src/combat.js'
import {level,required,levelNeed,tally,guide} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {TUNE} from '../src/tune.js'
import {affixes} from '../src/encounters.js'
import {rollDaily,dayOf,dailyPay,bounties,bountyPay,bountyOpen,readDaily,huntSites,fieldBosses,siteOf,goalText} from '../src/quests.js'
import {zones} from '../src/world.js'
import {geared} from './runs.mjs'

// The rules on paper.
const noon=Date.UTC(2026,11,22,4)
assert.equal(dayOf(Date.UTC(2026,11,22,15,59)),dayOf(noon),'same day until midnight in Beijing')
assert.equal(dayOf(Date.UTC(2026,11,22,16,0)),dayOf(noon)+1)
for(let lv=5;lv<=20;lv++)for(let day=0;day<60;day++){
 const d=rollDaily(20800+day,'阿'+lv,lv)
 assert.deepEqual(d,rollDaily(20800+day,'阿'+lv,lv),'the day does not reroll')
 assert.equal(d.list.length,3);assert.deepEqual(readDaily(JSON.parse(JSON.stringify(d))),d)
 for(const g of d.list){
  assert.ok(goalText(g).every(Boolean))
  if(g.k==='site')assert.ok(huntSites.find(s=>s.id===g.ref).lv<=Math.max(lv+1,4),'not above the hero')
  if(g.k==='boss')assert.ok(fieldBosses.find(b=>b.id===g.ref).lv<=lv+1)
  if(g.k==='dungeon')assert.ok(lv>=8)
 }
}
for(const bad of [null,1,{},{day:1,lv:5,list:[]},{day:20000,lv:5,list:[{k:'site',ref:'x',n:1,got:0},{k:'elite',n:1,got:0},{k:'duel',n:1,got:0}]}])assert.equal(readDaily(bad),null)
for(const b of bounties){
 assert.ok(b.goal.k!=='site'||siteOf(b.goal.ref));assert.ok(b.goal.k!=='boss'||fieldBosses.some(v=>v.id===b.goal.ref))
 const need=levelNeed(b.lv) // also at the cap, where no next level exists yet
 assert.ok(bountyPay(b).xp<need*.35,b.id+' does not skip the level')
}
for(let lv=8;lv<20;lv++)assert.ok(3*dailyPay(lv).xp<.7*(required(lv+1)-required(lv)),'a day of commissions is less than a level at '+lv)

// A hero in the field, past the first steps.
let clock=noon
const hero=(lv,name='试剑')=>{const d=geared(1,lv,2,4);d.trial=false;d.name=name;d.quest=127;d.tasks=guide.map(s=>s.id);d.pos={zone:1,x:1700,y:2190,m:1};d.card=9e15;return d}
const field=(lv,seed=5,rng=seedRng(seed))=>{const w=new Game({rng,online:true,now:()=>clock}),p=w.join(hero(lv));return {w,p,g:p.scene}}
const run=(w,s)=>{for(let i=0;i<s/frameDt;i++){w.tick();w.flush()}}
const fell=(g,p,e)=>{e.tags.set(p.id,g.t);e.hp=0;g.kill(e,p)}
const said=(p,t)=>p.mail.some(m=>m.text?.includes(t))
{
 const {w,p,g}=field(8);run(w,1)
 const d=p.data;assert.ok(d.daily?.list.length===3,'commissions arrive');assert.ok(said(p,'今日委托'))
 // Each kind of goal, by its real deed.
 d.daily.list=[{k:'site',ref:'mill',n:4,got:0},{k:'elite',n:1,got:0},{k:'forge',n:1,got:0}];d.tasks.push('b1');d.bounty=0
 const wrong=g.mobs.find(m=>m.group==='first');fell(g,p,wrong);assert.equal(d.daily.list[0].got,0,'only foes of that place')
 p.focus='d0';assert.match(g.goal(p).title,/伐木场  0 \/ 4/);assert.equal(g.goal(p).src,'d0');assert.ok(g.goal(p).x)
 const gold=d.gold,stone=d.stone
 for(const m of g.mobs.filter(m=>['saw','yard'].includes(m.group)).slice(0,4)){p.x=m.x;p.y=m.y;fell(g,p,m)}
 assert.equal(d.daily.list[0].got,4);assert.equal(p.focus,'','done, so no longer followed');assert.ok(d.gold>=gold+dailyPay(8).gold&&d.stone===stone,'gold only: stones are for the field');assert.ok(said(p,'委托完成 1 / 3'))
 const elite=g.mobs.find(m=>m.elite&&!m.chief&&m.lv>=4&&live(m));p.x=elite.x;p.y=elite.y;fell(g,p,elite);assert.equal(d.daily.list[1].got,1)
 const bag=d.bag.length
 tally(d,'ups');run(w,1);assert.equal(d.daily.list[2].got,1);assert.ok(d.daily.all);assert.equal(d.bag.length,bag+1,'the chest holds one piece');assert.equal(d.bag.at(-1).rank,2)
 const saved=readProfile(JSON.parse(JSON.stringify(d)));assert.deepEqual(saved.daily,d.daily);assert.equal(saved.bounty,d.bounty)
 const was=d.gold;run(w,1);assert.equal(d.gold,was,'paid once')
 clock+=864e5;run(w,1);assert.ok(!d.daily.all&&d.daily.list.every(v=>v.got===0),'a new day');clock-=864e5
}
{
 // A match, whoever wins; a dungeon; saves from before this version.
 const {w,p}=field(10),d=p.data;run(w,1)
 d.daily.list=[{k:'duel',n:1,got:0},{k:'dungeon',n:1,got:0},{k:'elite',n:9,got:0}]
 assert.equal(p.scene.quest(p,'d0').open,'arena')
 w.send(p,{op:'duel',act:'coach'});run(w,4);w.send(p,{op:'duel',act:'yield'});run(w,7)
 assert.ok(!p.duel);assert.equal(d.daily.list[0].got,1,'losing counts too')
 p.deeds=[{k:'dungeon'}];run(w,1);assert.equal(d.daily.list[1].got,1)
 const old=JSON.parse(JSON.stringify(d));delete old.daily;delete old.bounty
 const back=readProfile(old);assert.equal(back.daily,null);assert.equal(back.bounty,0)
}
{
 // The refund for a retired cape colour is announced once, on entering.
 const {w,p,g}=field(6),d=p.data,seen=[],note=g.note.bind(g)
 g.note=(q,text,...rest)=>{seen.push(text);return note(q,text,...rest)}
 d.refund=[500];g.leave(p);g.enter(p);assert.ok(seen.some(t=>t.includes('退回 500 金')))
 assert.ok(!('refund' in d));seen.length=0;g.leave(p);g.enter(p);assert.ok(!seen.some(t=>t.includes('披风')))
}
{
 // The whole chain of bounties, in order, each waiting for its level.
 const {w,p,g}=field(6),d=p.data;run(w,1)
 assert.equal(bountyOpen(d),null)
 for(const b of bounties){
  if(level(d)<b.lv)d.xp=required(b.lv)
  assert.equal(bountyOpen(d),b);assert.ok(g.quest(p,'b').title)
  const bag=d.bag.length,room=d.bag.filter(t=>t.page===0).length
  for(let i=0;i<b.goal.n;i++)g.deed(p,b.goal.k==='site'?{k:'site',...siteOf(b.goal.ref)}:{k:b.goal.k,job:b.goal.job,ref:b.goal.ref})
  assert.ok(d.tasks.includes(b.id),b.id);assert.equal(d.bounty,0)
  if(b.gear){const t=d.bag.at(-1);assert.equal(d.bag.length,bag+1);assert.equal(t.rank,b.gear[0]);assert.equal(t.slot,b.gear[1]);assert.ok(room<36||t.page===2)}
 }
 assert.equal(bountyOpen(d),null);g.goal(p)
 const boss=g.mobs.find(m=>m.sig);d.daily.list[0]={k:'boss',ref:boss.group,n:1,got:0};p.x=boss.x;p.y=boss.y;fell(g,p,boss);assert.equal(d.daily.list[0].got,1,'a field boss counts')
}
// Champions: how often, and what each trait does.
{
 const {w,p,g}=field(12);let n=0,all=0
 const pack=zones[1].packs.find(k=>k.id==='shaft')
 for(let i=0;i<900;i++){g.mobs=[];g.spawnPack(pack);all++;if(g.mobs.some(m=>m.affix))n++;assert.ok(g.mobs.filter(m=>m.affix).length<=1)}
 assert.ok(n/all>.09&&n/all<.2,'about one pack in seven: '+n+'/'+all)
 for(let i=0;i<200;i++){g.mobs=[];g.spawnPack(zones[1].packs.find(k=>k.id==='first'));assert.ok(!g.mobs.some(m=>m.affix),'never by the start')}
 const site=siteOf('canyon')
 const one=a=>{
  g.mobs=[];g.threats=[];g.pending=[];p.dead=false;p.hp=p.mhp;Object.assign(p,g.grid.nearest(site.x,site.y))
  const e=g.spawn('hound',step(p,1,40),'gulch');g.crown(e,a);e.aggro=p.id;return e
 }
 for(const a of Object.keys(affixes)){const e=one(a);assert.ok(e.elite&&e.mhp>g.spawn('hound',p,'gulch').mhp*1.5,a);assert.match(e.name,new RegExp(affixes[a].name))}
 let e=one('ward');run(w,4);assert.ok(e.shell>g.t-3,'ward');
 e=one('rage');e.hp=e.mhp*.4;run(w,.5);assert.ok(e.mad,'rage')
 e=one('split');fell(g,p,e);assert.equal(g.mobs.filter(m=>live(m)).length,2,'split');assert.ok(g.mobs.filter(live).every(m=>m.lv===e.lv&&!m.affix))
 e=one('burst');Object.assign(p,g.grid.nearest(e.x,e.y));p.invuln=0;fell(g,p,e);assert.equal(g.threats.length,1);const hp=p.hp;run(w,1.4);assert.ok(p.hp<hp,'burst hurts whoever stays');assert.equal(g.threats.length,0)
 e=one('leech');e.hp=e.mhp*.5;p.invuln=0;const low=e.hp;g.harmful(e,[{shape:'circle',x:p.x,y:p.y,r:40}],.1);assert.ok(e.hp>low,'leech')
 e=one('hoard');const from=dst(e,p),full=p.hp;run(w,2);assert.ok(dst(e,p)>from+25,'the carrier runs');assert.equal(p.hp,full,'and never strikes')
 const gold=p.data.gold;fell(g,p,e);assert.ok(p.data.gold>gold+40,'and is worth the chase')
}
// A beast tide from warning to pay, then one nobody stops.
{
 const {w,p,g}=field(12);p.data.daily=null
 g.surgeAt=g.t;run(w,.2);const s=g.surge;assert.ok(s,'a tide is called');assert.ok(Math.abs(s.lv-12)<=4,'fit for the hero: '+s.lv)
 assert.ok(said(p,'兽潮'));w.send(p,{op:'quest',id:'surge'});assert.equal(g.goal(p).src,'surge');assert.ok(g.surgeView(p).left>30)
 run(w,TUNE.surgeWarn);assert.equal(s.wave,1);const bag=p.data.bag.length,gold=p.data.gold
 for(let i=1;i<=3;i++){
  const foes=g.mobs.filter(m=>m.group==='surge'&&live(m));assert.equal(s.wave,i);assert.ok(foes.length>=4)
  if(i===3)assert.ok(foes.some(m=>m.affix&&m.name.startsWith('兽潮头领')))
  Object.assign(p,g.grid.nearest(s.x,s.y));p.hp=p.mhp
  for(const m of foes)fell(g,p,m)
  for(const m of g.mobs.filter(m=>m.group==='surge'&&live(m)))fell(g,p,m)
  run(w,3.4)
 }
 assert.equal(g.surge,null);assert.ok(p.data.bag.length>bag&&p.data.gold>gold);assert.ok(said(p,'击退兽潮'));assert.equal(p.focus,'')
 assert.ok(g.surgeAt>g.t+TUNE.surgeEvery-10)
 g.surgeAt=g.t;p.x=1700;p.y=2190;const purse=p.data.gold;run(w,TUNE.surgeWarn+TUNE.surgeLast+1);assert.equal(g.surge,null,'it passes');assert.ok(!g.mobs.some(m=>m.group==='surge'&&live(m)));assert.equal(p.data.gold,purse)
}
console.log('PASS commissions, bounties, champions, beast tides, saves')
