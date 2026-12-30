/** The armory: names for every level to 60, weapon families, legendary powers,
 * six sets, and the whole game with the cap raised. No browser. */
import {strict as assert} from 'node:assert'
import {cpSync,existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {Game,frameDt} from '../src/game.js'
import {finder,fits,fitsText,TIERS,KINDS,ARMOR,SETS,POWERS,SLOTS,setsFor,kindOf,patternName,makeItem,itemName,itemIcon,grade,gearScore,wearError,mainStat,sumGear,powerText,pickPower} from '../src/gear.js'
import {createProfile,addItem,gearAction,settle,price,stats,required,touch} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {setHero} from '../src/combat.js'
import {heroes,playable,seedRng,LEVEL_CAP} from '../src/core.js'
import {geared} from './runs.mjs'

// Every level, build and type has a name of its own.
const names=[],open=[]
for(const lv of TIERS)for(const alt of [0,1])for(let s=0;s<7;s++)for(const type of s===0?KINDS:s<=4?ARMOR:[null]){
 const n=patternName(s,lv,type,alt);assert.ok(n&&!/undefined/.test(n),lv+' '+s+' '+type);names.push(n);if(lv<=20)open.push(n)
}
assert.equal(new Set(names).size,names.length,'names repeat: '+names.filter((n,i)=>names.indexOf(n)!==i))
// Their characters are all in the title font, so no name mixes two faces.
const have=new Set(readFileSync('public/fonts/serif.txt','utf8'))
const words=names.join('')+SETS.flatMap(s=>[s.name,...Object.values(s.pieces).map(p=>p[0])]).join('')+Object.values(POWERS).map(p=>p.name).join('')
assert.deepEqual([...new Set(words)].filter(c=>!have.has(c)),[],'missing from serif.woff2: run tools/font.py')

// Level 20 is the yardstick and does not move with the cap.
assert.equal(grade(20),1);assert.ok(Math.abs(grade(60)-2.3)<1e-9)
const line=(k,lv)=>{const l=[];for(let i=0;i<600;i++){const t=makeItem(2,6,lv,rng,-1,1);for(const [a,v] of t.fx)if(a===k)l.push(v)}return Math.max(...l)},rng=seedRng(9)
assert.ok(line('str',60)>2.2*line('str',20)&&line('crit',60)<=1.26*line('crit',20),'percentages barely grow past level 20')

// Drops fit the hero. Old weapons without a family fit everybody.
for(const h of playable){
 const mine=setsFor(h);assert.equal(mine.length,2,'two sets for '+h);assert.ok(mine.every(i=>SETS[i].stat===mainStat(h)))
 const next=setsFor(h,30);assert.equal(next.length,3,'one more set for '+h+' at 30');assert.equal(SETS[next[2]].stat,mainStat(h))
 for(let i=0;i<140;i++){
  const t=makeItem(4,i%7,20,rng,-1,h);assert.equal(wearError(h,20,t),'')
  const p=POWERS[t.power];assert.equal(p.slot,t.slot);assert.ok(!p.heroes||p.heroes.includes(h));assert.ok(itemName(t).startsWith(p.name));assert.ok(itemIcon(t))
 }
 for(let i=0;i<4;i++){const d=createProfile(h);d.xp=required(20);const got=new Set();for(let k=0;k<60;k++){for(const r of settle(d,i,{rng,week:k+1}).picks){got.add(r.set);assert.ok(!r.power&&mine.includes(r.set)&&fits(r).includes(h),'every piece offered is for the one who chooses')}d.bag.length=0;d.equip.fill(0)}assert.equal(got.size,2,'both sets come up')}
}
// Monsters drop gear for every class, always whole for some hero, and at
// least a third for the finder's own.
for(const h of playable){
 const seen=new Set();let own=0
 for(let i=0;i<1400;i++){
  const t=makeItem(3,i%7,20,rng,-1,finder(h,rng));assert.ok(fits(t).length,'no hero can use '+itemName(t))
  seen.add(t.armor||t.kind);if(fits(t).includes(h))own++
 }
 for(const k of [...KINDS,...ARMOR])assert.ok(seen.has(k),h+' never finds '+k)
 assert.ok(own>1400*.4&&own<1400*.9,h+' own share '+own/1400)
}
assert.equal(fitsText(makeItem(3,0,20,rng,-1,9)),'适合 陆弦、黎晓')
const bow=makeItem(2,0,20,rng,-1,2);assert.match(wearError(1,20,bow),/仅可用战盾/)
const relic={...bow};delete relic.kind;delete relic.alt;assert.equal(wearError(1,20,relic),'');assert.equal(itemName(relic),'破晓圣锋')

// Saves keep the new fields, refuse impossible ones, and wake old legends.
const d=createProfile(2,false,'武库');d.xp=1e5;d.stone=9;d.gold=9999
const a=addItem(d,4,0,-1,rng,8),old=addItem(d,4,5,-1,rng,8);delete old.power;delete old.alt
assert.match(powerText(old),/洗炼一次/);assert.deepEqual(readProfile(structuredClone(d)).bag,d.bag)
assert.match(gearAction(d,{op:'reroll',uid:old.uid}),/获得传说特效/);assert.equal(old.power,'GA01')
const kept=a.power;gearAction(d,{op:'reroll',uid:a.uid});assert.equal(a.power,kept)
for(const bad of [{power:'GB02'},{power:'nope'},{rank:3},{kind:'板砖'},{alt:7}]){const c=structuredClone(d);Object.assign(c.bag.find(t=>t.uid===a.uid),bad);assert.throws(()=>readProfile(c),JSON.stringify(bad))}
assert.ok(price(0,4)<=40,'the tutorial purchase stays affordable')

// Two pieces of each set change the sheet; every power reaches combat once.
for(const [i,s] of SETS.entries()){
 const h=s.heroes[0],set=[0,2,3,4].map(k=>makeItem(4,k,20,()=>.4,i,h)),wear=l=>sumGear(h,20,l,[]),plain=set.map(t=>({...t,set:-1}))
 const [x,y]=[wear(set.slice(0,2)),wear(plain.slice(0,2))]
 assert.ok(x.power>y.power||x.crit>y.crit||x.hp>y.hp||x.haste>y.haste||x.heal>y.heal||x.cdmg>y.cdmg||x.brk>y.brk||x.cool>(y.cool||0),s.name);assert.deepEqual(wear(set).gear,[s.key])
}
const two=k=>({...makeItem(4,POWERS[k].slot,20,()=>.4,-1,1),power:k})
assert.deepEqual(sumGear(2,20,[two('GB03'),two('GB03')].map(t=>({...t,kind:undefined})),[]).gear,['GB03'],'the same power counts once')

// In a fight: each set and power does what its text says at least once.
// What the plain round below does not bring about: a big blow, a dodge just in time, a long run.
const provoke={
 SD02:(g,q)=>{q.hp=q.mhp*.45;g.hurt(q,null,0,{blow:q.mhp*.1})},
 GC01:(g,q,foe)=>{const blow=()=>{foe.hp=foe.mhp*.2;const h=foe.hp;q.stat.crit=0;g.hit(q,foe,1,null,'basic');return h-foe.hp},on=blow();q.stat.gear=q.stat.gear.filter(k=>k!=='GC01');return on>blow()*1.05},
 GC02:(g,q)=>{q.roll=2;q.busy=0;q.dash=null;g.dodge(q,{x:q.x+50,y:q.y});g.hurt(q,null,.1,{})},
 GC03:(g,q)=>{g.hurt(q,null,0,{blow:q.mhp*.8})},
 GC05:(g,q,foe,run,go)=>{let n=0;run(2.6,()=>{q.invuln=g.t+1;go(n++%60<30?-1:1)});return q.state.stepped},
 GC06:(g,q)=>{const n=g.mobs.find(m=>!m.dummy);const c={...n,id:g.world?.alloc?.()||99999,dead:false,gone:false,hp:1};g.mobs.push(c);g.kill(c,q)}
}
const seen={}
for(const key of [...SETS.map(s=>s.key),...Object.keys(POWERS)]){
 const s=SETS.find(s=>s.key===key),p=POWERS[key],h=s?s.heroes.find(h=>playable.includes(h)):key==='GA03'?3:(p.heroes||[1]).find(h=>playable.includes(h))
 const w=new Game({rng:seedRng(7),online:true}),q=w.join(geared(h,20,2)),mate=w.join(geared(1,20,2)),g=q.scene
 q.stat.gear.push(key);let fired=0
 const run=(sec,each)=>{for(let t=0;t<sec;t+=frameDt){each?.();w.tick()}}
 const foe=g.mobs.find(m=>!m.dummy);const near=()=>{q.stat.gear.includes(key)||q.stat.gear.push(key);Object.assign(foe,{x:q.x+16,y:q.y+3,hp:foe.mhp=1e7,aggro:q.id});q.invuln=0;for(const v of g.mobs)if(v!==foe&&!v.dummy)v.gone=v.dead=true}
 const before=()=>({hp:foe.hp,shield:q.shield,cool:{...q.cool}})
 const mark=()=>{if(q.cool[key]>0||q.state.blaze>g.t||q.state.zenith>g.t||q.state.vigil>g.t||q.state.roots||q.echo.some(e=>e.key===key)||foe.breakUsers.has(q.id)||foe.marks.get(q.id)?.total>0||q.state.snow?.until>g.t||q.state.taps>0||q.state.settled?.until>g.t||q.state.sand>0||foe.loose>g.t)fired++}
 near()
 // One of everything a hero does.
 for(let r=0;r<6&&!fired;r++){
  near();mate.x=q.x-12;mate.y=q.y;mate.hp=mate.mhp*.4;q.hp=q.mhp*(r%2?.45:.9);q.busy=0;q.hold=null;q.dash=null;q.stun=0
  g.guard(q,q,20,.2);foe.slowUntil=g.t+4
  g.hurt(q,foe,.2,{physical:false});mark()
  if(provoke[key]){q.shield=0;q.ward=null;q.invuln=0;q.hp=q.mhp;if(provoke[key](g,q,foe,run,mx=>w.send(q,{op:'input',mx,my:0,seq:q.seq=(q.seq||0)+1})))fired++;mark();near()}
  if(key==='GB02'){q.hp=q.mhp*.36;q.shield=0;q.ward=null;g.hurt(q,foe,.3)}mark()
  foe.cast={blue:true,at:g.t+2};g.stagger(q,foe,1,true);mark()
  if(r===1)g.fracture(q,foe)
  for(const i of [0,1,2,3]){near();q.cool={...q.cool,[q.book[i]]:0};q.busy=0;w.send(q,{op:'cast',i,x:foe.x,y:foe.y,manual:true});run(.5,mark);g.hit(q,foe,.1,null,'crit');g.hit(q,foe,.1,null,'basic');mark()}
  g.heal(q,mate,50);g.heal(q,q,50);mark()
  if(key==='GB01'){const ctx={key:q.book[0],seen:new Set(['x','y']),c:'#fff'};g.hit(q,foe,.1,ctx);mark()}
  q.roll=2;q.dash=null;q.busy=0;g.dodge(q,{x:q.x+60,y:q.y});run(.4,mark);q.boots=1e4
  w.send(q,{op:'input',mx:1,my:0,seq:r+1});run(.6,mark)
 }
 seen[key]=fired
}
assert.deepEqual(Object.entries(seen).filter(([,n])=>!n).map(([k])=>k),[],'effects that never fired')

// Every piece has a picture that ships, and the families never share one.
{
 const at=(o,lv,alt)=>{const n=itemIcon({rank:2,set:-1,lv,alt,...o});assert.ok(existsSync(new URL('../public/'+n+'.webp',import.meta.url)),n);return n}
 const groups=[...KINDS.map(kind=>({slot:0,kind})),...ARMOR.flatMap(armor=>[1,2,3,4].map(slot=>({slot,armor}))),{slot:5},{slot:6}]
 const owner=new Map()
 for(const [i,o] of groups.entries())for(const lv of TIERS)for(const alt of [0,1]){const n=at(o,lv,alt);assert.equal(owner.get(n)??i,i,n+' is shared');owner.set(n,i)}
 for(const [set,s] of SETS.entries())for(const slot of [0,2,3,4])for(const kind of slot?[null]:KINDS)at({slot,set,...(kind?{kind}:{})},20,s.alt)
 for(const [power,p] of Object.entries(POWERS))at({slot:p.slot,power},20,0)
}
// Forging everything lights the hero up for others too, bots and gaps never.
{
 const w=new Game({rng:seedRng(3),online:true}),p=w.join(geared(1,20,2,6)),q=w.join(geared(2,20,2)),glow=()=>w.snapshot(q).units.find(u=>u.id===p.id).glow
 w.tick();assert.equal(glow(),undefined)
 const all=n=>{for(const t of p.data.bag)t.up=n;touch(p.data)};all(7);p.data.bag.find(t=>t.uid===p.data.equip[6]).up=6;p.data.gold=1e6;p.data.soul=9;touch(p.data)
 assert.match(gearAction(p.data,{op:'upgrade',i:6},()=>0),/全身 \+7，点亮冰辉/);assert.equal(glow(),1)
 all(9);assert.equal(glow(),2)
 const off=p.data.equip[3];p.data.equip[3]=0;touch(p.data);assert.equal(glow(),undefined);p.data.equip[3]=off
}
// Raise the cap in a copy of the source: characters, gear and saves still hold.
const dir=mkdtempSync(path.join(tmpdir(),'longge-cap-'))
try{
 cpSync('src',path.join(dir,'src'),{recursive:true});writeFileSync(path.join(dir,'package.json'),'{"type":"module"}')
 const core=path.join(dir,'src/core.js'),text=readFileSync(core,'utf8');assert.match(text,/LEVEL_CAP=\d+/)
 for(const cap of [60]){
  writeFileSync(core,text.replace(/LEVEL_CAP=\d+/,'LEVEL_CAP='+cap))
  const at=f=>import(pathToFileURL(path.join(dir,'src',f)).href),[L,S,G,W,C]=await Promise.all(['loot.js','saves.js','gear.js','game.js','combat.js'].map(at))
  assert.equal(L.MAX_LEVEL,cap)
  // Today's best save opens unchanged and keeps climbing.
  const top=createProfile(1,true);top.trial=false;top.name='老玩家'
  const back=S.readProfile(structuredClone(top));assert.equal(L.level(back),LEVEL_CAP);assert.deepEqual(back.bag,top.bag)
  assert.equal(L.stats(back).power,stats(top).power);back.card=9e15;L.grant(back,L.levelNeed(LEVEL_CAP));assert.equal(L.level(back),LEVEL_CAP+1)
  for(const h of playable){
   const e=L.createProfile(h,true);e.trial=false;e.name='新王';e.pts=[0,0,0,0]
   assert.equal(L.level(e),cap);assert.deepEqual(S.readProfile(structuredClone(e)).bag,e.bag)
   const st=L.stats(e);for(const k of ['power','hp','arm','crit','haste'])assert.ok(Number.isFinite(st[k])&&st[k]>0)
   assert.ok(e.bag.every(t=>t.lv===cap&&G.gearScore(t)>0&&!/undefined/.test(G.itemName(t))))
   const w=new W.Game({rng:seedRng(3),online:true});w.join(e);for(let i=0;i<60;i++)w.tick()
  }
  assert.ok(L.remedy(60).percent>L.remedy(20).percent)
 }
}finally{rmSync(dir,{recursive:true})}
console.log('Armory: '+names.length+' names to level 60 ('+open.length+' open now), '+KINDS.length+' weapon families, '+Object.keys(POWERS).length+' powers, '+SETS.length+' sets, cap raised to 60 PASS')
